// Things that float in the lane: obstacles, ramps, gates, power-ups, the big trout.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, model, part, box, cyl, cone, ball, rockGeo, toyMaterial, boatParts } from '../../world/kit.js';
import { canvasTexture } from './world.js';

export const GATE_COLORS = ['#1f7f96', '#b35e0d', '#8054c2'];

const merged = {};
const once = (k, f) => (merged[k] ??= mergeGeometries(f().flat(Infinity)));
const rock = (i) => once(`rock${i}`, () => [
  part(rockGeo(0.95, i * 4 + 2, 1.35, 1), PAL.rock, [0, 0.35, 0]), part(rockGeo(0.62, i * 4 + 5, 1.1, 1), PAL.rockLight, [0.65, 0.1, 0.35]), part(rockGeo(0.5, i * 4 + 7, 0.9, 1), PAL.rockDark, [-0.65, 0.05, 0.4]),
  part(ball(0.5, 10), '#8fb851', [-0.03, 1.45, -0.05], [0, 0, 0], [1.1, 0.34, 1]), part(cyl(0.02, 0.025, 0.35, 4), '#6da345', [0.1, 1.7, 0]), part(ball(0.09, 7), '#ff7d6b', [0.1, 1.9, 0]),
]);
const log = () => once('log', () => [part(cyl(0.29, 0.32, 2.5, 12), PAL.trunk, [0, 0.14, 0], [0, 0, Math.PI / 2]), part(cyl(0.24, 0.24, 0.02, 12), '#e9c48c', [1.26, 0.14, 0], [0, 0, Math.PI / 2]), part(cyl(0.24, 0.27, 0.02, 12), '#e9c48c', [-1.26, 0.14, 0], [0, 0, Math.PI / 2]), part(cyl(0.05, 0.07, 0.4, 6), PAL.trunk, [0.4, 0.5, 0], [0, 0, -0.4]), part(ball(0.13, 8), PAL.leaf, [0.5, 0.72, 0])]);
const rope = () => once('rope', () => { const a = []; for (let i = -8; i <= 8; i++) a.push(part(ball(0.27, 12), i % 2 ? '#ffffff' : PAL.red, [i * 0.62, 0.17 + Math.sin(i * 2) * 0.04, 0], [0, 0, 0], [1, 0.85, 0.85])); a.push(part(cyl(0.05, 0.05, 10.5, 6), PAL.woodLight, [0, 0.17, 0], [0, 0, Math.PI / 2])); for (const x of [-5.4, 5.4]) a.push(part(cyl(0.06, 0.09, 1.8, 7), PAL.woodDark, [x, 0.6, 0]), part(box(0.5, 0.34, 0.04, 0.01), PAL.gold, [x + 0.28, 1.35, 0])); return a; });
const ramp = () => once('ramp', () => { const a = [part(box(2.1, 0.13, 3.4, 0.03), PAL.woodLight, [0, 0.55, 0], [0.33, 0, 0])]; for (const z of [-1.15, -0.35, 0.45]) a.push(part(box(0.75, 0.05, 0.2, 0.02), PAL.gold, [-0.3, 0.68 - z * 0.34, z], [0.33, 0.6, 0]), part(box(0.75, 0.05, 0.2, 0.02), PAL.gold, [0.3, 0.68 - z * 0.34, z], [0.33, -0.6, 0])); for (const x of [-0.85, 0.85]) a.push(part(cyl(0.3, 0.3, 1.1, 12), PAL.red, [x, 0.12, -0.9], [Math.PI / 2, 0, 0]), part(cyl(0.07, 0.07, 1.4, 6), PAL.woodDark, [x, 0.5, -1.45])); return a; });
const chestBase = () => once('chest', () => [part(box(1.3, 0.62, 0.9, 0.08), PAL.wood, [0, 0.42, 0]), ...[-0.45, 0.45].map((x) => part(box(0.13, 0.66, 0.96, 0.03), PAL.gold, [x, 0.42, 0])), part(cyl(0.95, 0.95, 0.16, 20), '#f6e6c8', [0, 0.06, 0]), ...Array.from({ length: 12 }, (_, i) => part(ball(0.15, 9), i % 3 ? '#fff' : PAL.gold, [Math.cos(i * 2.4) * 0.12 * Math.sqrt(i), 0.76, Math.sin(i * 2.4) * 0.08 * Math.sqrt(i)]))]);
const chestLid = () => once('lid', () => [part(new THREE.CylinderGeometry(0.46, 0.46, 1.3, 16, 1, false, 0, Math.PI), PAL.wood, [0, 0, 0], [0, 0, Math.PI / 2]), ...[-0.45, 0.45].map((x) => part(new THREE.CylinderGeometry(0.49, 0.49, 0.13, 16, 1, false, 0, Math.PI), PAL.gold, [x, 0, 0], [0, 0, Math.PI / 2]))]);
export function troutParts(c = '#6fb7a8') {
  const a = [part(ball(0.5, 20), c, [0, 0, 0], [0, 0, 0], [0.62, 0.85, 2.1]), part(ball(0.47, 18), '#fff3df', [0, -0.1, -0.05], [0, 0, 0], [0.58, 0.72, 2.02]), part(cone(0.5, 0.75, 5), c, [0, 0, 1.3], [-Math.PI / 2, 0, 0], [0.24, 1, 1.1]), part(cone(0.26, 0.5, 4), '#4d9184', [0, 0.48, 0.05], [0.5, 0, 0], [0.25, 1, 1.2])];
  for (const s of [-1, 1]) { a.push(part(cone(0.18, 0.5, 4), '#4d9184', [s * 0.36, -0.15, -0.25], [0.6, 0, s * 1.9], [1, 1, 0.3]), part(ball(0.11, 12), '#fff', [s * 0.23, 0.12, -0.75]), part(ball(0.07, 10), PAL.dark, [s * 0.29, 0.13, -0.8])); for (let i = 0; i < 7; i++) a.push(part(ball(0.055, 7), i % 2 ? PAL.red : '#2f6b61', [s * 0.3, 0.12 + (i % 3) * 0.08 - (i > 4 ? 0.1 : 0), -0.4 + i * 0.2], [0, 0, 0], [0.5, 1, 1])); }
  return a;
}
const fisher = () => once('fisher', () => { const b = mergeGeometries(boatParts()); b.rotateY(Math.PI); return [b, part(cyl(0.26, 0.32, 0.75, 14), '#3f78b8', [0, 0.75, -0.1]), part(ball(0.24, 14), '#f1c39c', [0, 1.3, -0.1]), part(cyl(0.45, 0.45, 0.05, 18), PAL.thatch, [0, 1.45, -0.1]), part(cone(0.26, 0.26, 16), PAL.thatch, [0, 1.58, -0.1]), part(ball(0.12, 9), '#fff', [0, 1.2, 0.08], [0, 0, 0], [1.2, 0.7, 0.6]), part(cyl(0.02, 0.03, 2.4, 6), PAL.woodDark, [0.65, 1.5, 0.3], [0.5, 0, -0.6]), part(box(0.5, 0.35, 0.4, 0.04), PAL.gold, [0, 0.55, 0.75])]; });
const icon = { // power-ups sit inside a clear bubble
  magnet: () => [part(new THREE.TorusGeometry(0.33, 0.13, 10, 18, Math.PI), PAL.red, [0, 0, 0]), part(box(0.26, 0.28, 0.26, 0.03), PAL.red, [-0.33, -0.13, 0]), part(box(0.26, 0.28, 0.26, 0.03), PAL.red, [0.33, -0.13, 0]), part(box(0.27, 0.16, 0.27, 0.03), '#fff', [-0.33, -0.34, 0]), part(box(0.27, 0.16, 0.27, 0.03), '#fff', [0.33, -0.34, 0])],
  trout: () => { const g = mergeGeometries(troutParts()); g.rotateY(1.1); g.scale(0.42, 0.42, 0.42); return [g]; },
  bubble: () => [part(ball(0.36, 18), '#8fd6ff', [0, 0, 0]), part(ball(0.1, 10), '#fff', [-0.14, 0.16, 0.26]), part(ball(0.13, 10), '#c5ecff', [0.42, 0.35, 0]), part(ball(0.09, 10), '#c5ecff', [-0.42, -0.3, 0.1])],
};
const glass = new THREE.MeshPhysicalMaterial({ color: '#dff6ff', transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, depthWrite: false });
export const bubbleMesh = (r) => new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), glass);

