// The map as a handcrafted miniature: real terrain, painted land, one calm colour and one big toy per game.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REGIONS, lonLatToWorld, pointInPolygon } from '../data/regions.js';
import { REGION_ORDER as BASE_ORDER, LANDMARK_POS as BASE_POS, OUTLINE, LAKE_POLYGONS, LAKE_LEVEL, TREES } from '../data/geo.js';
import { land, around, gridGeometryData } from './landHeights.js';
import {
  model, pineParts, roundTreeParts, cloudMesh, buildLynx, softEnvironment, toyMaterial,
} from '../world/kit.js';
import { propParts } from './gameProps.js';
import landUrl from '../assets/map/land.webp';
import aroundUrl from '../assets/map/around.webp';
import regionsUrl from '../assets/map/regions.png';

const BASE_Y = -0.36; // level of the pale land around the country
const REGION_ORDER = [...BASE_ORDER, 'dojran']; // Dojran is the southern part of the south-east
const LANDMARK_POS = { ...BASE_POS, jugoistocen: [22.72, 41.6], dojran: [22.42, 41.23], jugozapaden: [20.9, 41.2], pelagoniski: [21.36, 41.1], poloski: [20.95, 42.0], vardarski: [21.95, 41.5], istocen: [22.45, 41.99], severoistocen: [21.99, 42.16], skopski: [21.46, 41.93] };
const LANDMARK_SCALE = 0.66;
const LYNX_SCALE = 0.78;
const FOV = 30;
const HOME = { theta: 0, phi: 0.72 };

function REGIONS_COLORS() { return REGION_ORDER.map((id) => new THREE.Color(REGIONS.find((r) => r.id === id).paint)); }

const LIGHT = {
  noon: { bg: '#f6ead2', sun: '#ffe8c2', sunI: 3.1, pos: [-7, 10.5, 5], env: 0.62 },
  morning: { bg: '#e6eee9', sun: '#fff0dc', sunI: 2.7, pos: [9, 7.5, 4], env: 0.72 },
  sunset: { bg: '#f7d3b0', sun: '#ffb469', sunI: 3.3, pos: [-10, 5.2, 3.5], env: 0.5 },
};

