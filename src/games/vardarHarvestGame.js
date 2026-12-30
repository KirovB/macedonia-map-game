// Вардарски регион — „Берба во Тиквешија“ (3D Three.js)
// Собирање зрели гроздови Вранец и Смедеревка во дабова кошница низ сончевите лозја.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createVardarHarvestGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2a241c);
  scene.fog = new THREE.Fog(0x2a241c, 12, 30);

  const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 70);
  camera.position.set(0, 4.2, 9.8);
  camera.lookAt(0, 2.0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffe7c4, 0x3b2c1d, 0.85));
  const sun = new THREE.DirectionalLight(0xffcb80, 2.2);
  sun.position.set(7, 11, 6);
  sun.castShadow = true;
  scene.add(sun);

  // Земја и лозови шпалири
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 16),
    new THREE.MeshStandardMaterial({ color: 0x4b3f2b, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x634529, roughness: 0.88 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4e7032, roughness: 0.85 });

  // Горна дрвена пергола од лозје
  const beam = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 0.22), postMat);
  beam.position.set(0, 6.2, 0);
  scene.add(beam);
  for (const px of [-5.2, -1.8, 1.8, 5.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 6.4, 8), postMat);
    post.position.set(px, 3.1, -0.4);
    scene.add(post);
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), leafMat);
    canopy.scale.set(1.6, 0.45, 0.9);
    canopy.position.set(px, 6.35, -0.1);
    scene.add(canopy);
  }

  // Дабова кошница на играчот
  const basket = new THREE.Group();
  const tub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.65, 0.82, 16),
    new THREE.MeshStandardMaterial({ color: 0x7c4e24, roughness: 0.76 })
  );
  tub.position.y = 0.45;
  tub.castShadow = true;
  const hoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.045, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xc29842, roughness: 0.4, metalness: 0.6 })
  );
  hoop.rotation.x = Math.PI / 2;
  hoop.position.y = 0.72;
  basket.add(tub, hoop);
  scene.add(basket);

  // Фабрика за 3D грозд
  const vranecMat = new THREE.MeshStandardMaterial({ color: 0x5c142d, roughness: 0.28, metalness: 0.15 });
  const smedMat = new THREE.MeshStandardMaterial({ color: 0xb7bf43, roughness: 0.32 });
  const hailMat = new THREE.MeshStandardMaterial({ color: 0x9aa8b2, roughness: 0.45 });
  const berryGeo = new THREE.SphereGeometry(0.14, 8, 8);

  function createCluster(kind) {
    const g = new THREE.Group();
    if (kind === 'hail') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), hailMat);
      g.add(rock);
    } else {
      const mat = kind === 'vranec' ? vranecMat : smedMat;
      const offsets = [
        [0, 0.16, 0],
        [-0.14, 0.04, 0.05],
        [0.14, 0.04, -0.04],
        [0, -0.08, 0.1],
        [-0.1, -0.14, -0.05],
        [0.1, -0.14, 0.04],
        [0, -0.26, 0],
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
  let basketX = 0;
  let targetX = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let bunches = 0;
  let timeLeft = 30;
  let spawnTimer = 0.3;
  let finished = false;
  let elapsed = 0;

  function updateHUD(status = 'Собирај Вранец (+100) и Смедеревка (+80), избегнувај град!') {
    onHUD({
      score: `Берба: ${bunches} грозда (${score} п.)`,
      goal: `Цел: 12 грозда`,
      time: `Време: ${Math.ceil(timeLeft)}с`,
      status,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const stars = won ? (score >= 1600 ? 3 : score >= 1100 ? 2 : 1) : 0;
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

  updateHUD();

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        const won = bunches >= 10;
        finishGame(
          won,
          won
            ? `Богата тиквешка берба! Набра ${bunches} зрели гроздови со ${score} поени.`
            : `Собра ${bunches} гроздови. Потребни се барем 10 за успешна берба!`
        );
      }

      if (keys.left) targetX = Math.max(-4.5, targetX - 9.0 * dt);
      if (keys.right) targetX = Math.min(4.5, targetX + 9.0 * dt);
      basketX += (targetX - basketX) * Math.min(1, dt * 10);
      basket.position.x = basketX;

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        const roll = Math.random();
        const kind = roll < 0.24 ? 'hail' : roll < 0.68 ? 'vranec' : 'smederevka';
        const mesh = createCluster(kind);
        mesh.position.set((Math.random() - 0.5) * 8.4, 6.0, 0);
        mesh.userData = { kind, vy: 3.6 + Math.random() * 1.9 };
        scene.add(mesh);
        falling.push(mesh);
        spawnTimer = 0.58;
      }

      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        f.position.y -= f.userData.vy * dt;
        f.rotation.y += dt * 1.6;

        if (f.position.y <= 0.95 && f.position.y >= 0.2 && Math.abs(f.position.x - basketX) < 1.05) {
          scene.remove(f);
          falling.splice(i, 1);
          if (f.userData.kind === 'hail') {
            score = Math.max(0, score - 120);
            sound.playError();
            updateHUD('Град падна во кошницата! -120 поени');
          } else {
            const pts = f.userData.kind === 'vranec' ? 100 : 80;
            score += pts;
            bunches += 1;
            sound.playCoin();
            updateHUD(
              f.userData.kind === 'vranec'
                ? 'Зрел Вранец! +100 поени'
                : 'Сончева Смедеревка! +80 поени'
            );
          }
          continue;
        }

        if (f.position.y < -0.3) {
          scene.remove(f);
          falling.splice(i, 1);
        }
      }

      if (Math.floor(elapsed * 3) !== Math.floor((elapsed - dt) * 3)) {
        updateHUD();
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
