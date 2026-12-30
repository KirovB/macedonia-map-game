// Топографски модел на висини (DEM) и диорама-палета за Македонија
// Висок контраст: бујни зелени долини -> топли окер ридови -> карпести планини -> снег САМО над високите врвови (> 0.94)
import { LAKES, RIVERS, pointInPolygon } from '../data/regions.js';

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
    freq *= 2.12;
    amp *= 0.46;
  }
  return val;
}

// Планински масиви калибрирани така што само високите врвови (>2000м) надминуваат elev > 0.94
const MOUNTAIN_MASSIFS = [
  [20.79, 42.01, 0.25, 0.14, 0.96], // Шар Планина / Титов Врв
  [20.96, 42.14, 0.20, 0.11, 0.78], // Љуботен
  [20.56, 41.79, 0.17, 0.15, 0.98], // Кораб (највисок врв)
  [20.74, 41.61, 0.20, 0.14, 0.66], // Бистра
  [21.40, 41.70, 0.21, 0.16, 0.88], // Јакупица / Солунска Глава
  [21.18, 41.00, 0.16, 0.14, 0.92], // Пелистер / Баба
  [20.86, 40.99, 0.08, 0.13, 0.74], // Галичица (меѓу Охрид и Преспа)
  [20.55, 41.25, 0.11, 0.14, 0.68], // Јабланица
  [21.74, 41.05, 0.18, 0.10, 0.82], // Ниџе / Кајмакчалан
  [22.17, 41.18, 0.20, 0.12, 0.70], // Кожуф
  [22.82, 41.35, 0.19, 0.09, 0.66], // Беласица
  [22.49, 42.14, 0.24, 0.15, 0.84], // Осогово / Руен
  [22.24, 42.06, 0.22, 0.13, 0.62], // Осогово запад
  [22.54, 41.76, 0.21, 0.13, 0.56], // Плачковица
  [22.87, 41.72, 0.19, 0.15, 0.58], // Малешевски
  [21.41, 42.18, 0.20, 0.09, 0.48], // Скопска Црна Гора
  [21.39, 41.94, 0.09, 0.06, 0.34], // Водно
  [21.62, 41.35, 0.16, 0.15, 0.48], // Бабуна
];

const VALLEYS = [
  [21.46, 42.00, 0.22, 0.12, 0.34], // Скопска котлина
  [20.96, 41.92, 0.12, 0.17, 0.34], // Полошка котлина
  [21.42, 41.18, 0.21, 0.24, 0.38], // Пелагонија
  [21.96, 41.48, 0.26, 0.20, 0.38], // Тиквешија / Повардарие
  [22.38, 41.87, 0.21, 0.10, 0.32], // Кочанско Поле
  [22.64, 41.44, 0.20, 0.11, 0.36], // Струмичка котлина
  [21.76, 42.14, 0.19, 0.13, 0.26], // Кумановско поле
  [22.48, 41.19, 0.18, 0.11, 0.36], // Гевгелиско-валандовска котлина
];

const LAKE_WATER_LEVELS = {
  ohrid: 0.17,
  prespa: 0.18,
  dojran: 0.15,
};

export function getLakeWaterElevation(lake) {
  return LAKE_WATER_LEVELS[lake.id] ?? 0.16;
}

function distPointToSegmentSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy + 1e-12;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return (px - cx) * (px - cx) + (py - cy) * (py - cy);
}

