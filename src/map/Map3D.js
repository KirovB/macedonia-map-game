// Сончева фотореалистична 3D релјефна карта на Македонија во Three.js
// Прилагодена за деца: светло небо, живи природни бои, тиркизни езера,
// меки бели облаци, 3D знаменитости и лесно управување со прст или глувче.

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

// Светла микро-текстура (220..255) за природна карпа/шума БЕЗ затемнување на боите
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
      const v = Math.floor(236 + (n - 0.5) * 30 + (fine - 0.5) * 14);
      const clamped = Math.max(218, Math.min(255, v));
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

const ELEV_SCALE = 1.15;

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
    this.timeOfDay = 'noon'; // Сончев ден како основен режим!

    this.regionMeshes = new Map();
    this.regionGroups = new Map();
    this.regionBorderLines = new Map();
    this.regionLift = new Map();
    this.landmarks = new Map();
    this.clouds = [];

    this.camTarget = new THREE.Vector3(0, 0.2, 0.15);
    this.camDesiredTarget = new THREE.Vector3(0, 0.2, 0.15);
    this.spherical = { theta: 0.06, phi: 0.84, radius: 13.6 };
    this.desiredSpherical = { theta: 0.06, phi: 0.84, radius: 13.6 };

    this.pointer = new THREE.Vector2(-99, -99);
    this.raycaster = new THREE.Raycaster();
    this.isDragging = false;
    this.dragMoved = false;
    this.prevPointer = { x: 0, y: 0 };
    this.activePointers = new Map();
    this.lastPinchDist = null;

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
    this.scene.background = new THREE.Color(0x9bd6f7);
    this.scene.fog = new THREE.FogExp2(0xcdebfb, 0.013);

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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // Топло сончево осветлување
    this.hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x99b37c, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff9ea, 2.35);
    this.sunLight.position.set(8, 16, 7);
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

    this.rimLight = new THREE.DirectionalLight(0xb5e2ff, 0.55);
    this.rimLight.position.set(-10, 8, -9);
    this.scene.add(this.rimLight);

    this.mapRoot = new THREE.Group();
    this.scene.add(this.mapRoot);
  }

  buildCartographicTable() {
    // Светла дрвено-пергаментна атлас подлога со топла рамка
    const baseGeo = new THREE.CylinderGeometry(11.3, 11.7, 0.5, 64);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xf1e8d3,
      roughness: 0.78,
      metalness: 0.04,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.4;
    base.receiveShadow = true;
    this.mapRoot.add(base);

    // Топол златно-дрвен обрач околу атласот
    const ringGeo = new THREE.TorusGeometry(11.3, 0.09, 16, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xdfa23a,
      roughness: 0.36,
      metalness: 0.48,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.14;
    this.mapRoot.add(ring);

    // Нежни небесно-сини координатни линии
    const gridMat = new THREE.LineBasicMaterial({
      color: 0x7cb2cc,
      transparent: true,
      opacity: 0.32,
    });
    for (let i = -8; i <= 8; i += 2) {
      const ptsH = [];
      const ptsV = [];
      for (let t = -10.5; t <= 10.5; t += 0.5) {
        if (t * t + i * i <= 11.0 * 11.0) {
          ptsH.push(new THREE.Vector3(t, -0.135, i));
          ptsV.push(new THREE.Vector3(i, -0.135, t));
        }
      }
      if (ptsH.length > 1) {
        this.mapRoot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsH), gridMat));
      }
      if (ptsV.length > 1) {
        this.mapRoot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ptsV), gridMat));
      }
    }
  }

  buildRegionsTerrain() {
    const detailTex = createTerrainDetailTexture();
    const cols = 156;
    const rows = 118;

    const lonSpan = MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon;
    const latSpan = MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat;

    const grid = new Array((rows + 1) * (cols + 1));
    for (let r = 0; r <= rows; r++) {
      const lat = MAP_BOUNDS.minLat + (r / rows) * latSpan;
      for (let c = 0; c <= cols; c++) {
        const lon = MAP_BOUNDS.minLon + (c / cols) * lonSpan;
        const { x, z } = lonLatToWorld(lon, lat);
        const elev = getElevation(lon, lat);
        grid[r * (cols + 1) + c] = { lon, lat, x, y: elev * ELEV_SCALE, z, elev };
      }
    }

    const buffers = new Map();
    for (const reg of REGIONS) {
      buffers.set(reg.id, { positions: [], colors: [], uvs: [] });
      this.regionLift.set(reg.id, { current: 0, target: 0 });
    }

    const findRegionForPoint = (lon, lat) => {
      for (let i = 0; i < REGIONS.length; i++) {
        if (pointInPolygon(lon, lat, REGIONS[i].polygon)) return REGIONS[i];
      }
      return null;
    };

    const pushTri = (buf, a, b, c, reg) => {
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
        pushTri(buf, p00, p10, p11, reg);
        pushTri(buf, p00, p11, p01, reg);
      }
    }

    // Топли песочно-камени рабови на макетата
    const skirtBottom = -0.14;
    const pushSkirtQuad = (buf, a, b) => {
      const aBot = { x: a.x, y: skirtBottom, z: a.z };
      const bBot = { x: b.x, y: skirtBottom, z: b.z };
      const rockTop = [0.74, 0.67, 0.55];
      const rockBot = [0.56, 0.49, 0.39];
      buf.positions.push(a.x, a.y, a.z, aBot.x, aBot.y, aBot.z, b.x, b.y, b.z);
      buf.colors.push(...rockTop, ...rockBot, ...rockTop);
      buf.uvs.push(0, 1, 0, 0, 1, 1);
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
        bumpScale: 0.028,
        roughness: 0.82,
        metalness: 0.02,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.regionId = reg.id;
      group.add(mesh);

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
          const y = getElevation(lon, lat) * ELEV_SCALE + 0.038;
          borderPts.push(new THREE.Vector3(x, y, z));
        }
      }
      if (borderPts.length > 0) borderPts.push(borderPts[0].clone());

      const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
      const borderMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.65,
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
        color: lake.id === 'ohrid' ? 0x1ca3d4 : lake.id === 'prespa' ? 0x22b3c7 : 0x26b5a5,
        roughness: 0.1,
        metalness: 0.25,
        bumpMap: this.waterTex,
        bumpScale: 0.015,
        transparent: true,
        opacity: 0.94,
      });

      const mesh = new THREE.Mesh(geo, mat);
      const baseElev = getElevation(lake.center[0], lake.center[1]) * ELEV_SCALE;
      mesh.position.y = Math.max(0.27, baseElev + 0.12);
      mesh.receiveShadow = true;
      this.mapRoot.add(mesh);
      this.lakeMeshes.push(mesh);
    }

    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x35b3db,
      roughness: 0.16,
      metalness: 0.18,
      emissive: 0x165e7a,
      emissiveIntensity: 0.22,
    });

    for (const river of RIVERS) {
      const pts = river.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = getElevation(lon, lat) * ELEV_SCALE + 0.04;
        return new THREE.Vector3(x, y, z);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 44, 0.025 * (river.width / 2), 6, false);
      const mesh = new THREE.Mesh(tube, riverMat);
      this.mapRoot.add(mesh);
    }
  }

  buildLandmarks() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.65 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd95036, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffc83d,
      roughness: 0.25,
      metalness: 0.68,
      emissive: 0xa66b00,
      emissiveIntensity: 0.25,
    });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2f7543, roughness: 0.8 });

    for (const reg of REGIONS) {
      const [lon, lat] = reg.center;
      const { x, z } = lonLatToWorld(lon, lat);
      const y = getElevation(lon, lat) * ELEV_SCALE + 0.04;

      const marker = new THREE.Group();
      marker.position.set(x, y, z);
      marker.scale.setScalar(1.26);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.06, 16),
        new THREE.MeshStandardMaterial({ color: 0xefe3cb, roughness: 0.7 })
      );
      marker.add(plinth);

      if (reg.id === 'skopski') {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.095), stoneMat);
        deck.position.y = 0.11;
        marker.add(deck);
        for (const px of [-0.11, 0, 0.11]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.1, 0.085), stoneMat);
          pier.position.set(px, 0.06, 0);
          marker.add(pier);
        }
      } else if (reg.id === 'jugozapaden') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), stoneMat);
        body.position.y = 0.1;
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 8), stoneMat);
        dome.position.y = 0.2;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.085, 8), roofMat);
        roof.position.y = 0.27;
        marker.add(body, dome, roof);
      } else if (reg.id === 'pelagoniski') {
        for (const cx of [-0.08, 0, 0.08]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.2, 8), stoneMat);
          col.position.set(cx, 0.13, 0);
          marker.add(col);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.038, 0.075), stoneMat);
        lintel.position.y = 0.24;
        marker.add(lintel);
      } else if (reg.id === 'poloski') {
        for (const [tx, tz, s] of [
          [-0.08, 0.04, 1],
          [0.08, -0.03, 0.85],
          [0, -0.06, 1.15],
        ]) {
          const tree = new THREE.Mesh(new THREE.ConeGeometry(0.062 * s, 0.22 * s, 7), pineMat);
          tree.position.set(tx, 0.13 * s, tz);
          marker.add(tree);
        }
      } else if (reg.id === 'vardarski') {
        // Плетена кошница полна со слатки гроздови
        const basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.08, 0.12, 12),
          new THREE.MeshStandardMaterial({ color: 0xb57a3c, roughness: 0.78 })
        );
        basket.position.y = 0.09;
        const grapes = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xa12a5c, roughness: 0.35 })
        );
        grapes.position.y = 0.17;
        marker.add(basket, grapes);
      } else if (reg.id === 'istocen') {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.14), stoneMat);
        tower.position.y = 0.14;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.045, 0.17), roofMat);
        crown.position.y = 0.26;
        marker.add(tower, crown);
      } else if (reg.id === 'jugoistocen') {
        const hut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.105, 0.12, 8),
          new THREE.MeshStandardMaterial({ color: 0xc9a86b, roughness: 0.82 })
        );
        hut.position.y = 0.12;
        const thatch = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.1, 8), roofMat);
        thatch.position.y = 0.22;
        marker.add(hut, thatch);
      } else if (reg.id === 'severoistocen') {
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

      // Златен ореол + ѕвездичка за освоени региони
      const halo = new THREE.Group();
      halo.name = 'completionHalo';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 10, 28), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.05;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), goldMat);
      star.position.y = 0.39;
      halo.add(ring, star);
      halo.visible = false;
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
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });

    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Group();
      const count = 3 + (i % 3);
      for (let j = 0; j < count; j++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.38 + (j % 2) * 0.2, 10, 8), cloudMat);
        s.scale.set(1.5, 0.48, 1.05);
        s.position.set((j - 1) * 0.4, (j % 2) * 0.09, ((j * 37) % 10) * 0.03);
        puff.add(s);
      }
      const x = -8 + i * 3.1;
      const z = -4.2 + ((i * 2.3) % 8.4);
      puff.position.set(x, 2.85 + (i % 3) * 0.26, z);
      puff.userData.speed = 0.08 + (i % 3) * 0.03;
      this.mapRoot.add(puff);
      this.clouds.push(puff);
    }
  }

  applyTimeOfDay(mode) {
    this.timeOfDay = mode;
    if (mode === 'morning') {
      this.scene.background.setHex(0xbbe2f7);
      this.scene.fog.color.setHex(0xd8effc);
      this.sunLight.position.set(13, 10.5, -5);
      this.sunLight.color.setHex(0xfff0cc);
      this.sunLight.intensity = 2.25;
      this.hemiLight.color.setHex(0xe8f6ff);
      this.hemiLight.groundColor.setHex(0x8ea874);
      this.hemiLight.intensity = 1.0;
    } else if (mode === 'sunset') {
      // Весело златно-прасково зајдисонце (никогаш темно-црно!)
      this.scene.background.setHex(0xf0b88a);
      this.scene.fog.color.setHex(0xf5cfa9);
      this.sunLight.position.set(-12, 9.5, 8);
      this.sunLight.color.setHex(0xffc978);
      this.sunLight.intensity = 2.35;
      this.hemiLight.color.setHex(0xffe0c4);
      this.hemiLight.groundColor.setHex(0x876e57);
      this.hemiLight.intensity = 0.92;
    } else {
      // Сончево лето (основно) — богат контраст меѓу зелени шуми, сенки и снежни врвови
      this.scene.background.setHex(0x9bd6f7);
      this.scene.fog.color.setHex(0xcdebfb);
      this.sunLight.position.set(10, 14, 7);
      this.sunLight.color.setHex(0xfff7e6);
      this.sunLight.intensity = 1.85;
      this.hemiLight.color.setHex(0xdff3ff);
      this.hemiLight.groundColor.setHex(0x5d7a4a);
      this.hemiLight.intensity = 0.76;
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

  zoomBy(delta) {
    this.desiredSpherical.radius = Math.max(
      6.5,
      Math.min(19.0, this.desiredSpherical.radius + delta)
    );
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
    this.camDesiredTarget.set(x * 0.62, 0.3, z * 0.62);
    this.desiredSpherical.radius = 9.4;
    this.desiredSpherical.phi = 0.74;
  }

  resetCamera() {
    this.selectedRegionId = null;
    this.camDesiredTarget.set(0, 0.2, 0.15);
    this.desiredSpherical = { theta: 0.06, phi: 0.84, radius: 13.6 };
  }

  bindEvents() {
    const el = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.dragMoved = false;
        this.prevPointer = { x: e.clientX, y: e.clientY };
      } else {
        this.isDragging = false;
        this.dragMoved = true;
        this.lastPinchDist = null;
      }
    };

    this._onPointerMove = (e) => {
      const rect = el.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Pinch-to-zoom за таблети и телефони
      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.lastPinchDist !== null) {
          this.zoomBy((this.lastPinchDist - dist) * 0.03);
        }
        this.lastPinchDist = dist;
        return;
      }

      if (this.isDragging) {
        const dx = e.clientX - this.prevPointer.x;
        const dy = e.clientY - this.prevPointer.y;
        // Поголем праг (10px) за детски допир да не се губи кликот
        if (Math.hypot(dx, dy) > 10) this.dragMoved = true;
        this.desiredSpherical.theta -= dx * 0.0062;
        this.desiredSpherical.phi = Math.max(
          0.36,
          Math.min(1.22, this.desiredSpherical.phi - dy * 0.0052)
        );
        this.prevPointer = { x: e.clientX, y: e.clientY };
      } else {
        this.checkHover();
      }
    };

    this._onPointerUp = (e) => {
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) this.lastPinchDist = null;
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
      this.zoomBy(e.deltaY * 0.008);
    };

    this._onResize = () => this.resize();

    el.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
    el.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('resize', this._onResize);
  }

  pickRegion() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const meshes = Array.from(this.regionMeshes.values());
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) return hits[0].object.userData.regionId;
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
    const pins = REGIONS.map((reg) => {
      const { x, z } = lonLatToWorld(reg.center[0], reg.center[1]);
      const lift = this.regionLift.get(reg.id)?.current || 0;
      const y = getElevation(reg.center[0], reg.center[1]) * ELEV_SCALE + 0.4 + lift;
      const p = this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      return { id: reg.id, x: p.x, y: p.y, visible: p.visible };
    });

    const rivers = RIVERS.map((r) => ({
      id: r.id,
      width: r.width,
      pts: r.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = getElevation(lon, lat) * ELEV_SCALE + 0.08;
        return this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      }),
    }));

    const peaks = PEAKS.slice(0, 5).map((pk) => {
      const { x, z } = lonLatToWorld(pk.pos[0], pk.pos[1]);
      const y = getElevation(pk.pos[0], pk.pos[1]) * ELEV_SCALE + 0.14;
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
    if (!this.motionPaused) this.elapsed += dt;

    const lerp = 1 - Math.exp(-7 * dt);
    this.camTarget.lerp(this.camDesiredTarget, lerp);
    this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * lerp;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * lerp;
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * lerp;

    const idleSway =
      !this.isDragging && !this.motionPaused && !this.selectedRegionId
        ? Math.sin(this.elapsed * 0.22) * 0.022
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

    if (this.waterTex && !this.motionPaused) {
      this.waterTex.offset.x = (this.elapsed * 0.04) % 1;
      this.waterTex.offset.y = (this.elapsed * 0.025) % 1;
    }

    if (!this.motionPaused) {
      for (const c of this.clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 11.5) c.position.x = -11.5;
      }
    }

    for (const reg of REGIONS) {
      const isHovered = this.hoveredRegionId === reg.id;
      const isSelected = this.selectedRegionId === reg.id;
      const isDone = this.completedRegions.has(reg.id);
      const liftState = this.regionLift.get(reg.id);
      liftState.target = isSelected ? 0.28 : isHovered ? 0.18 : 0;
      liftState.current += (liftState.target - liftState.current) * (1 - Math.exp(-10 * dt));

      const group = this.regionGroups.get(reg.id);
      group.position.y = liftState.current;

      const mesh = this.regionMeshes.get(reg.id);
      const border = this.regionBorderLines.get(reg.id);
      if (isSelected) {
        mesh.material.emissive.setHex(0xb87e14);
        mesh.material.emissiveIntensity = 0.22;
        border.material.color.setHex(0xffe17d);
        border.material.opacity = 1.0;
      } else if (isHovered) {
        mesh.material.emissive.setHex(0x8c6316);
        mesh.material.emissiveIntensity = 0.16;
        border.material.color.setHex(0xfff1b0);
        border.material.opacity = 0.95;
      } else if (isDone) {
        mesh.material.emissive.setHex(0x3a6e22);
        mesh.material.emissiveIntensity = 0.08;
        border.material.color.setHex(0xffd66b);
        border.material.opacity = 0.85;
      } else {
        mesh.material.emissive.setHex(0x000000);
        mesh.material.emissiveIntensity = 0;
        border.material.color.setHex(0xffffff);
        border.material.opacity = 0.58;
      }

      const marker = this.landmarks.get(reg.id);
      const halo = marker?.getObjectByName('completionHalo');
      if (halo && halo.visible && !this.motionPaused) {
        halo.rotation.y = this.elapsed * 1.3;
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
    window.removeEventListener('pointercancel', this._onPointerUp);
    el.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}
