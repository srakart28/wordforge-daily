// WordForge state and rules: racks, heats, scoring, combos, feedback. Pure logic —
// no canvas, no DOM — so the same code runs the live game and the screenshot
// scenes, and the rules can be tested headlessly.
import {
  COMBO_STEPS,
  HEAT_SECONDS,
  HEATS,
  MASTERWORK_BONUS,
  MIN_WORD,
  RACK_SIZE,
  SWAPS_PER_HEAT,
  WORD_BASE,
} from './config.js';
import { LEXICON, LONG_WORDS, NINE_WORDS } from './lexicon.js';

export const FEEDBACK = {
  FORGED: 'forged',
  TOO_SHORT: 'too-short',
  NOT_A_WORD: 'not-a-word',
  NOT_IN_RACK: 'not-in-rack',
  ALREADY: 'already',
  NEEDS_CURSED: 'needs-cursed',
};

/** Letters the forge deals from when it tops a rack up. */
const FILLER_LETTERS = 'AEIOUAEIOUBCDFGHJKLMNPRSTVWXZ';

/**
 * Deal a rack of RACK_SIZE letters: start from one long word (so a good word is
 * always in reach), shuffle it, then top up with filler letters weighted toward
 * vowels. Returns the letters and the seed word they came from.
 */
export function dealRack(random) {
  const seedWord = random.pick(LONG_WORDS);
  const letters = seedWord.split('');
  while (letters.length < RACK_SIZE) {
    letters.push(FILLER_LETTERS[random.int(FILLER_LETTERS.length)]);
  }
  return { letters: random.shuffled(letters), seedWord };
}

/** A rack built to hold one exact word (used by the MASTERWORK screenshot scene). */
export function rackFromWord(word) {
  return word.split('');
}

/** Count how many of each letter a list holds. */
function letterCounts(letters) {
  const counts = new Map();
  for (const letter of letters) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}

/** True when `word` can be built from `rack` (each tile used at most once). */
export function fitsRack(word, rack) {
  const available = letterCounts(rack);
  for (const letter of word) {
    const left = available.get(letter) ?? 0;
    if (left === 0) return false;
    available.set(letter, left - 1);
  }
  return true;
}

/** Points for a word of `length` at combo step `combo` (0-based streak). */
export function wordPoints(length, combo, golden) {
  const step = COMBO_STEPS[Math.min(combo, COMBO_STEPS.length - 1)];
  let points = WORD_BASE * length * length * step;
  if (golden) points *= 2;
  return points;
}

/**
 * A fresh game: three heats, each with its own rack, twist letter and timer.
 * The twist letters are picked from the rack itself so the rule is always
 * playable: the cursed letter is one the rack holds, the golden letter too.
 */
export function createForge(random) {
  const heats = HEATS.map((heat, index) => {
    const { letters, seedWord } = dealRack(random);
    const twistLetter = letters[random.int(letters.length)];
    return {
      ...heat,
      index,
      letters,
      seedWord,
      twistLetter,
      secondsLeft: HEAT_SECONDS,
      swapsLeft: SWAPS_PER_HEAT,
      forged: [],
    };
  });
  return {
    random,
    heats,
    heatIndex: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    wordsForged: 0,
    bestWord: null,
    bestWordPoints: 0,
    masterworks: 0,
    current: '',
    usedTiles: [],
    feedback: null,
    feedbackWord: '',
    feedbackPoints: 0,
    over: false,
  };
}

/** The heat being played right now. */
export function currentHeat(forge) {
  return forge.heats[forge.heatIndex];
}

/** Tiles not yet spent on the word being typed. */
export function freeTiles(forge) {
  const heat = currentHeat(forge);
  return heat.letters.map((letter, index) => ({
    letter,
    used: forge.usedTiles.includes(index),
  }));
}

/** Type a letter: takes the first free tile holding it, if there is one. */
export function typeLetter(forge, letter) {
  const heat = currentHeat(forge);
  for (let index = 0; index < heat.letters.length; index += 1) {
    if (heat.letters[index] === letter && !forge.usedTiles.includes(index)) {
      forge.usedTiles.push(index);
      forge.current += letter;
      forge.feedback = null;
      return true;
    }
  }
  return false;
}

/** Take back the last typed letter. */
export function backspace(forge) {
  if (forge.usedTiles.length === 0) return;
  forge.usedTiles.pop();
  forge.current = forge.current.slice(0, -1);
  forge.feedback = null;
}

