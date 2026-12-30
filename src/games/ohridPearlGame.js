// Охрид: Рисче плови од Заливот на коските, покрај стариот град, до Св. Јован Канео.
// Три патеки, скокови, порти со сметање, прашања на секоја станица и колекција од бисери.
import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';
import { PAL, model, part, box, cyl, buildLynx, softEnvironment } from '../world/kit.js';
import { buildLevel, LANES } from './ohrid/level.js';
import { createWorld, canvasTexture, flagTexture } from './ohrid/world.js';
import { buildItem, buildTrout, bubbleMesh } from './ohrid/models.js';
import { createMath, explainHTML, stationQuestions } from './ohrid/questions.js';
import { createHud, albumHTML, ALBUM, coachHTML } from './ohrid/hud.js';
import { REWARDS, dressBoat, nextReward } from './ohrid/rewards.js';
import { createMusic } from './ohrid/music.js';
import './ohrid/hud.css';

const SAVE = 'makedonija-karta-ohrid-v2';
const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } };
const store = (v) => { try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch { /* private mode */ } };
const { clamp, lerp } = THREE.MathUtils;

export function createOhridPearlGame(container, { onFinish, ageGroup = '6-8' }) {
  const hard = ageGroup === '9-12';
  const HEARTS = hard ? 3 : 4;
  const SPEED = hard ? [12.5, 18] : [9.5, 13];
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lite = Math.min(window.innerWidth, window.innerHeight) < 600;
  const saved = load();
  const album = Array.isArray(saved.album) ? saved.album.filter((v) => typeof v === 'string') : [];
  const fresh = [];
  const math = createMath(hard, Number(saved[hard ? 'levelHard' : 'levelEasy']) || 0);
  const trip = Number(saved.trips) || 0;
  const night = trip % 2 === 1; // every second trip ends under the stars, the others have the fish rain
  const oldTotal = Number(saved.total) || 0;
  const off = new Set(Array.isArray(saved.off) ? saved.off : []);
  const level = buildLevel(hard, !night);
  const LEN = level.length;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.environment = softEnvironment(renderer);
  scene.environmentIntensity = 0.7;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 300);
  const world = createWorld(scene, { stations: level.stations, length: LEN, lite, night });
  const hud = createHud(container);
  const music = createMusic();

  // ------------------------------------------------------------- boat and captain
  const boat = new THREE.Group(), hull = new THREE.Group();
  boat.add(hull);
  const lynx = buildLynx(), L = lynx.userData;
  lynx.scale.setScalar(1.3);
  lynx.position.set(0, 0.3, 0.1);
  hull.add(lynx);
  const flag = model([part(cyl(0.022, 0.022, 1.15, 6), PAL.woodDark, [0, 0.55, 0])]);
  flag.position.set(0.3, 0.5, 1.0);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38, 10, 4), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  cloth.position.set(0.32, 0.9, 0);
  flag.add(cloth);
  hull.add(flag);
  const oars = [-1, 1].map((s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.52, 0.62, 0);
    const o = model([part(cyl(0.028, 0.028, 1.5, 7), PAL.woodLight, [s * 0.45, 0, 0], [0, 0, Math.PI / 2]), part(box(0.42, 0.035, 0.17, 0.015), PAL.red, [s * 1.3, 0, 0])]);
    o.rotation.z = -s * 0.36;
    p.add(o);
    p.userData.oar = o;
    hull.add(p);
    return p;
  });
  const shield = bubbleMesh(1.75);
  shield.position.y = 0.8;
  shield.visible = false;
  boat.add(shield);
  scene.add(boat);
  const dress = dressBoat({ hull, lynx, oars, scene });
  const wear = (total) => dress.set(REWARDS.filter((r) => total >= r.at && !off.has(r.id)).map((r) => r.id));
  wear(oldTotal);
  const trout = buildTrout();
  trout.scale.setScalar(1.5);
  trout.visible = false;
  scene.add(trout);
  const reins = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)), new THREE.LineBasicMaterial({ color: '#fff3d8' }));
  reins.frustumCulled = false;
  reins.visible = false;
  scene.add(reins);

  // ------------------------------------------------------------- pearls (drawn in one go), rings on the water, particles
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const pearlMesh = inst(new THREE.SphereGeometry(0.42, 22, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.14, emissive: '#efe4ff', emissiveIntensity: night ? 0.45 : 0.24 }), 140);
  pearlMesh.castShadow = true;
  const flat = new THREE.PlaneGeometry(1, 1);
  flat.rotateX(-Math.PI / 2);
  const ringMesh = inst(flat, new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, depthWrite: false }), 60);
  const glowMesh = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false  }), 140);
  const TINTS = ['#fff6ea', '#ffd3df', '#cfeef5', '#ffcf4a'].map((c) => new THREE.Color(c));
  const bits = [];
  const bitMesh = inst(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 320);
  const put = (m, x, y, z, s, sy = s, q = null) => { if (m.count >= m.instanceMatrix.count) return -1; M.compose(V.set(x, y, z), q || Q.identity(), S.set(s, sy, s)); m.setMatrixAt(m.count, M); return m.count++; };
  const rand = (a) => (Math.random() - 0.5) * a;
  function burst(x, y, z, colors, n = 14, power = 1, size = 1) {
    if (calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n && bits.length < 318; i++) {
      const a = (i / n) * 6.28 + Math.random();
      bits.push({ x, y, z, vx: Math.cos(a) * (1.4 + Math.random() * 1.4) * power, vy: (2 + Math.random() * 3) * power, vz: Math.sin(a) * 2 * power - speed * 0.6, life: 0.6 + Math.random() * 0.5, c: colors[i % colors.length], s: (0.6 + Math.random() * 0.9) * size });
    }
  }
  const WATER = ['#ffffff', '#d8f7f8', '#a8e6ec'], PARTY = ['#ffffff', '#ffcf4a', '#ff8f7a', '#8bdc6b', '#c99bf0'];

  const pearlItems = level.items.filter((i) => i.type === 'pearl');
  const things = level.items.filter((i) => i.type !== 'pearl');
  things.forEach((it, i) => { it.g = buildItem(it, i); it.g.position.set(it.x, 0, -it.d); it.g.visible = false; scene.add(it.g); });

  // ------------------------------------------------------------- state
  let mode = 'wait'; // wait, sail, ask, launch(sail), arrive, done
  let t = 0, modeT = 0, dist = 0, speed = 0, lane = 1, x = 0, vx = 0, y = 0, jump = null, squash = 0;
  let pearls = 0, beads = 0, taken = 0, hearts = HEARTS, mult = 1, streak = 0, hits = 0, repairs = 0;
  let safe = 0, cheer = 0, shake = 0, sad = 0, combo = 0, power = null, stop = 0, gate = null, smart = 0, asked = 0, dead = false, boost = 0;
  let currentQ = null, buffered = 0, spray = 0, pops = 0, popN = 0, popT = 0;
  let rewards = REWARDS.filter((r) => oldTotal >= r.at).length, headYaw = 0, hurt = 0, spin = 0, right = 0, paused = false;
  const told = {};
  const tell = (k, text, ms) => { if (!told[k]) { told[k] = 1; hud.toast(text, ms); } };
  hud.hearts(hearts, HEARTS);

  // one clear goal per trip: the first pearl that is still missing
  const ORDER = ['silver', 'bay', 'gold', 'smart', 'town', 'kaneo', 'streak', 'hundred', 'calm'];
  const nextMission = () => ORDER.find((k) => !album.includes(k)) || null;
  let mission = nextMission(), won = 0;
  const count = () => ({ smart: [smart, 5], streak: [Math.min(40, streak), 40], hundred: [Math.min(500, pearls), 500] }[mission]);
  const showMission = () => { const c = mission && count(); hud.mission(mission && `${ALBUM.find((a) => a.id === mission).goal}${c ? ` ${c[0]}/${c[1]}` : ''}`); };
  showMission();

  const PEARL_NAMES = { bay: 'Бисер од Заливот', town: 'Бисер од Градот', kaneo: 'Бисер од Канео', silver: 'Сребрена плашица', gold: 'Златен бисер', smart: 'Паметен бисер', streak: 'Долга низа', hundred: 'Голем ѓердан', calm: 'Мирна вода' };
  function unlock(id) {
    if (album.includes(id)) return;
    album.push(id); fresh.push(id); save();
    const done = id === mission;
    hud.toast(done ? `Мисијата е успешна! ${PEARL_NAMES[id]} и +50!` : `Нов бисер: ${PEARL_NAMES[id]}!`, 2800);
    if (done) { mission = nextMission(); hud.missionDone(); burst(x, 2, -dist, PARTY, 40, 1.6, 1.4); cheer = 1.4; if (mode !== 'done') gain(50, 0); else pearls += 50; }
    showMission();
    sound.playPerfect();
  }
  const save = () => store({ ...load(), album, total: oldTotal + pearls, off: [...off], [hard ? 'levelHard' : 'levelEasy']: math.level });
  function screen(wx, wy, wz) { V.set(wx, wy, wz).project(camera); return [(V.x * 0.5 + 0.5) * container.clientWidth, (-V.y * 0.5 + 0.5) * container.clientHeight]; }
  function gain(n, count = 1) {
    pearls += n;
    const before = Math.floor(beads / 10);
    beads += count;
    hud.pearls(pearls, beads);
    if (Math.floor(beads / 10) > before) {
      hud.necklace();
      sound.playCoin();
    }
    const r = REWARDS.filter((q) => oldTotal + pearls >= q.at).length;
    if (r > rewards) { rewards = r; wear(oldTotal + pearls); save(); hud.pop(`Ново: ${REWARDS[r - 1].name}!`, ...screen(x, 3, -dist), 'big'); sound.playPerfect(); cheer = 1.5; burst(x, 1.5, -dist, PARTY, 36, 1.5, 1.3); }
    if (mission === 'hundred') showMission();
    if (pearls >= 500) unlock('hundred');
  }

  // ------------------------------------------------------------- controls: swipe, tap or arrows
  function move(s) {
    if (mode !== 'sail' || paused) return;
    const n = clamp(lane + s, 0, 2);
    if (n !== lane) { lane = n; sound.playHover(); }
  }
  function hop() {
    if (mode !== 'sail' || paused) return;
    if (jump) { buffered = 0.25; return; }
    startJump(clamp(speed * 0.84, 6, 15), 2.15);
    sound.playHop?.();
  }
  function startJump(len, h, big = false) {
    jump = { d: dist, len, h, big, y0: y };
    squash = -0.25;
    burst(x, 0.3, -dist + 0.8, WATER, big ? 26 : 12, big ? 1.4 : 0.9);
  }
  const onKey = (e) => {
    const k = e.key.toLowerCase();
    if (e.repeat || mode !== 'sail') return;
    if (k === 'p' || k === 'п') { setPause(!paused); return; }
    if (paused) return;
    if (['arrowleft', 'a', 'а'].includes(k)) move(-1);
    else if (['arrowright', 'd', 'д'].includes(k)) move(1);
    else if (['arrowup', 'w', 'в', 'њ', ' '].includes(k)) hop();
    else return;
    e.preventDefault();
  };
  let touch = null;
  const down = (e) => { touch = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; renderer.domElement.setPointerCapture?.(e.pointerId); };
  const drag = (e) => {
    if (!touch || touch.id !== e.pointerId) return;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) move(Math.sign(dx));
    else if (dy < -30) hop();
    else if (dy <= 30) return;
    Object.assign(touch, { x: e.clientX, y: e.clientY, moved: true });
  };
  const up = (e) => {
    if (!touch || touch.id !== e.pointerId) return;
    if (!touch.moved) { const r = renderer.domElement.getBoundingClientRect(), p = (e.clientX - r.left) / r.width; if (p < 0.35) move(-1); else if (p > 0.65) move(1); else hop(); }
    touch = null;
  };
  const cancel = () => { touch = null; };
  function setPause(on) {
    if (on && mode !== 'sail') return;
    paused = on;
    hud.paused(on);
    if (on) music.stop(); else { clock.getDelta(); music.start(); }
  }
  hud.onPause(() => setPause(!paused));
  const hidden = () => { if (document.hidden) { setPause(true); music.stop(); } else if (!paused && mode !== 'wait' && mode !== 'done') music.start(); };
  function resize() {
    const w = container.clientWidth || 800, h = container.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  window.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', hidden);
  const el = renderer.domElement;
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', drag); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel);
  resize();

  // ------------------------------------------------------------- questions
  function ask(opts) {
    currentQ = opts.q;
    return hud.ask({ ...opts, onAnswer: (ok) => { if (ok) { sound.playSuccess(); cheer = 1.2; burst(x, 1.8, -dist, PARTY, 24, 1.1); } else { sound.playGentleOops(); sad = 1; } } }).then((first) => { currentQ = null; return first; });
  }
  async function visit(s) {
    const { name, fact, list } = stationQuestions(s.id, hard);
    const last = s.id === 'kaneo';
    const n = `Станица ${level.stations.indexOf(s) + 1} од 3`;
    const a = await ask({ kicker: n, title: name, fact, q: list[0] });
    if (dead) return;
    const b = await ask({ kicker: 'Пресметај за да продолжиш', title: name, q: list[1] });
    if (dead) return;
    if (a) unlock(s.id);
    asked += Number(a) + Number(b);
    math.result(b);
    gain(10 * (Number(a) + Number(b)) || 5, 5);
    hearts = Math.min(HEARTS, hearts + 1);
    hud.hearts(hearts, HEARTS);
    stop++;
    modeT = 0;
    if (last) { mode = 'arrive'; sound.playPerfect(); } else { mode = 'sail'; boost = 1.6; safe = 1.5; sound.playGo(); }
  }
  const ride = (time) => { power = { kind: 'trout', left: 1, time }; };
  async function repair() {
    mode = 'ask'; modeT = 0; repairs++; power = null; jump = null; gate = null; hud.math(null); hud.power(null);
    await new Promise((r) => { setTimeout(r, 900); });
    if (dead) return;
    const q = math.next();
    const ok = await ask({ kicker: 'Кајчето мора на поправка', title: 'Реши за да го поправиш!', q });
    if (dead) return;
    math.result(ok);
    hearts = HEARTS; hud.hearts(hearts, HEARTS);
    mode = 'sail'; modeT = 0; safe = 3;
    sound.playGo();
  }

  function hit(it) {
    if (safe > 0 || power?.kind === 'trout') { if (power?.kind === 'trout') { knock(it); sound.playThud(); hud.pop('Трас!', ...screen(x, 2.6, -dist), 'big'); burst(it.x, 0.8, -it.d, ['#d6c5a8', '#b9a58c', '#ffffff'], 20, 1.5, 1.6); } return; }
    knock(it);
    sound.playThud(); sound.playSplash?.();
    if (power?.kind === 'bubble') { power = null; hud.power(null); safe = 1.2; hud.pop('Меурот те спаси!', ...screen(x, 2.5, -dist)); burst(x, 1, -dist, ['#dff6ff', '#9fd8ff'], 24, 1.2); return; }
    hits++; hearts--; streak = 0; combo = 0; safe = hurt = 2; shake = 1.6; sad = 1.4; speed *= 0.08; spin = 1; boost = 0;
    if (mult > 1) { mult--; hud.mult(mult); }
    hud.hearts(hearts, HEARTS);
    hud.hurt();
    hud.pop('Удар!', ...screen(x, 2.6, -dist), 'big hit');
    // some pearls fall out, but never so many that an opened boat part is lost
    const floor = Math.max(0, (REWARDS[rewards - 1]?.at || 0) - oldTotal), lost = Math.min(10, Math.max(0, pearls - floor));
    pearls -= lost;
    hud.pearls(pearls, beads);
    burst(x, 1, -dist, ['#fff6ea', '#ffd3df', '#cfeef5'], 8 + lost, 1.7, 2);
    burst(x, 0.5, -dist - 1, WATER, 26, 1.3);
    if (hearts <= 0) repair();
  }
  const knock = (it) => { if (it.type === 'rope') { it.gone = true; it.sink = 0.01; } else { it.gone = true; it.fly = { vx: rand(6) || 2, vy: 7, vz: -speed * 1.3, r: rand(8) }; } };

  function passGate(it) {
    const ok = it.q.choices[lane] === it.q.answer;
    math.result(ok);
    save();
    hud.math(null);
    hud.explain(explainHTML(it.q), ok);
    it.gone = true;
    it.result = ok;
    gate = null;
    if (ok) {
      smart++; right++;
      if (mission === 'smart') showMission();
      mult = Math.min(4, mult + 1);
      hud.mult(mult);
      gain(5, 0);
      cheer = 1.3; boost = 1.2;
      // the right answer throws the boat into the air, through five new pearls
      startJump(13, 2.7);
      const arc = Array.from({ length: 5 }, (_, i) => { const s = (i + 0.7) / 5.4; return { type: 'pearl', lane, x: LANES[lane], y: 10.8 * s * (1 - s), d: dist + s * 13, phase: i }; });
      const spot = pearlItems.findIndex((p, i) => i >= pFirst && p.d > dist);
      pearlItems.splice(spot < 0 ? pearlItems.length : spot, 0, ...arc);
      pearlItems.sort((a, b) => a.d - b.d);
      if (right === 3) { right = 0; ride(5); hud.toast('Три точни! Пастрмката доаѓа!', 2600); }
      sound.playPerfect();
      hud.flash('#d9ffc4');
      const p = screen(x, 2.6, -dist);
      hud.pop(`Точно! ×${mult}`, p[0], p[1], 'big');
      for (const l of [-1.3, 1.3]) burst(x + l, 3, -dist - 2, PARTY, 22, 1.4);
      if (smart >= 5) unlock('smart');
    } else {
      sad = 1; right = 0;
      if (hard && mult > 1) { mult--; hud.mult(mult); }
      sound.playGentleOops();
      burst(x, 0.4, -dist - 1, WATER, 20, 1.1);
    }
  }

  function meet(it, dz) { // dz: how far in front of the boat
    const dx = Math.abs(it.x - x);
    if (it.type === 'gate') { if (dz <= 0) passGate(it); return; }
    if (it.type === 'rock' || it.type === 'fisher') { if (dx < 1.3 && Math.abs(dz) < 1.35 && y < 1.35) hit(it); return; }
    if (it.type === 'log' || it.type === 'drift') { if (dx < 1.5 && Math.abs(dz) < 0.75 && y < 0.5) hit(it); return; }
    if (it.type === 'rope') { if (Math.abs(dz) < 0.7 && y < 0.42) hit(it); return; }
    if (it.type === 'ramp') { if (dx < 1.35 && Math.abs(dz) < 1.2 && !(jump?.big)) { startJump(19, 4.1, true); sound.playGo(); cheer = 1.2; hud.pop('Леееет!', ...screen(x, 3, -dist), 'big'); } return; }
    if (it.type === 'power' && dx < 1.45 && Math.abs(dz) < 1.4) {
      it.gone = true; it.g.visible = false;
      power = { kind: it.kind, left: 1, time: { magnet: 9, bubble: 16, trout: 6 }[it.kind] };
      sound.playPerfect(); cheer = 1; burst(x, 1.2, -dist - 1, PARTY, 24, 1.2);
      hud.toast({ magnet: 'Магнет! Бисерите сами доаѓаат.', bubble: 'Меур! Те чува од еден удар.', trout: 'Охридската пастрмка те влече!' }[it.kind]);
      return;
    }
    if (it.type === 'chest' && dx < 1.4 && Math.abs(dz) < 1.4) {
      it.gone = true; it.g.visible = false;
      gain(10 * mult, 10); cheer = 1.4;
      burst(x, 1, -dist - 1, ['#ffcf4a', '#ffffff', '#ffe9a0'], 40, 1.5, 1.3);
      hud.pop(`+${10 * mult}`, ...screen(x, 2.4, -dist), 'big');
      sound.playPerfect(); unlock('gold');
      return;
    }
    if (it.type === 'fish' && dx < 1.5 && Math.abs(dz) < 2.2 && (it.rain || y > 0.55)) {
      it.gone = true; it.g.visible = false;
      if (it.rain) { gain(3 * mult, 1); popN += 3 * mult; popT = 0.28; combo = (combo + 1) % 8; sound.playCombo(combo); burst(x, y + 1, -dist - 1, ['#ffffff', '#c8d8e4'], 10); return; }
      gain(5 * mult, 5); cheer = 1.2; sound.playPerfect();
      burst(x, y + 1, -dist - 1, ['#ffffff', '#c8d8e4'], 24, 1.2);
      hud.pop('Плашица!', ...screen(x, y + 2, -dist), 'big');
      unlock('silver');
    }
  }

  function finish() {
    if (mode === 'done') return;
    mode = 'done';
    music.stop();
    if (hits === 0) unlock('calm');
    store({ ...load(), trips: trip + 1 });
    save();
    const need = [Math.ceil(level.gates * 0.6), Math.ceil(level.totalPearls * 0.55)];
    const goals = [['Стигна до Канео', true], [`Точни порти: ${smart} од ${level.gates} (треба ${need[0]})`, smart >= need[0]], [`Фатени ${Math.min(100, Math.round((taken / level.totalPearls) * 100))}% од бисерите (треба 55%)`, taken >= need[1]]];
    onFinish({
      won: true, stars: goals.filter((g) => g[1]).length, score: pearls * 10,
      summary: `Твојот ѓердан има ${pearls} бисери!`,
      detailsHTML: `${nextReward(oldTotal + pearls)}<ul class="od-goals">${goals.map(([s, ok]) => `<li class="${ok ? 'ok' : ''}">${ok ? '★' : '☆'} ${s}</li>`).join('')}</ul><p class="od-next-trip">Следниот пат: ${night ? 'дожд од сребрени рипки!' : 'ноќна пловидба!'}</p>${albumHTML(album, fresh, mission)}`,
    });
  }

  // ------------------------------------------------------------- one moment of the game
  const camP = new THREE.Vector3(6.5, 2.6, 5.5), camL = new THREE.Vector3(1.5, 1.2, -4), wantP = new THREE.Vector3(), wantL = new THREE.Vector3();
  camera.position.copy(camP);
  let fov = 50, first = 0, pFirst = 0;
  function step(dt) {
    t += dt; modeT += dt;
    const st = level.stations[stop];
    if (mode === 'sail') {
      const p = dist / LEN;
      let want = lerp(SPEED[0], SPEED[1], p);
      if (power?.kind === 'trout') want *= 1.45;
      if (boost > 0) { boost -= dt; want *= 1.25; }
      const left = st.d - dist;
      if (left < 26) { want = Math.min(want, Math.max(0.8, left * 0.62)); lane = 1; if (power && power.kind !== 'bubble') power.left = 0; }
      speed += (want - speed) * Math.min(1, dt * (left < 26 ? 4 : 2.2));
      if (left < 0.6) { mode = 'ask'; modeT = 0; jump = null; hud.math(null); const s = st; sound.playPerfect(); setTimeout(() => { if (!dead) visit(s); }, 1300); }
      if (power?.kind !== 'trout' && !told.swipe) { told.swipe = 1; hud.coach(coachHTML('side'), 3400); }
    } else if (mode === 'wait') speed = 0;
    else { speed *= 1 - Math.min(1, dt * 3); }
    if (mode === 'arrive') {
      cheer = 1.2;
      if (Math.floor(modeT * 3) !== Math.floor((modeT - dt) * 3)) burst(x + 2 + rand(12), 3 + Math.random() * 5, -dist - 6 - Math.random() * 6, PARTY, 26, 1.5, 1.6);
      if (modeT > 4.2) finish();
    }
    dist += speed * dt;
    const bz = -dist;

    const px = x;
    x += (LANES[lane] - x) * (1 - Math.exp(-11 * dt));
    vx += ((x - px) / Math.max(dt, 1e-3) - vx) * Math.min(1, dt * 14);
    if (jump) {
      const s = (dist - jump.d) / jump.len;
      if (s >= 1 || mode !== 'sail') {
        burst(x, 0.3, bz, WATER, jump.big ? 40 : 18, jump.big ? 1.7 : 1.1); sound.playSplash?.();
        squash = jump.big ? 0.42 : 0.28; if (jump.big) shake = 0.5;
        jump = null; y = 0;
        if (buffered > 0) { buffered = 0; hop(); }
      } else y = 4 * jump.h * s * (1 - s) + jump.y0 * (1 - s);
    } else y = Math.max(0, y - dt * 6);
    buffered = Math.max(0, buffered - dt);
    squash += -squash * Math.min(1, dt * 7);
    safe = Math.max(0, safe - dt); cheer = Math.max(0, cheer - dt); sad = Math.max(0, sad - dt); shake = Math.max(0, shake - dt * 2.2);

    // spray at the bow
    spray -= dt * speed;
    if (spray < 0 && y < 0.2 && speed > 4) { spray = 1.1; for (const s of [-1, 1]) if (bits.length < 260) bits.push({ x: x + s * 0.4, y: 0.15, z: bz - 0.9, vx: s * (1.2 + Math.random()), vy: 1.4 + Math.random(), vz: -speed * 0.55, life: 0.5, c: '#eefcfc', s: 0.7 }); }

    boat.position.set(x, y + Math.sin(t * 1.9) * 0.05, bz);
    const s = jump ? (dist - jump.d) / jump.len : 0;
    boat.rotation.set((jump ? (0.5 - s) * (jump.big ? 0.75 : 0.6) : Math.sin(t * 1.7) * 0.03 + speed * 0.004), clamp(-vx * 0.032, -0.5, 0.5), clamp(-vx * 0.03, -0.45, 0.45) + Math.sin(t * 1.5) * 0.025 + Math.sin(t * 24) * 0.12 * sad * (safe > 0 ? 1 : 0));
    if (spin > 0) { spin = Math.max(0, spin - dt * 1.15); boat.rotation.y += (1 - (1 - spin) ** 2) * Math.PI * 2; }
    if (jump?.big) boat.rotation.y += Math.sin(s * Math.PI) * 0.35;
    hull.scale.set(1 + squash * 0.35, 1 - squash * 0.6, 1 + squash * 0.35);
    hurt = Math.max(0, hurt - dt);
    hull.visible = hurt <= 0 || hurt > 1.6 || Math.floor(t * 11) % 3 !== 0;
    const row = t * (2.4 + speed * 0.32);
    oars.forEach((o, i) => { const k = i ? 1 : -1; o.rotation.y = Math.sin(row) * 0.55 * k; o.rotation.z = (jump ? 0.7 + Math.sin(t * 30) * 0.3 : Math.cos(row) * 0.18) * k; });
    const visiting = mode === 'ask' || mode === 'arrive' || mode === 'done';
    const face = mode === 'wait' ? 0.75 : visiting ? (cheer > 0 || repairs && hearts <= 0 ? 0.2 : 1.9) : Math.PI - vx * 0.05;
    lynx.rotation.y += (face - lynx.rotation.y) * Math.min(1, dt * 7);
    lynx.position.y = 0.3 + (cheer > 0 ? Math.abs(Math.sin(t * 9)) * 0.2 : 0);
    const arms = sad > 0 ? 0.25 : jump ? 2.6 : cheer > 0 ? 2.5 : 0.55;
    L.armL.rotation.z += (-(mode === 'wait' ? 0.5 : arms) - (cheer > 0 ? Math.sin(t * 16) * 0.3 : Math.sin(row) * 0.15) - L.armL.rotation.z) * Math.min(1, dt * 12);
    L.armR.rotation.z += ((mode === 'wait' ? 2.5 + Math.sin(t * 8) * 0.4 : arms) + (cheer > 0 ? Math.sin(t * 16) * 0.3 : 0) - L.armR.rotation.z) * Math.min(1, dt * 12);
    headYaw += ((cheer > 0 && mode === 'sail' ? 2.3 : 0) - headYaw) * Math.min(1, dt * 9); // looks back and smiles at the player
    lynx.scale.y = 1.3 * (cheer > 0 ? 1 + 0.08 * Math.sin(t * 18) : 1);
    L.head.rotation.set(sad > 0 ? 0.35 : 0, headYaw, clamp(-vx * 0.03, -0.35, 0.35) + Math.sin(t * 1.6) * 0.05);
    const cp = cloth.geometry.attributes.position;
    for (let i = 0; i < cp.count; i++) { const u = cp.getX(i) + 0.31; cp.setZ(i, Math.sin(u * 9 - t * 9) * 0.11 * u); }
    cp.needsUpdate = true;
    flag.visible = mode !== 'wait'; // it would hide the face on the start screen
    flag.rotation.y = -Math.PI / 2 + 0.45 - vx * 0.05;

    // power-ups
    if (power) {
      if (mode === 'sail') power.left -= dt / power.time;
      if (power.left <= 0) { if (power.kind === 'trout') safe = Math.max(safe, 1.2); power = null; hud.power(null); } else hud.power(power.kind, power.left);
    }
    music.lively(power?.kind === 'trout' ? 1 : 0);
    dress.update(t, x, y, bz, speed);
    shield.visible = power?.kind === 'bubble';
    shield.scale.setScalar(1 + Math.sin(t * 5) * 0.03);
    const pull = power?.kind === 'trout';
    trout.visible = reins.visible = pull;
    if (pull) {
      const a = t * 6.5, ty = Math.sin(a) * 0.95 + 0.25;
      trout.position.set(x + Math.sin(t * 3) * 0.2, ty, bz - 4.6);
      trout.rotation.set(-Math.cos(a) * 0.5, Math.sin(t * 12) * 0.12, 0);
      if (Math.abs(ty) < 0.25 && Math.random() < 0.5) burst(trout.position.x, 0.2, bz - 4.6, WATER, 5, 0.9);
      const r = reins.geometry.attributes.position;
      r.setXYZ(0, x - 0.3, y + 0.75, bz - 1); r.setXYZ(1, trout.position.x, ty + 0.1, bz - 4); r.setXYZ(2, x + 0.3, y + 0.75, bz - 1);
      r.needsUpdate = true;
    }

    // things in the water
    ringMesh.count = 0;
    while (first < things.length && things[first].d < dist - 14) { const it = things[first++]; it.g.visible = false; it.g.userData.gates?.forEach((g) => g.userData.free()); scene.remove(it.g); }
    for (let i = first; i < things.length; i++) {
      const it = things[i], g = it.g, dz = it.d - dist;
      if (dz > 105) break;
      if (it.gone && !it.fly && !it.sink && it.type !== 'gate') continue;
      g.visible = true;
      if (it.fly) { const f = it.fly; f.vy -= 16 * dt; g.position.x += f.vx * dt; g.position.y += f.vy * dt; g.position.z += f.vz * dt; g.rotation.z += f.r * dt; g.rotation.x += f.r * dt; if (g.position.y < -3) { it.fly = null; g.visible = false; } continue; }
      if (it.sink) { it.sink += dt; g.position.y = -it.sink * 2; if (it.sink > 1) { it.sink = 0; g.visible = false; } continue; }
      if (it.type === 'drift') it.x = Math.sin(t * (hard ? 1.35 : 0.9) + it.phase) * 2.9;
      if (it.type === 'fisher' && mode === 'sail' && dz < 55 && dz > -5) it.d -= 1.7 * dt;
      g.position.set(it.x, Math.sin(t * 2 + it.phase) * 0.06, -it.d);
      if (it.type === 'log' || it.type === 'drift' || it.type === 'fisher') g.rotation.z = Math.sin(t * 2 + it.phase) * 0.06;
      if (it.type === 'power') { const p = g.userData.spin; p.rotation.y = Math.sin(t * 2.2) * 0.7; g.position.y += Math.sin(t * 3) * 0.12; }
      if (it.type === 'fish') { const a = t * 2.6 + it.phase, f = g.userData.fish; f.position.y = Math.max(-1, Math.sin(a) * 2.3); f.rotation.x = -Math.cos(a) * 0.9; if (dz < 34) tell('fish', 'Скокни и фати ја рипката!'); }
      if (it.type === 'gate') {
        g.userData.gates.forEach((q, l) => { q.position.y = Math.sin(t * 1.6 + l) * 0.05; if (it.gone) { const good = it.q.choices[l] === it.q.answer; q.scale.setScalar(q.scale.x + ((good ? 1.12 : 0.6) - q.scale.x) * Math.min(1, dt * 8)); if (!good) q.position.y -= 0.6 * (1.4 - q.scale.x); } });
        if (dz < -3.6) { g.visible = false; continue; }
        if (!it.q && dz < (hard ? 104 : 80) && mode === 'sail') { it.q = math.next(); currentQ = it.q; gate = it; g.userData.gates.forEach((q, l) => q.userData.write(it.q.choices[l])); hud.math(it.q); sound.playHint(); }
      } else if (dz < 62 && dz > -6 && it.type !== 'fish') { const w = { rope: 0, ramp: 0, log: 3.4, drift: 3.4 }[it.type] ?? 3.5; if (w) put(ringMesh, it.x, 0.14, -it.d, w * (1 + Math.sin(t * 2.2 + it.phase) * 0.06)); }
      if ((it.type === 'log' || it.type === 'rope') && dz < 22) !told.jump && (told.jump = 1, hud.coach(coachHTML('up'), 2600));
      if (it.type === 'ramp' && dz < 30) tell('ramp', 'Качи се на рампата и полетај!');
      if (mode === 'sail' && !it.gone && dz < 4 && dz > -4) meet(it, dz);
    }

    // pearls
    pearlMesh.count = glowMesh.count = 0;
    while (pFirst < pearlItems.length && pearlItems[pFirst].d < dist - 8) { pFirst++; }
    const magnet = power?.kind === 'magnet' || pull;
    for (let i = pFirst; i < pearlItems.length; i++) {
      const p = pearlItems[i], dz = p.d - dist;
      if (dz > 85) break;
      if (p.gone) continue;
      if (dz < -1.5 && !p.passed) { p.passed = true; if (Math.abs(p.x - x) < 1.5 && streak) { streak = 0; if (mission === 'streak') showMission(); } } // only pearls in your own lane count as missed
      if (magnet && dz < 13 && mode === 'sail') p.pull = true;
      if (p.pull) { const k = 1 - Math.exp(-9 * dt); p.x += (x - p.x) * k; p.y += (y - p.y) * k; p.d += (dist - p.d) * k; }
      const wy = p.y + 0.78 + Math.sin(t * 2.8 + p.phase) * 0.1, near = dz < 0 ? 1 : 1 + Math.sin(t * 5 + p.d) * 0.05;
      const pn = put(pearlMesh, p.x, wy, -p.d, near);
      if (pn >= 0) pearlMesh.setColorAt(pn, TINTS[i % 10 === 4 ? 3 : i % 3]);
      put(glowMesh, p.x, wy, -p.d - 0.5, 1.25, 1.25);
      if (dz < 50 && p.y < 0.3) put(ringMesh, p.x, 0.12, -p.d, 1.25);
      if (mode === 'sail' && Math.abs(dz) < 1.4 && Math.abs(p.x - x) < 1.35 && Math.abs(p.y - y) < 1.35) {
        p.gone = true; taken++; streak++; combo = (combo + 1) % 8;
        gain(mult);
        sound.playCombo(combo);
        burst(p.x, wy, -p.d, ['#ffffff', '#ffd9e4', '#bff0ee'], 7, 0.8, 0.7);
        popN += mult; popT = 0.28;
        cheer = Math.max(cheer, streak % 10 === 0 ? 1 : 0);
        if (mission === 'streak') showMission();
        if (streak >= 40) unlock('streak');
      }
    }
    if (popN) { popT -= dt; if (popT <= 0) { hud.pop(`+${popN}`, ...screen(x + (pops++ % 2 ? 0.7 : -0.7), y + 2.2, bz)); popN = 0; hud.fly(...screen(x, y + 1.4, bz)); } }

    bitMesh.count = 0;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
      if (b.life <= 0 || b.y < -0.3) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
      const n = put(bitMesh, b.x, b.y, b.z, b.s * Math.min(1, b.life * 3));
      if (n >= 0) bitMesh.setColorAt(n, C.set(b.c));
    }
    for (const m of [pearlMesh, glowMesh, ringMesh, bitMesh]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    world.update(t, x, y, bz, speed, dist);
    hud.route(clamp(stop >= 3 ? 1 : (stop + clamp((dist - (stop ? level.stations[stop - 1].d : 0)) / (st.d - (stop ? level.stations[stop - 1].d : 0)), 0, 1)) / 3, 0, 1));

    // camera
    const tall = camera.aspect < 0.8;
    if (mode === 'wait') {
      const a = calm ? -0.5 : -0.55 + Math.sin(t * 0.2) * 0.14;
      wantP.set(Math.sin(a) * (tall ? 9.5 : 7), 2.6, Math.cos(a) * (tall ? 10 : 6.8)); wantL.set(tall ? -0.9 : 0.5, tall ? -1.6 : -0.7, -4);
    } else if (visiting && !(repairs && hearts <= 0)) {
      const v = world.stationView[level.stations[Math.min(2, mode === 'ask' ? stop : 2)].id];
      const drift = calm ? 0 : Math.sin(modeT * 0.22) * 1.2;
      wantP.set(tall ? -6 + drift : -5.6 + drift, 4.4, bz + (tall ? 11 : 8.5));
      wantL.set(v.x * 0.62, mode === 'ask' ? (tall ? v.y - 5.2 : v.w) : v.y - 0.5, v.z + 3);
    } else {
      wantP.set(x * 0.6, (tall ? 6.4 : 4.7) + y * 0.45, bz + (tall ? 9.6 : 7.8));
      wantL.set(x * 0.45, (tall ? 0.9 : 1.55) + y * 0.35, bz - 9);
    }
    const k = 1 - Math.exp(-(mode === 'sail' ? (modeT < 1.6 ? 2.6 : 7) : 1.9) * dt);
    camP.z -= speed * dt; camL.z -= speed * dt;
    camP.lerp(wantP, k); camL.lerp(wantL, k);
    camera.position.copy(camP);
    if (!calm) camera.position.y += Math.sin(t * 42) * 0.12 * shake + Math.sin(t * 1.4) * 0.03;
    camera.lookAt(camL);
    const base = tall ? 64 : visiting ? 60 : camera.aspect < 1.3 ? 56 : 48;
    fov += (base + (calm || mode !== 'sail' ? 0 : clamp((speed - SPEED[0]) * 1.1, 0, 13)) - fov) * Math.min(1, dt * 3);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  const clock = new THREE.Clock();
  let raf = 0, slow = 0, ratio = renderer.getPixelRatio();
  function loop() {
    raf = requestAnimationFrame(loop);
    const dt = clock.getDelta();
    // weaker devices: draw fewer pixels instead of dropping frames
    slow = clamp(slow + (dt > 0.027 && dt < 0.2 ? 1 : -1), 0, 45);
    if (slow === 45 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.75); renderer.setPixelRatio(ratio); slow = 0; }
    if (!paused) step(Math.min(0.05, dt));
    renderer.render(scene, camera);
  }
  loop();
  if (import.meta.env.DEV) window.__ohrid = { level, setPause, isPaused: () => paused, things, pearlItems, step, move, hop, q: () => currentQ, jumpNow: () => jump, renderer, state: () => ({ mode, dist, LEN, lane, x, y, speed, pearls, taken, total: level.totalPearls, hearts, hits, repairs, smart, gates: level.gates, stop, power: power?.kind, album: [...album], t, gate: gate && gate.d }) };

  return {
    /** The scene is already alive behind the start card; this starts the trip. */
    begin() { mode = 'sail'; modeT = 0; lane = 1; speed = 8; ride(6); safe = 1; cheer = 1; clock.getDelta(); music.start(); hud.pop('Држи се!', container.clientWidth / 2, container.clientHeight * 0.4, 'big'); },
    /** What the start card shows: tonight's mission and the boat parts earned so far. */
    fillStart(el) {
      const goal = mission && ALBUM.find((a) => a.id === mission).goal;
      el.innerHTML = `<span class="od-start-line">${night ? 'Денес: ноќна пловидба!' : 'Денес: дожд од сребрени рипки!'}</span>${goal ? `<span class="od-start-mission">Мисија: ${goal}</span>` : ''}<span class="od-closet">${REWARDS.map((r) => (oldTotal >= r.at ? `<button type="button" data-r="${r.id}" class="${off.has(r.id) ? '' : 'on'}" aria-pressed="${!off.has(r.id)}">${r.icon}<b>${r.name}</b></button>` : `<span class="locked">${r.icon}<b>уште ${r.at - oldTotal}</b></span>`)).join('')}</span>`;
      el.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.r; if (off.has(k)) off.delete(k); else off.add(k); b.classList.toggle('on', !off.has(k)); b.setAttribute('aria-pressed', String(!off.has(k))); wear(oldTotal); save(); sound.playClick(); }));
    },
    destroy() {
      if (mode !== 'done' && mode !== 'wait') save();
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      music.stop();
      hud.destroy();
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', hidden);
      scene.traverse((o) => { o.geometry?.dispose?.(); });
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    },
  };
}

const glowTexture = () => canvasTexture(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 8, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,235,240,.28)'); g.addColorStop(1, 'rgba(255,235,240,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
});
const ringTexture = () => canvasTexture(128, 128, (x) => {
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 7; x.setLineDash([34, 9, 18, 7]);
  x.beginPath(); x.arc(64, 64, 47, 0, 6.3); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 4;
  x.beginPath(); x.arc(64, 64, 57, 0, 6.3); x.stroke();
});
