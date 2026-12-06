// The screenshot scenes behind ?shot=start|play|combo|end. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (catch the next letter the current word needs whenever its tile is
// in the well), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import {
  EVENT_OVER,
  EVENT_WORD,
} from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const COMBO_SECONDS = 45;
const END_LIMIT_SECONDS = 600;

/** Catch the next needed letter if its tile is in the well; at most one a step. */
function autopilot(world) {
  const needed = world.nextNeededLetter();
  if (needed === '') return 0;
  if (world.findTile(needed) === null) return 0;
  return world.collect(needed);
}

/**
 * Set `world` to the named scene (start, play, combo or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'combo' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    // A lazy player who never catches a letter: the well fills, lives run out.
    for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  const limit = name === 'combo' ? COMBO_SECONDS : PLAY_SECONDS;
  let wordsDone = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP);
    if (events & EVENT_OVER) break;
    const collected = autopilot(world);
    if (collected & EVENT_WORD) {
      wordsDone += 1;
      if (name === 'combo' && wordsDone >= 2) {
        // Let a few more letters fall before the frame, so the well is not
        // empty right after the word-blast cleared it.
        for (let extra = 0; extra < 4 / STEP; extra += 1) {
          world.step(STEP);
          autopilot(world);
        }
        break;
      }
    }
    if (world.state.won) break;
  }
  return {
    screen: world.state.won ? SCREEN_WIN : SCREEN_PLAY,
    best: world.state.score,
  };
}
