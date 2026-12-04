// The game's simulation: pure state plus a fixed step. It never reads the
// clock, the network or Math.random; every random choice flows from the
// seeded stream created with the round, so the same seed and the same inputs
// always give the same state, bit for bit.
//
// The game: a 60-second word chain. The reactor shows a starter word; every
// word you play must start with the last letter of the previous word. A
// valid word scores its letters' energy times the reactor rung, and climbs
// one rung (up to 12). A word that starts with a core letter overcharges:
// double points and +3 seconds. A failed word vents the reactor: back to
// rung 1 and -3 seconds.
import { createRandom, randomPick } from './random.js';
import { MAX_RUNG, MAX_WORD, MIN_WORD, OVERCHARGE_MULTIPLIER, OVERCHARGE_SECONDS, ROUND_SECONDS, STEP, VENT_SECONDS } from './config.js';
import { isCoreLetter, wordValue } from './letters.js';
import { STARTERS, WORDS_BY_LETTER, WORD_SET } from './lexicon.js';

/** All 25 medals, each with the test that earns it at the end of a round. */
export const MEDALS = [
  { id: 'first-spark', name: 'FIRST SPARK', desc: 'Play your first valid word', test: (s) => s.wordsPlayed >= 1 },
  { id: 'chain-3', name: 'CHAIN 3', desc: 'Reach a 3-word chain', test: (s) => s.bestChain >= 3 },
  { id: 'chain-5', name: 'CHAIN 5', desc: 'Reach a 5-word chain', test: (s) => s.bestChain >= 5 },
  { id: 'chain-8', name: 'CHAIN 8', desc: 'Reach an 8-word chain', test: (s) => s.bestChain >= 8 },
  { id: 'chain-10', name: 'CHAIN 10', desc: 'Reach a 10-word chain', test: (s) => s.bestChain >= 10 },
  { id: 'full-reactor', name: 'FULL REACTOR', desc: 'Climb to rung 12', test: (s) => s.maxRung >= 12 },
  { id: 'overcharge', name: 'OVERCHARGE', desc: 'Play a core-letter word', test: (s) => s.overcharges >= 1 },
  { id: 'overcharge-3', name: 'OVERCHARGE x3', desc: 'Overcharge 3 times', test: (s) => s.overcharges >= 3 },
  { id: 'score-250', name: '250 POINTS', desc: 'Score 250 in one round', test: (s) => s.score >= 250 },
  { id: 'score-500', name: '500 POINTS', desc: 'Score 500 in one round', test: (s) => s.score >= 500 },
  { id: 'score-1000', name: '1000 POINTS', desc: 'Score 1000 in one round', test: (s) => s.score >= 1000 },
  { id: 'long-8', name: 'LONG WORD 8', desc: 'Play an 8-letter word', test: (s) => s.longestWord.length >= 8 },
  { id: 'long-10', name: 'LONG WORD 10', desc: 'Play a 10-letter word', test: (s) => s.longestWord.length >= 10 },
  { id: 'q-master', name: 'Q-MASTER', desc: 'Play a word starting with Q', test: (s) => s.lettersUsed.has('Q') },
  { id: 'x-master', name: 'X-MASTER', desc: 'Play a word starting with X', test: (s) => s.lettersUsed.has('X') },
  { id: 'z-master', name: 'Z-MASTER', desc: 'Play a word starting with Z', test: (s) => s.lettersUsed.has('Z') },
  { id: 'j-master', name: 'J-MASTER', desc: 'Play a word starting with J', test: (s) => s.lettersUsed.has('J') },
  { id: 'no-vent', name: 'NO VENT', desc: 'Zero vents in a round', test: (s) => s.wordsPlayed >= 1 && s.vents === 0 },
  { id: 'wordsmith-10', name: 'WORDSMITH 10', desc: 'Play 10 words in one round', test: (s) => s.wordsPlayed >= 10 },
  { id: 'wordsmith-15', name: 'WORDSMITH 15', desc: 'Play 15 words in one round', test: (s) => s.wordsPlayed >= 15 },
  { id: 'big-word-60', name: 'BIG WORD 60', desc: 'One word worth 60+ points', test: (s) => s.bestWordPoints >= 60 },
  { id: 'comeback', name: 'COMEBACK', desc: 'Back to rung 5 after a vent', test: (s) => s.maxRungAfterVent >= 5 },
  { id: 'ten-letters', name: 'TEN LETTERS', desc: '10 different starting letters', test: (s) => s.lettersUsed.size >= 10 },
  { id: 'vowel-surge', name: 'VOWEL SURGE', desc: 'A word with 4+ vowels', test: (s) => s.maxVowels >= 4 },
  { id: 'speedster', name: 'SPEEDSTER', desc: '3 words in 10 seconds', test: (s) => s.wordsInFirst10s >= 3 },
];

