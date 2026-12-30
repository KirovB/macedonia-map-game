// Струмица: градина и тезга. Сади, полевај, бери и наполни ја гајбата на купувачот.
// One finger does everything: what a swipe does depends on the bed it crosses.
import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';
import { PAL, model, part, box, cyl, cone, ball, buildLynx, cloudMesh, roundTreeParts, softEnvironment } from '../world/kit.js';
import { tomatoParts, pepperParts, melonParts } from '../map/gameProps.js';
import { createMusic } from './ohrid/music.js';
import { shuffle } from './ohrid/questions.js';
import './ohrid/hud.css';
import './strumica/farm.css';

const SAVE = 'makedonija-karta-strumica-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } };
const store = (v) => { try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch { /* private mode */ } };
const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const { clamp, lerp } = THREE.MathUtils;

const LEAF = '<path d="M20 13l-9-4 6-2 3-5 3 5 6 2z" fill="#4f9a38"/>';
const VEG = {
  tomato: { one: 'домат', svg: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="14" fill="#e23b2e"/><ellipse cx="14" cy="18" rx="4" ry="3" fill="#ff9a86"/>${LEAF}</svg>`, parts: tomatoParts, scale: 1.25 },
  pepper: { one: 'пиперка', svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 17c0-8 11-7 12-3 1-4 12-5 12 3 0 11-6 20-12 20S8 28 8 17Z" fill="#f0a51e"/><path d="M20 13V4" stroke="#4f9a38" stroke-width="5" stroke-linecap="round"/><ellipse cx="13" cy="18" rx="2.5" ry="4" fill="#ffd98a"/></svg>', parts: () => pepperParts(), scale: 1.2 },
  melon: { one: 'лубеница', svg: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="22" rx="17" ry="14" fill="#2f7d3c"/><path d="M10 11q-5 11 0 22M20 8v28M30 11q5 11 0 22" stroke="#8fd06a" stroke-width="4" fill="none"/></svg>', parts: melonParts, scale: 1.05 },
};
const KINDS = Object.keys(VEG);
const HELP = [
  { id: 'scare', at: 60, name: 'Страшило', what: 'Плаши врани' },
  { id: 'bees', at: 160, name: 'Пчели', what: 'Растенијата растат побрзо' },
  { id: 'spray', at: 320, name: 'Прскалка', what: 'Сама полева' },
];
const FACTS = ['Лубеницата е речиси сета од вода!', 'Од печени пиперки се прави ајвар.', 'Доматот е плод: внатре има семки!', 'Пчелите им помагаат на растенијата да дадат плод.', 'Растенијата пијат вода со коренот.', 'Наутро е најдобро да се полева.', 'Струмица е позната по градините.', 'Црвената пиперка стои подолго на сонце од зелената.'];
const HEART = '<svg viewBox="0 0 20 20"><path d="M10 17.6C9.6 17.3 2.2 12.2 2.2 6.8a4.3 4.3 0 0 1 7.8-2.5 4.3 4.3 0 0 1 7.8 2.5c0 5.4-7.4 10.5-7.8 10.8Z"/></svg>';

/** An order small enough for the garden; the sum is how the buyer says it. */
function makeSum(hard, n) {
  const top = hard ? Math.min(15, 8 + n) : Math.min(10, 4 + n);
  let a, b, op, r;
  if (hard && n % 3 !== 2) { do { a = int(2, 5); b = int(2, 5); r = a * b; } while (r > top || r < 4); op = '×'; }
  else if (n % 3 === 2) { r = int(3, top - 1); b = int(1, hard ? 9 : 4); a = r + b; op = '−'; }
  else { r = int(3, top); a = int(1, r - 1); b = r - a; op = '+'; }
  const wrong = shuffle([r - 1, r + 1, r + 2, r - 2, op === '×' ? a + b : r + 3].filter((v, i, s) => v > 0 && v !== r && s.indexOf(v) === i)).slice(0, 2);
  const dots = (k, off = 0) => `<span>${Array.from({ length: k }, (_, i) => `<i class="${i >= k - off ? 'x' : ''}"></i>`).join('')}</span>`;
  return { text: `${a} ${op} ${b}`, r, picks: shuffle([r, ...wrong]), dots: op === '+' ? dots(a) + dots(b) : op === '−' ? dots(a, b) : Array.from({ length: a }, () => dots(b)).join('') };
}

export function createStrumicaFarmGame(container, { onFinish, ageGroup = '6-8' }) {
  const hard = ageGroup === '9-12';
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lite = Math.min(window.innerWidth, window.innerHeight) < 600;
  const saved = load();
  const oldCoins = Number(saved.coins) || 0, day = (Number(saved.days) || 0) + 1;
  const has = (id) => oldCoins >= HELP.find((h) => h.id === id).at;
  const BUYERS = 8, HEARTS = 3, PATIENCE = hard ? 48 : 60, GROW = has('bees') ? 3.2 : 4.6;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.style.touchAction = 'none';
  container.appendChild(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#83b453');
  scene.environment = softEnvironment(renderer);
  scene.environmentIntensity = 0.65;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  const sunLight = new THREE.DirectionalLight('#fff0d0', 2.4);
  sunLight.position.set(-6, 13, 6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(sunLight.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 35 });
  sunLight.shadow.normalBias = 0.04;
  scene.add(sunLight, new THREE.HemisphereLight('#eaf7ff', '#9fbf62', 0.8));

  // ------------------------------------------------------------- garden
  const tall = container.clientHeight > container.clientWidth;
  const COLS = tall ? 4 : 5, ROWS = tall ? 5 : 4, CELL = 1.3;
  const top = -(ROWS / 2) * CELL, sellZ = top - 1.5;
  const still = (parts, p = [0, 0, 0], s = 1) => { const m = model(parts); m.position.set(...p); m.scale.setScalar(s); scene.add(m); return m; };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: '#83b453', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const W = COLS * CELL, H = ROWS * CELL;
  still([part(box(W + 0.5, 0.16, H + 0.5, 0.08), '#c79a62', [0, 0.05, 0])]);
  const deco = [];
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, x = s * (W / 2 + 1.7 + ((i * 7) % 11) * 0.62), z = -6 + ((i * 5) % 13); deco.push([x, z]); }
  deco.forEach(([x, z], i) => still(roundTreeParts(), [x, 0, z], 0.95 + (i % 4) * 0.15));
  // fence rows and far fields
  const fence = [];
  for (const s of [-1, 1]) for (let i = 0; i <= ROWS; i++) { fence.push(part(box(0.12, 0.62, 0.12, 0.03), '#fff3d8', [s * (W / 2 + 0.62), 0.3, top + i * CELL])); if (i < ROWS) fence.push(part(box(0.07, 0.11, CELL, 0.02), '#fff3d8', [s * (W / 2 + 0.62), 0.42, top + (i + 0.5) * CELL])); }
  still(fence);
  const soil = new THREE.Color('#84512f'), wet = new THREE.Color('#55311c'), glow = new THREE.Color('#ffd35a');
  const beds = [];
  const bedGeo = box(CELL * 0.92, 0.26, CELL * 0.92, 0.1);
  const furrow = () => [-0.34, 0, 0.34].map((x) => part(ball(0.13, 10), '#ffffff', [x, 0.25, 0], [0, 0, 0], [1, 0.8, 3.7]));
  const sproutParts = () => [part(cone(0.09, 0.38, 6), '#7cc043', [-0.09, 0.44, 0], [0, 0, 0.5]), part(cone(0.09, 0.38, 6), '#93d455', [0.09, 0.44, 0], [0, 0, -0.5])];
  const bushParts = () => Array.from({ length: 7 }, (_, i) => part(ball(0.23, 9), i % 2 ? '#5fae3c' : '#4c9634', [Math.cos(i * 0.9) * 0.34, 0.38, Math.sin(i * 0.9) * 0.34], [0, i, 0.3], [1.25, 0.42, 0.75]));
  const dropGeo = new THREE.SphereGeometry(0.17, 14, 10);
  { const p = dropGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const k = p.getY(i) / 0.17; p.setXYZ(i, p.getX(i) * (1 - k * 0.55), p.getY(i) * 1.75, p.getZ(i) * (1 - k * 0.55)); } dropGeo.computeVertexNormals(); }
  const dropMat = new THREE.MeshStandardMaterial({ color: '#3aa9e6', roughness: 0.15, emissive: '#1d7fc0', emissiveIntensity: 0.35 });
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const g = new THREE.Group();
    g.position.set((c - (COLS - 1) / 2) * CELL, 0.08, (r - (ROWS - 1) / 2) * CELL);
    const mat = new THREE.MeshStandardMaterial({ color: soil, roughness: 1 });
    const base = new THREE.Mesh(bedGeo, mat);
    base.position.y = 0.12; base.receiveShadow = true;
    const rows = model(furrow(), mat); rows.castShadow = false;
    const sprout = model(sproutParts()), bush = model(bushParts());
    const drop = new THREE.Mesh(dropGeo, dropMat);
    const veg = Object.fromEntries(KINDS.map((k) => { const m = model(VEG[k].parts()); m.position.y = k === 'pepper' ? 0.5 : 0.3; m.visible = false; g.add(m); return [k, m]; }));
    sprout.visible = bush.visible = drop.visible = false;
    g.add(base, rows, sprout, bush, drop);
    scene.add(g);
    beds.push({ r, c, g, mat, sprout, bush, drop, veg, stage: 0, kind: null, age: 0, wob: 0, crow: null, x: g.position.x, z: g.position.z });
  }

  // ------------------------------------------------------------- stall, farmer, buyers
  const stall = [part(box(3.5, 0.72, 0.75, 0.07), '#c98f52', [0, 0.36, sellZ]), part(box(3.7, 0.12, 0.92, 0.05), '#f6dfb0', [0, 0.77, sellZ])];
  for (const x of [-1.72, 1.72]) stall.push(part(cyl(0.06, 0.06, 1.95, 8), PAL.wood, [x, 0.98, sellZ - 1.75]));
  for (let i = 0; i < 9; i++) stall.push(part(box(0.412, 0.09, 1.0, 0.03), i % 2 ? '#fff8e8' : '#e2503a', [-1.65 + i * 0.412, 2.1, sellZ - 1.75], [0.45, 0, 0]));
  still(stall);
  const crate = still([part(box(1.5, 0.06, 0.66, 0.02), PAL.wood, [0, 0.03, 0]), ...[-0.33, 0.33].map((z) => part(box(1.54, 0.2, 0.05, 0.02), '#d9a262', [0, 0.13, z])), ...[-0.75, 0.75].map((x) => part(box(0.05, 0.2, 0.66, 0.02), '#d9a262', [x, 0.13, 0]))], [0, 0.83, sellZ]);
  const lynx = buildLynx(), L = lynx.userData;
  lynx.scale.setScalar(1.25);
  const lynxHome = [-W / 2 + 0.15, 0, top - 0.75];
  lynx.position.set(...lynxHome);
  lynx.rotation.y = 0.35;
  const hat = model([part(cyl(0.44, 0.46, 0.05, 20), '#f0cf78', [0, 0, 0]), part(cyl(0.2, 0.25, 0.2, 16), '#f0cf78', [0, 0.11, 0]), part(cyl(0.255, 0.258, 0.06, 16), PAL.red, [0, 0.05, 0])]);
  scene.add(lynx);
  { lynx.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(L.head); hat.position.set(lynx.position.x, b.max.y - 0.14, lynx.position.z); hat.scale.setScalar(0.95); L.head.attach(hat); }
  const COATS = ['#2f7fd0', '#d9486b', '#3a9a8a', '#e08a2a', '#8054c2', '#c8473a', '#4c8a3a', '#d05fa0'];
  function buildBuyer(i) {
    const skin = ['#f3c9a0', '#e2ab7d', '#f7d6b5'][i % 3], coat = COATS[i % 8], hair = ['#5a3a22', '#e9e4da', '#2f2620', '#a8642a'][i % 4];
    const p = [part(cyl(0.23, 0.42, 0.95, 16), coat, [0, 0.55, 0]), part(ball(0.33, 18), skin, [0, 1.28, 0]), part(ball(0.055, 8), '#2b221b', [-0.12, 1.31, 0.29]), part(ball(0.055, 8), '#2b221b', [0.12, 1.31, 0.29]), part(ball(0.06, 8), '#eb9a83', [0, 1.23, 0.33])];
    for (const s of [-1, 1]) p.push(part(cyl(0.08, 0.09, 0.5, 8), coat, [s * 0.34, 0.75, 0.12], [-0.5, 0, s * 0.5]), part(ball(0.095, 8), skin, [s * 0.43, 0.56, 0.24]));
    if (i % 2) p.push(part(ball(0.37, 18), COATS[(i + 3) % 8], [0, 1.35, -0.07], [0, 0, 0], [1, 0.95, 0.9]), part(cone(0.12, 0.2, 6), COATS[(i + 3) % 8], [0, 0.98, 0.18], [Math.PI, 0, 0]));
    else p.push(part(ball(0.35, 16), hair, [0, 1.38, -0.06], [0, 0, 0], [1, 0.8, 0.95]), part(cyl(0.3, 0.33, 0.15, 16), COATS[(i + 4) % 8], [0, 1.6, -0.03]));
    const g = new THREE.Group(); g.add(model(p)); g.scale.setScalar(1.08); return g;
  }
  const buyers = Array.from({ length: BUYERS }, (_, i) => { const g = buildBuyer(i + day); scene.add(g); return { g, x: 6, tx: 0, gone: 0 }; });
  const LINE = [0, 1.5, 2.35, 3.2];

  // helpers earned with coins
  if (has('scare')) still([part(cyl(0.05, 0.05, 1.5, 7), PAL.wood, [0, 0.75, 0]), part(cyl(0.05, 0.05, 1.1, 7), PAL.wood, [0, 1.05, 0], [0, 0, Math.PI / 2]), part(cyl(0.17, 0.3, 0.6, 12), '#2f7fd0', [0, 0.9, 0]), part(ball(0.22, 12), '#f0d9a0', [0, 1.42, 0]), part(cyl(0.34, 0.34, 0.05, 16), '#8a5a32', [0, 1.56, 0]), part(cone(0.2, 0.3, 14), '#8a5a32', [0, 1.72, 0])], [W / 2 + 0.05, 0, top - 0.75]);
  const bees = has('bees') ? Array.from({ length: 4 }, () => { const m = model([part(ball(0.09, 10), '#ffc93c', [0, 0, 0], [0, 0, 0], [1, 0.85, 1.35]), part(cyl(0.085, 0.085, 0.045, 10), '#40301f', [0, 0, 0], [Math.PI / 2, 0, 0]), part(ball(0.07, 8), '#ffffff', [0, 0.1, 0], [0, 0, 0], [1.7, 0.3, 0.8])]); scene.add(m); return m; }) : [];
  if (has('spray')) still([part(cyl(0.05, 0.07, 0.62, 8), '#5b7f95', [0, 0.31, 0]), part(cyl(0.05, 0.05, 0.42, 8), '#e2503a', [0, 0.64, 0], [0, 0, Math.PI / 2])], [-W / 2 - 0.3, 0, H / 2 + 0.25]);

  // crows
  const crowParts = () => [part(ball(0.24, 12), '#3a3a4a', [0, 0.25, 0], [0.2, 0, 0], [0.85, 0.85, 1.3]), part(ball(0.17, 12), '#3a3a4a', [0, 0.52, 0.2]), part(cone(0.07, 0.24, 7), '#f0a51e', [0, 0.5, 0.42], [Math.PI / 2, 0, 0]), part(ball(0.045, 7), '#ffffff', [-0.09, 0.57, 0.33]), part(ball(0.045, 7), '#ffffff', [0.09, 0.57, 0.33]), part(box(0.2, 0.04, 0.34, 0.01), '#2c2c3a', [0, 0.24, -0.38])];
  const crows = [0, 1].map(() => { const g = new THREE.Group(); g.add(model(crowParts())); const wings = [-1, 1].map((s) => { const w = model([part(box(0.5, 0.04, 0.27, 0.02), '#2c2c3a', [s * 0.25, 0, 0])]); w.position.set(s * 0.13, 0.33, 0); g.add(w); return w; }); g.visible = false; g.scale.setScalar(1.2); scene.add(g); return { g, wings, state: 'off', bed: null, t: 0, from: new THREE.Vector3() }; });

  const rainCloud = cloudMesh(1); rainCloud.visible = false; rainCloud.scale.setScalar(1.5); scene.add(rainCloud);

  // ------------------------------------------------------------- particles and flying vegetables
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const bits = [], bitMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 260);
  bitMesh.frustumCulled = false; bitMesh.count = 0; scene.add(bitMesh);
  function burst(x, y, z, colors, n = 12, p = 1) { if (calm) n = Math.ceil(n / 3); for (let i = 0; i < n && bits.length < 258; i++) { const a = Math.random() * 6.28; bits.push({ x, y, z, vx: Math.cos(a) * p * (0.5 + Math.random()), vy: (1.5 + Math.random() * 2) * p, vz: Math.sin(a) * p * (0.5 + Math.random()), life: 0.45 + Math.random() * 0.4, c: colors[i % colors.length], s: 0.7 + Math.random() * 0.8 }); } }
  const flying = [], inCrate = [];

  // ------------------------------------------------------------- hud
  const hud = document.createElement('div');
  hud.className = 'od-hud sf-hud';
  hud.innerHTML = `<div class="sf-top"><div class="od-hearts"></div><div class="sf-chip sf-coins"><i class="sf-coin"></i><span>0</span></div></div>
    <div class="sf-order" hidden></div>
    <div class="sf-seeds" role="group" aria-label="Семе">${KINDS.map((k, i) => `<button type="button" data-k="${k}" aria-label="Семе: ${VEG[k].one}" aria-keyshortcuts="${i + 1}">${VEG[k].svg}<b></b></button>`).join('')}</div>
    <button type="button" class="sf-pause" aria-label="Пауза"><svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg></button>
    <div class="od-toast" role="status" hidden></div><div class="od-pops" aria-hidden="true"></div><div class="od-hurt"></div>
    <div class="sf-hold" hidden><button type="button" aria-label="Продолжи"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></button></div>`;
  container.appendChild(hud);
  const $ = (s) => hud.querySelector(s);
  const orderEl = $('.sf-order'), heartsEl = $('.od-hearts'), toastEl = $('.od-toast'), popsEl = $('.od-pops');
  let toastT = 0;
  const toast = (text, s = 2.6) => { toastEl.textContent = text; toastEl.hidden = false; toastEl.classList.remove('in'); void toastEl.offsetWidth; toastEl.classList.add('in'); toastT = s; };
  const told = new Set(saved.told || []);
  const tell = (k, text) => { if (!told.has(k)) { told.add(k); toast(text, 4); } };
  function pop(text, x, y, z, cls = '') { V.set(x, y, z).project(camera); const e = document.createElement('span'); e.textContent = text; e.className = cls; e.style.left = `${clamp((V.x + 1) / 2 * container.clientWidth, 60, container.clientWidth - 60)}px`; e.style.top = `${clamp((1 - V.y) / 2 * container.clientHeight, 40, container.clientHeight - 60)}px`; popsEl.append(e); e.addEventListener('animationend', () => e.remove()); }
  const showHearts = () => { heartsEl.innerHTML = Array.from({ length: HEARTS }, (_, i) => `<span class="${i < hearts ? 'on' : ''}">${HEART}</span>`).join(''); heartsEl.setAttribute('aria-label', `${hearts} од ${HEARTS} срца`); };
  const bump = (e) => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };

  // ------------------------------------------------------------- state
  let mode = 'wait', t = 0, dead = false, paused = false, seed = 'tomato', hearts = HEARTS, coins = 0, served = 0, lost = 0, wrongs = 0, picked = 0;
  let turn = -1, order = null, patience = 0, gap = 0, cheer = 0, crowT = hard ? 14 : 20, rain = 0, rainAt = int(45, 70), sprayT = 3, endT = 0, cursor = -1;
  const stock = { tomato: 0, pepper: 0, melon: 0 };

  function setSeed(k) { seed = k; paintSeeds(); }
  function paintSeeds() { hud.querySelectorAll('[data-k]').forEach((b) => { const k = b.dataset.k; b.classList.toggle('on', k === seed); b.setAttribute('aria-pressed', String(k === seed)); b.querySelector('b').textContent = stock[k] || ''; b.classList.toggle('want', Boolean(order) && k !== seed && k === wanted()?.kind); }); }
  /** The first thing on the list that the garden is not yet growing enough of. */
  const wanted = () => order?.items.find((i) => i.sum.r - i.got > beds.filter((b) => b.kind === i.kind).length);
  function paintOrder() {
    const q = order.items.find((i) => !i.known);
    orderEl.innerHTML = order.items.filter((i) => i.known).map((i) => `<div class="sf-row" aria-label="${VEG[i.kind].one}: ${i.got} од ${i.sum.r}">${Array.from({ length: i.sum.r }, (_, n) => VEG[i.kind].svg.replace('<svg', `<svg class="${n < i.got ? 'on' : ''}"`)).join('')}</div>`).join('')
      + (q ? `<div class="sf-ask">${VEG[q.kind].svg}<span>${q.sum.text} = ?</span></div>${q.wrong ? `<div class="sf-dots">${q.sum.dots}</div>` : ''}<div class="sf-picks">${q.sum.picks.map((v) => `<button type="button" data-v="${v}" ${q.wrong?.includes(v) ? 'disabled' : ''}>${v}</button>`).join('')}</div>` : '')
      + '<div class="sf-time"><i></i></div>';
    orderEl.hidden = false;
  }
  function nextBuyer() {
    turn++;
    if (turn >= BUYERS) { endT = 1.2; mode = 'closing'; return; }
    const kinds = shuffle(day === 1 && turn < 3 ? KINDS.slice(0, 2) : KINDS);
    const two = turn >= 4 && turn % 2 === 0;
    order = { items: (turn === 0 ? ['tomato'] : kinds.slice(0, two ? 2 : 1)).map((kind, i) => ({ kind, got: 0, known: false, sum: makeSum(hard, two ? Math.max(0, turn - 4) + i : turn) })) };
    if (two && !hard) while (order.items[0].sum.r + order.items[1].sum.r > 12) order.items[1].sum = makeSum(hard, 0);
    patience = order.full = PATIENCE + (two ? 15 : 0) + (turn === 0 ? 25 : 0);
    sound.playHop();
    paintOrder(); paintSeeds();
    if (turn === 0) tell('pick', 'Колку сака купувачот? Допри го бројот!');
  }
  function answer(v) {
    const q = order?.items.find((i) => !i.known);
    if (!q || q.wrong?.includes(v)) return;
    if (v === q.sum.r) {
      q.known = true; sound.playPerfect(); cheer = 1;
      pop('Точно!', 0, 2.2, sellZ, 'big');
      if (!order.items.some((i) => !i.known && i !== q)) setSeed(order.items[0].kind);
      tell('swipe', 'Влечи со прст преку градината!');
      if (stock[q.kind]) { const n = Math.min(stock[q.kind], q.sum.r); stock[q.kind] -= n; for (let i = 0; i < n; i++) land(q); }
    } else { (q.wrong ||= []).push(v); wrongs++; sound.playGentleOops(); }
    if (order) paintOrder();
    paintSeeds(); check();
  }
  function land(i) { i.got++; const m = model(VEG[i.kind].parts()); const n = inCrate.length; m.scale.setScalar(0.5); m.position.set(-0.58 + (n % 5) * 0.29, 0.1 + Math.floor(n / 10) * 0.2, n % 10 < 5 ? -0.14 : 0.14); crate.add(m); inCrate.push(m); }
  function check() {
    if (!order || order.done || order.items.some((i) => !i.known || i.got < i.sum.r)) return;
    order.done = true; served++;
    const fast = patience / order.full, pay = order.items.reduce((s, i) => s + i.sum.r, 0) + (fast > 0.5 ? 5 : fast > 0.25 ? 2 : 0);
    coins += pay; $('.sf-coins span').textContent = coins; bump($('.sf-coins'));
    pop(`+${pay}`, 0, 2.3, sellZ, 'big');
    burst(0, 1.6, sellZ, ['#ffcf4a', '#ffffff', '#ff8f7a', '#8bdc6b'], 34, 1.7);
    sound.playSuccess(); cheer = 1.6;
    toast(FACTS[(day * 3 + turn) % FACTS.length], 3.6);
    leave();
  }
  function leave() { const b = buyers[turn]; b.gone = order.done ? 1 : 2; order = null; orderEl.hidden = true; gap = 1.1; paintSeeds(); }
  function miss() {
    hearts--; lost++; showHearts();
    const l = heartsEl.querySelector('span:not(.on)'); l?.classList.add('lost'); heartsEl.classList.add('shake');
    const e = $('.od-hurt'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
    pop('Предоцна!', 0, 2.2, sellZ, 'big hit'); sound.playThud();
    inCrate.length && order.items.forEach((i) => { stock[i.kind] += i.got; });
    leave();
    if (hearts <= 0) { mode = 'closing'; endT = 1.4; }
  }

  // ------------------------------------------------------------- one swipe does all the work
  function touch(b) {
    if (mode !== 'play' || paused) return;
    b.wob = 1;
    if (b.crow) { shoo(b.crow); return; }
    if (b.stage === 0) {
      b.stage = 1; b.kind = seed; b.age = 0; sound.playSnap(); burst(b.x, 0.45, b.z, ['#8a5733', '#b98254'], 7, 0.8);
      tell('water', 'Жедни се! Помини уште еднаш и полеј.');
    } else if (b.stage === 1) water(b);
    else if (b.stage === 3) {
      const m = model(VEG[b.kind].parts()); m.scale.setScalar(VEG[b.kind].scale); m.position.set(b.x, 0.4, b.z); scene.add(m);
      flying.push({ m, kind: b.kind, t: 0, x: b.x, z: b.z });
      b.stage = 0; b.kind = null; picked++; sound.playCoin(); burst(b.x, 0.6, b.z, ['#8bdc6b', '#5fae3c', '#ffe27a'], 10, 1.1);
    }
    paintSeeds();
  }
  function water(b) { b.stage = 2; b.age = 0; sound.playSplash(); burst(b.x, 0.9, b.z, ['#6fc8f2', '#c9efff'], 10, 0.8); }
  function shoo(c) { c.state = 'away'; c.t = 0; c.from.copy(c.g.position); c.bed.crow = null; c.bed = null; sound.playHop(); coins++; $('.sf-coins span').textContent = coins; bump($('.sf-coins')); pop('Бегај! +1', c.from.x, 1.4, c.from.z); }
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4), hitP = new THREE.Vector3(), N = new THREE.Vector2();
  function bedAt(e) { const r = canvas.getBoundingClientRect(); N.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(N, camera); if (!ray.ray.intersectPlane(plane, hitP)) return null; return beds.find((b) => Math.abs(b.x - hitP.x) < CELL / 2 && Math.abs(b.z - hitP.z) < CELL / 2) || null; }
  let down = false, last = null;
  const press = (e) => { down = true; last = null; canvas.setPointerCapture?.(e.pointerId); move(e); };
  const move = (e) => { if (!down) return; for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) { const b = bedAt(ev); if (b && b !== last) touch(b); last = b; } };
  const release = () => { down = false; };
  canvas.addEventListener('pointerdown', press); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  hud.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { setSeed(b.dataset.k); sound.playClick(); } else if (b.dataset.v) answer(Number(b.dataset.v)); else setPause(!paused); });
  const onKey = (e) => {
    if (mode !== 'play') return;
    const k = e.key;
    if (k === 'p' || k === 'P' || k === 'п') { setPause(!paused); return; }
    if (paused) return;
    if (KINDS[Number(k) - 1]) { setSeed(KINDS[Number(k) - 1]); return; }
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[k];
    if (d) { e.preventDefault(); if (cursor < 0) cursor = 0; else if (beds[cursor + d] && (Math.abs(d) > 1 || beds[cursor + d].r === beds[cursor].r)) cursor += d; }
    else if (k === ' ' && !e.target.closest?.('button')) { e.preventDefault(); if (cursor >= 0) touch(beds[cursor]); }
  };
  window.addEventListener('keydown', onKey);
  function setPause(v) { if (mode !== 'play') return; paused = v; $('.sf-hold').hidden = !v; if (v) { music.stop(); $('.sf-hold button').focus(); } else { music.start(); clock.getDelta(); } }
  const hidden = () => { if (document.hidden) setPause(true); };
  document.addEventListener('visibilitychange', hidden);
  const music = createMusic(), clock = new THREE.Clock();

  function save() { store({ ...load(), coins: oldCoins + coins, days: day, told: [...told] }); }
  function finish() {
    mode = 'done'; music.stop(); save();
    const won = served >= 5, stars = !won ? 0 : lost === 0 && wrongs <= 2 ? 3 : lost <= 1 ? 2 : 1;
    const total = oldCoins + coins, opened = HELP.filter((h) => h.at > oldCoins && h.at <= total), next = HELP.find((h) => h.at > total);
    onFinish({ won, score: coins, stars, summary: `${served} од ${BUYERS} купувачи си заминаа среќни. Набра ${picked} плодови и заработи ${coins} парички.`,
      detailsHTML: `<p><strong>${opened.length ? `Ново во градината: ${opened.map((h) => `${h.name}! ${h.what}.`).join(' ')}` : next ? `Уште ${next.at - total} парички до: ${next.name}` : 'Ги имаш сите помошници!'}</strong></p>` });
  }

  // ------------------------------------------------------------- each frame
  function step(dt) {
    t += dt;
    if (toastT > 0 && (toastT -= dt) <= 0) toastEl.hidden = true;
    if (mode === 'play') {
      if (order) {
        if (order.items.some((i) => i.known)) patience -= dt; else patience -= dt * 0.6;
        const k = clamp(patience / order.full, 0, 1), bar = orderEl.querySelector('.sf-time i');
        if (bar) { bar.style.transform = `scaleX(${k})`; bar.style.background = k > 0.5 ? '#57b04a' : k > 0.25 ? '#f0a51e' : '#e2503a'; }
        if (patience <= 0) miss();
      } else if ((gap -= dt) <= 0) { inCrate.splice(0).forEach((m) => crate.remove(m)); nextBuyer(); }
      if (has('spray') && (sprayT -= dt) <= 0) { sprayT = 1.2; const b = beds.find((v) => v.stage === 1); if (b) water(b); }
      // a crow lands on something ripe and eats it if nobody chases it away
      if ((crowT -= dt) <= 0) {
        crowT = (hard ? 9 : 14) * (has('scare') ? 2.2 : 1) + Math.random() * 6;
        const c = crows.find((v) => v.state === 'off'), b = shuffle(beds.filter((v) => v.stage === 3 && !v.crow))[0];
        if (c && b) { c.state = 'in'; c.t = 0; c.bed = b; b.crow = c; c.from.set(b.x > 0 ? 8 : -8, 5, b.z - 3); c.g.visible = true; tell('crow', 'Врана! Допри ја за да избега.'); }
      }
      if ((rainAt -= dt) <= 0 && !rain) { rain = 5; rainAt = 1e9; toast('Дожд! Сè е полеано.', 2.6); sound.playSplash(); }
    } else if (mode === 'closing' && (endT -= dt) <= 0) finish();
    if (rain > 0) {
      rain = Math.max(0, rain - dt); rainCloud.visible = rain > 0; rainCloud.position.set(lerp(6, -6, rain / 5) * -1, 4.2, -1);
      for (let i = 0; i < 3 && bits.length < 240; i++) bits.push({ x: (Math.random() - 0.5) * W, y: 3.6, z: (Math.random() - 0.5) * H, vx: 0, vy: -5, vz: 0, life: 0.6, c: '#6fc8f2', s: 0.7 });
      const b = beds.find((v) => v.stage === 1); if (b) { b.stage = 2; b.age = 0; }
    }
    for (const b of beds) {
      if (b.stage === 2 && (b.age += dt / GROW) >= 1) { b.stage = 3; b.wob = 1; burst(b.x, 0.9, b.z, ['#ffffff', '#ffe27a'], 8, 0.9); tell('ripe', 'Созреа! Помини со прст и набери.'); }
      b.wob = Math.max(0, b.wob - dt * 2.4);
      const w = 1 + Math.sin(b.wob * 14) * 0.16 * b.wob, grow = b.stage === 3 ? 1 : b.stage === 2 ? b.age : 0;
      b.mat.color.lerp(b.stage >= 2 ? wet : soil, 0.12); if (beds[cursor] === b) b.mat.color.lerp(glow, 0.12);
      b.sprout.visible = b.stage === 1 || (b.stage === 2 && grow < 0.35); b.sprout.scale.setScalar(w * (1 + grow));
      b.bush.visible = grow >= 0.35; b.bush.scale.setScalar(w * clamp((grow - 0.2) / 0.5, 0.2, 1));
      b.drop.visible = b.stage === 1; b.drop.position.y = 1.0 + Math.sin(t * 4 + b.x) * 0.08;
      for (const k of KINDS) { const m = b.veg[k]; m.visible = b.kind === k && grow > 0.55; if (m.visible) { const ripe = b.stage === 3; m.scale.setScalar(VEG[k].scale * w * (ripe ? 1 + Math.sin(t * 5 + b.x * 2 + b.z) * 0.045 : (grow - 0.5) * 1.5)); m.rotation.y = ripe ? Math.sin(t * 2 + b.x) * 0.2 : 0; } }
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]; f.t += dt * 2.1;
      const k = Math.min(1, f.t); f.m.position.set(lerp(f.x, 0, k), 0.4 + Math.sin(k * Math.PI) * 1.8 + k * 0.6, lerp(f.z, sellZ, k)); f.m.rotation.y += dt * 9; f.m.scale.setScalar(VEG[f.kind].scale * (1 - k * 0.5));
      if (k === 1) { scene.remove(f.m); flying.splice(i, 1); const it = order?.items.find((v) => v.kind === f.kind && v.known && v.got < v.sum.r); if (it) { land(it); paintOrder(); sound.playSnap(); check(); } else stock[f.kind]++; paintSeeds(); }
    }
    crows.forEach((c) => {
      if (c.state === 'off') return;
      c.t += dt; const flap = c.state === 'sit' ? 0.15 : Math.sin(t * 24) * 0.8;
      c.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * flap; });
      if (c.state === 'in') { const k = Math.min(1, c.t / 1.1); c.g.position.lerpVectors(c.from, V.set(c.bed.x, 0.95, c.bed.z), 1 - (1 - k) ** 2); c.g.lookAt(c.bed.x, c.g.position.y, c.bed.z + 1); if (k === 1) { c.state = 'sit'; c.t = 0; } }
      else if (c.state === 'sit') { c.g.rotation.set(Math.abs(Math.sin(t * 7)) * 0.5, 0, 0); if (c.t > (hard ? 5 : 7)) { const b = c.bed; b.stage = 0; b.kind = null; b.crow = null; c.bed = null; c.state = 'away'; c.t = 0; c.from.copy(c.g.position); sound.playGentleOops(); pop('Ја изеде!', b.x, 1.3, b.z, 'hit'); paintSeeds(); } }
      else { const s = c.from.x > 0 ? 1 : -1; c.g.rotation.set(0, s * 1.3, 0); c.g.position.set(c.from.x + s * c.t * 7, c.from.y + c.t * 4, c.from.z - c.t * 2); if (c.t > 1.6) { c.state = 'off'; c.g.visible = false; } }
    });
    bees.forEach((m, i) => { m.position.set(Math.sin(t * 0.7 + i * 1.7) * W * 0.45, 1.3 + Math.sin(t * 3 + i) * 0.15, Math.cos(t * 0.53 + i * 2.3) * H * 0.45); m.rotation.y = t * 0.7 + i; });
    const at = Math.max(0, turn);
    buyers.forEach((b, i) => {
      const slot = i - at - (gap > 0 && turn >= 0 && i > turn && !order ? 0 : 0);
      if (b.gone) b.tx = -9; else b.tx = slot < LINE.length ? LINE[Math.max(0, slot)] : 9;
      const d = b.tx - b.x, go = clamp(d, -dt * 4.5, dt * 4.5); b.x += go; const walking = Math.abs(d) > 0.03;
      const happy = b.gone === 1 && b.x > -1;
      b.g.visible = Math.abs(b.x) < 8.5;
      b.g.position.set(b.x, walking || happy ? Math.abs(Math.sin(t * 10 + i)) * 0.14 : 0, sellZ - 0.95 - (b.x > 0.6 ? 0.25 : 0));
      const mad = i === turn && order && patience < order.full * 0.25;
      b.g.rotation.set(0, walking ? Math.sign(d) * 0.9 : 0, mad ? Math.sin(t * 22) * 0.06 : Math.sin(t * 2 + i) * 0.03);
    });
    cheer = Math.max(0, cheer - dt);
    lynx.position.y = cheer > 0 ? Math.abs(Math.sin(t * 9)) * 0.4 * Math.min(1, cheer) : 0;
    lynx.rotation.z = Math.sin(t * 2.2) * 0.03;
    bitMesh.count = 0;
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.life -= dt; if (b.life <= 0 || b.y < 0) { bits.splice(i, 1); continue; } b.vy -= 7 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const s = b.s * Math.min(1, b.life * 4); M.compose(V.set(b.x, b.y, b.z), Q.identity(), S.set(s, s, s)); bitMesh.setMatrixAt(bitMesh.count, M); bitMesh.setColorAt(bitMesh.count++, C.set(b.c)); }
    bitMesh.instanceMatrix.needsUpdate = true; if (bitMesh.instanceColor) bitMesh.instanceColor.needsUpdate = true;
  }

  // keep the garden and the stall inside the part of the screen the cards leave free
  function resize() {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.clearViewOffset();
    const low = h < 520, narrow = w <= 760 && !low;
    const free = low ? { l: 250, r: w - 100, t: 6, b: h - 6 } : { l: 10, r: w - 10, t: narrow ? 176 : 12, b: h - (narrow ? 142 : 104) };
    const e = W / 2 + 0.45, pts = [[-e, 0, H / 2 + 0.2], [e, 0, H / 2 + 0.2], [-e, 0, top], [e, 0, top], [-1.9, 2.5, sellZ - 2.3], [1.9, 2.5, sellZ - 2.3]];
    const bounds = (d) => { camera.position.set(0, d * 0.8, d * 0.62 - 0.6); camera.lookAt(0, 0.2, -0.6); camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const p = pts.map((q) => { V.set(...q).project(camera); return [(V.x + 1) / 2 * w, (1 - V.y) / 2 * h]; }); return { l: Math.min(...p.map((q) => q[0])), r: Math.max(...p.map((q) => q[0])), t: Math.min(...p.map((q) => q[1])), b: Math.max(...p.map((q) => q[1])) }; };
    let lo = 6, hi = 60, b;
    for (let i = 0; i < 24; i++) { const d = (lo + hi) / 2; b = bounds(d); if (b.r - b.l > free.r - free.l || b.b - b.t > free.b - free.t) lo = d; else hi = d; }
    b = bounds(hi);
    camera.setViewOffset(w, h, (b.l + b.r - free.l - free.r) / 2, (b.t + b.b - free.t - free.b) / 2, w, h);
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();
  let raf = 0;
  function frame() { if (dead) return; raf = requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), 0.1); if (!paused) step(dt); renderer.render(scene, camera); }

  // the garden is already ripe when the shop opens, so the first swipe is a harvest
  beds.forEach((b, i) => { if (b.r === ROWS - 1 || b.r === 1) { b.stage = 3; b.kind = b.r === 1 ? 'pepper' : 'tomato'; } else if (b.r === 2) { b.stage = 1; b.kind = 'tomato'; } void i; });
  showHearts(); paintSeeds(); frame();
  if (import.meta.env?.DEV) window.__farm = { beds, stock, step, touch, answer, setPause, get state() { return { mode, t, turn, order, hearts, coins, served, patience, lost, wrongs, seed, paused }; }, setSeed, camera };

  return {
    begin() { mode = 'play'; gap = 0.4; clock.getDelta(); music.start(); cheer = 1; },
    fillStart(el) {
      el.innerHTML = `<span class="od-start-line">Посади, полеј, набери!</span><span class="od-closet">${HELP.map((h) => `<span class="${oldCoins >= h.at ? '' : 'locked'}"><b>${h.name}${oldCoins >= h.at ? '' : `: уште ${h.at - oldCoins}`}</b></span>`).join('')}</span>`;
    },
    destroy() {
      if (mode === 'play' || mode === 'closing') save();
      dead = true; cancelAnimationFrame(raf); ro.disconnect(); music.stop();
      window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', hidden);
      scene.traverse((o) => { o.geometry?.dispose?.(); });
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove(); hud.remove();
    },
  };
}
