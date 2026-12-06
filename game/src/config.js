// WORDWELL — every tuning number and colour in one place. The playfield is a
// fixed 1280x800 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 800 };

// The well: 7 columns of falling letter tiles. Tiles are 132 wide, 60 tall with a
// 6px gap; they stack up from the well floor. The dashed danger line sits two
// tile rows below the well's top: a column whose stack crosses it costs a life.
export const WELL = {
  columns: 7,
  x0: 115,
  top: 148,
  floor: 744,
  tileWidth: 132,
  tileHeight: 60,
  gap: 6,
  dangerY: 280,
};

export const STEP = 1 / 60;
export const LIVES = 3;
export const WORDS_PER_ROUND = 6;
export const MAX_ROUND = 12;

// Letters fall one at a time per column; a new letter spawns on this interval,
// which shrinks every round so the well fills faster as words get longer.
export const SPAWN = { firstInterval: 1.3, perRound: 0.94, minInterval: 0.55 };
// Fall speed in px/s, growing a little every round.
export const FALL = { base: 58, perRound: 9, max: 150 };
// Chance a spawned letter is one the remaining target words still need.
export const NEEDED_LETTER_CHANCE = 0.65;

// Points: each collected letter pays 10 times the combo multiplier; finishing a
// word pays 50 plus 10 a round; clearing a round pays 100 a round. The combo
// climbs one step every 4 correct letters in a row and tops out at x5.
export const SCORE = { letter: 10, word: 50, wordPerRound: 10, round: 100 };
export const COMBO = { perStreak: 4, max: 5 };

export const PALETTE = {
  backdrop: '#0e2a2b',
  panel: '#14393b',
  panelEdge: '#2a5a5c',
  tray: '#0b2223',
  tile: '#f7ead1',
  tileEdge: '#d9c49a',
  tileText: '#22303a',
  tileNext: '#ffd166',
  tileNextEdge: '#e0a92e',
  tileNextText: '#3a2a00',
  danger: '#ef476f',
  ok: '#7bd88a',
  accent: '#ffd166',
  accentDim: '#e0a92e',
  text: '#f2ede0',
  muted: '#9db8b4',
  faint: '#6d8a86',
  wordDone: '#7bd88a',
  wordCurrent: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordwell.best';
