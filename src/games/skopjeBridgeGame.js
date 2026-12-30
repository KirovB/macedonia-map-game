// Скопски крај — „Градител на Камениот Мост“ (Сончева 3D диорама за деца)
// Хоризонтална градба на Камениот мост со лакови и златни клучни камења преку Вардар,
// дрвен кран со нишање, 3 срца, зелена водилка, дрвено кајче и светлечки фенери при победа!

import * as THREE from 'three';
import { sound } from '../audio/soundEngine.js';

export function createSkopjeBridgeGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const isHard = ageGroup === '9-12';
  const GOAL = isHard ? 8 : 6;
  const MAX_LIVES = 3;

  const w = container.clientWidth || 720;
  const h = container.clientHeight || 440;

  // Обединета сончева балканска Toy-Diorama палета
  const PALETTE = {
    sky: 0x9bd6f7,
    fog: 0xd6effc,
    sandstone: 0xf5efe0,
    sandstoneDark: 0xd9c7a8,
    sandstoneWarm: 0xe8d7b7,
    green: 0x3da84f,
    greenLight: 0x62c466,
    water: 0x1ca3d4,
    gold: 0xf4b429,
    wood: 0x9e6738,
    woodDark: 0x734824,
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.Fog(PALETTE.fog, 22, 54);

  const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(0, 5.2, isHard ? 14.8 : 13.4);
  camera.lookAt(0, 2.3, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  // Топло сончево осветлување
  scene.add(new THREE.HemisphereLight(0xf5fcff, 0x7db36b, 1.1));
  const sun = new THREE.DirectionalLight(0xfff4d6, 2.25);
  sun.position.set(10, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -6;
  scene.add(sun);

  // Сончева анимирана река Вардар
  const waterGeo = new THREE.PlaneGeometry(44, 24, 36, 18);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: PALETTE.water,
      roughness: 0.14,
      metalness: 0.24,
    })
  );
  water.receiveShadow = true;
  scene.add(water);

  // Геометрија на мостот лево-кон-десно преку Вардар
  const TOTAL_SPAN = isHard ? 12.8 : 11.1;
  const SPAN_W = TOTAL_SPAN / GOAL;
  const LEFT_X = -TOTAL_SPAN / 2;
  const RIGHT_X = TOTAL_SPAN / 2;
  const PIER_TOP_Y = 1.65;
  const ARCH_H = 1.35;
  const BRIDGE_DEPTH = 1.65;

  // Материјали
  const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstone, roughness: 0.72 });
  const stoneDarkMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneDark, roughness: 0.78 });
  const stoneWarmMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneWarm, roughness: 0.74 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gold,
    emissive: 0xc9820a,
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.45,
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: PALETTE.green, roughness: 0.86 });
  const grassLightMat = new THREE.MeshStandardMaterial({ color: PALETTE.greenLight, roughness: 0.84 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.wood, roughness: 0.76 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: PALETTE.woodDark, roughness: 0.82 });

  // Зелени брегови на Вардар (лево и десно) + кејски ѕид
  for (const side of [-1, 1]) {
    const bankX = side * (TOTAL_SPAN / 2 + 4.4);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.35, 16), grassMat);
    bank.position.set(bankX, 0.9, -1.5);
    bank.receiveShadow = true;
    scene.add(bank);

    // Камен кеј покрај реката
    const quay = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.55, 6.2), stoneDarkMat);
    quay.position.set(side * (TOTAL_SPAN / 2 + 0.45), 1.0, 0);
    quay.castShadow = true;
    quay.receiveShadow = true;
    scene.add(quay);

    // Калдрма патека кон мостот
    const road = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, BRIDGE_DEPTH + 0.2), stoneWarmMat);
    road.position.set(side * (TOTAL_SPAN / 2 + 2.1), 2.18, 0);
    road.receiveShadow = true;
    scene.add(road);

    // Симпатични Toy-Diorama дрвца на брегот
    for (let t = 0; t < 2; t++) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.85, 7), woodDarkMat);
      trunk.position.y = 0.42;
      const crown1 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), t === 0 ? grassLightMat : grassMat);
      crown1.position.y = 1.15;
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 9, 8), grassLightMat);
      crown2.position.set(0.28, 1.42, 0.1);
      tree.add(trunk, crown1, crown2);
      tree.position.set(side * (TOTAL_SPAN / 2 + 1.8 + t * 1.4), 2.05, -2.0 - t * 0.9);
      scene.add(tree);
    }
  }

  // Позадина: Планина Водно + Милениумски крст + Скопско Кале + меки облачиња
  const vodno = new THREE.Mesh(new THREE.ConeGeometry(9.5, 5.8, 8), grassMat);
  vodno.position.set(-6.2, 2.5, -16.5);
  scene.add(vodno);

  const vodnoHill2 = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.3, 8), grassLightMat);
  vodnoHill2.position.set(6.0, 1.9, -17.5);
  scene.add(vodnoHill2);

  // Мал златен Милениумски крст на врвот од Водно
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), goldMat);
  crossV.position.set(-6.2, 5.75, -16.5);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.12), goldMat);
  crossH.position.set(-6.2, 5.95, -16.5);
  scene.add(crossV, crossH);

  // Минијатурна тврдина Кале на десниот рид
  const kaleGroup = new THREE.Group();
  const kaleWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 1.2), stoneWarmMat);
  kaleWall.position.y = 0.55;
  kaleGroup.add(kaleWall);
  for (const kx of [-1.25, 0, 1.25]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.65, 1.3), stoneMat);
    tower.position.set(kx, 0.82, 0);
    kaleGroup.add(tower);
  }
  kaleGroup.position.set(5.4, 2.6, -13.5);
  scene.add(kaleGroup);

  // Пуфкасти бели облачиња високо на небото
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  [
    [-8.5, 7.6, -11],
    [1.2, 8.2, -13],
    [8.2, 7.3, -10],
  ].forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), cloudMat);
    p2.position.set(0.62, -0.08, 0.05);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), cloudMat);
    p3.position.set(-0.58, -0.1, -0.04);
    cg.add(p1, p2, p3);
    cg.position.set(cx, cy, cz);
    cg.userData = { speed: 0.22 + idx * 0.06 };
    scene.add(cg);
    clouds.push(cg);
  });

  // Реални камени столбови (piers) што се издигаат од бистриот Вардар
  // (За 6 лака има 5 внатрешни столба, а централните 4 имаат карактеристични шилести бранобрани!)
  const foamRingGeo = new THREE.RingGeometry(0.52, 0.72, 16);
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  function getDeckLift(slotIndex) {
    const t = (slotIndex + 0.5) / GOAL;
    return Math.sin(t * Math.PI) * 0.34;
  }

  for (let i = 1; i < GOAL; i++) {
    const px = LEFT_X + i * SPAN_W;
    const pierGroup = new THREE.Group();

    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, PIER_TOP_Y + 0.4, BRIDGE_DEPTH + 0.14),
      stoneDarkMat
    );
    shaft.position.y = (PIER_TOP_Y - 0.15) / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pierGroup.add(shaft);

    // Карактеристичен триаголен бранобран (cutwater) на столбовите во Вардар
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.38, PIER_TOP_Y + 0.15, 3), stoneWarmMat);
    prow.position.set(0, PIER_TOP_Y * 0.44, BRIDGE_DEPTH * 0.52);
    prow.rotation.y = Math.PI;
    prow.castShadow = true;
    pierGroup.add(prow);

    // Камена капител-плоча на врвот од столбот
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.18, BRIDGE_DEPTH + 0.24),
      stoneMat
    );
    cap.position.y = PIER_TOP_Y;
    cap.castShadow = true;
    cap.receiveShadow = true;
    pierGroup.add(cap);

    // Бела пена околу основата на столбот во водата
    const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
    foam.position.set(0, 0.05, 0);
    foam.scale.set(0.95, 1, 1.55);
    pierGroup.add(foam);

    pierGroup.position.set(px, 0, 0);
    scene.add(pierGroup);
  }

  // Мало дрвено кајче што весело се ниша и плови под мостот во Вардар!
  const rowboat = new THREE.Group();
  const boatHull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.26, 0.54), woodMat);
  boatHull.position.y = 0.14;
  boatHull.castShadow = true;
  const boatBow = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 4), woodDarkMat);
  boatBow.rotation.z = -Math.PI / 2;
  boatBow.rotation.x = Math.PI / 4;
  boatBow.position.set(0.72, 0.16, 0);
  const boatBench = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.5), stoneWarmMat);
  boatBench.position.set(-0.05, 0.28, 0);
  const oarLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6), woodDarkMat);
  oarLeft.position.set(-0.05, 0.26, 0.42);
  oarLeft.rotation.x = Math.PI / 2.6;
  const oarRight = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 6), woodDarkMat);
  oarRight.position.set(-0.05, 0.26, -0.42);
  oarRight.rotation.x = -Math.PI / 2.6;
  rowboat.add(boatHull, boatBow, boatBench, oarLeft, oarRight);
  rowboat.position.set(-1.5, 0.05, 2.35);
  scene.add(rowboat);

  // Дрвен градежен кран над Вардар (греда + количка + златен макара-тркало + јаже)
  const CRANE_Y = 6.25;
  const craneBeam = new THREE.Mesh(
    new THREE.BoxGeometry(TOTAL_SPAN + 3.2, 0.26, 0.28),
    woodMat
  );
  craneBeam.position.set(0, CRANE_Y, 0);
  craneBeam.castShadow = true;
  scene.add(craneBeam);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.6, 0.34), woodDarkMat);
    leg.position.set(side * (TOTAL_SPAN / 2 + 1.35), 4.05, 0);
    leg.castShadow = true;
    scene.add(leg);
  }

  const craneTrolley = new THREE.Group();
  const trolleyBody = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.38, 0.5), woodDarkMat);
  const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 8, 16), goldMat);
  pulley.position.y = -0.26;
  craneTrolley.add(trolleyBody, pulley);
  craneTrolley.position.set(LEFT_X + SPAN_W * 0.5, CRANE_Y - 0.16, 0);
  scene.add(craneTrolley);

  const ropeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, CRANE_Y - 0.4, 0),
    new THREE.Vector3(0, 4.4, 0),
  ]);
  const ropeLine = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0x6e4724 }));
  scene.add(ropeLine);

  // Светлечка водилка на активниот слот (свети ЗЕЛЕНО кога лакот е порамнет!)
  const guideGroup = new THREE.Group();
  const guideMat = new THREE.MeshBasicMaterial({
    color: PALETTE.gold,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const guidePad = new THREE.Mesh(new THREE.PlaneGeometry(SPAN_W - 0.12, BRIDGE_DEPTH + 0.1), guideMat);
  guidePad.rotation.x = -Math.PI / 2;
  guidePad.position.y = 0.06;
  const guideRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.14), guideMat);
  guideRibbon.position.set(0, 1.35, BRIDGE_DEPTH * 0.55);
  const guideLeftPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), guideMat);
  guideLeftPost.position.set(-(SPAN_W * 0.46), 0.65, BRIDGE_DEPTH * 0.55);
  const guideRightPost = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.15, 0.1), guideMat);
  guideRightPost.position.set(SPAN_W * 0.46, 0.65, BRIDGE_DEPTH * 0.55);
  guideGroup.add(guidePad, guideRibbon, guideLeftPost, guideRightPost);
  scene.add(guideGroup);

  // Фабрика за вистински заоблен камен лак со златен клучен камен и фенер!
  const bridgeLanterns = [];

  function createArchMesh(slotIndex) {
    const group = new THREE.Group();
    const halfW = SPAN_W * 0.5;
    const archH = ARCH_H + getDeckLift(slotIndex);
    const innerR = Math.min(halfW * 0.72, archH * 0.62);

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-innerR, 0);
    shape.absarc(0, 0, innerR, Math.PI, 0, true);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW, archH);
    shape.lineTo(-halfW, archH);
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: BRIDGE_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 16,
    });
    extrudeGeo.translate(0, 0, -BRIDGE_DEPTH / 2);

    const blockMat = stoneMat.clone();
    const tint = 0.96 + (slotIndex % 2) * 0.04;
    blockMat.color.setRGB(0.96 * tint, 0.935 * tint, 0.875 * tint);
    const archBody = new THREE.Mesh(extrudeGeo, blockMat);
    archBody.castShadow = true;
    archBody.receiveShadow = true;
    group.add(archBody);

    // Златен клучен камен (keystone) на врвот од лакот (напред и назад)
    const keystoneGeo = new THREE.BoxGeometry(0.28, 0.34, BRIDGE_DEPTH + 0.14);
    const keystone = new THREE.Mesh(keystoneGeo, goldMat);
    keystone.position.set(0, innerR + 0.18, 0);
    keystone.castShadow = true;
    group.add(keystone);

    // Камен парапет (ограда) на предниот и задниот раб на мостот
    for (const pz of [-BRIDGE_DEPTH * 0.45, BRIDGE_DEPTH * 0.45]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(SPAN_W + 0.02, 0.24, 0.14), stoneWarmMat);
      parapet.position.set(0, archH + 0.12, pz);
      parapet.castShadow = true;
      group.add(parapet);
    }

    // Мал фенер на мостот (се пали со златен сјај кога целиот мост ќе се спои!)
    const lanternPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.56, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b4852, roughness: 0.55, metalness: 0.4 })
    );
    lanternPost.position.set(0, archH + 0.5, BRIDGE_DEPTH * 0.45);
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const lanternBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), lanternGlassMat);
    lanternBulb.position.set(0, archH + 0.84, BRIDGE_DEPTH * 0.45);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 6), goldMat);
    lanternCap.position.set(0, archH + 0.98, BRIDGE_DEPTH * 0.45);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffe26b,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), haloMat);
    lanternHalo.position.copy(lanternBulb.position);

    group.add(lanternPost, lanternBulb, lanternCap, lanternHalo);
    group.userData = { lanternGlassMat, haloMat, archH };
    return group;
  }

  // Ефекти: златни искри и водни прскања
  const particles = [];
  const splashRings = [];
  const pendingTimeouts = [];

  function spawnSparkles(x, y, count, isGold) {
    const geo = new THREE.OctahedronGeometry(isGold ? 0.11 : 0.075, 0);
    for (let i = 0; i < count; i++) {
      const col = isGold ? (i % 2 === 0 ? PALETTE.gold : 0xfff2a6) : 0xf5efe0;
      const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
      );
      m.position.set(x + (Math.random() - 0.5) * 1.5, y, (Math.random() - 0.5) * 1.0);
      m.userData = {
        vx: (Math.random() - 0.5) * 3.2,
        vy: 1.5 + Math.random() * 2.3,
        vz: (Math.random() - 0.5) * 1.4,
        life: 0.85,
      };
      scene.add(m);
      particles.push(m);
    }
  }

  function spawnWaterSplash(x) {
    const dropGeo = new THREE.SphereGeometry(0.085, 6, 6);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        dropGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffffff : 0x9be6ff,
          transparent: true,
          opacity: 0.92,
        })
      );
      m.position.set(x + (Math.random() - 0.5) * 0.9, 0.12, (Math.random() - 0.5) * 0.8);
      m.userData = {
        vx: (Math.random() - 0.5) * 3.6,
        vy: 2.2 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 2.2,
        life: 0.72,
      };
      scene.add(m);
      particles.push(m);
    }

    const rMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.52, 22), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.08, 0);
    ring.userData = { life: 0.65 };
    scene.add(ring);
    splashRings.push(ring);
  }

  function lightUpBridgeLanterns() {
    bridgeLanterns.forEach((arch, idx) => {
      const tId = setTimeout(() => {
        if (destroyed) return;
        arch.userData.lanternGlassMat.emissive.setHex(0xffc933);
        arch.userData.lanternGlassMat.emissiveIntensity = 1.65;
        arch.userData.haloMat.opacity = 0.42;
        spawnSparkles(arch.position.x, PIER_TOP_Y + arch.userData.archH + 0.8, 12, true);
        sound.playCombo(idx % 6);
      }, idx * 95);
      pendingTimeouts.push(tId);
    });
  }

  // Состојба на играта
  let builtCount = 0;
  let score = 0;
  let lives = MAX_LIVES;
  let streak = 0;
  let swingTime = 0;
  let phase = 'swing'; // 'swing' | 'drop' | 'splash' | 'celebrate' | 'done'
  let dropVel = 0;
  let activeArch = null;
  let finished = false;
  let destroyed = false;

  const HIT_TOL = isHard ? SPAN_W * 0.34 : SPAN_W * 0.52;
  const PERFECT_TOL = isHard ? SPAN_W * 0.14 : SPAN_W * 0.24;
  const SWING_AMP = isHard ? 2.55 : 2.15;

  function getSlotX(index) {
    return LEFT_X + (index + 0.5) * SPAN_W;
  }

  function spawnNextArch() {
    const targetX = getSlotX(builtCount);
    const mesh = createArchMesh(builtCount);
    mesh.position.set(targetX, 4.15, 0);
    scene.add(mesh);
    activeArch = mesh;
    swingTime = Math.random() * Math.PI * 2;
    phase = 'swing';
  }

  function updateHUD(status, important = false) {
    onHUD({
      score: `Поени: ${score}`,
      goal: `Лакови: ${builtCount} / ${GOAL}`,
      time: `Срца: ${'❤️'.repeat(lives)}${'🤍'.repeat(MAX_LIVES - lives)}`,
      status,
      important,
    });
  }

  function triggerDrop() {
    if (finished || phase !== 'swing' || !activeArch) return;
    phase = 'drop';
    dropVel = 0;
    activeArch.rotation.z = 0;
    sound.playClick();
  }

  function finishGame(won, summary) {
    if (finished) return;
    finished = true;
    phase = 'done';
    const maxPossible = GOAL * 150;
    const stars = won
      ? score >= maxPossible * 0.85
        ? 3
        : score >= maxPossible * 0.68
          ? 2
          : 1
      : 0;
    if (won) sound.playSuccess();
    else sound.playError();
    onFinish({ won, score, stars, summary });
  }

  spawnNextArch();
  updateHUD('Спушти го камениот лак кога водилката ќе светне ЗЕЛЕНО! 🟢');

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

    // Бранови на реката Вардар
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(
        i,
        Math.sin(vx * 0.65 + elapsed * 2.1) * 0.055 + Math.cos(vz * 0.85 - elapsed * 1.6) * 0.04
      );
    }
    pos.needsUpdate = true;

    // Пуфкасти облачиња
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 13) c.position.x = -13;
    }

    // Дрвено кајче што мирно се ниша под Камениот мост
    rowboat.position.x = Math.sin(elapsed * 0.34) * 3.8;
    rowboat.position.y = 0.05 + Math.sin(elapsed * 2.8) * 0.05;
    rowboat.rotation.z = Math.cos(elapsed * 2.2) * 0.05;
    rowboat.rotation.y = Math.cos(elapsed * 0.34) >= 0 ? 0 : Math.PI;
    oarLeft.rotation.z = Math.sin(elapsed * 3.2) * 0.25;
    oarRight.rotation.z = -Math.sin(elapsed * 3.2) * 0.25;

    // Благо следење на камерата кон активниот лак (а на крај широк поглед на целиот мост!)
    const targetX = builtCount < GOAL ? getSlotX(builtCount) : 0;
    const desiredCamX = builtCount < GOAL ? targetX * 0.26 : 0;
    camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 3.5);
    camera.lookAt(camera.position.x * 0.5, 2.35, 0);

    // Движење на кранот и лакот
    if (activeArch) {
      if (phase === 'swing') {
        const speed = (isHard ? 1.75 : 1.2) + builtCount * (isHard ? 0.11 : 0.075);
        swingTime += dt * speed;
        const swingX = targetX + Math.sin(swingTime) * SWING_AMP;
        activeArch.position.x = swingX;
        activeArch.position.y = 4.2 + Math.cos(swingTime * 2) * 0.06;
        activeArch.rotation.z = -Math.cos(swingTime) * 0.07;

        craneTrolley.position.x = swingX;

        // Јаже од количката до лакот
        const ropeArr = ropeLine.geometry.attributes.position.array;
        ropeArr[0] = swingX;
        ropeArr[1] = CRANE_Y - 0.36;
        ropeArr[3] = swingX;
        ropeArr[4] = activeArch.position.y + activeArch.userData.archH;
        ropeLine.geometry.attributes.position.needsUpdate = true;
        ropeLine.visible = true;

        // Водилка на активниот отвор: ЗЕЛЕНО кога е во зоната за спојување!
        const err = Math.abs(swingX - targetX);
        const aligned = err <= HIT_TOL;
        const perfectZone = err <= PERFECT_TOL;
        guideGroup.visible = true;
        guideGroup.position.set(targetX, PIER_TOP_Y, 0);
        guideMat.color.setHex(perfectZone ? 0x2de367 : aligned ? PALETTE.green : PALETTE.gold);
        guideMat.opacity = perfectZone ? 0.78 : aligned ? 0.58 : 0.28;
      } else if (phase === 'drop') {
        ropeLine.visible = false;
        guideGroup.visible = false;
        dropVel += 22 * dt;
        activeArch.position.y -= dropVel * dt;

        const err = Math.abs(activeArch.position.x - targetX);
        if (activeArch.position.y <= PIER_TOP_Y && err <= HIT_TOL) {
          // Успешно поставен лак на столбовите!
          activeArch.position.set(targetX, PIER_TOP_Y, 0);
          const perfect = err <= PERFECT_TOL;
          bridgeLanterns.push(activeArch);
          builtCount += 1;

          if (perfect) {
            streak += 1;
            score += 150;
            sound.playPerfect();
          } else {
            streak = 0;
            score += 100;
            sound.playThud();
          }
          spawnSparkles(targetX, PIER_TOP_Y + 0.9, perfect ? 18 : 10, perfect);
          activeArch = null;

          if (builtCount >= GOAL) {
            phase = 'celebrate';
            updateHUD('Камениот мост блесна со златни фенери над Вардар! ✨🎉', true);
            lightUpBridgeLanterns();
            const winId = setTimeout(() => {
              if (!destroyed) {
                finishGame(
                  true,
                  `Браво мајсторе! Ги спои сите ${GOAL} лакови на Камениот мост преку Вардар со ${score} поени!`
                );
              }
            }, GOAL * 95 + 700);
            pendingTimeouts.push(winId);
          } else {
            updateHUD(
              perfect
                ? `СОВРШЕН КЛУЧЕН КАМЕН! ✨ +150${streak >= 2 ? ` (низа ×${streak}!)` : ''}`
                : 'Одлично споен лак! +100 поени 👏',
              true
            );
            spawnNextArch();
          }
        } else if (activeArch.position.y <= 0.05) {
          // Промашување — лакот паѓа во Вардар со прскање!
          const splashX = activeArch.position.x;
          scene.remove(activeArch);
          activeArch = null;
          lives -= 1;
          streak = 0;
          sound.playSplash();
          spawnWaterSplash(splashX);

          if (lives <= 0) {
            finishGame(
              false,
              'Неколку лакови паднаа во Вардар, но веќе одлично градиш! Обиди се уште еднаш!'
            );
          } else {
            updateHUD('Плус во Вардар! 💦 Нема гајле, пробај пак на истиот лак!', true);
            spawnNextArch();
          }
        }
      }
    } else {
      ropeLine.visible = false;
      guideGroup.visible = false;
    }

    // Анимација на искри и капки
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += (p.userData.vz || 0) * dt;
      p.rotation.y += dt * 4.5;
      p.userData.vy -= 4.2 * dt;
      p.userData.life -= dt;
      p.material.opacity = Math.max(0, p.userData.life * 1.2);
      if (p.userData.life <= 0) {
        scene.remove(p);
        particles.splice(i, 1);
      }
    }

    // Водни прстени при прскање
    for (let i = splashRings.length - 1; i >= 0; i--) {
      const r = splashRings[i];
      r.userData.life -= dt;
      const s = 1 + (0.65 - r.userData.life) * 3.8;
      r.scale.set(s, s, 1);
      r.material.opacity = Math.max(0, r.userData.life * 1.3);
      if (r.userData.life <= 0) {
        scene.remove(r);
        splashRings.splice(i, 1);
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      while (pendingTimeouts.length > 0) clearTimeout(pendingTimeouts.pop());
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    },
  };
}
