// Топографски модел на висини (DEM) и диорама-палета за Македонија
// Висок контраст: бујни зелени долини -> топли окер ридови -> топла карпа -> чист бел снег САМО над elev > 0.92
// Бојата на регионот бледнее до 0 над elev > 0.90 за снежните врвови секогаш да бидат чисто бели!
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
  for (let i = 0; i < 3; i++) {
    const n = 1 - Math.abs(valueNoise(x * freq, y * freq) * 2 - 1);
    val += n * n * amp;
    freq *= 2.05;
    amp *= 0.45;
  }
  return val;
}

// Планински масиви со меки, скулптурирани пропорции:
// долините и сончевите ридови доминираат (~85%), а чист снег крунисува САМО највисоките врвови!
const MOUNTAIN_MASSIFS = [
  [20.79, 42.01, 0.21, 0.12, 0.90], // Шар Планина / Титов Врв
  [20.96, 42.14, 0.17, 0.09, 0.70], // Љуботен
  [20.56, 41.79, 0.14, 0.13, 0.92], // Кораб (највисок врв)
  [20.74, 41.61, 0.18, 0.12, 0.56], // Бистра
  [21.40, 41.70, 0.18, 0.14, 0.84], // Јакупица / Солунска Глава
  [21.18, 41.00, 0.14, 0.12, 0.88], // Пелистер / Баба
  [20.86, 40.99, 0.075, 0.12, 0.64], // Галичица
  [20.55, 41.25, 0.10, 0.13, 0.58], // Јабланица
  [21.74, 41.05, 0.16, 0.09, 0.72], // Ниџе / Кајмакчалан
  [22.17, 41.18, 0.18, 0.11, 0.60], // Кожуф
  [22.82, 41.35, 0.17, 0.08, 0.56], // Беласица
  [22.49, 42.14, 0.20, 0.13, 0.80], // Осогово / Руен
  [22.24, 42.06, 0.19, 0.11, 0.52], // Осогово запад
  [22.54, 41.76, 0.19, 0.12, 0.48], // Плачковица
  [22.87, 41.72, 0.17, 0.14, 0.50], // Малешевски
  [21.41, 42.18, 0.18, 0.08, 0.42], // Скопска Црна Гора
  [21.39, 41.94, 0.08, 0.06, 0.30], // Водно
  [21.62, 41.35, 0.15, 0.14, 0.42], // Бабуна
];

const VALLEYS = [
  [21.46, 42.00, 0.23, 0.13, 0.34], // Скопска котлина
  [20.96, 41.92, 0.13, 0.18, 0.34], // Полошка котлина
  [21.42, 41.18, 0.22, 0.25, 0.38], // Пелагонија
  [21.96, 41.48, 0.27, 0.21, 0.38], // Тиквешија / Повардарие
  [22.38, 41.87, 0.22, 0.11, 0.32], // Кочанско Поле
  [22.64, 41.44, 0.21, 0.12, 0.36], // Струмичка котлина
  [21.76, 42.14, 0.20, 0.14, 0.26], // Кумановско поле
  [22.48, 41.19, 0.19, 0.12, 0.36], // Гевгелиско-валандовска котлина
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
  return Math.exp(-(d * d) / (0.044 * 0.044));
}

function applyLakeBasins(lon, lat, h) {
  for (const lake of LAKES) {
    const waterElev = getLakeWaterElevation(lake);
    const dxC = lon - lake.center[0];
    const dyC = lat - lake.center[1];
    if (dxC * dxC + dyC * dyC > 0.09) continue;

    const inside = pointInPolygon(lon, lat, lake.polygon);
    const edgeDist = minDistToPolygonEdge(lon, lat, lake.polygon);

    if (inside) {
      const depthT = Math.min(1, edgeDist / 0.038);
      const smooth = depthT * depthT * (3 - 2 * depthT);
      const bedElev = waterElev - 0.025 - smooth * 0.085;
      return Math.max(0.03, bedElev);
    }

    const shoreBand = 0.044;
    if (edgeDist < shoreBand) {
      const t = edgeDist / shoreBand;
      const smooth = t * t * (3 - 2 * t);
      const shoreRim = waterElev + 0.034;
      const blended = shoreRim * (1 - smooth) + Math.max(shoreRim, h) * smooth;
      h = Math.min(h, blended);
    }
  }
  return h;
}

