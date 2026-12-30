// Пелагониски регион — „Мозаикот на Хераклеја“ (Анимиран SVG)
// Археолошка реставрација на антички поден мозаик од Хераклеја Линкестис (Битола).

import { sound } from '../audio/soundEngine.js';

// Секоја плочка има 4 страни [горе, десно, долу, лево] со шара за поврзување (1 = златна лоза, 0 = травертин)
// Решена 4x4 симетрична античка розета (сите соседи совршено се поврзуваат)
const SOLVED_GRID = [
  // Ред 0
  { type: 'corner', targetRot: 90 },  // десно + долу
  { type: 'tee', targetRot: 90 },     // десно + долу + лево
  { type: 'tee', targetRot: 90 },     // десно + долу + лево
  { type: 'corner', targetRot: 180 }, // долу + лево
  // Ред 1
  { type: 'tee', targetRot: 0 },      // горе + десно + долу
  { type: 'cross', targetRot: 0 },    // сите 4 (централен медалјон)
  { type: 'cross', targetRot: 0 },    // сите 4
  { type: 'tee', targetRot: 180 },    // долу + лево + горе
  // Ред 2
  { type: 'tee', targetRot: 0 },      // горе + десно + долу
  { type: 'cross', targetRot: 0 },    // сите 4
  { type: 'cross', targetRot: 0 },    // сите 4
  { type: 'tee', targetRot: 180 },    // долу + лево + горе
  // Ред 3
  { type: 'corner', targetRot: 0 },   // горе + десно
  { type: 'tee', targetRot: 270 },    // лево + горе + десно
  { type: 'tee', targetRot: 270 },    // лево + горе + десно
  { type: 'corner', targetRot: 270 }, // лево + горе
];

// Основни излези за rot=0: [горе, десно, долу, лево]
const BASE_PORTS = {
  corner: [1, 1, 0, 0],
  tee: [1, 1, 1, 0],
  cross: [1, 1, 1, 1],
};

function getPorts(type, rot) {
  const base = BASE_PORTS[type];
  const steps = ((rot / 90) % 4 + 4) % 4;
  return base.map((_, idx) => base[(idx - steps + 4) % 4]);
}

function tileSVGContent(type, isMatched) {
  const gold = isMatched ? '#f0c45c' : '#a98a52';
  const accent = isMatched ? '#b83c2c' : '#6c493a';
  let paths = '';

  if (type === 'corner') {
    paths = `
      <path d="M50,0 Q50,50 100,50" fill="none" stroke="${gold}" stroke-width="14" stroke-linecap="round"/>
      <path d="M50,0 Q50,50 100,50" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="6 5"/>
      <circle cx="72" cy="28" r="6" fill="${gold}" opacity="0.85"/>
    `;
  } else if (type === 'tee') {
    paths = `
      <path d="M50,0 L50,100 M50,50 L100,50" fill="none" stroke="${gold}" stroke-width="14" stroke-linecap="round"/>
      <path d="M50,0 L50,100 M50,50 L100,50" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="6 5"/>
      <circle cx="50" cy="50" r="9" fill="${accent}" stroke="${gold}" stroke-width="2.5"/>
    `;
  } else {
    // Централен паун/розета мотив на Хераклеја
    paths = `
      <path d="M50,0 L50,100 M0,50 L100,50" fill="none" stroke="${gold}" stroke-width="14" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="22" fill="#234857" stroke="${gold}" stroke-width="4"/>
      <polygon points="50,33 55,46 68,50 55,54 50,67 45,54 32,50 45,46" fill="${gold}"/>
      <circle cx="50" cy="50" r="5" fill="${accent}"/>
    `;
  }

  return `
    <svg viewBox="0 0 100 100" class="mosaic-tile-svg" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="6" fill="#2c251e" stroke="${isMatched ? '#e0b75e' : '#574839'}" stroke-width="2.5"/>
      <rect x="8" y="8" width="84" height="84" rx="4" fill="#3a3127" stroke="#4f4234" stroke-width="1" stroke-dasharray="4 3"/>
      ${paths}
    </svg>
  `;
}

