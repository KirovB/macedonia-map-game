// Менаџер за регионалните игри во нативен пристапен <dialog>
// Ги следи насоките за Modern Web Guidance: showModal(), closedby="any" со fallback,
// чистење на WebGL ресурси при затворање и зачувување на освоените ѕвездички.

import { createSkopjeBridgeGame } from './skopjeBridgeGame.js';
import { createOhridPearlGame } from './ohridPearlGame.js';
import { createPelagonijaMosaicGame } from './pelagonijaMosaicGame.js';
import { createPologSkiGame } from './pologSkiGame.js';
import { createVardarHarvestGame } from './vardarHarvestGame.js';
import { createEastRiceGame } from './eastRiceGame.js';
import { createSoutheastDojranGame } from './southeastDojranGame.js';
import { createNortheastKokinoGame } from './northeastKokinoGame.js';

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

    this.titleEl = dialogEl.querySelector('#game-dialog-title');
    this.subtitleEl = dialogEl.querySelector('#game-dialog-subtitle');
    this.badgeEl = dialogEl.querySelector('#game-dialog-badge');
    this.hudScore = dialogEl.querySelector('#hud-score');
    this.hudGoal = dialogEl.querySelector('#hud-goal');
    this.hudTime = dialogEl.querySelector('#hud-time');
    this.hudStatus = dialogEl.querySelector('#hud-status');
    this.controlsHint = dialogEl.querySelector('#game-controls-hint');
    this.stageEl = dialogEl.querySelector('#game-stage');
    this.resultOverlay = dialogEl.querySelector('#game-result-overlay');
    this.resultTitle = dialogEl.querySelector('#result-title');
    this.resultStars = dialogEl.querySelector('#result-stars');
    this.resultSummary = dialogEl.querySelector('#result-summary');
    this.replayBtn = dialogEl.querySelector('#game-replay-btn');

    this.replayBtn.addEventListener('click', () => {
      if (this.currentRegion) this.startInstance(this.currentRegion);
    });

    this.dialog.addEventListener('close', () => {
      this.cleanup();
      this.dialog.returnValue = '';
      this.onClose();
    });

    // Fallback за light-dismiss кај прелистувачи без поддршка за closedby="any"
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
    this.titleEl.textContent = region.game.title;
    this.subtitleEl.textContent = `${region.name} · ${region.game.subtitle}`;
    this.badgeEl.textContent = region.game.badge;
    this.controlsHint.textContent = region.game.controls;
    this.resultOverlay.hidden = true;

    if (!this.dialog.open) {
      this.dialog.showModal();
    }
    // Почекуваме 1 фрејм за дијалогот да добие реални димензии пред иницијализација на WebGL
    requestAnimationFrame(() => {
      this.startInstance(region);
    });
  }

  startInstance(region) {
    this.cleanup();
    this.resultOverlay.hidden = true;
    this.stageEl.innerHTML = '';

    const factory = GAME_FACTORIES[region.game.id];
    if (!factory) return;

    this.activeInstance = factory(this.stageEl, {
      onHUD: ({ score, goal, time, status }) => {
        this.hudScore.textContent = score ?? '';
        this.hudGoal.textContent = goal ?? '';
        this.hudTime.textContent = time ?? '';
        if (status) this.hudStatus.textContent = status;
      },
      onFinish: ({ won, score, stars, summary }) => {
        this.resultTitle.textContent = won ? 'Честитки! Регионот е освоен!' : 'Обиди се повторно';
        this.resultStars.textContent = won
          ? '★'.repeat(stars) + '☆'.repeat(3 - stars)
          : '☆☆☆';
        this.resultStars.setAttribute('aria-label', `${stars} од 3 ѕвезди`);
        this.resultSummary.textContent = summary;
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
