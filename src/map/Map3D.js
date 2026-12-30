// Сончева 3D „Играчка-Диорама“ релјефна карта на Македонија во Three.js
// Мазен скулптуриран релјеф со аналитички нормали, прецизно исечени граници без скалила,
// 8 шарени кралства, дебели 3D граници, слоевити „торта“ рабови, вдлабнати езера,
// високи бели облаци, 3D знаменитости со знаменца, и разиграно 3D Рисче кое скока од крај во крај!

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
import {
  getElevation,
  getHypsometricColor,
  getLakeWaterElevation,
  isInsideLake,
  fbm,
} from './terrainHeight.js';

const ELEV_SCALE = 1.04;
const SKIRT_BOTTOM = -0.08;
const DEFAULT_CAM_FOV = 46;
const DEFAULT_CAM_RADIUS = 14.2;
const DEFAULT_CAM_PHI = 0.75;
const DEFAULT_CAM_THETA = -0.02;
const DEFAULT_CAM_TARGET = { x: -0.18, y: 0.22, z: 0.08 };
const LYNX_BASE_SCALE = 1.58;

// Three.js BufferAttribute vertex colors се во линеарен простор; конвертираме sRGB -> Linear за живи, не-избледени бои!
function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

// Светла свиленкаста микро-текстура (238..255) за топла дрвена/глинена диорама без груб шум
function createTerrainDetailTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbm(x * 0.06, y * 0.06, 3);
      const v = Math.floor(246 + (n - 0.5) * 14);
      const clamped = Math.max(236, Math.min(255, v));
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
  tex.repeat.set(6, 5);
  return tex;
}

