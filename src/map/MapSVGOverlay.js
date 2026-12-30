// Анимиран SVG картографски слој (синхронизиран со 3D картата)
// плус целосен 2D анимиран топографски SVG атлас режим.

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

// 1. Синхронизиран SVG слој над Three.js 3D картата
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

    // Сјај за златните маркери
    const glow = el('filter', { id: 'pin-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs);
    el('feGaussianBlur', { stdDeviation: '2.5', result: 'blur' }, glow);
    const merge = el('feMerge', {}, glow);
    el('feMergeNode', { in: 'blur' }, merge);
    el('feMergeNode', { in: 'SourceGraphic' }, merge);

    // Слој за анимирани речни текови проектирани од 3D
    this.riversLayer = el('g', { class: 'overlay-rivers', 'aria-hidden': 'true' }, this.svg);
    for (const r of RIVERS) {
      const path = el(
        'path',
        {
          class: 'river-flow-pulse',
          fill: 'none',
          stroke: '#7fd4ee',
          'stroke-width': Math.max(1.2, r.width * 0.6),
          'stroke-linecap': 'round',
          opacity: '0.55',
        },
        this.riversLayer
      );
      this.riverPaths.set(r.id, path);
    }

    // Слој за планински врвови
    this.peaksLayer = el('g', { class: 'overlay-peaks', 'aria-hidden': 'true' }, this.svg);
    for (let i = 0; i < 5; i++) {
      const g = el('g', { class: 'peak-tag' }, this.peaksLayer);
      el('polygon', { points: '0,-5 4.5,3 -4.5,3', fill: '#ebe4d5', opacity: '0.75' }, g);
      const t = el(
        'text',
        {
          x: '7',
          y: '3',
          fill: '#dfd6c4',
          'font-size': '11',
          'font-weight': '500',
          opacity: '0.82',
        },
        g
      );
      this.peakGroups.push({ g, text: t });
    }

    // Слој за интерактивни маркери на 8-те региони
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

      // Пулсирачки SVG прстен
      el(
        'circle',
        {
          class: 'pin-ripple',
          cx: '0',
          cy: '0',
          r: '13',
          fill: 'none',
          stroke: reg.accent,
          'stroke-width': '1.6',
        },
        g
      );

      // Основен медалјон
      el(
        'circle',
        {
          class: 'pin-core',
          cx: '0',
          cy: '0',
          r: '6.5',
          fill: '#1b1d1a',
          stroke: '#e3c072',
          'stroke-width': '2',
          filter: 'url(#pin-glow)',
        },
        g
      );
      el('circle', { class: 'pin-dot', cx: '0', cy: '0', r: '2.6', fill: reg.accent }, g);

      // Етикета со името на градот и ѕвездички
      const labelG = el('g', { class: 'pin-label-group', transform: 'translate(12, -16)' }, g);
      const pill = el(
        'rect',
        {
          class: 'pin-pill',
          x: '0',
          y: '-12',
          width: '108',
          height: '24',
          rx: '5',
          fill: 'rgba(18, 22, 21, 0.84)',
          stroke: 'rgba(222, 187, 110, 0.45)',
          'stroke-width': '1',
        },
        labelG
      );
      const text = el(
        'text',
        {
          class: 'pin-text',
          x: '8',
          y: '4',
          fill: '#f4efe6',
          'font-size': '12',
          'font-weight': '600',
        },
        labelG
      );
      text.textContent = reg.shortName;

      const stars = el(
        'text',
        {
          class: 'pin-stars',
          x: '8',
          y: '19',
          fill: '#ebb952',
          'font-size': '11',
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
        if (e.key === ' ') {
          this.onSelectRegion(reg.id);
        }
      });

      this.pinGroups.set(reg.id, { g, pill, text, stars });
    }

    // Ротирачки картографски компас во долен лев агол
    this.compassGroup = el(
      'g',
      { class: 'svg-compass', 'aria-hidden': 'true', transform: 'translate(58, 540)' },
      this.svg
    );
    el('circle', { r: '30', fill: 'rgba(17,21,20,0.72)', stroke: '#c89b3c', 'stroke-width': '1.2' }, this.compassGroup);
    el('circle', { r: '24', fill: 'none', stroke: '#c89b3c', 'stroke-width': '0.6', 'stroke-dasharray': '2 3' }, this.compassGroup);
    this.compassNeedle = el('g', {}, this.compassGroup);
    el('polygon', { points: '0,-20 4.5,0 0,5 -4.5,0', fill: '#c84b36' }, this.compassNeedle);
    el('polygon', { points: '0,20 4.5,0 0,-5 -4.5,0', fill: '#dcd2be' }, this.compassNeedle);
    el('circle', { r: '2.5', fill: '#e8c474' }, this.compassNeedle);
    const north = el('text', { x: '0', y: '-23', 'text-anchor': 'middle', fill: '#f2d388', 'font-size': '10', 'font-weight': '700' }, this.compassNeedle);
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
      // Прилагодување на ширината на етикетата според должината на текстот
      const width = Math.max(66, reg.shortName.length * 7.6 + 18);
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

    // Ажурирање на анимираните реки
    for (const r of proj.rivers) {
      const path = this.riverPaths.get(r.id);
      if (!path) continue;
      const d = r.pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
        .join(' ');
      path.setAttribute('d', d);
    }

    // Врвови (сокриј ако се преклопуваат со етикета на град)
    proj.peaks.forEach((pk, i) => {
      const item = this.peakGroups[i];
      if (!item) return;
      const overlapsPin = proj.pins.some(
        (pin) => Math.hypot(pin.x + 36 - pk.x, pin.y - 12 - pk.y) < 78
      );
      item.g.setAttribute('transform', `translate(${pk.x.toFixed(1)}, ${pk.y.toFixed(1)})`);
      item.g.style.display = pk.visible && proj.width > 560 && !overlapsPin ? '' : 'none';
      item.text.textContent = `${pk.name} ${pk.elev}м`;
    });

    // Регионални пинови
    for (const pin of proj.pins) {
      const item = this.pinGroups.get(pin.id);
      if (!item) continue;
      item.g.setAttribute('transform', `translate(${pin.x.toFixed(1)}, ${pin.y.toFixed(1)})`);
      item.g.style.display = pin.visible ? '' : 'none';
    }

    // Компас во долен лев агол
    this.compassGroup.setAttribute('transform', `translate(52, ${Math.max(90, proj.height - 54)})`);
    this.compassNeedle.setAttribute('transform', `rotate(${proj.azimuthDeg.toFixed(1)})`);
  }
}

