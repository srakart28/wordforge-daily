// The screenshot scenes behind ?shot=howto|play|masterwork|end. Each one plays the
// real rules forward — typing letters and forging words through the same functions
// the live game uses — from a fixed seed, so the same seed always gives the same
// frame.
import { createRandom } from './random.js';
import {
  backspace,
  createForge,
  currentHeat,
  cursedLetter,
  fitsRack,
  submitWord,
  tick,
  typeLetter,
} from './forge.js';
import { LEXICON } from './lexicon.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Type a word letter by letter, then forge it. */
function forgeWord(forge, word) {
  for (const letter of word) {
    if (!typeLetter(forge, letter)) return false;
  }
  const result = submitWord(forge);
  return result.ok;
}

/**
 * Forge the best words the current rack allows, up to `max`: the longest words
 * first, re-checking the rack after every forge (a forge burns its tiles and
 * fresh letters take their place). Respects the heat's cursed letter.
 */
function forgeBest(forge, max) {
  let forged = 0;
  while (forged < max) {
    const heat = currentHeat(forge);
    const cursed = cursedLetter(forge);
    const candidates = [...LEXICON]
      .filter((word) => word.length >= 3 && word.length <= 6)
      .filter((word) => fitsRack(word, heat.letters))
      .filter((word) => !heat.forged.some((entry) => entry.word === word))
      .filter((word) => cursed === null || word.includes(cursed))
      .sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
    if (candidates.length === 0) break;
    if (!forgeWord(forge, candidates[0])) break;
    forged += 1;
  }
  while (forge.current.length > 0) backspace(forge);
  return forged;
}

/**
 * Set `forge` to the named scene (howto, play, masterwork or end; any other name
 * is howto) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, forge) {
  if (name === 'play') {
    const heat = currentHeat(forge);
    const rack = ['F', 'O', 'R', 'G', 'E', 'A', 'S', 'T', 'H'];
    // Each word forges from the same full rack: the tiles a forge burns are
    // dealt fresh, so the rack is reset between the scripted words.
    heat.letters = rack.slice();
    forgeWord(forge, 'FORGE');
    heat.letters = rack.slice();
    forgeWord(forge, 'HEAT');
    heat.letters = rack.slice();
    forgeWord(forge, 'FEAST');
    heat.secondsLeft = 47;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'masterwork') {
    forge.heatIndex = 2;
    const heat = currentHeat(forge);
    heat.letters = ['W', 'O', 'R', 'D', 'S', 'M', 'I', 'T', 'H'];
    heat.twistLetter = 'O';
    forge.score = 1450;
    forge.wordsForged = 9;
    forge.bestWord = 'FORGING';
    forge.bestWordPoints = 640;
    forge.bestCombo = 4;
    forge.combo = 2;
    forgeWord(forge, 'WORDSMITH');
    heat.secondsLeft = 58;
    return { screen: SCREEN_PLAY, best: 1450 };
  }
  if (name === 'end') {
    for (let heat = 0; heat < 3; heat += 1) {
      forgeBest(forge, 6);
      tick(forge, 75);
    }
    return { screen: SCREEN_OVER, best: 0 };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

/** A fresh forge for a shot, from the scene's seed. */
export function forgeForShot(seed) {
  return createForge(createRandom(seed));
}
