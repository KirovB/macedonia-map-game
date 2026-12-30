// Shared "handcrafted miniature" building kit: one palette, rounded shapes, merged vertex-coloured models.
// Used by the map and by the regional games so everything looks like one set.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PAL = {
  stone: '#ead2a8', stoneDark: '#c9a878', brick: '#c9774f', roof: '#cf5a3c', roofDark: '#a94430',
  white: '#fff7e8', wood: '#a8693a', woodDark: '#7a4727', woodLight: '#d39a5b', gold: '#f2b632',
  pine: '#3f7d4c', pineLight: '#5b9a55', leaf: '#7cb14c', leafLight: '#a5c958', trunk: '#8a5a38',
  rock: '#b9a58c', rockLight: '#d6c5a8', rockDark: '#8d7b69', snow: '#fdfdf8', window: '#5a4338',
  water: '#38a9cf', grape: '#7b3a86', thatch: '#d9b065', red: '#e2503a', fur: '#e9964a', cream: '#fff1da', dark: '#33251f',
};

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();

/** One coloured part: geometry, colour, position, rotation, scale. */
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.morphAttributes = {};
  const s = Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q.setFromEuler(_e.set(...rot)), s));
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export const box = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (rt, rb, h, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s);
export const cone = (r, h, s = 12) => new THREE.ConeGeometry(r, h, s);
export const ball = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.max(6, Math.round(s * 0.7)));

/** Gable roof prism: ridge along z. */
export function gable(w, h, d, over = 0.05) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - over, 0);
  s.lineTo(w / 2 + over, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
  g.translate(0, 0, -d / 2 - over);
  return g;
}

/** Flat arched panel (door, window) facing +z. */
export function archPanel(w, h, d = 0.03) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - w / 2);
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 });
}

/** Lumpy hand-cut rock. */
export function rockGeo(r = 1, seed = 1, squash = 0.8, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 5.1 / r + seed) * Math.cos(v.z * 4.3 / r + seed * 2.1) + Math.sin(v.y * 6.2 / r + seed * 1.3) * 0.6;
    v.multiplyScalar(1 + n * 0.11);
    p.setXYZ(i, v.x, v.y * squash, v.z);
  }
  g.computeVertexNormals();
  return g;
}

let sharedMat = null;
export function toyMaterial() {
  if (!sharedMat) sharedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });
  return sharedMat;
}

export function model(parts, material = toyMaterial()) {
  const m = new THREE.Mesh(mergeGeometries(parts.flat(Infinity)), material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- nature
export function pineParts(snowy = false) {
  const a = [part(cyl(0.05, 0.07, 0.25, 6), PAL.trunk, [0, 0.12, 0])];
  [[0.34, 0.5, 0.42], [0.27, 0.44, 0.68], [0.18, 0.4, 0.94]].forEach(([r, h, y], i) => {
    a.push(part(cone(r, h, 9), i === 2 ? PAL.pineLight : PAL.pine, [0, y, 0], [0, i * 0.5, 0]));
    if (snowy) a.push(part(cone(r * 0.62, h * 0.56, 9), PAL.snow, [0, y + h * 0.235, 0], [0, i * 0.5, 0]));
  });
  return a;
}
export const cypressParts = () => [
  part(cyl(0.04, 0.05, 0.2, 6), PAL.trunk, [0, 0.1, 0]),
  part(ball(0.2, 10), '#3b7048', [0, 0.72, 0], [0, 0, 0], [0.85, 3.1, 0.85]),
];
export const roundTreeParts = () => [
  part(cyl(0.05, 0.07, 0.4, 6), PAL.trunk, [0, 0.2, 0]),
  part(ball(0.3, 10), PAL.leaf, [0, 0.58, 0]),
  part(ball(0.21, 9), PAL.leafLight, [0.14, 0.72, 0.08]),
  part(ball(0.19, 9), PAL.leaf, [-0.17, 0.66, -0.05]),
];
export function houseParts(wall = PAL.white, roof = PAL.roof) {
  return [
    part(box(0.62, 0.42, 0.5, 0.03), wall, [0, 0.21, 0]),
    part(gable(0.5, 0.26, 0.62, 0.06), roof, [0, 0.41, 0], [0, Math.PI / 2, 0]),
    part(box(0.1, 0.18, 0.1, 0.01), PAL.brick, [0.17, 0.6, 0.08]),
    part(box(0.12, 0.22, 0.02, 0.005), PAL.woodDark, [0, 0.13, 0.255]),
    part(box(0.1, 0.1, 0.02, 0.005), '#7fb6c9', [0.2, 0.25, 0.255]),
    part(box(0.1, 0.1, 0.02, 0.005), '#7fb6c9', [-0.2, 0.25, 0.255]),
  ];
}
export function cloudMesh(seed = 0) {
  const a = [];
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const r = 0.42 * (1 - Math.abs(t) * 0.9) + 0.1 * Math.abs(Math.sin(i * 7.3 + seed));
    a.push(part(ball(r, 14), '#ffffff', [t * 1.9, r * 0.35, Math.sin(i * 3.1 + seed) * 0.2], [0, 0, 0], [1.1, 0.8, 1]));
  }
  const m = model(a, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0xfff3e0, emissiveIntensity: 0.22 }));
  m.receiveShadow = false;
  return m;
}

