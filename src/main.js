// Главен контролер за детската „Авантура низ Македонија!“
import '@fontsource/nunito/cyrillic-500.css';
import '@fontsource/nunito/cyrillic-600.css';
import '@fontsource/nunito/cyrillic-700.css';
import '@fontsource/nunito/cyrillic-800.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './style.css';
import './look.css';
import { REGIONS } from './data/regions.js';
import { MacedoniaMap3D } from './map/Map3D.js';
import { MapLabels } from './map/MapLabels.js';
import { TopographicSVGMap } from './map/MapSVGOverlay.js';
import { getRegionEmblemSVG, getMascotSVG, getIconSVG } from './map/regionEmblems.js';
import { GameManager } from './games/GameManager.js';
import { sound } from './audio/soundEngine.js';

const STORAGE_KEY = 'makedonija-karta-progress-v1';
const AGE_STORAGE_KEY = 'makedonija-karta-age-v1';
const CERT_NAME_KEY = 'makedonija-karta-cert-name-v1';

const MK_MONTHS = [
  'јануари',
  'февруари',
  'март',
  'април',
  'мај',
  'јуни',
  'јули',
  'август',
  'септември',
  'октомври',
  'ноември',
  'декември',
];

function safeLoadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeLoadString(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

function safeSave(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Игнорирај во sandbox iframe
  }
}

// Иницијална состојба
const progress = safeLoadJSON(STORAGE_KEY, {});
let ageGroup = safeLoadString(AGE_STORAGE_KEY, '6-8') === '9-12' ? '9-12' : '6-8';
let certChildName = safeLoadString(CERT_NAME_KEY, '');
let selectedRegionId = null;
// the fishing game used to belong to the whole south-east; its stars move with it to Dojran
if (progress.jugoistocen && !progress.dojran && !safeLoadString('makedonija-karta-split-v1', '')) { progress.dojran = progress.jugoistocen; delete progress.jugoistocen; safeSave(STORAGE_KEY, progress); }
safeSave('makedonija-karta-split-v1', '1');
let hoveredRegionId = null;
let viewMode = '3d';
let motionPaused = false;
let currentLightMode = 'noon';
let isSpeaking = false;
let speakFallbackTimer = null;
let pendingFlyover = false;

// DOM елементи
const map3DHost = document.getElementById('map-3d-container');
const svgOverlayEl = document.getElementById('map-labels');
const svgAtlasHost = document.getElementById('map-svg-atlas');
const mode3DBtn = document.getElementById('mode-3d-btn');
const modeSVGBtn = document.getElementById('mode-svg-btn');
const parentSettingsBtn = document.getElementById('parent-settings-btn');
const parentSettingsMenu = document.getElementById('parent-settings-menu');
const parentLightSection = document.getElementById('parent-light-section');
const mapZoomControls = document.getElementById('map-zoom-controls');
const zoomInBtn = document.getElementById('zoom-in-btn');
const zoomOutBtn = document.getElementById('zoom-out-btn');
const resetCameraBtn = document.getElementById('reset-camera-btn');
const motionToggleBtn = document.getElementById('motion-toggle-btn');
const motionToggleLabel = document.getElementById('motion-toggle-label');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const soundToggleIcon = document.getElementById('sound-toggle-icon');
const soundToggleLabel = document.getElementById('sound-toggle-label');

const completedCountEl = document.getElementById('completed-count');
const totalStarsEl = document.getElementById('total-stars');
const totalStarsNumEl = document.getElementById('total-stars-num');
const headerPassportSlots = document.getElementById('header-passport-slots');

const mascotAvatar = document.getElementById('mascot-avatar');
const mascotText = document.getElementById('mascot-text');

const detailEmblem = document.getElementById('detail-emblem');
const detailRegionName = document.getElementById('detail-region-name');
const detailCities = document.getElementById('detail-cities');
const detailFactLine = document.getElementById('detail-fact-line');
const readAloudBtn = document.getElementById('read-aloud-btn');
const readAloudLabel = document.getElementById('read-aloud-label');
const detailGameBadge = document.getElementById('detail-game-badge');
const detailStars = document.getElementById('detail-stars');
const detailGameTitle = document.getElementById('detail-game-title');
const playRegionBtn = document.getElementById('play-region-btn');
const playBtnIcon = document.getElementById('play-btn-icon');
const playBtnLabel = document.getElementById('play-btn-label');
const regionsPillsEl = document.getElementById('regions-pills');
const announcer = document.getElementById('sr-announcer');

