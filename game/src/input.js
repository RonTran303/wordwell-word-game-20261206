// Keyboard and mouse input for WORDWELL. Letters (A–Z) and tile clicks are
// queued and taken once a frame; Space/Enter confirms, P pauses, M mutes.
// Click coordinates are converted into the game's fixed 1280x800 field.
import { FIELD, WELL } from './config.js';
import { stackTileY } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const letters = [];
  const clicks = [];
  let actions = 0;

  function logicalPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (key === 'p' || key === 'P') {
      actions |= ACTION_PAUSE;
    } else if (key === 'm' || key === 'M') {
      actions |= ACTION_MUTE;
    } else if (/^[a-zA-Z]$/.test(key)) {
      letters.push(key.toUpperCase());
    }
  }

  function onClick(event) {
    clicks.push(logicalPoint(event));
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);

  function takeLetters() {
    return letters.splice(0, letters.length);
  }

  function takeClicks() {
    return clicks.splice(0, clicks.length);
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { takeLetters, takeClicks, takeActions };
}

/**
 * The letter of the tile under logical point (x, y) in `state`, or ''. Falling
 * tiles are checked first (they sit above the stacks), then the stacks from
 * the top down, so the tile the player sees is the one they catch.
 */
export function tileLetterAt(state, x, y) {
  for (let i = state.falling.length - 1; i >= 0; i -= 1) {
    const tile = state.falling[i];
    if (x >= tile.x && x <= tile.x + WELL.tileWidth && y >= tile.y && y <= tile.y + WELL.tileHeight) {
      return tile.letter;
    }
  }
  for (let c = 0; c < state.columns.length; c += 1) {
    const stack = state.columns[c];
    for (let i = stack.length - 1; i >= 0; i -= 1) {
      const top = stackTileY(i);
      const left = WELL.x0 + c * (WELL.tileWidth + WELL.gap);
      if (x >= left && x <= left + WELL.tileWidth && y >= top && y <= top + WELL.tileHeight) {
        return stack[i].letter;
      }
    }
  }
  return '';
}
