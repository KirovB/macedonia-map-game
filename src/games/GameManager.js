// Пристапен детски менаџер за 8-те регионални игри во нативен <dialog>
// Вклучува водич Рисче на секој екран, 3-2-1 одбројување за временски игри,
// адаптација за возраст (6–8 / 9–12), чисти SVG икони во HUD, печат-анимација и 3★ холографски сјај!

import { createSkopjeBridgeGame } from './skopjeBridgeGame.js';
import { createOhridPearlGame } from './ohridPearlGame.js';
import { createPelagonijaMosaicGame } from './pelagonijaMosaicGame.js';
import { createPologSkiGame } from './pologSkiGame.js';
import { createVardarHarvestGame } from './vardarHarvestGame.js';
import { createEastRiceGame } from './eastRiceGame.js';
import { createSoutheastDojranGame } from './southeastDojranGame.js';
import { createNortheastKokinoGame } from './northeastKokinoGame.js';
import { createStrumicaFarmGame } from './strumicaFarmGame.js';
import { getRegionEmblemSVG, getMascotSVG } from '../map/regionEmblems.js';
import { sound } from '../audio/soundEngine.js';

const GAME_FACTORIES = {
  'skopje-bridge': createSkopjeBridgeGame,
  'ohrid-pearl': createOhridPearlGame,
  'pelagonija-mosaic': createPelagonijaMosaicGame,
  'polog-ski': createPologSkiGame,
  'vardar-harvest': createVardarHarvestGame,
  'east-rice': createEastRiceGame,
  'southeast-dojran': createSoutheastDojranGame,
  'strumica-farm': createStrumicaFarmGame,
  'northeast-kokino': createNortheastKokinoGame,
};

// Компактни вградени SVG икони за HUD (конзистентни на сите ОС, без сурови ❤️/🟢/⏱️ емоџи!)
const HUD_SVG_HEART =
  '<svg class="hud-svg-icon hud-heart" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" style="vertical-align:-3px;margin:0 1px;display:inline-block">' +
  '<path d="M10 17.6C9.6 17.3 2.2 12.2 2.2 6.8a4.3 4.3 0 0 1 7.8-2.5 4.3 4.3 0 0 1 7.8 2.5c0 5.4-7.4 10.5-7.8 10.8Z" fill="#e0523c" stroke="#9e2a19" stroke-width="1.4" stroke-linejoin="round"/>' +
  '<circle cx="6.8" cy="6.6" r="1.4" fill="#ff9e8e" opacity="0.8"/>' +
  '</svg>';

const HUD_SVG_HEART_EMPTY =
  '<svg class="hud-svg-icon hud-heart-empty" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" style="vertical-align:-3px;margin:0 1px;display:inline-block">' +
  '<path d="M10 17.6C9.6 17.3 2.2 12.2 2.2 6.8a4.3 4.3 0 0 1 7.8-2.5 4.3 4.3 0 0 1 7.8 2.5c0 5.4-7.4 10.5-7.8 10.8Z" fill="#efe7d6" stroke="#bfb29a" stroke-width="1.4" stroke-linejoin="round"/>' +
  '</svg>';

const HUD_SVG_TARGET =
  '<svg class="hud-svg-icon hud-target-dot" viewBox="0 0 18 18" width="15" height="15" aria-hidden="true" style="vertical-align:-2.5px;margin:0 2px;display:inline-block">' +
  '<circle cx="9" cy="9" r="7.5" fill="#baf2c8" stroke="#2c9c43" stroke-width="1.4"/>' +
  '<circle cx="9" cy="9" r="4.2" fill="#2dc653"/>' +
  '</svg>';

const HUD_SVG_CLOCK =
  '<svg class="hud-svg-icon hud-clock" viewBox="0 0 20 20" width="15" height="15" aria-hidden="true" style="vertical-align:-2.5px;margin-right:3px;display:inline-block">' +
  '<circle cx="10" cy="11" r="7" fill="#eef8fc" stroke="#1b7ca3" stroke-width="1.7"/>' +
  '<path d="M10 7.2v4l2.7 1.6" fill="none" stroke="#1b7ca3" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M7.5 2.5h5" stroke="#1b7ca3" stroke-width="1.7" stroke-linecap="round"/>' +
  '</svg>';

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderHeartsHTML(current, max = 3) {
  const safeCur = Math.max(0, Math.min(max, current));
  return `${HUD_SVG_HEART.repeat(safeCur)}${HUD_SVG_HEART_EMPTY.repeat(Math.max(0, max - safeCur))}`;
}