/** Vowels in a word, for the VOWEL SURGE medal. */
export function countVowels(word) {
  let n = 0;
  for (let i = 0; i < word.length; i += 1) if ('AEIOU'.indexOf(word[i]) !== -1) n += 1;
  return n;
}

/** The highest-scoring chain word available now, or null when none is left. */
export function bestChainWord(state) {
  const candidates = WORDS_BY_LETTER.get(state.requiredLetter) ?? [];
  let best = null;
  let bestPoints = -1;
  for (let i = 0; i < candidates.length; i += 1) {
    const word = candidates[i];
    if (state.used.has(word)) continue;
    const upper = word.toUpperCase();
    const points = wordValue(upper) * state.rung * (isCoreLetter(upper[0]) ? OVERCHARGE_MULTIPLIER : 1);
    if (points > bestPoints) {
      bestPoints = points;
      best = word;
    }
  }
  return best;
}

/** A fresh game: title screen, no round running yet. */
export function createReactor(seed) {
  return {
    seed,
    random: createRandom(seed),
    phase: 'title',
    round: 0,
    stepCount: 0,
    timeLeft: ROUND_SECONDS,
    score: 0,
    rung: 1,
    chain: 0,
    bestChain: 0,
    maxRung: 1,
    words: [],
    used: new Set(),
    starter: '',
    requiredLetter: '',
    current: '',
    feedback: { text: '', kind: 'info', until: 0 },
    vents: 0,
    overcharges: 0,
    wordsPlayed: 0,
    longestWord: '',
    bestWordPoints: 0,
    lettersUsed: new Set(),
    wordsInFirst10s: 0,
    maxVowels: 0,
    maxRungAfterVent: 0,
    everVented: false,
    medals: {},
    medalsEarned: [],
    bestScore: 0,
    roundsPlayed: 0,
  };
}

function setFeedback(state, text, kind) {
  state.feedback = { text, kind, until: state.stepCount + Math.round(2.5 / STEP) };
}

function startRound(state) {
  state.round += 1;
  state.phase = 'play';
  state.timeLeft = ROUND_SECONDS;
  state.score = 0;
  state.rung = 1;
  state.chain = 0;
  state.bestChain = 0;
  state.maxRung = 1;
  state.words = [];
  state.starter = randomPick(state.random, STARTERS);
  state.used = new Set([state.starter]);
  state.requiredLetter = state.starter[state.starter.length - 1].toUpperCase();
  state.current = '';
  state.vents = 0;
  state.overcharges = 0;
  state.wordsPlayed = 0;
  state.longestWord = '';
  state.bestWordPoints = 0;
  state.lettersUsed = new Set();
  state.wordsInFirst10s = 0;
  state.maxVowels = 0;
  state.maxRungAfterVent = 0;
  state.everVented = false;
  state.medals = {};
  state.medalsEarned = [];
  setFeedback(state, `Chain from ${state.starter.toUpperCase()} — your word must start with ${state.requiredLetter}`, 'info');
}

function vent(state, reason) {
  state.rung = 1;
  state.chain = 0;
  state.timeLeft = Math.max(0, state.timeLeft - VENT_SECONDS);
  state.vents += 1;
  state.everVented = true;
  state.current = '';
  setFeedback(state, `${reason} — reactor vented! -${VENT_SECONDS}s, back to rung 1`, 'bad');
}

