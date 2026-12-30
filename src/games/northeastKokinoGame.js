// Североисточен регион — „Опсерваторијата Кокино“ (3D Three.js)
// Астрономско порамнување на сончевиот зрак низ 3.800 години старите мегалитски маркери.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

const ALIGNMENTS = [
  { name: 'Летна солстиција (21 Јуни)', targetAzimuth: -32, notchColor: 0xf4c553 },
  { name: 'Пролетна рамноденица (21 Март)', targetAzimuth: 2, notchColor: 0xe89948 },
  { name: 'Зимска солстиција (21 Декември)', targetAzimuth: 34, notchColor: 0x7cb6d9 },
];

export function createNortheastKokinoGame(container, { onHUD, onFinish }) {
  const wrap = document.createElement('div');
  wrap.className = 'kokino-stage';
  const canvasHost = document.createElement('div');
  canvasHost.className = 'kokino-canvas-host';
  wrap.appendChild(canvasHost);

  // Прецизен астрономски лизгач за хоризонтски азимут
  const controlsBar = document.createElement('div');
  controlsBar.className = 'kokino-controls';
  controlsBar.innerHTML = `
    <label for="kokino-azimuth" class="kokino-label">
      Азимут на изгрејсонце: <strong id="kokino-deg">0°</strong>
    </label>
    <input id="kokino-azimuth" type="range" min="-55" max="55" step="0.5" value="0" />
    <button type="button" id="kokino-lock-btn" class="btn-primary">Потврди порамнување</button>
  `;
  wrap.appendChild(controlsBar);
  container.appendChild(wrap);

  const slider = controlsBar.querySelector('#kokino-azimuth');
  const degLabel = controlsBar.querySelector('#kokino-deg');
  const lockBtn = controlsBar.querySelector('#kokino-lock-btn');

  const w = canvasHost.clientWidth || 720;
  const h = canvasHost.clientHeight || 360;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161923);
  scene.fog = new THREE.Fog(0x161923, 18, 46);

  const camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);
  camera.position.set(0, 2.3, 8.6);
  camera.lookAt(0, 1.5, -10);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.querySelector('.kokino-canvas-host').appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xa3b7d9, 0x3a2d24, 0.72));
  const sunLight = new THREE.DirectionalLight(0xffcb7a, 2.5);
  sunLight.castShadow = true;
  scene.add(sunLight);

  // Ѕвездено небо во зора
  const starPos = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 54;
    starPos[i * 3 + 1] = 4 + Math.random() * 18;
    starPos[i * 3 + 2] = -24 - Math.random() * 16;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xf4ead2, size: 0.14, transparent: true, opacity: 0.75 })
    )
  );

  // Вулканска платформа Татиќев Камен
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c4f44, roughness: 0.92 });
  const ground = new THREE.Mesh(new THREE.CylinderGeometry(11, 13, 1.2, 24), rockMat);
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  scene.add(ground);

  // Камен трон во преден план
  const throne = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.1), rockMat);
  throne.position.set(0, 0.5, 5.1);
  throne.castShadow = true;
  scene.add(throne);

  // Источниот мегалитски гребен со 3 врежани астрономски процепи (маркери)
  const notchMarkers = [];
  const ridgeRadius = 11.5;
  for (let deg = -54; deg <= 54; deg += 5) {
    const nearNotch = ALIGNMENTS.find((a) => Math.abs(a.targetAzimuth - deg) < 3.5);
    const rad = (deg * Math.PI) / 180;
    const height = nearNotch ? 1.45 : 3.1 + Math.sin(deg * 0.4) * 0.45;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.95, 0),
      new THREE.MeshStandardMaterial({
        color: nearNotch ? 0x776554 : 0x4c4138,
        roughness: 0.9,
      })
    );
    stone.scale.set(0.9, height / 1.5, 0.8);
    stone.position.set(Math.sin(rad) * ridgeRadius, height * 0.5, -Math.cos(rad) * ridgeRadius + 3.5);
    stone.castShadow = true;
    stone.receiveShadow = true;
    scene.add(stone);
  }

  // Златни вертикални нишани во 3-те процепи
  ALIGNMENTS.forEach((al, idx) => {
    const rad = (al.targetAzimuth * Math.PI) / 180;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8),
      new THREE.MeshBasicMaterial({
        color: al.notchColor,
        transparent: true,
        opacity: idx === 0 ? 0.85 : 0.25,
      })
    );
    pillar.position.set(Math.sin(rad) * (ridgeRadius - 0.5), 2.1, -Math.cos(rad) * (ridgeRadius - 0.5) + 3.5);
    scene.add(pillar);
    notchMarkers.push(pillar);
  });

  // Сонце и златен зрак кон тронот
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe296 })
  );
  scene.add(sunDisc);

  const beamGeo = new THREE.CylinderGeometry(0.09, 0.28, 17, 10, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf7cf6c,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const sunBeam = new THREE.Mesh(beamGeo, beamMat);
  scene.add(sunBeam);

  let step = 0;
  let azimuth = 0;
  let score = 0;
  let finished = false;
  const keys = { left: false, right: false };

  function updateHUD(status) {
    const cur = ALIGNMENTS[Math.min(step, ALIGNMENTS.length - 1)];
    onHUD({
      score: `Поени: ${score}`,
      goal: `Маркер: ${Math.min(step + 1, 3)} / 3`,
      time: cur.name,
      status: status || `Порамни го изгрејсонцето низ процепот за ${cur.name}`,
    });
  }

  function updateSunVisual() {
    const rad = (azimuth * Math.PI) / 180;
    const sx = Math.sin(rad) * 16;
    const sz = -Math.cos(rad) * 16 + 3.5;
    sunDisc.position.set(sx, 2.35, sz);
    sunLight.position.set(sx, 5.2, sz);

    const thronePos = new THREE.Vector3(0, 1.0, 5.1);
    const mid = thronePos.clone().add(sunDisc.position).multiplyScalar(0.5);
    sunBeam.position.copy(mid);
    sunBeam.lookAt(sunDisc.position);

    const target = ALIGNMENTS[Math.min(step, ALIGNMENTS.length - 1)].targetAzimuth;
    const err = Math.abs(azimuth - target);
    beamMat.opacity = err < 3.5 ? 0.52 : 0.18;
    degLabel.textContent = `${azimuth.toFixed(1)}°`;
  }

  function confirmAlignment() {
    if (finished) return;
    const target = ALIGNMENTS[step].targetAzimuth;
    const err = Math.abs(azimuth - target);
    if (err <= 4.2) {
      const pts = Math.round(400 - err * 45);
      score += pts;
      sound.playCoin();
      step += 1;
      if (step >= ALIGNMENTS.length) {
        finished = true;
        const stars = score >= 1020 ? 3 : score >= 860 ? 2 : 1;
        sound.playSuccess();
        onFinish({
          won: true,
          score,
          stars,
          summary: `Извонредно астрономско знаење! Ги порамни сите 3 мегалитски маркери на Кокино (${score} поени).`,
        });
      } else {
        notchMarkers.forEach((m, i) => {
          m.material.opacity = i === step ? 0.9 : 0.25;
        });
        updateHUD(`Одлично порамнување! (+${pts} поени). Следно: ${ALIGNMENTS[step].name}`);
      }
    } else {
      sound.playError();
      const hint = azimuth < target ? 'надесно (поголема вредност)' : 'налево (помала вредност)';
      updateHUD(`Зракот е надвор од процепот — помести го сонцето ${hint}!`);
    }
  }

  slider.addEventListener('input', () => {
    azimuth = parseFloat(slider.value);
    updateSunVisual();
  });
  lockBtn.addEventListener('click', confirmAlignment);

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
    const nh = canvasHost.clientHeight || 360;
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

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    if (!finished) {
      if (keys.left) {
        azimuth = Math.max(-55, azimuth - 28 * dt);
        slider.value = String(azimuth);
        updateSunVisual();
      }
      if (keys.right) {
        azimuth = Math.min(55, azimuth + 28 * dt);
        slider.value = String(azimuth);
        updateSunVisual();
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
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
