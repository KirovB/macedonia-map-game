// Југозападен регион — „Ловец на Охридски Бисери“ (3D Three.js)
// Пловидба со дрвено охридско кајче низ сончеви бранови и собирање бисери.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createOhridPearlGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x163242);
  scene.fog = new THREE.FogExp2(0x163242, 0.032);

  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 90);
  camera.position.set(0, 5.2, 8.2);
  camera.lookAt(0, 0.2, -3);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xd9effa, 0x16394a, 0.85));
  const sun = new THREE.DirectionalLight(0xffe1b0, 2.3);
  sun.position.set(-7, 10, -14);
  sun.castShadow = true;
  scene.add(sun);

  // Охридско Езеро со анимирани бранови
  const lakeGeo = new THREE.PlaneGeometry(34, 48, 36, 40);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshStandardMaterial({
    color: 0x125a78,
    roughness: 0.12,
    metalness: 0.35,
  });
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.receiveShadow = true;
  scene.add(lake);

  // Галичица и карпата Канео на хоризонтот
  const cliff = new THREE.Mesh(
    new THREE.ConeGeometry(8, 5.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x2c423c, roughness: 0.92 })
  );
  cliff.position.set(-6.5, 2.2, -26);
  scene.add(cliff);

  const church = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.1, 0.9),
    new THREE.MeshStandardMaterial({ color: 0xd9bfa0, roughness: 0.75 })
  );
  church.position.set(-5.2, 4.1, -24.5);
  scene.add(church);

  // Охридско дрвено кајче
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.36, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x7a4726, roughness: 0.78 })
  );
  hull.position.y = 0.22;
  hull.castShadow = true;
  const bow = new THREE.Mesh(
    new THREE.ConeGeometry(0.54, 0.85, 4),
    new THREE.MeshStandardMaterial({ color: 0x6b3d20, roughness: 0.78 })
  );
  bow.rotation.x = -Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.position.set(0, 0.24, -1.52);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffdf85,
      emissive: 0xe6a635,
      emissiveIntensity: 1.1,
    })
  );
  lantern.position.set(0, 0.52, -1.05);
  boat.add(hull, bow, lantern);
  boat.position.set(0, 0, 2.6);
  scene.add(boat);

  const items = [];
  const pearlGeo = new THREE.SphereGeometry(0.32, 16, 16);
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xfaf7ef,
    emissive: 0x68889c,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.4,
  });
  const rockGeo = new THREE.DodecahedronGeometry(0.58, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x45494a, roughness: 0.92 });

  let boatX = 0;
  let targetX = 0;
  const keys = { left: false, right: false };
  let score = 0;
  let pearls = 0;
  let lives = 3;
  let timeLeft = 32;
  let spawnTimer = 0;
  let finished = false;
  let elapsed = 0;

  function spawnItem() {
    const isRock = Math.random() < 0.36;
    const mesh = new THREE.Mesh(isRock ? rockGeo : pearlGeo, isRock ? rockMat : pearlMat);
    const laneX = (Math.random() - 0.5) * 8.4;
    mesh.position.set(laneX, isRock ? 0.24 : 0.46, -22);
    mesh.castShadow = true;
    mesh.userData = { type: isRock ? 'rock' : 'pearl', phase: Math.random() * 6 };
    scene.add(mesh);
    items.push(mesh);
  }

  function updateHUD(status = 'Собирај светкави охридски бисери!') {
    onHUD({
      score: `Бисери: ${pearls} (${score} п.)`,
      goal: `Издржливост: ${'♥'.repeat(lives)}${'♡'.repeat(3 - lives)}`,
      time: `Време: ${Math.ceil(timeLeft)}с`,
      status,
    });
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    const stars = won ? (pearls >= 14 ? 3 : pearls >= 9 ? 2 : 1) : 0;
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

  updateHUD();

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    // Бранови на езерото
    const pos = lakeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(
        i,
        Math.sin(vx * 0.65 + elapsed * 2.1) * 0.08 +
          Math.cos(vz * 0.5 + elapsed * 2.6) * 0.08
      );
    }
    pos.needsUpdate = true;

    if (!finished) {
      timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = 0;
        const won = pearls >= 5;
        finishGame(
          won,
          won
            ? `Прекрасна пловидба! Собра ${pearls} охридски бисери (${score} поени) пред зајдисонце.`
            : `Собра само ${pearls} бисери. Потребни се барем 5 за завршување на пловидбата!`
        );
      }

      if (keys.left) targetX = Math.max(-4.3, targetX - 7.5 * dt);
      if (keys.right) targetX = Math.min(4.3, targetX + 7.5 * dt);

      const prevX = boatX;
      boatX += (targetX - boatX) * Math.min(1, dt * 8);
      boat.position.x = boatX;
      boat.position.y = Math.sin(elapsed * 3.2) * 0.07;
      boat.rotation.z = -(boatX - prevX) * 2.4;
      boat.rotation.x = Math.sin(elapsed * 2.4) * 0.04;

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnItem();
        spawnTimer = 0.55;
      }

      const speed = 10.5 + (32 - timeLeft) * 0.14;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.position.z += speed * dt;
        if (it.userData.type === 'pearl') {
          it.position.y = 0.45 + Math.sin(elapsed * 4 + it.userData.phase) * 0.12;
          it.rotation.y += dt * 2;
        } else {
          it.rotation.y += dt * 0.5;
        }

        const dx = Math.abs(it.position.x - boatX);
        const dz = Math.abs(it.position.z - boat.position.z);
        if (dx < 0.92 && dz < 1.35) {
          scene.remove(it);
          items.splice(i, 1);
          if (it.userData.type === 'pearl') {
            pearls += 1;
            score += 100;
            sound.playCoin();
            updateHUD('Охридски бисер собран! +100 поени');
          } else {
            lives -= 1;
            sound.playSplash();
            updateHUD('Внимавај на крајбрежните карпи!');
            if (lives <= 0) {
              finishGame(false, 'Кајчето удри во премногу карпи! Обиди се повторно по мирните води.');
            }
          }
          continue;
        }

        if (it.position.z > 8) {
          scene.remove(it);
          items.splice(i, 1);
        }
      }

      if (Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)) {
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
