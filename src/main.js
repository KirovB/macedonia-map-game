// Главен контролер за Релјефната Карта на Македонија и 8-те регионални игри
import './style.css';
import { REGIONS } from './data/regions.js';
import { MacedoniaMap3D } from './map/Map3D.js';
import { LiveSVGOverlay, TopographicSVGMap } from './map/MapSVGOverlay.js';
import { getRegionEmblemSVG } from './map/regionEmblems.js';
import { GameManager } from './games/GameManager.js';
import { sound } from './audio/soundEngine.js';

const STORAGE_KEY = 'makedonija-karta-progress-v1';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Игнорирај во sandbox iframe без localStorage
  }
}

const progress = loadProgress();
let selectedRegionId = 'skopski';
let hoveredRegionId = null;
let viewMode = '3d'; // '3d' | 'svg'
let motionPaused = false;

// DOM елементи
const map3DHost = document.getElementById('map-3d-container');
const svgOverlayEl = document.getElementById('map-svg-overlay');
const svgAtlasHost = document.getElementById('map-svg-atlas');
const mode3DBtn = document.getElementById('mode-3d-btn');
const modeSVGBtn = document.getElementById('mode-svg-btn');
const lightingGroup = document.getElementById('lighting-group');
const resetCameraBtn = document.getElementById('reset-camera-btn');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const completedCountEl = document.getElementById('completed-count');
const totalStarsEl = document.getElementById('total-stars');

const detailEmblem = document.getElementById('detail-emblem');
const detailRegionName = document.getElementById('detail-region-name');
const detailCities = document.getElementById('detail-cities');
const detailDesc = document.getElementById('detail-description');
const detailElev = document.getElementById('detail-elev');
const detailLandmark = document.getElementById('detail-landmark');
const detailGameBadge = document.getElementById('detail-game-badge');
const detailStars = document.getElementById('detail-stars');
const detailGameTitle = document.getElementById('detail-game-title');
const detailGameDesc = document.getElementById('detail-game-desc');
const playRegionBtn = document.getElementById('play-region-btn');
const regionsListEl = document.getElementById('regions-list');
const announcer = document.getElementById('sr-announcer');

function announce(msg) {
  announcer.textContent = '';
  requestAnimationFrame(() => {
    announcer.textContent = msg;
  });
}

// Иницијализација на анимираните SVG слоеви и 3D Three.js картата
const liveOverlay = new LiveSVGOverlay(svgOverlayEl, {
  onSelectRegion: (id) => selectRegion(id, true),
  onHoverRegion: (id) => setHover(id),
});

const topoAtlas = new TopographicSVGMap(svgAtlasHost, {
  onSelectRegion: (id) => selectRegion(id, true),
  onHoverRegion: (id) => setHover(id),
});

let map3D = null;
try {
  map3D = new MacedoniaMap3D(map3DHost, {
    onHoverRegion: (id) => setHover(id),
    onSelectRegion: (id) => selectRegion(id, false),
    onProjectionUpdate: (proj) => liveOverlay.updateProjection(proj),
  });
} catch (err) {
  // Автоматски премин во 2D SVG Атлас ако WebGL не е достапен
  console.warn('WebGL не е достапен, премин во SVG Атлас:', err);
  setViewMode('svg');
}

const gameManager = new GameManager(document.getElementById('game-dialog'), {
  onResult: (regionId, { won, score, stars }) => {
    if (!won) return;
    const prev = progress[regionId] || { stars: 0, bestScore: 0 };
    progress[regionId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
    };
    saveProgress(progress);
    refreshProgressUI();
    renderRegionDetail(selectedRegionId);
    announce(`Освоени ${stars} ѕвезди за ${REGIONS.find((r) => r.id === regionId)?.name}.`);
  },
  onClose: () => {
    document.title = 'Релјефна Карта на Македонија — 8 Региони и Игри';
  },
});

function setHover(id) {
  if (id === hoveredRegionId) return;
  hoveredRegionId = id;
  if (id) sound.playHover();
  if (map3D) map3D.setExternalHover(id);
  liveOverlay.setState(hoveredRegionId, selectedRegionId);
  topoAtlas.setState(hoveredRegionId, selectedRegionId);
}

function selectRegion(id, alsoFocus3D = true) {
  const reg = REGIONS.find((r) => r.id === id);
  if (!reg) return;
  selectedRegionId = id;
  sound.playClick();
  if (map3D && alsoFocus3D) {
    map3D.focusRegion(id);
  }
  liveOverlay.setState(hoveredRegionId, selectedRegionId);
  topoAtlas.setState(hoveredRegionId, selectedRegionId);
  renderRegionDetail(id);
  renderRegionList();
  announce(`Избран е ${reg.name}. Достапна игра: ${reg.game.title}.`);
}

