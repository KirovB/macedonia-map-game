// Вардарски крај — „Берба во Тиквешија“ (Сончева 3D диорама за деца)
// Унифицирана балканска Toy-Diorama палета, адаптација 6–8 / 9–12 год.,
// без негативни поени и растечко купче слатко грозје во кошницата!

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createVardarHarvestGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  const GOAL_BUNCHES = isHard ? 14 : 8;
  const TOTAL_TIME = isHard ? 28 : 32;
  const SPAWN_INTERVAL = isHard ? 0.52 : 0.78;
  const HAIL_CHANCE = isHard ? 0.27 : 0.14;
  const FALL_BASE = isHard ? 3.25 : 2.15;
  const FALL_VAR = isHard ? 1.55 : 0.95;
  const CATCH_RADIUS = isHard ? 1.04 : 1.38;

  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bd6f7);
  scene.fog = new THREE.Fog(0xd4effc, 15, 36);

  const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 70);
  camera.position.set(0, 4.2, 9.8);
  camera.lookAt(0, 2.0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf6fcff, 0x5ca84c, 1.1));
  const sun = new THREE.DirectionalLight(0xfff2c9, 2.25);
  sun.position.set(7, 13, 6);
  sun.castShadow = true;
  scene.add(sun);

  // Сончева зелена тиквешка ливада (#3da84f) + далечни сончеви ридчиња и сонце (#f4b429)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 22),
    new THREE.MeshStandardMaterial({ color: 0x56b856, roughness: 0.88 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3da84f, roughness: 0.9 });
  const hill1 = new THREE.Mesh(new THREE.SphereGeometry(7.2, 16, 10), hillMat);
  hill1.scale.set(1.5, 0.45, 0.9);
  hill1.position.set(-7.5, -0.4, -12.5);
  const hill2 = new THREE.Mesh(new THREE.SphereGeometry(6.4, 16, 10), hillMat);
  hill2.scale.set(1.6, 0.42, 0.9);
  hill2.position.set(7.0, -0.5, -13.5);
  scene.add(hill1, hill2);

  // Мала топла камена куќичка од песочник (#f5efe0) во лозјето во позадина
  const cottage = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.1, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.75 })
  );
  cottage.position.set(-6.2, 1.65, -9.8);
  const cottageRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.2, 0.75, 4),
    new THREE.MeshStandardMaterial({ color: 0xe0523c, roughness: 0.65 })
  );
  cottageRoof.position.set(-6.2, 2.55, -9.8);
  cottageRoof.rotation.y = Math.PI / 4;
  scene.add(cottage, cottageRoof);

  // Златно тиквешко сонце на небото
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xf4b429 })
  );
  sunDisc.position.set(8.2, 8.2, -16);
  scene.add(sunDisc);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x8f6338, roughness: 0.82 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3da84f, roughness: 0.8 });

  const beam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.22, 0.26), postMat);
  beam.position.set(0, 6.2, 0);
  scene.add(beam);
  for (const px of [-5.2, -1.8, 1.8, 5.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6.4, 8), postMat);
    post.position.set(px, 3.1, -0.4);
    scene.add(post);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.12, 0), leafMat);
    canopy.scale.set(1.6, 0.46, 0.9);
    canopy.position.set(px, 6.38, -0.1);
    scene.add(canopy);
  }

  // Плетена кошница со златен обрач (#f4b429) и видливо купче гроздови!
  const basket = new THREE.Group();
  const basketScaleX = isHard ? 0.94 : 1.1;
  const tub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95 * basketScaleX, 0.7 * basketScaleX, 0.85, 16),
    new THREE.MeshStandardMaterial({ color: 0xc28542, roughness: 0.72 })
  );
  tub.position.y = 0.45;
  tub.castShadow = true;
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.93 * basketScaleX, 0.055, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xf4b429, roughness: 0.3, metalness: 0.42 })
  );
  hoop.rotation.x = Math.PI / 2;
  hoop.position.y = 0.78;
  const pileMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.7 * basketScaleX, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0x99265a, roughness: 0.35 })
  );
  pileMesh.scale.set(1, 0.45, 1);
  pileMesh.position.y = 0.55;
  pileMesh.visible = false;
  basket.add(tub, hoop, pileMesh);
  scene.add(basket);

  const vranecMat = new THREE.MeshStandardMaterial({ color: 0x992259, roughness: 0.25, metalness: 0.1 });
  const smedMat = new THREE.MeshStandardMaterial({ color: 0xd9df38, roughness: 0.28 });
  const hailMat = new THREE.MeshStandardMaterial({
    color: 0xdcf6ff,
    emissive: 0x1ca3d4,
    emissiveIntensity: 0.35,
    roughness: 0.18,
  });
  const berryGeo = new THREE.SphereGeometry(0.16, 8, 8);

  function createCluster(kind) {
    const g = new THREE.Group();
    if (kind === 'hail') {
      const ice = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), hailMat);
      g.add(ice);
    } else {
      const mat = kind === 'vranec' ? vranecMat : smedMat;
      const offsets = [
        [0, 0.17, 0],
        [-0.15, 0.04, 0.05],
        [0.15, 0.04, -0.04],
        [0, -0.09, 0.1],
        [-0.11, -0.15, -0.05],
        [0.11, -0.15, 0.04],
        [0, -0.28, 0],
      ];
      for (const [ox, oy, oz] of offsets) {
        const b = new THREE.Mesh(berryGeo, mat);
        b.position.set(ox, oy, oz);
        b.castShadow = true;
        g.add(b);
      }
    }
    return g;
  }

  const falling = [];
  const sparkles = [];
  let basketX = 0;
  let targetX = 0;
  let bounceTimer = 0;
  let wobbleTimer = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let bunches = 0;
  let timeLeft = TOTAL_TIME;
  let spawnTimer = 0.35;
  let finished = false;
  let elapsed = 0;

  function spawnCatchSparkles(x, isPurple) {
    const geo = new THREE.OctahedronGeometry(0.1, 0);
    const col = isPurple ? 0xd94c8c : 0xf4b429;
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
      );
      m.position.set(x + (Math.random() - 0.5) * 0.8, 0.95, 0);
      m.userData = { vx: (Math.random() - 0.5) * 2.8, vy: 1.4 + Math.random() * 1.5, life: 0.55 };
      scene.add(m);
      sparkles.push(m);
    }
  }

  function updateHUD(status, important = false) {
    onHUD({
      score: `Гроздови: ${bunches} / ${GOAL_BUNCHES}`,
      goal: `Поени: ${score}`,
      time: `⏱️ ${Math.ceil(timeLeft)}с`,
      status,
      important,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const star3 = isHard ? 20 : 13;
    const star2 = isHard ? 17 : 10;
    const stars = won ? (bunches >= star3 ? 3 : bunches >= star2 ? 2 : 1) : 0;
    if (won) sound.playSuccess();
    else sound.playError();
    onFinish({ won, score, stars, summary });
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  };
  const onPointerMove = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetX = Math.max(-4.5, Math.min(4.5, nx * 5.0));
  };
  const onResize = () => {
    const nw = container.clientWidth || 720;
    const nh = container.clientHeight || 440;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerMove);
  window.addEventListener('resize', onResize);

  updateHUD(`Фати барем ${GOAL_BUNCHES} слатки гроздови 🍇 и пази се од ладниот град ❄️!`);

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        const won = bunches >= GOAL_BUNCHES;
        finishGame(
          won,
          won
            ? `Слатка берба во Тиквешија! Набра ${bunches} сочни гроздови (${score} поени)!`
            : `Собра ${bunches} гроздови — уште малку до ${GOAL_BUNCHES}! Обиди се пак!`
        );
      }

      const moveSpeed = isHard ? 10.2 : 9.0;
      if (keys.left) targetX = Math.max(-4.5, targetX - moveSpeed * dt);
      if (keys.right) targetX = Math.min(4.5, targetX + moveSpeed * dt);
      basketX += (targetX - basketX) * Math.min(1, dt * 10);
      basket.position.x = basketX;

      if (bounceTimer > 0) {
        bounceTimer = Math.max(0, bounceTimer - dt * 4);
        const s = 1 + Math.sin(bounceTimer * Math.PI) * 0.14;
        basket.scale.set(s, 2 - s, s);
      } else {
        basket.scale.set(1, 1, 1);
      }

      if (wobbleTimer > 0) {
        wobbleTimer = Math.max(0, wobbleTimer - dt * 3);
        basket.rotation.z = Math.sin(wobbleTimer * Math.PI * 4) * 0.22;
      } else {
        basket.rotation.z = 0;
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const roll = Math.random();
        const kind = roll < HAIL_CHANCE ? 'hail' : roll < 0.65 ? 'vranec' : 'smederevka';
        const mesh = createCluster(kind);
        mesh.position.set((Math.random() - 0.5) * 8.2, 6.0, 0);
        mesh.userData = { kind, vy: FALL_BASE + Math.random() * FALL_VAR };
        scene.add(mesh);
        falling.push(mesh);
        spawnTimer = SPAWN_INTERVAL;
      }

      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        f.position.y -= f.userData.vy * dt;
        f.rotation.y += dt * 1.6;

        if (
          f.position.y <= 1.0 &&
          f.position.y >= 0.2 &&
          Math.abs(f.position.x - basketX) < CATCH_RADIUS
        ) {
          scene.remove(f);
          falling.splice(i, 1);
          if (f.userData.kind === 'hail') {
            wobbleTimer = 1.0;
            sound.playGentleOops();
            updateHUD('Брр, ладно ледено топче! ❄️ Продолжи со гроздовите!', true);
          } else {
            const pts = f.userData.kind === 'vranec' ? 100 : 80;
            score += pts;
            bunches += 1;
            bounceTimer = 1.0;
            pileMesh.visible = true;
            pileMesh.position.y = Math.min(0.84, 0.5 + bunches * 0.025);
            sound.playCombo(bunches % 6);
            spawnCatchSparkles(basketX, f.userData.kind === 'vranec');
            updateHUD(
              f.userData.kind === 'vranec'
                ? 'Ммм, сладок Вранец! 🍇 +100'
                : 'Сончева Смедеревка! ☀️ +80',
              true
            );
          }
          continue;
        }

        if (f.position.y < -0.3) {
          scene.remove(f);
          falling.splice(i, 1);
        }
      }

      if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) {
        updateHUD();
      }
    }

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
