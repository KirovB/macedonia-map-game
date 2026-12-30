// Светли, сончеви и анимирани SVG картографски слоеви (3D преклоп + 2D Рамна карта)
// Јасни не-преклопувачки ознаки, златни венчиња за освоените краишта и 44×44 детски зони за допир.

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

function dioramaRgbToHex(rgb, completed = false) {
  if (!rgb) return '#7db8a0';
  let [r, g, b] = rgb;
  const luma = r * 0.299 + g * 0.587 + b * 0.114;
  if (completed) {
    const sat = 1.18;
    r = Math.max(0, Math.min(1, luma + (r - luma) * sat));
    g = Math.max(0, Math.min(1, luma + (g - luma) * sat));
    b = Math.max(0, Math.min(1, luma + (b - luma) * sat));
  } else {
    const sat = 0.72;
    const veil = 0.16;
    r = Math.max(0, Math.min(1, (luma + (r - luma) * sat) * (1 - veil) + 0.96 * veil));
    g = Math.max(0, Math.min(1, (luma + (g - luma) * sat) * (1 - veil) + 0.94 * veil));
    b = Math.max(0, Math.min(1, (luma + (b - luma) * sat) * (1 - veil) + 0.89 * veil));
  }
  const toHex = (v) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function createLaurelRingGroup(parent, scale = 1) {
  const g = el('g', { class: 'pin-laurel-ring', transform: `scale(${scale})`, style: 'display:none' }, parent);
  // Златен светкав прстен
  el(
    'circle',
    {
      cx: '0',
      cy: '0',
      r: '14.5',
      fill: 'none',
      stroke: '#f4b429',
      'stroke-width': '2.4',
      'stroke-dasharray': '4 2.5',
    },
    g
  );
  // Лево и десно златно ловорово гранче
  el(
    'path',
    {
      d: 'M -5 13 C -14 10, -17 1, -13 -8 C -11 -11, -8 -13, -6 -13',
      fill: 'none',
      stroke: '#d98c00',
      'stroke-width': '2.2',
      'stroke-linecap': 'round',
    },
    g
  );
  el(
    'path',
    {
      d: 'M 5 13 C 14 10, 17 1, 13 -8 C 11 -11, 8 -13, 6 -13',
      fill: 'none',
      stroke: '#d98c00',
      'stroke-width': '2.2',
      'stroke-linecap': 'round',
    },
    g
  );
  // Мали златни ливчиња
  for (const [lx, ly, rot] of [
    [-14, 4, -35],
    [-14.5, -3, -10],
    [14, 4, 35],
    [14.5, -3, 10],
  ]) {
    el(
      'ellipse',
      {
        cx: lx,
        cy: ly,
        rx: '2.8',
        ry: '1.5',
        fill: '#ffd34d',
        stroke: '#c97b00',
        'stroke-width': '0.8',
        transform: `rotate(${rot} ${lx} ${ly})`,
      },
      g
    );
  }
  // Мала златна петокрака ѕвезда на врвот на венчето
  el(
    'polygon',
    {
      points: '0,-19.5 1.8,-15.5 6,-15 2.8,-12.2 3.7,-8 0,-10.2 -3.7,-8 -2.8,-12.2 -6,-15 -1.8,-15.5',
      fill: '#ffd34d',
      stroke: '#b86c00',
      'stroke-width': '1.1',
      'stroke-linejoin': 'round',
    },
    g
  );
  return g;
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

    const drop = el('filter', { id: 'pin-shadow', x: '-30%', y: '-30%', width: '170%', height: '180%' }, defs);
    el('feDropShadow', { dx: '0', dy: '3', stdDeviation: '3.2', 'flood-color': '#152d40', 'flood-opacity': '0.3' }, drop);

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
          opacity: '0.78',
        },
        this.riversLayer
      );
      this.riverPaths.set(r.id, path);
    }

    // Планински врвови (скриени на стандарден зум; се прикажуваат само при зумирање radius < 10.5 и без преклопување)
    this.peaksLayer = el('g', { class: 'overlay-peaks', 'aria-hidden': 'true' }, this.svg);
    this.peakGroups = [];
    for (let i = 0; i < PEAKS.length; i++) {
      const g = el('g', { class: 'peak-tag', style: 'display:none' }, this.peaksLayer);
      el('polygon', { points: '0,-6.5 5.5,4 -5.5,4', fill: '#ffffff', stroke: '#2c485c', 'stroke-width': '1.3' }, g);
      const t = el(
        'text',
        {
          x: '8',
          y: '4',
          fill: '#1b3142',
          'font-size': '12',
          'font-weight': '800',
          class: 'light-halo-text',
        },
        g
      );
      this.peakGroups.push({ g, text: t });
    }

    // Интерактивни пинови на 8-те краишта (големи 44×44 зони за детски прсти + златни венчиња при освојување!)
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

      // Невидлива 44×44 зона за лесен допир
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

      // Златно ловорово венче + ѕвездичка (видливо само кога регионот е освоен!)
      const laurel = createLaurelRingGroup(g, 1.0);

      const core = el(
        'circle',
        {
          class: 'pin-core',
          cx: '0',
          cy: '0',
          r: '9',
          fill: '#fffdf7',
          stroke: reg.accent,
          'stroke-width': '3',
          filter: 'url(#pin-shadow)',
        },
        g
      );
      const dot = el('circle', { class: 'pin-dot', cx: '0', cy: '0', r: '3.8', fill: reg.accent }, g);

      const labelG = el(
        'g',
        { class: 'pin-label-group', transform: 'translate(15, -18)', filter: 'url(#pin-shadow)' },
        g
      );
      const pill = el(
        'rect',
        {
          class: 'pin-pill',
          x: '0',
          y: '-16',
          width: '116',
          height: '31',
          rx: '15.5',
          fill: 'rgba(255, 253, 247, 0.97)',
          stroke: reg.accent,
          'stroke-width': '2.2',
        },
        labelG
      );
      const text = el(
        'text',
        {
          class: 'pin-text',
          x: '12',
          y: '4.5',
          fill: '#152736',
          'font-size': '13.5',
          'font-weight': '800',
        },
        labelG
      );
      text.textContent = reg.shortName;

      // Весела златна ѕвездичка во самата етикета кога е освоено
      const badgeStar = el(
        'text',
        {
          class: 'pin-done-badge',
          x: '96',
          y: '4.5',
          fill: '#e39600',
          'font-size': '13.5',
          'font-weight': '900',
          style: 'display:none',
        },
        labelG
      );
      badgeStar.textContent = '★';

      const stars = el(
        'text',
        {
          class: 'light-halo-text pin-stars',
          x: '12',
          y: '29',
          fill: '#e59400',
          'font-size': '14',
          'font-weight': '800',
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

      this.pinGroups.set(reg.id, {
        g,
        labelG,
        pill,
        pillWidth: 116,
        text,
        stars,
        core,
        dot,
        laurel,
        badgeStar,
        accent: reg.accent,
      });
    }

    // Светол компас
    this.compassGroup = el(
      'g',
      { class: 'svg-compass', 'aria-hidden': 'true', transform: 'translate(48, 540)', filter: 'url(#pin-shadow)' },
      this.svg
    );
    el('circle', { r: '28', fill: '#fffdf7', stroke: '#dfa23a', 'stroke-width': '2.2' }, this.compassGroup);
    el('circle', { r: '21', fill: 'none', stroke: '#cbdce8', 'stroke-width': '1', 'stroke-dasharray': '3 3' }, this.compassGroup);
    this.compassNeedle = el('g', {}, this.compassGroup);
    el('polygon', { points: '0,-18 4.5,0 0,5 -4.5,0', fill: '#e0523c' }, this.compassNeedle);
    el('polygon', { points: '0,18 4.5,0 0,-5 -4.5,0', fill: '#8ba4b8' }, this.compassNeedle);
    el('circle', { r: '3', fill: '#f0b429' }, this.compassNeedle);
    const north = el(
      'text',
      { x: '0', y: '-19.5', 'text-anchor': 'middle', fill: '#c93c26', 'font-size': '10.5', 'font-weight': '800' },
      this.compassNeedle
    );
    north.textContent = 'С';

    this.updateProgress(this.progress);
  }

  updateProgress(progress) {
    this.progress = progress || {};
    for (const reg of REGIONS) {
      const item = this.pinGroups.get(reg.id);
      if (!item) continue;
      const st = this.progress[reg.id]?.stars || 0;
      const done = st > 0;

      item.stars.textContent = done ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
      item.g.classList.toggle('is-completed', done);
      item.laurel.style.display = done ? '' : 'none';
      item.badgeStar.style.display = done ? '' : 'none';

      const baseWidth = Math.max(82, reg.shortName.length * 8.6 + 24);
      const width = Math.round(done ? baseWidth + 18 : baseWidth);
      item.pillWidth = width;
      item.pill.setAttribute('width', String(width));
      item.badgeStar.setAttribute('x', String(width - 20));

      if (done) {
        item.pill.setAttribute('fill', '#fff9e6');
        item.pill.setAttribute('stroke', '#e59a0e');
        item.pill.setAttribute('stroke-width', '2.8');
        item.core.setAttribute('fill', '#ffdf5e');
        item.core.setAttribute('stroke', '#cc7f00');
        item.dot.setAttribute('fill', '#b86200');
      } else {
        item.pill.setAttribute('fill', 'rgba(255, 253, 247, 0.97)');
        item.pill.setAttribute('stroke', item.accent);
        item.pill.setAttribute('stroke-width', '2.2');
        item.core.setAttribute('fill', '#fffdf7');
        item.core.setAttribute('stroke', item.accent);
        item.dot.setAttribute('fill', item.accent);
      }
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

    // Постави ги пиновите и автоматски сврти ги етикетите налево ако би се исекле на десниот раб
    const pinLabelBoxes = [];
    for (const pin of proj.pins) {
      const item = this.pinGroups.get(pin.id);
      if (!item) continue;
      item.g.setAttribute('transform', `translate(${pin.x.toFixed(1)}, ${pin.y.toFixed(1)})`);
      item.g.style.display = pin.visible ? '' : 'none';

      const w = item.pillWidth || 116;
      const flipLeft = pin.x + 15 + w > proj.width - 14;
      const offsetX = flipLeft ? -(w + 15) : 15;
      item.labelG.setAttribute('transform', `translate(${offsetX}, -18)`);

      if (pin.visible) {
        pinLabelBoxes.push({
          x: pin.x,
          y: pin.y,
          pillCenterX: pin.x + offsetX + w * 0.5,
          pillCenterY: pin.y - 18,
        });
      }
    }

    // Прикажи планински врвови САМО при зумирање (radius < 10.5) и со минимум 110px дистанца од сите пинови!
    const isZoomedIn = typeof proj.radius === 'number' && proj.radius < 10.5;
    const shownPeaks = [];

    proj.peaks.forEach((pk, i) => {
      const item = this.peakGroups[i];
      if (!item) return;

      if (!isZoomedIn || !pk.visible || proj.width <= 560) {
        item.g.style.display = 'none';
        return;
      }

      // 110px заштитна зона од секој пин и неговата етикета (Титов Врв НИКОГАШ не го допира Тетово!)
      const overlapsPin = pinLabelBoxes.some((pin) => {
        const distCore = Math.hypot(pin.x - pk.x, pin.y - pk.y);
        const distPill = Math.hypot(pin.pillCenterX - pk.x, pin.pillCenterY - pk.y);
        return distCore < 110 || distPill < 110;
      });

      const overlapsOtherPeak = shownPeaks.some((other) => Math.hypot(other.x - pk.x, other.y - pk.y) < 92);

      if (overlapsPin || overlapsOtherPeak) {
        item.g.style.display = 'none';
        return;
      }

      shownPeaks.push(pk);
      item.g.setAttribute('transform', `translate(${pk.x.toFixed(1)}, ${pk.y.toFixed(1)})`);
      item.g.style.display = '';
      item.text.textContent = `${pk.name} ${pk.elev}м`;
    });

    this.compassGroup.setAttribute('transform', `translate(46, ${Math.max(88, proj.height - 50)})`);
    this.compassNeedle.setAttribute('transform', `rotate(${proj.azimuthDeg.toFixed(1)})`);
  }
}