// ---------------------------------------------------------------- landmarks (about 2 units wide, base at y = 0)
const win = (x, y, z, ry = 0, w = 0.1, h = 0.28) => part(archPanel(w, h, 0.03), PAL.window, [x, y, z], [0, ry, 0]);

/** Church of St John at Kaneo. Front (porch) faces -x, sea side +z. */
export function kaneoParts() {
  const a = [];
  const band = (w, d, y, x = 0, z = 0) => a.push(part(box(w + 0.025, 0.035, d + 0.025, 0.008), PAL.brick, [x, y, z]));
  // nave, cross arm, porch
  a.push(part(box(1.5, 0.95, 0.82, 0.025), PAL.stone, [0.05, 0.475, 0]));
  a.push(part(box(0.72, 1.15, 1.28, 0.025), PAL.stone, [0.1, 0.575, 0]));
  a.push(part(box(0.5, 0.72, 0.74, 0.025), PAL.stone, [-0.86, 0.36, 0]));
  for (const y of [0.18, 0.36, 0.54, 0.72, 0.88]) band(1.5, 0.82, y, 0.05);
  for (const y of [0.18, 0.36, 0.54, 0.72, 0.9, 1.06]) band(0.72, 1.28, y, 0.1);
  for (const y of [0.18, 0.36, 0.54]) band(0.5, 0.74, y, -0.86);
  a.push(part(gable(0.82, 0.32, 1.5, 0.06), PAL.roof, [0.05, 0.94, 0], [0, Math.PI / 2, 0]));
  a.push(part(gable(0.72, 0.32, 1.28, 0.06), PAL.roof, [0.1, 1.14, 0]));
  a.push(part(gable(0.74, 0.26, 0.5, 0.05), PAL.roof, [-0.86, 0.71, 0], [0, Math.PI / 2, 0]));
  // apse
  a.push(part(cyl(0.3, 0.3, 0.72, 10), PAL.stone, [0.86, 0.36, 0]));
  a.push(part(cyl(0.312, 0.312, 0.035, 10), PAL.brick, [0.86, 0.3, 0]), part(cyl(0.312, 0.312, 0.035, 10), PAL.brick, [0.86, 0.55, 0]));
  a.push(part(cone(0.36, 0.26, 10), PAL.roof, [0.86, 0.85, 0]));
  // octagonal drum with its tall windows and tiled cone
  a.push(part(cyl(0.36, 0.36, 0.82, 8), PAL.stone, [0.1, 1.72, 0], [0, Math.PI / 8, 0]));
  for (const y of [1.45, 1.98, 2.08]) a.push(part(cyl(0.385, 0.385, 0.04, 8), PAL.brick, [0.1, y, 0], [0, Math.PI / 8, 0]));
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    a.push(win(0.1 + Math.sin(t) * 0.325, 1.52, Math.cos(t) * 0.325, t, 0.12, 0.4));
    // zigzag eaves, the detail everybody recognises
    a.push(part(cone(0.13, 0.2, 4), PAL.roof, [0.1 + Math.sin(t) * 0.33, 2.17, Math.cos(t) * 0.33], [0, t, 0]));
  }
  a.push(part(cone(0.47, 0.5, 8), PAL.roof, [0.1, 2.38, 0], [0, Math.PI / 8, 0]));
  a.push(part(box(0.035, 0.26, 0.035, 0.01), PAL.gold, [0.1, 2.74, 0]), part(box(0.15, 0.035, 0.035, 0.01), PAL.gold, [0.1, 2.78, 0]));
  // doors and windows
  a.push(win(-1.095, 0, 0, -Math.PI / 2, 0.24, 0.44), win(0.1, 0.42, 0.63, 0, 0.15, 0.42), win(0.1, 0.42, -0.63, Math.PI, 0.15, 0.42));
  a.push(win(-0.4, 0.36, 0.4, 0), win(0.6, 0.36, 0.4, 0), win(-0.86, 0.22, 0.36, 0));
  return a;
}

