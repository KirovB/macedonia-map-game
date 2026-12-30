// Пелагониски крај — „Мозаикот на Хераклеја“ (Детска анимирана SVG загатка)
// Унифицирана балканска Toy-Diorama палета (#f5efe0, #f4b429, #1ca3d4, #3da84f),
// адаптација за 6–8 и 9–12 год., кумулативна ротација и копче Помош 💡.

import { sound } from '../audio/soundEngine.js';

const SOLVED_GRID = [
  { type: 'corner', targetRot: 90 },
  { type: 'tee', targetRot: 90 },
  { type: 'tee', targetRot: 90 },
  { type: 'corner', targetRot: 180 },
  { type: 'tee', targetRot: 0 },
  { type: 'cross', targetRot: 0 },
  { type: 'cross', targetRot: 0 },
  { type: 'tee', targetRot: 180 },
  { type: 'tee', targetRot: 0 },
  { type: 'cross', targetRot: 0 },
  { type: 'cross', targetRot: 0 },
  { type: 'tee', targetRot: 180 },
  { type: 'corner', targetRot: 0 },
  { type: 'tee', targetRot: 270 },
  { type: 'tee', targetRot: 270 },
  { type: 'corner', targetRot: 270 },
];

function tileSVGContent(type, isAligned, isLocked) {
  const gold = isAligned ? '#f4b429' : '#cbb68e';
  const accent = isAligned ? '#e0523c' : '#9c8369';
  const bg = isAligned ? '#fff9e6' : '#f5efe0';
  const border = isAligned ? '#3da84f' : '#d2c2a2';
  let paths = '';

  if (type === 'corner') {
    paths = `
      <path d="M50,0 Q50,50 100,50" fill="none" stroke="${gold}" stroke-width="16" stroke-linecap="round"/>
      <path d="M50,0 Q50,50 100,50" fill="none" stroke="${accent}" stroke-width="5.5" stroke-dasharray="6 5"/>
      <circle cx="72" cy="28" r="6.5" fill="${gold}"/>
    `;
  } else if (type === 'tee') {
    paths = `
      <path d="M50,0 L50,100 M50,50 L100,50" fill="none" stroke="${gold}" stroke-width="16" stroke-linecap="round"/>
      <path d="M50,0 L50,100 M50,50 L100,50" fill="none" stroke="${accent}" stroke-width="5.5" stroke-dasharray="6 5"/>
      <circle cx="50" cy="50" r="9.5" fill="${accent}" stroke="${gold}" stroke-width="2.5"/>
    `;
  } else {
    paths = `
      <path d="M50,0 L50,100 M0,50 L100,50" fill="none" stroke="${gold}" stroke-width="15" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="24" fill="#1ca3d4" stroke="${gold}" stroke-width="4"/>
      <polygon points="50,31 56,45 70,50 56,55 50,69 44,55 30,50 44,45" fill="#ffe178"/>
      <circle cx="50" cy="50" r="5.5" fill="#e0523c"/>
    `;
  }

  const badge = isLocked
    ? '<circle cx="84" cy="16" r="9" fill="#1ca3d4" stroke="#fff" stroke-width="2"/><text x="84" y="20" text-anchor="middle" fill="#fff" font-size="11">★</text>'
    : isAligned
      ? '<circle cx="84" cy="16" r="9" fill="#3da84f" stroke="#fff" stroke-width="2"/><text x="84" y="20" text-anchor="middle" fill="#fff" font-size="11">✓</text>'
      : '';

  return `
    <svg viewBox="0 0 100 100" class="mosaic-tile-svg" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="12" fill="${bg}" stroke="${border}" stroke-width="3.5"/>
      <rect x="9" y="9" width="82" height="82" rx="7" fill="none" stroke="#e2d4b7" stroke-width="1.4" stroke-dasharray="4 3"/>
      ${paths}
      ${badge}
    </svg>
  `;
}

