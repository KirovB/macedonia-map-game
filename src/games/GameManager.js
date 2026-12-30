// Пристапен детски менаџер за 8-те регионални игри во нативен <dialog>
// Вклучува екран „Почни! ▶“ за временски игри, заштита на статус-пораките,
// весела прослава со конфети, отклучена налепница и „Дали знаеше? 💡“ факт.

import { createSkopjeBridgeGame } from './skopjeBridgeGame.js';
import { createOhridPearlGame } from './ohridPearlGame.js';
import { createPelagonijaMosaicGame } from './pelagonijaMosaicGame.js';
import { createPologSkiGame } from './pologSkiGame.js';
import { createVardarHarvestGame } from './vardarHarvestGame.js';
import { createEastRiceGame } from './eastRiceGame.js';
import { createSoutheastDojranGame } from './southeastDojranGame.js';
import { createNortheastKokinoGame } from './northeastKokinoGame.js';
import { getRegionEmblemSVG } from '../map/regionEmblems.js';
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
    this.statusHoldUntil = 0;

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
    this.startBtn = dialogEl.querySelector('#game-start-btn');

    // Резултат и прослава
    this.resultOverlay = dialogEl.querySelector('#game-result-overlay');
    this.resultConfetti = dialogEl.querySelector('#result-confetti');
    this.resultTitle = dialogEl.querySelector('#result-title');
    this.resultStars = dialogEl.querySelector('#result-stars');
    this.resultStickerBox = dialogEl.querySelector('#result-sticker-box');
    this.resultSummary = dialogEl.querySelector('#result-summary');
    this.resultFact = dialogEl.querySelector('#result-fact');
    this.replayBtn = dialogEl.querySelector('#game-replay-btn');

    this.startBtn.addEventListener('click', () => {
      sound.playClick();
      this.startOverlay.hidden = true;
      if (this.currentRegion) this.startInstance(this.currentRegion);
    });

    this.replayBtn.addEventListener('click', () => {
      sound.playClick();
      if (this.currentRegion) this.startInstance(this.currentRegion);
    });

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

  open(region) {
    this.currentRegion = region;
    this.statusHoldUntil = 0;
    this.titleEl.textContent = region.game.title;
    this.subtitleEl.textContent = `${region.name} · ${region.game.subtitle}`;
    this.badgeEl.textContent = region.game.badge;
    this.controlsHint.textContent = region.game.controls;
    this.resultOverlay.hidden = true;

    if (!this.dialog.open) {
      this.dialog.showModal();
    }

    if (region.game.timed) {
      this.cleanup();
      this.startEmblem.innerHTML = getRegionEmblemSVG(region.id);
      this.startTitle.textContent = region.game.title;
      this.startDesc.textContent = region.game.instructions;
      this.hudScore.textContent = 'Подготви се!';
      this.hudGoal.textContent = region.name;
      this.hudTime.textContent = '⏱️ Чека старт';
      this.hudStatus.textContent = 'Прочитај го упатството и кликни „Почни! ▶“ кога си подготвен/а.';
      this.startOverlay.hidden = false;
      requestAnimationFrame(() => this.startBtn.focus());
    } else {
      this.startOverlay.hidden = true;
      requestAnimationFrame(() => this.startInstance(region));
    }
  }

  spawnConfetti() {
    this.resultConfetti.innerHTML = '';
    const colors = ['#f4b429', '#e0523c', '#1c9cc2', '#48a842', '#e86fa0', '#ffda57'];
    for (let i = 0; i < 26; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${(i / 26) * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${(i % 7) * 0.08}s`;
      piece.style.setProperty('--drift', `${((i % 5) - 2) * 26}px`);
      this.resultConfetti.appendChild(piece);
    }
  }

  startInstance(region) {
    this.cleanup();
    this.statusHoldUntil = 0;
    this.startOverlay.hidden = true;
    this.resultOverlay.hidden = true;
    this.stageEl.innerHTML = '';

    const factory = GAME_FACTORIES[region.game.id];
    if (!factory) return;

    this.activeInstance = factory(this.stageEl, {
      onHUD: ({ score, goal, time, status, important }) => {
        if (score !== undefined) this.hudScore.textContent = score;
        if (goal !== undefined) this.hudGoal.textContent = goal;
        if (time !== undefined) this.hudTime.textContent = time;
        const now = performance.now();
        if (status) {
          if (important) {
            this.hudStatus.textContent = status;
            this.statusHoldUntil = now + 1850;
          } else if (now >= this.statusHoldUntil) {
            this.hudStatus.textContent = status;
          }
        }
      },
      onFinish: ({ won, score, stars, summary }) => {
        this.resultTitle.textContent = won
          ? 'Браво, истражувачу! 🎉'
          : 'Одличен обид! Ајде пак! 🌟';

        // Анимирани ѕвездички
        this.resultStars.innerHTML = '';
        for (let i = 0; i < 3; i++) {
          const sp = document.createElement('span');
          sp.className = i < stars ? 'star-pop is-earned' : 'star-pop';
          sp.style.animationDelay = `${i * 0.14}s`;
          sp.textContent = i < stars ? '★' : '☆';
          this.resultStars.appendChild(sp);
        }
        this.resultStars.setAttribute('aria-label', `${stars} од 3 ѕвезди`);
        this.resultSummary.textContent = summary;

        if (won) {
          this.spawnConfetti();
          this.resultStickerBox.hidden = false;
          this.resultStickerBox.innerHTML = `
            <div class="unlocked-sticker-emblem">${getRegionEmblemSVG(region.id)}</div>
            <div>
              <span class="unlocked-tag">Отклучена налепница!</span>
              <strong>${region.stickerName}</strong>
            </div>
          `;
        } else {
          this.resultConfetti.innerHTML = '';
          this.resultStickerBox.hidden = true;
        }

        this.resultFact.innerHTML = `<strong>Дали знаеше? 💡</strong> ${region.funFact}`;
        this.resultOverlay.hidden = false;
        this.onResult(region.id, { won, score, stars });
      },
    });
  }

  cleanup() {
    if (this.activeInstance) {
      this.activeInstance.destroy();
      this.activeInstance = null;
    }
    this.stageEl.innerHTML = '';
  }
}
