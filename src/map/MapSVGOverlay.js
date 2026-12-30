// Светли, сончеви и анимирани SVG картографски слоеви (3D преклоп + 2D Рамна карта)
// Зголемени детски полиња за допир (44×44) и висок контраст.

import { REGIONS, LAKES, RIVERS, PEAKS, lonLatToSvg } from '../data/regions.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

export class LiveSVGOverlay {
  constructor(svgEl, { onSelectRegion, onHoverRegion }) {
    this.svg = svgEl;
    this.onSelectRegion = onSelectRegion;
    this.onHoverRegion = onHoverRegion;
    this.pinGroups = new Map();
    this.riverPaths = new Map();
    this.peakGroups = [];
    this.progress = {};
    this.selectedId = null;
    this.hoveredId = null;
    this.build();
  }

  build() {
    this.svg.innerHTML = '';
    const defs = el('defs', {}, this.svg);

    const drop = el('filter', { id: 'pin-shadow', x: '-25%', y: '-25%', width: '160%', height: '170%' }, defs);
    el('feDropShadow', { dx: '0', dy: '3', stdDeviation: '3', 'flood-color': '#183247', 'flood-opacity': '0.28' }, drop);

    // Анимирани речни текови
    this.riversLayer = el('g', { class: 'overlay-rivers', 'aria-hidden': 'true' }, this.svg);
    for (const r of RIVERS) {
      const path = el(
        'path',
        {
          class: 'river-flow-pulse',
          fill: 'none',
          stroke: '#d4f6ff',
          'stroke-width': Math.max(1.5, r.width * 0.72),
          'stroke-linecap': 'round',
          opacity: '0.82',
        },
        this.riversLayer
      );
      this.riverPaths.set(r.id, path);
    }

    // Планински врвови
    this.peaksLayer = el('g', { class: 'overlay-peaks', 'aria-hidden': 'true' }, this.svg);
    for (let i = 0; i < 5; i++) {
      const g = el('g', { class: 'peak-tag' }, this.peaksLayer);
      el('polygon', { points: '0,-6 5,4 -5,4', fill: '#ffffff', stroke: '#2c485c', 'stroke-width': '1.2' }, g);
      const t = el(
        'text',
        {
          x: '8',
          y: '4',
          fill: '#1e3342',
          'font-size': '11.5',
          'font-weight': '700',
          class: 'light-halo-text',
        },
        g
      );
      this.peakGroups.push({ g, text: t });
    }

    // Интерактивни пинови на 8-те краишта (големи и пријателски за детски прсти!)
    this.pinsLayer = el('g', { class: 'overlay-pins' }, this.svg);
    for (const reg of REGIONS) {
      const g = el(
        'g',
        {
          class: 'map-pin',
          role: 'button',
          tabindex: '0',
          'aria-label': `${reg.name} — ${reg.game.title}`,
          'data-region': reg.id,
        },
        this.pinsLayer
      );

      // Невидлива 44×44 зона за лесен допир на екран
      el('circle', { cx: '0', cy: '0', r: '22', fill: 'transparent' }, g);

      el(
        'circle',
        {
          class: 'pin-ripple',
          cx: '0',
          cy: '0',
          r: '15',
          fill: 'none',
          stroke: reg.accent,
          'stroke-width': '2.2',
        },
        g
      );

      el(
        'circle',
        {
          class: 'pin-core',
          cx: '0',
          cy: '0',
          r: '8.5',
          fill: '#fffdf7',
          stroke: reg.accent,
          'stroke-width': '3',
          filter: 'url(#pin-shadow)',
        },
        g
      );
      el('circle', { class: 'pin-dot', cx: '0', cy: '0', r: '3.6', fill: reg.accent }, g);

      const labelG = el('g', { class: 'pin-label-group', transform: 'translate(13, -18)', filter: 'url(#pin-shadow)' }, g);
      const pill = el(
        'rect',
        {
          class: 'pin-pill',
          x: '0',
          y: '-15',
          width: '116',
          height: '30',
          rx: '15',
          fill: 'rgba(255, 253, 246, 0.96)',
          stroke: reg.accent,
          'stroke-width': '2',
        },
        labelG
      );
      const text = el(
        'text',
        {
          class: 'pin-text',
          x: '11',
          y: '4',
          fill: '#1c2d3a',
          'font-size': '13',
          'font-weight': '800',
        },
        labelG
      );
      text.textContent = reg.shortName;

      const stars = el(
        'text',
        {
          class: 'pin-stars',
          x: '11',
          y: '27',
          fill: '#e69b10',
          'font-size': '13',
          'font-weight': '700',
          class: 'light-halo-text pin-stars',
        },
        labelG
      );

      g.addEventListener('pointerenter', () => this.onHoverRegion(reg.id));
      g.addEventListener('pointerleave', () => this.onHoverRegion(null));
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectRegion(reg.id);
      });
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.onSelectRegion(reg.id);
        } else if (e.key === ' ') {
          e.preventDefault();
        }
      });
      g.addEventListener('keyup', (e) => {
        if (e.key === ' ') this.onSelectRegion(reg.id);
      });

      this.pinGroups.set(reg.id, { g, pill, text, stars });
    }

    // Светол компас
    this.compassGroup = el(
      'g',
      { class: 'svg-compass', 'aria-hidden': 'true', transform: 'translate(54, 540)', filter: 'url(#pin-shadow)' },
      this.svg
    );
    el('circle', { r: '30', fill: '#fffdf7', stroke: '#dfa23a', 'stroke-width': '2.2' }, this.compassGroup);
    el('circle', { r: '23', fill: 'none', stroke: '#cbdce8', 'stroke-width': '1', 'stroke-dasharray': '3 3' }, this.compassGroup);
    this.compassNeedle = el('g', {}, this.compassGroup);
    el('polygon', { points: '0,-19 4.8,0 0,5 -4.8,0', fill: '#e0523c' }, this.compassNeedle);
    el('polygon', { points: '0,19 4.8,0 0,-5 -4.8,0', fill: '#8ba4b8' }, this.compassNeedle);
    el('circle', { r: '3', fill: '#f0b429' }, this.compassNeedle);
    const north = el('text', { x: '0', y: '-21', 'text-anchor': 'middle', fill: '#c93c26', 'font-size': '10.5', 'font-weight': '800' }, this.compassNeedle);
    north.textContent = 'С';
  }

  updateProgress(progress) {
    this.progress = progress || {};
    for (const reg of REGIONS) {
      const item = this.pinGroups.get(reg.id);
      if (!item) continue;
      const st = this.progress[reg.id]?.stars || 0;
      item.stars.textContent = st > 0 ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
      item.g.classList.toggle('is-completed', st > 0);
      const width = Math.max(76, reg.shortName.length * 8.4 + 24);
      item.pill.setAttribute('width', String(Math.round(width)));
    }
  }

  setState(hoveredId, selectedId) {
    this.hoveredId = hoveredId;
    this.selectedId = selectedId;
    for (const [id, item] of this.pinGroups.entries()) {
      item.g.classList.toggle('is-hovered', id === hoveredId);
      item.g.classList.toggle('is-selected', id === selectedId);
    }
  }

  updateProjection(proj) {
    if (!proj) return;
    this.svg.setAttribute('viewBox', `0 0 ${proj.width} ${proj.height}`);

    for (const r of proj.rivers) {
      const path = this.riverPaths.get(r.id);
      if (!path) continue;
      const d = r.pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ');
      path.setAttribute('d', d);
    }

    proj.peaks.forEach((pk, i) => {
      const item = this.peakGroups[i];
      if (!item) return;
      const overlapsPin = proj.pins.some(
        (pin) => Math.hypot(pin.x + 42 - pk.x, pin.y - 12 - pk.y) < 88
      );
      item.g.setAttribute('transform', `translate(${pk.x.toFixed(1)}, ${pk.y.toFixed(1)})`);
      item.g.style.display = pk.visible && proj.width > 560 && !overlapsPin ? '' : 'none';
      item.text.textContent = `${pk.name} ${pk.elev}м`;
    });

    for (const pin of proj.pins) {
      const item = this.pinGroups.get(pin.id);
      if (!item) continue;
      item.g.setAttribute('transform', `translate(${pin.x.toFixed(1)}, ${pin.y.toFixed(1)})`);
      item.g.style.display = pin.visible ? '' : 'none';
    }

    this.compassGroup.setAttribute('transform', `translate(48, ${Math.max(88, proj.height - 52)})`);
    this.compassNeedle.setAttribute('transform', `rotate(${proj.azimuthDeg.toFixed(1)})`);
  }
}

