// Скопски крај — „Градител на Камениот Мост“ (Сончева 3D диорама за деца)
// 3/4 перспектива, автентични камени столбови со бранобрани, дрвен конзолен кран,
// 3D проѕирен ghost-лак што свети смарагдно-зелено при порамнување, меки сенки и фенери!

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
    fog: 0xd4effc,
    sandstone: 0xf5efe0,
    sandstoneWarm: 0xe7d6b5,
    sandstoneDark: 0xcfb995,
    sandstoneShadow: 0xb89f78,
    green: 0x3da84f,
    greenBright: 0x5cc45e,
    greenDeep: 0x2f8a42,
    water: 0x1ca3d4,
    gold: 0xf4b429,
    terracotta: 0xe0523c,
    wood: 0x9b6232,
    woodDark: 0x6e421d,
    iron: 0x39454f,
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.sky);
  scene.fog = new THREE.Fog(PALETTE.fog, 22, 54);

  // Драматична 3/4 перспектива за вистинска 3D длабочина на лаковите, столбовите и реката!
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  const CAM_BASE_X = isHard ? 4.4 : 4.2;
  const CAM_BASE_Y = isHard ? 6.1 : 5.7;
  const CAM_BASE_Z = isHard ? 12.2 : 10.9;
  camera.position.set(CAM_BASE_X, CAM_BASE_Y, CAM_BASE_Z);
  camera.lookAt(-0.4, 2.0, -0.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  container.appendChild(renderer.domElement);

  // Богато сончево осветлување со вистински меки сенки и топол контур
  scene.add(new THREE.HemisphereLight(0xf4fbff, 0x649652, 0.92));

  const sun = new THREE.DirectionalLight(0xfff3d4, 2.35);
  sun.position.set(-7.5, 13.5, 8.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -7;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight(0xcbeeff, 0.65);
  rimLight.position.set(9, 6, -9);
  scene.add(rimLight);

  // Пропорции на автентичниот Камен Мост преку Вардар
  const TOTAL_SPAN = isHard ? 11.2 : 9.6;
  const SPAN_W = TOTAL_SPAN / GOAL;
  const LEFT_X = -TOTAL_SPAN / 2;
  const PIER_TOP_Y = 1.55;
  const ARCH_H = 1.24;
  const BRIDGE_DEPTH = 2.05;
  const PIER_W = Math.max(0.5, SPAN_W * 0.39);

  // Материјали со топла тактилна диорама-завршница
  const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstone, roughness: 0.72 });
  const stoneWarmMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneWarm, roughness: 0.76 });
  const stoneDarkMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneDark, roughness: 0.8 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: PALETTE.sandstoneShadow, roughness: 0.84 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gold,
    emissive: 0xc27b08,
    emissiveIntensity: 0.24,
    roughness: 0.26,
    metalness: 0.48,
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: PALETTE.green, roughness: 0.88 });
  const grassBrightMat = new THREE.MeshStandardMaterial({ color: PALETTE.greenBright, roughness: 0.86 });
  const grassDeepMat = new THREE.MeshStandardMaterial({ color: PALETTE.greenDeep, roughness: 0.9 });
  const sandBankMat = new THREE.MeshStandardMaterial({ color: 0xe3cf9f, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: PALETTE.terracotta, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.wood, roughness: 0.76 });
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: PALETTE.woodDark, roughness: 0.84 });
  const ironMat = new THREE.MeshStandardMaterial({ color: PALETTE.iron, roughness: 0.45, metalness: 0.55 });

  // Блескава анимирана река Вардар (#1ca3d4) што прима меки сенки од столбовите и лаковите!
  const waterGeo = new THREE.PlaneGeometry(46, 28, 40, 22);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(
    waterGeo,
    new THREE.MeshStandardMaterial({
      color: PALETTE.water,
      roughness: 0.16,
      metalness: 0.2,
    })
  );
  water.receiveShadow = true;
  scene.add(water);

  // Помошна функција за слоевити Toy-Diorama дрвца со сенки
  function createToyTree(scale = 1) {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.9, 8), woodDarkMat);
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), grassMat);
    puff1.position.set(0, 1.15, 0);
    puff1.castShadow = true;
    puff1.receiveShadow = true;
    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.44, 11, 9), grassBrightMat);
    puff2.position.set(0.3, 1.38, 0.15);
    puff2.castShadow = true;
    const puff3 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), grassDeepMat);
    puff3.position.set(-0.28, 1.24, -0.14);
    puff3.castShadow = true;
    tree.add(trunk, puff1, puff2, puff3);
    tree.scale.setScalar(scale);
    return tree;
  }

  // Нежно извајани сончеви брегови (без остри зелени коцки!), камени кејови и Стара Чаршија
  for (const side of [-1, 1]) {
    const edgeX = side * (TOTAL_SPAN / 2);

    // Песочно-камен раб покрај водата
    const pebbleShore = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 0.55, 16), sandBankMat);
    pebbleShore.scale.set(1.25, 1, 2.2);
    pebbleShore.position.set(edgeX + side * 4.7, 0.16, -0.8);
    pebbleShore.receiveShadow = true;
    scene.add(pebbleShore);

    // Благ закосен зелен речен брег
    const grassSlope = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.9, 1.7, 16), grassMat);
    grassSlope.scale.set(1.22, 1, 2.15);
    grassSlope.position.set(edgeX + side * 4.95, 0.95, -0.9);
    grassSlope.receiveShadow = true;
    scene.add(grassSlope);

    // Мека сончева ридска тераса
    const hillMound = new THREE.Mesh(new THREE.SphereGeometry(4.1, 16, 12), grassBrightMat);
    hillMound.scale.set(1.2, 0.42, 1.55);
    hillMound.position.set(edgeX + side * 5.8, 1.68, -2.5);
    hillMound.receiveShadow = true;
    scene.add(hillMound);

    // Автентичен камен потпорен ѕид / кеј на двата краја од мостот
    const abutment = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, PIER_TOP_Y + 1.25, BRIDGE_DEPTH + 0.55),
      stoneDarkMat
    );
    abutment.position.set(edgeX + side * 0.52, (PIER_TOP_Y + 1.25) / 2 - 0.1, 0);
    abutment.castShadow = true;
    abutment.receiveShadow = true;
    scene.add(abutment);

    const abutmentCap = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.2, BRIDGE_DEPTH + 0.7),
      stoneMat
    );
    abutmentCap.position.set(edgeX + side * 0.52, PIER_TOP_Y + 1.2, 0);
    abutmentCap.castShadow = true;
    abutmentCap.receiveShadow = true;
    scene.add(abutmentCap);

    // Калдрма патека со камени ивичници што води кон мостот
    const approach = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.24, BRIDGE_DEPTH + 0.16),
      stoneWarmMat
    );
    approach.position.set(edgeX + side * 2.9, PIER_TOP_Y + 1.12, 0);
    approach.castShadow = true;
    approach.receiveShadow = true;
    scene.add(approach);

    // Слоевити Toy-Diorama дрвца на брегот
    const t1 = createToyTree(1.0);
    t1.position.set(edgeX + side * 2.1, 1.75, 2.5);
    const t2 = createToyTree(0.82);
    t2.position.set(edgeX + side * 3.4, 1.85, -2.6);
    const t3 = createToyTree(1.12);
    t3.position.set(edgeX + side * 4.5, 2.05, 1.6);
    scene.add(t1, t2, t3);
  }

  // Симпатични куќички од Старата Скопска Чаршија на левиот брег
  const bazaarHouses = [
    { x: LEFT_X - 3.3, z: -2.0, w: 1.25, h: 1.15, d: 1.05 },
    { x: LEFT_X - 4.7, z: -1.1, w: 1.1, h: 1.45, d: 1.0 },
  ];
  bazaarHouses.forEach((b) => {
    const hg = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), stoneMat);
    walls.position.y = b.h / 2;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.78, 0.65, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = b.h + 0.32;
    roof.castShadow = true;
    hg.add(walls, roof);
    hg.position.set(b.x, 1.8, b.z);
    scene.add(hg);
  });

  // Позадина: Планина Водно + златен Милениумски крст + тврдина Кале + меки облачиња
  const vodno = new THREE.Mesh(new THREE.ConeGeometry(10.5, 6.2, 10), grassMat);
  vodno.position.set(-7.5, 2.6, -18.5);
  scene.add(vodno);

  const vodnoEast = new THREE.Mesh(new THREE.ConeGeometry(8.5, 4.6, 10), grassBrightMat);
  vodnoEast.position.set(6.5, 1.9, -19.0);
  scene.add(vodnoEast);

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.14), goldMat);
  crossV.position.set(-7.5, 6.1, -18.5);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.14), goldMat);
  crossH.position.set(-7.5, 6.32, -18.5);
  scene.add(crossV, crossH);

  // Силуета на Скопско Кале на десниот рид
  const kaleGroup = new THREE.Group();
  const kaleBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 1.3), stoneWarmMat);
  kaleBase.position.y = 0.58;
  kaleBase.castShadow = true;
  kaleGroup.add(kaleBase);
  for (const kx of [-1.5, -0.5, 0.5, 1.5]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.72, 1.38), stoneMat);
    tower.position.set(kx, 0.86, 0);
    tower.castShadow = true;
    kaleGroup.add(tower);
  }
  kaleGroup.position.set(TOTAL_SPAN / 2 + 3.2, 2.25, -5.6);
  kaleGroup.rotation.y = -0.28;
  scene.add(kaleGroup);

  // Пуфкасти бели облачиња високо на небото
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 });
  [
    [-8.5, 8.2, -13],
    [0.8, 8.8, -15],
    [8.2, 7.9, -12],
  ].forEach(([cx, cy, cz], idx) => {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), cloudMat);
    p2.position.set(0.7, -0.08, 0.05);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), cloudMat);
    p3.position.set(-0.66, -0.1, -0.04);
    cg.add(p1, p2, p3);
    cg.position.set(cx, cy, cz);
    cg.userData = { speed: 0.2 + idx * 0.05 };
    scene.add(cg);
    clouds.push(cg);
  });

  // Масивни, автентични камени столбови на Камениот Мост (со стапа, бранобрани и капители!)
  const foamRingGeo = new THREE.RingGeometry(0.56, 0.78, 20);
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });

  function getDeckLift(slotIndex) {
    const t = (slotIndex + 0.5) / GOAL;
    return Math.sin(t * Math.PI) * 0.34;
  }

  for (let i = 1; i < GOAL; i++) {
    const px = LEFT_X + i * SPAN_W;
    const pierGroup = new THREE.Group();

    // 1. Широка камена стапа во водата (plinth)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(PIER_W + 0.22, 0.5, BRIDGE_DEPTH + 0.42),
      stoneTrimMat
    );
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pierGroup.add(plinth);

    // 2. Масивно камено тело на столбот
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(PIER_W, PIER_TOP_Y - 0.14, BRIDGE_DEPTH + 0.18),
      stoneDarkMat
    );
    shaft.position.y = 0.36 + (PIER_TOP_Y - 0.14) / 2 - 0.22;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    pierGroup.add(shaft);

    // Декоративен хоризонтален камен појас на средина од столбот
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(PIER_W + 0.08, 0.14, BRIDGE_DEPTH + 0.26),
      stoneWarmMat
    );
    belt.position.y = 0.86;
    belt.castShadow = true;
    pierGroup.add(belt);

    // 3. Автентични триаголни камени бранобрани (cutwaters) напред и назад
    for (const cz of [-1, 1]) {
      const cutShape = new THREE.Shape();
      const cw = PIER_W * 0.5;
      cutShape.moveTo(-cw, 0);
      cutShape.lineTo(cw, 0);
      cutShape.lineTo(0, 0.46);
      cutShape.closePath();
      const cutGeo = new THREE.ExtrudeGeometry(cutShape, {
        depth: PIER_TOP_Y - 0.28,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.025,
        bevelSegments: 1,
      });
      cutGeo.rotateX(-Math.PI / 2);
      const cutwater = new THREE.Mesh(cutGeo, stoneWarmMat);
      cutwater.position.set(0, 0.12, cz * (BRIDGE_DEPTH * 0.5 + 0.08));
      if (cz > 0) cutwater.rotation.y = Math.PI;
      cutwater.castShadow = true;
      cutwater.receiveShadow = true;
      pierGroup.add(cutwater);

      // Коси камени капачиња врз бранобраните
      const capSlope = new THREE.Mesh(
        new THREE.ConeGeometry(PIER_W * 0.52, 0.34, 3),
        stoneMat
      );
      capSlope.position.set(0, PIER_TOP_Y - 0.02, cz * (BRIDGE_DEPTH * 0.5 + 0.2));
      capSlope.rotation.y = cz > 0 ? 0 : Math.PI;
      capSlope.castShadow = true;
      pierGroup.add(capSlope);
    }

    // 4. Широк закосен капител-корниз врз кој лежат сводовите на лаковите
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(PIER_W + 0.2, 0.2, BRIDGE_DEPTH + 0.34),
      stoneMat
    );
    cap.position.y = PIER_TOP_Y - 0.02;
    cap.castShadow = true;
    cap.receiveShadow = true;
    pierGroup.add(cap);

    // Бела водена пена околу основата на столбот
    const foam = new THREE.Mesh(foamRingGeo, foamRingMat);
    foam.position.set(0, 0.04, 0);
    foam.scale.set(0.95, 1, 2.0);
    pierGroup.add(foam);

    pierGroup.position.set(px, 0, 0);
    scene.add(pierGroup);
  }

  // Мало дрвено кајче со две весла што мирно се ниша во бистриот Вардар!
  const rowboat = new THREE.Group();
  const boatHull = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 0.56), woodMat);
  boatHull.position.y = 0.14;
  boatHull.castShadow = true;
  boatHull.receiveShadow = true;
  const boatTrim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.6), goldMat);
  boatTrim.position.y = 0.28;
  const boatBow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.44, 4), woodDarkMat);
  boatBow.rotation.z = -Math.PI / 2;
  boatBow.rotation.x = Math.PI / 4;
  boatBow.position.set(0.74, 0.16, 0);
  boatBow.castShadow = true;
  const boatBench = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.52), stoneWarmMat);
  boatBench.position.set(-0.05, 0.28, 0);
  const oarLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 6), woodDarkMat);
  oarLeft.position.set(-0.05, 0.26, 0.44);
  oarLeft.rotation.x = Math.PI / 2.6;
  const oarRight = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.96, 6), woodDarkMat);
  oarRight.position.set(-0.05, 0.26, -0.44);
  oarRight.rotation.x = -Math.PI / 2.6;
  rowboat.add(boatHull, boatTrim, boatBow, boatBench, oarLeft, oarRight);
  rowboat.position.set(-1.5, 0.05, 2.75);
  scene.add(rowboat);

  // Шармантен дрвен конзолен кран (Derrick Crane) зад мостот со попречни греди, противтежа и железна кука!
  const craneDerrick = new THREE.Group();
  const CRANE_Z = -2.75;
  const BOOM_TIP_Y = 5.55;

  // Дрвена основа / платформа на тркала со камена противтежа
  const sledBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 1.5), woodDarkMat);
  sledBase.position.set(0, 1.35, CRANE_Z);
  sledBase.castShadow = true;
  sledBase.receiveShadow = true;
  craneDerrick.add(sledBase);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.85), stoneDarkMat);
  counterweight.position.set(0, 1.85, CRANE_Z - 0.38);
  counterweight.castShadow = true;
  craneDerrick.add(counterweight);

  // Столбови под основата во реката
  for (const lx of [-0.55, 0.55]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 8), woodDarkMat);
    pile.position.set(lx, 0.65, CRANE_Z);
    pile.castShadow = true;
    craneDerrick.add(pile);
  }

  // Вертикален дрвен јарбол со A-рамка и дијагонална X-поддршка
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.45, 0.24), woodMat);
  mast.position.set(0, 3.65, CRANE_Z + 0.1);
  mast.castShadow = true;
  craneDerrick.add(mast);

  for (const sx of [-0.45, 0.45]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 0.14), woodDarkMat);
    strut.position.set(sx * 0.55, 2.85, CRANE_Z - 0.15);
    strut.rotation.z = sx > 0 ? 0.22 : -0.22;
    strut.rotation.x = 0.14;
    strut.castShadow = true;
    craneDerrick.add(strut);
  }

  // Дијагонална дрвена конзолна стрела (jib boom) над мостот (од z = CRANE_Z до z = 0)
  const jibStart = new THREE.Vector3(0, 3.05, CRANE_Z + 0.12);
  const jibEnd = new THREE.Vector3(0, BOOM_TIP_Y, 0);
  const jibVec = jibEnd.clone().sub(jibStart);
  const jibLen = jibVec.length();
  const jibBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, jibLen), woodMat);
  jibBeam.position.copy(jibStart).add(jibEnd).multiplyScalar(0.5);
  jibBeam.lookAt(jibEnd);
  jibBeam.castShadow = true;
  craneDerrick.add(jibBeam);

  // Попречна потпорна греда на стрелата
  const braceStart = new THREE.Vector3(0, 2.05, CRANE_Z + 0.12);
  const braceEnd = new THREE.Vector3(0, 4.25, CRANE_Z * 0.45);
  const braceLen = braceEnd.distanceTo(braceStart);
  const jibBrace = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, braceLen), woodDarkMat);
  jibBrace.position.copy(braceStart).add(braceEnd).multiplyScalar(0.5);
  jibBrace.lookAt(braceEnd);
  jibBrace.castShadow = true;
  craneDerrick.add(jibBrace);

  // Затегнато челично/конопно јаже од врвот на јарболот до врвот на стрелата
  const stayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 5.75, CRANE_Z + 0.1),
    jibEnd,
  ]);
  const stayLine = new THREE.Line(stayGeo, new THREE.LineBasicMaterial({ color: 0x5c3a1a }));
  craneDerrick.add(stayLine);

  // Златно-месингана макара (pulley) на врвот од стрелата
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 18), goldMat);
  pulleyWheel.rotation.y = Math.PI / 2;
  pulleyWheel.position.set(0, BOOM_TIP_Y - 0.16, 0);
  pulleyWheel.castShadow = true;
  craneDerrick.add(pulleyWheel);

  scene.add(craneDerrick);

  // Јаже и железна кука + дрвена греда за подигање што го носат активниот лак!
  const hoistRopeGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, BOOM_TIP_Y - 0.25, 0),
    new THREE.Vector3(0, 3.8, 0),
  ]);
  const hoistRope = new THREE.Line(hoistRopeGeo, new THREE.LineBasicMaterial({ color: 0x4f3116 }));
  scene.add(hoistRope);

  const hookRig = new THREE.Group();
  const hookRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 14), ironMat);
  hookRing.position.y = 0.24;
  const spreaderBar = new THREE.Mesh(new THREE.BoxGeometry(SPAN_W * 0.72, 0.09, 0.12), woodDarkMat);
  spreaderBar.position.y = 0.1;
  spreaderBar.castShadow = true;
  hookRig.add(hookRing, spreaderBar);
  scene.add(hookRig);

  // Заедничка геометрија за заоблен камен свод на Камениот Мост
  function createArchShape(slotIndex) {
    const halfW = SPAN_W * 0.5;
    const archH = ARCH_H + getDeckLift(slotIndex);
    const innerR = Math.min(halfW * 0.76, archH * 0.68);

    const shape = new THREE.Shape();
    shape.moveTo(-halfW, 0);
    shape.lineTo(-innerR, 0);
    shape.absarc(0, 0, innerR, Math.PI, 0, true);
    shape.lineTo(halfW, 0);
    shape.lineTo(halfW, archH);
    shape.lineTo(-halfW, archH);
    shape.closePath();

    return { shape, halfW, archH, innerR };
  }

  // Фабрика за вистински камен свод со испакнат лачен раб, златен клучен камен и фенер!
  const bridgeLanterns = [];

  function createArchMesh(slotIndex) {
    const group = new THREE.Group();
    const { shape, archH, innerR } = createArchShape(slotIndex);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: BRIDGE_DEPTH,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 20,
    });
    extrudeGeo.translate(0, 0, -BRIDGE_DEPTH / 2);

    const blockMat = stoneMat.clone();
    const tint = 0.965 + (slotIndex % 2) * 0.035;
    blockMat.color.setRGB(0.96 * tint, 0.935 * tint, 0.875 * tint);
    const archBody = new THREE.Mesh(extrudeGeo, blockMat);
    archBody.castShadow = true;
    archBody.receiveShadow = true;
    group.add(archBody);

    // Испакнат релјефен камен лачен венец (voussoir ring) на предната и задната страна
    const rimGeo = new THREE.RingGeometry(innerR, innerR + 0.14, 20, 1, 0, Math.PI);
    for (const rz of [-BRIDGE_DEPTH / 2 - 0.055, BRIDGE_DEPTH / 2 + 0.055]) {
      const rim = new THREE.Mesh(rimGeo, stoneWarmMat);
      rim.position.set(0, 0, rz);
      if (rz < 0) rim.rotation.y = Math.PI;
      group.add(rim);
    }

    // Истакнат резбан златен клучен камен (keystone) на врвот од лакот
    const keystone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.12, 0.34, 4),
      goldMat
    );
    keystone.rotation.y = Math.PI / 4;
    keystone.scale.set(1.0, 1.0, (BRIDGE_DEPTH + 0.24) / 0.26);
    keystone.position.set(0, innerR + 0.17, 0);
    keystone.castShadow = true;
    group.add(keystone);

    // Калдрма коловоз на врвот од мостот
    const cobble = new THREE.Mesh(
      new THREE.BoxGeometry(SPAN_W + 0.02, 0.08, BRIDGE_DEPTH - 0.16),
      stoneDarkMat
    );
    cobble.position.set(0, archH + 0.04, 0);
    cobble.receiveShadow = true;
    group.add(cobble);

    // Камени парапет-огради напред и назад
    for (const pz of [-BRIDGE_DEPTH * 0.44, BRIDGE_DEPTH * 0.44]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(SPAN_W + 0.04, 0.28, 0.18), stoneWarmMat);
      parapet.position.set(0, archH + 0.14, pz);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      group.add(parapet);
    }

    // Кован фенер на предната ограда (се пали со златен блесок кога целиот мост ќе се спои!)
    const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.56, 6), ironMat);
    lanternPost.position.set(0, archH + 0.52, BRIDGE_DEPTH * 0.44);
    lanternPost.castShadow = true;
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const lanternBulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 1), lanternGlassMat);
    lanternBulb.position.set(0, archH + 0.85, BRIDGE_DEPTH * 0.44);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.14, 6), goldMat);
    lanternCap.position.set(0, archH + 1.0, BRIDGE_DEPTH * 0.44);

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffe26b,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), haloMat);
    lanternHalo.position.copy(lanternBulb.position);

    group.add(lanternPost, lanternBulb, lanternCap, lanternHalo);
    group.userData = { lanternGlassMat, haloMat, archH };
    return group;
  }

  // НЕПОГРЕШЛИВ 3D ПРОЅИРЕН GHOST-ЛАК ПРЕГЛЕД директно во активниот отвор меѓу столбовите!
  let ghostGroup = null;
  let ghostFillMat = null;
  let ghostEdgeMat = null;
  let ghostArrowMat = null;
  let ghostArrow = null;

  function rebuildGhostPreview(slotIndex) {
    if (ghostGroup) {
      scene.remove(ghostGroup);
      ghostGroup = null;
    }
    if (slotIndex >= GOAL) return;

    const { shape, archH } = createArchShape(slotIndex);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: BRIDGE_DEPTH,
      bevelEnabled: false,
      curveSegments: 18,
    });
    geo.translate(0, 0, -BRIDGE_DEPTH / 2);

    ghostFillMat = new THREE.MeshBasicMaterial({
      color: PALETTE.gold,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const ghostMesh = new THREE.Mesh(geo, ghostFillMat);

    ghostEdgeMat = new THREE.LineBasicMaterial({
      color: 0xffe37d,
      transparent: true,
      opacity: 0.92,
    });
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), ghostEdgeMat);

    // Долна светлечка зона меѓу столбовите
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(SPAN_W - 0.08, BRIDGE_DEPTH + 0.16),
      ghostFillMat
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;

    // Стрелка-покажувач над активниот слот
    ghostArrowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.gold,
      transparent: true,
      opacity: 0.95,
    });
    ghostArrow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 6), ghostArrowMat);
    ghostArrow.rotation.x = Math.PI;
    ghostArrow.position.set(0, archH + 0.72, BRIDGE_DEPTH * 0.46);

    ghostGroup = new THREE.Group();
    ghostGroup.add(ghostMesh, edges, pad, ghostArrow);
    ghostGroup.position.set(getSlotX(slotIndex), PIER_TOP_Y, 0);
    scene.add(ghostGroup);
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
      m.position.set(x + (Math.random() - 0.5) * 1.4, y, (Math.random() - 0.5) * 1.2);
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
      m.position.set(x + (Math.random() - 0.5) * 0.9, 0.12, (Math.random() - 0.5) * 0.9);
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
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.55, 24), rMat);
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
        arch.userData.haloMat.opacity = 0.45;
        spawnSparkles(arch.position.x, PIER_TOP_Y + arch.userData.archH + 0.85, 12, true);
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
  let phase = 'swing';
  let dropVel = 0;
  let activeArch = null;
  let finished = false;
  let destroyed = false;

  const HIT_TOL = isHard ? SPAN_W * 0.35 : SPAN_W * 0.54;
  const PERFECT_TOL = isHard ? SPAN_W * 0.15 : SPAN_W * 0.25;
  const SWING_AMP = isHard ? 2.35 : 1.95;

  function getSlotX(index) {
    return LEFT_X + (index + 0.5) * SPAN_W;
  }

  function spawnNextArch() {
    const targetX = getSlotX(builtCount);
    const mesh = createArchMesh(builtCount);
    mesh.position.set(targetX, 3.85, 0);
    scene.add(mesh);
    activeArch = mesh;
    swingTime = Math.random() * Math.PI * 2;
    phase = 'swing';
    rebuildGhostPreview(builtCount);
  }

  function updateHUD(status, important = false) {
    onHUD({
      score: `Поени: ${score}`,
      goal: `Лакови: ${builtCount} / ${GOAL}`,
      time: { label: 'Срца:', hearts: { current: lives, max: MAX_LIVES } },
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
  updateHUD('Спушти го камениот лак кога проѕирниот преглед ќе светне ЗЕЛЕНО! [target]');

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
  let craneCurrentX = getSlotX(0);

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
        Math.sin(vx * 0.65 + elapsed * 2.1) * 0.05 + Math.cos(vz * 0.85 - elapsed * 1.6) * 0.038
      );
    }
    pos.needsUpdate = true;

    // Пуфкасти облачиња
    for (const c of clouds) {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 13) c.position.x = -13;
    }

    // Дрвено кајче што мирно се ниша пред Камениот мост
    rowboat.position.x = Math.sin(elapsed * 0.34) * 3.6;
    rowboat.position.y = 0.05 + Math.sin(elapsed * 2.8) * 0.045;
    rowboat.rotation.z = Math.cos(elapsed * 2.2) * 0.05;
    rowboat.rotation.y = Math.cos(elapsed * 0.34) >= 0 ? 0 : Math.PI;
    oarLeft.rotation.z = Math.sin(elapsed * 3.2) * 0.25;
    oarRight.rotation.z = -Math.sin(elapsed * 3.2) * 0.25;

    // 3/4 перспектива што благо го прати активниот лак, а при победа го покажува целиот мост!
    const targetX = builtCount < GOAL ? getSlotX(builtCount) : 0;
    const focusX = builtCount < GOAL ? targetX * 0.32 : 0;
    const desiredCamX = CAM_BASE_X + focusX;
    camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 3.2);
    camera.lookAt(focusX * 0.85, 2.05, -0.15);

    // Дрвениот конзолен кран мазно го прати активниот отвор
    craneCurrentX += (targetX - craneCurrentX) * Math.min(1, dt * 5.0);
    craneDerrick.position.x = craneCurrentX;

    if (activeArch) {
      if (phase === 'swing') {
        const speed = (isHard ? 1.72 : 1.18) + builtCount * (isHard ? 0.1 : 0.072);
        swingTime += dt * speed;
        const swingX = targetX + Math.sin(swingTime) * SWING_AMP;
        activeArch.position.x = swingX;
        activeArch.position.y = 3.8 + Math.cos(swingTime * 2) * 0.055;
        activeArch.rotation.z = -Math.cos(swingTime) * 0.065;

        // Позиција на куката и јажето од врвот на конзолната стрела до лакот
        const hookY = activeArch.position.y + activeArch.userData.archH + 0.14;
        hookRig.position.set(swingX, hookY, 0);
        hookRig.rotation.z = activeArch.rotation.z;
        hookRig.visible = true;

        const ropeArr = hoistRope.geometry.attributes.position.array;
        ropeArr[0] = craneCurrentX;
        ropeArr[1] = BOOM_TIP_Y - 0.2;
        ropeArr[2] = 0;
        ropeArr[3] = swingX;
        ropeArr[4] = hookY + 0.28;
        ropeArr[5] = 0;
        hoistRope.geometry.attributes.position.needsUpdate = true;
        hoistRope.visible = true;

        // 3D Ghost-лак преглед: ЗЕЛЕНО + пулсирање кога лакот е порамнет!
        if (ghostGroup) {
          ghostGroup.visible = true;
          const err = Math.abs(swingX - targetX);
          const aligned = err <= HIT_TOL;
          const perfectZone = err <= PERFECT_TOL;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.5);
          if (perfectZone) {
            ghostFillMat.color.setHex(0x2ef26e);
            ghostFillMat.opacity = 0.54 + pulse * 0.16;
            ghostEdgeMat.color.setHex(0xb8ffd0);
            ghostArrowMat.color.setHex(0x2ef26e);
          } else if (aligned) {
            ghostFillMat.color.setHex(0x35d665);
            ghostFillMat.opacity = 0.44 + pulse * 0.12;
            ghostEdgeMat.color.setHex(0x8effb0);
            ghostArrowMat.color.setHex(0x35d665);
          } else {
            ghostFillMat.color.setHex(PALETTE.gold);
            ghostFillMat.opacity = 0.26 + pulse * 0.08;
            ghostEdgeMat.color.setHex(0xffe37d);
            ghostArrowMat.color.setHex(PALETTE.gold);
          }
          if (ghostArrow) {
            ghostArrow.position.y =
              ARCH_H + getDeckLift(builtCount) + 0.72 + Math.sin(elapsed * 5.2) * 0.14;
          }
        }
      } else if (phase === 'drop') {
        hoistRope.visible = false;
        hookRig.visible = false;
        dropVel += 22 * dt;
        activeArch.position.y -= dropVel * dt;

        const err = Math.abs(activeArch.position.x - targetX);
        if (activeArch.position.y <= PIER_TOP_Y && err <= HIT_TOL) {
          activeArch.position.set(targetX, PIER_TOP_Y, 0);
          const perfect = err <= PERFECT_TOL;
          bridgeLanterns.push(activeArch);
          builtCount += 1;

          if (ghostGroup) {
            scene.remove(ghostGroup);
            ghostGroup = null;
          }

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
          const splashX = activeArch.position.x;
          scene.remove(activeArch);
          activeArch = null;
          lives -= 1;
          streak = 0;
          sound.playSplash();
          spawnWaterSplash(splashX);

          if (lives <= 0) {
            if (ghostGroup) {
              scene.remove(ghostGroup);
              ghostGroup = null;
            }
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
      hoistRope.visible = false;
      hookRig.visible = false;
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
