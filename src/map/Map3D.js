// Фотореалистична 3D релјефна карта на Македонија во Three.js
// Секој од 8-те региони има сопствен 3D топографски меш, реални планини,
// анимирани езера, реки, 3D знаменитости, динамично осветлување и камера.

import * as THREE from 'three';
import {
  MAP_BOUNDS,
  REGIONS,
  LAKES,
  RIVERS,
  PEAKS,
  lonLatToWorld,
  pointInPolygon,
} from '../data/regions.js';
import { getElevation, getHypsometricColor, fbm } from './terrainHeight.js';

// Процедурална микро-текстура (карпа/шума/релјеф) за реалистичен сјај и грубост
function createTerrainDetailTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x * 0.09, y * 0.09, 4);
      const fine = fbm(x * 0.35, y * 0.35, 2);
      const v = Math.floor(170 + (n - 0.5) * 80 + (fine - 0.5) * 35);
      const clamped = Math.max(120, Math.min(255, v));
      const idx = (y * size + x) * 4;
      img.data[idx] = clamped;
      img.data[idx + 1] = clamped;
      img.data[idx + 2] = clamped;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  return tex;
}

// Процедурална нормална текстура за реални езерски бранови
function createWaterBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const w1 = Math.sin(x * 0.22 + y * 0.14) * 0.5 + 0.5;
      const w2 = Math.cos(x * 0.15 - y * 0.28) * 0.5 + 0.5;
      const n = fbm(x * 0.12, y * 0.12, 3);
      const v = Math.floor((w1 * 0.35 + w2 * 0.35 + n * 0.3) * 255);
      const idx = (y * size + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export class MacedoniaMap3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onHoverRegion = callbacks.onHoverRegion || (() => {});
    this.onSelectRegion = callbacks.onSelectRegion || (() => {});
    this.onProjectionUpdate = callbacks.onProjectionUpdate || (() => {});

    this.hoveredRegionId = null;
    this.selectedRegionId = null;
    this.completedRegions = new Set();
    this.motionPaused = false;
    this.timeOfDay = 'sunset'; // 'morning' | 'noon' | 'sunset'

    this.regionMeshes = new Map();
    this.regionGroups = new Map();
    this.regionBorderLines = new Map();
    this.regionLift = new Map();
    this.landmarks = new Map();
    this.clouds = [];

    // Сферична орбитална камера со мазно придушување
    this.camTarget = new THREE.Vector3(0, 0.2, 0.15);
    this.camDesiredTarget = new THREE.Vector3(0, 0.2, 0.15);
    this.spherical = { theta: 0.06, phi: 0.86, radius: 13.8 };
    this.desiredSpherical = { theta: 0.06, phi: 0.86, radius: 13.8 };

    this.pointer = new THREE.Vector2(-99, -99);
    this.raycaster = new THREE.Raycaster();
    this.isDragging = false;
    this.dragMoved = false;
    this.prevPointer = { x: 0, y: 0 };

    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.rafId = null;
    this.disposed = false;

    this.initScene();
    this.buildCartographicTable();
    this.buildRegionsTerrain();
    this.buildLakesAndRivers();
    this.buildLandmarks();
    this.buildClouds();
    this.applyTimeOfDay(this.timeOfDay);
    this.bindEvents();
    this.resize();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x13191c);
    this.scene.fog = new THREE.FogExp2(0x13191c, 0.022);

    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // Осветлување (Сонце + Небесно полусферно + Топол обратен сјај)
    this.hemiLight = new THREE.HemisphereLight(0xd9e8f5, 0x3b3328, 0.68);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfb0, 2.3);
    this.sunLight.position.set(11, 14, 7);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 38;
    const d = 10;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x7ca6c4, 0.55);
    this.rimLight.position.set(-10, 6, -9);
    this.scene.add(this.rimLight);

    this.mapRoot = new THREE.Group();
    this.scene.add(this.mapRoot);
  }

  buildCartographicTable() {
    // Суптилна темно-камена релјефна подлога со картографска рамка (како музејска макета)
    const baseGeo = new THREE.CylinderGeometry(11.4, 11.9, 0.55, 64);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1b2122,
      roughness: 0.88,
      metalness: 0.12,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.42;
    base.receiveShadow = true;
    this.mapRoot.add(base);

    // Месинган картографски прстен околу основата
    const ringGeo = new THREE.TorusGeometry(11.35, 0.055, 16, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xb68b3e,
      roughness: 0.36,
      metalness: 0.72,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.14;
    this.mapRoot.add(ring);

    // Тенки координатни паралели и меридијани гравирани на подлогата
    const gridMat = new THREE.LineBasicMaterial({
      color: 0xc89b3c,
      transparent: true,
      opacity: 0.16,
    });
    for (let i = -8; i <= 8; i += 2) {
      const ptsH = [];
      const ptsV = [];
      for (let t = -10.5; t <= 10.5; t += 0.5) {
        if (t * t + i * i <= 11.1 * 11.1) {
          ptsH.push(new THREE.Vector3(t, -0.135, i));
          ptsV.push(new THREE.Vector3(i, -0.135, t));
        }
      }
      if (ptsH.length > 1) {
        this.mapRoot.add(
          new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsH), gridMat)
        );
      }
      if (ptsV.length > 1) {
        this.mapRoot.add(
          new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsV), gridMat)
        );
      }
    }
  }

  buildRegionsTerrain() {
    const detailTex = createTerrainDetailTexture();
    const cols = 156;
    const rows = 118;
    const elevScale = 1.12;

    const lonSpan = MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon;
    const latSpan = MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat;

    // Пресметуваме висинска мрежа еднаш за цела Македонија за апсолутно беспрекорни рабови
    const grid = new Array((rows + 1) * (cols + 1));
    for (let r = 0; r <= rows; r++) {
      const lat = MAP_BOUNDS.minLat + (r / rows) * latSpan;
      for (let c = 0; c <= cols; c++) {
        const lon = MAP_BOUNDS.minLon + (c / cols) * lonSpan;
        const { x, z } = lonLatToWorld(lon, lat);
        const elev = getElevation(lon, lat);
        grid[r * (cols + 1) + c] = { lon, lat, x, y: elev * elevScale, z, elev };
      }
    }

    // Бафери за секој регион посебно
    const buffers = new Map();
    for (const reg of REGIONS) {
      buffers.set(reg.id, { positions: [], colors: [], uvs: [] });
      this.regionLift.set(reg.id, { current: 0, target: 0 });
    }

    // Доделување на секој триаголник од мрежата на точниот регион
    const findRegionForPoint = (lon, lat) => {
      for (let i = 0; i < REGIONS.length; i++) {
        if (pointInPolygon(lon, lat, REGIONS[i].polygon)) {
          return REGIONS[i];
        }
      }
      return null;
    };

    const pushTri = (buf, a, b, c, reg) => {
      // Локален наклон за реалистично избивање на карпи
      const e1x = b.x - a.x;
      const e1y = b.y - a.y;
      const e1z = b.z - a.z;
      const e2x = c.x - a.x;
      const e2y = c.y - a.y;
      const e2z = c.z - a.z;
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const slope = Math.max(0, 1 - Math.abs(ny / nLen));

      for (const v of [a, b, c]) {
        buf.positions.push(v.x, v.y, v.z);
        const [cr, cg, cb] = getHypsometricColor(v.elev, reg.tint, slope);
        buf.colors.push(cr, cg, cb);
        buf.uvs.push(
          (v.lon - MAP_BOUNDS.minLon) / lonSpan,
          (v.lat - MAP_BOUNDS.minLat) / latSpan
        );
      }
    };

    // Помошна за странични геолошки ѕидови на рабовите на регионот
    const cellRegion = new Array(rows * cols).fill(null);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const p00 = grid[r * (cols + 1) + c];
        const p10 = grid[r * (cols + 1) + c + 1];
        const p01 = grid[(r + 1) * (cols + 1) + c];
        const p11 = grid[(r + 1) * (cols + 1) + c + 1];
        const midLon = (p00.lon + p11.lon) * 0.5;
        const midLat = (p00.lat + p11.lat) * 0.5;
        const reg = findRegionForPoint(midLon, midLat);
        cellRegion[r * cols + c] = reg;
        if (!reg) continue;
        const buf = buffers.get(reg.id);
        // Двата триаголника со CCW ориентација нагоре
        pushTri(buf, p00, p10, p11, reg);
        pushTri(buf, p00, p11, p01, reg);
      }
    }

    // Додаваме геолошки слоевити странични ѕидови (skirt) по периметарот на секој регион
    const skirtBottom = -0.14;
    const pushSkirtQuad = (buf, a, b) => {
      const aBot = { x: a.x, y: skirtBottom, z: a.z };
      const bBot = { x: b.x, y: skirtBottom, z: b.z };
      const rockTop = [0.34, 0.31, 0.27];
      const rockBot = [0.16, 0.15, 0.14];
      // Tri 1
      buf.positions.push(a.x, a.y, a.z, aBot.x, aBot.y, aBot.z, b.x, b.y, b.z);
      buf.colors.push(...rockTop, ...rockBot, ...rockTop);
      buf.uvs.push(0, 1, 0, 0, 1, 1);
      // Tri 2
      buf.positions.push(b.x, b.y, b.z, aBot.x, aBot.y, aBot.z, bBot.x, bBot.y, bBot.z);
      buf.colors.push(...rockTop, ...rockBot, ...rockBot);
      buf.uvs.push(1, 1, 0, 0, 1, 0);
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const reg = cellRegion[r * cols + c];
        if (!reg) continue;
        const buf = buffers.get(reg.id);
        const p00 = grid[r * (cols + 1) + c];
        const p10 = grid[r * (cols + 1) + c + 1];
        const p01 = grid[(r + 1) * (cols + 1) + c];
        const p11 = grid[(r + 1) * (cols + 1) + c + 1];

        if (r === 0 || cellRegion[(r - 1) * cols + c] !== reg) pushSkirtQuad(buf, p00, p10);
        if (r === rows - 1 || cellRegion[(r + 1) * cols + c] !== reg) pushSkirtQuad(buf, p11, p01);
        if (c === 0 || cellRegion[r * cols + (c - 1)] !== reg) pushSkirtQuad(buf, p01, p00);
        if (c === cols - 1 || cellRegion[r * cols + (c + 1)] !== reg) pushSkirtQuad(buf, p10, p11);
      }
    }

    // Создавање на 3D Mesh + Златна релјефна граница за секој регион
    for (const reg of REGIONS) {
      const group = new THREE.Group();
      group.userData.regionId = reg.id;

      const buf = buffers.get(reg.id);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.colors, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: detailTex,
        bumpMap: detailTex,
        bumpScale: 0.035,
        roughness: 0.84,
        metalness: 0.04,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.regionId = reg.id;
      group.add(mesh);

      // Гранична линија прецизно положена врз 3D релјефот
      const borderPts = [];
      const poly = reg.polygon;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const segs = 10;
        for (let s = 0; s < segs; s++) {
          const t = s / segs;
          const lon = a[0] + (b[0] - a[0]) * t;
          const lat = a[1] + (b[1] - a[1]) * t;
          const { x, z } = lonLatToWorld(lon, lat);
          const y = getElevation(lon, lat) * elevScale + 0.038;
          borderPts.push(new THREE.Vector3(x, y, z));
        }
      }
      if (borderPts.length > 0) borderPts.push(borderPts[0].clone());

      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderMat = new THREE.LineBasicMaterial({
        color: 0xe2c37c,
        transparent: true,
        opacity: 0.55,
      });
      const borderLine = new THREE.Line(borderGeo, borderMat);
      group.add(borderLine);

      this.regionGroups.set(reg.id, group);
      this.regionMeshes.set(reg.id, mesh);
      this.regionBorderLines.set(reg.id, borderLine);
      this.mapRoot.add(group);
    }
  }

  buildLakesAndRivers() {
    this.waterTex = createWaterBumpTexture();
    const elevScale = 1.12;

    // 3-те природни езера (Охридско, Преспанско, Дојранско)
    this.lakeMeshes = [];
    for (const lake of LAKES) {
      const shape = new THREE.Shape();
      lake.polygon.forEach(([lon, lat], i) => {
        const { x, z } = lonLatToWorld(lon, lat);
        if (i === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      });
      shape.closePath();

      const geo = new THREE.ShapeGeometry(shape, 16);
      geo.rotateX(-Math.PI / 2);

      const mat = new THREE.MeshStandardMaterial({
        color: lake.id === 'ohrid' ? 0x155b7a : lake.id === 'prespa' ? 0x1c697a : 0x226e68,
        roughness: 0.14,
        metalness: 0.32,
        bumpMap: this.waterTex,
        bumpScale: 0.018,
        transparent: true,
        opacity: 0.93,
      });

      const mesh = new THREE.Mesh(geo, mat);
      const baseElev = getElevation(lake.center[0], lake.center[1]) * elevScale;
      mesh.position.y = Math.max(0.26, baseElev + 0.12);
      mesh.receiveShadow = true;
      this.mapRoot.add(mesh);
      this.lakeMeshes.push(mesh);
    }

    // Главните реки како 3D светкави ленти положени низ котлините
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x2a86a8,
      roughness: 0.2,
      metalness: 0.25,
      emissive: 0x0b2a36,
      emissiveIntensity: 0.25,
    });

    for (const river of RIVERS) {
      const pts = river.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = getElevation(lon, lat) * elevScale + 0.04;
        return new THREE.Vector3(x, y, z);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 44, 0.022 * (river.width / 2), 6, false);
      const mesh = new THREE.Mesh(tube, riverMat);
      this.mapRoot.add(mesh);
    }
  }

  buildLandmarks() {
    const elevScale = 1.12;
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.72 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xa83e2b, roughness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xdfb14b,
      roughness: 0.3,
      metalness: 0.78,
    });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x274c34, roughness: 0.85 });

    for (const reg of REGIONS) {
      const [lon, lat] = reg.center;
      const { x, z } = lonLatToWorld(lon, lat);
      const y = getElevation(lon, lat) * elevScale + 0.04;

      const marker = new THREE.Group();
      marker.position.set(x, y, z);

      // Камен постамент за знаменитоста
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0x2e2a25, roughness: 0.75 })
      );
      marker.add(plinth);

      if (reg.id === 'skopski') {
        // Минијатурен Камен мост + крст на Водно
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.09), stoneMat);
        deck.position.y = 0.11;
        marker.add(deck);
        for (const px of [-0.11, 0, 0.11]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.1, 0.08), stoneMat);
          pier.position.set(px, 0.06, 0);
          marker.add(pier);
        }
      } else if (reg.id === 'jugozapaden') {
        // Црква Св. Јован Канео на карпа
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), stoneMat);
        body.position.y = 0.1;
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 8), stoneMat);
        dome.position.y = 0.2;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.08, 8), roofMat);
        roof.position.y = 0.27;
        marker.add(body, dome, roof);
      } else if (reg.id === 'pelagoniski') {
        // Антички столбови на Хераклеја
        for (const cx of [-0.08, 0, 0.08]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.2, 8), stoneMat);
          col.position.set(cx, 0.13, 0);
          marker.add(col);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.07), stoneMat);
        lintel.position.y = 0.24;
        marker.add(lintel);
      } else if (reg.id === 'poloski') {
        // Алпски борови и снежен врв Попова Шапка
        for (const [tx, tz, s] of [
          [-0.08, 0.04, 1],
          [0.08, -0.03, 0.85],
          [0, -0.06, 1.15],
        ]) {
          const tree = new THREE.Mesh(new THREE.ConeGeometry(0.06 * s, 0.22 * s, 7), pineMat);
          tree.position.set(tx, 0.13 * s, tz);
          marker.add(tree);
        }
      } else if (reg.id === 'vardarski') {
        // Тиквешко винско буре и арка од Стоби
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12),
          new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.72 })
        );
        barrel.rotation.z = Math.PI / 2;
        barrel.position.y = 0.11;
        marker.add(barrel);
      } else if (reg.id === 'istocen') {
        // Тврдина Исар над Штип и Кочани
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), stoneMat);
        tower.position.y = 0.14;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.17), roofMat);
        crown.position.y = 0.26;
        marker.add(tower, crown);
      } else if (reg.id === 'jugoistocen') {
        // Дојранска трскена куќичка на колци
        const hut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.1, 0.12, 8),
          new THREE.MeshStandardMaterial({ color: 0xa48858, roughness: 0.88 })
        );
        hut.position.y = 0.12;
        const thatch = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 8), roofMat);
        thatch.position.y = 0.22;
        marker.add(hut, thatch);
      } else if (reg.id === 'severoistocen') {
        // Мегалитски камења на Кокино
        for (const [mx, mh, rot] of [
          [-0.08, 0.22, 0.12],
          [0.01, 0.27, -0.05],
          [0.09, 0.19, -0.14],
        ]) {
          const stone = new THREE.Mesh(new THREE.BoxGeometry(0.055, mh, 0.045), stoneMat);
          stone.position.set(mx, mh / 2 + 0.03, 0);
          stone.rotation.z = rot;
          marker.add(stone);
        }
      }

      // Златен ореол за завршени региони (скриен додека не се заврши играта)
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 28), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.05;
      halo.visible = false;
      halo.name = 'completionHalo';
      marker.add(halo);

      marker.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.regionId = reg.id;
        }
      });

      this.regionGroups.get(reg.id).add(marker);
      this.landmarks.set(reg.id, marker);
    }
  }

  buildClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });

    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Group();
      const count = 3 + (i % 3);
      for (let j = 0; j < count; j++) {
        const s = new THREE.Mesh(
          new THREE.SphereGeometry(0.42 + (j % 2) * 0.22, 10, 8),
          cloudMat
        );
        s.scale.set(1.6, 0.42, 1.1);
        s.position.set((j - 1) * 0.45, (j % 2) * 0.08, ((j * 37) % 10) * 0.04);
        puff.add(s);
      }
      const x = -8 + i * 3.1;
      const z = -4.2 + ((i * 2.3) % 8.4);
      puff.position.set(x, 2.75 + (i % 3) * 0.28, z);
      puff.userData.speed = 0.09 + (i % 3) * 0.035;
      this.mapRoot.add(puff);
      this.clouds.push(puff);
    }
  }

  applyTimeOfDay(mode) {
    this.timeOfDay = mode;
    if (mode === 'morning') {
      this.scene.background.setHex(0x162128);
      this.scene.fog.color.setHex(0x162128);
      this.sunLight.position.set(14, 9.5, -5);
      this.sunLight.color.setHex(0xffe7c2);
      this.sunLight.intensity = 2.15;
      this.hemiLight.color.setHex(0xcbe2f6);
      this.hemiLight.groundColor.setHex(0x3a3730);
      this.hemiLight.intensity = 0.78;
    } else if (mode === 'noon') {
      this.scene.background.setHex(0x14222b);
      this.scene.fog.color.setHex(0x14222b);
      this.sunLight.position.set(4, 18, 6);
      this.sunLight.color.setHex(0xfff7ea);
      this.sunLight.intensity = 2.4;
      this.hemiLight.color.setHex(0xe3f1ff);
      this.hemiLight.groundColor.setHex(0x3d3b32);
      this.hemiLight.intensity = 0.85;
    } else {
      // Златно балканско зајдисонце
      this.scene.background.setHex(0x15181b);
      this.scene.fog.color.setHex(0x15181b);
      this.sunLight.position.set(-12, 8.5, 8);
      this.sunLight.color.setHex(0xffc98b);
      this.sunLight.intensity = 2.45;
      this.hemiLight.color.setHex(0xd6c4b0);
      this.hemiLight.groundColor.setHex(0x2b241f);
      this.hemiLight.intensity = 0.65;
    }
  }

  setCompletedRegions(ids) {
    this.completedRegions = new Set(ids);
    for (const [id, marker] of this.landmarks.entries()) {
      const halo = marker.getObjectByName('completionHalo');
      if (halo) halo.visible = this.completedRegions.has(id);
    }
  }

  setMotionPaused(paused) {
    this.motionPaused = paused;
  }

  focusRegion(regionId) {
    this.selectedRegionId = regionId;
    if (!regionId) {
      this.resetCamera();
      return;
    }
    const reg = REGIONS.find((r) => r.id === regionId);
    if (!reg) return;
    const { x, z } = lonLatToWorld(reg.center[0], reg.center[1]);
    this.camDesiredTarget.set(x * 0.65, 0.35, z * 0.65);
    this.desiredSpherical.radius = 9.4;
    this.desiredSpherical.phi = 0.74;
  }

  resetCamera() {
    this.selectedRegionId = null;
    this.camDesiredTarget.set(0, 0.2, 0.15);
    this.desiredSpherical = { theta: 0.06, phi: 0.86, radius: 13.8 };
  }

  bindEvents() {
    const el = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.prevPointer = { x: e.clientX, y: e.clientY };
    };

    this._onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.isDragging) {
        const dx = e.clientX - this.prevPointer.x;
        const dy = e.clientY - this.prevPointer.y;
        if (Math.hypot(dx, dy) > 4) this.dragMoved = true;
        this.desiredSpherical.theta -= dx * 0.0065;
        this.desiredSpherical.phi = Math.max(
          0.36,
          Math.min(1.24, this.desiredSpherical.phi - dy * 0.0055)
        );
        this.prevPointer = { x: e.clientX, y: e.clientY };
      } else {
        this.checkHover();
      }
    };

    this._onPointerUp = () => {
      if (this.isDragging && !this.dragMoved) {
        const hit = this.pickRegion();
        if (hit) {
          this.focusRegion(hit);
          this.onSelectRegion(hit);
        }
      }
      this.isDragging = false;
    };

    this._onWheel = (e) => {
      e.preventDefault();
      this.desiredSpherical.radius = Math.max(
        6.5,
        Math.min(19.5, this.desiredSpherical.radius + e.deltaY * 0.008)
      );
    };

    this._onResize = () => this.resize();

    el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    el.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('resize', this._onResize);
  }

  pickRegion() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = Array.from(this.regionMeshes.values());
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.regionId;
    }
    return null;
  }

  checkHover() {
    const hit = this.pickRegion();
    if (hit !== this.hoveredRegionId) {
      this.hoveredRegionId = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.onHoverRegion(hit);
    }
  }

  setExternalHover(regionId) {
    this.hoveredRegionId = regionId;
  }

  resize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // Проекција на 3D точки во 2D екрански координати за анимираниот SVG слој
  projectWorldToScreen(vec3) {
    const v = vec3.clone().project(this.camera);
    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1,
    };
  }

  emitProjection() {
    const elevScale = 1.12;
    const pins = REGIONS.map((reg) => {
      const { x, z } = lonLatToWorld(reg.center[0], reg.center[1]);
      const lift = this.regionLift.get(reg.id)?.current || 0;
      const y = getElevation(reg.center[0], reg.center[1]) * elevScale + 0.36 + lift;
      const p = this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      return { id: reg.id, x: p.x, y: p.y, visible: p.visible };
    });

    const rivers = RIVERS.map((r) => ({
      id: r.id,
      width: r.width,
      pts: r.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = getElevation(lon, lat) * elevScale + 0.08;
        return this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      }),
    }));

    const peaks = PEAKS.slice(0, 5).map((pk) => {
      const { x, z } = lonLatToWorld(pk.pos[0], pk.pos[1]);
      const y = getElevation(pk.pos[0], pk.pos[1]) * elevScale + 0.14;
      const p = this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      return { name: pk.name, elev: pk.elev, x: p.x, y: p.y, visible: p.visible };
    });

    this.onProjectionUpdate({
      pins,
      rivers,
      peaks,
      azimuthDeg: (-this.spherical.theta * 180) / Math.PI,
      width: this.container.clientWidth || 960,
      height: this.container.clientHeight || 620,
    });
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.motionPaused) {
      this.elapsed += dt;
    }

    // Мазно движење на камерата
    const lerp = 1 - Math.exp(-7 * dt);
    this.camTarget.lerp(this.camDesiredTarget, lerp);
    this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * lerp;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * lerp;
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * lerp;

    // Суптилно дишење на камерата кога корисникот не влече
    const idleSway =
      !this.isDragging && !this.motionPaused && !this.selectedRegionId
        ? Math.sin(this.elapsed * 0.22) * 0.025
        : 0;

    const theta = this.spherical.theta + idleSway;
    const phi = this.spherical.phi;
    const r = this.spherical.radius;
    this.camera.position.set(
      this.camTarget.x + r * Math.sin(phi) * Math.sin(theta),
      this.camTarget.y + r * Math.cos(phi),
      this.camTarget.z + r * Math.sin(phi) * Math.cos(theta)
    );
    this.camera.lookAt(this.camTarget);

    // Анимација на водата во езерата
    if (this.waterTex && !this.motionPaused) {
      this.waterTex.offset.x = (this.elapsed * 0.04) % 1;
      this.waterTex.offset.y = (this.elapsed * 0.025) % 1;
    }

    // Движење на облаците
    if (!this.motionPaused) {
      for (const c of this.clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 11.5) c.position.x = -11.5;
      }
    }

    // Подигнување и истакнување на активен/ховериран регион
    for (const reg of REGIONS) {
      const isHovered = this.hoveredRegionId === reg.id;
      const isSelected = this.selectedRegionId === reg.id;
      const isDone = this.completedRegions.has(reg.id);
      const liftState = this.regionLift.get(reg.id);
      liftState.target = isSelected ? 0.26 : isHovered ? 0.17 : 0;
      liftState.current += (liftState.target - liftState.current) * (1 - Math.exp(-10 * dt));

      const group = this.regionGroups.get(reg.id);
      group.position.y = liftState.current;

      const mesh = this.regionMeshes.get(reg.id);
      const border = this.regionBorderLines.get(reg.id);
      if (isSelected) {
        mesh.material.emissive.setHex(0x6e4b16);
        mesh.material.emissiveIntensity = 0.28;
        border.material.color.setHex(0xf6d378);
        border.material.opacity = 0.98;
      } else if (isHovered) {
        mesh.material.emissive.setHex(0x4b3412);
        mesh.material.emissiveIntensity = 0.2;
        border.material.color.setHex(0xf2cf74);
        border.material.opacity = 0.9;
      } else if (isDone) {
        mesh.material.emissive.setHex(0x283318);
        mesh.material.emissiveIntensity = 0.1;
        border.material.color.setHex(0xddb559);
        border.material.opacity = 0.72;
      } else {
        mesh.material.emissive.setHex(0x000000);
        mesh.material.emissiveIntensity = 0;
        border.material.color.setHex(0xd4b678);
        border.material.opacity = 0.42;
      }

      // Ротација на златниот ореол на завршените региони
      const marker = this.landmarks.get(reg.id);
      const halo = marker?.getObjectByName('completionHalo');
      if (halo && halo.visible && !this.motionPaused) {
        halo.rotation.z = this.elapsed * 0.9;
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.emitProjection();
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    el.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
