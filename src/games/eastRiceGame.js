// Источен крај — „Воден лавиринт во Кочани“ (Детска анимирана SVG загатка)
// Унифицирана балканска Toy-Diorama палета (#f5efe0, #1ca3d4, #3da84f, #f4b429),
// адаптација 6–8 / 9–12 год., кумулативна ротација и копче Помош 💡.

import { sound } from '../audio/soundEngine.js';

const PIPE_PORTS = {
  source: [0, 1, 1, 0],
  terrace: [1, 1, 1, 1],
  straight: [0, 1, 0, 1],
  bend: [1, 1, 0, 0],
  tee: [1, 1, 1, 0],
};

function rotatePorts(type, rot) {
  const base = PIPE_PORTS[type];
  const steps = ((rot / 90) % 4 + 4) % 4;
  return base.map((_, i) => base[(i - steps + 4) % 4]);
}

// Гарантирано решлива патека до сите 3 оризови полиња (0,4), (4,2), (4,4)
const SOLUTION_INDICES = [1, 2, 3, 5, 10, 11, 12, 13, 14, 17, 19];

const BOARD_LAYOUT = [
  { type: 'source', target: 0, locked: true },
  { type: 'straight', target: 0 },
  { type: 'tee', target: 90 },
  { type: 'straight', target: 0 },
  { type: 'terrace', target: 0, locked: true },

  { type: 'straight', target: 90 },
  { type: 'bend', target: 90 },
  { type: 'straight', target: 90 },
  { type: 'bend', target: 180 },
  { type: 'straight', target: 90 },

  { type: 'bend', target: 0 },
  { type: 'straight', target: 0 },
  { type: 'tee', target: 90 },
  { type: 'straight', target: 0 },
  { type: 'bend', target: 180 },

  { type: 'bend', target: 90 },
  { type: 'straight', target: 0 },
  { type: 'straight', target: 90 },
  { type: 'bend', target: 0 },
  { type: 'straight', target: 90 },

  { type: 'straight', target: 0 },
  { type: 'bend', target: 270 },
  { type: 'terrace', target: 0, locked: true },
  { type: 'straight', target: 0 },
  { type: 'terrace', target: 0, locked: true },
];

function canalSVG(type, wet) {
  const stone = '#c7b595';
  const water = wet ? '#1ca3d4' : '#e0d5be';

  if (type === 'source') {
    return `
      <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
        <rect x="2" y="2" width="96" height="96" rx="12" fill="#d9f2fc" stroke="#1ca3d4" stroke-width="3.5"/>
        <path d="M50,50 L100,50 M50,50 L50,100" stroke="#1ca3d4" stroke-width="24" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="28" fill="#1ca3d4" stroke="#ffffff" stroke-width="3"/>
        <text x="50" y="61" text-anchor="middle" font-size="30">🌊</text>
      </svg>`;
  }

  if (type === 'terrace') {
    return `
      <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
        <rect x="2" y="2" width="96" height="96" rx="12" fill="${wet ? '#daf5c9' : '#f5efe0'}" stroke="${wet ? '#3da84f' : '#d2c2a2'}" stroke-width="3.5"/>
        <path d="M16,74 Q50,62 84,74 M16,84 Q50,74 84,84" fill="none" stroke="${wet ? '#1ca3d4' : '#d4c6aa'}" stroke-width="5" stroke-linecap="round"/>
        <text x="50" y="54" text-anchor="middle" font-size="34">${wet ? '🌾' : '🌱'}</text>
        ${wet ? '<circle cx="82" cy="18" r="10" fill="#3da84f" stroke="#fff" stroke-width="2"/><text x="82" y="22" text-anchor="middle" fill="#fff" font-size="12">✓</text>' : ''}
      </svg>`;
  }

  let d = '';
  if (type === 'straight') d = 'M0,50 L100,50';
  else if (type === 'bend') d = 'M50,0 Q50,50 100,50';
  else if (type === 'tee') d = 'M50,0 L50,100 M50,50 L100,50';

  return `
    <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="12" fill="${wet ? '#e5f7df' : '#f5efe0'}" stroke="${wet ? '#1ca3d4' : '#d6c9ae'}" stroke-width="2.5"/>
      <path d="${d}" fill="none" stroke="${stone}" stroke-width="30" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${water}" stroke-width="20" stroke-linecap="round"/>
      ${wet ? `<path d="${d}" fill="none" stroke="#d9f6ff" stroke-width="5" stroke-linecap="round" class="canal-water-flow"/>` : ''}
    </svg>`;
}