// 2. Сончева 2D Рамна Топографска SVG Карта
export class TopographicSVGMap {
  constructor(container, { onSelectRegion, onHoverRegion }) {
    this.container = container;
    this.onSelectRegion = onSelectRegion;
    this.onHoverRegion = onHoverRegion;
    this.regionPaths = new Map();
    this.regionBadges = new Map();
    this.build();
  }

  build() {
    this.container.innerHTML = '';
    const svg = el(
      'svg',
      {
        class: 'topo-svg-map',
        viewBox: '0 0 1000 760',
        role: 'img',
        'aria-label': 'Рамна анимирана карта на Македонија со 8 краишта',
      },
      this.container
    );

    const defs = el('defs', {}, svg);

    // Светол релјефен филтер за топла хартиена-топографска текстура
    const relief = el('filter', { id: 'topo-relief', x: '-8%', y: '-8%', width: '116%', height: '116%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.016', numOctaves: '3', seed: '14', result: 'noise' }, relief);
    const diff = el('feDiffuseLighting', { in: 'noise', 'lighting-color': '#fffaf0', surfaceScale: '1.6', result: 'light' }, relief);
    el('feDistantLight', { azimuth: '225', elevation: '58' }, diff);
    el('feBlend', { in: 'SourceGraphic', in2: 'light', mode: 'soft-light', result: 'lit' }, relief);
    el('feComposite', { in: 'lit', in2: 'SourceGraphic', operator: 'in' }, relief);

    const drop = el('filter', { id: 'map-shadow', x: '-10%', y: '-10%', width: '125%', height: '125%' }, defs);
    el('feDropShadow', { dx: '0', dy: '10', stdDeviation: '12', 'flood-color': '#184261', 'flood-opacity': '0.28' }, drop);

    // Нежна светла координатна мрежа
    const gridG = el('g', { opacity: '0.28', 'aria-hidden': 'true' }, svg);
    for (let x = 100; x <= 900; x += 100) {
      el('line', { x1: x, y1: 30, x2: x, y2: 730, stroke: '#ffffff', 'stroke-width': '1', 'stroke-dasharray': '4 6' }, gridG);
    }
    for (let y = 80; y <= 680; y += 100) {
      el('line', { x1: 40, y1: y, x2: 960, y2: y, stroke: '#ffffff', 'stroke-width': '1', 'stroke-dasharray': '4 6' }, gridG);
    }

    const mapGroup = el('g', { filter: 'url(#map-shadow)' }, svg);
    for (const reg of REGIONS) {
      const pts = reg.polygon
        .map(([lon, lat]) => {
          const p = lonLatToSvg(lon, lat);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');

      const g = el(
        'g',
        {
          class: 'svg-region-group',
          role: 'button',
          tabindex: '0',
          'aria-label': `${reg.name} — ${reg.game.title}`,
          'data-region': reg.id,
        },
        mapGroup
      );

      const poly = el(
        'polygon',
        {
          class: 'svg-region-poly',
          points: pts,
          fill: reg.accent,
          'fill-opacity': '0.84',
          stroke: '#fffdf7',
          'stroke-width': '3',
          filter: 'url(#topo-relief)',
        },
        g
      );

      g.addEventListener('pointerenter', () => this.onHoverRegion(reg.id));
      g.addEventListener('pointerleave', () => this.onHoverRegion(null));
      g.addEventListener('click', () => this.onSelectRegion(reg.id));
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          this.onSelectRegion(reg.id);
        } else if (e.key === ' ') {
          e.preventDefault();
        }
      });
      g.addEventListener('keyup', (e) => {
        if (e.key === ' ') this.onSelectRegion(reg.id);
      });

      this.regionPaths.set(reg.id, { g, poly });
    }

