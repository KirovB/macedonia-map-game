// Пристапен детски менаџер за 8-те регионални игри во нативен <dialog>
// Вклучува водич Рисче на секој екран, 3-2-1 одбројување за временски игри,
// адаптација за возраст (6–8 / 9–12), печат-анимација за налепница и холографски 3★ сјај!

import { createSkopjeBridgeGame } from './skopjeBridgeGame.js';
import { createOhridPearlGame } from './ohridPearlGame.js';
import { createPelagonijaMosaicGame } from './pelagonijaMosaicGame.js';
import { createPologSkiGame } from './pologSkiGame.js';
import { createVardarHarvestGame } from './vardarHarvestGame.js';
import { createEastRiceGame } from './eastRiceGame.js';
import { createSoutheastDojranGame } from './southeastDojranGame.js';
import { createNortheastKokinoGame } from './northeastKokinoGame.js';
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
  'northeast-kokino': createNortheastKokinoGame,
};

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
      if (this.hudTime) this.hudTime.textContent = '⏱️ Чека старт';
      if (this.hudStatus) {
        this.hudStatus.textContent = 'Прочитај го упатството и кликни „Почни игра!“ кога си подготвен/а.';
      }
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

  runCountdownThenStart(region) {
    this.cleanup();
    if (this.startOverlay) this.startOverlay.hidden = true;
    if (this.resultOverlay) this.resultOverlay.hidden = true;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !this.countdownOverlay || !this.countdownNumber) {
      sound.playGo();
      this.startInstance(region);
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
        if (this.hudTime) this.hudTime.textContent = step.beat > 0 ? `⏱️ ${step.label}...` : '✨ Почни!';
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
      this.startInstance(region);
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
        if (score !== undefined && this.hudScore) this.hudScore.textContent = score;
        if (goal !== undefined && this.hudGoal) this.hudGoal.textContent = goal;
        if (time !== undefined && this.hudTime) this.hudTime.textContent = time;
        const now = performance.now();
        if (status && this.hudStatus) {
          if (important) {
            this.hudStatus.textContent = status;
            this.statusHoldUntil = now + 1850;
          } else if (now >= this.statusHoldUntil) {
            this.hudStatus.textContent = status;
          }
        }
      },
      onFinish: ({ won, score, stars, summary }) => {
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

        if (this.resultSummary) this.resultSummary.textContent = summary;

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