const mesh = (g) => { const m = new THREE.Mesh(g, toyMaterial()); m.castShadow = m.receiveShadow = true; return m; };

function gate(lane) {
  const g = new THREE.Group(), c = GATE_COLORS[lane];
  const a = [];
  for (const x of [-1.32, 1.32]) { a.push(part(cyl(0.1, 0.12, 4.4, 10), PAL.white, [x, 1.9, 0])); for (const y of [0.9, 1.9]) a.push(part(cyl(0.115, 0.12, 0.45, 10), c, [x, y, 0])); a.push(part(cyl(0.42, 0.5, 0.36, 14), c, [x * 1.0, 0.12, 0]), part(ball(0.17, 12), PAL.gold, [x, 4.2, 0])); }
  a.push(part(box(2.6, 1.55, 0.16, 0.12), c, [0, 3.35, 0]));
  g.add(mesh(mergeGeometries(a)));
  const map = canvasTexture(256, 144, () => {});
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.33), new THREE.MeshBasicMaterial({ map }));
  sign.position.set(0, 3.35, 0.09);
  g.add(sign);
  g.userData.write = (n) => {
    const x = map.image.getContext('2d');
    x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 256, 144);
    x.fillStyle = '#40301f'; x.font = '800 122px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(n), 128, 78);
    map.needsUpdate = true;
  };
  const x0 = map.image.getContext('2d');
  x0.fillStyle = '#fffdf5'; x0.fillRect(0, 0, 256, 144);
  g.userData.free = () => { map.dispose(); sign.material.dispose(); };
  return g;
}

export function buildItem(it, i) {
  const g = new THREE.Group();
  if (it.type === 'rock') { const m = mesh(rock(i % 3)); m.rotation.y = i * 1.7; g.add(m); }
  if (it.type === 'log' || it.type === 'drift') g.add(mesh(log()));
  if (it.type === 'rope') g.add(mesh(rope()));
  if (it.type === 'ramp') g.add(mesh(ramp()));
  if (it.type === 'fisher') g.add(mesh(fisher()));
  if (it.type === 'chest') { g.add(mesh(chestBase())); const l = mesh(chestLid()); const h = new THREE.Group(); l.position.set(0, 0, 0.45); h.position.set(0, 0.75, -0.45); h.rotation.x = -0.75; h.add(l); g.add(h); }
  if (it.type === 'power') { const m = mesh(once(it.kind, icon[it.kind])); m.position.y = 1.15; m.scale.setScalar(1.25); const b = bubbleMesh(0.92); b.position.y = 1.15; g.add(m, b); g.userData.spin = m; }
  if (it.type === 'fish') { const m = mesh(once('silver', () => troutParts('#c8d8e4'))); m.scale.setScalar(0.62); g.add(m); g.userData.fish = m; }
  if (it.type === 'gate') { g.userData.gates = [0, 1, 2].map((l) => { const q = gate(l); q.position.x = (l - 1) * 2.9; g.add(q); return q; }); }
  return g;
}
export const buildTrout = () => model(troutParts());
