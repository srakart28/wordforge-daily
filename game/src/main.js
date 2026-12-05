// WordForge boot and the one loop: input is drained every frame, the heat timer
// advances in real time, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the dealt racks. ?shot=howto|play|masterwork|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { backspace, createForge, submitWord, swapTile, tick, typeLetter } from './forge.js';
import { ACTION, createInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { forgeForShot, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const forge = forgeForShot(seed);
  const scene = stageShot(name, forge);
  let painted = 0;
  function paint() {
    renderer.draw(forge, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const forge = createForge(createRandom(seed));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  /**
   * The seed a new game deals from: the ?seed= of the URL when one was given
   * (so the same seed always gives the same game), else a fresh random seed.
   */
  function nextSeed() {
    return Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
  }

  // Screen readers (and anyone watching the page's text) hear the screen changes
  // and each forged word.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    const fresh = createForge(createRandom(nextSeed()));
    forge.heats = fresh.heats;
    forge.heatIndex = 0;
    forge.score = 0;
    forge.combo = 0;
    forge.bestCombo = 0;
    forge.wordsForged = 0;
    forge.bestWord = null;
    forge.bestWordPoints = 0;
    forge.masterworks = 0;
    forge.current = '';
    forge.usedTiles = [];
    forge.feedback = null;
    forge.over = false;
    screen = SCREEN_PLAY;
    announce('Playing. Three heats, 75 seconds each.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (forge.score > best) {
      best = forge.score;
      saveBest(best);
    }
    announce(`Game over. Score ${forge.score}. Best ${best}.`);
  }

  function handle(action) {
    if (action.letter !== undefined) {
      if (screen === SCREEN_PLAY) typeLetter(forge, action.letter);
      return;
    }
    if (action.tile !== undefined) {
      if (screen !== SCREEN_PLAY) return;
      const heat = forge.heats[forge.heatIndex];
      const letter = heat.letters[action.tile];
      if (letter !== undefined && !forge.usedTiles.includes(action.tile)) {
        forge.usedTiles.push(action.tile);
        forge.current += letter;
        forge.feedback = null;
      } else if (forge.usedTiles.includes(action.tile)) {
        // Clicking a used tile takes back the letters typed after it.
        const at = forge.usedTiles.indexOf(action.tile);
        forge.usedTiles = forge.usedTiles.slice(0, at);
        forge.current = forge.current.slice(0, at);
        forge.feedback = null;
      }
      return;
    }
    switch (action.action) {
      case ACTION.CONFIRM:
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        else if (screen === SCREEN_PLAY) {
          const result = submitWord(forge);
          if (result.ok) announce(`Forged ${result.word} for ${result.points} points.`);
          else announce(`Not forged: ${forge.feedback}.`);
        }
        break;
      case ACTION.TAP:
        // A click on empty space starts from the title or results, resumes from
        // pause, and does nothing mid-play (so a stray click never forges).
        if (screen === SCREEN_TITLE) startGame();
        else if (screen === SCREEN_OVER) startGame();
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        break;
      case ACTION.BACKSPACE:
        if (screen === SCREEN_PLAY) backspace(forge);
        break;
      case ACTION.SWAP:
        if (screen === SCREEN_PLAY) swapTile(forge);
        break;
      case ACTION.PAUSE:
        if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
        else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
        break;
      default:
        break;
    }
  }

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    input.drain(handle);
    if (screen === SCREEN_PLAY) {
      tick(forge, elapsed);
      if (forge.over) endGame();
    }
    renderer.draw(forge, screen, best);
    requestAnimationFrame(frame);
  }

  canvas.focus();
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
