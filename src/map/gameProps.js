// One big toy per game. Each stands on a round token, so the map reads as a board of games.
import * as THREE from 'three';
import { PAL, part, box, cyl, cone, ball, rockGeo, pineParts, boatParts } from '../world/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { troutParts } from '../games/ohrid/models.js';

const put = (parts, { s = 1, r = [0, 0, 0], p = [0, 0, 0] }) => {
  const g = mergeGeometries(parts.flat(Infinity));
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)));
  return g;
};
const water = (r = 0.86) => part(cyl(r, r, 0.05, 36), '#4cc0dc', [0, 0.17, 0]);

function bridge() {
  const s = new THREE.Shape();
  s.moveTo(-0.95, 0);
  for (const [x, r] of [[-0.56, 0.2], [0, 0.27], [0.56, 0.2]]) { s.lineTo(x - r, 0); s.lineTo(x - r, 0.12); s.absarc(x, 0.12, r, Math.PI, 0, true); s.lineTo(x + r, 0); }
  s.lineTo(0.95, 0);
  for (let i = 16; i >= 0; i--) { const x = -0.95 + (1.9 * i) / 16; s.lineTo(x, 0.48 + 0.2 * Math.cos((x / 1.9) * Math.PI)); }
  const a = [water(0.95), part(new THREE.ExtrudeGeometry(s, { depth: 0.56, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 12 }), PAL.stone, [0, 0.17, -0.28])];
  for (let i = 0; i < 9; i++) { const x = -0.86 + i * 0.215, y = 0.7 + 0.2 * Math.cos((x / 1.9) * Math.PI); for (const z of [-0.26, 0.26]) a.push(part(box(0.17, 0.15, 0.09, 0.03), i % 2 ? '#f7e4bf' : '#dcbb87', [x, y, z])); }
  a.push(part(box(0.42, 0.32, 0.42, 0.06), '#e9a24f', [0.1, 1.42, 0], [0.1, 0.4, 0.14]));
  return a;
}
const boat = () => [water(0.95), put(boatParts('#2f7fd0', '#ffd35a'), { s: 0.62, r: [0, -0.9, 0], p: [-0.1, 0.2, 0.1] }), put(troutParts(), { s: 0.5, r: [0.75, -0.9, 0], p: [0.35, 0.85, -0.35] })];
function mosaic() {
  const a = [part(cyl(0.9, 0.95, 0.16, 36), PAL.stone, [0, 0.72, 0.02], [0.95, 0, 0])], T = ['#f2c14e', '#d2553a', '#2f8fa8', '#fff1d6', '#7a4fa8'];
  const n = new THREE.Vector3(0, Math.cos(0.95), Math.sin(0.95));
  [[0, 1], [0.24, 7], [0.46, 12], [0.7, 18]].forEach(([r, c], k) => { for (let i = 0; i < c; i++) { const t = (i / c) * 6.283, x = Math.cos(t) * r, z = Math.sin(t) * r; a.push(part(box(0.19, 0.07, 0.19, 0.03), k === 0 ? T[0] : T[(k + (i % 2) * 2) % 5], [x, 0.72 - z * Math.sin(0.95) + n.y * 0.1, 0.02 + z * Math.cos(0.95) + n.z * 0.1], [0.95, 0, 0])); } });
  return a;
}
function ski() {
  const a = [part(rockGeo(0.92, 2, 0.42, 3), PAL.snow, [0, 0.12, 0])];
  for (const [x, z, s] of [[-0.55, -0.25, 0.95], [0.6, -0.35, 0.75]]) a.push(put(pineParts(true), { s, p: [x, 0.28, z] }));
  for (const s of [-1, 1]) a.push(part(box(0.15, 1.5, 0.05, 0.02), s > 0 ? '#e2503a' : '#2f7fd0', [0, 1.05, 0.15 + s * 0.04], [0, 0, s * 0.36]), part(box(0.15, 0.24, 0.05, 0.02), s > 0 ? '#e2503a' : '#2f7fd0', [-s * 0.27, 1.82, 0.2 + s * 0.04], [0.5, 0, s * 0.36]));
  return a;
}
function grapes() {
  const a = [part(cyl(0.72, 0.52, 0.55, 20), '#d39a5b', [0, 0.42, 0]), part(new THREE.TorusGeometry(0.72, 0.08, 8, 26), PAL.wood, [0, 0.7, 0], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.62, 0.05, 8, 24), PAL.wood, [0, 0.42, 0], [Math.PI / 2, 0, 0])];
  for (let i = 0; i < 40; i++) { const t = i * 2.4, r = 0.1 * Math.sqrt(i); a.push(part(ball(0.165, 10), ['#7b3a96', '#9a55b4', '#66307e'][i % 3], [Math.cos(t) * r, 1.12 - r * r * 0.85, Math.sin(t) * r])); }
  a.push(part(cyl(0.035, 0.045, 0.3, 6), PAL.trunk, [0, 1.35, 0]), part(ball(0.24, 10), PAL.leaf, [0.22, 1.36, 0.05], [0, 0, 0.3], [1.2, 0.3, 0.8]), part(ball(0.2, 10), '#5f9f3e', [-0.2, 1.33, 0.1], [0, 0, -0.3], [1.2, 0.3, 0.8]));
  return a;
}
function rice() {
  const a = [part(box(1.45, 0.2, 1.25, 0.07), '#a87b4c', [0, 0.24, 0]), part(box(1.3, 0.05, 1.1, 0.02), '#5cc6de', [0, 0.35, 0]), part(box(0.1, 0.12, 1.15, 0.03), '#b98a58', [-0.22, 0.38, 0]), part(box(0.86, 0.12, 0.1, 0.03), '#b98a58', [0.22, 0.38, 0.03])];
  for (const [x, z] of [[-0.45, -0.32], [-0.45, 0.05], [-0.45, 0.4], [0.1, -0.28], [0.46, -0.28], [0.1, 0.34], [0.46, 0.34]]) for (let k = 0; k < 5; k++) { const t = k * 1.257; a.push(part(cone(0.055, 0.62, 5), k % 2 ? '#7cc043' : '#a5d650', [x + Math.cos(t) * 0.07, 0.66, z + Math.sin(t) * 0.07], [Math.sin(t) * 0.28, 0, -Math.cos(t) * 0.28])); a.push(part(ball(0.06, 7), PAL.gold, [x + Math.cos(t) * 0.17, 0.93, z + Math.sin(t) * 0.17])); }
  return a;
}
export const tomatoParts = () => [part(ball(0.3, 16), '#e23b2e', [0, 0.26, 0], [0, 0, 0], [1.1, 0.9, 1.1]), ...[0, 1, 2, 3, 4].map((i) => part(cone(0.055, 0.24, 4), '#4f9a38', [Math.cos(i * 1.257) * 0.11, 0.53, Math.sin(i * 1.257) * 0.11], [Math.sin(i * 1.257) * 1.25, 0, -Math.cos(i * 1.257) * 1.25])), part(cyl(0.025, 0.03, 0.12, 5), '#4f9a38', [0, 0.58, 0])];
export const pepperParts = (c = '#f0a51e') => [part(ball(0.19, 14), c, [0.08, 0.45, 0], [0, 0, -0.06], [0.85, 1.35, 0.95]), part(ball(0.19, 14), c, [-0.08, 0.45, 0.03], [0, 0, 0.06], [0.85, 1.35, 0.95]), part(cone(0.215, 0.62, 16), c, [0, 0.14, 0.01], [Math.PI, 0, 0]), part(cyl(0.05, 0.12, 0.08, 8), '#4f9a38', [0, 0.69, 0]), part(cyl(0.035, 0.045, 0.22, 6), '#4f9a38', [0.02, 0.8, 0], [0, 0, -0.25])];
export const melonParts = () => { const a = []; for (let i = 0; i < 14; i++) { const g = new THREE.SphereGeometry(0.42, 3, 14, (i / 14) * Math.PI * 2, Math.PI / 7); a.push(part(g, i % 2 ? '#2f7d3c' : '#7fc65a', [0, 0.38, 0], [0, 0, 0], [1.12, 0.92, 1])); } a.push(part(cyl(0.025, 0.035, 0.16, 5), '#6b8f3a', [0, 0.82, 0], [0, 0, 0.3])); return a; };
function garden() {
  const a = [part(box(1.5, 0.12, 0.95, 0.03), PAL.wood, [0, 0.22, 0.05])];
  for (const z of [-0.42, 0.52]) for (const y of [0.35, 0.56]) a.push(part(box(1.56, 0.17, 0.07, 0.03), y > 0.4 ? '#d9a262' : '#c48a4c', [0, y, z]));
  for (const x of [-0.75, 0.75]) a.push(part(box(0.08, 0.5, 1.0, 0.03), PAL.wood, [x, 0.42, 0.05]));
  a.push(put(melonParts(), { s: 0.95, p: [-0.35, 0.42, -0.08] }), put(tomatoParts(), { s: 1.05, p: [0.3, 0.45, 0.25] }), put(tomatoParts(), { s: 0.95, p: [-0.12, 0.42, 0.33] }), put(pepperParts(), { s: 1, r: [0, 0.4, -0.25], p: [0.32, 0.5, -0.18] }), put(pepperParts('#e2503a'), { s: 0.8, r: [0, 0, -0.5], p: [0.55, 0.5, 0.12] }));
  return a;
}
function fish() {
  const a = [part(cyl(0.95, 0.95, 0.05, 36), '#3fb5b2', [0, 0.17, 0])];
  a.push(put(troutParts('#f7a030'), { s: 0.72, r: [0.95, 1.1, 0], p: [0.05, 0.95, 0.1] }));
  for (const [x, z] of [[-0.68, -0.3], [-0.55, -0.48], [-0.76, -0.1], [0.62, -0.5], [0.74, -0.34]]) a.push(part(cyl(0.028, 0.035, 1.05, 6), '#7ea64a', [x, 0.68, z], [0, 0, x * 0.1]), part(cyl(0.065, 0.065, 0.28, 8), PAL.woodDark, [x * 1.07, 1.2, z]));
  for (let i = 0; i < 8; i++) a.push(part(ball(0.08, 8), '#e6fbfb', [Math.cos(i * 0.785) * 0.4 - 0.1, 0.27 + (i % 2) * 0.12, Math.sin(i * 0.785) * 0.3 + 0.2]));
  return a;
}
function sun() {
  const a = [part(rockGeo(0.95, 5, 0.2, 3), '#a8c265', [0, 0.14, 0])];
  for (const s of [-1, 1]) a.push(part(rockGeo(0.36, 4 + s, 2.0, 1), s > 0 ? PAL.rock : PAL.rockLight, [s * 0.62, 0.72, 0.05]));
  a.push(part(ball(0.36, 22), '#ffc83d', [0, 1.08, -0.12]));
  for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.283; a.push(part(cone(0.075, i % 2 ? 0.2 : 0.32, 6), '#ff9f1e', [Math.cos(t) * 0.56, 1.08 + Math.sin(t) * 0.56, -0.12], [0, 0, t - Math.PI / 2])); }
  return a;
}

const PROPS = { skopski: bridge, jugozapaden: boat, pelagoniski: mosaic, poloski: ski, vardarski: grapes, istocen: rice, jugoistocen: garden, dojran: fish, severoistocen: sun };
export const propParts = (id, accent) => [part(cyl(1.13, 1.18, 0.1, 44), accent, [0, 0.05, 0]), part(cyl(1.02, 1.04, 0.08, 44), '#fff8e8', [0, 0.11, 0]), ...PROPS[id]().flat(Infinity)];
