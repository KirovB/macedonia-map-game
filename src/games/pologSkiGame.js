// Полошки регион — „Спуст од Шар Планина“ (3D Three.js)
// Алпски слалом на Попова Шапка низ 3D борови, порти и снежен прав.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createPologSkiGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88adc7);
  scene.fog = new THREE.FogExp2(0x9abbd1, 0.025);

  const camera = new THREE.PerspectiveCamera(54, w / h, 0.1, 100);
  camera.position.set(0, 4.4, 7.6);
  camera.lookAt(0, 0.8, -5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf0f8ff, 0x5d768a, 0.95));
  const sun = new THREE.DirectionalLight(0xfff6e5, 2.0);
  sun.position.set(10, 14, 6);
  sun.castShadow = true;
  scene.add(sun);

  // Снежна патека
  const slope = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 70),
    new THREE.MeshStandardMaterial({ color: 0xeaf2f7, roughness: 0.72 })
  );
  slope.rotation.x = -Math.PI / 2;
  slope.receiveShadow = true;
  scene.add(slope);

  // Скијач
  const skier = new THREE.Group();
  const skiMat = new THREE.MeshStandardMaterial({ color: 0xb8332a, roughness: 0.4 });
  for (const sx of [-0.18, 0.18]) {
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 1.45), skiMat);
    ski.position.set(sx, 0.04, 0);
    skier.add(ski);
  }
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.85, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e4d6b, roughness: 0.65 })
  );
  torso.position.y = 0.62;
  torso.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf0d5be, roughness: 0.6 })
  );
  head.position.y = 1.2;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: 0xd99f38, roughness: 0.35 })
  );
  helmet.position.y = 1.24;
  skier.add(torso, head, helmet);
  skier.position.set(0, 0, 2.5);
  scene.add(skier);

  // Снегулки
  const snowCount = 160;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 18;
    snowPos[i * 3 + 1] = Math.random() * 9;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.14, transparent: true, opacity: 0.85 })
  );
  scene.add(snowPoints);

  const gates = [];
  const trees = [];
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x224a34, roughness: 0.9 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x543822, roughness: 0.9 });

  function spawnGate(zPos, isRed) {
    const g = new THREE.Group();
    const x = (Math.random() - 0.5) * 6.8;
    const poleMat = new THREE.MeshStandardMaterial({
      color: isRed ? 0xc43129 : 0x1e6091,
      roughness: 0.4,
    });
    for (const dx of [-1.25, 1.25]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 8), poleMat);
      pole.position.set(dx, 0.85, 0);
      pole.castShadow = true;
      g.add(pole);
    }
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 0.05), poleMat);
    flag.position.set(0, 1.55, 0);
    g.add(flag);
    g.position.set(x, 0, zPos);
    g.userData = { passed: false };
    scene.add(g);
    gates.push(g);
  }

  function spawnTree(zPos) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (4.9 + Math.random() * 6.5);
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.8, 6), trunkMat);
    trunk.position.y = 0.4;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.5, 7), pineMat);
    crown.position.y = 1.9;
    crown.castShadow = true;
    tree.add(trunk, crown);
    tree.position.set(x, 0, zPos);
    scene.add(tree);
    trees.push(tree);
  }

  for (let i = 0; i < 6; i++) {
    spawnGate(-10 - i * 8, i % 2 === 0);
  }
  for (let i = 0; i < 18; i++) {
    spawnTree(-4 - i * 3);
  }

  let skierX = 0;
  let targetX = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let passedGates = 0;
  const TOTAL_GATES = 14;
  let spawnedGates = 6;
  let finished = false;
  let timeLeft = 30;

  function updateHUD(status = 'Помини низ црвените и сините порти!') {
    onHUD({
      score: `Поени: ${score}`,
      goal: `Порти: ${passedGates} / ${TOTAL_GATES}`,
      time: `Време: ${Math.ceil(timeLeft)}с`,
      status,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const stars = won ? (passedGates >= 12 ? 3 : passedGates >= 9 ? 2 : 1) : 0;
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

    // Паѓање снег
    const sp = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      sp[i * 3 + 1] -= 2.4 * dt;
      sp[i * 3 + 2] += 4.5 * dt;
      if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] = 8.5;
      if (sp[i * 3 + 2] > 10) sp[i * 3 + 2] = -18;
    }
    snowGeo.attributes.position.needsUpdate = true;

    if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        const won = passedGates >= 6;
        finishGame(
          won,
          won
            ? `Одличен спуст од Шар Планина! Помина ${passedGates} слаломски порти (${score} поени).`
            : `Помина само ${passedGates} порти. Обиди се повторно за подобар слалом!`
        );
      }

      if (keys.left) targetX = Math.max(-4.5, targetX - 8.5 * dt);
      if (keys.right) targetX = Math.min(4.5, targetX + 8.5 * dt);

      const prevX = skierX;
      skierX += (targetX - skierX) * Math.min(1, dt * 8.5);
      skier.position.x = skierX;
      skier.rotation.z = -(skierX - prevX) * 3.0;
      skier.rotation.y = -(skierX - prevX) * 1.4;

      const speed = 13.5 + passedGates * 0.35;

      for (const t of trees) {
        t.position.z += speed * dt;
        if (t.position.z > 8) {
          t.position.z = -46;
        }
      }

      for (let i = gates.length - 1; i >= 0; i--) {
        const g = gates[i];
        g.position.z += speed * dt;

        if (!g.userData.passed && g.position.z >= skier.position.z - 0.35) {
          g.userData.passed = true;
          if (Math.abs(g.position.x - skierX) < 1.38) {
            passedGates += 1;
            score += 100;
            sound.playCoin();
            updateHUD(`Чиста порта! (${passedGates}/${TOTAL_GATES})`);
            if (passedGates >= TOTAL_GATES) {
              finishGame(
                true,
                `Шампионски спуст на Попова Шапка! Ги освои сите ${TOTAL_GATES} порти со ${score} поени.`
              );
            }
          } else {
            sound.playError();
            updateHUD('Пропуштена порта — насочи се кон следната!');
          }
        }

        if (g.position.z > 9) {
          scene.remove(g);
          gates.splice(i, 1);
          spawnedGates += 1;
          spawnGate(-40, spawnedGates % 2 === 0);
        }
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