// 2. Сончева 2D Рамна Диорама-Атлас SVG Карта
export class TopographicSVGMap {
  constructor(container, { onSelectRegion, onHoverRegion }) {
    this.container = container;
    this.onSelectRegion = onSelectRegion;
    this.onHoverRegion = onHoverRegion;
    this.regionPaths = new Map();
    this.regionBadges = new Map();
    this.regionLaurels = new Map();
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

    // Светол топол диорама-релјеф за 2D атласот
    const relief = el('filter', { id: 'topo-relief', x: '-8%', y: '-8%', width: '116%', height: '116%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.014', numOctaves: '3', seed: '14', result: 'noise' }, relief);
    const diff = el('feDiffuseLighting', { in: 'noise', 'lighting-color': '#fffaf0', surfaceScale: '1.35', result: 'light' }, relief);
    el('feDistantLight', { azimuth: '225', elevation: '60' }, diff);
    el('feBlend', { in: 'SourceGraphic', in2: 'light', mode: 'soft-light', result: 'lit' }, relief);
    el('feComposite', { in: 'lit', in2: 'SourceGraphic', operator: 'in' }, relief);

    const drop = el('filter', { id: 'map-shadow', x: '-10%', y: '-10%', width: '125%', height: '125%' }, defs);
    el('feDropShadow', { dx: '0', dy: '12', stdDeviation: '12', 'flood-color': '#184261', 'flood-opacity': '0.26' }, drop);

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
          fill: dioramaRgbToHex(reg.dioramaColor || reg.tint, false),
          'fill-opacity': '0.96',
          stroke: '#fff9ec',
          'stroke-width': '4.8',
          'stroke-linejoin': 'round',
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

      this.regionPaths.set(reg.id, { g, poly, reg });
    }

