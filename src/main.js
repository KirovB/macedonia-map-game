// Главен контролер за детската „Авантура низ Македонија!“
import './style.css';
import { REGIONS } from './data/regions.js';
import { MacedoniaMap3D } from './map/Map3D.js';
import { LiveSVGOverlay, TopographicSVGMap } from './map/MapSVGOverlay.js';
import { getRegionEmblemSVG, getMascotSVG } from './map/regionEmblems.js';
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
    // Игнорирај во sandbox iframe
  }
}

const progress = loadProgress();
let selectedRegionId = 'skopski';
let hoveredRegionId = null;
let viewMode = '3d';
let motionPaused = false;

const LIGHT_MODES = [
  { id: 'noon', label: '☀️ Сончево' },
  { id: 'morning', label: '🌅 Утро' },
  { id: 'sunset', label: '🌇 Зајдисонце' },
];
let lightIdx = 0;

// DOM елементи
const map3DHost = document.getElementById('map-3d-container');
const svgOverlayEl = document.getElementById('map-svg-overlay');
const svgAtlasHost = document.getElementById('map-svg-atlas');
const mode3DBtn = document.getElementById('mode-3d-btn');
const modeSVGBtn = document.getElementById('mode-svg-btn');
const lightCycleBtn = document.getElementById('light-cycle-btn');
const mapZoomControls = document.getElementById('map-zoom-controls');
const zoomInBtn = document.getElementById('zoom-in-btn');
const zoomOutBtn = document.getElementById('zoom-out-btn');
const resetCameraBtn = document.getElementById('reset-camera-btn');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const completedCountEl = document.getElementById('completed-count');
const totalStarsEl = document.getElementById('total-stars');

const mascotGuide = document.getElementById('mascot-guide');
const mascotAvatar = document.getElementById('mascot-avatar');
const mascotText = document.getElementById('mascot-text');
const mascotDismissBtn = document.getElementById('mascot-dismiss-btn');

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

const passportOpenBtn = document.getElementById('passport-open-btn');
const passportDialog = document.getElementById('passport-dialog');
const passportGrid = document.getElementById('passport-grid');
const passportGrandBanner = document.getElementById('passport-grand-banner');

function announce(msg) {
  announcer.textContent = '';
  requestAnimationFrame(() => {
    announcer.textContent = msg;
  });
}

function setMascotMessage(text, mood = 'happy') {
  mascotAvatar.innerHTML = getMascotSVG(mood);
  mascotText.textContent = text;
}

