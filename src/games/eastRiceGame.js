// Источен регион — „Златните Оризишта на Кочани“ (Анимиран SVG хидрауличен систем)
// Насочи ја бистрата вода од Брегалница низ каналите до сите 3 оризови тераси.

import { sound } from '../audio/soundEngine.js';

// 5x5 табла со гарантирано решливо дрво од извор (0,0) до 3 тераси: (0,4), (4,2), (4,4)
// Порти за rot=0: [горе, десно, долу, лево]
const PIPE_PORTS = {
  source: [0, 1, 1, 0],   // Брегалница извор (фиксен)
  terrace: [1, 1, 1, 1],  // Оризова тераса (прима од секаде)
  straight: [0, 1, 0, 1], // Рамен канал
  bend: [1, 1, 0, 0],     // Свиок
  tee: [1, 1, 1, 0],      // Разделник Т
};

function rotatePorts(type, rot) {
  const base = PIPE_PORTS[type];
  const steps = ((rot / 90) % 4 + 4) % 4;
  return base.map((_, i) => base[(i - steps + 4) % 4]);
}

// Решена конфигурација (5x5):
// (0,0) source -> десно до (0,4) terrace и долу до (2,0) -> (2,2) tee -> (4,2) terrace и (2,4)->(4,4) terrace
const BOARD_LAYOUT = [
  // Ред 0
  { type: 'source', target: 0, locked: true },
  { type: 'straight', target: 0 },
  { type: 'tee', target: 90 },      // десно, долу, лево
  { type: 'straight', target: 0 },
  { type: 'terrace', target: 0, locked: true },
  // Ред 1
  { type: 'straight', target: 90 },
  { type: 'bend', target: 90 },
  { type: 'straight', target: 90 },
  { type: 'bend', target: 180 },
  { type: 'straight', target: 90 },
  // Ред 2
  { type: 'bend', target: 0 },      // горе + десно
  { type: 'straight', target: 0 },
  { type: 'tee', target: 270 },     // лево, горе, десно (и поврзува) -> подобро tee target 90: десно+долу+лево
  { type: 'straight', target: 0 },
  { type: 'bend', target: 180 },    // долу + лево
  // Ред 3
  { type: 'bend', target: 90 },
  { type: 'straight', target: 0 },
  { type: 'straight', target: 90 },
  { type: 'bend', target: 0 },
  { type: 'straight', target: 90 },
  // Ред 4
  { type: 'straight', target: 0 },
  { type: 'bend', target: 270 },
  { type: 'terrace', target: 0, locked: true },
  { type: 'straight', target: 0 },
  { type: 'terrace', target: 0, locked: true },
];
// Поправка на централната раскрсница (ред 2, кол 2) да поврзува горе, лево, десно и долу:
BOARD_LAYOUT[12] = { type: 'tee', target: 90 }; // десно+долу+лево (прима од (2,0)-(2,1), праќа десно кон (2,4)->(4,4) и долу кон (4,2))

