// The screenshot scenes behind ?shot=start|play|core|end. Each one plays the
// real rules forward from a fresh reactor for a fixed number of steps, steered
// by a simple autopilot (type the highest-scoring chain word, one letter per
// two steps, submit, pause half a second), so every frame is what a real
// round looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { bestChainWord, stepReactor } from './reactor.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const CORE_CAP_SECONDS = 25;
const END_CAP_SECONDS = 100;
const TYPE_EVERY_STEPS = 2;
const PAUSE_AFTER_SUBMIT = 30;

/** Drive one autopilot step: type, submit and pause in a fixed rhythm. */
function autopilotStep(state, driver) {
  if (driver.typing === null) {
    if (driver.wait > 0) {
      driver.wait -= 1;
      return null;
    }
    const word = driver.pick(state);
    if (!word) {
      driver.wait = 60;
      return null;
    }
    driver.typing = word.toUpperCase();
    driver.typed = 0;
    return null;
  }
  if (driver.typed < driver.typing.length) {
    if (driver.step % TYPE_EVERY_STEPS === 0) {
      const letter = driver.typing[driver.typed];
      driver.typed += 1;
      return { type: 'char', value: letter };
    }
    return null;
  }
  driver.typing = null;
  driver.typed = 0;
  driver.wait = PAUSE_AFTER_SUBMIT;
  driver.submitted += 1;
  return { type: 'submit' };
}

/** Run the reactor forward for `seconds`, steering with the autopilot. */
function runFor(state, seconds, driver, stopWhen) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    driver.step = i;
    const input = state.phase === 'play' ? autopilotStep(state, driver) : null;
    stepReactor(state, input);
    if (stopWhen && stopWhen(state, driver)) return true;
    if (state.phase === 'end') return true;
  }
  return false;
}

function freshDriver(pick) {
  return { typing: null, typed: 0, wait: 0, step: 0, submitted: 0, pick };
}

/**
 * Set `state` to the named scene (start, play, core or end; any other name
 * is start). The state is left exactly where the scene ends.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    stepReactor(state, { type: 'start' });
    runFor(state, PLAY_SECONDS, freshDriver(() => bestChainWord(state)), null);
    return;
  }
  if (name === 'core') {
    stepReactor(state, { type: 'start' });
    const driver = freshDriver(() => bestChainWord(state));
    const hit = runFor(state, CORE_CAP_SECONDS, driver, (s) => s.feedback.kind === 'core' && s.feedback.text !== '');
    if (hit) runFor(state, 0.5, freshDriver(() => null), null);
    else runFor(state, 2, freshDriver(() => null), null);
    return;
  }
  if (name === 'end') {
    stepReactor(state, { type: 'start' });
    const driver = freshDriver((s) => (driver.submitted < 3 ? bestChainWord(s) : null));
    runFor(state, END_CAP_SECONDS, driver, (s) => s.phase === 'end');
    return;
  }
  for (let i = 0; i < Math.round(START_SECONDS / STEP); i += 1) stepReactor(state, null);
}