const passportOpenBtn = document.getElementById('passport-open-btn');
const passportDialog = document.getElementById('passport-dialog');
const passportGrid = document.getElementById('passport-grid');
const passportGrandBanner = document.getElementById('passport-grand-banner');
const passportCertificate = document.getElementById('passport-certificate');
const certNameInput = document.getElementById('cert-name-input');
const certNamePreview = document.getElementById('cert-name-preview');
const certStarsPreview = document.getElementById('cert-stars-preview');
const certDatePreview = document.getElementById('cert-date-preview');
const certMascotEl = document.getElementById('cert-mascot');
const certEmblemsRow = document.getElementById('cert-emblems-row');
const certPrintBtn = document.getElementById('cert-print-btn');

// Пополни ги сите вградени SVG икони на стартување
function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((slot) => {
    const iconName = slot.dataset.icon;
    if (iconName) slot.innerHTML = getIconSVG(iconName);
  });
}
hydrateIcons();

function announce(msg) {
  announcer.textContent = '';
  requestAnimationFrame(() => {
    announcer.textContent = msg;
  });
}

function setMascotMessage(text, pose = 'happy') {
  mascotAvatar.innerHTML = getMascotSVG(pose);
  mascotText.textContent = text;
}

function formatMacedonianDate(date = new Date()) {
  return `${date.getDate()} ${MK_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// ============================================================================
// ГЛАСОВНО ЧИТАЊЕ („🔊 Слушни“) СО MK-MK / SR / HR FALLBACK + НЕЖЕН ЗВУК
// ============================================================================
function setSpeakingUI(active) {
  isSpeaking = active;
  readAloudBtn.classList.toggle('is-speaking', active);
  readAloudLabel.textContent = active ? 'Стоп' : 'Слушни';
}

function stopSpeech() {
  if (speakFallbackTimer) {
    clearTimeout(speakFallbackTimer);
    speakFallbackTimer = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Игнорирај во ограничени средини
    }
  }
  setSpeakingUI(false);
}

function pickBestVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const priority = ['mk-mk', 'mk', 'sr-rs', 'sr', 'hr-hr', 'hr', 'bs', 'bg'];
  for (const tag of priority) {
    const found = voices.find((v) => (v.lang || '').toLowerCase().startsWith(tag));
    if (found) return found;
  }
  return voices[0] || null;
}

function speakText(text) {
  if (isSpeaking) {
    stopSpeech();
    return;
  }
  stopSpeech();

  const canSpeak =
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined' &&
    !sound.muted;

  if (!canSpeak) {
    if (sound.playHint) sound.playHint();
    else sound.playClick();
    setSpeakingUI(true);
    speakFallbackTimer = setTimeout(() => setSpeakingUI(false), 1200);
    return;
  }

  try {
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickBestVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang || 'mk-MK';
    } else {
      utter.lang = 'mk-MK';
    }
    utter.rate = 0.94;
    utter.pitch = 1.06;

    let started = false;
    utter.onstart = () => {
      started = true;
      setSpeakingUI(true);
    };
    utter.onend = () => {
      setSpeakingUI(false);
    };
    utter.onerror = () => {
      setSpeakingUI(false);
      if (!started) {
        if (sound.playHint) sound.playHint();
        else sound.playClick();
      }
    };

    setSpeakingUI(true);
    window.speechSynthesis.speak(utter);

    // Безбедносна ограда ако headless/ограничен прелистувач никогаш не испрати onend
    speakFallbackTimer = setTimeout(() => {
      if (!started && !window.speechSynthesis.speaking) {
        setSpeakingUI(false);
        if (sound.playHint) sound.playHint();
      }
    }, 900);
  } catch {
    if (sound.playHint) sound.playHint();
    else sound.playClick();
    setSpeakingUI(false);
  }
}

if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    pickBestVoice();
  });
}

// ============================================================================
// FALLBACK ЗА POPOVER И LIGHT-DISMISS НА ДИЈАЛОГ (Modern Web Guidance)
// ============================================================================
if (!Object.hasOwn(HTMLElement.prototype, 'popover') && parentSettingsBtn && parentSettingsMenu) {
  const closePopoverFallback = () => parentSettingsMenu.classList.remove(':popover-open');
  parentSettingsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    parentSettingsMenu.classList.toggle(':popover-open');
  });
  document.addEventListener('click', (e) => {
    if (
      parentSettingsMenu.classList.contains(':popover-open') &&
      !parentSettingsMenu.contains(e.target) &&
      e.target !== parentSettingsBtn
    ) {
      closePopoverFallback();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopoverFallback();
  });
}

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

// ============================================================================
// ВОЗРАСТ / ТЕЖИНА (6–8 год. Полесно vs 9–12 год. Предизвик)
// ============================================================================
function syncAgeButtons() {
  document.querySelectorAll('[data-age-choice]').forEach((btn) => {
    const active = btn.dataset.ageChoice === ageGroup;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function setAgeGroup(nextAge, notify = true) {
  ageGroup = nextAge === '9-12' ? '9-12' : '6-8';
  safeSave(AGE_STORAGE_KEY, ageGroup);
  syncAgeButtons();
  if (notify) {
    sound.playClick();
    if (ageGroup === '6-8') {
      setMascotMessage('Супер! Полесен режим (6–8 год.) — помирно темпо и повеќе помош!', 'wave');
      announce('Избран е режим за 6 до 8 години (Полесно).');
    } else {
      setMascotMessage('Одлично! Режим Предизвик (9–12 год.) — побрзи авантури за храбри истражувачи!', 'cheer');
      announce('Избран е режим за 9 до 12 години (Предизвик).');
    }
  }
}

document.querySelectorAll('[data-age-choice]').forEach((btn) => {
  btn.addEventListener('click', () => setAgeGroup(btn.dataset.ageChoice, true));
});
syncAgeButtons();

// ============================================================================
// ИНСТАНЦИ НА 3D КАРТАТА, SVG OVERLAY И 2D АТЛАСОТ
// ============================================================================
const liveOverlay = new MapLabels(svgOverlayEl, {
  onSelectRegion: (id) => selectRegion(id, true),
  onHoverRegion: (id) => setHover(id),
});

const topoAtlas = new TopographicSVGMap(svgAtlasHost, {
  onSelectRegion: (id) => selectRegion(id, true),
  onHoverRegion: (id) => setHover(id),
});

// Колку од екранот покриваат лентата и панелот (картата се центрира во слободниот дел)
function mapInsets() {
  const low = map3DHost.clientHeight < 520;
  return { top: low ? 34 : 66, left: 0, right: 0, bottom: low ? 26 : 74 };
}

let map3D = null;
try {
  map3D = new MacedoniaMap3D(map3DHost, {
    onHoverRegion: (id) => setHover(id),
    onSelectRegion: (id) => selectRegion(id, false),
    onProjectionUpdate: (proj) => liveOverlay.updateProjection(proj),
    getInsets: mapInsets,
  });
} catch (err) {
  console.warn('WebGL не е достапен, премин во Рамна карта:', err);
  setViewMode('svg');
}

// ============================================================================
// МЕНАЏЕР НА ИГРИ (GameManager)
// ============================================================================
const gameManager = new GameManager(document.getElementById('game-dialog'), {
  onResult: (regionId, { won, score, stars }) => {
    if (!won) {
      setMascotMessage('Нема гајле, истражувачу! Ајде да пробаме уште еднаш — сигурно ќе успееш!', 'thinking');
      return;
    }

    const prevCompletedCount = Object.keys(progress).filter((id) => (progress[id]?.stars || 0) > 0).length;
    const prev = progress[regionId] || { stars: 0, bestScore: 0 };
    progress[regionId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score),
    };
    safeSave(STORAGE_KEY, progress);

    refreshProgressUI(regionId);
    renderRegionDetail(selectedRegionId);

    const newCompletedCount = Object.keys(progress).filter((id) => (progress[id]?.stars || 0) > 0).length;
    const reg = REGIONS.find((r) => r.id === regionId);

    if (newCompletedCount >= REGIONS.length) {
      pendingFlyover = true;
      map3D?.flyoverCelebration?.();
      setMascotMessage(
        'УРАА! Ги освои сите 9 краишта! Отвори го Пасошот за твојата Диплома за печатење!',
        'cheer'
      );
      announce('Честитки! Ги освои сите 9 краишта и ја отклучи Дипломата во Пасошот!');
      if (prevCompletedCount < REGIONS.length) {
        renderPassport();
      }
    } else if (reg) {
      setMascotMessage(
        `Браво! Ја освои налепницата „${reg.stickerName}“ со ${stars} ѕвездички!`,
        'cheer'
      );
      announce(`Освоени ${stars} ѕвезди за ${reg.name}.`);
    }
  },
  onClose: () => {
    map3D?.setPaused(false);
    document.title = 'Авантура низ Македонија — 3D Карта и 9 Детски Игри';
    if (pendingFlyover) {
      pendingFlyover = false;
      map3D?.flyoverCelebration?.();
    }
  },
});

// ============================================================================
// ИНТЕРАКЦИЈА СО КРАИШТАТА И ПАНЕЛОТ
// ============================================================================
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
  if (!reg) {
    selectedRegionId = null;
    document.body.classList.remove('has-game');
    liveOverlay.setState(null, null);
    topoAtlas.setState(null, null);
    return;
  }
  if (id === selectedRegionId) { playRegionBtn.click(); return; } // a second tap plays
  selectedRegionId = id;
  document.body.classList.add('has-game');
  stopSpeech();

  if (typeof sound.playHop === 'function') {
    sound.playHop();
  } else {
    sound.playClick();
  }

  if (map3D && alsoFocus3D) {
    map3D.focusRegion(id);
  }
  liveOverlay.setState(hoveredRegionId, selectedRegionId);
  topoAtlas.setState(hoveredRegionId, selectedRegionId);
  renderRegionDetail(id);
  renderRegionPills();
  setMascotMessage(reg.mascotLine, 'happy');
  announce(`Избран е ${reg.name}. Игра: ${reg.game.title}.`);
}

function renderStarsMarkup(earned, total = 3) {
  let html = '';
  for (let i = 0; i < total; i++) {
    html += `<span class="${i < earned ? 'star-lit' : 'star-dim'}" aria-hidden="true">${getIconSVG('star')}</span>`;
  }
  return html;
}

function renderRegionDetail(id) {
  const reg = REGIONS.find((r) => r.id === id) || REGIONS[0];
  const st = progress[reg.id]?.stars || 0;

  detailEmblem.innerHTML = getRegionEmblemSVG(reg.id);
  detailRegionName.textContent = reg.game.title;
  detailCities.textContent = reg.shortName;
  detailFactLine.textContent = reg.shortFact || reg.mascotLine;
  detailGameBadge.textContent = reg.game.badge;
  detailStars.innerHTML = renderStarsMarkup(st, 3);
  detailStars.setAttribute('aria-label', `${st} од 3 ѕвезди`);
  detailGameTitle.textContent = reg.game.title;

  playBtnIcon.innerHTML = getIconSVG(st > 0 ? 'replay' : 'play');
  playBtnLabel.textContent = st > 0 ? 'Играј пак!' : 'Играј!';
}

function renderRegionPills() {
  regionsPillsEl.innerHTML = '';
  for (const reg of REGIONS) {
    const st = progress[reg.id]?.stars || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `region-pill-btn${reg.id === selectedRegionId ? ' is-active' : ''}${st > 0 ? ' is-won' : ''}`;
    btn.setAttribute('aria-current', reg.id === selectedRegionId ? 'true' : 'false');
    btn.innerHTML = `
      <span class="region-swatch" style="background:${reg.accent}"></span>
      <span>${reg.shortName}</span>
      ${st > 0 ? `<span class="pill-star-mark" aria-label="${st} ѕвезди">${'★'.repeat(st)}</span>` : ''}
    `;
    btn.addEventListener('pointerenter', () => setHover(reg.id));
    btn.addEventListener('pointerleave', () => setHover(null));
    btn.addEventListener('click', () => selectRegion(reg.id, true));
    regionsPillsEl.appendChild(btn);
  }
}

// ============================================================================
// ХЕРОЈСКА 8-СЛОТ ЛЕНТА ЗА ПАСОШ + ДИЈАЛОГ + ДИПЛОМА ЗА ПЕЧАТЕЊЕ
// ============================================================================
function renderHeaderPassportSlots(justWonId = null) {
  headerPassportSlots.innerHTML = '';
  for (const reg of REGIONS) {
    const st = progress[reg.id]?.stars || 0;
    const earned = st > 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `passport-slot-btn${earned ? ' is-earned' : ''}${st === 3 ? ' is-holo' : ''}${justWonId === reg.id ? ' sticker-stamp-in' : ''}`;
    btn.title = earned ? `${reg.stickerName} (${st}/3 ѕвезди)` : `${reg.name} — заклучена налепница`;
    btn.setAttribute(
      'aria-label',
      earned
        ? `${reg.stickerName}, освоени ${st} од 3 ѕвезди. Отвори пасош.`
        : `${reg.name}, заклучена налепница. Отвори пасош.`
    );
    btn.innerHTML = `
      <span class="slot-art">${getRegionEmblemSVG(reg.id)}</span>
      ${earned ? `<span class="slot-stars-badge" aria-hidden="true">${'★'.repeat(st)}</span>` : ''}
    `;
    btn.addEventListener('click', () => {
      sound.playClick();
      openPassportDialog(reg.id);
    });
    headerPassportSlots.appendChild(btn);
  }
}

function updateCertificatePreview() {
  const cleanName = (certNameInput.value || '').trim();
  certChildName = cleanName;
  safeSave(CERT_NAME_KEY, cleanName);
  certNamePreview.textContent = cleanName || 'Млад Истражувач';
}

function renderPassport(highlightRegionId = null) {
  passportGrid.innerHTML = '';
  let unlockedCount = 0;
  let totalStars = 0;

  for (const reg of REGIONS) {
    const st = progress[reg.id]?.stars || 0;
    const unlocked = st > 0;
    if (unlocked) unlockedCount += 1;
    totalStars += st;

    const card = document.createElement('div');
    card.className = `sticker-card ${unlocked ? 'is-unlocked' : 'is-locked'}${st === 3 ? ' is-holo' : ''}${highlightRegionId === reg.id ? ' is-highlighted' : ''}`;
    card.innerHTML = `
      <div class="sticker-art">${getRegionEmblemSVG(reg.id)}</div>
      <div class="sticker-title">
        ${unlocked ? reg.stickerName : `${getIconSVG('lock')}<span>Заклучена налепница</span>`}
      </div>
      <div class="sticker-region">${reg.name}</div>
      <div class="sticker-stars">${unlocked ? '★'.repeat(st) + '☆'.repeat(3 - st) : 'Допри за да играш'}</div>
    `;

    if (!unlocked) {
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      const jumpToRegion = () => {
        passportDialog.close();
        selectRegion(reg.id, true);
      };
      card.addEventListener('click', jumpToRegion);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          jumpToRegion();
        }
      });
    }

    passportGrid.appendChild(card);
  }

  const allDone = unlockedCount >= REGIONS.length;
  passportGrandBanner.hidden = !allDone;
  passportCertificate.hidden = !allDone;

  if (allDone) {
    certNameInput.value = certChildName;
    certNamePreview.textContent = certChildName || 'Млад Истражувач';
    certStarsPreview.textContent = `${totalStars} / ${REGIONS.length * 3} ѕвезди`;
    certDatePreview.textContent = formatMacedonianDate();
    certMascotEl.innerHTML = getMascotSVG('cheer');
    certEmblemsRow.innerHTML = REGIONS.map(
      (reg) => `<div class="cert-mini-emblem">${getRegionEmblemSVG(reg.id)}</div>`
    ).join('');
  }
}

function openPassportDialog(highlightRegionId = null) {
  stopSpeech();
  renderPassport(highlightRegionId);
  if (!passportDialog.open) {
    passportDialog.showModal();
  }
}

function refreshProgressUI(justWonId = null) {
  const completedIds = Object.keys(progress).filter((id) => (progress[id]?.stars || 0) > 0);
  const totalStars = completedIds.reduce((sum, id) => sum + (progress[id]?.stars || 0), 0);
  completedCountEl.textContent = `${completedIds.length}/${REGIONS.length}`;
  totalStarsNumEl.textContent = `${totalStars}/${REGIONS.length * 3}`;
  totalStarsEl.setAttribute('aria-label', `Вкупно освоени ${totalStars} од ${REGIONS.length * 3} ѕвезди`);

  if (map3D) map3D.setCompletedRegions(completedIds);
  liveOverlay.updateProgress(progress);
  topoAtlas.updateProgress(progress);
  renderHeaderPassportSlots(justWonId);
  renderRegionPills();
}

// ============================================================================
// КОНТРОЛИ (3D/2D, РОДИТЕЛСКО МЕНИ, ЗУМ, СЛУШНИ, ИГРАЈ, ПАСОШ)
// ============================================================================
function setViewMode(mode) {
  viewMode = mode;
  const is3D = mode === '3d';
  map3DHost.hidden = !is3D;
  svgOverlayEl.style.display = is3D ? '' : 'none';
  svgAtlasHost.hidden = is3D;
  mapZoomControls.style.display = is3D ? '' : 'none';
  if (parentLightSection) {
    parentLightSection.hidden = !is3D;
  }

  mode3DBtn.classList.toggle('is-active', is3D);
  mode3DBtn.setAttribute('aria-pressed', String(is3D));
  modeSVGBtn.classList.toggle('is-active', !is3D);
  modeSVGBtn.setAttribute('aria-pressed', String(!is3D));

  const hintEl = document.querySelector('.map-hint');
  if (hintEl) {
    hintEl.textContent = is3D
      ? 'Избери игра!'
      : 'Избери игра!';
  }

  if (is3D && map3D) {
    requestAnimationFrame(() => map3D.resize());
  }
}

mode3DBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('3d');
});

modeSVGBtn.addEventListener('click', () => {
  sound.playClick();
  setViewMode('svg');
});

// Осветлување во родителското мени
document.querySelectorAll('[data-light-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentLightMode = btn.dataset.lightMode || 'noon';
    document.querySelectorAll('[data-light-mode]').forEach((b) => {
      const active = b.dataset.lightMode === currentLightMode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    sound.playClick();
    if (map3D) map3D.applyTimeOfDay(currentLightMode);
  });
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

// WCAG 2.2.2 — етикетата се менува чисто без aria-pressed
motionToggleBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  document.body.classList.toggle('motion-paused', motionPaused);
  if (map3D) map3D.setMotionPaused(motionPaused);
  motionToggleLabel.textContent = motionPaused ? 'Продолжи движење' : 'Паузирај движење';
  announce(motionPaused ? 'Движењата се паузирани.' : 'Движењата се вклучени.');
});

soundToggleBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  if (muted) stopSpeech();
  soundToggleIcon.innerHTML = getIconSVG(muted ? 'soundOff' : 'soundOn');
  soundToggleLabel.textContent = muted ? 'Звук: Исклучен' : 'Звук: Вклучен';
  soundToggleBtn.setAttribute('aria-pressed', String(!muted));
});

readAloudBtn.addEventListener('click', () => {
  const reg = REGIONS.find((r) => r.id === selectedRegionId);
  if (!reg) return;
  const line = reg.shortFact || reg.mascotLine;
  speakText(`${reg.name}. ${line}`);
});

passportOpenBtn.addEventListener('click', () => {
  sound.playClick();
  openPassportDialog(null);
});

certNameInput.addEventListener('input', updateCertificatePreview);

certPrintBtn.addEventListener('click', () => {
  sound.playClick();
  updateCertificatePreview();
  window.print();
});

playRegionBtn.addEventListener('click', () => {
  const reg = REGIONS.find((r) => r.id === selectedRegionId);
  if (!reg) return;
  stopSpeech();
  sound.playClick();
  document.title = `${reg.game.title} | Авантура низ Македонија`;
  map3D?.setPaused(true);
  gameManager.open(reg, { ageGroup });
});

// Почеток
setMascotMessage(
  'Здраво, истражувачу! Јас сум Рисче! Избери град на картата и освој ги сите 9 налепници!',
  'wave'
);
refreshProgressUI();
renderRegionDetail(selectedRegionId);
liveOverlay.setState(null, selectedRegionId);
topoAtlas.setState(null, selectedRegionId);
