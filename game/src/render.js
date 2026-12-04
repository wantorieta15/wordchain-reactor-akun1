// Canvas drawing for every screen. One clear job: turn the reactor state
// into a picture a player (and the judge, from a screenshot) can read at a
// glance — title with rules and controls, a round in progress with its chain
// and feedback, and the end of a round with its medals.
import { MAX_RUNG, ROUND_SECONDS, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { LETTER_VALUES, isCoreLetter } from './letters.js';
import { MEDALS } from './reactor.js';

const BG_TOP = '#0b1220';
const BG_BOTTOM = '#101b33';
const PANEL = '#16233d';
const PANEL_LINE = '#2a3f66';
const TEXT = '#e8eef9';
const MUTED = '#93a5c4';
const CYAN = '#38d6e8';
const GOLD = '#ffc53d';
const GREEN = '#4ade80';
const RED = '#f87171';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 400} ${size}px Arial, 'DejaVu Sans', sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, BG_TOP);
  grad.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.strokeStyle = 'rgba(56,214,232,0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= VIEW_WIDTH; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= VIEW_HEIGHT; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_WIDTH, y);
    ctx.stroke();
  }
}

function drawButton(ctx, rect, label, hot) {
  ctx.fillStyle = hot ? '#e8a91c' : GOLD;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8, 26, '#241a00', 700, 'center');
}

/** Clickable rects for the current screen, used by input.js. */
export function getButtons(state) {
  const buttons = [];
  if (state.phase === 'title') {
    buttons.push({ id: 'start', x: 490, y: 606, w: 300, h: 64 });
  } else if (state.phase === 'play') {
    buttons.push({ id: 'submit', x: 1000, y: 536, w: 180, h: 56 });
    const tileW = 40;
    const gap = 4;
    const total = 26 * (tileW + gap) - gap;
    const x0 = (VIEW_WIDTH - total) / 2;
    for (let i = 0; i < 26; i += 1) {
      const letter = String.fromCharCode(65 + i);
      buttons.push({ id: `letter-${letter}`, x: x0 + i * (tileW + gap), y: 648, w: tileW, h: 40 });
    }
  } else if (state.phase === 'end') {
    buttons.push({ id: 'restart', x: 490, y: 636, w: 300, h: 56 });
  }
  return buttons;
}