export function stoneBridgeParts() {
  const a = [];
  const L = 2.5;
  const top = (x) => 0.42 + 0.16 * Math.cos((x / L) * Math.PI);
  const s = new THREE.Shape();
  s.moveTo(-L / 2, 0);
  const arches = [[-0.92, 0.12], [-0.58, 0.15], [-0.18, 0.19], [0.25, 0.19], [0.65, 0.15], [0.98, 0.11]];
  for (const [x, r] of arches) {
    s.lineTo(x - r, 0);
    s.lineTo(x - r, 0.1);
    s.absarc(x, 0.1, r, Math.PI, 0, true);
    s.lineTo(x + r, 0);
  }
  s.lineTo(L / 2, 0);
  for (let i = 20; i >= 0; i--) { const x = -L / 2 + (L * i) / 20; s.lineTo(x, top(x)); }
  a.push(part(new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 }), PAL.stone, [0, 0, -0.22]));
  for (let i = 0; i < 24; i++) {
    const x = -L / 2 + (L * (i + 0.5)) / 24;
    for (const z of [-0.2, 0.2]) a.push(part(box(0.095, 0.1, 0.05, 0.012), i % 2 ? '#f4dfb8' : '#e2c594', [x, top(x) + 0.04, z]));
    a.push(part(box(0.1, 0.02, 0.34, 0.005), i % 2 ? '#d9bd8b' : '#cdae7b', [x, top(x) + 0.005, 0]));
  }
  for (const x of [-0.76, -0.39, 0.03, 0.45, 0.83]) for (const z of [-0.26, 0.26]) a.push(part(cyl(0.05, 0.07, 0.22, 6), PAL.stoneDark, [x, 0.11, z]));
  // the little guard niche in the middle
  a.push(part(box(0.2, 0.34, 0.08, 0.015), PAL.stone, [0.03, 0.76, -0.22]), part(archPanel(0.1, 0.22, 0.02), PAL.window, [0.03, 0.62, -0.185]), part(gable(0.2, 0.1, 0.08, 0.02), PAL.roof, [0.03, 0.92, -0.22]));
  // river and banks
  a.push(part(box(2.0, 0.05, 1.3, 0.02), PAL.water, [0, 0.0, 0]));
  for (const [x, z] of [[-0.55, 0.45], [0.3, 0.5], [0.7, -0.45], [-0.2, -0.5]]) a.push(part(box(0.26, 0.012, 0.03, 0.005), '#d8f3f7', [x, 0.03, z]));
  // Kale fortress on its hill
  a.push(part(rockGeo(0.5, 3, 0.55, 2), '#8dbb58', [-0.85, 0.02, -0.85]));
  a.push(part(box(0.5, 0.24, 0.16, 0.01), PAL.stoneDark, [-0.85, 0.36, -0.85]));
  for (const x of [-1.12, -0.58]) {
    a.push(part(cyl(0.12, 0.14, 0.5, 10), PAL.stone, [x, 0.4, -0.85]));
    for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283; a.push(part(box(0.05, 0.07, 0.05, 0.008), PAL.stone, [x + Math.cos(t) * 0.095, 0.68, -0.85 + Math.sin(t) * 0.095])); }
  }
  a.push(part(cyl(0.01, 0.01, 0.34, 6), PAL.woodDark, [-0.58, 0.82, -0.85]), part(box(0.2, 0.12, 0.015, 0.005), PAL.red, [-0.48, 0.92, -0.85]), part(cyl(0.035, 0.035, 0.02, 12), PAL.gold, [-0.48, 0.92, -0.84], [Math.PI / 2, 0, 0]));
  return a;
}

