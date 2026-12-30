// Реален топографски модел на висини (DEM) за Македонија
// Ги симулира главните планински масиви, котлини, речни корита и езера.

import { LAKES, RIVERS } from '../data/regions.js';

// Детерминистички 2D шум за реалистични карпи, сртови и микро-релјеф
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

// Сртови (ridged multifractal) за реалистични алпски врвови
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

// Главни планински масиви во [lon, lat, radiusLon, radiusLat, heightNorm]
const MOUNTAIN_MASSIFS = [
  // Шар Планина (долг гребен на северозапад)
  [20.78, 42.02, 0.28, 0.16, 1.05],
  [20.96, 42.13, 0.24, 0.12, 0.88],
  // Кораб и Бистра
  [20.58, 41.78, 0.20, 0.18, 1.02],
  [20.74, 41.60, 0.22, 0.16, 0.78],
  // Јакупица / Солунска Глава (централен масив)
  [21.40, 41.70, 0.24, 0.19, 0.94],
  // Баба Планина / Пелистер
  [21.17, 41.00, 0.18, 0.17, 0.95],
  // Галичица (меѓу Охридско и Преспанско езеро)
  [20.86, 40.99, 0.10, 0.16, 0.76],
  // Јабланица (западно од Струга)
  [20.54, 41.24, 0.14, 0.18, 0.78],
  // Ниџе / Кајмакчалан
  [21.76, 41.06, 0.20, 0.12, 0.84],
  // Кожуф
  [22.16, 41.18, 0.22, 0.14, 0.78],
  // Беласица
  [22.80, 41.34, 0.22, 0.10, 0.72],
  // Осоговски Планини (североисток)
  [22.48, 42.14, 0.28, 0.18, 0.86],
  [22.25, 42.06, 0.24, 0.15, 0.70],
  // Плачковица и Малешевски планини
  [22.54, 41.76, 0.24, 0.15, 0.66],
  [22.88, 41.72, 0.22, 0.18, 0.68],
  // Скопска Црна Гора и Водно
  [21.42, 42.17, 0.22, 0.10, 0.56],
  [21.39, 41.95, 0.10, 0.07, 0.40],
  // Бабуна и Селечка
  [21.62, 41.35, 0.18, 0.18, 0.56],
];

// Котлини (пониски, плодни рамнини)
const VALLEYS = [
  [21.46, 42.00, 0.22, 0.12, 0.36], // Скопска Котлина
  [20.96, 41.92, 0.13, 0.18, 0.34], // Полошка Котлина
  [21.42, 41.18, 0.20, 0.24, 0.36], // Пелагонија
  [21.96, 41.48, 0.26, 0.20, 0.40], // Тиквеш
  [22.38, 41.88, 0.22, 0.10, 0.32], // Кочанско Поле
  [22.66, 41.44, 0.22, 0.12, 0.38], // Струмичко Поле
  [21.74, 42.14, 0.20, 0.14, 0.26], // Кумановско Поле
  [22.48, 41.19, 0.20, 0.12, 0.42], // Гевгелиско-валандовска котлина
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

// Растојание до најблиска река за усекување речни долини
function riverCarveFactor(lon, lat) {
  let minD2 = 999;
  for (const r of RIVERS) {
    const pts = r.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const d2 = distPointToSegmentSq(
        lon,
        lat,
        pts[i][0],
        pts[i][1],
        pts[i + 1][0],
        pts[i + 1][1]
      );
      if (d2 < minD2) minD2 = d2;
    }
  }
  const d = Math.sqrt(minD2);
  return Math.exp(-(d * d) / (0.045 * 0.045));
}

// Проверка дали точка е во близина на некое езеро (за спуштање на брегот)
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

// Враќа нормализирана висина [0.02 .. 1.35] за Three.js релјеф
export function getElevation(lon, lat) {
  let h = 0.22;

  for (const [mlon, mlat, rx, ry, amp] of MOUNTAIN_MASSIFS) {
    const dx = (lon - mlon) / rx;
    const dy = (lat - mlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 5.5) {
      h += amp * Math.exp(-r2 * 1.15);
    }
  }

  for (const [vlon, vlat, rx, ry, depth] of VALLEYS) {
    const dx = (lon - vlon) / rx;
    const dy = (lat - vlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 4.5) {
      h -= depth * Math.exp(-r2 * 1.4);
    }
  }

  // Природни алпски сртови и ерозија
  const ridge = ridgedFbm(lon * 5.2, lat * 5.2);
  const micro = fbm(lon * 11.5, lat * 11.5, 3);
  h += (ridge - 0.32) * (0.28 + Math.max(0, h) * 0.36);
  h += (micro - 0.5) * 0.08;

  // Усекување на речни кањони (Вардар, Брегалница, Црна Река)
  const river = riverCarveFactor(lon, lat);
  h -= river * 0.16;

  // Спуштање кон езерските брегови
  const lake = lakeDepressionFactor(lon, lat);
  h = h * (1 - lake * 0.65);

  return Math.max(0.03, Math.min(1.42, h));
}

// Хипсометриска боја (реалистична физичко-географска палета)
export function getHypsometricColor(elev, regionTint, slope = 0) {
  // Реалистични природни нијанси:
  // низини: топло плодно зелено-маслинесто
  // шуми: длабока четинарска и букова шума
  // пасишта/карпи: топол балкански варовник и планинска трева
  // високи врвови: алпски сив гранит и чист снег
  let r, g, b;

  if (elev < 0.24) {
    // Котлини и речни полиња
    const t = Math.max(0, (elev - 0.03) / 0.21);
    r = 0.29 + t * 0.09;
    g = 0.42 + t * 0.06;
    b = 0.22 + t * 0.03;
  } else if (elev < 0.58) {
    // Букови и дабови шуми
    const t = (elev - 0.24) / 0.34;
    r = 0.38 - t * 0.09;
    g = 0.48 - t * 0.11;
    b = 0.25 - t * 0.05;
  } else if (elev < 0.90) {
    // Високопланински пасишта и карпи
    const t = (elev - 0.58) / 0.32;
    r = 0.29 + t * 0.24;
    g = 0.37 + t * 0.12;
    b = 0.20 + t * 0.18;
  } else {
    // Алпски гребени и снег на Шара, Кораб, Пелистер, Јакупица
    const t = Math.min(1, (elev - 0.90) / 0.35);
    r = 0.53 + t * 0.40;
    g = 0.49 + t * 0.44;
    b = 0.38 + t * 0.57;
  }

  // На стрмни падини избива природна сиво-топла карпа
  const rockMix = Math.min(0.55, slope * 0.72);
  r = r * (1 - rockMix) + 0.46 * rockMix;
  g = g * (1 - rockMix) + 0.43 * rockMix;
  b = b * (1 - rockMix) + 0.39 * rockMix;

  // Суптилен картографски тон на регионот (само 13% за да остане фотореалистично!)
  if (regionTint) {
    const k = 0.13;
    r = r * (1 - k) + regionTint[0] * k;
    g = g * (1 - k) + regionTint[1] * k;
    b = b * (1 - k) + regionTint[2] * k;
  }

  return [r, g, b];
}
