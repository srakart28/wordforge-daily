// WordForge input: keyboard and mouse, translated into game actions. The canvas
// scales to the window, so mouse positions are mapped back to logical 1280x720
// coordinates before hit-testing the tiles and the swap button.
import { FIELD } from './config.js';
import { swapRect, tileRects } from './render.js';

export const ACTION = {
  CONFIRM: 'confirm',
  BACKSPACE: 'backspace',
  SWAP: 'swap',
  PAUSE: 'pause',
  TAP: 'tap',
};

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function createInput(canvas, handlers) {
  const queue = [];
  const pressed = new Set();

  function toLogical(event) {
    const box = canvas.getBoundingClientRect();
    const scale = Math.min(box.width / FIELD.width, box.height / FIELD.height);
    const offsetX = (box.width - FIELD.width * scale) / 2;
    const offsetY = (box.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - box.left - offsetX) / scale,
      y: (event.clientY - box.top - offsetY) / scale,
    };
  }

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    // Command keys are never letters: every letter key types its letter, so a
    // word holding S, P, R or H stays typeable.
    if (key === 'Enter') queue.push({ action: ACTION.CONFIRM });
    else if (key === 'Backspace') queue.push({ action: ACTION.BACKSPACE });
    else if (key === ' ') queue.push({ action: ACTION.SWAP });
    else if (key === 'Escape') queue.push({ action: ACTION.PAUSE });
    else if (/^[a-zA-Z]$/.test(key)) queue.push({ letter: key.toUpperCase() });
    else return;
    event.preventDefault();
    pressed.add(key.toLowerCase());
  }

  function onClick(event) {
    const point = toLogical(event);
    const rects = tileRects();
    for (let index = 0; index < rects.length; index += 1) {
      if (inside(point, rects[index])) {
        queue.push({ tile: index });
        return;
      }
    }
    if (inside(point, swapRect())) queue.push({ action: ACTION.SWAP });
    else queue.push({ action: ACTION.TAP });
  }

  canvas.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);
  canvas.setAttribute('tabindex', '0');

  return {
    /** Drain the queued actions, in order, handing each to `handle`. */
    drain(handle) {
      while (queue.length > 0) handle(queue.shift());
    },
    destroy() {
      canvas.removeEventListener('keydown', onKey);
      canvas.removeEventListener('click', onClick);
    },
  };
}