export function heracleaParts() {
  const a = [part(box(2.1, 0.1, 1.5, 0.03), PAL.stoneDark, [0, 0.05, 0]), part(box(1.95, 0.08, 1.35, 0.02), PAL.stone, [0, 0.13, 0])];
  const tile = ['#cf5a3c', '#f2c14e', '#3f8fa8', '#fff1d6', '#7a4a3a'];
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) {
    const d = Math.max(Math.abs(i) / 1.5, Math.abs(j));
    const c = Math.abs(i) + Math.abs(j) < 2 ? 1 : d > 3.6 ? 0 : (Math.abs(i * j) % 3) === 1 ? 2 : (Math.abs(i) + Math.abs(j)) % 4 === 0 ? 4 : 3;
    a.push(part(new THREE.BoxGeometry(0.076, 0.02, 0.076), tile[c], [i * 0.084 + 0.12, 0.18, j * 0.084 + 0.12]));
  }
  const column = (x, z, h, cap = true) => {
    a.push(part(box(0.24, 0.07, 0.24, 0.015), PAL.white, [x, 0.2, z]), part(cyl(0.075, 0.09, h, 12), '#f7e8cb', [x, 0.23 + h / 2, z]));
    for (const y of [0.05, h - 0.03]) a.push(part(new THREE.TorusGeometry(0.085, 0.02, 6, 14), PAL.white, [x, 0.24 + y, z], [Math.PI / 2, 0, 0]));
    if (cap) a.push(part(box(0.24, 0.08, 0.24, 0.015), PAL.white, [x, 0.27 + h, z]));
  };
  const xs = [-0.82, -0.41, 0, 0.41, 0.82];
  xs.forEach((x, i) => column(x, -0.52, 1.0, true));
  a.push(part(box(1.3, 0.13, 0.26, 0.02), PAL.stone, [-0.41, 1.37, -0.52]), part(box(1.36, 0.06, 0.32, 0.015), PAL.white, [-0.41, 1.46, -0.52]));
  column(-0.82, 0.5, 0.62, false);
  column(0.82, 0.5, 0.34, false);
  a.push(part(cyl(0.08, 0.08, 0.5, 12), '#f7e8cb', [0.45, 0.26, 0.58], [0, 0.3, Math.PI / 2]));
  a.push(part(rockGeo(0.12, 4), PAL.stone, [-0.35, 0.2, 0.62]), part(rockGeo(0.09, 6), PAL.stoneDark, [-0.52, 0.19, 0.56]));
  return a;
}

export function skiParts() {
  const a = [part(rockGeo(1.05, 2, 0.26, 3), PAL.snow, [0, 0.02, 0])];
  // chalet
  const h = [];
  h.push(part(box(0.8, 0.22, 0.66, 0.02), PAL.rockLight, [0, 0.11, 0]), part(box(0.76, 0.42, 0.62, 0.02), PAL.wood, [0, 0.42, 0]));
  for (const y of [0.3, 0.42, 0.54]) h.push(part(box(0.79, 0.025, 0.65, 0.005), PAL.woodDark, [0, y, 0]));
  h.push(part(gable(0.76, 0.44, 0.7, 0.14), PAL.woodDark, [0, 0.62, 0]), part(gable(0.72, 0.42, 0.72, 0.15), PAL.snow, [0, 0.7, 0]));
  h.push(part(box(0.86, 0.04, 0.2, 0.01), PAL.woodLight, [0, 0.27, 0.42]), part(box(0.86, 0.03, 0.03, 0.008), PAL.woodLight, [0, 0.42, 0.51]));
  for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) h.push(part(box(0.03, 0.16, 0.03, 0.005), PAL.woodLight, [x, 0.35, 0.51]));
  for (const x of [-0.2, 0.2]) h.push(part(box(0.14, 0.16, 0.02, 0.005), '#ffe08a', [x, 0.46, 0.315]));
  h.push(part(box(0.12, 0.3, 0.12, 0.01), PAL.rock, [0.22, 1.0, -0.12]), part(box(0.15, 0.05, 0.15, 0.01), PAL.snow, [0.22, 1.16, -0.12]));
  const g = mergeGeometries(h);
  g.rotateY(0.35);
  g.translate(-0.28, 0.22, 0.12);
  a.push(g);
  const pine = mergeGeometries(pineParts(true));
  for (const [x, z, s] of [[-0.8, -0.35, 0.95], [-0.5, -0.62, 1.15], [0.2, -0.62, 0.9], [0.92, 0.32, 0.7], [-0.95, 0.25, 0.65]]) { const p = pine.clone(); p.scale(s, s, s); p.translate(x, 0.12, z); a.push(p); }
  // gondola lift
  for (const [x, z, y] of [[0.62, 0.62, 0.95], [0.72, -0.5, 1.35]]) a.push(part(cyl(0.03, 0.045, y, 8), PAL.red, [x, y / 2 + 0.05, z]), part(box(0.3, 0.045, 0.05, 0.01), PAL.red, [x, y + 0.05, z]));
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.75, 1.0, 0.62), new THREE.Vector3(0.79, 1.1, 0.1), new THREE.Vector3(0.85, 1.4, -0.5)]), 10, 0.01, 5);
  a.push(part(cable, PAL.dark), part(box(0.2, 0.2, 0.24, 0.06), PAL.gold, [0.79, 0.88, 0.1]), part(box(0.21, 0.09, 0.18, 0.02), '#8fd0e6', [0.79, 0.92, 0.1]), part(cyl(0.01, 0.01, 0.14, 5), PAL.dark, [0.79, 1.04, 0.1]));
  return a;
}