function canalSVG(type, wet) {
  const stone = '#5f5648';
  const water = wet ? '#4cc2e0' : '#2d3536';
  const flowCls = wet ? 'canal-water-flow' : '';

  if (type === 'source') {
    return `
      <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
        <rect x="2" y="2" width="96" height="96" rx="8" fill="#1f3842" stroke="#5ec9e6" stroke-width="2.5"/>
        <path d="M50,50 L100,50 M50,50 L50,100" stroke="#4cc2e0" stroke-width="22" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="24" fill="#2b8dad" stroke="#b6ebfa" stroke-width="3"/>
        <text x="50" y="54" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">ИЗВОР</text>
      </svg>`;
  }

  if (type === 'terrace') {
    return `
      <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
        <rect x="2" y="2" width="96" height="96" rx="8" fill="${wet ? '#3b5c2d' : '#3a3426'}" stroke="${wet ? '#e5be58' : '#7a6c52'}" stroke-width="2.5"/>
        <path d="M16,38 Q50,26 84,38 M16,56 Q50,44 84,56 M16,74 Q50,62 84,74" fill="none" stroke="${wet ? '#f0ca65' : '#85785d'}" stroke-width="4" stroke-linecap="round"/>
        <text x="50" y="22" text-anchor="middle" fill="${wet ? '#f6e8b8' : '#b8ad98'}" font-size="10" font-weight="700">ОРИЗИШТЕ</text>
      </svg>`;
  }

  let d = '';
  if (type === 'straight') d = 'M0,50 L100,50';
  else if (type === 'bend') d = 'M50,0 Q50,50 100,50';
  else if (type === 'tee') d = 'M50,0 L50,100 M50,50 L100,50';

  return `
    <svg viewBox="0 0 100 100" class="canal-svg" aria-hidden="true">
      <rect x="2" y="2" width="96" height="96" rx="8" fill="${wet ? '#28362a' : '#262925'}" stroke="${wet ? '#6dcce4' : '#4a4d45'}" stroke-width="2"/>
      <path d="${d}" fill="none" stroke="${stone}" stroke-width="28" stroke-linecap="round"/>
      <path d="${d}" fill="none" stroke="${water}" stroke-width="18" stroke-linecap="round"/>
      ${wet ? `<path d="${d}" fill="none" stroke="#c4f1fc" stroke-width="4" stroke-linecap="round" class="${flowCls}"/>` : ''}
    </svg>`;
}

export function createEastRiceGame(container, { onHUD, onFinish }) {
  const wrap = document.createElement('div');
  wrap.className = 'svg-game-stage rice-stage';

  const board = document.createElement('div');
  board.className = 'rice-board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Канали за наводнување на Кочанските оризишта 5 на 5');
  wrap.appendChild(board);
  container.appendChild(wrap);

  const cells = BOARD_LAYOUT.map((c) => {
    if (c.locked) return { ...c, rot: c.target, wet: false };
    const shift = (1 + Math.floor(Math.random() * 3)) * 90;
    return { ...c, rot: (c.target + shift) % 360, wet: false };
  });

  let moves = 0;
  let elapsed = 0;
  let finished = false;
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

    const terraces = cells.filter((c) => c.type === 'terrace');
    return terraces.filter((t) => t.wet).length;
  }

  function render() {
    const watered = simulateWater();
    cells.forEach((cell, i) => {
      const btn = buttons[i];
      btn.innerHTML = canalSVG(cell.type, cell.wet);
      btn.style.setProperty('--tile-rot', `${cell.rot}deg`);
      btn.classList.toggle('is-wet', cell.wet);
      btn.classList.toggle('is-locked', Boolean(cell.locked));
    });

    onHUD({
      score: `Потези: ${moves}`,
      goal: `Наводнети тераси: ${watered} / 3`,
      time: `Време: ${elapsed}с`,
      status:
        watered === 3
          ? 'Сите кочански оризишта се наводнети!'
          : 'Врти ги камените канали за водата да стигне до сите 3 оризишта.',
    });

    if (watered === 3 && !finished) {
      finished = true;
      sound.playSuccess();
      const score = Math.max(350, 1250 - moves * 22 - elapsed * 4);
      const stars = moves <= 20 ? 3 : moves <= 32 ? 2 : 1;
      setTimeout(() => {
        onFinish({
          won: true,
          score,
          stars,
          summary: `Златна жетва во Кочани! Ги наводни сите 3 оризови тераси за ${moves} потези.`,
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
      moves += 1;
      sound.playSplash();
      render();
    });
    board.appendChild(btn);
    buttons.push(btn);
  });

  render();

  const timerId = setInterval(() => {
    if (!finished) {
      elapsed += 1;
      const watered = cells.filter((c) => c.type === 'terrace' && c.wet).length;
      onHUD({
        score: `Потези: ${moves}`,
        goal: `Наводнети тераси: ${watered} / 3`,
        time: `Време: ${elapsed}с`,
        status: 'Поврзи ги каналите од ИЗВОР (Брегалница) до сите 3 оризишта.',
      });
    }
  }, 1000);

  return {
    destroy() {
      clearInterval(timerId);
    },
  };
}