export function createPelagonijaMosaicGame(container, { onHUD, onFinish }) {
  const wrap = document.createElement('div');
  wrap.className = 'svg-game-stage mosaic-stage';

  const board = document.createElement('div');
  board.className = 'mosaic-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Табла за мозаикот на Хераклеја 4 на 4');
  wrap.appendChild(board);
  container.appendChild(wrap);

  // Иницијално измешување на надворешните плочки (централните 4 се розети-сидра)
  const state = SOLVED_GRID.map((cell) => {
    if (cell.type === 'cross') return { ...cell, rot: 0, locked: true };
    const offset = (1 + Math.floor(Math.random() * 3)) * 90;
    return { ...cell, rot: (cell.targetRot + offset) % 360, locked: false };
  });

  let moves = 0;
  let elapsed = 0;
  let finished = false;
  const buttons = [];

  function countAligned() {
    let aligned = 0;
    for (let i = 0; i < state.length; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const p = getPorts(state[i].type, state[i].rot);
      let ok = true;
      // Проверка на граници и соседи
      if (r === 0 && p[0] === 1) ok = false;
      if (r === 3 && p[2] === 1) ok = false;
      if (c === 0 && p[3] === 1) ok = false;
      if (c === 3 && p[1] === 1) ok = false;
      if (r > 0 && p[0] !== getPorts(state[i - 4].type, state[i - 4].rot)[2]) ok = false;
      if (c < 3 && p[1] !== getPorts(state[i + 1].type, state[i + 1].rot)[3]) ok = false;
      if (r < 3 && p[2] !== getPorts(state[i + 4].type, state[i + 4].rot)[0]) ok = false;
      if (c > 0 && p[3] !== getPorts(state[i - 1].type, state[i - 1].rot)[1]) ok = false;
      state[i].matched = ok;
      if (ok) aligned += 1;
    }
    return aligned;
  }

  function render() {
    const aligned = countAligned();
    state.forEach((cell, i) => {
      const btn = buttons[i];
      btn.innerHTML = tileSVGContent(cell.type, cell.matched);
      btn.style.setProperty('--tile-rot', `${cell.rot}deg`);
      btn.classList.toggle('is-matched', cell.matched);
      btn.classList.toggle('is-locked', cell.locked);
    });

    onHUD({
      score: `Потези: ${moves}`,
      goal: `Споени плочки: ${aligned} / 16`,
      time: `Време: ${Math.floor(elapsed)}с`,
      status:
        aligned === 16
          ? 'Античкиот мозаик заблеска со полн сјај!'
          : 'Кликни на надворешните плочки за да ги споиш златните лози.',
    });

    if (aligned === 16 && !finished) {
      finished = true;
      sound.playSuccess();
      const score = Math.max(300, 1200 - moves * 18 - Math.floor(elapsed) * 5);
      const stars = moves <= 22 ? 3 : moves <= 34 ? 2 : 1;
      setTimeout(() => {
        onFinish({
          won: true,
          score,
          stars,
          summary: `Мајсторска реставрација! Мозаикот од Хераклеја е завршен за ${moves} потези и ${Math.floor(elapsed)} секунди.`,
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
      moves += 1;
      sound.playClick();
      render();
    });
    board.appendChild(btn);
    buttons.push(btn);
  });

  render();

  const timerId = setInterval(() => {
    if (!finished) {
      elapsed += 1;
      const aligned = countAligned();
      onHUD({
        score: `Потези: ${moves}`,
        goal: `Споени плочки: ${aligned} / 16`,
        time: `Време: ${Math.floor(elapsed)}с`,
        status: 'Ротирај ги плочките додека сите златни линии се поврзат.',
      });
    }
  }, 1000);

  return {
    destroy() {
      clearInterval(timerId);
    },
  };
}