/** Swap one random tile for a fresh letter, if swaps remain. */
export function swapTile(forge) {
  const heat = currentHeat(forge);
  if (heat.swapsLeft <= 0 || forge.over) return false;
  const index = forge.random.int(heat.letters.length);
  let fresh = FILLER_LETTERS[forge.random.int(FILLER_LETTERS.length)];
  while (fresh === heat.letters[index]) {
    fresh = FILLER_LETTERS[forge.random.int(FILLER_LETTERS.length)];
  }
  heat.letters[index] = fresh;
  heat.swapsLeft -= 1;
  // A swap clears the word in progress: the tiles it used may be gone.
  forge.current = '';
  forge.usedTiles = [];
  forge.feedback = null;
  return true;
}

/** The cursed letter of this heat, or null when the heat has no curse. */
export function cursedLetter(forge) {
  const heat = currentHeat(forge);
  return heat.twist === 'cursed' ? heat.twistLetter : null;
}

/** The golden letter of this heat, or null when the heat has none. */
export function goldenLetter(forge) {
  const heat = currentHeat(forge);
  return heat.twist === 'golden' ? heat.twistLetter : null;
}

/**
 * Forge the word in progress. Returns a feedback record; a valid word scores,
 * grows the combo, and is logged on the heat. An invalid word cools the anvil:
 * the combo resets to zero.
 */
export function submitWord(forge) {
  const heat = currentHeat(forge);
  const word = forge.current;
  const fail = (kind) => {
    forge.combo = 0;
    forge.feedback = kind;
    forge.feedbackWord = word;
    forge.feedbackPoints = 0;
    forge.current = '';
    forge.usedTiles = [];
    return { ok: false, kind, word, points: 0 };
  };
  if (word.length < MIN_WORD) return fail(FEEDBACK.TOO_SHORT);
  if (!fitsRack(word, heat.letters)) return fail(FEEDBACK.NOT_IN_RACK);
  if (!LEXICON.has(word)) return fail(FEEDBACK.NOT_A_WORD);
  if (heat.forged.some((entry) => entry.word === word)) return fail(FEEDBACK.ALREADY);
  const cursed = cursedLetter(forge);
  if (cursed !== null && !word.includes(cursed)) return fail(FEEDBACK.NEEDS_CURSED);
  const golden = goldenLetter(forge) !== null && word.includes(goldenLetter(forge));
  let points = wordPoints(word.length, forge.combo, golden);
  const masterwork = word.length === RACK_SIZE;
  if (masterwork) points += MASTERWORK_BONUS;
  forge.score += points;
  forge.wordsForged += 1;
  forge.combo += 1;
  forge.bestCombo = Math.max(forge.bestCombo, forge.combo);
  if (points > forge.bestWordPoints) {
    forge.bestWord = word;
    forge.bestWordPoints = points;
  }
  if (masterwork) forge.masterworks += 1;
  heat.forged.push({ word, points, masterwork, golden });
  forge.feedback = FEEDBACK.FORGED;
  forge.feedbackWord = word;
  forge.feedbackPoints = points;
  const spent = forge.usedTiles.slice();
  forge.current = '';
  forge.usedTiles = [];
  // A forged word burns only the tiles it used: fresh letters take their place,
  // and the heat's twist letter is always kept in the rack so its rule stays
  // playable.
  for (const index of spent) {
    heat.letters[index] = FILLER_LETTERS[forge.random.int(FILLER_LETTERS.length)];
  }
  if (heat.twist !== 'none' && !heat.letters.includes(heat.twistLetter)) {
    heat.letters[forge.random.int(heat.letters.length)] = heat.twistLetter;
  }
  return { ok: true, kind: FEEDBACK.FORGED, word, points, masterwork, golden };
}

/** Advance the heat timer; when it hits zero, move to the next heat or end. */
export function tick(forge, seconds) {
  if (forge.over) return;
  const heat = currentHeat(forge);
  heat.secondsLeft = Math.max(0, heat.secondsLeft - seconds);
  if (heat.secondsLeft > 0) return;
  forge.current = '';
  forge.usedTiles = [];
  forge.feedback = null;
  if (forge.heatIndex + 1 < forge.heats.length) {
    forge.heatIndex += 1;
    forge.combo = 0;
  } else {
    forge.over = true;
  }
}

/** The rank title a final score earns. */
export function rankFor(score, ranks) {
  let title = ranks[0].title;
  for (const rank of ranks) {
    if (score >= rank.at) title = rank.title;
  }
  return title;
}

/** A random nine-letter word, for the MASTERWORK scene. */
export function pickNineWord(random) {
  return random.pick(NINE_WORDS);
}
