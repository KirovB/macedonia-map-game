// Дојран: спушти ја јадицата, па на враќање собирај риби додека збирот не биде точен.
// Down: steer past everything to get deep. Up: every fish weighs its number; fill the net exactly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sound } from '../audio/soundEngine.js';
import { PAL, model, part, box, cyl, cone, ball, rockGeo, buildLynx, boatParts, houseParts, cloudMesh, roundTreeParts, softEnvironment } from '../world/kit.js';
import { canvasTexture } from './ohrid/world.js';
import { createMusic } from './ohrid/music.js';
import './ohrid/hud.css';
import './strumica/farm.css';
import './dojran/lake.css';

const SAVE = 'makedonija-karta-dojran-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } };
const store = (v) => { try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch { /* private mode */ } };
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const { clamp, lerp } = THREE.MathUtils;

const HELP = [
  { id: 'line', at: 120, name: 'Јака линија', what: 'Едно срце повеќе' },
  { id: 'bird', at: 300, name: 'Корморан', what: 'Ти ја носи рибата што ти треба' },
  { id: 'net', at: 550, name: 'Мандра', what: 'Рибите пливаат поблиску до тебе' },
];
// the number on a fish is its weight, so bigger numbers sit on bigger fish
const KIND = [
  { id: 'bleak', name: 'белвица', max: 2, c: '#c9d9e6', f: '#8fb0c6', s: 0.62 },
  { id: 'roach', name: 'плашица', max: 4, c: '#f4b13e', f: '#e2503a', s: 0.78 },
  { id: 'perch', name: 'перкија', max: 6, c: '#8dbb4e', f: '#e8703a', s: 0.92, bars: '#4c7a35' },
  { id: 'carp', name: 'крап', max: 9, c: '#c98238', f: '#8c4f22', s: 1.12 },
];
const kindOf = (n) => KIND.find((k) => n <= k.max);
const FACTS = ['Дојранско Езеро е плитко и топло.', 'Мандра е ограда од трска за риби.', 'Дојранските рибари ловат со помош на водни птици.', 'Рибите дишат со жабри.', 'Сомот нема лушпи, но има мустаќи!'];
const HEART = '<svg viewBox="0 0 20 20"><path d="M10 17.6C9.6 17.3 2.2 12.2 2.2 6.8a4.3 4.3 0 0 1 7.8-2.5 4.3 4.3 0 0 1 7.8 2.5c0 5.4-7.4 10.5-7.8 10.8Z"/></svg>';

const fishParts = (k) => {
  const a = [part(ball(0.5, 20), k.c, [0, 0, 0], [0, 0, 0], [1.75, 1, 0.62]), part(ball(0.47, 16), '#fff3df', [-0.02, -0.13, 0], [0, 0, 0], [1.42, 0.78, 0.72]),
    part(cone(0.42, 0.62, 4), k.f, [-1.0, 0, 0], [0, 0, -Math.PI / 2], [1, 1, 0.22]), part(cone(0.3, 0.45, 4), k.f, [-0.05, 0.52, 0], [0, 0, 0.35], [1.3, 1, 0.22]), part(cone(0.18, 0.34, 4), k.f, [0.05, -0.5, 0], [0, 0, Math.PI - 0.4], [1, 1, 0.22])];
  for (const s of [-1, 1]) { a.push(part(ball(0.13, 12), '#ffffff', [0.55, 0.13, s * 0.24]), part(ball(0.075, 10), PAL.dark, [0.6, 0.14, s * 0.33])); if (k.bars) for (const x of [-0.42, -0.12, 0.18]) a.push(part(ball(0.3, 10), k.bars, [x, 0.16, s * 0.12], [0, 0, 0.1], [0.2, 0.95, 0.68])); }
  return a;
};
const catfishParts = () => {
  const a = [part(ball(0.6, 20), '#5b5470', [0.5, 0, 0], [0, 0, 0], [1.3, 0.85, 0.85]), part(cone(0.5, 2.4, 14), '#5b5470', [-0.95, 0, 0], [0, 0, Math.PI / 2], [0.92, 1, 0.75]), part(ball(0.5, 14), '#b9aec4', [0.55, -0.17, 0], [0, 0, 0], [1.25, 0.72, 0.8]), part(box(0.6, 0.09, 0.8, 0.04), '#8a2f3a', [0.98, -0.17, 0]), part(cone(0.3, 0.7, 4), '#443e58', [-2.0, 0, 0], [0, 0, -Math.PI / 2], [1.5, 1, 0.2])];
  for (const s of [-1, 1]) a.push(part(ball(0.13, 12), '#ffe27a', [0.85, 0.27, s * 0.33]), part(ball(0.07, 9), PAL.dark, [0.92, 0.28, s * 0.42]), part(cyl(0.02, 0.045, 0.95, 6), '#443e58', [1.35, 0.03, s * 0.35], [0, 0, -1.1]), part(cyl(0.015, 0.03, 0.5, 6), '#443e58', [1.05, -0.5, s * 0.3], [0, 0, 0.4]));
  return a;
};
const bootParts = () => [part(cyl(0.3, 0.32, 0.85, 14), '#a8663c', [-0.12, 0.35, 0]), part(cyl(0.35, 0.35, 0.16, 14), '#7a4727', [-0.12, 0.75, 0]), part(ball(0.33, 14), '#a8663c', [0.2, -0.12, 0], [0, 0, 0], [1.45, 0.75, 1]), part(box(1.05, 0.14, 0.62, 0.05), '#40301f', [0.12, -0.36, 0])];
const chestParts = () => [part(box(1.5, 0.75, 0.95, 0.08), PAL.wood, [0, 0.38, 0]), part(cyl(0.48, 0.48, 1.5, 18), PAL.woodLight, [0, 0.75, 0], [0, 0, Math.PI / 2]), ...[-0.55, 0.55].map((x) => part(cyl(0.51, 0.51, 0.14, 18), PAL.gold, [x, 0.75, 0], [0, 0, Math.PI / 2])), part(box(0.26, 0.32, 0.1, 0.03), PAL.gold, [0, 0.66, 0.5])];
const birdParts = () => [part(ball(0.3, 14), '#2f3a44', [0, 0, 0], [0, 0, 0.25], [1.6, 0.85, 0.85]), part(cyl(0.08, 0.11, 0.5, 9), '#2f3a44', [0.45, 0.25, 0], [0, 0, -0.6]), part(ball(0.13, 12), '#2f3a44', [0.6, 0.48, 0]), part(cone(0.06, 0.42, 8), '#f0a51e', [0.88, 0.47, 0], [0, 0, -Math.PI / 2]), part(ball(0.035, 8), '#7fe0c8', [0.65, 0.53, 0.11]), part(cone(0.16, 0.4, 5), '#25303a', [-0.55, -0.08, 0], [0, 0, 1.5], [1, 1, 0.3])];