export class MacedoniaMap3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onHoverRegion = callbacks.onHoverRegion || (() => {});
    this.onSelectRegion = callbacks.onSelectRegion || (() => {});
    this.onProjectionUpdate = callbacks.onProjectionUpdate || (() => {});
    this.getInsets = callbacks.getInsets || (() => ({ top: 0, right: 0, bottom: 0, left: 0 }));

    this.hoveredRegionId = null;
    this.selectedRegionId = null;
    this.completedRegions = new Set();
    this.motionPaused = false;
    this.paused = false;
    this.elapsed = 0;
    this.landmarks = new Map();
    this.pop = new Map();
    this.clouds = [];
    this.activePointers = new Map();
    this.pointer = new THREE.Vector2(-9, -9);
    this.raycaster = new THREE.Raycaster();
    this.isDragging = false;
    this.lite = Math.min(window.innerWidth, window.innerHeight) < 600;
    this.uni = {
      uRegions: { value: null }, uRegionsSoft: { value: null },
      uSel: { value: -1 }, uHov: { value: -1 }, uSelAmt: { value: 0 }, uTime: { value: 0 },
      uDone: { value: new Float32Array(9) }, uCol: { value: REGIONS_COLORS() }, uBg: { value: new THREE.Color() },
    };
    this.doneTarget = new Float32Array(9);
    this.celebration = { active: false, t: 0 };
    this.lynxHop = { active: false, t: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), dur: 0.8, land: 0 };

    this.initScene();
    this.buildLand();
    this.buildSurroundings();
    this.buildWater();
    this.buildScatter();
    this.buildLandmarks();
    this.buildLife();
    this.applyTimeOfDay('noon');

    this.home = { target: new THREE.Vector3(0, 0, 0), radius: 24, ...HOME };
    this.cur = { target: new THREE.Vector3(), radius: 30, theta: -0.35, phi: 0.95 };
    this.want = { target: new THREE.Vector3(), radius: 24, ...HOME };
    this.bindEvents();
    this.resize();
    this.resetCamera();
    this.clock = new THREE.Clock();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 90);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.lite ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.container.appendChild(this.renderer.domElement);
    this.scene.environment = softEnvironment(this.renderer);

    this.sun = new THREE.DirectionalLight('#ffe8c2', 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(this.lite ? 2048 : 4096);
    Object.assign(this.sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 34 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.018;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun);
    this.root = new THREE.Group();
    this.scene.add(this.root);
  }

  loadTexture(url, srgb = true) {
    const t = new THREE.TextureLoader().load(url);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  buildLand() {
    const { pos, uv, idx } = gridGeometryData(land);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const raw = (f) => {
      const t = this.loadTexture(regionsUrl, false);
      t.generateMipmaps = false;
      t.minFilter = f;
      t.magFilter = f;
      t.anisotropy = 1;
      return t;
    };
    this.uni.uRegions.value = raw(THREE.NearestFilter);
    this.uni.uRegionsSoft.value = raw(THREE.LinearFilter);
    const mat = new THREE.MeshStandardMaterial({ map: this.loadTexture(landUrl), alphaTest: 0.5, roughness: 0.88 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlan = position.xz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform sampler2D uRegions; uniform sampler2D uRegionsSoft;
          uniform float uSel, uHov, uSelAmt, uTime; uniform float uDone[9]; uniform vec3 uCol[9]; varying vec2 vPlan;
          float gGlow = 0.0;`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float rid = floor(texture2D(uRegions, vMapUv).r * 255.0 / 28.0 + 0.5) - 1.0;
          float bd = texture2D(uRegionsSoft, vMapUv).g * 32.0;
          if (abs(rid - 6.0) < 0.5) { float cut = vPlan.y - 1.612 - 0.07 * sin(vPlan.x * 3.0); if (cut > 0.0) rid = 8.0; bd = min(bd, abs(cut) * 60.0); }
          float done = 0.0; vec3 paint = vec3(0.8);
          for (int i = 0; i < 9; i++) if (abs(rid - float(i)) < 0.5) { done = uDone[i]; paint = uCol[i]; }
          float isSel = step(abs(rid - uSel), 0.5) * uSelAmt;
          float isHov = step(abs(rid - uHov), 0.5);
          vec3 col = diffuseColor.rgb;
          float lum = dot(col, vec3(0.3, 0.59, 0.11));
          col = mix(col, paint * (0.8 + 0.55 * lum), 0.9); // one calm colour per game
          col *= 1.0 + 0.10 * isHov + 0.14 * isSel - 0.10 * uSelAmt * (1.0 - isSel);
          float line = 1.0 - smoothstep(2.0, 4.2, bd);
          col = mix(col, vec3(1.0, 0.93, 0.76), line * 0.86);
          float inner = isSel * (1.0 - smoothstep(3.0, 15.0, bd));
          gGlow = inner * (0.75 + 0.25 * sin(uTime * 3.0));
          col = mix(col, vec3(1.0, 0.74, 0.2), gGlow * 0.55);
          diffuseColor.rgb = col;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1.0, 0.62, 0.12) * gGlow * 0.16;`);
    };
    this.landMesh = new THREE.Mesh(geo, mat);
    this.landMesh.castShadow = true;
    this.landMesh.receiveShadow = true;
    this.root.add(this.landMesh);
    this.buildSides();
  }

  // Cut edge of the country, layered like a slice of earth
  buildSides() {
    const pts = [];
    for (let i = 0; i < OUTLINE.length; i++) {
      const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.012));
      for (let k = 0; k < n; k++) {
        const lon = a[0] + ((b[0] - a[0]) * k) / n, lat = a[1] + ((b[1] - a[1]) * k) / n;
        const p = lonLatToWorld(lon, lat);
        pts.push([p.x, land.at(lon, lat) + 0.004, p.z]);
      }
    }
    const layers = [['#86b04c', 0], ['#7fa648', 0.035], ['#c08a58', 0.04], ['#c99463', 0.13], ['#e3b67c', 0.135], ['#ebc48d', 0.25], ['#c99a72', 0.255], ['#b98a63', 1.2]].map(([c, d]) => [new THREE.Color(c), d]);
    const pos = [], col = [], idx = [];
    pts.forEach((p, i) => {
      layers.forEach(([c, d], j) => {
        const wob = j > 1 && j < 7 ? Math.sin(i * 0.13 + j) * 0.012 + Math.sin(i * 0.41) * 0.008 : 0;
        pos.push(p[0], Math.max(BASE_Y - 0.1, p[1] - d + wob), p[2]);
        col.push(c.r, c.g, c.b);
      });
    });
    const L = layers.length, N = pts.length;
    for (let i = 0; i < N; i++) for (let j = 0; j < L - 1; j++) {
      const a = i * L + j, b = ((i + 1) % N) * L + j;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    m.castShadow = true;
    m.receiveShadow = true;
    this.root.add(m);
  }

  buildSurroundings() {
    const { pos, uv, idx } = gridGeometryData(around, (h, x, z) => {
      const r = Math.hypot(x / 9.6, z / 8);
      const f = 1 - THREE.MathUtils.smoothstep(r, 0.6, 1);
      return BASE_Y + (h - 0.1) * 0.62 * f;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: this.loadTexture(aroundUrl), roughness: 1 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uBg = this.uni.uBg;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlan = position.xz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPlan; uniform vec3 uBg;')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          float fr = smoothstep(0.66, 0.97, length(vPlan / vec2(9.6, 8.0)));
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uBg, 0.72 + 0.28 * fr);`);
    };
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    this.root.add(m);
  }

  buildWater() {
    this.waterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: this.uni.uTime },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 vP; uniform float uTime;
        vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5); }
        float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 8.0, b = 8.0;
          for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 o = 0.5 + 0.5*sin(uTime*0.7 + 6.28*h(i+g)); float d = length(g+o-f); if (d<a){ b=a; a=d; } else if (d<b) b=d; }
          return b - a; }
        void main(){
          float c = 1.0 - smoothstep(0.02, 0.12, cell(vP * 7.0));
          float s = pow(max(0.0, sin(vP.x*31.0 + uTime*1.3) * sin(vP.y*37.0 - uTime*1.1)), 18.0);
          gl_FragColor = vec4(mix(vec3(0.35,0.78,0.88), vec3(1.0), max(c*0.7, s)), 0.10 + c*0.22 + s*0.9);
          #include <colorspace_fragment>
        }`,
    });
    for (const [id, poly] of Object.entries(LAKE_POLYGONS)) {
      const s = new THREE.Shape(poly.map(([lon, lat]) => { const p = lonLatToWorld(lon, lat); return new THREE.Vector2(p.x, -p.z); }));
      const g = new THREE.ShapeGeometry(s);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, this.waterMat);
      m.position.y = LAKE_LEVEL[id] + 0.004;
      this.root.add(m);
    }
  }

  buildScatter() {
    const d = new THREE.Object3D();
    const kinds = [
      { parts: mergeGeometries(pineParts()), items: [], s: 0.1 },
      { parts: mergeGeometries(roundTreeParts()), items: [], s: 0.1 },
    ];
    // keep the space around and in front of every landmark clear
    const marks = Object.values(LANDMARK_POS).map(([lon, lat]) => lonLatToWorld(lon, lat));
    const crowded = (lon, lat) => {
      const p = lonLatToWorld(lon, lat);
      return marks.some((m) => { const r = Math.hypot(p.x - m.x, p.z - m.z); return r < 0.95 || (r < 1.3 && p.z > m.z + 0.2); });
    };
    const step = this.lite ? 60 : 36;
    for (let i = 0; i < TREES.length; i += step) {
      if (crowded(TREES[i], TREES[i + 1])) continue;
      const alt = TREES[i + 2] * 10;
      const j = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
      kinds[alt > 1000 + (j - 0.5) * 500 ? 0 : 1].items.push([TREES[i], TREES[i + 1], j]);
    }
    const c = new THREE.Color();
    for (const k of kinds) {
      const m = new THREE.InstancedMesh(k.parts, toyMaterial().clone(), k.items.length);
      k.items.forEach(([lon, lat, j], i) => {
        const p = lonLatToWorld(lon, lat);
        d.position.set(p.x, land.at(lon, lat) - 0.006, p.z);
        d.rotation.set(0, j * 6.28, 0);
        d.scale.setScalar(k.s * (0.75 + j * 0.6));
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
        m.setColorAt(i, c.setHSL(0.1 + j * 0.05, 0.35, 0.82 + ((j * 7) % 1) * 0.16));
      });
      m.castShadow = true;
      m.receiveShadow = true;
      this.root.add(m);
    }
  }

  buildLandmarks() {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.1 : 0.23, a = (i / 10) * Math.PI * 2 + Math.PI / 2; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const starGeo = new THREE.ExtrudeGeometry(star, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
    starGeo.center();
    const starMat = new THREE.MeshStandardMaterial({ color: '#ffc42e', roughness: 0.3, metalness: 0.25, emissive: '#ff9d00', emissiveIntensity: 0.25 });
    for (const reg of REGIONS) {
      const [lon, lat] = LANDMARK_POS[reg.id];
      const p = lonLatToWorld(lon, lat);
      const g = new THREE.Group();
      g.position.set(p.x, land.at(lon, lat) - 0.004, p.z);
      g.scale.setScalar(LANDMARK_SCALE);
      g.add(model(propParts(reg.id, reg.accent)));
      const award = new THREE.Mesh(starGeo, starMat);
      award.position.y = 2.7;
      award.castShadow = true;
      award.visible = false;
      g.add(award);
      g.userData = { award };
      this.root.add(g);
      this.landmarks.set(reg.id, g);
      this.pop.set(reg.id, 0);
    }
    this.lynx = buildLynx();
    this.lynx.scale.setScalar(LYNX_SCALE);
    this.lynx.position.copy(this.lynxSpot('vardarski'));
    this.lynx.rotation.y = 0.2;
    this.root.add(this.lynx);
  }

  lynxSpot(id) {
    const c = this.landmarks.get(id).position;
    const reg = REGIONS.find((r) => r.id === id);
    let best = null;
    for (const [dx, dz] of [[0.98, 0.2], [-0.98, 0.2], [0.85, -0.35], [-0.85, -0.35], [0.7, 0.85], [-0.7, 0.85]]) {
      const [lon, lat] = this.worldToLonLat(c.x + dx, c.z + dz);
      if (!pointInPolygon(lon, lat, reg.polygon)) continue;
      if (Object.values(LAKE_POLYGONS).some((l) => pointInPolygon(lon, lat, l))) continue;
      const y = land.at(lon, lat);
      const score = Math.abs(y - c.y);
      if (!best || score < best.score - 0.05) best = { score, v: new THREE.Vector3(c.x + dx, y, c.z + dz) };
    }
    return best ? best.v : new THREE.Vector3(c.x, c.y, c.z + 0.6);
  }

  worldToLonLat(x, z) {
    const o = lonLatToWorld(0, 0);
    const u = lonLatToWorld(1, 1);
    return [(x - o.x) / (u.x - o.x), (z - o.z) / (u.z - o.z)];
  }

  // A few clouds, nothing that competes with the games
  buildLife() {
    [[-6.9, 2.3, -2.6, 0.8], [6.4, 2.5, -3.5, 0.9], [7.2, 2.2, 2.6, 0.7]].forEach(([x, y, z, s], i) => {
      const c = cloudMesh(i * 2.1);
      c.position.set(x, y, z);
      c.scale.setScalar(s);
      c.userData = { x, y, i };
      c.castShadow = false;
      c.material.emissiveIntensity = 0.5;
      this.root.add(c);
      this.clouds.push(c);
    });
  }

  applyTimeOfDay(mode) {
    const L = LIGHT[mode] || LIGHT.noon;
    this.scene.background = new THREE.Color(L.bg);
    const c = new THREE.Color(L.bg).convertLinearToSRGB();
    this.uni.uBg.value.copy(c);
    this.sun.color.set(L.sun);
    this.sun.intensity = L.sunI;
    this.sun.position.set(...L.pos).multiplyScalar(1.3);
    this.scene.environmentIntensity = L.env;
    this.container.style.setProperty('--sky', L.bg);
  }

  setCompletedRegions(ids) {
    const next = new Set(ids || []);
    const first = !this.hasProgress;
    this.hasProgress = true;
    for (const reg of REGIONS) {
      const i = REGION_ORDER.indexOf(reg.id);
      const done = next.has(reg.id);
      this.doneTarget[i] = done ? 1 : 0;
      if (first) this.uni.uDone.value[i] = this.doneTarget[i];
      else if (done && !this.completedRegions.has(reg.id)) this.pop.set(reg.id, 1);
      this.landmarks.get(reg.id).userData.award.visible = done;
    }
    this.completedRegions = next;
  }

  setMotionPaused(p) { this.motionPaused = p; }
  /** Stop drawing while a full-screen game is open. */
  setPaused(p) { this.paused = p; if (!p) this.clock.getDelta(); }

  zoomBy(delta) {
    this.celebration.active = false;
    this.want.radius = THREE.MathUtils.clamp(this.want.radius + delta * (this.home.radius / 16), this.home.radius * 0.36, this.home.radius * 1.2);
  }

  focusRegion(id) {
    this.celebration.active = false;
    if (!id) return this.resetCamera();
    this.selectedRegionId = id;
    this.uni.uSel.value = REGION_ORDER.indexOf(id);
    const p = this.landmarks.get(id).position;
    // a small nod towards the game; the whole map stays on screen
    this.want.target.set(p.x * 0.12, 0.1, p.z * 0.12 + 0.12);
    this.want.radius = this.home.radius * 0.95;
    this.want.phi = this.home.phi;
    this.want.theta = -p.x * 0.022;
    this.hopTo(id);
  }

  resetCamera() {
    this.celebration.active = false;
    this.selectedRegionId = null;
    Object.assign(this.want, { radius: this.home.radius, theta: this.home.theta, phi: this.home.phi });
    this.want.target.copy(this.home.target);
  }

  flyoverCelebration() {
    this.resetCamera();
    if (this.motionPaused) return;
    this.celebration = { active: true, t: 0 };
    for (const id of this.completedRegions) this.pop.set(id, 1);
  }

  hopTo(id) {
    const to = this.lynxSpot(id);
    const h = this.lynxHop;
    if (h.to.distanceTo(to) < 0.05) return;
    h.from.copy(this.lynx.position);
    h.to.copy(to);
    h.t = 0;
    h.active = true;
    h.dur = this.motionPaused ? 0.001 : 0.55 + h.from.distanceTo(to) * 0.07;
    this.lynx.rotation.y = Math.atan2(to.x - h.from.x, to.z - h.from.z);
  }

  bindEvents() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'none';
    const setPointer = (e) => {
      const r = el.getBoundingClientRect();
      this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    this._down = (e) => {
      this.celebration.active = false;
      this.activePointers.set(e.pointerId, [e.clientX, e.clientY]);
      this.isDragging = this.activePointers.size === 1;
      this.moved = !this.isDragging;
      this.prev = [e.clientX, e.clientY];
      this.start = [e.clientX, e.clientY];
      this.pinch = null;
    };
    this._move = (e) => {
      setPointer(e);
      if (this.activePointers.has(e.pointerId)) this.activePointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (this.activePointers.size === 2) {
        const [a, b] = [...this.activePointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (this.pinch) this.zoomBy((this.pinch - d) * 0.04);
        this.pinch = d;
      } else if (this.isDragging) {
        if (Math.hypot(e.clientX - this.start[0], e.clientY - this.start[1]) > 9) this.moved = true;
        if (this.moved) {
          this.want.theta = THREE.MathUtils.clamp(this.want.theta - (e.clientX - this.prev[0]) * 0.005, -1.1, 1.1);
          this.want.phi = THREE.MathUtils.clamp(this.want.phi - (e.clientY - this.prev[1]) * 0.004, 0.25, 1.15);
        }
        this.prev = [e.clientX, e.clientY];
      } else if (e.target === el && e.pointerType !== 'touch') {
        const hit = this.pickRegion();
        el.style.cursor = hit ? 'pointer' : 'grab';
        if (hit !== this.hoveredRegionId) this.onHoverRegion(hit);
      }
    };
    this._up = (e) => {
      if (!this.activePointers.delete(e.pointerId)) return;
      if (this.isDragging && !this.moved) {
        setPointer(e);
        const hit = this.pickRegion();
        if (hit) this.focusRegion(hit); else this.resetCamera();
        this.onSelectRegion(hit);
      }
      this.isDragging = false;
      this.pinch = null;
    };
    this._wheel = (e) => { e.preventDefault(); this.zoomBy(e.deltaY * 0.008); };
    this._resize = () => { this.resize(); };
    el.addEventListener('pointerdown', this._down);
    window.addEventListener('pointermove', this._move);
    window.addEventListener('pointerup', this._up);
    window.addEventListener('pointercancel', this._up);
    el.addEventListener('wheel', this._wheel, { passive: false });
    this.watch = new ResizeObserver(this._resize);
    this.watch.observe(this.container);
    const panel = document.querySelector('.inspector-panel');
    if (panel) this.watch.observe(panel);
  }

  // Landmarks first, then a short walk along the ray over the height field
  pickRegion() {
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const { origin: o, direction: d } = this.raycaster.ray;
    const box3 = new THREE.Box3();
    const hit = new THREE.Vector3();
    let near = null;
    for (const [id, g] of this.landmarks) {
      box3.setFromCenterAndSize(new THREE.Vector3(g.position.x, g.position.y + 0.5, g.position.z), new THREE.Vector3(1.5, 1.2, 1.3));
      if (this.raycaster.ray.intersectBox(box3, hit)) { const q = hit.distanceTo(o); if (!near || q < near.q) near = { id, q }; }
    }
    if (near) return near.id;
    if (d.y >= 0) return null;
    for (let t = (1.4 - o.y) / d.y, i = 0; i < 90; i++, t += 0.035) {
      const y = o.y + d.y * t;
      const [lon, lat] = this.worldToLonLat(o.x + d.x * t, o.z + d.z * t);
      if (y < -0.1) return null;
      const reg = REGIONS.find((r) => pointInPolygon(lon, lat, r.polygon));
      if (reg && y <= land.at(lon, lat)) return reg.id;
    }
    return null;
  }

  setExternalHover(id) { this.hoveredRegionId = id; this.uni.uHov.value = id ? REGION_ORDER.indexOf(id) : -1; }

  // Fit the whole country into the part of the screen that panels do not cover
  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    const ins = this.getInsets();
    const fw = Math.max(120, w - ins.left - ins.right), fh = Math.max(120, h - ins.top - ins.bottom);
    this.portrait = fw / fh < 1;
    this.camera.aspect = w / h;
    // shift the picture so that the free area is the centre
    const ox = (ins.right - ins.left) / 2, oy = (ins.bottom - ins.top) / 2;
    this.camera.setViewOffset(w, h, ox, oy, w, h);
    this.camera.updateProjectionMatrix();
    this.home.phi = this.portrait ? 0.5 : HOME.phi;
    const cam = new THREE.PerspectiveCamera(FOV, w / h, 0.5, 90);
    const v = new THREE.Vector3();
    const fit = (r, tz) => {
      cam.position.set(0, r * Math.cos(this.home.phi), tz + r * Math.sin(this.home.phi));
      cam.lookAt(0, 0, tz);
      cam.updateMatrixWorld();
      let x = 0, y0 = 9, y1 = -9;
      for (let i = 0; i < OUTLINE.length; i += 5) {
        const p = lonLatToWorld(...OUTLINE[i]);
        v.set(p.x, 0.45, p.z).project(cam);
        x = Math.max(x, Math.abs(v.x) * w / 2);
        y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
      }
      return { x, y0: (y0 * h) / 2, y1: (y1 * h) / 2 };
    };
    let lo = 8, hi = 80, tz = 0;
    for (let i = 0; i < 24; i++) {
      const r = (lo + hi) / 2;
      let f = fit(r, tz);
      for (let k = 0; k < 3; k++) { tz -= ((f.y0 + f.y1) / 2 / h) * r * 0.55; f = fit(r, tz); }
      if (f.x > fw * 0.495 || f.y1 - f.y0 > fh * 0.9) lo = r; else hi = r;
    }
    const wasHome = !this.selectedRegionId;
    this.home.radius = hi;
    this.home.target.set(0, 0, tz);
    if (wasHome) this.resetCamera();
    if (this.clock) this.renderer.render(this.scene, this.camera);
  }

  project(v) {
    const p = v.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.container.clientWidth, y: (-p.y * 0.5 + 0.5) * this.container.clientHeight, visible: p.z < 1 };
  }

  emitProjection() {
    const v = new THREE.Vector3();
    this.onProjectionUpdate({
      pins: REGIONS.map((r) => { const c = this.landmarks.get(r.id).position; return { id: r.id, ...this.project(v.set(c.x, c.y, c.z + 0.82)) }; }),
      width: this.container.clientWidth,
      height: this.container.clientHeight,
    });
  }

  animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this.animate());
    if (this.paused || this.container.hidden) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.motionPaused) this.elapsed += dt;
    const t = this.elapsed;
    this.uni.uTime.value = t;

    if (this.celebration.active) {
      this.celebration.t += dt / 8;
      const p = Math.min(1, this.celebration.t);
      this.want.theta = Math.sin(p * Math.PI * 2) * 0.8;
      this.want.radius = this.home.radius * (1 - Math.sin(p * Math.PI) * 0.3);
      if (p >= 1) this.resetCamera();
    }
    const k = this.motionPaused ? 1 : 1 - Math.exp(-4.2 * dt);
    const c = this.cur, w = this.want;
    c.target.lerp(w.target, k);
    c.radius += (w.radius - c.radius) * k;
    c.theta += (w.theta - c.theta) * k;
    c.phi += (w.phi - c.phi) * k;
    const th = c.theta + (this.selectedRegionId ? 0 : Math.sin(t * 0.2) * 0.025);
    this.camera.position.set(c.target.x + c.radius * Math.sin(c.phi) * Math.sin(th), c.target.y + c.radius * Math.cos(c.phi), c.target.z + c.radius * Math.sin(c.phi) * Math.cos(th));
    this.camera.lookAt(c.target);

    const sel = this.selectedRegionId ? 1 : 0;
    this.uni.uSelAmt.value += (sel - this.uni.uSelAmt.value) * Math.min(1, dt * 6);
    for (let i = 0; i < 9; i++) this.uni.uDone.value[i] += (this.doneTarget[i] - this.uni.uDone.value[i]) * Math.min(1, dt * 2);

    for (const [id, g] of this.landmarks) {
      let p = this.pop.get(id);
      if (p > 0) { p = Math.max(0, p - dt * 0.9); this.pop.set(id, p); }
      const big = (id === this.selectedRegionId ? 1.18 : id === this.hoveredRegionId ? 1.1 : 1) * LANDMARK_SCALE * (1 + Math.abs(Math.sin(p * Math.PI * 3)) * 0.35 * p);
      g.scale.setScalar(g.scale.x + (big - g.scale.x) * Math.min(1, dt * 10));
      const a = g.userData.award;
      if (a.visible) { a.rotation.y = t * 1.6; a.position.y = 3.05 + Math.sin(t * 2.4) * 0.08; }
    }
    this.updateLife(t, dt);
    this.renderer.render(this.scene, this.camera);
    this.emitProjection();
  }

  updateLife(t, dt) {
    const h = this.lynxHop, L = this.lynx, u = L.userData;
    if (h.active) {
      h.t += dt / h.dur;
      const p = Math.min(1, h.t);
      L.position.lerpVectors(h.from, h.to, p * p * (3 - 2 * p));
      L.position.y += Math.sin(p * Math.PI) * (0.7 + h.from.distanceTo(h.to) * 0.12);
      const s = Math.sin(p * Math.PI) * 0.16;
      L.scale.set(LYNX_SCALE * (1 - s * 0.5), LYNX_SCALE * (1 + s), LYNX_SCALE * (1 - s * 0.5));
      u.armL.rotation.z = -2.3 * Math.sin(p * Math.PI) - 0.5;
      u.armR.rotation.z = 2.3 * Math.sin(p * Math.PI) + 0.5;
      if (p >= 1) { h.active = false; h.land = 1; }
    } else {
      h.land = Math.max(0, h.land - dt * 2.6);
      const q = Math.sin(h.land * Math.PI * 2) * 0.14 * h.land;
      const b = Math.sin(t * 2.6) * 0.012;
      L.scale.set(LYNX_SCALE * (1 + q), LYNX_SCALE * (1 - q + b), LYNX_SCALE * (1 + q));
      L.rotation.y += (0.1 - L.rotation.y) * Math.min(1, dt * 3);
      u.head.rotation.z = Math.sin(t * 1.4) * 0.08;
      const wave = Math.max(0, Math.sin(t * 0.55));
      u.armR.rotation.z = 0.5 + (wave > 0.55 ? 1.9 + Math.sin(t * 9) * 0.35 : 0);
      u.armL.rotation.z = -0.5;
    }
    for (const c of this.clouds) {
      c.position.x = c.userData.x + Math.sin(t * 0.06 + c.userData.i) * 0.9;
      c.position.y = c.userData.y + Math.sin(t * 0.5 + c.userData.i * 2) * 0.06;
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('pointermove', this._move);
    window.removeEventListener('pointerup', this._up);
    window.removeEventListener('pointercancel', this._up);
    this.watch.disconnect();
    this.renderer.dispose();
  }
}
