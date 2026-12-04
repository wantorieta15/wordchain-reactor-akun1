// Keyboard and mouse input: turns key presses and clicks into the one-action
// inputs the simulation consumes. Nothing here touches the simulation state
// directly; main.js drains the queue one action per fixed step.
import { getButtons } from './render.js';

/** A queue of inputs, drained one per fixed step by main.js. */
export function createInputQueue() {
  return [];
}

function push(queue, input) {
  if (queue.length < 8) queue.push(input);
}

/** Map a key press to an input for the current phase. */
export function handleKey(queue, state, event) {
  const key = event.key;
  if (state.phase === 'title') {
    if (key === 'Enter' || key === ' ') push(queue, { type: 'start' });
    return;
  }
  if (state.phase === 'end') {
    if (key === 'r' || key === 'R' || key === 'Enter') push(queue, { type: 'restart' });
    return;
  }
  if (key === 'Enter') push(queue, { type: 'submit' });
  else if (key === 'Backspace') push(queue, { type: 'backspace' });
  else if (key.length === 1 && key >= 'a' && key <= 'z') push(queue, { type: 'char', value: key.toUpperCase() });
  else if (key.length === 1 && key >= 'A' && key <= 'Z') push(queue, { type: 'char', value: key });
}

/** Map a click (canvas CSS pixels) to an input for the current phase. */
export function handleClick(queue, state, x, y, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = 1280 / rect.width;
  const scaleY = 720 / rect.height;
  const lx = (x - rect.left) * scaleX;
  const ly = (y - rect.top) * scaleY;
  const buttons = getButtons(state);
  for (let i = 0; i < buttons.length; i += 1) {
    const b = buttons[i];
    if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
      if (b.id === 'start') push(queue, { type: 'start' });
      else if (b.id === 'restart') push(queue, { type: 'restart' });
      else if (b.id === 'submit') push(queue, { type: 'submit' });
      else if (b.id.startsWith('letter-')) push(queue, { type: 'char', value: b.id.slice(7) });
      return;
    }
  }
}
