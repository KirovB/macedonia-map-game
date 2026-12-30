// Скопски крај — „Градител на Камениот Мост“ (Сончева 3D игра за деца)
// 3 срца, светлечка зелена водилка за порамнување, златни искри и 8 слоеви.

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createSkopjeBridgeGame(container, { onHUD, onFinish }) {
  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x95d5f7);
  scene.fog = new THREE.Fog(0xc9ebfc, 16, 40);

  const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 80);
  camera.position.set(0, 5.4, 11.4);
  camera.lookAt(0, 2.5, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xf2faff, 0x86ad6e, 1.0));
  const sun = new THREE.DirectionalLight(0xfff5dc, 2.2);
  sun.position.set(8, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Сончева река Вардар
  const waterGeo = new THREE.PlaneGeometry(38, 18, 28, 12);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({ color: 0x269ec4, roughness: 0.14, metalness: 0.25 })
  );
  water.receiveShadow = true;
  scene.add(water);

  // Зелена планина Водно во позадина
  const vodno = new THREE.Mesh(
    new THREE.ConeGeometry(10, 5.4, 7),
    new THREE.MeshStandardMaterial({ color: 0x579958, roughness: 0.9 })
  );
  vodno.position.set(-4.8, 2.2, -14);
  scene.add(vodno);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf2e4cc, roughness: 0.72 });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c2a3, roughness: 0.78 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 2.1), darkStoneMat);
  foundation.position.set(0, 0.55, 0);
  foundation.castShadow = true;
  foundation.receiveShadow = true;
  scene.add(foundation);

  for (const sx of [-4.8, 4.8]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.2, 1.8), darkStoneMat);
    pier.position.set(sx, 1.0, -0.4);
    pier.receiveShadow = true;
    scene.add(pier);
  }

  // Водилка (светлечки вертикален сноп што позеленува кога блокот е порамнет!)
  const guideMat = new THREE.MeshBasicMaterial({
    color: 0xffd147,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const guideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.5, 0.14), guideMat);
  scene.add(guideBeam);

  // Јаже на кранот
  const ropeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 12, 0),
    new THREE.Vector3(0, 6, 0),
  ]);
  const ropeLine = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0x8c6438 }));
  scene.add(ropeLine);

  const GOAL = 8;
  const BLOCK_H = 0.58;
  const stack = [{ x: 0, width: 3.3, y: 1.2 }];
  const sparkles = [];

  let level = 0;
  let score = 0;
  let lives = 3;
  let currentWidth = 3.2;
  let swingTime = 0;
  let phase = 'swing';
  let dropVel = 0;
  let activeBlock = null;
  let finished = false;
  let streak = 0;

  function spawnBlock() {
    const mat = stoneMat.clone();
    const shade = 0.96 + Math.random() * 0.06;
    mat.color.setRGB(0.95 * shade, 0.89 * shade, 0.79 * shade);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(currentWidth, BLOCK_H, 1.7), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const topY = stack[stack.length - 1].y;
    mesh.position.set(0, topY + 2.65, 0);
    scene.add(mesh);
    activeBlock = mesh;
    phase = 'swing';
  }

  function spawnSparkles(x, y, isPerfect) {
    const color = isPerfect ? 0xffd23f : 0xf5ead5;
    const count = isPerfect ? 16 : 9;
    const pGeo = new THREE.OctahedronGeometry(isPerfect ? 0.1 : 0.06, 0);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
      );
      m.position.set(x + (Math.random() - 0.5) * 1.6, y, (Math.random() - 0.5) * 0.9);
      m.userData = {
        vx: (Math.random() - 0.5) * 2.8,
        vy: 1.0 + Math.random() * 2.0,
        life: 0.75,
      };
      scene.add(m);
      sparkles.push(m);
    }
  }

  function updateHUD(status, important = false) {
    onHUD({
      score: `Поени: ${score}`,
      goal: `Коцки: ${level} / ${GOAL}`,
      time: `Срца: ${'❤️'.repeat(lives)}${'🤍'.repeat(3 - lives)}`,
      status,
      important,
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
    const stars = won ? (score >= 900 ? 3 : score >= 680 ? 2 : 1) : 0;
    if (won) sound.playSuccess();
    else sound.playError();
    onFinish({ won, score, stars, summary: msg });
  }

  spawnBlock();
  updateHUD('Спушти ја коцката кога линијата ќе светне ЗЕЛЕНО! 🟢');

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

    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, Math.sin(vx * 0.7 + elapsed * 2.2) * 0.05 + Math.cos(vz * 0.9 - elapsed * 1.5) * 0.04);
    }
    pos.needsUpdate = true;

    const top = stack[stack.length - 1];
    const targetCamY = top.y + 3.6;
    camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 4);
    camera.lookAt(0, top.y + 0.9, 0);

    if (activeBlock) {
      if (phase === 'swing') {
        const speed = 1.25 + level * 0.085;
        swingTime += dt * speed;
        activeBlock.position.x = Math.sin(swingTime) * 2.45;

        // Водилката позеленува кога е во зоната за совршено спуштање!
        const aligned = Math.abs(activeBlock.position.x - top.x) < 0.36;
        guideBeam.visible = true;
        guideBeam.position.set(top.x, top.y + 1.35, 0.9);
        guideMat.color.setHex(aligned ? 0x35c962 : 0xffd147);
        guideMat.opacity = aligned ? 0.65 : 0.25;

        const ropeArr = ropeLine.geometry.attributes.position.array;
        ropeArr[0] = activeBlock.position.x * 0.35;
        ropeArr[1] = top.y + 7.5;
        ropeArr[3] = activeBlock.position.x;
        ropeArr[4] = activeBlock.position.y + BLOCK_H / 2;
        ropeLine.geometry.attributes.position.needsUpdate = true;
        ropeLine.visible = true;
      } else if (phase === 'drop') {
        ropeLine.visible = false;
        guideBeam.visible = false;
        dropVel += 21 * dt;
        activeBlock.position.y -= dropVel * dt;
        const landY = top.y + BLOCK_H / 2;
        if (activeBlock.position.y <= landY) {
          const dx = activeBlock.position.x - top.x;
          const overlap = currentWidth - Math.abs(dx);
          if (overlap <= 0.35) {
            // Играчот губи само 1 срце и продолжува на истиот слој!
            scene.remove(activeBlock);
            activeBlock = null;
            lives -= 1;
            streak = 0;
            sound.playSplash();
            if (lives <= 0) {
              finishGame(false, 'Блоковите паднаа во Вардар, но ти беше супер! Пробај уште еднаш!');
            } else {
              updateHUD('Плус во Вардар! 💦 Нема гајле, обиди се пак на истиот слој!', true);
              spawnBlock();
            }
          } else {
            activeBlock.position.y = landY;
            const perfect = Math.abs(dx) < 0.34;
            const newWidth = perfect
              ? Math.min(3.2, currentWidth + 0.14)
              : Math.max(1.45, overlap);
            const newX = perfect ? top.x : top.x + dx * 0.45;
            activeBlock.scale.x = newWidth / currentWidth;
            activeBlock.position.x = newX;
            stack.push({ x: newX, width: newWidth, y: top.y + BLOCK_H });
            currentWidth = newWidth;
            level += 1;

            if (perfect) {
              streak += 1;
              score += 140;
              sound.playPerfect();
            } else {
              streak = 0;
              score += 95;
              sound.playThud();
            }
            spawnSparkles(newX, top.y + 0.15, perfect);
            activeBlock = null;

            if (level >= GOAL) {
              updateHUD('Камениот мост е изграден! 🎉', true);
              finishGame(
                true,
                `Браво мајсторе! Ги постави сите ${GOAL} камени коцки над Вардар со ${score} поени!`
              );
            } else {
              updateHUD(
                perfect
                  ? `СОВРШЕНО! ✨ +140 поени${streak >= 2 ? ` (низа ×${streak}!)` : ''}`
                  : 'Одлично поставено! +95 поени 👏',
                true
              );
              spawnBlock();
            }
          }
        }
      }
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.rotation.y += dt * 5;
      p.userData.vy -= 3.0 * dt;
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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