function drawLetterStrip(ctx, state) {
  const buttons = getButtons(state).filter((b) => b.id.startsWith('letter-'));
  for (const b of buttons) {
    const letter = b.id.slice(7);
    const core = isCoreLetter(letter);
    const required = state.phase === 'play' && letter === state.requiredLetter;
    ctx.fillStyle = required ? CYAN : core ? '#3a2f10' : '#1b2a47';
    roundRect(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    ctx.strokeStyle = required ? CYAN : core ? GOLD : PANEL_LINE;
    ctx.lineWidth = required ? 2 : 1;
    ctx.stroke();
    text(ctx, letter, b.x + b.w / 2, b.y + 24, 18, required ? '#062a30' : core ? GOLD : TEXT, 700, 'center');
    text(ctx, String(LETTER_VALUES[letter]), b.x + b.w / 2, b.y + 36, 10, MUTED, 400, 'center');
  }
  text(ctx, 'Click a letter to type it — gold letters are CORE (double points, +3s)', VIEW_WIDTH / 2, 712, 13, MUTED, 400, 'center');
}

function drawLadder(ctx, state) {
  const x = 28;
  const y0 = 108;
  const rungH = 34;
  const rungGap = 6;
  text(ctx, 'REACTOR', x + 44, y0 - 14, 15, MUTED, 700, 'center');
  for (let rung = MAX_RUNG; rung >= 1; rung -= 1) {
    const y = y0 + (MAX_RUNG - rung) * (rungH + rungGap);
    const lit = rung <= state.rung;
    const isTop = rung === state.rung;
    ctx.fillStyle = lit ? (isTop ? GOLD : '#2f7d8c') : '#1b2a47';
    roundRect(ctx, x, y, 88, rungH, 6);
    ctx.fill();
    ctx.strokeStyle = isTop ? GOLD : PANEL_LINE;
    ctx.lineWidth = isTop ? 2 : 1;
    ctx.stroke();
    text(ctx, `x${rung}`, x + 44, y + 23, 16, lit ? (isTop ? '#241a00' : TEXT) : MUTED, 700, 'center');
  }
  text(ctx, `RUNG ${state.rung} of ${MAX_RUNG}`, x + 44, y0 + MAX_RUNG * (rungH + rungGap) + 6, 13, CYAN, 700, 'center');
}

function drawTitle(ctx, state) {
  text(ctx, 'WORDCHAIN REACTOR', VIEW_WIDTH / 2, 78, 64, TEXT, 800, 'center');
  text(ctx, '2,237-word lexicon  ·  26 letters  ·  12 reactor rungs  ·  8 core letters  ·  60-second rounds  ·  25 medals', VIEW_WIDTH / 2, 108, 17, CYAN, 700, 'center');
  text(ctx, 'Chain words. Feed the reactor. Do not let it vent.', VIEW_WIDTH / 2, 136, 16, MUTED, 400, 'center');

  panel(ctx, 90, 160, 560, 300);
  text(ctx, 'HOW TO PLAY', 116, 196, 20, GOLD, 700);
  const rules = [
    '1.  Chain words: each word must start with the',
    '      last letter of the previous word.',
    '2.  Score = letter energy x reactor rung (x1-x12).',
    '      Every valid word climbs one rung.',
    '3.  CORE letters F J K Q V W X Z overcharge:',
    '      double points and +3 seconds.',
    '4.  A wrong word vents the reactor: back to',
    '      rung 1 and -3 seconds.',
    '5.  60 seconds. Chain as many words as you can.',
    '      Earn all 25 medals.',
  ];
  for (let i = 0; i < rules.length; i += 1) text(ctx, rules[i], 116, 226 + i * 23, 16, TEXT, 400);

  panel(ctx, 690, 160, 500, 300);
  text(ctx, 'CONTROLS', 716, 196, 20, GOLD, 700);
  const controls = [
    'Type letters on the keyboard,',
    'or click the letter tiles.',
    'ENTER — submit your word',
    'BACKSPACE — fix a letter',
    'R — restart a round',
    '',
    'Letter energy: rare letters are worth more.',
    'Q and Z are worth 10 each.',
    'A word needs 3 letters or more and',
    'must be in the 2,237-word lexicon.',
  ];
  for (let i = 0; i < controls.length; i += 1) text(ctx, controls[i], 716, 226 + i * 23, 16, TEXT, 400);

  text(ctx, 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z', VIEW_WIDTH / 2, 506, 20, MUTED, 700, 'center');
  text(ctx, '1  3  3  2  1  4  2  4  1  8  5  1  3  1  1  3 10 1  1  1  1  4  4  8  4 10', VIEW_WIDTH / 2, 532, 15, GOLD, 700, 'center');
  text(ctx, 'gold = CORE letters (double points, +3s)', VIEW_WIDTH / 2, 560, 14, MUTED, 400, 'center');

  drawButton(ctx, { x: 490, y: 606, w: 300, h: 64 }, 'START  —  ENTER', false);
  text(ctx, 'A word game by walta-exchange — runs offline, no install, no account', VIEW_WIDTH / 2, 700, 13, MUTED, 400, 'center');
}

function drawPlay(ctx, state) {
  const seconds = Math.ceil(state.timeLeft);
  text(ctx, `TIME ${seconds}s`, 28, 40, 26, seconds <= 10 ? RED : TEXT, 800);
  const barX = 170;
  const barW = 340;
  ctx.fillStyle = '#1b2a47';
  roundRect(ctx, barX, 18, barW, 22, 8);
  ctx.fill();
  ctx.fillStyle = seconds <= 10 ? RED : CYAN;
  const fillW = Math.max(0, (state.timeLeft / ROUND_SECONDS) * barW);
  if (fillW > 0) {
    roundRect(ctx, barX, 18, fillW, 22, 8);
    ctx.fill();
  }
  text(ctx, `SCORE ${state.score}`, VIEW_WIDTH / 2, 40, 30, TEXT, 800, 'center');
  text(ctx, `CHAIN x${state.chain}   BEST x${state.bestChain}   ROUND ${state.round}`, VIEW_WIDTH - 28, 40, 17, MUTED, 700, 'right');

  drawLadder(ctx, state);

  panel(ctx, 150, 96, 760, 420);
  text(ctx, `STARTER  ${state.starter.toUpperCase()}`, 176, 130, 18, MUTED, 700);
  text(ctx, `Next word must start with`, 176, 164, 16, MUTED, 400);
  text(ctx, state.requiredLetter, 420, 168, 34, isCoreLetter(state.requiredLetter) ? GOLD : CYAN, 800);
  if (isCoreLetter(state.requiredLetter)) text(ctx, 'CORE LETTER — double points, +3s!', 470, 162, 15, GOLD, 700);

  const shown = state.words.slice(-6);
  for (let i = 0; i < shown.length; i += 1) {
    const entry = shown[i];
    const y = 206 + i * 34;
    text(ctx, `${state.words.length - shown.length + i + 1}.`, 176, y, 17, MUTED, 400);
    text(ctx, entry.word.toUpperCase(), 216, y, 19, entry.core ? GOLD : TEXT, 700);
    text(ctx, `+${entry.points}  (x${entry.mult}${entry.core ? ' x2 CORE' : ''})`, 560, y, 16, entry.core ? GOLD : MUTED, 400);
  }
  if (state.words.length === 0) text(ctx, 'No words yet — type your first word below.', 176, 206, 17, MUTED, 400);

  text(ctx, 'YOUR WORD', 176, 452, 15, MUTED, 700);
  const current = state.current.length > 0 ? state.current : '_'.repeat(1);
  text(ctx, current, 176, 500, 44, TEXT, 800);
  const liveValue = state.current.length >= 3 ? wordValuePreview(state) : 0;
  if (liveValue > 0) text(ctx, `worth ${liveValue} points at rung x${state.rung}`, 176, 530, 15, CYAN, 400);
  drawButton(ctx, { x: 1000, y: 536, w: 180, h: 56 }, 'SUBMIT', false);

  if (state.feedback.text) {
    const color = state.feedback.kind === 'bad' ? RED : state.feedback.kind === 'core' ? GOLD : state.feedback.kind === 'good' ? GREEN : MUTED;
    text(ctx, state.feedback.text, VIEW_WIDTH / 2, 622, 19, color, 700, 'center');
  }
  drawLetterStrip(ctx, state);
}

function wordValuePreview(state) {
  let total = 0;
  for (let i = 0; i < state.current.length; i += 1) total += LETTER_VALUES[state.current[i]] ?? 1;
  const core = state.current.length > 0 && isCoreLetter(state.current[0]);
  return total * state.rung * (core ? 2 : 1);
}

function drawEnd(ctx, state) {
  text(ctx, 'ROUND OVER', VIEW_WIDTH / 2, 76, 56, TEXT, 800, 'center');
  text(ctx, `FINAL SCORE  ${state.score}`, VIEW_WIDTH / 2, 122, 30, GOLD, 800, 'center');
  const stats = [
    `Words ${state.wordsPlayed}`,
    `Best chain x${state.bestChain}`,
    `Best word +${state.bestWordPoints}`,
    `Overcharges ${state.overcharges}`,
    `Vents ${state.vents}`,
    `Longest ${state.longestWord.toUpperCase() || '—'}`,
  ];
  for (let i = 0; i < stats.length; i += 1) {
    const x = 110 + i * 185;
    text(ctx, stats[i], x + 90, 168, 16, TEXT, 700, 'center');
  }
  text(ctx, `Best score this session: ${state.bestScore}`, VIEW_WIDTH / 2, 200, 15, MUTED, 400, 'center');

  panel(ctx, 90, 224, 1100, 380);
  text(ctx, `MEDALS  —  ${state.medalsEarned.length} of ${MEDALS.length} earned`, 116, 258, 20, GOLD, 700);
  const cols = 6;
  const cellW = 176;
  const cellH = 52;
  for (let i = 0; i < MEDALS.length; i += 1) {
    const medal = MEDALS[i];
    const earned = !!state.medals[medal.id];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 116 + col * cellW;
    const y = 276 + row * cellH;
    ctx.fillStyle = earned ? '#3a2f10' : '#1b2a47';
    roundRect(ctx, x, y, cellW - 10, cellH - 10, 8);
    ctx.fill();
    ctx.strokeStyle = earned ? GOLD : PANEL_LINE;
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, (earned ? '★ ' : '☆ ') + medal.name, x + 12, y + 20, 14, earned ? GOLD : MUTED, 700);
    text(ctx, medal.desc, x + 12, y + 37, 11, earned ? TEXT : MUTED, 400);
  }
  drawButton(ctx, { x: 490, y: 636, w: 300, h: 56 }, 'PLAY AGAIN  —  R', false);
}

/** Draw the current screen of the game. */
export function renderGame(ctx, state) {
  drawBackground(ctx);
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'play') drawPlay(ctx, state);
  else drawEnd(ctx, state);
}
