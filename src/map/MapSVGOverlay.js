// Светли, сончеви и анимирани SVG картографски слоеви (3D преклоп + 2D Рамна диорама-карта)
// Јасни не-преклопувачки пил-ознаки, златни венчиња за освоените краишта, мазни брановидни реки и 44×44 зони за допир.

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

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Претвора dioramaColor [r,g,b] во богата, сончева диорама-боја (без избледен гипс!)
function dioramaRgbToHex(rgb, completed = false, brightnessDelta = 0) {
  if (!rgb) return '#6bbf98';
  let [r, g, b] = rgb;
  const luma = r * 0.299 + g * 0.587 + b * 0.114;
  if (completed) {
    const sat = 1.28;
    r = clamp01(luma + (r - luma) * sat + brightnessDelta + 0.02);
    g = clamp01(luma + (g - luma) * sat + brightnessDelta + 0.015);
    b = clamp01(luma + (b - luma) * sat + brightnessDelta);
  } else {
    const sat = 1.04;
    r = clamp01(luma + (r - luma) * sat + brightnessDelta);
    g = clamp01(luma + (g - luma) * sat + brightnessDelta);
    b = clamp01(luma + (b - luma) * sat + brightnessDelta);
  }
  const toHex = (v) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Мазна Catmull-Rom -> Cubic Bezier крива за природни брановидни реки
function pointsToSmoothSvgPath(pts) {
  if (!pts || pts.length === 0) return '';
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

// Затворена мазна крива за природни заоблени езера
function closedPointsToSmoothSvgPath(pts) {
  const n = pts.length;
  if (n < 3) return '';
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return `${d} Z`;
}

function createLaurelRingGroup(parent, scale = 1) {
  const g = el('g', { class: 'pin-laurel-ring', transform: `scale(${scale})`, style: 'display:none' }, parent);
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

    // Мазни светкави речни текови
    this.riversLayer = el('g', { class: 'overlay-rivers', 'aria-hidden': 'true' }, this.svg);
    for (const r of RIVERS) {
      const path = el(
        'path',
        {
          fill: 'none',
          stroke: '#d4f6ff',
          'stroke-width': Math.max(1.3, r.width * 0.62),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          opacity: '0.68',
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
          'font-weight': '700',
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
          'font-weight': '700',
        },
        labelG
      );
      text.textContent = reg.shortName;

      const badgeStar = el(
        'text',
        {
          class: 'pin-done-badge',
          x: '96',
          y: '4.5',
          fill: '#e39600',
          'font-size': '13.5',
          'font-weight': '800',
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
          'font-weight': '700',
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
      path.setAttribute('d', pointsToSmoothSvgPath(r.pts));
    }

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

// 2. Сончева 2D Рамна Диорама-Атлас SVG Карта (богати бои, шарени пил-етикети и мазни брановидни реки!)
export class TopographicSVGMap {
  constructor(container, { onSelectRegion, onHoverRegion }) {
    this.container = container;
    this.onSelectRegion = onSelectRegion;
    this.onHoverRegion = onHoverRegion;
    this.regionPaths = new Map();
    this.pinItems = new Map();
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

    const drop = el('filter', { id: 'atlas-map-shadow', x: '-10%', y: '-10%', width: '125%', height: '125%' }, defs);
    el('feDropShadow', { dx: '0', dy: '12', stdDeviation: '11', 'flood-color': '#184261', 'flood-opacity': '0.26' }, drop);

    const pillShadow = el('filter', { id: 'atlas-pill-shadow', x: '-25%', y: '-25%', width: '160%', height: '175%' }, defs);
    el('feDropShadow', { dx: '0', dy: '3', stdDeviation: '3', 'flood-color': '#152d40', 'flood-opacity': '0.28' }, pillShadow);

    // Богат тиркизен градиент за езерата
    const lakeGrad = el('linearGradient', { id: 'atlas-lake-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#35c6ea' }, lakeGrad);
    el('stop', { offset: '100%', 'stop-color': '#138ec2' }, lakeGrad);

    // Сочни диорама-градиенти за секој од 8-те региони (недовршен + освоен)
    for (const reg of REGIONS) {
      const rgb = reg.dioramaColor || reg.tint;
      const gBase = el('linearGradient', { id: `atlas-reg-${reg.id}`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
      el('stop', { offset: '0%', 'stop-color': dioramaRgbToHex(rgb, false, 0.06) }, gBase);
      el('stop', { offset: '100%', 'stop-color': dioramaRgbToHex(rgb, false, -0.06) }, gBase);

      const gDone = el('linearGradient', { id: `atlas-reg-done-${reg.id}`, x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
      el('stop', { offset: '0%', 'stop-color': dioramaRgbToHex(rgb, true, 0.07) }, gDone);
      el('stop', { offset: '100%', 'stop-color': dioramaRgbToHex(rgb, true, -0.06) }, gDone);
    }

    // 8 шарени кралства со дебели крем-граници како дрвена сложувалка
    const mapGroup = el('g', { filter: 'url(#atlas-map-shadow)' }, svg);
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
          fill: `url(#atlas-reg-${reg.id})`,
          stroke: '#fffaf0',
          'stroke-width': '4.6',
          'stroke-linejoin': 'round',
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

    // Мазни заоблени езера со тиркизен сјај
    const lakesG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const lake of LAKES) {
      const svgPts = lake.polygon.map(([lon, lat]) => lonLatToSvg(lon, lat));
      const d = closedPointsToSmoothSvgPath(svgPts);
      el(
        'path',
        {
          d,
          fill: 'url(#atlas-lake-grad)',
          stroke: '#e8fbff',
          'stroke-width': '2.6',
          'stroke-linejoin': 'round',
          class: 'svg-lake-shimmer',
        },
        lakesG
      );
    }

    // Мазни единечни брановидни сини реки (БЕЗ испрекинати линии како пруга!)
    const riversG = el('g', { 'aria-hidden': 'true' }, svg);
    for (const river of RIVERS) {
      const svgPts = river.points.map(([lon, lat]) => lonLatToSvg(lon, lat));
      const d = pointsToSmoothSvgPath(svgPts);
      el(
        'path',
        {
          d,
          fill: 'none',
          stroke: '#1c96ce',
          'stroke-width': (river.width + 2.2).toFixed(1),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          opacity: '0.88',
        },
        riversG
      );
      el(
        'path',
        {
          d,
          fill: 'none',
          stroke: '#a8ecff',
          'stroke-width': Math.max(1.2, river.width * 0.44).toFixed(1),
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          opacity: '0.72',
        },
        riversG
      );
    }

    // Главни врвови — само оние со чист простор (>= 82px од секој град, 0 преклопување!)
    const cityPoints = REGIONS.map((r) => lonLatToSvg(r.center[0], r.center[1]));
    const peaksG = el('g', { 'aria-hidden': 'true', opacity: '0.9' }, svg);
    for (const pk of PEAKS) {
      const p = lonLatToSvg(pk.pos[0], pk.pos[1]);
      const crowdsCity = cityPoints.some((cp) => Math.hypot(cp.x - p.x, cp.y - p.y) < 82);
      if (crowdsCity) continue;
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` }, peaksG);
      el('polygon', { points: '0,-6.5 5.8,4 -5.8,4', fill: '#ffffff', stroke: '#2c485c', 'stroke-width': '1.3' }, g);
      const t = el(
        'text',
        { x: '9', y: '4', fill: '#1e3342', 'font-size': '12', 'font-weight': '700', class: 'light-halo-text' },
        g
      );
      t.textContent = pk.name;
    }

    // Шарени заоблени пил-ознаки (ист топол стил како 3D картата, наместо празни кругови!)
    const labelsG = el('g', { 'pointer-events': 'none' }, svg);
    for (const reg of REGIONS) {
      const p = lonLatToSvg(reg.center[0], reg.center[1]);
      const g = el('g', { transform: `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`, class: 'atlas-pin' }, labelsG);

      el('circle', { r: '14', fill: 'none', stroke: '#fff7d6', 'stroke-width': '2', class: 'pin-ripple' }, g);
      const laurel = createLaurelRingGroup(g, 0.95);
      const core = el(
        'circle',
        {
          r: '8.5',
          fill: '#fffdf7',
          stroke: reg.accent,
          'stroke-width': '3',
          filter: 'url(#atlas-pill-shadow)',
        },
        g
      );
      const dot = el('circle', { r: '3.6', fill: reg.accent }, g);

      const baseWidth = Math.max(84, reg.shortName.length * 8.6 + 26);
      const pillW = Math.round(baseWidth);
      // Центрирај ја пил-етикетата над точката и заштити ги левиот/десниот раб на 1000px viewBox
      let pillX = -pillW / 2;
      if (p.x + pillX < 14) pillX = 14 - p.x;
      if (p.x + pillX + pillW > 986) pillX = 986 - p.x - pillW;

      const labelG = el(
        'g',
        { transform: `translate(${pillX.toFixed(1)}, -28)`, filter: 'url(#atlas-pill-shadow)' },
        g
      );
      const pill = el(
        'rect',
        {
          x: '0',
          y: '-15',
          width: String(pillW),
          height: '30',
          rx: '15',
          fill: 'rgba(255, 253, 247, 0.98)',
          stroke: reg.accent,
          'stroke-width': '2.4',
        },
        labelG
      );
      const text = el(
        'text',
        {
          x: '13',
          y: '4.5',
          fill: '#152736',
          'font-size': '13.5',
          'font-weight': '700',
        },
        labelG
      );
      text.textContent = reg.shortName;

      const badgeStar = el(
        'text',
        {
          x: String(pillW - 18),
          y: '4.5',
          fill: '#e39600',
          'font-size': '13.5',
          'font-weight': '800',
          style: 'display:none',
        },
        labelG
      );
      badgeStar.textContent = '★';

      const stars = el(
        'text',
        {
          y: '27',
          'text-anchor': 'middle',
          fill: '#e59400',
          'font-size': '15.5',
          'font-weight': '700',
          class: 'topo-star-text light-halo-text',
        },
        g
      );

      this.pinItems.set(reg.id, {
        p,
        labelG,
        pill,
        badgeStar,
        stars,
        laurel,
        core,
        dot,
        baseWidth,
        accent: reg.accent,
      });
    }
  }

  updateProgress(progress) {
    for (const reg of REGIONS) {
      const item = this.regionPaths.get(reg.id);
      const pin = this.pinItems.get(reg.id);
      const st = progress?.[reg.id]?.stars || 0;
      const done = st > 0;

      if (item) {
        item.poly.setAttribute('fill', done ? `url(#atlas-reg-done-${reg.id})` : `url(#atlas-reg-${reg.id})`);
        item.poly.setAttribute('stroke', done ? '#ffd75e' : '#fffaf0');
        item.poly.setAttribute('stroke-width', done ? '5.4' : '4.6');
        item.g.classList.toggle('is-completed', done);
      }
      if (pin) {
        pin.stars.textContent = done ? '★'.repeat(st) + '☆'.repeat(3 - st) : '';
        pin.laurel.style.display = done ? '' : 'none';
        pin.badgeStar.style.display = done ? '' : 'none';

        const pillW = Math.round(done ? pin.baseWidth + 18 : pin.baseWidth);
        let pillX = -pillW / 2;
        if (pin.p.x + pillX < 14) pillX = 14 - pin.p.x;
        if (pin.p.x + pillX + pillW > 986) pillX = 986 - pin.p.x - pillW;
        pin.labelG.setAttribute('transform', `translate(${pillX.toFixed(1)}, -28)`);
        pin.pill.setAttribute('width', String(pillW));
        pin.badgeStar.setAttribute('x', String(pillW - 20));

        if (done) {
          pin.pill.setAttribute('fill', '#fff9e6');
          pin.pill.setAttribute('stroke', '#e59a0e');
          pin.pill.setAttribute('stroke-width', '2.8');
          pin.core.setAttribute('fill', '#ffdf5e');
          pin.core.setAttribute('stroke', '#cc7f00');
          pin.dot.setAttribute('fill', '#b86200');
        } else {
          pin.pill.setAttribute('fill', 'rgba(255, 253, 247, 0.98)');
          pin.pill.setAttribute('stroke', pin.accent);
          pin.pill.setAttribute('stroke-width', '2.4');
          pin.core.setAttribute('fill', '#fffdf7');
          pin.core.setAttribute('stroke', pin.accent);
          pin.dot.setAttribute('fill', pin.accent);
        }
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
