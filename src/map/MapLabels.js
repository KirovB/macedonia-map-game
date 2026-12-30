// Name tags under the landmarks. They are real buttons, and they move apart when they would overlap.
import { REGIONS } from '../data/regions.js';

export class MapLabels {
  constructor(host, { onSelectRegion, onHoverRegion }) {
    this.items = new Map();
    for (const reg of REGIONS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'map-label';
      b.style.setProperty('--accent', reg.accent);
      const [first, second] = reg.shortName.split(' и ');
      b.innerHTML = `<span class="map-label-name">${first}${second ? `<span class="map-label-more"> и ${second}</span>` : ''}</span><span class="map-label-stars" aria-hidden="true"></span>`;
      b.addEventListener('click', () => onSelectRegion(reg.id));
      b.addEventListener('pointerenter', () => onHoverRegion(reg.id));
      b.addEventListener('pointerleave', () => onHoverRegion(null));
      host.appendChild(b);
      this.items.set(reg.id, { b, w: 0, h: 0 });
    }
    this.measure();
    new ResizeObserver(() => this.measure()).observe(host);
    document.fonts?.ready.then(() => this.measure());
  }

  measure() {
    for (const it of this.items.values()) { it.w = it.b.offsetWidth; it.h = it.b.offsetHeight; }
  }

  updateProgress(progress) {
    for (const [id, { b }] of this.items) {
      const st = progress[id]?.stars || 0;
      b.classList.toggle('is-won', st > 0);
      b.querySelector('.map-label-stars').textContent = '★'.repeat(st);
      const reg = REGIONS.find((r) => r.id === id);
      b.setAttribute('aria-label', st ? `${reg.name}, ${st} од 3 ѕвезди` : reg.name);
    }
    this.measure();
  }

  setState(hovered, selected) {
    for (const [id, { b }] of this.items) {
      b.classList.toggle('is-hovered', id === hovered);
      b.classList.toggle('is-selected', id === selected);
      b.setAttribute('aria-pressed', String(id === selected));
    }
  }

  updateProjection({ pins, width, height }) {
    const boxes = pins.map((p) => ({ ...p, ...this.items.get(p.id), y: p.y + 2 }));
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], c = boxes[j];
        const ox = (a.w + c.w) / 2 + 4 - Math.abs(a.x - c.x);
        const oy = (a.h + c.h) / 2 + 3 - Math.abs(a.y - c.y);
        if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) { const s = Math.sign(a.x - c.x || 1); a.x += (s * ox) / 2; c.x -= (s * ox) / 2; }
        else { const s = Math.sign(a.y - c.y || 1); a.y += (s * oy) / 2; c.y -= (s * oy) / 2; }
      }
    }
    for (const { b, x, y, w, visible } of boxes) {
      const off = !visible || x < -40 || x > width + 40 || y < 0 || y > height + 20;
      b.style.visibility = off ? 'hidden' : '';
      const cx = this.keepInside ? Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, x)) : x;
      b.style.transform = `translate(${(cx - w / 2).toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }
}
