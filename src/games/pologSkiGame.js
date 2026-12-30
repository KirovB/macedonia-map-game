// Полошки крај — „Спуст од Шар Планина“ (Весела 3D ски-игра за деца)
// Пријателска брзина, широки порти, златен светлечки знак на следната порта и снежни искри!

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createPologSkiGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x98d6fa);
  scene.fog = new THREE.FogExp2(0xd6effd, 0.018);

  const camera = new THREE.PerspectiveCamera(52, w / h, 0.1, 100);
  camera.position.set(0, 4.4, 7.6);
  camera.lookAt(0, 0.8, -5);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8db8d9, 1.05));
  const sun = new THREE.DirectionalLight(0xfff8e8, 2.0);
  sun.position.set(10, 15, 6);
  sun.castShadow = true;
  scene.add(sun);

  const slope = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 72),
    new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.68 })
  );
  slope.rotation.x = -Math.PI / 2;
  slope.receiveShadow = true;
  scene.add(slope);

  // Весел скијач
  const skier = new THREE.Group();
  const skiMat = new THREE.MeshStandardMaterial({ color: 0xe0523c, roughness: 0.35 });
  for (const sx of [-0.18, 0.18]) {
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.45), skiMat);
    ski.position.set(sx, 0.04, 0);
    skier.add(ski);
  }
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.85, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e8eb3, roughness: 0.55 })
  );
  torso.position.y = 0.62;
  torso.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7dec7, roughness: 0.6 })
  );
  head.position.y = 1.2;
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshStandardMaterial({ color: 0xf4b429, roughness: 0.3 })
  );
  helmet.position.y = 1.24;
  skier.add(torso, head, helmet);
  skier.position.set(0, 0, 2.5);
  scene.add(skier);

  // Снегулки
  const snowCount = 140;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 18;
    snowPos[i * 3 + 1] = Math.random() * 9;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(
    new THREE.Points(
      snowGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.88 })
    )
  );

  const gates = [];
  const trees = [];
  const sparkles = [];
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2d7d47, roughness: 0.82 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x734d2c, roughness: 0.88 });
  let lastGateX = 0;

  function spawnGate(zPos, isRed) {
    const g = new THREE.Group();
    // Ограничена разлика меѓу последователни порти за децата секогаш да стигнат!
    const delta = (Math.random() - 0.5) * 4.4;
    const x = Math.max(-3.2, Math.min(3.2, lastGateX + delta));
    lastGateX = x;

    const poleMat = new THREE.MeshStandardMaterial({
      color: isRed ? 0xe0523c : 0x1e8eb3,
      roughness: 0.35,
    });
    for (const dx of [-1.55, 1.55]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.85, 8), poleMat);
      pole.position.set(dx, 0.92, 0);
      pole.castShadow = true;
      g.add(pole);
    }
    const bannerMat = new THREE.MeshStandardMaterial({
      color: isRed ? 0xe0523c : 0x1e8eb3,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    const flag = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.32, 0.07), bannerMat);
    flag.position.set(0, 1.72, 0);
    g.add(flag);
    g.position.set(x, 0, zPos);
    g.userData = { passed: false, bannerMat };
    scene.add(g);
    gates.push(g);
  }

  function spawnTree(zPos) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (5.2 + Math.random() * 6.0);
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.8, 6), trunkMat);
    trunk.position.y = 0.4;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.5, 7), pineMat);
    crown.position.y = 1.9;
    crown.castShadow = true;
    tree.add(trunk, crown);
    tree.position.set(x, 0, zPos);
    scene.add(tree);
    trees.push(tree);
  }

  function spawnGateSparkles(x, z) {
    const geo = new THREE.OctahedronGeometry(0.12, 0);
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd23f : 0x45d66b, transparent: true, opacity: 0.95 })
      );
      m.position.set(x + (Math.random() - 0.5) * 1.4, 1.0, z);
      m.userData = { vx: (Math.random() - 0.5) * 3.2, vy: 1.5 + Math.random() * 1.8, life: 0.65 };
      scene.add(m);
      sparkles.push(m);
    }
  }

  for (let i = 0; i < 5; i++) spawnGate(-11 - i * 9.5, i % 2 === 0);
  for (let i = 0; i < 16; i++) spawnTree(-4 - i * 3.2);

  let skierX = 0;
  let targetX = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let passedGates = 0;
  const TOTAL_GATES = 10;
  let spawnedGates = 5;
  let finished = false;
  let timeLeft = 32;

  function updateHUD(status, important = false) {
    onHUD({
      score: `Поени: ${score}`,
      goal: `Порти: ${passedGates} / ${TOTAL_GATES}`,
      time: `⏱️ ${Math.ceil(timeLeft)}с`,
      status,
      important,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const stars = won ? (passedGates >= 10 ? 3 : passedGates >= 7 ? 2 : 1) : 0;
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

  updateHUD('Помини низ светлечката порта пред тебе! ⛷️');

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());

    const sp = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      sp[i * 3 + 1] -= 2.0 * dt;
      sp[i * 3 + 2] += 3.5 * dt;
      if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] = 8.5;
      if (sp[i * 3 + 2] > 10) sp[i * 3 + 2] = -18;
    }
    snowGeo.attributes.position.needsUpdate = true;

    if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        const won = passedGates >= 5;
        finishGame(
          won,
          won
            ? `Весело скијање на Шар Планина! Помина ${passedGates} порти со ${score} поени!`
            : `Помина ${passedGates} порти — пробај уште еднаш да фатиш барем 5!`
        );
      }

      if (keys.left) targetX = Math.max(-4.3, targetX - 8.2 * dt);
      if (keys.right) targetX = Math.min(4.3, targetX + 8.2 * dt);

      const prevX = skierX;
      skierX += (targetX - skierX) * Math.min(1, dt * 8.5);
      skier.position.x = skierX;
      skier.rotation.z = -(skierX - prevX) * 2.6;
      skier.rotation.y = -(skierX - prevX) * 1.2;

      const speed = 8.8 + passedGates * 0.22;

      for (const t of trees) {
        t.position.z += speed * dt;
        if (t.position.z > 8) t.position.z = -46;
      }

      // Најди ја најблиската следна порта и истакни ја со златен сјај!
      let nextGate = null;
      let bestZ = -999;
      for (const g of gates) {
        if (!g.userData.passed && g.position.z < skier.position.z && g.position.z > bestZ) {
          bestZ = g.position.z;
          nextGate = g;
        }
      }

      for (let i = gates.length - 1; i >= 0; i--) {
        const g = gates[i];
        g.position.z += speed * dt;

        if (!g.userData.passed) {
          if (g === nextGate) {
            g.userData.bannerMat.emissive.setHex(0xffc933);
            g.userData.bannerMat.emissiveIntensity = 0.55;
          } else {
            g.userData.bannerMat.emissiveIntensity = 0;
          }
        }

        if (!g.userData.passed && g.position.z >= skier.position.z - 0.35) {
          g.userData.passed = true;
          if (Math.abs(g.position.x - skierX) < 1.65) {
            passedGates += 1;
            score += 100;
            g.userData.bannerMat.color.setHex(0x35c962);
            g.userData.bannerMat.emissive.setHex(0x28a84e);
            g.userData.bannerMat.emissiveIntensity = 0.6;
            sound.playCombo(passedGates % 6);
            spawnGateSparkles(g.position.x, g.position.z);
            updateHUD(`Супер слалом! ✨ (${passedGates}/${TOTAL_GATES})`, true);
            if (passedGates >= TOTAL_GATES) {
              finishGame(
                true,
                `Шампионски спуст на Попова Шапка! Ги помина сите ${TOTAL_GATES} порти со ${score} поени!`
              );
            }
          } else {
            sound.playGentleOops();
            updateHUD('Опс, следната порта е твоја! ⛷️', true);
          }
        }

        if (g.position.z > 9) {
          scene.remove(g);
          gates.splice(i, 1);
          spawnedGates += 1;
          spawnGate(-38, spawnedGates % 2 === 0);
        }
      }

      if (Math.floor(timeLeft * 2) !== Math.floor((timeLeft + dt) * 2)) {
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