    // Светли езера
    const lakesG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const lake of LAKES) {
      const pts = lake.polygon
        .map(([lon, lat]) => {
          const p = lonLatToSvg(lon, lat);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      el('polygon', { points: pts, fill: '#21a6d6', stroke: '#e8fbff', 'stroke-width': '2', class: 'svg-lake-shimmer' }, lakesG);
    }

    // Анимирани реки
    const riversG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const river of RIVERS) {
      const d = river.points
        .map(([lon, lat], i) => {
          const p = lonLatToSvg(lon, lat);
          return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      el('path', { d, fill: 'none', stroke: '#198bb8', 'stroke-width': river.width + 2, 'stroke-linecap': 'round', opacity: '0.78' }, riversG);
      el('path', { d, fill: 'none', stroke: '#d6f7ff', 'stroke-width': river.width * 0.85, 'stroke-linecap': 'round', class: 'river-flow-pulse' }, riversG);
    }

    // Ознаки за градовите
    const labelsG = el('g', { 'pointer-events': 'none' }, svg);
    for (const reg of REGIONS) {
      const p = lonLatToSvg(reg.center[0], reg.center[1]);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, labelsG);
      el('circle', { r: '13', fill: 'none', stroke: '#fff7d6', 'stroke-width': '2', class: 'pin-ripple' }, g);
      el('circle', { r: '6.5', fill: '#fffdf7', stroke: '#1c2d3a', 'stroke-width': '2.2' }, g);
      const name = el(
        'text',
        {
          y: '-15',
          'text-anchor': 'middle',
          fill: '#1b2c38',
          'font-size': '16',
          'font-weight': '800',
          class: 'topo-label-text',
        },
        g
      );
      name.textContent = reg.shortName;
      const stars = el('text', { y: '25', 'text-anchor': 'middle', fill: '#ffb81c', 'font-size': '15', class: 'topo-star-text' }, g);
      this.regionBadges.set(reg.id, stars);
    }

    // Врвови
    const peaksG = el('g', { 'aria-hidden': 'true', opacity: '0.92' }, svg);
    for (const pk of PEAKS) {
      const p = lonLatToSvg(pk.pos[0], pk.pos[1]);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, peaksG);
      el('polygon', { points: '0,-6 5.5,4 -5.5,4', fill: '#ffffff', stroke: '#2c485c', 'stroke-width': '1.2' }, g);
      const t = el('text', { x: '8', y: '4', fill: '#1e3342', 'font-size': '11.5', 'font-weight': '700', class: 'light-halo-text' }, g);
      t.textContent = `${pk.name}`;
    }
  }

  updateProgress(progress) {
    for (const reg of REGIONS) {
      const badge = this.regionBadges.get(reg.id);
      if (!badge) continue;
      const st = progress?.[reg.id]?.stars || 0;
      badge.textContent = st > 0 ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
    }
  }

  setState(hoveredId, selectedId) {
    for (const [id, item] of this.regionPaths.entries()) {
      item.g.classList.toggle('is-hovered', id === hoveredId);
      item.g.classList.toggle('is-selected', id === selectedId);
    }
  }
}
