// Скопски регион — „Градител на Камениот Мост“ (3D Three.js)
// Прецизно спуштање бигорни камени блокови врз столбовите над реката Вардар.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createSkopjeBridgeGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f2830);
  scene.fog = new THREE.Fog(0x1f2830, 14, 34);

  const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 80);
  camera.position.set(0, 5.4, 11.2);
  camera.lookAt(0, 2.6, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  // Топло скопско зајдисонце
  scene.add(new THREE.HemisphereLight(0xf6d8b8, 0x263238, 0.75));
  const sun = new THREE.DirectionalLight(0xffcf94, 2.2);
  sun.position.set(8, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Реката Вардар
  const waterGeo = new THREE.PlaneGeometry(36, 18, 28, 12);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1b5c72,
    roughness: 0.18,
    metalness: 0.3,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.receiveShadow = true;
  scene.add(water);

  // Силуета на планината Водно во позадина
  const vodno = new THREE.Mesh(
    new THREE.ConeGeometry(9.5, 5.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x27352f, roughness: 0.95 })
  );
  vodno.position.set(-4.5, 2.1, -13);
  scene.add(vodno);

  // Основен камен столб на Камениот мост
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xdccbb2,
    roughness: 0.82,
    metalness: 0.05,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0xb7a184,
    roughness: 0.88,
  });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 2.1), darkStoneMat);
  foundation.position.set(0, 0.55, 0);
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  scene.add(foundation);

  // Декоративни странични сводови на мостот
  for (const sx of [-4.6, 4.6]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.2, 1.8), darkStoneMat);
    pier.position.set(sx, 1.0, -0.4);
    pier.receiveShadow = true;
    scene.add(pier);
  }

  // Дрвен кран што го држи тековниот блок
  const ropeMat = new THREE.LineBasicMaterial({ color: 0xd7b97c });
  const ropeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 12, 0),
    new THREE.Vector3(0, 6, 0),
  ]);
  const ropeLine = new THREE.Line(ropeGeo, ropeMat);
  scene.add(ropeLine);

  const GOAL = 10;
  const BLOCK_H = 0.56;
  const stack = [{ x: 0, width: 3.1, y: 1.2 }];
  const placedMeshes = [];
  const dustParticles = [];

  let level = 0;
  let score = 0;
  let currentWidth = 3.0;
  let swingTime = 0;
  let phase = 'swing'; // 'swing' | 'drop' | 'done'
  let dropVel = 0;
  let activeBlock = null;
  let finished = false;

  function spawnBlock() {
    const mat = stoneMat.clone();
    const shade = 0.94 + Math.random() * 0.1;
    mat.color.setRGB(0.86 * shade, 0.79 * shade, 0.69 * shade);
    const geo = new THREE.BoxGeometry(currentWidth, BLOCK_H, 1.7);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const topY = stack[stack.length - 1].y;
    mesh.position.set(0, topY + 2.8, 0);
    scene.add(mesh);
    activeBlock = mesh;
    phase = 'swing';
  }

  function spawnDust(x, y) {
    const pGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xe6dac5, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(pGeo, pMat.clone());
      m.position.set(x + (Math.random() - 0.5) * 1.4, y, (Math.random() - 0.5) * 1.0);
      m.userData = {
        vx: (Math.random() - 0.5) * 2.2,
        vy: 0.6 + Math.random() * 1.4,
        life: 0.65,
      };
      scene.add(m);
      dustParticles.push(m);
    }
  }

  function updateHUD(status = 'Постави го блокот точно над столбот') {
    onHUD({
      score: `${score} поени`,
      goal: `Слој: ${level} / ${GOAL}`,
      time: `Ширина: ${Math.round((currentWidth / 3.0) * 100)}%`,
      status,
    });
  }

  function triggerDrop() {
    if (finished || phase !== 'swing' || !activeBlock) return;
    phase = 'drop';
    dropVel = 0;
    sound.playClick();
  }

  function finishGame(won, msg) {
    if (finished) return;
    finished = true;
    phase = 'done';
    const stars = won ? (score >= 950 ? 3 : score >= 680 ? 2 : 1) : 0;
    if (won) sound.playSuccess();
    else sound.playError();
    onFinish({
      won,
      score,
      stars,
      summary: msg,
    });
  }

  spawnBlock();
  updateHUD();

  const onPointerDown = () => triggerDrop();
  const onKeyDown = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      triggerDrop();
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

  const clock = new THREE.Clock();
  let rafId = null;
  let elapsed = 0;

  function animate() {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.04, clock.getDelta());
    elapsed += dt;

    // Бранови на Вардар
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, Math.sin(vx * 0.7 + elapsed * 2.4) * 0.05 + Math.cos(vz * 0.9 - elapsed * 1.6) * 0.04);
    }
    pos.needsUpdate = true;

    const top = stack[stack.length - 1];
    const targetCamY = top.y + 3.7;
    camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 4);
    camera.lookAt(0, top.y + 0.9, 0);

    if (activeBlock) {
      if (phase === 'swing') {
        const speed = 1.65 + level * 0.16;
        swingTime += dt * speed;
        const amp = 2.75;
        activeBlock.position.x = Math.sin(swingTime) * amp;
        const ropeArr = ropeLine.geometry.attributes.position.array;
        ropeArr[0] = activeBlock.position.x * 0.35;
        ropeArr[1] = top.y + 7.5;
        ropeArr[3] = activeBlock.position.x;
        ropeArr[4] = activeBlock.position.y + BLOCK_H / 2;
        ropeLine.geometry.attributes.position.needsUpdate = true;
        ropeLine.visible = true;
      } else if (phase === 'drop') {
        ropeLine.visible = false;
        dropVel += 22 * dt;
        activeBlock.position.y -= dropVel * dt;
        const landY = top.y + BLOCK_H / 2;
        if (activeBlock.position.y <= landY) {
          activeBlock.position.y = landY;
          const dx = activeBlock.position.x - top.x;
          const overlap = currentWidth - Math.abs(dx);
          if (overlap <= 0.25) {
            sound.playSplash();
            finishGame(false, 'Камениот блок се лизна во Вардар! Обиди се повторно со попрецизен тајминг.');
          } else {
            const perfect = Math.abs(dx) < 0.18;
            const newWidth = perfect ? currentWidth : overlap;
            const newX = perfect ? top.x : top.x + dx / 2;
            activeBlock.scale.x = newWidth / currentWidth;
            activeBlock.position.x = newX;
            placedMeshes.push(activeBlock);
            stack.push({ x: newX, width: newWidth, y: top.y + BLOCK_H });
            currentWidth = newWidth;
            level += 1;
            const pts = perfect ? 130 : Math.round(70 + (overlap / 3.0) * 50);
            score += pts;
            sound.playThud();
            spawnDust(newX, top.y + 0.05);
            activeBlock = null;

            if (level >= GOAL) {
              updateHUD('Камениот мост е успешно обновен!');
              finishGame(
                true,
                `Величествено! Ги постави сите ${GOAL} камени слоеви над Вардар со ${score} поени.`
              );
            } else {
              updateHUD(perfect ? 'Совршено порамнување! +130 поени' : `Добар блок! +${pts} поени`);
              spawnBlock();
            }
          }
        }
      }
    }

    // Честички од камен прав
    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const p = dustParticles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.userData.vy -= 3.2 * dt;
      p.userData.life -= dt;
      p.material.opacity = Math.max(0, p.userData.life);
      if (p.userData.life <= 0) {
        scene.remove(p);
        dustParticles.splice(i, 1);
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
