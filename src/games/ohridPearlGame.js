// Охрид: Рисче плови со дрвено кајче покрај брегот до Св. Јован Канео и собира бисери.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sound } from '../audio/soundEngine.js';
import {
  PAL, model, part, box, cyl, ball, rockGeo, kaneoParts, boatParts, buildLynx, cypressParts, roundTreeParts, houseParts, cloudMesh, softEnvironment, toyMaterial,
} from '../world/kit.js';

const HALF = 4.3; // half width of the sailing lane
const SKY_LOW = '#ffe9c9';

export function createOhridPearlGame(container, { onHUD, onFinish, ageGroup = '6-8' }) {
  const hard = ageGroup === '9-12';
  const LEN = hard ? 380 : 270;
  const HEARTS = hard ? 3 : 5;
  const SPEED = hard ? [8.6, 12.2] : [6.2, 8.2];
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const lite = Math.min(window.innerWidth, window.innerHeight) < 600;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  container.appendChild(renderer.domElement);
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.environment = softEnvironment(renderer);
  scene.environmentIntensity = 0.7;
  scene.fog = new THREE.Fog(SKY_LOW, 45, 125);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 260);

  const sun = new THREE.DirectionalLight('#ffe3b5', 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 14, top: 24, bottom: -16, near: 1, far: 70 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // --------------------------------------------------------------- lake
  const uni = { uTime: { value: 0 }, uFogC: { value: new THREE.Color(SKY_LOW) }, uBoat: { value: new THREE.Vector3() }, uSpeed: { value: 0 } };
  const waterGeo = new THREE.PlaneGeometry(240, 200, 120, 130);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
        float near = 1.0 - smoothstep(30.0, 80.0, distance(w.xz, cameraPosition.xz));
        vH = sin(w.x*0.55 + uTime*1.3)*0.06 + sin(w.z*0.42 - uTime*1.1 + w.x*0.2)*0.07; w.y += vH*near; vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uSpeed; uniform vec3 uFogC, uBoat; varying vec3 vW; varying float vH;
      vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
      float web(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8.0,b=8.0;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=0.5+0.45*sin(uTime*0.8+6.2831*h(i+g)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
        return b-a; }
      float shore(float z){ return -8.6 + sin(z*0.085)*1.3 + sin(z*0.21+1.0)*0.55; }
      void main(){
        float d = distance(vW, cameraPosition);
        float s = vW.x - shore(vW.z);
        vec3 deep = vec3(0.035,0.33,0.52), mid = vec3(0.07,0.55,0.66), shal = vec3(0.36,0.80,0.74);
        vec3 c = mix(shal, mid, smoothstep(0.0, 4.5, s));
        c = mix(c, deep, smoothstep(5.0, 24.0, s));
        c = mix(c, c*1.25 + 0.02, smoothstep(-0.05, 0.13, vH)*0.4);
        float fade = 1.0 - smoothstep(14.0, 60.0, d);
        float w1 = 1.0 - smoothstep(0.015, 0.10, web(vW.xz*0.95 + vec2(0.0, uTime*0.05)));
        float w2 = 1.0 - smoothstep(0.02, 0.16, web(vW.xz*0.45 + 7.0));
        c += (w1*0.12 + w2*0.05) * fade * vec3(0.75,1.0,0.95);
        float foam = smoothstep(0.55 + 0.25*sin(uTime*1.2 + vW.z*0.7), 0.0, abs(s - 0.25)) + smoothstep(0.13,0.0,abs(s-1.15-0.35*sin(uTime*0.9+vW.z*0.35)))*0.5;
        c = mix(c, vec3(1.0,0.99,0.94), clamp(foam,0.0,1.0)*0.9);
        // wake behind the boat
        vec2 q = vW.xz - uBoat.xz; float back = q.y;
        float arm = abs(abs(q.x) - 0.35 - back*0.24);
        float wake = smoothstep(0.30 + back*0.02, 0.0, arm) * smoothstep(-0.6, 0.6, back) * (1.0 - smoothstep(3.0, 13.0, back)) * uSpeed;
        float churn = smoothstep(0.5 + back*0.05, 0.0, abs(q.x)) * smoothstep(1.0,1.6,back) * (1.0-smoothstep(2.0,8.0,back)) * uSpeed;
        float br = 0.65 + 0.35*sin(back*5.0 - uTime*9.0 + q.x*4.0);
        c = mix(c, vec3(1.0), clamp(wake*0.75*br + churn*0.5*br, 0.0, 0.85));
        c *= 1.0 - 0.38*smoothstep(1.0, 0.35, length(q/vec2(0.95,1.65) - vec2(0.16,0.0)));
        // low sun glitter
        vec3 v = normalize(cameraPosition - vW);
        vec3 n = normalize(vec3(sin(vW.x*1.3+uTime*0.9)*0.05, 1.0, sin(vW.z*0.9-uTime)*0.05));
        float g = pow(max(dot(reflect(-normalize(vec3(0.42,0.36,-0.83)), n), v), 0.0), 26.0);
        float tw = 1.0 - smoothstep(0.02, 0.2, web(vW.xz*vec2(1.5,2.6) + vec2(uTime*0.25, 3.0)));
        c += vec3(1.0,0.86,0.6) * g * (0.16 + tw*0.8*(1.0 - smoothstep(25.0, 70.0, d)));
        float fr = pow(1.0 - max(v.y, 0.0), 4.0);
        c = mix(c, vec3(0.72,0.86,0.86), fr*0.5);
        c = mix(c, uFogC, smoothstep(48.0, 118.0, d));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(water);

  // --------------------------------------------------------------- shore on the left, all the way to Kaneo
  const shoreX = (z) => -8.6 + Math.sin(z * 0.085) * 1.3 + Math.sin(z * 0.21 + 1) * 0.55;
  const hill = (z, u) => { // u: distance inland
    const bump = Math.sin(z * 0.05) * 0.5 + Math.sin(z * 0.11 + 2) * 0.35 + 1.15;
    return -0.35 + 0.42 * Math.min(1, u / 0.8) + Math.pow(Math.max(0, u - 1) / 20, 1.2) * 7.5 * bump + Math.sin(u * 0.9 + z * 0.3) * 0.12 * Math.min(1, u / 3);
  };
  {
    const cols = [0, 0.4, 0.8, 1.6, 2.6, 4, 6, 8.5, 11.5, 15, 20, 27, 36], rows = Math.round((LEN + 190) / 1.7);
    const pos = [], col = [], idx = [];
    const c = new THREE.Color(), a = new THREE.Color(), b = new THREE.Color();
    for (let r = 0; r <= rows; r++) {
      const z = 45 - r * 1.7;
      cols.forEach((u, j) => {
        pos.push(shoreX(z) + 0.45 - u, hill(z, u), z);
        const n = Math.sin(z * 0.4 + u) * 0.5 + 0.5;
        if (u < 1.4) c.set('#f3dcA6'.toLowerCase());
        else { a.set(n > 0.5 ? '#a9c95a' : '#93bd52'); b.set('#5f9a52'); c.copy(a).lerp(b, THREE.MathUtils.smoothstep(u, 7, 24)); }
        col.push(c.r, c.g, c.b);
        if (r < rows && j < cols.length - 1) { const p = r * cols.length + j, q = p + cols.length; idx.push(p, q, p + 1, p + 1, q, q + 1); }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx.reverse());
    g.computeVertexNormals();
    if (g.attributes.normal.getY(20) < 0) { g.setIndex(idx.reverse()); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
    m.receiveShadow = true;
    scene.add(m);
  }
  let seed = Math.floor(Math.random() * 1e6);
  const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
  const dummy = new THREE.Object3D();
  function scatter(parts, n, place) {
    const m = new THREE.InstancedMesh(mergeGeometries(parts), toyMaterial(), n);
    for (let i = 0; i < n; i++) {
      const { z, u, s, ry = rnd() * 6.28 } = place(i);
      dummy.position.set(shoreX(z) + 0.45 - u, hill(z, u) - 0.05, z);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  }
  const zAny = () => 30 - rnd() * (LEN + 130);
  scatter(roundTreeParts(), lite ? 170 : 300, () => { const u = 2.2 + Math.pow(rnd(), 0.8) * 22; return { z: zAny(), u, s: 1.7 + rnd() * 1.5 }; });
  scatter(cypressParts(), lite ? 60 : 110, () => ({ z: zAny(), u: 2 + rnd() * 10, s: 1.5 + rnd() * 0.9 }));
  // white lakeside houses in little groups, denser close to the old town
  const groups = Array.from({ length: hard ? 15 : 11 }, (_, i, ) => -14 - (i / 11) ** 0.8 * (LEN - 10));
  [[PAL.white, PAL.roof], ['#fbe6c3', '#d9794c'], [PAL.white, PAL.roofDark]].forEach(([w, r]) =>
    scatter([...houseParts(w, r), part(box(0.7, 0.05, 0.58, 0.01), PAL.woodDark, [0, 0.4, 0])], 34, () => ({ z: groups[Math.floor(rnd() * groups.length)] + (rnd() - 0.5) * 15, u: 2.6 + rnd() * 9, s: 2.5 + rnd() * 0.9, ry: Math.PI / 2 + (rnd() - 0.5) * 0.5 })));
  {
    const reeds = [];
    for (let i = 0; i < 9; i++) { const x = Math.sin(i * 9.1) * 0.5, z = Math.cos(i * 5.7) * 0.5, h = 0.9 + Math.abs(Math.sin(i * 3)) * 0.6; reeds.push(part(cyl(0.02, 0.03, h, 5), '#86a94c', [x, h / 2, z], [Math.sin(i) * 0.12, 0, Math.cos(i) * 0.12]), part(cyl(0.05, 0.05, 0.22, 6), PAL.woodDark, [x, h, z])); }
    scatter(reeds, 60, () => ({ z: zAny(), u: -0.5 + rnd() * 0.5, s: 0.9 + rnd() * 0.6 }));
    const jetty = [part(box(2.6, 0.1, 0.9, 0.02), PAL.woodLight, [0, 0.55, 0])];
    for (const x of [-1.1, 0, 1.1]) for (const z of [-0.38, 0.38]) jetty.push(part(cyl(0.06, 0.07, 1.1, 7), PAL.woodDark, [x, 0.2, z]));
    scatter(jetty, 6, (i) => ({ z: -18 - i * (LEN / 6), u: -0.9, s: 1, ry: 0 }));
  }

  // --------------------------------------------------------------- Kaneo on its cliff
  const kaneo = new THREE.Group();
  {
    const cliff = [];
    [[0, 0.8, 0, 4.6, 1.0], [2.4, 0.2, 1.6, 2.7, 0.95], [-3.6, 1.4, -1.2, 4.9, 1.0], [1.2, 0.4, -3.4, 3.4, 0.9], [3.6, -0.6, -1.0, 2.0, 0.8], [0.9, -0.4, 3.9, 2.1, 0.8]].forEach(([x, y, z, r, q], i) => cliff.push(part(rockGeo(r, i * 2.7 + 1, q, 2), [PAL.rockLight, '#e3d2b2', PAL.rock][i % 3], [x, y, z], [0, i, 0])));
    cliff.push(part(rockGeo(4.1, 3, 0.3, 3), '#97bf58', [-0.7, 4.15, 0], [0, 0, 0], [1.12, 1, 0.95]), part(ball(3.6, 18), '#8ab753', [-4.6, 3.7, -1.2], [0, 0, 0], [1.2, 0.72, 1.3]));
    kaneo.add(model(cliff));
    const church = model(kaneoParts());
    church.scale.setScalar(2.5);
    church.position.set(-0.4, 5.1, 0);
    church.rotation.y = -0.45;
    kaneo.add(church);
    const cy = mergeGeometries(cypressParts());
    for (const [x, z, s] of [[-3.8, 1.9, 2.6], [-3.6, -2.5, 3.1], [-5.4, 0.2, 2.8], [2.6, -2.3, 2.1], [-6.6, 2.1, 2.4], [-2.4, -3.2, 2.3]]) { const m = new THREE.Mesh(cy, toyMaterial()); m.scale.setScalar(s); m.position.set(x, 4.7, z); m.castShadow = true; kaneo.add(m); }
    scene.add(kaneo);
  }

  // mountains across the lake and clouds travel with the boat, so they always stay far away
  const far = new THREE.Group();
  {
    const mt = (x, z, r, h, c) => { const g = rockGeo(r, x, h / r, 3); const m = new THREE.Mesh(part(g, c, [x, -2, z]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); far.add(m); };
    [[100, -112, 34, 20, '#c9d6cf'], [60, -122, 32, 24, '#c0d1cf'], [22, -126, 30, 17, '#cbd9d3'], [-18, -125, 34, 25, '#c2d2cd'], [-62, -118, 36, 30, '#bccdc4'], [84, -104, 24, 11, '#b3c9c6'], [40, -110, 25, 10, '#b7ccc8']].forEach((a) => mt(...a));
    [[-28, 27, -92, 6], [22, 33, -100, 7], [58, 25, -96, 6], [-64, 34, -98, 7]].forEach(([x, y, z, s], i) => { const c = cloudMesh(i * 1.7); c.material.fog = false; c.material.emissiveIntensity = 0.5; c.castShadow = false; c.position.set(x, y, z); c.scale.setScalar(s); far.add(c); });
    scene.add(far);
  }

  // --------------------------------------------------------------- the boat and its captain
  const boat = new THREE.Group();
  boat.add(model(boatParts(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide })));
  const lynx = buildLynx();
  lynx.scale.setScalar(1.12);
  lynx.position.set(0, 0.3, 0.1);
  boat.add(lynx);
  const flag = model([part(cyl(0.022, 0.022, 1.15, 6), PAL.woodDark, [0, 0.55, 0])]);
  flag.position.set(0.3, 0.5, 1.0);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38, 10, 4), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  cloth.position.set(0.32, 0.9, 0);
  cloth.castShadow = true;
  flag.add(cloth);
  boat.add(flag);
  const oar = (s) => {
    const p = new THREE.Group();
    p.position.set(s * 0.52, 0.62, 0.0);
    const o = model([part(cyl(0.028, 0.028, 1.5, 7), PAL.woodLight, [s * 0.45, 0, 0], [0, 0, Math.PI / 2]), part(box(0.42, 0.035, 0.17, 0.015), PAL.red, [s * 1.3, 0, 0])]);
    o.rotation.z = -s * 0.36;
    p.add(o);
    boat.add(p);
    return p;
  };
  const oars = [oar(-1), oar(1)];
  scene.add(boat);

  // --------------------------------------------------------------- pearls and rocks along the way
  const pearlGeo = new THREE.SphereGeometry(0.36, 24, 18);
  const pearlMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, emissive: '#e9e4ff', emissiveIntensity: 0.4 });
  const goldMat = new THREE.MeshPhysicalMaterial({ color: '#ffcf4a', roughness: 0.18, metalness: 0.25, clearcoat: 1, emissive: '#ff9f1c', emissiveIntensity: 0.4 });
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTexture(), transparent: true, depthWrite: false, fog: false });
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, depthWrite: false });
  const flat = new THREE.PlaneGeometry(1, 1);
  flat.rotateX(-Math.PI / 2);
  const rockModels = [0, 1, 2].map((i) => mergeGeometries([
    part(rockGeo(0.78, i * 4 + 2, 0.95, 1), PAL.rock, [0, 0.2, 0]),
    part(rockGeo(0.5, i * 4 + 5, 0.9, 1), PAL.rockLight, [0.55, 0.05, 0.25]),
    part(rockGeo(0.4, i * 4 + 7, 0.8, 1), PAL.rockDark, [-0.5, 0.02, 0.32]),
    part(ball(0.4, 10), '#8fb851', [-0.03, 0.8, -0.05], [0, 0, 0], [1.1, 0.34, 1]),
  ]));
  const logGeo = mergeGeometries([part(cyl(0.24, 0.27, 2.1, 12), PAL.trunk, [0, 0.1, 0], [0, 0, Math.PI / 2]), part(cyl(0.2, 0.2, 0.02, 12), '#e9c48c', [1.06, 0.1, 0], [0, 0, Math.PI / 2]), part(cyl(0.05, 0.07, 0.4, 6), PAL.trunk, [0.3, 0.38, 0], [0, 0, -0.4]), part(ball(0.12, 8), PAL.leaf, [0.4, 0.58, 0])]);
  const items = [];
  let totalPearls = 0;
  function add(type, x, z, extra = {}) {
    const g = new THREE.Group();
    g.position.set(THREE.MathUtils.clamp(x, -HALF, HALF), 0, -z);
    if (type === 'pearl' || type === 'gold') {
      const p = new THREE.Mesh(pearlGeo, type === 'gold' ? goldMat : pearlMat);
      p.castShadow = true;
      if (type === 'gold') p.scale.setScalar(1.4);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.setScalar(type === 'gold' ? 2.7 : 1.7);
      p.position.y = halo.position.y = 0.75;
      halo.position.z = -0.45;
      p.receiveShadow = false;
      const r = new THREE.Mesh(flat, ringMat);
      r.scale.setScalar(1.3);
      r.position.y = 0.12;
      g.add(p, halo, r);
      g.userData.p = p;
      g.userData.halo = halo;
      totalPearls += type === 'gold' ? 3 : 1;
    } else {
      const m = new THREE.Mesh(type === 'log' ? logGeo : rockModels[items.length % 3], toyMaterial());
      m.castShadow = true;
      m.receiveShadow = true;
      m.rotation.y = type === 'log' ? 0.15 : rnd() * 6.28;
      const r = new THREE.Mesh(flat, ringMat);
      r.position.y = 0.13;
      r.scale.setScalar(type === 'log' ? 3.0 : 2.9);
      g.add(m, r);
      g.userData.ring = r;
    }
    Object.assign(g.userData, { type, phase: rnd() * 6, x0: g.position.x }, extra);
    scene.add(g);
    items.push(g);
  }
  // Every stretch is a small, readable pattern; later stretches add tighter gaps
  {
    let z = 24, k = 0, last = '';
    while (z < LEN - 26) {
      const p = z / LEN;
      const pool = p < 0.22 ? ['line', 'arc'] : p < 0.55 ? ['arc', 'gate', 'line', 'slalom'] : ['gate', 'slalom', 'treasure', 'arc', 'drift'];
      const kinds = pool.filter((t) => t !== last);
      const t = kinds[Math.floor(rnd() * kinds.length)];
      last = t;
      const side = k++ % 2 ? 1 : -1;
      const gap = hard ? 2.5 : 3.1;
      if (t === 'line') { const x = (rnd() - 0.5) * 6; for (let i = 0; i < 4; i++) add('pearl', x, z + i * 2.6); if (p > 0.1) add('rock', x + (x > 0 ? -3.4 : 3.4), z + 5); z += 17; }
      if (t === 'arc') { for (let i = 0; i < 6; i++) add('pearl', side * (Math.cos((i / 5) * Math.PI) * 3.2), z + i * 2.7); z += 23; }
      if (t === 'gate') { const x = (rnd() - 0.5) * 3.6; add('rock', x - gap * 0.85, z + 3); add('rock', x + gap * 0.85, z + 3); for (let i = 0; i < 3; i++) add('pearl', x, z + i * 3); if (hard) add('rock', x > 0 ? x - gap * 1.9 : x + gap * 1.9, z + 3); z += 18; }
      if (t === 'slalom') { for (let i = 0; i < 3; i++) { const q = i % 2 ? side : -side; add('rock', q * 1.5, z + i * 8); add('pearl', -q * 1.7, z + i * 8); add('pearl', -q * 1.1, z + i * 8 + 3); } z += 29; }
      if (t === 'treasure') { add('rock', side * 3.9, z + 1); add('gold', side * 2.0, z + 3.5); add('rock', side * 0.0, z + 5.5); add('pearl', -side * 2.6, z + 4); z += 17; }
      if (t === 'drift') { add('log', -side * 2, z + 5, { drift: hard ? 1.5 : 0.8 }); add('pearl', side * 3, z + 2); add('pearl', side * 3, z + 5); add('pearl', side * 2.4, z + 8); z += 19; }
      z += hard ? 1 : 4;
    }
  }

  // --------------------------------------------------------------- little effects
  const bursts = [];
  const dropGeo = new THREE.SphereGeometry(0.09, 8, 6);
  function burst(x, y, z, colors, n = 12, power = 1) {
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(dropGeo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true }));
      const a = (i / n) * 6.28 + rnd();
      m.position.set(x, y, z);
      m.userData = { v: new THREE.Vector3(Math.cos(a) * 2.2 * power, (2.4 + rnd() * 2.4) * power, Math.sin(a) * 2.2 * power - speed * 0.5), life: 0.9 };
      scene.add(m);
      bursts.push(m);
    }
  }
  const fish = model([part(ball(0.2, 12), '#cfdde6', [0, 0, 0], [0, 0, 0], [0.55, 0.8, 1.9]), part(new THREE.ConeGeometry(0.17, 0.26, 4), '#9fb8c6', [0, 0, 0.44], [-Math.PI / 2, 0, 0], [0.35, 1, 1]), part(ball(0.035, 6), PAL.dark, [0.09, 0.05, -0.22]), part(ball(0.035, 6), PAL.dark, [-0.09, 0.05, -0.22])]);
  fish.visible = false;
  scene.add(fish);
  let fishT = 2.5, fishX = 0, fishZ = 0;

  // --------------------------------------------------------------- game state
  let mode = 'wait'; // wait -> sail -> arrive -> done
  let dist = 0, speed = 0, x = 0, targetX = 0, vx = 0;
  let pearls = 0, hearts = HEARTS, safe = 0, combo = 0, shake = 0, cheer = 0, modeT = 0, t = 0;
  const keys = { l: false, r: false };

  function hud(status, important = false) {
    const p = Math.min(100, Math.round((dist / LEN) * 100));
    onHUD({
      score: `[pearl] ${pearls}`,
      goal: { label: '', hearts: { current: hearts, max: HEARTS } },
      time: `[track:${p}] Канео`,
      status, important,
    });
  }
  function finish(won) {
    if (mode === 'done') return;
    mode = 'done';
    const share = pearls / totalPearls;
    const stars = !won ? 0 : share >= 0.75 ? 3 : share >= 0.45 ? 2 : 1;
    if (won) sound.playSuccess(); else sound.playError();
    onFinish({
      won, stars, score: pearls * 100,
      summary: won ? `Стигна до Канео со ${pearls} бисери!` : `Собра ${pearls} бисери! Рисче го поправа кајчето и пловите пак.`,
    });
  }

  const onKey = (down) => (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a' || k === 'ф') { keys.l = down; e.preventDefault(); }
    if (k === 'arrowright' || k === 'd' || k === 'д') { keys.r = down; e.preventDefault(); }
  };
  const kd = onKey(true), ku = onKey(false);
  const onPointer = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    targetX = THREE.MathUtils.clamp(nx * (r.width < r.height ? 5.2 : 7.5), -HALF, HALF);
  };
  function resize() {
    const w = container.clientWidth || 800, h = container.clientHeight || 600;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 66 : camera.aspect < 1.3 ? 56 : 46;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  renderer.domElement.addEventListener('pointermove', onPointer);
  renderer.domElement.addEventListener('pointerdown', onPointer);
  resize();

  const camPos = new THREE.Vector3(6.5, 2.6, 5.5), camLook = new THREE.Vector3(-1.5, 1.2, -4);
  camera.position.copy(camPos);
  const clock = new THREE.Clock();
  let raf = 0, hudTick = 0;

  function step(dt) {
    t += dt;
    modeT += dt;
    if (mode === 'sail') {
      const p = dist / LEN;
      speed += (THREE.MathUtils.lerp(SPEED[0], SPEED[1], p) * (safe > 0.9 ? 0.55 : 1) - speed) * Math.min(1, dt * 1.8);
      if (keys.l) targetX = Math.max(-HALF, targetX - 9.5 * dt);
      if (keys.r) targetX = Math.min(HALF, targetX + 9.5 * dt);
      if (dist >= LEN) { mode = 'arrive'; modeT = 0; hud('Стигнавме! Ова е Свети Јован Канео!', true); sound.playPerfect(); }
    } else if (mode === 'arrive') {
      speed += (0 - speed) * Math.min(1, dt * 1.1);
      targetX = 0.5;
      cheer = 1;
      if (Math.floor(modeT * 3) !== Math.floor((modeT - dt) * 3)) burst(x + (rnd() - 0.5) * 7, 1.5 + rnd() * 3, boat.position.z - 3 - rnd() * 4, ['#ffffff', '#ffcf4a', '#ff8f7a'], 10, 0.8);
      if (modeT > 4) finish(true);
    } else if (mode === 'wait') speed += (1.2 - speed) * Math.min(1, dt);
    else speed *= 1 - Math.min(1, dt * 1.5);

    dist += speed * dt * (mode === 'wait' ? 0 : 1);
    const px = x;
    x += (targetX - x) * (1 - Math.exp(-6.5 * dt));
    vx += ((x - px) / Math.max(dt, 1e-3) - vx) * Math.min(1, dt * 10);
    const bz = -dist;
    const wave = Math.sin(t * 1.9) * 0.05 + Math.sin(t * 1.3 + 1) * 0.04;
    boat.position.set(x, 0.0 + wave, bz);
    boat.rotation.set(Math.sin(t * 1.7) * 0.03 - 0.02, -vx * 0.045, -vx * 0.035 + Math.sin(t * 1.5) * 0.025);
    boat.visible = safe <= 0 || Math.floor(t * 12) % 3 !== 0;
    safe = Math.max(0, safe - dt);
    cheer = Math.max(0, cheer - dt * 1.4);
    shake = Math.max(0, shake - dt * 2.2);

    // captain and oars
    const row = t * (2.2 + speed * 0.22);
    oars.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.y = Math.sin(row) * 0.5 * s; o.rotation.z = Math.cos(row) * 0.16 * s; });
    const L = lynx.userData;
    lynx.rotation.y = mode === 'wait' ? 0.75 : mode === 'arrive' ? Math.PI * 0.45 : Math.PI - vx * 0.09;
    lynx.position.y = 0.3 + Math.abs(Math.sin(t * 9)) * 0.14 * cheer;
    const up = 0.5 + cheer * 2.1;
    L.armL.rotation.z = -up - (cheer ? Math.sin(t * 16) * 0.2 : Math.sin(row) * 0.15);
    L.armR.rotation.z = (mode === 'wait' ? 2.4 + Math.sin(t * 8) * 0.35 : up) + (cheer ? Math.sin(t * 16) * 0.2 : 0);
    L.head.rotation.z = -vx * 0.03 + Math.sin(t * 1.6) * 0.05;
    const cp = cloth.geometry.attributes.position;
    for (let i = 0; i < cp.count; i++) { const u = cp.getX(i) + 0.31; cp.setZ(i, Math.sin(u * 9 - t * 8) * 0.07 * u * 1.6); }
    cp.needsUpdate = true;
    flag.rotation.y = -Math.PI / 2 + 0.45 - vx * 0.05;

    // pearls, rocks, logs
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i], u = it.userData;
      const dz = it.position.z - bz;
      it.visible = dz > -75 && dz < 9;
      if (!it.visible) continue;
      if (u.p) {
        const y = 0.75 + Math.sin(t * 2.6 + u.phase) * 0.12;
        u.p.position.y = u.halo.position.y = y;
        u.p.rotation.y = t;
      } else {
        const s = (u.type === 'log' ? 3 : 2.9) * (1 + Math.sin(t * 2.2 + u.phase) * 0.06);
        u.ring.scale.set(s, 1, u.type === 'log' ? s * 0.55 : s);
        if (u.drift) { it.position.x = u.x0 * Math.cos(t * u.drift * 0.6 + u.phase); it.rotation.z = Math.sin(t * 2) * 0.05; }
      }
      if (mode !== 'sail') continue;
      const dx = Math.abs(it.position.x - x);
      if (u.p && dx < (hard ? 1.0 : 1.25) && Math.abs(dz) < 1.35) {
        const n = u.type === 'gold' ? 3 : 1;
        pearls += n;
        combo += 1;
        cheer = n > 1 ? 1 : Math.max(cheer, 0.35);
        sound.playCombo(combo % 7);
        if (n > 1) sound.playPerfect();
        burst(it.position.x, 0.8, it.position.z, n > 1 ? ['#ffcf4a', '#ffffff'] : ['#ffffff', '#ffe1d2', '#bff0ee'], n > 1 ? 20 : 10);
        scene.remove(it);
        items.splice(i, 1);
        hud(n > 1 ? 'Златен бисер! Вреди три!' : undefined, n > 1);
      } else if (!u.p && safe <= 0 && dx < (u.type === 'log' ? 1.3 : 0.98) && Math.abs(dz) < 1.25) {
        hearts -= 1;
        safe = hard ? 1.6 : 2.1;
        combo = 0;
        shake = 1;
        sound.playGentleOops();
        sound.playSplash?.();
        burst(x, 0.4, bz - 1, ['#ffffff', '#d3f3f5'], 16, 1.1);
        hud(hearts > 0 ? 'Опа! Внимавај каде има пена.' : 'Кајчето мора на поправка!', true);
        if (hearts <= 0) finish(false);
      }
    }

    // a plašica jumps now and then
    fishT -= dt;
    if (fishT < 0) { fishT = 3.4 + rnd() * 3; fishX = (rnd() > 0.5 ? 1 : -1) * (5 + rnd() * 2); fishZ = bz - 12 - rnd() * 8; }
    const fp = fishT > 2.4 ? 1 : 0;
    const ft = THREE.MathUtils.clamp((3.4 - fishT) / 1.0, 0, 1);
    fish.visible = Boolean(fp) && ft > 0 && ft < 1;
    fish.position.set(fishX, Math.sin(ft * Math.PI) * 1.5 - 0.2, fishZ - ft * 2);
    fish.rotation.x = Math.cos(ft * Math.PI) * 0.9;

    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i], u = b.userData;
      u.v.y -= 9 * dt;
      b.position.addScaledVector(u.v, dt);
      u.life -= dt * 1.3;
      b.material.opacity = Math.max(0, u.life);
      if (u.life <= 0) { scene.remove(b); b.material.dispose(); bursts.splice(i, 1); }
    }

    // Kaneo comes closer during the whole trip
    const p = THREE.MathUtils.clamp(dist / LEN, 0, 1.02);
    kaneo.position.set(-8.6 - 0.6 * (1 - p), -0.2, bz - THREE.MathUtils.lerp(66, 15, Math.pow(p, 1.25)));
    far.position.set(x * 0.4, 0, bz);
    water.position.set(0, 0, Math.round((bz - 70) / 1.538) * 1.538);
    uni.uTime.value = t;
    uni.uBoat.value.set(x, 0, bz);
    uni.uSpeed.value = Math.min(1, speed / 6);
    sun.position.set(x + 15, 15, bz - 11);
    sun.target.position.set(x, 0, bz - 4);

    // camera
    const tall = camera.aspect < 0.8;
    const wantP = new THREE.Vector3(), wantL = new THREE.Vector3();
    if (mode === 'wait') {
      const a = calm ? 0.5 : 0.55 + Math.sin(t * 0.18) * 0.16;
      wantP.set(Math.sin(a) * (tall ? 8 : 7), 2.7, bz + Math.cos(a) * (tall ? 8.5 : 6.6));
      wantL.set(-1.2, 1.6, bz - 4);
    } else if (mode === 'arrive' || (mode === 'done' && dist >= LEN)) {
      wantP.set(x + 5.4, 2.7, bz + 6.8);
      wantL.set(x - 3.6, 3.7, bz - 8);
    } else {
      wantP.set(x * 0.62, tall ? 5.6 : 4.0, bz + (tall ? 8.4 : 7.1));
      wantL.set(x * 0.5 - 0.5, tall ? 0.6 : 1.15, bz - 8);
    }
    const k = 1 - Math.exp(-(mode === 'sail' ? 5 : 1.7) * dt);
    camPos.z += -speed * dt * (mode === 'wait' ? 0 : 1);
    camLook.z += -speed * dt * (mode === 'wait' ? 0 : 1);
    camPos.lerp(wantP, k);
    camLook.lerp(wantL, k);
    camera.position.copy(camPos);
    if (!calm) camera.position.y += Math.sin(t * 40) * 0.09 * shake + Math.sin(t * 1.4) * 0.04;
    camera.lookAt(camLook);

    hudTick -= dt;
    if (mode === 'sail' && hudTick < 0) { hudTick = 0.3; hud(dist < 26 ? 'Влечи лево-десно и собирај бисери!' : dist > LEN * 0.8 ? 'Уште малку, Канео е пред нас!' : 'Плови кон црквата Канео!'); }
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    step(Math.min(0.05, clock.getDelta()));
    renderer.render(scene, camera);
  }
  loop();
  if (import.meta.env.DEV) window.__ohrid = { items, state: () => ({ mode, dist, LEN, x, pearls, hearts, totalPearls }), steer: (v) => { targetX = THREE.MathUtils.clamp(v, -HALF, HALF); }, step };

  return {
    /** The scene is already alive behind the start card; this starts the trip. */
    begin() { mode = 'sail'; modeT = 0; targetX = 0; clock.getDelta(); hud('Влечи лево-десно и собирај бисери!'); },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      scene.traverse((o) => { o.geometry?.dispose?.(); });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const skyTexture = () => canvasTexture(16, 512, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#69bde8'); g.addColorStop(0.17, '#a6dbee'); g.addColorStop(0.34, SKY_LOW); g.addColorStop(1, SKY_LOW);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
});
const haloTexture = () => canvasTexture(128, 128, (x) => {
  const g = x.createRadialGradient(64, 64, 14, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,250,235,.75)'); g.addColorStop(0.4, 'rgba(255,240,215,.28)'); g.addColorStop(1, 'rgba(255,240,215,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
});
const ringTexture = () => canvasTexture(128, 128, (x) => {
  x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 7;
  x.setLineDash([34, 9, 18, 7]);
  x.beginPath(); x.arc(64, 64, 47, 0, 6.3); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 4;
  x.beginPath(); x.arc(64, 64, 57, 0, 6.3); x.stroke();
});
const flagTexture = () => canvasTexture(256, 128, (x, w, h) => {
  x.fillStyle = '#d82126'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#f8e92e';
  const cx = w / 2, cy = h / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, R = 170, s = 0.085;
    x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - s) * R, cy + Math.sin(a - s) * R); x.lineTo(cx + Math.cos(a + s) * R, cy + Math.sin(a + s) * R); x.fill();
  }
  x.fillStyle = '#d82126'; x.beginPath(); x.arc(cx, cy, 22, 0, 7); x.fill();
  x.fillStyle = '#f8e92e'; x.beginPath(); x.arc(cx, cy, 18, 0, 7); x.fill();
});
