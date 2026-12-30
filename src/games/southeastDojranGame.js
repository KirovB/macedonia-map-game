// Југоисточен крај — „Рибар на Дојранско Езеро“ (Сончева 3D диорама за деца)
// Унифицирана балканска Toy-Diorama палета, адаптација 6–8 / 9–12 год.,
// зелено светнување кога рипчињата се внатре, бројач во живо и птица со крилја!

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createSoutheastDojranGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  const START_CASTS = isHard ? 7 : 10;
  const GOAL_FISH = isHard ? 9 : 5;
  const MANDRA_RADIUS = isHard ? 1.92 : 2.45;
  const FISH_COUNT = isHard ? 10 : 11;
  const FISH_BASE_SPEED = isHard ? 2.2 : 1.25;
  const FISH_SPEED_VAR = isHard ? 1.4 : 0.8;

  const wrap = document.createElement('div');
  wrap.className = 'dojran-stage';
  const canvasHost = document.createElement('div');
  canvasHost.className = 'dojran-canvas-host';
  wrap.appendChild(canvasHost);

  const controlsBar = document.createElement('div');
  controlsBar.className = 'dojran-controls';
  controlsBar.innerHTML = `
    <span id="dojran-live-fish" class="dojran-live-badge">🐟 Во оградата: 0 рипчиња</span>
    <button type="button" id="dojran-close-btn" class="btn-primary dojran-btn">🎣 Затвори мандра!</button>
  `;
  wrap.appendChild(controlsBar);
  container.appendChild(wrap);

  const liveBadge = controlsBar.querySelector('#dojran-live-fish');
  const closeBtn = controlsBar.querySelector('#dojran-close-btn');

  const w = canvasHost.clientWidth || 720;
  const h = canvasHost.clientHeight || 360;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bd6f7);
  scene.fog = new THREE.FogExp2(0xd2effd, 0.017);

  const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 80);
  camera.position.set(0, 7.6, 8.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  canvasHost.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf4fcff, 0x268d9e, 1.1));
  const sun = new THREE.DirectionalLight(0xfff4d6, 2.25);
  sun.position.set(8, 14, -5);
  sun.castShadow = true;
  scene.add(sun);

  // Тиркизно Дојранско Езеро (#1ca3d4)
  const lakeGeo = new THREE.PlaneGeometry(34, 26, 30, 24);
  lakeGeo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(
    lakeGeo,
    new THREE.MeshStandardMaterial({ color: 0x1ca3d4, roughness: 0.14, metalness: 0.24 })
  );
  lake.receiveShadow = true;
  scene.add(lake);

  // Зелени дојрански трски и брег во позадина (#3da84f)
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x3da84f, roughness: 0.88 });
  const shore = new THREE.Mesh(new THREE.BoxGeometry(30, 1.1, 3.6), bankMat);
  shore.position.set(0, 0.2, -9.2);
  scene.add(shore);
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x52bd59, roughness: 0.85 });
  for (let i = -8; i <= 8; i += 2) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 6), tuftMat);
    tuft.position.set(i + (i % 3) * 0.25, 0.85, -7.4);
    scene.add(tuft);
  }

  // Трскена мандра (топол песочник/трска #e3cb94)
  const reedMat = new THREE.MeshStandardMaterial({ color: 0xd9be82, roughness: 0.82 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.34) continue;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.35, 6), reedMat);
    pole.position.set(Math.cos(a) * MANDRA_RADIUS, 0.58, Math.sin(a) * MANDRA_RADIUS);
    pole.castShadow = true;
    scene.add(pole);
  }

  // Прстен што свети ЗЕЛЕНО (#3da84f / светло зелено) кога има рипчиња внатре!
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf4b429,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });
  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(MANDRA_RADIUS - 0.18, MANDRA_RADIUS + 0.09, 40),
    ringMat
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.06;
  scene.add(zoneRing);

  const gateBar = new THREE.Mesh(
    new THREE.CylinderGeometry(MANDRA_RADIUS + 0.08, MANDRA_RADIUS + 0.08, 0.9, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xf5efe0,
      roughness: 0.62,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );
  gateBar.position.y = 2.5;
  scene.add(gateBar);

  // Рипчиња (златни #f4b429 + бисерно сребрени)
  const fishes = [];
  const sparkles = [];
  const goldFishMat = new THREE.MeshStandardMaterial({
    color: 0xf4b429,
    roughness: 0.24,
    metalness: 0.28,
  });
  const silverFishMat = new THREE.MeshStandardMaterial({
    color: 0xf5efe0,
    roughness: 0.2,
    metalness: 0.32,
  });

  function spawnFish() {
    const isGold = Math.random() < 0.44;
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      isGold ? goldFishMat : silverFishMat
    );
    body.scale.set(1.75, 0.78, 0.68);
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 4),
      isGold ? goldFishMat : silverFishMat
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.45;
    g.add(body, tail);

    const dir = Math.random() < 0.5 ? 1 : -1;
    g.position.set(-dir * (5.8 + Math.random() * 2.5), 0.18, (Math.random() - 0.5) * 1.8);
    if (dir < 0) g.rotation.y = Math.PI;
    g.userData = {
      dir,
      speed: FISH_BASE_SPEED + Math.random() * FISH_SPEED_VAR,
      isGold,
      phase: Math.random() * 6,
    };
    scene.add(g);
    fishes.push(g);
  }

  for (let i = 0; i < FISH_COUNT; i++) spawnFish();

  // Пријателска водна птица-помошник со крилја што мавтаат!
  const bird = new THREE.Group();
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x2c3c47, roughness: 0.7 });
  const birdBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), birdMat);
  birdBody.scale.set(1, 0.7, 1.8);
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.24), birdMat);
  leftWing.position.set(-0.42, 0.04, 0);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.24), birdMat);
  rightWing.position.set(0.42, 0.04, 0);
  bird.add(birdBody, leftWing, rightWing);
  scene.add(bird);

  function spawnCatchBurst(count) {
    const geo = new THREE.OctahedronGeometry(0.13, 0);
    for (let i = 0; i < Math.min(18, count * 5); i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xf4b429 : 0xffffff,
          transparent: true,
          opacity: 0.95,
        })
      );
      m.position.set((Math.random() - 0.5) * 2.2, 0.5, (Math.random() - 0.5) * 2.2);
      m.userData = { vx: (Math.random() - 0.5) * 3.0, vy: 1.6 + Math.random() * 2.0, life: 0.7 };
      scene.add(m);
      sparkles.push(m);
    }
  }

  let castsLeft = START_CASTS;
  let score = 0;
  let caughtTotal = 0;
  let gateAnim = 0;
  let finished = false;
  let finishTimeout = null;
  let elapsed = 0;

  function updateHUD(status, important = false) {
    onHUD({
      score: `Улов: ${caughtTotal} / ${GOAL_FISH} 🐟`,
      goal: `Обиди: ${castsLeft}`,
      time: `Поени: ${score}`,
      status,
      important,
    });
  }

  function closeMandra() {
    if (finished || gateAnim > 0 || castsLeft <= 0) return;
    castsLeft -= 1;
    gateAnim = 1.0;
    sound.playSplash();

    let caughtNow = 0;
    let ptsNow = 0;
    for (let i = fishes.length - 1; i >= 0; i--) {
      const f = fishes[i];
      const dist = Math.hypot(f.position.x, f.position.z);
      if (dist <= MANDRA_RADIUS + 0.16) {
        caughtNow += 1;
        ptsNow += f.userData.isGold ? 150 : 90;
        scene.remove(f);
        fishes.splice(i, 1);
      }
    }

    if (caughtNow > 0) {
      caughtTotal += caughtNow;
      score += ptsNow;
      sound.playCombo(Math.min(5, caughtNow));
      spawnCatchBurst(caughtNow);
      updateHUD(`Супер улов! Фати ${caughtNow} рипчиња (+${ptsNow} поени)! 🐟✨`, true);
    } else {
      sound.playGentleOops();
      updateHUD('Опс, празна ограда — почекај кругот да светне ЗЕЛЕНО! [target]', true);
    }

    while (fishes.length < FISH_COUNT) spawnFish();

    if (castsLeft === 0) {
      finished = true;
      const won = caughtTotal >= GOAL_FISH;
      const star3 = isHard ? 15 : 10;
      const star2 = isHard ? 12 : 7;
      const stars = won ? (caughtTotal >= star3 ? 3 : caughtTotal >= star2 ? 2 : 1) : 0;
      finishTimeout = setTimeout(() => {
        if (won) sound.playSuccess();
        else sound.playError();
        onFinish({
          won,
          score,
          stars,
          summary: won
            ? `Богат дојрански улов! Улови ${caughtTotal} рипчиња заедно со птиците (${score} поени)!`
            : `Улови ${caughtTotal} рипчиња — уште малку до ${GOAL_FISH}! Ајде уште еднаш!`,
        });
      }, 650);
    }
  }

  closeBtn.addEventListener('click', closeMandra);
  renderer.domElement.addEventListener('pointerdown', closeMandra);
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      closeMandra();
    }
  };
  const onResize = () => {
    const nw = canvasHost.clientWidth || 720;
    const nh = canvasHost.clientHeight || 360;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);

  updateHUD(`Улови барем ${GOAL_FISH} рипчиња — почекај кругот да светне ЗЕЛЕНО! 🎣`);

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    const pos = lakeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(
        i,
        Math.sin(vx * 0.7 + elapsed * 2.0) * 0.05 + Math.cos(vz * 0.8 - elapsed * 1.8) * 0.05
      );
    }
    pos.needsUpdate = true;

    // Птица со мавтање крилја
    bird.position.set(
      Math.cos(elapsed * 0.85) * 3.9,
      2.3 + Math.sin(elapsed * 2.5) * 0.2,
      Math.sin(elapsed * 0.85) * 3.3
    );
    bird.rotation.y = -elapsed * 0.85;
    const flap = Math.sin(elapsed * 9) * 0.45;
    leftWing.rotation.z = flap;
    rightWing.rotation.z = -flap;

    if (gateAnim > 0) {
      gateAnim = Math.max(0, gateAnim - dt * 1.7);
      gateBar.position.y = 2.5 - Math.sin(gateAnim * Math.PI) * 2.1;
    }

    let insideCount = 0;
    for (const f of fishes) {
      f.position.x += f.userData.dir * f.userData.speed * dt;
      f.position.z += Math.sin(elapsed * 2.2 + f.userData.phase) * 0.48 * dt;
      if (Math.abs(f.position.x) > 8.0) {
        f.position.x = -f.userData.dir * 7.6;
        f.position.z = (Math.random() - 0.5) * 1.8;
      }
      if (Math.hypot(f.position.x, f.position.z) <= MANDRA_RADIUS + 0.16) {
        insideCount += 1;
      }
    }

    const ready = insideCount >= 1;
    ringMat.color.setHex(insideCount >= 2 ? 0x3da84f : ready ? 0x7fd957 : 0xf4b429);
    ringMat.opacity = ready ? 0.92 : 0.5;
    liveBadge.textContent = `🐟 Во оградата: ${insideCount} ${insideCount === 1 ? 'рипче' : 'рипчиња'}`;
    liveBadge.classList.toggle('is-ready', insideCount >= 2);
    closeBtn.classList.toggle('is-ready', insideCount >= 2);

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.userData.vy -= 3.2 * dt;
      p.userData.life -= dt;
      p.material.opacity = Math.max(0, p.userData.life);
      if (p.userData.life <= 0) {
        scene.remove(p);
        sparkles.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      if (finishTimeout) clearTimeout(finishTimeout);
      renderer.domElement.removeEventListener('pointerdown', closeMandra);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
