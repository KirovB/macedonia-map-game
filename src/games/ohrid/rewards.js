// Boat parts that pearls unlock for good. Nothing is bought and nothing is random: every trip counts.
import * as THREE from 'three';
import { PAL, model, part, box, cyl, ball, boatParts } from '../../world/kit.js';
import { canvasTexture } from './world.js';
import { buildTrout } from './models.js';

const svg = (s) => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`;
export const REWARDS = [
  { id: 'blue', at: 150, name: 'Сино кајче', icon: svg('<path d="M4 22h40c-2 12-9 17-20 17S6 34 4 22Z" fill="#2f7fd0"/><path d="M3 19h42v5H3z" fill="#ffd35a"/>') },
  { id: 'cap', at: 700, name: 'Капетанска капа', icon: svg('<path d="M7 22c0-9 7-13 17-13s17 4 17 13Z" fill="#fff" stroke="#b9ad98" stroke-width="2"/><path d="M10 22h28v8H10z" fill="#24407a"/><path d="M8 30h32c-3 7-29 7-32 0Z" fill="#1a2b52"/><circle cx="24" cy="25" r="4" fill="#f2b632"/>') },
  { id: 'oars', at: 1800, name: 'Златни весла', icon: svg('<path d="m9 41 24-26M39 41 15 15" stroke="#c98a12" stroke-width="4" stroke-linecap="round"/><path d="M30 6h11v11l-6 4-9-9ZM18 6H7v11l6 4 9-9Z" fill="#f7c130"/>') },
  { id: 'rainbow', at: 3500, name: 'Виножито', icon: svg('<g fill="none" stroke-width="5"><path d="M5 38a19 19 0 0 1 38 0" stroke="#e2503a"/><path d="M10 38a14 14 0 0 1 28 0" stroke="#f7c130"/><path d="M15 38a9 9 0 0 1 18 0" stroke="#46a546"/><path d="M20 38a4 4 0 0 1 8 0" stroke="#3f8fe0"/></g>') },
  { id: 'buddy', at: 6000, name: 'Мала пастрмка', icon: svg('<path d="M4 25c8-13 23-13 31-3l9-7v20l-9-7C27 38 12 38 4 25Z" fill="#5fae9e"/><circle cx="13" cy="23" r="3" fill="#33251f"/><g fill="#e2503a"><circle cx="21" cy="21" r="2"/><circle cx="27" cy="25" r="2"/><circle cx="21" cy="28" r="2"/></g>') },
];

export function nextReward(total) {
  const r = REWARDS.find((q) => total < q.at);
  if (!r) return '<div class="od-reward"><div>Ги отвори сите делови за кајчето!</div></div>';
  const from = REWARDS[REWARDS.indexOf(r) - 1]?.at || 0;
  return `<div class="od-reward">${r.icon}<div>${r.name}: уште ${r.at - total} бисери<u><i style="width:${Math.round(((total - from) / (r.at - from)) * 100)}%"></i></u></div></div>`;
}

export function dressBoat({ hull, lynx, oars, scene }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide });
  const wood = model(boatParts(), mat), blue = model(boatParts('#2f7fd0', '#ffd35a'), mat);
  hull.add(wood, blue);
  const cap = model([part(cyl(0.2, 0.17, 0.1, 20), '#ffffff', [0, 0.1, 0]), part(cyl(0.165, 0.165, 0.07, 20), '#24407a', [0, 0.02, 0]), part(cyl(0.17, 0.17, 0.02, 20), '#1a2b52', [0, -0.01, 0.07], [0.15, 0, 0]), part(ball(0.032, 8), PAL.gold, [0, 0.035, 0.165])]);
  cap.position.set(0, 0.24, 0.02);
  cap.rotation.x = -0.08;
  lynx.userData.head.add(cap);
  const golden = oars.map((o, i) => {
    const s = i ? 1 : -1;
    const g = model([part(cyl(0.034, 0.034, 1.5, 8), '#f7c130', [s * 0.45, 0, 0], [0, 0, Math.PI / 2]), part(box(0.46, 0.04, 0.21, 0.015), '#ffd95e', [s * 1.3, 0, 0])], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.35 }));
    g.rotation.z = -s * 0.36;
    o.add(g);
    return g;
  });
  const geo = new THREE.PlaneGeometry(1, 1, 1, 18);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 0.5);
  const trail = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: canvasTexture(64, 64, (x) => {
    ['#e2503a', '#ff9f3a', '#ffe04f', '#5cc25a', '#4aa8f0', '#a071e0'].forEach((c, i) => { x.fillStyle = c; x.fillRect((i * 64) / 6, 0, 11, 64); });
    const g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  }), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  trail.frustumCulled = false;
  scene.add(trail);
  const buddy = buildTrout();
  buddy.scale.setScalar(0.55);
  scene.add(buddy);
  let on = new Set();
  const hist = [];
  return {
    set(ids) {
      on = new Set(ids);
      blue.visible = on.has('blue'); wood.visible = !blue.visible;
      cap.visible = on.has('cap');
      oars.forEach((o, i) => { golden[i].visible = on.has('oars'); o.userData.oar.visible = !golden[i].visible; });
      trail.visible = on.has('rainbow'); buddy.visible = on.has('buddy');
    },
    update(t, x, y, bz, speed) {
      hist.unshift([x, y]);
      if (hist.length > 60) hist.pop();
      if (trail.visible) {
        const len = 0.8 + Math.min(7, speed * 0.5), p = trail.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) { const row = Math.floor(i / 2), h = hist[Math.min(hist.length - 1, row * 2)]; p.setXYZ(i, h[0] + (i % 2 ? 0.5 : -0.5), h[1] + 0.24 + Math.sin(t * 7 - row * 0.7) * 0.06, (row / 18) * len); }
        p.needsUpdate = true;
        trail.position.set(0, 0, bz + 1.1);
      }
      if (buddy.visible) { const a = t * 4.2; buddy.position.set(x - 1.75, Math.sin(a) * 0.65 + 0.05, bz - 0.4); buddy.rotation.set(-Math.cos(a) * 0.6, 0, 0); }
    },
  };
}