export function createEastRiceGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  let hintsLeft = isHard ? 2 : Infinity;

  const wrap = document.createElement('div');
  wrap.className = 'svg-game-stage rice-stage';

  const topTools = document.createElement('div');
  topTools.className = 'puzzle-tools';
  topTools.innerHTML = `
    <button type="button" class="btn-hint" id="rice-hint-btn"></button>
  `;
  wrap.appendChild(topTools);

  const hintBtn = topTools.querySelector('#rice-hint-btn');
  function updateHintBtn() {
    if (!Number.isFinite(hintsLeft)) {
      hintBtn.textContent = '💡 Помош (намести 1 канал)';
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
  board.className = 'rice-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Воден лавиринт за Кочанските оризишта 5 на 5');
  wrap.appendChild(board);
  container.appendChild(wrap);

  // За 6–8 год. првите 3 канала веќе ја водат водата за јасен и пријателски почеток!
  const starterAligned = isHard ? new Set() : new Set([1, 5, 10]);
  const cells = BOARD_LAYOUT.map((c, idx) => {
    if (c.locked || starterAligned.has(idx)) {
      return { ...c, rot: c.target, visualRot: c.target, wet: false };
    }
    const shift =
      c.type === 'straight' ? 90 : (1 + Math.floor(Math.random() * 3)) * 90;
    const startRot = (c.target + shift) % 360;
    return { ...c, rot: startRot, visualRot: startRot, wet: false };
  });

  let moves = 0;
  let elapsed = 0;
  let prevWatered = 0;
  let prevWetCount = 1;
  let finished = false;
  let finishTimeout = null;
  const buttons = [];

  function simulateWater() {
    cells.forEach((c) => {
      c.wet = false;
    });
    const queue = [0];
    cells[0].wet = true;
    const dirs = [
      [-1, 0, 0, 2],
      [0, 1, 1, 3],
      [1, 0, 2, 0],
      [0, -1, 3, 1],
    ];

    while (queue.length > 0) {
      const idx = queue.shift();
      const r = Math.floor(idx / 5);
      const c = idx % 5;
      const ports = rotatePorts(cells[idx].type, cells[idx].rot);

      for (const [dr, dc, outDir, inDir] of dirs) {
        if (!ports[outDir]) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5) continue;
        const nIdx = nr * 5 + nc;
        if (cells[nIdx].wet) continue;
        const nPorts = rotatePorts(cells[nIdx].type, cells[nIdx].rot);
        if (nPorts[inDir]) {
          cells[nIdx].wet = true;
          queue.push(nIdx);
        }
      }
    }

    const wetCount = cells.filter((c) => c.wet).length;
    const watered = cells.filter((c) => c.type === 'terrace' && c.wet).length;
    return { watered, wetCount };
  }

  function render(customMsg, important = false) {
    const { watered, wetCount } = simulateWater();
    cells.forEach((cell, i) => {
      const btn = buttons[i];
      btn.innerHTML = canalSVG(cell.type, cell.wet);
      btn.style.setProperty('--tile-rot', `${cell.visualRot}deg`);
      btn.classList.toggle('is-wet', cell.wet);
      btn.classList.toggle('is-locked', Boolean(cell.locked));
    });

    let msg = customMsg;
    let isImp = important;
    if (!msg) {
      if (watered > prevWatered && watered < 3) {
        sound.playCoin();
        msg = `Браво! Оризово поле ${watered} од 3 процвета! 🌾✨`;
        isImp = true;
      } else if (wetCount > prevWetCount) {
        sound.playSplash();
        msg = 'Водата потече уште подалеку! 💧';
        isImp = true;
      } else {
        msg = 'Поврзи ја сината вода 🌊 до сите 3 оризови полиња 🌾!';
      }
    }
    prevWatered = watered;
    prevWetCount = wetCount;

    onHUD({
      score: `Потези: ${moves}`,
      goal: `Полиња: ${watered} / 3 🌾`,
      time: `⏱️ ${elapsed}с`,
      status: msg,
      important: isImp,
    });

    if (watered === 3 && !finished) {
      finished = true;
      sound.playSuccess();
      const baseScore = isHard ? 1450 : 1300;
      const score = Math.max(400, baseScore - moves * 18 - elapsed * 3);
      const star3Moves = isHard ? 20 : 26;
      const star2Moves = isHard ? 30 : 40;
      const stars = moves <= star3Moves ? 3 : moves <= star2Moves ? 2 : 1;
      finishTimeout = setTimeout(() => {
        onFinish({
          won: true,
          score,
          stars,
          summary: `Златна жетва во Кочани! Ги наводни сите 3 оризови полиња за ${moves} потези!`,
        });
      }, 450);
    }
  }

  cells.forEach((cell, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rice-tile-btn';
    btn.setAttribute('aria-label', `Канал ред ${Math.floor(i / 5) + 1}, колона ${(i % 5) + 1}`);
    if (cell.locked) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => {
      if (finished || cell.locked) return;
      cell.rot = (cell.rot + 90) % 360;
      cell.visualRot += 90;
      moves += 1;
      sound.playClick();
      render();
    });
    board.appendChild(btn);
    buttons.push(btn);
  });

  hintBtn.addEventListener('click', () => {
    if (finished || hintsLeft <= 0) return;
    const idx = SOLUTION_INDICES.find((i) => {
      const c = cells[i];
      if (c.type === 'straight') return c.rot % 180 !== c.target % 180;
      return c.rot !== c.target;
    });
    if (idx === undefined) return;
    const c = cells[idx];
    const diff = (c.target - c.rot + 360) % 360;
    c.rot = c.target;
    c.visualRot += diff || 90;
    moves += 1;
    if (Number.isFinite(hintsLeft)) hintsLeft -= 1;
    updateHintBtn();
    sound.playHint();
    render('💡 Рисче сврте еден воден канал за тебе!', true);
  });

  render('Допри ги водните канали за водата 🌊 да стигне до сите 3 полиња 🌾!');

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