function renderRegionDetail(id) {
  const reg = REGIONS.find((r) => r.id === id) || REGIONS[0];
  const st = progress[reg.id]?.stars || 0;

  detailEmblem.innerHTML = getRegionEmblemSVG(reg.id);
  detailRegionName.textContent = reg.name;
  detailCities.textContent = reg.cities.join(' · ');
  detailDesc.textContent = reg.description;
  detailElev.textContent = reg.elevationLabel;
  detailLandmark.textContent = reg.landmark;
  detailGameBadge.textContent = reg.game.badge;
  detailStars.textContent = '★'.repeat(st) + '☆'.repeat(3 - st);
  detailStars.setAttribute('aria-label', `${st} од 3 ѕвезди`);
  detailGameTitle.textContent = reg.game.title;
  detailGameDesc.textContent = reg.game.instructions;
  playRegionBtn.textContent = st > 0 ? `Играј повторно: ${reg.game.title}` : `Започни: ${reg.game.title}`;
}

function renderRegionList() {
  regionsListEl.innerHTML = '';
  for (const reg of REGIONS) {
    const st = progress[reg.id]?.stars || 0;
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `region-row-btn${reg.id === selectedRegionId ? ' is-active' : ''}`;
    btn.setAttribute('aria-current', reg.id === selectedRegionId ? 'true' : 'false');
    btn.innerHTML = `
      <span class="region-row-left">
        <span class="region-swatch" style="background:${reg.accent}"></span>
        <span>
          <span class="region-row-name">${reg.name}</span>
          <span class="region-row-game">${reg.game.title}</span>
        </span>
      </span>
      <span class="region-row-stars" aria-label="${st} од 3 ѕвезди">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>
    `;
    btn.addEventListener('pointerenter', () => setHover(reg.id));
    btn.addEventListener('pointerleave', () => setHover(null));
    btn.addEventListener('click', () => selectRegion(reg.id, true));
    li.appendChild(btn);
    regionsListEl.appendChild(li);
  }
}

function refreshProgressUI() {
  const completedIds = Object.keys(progress).filter((id) => (progress[id]?.stars || 0) > 0);
  const totalStars = completedIds.reduce((sum, id) => sum + (progress[id]?.stars || 0), 0);
  completedCountEl.textContent = `${completedIds.length} / ${REGIONS.length} региони`;
  totalStarsEl.textContent = `★ ${totalStars} / ${REGIONS.length * 3}`;
  if (map3D) map3D.setCompletedRegions(completedIds);
  liveOverlay.updateProgress(progress);
  topoAtlas.updateProgress(progress);
  renderRegionList();
}

function setViewMode(mode) {
  viewMode = mode;
  const is3D = mode === '3d';
  map3DHost.hidden = !is3D;
  svgOverlayEl.style.display = is3D ? '' : 'none';
  svgAtlasHost.hidden = is3D;
  lightingGroup.style.display = is3D ? '' : 'none';
  resetCameraBtn.style.display = is3D ? '' : 'none';

  mode3DBtn.classList.toggle('is-active', is3D);
  mode3DBtn.setAttribute('aria-pressed', String(is3D));
  modeSVGBtn.classList.toggle('is-active', !is3D);
  modeSVGBtn.setAttribute('aria-pressed', String(!is3D));

  const hintEl = document.querySelector('.map-hint');
  if (hintEl) {
    hintEl.textContent = is3D
      ? 'Влечи за ротација · Тркалце за зум · Кликни регион за игра'
      : 'Топографски SVG Атлас · Кликни на регион за неговата игра';
  }

  if (is3D && map3D) {
    requestAnimationFrame(() => map3D.resize());
  }
}

// Контроли на лентата
mode3DBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('3d');
});

modeSVGBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('svg');
});

document.querySelectorAll('.light-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.light;
    sound.playClick();
    if (map3D) map3D.applyTimeOfDay(mode);
    document.querySelectorAll('.light-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
  });
});

resetCameraBtn.addEventListener('click', () => {
  sound.playClick();
  if (map3D) map3D.resetCamera();
  announce('Погледот на картата е ресетиран.');
});

motionToggleBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  document.body.classList.toggle('motion-paused', motionPaused);
  if (map3D) map3D.setMotionPaused(motionPaused);
  motionToggleBtn.textContent = motionPaused ? 'Продолжи движење' : 'Паузирај движење';
  announce(motionPaused ? 'Движењата на картата се паузирани.' : 'Движењата на картата се вклучени.');
});

soundToggleBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  soundToggleBtn.textContent = muted ? 'Звук: Искл.' : 'Звук: Вкл.';
  soundToggleBtn.setAttribute('aria-pressed', String(!muted));
});

playRegionBtn.addEventListener('click', () => {
  const reg = REGIONS.find((r) => r.id === selectedRegionId);
  if (!reg) return;
  sound.playClick();
  document.title = `${reg.game.title} | Карта на Македонија`;
  gameManager.open(reg);
});

// Почетно вчитување
refreshProgressUI();
renderRegionDetail(selectedRegionId);
liveOverlay.setState(null, selectedRegionId);
topoAtlas.setState(null, selectedRegionId);