export function vineyardParts() {
  const a = [part(box(2.0, 0.08, 1.6, 0.04), '#b98a58', [0, 0.03, 0])];
  for (let r = 0; r < 4; r++) {
    const z = -0.6 + r * 0.32;
    for (let i = 0; i < 5; i++) {
      const x = -0.82 + i * 0.3;
      a.push(part(cyl(0.018, 0.022, 0.4, 6), PAL.woodDark, [x, 0.25, z]));
      a.push(part(ball(0.155, 9), i % 2 ? PAL.leaf : '#69a045', [x, 0.42, z], [0, i, 0], [1.1, 0.75, 0.75]));
      for (const [dx, dy, dz] of [[0, -0.1, 0.1], [0.045, -0.06, 0.1], [-0.04, -0.06, 0.1], [0.005, -0.155, 0.095]]) a.push(part(ball(0.034, 7), PAL.grape, [x + dx, 0.38 + dy, z + dz]));
    }
  }
  // barrel
  const prof = [[0, 0], [0.24, 0], [0.31, 0.2], [0.33, 0.36], [0.31, 0.52], [0.24, 0.72], [0, 0.72]].map(([x, y]) => new THREE.Vector2(x, y));
  a.push(part(new THREE.LatheGeometry(prof, 18), PAL.wood, [0.72, 0.42, 0.72], [0, 0.5, Math.PI / 2]));
  for (const t of [0.1, 0.24, 0.48, 0.62]) { const r = t < 0.15 || t > 0.6 ? 0.285 : 0.327; a.push(part(new THREE.TorusGeometry(r, 0.016, 6, 22), '#6e6258', [0.72 - Math.cos(-0.5) * t, 0.42, 0.72 - Math.sin(0.5) * -t], [0, Math.PI / 2 + 0.5, 0])); }
  a.push(part(box(0.62, 0.1, 0.5, 0.02), PAL.woodDark, [0.42, 0.1, 0.86], [0, 0.5, 0]));
  // basket of grapes
  a.push(part(cyl(0.2, 0.15, 0.2, 14), PAL.woodLight, [-0.55, 0.17, 0.72]), part(new THREE.TorusGeometry(0.2, 0.025, 6, 16), PAL.wood, [-0.55, 0.27, 0.72], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 16; i++) { const t = i * 2.4; const r = 0.035 * Math.sqrt(i); a.push(part(ball(0.055, 8), i % 4 ? PAL.grape : '#9a55a4', [-0.55 + Math.cos(t) * r, 0.33 - r * 0.3, 0.72 + Math.sin(t) * r])); }
  return a;
}

export function terraceParts() {
  const a = [];
  const plate = (r, y, h, c, z) => { const g = cyl(r, r + 0.03, h, 36); a.push(part(g, c, [0, y, z], [0, 0, 0], [1.05, 1, 0.8])); };
  [[1.05, 0, 0.12], [0.84, 0.13, -0.1], [0.62, 0.27, -0.2], [0.4, 0.42, -0.3]].forEach(([r, y, z], i) => {
    plate(r, y + 0.05, 0.16, '#a87b4c', z);
    plate(r - 0.02, y + 0.13, 0.03, '#8cbf4e', z);
    plate(r - 0.07, y + 0.145, 0.022, '#7fd0d6', z);
    const inner = i < 3 ? [0.84, 0.62, 0.4][i] : 0;
    for (let k = 0; k < 40 - i * 6; k++) {
      const t = (k / (40 - i * 6)) * Math.PI * 2;
      const q = r - 0.13;
      const x = Math.cos(t) * q * 1.05, zz = z + Math.sin(t) * q * 0.8;
      if (inner && Math.hypot(x / 1.05, (zz - (z - 0.18)) / 0.8) < inner + 0.05) continue;
      a.push(part(cone(0.032, 0.15, 5), k % 3 ? '#6fb53f' : '#a9cf4d', [x, y + 0.22, zz]));
    }
  });
  const hut = mergeGeometries(houseParts(PAL.white, PAL.thatch));
  hut.scale(0.62, 0.62, 0.62); hut.rotateY(0.4); hut.translate(0, 0.56, -0.34); a.push(hut);
  // sheaves of rice
  for (const [x, z] of [[0.95, 0.75], [-0.98, 0.68]]) a.push(part(cone(0.15, 0.34, 9), PAL.gold, [x, 0.12, z]), part(cone(0.17, 0.26, 9), PAL.thatch, [x, 0.38, z], [Math.PI, 0, 0]), part(new THREE.TorusGeometry(0.075, 0.02, 6, 12), PAL.red, [x, 0.2, z], [Math.PI / 2, 0, 0]));
  return a;
}

export function dojranParts() {
  const a = [part(cyl(1.0, 1.04, 0.07, 36), '#43b3bf', [0, 0.02, 0], [0, 0, 0], [1.1, 1, 0.85])];
  a.push(part(box(1.0, 0.05, 0.8, 0.015), PAL.woodLight, [-0.2, 0.36, -0.1]));
  for (const x of [-0.62, 0.22]) for (const z of [-0.42, 0.22]) a.push(part(cyl(0.03, 0.035, 0.5, 7), PAL.woodDark, [x, 0.18, z]));
  a.push(part(box(0.66, 0.42, 0.5, 0.02), PAL.thatch, [-0.24, 0.59, -0.16]));
  for (let i = 0; i < 9; i++) a.push(part(cyl(0.012, 0.012, 0.42, 5), '#b98d47', [-0.53 + i * 0.073, 0.59, 0.095]));
  a.push(part(archPanel(0.17, 0.32, 0.03), PAL.window, [-0.24, 0.39, 0.09]));
  a.push(part(gable(0.56, 0.42, 0.72, 0.13), '#c79a4e', [-0.24, 0.78, -0.16], [0, Math.PI / 2, 0]), part(box(0.95, 0.06, 0.09, 0.02), '#a87d3a', [-0.24, 1.2, -0.16]));
  for (let i = 0; i < 5; i++) a.push(part(box(0.05, 0.03, 0.2, 0.008), PAL.woodLight, [0.4 + i * 0.001, 0.32 - i * 0.055, 0.02 + i * 0.05]));
  // reeds
  for (let i = 0; i < 26; i++) { const t = 2.6 + (i / 26) * 2.6 + Math.sin(i * 9) * 0.05; const r = 0.86 + Math.sin(i * 5.3) * 0.08; const x = Math.cos(t) * r * 1.1, z = Math.sin(t) * r * 0.85, h = 0.42 + Math.abs(Math.sin(i * 3.7)) * 0.3; a.push(part(cyl(0.01, 0.014, h, 5), '#7ea64a', [x, h / 2, z], [0, 0, Math.sin(i) * 0.1]), part(cyl(0.025, 0.025, 0.12, 6), PAL.woodDark, [x, h, z])); }
  const b = boatParts(); const g = mergeGeometries(b.flat(Infinity)); g.scale(0.34, 0.34, 0.34); g.rotateY(2.0); g.translate(0.62, 0.1, 0.4); a.push(g);
  // pelican
  const px = -0.62, pz = 0.55;
  a.push(part(ball(0.13, 10), '#fffaf0', [px, 0.16, pz], [0, 0, 0.2], [1.35, 0.9, 0.9]), part(cyl(0.028, 0.04, 0.2, 7), '#fffaf0', [px + 0.13, 0.28, pz], [0, 0, -0.25]), part(ball(0.055, 9), '#fffaf0', [px + 0.16, 0.39, pz]), part(cone(0.032, 0.2, 6), '#f0963a', [px + 0.28, 0.36, pz], [0, 0, -1.75]));
  return a;
}

export function kokinoParts() {
  const a = [part(rockGeo(0.95, 5, 0.42, 3), '#a8b65c', [0, -0.05, 0])];
  const R = [PAL.rock, PAL.rockLight, '#a99077'];
  [[-0.62, 0.52, -0.2, 0.34, 1.15], [-0.36, 0.62, -0.36, 0.3, 1.5], [0.02, 0.42, -0.48, 0.3, 0.75], [0.42, 0.66, -0.34, 0.31, 1.6], [0.7, 0.5, -0.12, 0.3, 1.1]].forEach(([x, y, z, r, sy], i) => {
    const g = rockGeo(r, i * 3 + 1, sy, 1);
    a.push(part(g.toNonIndexed ? g : g, R[i % 3], [x, y, z], [0, i, 0]));
  });
  // stone thrones
  for (const x of [-0.32, 0.02, 0.36]) a.push(part(box(0.27, 0.16, 0.26, 0.04), PAL.rockLight, [x, 0.44, 0.28]), part(box(0.27, 0.36, 0.09, 0.03), PAL.rock, [x, 0.56, 0.14]), part(box(0.06, 0.24, 0.26, 0.02), PAL.rock, [x - 0.14, 0.5, 0.27]), part(box(0.06, 0.24, 0.26, 0.02), PAL.rock, [x + 0.14, 0.5, 0.27]));
  // the sun rising in the notch
  a.push(part(ball(0.21, 18), '#ffc83d', [0.02, 1.02, -0.5]));
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; a.push(part(cone(0.04, i % 2 ? 0.13 : 0.2, 5), '#ffb020', [0.02 + Math.cos(t) * 0.33, 1.02 + Math.sin(t) * 0.33, -0.5], [0, 0, t - Math.PI / 2])); }
  return a;
}