// Мазна, топла крем-брезова текстура за дрвената чинија-диорама (БЕЗ координатна мрежа!)
function createWoodPlatterTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(size * 0.48, size * 0.46, 20, size * 0.5, size * 0.5, size * 0.52);
  grad.addColorStop(0, '#fbf3e0');
  grad.addColorStop(0.68, '#f4e6c8');
  grad.addColorStop(1, '#e8d4ad');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.lineWidth = 1.4;
  for (let y = 0; y < size; y += 5) {
    ctx.strokeStyle = y % 15 === 0 ? 'rgba(186, 152, 102, 0.09)' : 'rgba(204, 174, 126, 0.055)';
    ctx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const wave = Math.sin(x * 0.015 + y * 0.03) * 3.5 + Math.cos(x * 0.008 - y * 0.02) * 2.2;
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
      const w1 = Math.sin(x * 0.24 + y * 0.14) * 0.5 + 0.5;
      const w2 = Math.cos(x * 0.16 - y * 0.28) * 0.5 + 0.5;
      const n = fbm(x * 0.12, y * 0.12, 3);
      const v = Math.floor((w1 * 0.36 + w2 * 0.34 + n * 0.3) * 255);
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

// 3D петокрака златна ѕвезда за освоените знаменитости
function createStarGeometry(outerR = 0.085, innerR = 0.038, depth = 0.024) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
  });
  geo.center();
  return geo;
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
    this.hasInitializedCompleted = false;
    this.motionPaused = false;
    this.timeOfDay = 'noon';

    this.regionMeshes = new Map();
    this.regionGroups = new Map();
    this.regionBorderLines = new Map();
    this.regionColorData = new Map();
    this.regionLift = new Map();
    this.landmarks = new Map();
    this.landmarkPop = new Map();
    this.clouds = [];
    this.lakeSparkles = [];
    this.waterMeshes = [];

    // Сгладен heightfield за прецизно поставување граници, реки, знаменитости и Рисче
    this.sampleSmoothHeight = (lon, lat) => getElevation(lon, lat) * ELEV_SCALE;

    // Состојба на 3D Рисче (балкански рис) кое скока меѓу краиштата
    this.lynxGroup = null;
    this.lynxRegionId = REGIONS[0]?.id || 'skopski';
    this.lynxPos = new THREE.Vector3();
    this.lynxHop = {
      active: false,
      start: new THREE.Vector3(),
      end: new THREE.Vector3(),
      elapsed: 0,
      duration: 0.72,
      arcHeight: 1.55,
      landingBounce: 0,
    };

    // Свечен прелет кога се освоени сите 8 краишта
    this.celebration = {
      active: false,
      elapsed: 0,
      duration: 7.5,
      startTheta: DEFAULT_CAM_THETA,
    };

    this.camTarget = new THREE.Vector3(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
    this.camDesiredTarget = new THREE.Vector3(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
    this.spherical = { theta: DEFAULT_CAM_THETA, phi: DEFAULT_CAM_PHI, radius: DEFAULT_CAM_RADIUS };
    this.desiredSpherical = { theta: DEFAULT_CAM_THETA, phi: DEFAULT_CAM_PHI, radius: DEFAULT_CAM_RADIUS };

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
    this.buildLynxMascot();
    this.buildClouds();
    this.applyTimeOfDay(this.timeOfDay);
    this.bindEvents();
    this.resize();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd6f7);
    this.scene.fog = new THREE.FogExp2(0xcdebfb, 0.01);

    const w = this.container.clientWidth || 960;
    const h = this.container.clientHeight || 620;
    this.camera = new THREE.PerspectiveCamera(DEFAULT_CAM_FOV, w / h, 0.1, 130);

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
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // Сончево, живо осветлување за топла играчка-диорама
    this.hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x8ea86d, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8e7, 2.0);
    this.sunLight.position.set(9, 15, 7);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 38;
    const d = 9.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xb8e6ff, 0.56);
    this.rimLight.position.set(-10, 9, -9);
    this.scene.add(this.rimLight);

    this.mapRoot = new THREE.Group();
    this.scene.add(this.mapRoot);
  }

  buildCartographicTable() {
    // Компактна, сончева крем-брезова дрвена чинија што удобно ја врамува Македонија (БЕЗ мрежа!)
    const woodTex = createWoodPlatterTexture();
    const baseGeo = new THREE.CylinderGeometry(8.15, 8.5, 0.44, 72);
    const baseMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0xfff8ea,
      roughness: 0.68,
      metalness: 0.03,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = SKIRT_BOTTOM - 0.22;
    base.receiveShadow = true;
    this.mapRoot.add(base);

    // Мек месинган обрач околу дрвената диорама-чинија
    const ringGeo = new THREE.TorusGeometry(8.16, 0.1, 18, 96);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe3ab42,
      roughness: 0.34,
      metalness: 0.46,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = SKIRT_BOTTOM - 0.01;
    ring.receiveShadow = true;
    this.mapRoot.add(ring);

    // Нежен внатрешен златно-месинган прстен за занаетчиски изглед
    const inlayGeo = new THREE.RingGeometry(7.76, 7.83, 96);
    inlayGeo.rotateX(-Math.PI / 2);
    const inlayMat = new THREE.MeshStandardMaterial({
      color: 0xdca548,
      roughness: 0.42,
      metalness: 0.38,
      transparent: true,
      opacity: 0.55,
    });
    const inlay = new THREE.Mesh(inlayGeo, inlayMat);
    inlay.position.y = SKIRT_BOTTOM + 0.004;
    this.mapRoot.add(inlay);
  }

  buildRegionsTerrain() {
    const detailTex = createTerrainDetailTexture();
    const cols = 200;
    const rows = 150;
    const stride = cols + 1;

    const lonSpan = MAP_BOUNDS.maxLon - MAP_BOUNDS.minLon;
    const latSpan = MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat;

    // Пресметуваме гранични правоаголници за брза класификација на регионите
    const regionBoxes = REGIONS.map((reg) => {
      let minLon = 999, maxLon = -999, minLat = 999, maxLat = -999;
      for (const [lon, lat] of reg.polygon) {
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      return { reg, minLon, maxLon, minLat, maxLat };
    });

    const findRegionForPoint = (lon, lat) => {
      for (let i = 0; i < regionBoxes.length; i++) {
        const b = regionBoxes[i];
        if (lon < b.minLon || lon > b.maxLon || lat < b.minLat || lat > b.maxLat) continue;
        if (pointInPolygon(lon, lat, b.reg.polygon)) return b.reg;
      }
      return null;
    };

    // 1. Почетна мрежа на висини (201 × 151)
    const rawElev = new Float32Array((rows + 1) * stride);
    const lakeMask = new Uint8Array((rows + 1) * stride);
    const vertRegion = new Array((rows + 1) * stride).fill(null);

    for (let r = 0; r <= rows; r++) {
      const lat = MAP_BOUNDS.minLat + (r / rows) * latSpan;
      for (let c = 0; c <= cols; c++) {
        const lon = MAP_BOUNDS.minLon + (c / cols) * lonSpan;
        const idx = r * stride + c;
        rawElev[idx] = getElevation(lon, lat);
        if (isInsideLake(lon, lat)) lakeMask[idx] = 1;
        vertRegion[idx] = findRegionForPoint(lon, lat);
      }
    }

    // 2. Две лесни Лапласијан-сгладувања (3×3) за свиленкасти падини без воксел-скалила (езерата остануваат остри!)
    let elevA = rawElev;
    let elevB = new Float32Array(rawElev.length);
    for (let pass = 0; pass < 2; pass++) {
      elevB.set(elevA);
      for (let r = 1; r < rows; r++) {
        for (let c = 1; c < cols; c++) {
          const idx = r * stride + c;
          if (
            lakeMask[idx] ||
            lakeMask[idx - 1] ||
            lakeMask[idx + 1] ||
            lakeMask[idx - stride] ||
            lakeMask[idx + stride]
          ) {
            continue;
          }
          const avg =
            elevA[idx] * 0.44 +
            (elevA[idx - 1] + elevA[idx + 1] + elevA[idx - stride] + elevA[idx + stride]) * 0.1 +
            (elevA[idx - stride - 1] + elevA[idx - stride + 1] + elevA[idx + stride - 1] + elevA[idx + stride + 1]) * 0.04;
          elevB[idx] = avg;
        }
      }
      const tmp = elevA;
      elevA = elevB;
      elevB = tmp;
    }

    // 3. Градиме мазни аналитички нормали на секое теме (shared normals -> 0 фасети!)
    const grid = new Array((rows + 1) * stride);
    for (let r = 0; r <= rows; r++) {
      const lat = MAP_BOUNDS.minLat + (r / rows) * latSpan;
      for (let c = 0; c <= cols; c++) {
        const lon = MAP_BOUNDS.minLon + (c / cols) * lonSpan;
        const { x, z } = lonLatToWorld(lon, lat);
        const idx = r * stride + c;
        const elev = elevA[idx];
        grid[idx] = { lon, lat, x, y: elev * ELEV_SCALE, z, elev, nx: 0, ny: 1, nz: 0 };
      }
    }

    for (let r = 0; r <= rows; r++) {
      const rPrev = Math.max(0, r - 1);
      const rNext = Math.min(rows, r + 1);
      for (let c = 0; c <= cols; c++) {
        const cPrev = Math.max(0, c - 1);
        const cNext = Math.min(cols, c + 1);
        const pL = grid[r * stride + cPrev];
        const pR = grid[r * stride + cNext];
        const pD = grid[rPrev * stride + c];
        const pU = grid[rNext * stride + c];

        const dx = pR.x - pL.x || 1e-5;
        const dyC = pR.y - pL.y;
        const dz = pU.z - pD.z || -1e-5;
        const dyR = pU.y - pD.y;

        // T_c × T_r = (dx, dyC, 0) × (0, dyR, dz) = (dyC * dz, -dx * dz, dx * dyR) -> насочено нагоре (+Y)!
        let nx = dyC * dz;
        let ny = -dx * dz;
        let nz = dx * dyR;
        const len = Math.hypot(nx, ny, nz) || 1;
        const v = grid[r * stride + c];
        v.nx = nx / len;
        v.ny = ny / len;
        v.nz = nz / len;
      }
    }

    // Билинеарно семплирање на сгладениот терен + нормала за точните гранични точки
    const sampleGridPoint = (lon, lat) => {
      const u = Math.max(0, Math.min(cols - 1e-5, ((lon - MAP_BOUNDS.minLon) / lonSpan) * cols));
      const v = Math.max(0, Math.min(rows - 1e-5, ((lat - MAP_BOUNDS.minLat) / latSpan) * rows));
      const c0 = Math.floor(u);
      const r0 = Math.floor(v);
      const c1 = Math.min(cols, c0 + 1);
      const r1 = Math.min(rows, r0 + 1);
      const fu = u - c0;
      const fv = v - r0;

      const q00 = grid[r0 * stride + c0];
      const q10 = grid[r0 * stride + c1];
      const q01 = grid[r1 * stride + c0];
      const q11 = grid[r1 * stride + c1];

      const bilerp = (k) =>
        (q00[k] * (1 - fu) + q10[k] * fu) * (1 - fv) +
        (q01[k] * (1 - fu) + q11[k] * fu) * fv;

      const { x, z } = lonLatToWorld(lon, lat);
      const elev = bilerp('elev');
      let nx = bilerp('nx');
      let ny = bilerp('ny');
      let nz = bilerp('nz');
      const nLen = Math.hypot(nx, ny, nz) || 1;
      return {
        lon,
        lat,
        x,
        y: elev * ELEV_SCALE,
        z,
        elev,
        nx: nx / nLen,
        ny: ny / nLen,
        nz: nz / nLen,
      };
    };

    this.sampleSmoothHeight = (lon, lat) => sampleGridPoint(lon, lat).y;

    const buffers = new Map();
    for (const reg of REGIONS) {
      buffers.set(reg.id, {
        positions: [],
        normals: [],
        mutedColors: [],
        vibrantColors: [],
        uvs: [],
      });
      this.regionLift.set(reg.id, { current: 0, target: 0 });
    }

    const pushSmoothTri = (buf, a, b, c, reg) => {
      const kingdomColor = reg.dioramaColor || reg.tint;
      for (const v of [a, b, c]) {
        const slope = Math.max(0, 1 - Math.abs(v.ny));
        buf.positions.push(v.x, v.y, v.z);
        buf.normals.push(v.nx, v.ny, v.nz);
        const [mr, mg, mb] = getHypsometricColor(v.elev, kingdomColor, slope, { completed: false });
        const [vr, vg, vb] = getHypsometricColor(v.elev, kingdomColor, slope, { completed: true });
        buf.mutedColors.push(srgbToLinear(mr), srgbToLinear(mg), srgbToLinear(mb));
        buf.vibrantColors.push(srgbToLinear(vr), srgbToLinear(vg), srgbToLinear(vb));
        buf.uvs.push(
          (v.lon - MAP_BOUNDS.minLon) / lonSpan,
          (v.lat - MAP_BOUNDS.minLat) / latSpan
        );
      }
    };

    // Бинарно пребарување за точно пресекување на раб со полигон на регион (0 скалила на границите!)
    const findCrossing = (inV, outV, poly) => {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) * 0.5;
        const mlon = inV.lon + (outV.lon - inV.lon) * mid;
        const mlat = inV.lat + (outV.lat - inV.lat) * mid;
        if (pointInPolygon(mlon, mlat, poly)) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) * 0.5;
      return sampleGridPoint(
        inV.lon + (outV.lon - inV.lon) * t,
        inV.lat + (outV.lat - inV.lat) * t
      );
    };

    const clipAndPushTri = (buf, a, b, c, reg) => {
      const poly = reg.polygon;
      const inA = pointInPolygon(a.lon, a.lat, poly);
      const inB = pointInPolygon(b.lon, b.lat, poly);
      const inC = pointInPolygon(c.lon, c.lat, poly);
      const count = (inA ? 1 : 0) + (inB ? 1 : 0) + (inC ? 1 : 0);

      if (count === 3) {
        pushSmoothTri(buf, a, b, c, reg);
        return;
      }
      if (count === 0) return;

      if (count === 1) {
        let v0, v1, v2;
        if (inA) { v0 = a; v1 = b; v2 = c; }
        else if (inB) { v0 = b; v1 = c; v2 = a; }
        else { v0 = c; v1 = a; v2 = b; }
        const p01 = findCrossing(v0, v1, poly);
        const p02 = findCrossing(v0, v2, poly);
        pushSmoothTri(buf, v0, p01, p02, reg);
      } else {
        let v0, v1, v2;
        if (!inC) { v0 = a; v1 = b; v2 = c; }
        else if (!inA) { v0 = b; v1 = c; v2 = a; }
        else { v0 = c; v1 = a; v2 = b; }
        const p02 = findCrossing(v0, v2, poly);
        const p12 = findCrossing(v1, v2, poly);
        pushSmoothTri(buf, v0, v1, p12, reg);
        pushSmoothTri(buf, v0, p12, p02, reg);
      }
    };

    // 4. Пополнување на површината со прецизно отсечени мазни гранични триаголници
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i00 = r * stride + c;
        const i10 = i00 + 1;
        const i01 = i00 + stride;
        const i11 = i01 + 1;

        const r00 = vertRegion[i00];
        const r10 = vertRegion[i10];
        const r01 = vertRegion[i01];
        const r11 = vertRegion[i11];

        const p00 = grid[i00];
        const p10 = grid[i10];
        const p01 = grid[i01];
        const p11 = grid[i11];

        if (r00 && r00 === r10 && r00 === r01 && r00 === r11) {
          const buf = buffers.get(r00.id);
          pushSmoothTri(buf, p00, p10, p11, r00);
          pushSmoothTri(buf, p00, p11, p01, r00);
          continue;
        }

        const candidates = [];
        if (r00) candidates.push(r00);
        if (r10 && !candidates.includes(r10)) candidates.push(r10);
        if (r01 && !candidates.includes(r01)) candidates.push(r01);
        if (r11 && !candidates.includes(r11)) candidates.push(r11);
        if (candidates.length === 0) {
          const midReg = findRegionForPoint((p00.lon + p11.lon) * 0.5, (p00.lat + p11.lat) * 0.5);
          if (midReg) candidates.push(midReg);
        }

        for (let k = 0; k < candidates.length; k++) {
          const reg = candidates[k];
          const buf = buffers.get(reg.id);
          clipAndPushTri(buf, p00, p10, p11, reg);
          clipAndPushTri(buf, p00, p11, p01, reg);
        }
      }
    }

    // 5. Мазна полигонска „торта“ (cake-slice) лента по точниот периметар на секој регион!
    // 0 скалести рабови — чисти криви ѕидови со 3 земјени слоја: тревен раб -> теракота -> окер глина!
    const pushSkirtBand = (buf, a, ayTop, ayBot, b, byTop, byBot, nx, nz, colMuted, colVibrant) => {
      // Надворешна насока на нормалата: (aTop, bTop, aBot) и (bTop, bBot, aBot)
      buf.positions.push(
        a.x, ayTop, a.z,
        b.x, byTop, b.z,
        a.x, ayBot, a.z,
        b.x, byTop, b.z,
        b.x, byBot, b.z,
        a.x, ayBot, a.z
      );
      for (let i = 0; i < 6; i++) {
        buf.normals.push(nx, 0.08, nz);
      }
      const mr = srgbToLinear(colMuted[0]);
      const mg = srgbToLinear(colMuted[1]);
      const mb = srgbToLinear(colMuted[2]);
      const vr = srgbToLinear(colVibrant[0]);
      const vg = srgbToLinear(colVibrant[1]);
      const vb = srgbToLinear(colVibrant[2]);
      for (let i = 0; i < 6; i++) {
        buf.mutedColors.push(mr, mg, mb);
        buf.vibrantColors.push(vr, vg, vb);
      }
      buf.uvs.push(0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0);
    };

    for (const reg of REGIONS) {
      const buf = buffers.get(reg.id);
      const dc = reg.dioramaColor || reg.tint;
      const poly = reg.polygon;

      const grassMuted = [
        0.34 * 0.74 + dc[0] * 0.26,
        0.72 * 0.74 + dc[1] * 0.26,
        0.30 * 0.74 + dc[2] * 0.26,
      ];
      const grassVibrant = [
        0.26 * 0.68 + dc[0] * 0.32,
        0.76 * 0.68 + dc[1] * 0.32,
        0.24 * 0.68 + dc[2] * 0.32,
      ];
      const terracottaMuted = [0.78, 0.47, 0.30];
      const terracottaVibrant = [0.84, 0.44, 0.24];
      const ochreMuted = [0.86, 0.70, 0.44];
      const ochreVibrant = [0.92, 0.70, 0.36];

      const rimSamples = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const segs = 5;
        for (let s = 0; s < segs; s++) {
          const t = s / segs;
          const lon = a[0] + (b[0] - a[0]) * t;
          const lat = a[1] + (b[1] - a[1]) * t;
          rimSamples.push(sampleGridPoint(lon, lat));
        }
      }

      for (let i = 0; i < rimSamples.length; i++) {
        const a = rimSamples[i];
        const b = rimSamples[(i + 1) % rimSamples.length];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz) || 1;
        // Надворешна хоризонтална нормала: (dz, 0, -dx) / len
        const nx = dz / len;
        const nz = -dx / len;

        const aH = Math.max(0.08, a.y - SKIRT_BOTTOM);
        const bH = Math.max(0.08, b.y - SKIRT_BOTTOM);
        const aY1 = a.y - aH * 0.25;
        const bY1 = b.y - bH * 0.25;
        const aY2 = a.y - aH * 0.62;
        const bY2 = b.y - bH * 0.62;

        pushSkirtBand(buf, a, a.y, aY1, b, b.y, bY1, nx, nz, grassMuted, grassVibrant);
        pushSkirtBand(buf, a, aY1, aY2, b, bY1, bY2, nx, nz, terracottaMuted, terracottaVibrant);
        pushSkirtBand(buf, a, aY2, SKIRT_BOTTOM, b, bY2, SKIRT_BOTTOM, nx, nz, ochreMuted, ochreVibrant);
      }
    }

    // 6. Креирање на 3D мешови + дебели заоблени 3D граници (TubeGeometry)
    for (const reg of REGIONS) {
      const group = new THREE.Group();
      group.userData.regionId = reg.id;

      const buf = buffers.get(reg.id);
      const geo = new THREE.BufferGeometry();
      const mutedArr = new Float32Array(buf.mutedColors);
      const vibrantArr = new Float32Array(buf.vibrantColors);
      const liveColors = new Float32Array(mutedArr);

      geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.normals, 3));
      const colorAttr = new THREE.BufferAttribute(liveColors, 3);
      geo.setAttribute('color', colorAttr);
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uvs, 2));

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: detailTex,
        bumpMap: detailTex,
        bumpScale: 0.014,
        roughness: 0.76,
        metalness: 0.02,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.regionId = reg.id;
      group.add(mesh);

      this.regionColorData.set(reg.id, {
        muted: mutedArr,
        vibrant: vibrantArr,
        attr: colorAttr,
        current: 0,
        target: 0,
      });

      // Дебели, меки издигнати 3D граници (TubeGeometry) по точниот мазен периметар
      const borderPts = [];
      const poly = reg.polygon;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const segs = 4;
        for (let s = 0; s < segs; s++) {
          const t = s / segs;
          const lon = a[0] + (b[0] - a[0]) * t;
          const lat = a[1] + (b[1] - a[1]) * t;
          const pt = sampleGridPoint(lon, lat);
          borderPts.push(new THREE.Vector3(pt.x, pt.y + 0.026, pt.z));
        }
      }

      const borderCurve = new THREE.CatmullRomCurve3(borderPts, true, 'catmullrom', 0.22);
      const tubularSegs = Math.min(240, Math.max(96, borderPts.length * 2));
      const borderGeo = new THREE.TubeGeometry(borderCurve, tubularSegs, 0.04, 8, true);
      const borderMat = new THREE.MeshStandardMaterial({
        color: 0xfff8e8,
        roughness: 0.45,
        metalness: 0.08,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });
      const borderMesh = new THREE.Mesh(borderGeo, borderMat);
      borderMesh.castShadow = true;
      borderMesh.receiveShadow = true;
      borderMesh.userData.regionId = reg.id;
      group.add(borderMesh);

      this.regionGroups.set(reg.id, group);
      this.regionMeshes.set(reg.id, mesh);
      this.regionBorderLines.set(reg.id, borderMesh);
      this.mapRoot.add(group);
    }
  }

  buildLakesAndRivers() {
    this.waterTex = createWaterBumpTexture();
    this.waterMeshes = [];
    this.lakeSparkles = [];

    const shoreMat = new THREE.MeshStandardMaterial({
      color: 0xdff8ff,
      roughness: 0.3,
      metalness: 0.1,
      emissive: 0x7cd8f2,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.85,
    });

    const sparkleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });

    for (const lake of LAKES) {
      const ctrl2D = lake.polygon.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        return new THREE.Vector2(x, -z);
      });
      const closed2D = [...ctrl2D, ctrl2D[0].clone()];
      const spline = new THREE.SplineCurve(closed2D);
      const sampled = spline.getPoints(44);

      const shape = new THREE.Shape(sampled);
      const geo = new THREE.ShapeGeometry(shape, 12);
      geo.rotateX(-Math.PI / 2);

      const waterY = getLakeWaterElevation(lake) * ELEV_SCALE;

      const mat = new THREE.MeshStandardMaterial({
        color: lake.id === 'ohrid' ? 0x16a5d9 : lake.id === 'prespa' ? 0x1eb7cb : 0x22b8a8,
        roughness: 0.12,
        metalness: 0.24,
        bumpMap: this.waterTex,
        bumpScale: 0.018,
        emissive: lake.id === 'ohrid' ? 0x0a4b6e : 0x0c5966,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.95,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = waterY;
      mesh.receiveShadow = true;
      this.mapRoot.add(mesh);
      this.waterMeshes.push({ mesh, baseY: waterY, phase: this.waterMeshes.length * 1.4 });

      const rimPts = sampled.map((p) => new THREE.Vector3(p.x, waterY + 0.01, -p.y));
      const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
      const rimGeo = new THREE.TubeGeometry(rimCurve, 56, 0.015, 6, true);
      const rimMesh = new THREE.Mesh(rimGeo, shoreMat);
      this.mapRoot.add(rimMesh);

      const { x: cx, z: cz } = lonLatToWorld(lake.center[0], lake.center[1]);
      const sparkleCount = lake.id === 'ohrid' ? 6 : lake.id === 'prespa' ? 4 : 3;
      const spreadX = lake.id === 'ohrid' ? 0.18 : lake.id === 'prespa' ? 0.16 : 0.08;
      const spreadZ = lake.id === 'ohrid' ? 0.42 : lake.id === 'prespa' ? 0.22 : 0.1;
      for (let i = 0; i < sparkleCount; i++) {
        const sMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), sparkleMat.clone());
        const angle = (i / sparkleCount) * Math.PI * 2 + 0.5;
        const rFrac = 0.28 + (i % 3) * 0.22;
        sMesh.position.set(
          cx + Math.cos(angle) * spreadX * rFrac,
          waterY + 0.022,
          cz + Math.sin(angle) * spreadZ * rFrac
        );
        sMesh.scale.set(1, 0.35, 1);
        this.mapRoot.add(sMesh);
        this.lakeSparkles.push({ mesh: sMesh, phase: i * 1.37 + lake.id.length });
      }
    }

    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x2cb5e0,
      roughness: 0.16,
      metalness: 0.2,
      emissive: 0x166482,
      emissiveIntensity: 0.24,
    });

    for (const river of RIVERS) {
      const pts = river.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = this.sampleSmoothHeight(lon, lat) + 0.028;
        return new THREE.Vector3(x, y, z);
      });
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 52, 0.028 * (river.width / 2), 8, false);
      const mesh = new THREE.Mesh(tube, riverMat);
      this.mapRoot.add(mesh);
    }
  }

  buildLandmarks() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xfaf2e1, roughness: 0.62 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xe05036, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf3d,
      roughness: 0.22,
      metalness: 0.68,
      emissive: 0xc27c00,
      emissiveIntensity: 0.32,
    });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x2a7d44, roughness: 0.78 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    const starGeo = createStarGeometry(0.088, 0.038, 0.024);

    for (const reg of REGIONS) {
      const [lon, lat] = reg.center;
      const { x, z } = lonLatToWorld(lon, lat);
      const y = this.sampleSmoothHeight(lon, lat) + 0.03;

      const marker = new THREE.Group();
      marker.position.set(x, y, z);
      marker.scale.setScalar(1.55);

      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.06, 18),
        new THREE.MeshStandardMaterial({ color: 0xf3e6cc, roughness: 0.68 })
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
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.16, 8), stoneMat);
        tower.position.set(-0.08, 0.16, -0.08);
        const towerTop = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.06, 8), roofMat);
        towerTop.position.set(-0.08, 0.26, -0.08);
        marker.add(tower, towerTop);
      } else if (reg.id === 'jugozapaden') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), stoneMat);
        body.position.y = 0.1;
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.095, 8), stoneMat);
        dome.position.y = 0.2;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.09, 8), roofMat);
        roof.position.y = 0.275;
        marker.add(body, dome, roof);
      } else if (reg.id === 'pelagoniski') {
        for (const cx of [-0.085, 0, 0.085]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.027, 0.21, 8), stoneMat);
          col.position.set(cx, 0.135, 0);
          marker.add(col);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.08), stoneMat);
        lintel.position.y = 0.245;
        const pediment = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.065, 4), roofMat);
        pediment.rotation.y = Math.PI / 4;
        pediment.position.y = 0.295;
        marker.add(lintel, pediment);
      } else if (reg.id === 'poloski') {
        for (const [tx, tz, s] of [
          [-0.08, 0.04, 1.0],
          [0.08, -0.03, 0.88],
          [0, -0.06, 1.18],
        ]) {
          const tree = new THREE.Mesh(new THREE.ConeGeometry(0.064 * s, 0.22 * s, 7), pineMat);
          tree.position.set(tx, 0.13 * s, tz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.034 * s, 0.08 * s, 7), snowCapMat);
          cap.position.set(tx, 0.21 * s, tz);
          marker.add(tree, cap);
        }
      } else if (reg.id === 'vardarski') {
        const basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.115, 0.082, 0.125, 12),
          new THREE.MeshStandardMaterial({ color: 0xc2803e, roughness: 0.74 })
        );
        basket.position.y = 0.092;
        const grapeMat = new THREE.MeshStandardMaterial({ color: 0x9b2d6f, roughness: 0.32 });
        const grapes = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), grapeMat);
        grapes.position.y = 0.175;
        const grape2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), grapeMat);
        grape2.position.set(0.055, 0.16, 0.04);
        marker.add(basket, grapes, grape2);
      } else if (reg.id === 'istocen') {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.22, 0.145), stoneMat);
        tower.position.y = 0.14;
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 0.18), roofMat);
        crown.position.y = 0.26;
        marker.add(tower, crown);
      } else if (reg.id === 'jugoistocen') {
        const hut = new THREE.Mesh(
          new THREE.CylinderGeometry(0.088, 0.108, 0.125, 8),
          new THREE.MeshStandardMaterial({ color: 0xd4b06a, roughness: 0.8 })
        );
        hut.position.y = 0.12;
        const thatch = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.11, 8), roofMat);
        thatch.position.y = 0.225;
        marker.add(hut, thatch);
      } else if (reg.id === 'severoistocen') {
        for (const [mx, mh, rot] of [
          [-0.085, 0.23, 0.12],
          [0.01, 0.28, -0.05],
          [0.095, 0.2, -0.14],
        ]) {
          const stone = new THREE.Mesh(new THREE.BoxGeometry(0.058, mh, 0.048), stoneMat);
          stone.position.set(mx, mh / 2 + 0.03, 0);
          stone.rotation.z = rot;
          marker.add(stone);
        }
      }

      // Награден сет за освоено крајче: златен ореол + весело златно знаменце + вртечка 3D ѕвезда!
      const halo = new THREE.Group();
      halo.name = 'completionHalo';

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 10, 28), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.045;
      halo.add(ring);

      const flagGroup = new THREE.Group();
      flagGroup.name = 'flagGroup';
      flagGroup.position.set(0.16, 0.04, -0.08);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.44, 8), goldMat);
      pole.position.y = 0.22;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), goldMat);
      finial.position.y = 0.45;

      const pennantShape = new THREE.Shape();
      pennantShape.moveTo(0, 0.065);
      pennantShape.lineTo(0.21, 0.015);
      pennantShape.lineTo(0, -0.055);
      pennantShape.closePath();
      const pennantGeo = new THREE.ExtrudeGeometry(pennantShape, { depth: 0.01, bevelEnabled: false });
      const pennantMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(reg.accent || '#ff6b4a'),
        roughness: 0.38,
        metalness: 0.12,
        emissive: new THREE.Color(reg.accent || '#ff6b4a'),
        emissiveIntensity: 0.28,
      });
      const pennant = new THREE.Mesh(pennantGeo, pennantMat);
      pennant.name = 'flagPennant';
      pennant.position.set(0.01, 0.37, -0.005);
      flagGroup.add(pole, finial, pennant);
      halo.add(flagGroup);

      const star = new THREE.Mesh(starGeo, goldMat);
      star.name = 'spinningStar';
      star.position.y = 0.46;
      halo.add(star);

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
      this.landmarkPop.set(reg.id, 0);
    }
  }

  getLynxSpotForRegion(regionId) {
    const reg = REGIONS.find((r) => r.id === regionId) || REGIONS[0];
    // Безбедно растојание до знаменитоста за 1.5x поголемото Рисче да се гледа јасно!
    const offsets = [
      [0.085, -0.055],
      [-0.085, -0.055],
      [0.075, 0.06],
      [-0.075, 0.06],
      [0, 0],
    ];
    let targetLon = reg.center[0];
    let targetLat = reg.center[1];
    for (const [dlon, dlat] of offsets) {
      const lon = reg.center[0] + dlon;
      const lat = reg.center[1] + dlat;
      if (pointInPolygon(lon, lat, reg.polygon)) {
        targetLon = lon;
        targetLat = lat;
        break;
      }
    }
    const { x, z } = lonLatToWorld(targetLon, targetLat);
    const y = this.sampleSmoothHeight(targetLon, targetLat) + 0.03;
    return new THREE.Vector3(x, y, z);
  }

  buildLynxMascot() {
    // 1.5x поголема 3D фигура-пиун: Балканското Рисче со црни перчиња на ушите и црвена шамија!
    const g = new THREE.Group();
    g.name = 'lynxMascot';

    const furMat = new THREE.MeshStandardMaterial({ color: 0xe89338, roughness: 0.56 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff2d6, roughness: 0.64 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x262120, roughness: 0.45 });
    const scarfMat = new THREE.MeshStandardMaterial({
      color: 0xe34a36,
      roughness: 0.46,
      emissive: 0x6b180e,
      emissiveIntensity: 0.18,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0xf7e7c1, roughness: 0.48, metalness: 0.12 });

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.045, 18), baseMat);
    stand.position.y = 0.022;
    g.add(stand);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), furMat);
    body.scale.set(0.95, 1.15, 0.92);
    body.position.set(0, 0.19, 0);
    g.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), creamMat);
    belly.scale.set(0.85, 1.0, 0.6);
    belly.position.set(0, 0.18, 0.085);
    g.add(belly);

    for (const [px, pz] of [
      [-0.075, 0.06],
      [0.075, 0.06],
      [-0.08, -0.05],
      [0.08, -0.05],
    ]) {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), creamMat);
      paw.position.set(px, 0.065, pz);
      g.add(paw);
    }

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.06, 6, 8), furMat);
    tail.position.set(0, 0.14, -0.14);
    tail.rotation.x = -0.65;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), darkMat);
    tailTip.position.set(0, 0.18, -0.17);
    g.add(tail, tailTip);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 10, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.31, 0.01);
    const scarfKnot = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.03), scarfMat);
    scarfKnot.position.set(0.07, 0.27, 0.1);
    scarfKnot.rotation.z = -0.3;
    g.add(scarf, scarfKnot);

    const headGroup = new THREE.Group();
    headGroup.name = 'lynxHead';
    headGroup.position.set(0, 0.41, 0.02);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 14), furMat);
    head.scale.set(1.06, 0.96, 0.98);
    headGroup.add(head);

    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.095, 7), creamMat);
      cheek.position.set(side * 0.135, -0.025, 0.02);
      cheek.rotation.z = side * -1.15;
      headGroup.add(cheek);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.115, 6), furMat);
      ear.position.set(side * 0.082, 0.135, -0.01);
      ear.rotation.z = side * -0.22;
      headGroup.add(ear);

      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 5), darkMat);
      tuft.position.set(side * 0.095, 0.205, -0.01);
      tuft.rotation.z = side * -0.28;
      headGroup.add(tuft);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), darkMat);
      eye.position.set(side * 0.05, 0.022, 0.115);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), whiteMat);
      glint.position.set(side * 0.056, 0.032, 0.136);
      headGroup.add(eye, glint);
    }

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), creamMat);
    muzzle.scale.set(1.15, 0.8, 0.85);
    muzzle.position.set(0, -0.028, 0.115);
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c2b29, roughness: 0.35 })
    );
    nose.position.set(0, -0.012, 0.155);
    headGroup.add(muzzle, nose);

    g.add(headGroup);

    g.scale.setScalar(LYNX_BASE_SCALE);
    g.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    const startSpot = this.getLynxSpotForRegion(this.lynxRegionId);
    this.lynxPos.copy(startSpot);
    g.position.copy(startSpot);

    this.lynxGroup = g;
    this.mapRoot.add(g);
  }

  hopLynxToRegion(regionId) {
    if (!this.lynxGroup || !regionId) return;
    const targetSpot = this.getLynxSpotForRegion(regionId);
    this.lynxRegionId = regionId;

    if (this.motionPaused || this.lynxPos.distanceTo(targetSpot) < 0.08) {
      this.lynxPos.copy(targetSpot);
      this.lynxGroup.position.copy(targetSpot);
      this.lynxHop.active = false;
      this.lynxHop.landingBounce = 0;
      return;
    }

    this.lynxHop.active = true;
    this.lynxHop.start.copy(this.lynxPos);
    this.lynxHop.end.copy(targetSpot);
    this.lynxHop.elapsed = 0;
    const dist = this.lynxPos.distanceTo(targetSpot);
    this.lynxHop.duration = Math.max(0.52, Math.min(0.92, 0.45 + dist * 0.075));
    this.lynxHop.arcHeight = Math.max(1.15, Math.min(2.05, 0.95 + dist * 0.16));
    this.lynxHop.landingBounce = 0;

    const dx = targetSpot.x - this.lynxPos.x;
    const dz = targetSpot.z - this.lynxPos.z;
    if (Math.hypot(dx, dz) > 0.01) {
      this.lynxGroup.rotation.y = Math.atan2(dx, dz);
    }
  }

  buildClouds() {
    // Високи, пуфкасти бели облаци над највисоките врвови (y = 4.2..5.0) во надворешното небо
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xeaf6ff,
      emissiveIntensity: 0.28,
      roughness: 0.92,
      metalness: 0,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });

    const cloudConfigs = [
      { angle: 0.4, radius: 8.6, y: 4.3, speed: 0.04, scale: 1.02 },
      { angle: 1.45, radius: 9.6, y: 4.65, speed: 0.032, scale: 0.9 },
      { angle: 2.48, radius: 8.9, y: 4.42, speed: 0.036, scale: 1.08 },
      { angle: 3.55, radius: 10.0, y: 4.85, speed: 0.029, scale: 0.94 },
      { angle: 4.55, radius: 8.4, y: 4.25, speed: 0.042, scale: 1.0 },
      { angle: 5.52, radius: 9.3, y: 4.58, speed: 0.034, scale: 0.88 },
    ];

    for (let i = 0; i < cloudConfigs.length; i++) {
      const cfg = cloudConfigs[i];
      const puff = new THREE.Group();
      const count = 4 + (i % 2);
      for (let j = 0; j < count; j++) {
        const rad = 0.35 + (j === 1 || j === 2 ? 0.15 : 0);
        const s = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 10), cloudMat);
        s.scale.set(1.38, 0.54, 1.02);
        s.position.set((j - (count - 1) / 2) * 0.4, (j % 2) * 0.1, (((j * 29) % 7) - 3) * 0.045);
        puff.add(s);
      }
      puff.scale.setScalar(cfg.scale);
      puff.position.set(
        Math.cos(cfg.angle) * cfg.radius,
        cfg.y,
        Math.sin(cfg.angle) * cfg.radius
      );
      puff.userData = {
        angle: cfg.angle,
        orbitRadius: cfg.radius,
        baseY: cfg.y,
        speed: cfg.speed,
        bobPhase: i * 1.15,
      };
      this.mapRoot.add(puff);
      this.clouds.push(puff);
    }
  }

  applyTimeOfDay(mode) {
    this.timeOfDay = mode;
    if (mode === 'morning') {
      this.scene.background.setHex(0xbbe2f7);
      this.scene.fog.color.setHex(0xd8effc);
      this.sunLight.position.set(13, 11.5, -5);
      this.sunLight.color.setHex(0xfff1cf);
      this.sunLight.intensity = 2.1;
      this.hemiLight.color.setHex(0xe8f6ff);
      this.hemiLight.groundColor.setHex(0x90a875);
      this.hemiLight.intensity = 0.92;
    } else if (mode === 'sunset') {
      this.scene.background.setHex(0xf2be8f);
      this.scene.fog.color.setHex(0xf6d3b0);
      this.sunLight.position.set(-12, 10, 8);
      this.sunLight.color.setHex(0xffcb7d);
      this.sunLight.intensity = 2.2;
      this.hemiLight.color.setHex(0xffe2c7);
      this.hemiLight.groundColor.setHex(0x8c7058);
      this.hemiLight.intensity = 0.88;
    } else {
      this.scene.background.setHex(0x99d6f8);
      this.scene.fog.color.setHex(0xcdebfb);
      this.sunLight.position.set(9.5, 14.5, 7);
      this.sunLight.color.setHex(0xfff8e8);
      this.sunLight.intensity = 1.98;
      this.hemiLight.color.setHex(0xe4f5ff);
      this.hemiLight.groundColor.setHex(0x6d8755);
      this.hemiLight.intensity = 0.84;
    }
  }

  applyRegionColorBlend(regionId, t) {
    const cd = this.regionColorData.get(regionId);
    if (!cd) return;
    const arr = cd.attr.array;
    const muted = cd.muted;
    const vibrant = cd.vibrant;
    const inv = 1 - t;
    for (let i = 0; i < arr.length; i++) {
      arr[i] = muted[i] * inv + vibrant[i] * t;
    }
    cd.attr.needsUpdate = true;
  }

  setCompletedRegions(ids) {
    const nextSet = new Set(ids || []);
    const isInitial = !this.hasInitializedCompleted;
    this.hasInitializedCompleted = true;

    for (const reg of REGIONS) {
      const id = reg.id;
      const wasDone = this.completedRegions.has(id);
      const isDone = nextSet.has(id);
      const cd = this.regionColorData.get(id);
      if (cd) {
        cd.target = isDone ? 1 : 0;
        if (isInitial || this.motionPaused) {
          cd.current = cd.target;
          this.applyRegionColorBlend(id, cd.current);
        }
      }
      const marker = this.landmarks.get(id);
      const halo = marker?.getObjectByName('completionHalo');
      if (halo) halo.visible = isDone;
      if (!isInitial && isDone && !wasDone) {
        this.landmarkPop.set(id, 1.0);
      }
    }
    this.completedRegions = nextSet;
  }

  setMotionPaused(paused) {
    this.motionPaused = paused;
    if (paused && this.lynxHop.active) {
      this.lynxPos.copy(this.lynxHop.end);
      if (this.lynxGroup) this.lynxGroup.position.copy(this.lynxPos);
      this.lynxHop.active = false;
    }
  }

  zoomBy(delta) {
    this.celebration.active = false;
    this.desiredSpherical.radius = Math.max(
      6.5,
      Math.min(20.0, this.desiredSpherical.radius + delta)
    );
  }

  focusRegion(regionId) {
    this.celebration.active = false;
    this.selectedRegionId = regionId;
    if (!regionId) {
      this.resetCamera();
      return;
    }
    const reg = REGIONS.find((r) => r.id === regionId);
    if (!reg) return;
    const { x, z } = lonLatToWorld(reg.center[0], reg.center[1]);
    this.camDesiredTarget.set(x * 0.62, 0.3, z * 0.62);
    this.desiredSpherical.radius = 9.2;
    this.desiredSpherical.phi = 0.72;
    this.hopLynxToRegion(regionId);
  }

  resetCamera() {
    this.celebration.active = false;
    this.selectedRegionId = null;
    this.camDesiredTarget.set(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
    this.desiredSpherical = { theta: DEFAULT_CAM_THETA, phi: DEFAULT_CAM_PHI, radius: DEFAULT_CAM_RADIUS };
  }

  flyoverCelebration() {
    this.selectedRegionId = null;
    if (this.motionPaused) {
      this.resetCamera();
      return;
    }
    this.celebration.active = true;
    this.celebration.elapsed = 0;
    this.celebration.duration = 7.5;
    this.celebration.startTheta = this.spherical.theta;
    this.camDesiredTarget.set(0, 0.35, 0.05);
    this.desiredSpherical.radius = 11.4;
    this.desiredSpherical.phi = 0.72;
    for (const reg of REGIONS) {
      if (this.completedRegions.has(reg.id)) {
        this.landmarkPop.set(reg.id, 1.0);
      }
    }
  }

  bindEvents() {
    const el = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.celebration.active = false;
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
      const y = this.sampleSmoothHeight(reg.center[0], reg.center[1]) + 0.48 + lift;
      const p = this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      return { id: reg.id, x: p.x, y: p.y, visible: p.visible };
    });

    const rivers = RIVERS.map((r) => ({
      id: r.id,
      width: r.width,
      pts: r.points.map(([lon, lat]) => {
        const { x, z } = lonLatToWorld(lon, lat);
        const y = this.sampleSmoothHeight(lon, lat) + 0.06;
        return this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      }),
    }));

    const peaks = PEAKS.map((pk) => {
      const { x, z } = lonLatToWorld(pk.pos[0], pk.pos[1]);
      const y = this.sampleSmoothHeight(pk.pos[0], pk.pos[1]) + 0.14;
      const p = this.projectWorldToScreen(new THREE.Vector3(x, y, z));
      return { name: pk.name, elev: pk.elev, x: p.x, y: p.y, visible: p.visible };
    });

    this.onProjectionUpdate({
      pins,
      rivers,
      peaks,
      azimuthDeg: (-this.spherical.theta * 180) / Math.PI,
      radius: this.spherical.radius,
      width: this.container.clientWidth || 960,
      height: this.container.clientHeight || 620,
    });
  }

  updateLynx(dt) {
    if (!this.lynxGroup) return;
    const regionLiftY = this.regionLift.get(this.lynxRegionId)?.current || 0;

    if (this.lynxHop.active && !this.motionPaused) {
      this.lynxHop.elapsed += dt;
      const rawT = Math.min(1, this.lynxHop.elapsed / this.lynxHop.duration);
      const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      this.lynxPos.lerpVectors(this.lynxHop.start, this.lynxHop.end, t);
      const arc = 4 * rawT * (1 - rawT) * this.lynxHop.arcHeight;
      this.lynxGroup.position.set(this.lynxPos.x, this.lynxPos.y + arc + regionLiftY * rawT, this.lynxPos.z);

      const stretch = 1 + Math.sin(rawT * Math.PI) * 0.22;
      const squash = 1 / Math.sqrt(stretch);
      this.lynxGroup.scale.set(LYNX_BASE_SCALE * squash, LYNX_BASE_SCALE * stretch, LYNX_BASE_SCALE * squash);

      if (rawT >= 1) {
        this.lynxHop.active = false;
        this.lynxHop.landingBounce = 1.0;
        this.lynxPos.copy(this.lynxHop.end);
      }
    } else {
      let bounceY = 0;
      let sx = LYNX_BASE_SCALE;
      let sy = LYNX_BASE_SCALE;
      if (this.lynxHop.landingBounce > 0 && !this.motionPaused) {
        this.lynxHop.landingBounce = Math.max(0, this.lynxHop.landingBounce - dt * 3.2);
        const b = this.lynxHop.landingBounce;
        const w = Math.sin(b * Math.PI * 2);
        sy = LYNX_BASE_SCALE * (1 - 0.18 * b * Math.cos(b * Math.PI));
        sx = LYNX_BASE_SCALE * (1 + 0.12 * b * Math.cos(b * Math.PI));
        bounceY = Math.max(0, w) * 0.1 * b;
      } else if (!this.motionPaused) {
        const breath = Math.sin(this.elapsed * 2.8);
        bounceY = this.celebration.active
          ? Math.abs(Math.sin(this.elapsed * 6.5)) * 0.34
          : (breath * 0.5 + 0.5) * 0.032;
        const head = this.lynxGroup.getObjectByName('lynxHead');
        if (head) head.rotation.z = Math.sin(this.elapsed * 2.1) * 0.07;
      }
      this.lynxGroup.position.set(this.lynxPos.x, this.lynxPos.y + regionLiftY + bounceY, this.lynxPos.z);
      this.lynxGroup.scale.set(sx, sy, sx);
    }
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.motionPaused) this.elapsed += dt;

    if (this.celebration.active && !this.motionPaused) {
      this.celebration.elapsed += dt;
      const p = Math.min(1, this.celebration.elapsed / this.celebration.duration);
      const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      this.desiredSpherical.theta = this.celebration.startTheta + ease * Math.PI * 2;
      this.desiredSpherical.phi = 0.72 + Math.sin(p * Math.PI * 2) * 0.08;
      this.desiredSpherical.radius = 11.4 + Math.cos(p * Math.PI * 2) * 0.7;
      if (p >= 1) {
        this.celebration.active = false;
        this.desiredSpherical = { theta: DEFAULT_CAM_THETA, phi: DEFAULT_CAM_PHI, radius: DEFAULT_CAM_RADIUS };
        this.camDesiredTarget.set(DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z);
      }
    }

    const lerp = 1 - Math.exp(-7 * dt);
    this.camTarget.lerp(this.camDesiredTarget, lerp);
    this.spherical.theta += (this.desiredSpherical.theta - this.spherical.theta) * lerp;
    this.spherical.phi += (this.desiredSpherical.phi - this.spherical.phi) * lerp;
    this.spherical.radius += (this.desiredSpherical.radius - this.spherical.radius) * lerp;

    const idleSway =
      !this.isDragging && !this.motionPaused && !this.selectedRegionId && !this.celebration.active
        ? Math.sin(this.elapsed * 0.22) * 0.02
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
      this.waterTex.offset.x = (this.elapsed * 0.045) % 1;
      this.waterTex.offset.y = (this.elapsed * 0.028) % 1;
    }
    if (!this.motionPaused) {
      for (const wm of this.waterMeshes) {
        wm.mesh.position.y = wm.baseY + Math.sin(this.elapsed * 1.9 + wm.phase) * 0.005;
      }
      for (const sp of this.lakeSparkles) {
        const pulse = Math.pow(Math.max(0, Math.sin(this.elapsed * 2.6 + sp.phase)), 4);
        sp.mesh.material.opacity = 0.12 + pulse * 0.88;
        const sc = 0.55 + pulse * 0.85;
        sp.mesh.scale.set(sc, 0.3, sc);
        sp.mesh.rotation.y = this.elapsed * 1.4;
      }
    }

    if (!this.motionPaused) {
      for (const c of this.clouds) {
        c.userData.angle += c.userData.speed * dt;
        c.position.x = Math.cos(c.userData.angle) * c.userData.orbitRadius;
        c.position.z = Math.sin(c.userData.angle) * c.userData.orbitRadius;
        c.position.y = c.userData.baseY + Math.sin(this.elapsed * 0.7 + c.userData.bobPhase) * 0.12;
      }
    }

    for (const reg of REGIONS) {
      const isHovered = this.hoveredRegionId === reg.id;
      const isSelected = this.selectedRegionId === reg.id;
      const isDone = this.completedRegions.has(reg.id);

      const cd = this.regionColorData.get(reg.id);
      if (cd && Math.abs(cd.current - cd.target) > 0.004) {
        cd.current += (cd.target - cd.current) * Math.min(1, dt * 4.5);
        if (Math.abs(cd.current - cd.target) <= 0.005) cd.current = cd.target;
        this.applyRegionColorBlend(reg.id, cd.current);
      }

      const liftState = this.regionLift.get(reg.id);
      liftState.target = isSelected ? 0.24 : isHovered ? 0.15 : 0;
      liftState.current += (liftState.target - liftState.current) * (1 - Math.exp(-10 * dt));

      const group = this.regionGroups.get(reg.id);
      group.position.y = liftState.current;

      const mesh = this.regionMeshes.get(reg.id);
      const border = this.regionBorderLines.get(reg.id);
      if (isSelected) {
        mesh.material.emissive.setHex(0xb87e14);
        mesh.material.emissiveIntensity = 0.16;
        border.material.color.setHex(0xffe57f);
        border.material.emissive.setHex(0xd48e08);
        border.material.emissiveIntensity = 0.35;
      } else if (isHovered) {
        mesh.material.emissive.setHex(0x8c6316);
        mesh.material.emissiveIntensity = 0.11;
        border.material.color.setHex(0xfff1b0);
        border.material.emissive.setHex(0xb87d14);
        border.material.emissiveIntensity = 0.22;
      } else if (isDone) {
        mesh.material.emissive.setHex(0x2e5e18);
        mesh.material.emissiveIntensity = 0.06;
        border.material.color.setHex(0xffd75e);
        border.material.emissive.setHex(0x9e6900);
        border.material.emissiveIntensity = 0.2;
      } else {
        mesh.material.emissive.setHex(0x000000);
        mesh.material.emissiveIntensity = 0;
        border.material.color.setHex(0xfff9ec);
        border.material.emissive.setHex(0x000000);
        border.material.emissiveIntensity = 0;
      }

      const marker = this.landmarks.get(reg.id);
      if (marker) {
        let pop = this.landmarkPop.get(reg.id) || 0;
        if (pop > 0 && !this.motionPaused) {
          pop = Math.max(0, pop - dt * 1.6);
          this.landmarkPop.set(reg.id, pop);
          const bump = 1 + Math.sin(pop * Math.PI) * 0.32;
          marker.scale.setScalar(1.55 * bump);
        } else {
          marker.scale.setScalar(1.55);
        }

        const halo = marker.getObjectByName('completionHalo');
        if (halo && halo.visible && !this.motionPaused) {
          const star = halo.getObjectByName('spinningStar');
          if (star) {
            star.rotation.y = this.elapsed * 2.1;
            star.position.y = 0.46 + Math.sin(this.elapsed * 3.1) * 0.032;
          }
          const pennant = halo.getObjectByName('flagPennant');
          if (pennant) {
            pennant.rotation.y = Math.sin(this.elapsed * 4.4 + reg.id.length) * 0.26;
          }
        }
      }
    }

    this.updateLynx(dt);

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