export function createDojranLakeGame(container, { onFinish, ageGroup = '6-8' }) {
  const hard = ageGroup === '9-12';
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lite = Math.min(window.innerWidth, window.innerHeight) < 600;
  const saved = load(), oldCoins = Number(saved.coins) || 0, day = (Number(saved.days) || 0) + 1;
  const has = (id) => oldCoins >= HELP.find((h) => h.id === id).at;
  const CASTS = 5, HEARTS = 3 + (has('line') ? 1 : 0), UP = hard ? 5 : 3.9, DEPTHS = [34, 40, 46, 52, 60];
  const met = new Set(Array.isArray(saved.met) ? saved.met : []);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  container.appendChild(canvas);
  const scene = new THREE.Scene();
  scene.environment = softEnvironment(renderer);
  scene.environmentIntensity = 0.75;
  const SKY = new THREE.Color('#aee3f5'), SHALLOW = new THREE.Color('#3fc0c4'), DEEP = new THREE.Color('#14506e');
  scene.background = SKY.clone();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 160);
  const sunLight = new THREE.DirectionalLight('#fff3d8', 2.1);
  sunLight.position.set(-5, 14, 12);
  scene.add(sunLight, new THREE.HemisphereLight('#eafcff', '#3f9aa0', 1.0));

  const add = (parts, p = [0, 0, 0], s = 1) => { const m = model(parts); m.castShadow = m.receiveShadow = false; m.position.set(...p); m.scale.setScalar(s); scene.add(m); return m; };
  // ------------------------------------------------------------- the lake, from the shore to the bottom
  const FLOOR = -DEPTHS.at(-1) - 4;
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, bed: { value: -FLOOR } },
    vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec2 p; uniform float t, bed;
      void main(){ float wave = sin(p.x*.55+t*1.5)*.13+sin(p.x*1.3-t*1.1)*.06; if (p.y > wave) discard;
      float d = clamp(-p.y/bed,0.,1.); vec3 c = mix(vec3(.30,.80,.80), vec3(.10,.50,.62), smoothstep(0.,.45,d)); c = mix(c, vec3(.06,.25,.40), smoothstep(.4,1.,d));
      float ray = smoothstep(.35,1.,sin(p.x*.42+p.y*.22+sin(t*.25)*.8)*.5+.5*sin(p.x*.9+p.y*.45-t*.2)); c += ray*.13*exp(p.y*.045);
      c = mix(vec3(.93,1.,.98), c, smoothstep(0.,.22,wave-p.y)); gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
      }` });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 90, 1, 1), waterMat);
  back.geometry.translate(0, -44, 0); back.position.z = -7; back.renderOrder = -2; scene.add(back);
  const hill = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), new THREE.MeshStandardMaterial({ color: c, roughness: 1 })); m.position.set(x, y, z); m.scale.set(w, h, 3); scene.add(m); };
  hill(-14, -1, -16, 15, 5.5, '#8fbf6a'); hill(12, -1, -18, 18, 7, '#79b07a'); hill(0, -1, -22, 24, 8.5, '#a5cdb5');
  for (let i = 0; i < 9; i++) add(roundTreeParts(), [-13 + i * 3.1 + Math.sin(i * 7) * 0.8, 0.5 + Math.abs(Math.sin(i * 3)) * 0.8, -11.5], 1.1 + (i % 3) * 0.25);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: '#ffd95a' })); sun.position.set(8, 10.5, -25); scene.add(sun);
  const clouds = [[-7, 7.4, -13, 1], [5, 8.6, -15, 1.3]].map(([x, y, z, s], i) => { const c = cloudMesh(i); c.position.set(x, y, z); c.scale.setScalar(s); scene.add(c); return c; });
  // a fisherman's hut on stilts
  for (const x of [-8.6, -7.2, -5.9]) add([part(cyl(0.1, 0.12, 5, 8), PAL.woodDark, [x, -1, -4])]);
  add([part(box(4.2, 0.18, 2.4, 0.05), PAL.woodLight, [-7.2, 1.3, -4])]);
  add(houseParts('#e7c98f', '#b98a3e'), [-7.4, 1.4, -4], 1.5);
  // reeds and rocks along both sides, all the way down
  const reeds = [], stones = [];
  for (let i = 0; i < 64; i++) { const s = i % 2 ? 1 : -1, x = s * (9.6 + ((i * 7) % 10) * 0.42), z = -5 + (i % 5) * 0.7, h = 3.4 + (i % 4) * 0.8; reeds.push(part(cyl(0.05, 0.07, h + 9, 6), i % 3 ? '#7ea64a' : '#9ab85a', [x, h / 2 - 4.5, z], [0, 0, Math.sin(i) * 0.05]), part(cyl(0.13, 0.13, 0.75, 8), PAL.woodDark, [x + Math.sin(i) * 0.05 * -h * 0.8, h - 0.2, z])); }
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, y = -5 - i * 1.32; stones.push(part(rockGeo(1.5 + (i % 4) * 0.4, i + 1, 0.8, 1), ['#4f8f95', '#5fa09a', '#417c8c'][i % 3], [s * (11.4 + (i % 3) * 0.7), y, -3.5 + (i % 4) * 0.5])); if (i % 3 === 0) for (let k = 0; k < 3; k++) stones.push(part(cone(0.16, 2.2 + k * 0.5, 5), k % 2 ? '#4fae7a' : '#6cc07c', [s * (9.9 - k * 0.45), y + 1.2, -3.2], [0, 0, s * (0.15 + k * 0.12)])); }
  add(reeds); add(stones);
  const floorParts = [part(ball(1, 26), '#d9c08a', [0, FLOOR - 1.1, -2], [0, 0, 0], [22, 2.0, 5])];
  for (let i = 0; i < 14; i++) floorParts.push(part(cone(0.18, 1.5 + (i % 3) * 0.7, 5), i % 2 ? '#4fae7a' : '#7ac684', [-9.5 + i * 1.45, FLOOR + 1.3, -3.2], [0, 0, Math.sin(i) * 0.25]), part(ball(0.2, 8), ['#fff3df', '#f0b9a0', '#cfe3e6'][i % 3], [-9 + i * 1.4, FLOOR + 0.75, 0.4], [0, 0, 0], [1, 0.6, 1]));
  add(floorParts);

  // ------------------------------------------------------------- boat, fisher, line
  const boat = new THREE.Group(), hullM = model(boatParts('#2f8f9a', '#ffd35a'));
  hullM.rotation.y = Math.PI / 2; boat.add(hullM); boat.scale.setScalar(1.35);
  const lynx = buildLynx(), L = lynx.userData; lynx.scale.setScalar(1.15); lynx.position.set(-0.35, 0.3, 0.05); lynx.rotation.y = 0.55; boat.add(lynx);
  const straw = model([part(cyl(0.42, 0.44, 0.05, 20), PAL.thatch, [0, 0.2, 0]), part(cone(0.27, 0.28, 18), PAL.thatch, [0, 0.35, 0])]); L.head.add(straw);
  const rod = model([part(cyl(0.02, 0.045, 2.3, 7), PAL.woodDark, [0, 1.15, 0])]); rod.position.set(0.0, 0.75, 0.25); rod.rotation.z = -0.85; boat.add(rod);
  const basket = model([part(cyl(0.36, 0.27, 0.42, 14), '#d39a5b', [0, 0.21, 0]), part(new THREE.TorusGeometry(0.36, 0.045, 7, 18), PAL.wood, [0, 0.42, 0], [Math.PI / 2, 0, 0])]); basket.position.set(-1.05, 0.3, 0); boat.add(basket);
  boat.position.set(-1.9, 0.05, 0); scene.add(boat);
  const bird = has('bird') ? new THREE.Group() : null;
  if (bird) { bird.add(model(birdParts())); bird.scale.setScalar(1.1); scene.add(bird); }
  const cord = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.045), new THREE.MeshBasicMaterial({ color: '#fffdf0' })); scene.add(cord);
  const hook = new THREE.Group();
  hook.add(model([part(ball(0.24, 16), PAL.red, [0, 0.42, 0]), part(ball(0.2, 14), '#ffffff', [0, 0.53, 0], [0, 0, 0], [1, 0.8, 1]), part(new THREE.TorusGeometry(0.27, 0.06, 9, 20, Math.PI * 1.25), '#dfe8ee', [0, -0.12, 0], [0, 0, Math.PI * 0.95]), part(cyl(0.055, 0.055, 0.35, 8), '#dfe8ee', [0.26, 0.05, 0])]));
  hook.scale.setScalar(1.25); scene.add(hook);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 })); hook.add(halo);

  // ------------------------------------------------------------- fish pool
  const geo = {}, once = (k, f) => (geo[k] ||= mergeGeometries(f().flat(Infinity)));
  const matShare = model([part(ball(0.1, 6), '#fff')]).material;
  const mesh = (k, f) => new THREE.Mesh(once(k, f), matShare);
  const tags = Array.from({ length: 10 }, (_, n) => new THREE.SpriteMaterial({ depthTest: false, map: canvasTexture(128, 128, (x) => { x.fillStyle = '#fffdf5'; x.strokeStyle = '#40301f'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 55, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = '#40301f'; x.font = '800 88px Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 64, 69); }) }));
  const swim = []; // everything in the water: {g, type, n, x, y, v, r}
  function spawn(type, y, n = 0) {
    const g = new THREE.Group(), k = n ? kindOf(n) : KIND[int(0, 3)];
    const s = type === 'fish' ? (n ? 0.86 + n * 0.055 : k.s) : type === 'cat' ? 1.05 : 0.95;
    const m = type === 'fish' ? mesh(k.id, () => fishParts(k)) : type === 'cat' ? mesh('cat', catfishParts) : mesh('boot', bootParts);
    m.scale.setScalar(s); g.add(m);
    if (type === 'fish' && n) { const t = new THREE.Sprite(tags[n]); t.scale.setScalar(0.9); t.position.set(0, -0.05, 0.9); t.renderOrder = 5; g.add(t); }
    const dir = Math.random() < 0.5 ? 1 : -1, v = type === 'boot' ? 0 : type === 'cat' ? (hard ? 3.3 : 2.3) : 0.7 + Math.random() * (hard ? 1.7 : 1.0);
    const it = { g, m, type, n, k, s, x: (Math.random() * 2 - 1) * (half - 0.8), y, v: v * dir, r: type === 'cat' ? 0.85 : 0.35 + s * 0.42, ph: Math.random() * 6 };
    scene.add(g); swim.push(it); return it;
  }
  const drop = (it) => { scene.remove(it.g); const i = swim.indexOf(it); if (i >= 0) swim.splice(i, 1); };

  // ------------------------------------------------------------- particles
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const bits = [], bitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9 }), 280);
  bitMesh.frustumCulled = false; bitMesh.count = 0; scene.add(bitMesh);
  function burst(x, y, colors, n = 14, p = 1, up = 0) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 278; i++) { const a = Math.random() * 6.28, q = p * (1 + Math.random() * 2.4); bits.push({ x, y, z: 0.8, vx: Math.cos(a) * q, vy: Math.sin(a) * q + up, g: up ? 9 : -1.4, life: 0.5 + Math.random() * 0.5, c: colors[i % colors.length], s: 0.6 + Math.random() * 1.1 }); } }
  const BUB = ['#ffffff', '#d6fbfb', '#a9ecec'], PARTY = ['#ffffff', '#ffcf4a', '#ff8f7a', '#8bdc6b'];

  // ------------------------------------------------------------- hud
  const hud = document.createElement('div');
  hud.className = 'od-hud df-hud';
  hud.innerHTML = `<div class="sf-top"><div class="od-hearts"></div><div class="sf-chip sf-coins"><i class="sf-coin"></i><span>0</span></div><div class="sf-chip df-casts"></div></div>
    <div class="df-goal" hidden><small>Улови точно</small><b></b><div class="df-sum"></div><div class="df-bar"><i></i></div></div>
    <button type="button" class="sf-pause" aria-label="Пауза"><svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>
    <div class="od-toast" role="status" hidden></div><div class="od-pops" aria-hidden="true"></div><div class="od-hurt"></div>
    <div class="sf-hold" hidden><button type="button" aria-label="Продолжи"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></button></div>`;
  container.appendChild(hud);
  const $ = (s) => hud.querySelector(s), goalEl = $('.df-goal'), heartsEl = $('.od-hearts'), toastEl = $('.od-toast'), popsEl = $('.od-pops');
  let toastT = 0;
  const toast = (text, s = 2.4) => { toastEl.textContent = text; toastEl.hidden = false; toastEl.classList.remove('in'); void toastEl.offsetWidth; toastEl.classList.add('in'); toastT = s; };
  const told = new Set(saved.told || []), tell = (k, text) => { if (!told.has(k)) { told.add(k); toast(text, 3.4); } };
  const again = (e, c, ms = 600) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); clearTimeout(e['_' + c]); e['_' + c] = setTimeout(() => e.classList.remove(c), ms); };
  function pop(text, x, y, cls = '') { V.set(x, y, 0.5).project(camera); const e = document.createElement('span'), w = container.clientWidth, h = container.clientHeight; e.textContent = text; e.className = cls; e.style.left = `${clamp((V.x + 1) / 2 * w, 80, w - 80)}px`; e.style.top = `${clamp((1 - V.y) / 2 * h, 150, h - 60)}px`; popsEl.append(e); e.addEventListener('animationend', () => e.remove()); }
  const showHearts = () => { heartsEl.innerHTML = Array.from({ length: HEARTS }, (_, i) => `<span class="${i < hearts ? 'on' : ''}">${HEART}</span>`).join(''); heartsEl.setAttribute('aria-label', `${hearts} од ${HEARTS} срца`); };
  const showCasts = () => { $('.df-casts').innerHTML = Array.from({ length: CASTS }, (_, i) => `<svg class="${i >= cast ? 'on' : ''}" viewBox="0 0 15 19"><path d="M10 2v10a4 4 0 0 1-8 0"/></svg>`).join(''); $('.df-casts').setAttribute('aria-label', `Уште ${CASTS - cast} фрлања`); };
  const pay = (n) => { coins += n; $('.sf-coins span').textContent = coins; again($('.sf-coins'), 'bump', 350); };

  // ------------------------------------------------------------- state
  // wait, toss, down, up, party, over, done
  let mode = 'wait', modeT = 0, t = 0, dead = false, paused = false, half = 7, view = 13;
  let cast = 0, hearts = HEARTS, coins = 0, nets = 0, over = 0, hurts = 0, best = 0, hx = 0, hy = 1, aim = 0, keyDir = 0, safe = 0, shake = 0, nextRow = 0, camY = 2.2, speed = 0;
  let goal = null, bag = [], bank = [], flying = [], birdJob = null, birdUsed = false, chest = null, bumps = 0;
  const sum = () => bag.reduce((s, f) => s + f.n, 0);

  function newGoal() {
    const lvl = cast + nets * 0.35;
    if (hard) { const a = int(2, 4), b = int(3, 6); goal = Math.random() < 0.5 ? { n: a * b, text: `${a} × ${b}` } : ((n) => ({ n, text: String(n) }))(int(11, 20)); }
    else { const n = int(4 + Math.min(3, Math.floor(lvl)), Math.min(12, 6 + Math.floor(lvl * 1.2))); goal = { n, text: String(n) }; }
    goalEl.hidden = false; goalEl.querySelector('b').textContent = goal.text; again(goalEl, 'new', 400); paint();
  }
  function paint() { const s = sum(); goalEl.querySelector('.df-sum').textContent = bag.length > 1 ? `${bag.map((f) => f.n).join(' + ')} = ${s}` : bag.length ? String(s) : ''; goalEl.querySelector('.df-bar i').style.width = `${clamp(s / goal.n, 0, 1) * 100}%`; }
  const clearWater = () => { while (swim.length) drop(swim[0]); bag.forEach((f) => scene.remove(f.g)); bag = []; };

  function toss() {
    mode = 'toss'; modeT = 0; clearWater(); hearts = HEARTS; showHearts(); showCasts(); goalEl.hidden = true;
    hx = aim = 0; birdUsed = false; safe = 0; bumps = hard ? 1 : 2; // a few bumps are forgiven on the way down
   
    if (chest) { scene.remove(chest); chest = null; }
    const D = DEPTHS[cast];
    chest = model(chestParts()); chest.position.set((Math.random() - 0.5) * 6, -D - 0.6, 0); scene.add(chest);
    // the way down gets busier with depth
    for (let y = -12; y > -D + 3; y -= lerp(3.4, 2.1, clamp(-y / 55, 0, 1)) * (hard ? 0.85 : 1)) spawn(Math.random() < 0.16 ? 'cat' : Math.random() < 0.16 ? 'boot' : 'fish', y);
    sound.playHop(); L.armR.rotation.x = -2.4;
  }
  function turnUp(why) {
    mode = 'up'; modeT = 0; safe = 1; shake = 0.5; bag = [];
    while (swim.length) drop(swim[0]);
    nextRow = hy + 4; for (let i = 0; i < 5; i++) row();
    newGoal();
    if (why === 'chest') { pay(10); pop('Ризница! +10', hx, hy + 1.5, 'big'); burst(hx, hy, PARTY, 40, 1.7); sound.playPerfect(); scene.remove(chest); chest = null; }
    else { pop('Нагоре!', hx, hy + 1.5, 'big'); burst(hx, hy, BUB, 18, 1.2); sound.playSnap(); }
    tell('sum', 'Собери риби со точен збир!');
  }
  /** A row of fish above the hook. Often one of them is exactly what the net still needs. */
  function row() {
    if (nextRow > -2.5) return;
    const top = 9, need = clamp((goal ? goal.n : 6) - sum(), 1, 99);
    const count = half > 5.5 ? 2 : Math.random() < 0.3 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const n = Math.random() < 0.4 && need <= top ? need : Math.random() < 0.6 ? int(1, Math.min(top, Math.max(2, need - 1))) : int(1, hard ? 9 : 6);
      const f = spawn('fish', nextRow + (Math.random() - 0.5) * 0.9, n);
      if (i) f.x = clamp(-swim.at(-2).x + (Math.random() - 0.5) * 2, -half + 1, half - 1);
      if (has('net')) f.x *= 0.72;
    }
    if (Math.random() < (hard ? 0.36 : 0.24)) spawn(Math.random() < 0.6 ? 'cat' : 'boot', nextRow + 1.35);
    nextRow += hard ? 2.7 : 2.9;
  }
  function loseHeart(text, x, y) {
    hearts--; hurts++; safe = 1.3; shake = 1.2; showHearts();
    heartsEl.querySelector('span:not(.on)')?.classList.add('lost'); again(heartsEl, 'shake', 700); again($('.od-hurt'), 'go', 900);
    pop(text, x, y, 'big hit'); sound.playThud();
    if (hearts <= 0) { bag.forEach(escape); bag = []; toast('Линијата се скина! Уловот е спасен.', 2.4); surface(); }
  }
  const escape = (f) => { flying.push({ g: f.g, x: f.g.position.x, y: f.g.position.y, vx: (Math.random() < 0.5 ? -1 : 1) * 9, vy: 1, life: 1.2 }); };
  function grab(it) {
    swim.splice(swim.indexOf(it), 1);
    const s = sum() + it.n;
    if (s > goal.n) { over++; escape(it); again(goalEl, 'no', 700); loseHeart(`${s} е премногу!`, hx, hy + 1.6); return; }
    bag.push(it); it.sx = it.g.position.x - hx; it.sy = it.g.position.y - hy; it.at = 0;
    it.g.children[1].scale.setScalar(0.8);
    paint(); burst(hx, hy, BUB, 9, 0.9); sound.playCombo(Math.min(7, bag.length + nets % 3));
    if (it.k && !met.has(it.k.id)) { met.add(it.k.id); toast(`Нова риба: ${it.k.name}!`, 2.2); }
    if (s === goal.n) {
      nets++; bank.push(...bag.map((f) => f.n)); pay(goal.n);
      pop('Точно!', hx, hy + 1.7, 'big'); again(goalEl, 'win', 500); burst(hx, hy, PARTY, 34, 1.7); sound.playPerfect();
      bag.forEach((f, i) => flying.push({ g: f.g, x: f.g.position.x, y: f.g.position.y, vx: (i - bag.length / 2) * 0.8, vy: 15, life: 1.4 }));
      bag = []; if (hy < -3) newGoal();
    } else pop(`${s}`, hx, hy + 1.3);
  }
  function surface() { mode = 'party'; modeT = 0; goalEl.hidden = true; clearWater(); party = bank.slice(-16).map((n, i) => ({ n, at: 1.0 + i * 0.22, done: false })); if (party.length) tell('slice', 'Влечи со прст и фаќај ги во воздух!'); else if (hearts > 0) toast(FACTS[(day + cast) % FACTS.length], 2); bank = []; }
  let party = [];
  function catchAir(p) { p.done = true; scene.remove(p.g); pay(p.n); best++; burst(p.x, p.y, PARTY, 14, 1.3, 1); pop(`+${p.n}`, p.x, p.y); sound.playCoin(); }

  // ------------------------------------------------------------- controls
  const ray = new THREE.Raycaster(), N = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), P = new THREE.Vector3();
  const at = (e) => { const r = canvas.getBoundingClientRect(); N.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(N, camera); return ray.ray.intersectPlane(plane, P); };
  let down = false;
  const point = (e) => { if (paused || !at(e)) return; if (e.type === 'pointerdown') down = true; if (mode === 'party') { if (down || e.pointerType === 'mouse') for (const p of party) if (p.g && !p.done && Math.hypot(p.x - P.x, p.y - P.y) < 1.15) catchAir(p); } else if (down || e.pointerType === 'mouse') { aim = clamp(P.x, -half, half); keyDir = 0; } };
  const lift = () => { down = false; };
  canvas.addEventListener('pointerdown', point); canvas.addEventListener('pointermove', point); canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  hud.addEventListener('click', (e) => { if (e.target.closest('button')) setPause(!paused); });
  const onKey = (e) => {
    if (mode === 'wait' || mode === 'done') return;
    if (e.type === 'keyup') { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keyDir = 0; return; }
    if (['p', 'P', 'п', 'П'].includes(e.key)) { setPause(!paused); return; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); keyDir = e.key === 'ArrowLeft' ? -1 : 1; }
    else if (e.key === ' ' && mode === 'party' && !paused) { e.preventDefault(); const p = party.filter((q) => q.g && !q.done).sort((a, b) => b.y - a.y)[0]; if (p) catchAir(p); }
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  const music = createMusic(), clock = new THREE.Clock();
  function setPause(v) { if (mode === 'wait' || mode === 'done') return; paused = v; $('.sf-hold').hidden = !v; if (v) { music.stop(); $('.sf-hold button').focus(); } else { music.start(); clock.getDelta(); } }
  const hidden = () => { if (document.hidden) setPause(true); };
  document.addEventListener('visibilitychange', hidden);
  const save = () => store({ ...load(), coins: oldCoins + coins, days: day, told: [...told], met: [...met] });
  function finish() {
    mode = 'done'; music.stop(); save();
    const [one, two, three] = hard ? [4, 7, 10] : [5, 9, 12], won = nets >= one, stars = !won ? 0 : nets >= three ? 3 : nets >= two ? 2 : 1, total = oldCoins + coins;
    const opened = HELP.filter((h) => h.at > oldCoins && h.at <= total), next = HELP.find((h) => h.at > total);
    onFinish({ won, score: coins, stars, summary: `Наполни ${nets} мрежи со точен збир и заработи ${coins} парички.`,
      detailsHTML: `<p><strong>${opened.length ? `Ново за рибарот: ${opened.map((h) => `${h.name}! ${h.what}.`).join(' ')}` : next ? `Уште ${next.at - total} парички до: ${next.name}` : 'Ги имаш сите помошници!'}</strong></p><p>Запознаени риби: ${met.size} од ${KIND.length}</p>` });
  }

  // ------------------------------------------------------------- each frame
  function step(dt) {
    t += dt; modeT += dt;
    if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true;
    safe = Math.max(0, safe - dt); shake = Math.max(0, shake - dt * 2.2);
    waterMat.uniforms.t.value = t;
    if (keyDir) aim = clamp(hx + keyDir * 2.4, -half, half);
    const tip = V.set(1.72, 2.25, 0.33).multiplyScalar(1.35).add(boat.position), tipX = tip.x, tipY = tip.y;
    if (mode === 'wait' || mode === 'party' || mode === 'over') { hx = lerp(hx, tipX, 0.1); hy = lerp(hy, tipY - 1.1, 0.12); }
    if (mode === 'toss') { const k = Math.min(1, modeT / 0.75); hx = lerp(tipX, 0, k); hy = lerp(tipY - 1, -0.8, k) + Math.sin(k * Math.PI) * 1.5; L.armR.rotation.x = -2.4 * (1 - k); aim = 0; if (k === 1) { mode = 'down'; modeT = 0; speed = 5; burst(0, 0, BUB, 26, 1.4, 4); sound.playSplash(); tell('down', 'Влечи лево и десно. Спушти се до дното!'); } }
    if (mode === 'down' || mode === 'up') {
      hx += clamp((aim - hx) * 9, -13, 13) * dt; hx = clamp(hx, -half, half);
      if (mode === 'down') { speed = Math.min((hard ? 10 : 8) + cast * 0.4, speed + dt * 3); hy -= speed * dt; if (chest && Math.abs(hy - chest.position.y) < 1.4) turnUp('chest'); if (Math.random() < dt * 9) burst(hx, hy + 0.6, BUB, 1, 0.25); }
      else { hy += UP * (1 + Math.min(0.25, cast * 0.05)) * dt; while (nextRow < hy + view * 0.75 && nextRow <= -2.5) row(); if (hy > -0.6) { if (bag.length) { bag.forEach((f) => { bank.push(f.n); scene.remove(f.g); }); bag = []; } burst(hx, 0, BUB, 30, 1.6, 5); sound.playSplash(); surface(); } }
    }
    for (let i = swim.length - 1; i >= 0; i--) {
      const f = swim[i];
      if (!f) continue;
      f.x += f.v * dt; if (Math.abs(f.x) > half + 0.3) { f.x = Math.sign(f.x) * (half + 0.3); f.v = -Math.sign(f.x) * Math.abs(f.v); }
      const face = f.v >= 0 ? 0 : Math.PI;
      f.m.rotation.y += (face + Math.sin(t * 6 + f.ph) * 0.16 - f.m.rotation.y) * Math.min(1, dt * 9);
      if (f.type === 'boot') f.m.rotation.z = Math.sin(t * 1.4 + f.ph) * 0.4;
      f.g.position.set(f.x, f.y + Math.sin(t * 1.8 + f.ph) * 0.14, 0); f.g.visible = Math.abs(f.y - camY) < view * 0.8;
      if (mode !== 'down' && mode !== 'up') continue;
      if (f.y < hy - view * 0.7 && mode === 'up') { drop(f); continue; }
      const dx = Math.abs(f.x - hx), dy = Math.abs(f.g.position.y - hy);
      if (mode === 'down') { if (!safe && Math.hypot(dx, dy) < f.r + 0.38) { if (bumps > 0) { bumps--; safe = 0.9; shake = 0.8; speed *= 0.4; burst(hx, hy, BUB, 14, 1.2); pop('Внимавај!', hx, hy + 1.5, 'hit'); sound.playThud(); } else { turnUp('fish'); break; } } }
      else if (f.type === 'fish') { const ok = f.n <= goal.n - sum(); /* wanted fish are easy to touch, too heavy ones easy to miss */ if (dx < f.r + (ok ? 0.65 : 0.25) && dy < f.r + (ok ? 0.45 : 0.1)) { grab(f); if (mode !== 'up') break; } }
      else if (!safe && dx < f.r + 0.35 && dy < 0.85) { const cat = f.type === 'cat'; if (cat && bag.length) { const l = bag.pop(); escape(l); paint(); } else if (!cat) { escape(f); swim.splice(i, 1); } loseHeart(cat ? 'Сом!' : 'Чизма!', hx, hy + 1.6); if (mode !== 'up') break; }
    }
    bag.forEach((f, i) => { f.at = Math.min(1, f.at + dt * 5); const a = Math.PI * (1.15 + (bag.length > 1 ? (i / (bag.length - 1)) * 0.7 : 0.35)), r = 1.2 + (i % 2) * 0.65; f.g.position.set(hx + lerp(f.sx, Math.cos(a) * r, f.at), hy + lerp(f.sy, Math.sin(a) * r - 0.2, f.at), 0); f.m.rotation.z = lerp(f.m.rotation.z, Math.PI / 2 + Math.sin(t * 13 + i) * 0.2, 0.2); });
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.g.position.set(f.x, f.y, 0.4); f.g.rotation.z += dt * 5 * Math.sign(f.vx || 1); if (f.life <= 0) { scene.remove(f.g); flying.splice(i, 1); } }
    // the cormorant brings the fish that is missing, once per cast
    if (bird) {
      if (!birdJob && !birdUsed && mode === 'up' && bag.length && hy < -6) { const need = goal.n - sum(), f = swim.find((q) => q.type === 'fish' && q.n === need && q.y > hy + 1 && q.y < hy + view * 0.5); if (f) { birdJob = { f, x: hx > 0 ? -half - 3 : half + 3, y: hy + 5 }; birdUsed = true; pop('Корморан!', hx, hy + 3); } }
      if (birdJob) { const j = birdJob, live = swim.includes(j.f) && mode === 'up', tx = live ? j.f.x : j.x + 5, ty = live ? j.f.y : j.y + 8; const d = Math.hypot(tx - j.x, ty - j.y) || 1, k = Math.min(1, dt * 15 / d); bird.rotation.y = tx < j.x ? Math.PI : 0; j.x += (tx - j.x) * k; j.y += (ty - j.y) * k; if (live && d < 0.5) { j.f.y = lerp(j.f.y, hy, dt * 7); j.f.x = lerp(j.f.x, hx, dt * 7); } bird.position.set(j.x, j.y, 0.7); j.t = (j.t || 0) + dt; if ((!live && j.y > hy + 9) || j.t > 4 || mode !== 'up') birdJob = null; }
      else { bird.rotation.y = 0; bird.position.set(boat.position.x - 2.6, 0.45 + Math.sin(t * 1.8) * 0.08, 0.6); }
    }
    if (mode === 'party') {
      let live = false;
      party.forEach((p, i) => {
        if (p.done) return; live = true;
        if (modeT < p.at) return;
        if (!p.g) { const k = kindOf(p.n); p.g = new THREE.Group(); const m = mesh(k.id, () => fishParts(k)); m.scale.setScalar(k.s * 1.15); p.g.add(m); const s = new THREE.Sprite(tags[p.n]); s.scale.setScalar(1); s.position.z = 0.9; p.g.add(s); scene.add(p.g); p.x = ((i * 0.37) % 1 - 0.35) * half * 1.5; p.vx = -p.x * 0.35; p.vy = 9 + Math.random() * 1.8; p.y = -0.3; burst(p.x, 0, BUB, 10, 0.9, 3); }
        p.vy -= 9.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.g.position.set(p.x, p.y, 0.9); p.g.children[0].rotation.z = Math.atan2(p.vy, 3) * 0.9; p.g.children[0].rotation.y = p.vx < 0 ? Math.PI : 0;
        if (p.y < -0.6) { p.done = true; scene.remove(p.g); burst(p.x, 0, BUB, 8, 0.8, 3); }
      });
      if (!live && modeT > 1.5) { cast++; showCasts(); if (cast >= CASTS) { mode = 'over'; modeT = 0; } else toss(); }
    } else if (mode === 'over' && modeT > 0.8) finish();

    boat.position.y = 0.05 + Math.sin(t * 1.5) * 0.09; boat.rotation.z = Math.sin(t * 1.2) * 0.03;
    if (mode === 'party') lynx.position.y = 0.3 + Math.abs(Math.sin(t * 8)) * 0.15; else lynx.position.y = 0.3;
    clouds.forEach((c, i) => { c.position.x += dt * 0.12 * (i + 1); if (c.position.x > 16) c.position.x = -16; });
    if (chest) chest.rotation.z = Math.sin(t * 3) * 0.05;
    hook.position.set(hx, hy, 0); hook.rotation.z = clamp((aim - hx) * 0.12, -0.5, 0.5); hook.visible = !(safe > 0 && Math.sin(t * 34) > 0.4);
    halo.visible = mode === 'up'; halo.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
    const top = hy + 0.75, len = Math.hypot(tipX - hx, tipY - top); cord.position.set((tipX + hx) / 2, (tipY + top) / 2, 0); cord.scale.y = len; cord.rotation.z = -Math.atan2(tipX - hx, tipY - top);
    bitMesh.count = 0;
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; } b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const s = b.s * Math.min(1, b.life * 3); M.compose(V.set(b.x, b.y, b.z), Q.identity(), S.set(s, s, s)); bitMesh.setMatrixAt(bitMesh.count, M); bitMesh.setColorAt(bitMesh.count++, C.set(b.c)); }
    bitMesh.instanceMatrix.needsUpdate = true; if (bitMesh.instanceColor) bitMesh.instanceColor.needsUpdate = true;

    // the camera looks ahead: below the hook on the way down, above it on the way up
    const under = mode === 'down' || mode === 'up', want = under ? Math.min(mode === 'down' ? hy - view * 0.2 : hy + view * 0.25, 1.4) : (mode === 'wait' ? 0.6 : 2.4);
    camY = lerp(camY, want, 1 - Math.exp(-dt * (under ? 7 : 4.5)));
    camera.position.set(calm ? 0 : Math.sin(t * 40) * 0.1 * shake, camY + (calm ? 0 : Math.cos(t * 47) * 0.1 * shake), camera.userData.d); camera.lookAt(camera.position.x, camY, 0);
    scene.background.copy(SKY).lerp(camY < -40 ? DEEP : SHALLOW, camY < -8 ? 1 : 0);
    sunLight.intensity = lerp(2.1, 1.5, clamp(-camY / 60, 0, 1));
  }
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h;
    view = Math.max(12.5, Math.min(17, 9.4 / camera.aspect)); // units of water seen from top to bottom
    camera.userData.d = view / 2 / Math.tan(THREE.MathUtils.degToRad(17)); half = Math.min(7.6, view * camera.aspect / 2 - 0.7);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  let raf = 0;
  function frame() { if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), 0.05); if (!paused) step(dt); renderer.render(scene, camera); }
  showHearts(); showCasts(); step(0.016); camY = 0.6; frame();
  if (import.meta.env?.DEV) window.__lake = { step, swim, setPause, steer: (x) => { aim = clamp(x, -half, half); }, catchAll: () => party.filter((p) => p.g && !p.done).forEach(catchAir), get state() { return { mode, t, cast, hearts, coins, nets, over, hurts, hx, hy, half, goal, sum: goal ? sum() : 0, need: goal ? goal.n - sum() : 0, best, paused }; } };

  return {
    begin() { clock.getDelta(); music.start(); toss(); },
    fillStart(el) { el.innerHTML = `<span class="od-start-line">Спушти се длабоко, па улови точен збир!</span><span class="od-closet">${HELP.map((h) => `<span class="${oldCoins >= h.at ? '' : 'locked'}"><b>${h.name}${oldCoins >= h.at ? '' : `: уште ${h.at - oldCoins}`}</b></span>`).join('')}</span>`; },
    destroy() {
      if (mode !== 'wait' && mode !== 'done') save();
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); music.stop();
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', hidden);
      scene.traverse((o) => { o.geometry?.dispose?.(); }); tags.forEach((m) => { m.map.dispose(); m.dispose(); });
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); hud.remove();
    },
  };
}