// Fallback за light-dismiss на Пасош дијалогот
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e) => {
    const r = passportDialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let downOut = false;
  passportDialog.addEventListener('pointerdown', (e) => {
    downOut = outside(e);
  });
  passportDialog.addEventListener('pointerup', (e) => {
    if (downOut && outside(e)) passportDialog.close();
  });
}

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
  console.warn('WebGL не е достапен, премин во Рамна карта:', err);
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
    const reg = REGIONS.find((r) => r.id === regionId);
    if (reg) {
      setMascotMessage(
        `Ураа! Ја освои налепницата „${reg.stickerName}“ со ${stars} ѕвездички! Провери го твојот Пасош! 🎉`,
        'cheer'
      );
      announce(`Освоени ${stars} ѕвезди за ${reg.name}.`);
    }
  },
  onClose: () => {
    document.title = 'Авантура низ Македонија — 3D Карта и 8 Детски Игри';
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
  setMascotMessage(reg.mascotLine, 'happy');
  announce(`Избран е ${reg.name}. Игра: ${reg.game.title}.`);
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
  playRegionBtn.textContent = st > 0 ? `🔄 Играј пак: ${reg.game.title}` : `🎮 Играј: ${reg.game.title}`;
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

function renderPassport() {
  passportGrid.innerHTML = '';
  let unlockedCount = 0;
  for (const reg of REGIONS) {
    const st = progress[reg.id]?.stars || 0;
    const unlocked = st > 0;
    if (unlocked) unlockedCount += 1;
    const card = document.createElement('div');
    card.className = `sticker-card ${unlocked ? 'is-unlocked' : 'is-locked'}`;
    card.innerHTML = `
      <div class="sticker-art">${getRegionEmblemSVG(reg.id)}</div>
      <div class="sticker-title">${unlocked ? reg.stickerName : '🔒 Заклучена налепница'}</div>
      <div class="sticker-region">${reg.name}</div>
      <div class="sticker-stars">${unlocked ? '★'.repeat(st) + '☆'.repeat(3 - st) : 'Играј за да отклучиш'}</div>
    `;
    passportGrid.appendChild(card);
  }
  passportGrandBanner.hidden = unlockedCount < REGIONS.length;
}

function refreshProgressUI() {
  const completedIds = Object.keys(progress).filter((id) => (progress[id]?.stars || 0) > 0);
  const totalStars = completedIds.reduce((sum, id) => sum + (progress[id]?.stars || 0), 0);
  completedCountEl.textContent = `${completedIds.length} / ${REGIONS.length}`;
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
  lightCycleBtn.style.display = is3D ? '' : 'none';
  mapZoomControls.style.display = is3D ? '' : 'none';

  mode3DBtn.classList.toggle('is-active', is3D);
  mode3DBtn.setAttribute('aria-pressed', String(is3D));
  modeSVGBtn.classList.toggle('is-active', !is3D);
  modeSVGBtn.setAttribute('aria-pressed', String(!is3D));

  const hintEl = document.querySelector('.map-hint');
  if (hintEl) {
    hintEl.textContent = is3D
      ? 'Врти ја картата со прст или глувче · Допри град за игра!'
      : 'Рамна анимирана карта · Допри крај за да играш!';
  }

  if (is3D && map3D) {
    requestAnimationFrame(() => map3D.resize());
  }
}

// Контроли
mode3DBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('3d');
});

modeSVGBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('svg');
});

lightCycleBtn.addEventListener('click', () => {
  lightIdx = (lightIdx + 1) % LIGHT_MODES.length;
  const cur = LIGHT_MODES[lightIdx];
  lightCycleBtn.textContent = cur.label;
  sound.playClick();
  if (map3D) map3D.applyTimeOfDay(cur.id);
});

zoomInBtn.addEventListener('click', () => {
  sound.playClick();
  if (map3D) map3D.zoomBy(-2.2);
});

zoomOutBtn.addEventListener('click', () => {
  sound.playClick();
  if (map3D) map3D.zoomBy(2.2);
});

resetCameraBtn.addEventListener('click', () => {
  sound.playClick();
  if (map3D) map3D.resetCamera();
  announce('Прикажана е целата карта на Македонија.');
});

motionToggleBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  document.body.classList.toggle('motion-paused', motionPaused);
  if (map3D) map3D.setMotionPaused(motionPaused);
  motionToggleBtn.textContent = motionPaused ? 'Продолжи движење' : 'Паузирај движење';
  announce(motionPaused ? 'Движењата се паузирани.' : 'Движењата се вклучени.');
});

soundToggleBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  soundToggleBtn.textContent = muted ? '🔇 Без звук' : '🔊 Звук';
  soundToggleBtn.setAttribute('aria-pressed', String(!muted));
});

mascotDismissBtn.addEventListener('click', () => {
  const minimized = mascotGuide.classList.toggle('is-minimized');
  mascotDismissBtn.textContent = minimized ? '+' : '−';
});

passportOpenBtn.addEventListener('click', () => {
  sound.playClick();
  renderPassport();
  passportDialog.showModal();
});

playRegionBtn.addEventListener('click', () => {
  const reg = REGIONS.find((r) => r.id === selectedRegionId);
  if (!reg) return;
  sound.playClick();
  document.title = `${reg.game.title} | Авантура низ Македонија`;
  gameManager.open(reg);
});

// Почеток
setMascotMessage(
  'Здраво, истражувачу! Јас сум Рисче! Допри на кој било град на картата и ајде да играме!',
  'happy'
);
refreshProgressUI();
renderRegionDetail(selectedRegionId);
liveOverlay.setState(null, selectedRegionId);
topoAtlas.setState(null, selectedRegionId);
