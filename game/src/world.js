// WORDWELL's rules and state, with no drawing and no browser in it: the well of
// falling letter tiles, the target words, the score, the combo, the lives and
// the rounds. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react without the world knowing about screens or
// sound. Nothing here allocates after createWorld returns, and the same seed
// always plays the same letters.
import {
  COMBO,
  FALL,
  LIVES,
  MAX_ROUND,
  SCORE,
  SPAWN,
  STEP,
  WELL,
  WORDS_PER_ROUND,
} from './config.js';
import { fillerLetter, pickRoundWords } from './words.js';

export const EVENT_COLLECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_WORD = 4;
export const EVENT_ROUND = 8;
export const EVENT_OVERFLOW = 16;
export const EVENT_OVER = 32;
export const EVENT_WIN = 64;

/** Tiles stacked in one column, bottom first. */
function columnHeight(tiles) {
  return tiles.length;
}

/** The y of a tile sitting at stack position `index` (0 = bottom tile). */
export function stackTileY(index) {
  return WELL.floor - (index + 1) * (WELL.tileHeight + WELL.gap) + WELL.gap;
}

/** The x of a column's left edge. */
export function columnX(column) {
  return WELL.x0 + column * (WELL.tileWidth + WELL.gap);
}

export function createWorld(random) {
  const columns = [];
  for (let c = 0; c < WELL.columns; c += 1) columns.push([]);
  const falling = [];
  const state = {
    columns,
    falling,
    words: [],
    wordIndex: 0,
    wordProgress: 0,
    score: 0,
    best: 0,
    round: 1,
    lives: LIVES,
    streak: 0,
    combo: 1,
    bestCombo: 1,
    wordsDone: 0,
    lettersDone: 0,
    elapsed: 0,
    spawnTimer: SPAWN.firstInterval,
    over: false,
    won: false,
    lastGain: 0,
    lastGainKind: '',
    shake: 0,
    flashColumn: -1,
    flashTimer: 0,
  };

  function currentWord() {
    return state.words[state.wordIndex] ?? '';
  }

  function nextNeededLetter() {
    const word = currentWord();
    return word === '' ? '' : word[state.wordProgress];
  }

  /** Letters the remaining target words still need (with repeats), for spawns. */
  function neededLetters() {
    const letters = [];
    for (let i = state.wordIndex; i < state.words.length; i += 1) {
      const word = state.words[i];
      const from = i === state.wordIndex ? state.wordProgress : 0;
      for (let j = from; j < word.length; j += 1) letters.push(word[j]);
    }
    return letters;
  }

  function spawnInterval() {
    return Math.max(
      SPAWN.minInterval,
      SPAWN.firstInterval * SPAWN.perRound ** (state.round - 1),
    );
  }

  function fallSpeed() {
    return Math.min(FALL.max, FALL.base + FALL.perRound * (state.round - 1));
  }

  function spawnLetter() {
    const needed = neededLetters();
    const next = nextNeededLetter();
    const roll = random();
    let letter;
    if (next !== '' && roll < 0.4) {
      // The next letter the current word needs turns up often, so the player
      // is rarely stuck waiting for one tile while the well fills.
      letter = next;
    } else if (needed.length > 0 && roll < 0.75) {
      letter = needed[Math.floor(random() * needed.length)];
    } else {
      letter = fillerLetter(random);
    }
    const column = Math.floor(random() * WELL.columns);
    falling.push({
      letter,
      column,
      x: columnX(column),
      y: WELL.top,
      speed: fallSpeed(),
      born: state.elapsed,
    });
  }

  /**
   * Finishing a word blasts the junk: every tile in the well that no remaining
   * target word needs anymore is cleared. This is the player's way to drain
   * the well — without it, even perfect play drowns in letters it cannot use.
   */
  function clearJunk() {
    const needed = new Set(neededLetters());
    for (const column of columns) {
      for (let i = column.length - 1; i >= 0; i -= 1) {
        if (!needed.has(column[i].letter)) column.splice(i, 1);
      }
    }
    for (let i = falling.length - 1; i >= 0; i -= 1) {
      if (!needed.has(falling[i].letter)) falling.splice(i, 1);
    }
  }

  function startRound(round) {
    state.round = round;
    state.words = pickRoundWords(random, round);
    state.wordIndex = 0;
    state.wordProgress = 0;
    state.spawnTimer = spawnInterval();
    state.lastGain = 0;
    state.lastGainKind = '';
  }

  function reset() {
    for (const column of columns) column.length = 0;
    falling.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.streak = 0;
    state.combo = 1;
    state.bestCombo = 1;
    state.wordsDone = 0;
    state.lettersDone = 0;
    state.elapsed = 0;
    state.over = false;
    state.won = false;
    state.shake = 0;
    state.flashColumn = -1;
    state.flashTimer = 0;
    startRound(1);
  }

  /** The lowest stacked or falling tile carrying `letter`, or null. */
  function findTile(letter) {
    let found = null;
    for (const column of columns) {
      for (let i = 0; i < column.length; i += 1) {
        const tile = column[i];
        if (tile.letter !== letter) continue;
        if (found === null || tile.y > found.tile.y) found = { tile, column, index: i, falling: false };
      }
    }
    for (let i = 0; i < falling.length; i += 1) {
      const tile = falling[i];
      if (tile.letter !== letter) continue;
      if (found === null || tile.y > found.tile.y) found = { tile, column: tile.column, index: i, falling: true };
    }
    return found;
  }

  function removeTile(found) {
    if (found.falling) falling.splice(found.index, 1);
    else found.column.splice(found.index, 1);
  }

  /**
   * The player offers `letter` (a key press or a clicked tile). Collecting the
   * next letter the current word needs scores and advances the word; anything
   * else breaks the combo. Returns the event flags.
   */
  function collect(letter) {
    if (state.over || state.won) return 0;
    const needed = nextNeededLetter();
    if (letter !== needed) {
      state.streak = 0;
      state.combo = 1;
      state.shake = 0.25;
      return EVENT_WRONG;
    }
    const found = findTile(letter);
    if (found === null) {
      state.streak = 0;
      state.combo = 1;
      state.shake = 0.25;
      return EVENT_WRONG;
    }
    removeTile(found);
    state.lettersDone += 1;
    state.streak += 1;
    state.combo = Math.min(COMBO.max, 1 + Math.floor(state.streak / COMBO.perStreak));
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    const gain = SCORE.letter * state.combo;
    state.score += gain;
    state.lastGain = gain;
    state.lastGainKind = 'letter';
    state.wordProgress += 1;
    let events = EVENT_COLLECT;
    if (state.wordProgress >= currentWord().length) {
      const wordGain = SCORE.word + SCORE.wordPerRound * state.round;
      state.score += wordGain;
      state.lastGain = wordGain;
      state.lastGainKind = 'word';
      state.wordsDone += 1;
      state.wordIndex += 1;
      state.wordProgress = 0;
      events |= EVENT_WORD;
      if (state.wordIndex >= state.words.length) {
        const roundGain = SCORE.round * state.round;
        const nextRound = state.round + 1;
        events |= EVENT_ROUND;
        if (state.round >= MAX_ROUND) {
          state.won = true;
          events |= EVENT_WIN;
        } else {
          startRound(nextRound);
        }
        state.score += roundGain;
        state.lastGain = roundGain;
        state.lastGainKind = 'round';
      }
      clearJunk();
    }
    return events;
  }

  /** One fixed step. Falling tiles drop; landed tiles stack; a column that
   * crosses the danger line costs a life and is cleared. */
  function step(dt) {
    let events = 0;
    if (state.over || state.won) return events;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flashTimer > 0) {
      state.flashTimer -= dt;
      if (state.flashTimer <= 0) state.flashColumn = -1;
    }
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnLetter();
      state.spawnTimer += spawnInterval();
    }
    for (let i = falling.length - 1; i >= 0; i -= 1) {
      const tile = falling[i];
      tile.y += tile.speed * dt;
      const stack = columns[tile.column];
      const restY = stackTileY(stack.length);
      if (tile.y >= restY) {
        tile.y = restY;
        falling.splice(i, 1);
        stack.push({ letter: tile.letter, column: tile.column, x: tile.x, y: tile.y });
        if (columnHeight(stack) >= 8) {
          state.lives -= 1;
          state.streak = 0;
          state.combo = 1;
          state.flashColumn = tile.column;
          state.flashTimer = 0.6;
          stack.length = 0;
          events |= EVENT_OVERFLOW;
          if (state.lives <= 0) {
            state.over = true;
            events |= EVENT_OVER;
            return events;
          }
        }
      }
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    collect,
    currentWord,
    nextNeededLetter,
    findTile,
    startRound,
  };
}
