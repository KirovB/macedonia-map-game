// Реален топографски модел на висини (DEM) за Македонија со сончева природна палета
import { LAKES, RIVERS } from '../data/regions.js';

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x, y, octaves = 4) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise(x * freq, y * freq);
    freq *= 2.08;
    amp *= 0.48;
  }
  return val;
}

function ridgedFbm(x, y) {
  let val = 0;
  let amp = 0.55;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    const n = 1 - Math.abs(valueNoise(x * freq, y * freq) * 2 - 1);
    val += n * n * amp;
    freq *= 2.15;
    amp *= 0.46;
  }
  return val;
}

const MOUNTAIN_MASSIFS = [
  [20.78, 42.02, 0.28, 0.16, 1.05], // Шар Планина
  [20.96, 42.13, 0.24, 0.12, 0.88],
  [20.58, 41.78, 0.20, 0.18, 1.02], // Кораб
  [20.74, 41.60, 0.22, 0.16, 0.78], // Бистра
  [21.40, 41.70, 0.24, 0.19, 0.94], // Јакупица
  [21.17, 41.00, 0.18, 0.17, 0.95], // Пелистер
  [20.86, 40.99, 0.10, 0.16, 0.76], // Галичица
  [20.54, 41.24, 0.14, 0.18, 0.78], // Јабланица
  [21.76, 41.06, 0.20, 0.12, 0.84], // Ниџе
  [22.16, 41.18, 0.22, 0.14, 0.78], // Кожуф
  [22.80, 41.34, 0.22, 0.10, 0.72], // Беласица
  [22.48, 42.14, 0.28, 0.18, 0.86], // Осогово
  [22.25, 42.06, 0.24, 0.15, 0.70],
  [22.54, 41.76, 0.24, 0.15, 0.66], // Плачковица
  [22.88, 41.72, 0.22, 0.18, 0.68], // Малешевски
  [21.42, 42.17, 0.22, 0.10, 0.56], // Скопска Црна Гора
  [21.39, 41.95, 0.10, 0.07, 0.40], // Водно
  [21.62, 41.35, 0.18, 0.18, 0.56], // Бабуна
];

const VALLEYS = [
  [21.46, 42.00, 0.22, 0.12, 0.36],
  [20.96, 41.92, 0.13, 0.18, 0.34],
  [21.42, 41.18, 0.20, 0.24, 0.36],
  [21.96, 41.48, 0.26, 0.20, 0.40],
  [22.38, 41.88, 0.22, 0.10, 0.32],
  [22.66, 41.44, 0.22, 0.12, 0.38],
  [21.74, 42.14, 0.20, 0.14, 0.26],
  [22.48, 41.19, 0.20, 0.12, 0.42],
];

function distPointToSegmentSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy + 1e-12;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function riverCarveFactor(lon, lat) {
  let minD2 = 999;
  for (const r of RIVERS) {
    const pts = r.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const d2 = distPointToSegmentSq(lon, lat, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d2 < minD2) minD2 = d2;
    }
  }
  const d = Math.sqrt(minD2);
  return Math.exp(-(d * d) / (0.045 * 0.045));
}

function lakeDepressionFactor(lon, lat) {
  let best = 0;
  for (const lake of LAKES) {
    const dx = (lon - lake.center[0]) / 0.10;
    const dy = (lat - lake.center[1]) / 0.13;
    const g = Math.exp(-(dx * dx + dy * dy));
    if (g > best) best = g;
  }
  return best;
}

export function getElevation(lon, lat) {
  let h = 0.22;

  for (const [mlon, mlat, rx, ry, amp] of MOUNTAIN_MASSIFS) {
    const dx = (lon - mlon) / rx;
    const dy = (lat - mlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 5.5) h += amp * Math.exp(-r2 * 1.15);
  }

  for (const [vlon, vlat, rx, ry, depth] of VALLEYS) {
    const dx = (lon - vlon) / rx;
    const dy = (lat - vlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 4.5) h -= depth * Math.exp(-r2 * 1.4);
  }

  const ridge = ridgedFbm(lon * 5.2, lat * 5.2);
  const micro = fbm(lon * 11.5, lat * 11.5, 3);
  h += (ridge - 0.32) * (0.28 + Math.max(0, h) * 0.36);
  h += (micro - 0.5) * 0.08;

  h -= riverCarveFactor(lon, lat) * 0.16;
  h = h * (1 - lakeDepressionFactor(lon, lat) * 0.65);

  return Math.max(0.03, Math.min(1.42, h));
}

// Сончева, жива и реалистична физичко-географска палета (пролетно-летен ден)
export function getHypsometricColor(elev, regionTint, slope = 0) {
  let r, g, b;

  if (elev < 0.26) {
    // Сончеви плодни котлини и зелени ливади
    const t = Math.max(0, (elev - 0.03) / 0.23);
    r = 0.43 + t * 0.08;
    g = 0.69 + t * 0.05;
    b = 0.31 + t * 0.04;
  } else if (elev < 0.58) {
    // Бујни букови и борови шуми
    const t = (elev - 0.26) / 0.32;
    r = 0.51 - t * 0.17;
    g = 0.74 - t * 0.16;
    b = 0.35 - t * 0.06;
  } else if (elev < 0.88) {
    // Планински пасишта и топол варовник
    const t = (elev - 0.58) / 0.30;
    r = 0.34 + t * 0.38;
    g = 0.58 + t * 0.12;
    b = 0.29 + t * 0.21;
  } else {
    // Чист бел алпски снег на Шара, Кораб, Пелистер, Јакупица
    const t = Math.min(1, (elev - 0.88) / 0.32);
    r = 0.72 + t * 0.26;
    g = 0.70 + t * 0.29;
    b = 0.50 + t * 0.49;
  }

  // Топла балканска карпа на стрмни падини
  const rockMix = Math.min(0.42, slope * 0.58);
  r = r * (1 - rockMix) + 0.68 * rockMix;
  g = g * (1 - rockMix) + 0.63 * rockMix;
  b = b * (1 - rockMix) + 0.55 * rockMix;

  // Нежен, пријатен картографски тон на регионот
  if (regionTint) {
    const k = 0.14;
    r = r * (1 - k) + regionTint[0] * k;
    g = g * (1 - k) + regionTint[1] * k;
    b = b * (1 - k) + regionTint[2] * k;
  }

  return [r, g, b];
}