export const LANDMARKS = {
  skopski: stoneBridgeParts, jugozapaden: () => {
    const a = [part(rockGeo(0.98, 7, 0.4, 2), PAL.rockLight, [0, -0.12, 0.1]), part(cyl(0.98, 0.9, 0.1, 22), '#93bd57', [0, 0.22, 0], [0, 0, 0], [1.05, 1, 0.8])];
    const k = mergeGeometries(kaneoParts()); k.scale(0.78, 0.78, 0.78); k.translate(0, 0.25, 0); a.push(k);
    const c = mergeGeometries(cypressParts());
    for (const [x, z, s] of [[-0.75, -0.42, 0.85], [0.78, -0.4, 1.0], [0.92, -0.08, 0.7]]) { const q = c.clone(); q.scale(s, s, s); q.translate(x, 0.24, z); a.push(q); }
    return a;
  },
  pelagoniski: heracleaParts, poloski: skiParts, vardarski: vineyardParts, istocen: terraceParts, jugoistocen: dojranParts, severoistocen: kokinoParts,
};

// ---------------------------------------------------------------- boat (length ~2.6 along z, bow at -z)
export function hullGeo(L = 2.7, W = 1.05, H = 0.5, thick = 0) {
  const nu = 26, nv = 12, pos = [], idx = [];
  for (let i = 0; i <= nu; i++) {
    const t = i / nu;
    const z = (t - 0.5) * L;
    const k = t < 0.5 ? Math.pow(Math.sin(t * Math.PI), 0.62) : 0.42 + 0.58 * Math.pow(Math.sin(t * Math.PI), 0.75);
    const sheer = 0.34 * Math.pow(Math.abs(t - 0.52) * 2, 2.4) * (t < 0.5 ? 1.25 : 0.6);
    for (let j = 0; j <= nv; j++) {
      const a = (j / nv) * Math.PI;
      const x = -Math.cos(a) * (W / 2 - thick) * k;
      const y = H + sheer - Math.pow(Math.sin(a), 0.7) * (H + sheer * 0.75 - thick);
      pos.push(x, y, z);
    }
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j; if (thick) idx.push(p, p + 1, p + nv + 1, p + 1, p + nv + 2, p + nv + 1); else idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function boatParts(wood = PAL.wood, trim = PAL.red) {
  const a = [part(hullGeo(), wood), part(hullGeo(2.62, 1.05, 0.5, 0.05), PAL.woodLight)];
  const rail = (side) => {
    const pts = [];
    const p = hullGeo().attributes.position;
    for (let i = 0; i <= 26; i++) { const q = i * 13 + (side < 0 ? 0 : 12); pts.push(new THREE.Vector3(p.getX(q), p.getY(q), p.getZ(q))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.038, 7);
  };
  a.push(part(rail(-1), trim), part(rail(1), trim));
  for (const z of [-0.5, 0.15, 0.8]) a.push(part(box(0.86, 0.05, 0.2, 0.015), PAL.woodDark, [0, 0.36, z]));
  a.push(part(box(0.62, 0.04, 1.9, 0.01), PAL.woodDark, [0, 0.13, 0.05]));
  return a;
}

// ---------------------------------------------------------------- Рисче (about 1 unit tall, looks towards +z)
export function buildLynx() {
  const g = new THREE.Group();
  const F = PAL.fur, C = PAL.cream, D = PAL.dark;
  const body = model([
    part(ball(0.2, 18), F, [0, 0.29, 0], [0, 0, 0], [1, 1.22, 0.9]),
    part(ball(0.155, 16), C, [0, 0.27, 0.075], [0, 0, 0], [0.92, 1.18, 0.8]),
    part(ball(0.085, 12), F, [-0.1, 0.07, 0.03], [0, 0, 0], [1, 0.9, 1.25]), part(ball(0.085, 12), F, [0.1, 0.07, 0.03], [0, 0, 0], [1, 0.9, 1.25]),
    part(ball(0.055, 10), C, [-0.1, 0.05, 0.1]), part(ball(0.055, 10), C, [0.1, 0.05, 0.1]),
    part(ball(0.06, 10), F, [0, 0.24, -0.2], [0.5, 0, 0], [0.9, 0.9, 1.4]), part(ball(0.05, 10), D, [0, 0.29, -0.26]),
    ...[[-0.15, 0.4, -0.09], [0.16, 0.36, -0.08], [-0.17, 0.27, -0.06], [0.13, 0.24, -0.13], [0, 0.4, -0.17]].map((p) => part(ball(0.026, 8), '#8f4f26', p)),
    part(new THREE.TorusGeometry(0.135, 0.045, 10, 22), PAL.red, [0, 0.49, 0], [Math.PI / 2, 0, 0]),
    part(box(0.085, 0.17, 0.035, 0.015), PAL.red, [0.085, 0.41, 0.15], [-0.2, 0, 0.25]),
  ]);
  g.add(body);
  const arm = (s) => { const m = model([part(new THREE.CapsuleGeometry(0.048, 0.13, 5, 10), F, [0, -0.08, 0]), part(ball(0.056, 10), C, [0, -0.17, 0.005])]); m.position.set(s * 0.175, 0.44, 0.03); m.rotation.z = s * 0.5; return m; };
  const armL = arm(-1), armR = arm(1);
  g.add(armL, armR);
  const hp = [part(ball(0.255, 22), F, [0, 0, 0], [0, 0, 0], [1.1, 0.95, 0.95])];
  hp.push(part(ball(0.105, 14), C, [-0.06, -0.075, 0.195], [0, 0, 0], [1, 0.8, 0.75]), part(ball(0.105, 14), C, [0.06, -0.075, 0.195], [0, 0, 0], [1, 0.8, 0.75]));
  hp.push(part(ball(0.034, 10), '#6b2f2a', [0, -0.025, 0.268], [0, 0, 0], [1.25, 0.8, 0.8]));
  for (const s of [-1, 1]) {
    hp.push(part(cone(0.1, 0.2, 10), F, [s * 0.17, 0.235, -0.01], [0, 0, -s * 0.28], [1, 1, 0.6]), part(cone(0.06, 0.13, 10), '#f7c9a4', [s * 0.168, 0.225, 0.028], [0, 0, -s * 0.28], [1, 1, 0.5]), part(cone(0.026, 0.13, 7), D, [s * 0.207, 0.365, -0.01], [0, 0, -s * 0.28]));
    hp.push(part(cone(0.085, 0.2, 8), C, [s * 0.265, -0.09, 0.02], [0, 0, s * -2.05], [1, 1, 0.6]));
    hp.push(part(ball(0.066, 14), '#ffffff', [s * 0.1, 0.045, 0.2], [0, 0, 0], [0.85, 1.1, 0.6]), part(ball(0.046, 12), D, [s * 0.096, 0.045, 0.228], [0, 0, 0], [0.9, 1.15, 0.55]), part(ball(0.015, 8), '#ffffff', [s * 0.096 + 0.014, 0.068, 0.252]));
    hp.push(part(ball(0.035, 8), '#f4a08a', [s * 0.18, -0.04, 0.17], [0, 0, 0], [1, 0.7, 0.5]));
  }
  for (const x of [-0.06, 0, 0.06]) hp.push(part(box(0.022, 0.07, 0.02, 0.008), '#8f4f26', [x, 0.215, 0.105], [-0.9, 0, 0]));
  const head = model(hp);
  head.position.set(0, 0.7, 0.02);
  g.add(head);
  g.userData = { head, armL, armR, body };
  return g;
}

/** Soft studio reflections without loading an image. */
export function softEnvironment(renderer) {
  const s = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 32; c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#bfe2f7'); gr.addColorStop(0.42, '#fff4de'); gr.addColorStop(0.55, '#e8d4ae'); gr.addColorStop(1, '#9a8a62');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  const p = new THREE.PMREMGenerator(renderer);
  const env = p.fromScene(s, 0.04).texture;
  p.dispose();
  return env;
}
