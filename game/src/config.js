// WordForge — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** A heat lasts this long, in seconds; a game is three heats. */
export const HEAT_SECONDS = 75;

/** How many letter tiles the forge deals each heat. */
export const RACK_SIZE = 9;

/** Shortest word the forge accepts. */
export const MIN_WORD = 3;

/** Swaps allowed per heat: trade one tile for a fresh letter. */
export const SWAPS_PER_HEAT = 2;

/** Base points: a word scores 10 x length^2, times the combo multiplier. */
export const WORD_BASE = 10;

/** Bonus for using every tile of the rack in a single word. */
export const MASTERWORK_BONUS = 500;

/** Combo multipliers: index = consecutive valid words, capped at the last step. */
export const COMBO_STEPS = [1, 2, 3, 4, 5];

/** The three heats, in order: name, twist, and the line the how-to panel shows. */
export const HEATS = [
  {
    name: 'Kindling',
    twist: 'none',
    blurb: 'Plain forge — any word of 3+ letters counts.',
  },
  {
    name: 'Cursed Letter',
    twist: 'cursed',
    blurb: 'Every word must carry the CURSED letter, or the anvil rejects it.',
  },
  {
    name: 'Golden Letter',
    twist: 'golden',
    blurb: 'Words holding the GOLDEN letter score double.',
  },
];

/** Rank titles by final score. */
export const RANKS = [
  { at: 0, title: 'Apprentice' },
  { at: 400, title: 'Journeyman' },
  { at: 900, title: 'Smith' },
  { at: 1500, title: 'Master Smith' },
  { at: 2400, title: 'Grand Forger' },
];

/** The rack's tile geometry, shared by the renderer and the mouse input. */
export const TILE = { size: 88, gap: 12, y: 400 };

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'wordforge.best';

export const PALETTE = {
  backdrop: '#171009',
  ember: '#2b1a0c',
  panel: '#241708',
  panelEdge: '#6b4423',
  tile: '#f4e3c2',
  tileUsed: '#8a6f4d',
  tileGold: '#ffd94d',
  tileCursed: '#b678ff',
  tileText: '#2a1a08',
  text: '#f7ead0',
  muted: '#c9a06a',
  accent: '#ff9a3c',
  good: '#7ddc7d',
  bad: '#ff6b5e',
  bar: '#3a2412',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
