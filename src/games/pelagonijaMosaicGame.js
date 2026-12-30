// Пелагониски крај — „Мозаикот на Хераклеја“ (Детска анимирана SVG загатка)
// Кумулативна ротација без назаден баг, веднаш светнува точна плочка, копче Помош 💡.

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
  const gold = isAligned ? '#f5b82e' : '#c9b389';
  const accent = isAligned ? '#e0523c' : '#967c62';
  const bg = isAligned ? '#fff8e3' : '#f2ead8';
  const border = isAligned ? '#45b557' : '#cbb996';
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
      <circle cx="50" cy="50" r="24" fill="#1e8eb3" stroke="${gold}" stroke-width="4"/>
      <polygon points="50,31 56,45 70,50 56,55 50,69 44,55 30,50 44,45" fill="#ffe178"/>
      <circle cx="50" cy="50" r="5.5" fill="#e0523c"/>
    `;
  }

  const badge = isLocked
    ? '<circle cx="84" cy="16" r="9" fill="#1e8eb3" stroke="#fff" stroke-width="2"/><text x="84" y="20" text-anchor="middle" fill="#fff" font-size="11">★</text>'
    : isAligned
      ? '<circle cx="84" cy="16" r="9" fill="#3da84f" stroke="#fff" stroke-width="2"/><text x="84" y="20" text-anchor="middle" fill="#fff" font-size="11">✓</text>'
      : '';

  return `
    <svg viewBox="0 0 100 100" class="mosaic-tile-svg" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="10" fill="${bg}" stroke="${border}" stroke-width="3.5"/>
      <rect x="9" y="9" width="82" height="82" rx="6" fill="none" stroke="#dfd0b2" stroke-width="1.2" stroke-dasharray="4 3"/>
      ${paths}
      ${badge}
    </svg>
  `;
}

export function createPelagonijaMosaicGame(container, { onHUD, onFinish }) {
  const wrap = document.createElement('div');
  wrap.className = 'svg-game-stage mosaic-stage';

  const topTools = document.createElement('div');
  topTools.className = 'puzzle-tools';
  topTools.innerHTML = `
    <button type="button" class="btn-hint" id="mosaic-hint-btn">💡 Помош (намести 1 плочка)</button>
  `;
  wrap.appendChild(topTools);

  const board = document.createElement('div');
  board.className = 'mosaic-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Табла за мозаикот на Хераклеја 4 на 4');
  wrap.appendChild(board);
  container.appendChild(wrap);

  let minOptimalMoves = 0;
  const state = SOLVED_GRID.map((cell) => {
    if (cell.type === 'cross') {
      return { ...cell, rot: 0, visualRot: 0, locked: true };
    }
    const clicksNeeded = 1 + Math.floor(Math.random() * 3);
    minOptimalMoves += clicksNeeded;
    const startRot = (cell.targetRot + (4 - clicksNeeded) * 90) % 360;
    return { ...cell, rot: startRot, visualRot: startRot, locked: false };
  });

  let moves = 0;
  let elapsed = 0;
  let finished = false;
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
      const score = Math.max(400, 1200 - Math.max(0, moves - minOptimalMoves) * 25);
      const stars = moves <= minOptimalMoves + 6 ? 3 : moves <= minOptimalMoves + 15 ? 2 : 1;
      setTimeout(() => {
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
      cell.visualRot += 90; // Секогаш врти мазно напред!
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

  topTools.querySelector('#mosaic-hint-btn').addEventListener('click', () => {
    if (finished) return;
    const unaligned = state.find((c) => !isCellAligned(c));
    if (!unaligned) return;
    const diff = (unaligned.targetRot - unaligned.rot + 360) % 360;
    unaligned.rot = unaligned.targetRot;
    unaligned.visualRot += diff || 90;
    moves += 1;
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
    },
  };
}
