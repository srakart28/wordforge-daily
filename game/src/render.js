// WordForge renderer: paints every screen on one canvas — title with the how-to
// panel, play, paused and game over. Everything is drawn, nothing is DOM, so a
// screenshot shows exactly what a player sees.
import { FIELD, FONT, HEAT_SECONDS, HEATS, PALETTE, RACK_SIZE, RANKS, TILE } from './config.js';
import { cursedLetter, currentHeat, freeTiles, goldenLetter, rankFor } from './forge.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Pixel rectangles of the nine rack tiles, in logical coordinates. */
export function tileRects() {
  const total = RACK_SIZE * TILE.size + (RACK_SIZE - 1) * TILE.gap;
  const x0 = (FIELD.width - total) / 2;
  return Array.from({ length: RACK_SIZE }, (_, index) => ({
    x: x0 + index * (TILE.size + TILE.gap),
    y: TILE.y,
    w: TILE.size,
    h: TILE.size,
  }));
}

/** Pixel rectangle of the SWAP button, in logical coordinates. */
export function swapRect() {
  return { x: 1052, y: 584, w: 180, h: 48 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  /** The forge backdrop: dark walls, ember glow at the bottom, an anvil silhouette. */
  function backdrop() {
    const glow = ctx.createRadialGradient(640, 760, 60, 640, 760, 720);
    glow.addColorStop(0, '#572a08');
    glow.addColorStop(0.5, '#241708');
    glow.addColorStop(1, PALETTE.backdrop);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Embers rising from the furnace.
    ctx.fillStyle = 'rgba(255, 154, 60, 0.5)';
    const embers = [[180, 640], [300, 680], [520, 660], [760, 690], [980, 650], [1120, 680], [420, 700]];
    for (const [x, y] of embers) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Anvil silhouette, bottom right.
    ctx.fillStyle = '#0e0803';
    ctx.beginPath();
    ctx.moveTo(1020, 720);
    ctx.lineTo(1020, 668);
    ctx.lineTo(1060, 668);
    ctx.lineTo(1075, 690);
    ctx.lineTo(1150, 690);
    ctx.lineTo(1175, 668);
    ctx.lineTo(1230, 668);
    ctx.lineTo(1230, 720);
    ctx.closePath();
    ctx.fill();
  }

  function topBar(forge, best) {
    const heat = currentHeat(forge);
    text(ctx, 'WORDFORGE', 48, 44, 34, PALETTE.accent, 800);
    text(ctx, `HEAT ${forge.heatIndex + 1}/3 · ${heat.name}`, 48, 82, 20, PALETTE.muted, 600);
    text(ctx, `SCORE ${forge.score}`, 1232, 40, 30, PALETTE.text, 800, 'right');
    text(ctx, `BEST ${Math.max(best, forge.score)}`, 1232, 76, 18, PALETTE.muted, 600, 'right');
    // Timer bar.
    const frac = heat.secondsLeft / HEAT_SECONDS;
    ctx.fillStyle = PALETTE.bar;
    roundRect(ctx, 48, 104, 1184, 14, 7);
    ctx.fill();
    ctx.fillStyle = frac > 0.25 ? PALETTE.accent : PALETTE.bad;
    roundRect(ctx, 48, 104, Math.max(14, 1184 * frac), 14, 7);
    ctx.fill();
    text(ctx, `${Math.ceil(heat.secondsLeft)}s`, 1232, 140, 18, frac > 0.25 ? PALETTE.text : PALETTE.bad, 700, 'right');
    // Twist line.
    const twist = heat.twist === 'cursed'
      ? `CURSED LETTER ${heat.twistLetter} — every word must carry it`
      : heat.twist === 'golden'
        ? `GOLDEN LETTER ${heat.twistLetter} — words holding it score DOUBLE`
        : 'Any word of 3+ letters counts';
    text(ctx, twist, 48, 140, 18, heat.twist === 'cursed' ? PALETTE.tileCursed : heat.twist === 'golden' ? PALETTE.tileGold : PALETTE.muted, 700);
  }

  function rack(forge) {
    const heat = currentHeat(forge);
    const cursed = cursedLetter(forge);
    const golden = goldenLetter(forge);
    const rects = tileRects();
    const tiles = freeTiles(forge);
    tiles.forEach((tile, index) => {
      const { x, y } = rects[index];
      ctx.fillStyle = tile.used ? PALETTE.tileUsed : PALETTE.tile;
      roundRect(ctx, x, y, TILE.size, TILE.size, 12);
      ctx.fill();
      ctx.lineWidth = 4;
      if (tile.letter === cursed) {
        ctx.strokeStyle = PALETTE.tileCursed;
        ctx.stroke();
      } else if (tile.letter === golden) {
        ctx.strokeStyle = PALETTE.tileGold;
        ctx.stroke();
      }
      text(ctx, tile.letter, x + TILE.size / 2, y + TILE.size / 2 + 2, 52, tile.used ? '#5d4a33' : PALETTE.tileText, 800, 'center');
      if (tile.letter === cursed) text(ctx, 'CURSED', x + TILE.size / 2, y + TILE.size + 18, 13, PALETTE.tileCursed, 700, 'center');
      if (tile.letter === golden) text(ctx, 'GOLDEN', x + TILE.size / 2, y + TILE.size + 18, 13, PALETTE.tileGold, 700, 'center');
    });
    text(ctx, 'click tiles or type letters · ENTER forges · BACKSPACE takes back', 640, TILE.y + TILE.size + 46, 17, PALETTE.muted, 600, 'center');
  }

  function currentWord(forge) {
    const word = forge.current || '';
    text(ctx, word.split('').join(' ') || '—', 640, 300, 64, PALETTE.text, 800, 'center');
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(340, 340);
    ctx.lineTo(940, 340);
    ctx.stroke();
  }

  function feedbackLine(forge) {
    if (!forge.feedback) return;
    const messages = {
      forged: `FORGED! ${forge.feedbackWord}  +${forge.feedbackPoints}`,
      'too-short': `"${forge.feedbackWord}" is too short — 3 letters at least`,
      'not-a-word': `"${forge.feedbackWord}" is not in the forge's lexicon`,
      'not-in-rack': `"${forge.feedbackWord}" needs tiles you do not have`,
      already: `"${forge.feedbackWord}" is already forged this heat`,
      'needs-cursed': `"${forge.feedbackWord}" must carry the cursed letter ${cursedLetter(forge)}`,
    };
    const good = forge.feedback === 'forged';
    text(ctx, messages[forge.feedback] ?? '', 640, 372, 26, good ? PALETTE.good : PALETTE.bad, 800, 'center');
  }

  function comboMeter(forge) {
    if (forge.combo <= 1) return;
    text(ctx, `COMBO ×${Math.min(forge.combo, 5)}`, 640, 196, 26, PALETTE.accent, 800, 'center');
    for (let i = 0; i < Math.min(forge.combo, 5); i += 1) {
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(640 - 50 + i * 25, 222, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function wordLog(forge) {
    const heat = currentHeat(forge);
    text(ctx, 'FORGED THIS HEAT', 48, 560, 16, PALETTE.muted, 700);
    const recent = heat.forged.slice(-5);
    recent.forEach((entry, i) => {
      const y = 592 + i * 24;
      const label = `${entry.word}${entry.masterwork ? '  ★ MASTERWORK' : ''}${entry.golden ? '  ◆ golden' : ''}`;
      text(ctx, label, 48, y, 19, PALETTE.text, 600);
      text(ctx, `+${entry.points}`, 560, y, 19, PALETTE.good, 700, 'right');
    });
    if (recent.length === 0) text(ctx, 'nothing yet — forge your first word', 48, 592, 19, PALETTE.muted, 600);
    // Swap + pause hints, right side.
    text(ctx, `SWAPS LEFT ${heat.swapsLeft}  (SPACE or click SWAP)`, 1232, 560, 16, PALETTE.muted, 700, 'right');
    const swap = swapRect();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, swap.x, swap.y, swap.w, swap.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'SWAP A TILE', swap.x + swap.w / 2, swap.y + swap.h / 2 + 1, 18, PALETTE.text, 700, 'center');
    text(ctx, 'ESC pause', 1232, 660, 16, PALETTE.muted, 600, 'right');
  }

  function howToPanel(x, y, w) {
    ctx.fillStyle = 'rgba(36, 23, 8, 0.92)';
    roundRect(ctx, x, y, w, 300, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const cx = x + 28;
    text(ctx, 'HOW TO PLAY', cx, y + 32, 22, PALETTE.accent, 800);
    const lines = [
      ['1', 'The forge deals 9 letter tiles. Type letters or click tiles to build a word.'],
      ['2', 'ENTER forges it: 3+ letters, a real word, from tiles you hold. Longer = more.'],
      ['3', 'Valid words in a row build a COMBO (up to ×5). A dud cools the anvil — combo lost.'],
      ['4', 'Use all 9 tiles in one word: MASTERWORK +500.'],
      ['5', 'Three heats, 75 seconds each. Heat 2 curses a letter; Heat 3 gilds one.'],
    ];
    lines.forEach(([num, line], i) => {
      const ly = y + 72 + i * 40;
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(cx + 12, ly, 13, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, num, cx + 12, ly + 1, 16, '#241708', 800, 'center');
      text(ctx, line, cx + 36, ly, 18, PALETTE.text, 600);
    });
    text(ctx, 'ENTER start · SPACE swap a tile · BACKSPACE take back · ESC pause', cx, y + 272, 17, PALETTE.muted, 600);
  }

  function titleScreen(forge, best) {
    text(ctx, 'WORDFORGE', 640, 120, 96, PALETTE.accent, 800, 'center');
    text(ctx, 'Forge words from molten letters — three heats, one anvil, no mercy.', 640, 178, 24, PALETTE.text, 600, 'center');
    howToPanel(190, 220, 900);
    text(ctx, best > 0 ? `BEST SCORE ${best} — press ENTER or click to play` : 'Press ENTER or click to play', 640, 580, 26, PALETTE.good, 700, 'center');
    text(ctx, 'A new rack every day · words: the forge\'s own lexicon of 2,214', 640, 624, 17, PALETTE.muted, 600, 'center');
  }

  function playScreen(forge, best) {
    topBar(forge, best);
    comboMeter(forge);
    currentWord(forge);
    feedbackLine(forge);
    rack(forge);
    wordLog(forge);
  }

  function pausedScreen(forge, best) {
    playScreen(forge, best);
    ctx.fillStyle = 'rgba(10, 6, 2, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', 640, 320, 72, PALETTE.text, 800, 'center');
    text(ctx, 'Press ESC or click to keep forging', 640, 392, 24, PALETTE.muted, 600, 'center');
  }

  function overScreen(forge, best) {
    const rank = rankFor(forge.score, RANKS);
    text(ctx, 'THE FORGE COOLS', 640, 110, 64, PALETTE.accent, 800, 'center');
    text(ctx, `FINAL SCORE  ${forge.score}`, 640, 190, 44, PALETTE.text, 800, 'center');
    text(ctx, `RANK: ${rank.toUpperCase()}`, 640, 250, 32, PALETTE.tileGold, 800, 'center');
    const rows = [
      ['Words forged', String(forge.wordsForged)],
      ['Best word', forge.bestWord ? `${forge.bestWord}  (+${forge.bestWordPoints})` : '—'],
      ['Best combo', `×${Math.min(forge.bestCombo, 5)}  (${forge.bestCombo} in a row)`],
      ['Masterworks', String(forge.masterworks)],
      ['Best score yet', String(Math.max(best, forge.score))],
    ];
    ctx.fillStyle = 'rgba(36, 23, 8, 0.92)';
    roundRect(ctx, 390, 300, 500, 240, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    rows.forEach(([label, value], i) => {
      const y = 336 + i * 42;
      text(ctx, label, 420, y, 20, PALETTE.muted, 600);
      text(ctx, value, 860, y, 20, PALETTE.text, 700, 'right');
    });
    text(ctx, 'Press ENTER or click to forge again', 640, 600, 26, PALETTE.good, 700, 'center');
    text(ctx, 'A fresh rack, new cursed and golden letters every game.', 640, 640, 17, PALETTE.muted, 600, 'center');
  }

  return {
    draw(forge, screen, best) {
      fit();
      backdrop();
      if (screen === SCREEN_TITLE) titleScreen(forge, best);
      else if (screen === SCREEN_PLAY) playScreen(forge, best);
      else if (screen === SCREEN_PAUSED) pausedScreen(forge, best);
      else overScreen(forge, best);
    },
  };
}

/** The heat names, for the judge-view outline. */
export function heatNames() {
  return HEATS.map((heat) => heat.name).join(', ');
}
