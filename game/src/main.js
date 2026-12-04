// The game's entry point: a fixed-timestep loop (1/60 s) that drains one
// queued input per step into the reactor and draws every frame. The loop
// only paces the steps; the simulation itself never reads the clock, so a
// fixed seed and fixed inputs always replay the same round.
//
// ?shot=start|play|core|end&seed=N stages a deterministic screenshot scene
// instead of waiting for a player: the frame is what the real rules produce.
import { ROUND_BASE_SEED, STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createInputQueue, handleClick, handleKey } from './input.js';
import { createReactor, stepReactor } from './reactor.js';
import { renderGame } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : ROUND_BASE_SEED;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;
const ctx = canvas.getContext('2d');

const state = createReactor(seed);
const queue = createInputQueue();

if (shot) {
  // A staged scene is frozen exactly where the rules left it: the loop
  // below never steps it, so the captured frame is the staged state.
  stageShot(shot, state);
  renderGame(ctx, state);
} else {
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', (event) => {
  if (['Enter', ' ', 'Backspace'].includes(event.key)) event.preventDefault();
  handleKey(queue, state, event);
});
canvas.addEventListener('click', (event) => {
  handleClick(queue, state, event.clientX, event.clientY, canvas);
});

let last = 0;
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (last === 0) last = now;
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    stepReactor(state, queue.shift() ?? null);
  }
  renderGame(ctx, state);
  if (state.stepCount % 60 === 0) {
    status.textContent =
      state.phase === 'play'
        ? `Score ${state.score}, chain x${state.chain}, ${Math.ceil(state.timeLeft)} seconds left, next word starts with ${state.requiredLetter}`
        : state.phase === 'end'
          ? `Round over. Final score ${state.score}. ${state.medalsEarned.length} medals earned.`
          : 'Wordchain Reactor. Press Enter to start.';
  }
}