function submitWord(state) {
  const word = state.current.toLowerCase();
  if (word.length < MIN_WORD) {
    setFeedback(state, `Too short — words need ${MIN_WORD} letters or more`, 'info');
    return;
  }
  if (!WORD_SET.has(word)) {
    vent(state, `"${word.toUpperCase()}" is not in the 2,237-word lexicon`);
    return;
  }
  const upper = word.toUpperCase();
  if (upper[0] !== state.requiredLetter) {
    vent(state, `Must start with ${state.requiredLetter} — "${upper}" starts with ${upper[0]}`);
    return;
  }
  if (state.used.has(word)) {
    vent(state, `"${upper}" was already used this round`);
    return;
  }
  const core = isCoreLetter(upper[0]);
  const mult = state.rung;
  const points = wordValue(upper) * mult * (core ? OVERCHARGE_MULTIPLIER : 1);
  state.score += points;
  state.chain += 1;
  if (state.chain > state.bestChain) state.bestChain = state.chain;
  state.rung = Math.min(MAX_RUNG, state.rung + 1);
  if (state.rung > state.maxRung) state.maxRung = state.rung;
  if (state.everVented && state.rung > state.maxRungAfterVent) state.maxRungAfterVent = state.rung;
  if (core) {
    state.overcharges += 1;
    state.timeLeft = Math.min(ROUND_SECONDS, state.timeLeft + OVERCHARGE_SECONDS);
  }
  state.words.push({ word, points, mult, core });
  state.used.add(word);
  state.lettersUsed.add(upper[0]);
  state.wordsPlayed += 1;
  if (word.length > state.longestWord.length) state.longestWord = word;
  if (points > state.bestWordPoints) state.bestWordPoints = points;
  if (countVowels(upper) > state.maxVowels) state.maxVowels = countVowels(upper);
  if (state.timeLeft > ROUND_SECONDS - 10) state.wordsInFirst10s += 1;
  state.requiredLetter = upper[upper.length - 1];
  state.current = '';
  if (core) setFeedback(state, `OVERCHARGE! ${upper} +${points} points, +${OVERCHARGE_SECONDS}s — chain x${state.chain}`, 'core');
  else setFeedback(state, `+${points} points — chain x${state.chain}, next word starts with ${state.requiredLetter}`, 'good');
}

function endRound(state) {
  state.phase = 'end';
  state.timeLeft = 0;
  state.roundsPlayed += 1;
  if (state.score > state.bestScore) state.bestScore = state.score;
  state.medalsEarned = [];
  for (let i = 0; i < MEDALS.length; i += 1) {
    const medal = MEDALS[i];
    if (medal.test(state)) {
      state.medals[medal.id] = true;
      state.medalsEarned.push(medal.id);
    }
  }
}

/**
 * One fixed step (dt is always STEP). `input` is one action or null:
 * { type: 'start' } | { type: 'restart' } | { type: 'char', value: 'A' } |
 * { type: 'backspace' } | { type: 'submit' }.
 */
export function stepReactor(state, input) {
  state.stepCount += 1;
  if (state.feedback.until !== 0 && state.stepCount > state.feedback.until) {
    state.feedback = { text: '', kind: 'info', until: 0 };
  }
  if (state.phase === 'title') {
    if (input && input.type === 'start') startRound(state);
    return;
  }
  if (state.phase === 'end') {
    if (input && input.type === 'restart') startRound(state);
    return;
  }
  state.timeLeft -= STEP;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(state);
    return;
  }
  if (!input) return;
  if (input.type === 'char') {
    const letter = input.value.toUpperCase();
    if (letter >= 'A' && letter <= 'Z' && state.current.length < MAX_WORD) state.current += letter;
  } else if (input.type === 'backspace') {
    state.current = state.current.slice(0, -1);
  } else if (input.type === 'submit') {
    submitWord(state);
  }
}

/** A JSON-safe copy of the state (sets become sorted arrays, the RNG is left out). */
export function snapshotReactor(state) {
  return {
    seed: state.seed,
    phase: state.phase,
    round: state.round,
    stepCount: state.stepCount,
    timeLeft: state.timeLeft,
    score: state.score,
    rung: state.rung,
    chain: state.chain,
    bestChain: state.bestChain,
    maxRung: state.maxRung,
    words: state.words,
    used: [...state.used].sort(),
    starter: state.starter,
    requiredLetter: state.requiredLetter,
    current: state.current,
    feedback: state.feedback,
    vents: state.vents,
    overcharges: state.overcharges,
    wordsPlayed: state.wordsPlayed,
    longestWord: state.longestWord,
    bestWordPoints: state.bestWordPoints,
    lettersUsed: [...state.lettersUsed].sort(),
    wordsInFirst10s: state.wordsInFirst10s,
    maxVowels: state.maxVowels,
    maxRungAfterVent: state.maxRungAfterVent,
    everVented: state.everVented,
    medalsEarned: state.medalsEarned,
    bestScore: state.bestScore,
    roundsPlayed: state.roundsPlayed,
  };
}