    // Светли езера вгнездени во котлините
    const lakesG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const lake of LAKES) {
      const pts = lake.polygon
        .map(([lon, lat]) => {
          const p = lonLatToSvg(lon, lat);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        })
        .join(' ');
      el(
        'polygon',
        {
          points: pts,
          fill: '#1aa8db',
          stroke: '#e8fbff',
          'stroke-width': '2.4',
          'stroke-linejoin': 'round',
          class: 'svg-lake-shimmer',
        },
        lakesG
      );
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
      el('path', { d, fill: 'none', stroke: '#198bb8', 'stroke-width': river.width + 2, 'stroke-linecap': 'round', opacity: '0.75' }, riversG);
      el('path', { d, fill: 'none', stroke: '#d6f7ff', 'stroke-width': river.width * 0.85, 'stroke-linecap': 'round', class: 'river-flow-pulse' }, riversG);
    }

    // Ознаки за градовите (со златни венчиња при освојување)
    const labelsG = el('g', { 'pointer-events': 'none' }, svg);
    const cityPoints = [];
    for (const reg of REGIONS) {
      const p = lonLatToSvg(reg.center[0], reg.center[1]);
      cityPoints.push(p);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, labelsG);
      el('circle', { r: '13', fill: 'none', stroke: '#fff7d6', 'stroke-width': '2', class: 'pin-ripple' }, g);
      const laurel = createLaurelRingGroup(g, 0.92);
      const core = el('circle', { r: '7', fill: '#fffdf7', stroke: '#1c2d3a', 'stroke-width': '2.4' }, g);
      const name = el(
        'text',
        {
          y: '-18',
          'text-anchor': 'middle',
          fill: '#142634',
          'font-size': '16.5',
          'font-weight': '800',
          class: 'topo-label-text light-halo-text',
        },
        g
      );
      name.textContent = reg.shortName;
      const stars = el(
        'text',
        { y: '27', 'text-anchor': 'middle', fill: '#e59400', 'font-size': '16', 'font-weight': '800', class: 'topo-star-text light-halo-text' },
        g
      );
      this.regionBadges.set(reg.id, stars);
      this.regionLaurels.set(reg.id, { laurel, core });
    }

    // Главни врвови — само оние со чист простор (>= 78px од секој град, за нула преклопување!)
    const peaksG = el('g', { 'aria-hidden': 'true', opacity: '0.88' }, svg);
    for (const pk of PEAKS) {
      const p = lonLatToSvg(pk.pos[0], pk.pos[1]);
      const crowdsCity = cityPoints.some((cp) => Math.hypot(cp.x - p.x, cp.y - p.y) < 78);
      if (crowdsCity) continue;
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, peaksG);
      el('polygon', { points: '0,-6 5.5,4 -5.5,4', fill: '#ffffff', stroke: '#2c485c', 'stroke-width': '1.3' }, g);
      const t = el(
        'text',
        { x: '8', y: '4', fill: '#1e3342', 'font-size': '12', 'font-weight': '700', class: 'light-halo-text' },
        g
      );
      t.textContent = pk.name;
    }
  }

  updateProgress(progress) {
    for (const reg of REGIONS) {
      const badge = this.regionBadges.get(reg.id);
      const item = this.regionPaths.get(reg.id);
      const laurelObj = this.regionLaurels.get(reg.id);
      const st = progress?.[reg.id]?.stars || 0;
      const done = st > 0;

      if (badge) {
        badge.textContent = done ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
      }
      if (item) {
        item.poly.setAttribute('fill', dioramaRgbToHex(reg.dioramaColor || reg.tint, done));
        item.poly.setAttribute('stroke', done ? '#ffd95e' : '#fff9ec');
        item.g.classList.toggle('is-completed', done);
      }
      if (laurelObj) {
        laurelObj.laurel.style.display = done ? '' : 'none';
        laurelObj.core.setAttribute('fill', done ? '#ffdf5e' : '#fffdf7');
        laurelObj.core.setAttribute('stroke', done ? '#b86c00' : '#1c2d3a');
      }
    }
  }

  setState(hoveredId, selectedId) {
    for (const [id, item] of this.regionPaths.entries()) {
      item.g.classList.toggle('is-hovered', id === hoveredId);
      item.g.classList.toggle('is-selected', id === selectedId);
    }
  }
}
