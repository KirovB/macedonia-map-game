// Охридски крај — „Ловец на Охридски Бисери“ (Сончева 3D пловидба за деца)
// Тиркизно езеро, бела пена околу карпите, 1.5с заштита по удар и златни искри.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createOhridPearlGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8bd3f7);
  scene.fog = new THREE.FogExp2(0xc7ecfd, 0.02);

  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 90);
  camera.position.set(0, 5.2, 8.2);
  camera.lookAt(0, 0.2, -3);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf0fbff, 0x2b85a8, 1.05));
  const sun = new THREE.DirectionalLight(0xfff4d6, 2.2);
  sun.position.set(-7, 12, -10);
  sun.castShadow = true;
  scene.add(sun);

  // Сончево тиркизно Охридско Езеро
  const lakeGeo = new THREE.PlaneGeometry(36, 50, 36, 40);
  lakeGeo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(
    lakeGeo,
    new THREE.MeshStandardMaterial({ color: 0x1ca3d4, roughness: 0.12, metalness: 0.26 })
  );
  lake.receiveShadow = true;
  scene.add(lake);

  // Зелена Галичица и Св. Јован Канео на хоризонтот
  const cliff = new THREE.Mesh(
    new THREE.ConeGeometry(8.5, 5.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x4e9655, roughness: 0.9 })
  );
  cliff.position.set(-6.5, 2.2, -26);
  scene.add(cliff);

  const church = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.15, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xf5e5cc, roughness: 0.7 })
  );
  church.position.set(-5.1, 4.1, -24.5);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 0.6, 4),
    new THREE.MeshStandardMaterial({ color: 0xd95036, roughness: 0.6 })
  );
  roof.position.set(-5.1, 4.95, -24.5);
  roof.rotation.y = Math.PI / 4;
  scene.add(church, roof);

  // Дрвено охридско кајче
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.38, 2.3),
    new THREE.MeshStandardMaterial({ color: 0xa66332, roughness: 0.72 })
  );
  hull.position.y = 0.22;
  hull.castShadow = true;
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(0.56, 0.85, 4),
    new THREE.MeshStandardMaterial({ color: 0x8f5228, roughness: 0.72 })
  );
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.24, -1.52);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe478, emissive: 0xf2b029, emissiveIntensity: 0.9 })
  );
  lantern.position.set(0, 0.54, -1.05);
  boat.add(hull, bow, lantern);
  boat.position.set(0, 0, 2.6);
  scene.add(boat);

  const items = [];
  const sparkles = [];
  const pearlGeo = new THREE.SphereGeometry(0.36, 16, 16);
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffe296,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.32,
  });
  const rockGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7c7063, roughness: 0.9 });
  const foamGeo = new THREE.RingGeometry(0.52, 0.78, 18);
  foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  function spawnItem() {
    const isRock = Math.random() < 0.23;
    const laneX = (Math.random() - 0.5) * 8.0;
    let obj;
    if (isRock) {
      obj = new THREE.Group();
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.y = 0.24;
      rock.castShadow = true;
      const foam = new THREE.Mesh(foamGeo, foamMat);
      foam.position.y = 0.06;
      obj.add(rock, foam);
      obj.position.set(laneX, 0, -22);
    } else {
      obj = new THREE.Mesh(pearlGeo, pearlMat);
      obj.position.set(laneX, 0.5, -22);
      obj.castShadow = true;
    }
    obj.userData = { type: isRock ? 'rock' : 'pearl', phase: Math.random() * 6 };
    scene.add(obj);
    items.push(obj);
  }

  function spawnPearlBurst(x, z) {
    const g = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffffff : 0xffdf6b, transparent: true, opacity: 0.95 })
      );
      m.position.set(x, 0.55, z);
      m.userData = { vx: (Math.random() - 0.5) * 3.4, vy: 1.4 + Math.random() * 1.8, life: 0.65 };
      scene.add(m);
      sparkles.push(m);
    }
  }

  let boatX = 0;
  let targetX = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let pearls = 0;
  const GOAL_PEARLS = 5;
  let lives = 3;
  let invulnTimer = 0;
  let timeLeft = 30;
  let spawnTimer = 0.35;
  let finished = false;
  let elapsed = 0;

  function updateHUD(status, important = false) {
    onHUD({
      score: `Бисери: ${pearls} / ${GOAL_PEARLS}`,
      goal: `Срца: ${'❤️'.repeat(lives)}${'🤍'.repeat(3 - lives)}`,
      time: `⏱️ ${Math.ceil(timeLeft)}с`,
      status,
      important,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const stars = won ? (pearls >= 12 ? 3 : pearls >= 8 ? 2 : 1) : 0;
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
    targetX = Math.max(-4.3, Math.min(4.3, nx * 4.8));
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

  updateHUD('Собери барем 5 светкави охридски бисери! ✨');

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
      pos.setY(i, Math.sin(vx * 0.65 + elapsed * 2.0) * 0.07 + Math.cos(vz * 0.5 + elapsed * 2.4) * 0.07);
    }
    pos.needsUpdate = true;

    if (!finished) {
      timeLeft -= dt;
      if (invulnTimer > 0) {
        invulnTimer = Math.max(0, invulnTimer - dt);
        boat.visible = Math.floor(elapsed * 14) % 2 === 0;
      } else {
        boat.visible = true;
      }

      if (timeLeft <= 0) {
        timeLeft = 0;
        const won = pearls >= GOAL_PEARLS;
        finishGame(
          won,
          won
            ? `Прекрасна пловидба! Собра ${pearls} охридски бисери (${score} поени)!`
            : `Собра ${pearls} бисери — уште малку до ${GOAL_PEARLS}! Ајде уште една пловидба!`
        );
      }

      if (keys.left) targetX = Math.max(-4.3, targetX - 7.8 * dt);
      if (keys.right) targetX = Math.min(4.3, targetX + 7.8 * dt);

      const prevX = boatX;
      boatX += (targetX - boatX) * Math.min(1, dt * 8.5);
      boat.position.x = boatX;
      boat.position.y = Math.sin(elapsed * 3.0) * 0.07;
      boat.rotation.z = -(boatX - prevX) * 2.2;
      boat.rotation.x = Math.sin(elapsed * 2.2) * 0.04;

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = 0.72;
      }

      const speed = 7.6 + (30 - timeLeft) * 0.09;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.position.z += speed * dt;
        const isPearl = it.userData.type === 'pearl';
        if (isPearl) {
          it.position.y = 0.5 + Math.sin(elapsed * 4 + it.userData.phase) * 0.12;
          it.rotation.y += dt * 2;
        }

        const dx = Math.abs(it.position.x - boatX);
        const dz = Math.abs(it.position.z - boat.position.z);
        const hit = isPearl ? dx < 1.25 && dz < 1.55 : dx < 0.68 && dz < 1.05;

        if (hit) {
          scene.remove(it);
          items.splice(i, 1);
          if (isPearl) {
            pearls += 1;
            score += 100;
            sound.playCombo(pearls % 6);
            spawnPearlBurst(boatX, boat.position.z - 0.5);
            updateHUD(`Сјаен бисер! ✨ (${pearls} собрани)`, true);
          } else if (invulnTimer <= 0) {
            lives -= 1;
            invulnTimer = 1.5;
            sound.playGentleOops();
            updateHUD('Опс, карпичка! Внимавај на белата пена 🌊', true);
            if (lives <= 0) {
              finishGame(false, 'Кајчето чукна во карпите, но веќе одлично пловиш! Обиди се пак!');
            }
          }
          continue;
        }

        if (it.position.z > 8) {
          scene.remove(it);
          items.splice(i, 1);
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
