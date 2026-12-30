// Југоисточен регион — „Рибар на Дојранско Езеро“ (3D Three.js)
// Традиционален дојрански риболов со трскени мандри и водни птици.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createSoutheastDojranGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b3332);
  scene.fog = new THREE.FogExp2(0x1b3332, 0.03);

  const camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 80);
  camera.position.set(0, 7.6, 8.2);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffe6bd, 0x1c3d38, 0.9));
  const sun = new THREE.DirectionalLight(0xffcf88, 2.2);
  sun.position.set(8, 12, -5);
  sun.castShadow = true;
  scene.add(sun);

  // Дојранско Езеро
  const lakeGeo = new THREE.PlaneGeometry(30, 24, 30, 24);
  lakeGeo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(
    lakeGeo,
    new THREE.MeshStandardMaterial({ color: 0x1a6864, roughness: 0.16, metalness: 0.28 })
  );
  lake.receiveShadow = true;
  scene.add(lake);

  // Трскена мандра (кружна ограда во центарот со влезна порта)
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x8f7748, roughness: 0.9 });
  const mandraRadius = 2.05;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    // Оставаме влезен отвор на левата и десната страна (близу a=0 и a=PI)
    if (Math.abs(Math.sin(a)) < 0.34) continue;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.3, 6), reedMat);
    pole.position.set(Math.cos(a) * mandraRadius, 0.55, Math.sin(a) * mandraRadius);
    pole.castShadow = true;
    scene.add(pole);
  }

  // Воден прстен што ја означува зоната за улов
  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(mandraRadius - 0.12, mandraRadius + 0.05, 40),
    new THREE.MeshBasicMaterial({ color: 0xe8c468, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.05;
  scene.add(zoneRing);

  // Подвижна трскена порта што се спушта при затворање
  const gateBar = new THREE.Mesh(
    new THREE.CylinderGeometry(mandraRadius + 0.08, mandraRadius + 0.08, 0.9, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xc29e52,
      roughness: 0.75,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  gateBar.position.y = 2.4;
  scene.add(gateBar);

  // Јато риби (златен крап и сребрена перкија)
  const fishes = [];
  const goldFishMat = new THREE.MeshStandardMaterial({ color: 0xe89c38, roughness: 0.3, metalness: 0.35 });
  const silverFishMat = new THREE.MeshStandardMaterial({ color: 0xcbdbe0, roughness: 0.25, metalness: 0.45 });

  function spawnFish() {
    const isGold = Math.random() < 0.38;
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      isGold ? goldFishMat : silverFishMat
    );
    body.scale.set(1.7, 0.75, 0.65);
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.3, 4),
      isGold ? goldFishMat : silverFishMat
    );
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.4;
    g.add(body, tail);

    const dir = Math.random() < 0.5 ? 1 : -1;
    g.position.set(-dir * (6.2 + Math.random() * 2.5), 0.16, (Math.random() - 0.5) * 1.9);
    if (dir < 0) g.rotation.y = Math.PI;
    g.userData = {
      dir,
      speed: 2.3 + Math.random() * 2.2,
      isGold,
      phase: Math.random() * 6,
    };
    scene.add(g);
    fishes.push(g);
  }

  for (let i = 0; i < 9; i++) spawnFish();

  // Водна птица што кружи и помага во риболовот
  const bird = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.65, 5),
    new THREE.MeshStandardMaterial({ color: 0x222628, roughness: 0.8 })
  );
  bird.rotation.x = Math.PI / 2;
  scene.add(bird);

  let castsLeft = 7;
  let score = 0;
  let caughtTotal = 0;
  let gateAnim = 0;
  let finished = false;
  let elapsed = 0;

  function updateHUD(status = 'Затвори ја мандрата кога јатото е внатре во златниот круг!') {
    onHUD({
      score: `Улов: ${caughtTotal} риби (${score} п.)`,
      goal: `Преостанати затворања: ${castsLeft}`,
      time: `Цел: 8+ риби`,
      status,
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
      if (dist <= mandraRadius - 0.1) {
        caughtNow += 1;
        ptsNow += f.userData.isGold ? 150 : 90;
        scene.remove(f);
        fishes.splice(i, 1);
      }
    }

    if (caughtNow > 0) {
      caughtTotal += caughtNow;
      score += ptsNow;
      sound.playCoin();
      updateHUD(`Одлично! Фати ${caughtNow} риби (+${ptsNow} поени)!`);
    } else {
      sound.playError();
      updateHUD('Празна мандра — почекај јатото да влезе во кругот!');
    }

    while (fishes.length < 9) spawnFish();

    if (castsLeft === 0) {
      finished = true;
      const won = caughtTotal >= 8;
      const stars = won ? (caughtTotal >= 16 ? 3 : caughtTotal >= 12 ? 2 : 1) : 0;
      setTimeout(() => {
        if (won) sound.playSuccess();
        else sound.playError();
        onFinish({
          won,
          score,
          stars,
          summary: won
            ? `Богат дојрански улов! Улови ${caughtTotal} риби во традиционалната мандра (${score} поени).`
            : `Улови само ${caughtTotal} риби. Потребни се барем 8 за полна рибарска мрежа!`,
        });
      }, 650);
    }
  }

  const onPointerDown = () => closeMandra();
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      closeMandra();
    }
  };
  const onResize = () => {
    const nw = container.clientWidth || 720;
    const nh = container.clientHeight || 440;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', onResize);

  updateHUD();

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    // Бранови на Дојранско Езеро
    const pos = lakeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, Math.sin(vx * 0.7 + elapsed * 2.0) * 0.05 + Math.cos(vz * 0.8 - elapsed * 1.8) * 0.05);
    }
    pos.needsUpdate = true;

    // Водна птица што кружи над езерото
    bird.position.set(Math.cos(elapsed * 0.9) * 3.8, 2.2 + Math.sin(elapsed * 2.5) * 0.2, Math.sin(elapsed * 0.9) * 3.2);
    bird.rotation.y = -elapsed * 0.9;

    // Анимација на портата
    if (gateAnim > 0) {
      gateAnim = Math.max(0, gateAnim - dt * 1.7);
      const dip = Math.sin(gateAnim * Math.PI);
      gateBar.position.y = 2.4 - dip * 2.0;
    }

    // Пливање на рибите
    for (const f of fishes) {
      f.position.x += f.userData.dir * f.userData.speed * dt;
      f.position.z += Math.sin(elapsed * 2.5 + f.userData.phase) * 0.55 * dt;
      if (Math.abs(f.position.x) > 8.2) {
        f.position.x = -f.userData.dir * 7.8;
        f.position.z = (Math.random() - 0.5) * 1.9;
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
