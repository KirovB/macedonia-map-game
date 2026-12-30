// Североисточен крај — „Сончевиот календар Кокино“ (Сончева 3D диорама за деца)
// Унифицирана балканска Toy-Diorama палета (#9bd6f7, #f5efe0, #3da84f, #f4b429),
// адаптација 6–8 (3 соларни маркери, широка зона) / 9–12 год. (4 маркери со Месечев маркер, прецизна зона)!

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

const ALIGNMENTS_EASY = [
  { name: '☀️ Лето — Најдолг ден', targetAzimuth: -32, notchColor: 0xf4b429 },
  { name: '🌸 Пролет — Ден и ноќ еднакви', targetAzimuth: 2, notchColor: 0xff9b54 },
  { name: '❄️ Зима — Најкраток ден', targetAzimuth: 34, notchColor: 0x1ca3d4 },
];

const ALIGNMENTS_HARD = [
  { name: '☀️ Лето — Најдолг ден', targetAzimuth: -38, notchColor: 0xf4b429 },
  { name: '🌕 Месечев маркер — Полна Месечина', targetAzimuth: -14, notchColor: 0xffe48f },
  { name: '🌸 Пролет — Рамноденица', targetAzimuth: 11, notchColor: 0xff9b54 },
  { name: '❄️ Зима — Најкраток ден', targetAzimuth: 38, notchColor: 0x1ca3d4 },
];