export function createPelagonijaMosaicGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  let hintsLeft = isHard ? 2 : Infinity;

  const wrap = document.createElement('div');
  wrap.className = 'svg-game-stage mosaic-stage';

  const topTools = document.createElement('div');
  topTools.className = 'puzzle-tools';
  topTools.innerHTML = `
    <button type="button" class="btn-hint" id="mosaic-hint-btn"></button>
  `;
  wrap.appendChild(topTools);

  const hintBtn = topTools.querySelector('#mosaic-hint-btn');
  function updateHintBtn() {
    if (!Number.isFinite(hintsLeft)) {
      hintBtn.textContent = '💡 Помош (намести 1 плочка)';
      hintBtn.disabled = false;
    } else if (hintsLeft > 0) {
      hintBtn.textContent = `💡 Помош (${hintsLeft} преостанати)`;
      hintBtn.disabled = false;
    } else {
      hintBtn.textContent = '💡 Помошта е искористена';
      hintBtn.disabled = true;
    }
  }
  updateHintBtn();

  const board = document.createElement('div');
  board.className = 'mosaic-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Табла за мозаикот на Хераклеја 4 на 4');
  wrap.appendChild(board);
  container.appendChild(wrap);

  // За 6–8 год. 2 аголни плочки (0 и 15) се веќе наместени како пријателски старт!
  const preLocked = isHard ? new Set() : new Set([0, 15]);
  let minOptimalMoves = 0;
  const state = SOLVED_GRID.map((cell, idx) => {
    if (cell.type === 'cross' || preLocked.has(idx)) {
      return { ...cell, rot: cell.targetRot, visualRot: cell.targetRot, locked: true };
    }
    const clicksNeeded = 1 + Math.floor(Math.random() * 3);
    minOptimalMoves += clicksNeeded;
    const startRot = (cell.targetRot + (4 - clicksNeeded) * 90) % 360;
    return { ...cell, rot: startRot, visualRot: startRot, locked: false };
  });

  let moves = 0;
  let elapsed = 0;
  let finished = false;
  let finishTimeout = null;
  const buttons = [];

  function isCellAligned(cell) {
    if (cell.locked) return true;
    return ((cell.rot % 360) + 360) % 360 === cell.targetRot;
  }

  function render(statusMsg, important = false) {
    let aligned = 0;
    state.forEach((cell, i) => {
      const ok = isCellAligned(cell);
      if (ok) aligned += 1;
      const btn = buttons[i];
      btn.innerHTML = tileSVGContent(cell.type, ok, cell.locked);
      btn.style.setProperty('--tile-rot', `${cell.visualRot}deg`);
      btn.classList.toggle('is-matched', ok);
      btn.classList.toggle('is-locked', cell.locked);
    });

    onHUD({
      score: `Потези: ${moves}`,
      goal: `Наместени: ${aligned} / 16`,
      time: `⏱️ ${elapsed}с`,
      status:
        statusMsg ||
        (aligned === 16
          ? 'Мозаикот заблеска! 🎉'
          : 'Допри плочка за да ја завртиш — зелената штикла ✓ значи дека е точна!'),
      important,
    });

    if (aligned === 16 && !finished) {
      finished = true;
      sound.playSuccess();
      const baseScore = isHard ? 1400 : 1200;
      const score = Math.max(400, baseScore - Math.max(0, moves - minOptimalMoves) * 28);
      const star3Margin = isHard ? 3 : 8;
      const star2Margin = isHard ? 9 : 18;
      const stars =
        moves <= minOptimalMoves + star3Margin
          ? 3
          : moves <= minOptimalMoves + star2Margin
            ? 2
            : 1;
      finishTimeout = setTimeout(() => {
        onFinish({
          won: true,
          score,
          stars,
          summary: `Браво уметнику! Го состави шарениот мозаик од Хераклеја за ${moves} потези!`,
        });
      }, 450);
    }
  }

  state.forEach((cell, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mosaic-tile-btn';
    btn.setAttribute('aria-label', `Плочка ред ${Math.floor(i / 4) + 1}, колона ${(i % 4) + 1}`);
    if (cell.locked) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => {
      if (finished || cell.locked) return;
      cell.rot = (cell.rot + 90) % 360;
      cell.visualRot += 90;
      moves += 1;
      if (isCellAligned(cell)) {
        sound.playSnap();
        render('Одлично! Плочката легна точно на место! ✓', true);
      } else {
        sound.playClick();
        render();
      }
    });
    board.appendChild(btn);
    buttons.push(btn);
  });

  hintBtn.addEventListener('click', () => {
    if (finished || hintsLeft <= 0) return;
    const unaligned = state.find((c) => !isCellAligned(c));
    if (!unaligned) return;
    const diff = (unaligned.targetRot - unaligned.rot + 360) % 360;
    unaligned.rot = unaligned.targetRot;
    unaligned.visualRot += diff || 90;
    moves += 1;
    if (Number.isFinite(hintsLeft)) hintsLeft -= 1;
    updateHintBtn();
    sound.playHint();
    render('💡 Рисче ти намести една плочка! Продолжи така!', true);
  });

  render();

  const timerId = setInterval(() => {
    if (!finished) {
      elapsed += 1;
      onHUD({ time: `⏱️ ${elapsed}с` });
    }
  }, 1000);

  return {
    destroy() {
      clearInterval(timerId);
      if (finishTimeout) clearTimeout(finishTimeout);
    },
  };
}