function formatHUDHTML(value) {
  if (value && typeof value === 'object' && typeof value.hearts === 'object') {
    const label = value.label ? `${escapeHTML(value.label)} ` : '';
    const { current = 0, max = 3 } = value.hearts;
    return `${label}<span class="hud-hearts-wrap" aria-label="${current} од ${max} срца">${renderHeartsHTML(current, max)}</span>`;
  }
  const escaped = escapeHTML(value);
  return escaped
    .replace(/\[heart\]|❤️|❤/g, HUD_SVG_HEART)
    .replace(/\[empty\]|🤍/g, HUD_SVG_HEART_EMPTY)
    .replace(/\[target\]|🟢/g, HUD_SVG_TARGET)
    .replace(/\[pearl\]/g, '<span class="hud-pearl"></span>')
    .replace(/\[track:(\d+)\]/g, '<span class="hud-track"><i style="width:$1%"></i></span>')
    .replace(/\[clock\]|⏱️|⏱/g, HUD_SVG_CLOCK);
}

export class GameManager {
  constructor(dialogEl, { onResult, onClose }) {
    this.dialog = dialogEl;
    this.onResult = onResult;
    this.onClose = onClose;
    this.activeInstance = null;
    this.currentRegion = null;
    this.ageGroup = '6-8';
    this.statusHoldUntil = 0;
    this.countdownTimers = [];

    this.titleEl = dialogEl.querySelector('#game-dialog-title');
    this.subtitleEl = dialogEl.querySelector('#game-dialog-subtitle');
    this.badgeEl = dialogEl.querySelector('#game-dialog-badge');
    this.hudScore = dialogEl.querySelector('#hud-score');
    this.hudGoal = dialogEl.querySelector('#hud-goal');
    this.hudTime = dialogEl.querySelector('#hud-time');
    this.hudStatus = dialogEl.querySelector('#hud-status');
    this.controlsHint = dialogEl.querySelector('#game-controls-hint');
    this.stageEl = dialogEl.querySelector('#game-stage');

    // Почетен прекривач „Почни! ▶“ за временски игри (децата да стигнат да прочитаат!)
    this.startOverlay = dialogEl.querySelector('#game-start-overlay');
    this.startTitle = dialogEl.querySelector('#start-overlay-title');
    this.startDesc = dialogEl.querySelector('#start-overlay-desc');
    this.startEmblem = dialogEl.querySelector('#start-overlay-emblem');
    this.startMascot = dialogEl.querySelector('#start-overlay-mascot');
    this.startBtn = dialogEl.querySelector('#game-start-btn');

    // Прекривач за игриво 3 → 2 → 1 → Почни! одбројување
    this.countdownOverlay = dialogEl.querySelector('#game-countdown-overlay');
    this.countdownNumber = dialogEl.querySelector('#countdown-number');

    // Резултат и прослава со Рисче + налепница-печат
    this.resultOverlay = dialogEl.querySelector('#game-result-overlay');
    this.resultConfetti = dialogEl.querySelector('#result-confetti');
    this.resultMascot = dialogEl.querySelector('#result-mascot');
    this.resultTitle = dialogEl.querySelector('#result-title');
    this.resultStars = dialogEl.querySelector('#result-stars');
    this.resultStickerBox = dialogEl.querySelector('#result-sticker-box');
    this.resultSummary = dialogEl.querySelector('#result-summary');
    this.resultFact = dialogEl.querySelector('#result-fact');
    this.replayBtn = dialogEl.querySelector('#game-replay-btn');

    if (this.startBtn) {
      this.startBtn.addEventListener('click', () => {
        sound.playClick();
        if (this.startOverlay) this.startOverlay.hidden = true;
        if (this.currentRegion) {
          if (this.currentRegion.game.timed) {
            this.runCountdownThenStart(this.currentRegion);
          } else {
            this.startInstance(this.currentRegion);
          }
        }
      });
    }

    if (this.replayBtn) {
      this.replayBtn.addEventListener('click', () => {
        sound.playClick();
        if (this.currentRegion) {
          if (this.currentRegion.game.timed) {
            this.runCountdownThenStart(this.currentRegion);
          } else {
            this.startInstance(this.currentRegion);
          }
        }
      });
    }

    this.dialog.addEventListener('close', () => {
      this.cleanup();
      this.dialog.returnValue = '';
      this.onClose();
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = this.dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      this.dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      this.dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) this.dialog.close();
      });
    }
  }

  open(region, { ageGroup = '6-8' } = {}) {
    this.currentRegion = region;
    this.ageGroup = ageGroup === '9-12' ? '9-12' : '6-8';
    this.statusHoldUntil = 0;

    if (this.titleEl) this.titleEl.textContent = region.game.title;
    if (this.subtitleEl) {
      const modeLabel = this.ageGroup === '9-12' ? '9–12 год.' : '6–8 год.';
      this.subtitleEl.textContent = `${region.name} · ${region.game.subtitle} · ${modeLabel}`;
    }
    if (this.badgeEl) this.badgeEl.textContent = region.game.badge;
    if (this.controlsHint) this.controlsHint.textContent = region.game.controls;
    if (this.resultOverlay) this.resultOverlay.hidden = true;
    if (this.countdownOverlay) this.countdownOverlay.hidden = true;

    this.dialog.classList.toggle('is-immersive', Boolean(region.game.immersive));
    this.dialog.classList.toggle('is-own-hud', Boolean(region.game.ownHud));
    if (!this.dialog.open) {
      this.dialog.showModal();
    }

    if (region.game.timed) {
      this.cleanup();
      if (this.startEmblem) this.startEmblem.innerHTML = getRegionEmblemSVG(region.id);
      if (this.startMascot) this.startMascot.innerHTML = getMascotSVG('wave');
      if (this.startTitle) this.startTitle.textContent = region.game.title;
      if (this.startDesc) this.startDesc.textContent = region.game.instructions;
      if (this.hudScore) this.hudScore.textContent = 'Подготви се!';
      if (this.hudGoal) this.hudGoal.textContent = region.name;
      if (this.hudTime) this.hudTime.innerHTML = formatHUDHTML('[clock] Чека старт');
      if (this.hudStatus) {
        this.hudStatus.textContent = 'Прочитај го упатството и кликни „Почни игра!“ кога си подготвен/а.';
      }
      if (region.game.immersive) this.startInstance(region);
      if (this.startDesc) this.activeInstance?.fillStart?.(this.startDesc);
      if (this.startOverlay) this.startOverlay.hidden = false;
      requestAnimationFrame(() => this.startBtn?.focus());
    } else {
      if (this.startOverlay) this.startOverlay.hidden = true;
      requestAnimationFrame(() => this.startInstance(region));
    }
  }

  clearCountdownTimers() {
    while (this.countdownTimers.length > 0) {
      clearTimeout(this.countdownTimers.pop());
    }
    if (this.countdownOverlay) this.countdownOverlay.hidden = true;
  }

  // Full-screen games are already on screen behind the countdown; the others are created after it
  beginOrStart(region) {
    if (region.game.immersive && this.activeInstance) {
      if (this.countdownOverlay) this.countdownOverlay.hidden = true;
      this.activeInstance.begin();
    } else {
      this.startInstance(region);
      this.activeInstance?.begin?.();
    }
  }

  runCountdownThenStart(region) {
    const ready = region.game.immersive && this.activeInstance && this.resultOverlay?.hidden;
    if (ready) this.clearCountdownTimers();
    else if (region.game.immersive) this.startInstance(region);
    else this.cleanup();
    if (this.startOverlay) this.startOverlay.hidden = true;
    if (this.resultOverlay) this.resultOverlay.hidden = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (region.game.instant || prefersReduced || !this.countdownOverlay || !this.countdownNumber) {
      sound.playGo();
      this.beginOrStart(region);
      return;
    }

    this.countdownOverlay.hidden = false;
    const steps = [
      { label: '3', beat: 3 },
      { label: '2', beat: 2 },
      { label: '1', beat: 1 },
      { label: 'Почни!', beat: 0 },
    ];
    const BEAT_MS = 550;

    steps.forEach((step, idx) => {
      const id = setTimeout(() => {
        if (!this.dialog.open || this.currentRegion !== region) return;
        this.countdownNumber.textContent = step.label;
        this.countdownNumber.classList.remove('countdown-pop');
        void this.countdownNumber.offsetWidth;
        this.countdownNumber.classList.add('countdown-pop');
        if (this.hudTime) {
          this.hudTime.innerHTML = formatHUDHTML(
            step.beat > 0 ? `[clock] ${step.label}...` : '✨ Почни!'
          );
        }
        if (step.beat > 0) {
          sound.playCountdown(step.beat);
        } else {
          sound.playGo();
        }
      }, idx * BEAT_MS);
      this.countdownTimers.push(id);
    });

    const startId = setTimeout(() => {
      if (!this.dialog.open || this.currentRegion !== region) return;
      if (this.countdownOverlay) this.countdownOverlay.hidden = true;
      this.beginOrStart(region);
    }, steps.length * BEAT_MS);
    this.countdownTimers.push(startId);
  }

  spawnConfetti() {
    if (!this.resultConfetti) return;
    this.resultConfetti.innerHTML = '';
    const colors = ['#f4b429', '#e0523c', '#1ca3d4', '#3da84f', '#e86fa0', '#ffda57'];
    for (let i = 0; i < 28; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${(i / 28) * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${(i % 7) * 0.08}s`;
      piece.style.setProperty('--drift', `${((i % 5) - 2) * 26}px`);
      this.resultConfetti.appendChild(piece);
    }
  }

  startInstance(region) {
    this.cleanup();
    this.statusHoldUntil = 0;
    if (this.startOverlay) this.startOverlay.hidden = true;
    if (this.resultOverlay) this.resultOverlay.hidden = true;
    if (this.countdownOverlay) this.countdownOverlay.hidden = true;
    if (this.stageEl) this.stageEl.innerHTML = '';

    const factory = GAME_FACTORIES[region.game.id];
    if (!factory) return;

    this.activeInstance = factory(this.stageEl, {
      ageGroup: this.ageGroup,
      onHUD: ({ score, goal, time, status, important }) => {
        if (score !== undefined && this.hudScore) this.hudScore.innerHTML = formatHUDHTML(score);
        if (goal !== undefined && this.hudGoal) this.hudGoal.innerHTML = formatHUDHTML(goal);
        if (time !== undefined && this.hudTime) this.hudTime.innerHTML = formatHUDHTML(time);
        const now = performance.now();
        if (status && this.hudStatus) {
          if (important) {
            this.hudStatus.innerHTML = formatHUDHTML(status);
            this.statusHoldUntil = now + 1850;
          } else if (now >= this.statusHoldUntil) {
            this.hudStatus.innerHTML = formatHUDHTML(status);
          }
        }
      },
      onFinish: ({ won, score, stars, summary, detailsHTML = '' }) => {
        if (this.resultTitle) {
          this.resultTitle.textContent = won
            ? 'Браво, истражувачу! 🎉'
            : 'Одличен обид! Ајде пак! 🌟';
        }

        if (this.resultMascot) {
          this.resultMascot.innerHTML = getMascotSVG(won ? 'cheer' : 'thinking');
        }

        // Анимирани ѕвездички
        if (this.resultStars) {
          this.resultStars.innerHTML = '';
          for (let i = 0; i < 3; i++) {
            const sp = document.createElement('span');
            sp.className = i < stars ? 'star-pop is-earned' : 'star-pop';
            sp.style.animationDelay = `${i * 0.14}s`;
            sp.textContent = i < stars ? '★' : '☆';
            this.resultStars.appendChild(sp);
          }
          this.resultStars.setAttribute('aria-label', `${stars} од 3 ѕвезди`);
        }

        if (this.resultSummary) {
          this.resultSummary.textContent = summary;
          this.resultDetails ??= this.resultSummary.insertAdjacentElement('afterend', document.createElement('div'));
          this.resultDetails.innerHTML = detailsHTML; // written by the game itself, never by a player
        }

        if (won) {
          this.spawnConfetti();
          if (this.resultStickerBox) {
            this.resultStickerBox.hidden = false;
            this.resultStickerBox.classList.remove('sticker-stamp-in', 'is-holo');
            this.resultStickerBox.innerHTML = `
              <div class="unlocked-sticker-emblem">${getRegionEmblemSVG(region.id)}</div>
              <div>
                <span class="unlocked-tag">${stars === 3 ? 'Златна 3★ налепница!' : 'Отклучена налепница!'}</span>
                <strong>${region.stickerName}</strong>
              </div>
            `;
            void this.resultStickerBox.offsetWidth;
            this.resultStickerBox.classList.add('sticker-stamp-in');
            if (stars === 3) {
              this.resultStickerBox.classList.add('is-holo');
            }
          }
          sound.playStamp();
        } else {
          if (this.resultConfetti) this.resultConfetti.innerHTML = '';
          if (this.resultStickerBox) {
            this.resultStickerBox.hidden = true;
            this.resultStickerBox.classList.remove('sticker-stamp-in', 'is-holo');
          }
        }

        if (this.resultFact) {
          this.resultFact.innerHTML = `<strong>Дали знаеше? 💡</strong> ${region.funFact}`;
        }
        if (this.resultOverlay) this.resultOverlay.hidden = false;
        this.onResult(region.id, { won, score, stars });
      },
    });
  }

  cleanup() {
    this.clearCountdownTimers();
    if (this.activeInstance) {
      this.activeInstance.destroy();
      this.activeInstance = null;
    }
    if (this.stageEl) this.stageEl.innerHTML = '';
  }
}