export function createNortheastKokinoGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  const ALIGNMENTS = isHard ? ALIGNMENTS_HARD : ALIGNMENTS_EASY;
  const TOLERANCE = isHard ? 4.5 : 9.0;

  const wrap = document.createElement('div');
  wrap.className = 'kokino-stage';
  const canvasHost = document.createElement('div');
  canvasHost.className = 'kokino-canvas-host';
  wrap.appendChild(canvasHost);

  const controlsBar = document.createElement('div');
  controlsBar.className = 'kokino-controls';
  controlsBar.innerHTML = `
    <label for="kokino-azimuth" class="kokino-label">
      Позиција на Сонцето ☀️
    </label>
    <div class="kokino-slider-wrap">
      <span aria-hidden="true">⬅️</span>
      <input id="kokino-azimuth" type="range" min="-55" max="55" step="1" value="0" />
      <span aria-hidden="true">➡️</span>
    </div>
    <button type="button" id="kokino-lock-btn" class="btn-primary kokino-confirm-btn">Потврди ☀️</button>
  `;
  wrap.appendChild(controlsBar);
  container.appendChild(wrap);

  const slider = controlsBar.querySelector('#kokino-azimuth');
  const lockBtn = controlsBar.querySelector('#kokino-lock-btn');

  const w = canvasHost.clientWidth || 720;
  const h = canvasHost.clientHeight || 350;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bd6f7);
  scene.fog = new THREE.Fog(0xf7e4be, 18, 48);

  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
  camera.position.set(0, 2.3, 8.6);
  camera.lookAt(0, 1.5, -10);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  canvasHost.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf6fcff, 0x6ba654, 1.1));
  const sunLight = new THREE.DirectionalLight(0xffe6a3, 2.4);
  sunLight.castShadow = true;
  scene.add(sunLight);

  // Зелена ридска основа (#3da84f) и топла камена платформа од песочник (#f5efe0 / #d4be98)
  const meadow = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 28, 2.0, 24),
    new THREE.MeshStandardMaterial({ color: 0x3da84f, roughness: 0.9 })
  );
  meadow.position.y = -2.1;
  scene.add(meadow);

  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xdbc5a0, roughness: 0.85 });
  const sandstoneLightMat = new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.78 });

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.5, 1.2, 24), sandstoneMat);
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  scene.add(ground);

  const throne = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 1.15), sandstoneLightMat);
  throne.position.set(0, 0.52, 5.1);
  throne.castShadow = true;
  scene.add(throne);

  // Источниот камен гребен со процепи за секој активен астрономски маркер
  const notchHalos = [];
  const ridgeRadius = 11.5;
  for (let deg = -54; deg <= 54; deg += 4.5) {
    const nearNotch = ALIGNMENTS.find((a) => Math.abs(a.targetAzimuth - deg) < 3.5);
    const rad = (deg * Math.PI) / 180;
    const height = nearNotch ? 1.35 : 3.05 + Math.sin(deg * 0.4) * 0.42;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({
        color: nearNotch ? 0xf5efe0 : 0xc2ab88,
        roughness: 0.86,
      })
    );
    stone.scale.set(0.88, height / 1.5, 0.8);
    stone.position.set(
      Math.sin(rad) * ridgeRadius,
      height * 0.5,
      -Math.cos(rad) * ridgeRadius + 3.5
    );
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }

  // Светлечки прстен + златна стрелка над активниот процеп!
  ALIGNMENTS.forEach((al, idx) => {
    const rad = (al.targetAzimuth * Math.PI) / 180;
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.64, 0.095, 10, 24),
      new THREE.MeshBasicMaterial({ color: al.notchColor, transparent: true, opacity: 0.94 })
    );
    ring.position.y = 2.4;
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.65, 6),
      new THREE.MeshBasicMaterial({ color: 0xf4b429 })
    );
    arrow.rotation.x = Math.PI;
    arrow.position.y = 3.6;
    group.add(ring, arrow);
    group.position.set(
      Math.sin(rad) * (ridgeRadius - 0.6),
      0,
      -Math.cos(rad) * (ridgeRadius - 0.6) + 3.5
    );
    group.lookAt(0, 2.2, 5.1);
    group.visible = idx === 0;
    scene.add(group);
    notchHalos.push(group);
  });

  // Сонце (#f4b429) и златен зрак
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xf4b429 })
  );
  scene.add(sunDisc);

  const beamGeo = new THREE.CylinderGeometry(0.12, 0.44, 17, 10, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf4b429,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const sunBeam = new THREE.Mesh(beamGeo, beamMat);
  scene.add(sunBeam);

  const sparkles = [];
  function spawnAlignmentSparkles(pos) {
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xf4b429 : 0xffffff,
          transparent: true,
          opacity: 0.95,
        })
      );
      m.position.set(pos.x, 2.4, pos.z);
      m.userData = {
        vx: (Math.random() - 0.5) * 4.2,
        vy: 1.4 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 2.5,
        life: 0.75,
      };
      scene.add(m);
      sparkles.push(m);
    }
  }

  let step = 0;
  let azimuth = 0;
  let score = 0;
  let finished = false;
  let draggingSky = false;
  const keys = { left: false, right: false };

  function updateHUD(status, important = false) {
    const cur = ALIGNMENTS[Math.min(step, ALIGNMENTS.length - 1)];
    onHUD({
      score: `Поени: ${score}`,
      goal: `Прозорец: ${Math.min(step + 1, ALIGNMENTS.length)} / ${ALIGNMENTS.length}`,
      time: cur.name,
      status: status || `Помести го Сонцето во светлечкиот круг за ${cur.name}!`,
      important,
    });
  }

  function updateSunVisual() {
    const rad = (azimuth * Math.PI) / 180;
    const sx = Math.sin(rad) * 16;
    const sz = -Math.cos(rad) * 16 + 3.5;
    sunDisc.position.set(sx, 2.4, sz);
    sunLight.position.set(sx, 5.5, sz);

    const thronePos = new THREE.Vector3(0, 1.0, 5.1);
    const mid = thronePos.clone().add(sunDisc.position).multiplyScalar(0.5);
    sunBeam.position.copy(mid);
    sunBeam.lookAt(sunDisc.position);

    const target = ALIGNMENTS[Math.min(step, ALIGNMENTS.length - 1)].targetAzimuth;
    const err = Math.abs(azimuth - target);
    const inTarget = err <= TOLERANCE;
    beamMat.opacity = inTarget ? 0.72 : 0.24;
    beamMat.color.setHex(inTarget ? 0xffe46b : 0xf4b429);
    lockBtn.classList.toggle('is-ready', inTarget);
    lockBtn.textContent = inTarget ? '✨ Совршено! Потврди!' : 'Потврди ☀️';
  }

  function confirmAlignment() {
    if (finished) return;
    const target = ALIGNMENTS[step].targetAzimuth;
    const err = Math.abs(azimuth - target);
    if (err <= TOLERANCE) {
      const pts = Math.round(400 - err * (isHard ? 28 : 16));
      score += pts;
      sound.playPerfect();
      spawnAlignmentSparkles(notchHalos[step].position);
      step += 1;
      if (step >= ALIGNMENTS.length) {
        finished = true;
        const maxScore = ALIGNMENTS.length * 400;
        const stars =
          score >= maxScore * 0.82 ? 3 : score >= maxScore * 0.68 ? 2 : 1;
        sound.playSuccess();
        onFinish({
          won: true,
          score,
          stars,
          summary: `Браво, мал астроному! Ги порамни сите ${ALIGNMENTS.length} камени маркери на Кокино (${score} поени)!`,
        });
      } else {
        notchHalos.forEach((g, i) => {
          g.visible = i === step;
        });
        updateHUD(`Одлично! ✨ (+${pts} поени). Следно: ${ALIGNMENTS[step].name}`, true);
        updateSunVisual();
      }
    } else {
      sound.playGentleOops();
      const hint = azimuth < target ? 'надесно ➡️' : 'налево ⬅️';
      updateHUD(`Уште малку! Помести го Сонцето ${hint} кон светлечкиот круг!`, true);
    }
  }

  slider.addEventListener('input', () => {
    azimuth = parseFloat(slider.value);
    updateSunVisual();
  });
  lockBtn.addEventListener('click', confirmAlignment);

  const setFromPointer = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    azimuth = Math.max(-55, Math.min(55, Math.round(nx * 55)));
    slider.value = String(azimuth);
    updateSunVisual();
  };
  const onPointerDown = (e) => {
    draggingSky = true;
    setFromPointer(e);
  };
  const onPointerMove = (e) => {
    if (draggingSky) setFromPointer(e);
  };
  const onPointerUp = () => {
    draggingSky = false;
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      confirmAlignment();
    }
  };
  const onKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  };
  const onResize = () => {
    const nw = canvasHost.clientWidth || 720;
    const nh = canvasHost.clientHeight || 350;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', onResize);

  updateSunVisual();
  updateHUD();

  const clock = new THREE.Clock();
  let rafId = null;
  let elapsed = 0;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;

    const activeHalo = notchHalos[step];
    if (activeHalo) {
      activeHalo.children[1].position.y = 3.55 + Math.sin(elapsed * 4.2) * 0.22;
    }

    if (!finished) {
      const keySpeed = isHard ? 26 : 32;
      if (keys.left) {
        azimuth = Math.max(-55, azimuth - keySpeed * dt);
        slider.value = String(Math.round(azimuth));
        updateSunVisual();
      }
      if (keys.right) {
        azimuth = Math.min(55, azimuth + keySpeed * dt);
        slider.value = String(Math.round(azimuth));
        updateSunVisual();
      }
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
