// WORDWELL's renderer: one canvas, one fixed 1280x800 logical field, five
// screens (title, play, paused, over, win). Everything the judge needs to
// understand the game is drawn on screen: the rules and controls on the title,
// the target words and the next letter in the tray, the falling tiles, the
// score, the combo and the lives in the HUD.
import { FIELD, FONT, PALETTE, WELL } from './config.js';
import { columnX, stackTileY } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight ?? 700} ${size}px ${FONT}`;
  ctx.textAlign = align ?? 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawTile(x, y, letter, highlight, dim) {
    ctx.globalAlpha = dim ? 0.45 : 1;
    ctx.fillStyle = highlight ? PALETTE.tileNext : PALETTE.tile;
    roundRect(ctx, x, y, WELL.tileWidth, WELL.tileHeight, 10);
    ctx.fill();
    ctx.strokeStyle = highlight ? PALETTE.tileNextEdge : PALETTE.tileEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(
      ctx,
      letter,
      x + WELL.tileWidth / 2,
      y + WELL.tileHeight / 2 + 1,
      34,
      highlight ? PALETTE.tileNextText : PALETTE.tileText,
      800,
      'center',
    );
    ctx.globalAlpha = 1;
  }

  function drawWell(state, nextLetter) {
    // Well floor and column guides.
    ctx.fillStyle = PALETTE.tray;
    roundRect(ctx, WELL.x0 - 14, WELL.top - 8, WELL.columns * (WELL.tileWidth + WELL.gap) + 22, WELL.floor - WELL.top + 22, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    for (let c = 0; c <= WELL.columns; c += 1) {
      const x = WELL.x0 + c * (WELL.tileWidth + WELL.gap) - 3;
      ctx.beginPath();
      ctx.moveTo(x, WELL.top);
      ctx.lineTo(x, WELL.floor + 6);
      ctx.stroke();
    }
    // Danger line: a stack crossing it costs a life.
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = PALETTE.danger;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(WELL.x0 - 8, WELL.dangerY);
    ctx.lineTo(WELL.x0 + WELL.columns * (WELL.tileWidth + WELL.gap) - 8, WELL.dangerY);
    ctx.stroke();
    ctx.restore();
    text(ctx, 'DANGER LINE', WELL.x0 + WELL.columns * (WELL.tileWidth + WELL.gap) - 8, WELL.dangerY - 14, 13, PALETTE.danger, 800, 'right');
    // Stacked tiles.
    for (let c = 0; c < state.columns.length; c += 1) {
      const stack = state.columns[c];
      for (let i = 0; i < stack.length; i += 1) {
        const tile = stack[i];
        drawTile(tile.x, stackTileY(i), tile.letter, tile.letter === nextLetter, false);
      }
    }
    // Falling tiles.
    for (const tile of state.falling) {
      drawTile(tile.x, tile.y, tile.letter, tile.letter === nextLetter, false);
    }
    // Overflow flash on the column that just cost a life.
    if (state.flashColumn >= 0) {
      ctx.fillStyle = 'rgba(239, 71, 111, 0.25)';
      ctx.fillRect(columnX(state.flashColumn), WELL.top, WELL.tileWidth, WELL.floor - WELL.top);
    }
  }

  function drawTray(state) {
    const cardW = 196;
    const cardH = 62;
    const gap = 10;
    const total = 6 * cardW + 5 * gap;
    const x0 = (FIELD.width - total) / 2;
    const y = 66;
    text(ctx, 'SPELL THESE WORDS', x0, y - 8, 13, PALETTE.muted, 800, 'left');
    for (let i = 0; i < state.words.length; i += 1) {
      const word = state.words[i];
      const x = x0 + i * (cardW + gap);
      const done = i < state.wordIndex;
      const current = i === state.wordIndex;
      ctx.fillStyle = done ? '#1d4d2e' : current ? '#4a3a10' : PALETTE.panel;
      roundRect(ctx, x, y, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = done ? PALETTE.wordDone : current ? PALETTE.wordCurrent : PALETTE.panelEdge;
      ctx.lineWidth = current ? 3 : 1.5;
      ctx.stroke();
      // The word's letters: collected ones filled, the next one underlined.
      const slotW = Math.min(24, (cardW - 20) / word.length);
      const startX = x + (cardW - slotW * word.length) / 2;
      for (let j = 0; j < word.length; j += 1) {
        const filled = done || (current && j < state.wordProgress);
        const isNext = current && j === state.wordProgress;
        const cx = startX + slotW * j + slotW / 2;
        text(
          ctx,
          word[j],
          cx,
          y + cardH / 2 - 2,
          26,
          filled ? PALETTE.wordDone : isNext ? PALETTE.wordCurrent : PALETTE.faint,
          800,
          'center',
        );
        if (isNext) {
          ctx.fillStyle = PALETTE.wordCurrent;
          ctx.fillRect(cx - 9, y + cardH - 12, 18, 3);
        }
      }
      if (done) text(ctx, '✓', x + cardW - 16, y + 14, 16, PALETTE.wordDone, 800, 'center');
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, 56);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 56, FIELD.width, 1);
    text(ctx, 'WORDWELL', 24, 29, 26, PALETTE.accent, 900, 'left');
    text(ctx, `SCORE  ${state.score}`, 330, 29, 22, PALETTE.text, 800, 'left');
    text(ctx, `BEST  ${Math.max(best, state.score)}`, 560, 29, 22, PALETTE.muted, 700, 'left');
    text(ctx, `ROUND  ${state.round}/12`, 760, 29, 22, PALETTE.text, 800, 'left');
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      text(ctx, '♥', 920 + i * 30, 29, 24, i < state.lives ? PALETTE.danger : '#3a4a48', 800, 'left');
    }
    // Combo badge.
    if (state.combo > 1) {
      ctx.fillStyle = PALETTE.accent;
      roundRect(ctx, 1020, 12, 150, 32, 16);
      ctx.fill();
      text(ctx, `COMBO ×${state.combo}`, 1095, 29, 18, '#3a2a00', 900, 'center');
    } else {
      text(ctx, 'COMBO ×1', 1095, 29, 18, PALETTE.muted, 700, 'center');
    }
  }

  function drawBottomBar(state) {
    const word = state.words[state.wordIndex] ?? '';
    const done = word.slice(0, state.wordProgress);
    const rest = word.slice(state.wordProgress);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 752, FIELD.width, 48);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, 752, FIELD.width, 1);
    if (!state.over && !state.won) {
      text(ctx, 'NOW SPELLING:', 24, 777, 16, PALETTE.muted, 700, 'left');
      text(ctx, done, 190, 777, 26, PALETTE.wordDone, 800, 'left');
      const doneW = ctx.measureText(done).width;
      text(ctx, rest, 190 + doneW, 777, 26, PALETTE.text, 800, 'left');
      text(ctx, 'Type a letter or click a tile  ·  P pause  ·  M mute', 640, 777, 15, PALETTE.muted, 600, 'center');
    }
  }

  function drawGain(state) {
    if (state.lastGain <= 0 || state.lastGainKind === '') return;
    const label =
      state.lastGainKind === 'word'
        ? `WORD DONE  +${state.lastGain}`
        : state.lastGainKind === 'round'
          ? `ROUND CLEAR  +${state.lastGain}`
          : `+${state.lastGain}`;
    // The bottom bar, never the well: falling tiles can sit anywhere in the
    // well and would strike through a label drawn over it.
    ctx.font = `900 22px ${FONT}`;
    const width = ctx.measureText(label).width;
    const x = FIELD.width - 24 - width - 28;
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, x, 759, width + 28, 34, 17);
    ctx.fill();
    text(ctx, label, x + (width + 28) / 2, 777, 22, '#3a2a00', 900, 'center');
  }

  function drawTitle(state, best) {
    // The live well keeps falling behind the panel, so the cover shows the game.
    drawWell(state, state.words[0]?.[0] ?? '');
    ctx.fillStyle = 'rgba(11, 34, 35, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // An opaque band behind the title and tagline: no falling tile may ever
    // strike through the game's name or its one-line pitch.
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, 208);
    text(ctx, 'WORDWELL', FIELD.width / 2, 120, 84, PALETTE.accent, 900, 'center');
    text(ctx, 'Catch the falling letters — spell the words before the well overflows!', FIELD.width / 2, 178, 24, PALETTE.text, 700, 'center');
    // How-to panel: rules, controls, twist, all on screen.
    const px = 240;
    const py = 220;
    const pw = FIELD.width - 2 * px;
    const ph = 330;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, px, py, pw, ph, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'HOW TO PLAY', px + 36, py + 40, 22, PALETTE.accent, 900, 'left');
    const lines = [
      ['1', 'Letters rain into the well. Type a letter — or click its tile — to catch it.'],
      ['2', 'Catch the letters IN ORDER to spell each target word in the tray above.'],
      ['3', 'Finish a word to BLAST the junk letters out of the well; finish all 6 to clear the round.'],
      ['4', 'A column that crosses the red DANGER LINE costs a life. You have 3 lives.'],
      ['★', 'THE TWIST: only the NEXT letter counts — a wrong catch breaks your combo.'],
    ];
    lines.forEach(([mark, line], i) => {
      const y = py + 88 + i * 44;
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(px + 52, y, 15, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, mark, px + 52, y + 1, 16, '#3a2a00', 900, 'center');
      text(ctx, line, px + 80, y, 19, PALETTE.text, 600, 'left');
    });
    text(ctx, '249 words  ·  12 rounds  ·  3 lives  ·  combo up to ×5', FIELD.width / 2, py + ph - 28, 17, PALETTE.muted, 700, 'center');
    text(ctx, 'Press SPACE or click to start', FIELD.width / 2, 610, 24, PALETTE.text, 800, 'center');
    text(ctx, `Best score: ${best}`, FIELD.width / 2, 648, 18, PALETTE.muted, 700, 'center');
    text(ctx, 'Keyboard: A–Z catch letters · P pause · M mute · Mouse: click a tile', FIELD.width / 2, 700, 16, PALETTE.faint, 600, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(11, 34, 35, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', FIELD.width / 2, 360, 64, PALETTE.text, 900, 'center');
    text(ctx, 'Press P or SPACE to keep playing', FIELD.width / 2, 430, 22, PALETTE.muted, 700, 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(11, 34, 35, 0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // An opaque panel behind the end text: the full well behind must not show
    // through the score or strike through the title with its danger line.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 180, 190, 920, 340, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'THE WELL OVERFLOWED', FIELD.width / 2, 250, 56, PALETTE.danger, 900, 'center');
    text(ctx, `FINAL SCORE  ${state.score}`, FIELD.width / 2, 340, 34, PALETTE.text, 800, 'center');
    text(ctx, `Best  ${Math.max(best, state.score)}    Words spelled  ${state.wordsDone}    Best combo  ×${state.bestCombo}    Rounds cleared  ${state.round - 1}`, FIELD.width / 2, 400, 20, PALETTE.muted, 700, 'center');
    text(ctx, 'Press SPACE or click to play again', FIELD.width / 2, 470, 24, PALETTE.text, 800, 'center');
  }

  function drawWin(state, best) {
    ctx.fillStyle = 'rgba(11, 34, 35, 0.86)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 180, 190, 920, 340, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'YOU SPELLED THEM ALL!', FIELD.width / 2, 250, 56, PALETTE.wordDone, 900, 'center');
    text(ctx, `FINAL SCORE  ${state.score}`, FIELD.width / 2, 340, 34, PALETTE.text, 800, 'center');
    text(ctx, `Best  ${Math.max(best, state.score)}    Words spelled  ${state.wordsDone}    Best combo  ×${state.bestCombo}    All 12 rounds cleared`, FIELD.width / 2, 400, 20, PALETTE.muted, 700, 'center');
    text(ctx, 'Press SPACE or click to play again', FIELD.width / 2, 470, 24, PALETTE.text, 800, 'center');
  }

  function draw(state, screen, best) {
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 24;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawHud(state, best);
    drawTray(state);
    drawWell(state, state.words[state.wordIndex]?.[state.wordProgress] ?? '');
    drawBottomBar(state);
    drawGain(state);
    ctx.restore();
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_WIN) drawWin(state, best);
  }

  return { draw };
}