// 2. Самостоен 2D Анимиран Топографски SVG Атлас (алтернативен приказ)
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
        'aria-label': 'Интерактивна топографска карта на Македонија со 8 региони',
      },
      this.container
    );

    const defs = el('defs', {}, svg);

    // Реалистичен релјефен филтер со SVG осветлување (feTurbulence + feDiffuseLighting)
    const relief = el('filter', { id: 'topo-relief', x: '-8%', y: '-8%', width: '116%', height: '116%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.018', numOctaves: '4', seed: '14', result: 'noise' }, relief);
    const diff = el('feDiffuseLighting', { in: 'noise', 'lighting-color': '#f5e8cc', surfaceScale: '2.4', result: 'light' }, relief);
    el('feDistantLight', { azimuth: '225', elevation: '46' }, diff);
    el('feBlend', { in: 'SourceGraphic', in2: 'light', mode: 'multiply', result: 'lit' }, relief);
    el('feComposite', { in: 'lit', in2: 'SourceGraphic', operator: 'in' }, relief);

    const drop = el('filter', { id: 'map-shadow', x: '-10%', y: '-10%', width: '125%', height: '125%' }, defs);
    el('feDropShadow', { dx: '0', dy: '12', stdDeviation: '14', 'flood-color': '#050809', 'flood-opacity': '0.68' }, drop);

    // Картографска координатна мрежа во позадина
    const gridG = el('g', { opacity: '0.16', 'aria-hidden': 'true' }, svg);
    for (let x = 100; x <= 900; x += 100) {
      el('line', { x1: x, y1: 30, x2: x, y2: 730, stroke: '#c89b3c', 'stroke-width': '0.7', 'stroke-dasharray': '3 6' }, gridG);
    }
    for (let y = 80; y <= 680; y += 100) {
      el('line', { x1: 40, y1: y, x2: 960, y2: y, stroke: '#c89b3c', 'stroke-width': '0.7', 'stroke-dasharray': '3 6' }, gridG);
    }

    // Главна група за регионите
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
          'fill-opacity': '0.72',
          stroke: '#f0d8a8',
          'stroke-width': '2',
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

    // Анимирани езера
    const lakesG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const lake of LAKES) {
      const pts = lake.polygon
        .map(([lon, lat]) => {
          const p = lonLatToSvg(lon, lat);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      el('polygon', { points: pts, fill: '#1d6f8f', stroke: '#87d6ec', 'stroke-width': '1.6', class: 'svg-lake-shimmer' }, lakesG);
    }

    // Анимирани реки со тек
    const riversG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const river of RIVERS) {
      const d = river.points
        .map(([lon, lat], i) => {
          const p = lonLatToSvg(lon, lat);
          return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      el('path', { d, fill: 'none', stroke: '#236e8a', 'stroke-width': river.width + 1.5, 'stroke-linecap': 'round', opacity: '0.65' }, riversG);
      el('path', { d, fill: 'none', stroke: '#92dff5', 'stroke-width': river.width * 0.75, 'stroke-linecap': 'round', class: 'river-flow-pulse' }, riversG);
    }

    // Ознаки за градовите и ѕвездички
    const labelsG = el('g', { 'pointer-events': 'none' }, svg);
    for (const reg of REGIONS) {
      const p = lonLatToSvg(reg.center[0], reg.center[1]);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, labelsG);
      el('circle', { r: '11', fill: 'none', stroke: '#f3d485', 'stroke-width': '1.4', class: 'pin-ripple' }, g);
      el('circle', { r: '5', fill: '#f7f1e3', stroke: '#1d1e1c', 'stroke-width': '2' }, g);
      const name = el(
        'text',
        {
          y: '-14',
          'text-anchor': 'middle',
          fill: '#faf5ea',
          'font-size': '15',
          'font-weight': '700',
          class: 'topo-label-text',
        },
        g
      );
      name.textContent = reg.shortName;
      const stars = el('text', { y: '22', 'text-anchor': 'middle', fill: '#f3c356', 'font-size': '13' }, g);
      this.regionBadges.set(reg.id, stars);
    }

    // Врвови
    const peaksG = el('g', { 'aria-hidden': 'true', opacity: '0.85' }, svg);
    for (const pk of PEAKS) {
      const p = lonLatToSvg(pk.pos[0], pk.pos[1]);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, peaksG);
      el('polygon', { points: '0,-6 5,4 -5,4', fill: '#f2ead8' }, g);
      const t = el('text', { x: '8', y: '4', fill: '#ded5c2', 'font-size': '11' }, g);
      t.textContent = `${pk.name} (${pk.elev}м)`;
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