export function getElevation(lon, lat) {
  let h = 0.22;

  for (const [mlon, mlat, rx, ry, amp] of MOUNTAIN_MASSIFS) {
    const dx = (lon - mlon) / rx;
    const dy = (lat - mlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 5.5) h += amp * Math.exp(-r2 * 1.32);
  }

  for (const [vlon, vlat, rx, ry, depth] of VALLEYS) {
    const dx = (lon - vlon) / rx;
    const dy = (lat - vlat) / ry;
    const r2 = dx * dx + dy * dy;
    if (r2 < 4.5) h -= depth * Math.exp(-r2 * 1.45);
  }

  // Мазни, органски ридови без ситен шум што создава груби скалила
  const ridge = ridgedFbm(lon * 3.8, lat * 3.8);
  const micro = fbm(lon * 7.5, lat * 7.5, 2);
  h += (ridge - 0.36) * (0.18 + Math.max(0, h) * 0.24);
  h += (micro - 0.5) * 0.035;

  h -= riverCarveFactor(lon, lat) * 0.13;
  h = Math.max(0.06, Math.min(1.24, h));
  h = applyLakeBasins(lon, lat, h);

  return Math.max(0.03, Math.min(1.24, h));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Сончева, свиленкаста „Играчка-Диорама“ хипсометриска палета (враќа sRGB [0..1]):
// - Бујни зелени долини (0..0.34)
// - Сончеви златни окер ридови (0.34..0.72)
// - Топла теракотна карпа (0.72..0.92)
// - Чист, блескаво бел алпски снег САМО над elev > 0.92 со 0% боја од регионот!
export function getHypsometricColor(elev, regionColor, slope = 0, options = null) {
  let r, g, b;

  if (elev < 0.34) {
    // Бујни зелени долини и плодни полиња
    const t = clamp01((elev - 0.04) / 0.30);
    r = 0.24 + t * 0.20;
    g = 0.70 + t * 0.08;
    b = 0.24 + t * 0.04;
  } else if (elev < 0.72) {
    // Сончеви топли окер и маслинесто-златни ридови
    const t = (elev - 0.34) / 0.38;
    const s = t * t * (3 - 2 * t);
    r = 0.44 + s * 0.38;
    g = 0.78 - s * 0.14;
    b = 0.28 + s * 0.02;
  } else if (elev < 0.92) {
    // Топла сончева карпа / теракота (никако ладен сив гипс!)
    const t = (elev - 0.72) / 0.20;
    const s = t * t * (3 - 2 * t);
    r = 0.82 - s * 0.14;
    g = 0.64 - s * 0.12;
    b = 0.30 + s * 0.12;
  } else {
    // Чист бел алпски снег САМО над високите врвови (elev > 0.92)
    const s = smoothstep(0.92, 1.03, elev);
    r = 0.68 + s * 0.30;
    g = 0.52 + s * 0.47;
    b = 0.42 + s * 0.58;
  }

  // Суптилно топло карпесто сенчење на стрмни падини (исчезнува на снежната линија!)
  const snowMask = smoothstep(0.84, 0.94, elev);
  const rockMix = Math.min(0.32, slope * 0.50) * (1 - snowMask);
  r = r * (1 - rockMix) + 0.56 * rockMix;
  g = g * (1 - rockMix) + 0.42 * rockMix;
  b = b * (1 - rockMix) + 0.28 * rockMix;

  // Бојата на кралството (dioramaColor) мазно бледнее до 0 над elev > 0.80 -> 0.90!
  // Така Јакупица, Шара и Пелистер имаат ЧИСТ бел снег без розов/виолетов тон!
  const completed = options && typeof options.completed === 'boolean' ? options.completed : null;
  if (regionColor) {
    const tintFade = 1 - smoothstep(0.78, 0.90, elev);
    const baseK = completed === true ? 0.46 : 0.38;
    const k = baseK * tintFade;
    r = r * (1 - k) + regionColor[0] * k;
    g = g * (1 - k) + regionColor[1] * k;
    b = b * (1 - k) + regionColor[2] * k;
  }

  // Картата е табла на напредокот (но снежните капи остануваат чисто бели без оглед на состојбата!)
  const luma = r * 0.299 + g * 0.587 + b * 0.114;
  if (completed === false) {
    const sat = 0.92 + snowMask * 0.08;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;
  } else if (completed === true) {
    const sat = 1.26 * (1 - snowMask) + 1.0 * snowMask;
    const boost = 0.02 * (1 - snowMask);
    r = luma + (r - luma) * sat + boost;
    g = luma + (g - luma) * sat + boost * 0.8;
    b = luma + (b - luma) * sat;
  } else {
    const sat = 1.08;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;
  }

  return [clamp01(r), clamp01(g), clamp01(b)];
}