function minDistToPolygonEdge(lon, lat, poly) {
  let minD2 = 999;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const d2 = distPointToSegmentSq(lon, lat, a[0], a[1], b[0], b[1]);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

export function isInsideLake(lon, lat) {
  for (const lake of LAKES) {
    if (pointInPolygon(lon, lat, lake.polygon)) return lake;
  }
  return null;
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
  return Math.exp(-(d * d) / (0.042 * 0.042));
}

function applyLakeBasins(lon, lat, h) {
  for (const lake of LAKES) {
    const waterElev = getLakeWaterElevation(lake);
    // Брза проверка на граничен правоаголник пред растојание до полигон
    const dxC = lon - lake.center[0];
    const dyC = lat - lake.center[1];
    if (dxC * dxC + dyC * dyC > 0.09) continue;

    const inside = pointInPolygon(lon, lat, lake.polygon);
    const edgeDist = minDistToPolygonEdge(lon, lat, lake.polygon);

    if (inside) {
      // Длабоко, чисто вдлабнато корито внатре во полигонот на езерото
      const depthT = Math.min(1, edgeDist / 0.038);
      const smooth = depthT * depthT * (3 - 2 * depthT);
      const bedElev = waterElev - 0.025 - smooth * 0.085;
      return Math.max(0.03, bedElev);
    }

    // Нежен брег околу езерото за да седи природно вгнездено во котлината
    const shoreBand = 0.042;
    if (edgeDist < shoreBand) {
      const t = edgeDist / shoreBand;
      const smooth = t * t * (3 - 2 * t);
      const shoreRim = waterElev + 0.032;
      const blended = shoreRim * (1 - smooth) + Math.max(shoreRim, h) * smooth;
      h = Math.min(h, blended);
    }
  }
  return h;
}

export function getElevation(lon, lat) {
  let h = 0.24;

  for (const [mlon, mlat, rx, ry, amp] of MOUNTAIN_MASSIFS) {
    const dx = (lon - mlon) / rx;
    const dy = (lat - mlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 5.5) h += amp * Math.exp(-r2 * 1.25);
  }

  for (const [vlon, vlat, rx, ry, depth] of VALLEYS) {
    const dx = (lon - vlon) / rx;
    const dy = (lat - vlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 4.5) h -= depth * Math.exp(-r2 * 1.45);
  }

  const ridge = ridgedFbm(lon * 5.0, lat * 5.0);
  const micro = fbm(lon * 11.0, lat * 11.0, 3);
  h += (ridge - 0.34) * (0.24 + Math.max(0, h) * 0.32);
  h += (micro - 0.5) * 0.06;

  h -= riverCarveFactor(lon, lat) * 0.14;
  h = Math.max(0.06, Math.min(1.32, h));
  h = applyLakeBasins(lon, lat, h);

  return Math.max(0.03, Math.min(1.32, h));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

// Високо-контрастна хипсометриска палета за „Играчка-Диорама“ (враќа sRGB [0..1]):
// 1) Бујни зелени долини -> 2) Топли окер ридови -> 3) Карпести планини -> 4) Чист снег САМО над elev > 0.96
// Јасно мешана (~36-44%) со пастелната боја на секое од 8-те кралства.
export function getHypsometricColor(elev, regionColor, slope = 0, options = null) {
  let r, g, b;

  if (elev < 0.28) {
    // Бујни сончеви зелени долини и плодни полиња
    const t = clamp01((elev - 0.04) / 0.24);
    r = 0.22 + t * 0.20;
    g = 0.68 + t * 0.08;
    b = 0.22 + t * 0.03;
  } else if (elev < 0.62) {
    // Сончеви топли окер и маслинесто-златни ридови
    const t = (elev - 0.28) / 0.34;
    r = 0.42 + t * 0.40;
    g = 0.76 - t * 0.16;
    b = 0.25 + t * 0.01;
  } else if (elev < 0.96) {
    // Робусни, топли теракотно-кафеави планински карпи (никогаш сив гипс!)
    const t = (elev - 0.62) / 0.34;
    r = 0.82 - t * 0.24;
    g = 0.60 - t * 0.18;
    b = 0.26 + t * 0.08;
  } else {
    // Чист бел алпски снег САМО над највисоките врвови (elev > 0.96)
    const t = clamp01((elev - 0.96) / 0.14);
    const s = t * t * (3 - 2 * t);
    r = 0.58 + s * 0.39;
    g = 0.42 + s * 0.56;
    b = 0.34 + s * 0.66;
  }

  // Топло карпесто сенчење на стрмни падини за јасен 3D релјеф
  const snowShield = elev > 0.96 ? clamp01((elev - 0.96) / 0.13) : 0;
  const rockMix = Math.min(0.42, slope * 0.62) * (1 - snowShield * 0.8);
  r = r * (1 - rockMix) + 0.52 * rockMix;
  g = g * (1 - rockMix) + 0.37 * rockMix;
  b = b * (1 - rockMix) + 0.25 * rockMix;

  // Јасно мешање со пастелно-природната боја на кралството (dioramaColor) за 8-те кралства веднаш да се разликуваат!
  const completed = options && typeof options.completed === 'boolean' ? options.completed : null;
  if (regionColor) {
    const baseK = completed === true ? 0.46 : 0.38;
    const k = baseK * (1 - snowShield * 0.68);
    r = r * (1 - k) + regionColor[0] * k;
    g = g * (1 - k) + regionColor[1] * k;
    b = b * (1 - k) + regionColor[2] * k;
  }

  // Картата е табла на напредокот:
  // - Недовршени: топли, сончеви и шарени пастелни кралства (никако блед сив гипс!)
  // - Освоени: расцветуваат во полна, богата, сатурирана играчка-диорама живост!
  const luma = r * 0.299 + g * 0.587 + b * 0.114;
  if (completed === false) {
    const sat = 0.90;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;
    const veil = 0.03;
    r = r * (1 - veil) + 0.96 * veil;
    g = g * (1 - veil) + 0.92 * veil;
    b = b * (1 - veil) + 0.82 * veil;
  } else if (completed === true) {
    const sat = 1.28;
    r = luma + (r - luma) * sat + 0.025;
    g = luma + (g - luma) * sat + 0.02;
    b = luma + (b - luma) * sat;
  } else {
    const sat = 1.1;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;
  }

  return [clamp01(r), clamp01(g), clamp01(b)];
}
