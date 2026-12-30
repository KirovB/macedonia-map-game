// The lake, sky, shore and the three real places. All of it stands still; only the boat moves.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAL, model, part, box, cyl, cone, ball, gable, archPanel, rockGeo, kaneoParts, cypressParts, roundTreeParts, houseParts, cloudMesh, toyMaterial, boatParts } from '../../world/kit.js';

// morning at the Bay of Bones, bright day at the old town, sunset at Kaneo
const mood = (m) => ({ ...m, ...Object.fromEntries(['top', 'mid', 'low', 'sun', 'tint', 'hill'].map((k) => [k, new THREE.Color(m[k])])), dir: new THREE.Vector3(...m.dir) });
const DAY = [
  { top: '#58b5ea', mid: '#b7e6f3', low: '#fff0cf', sun: '#ffeccb', power: 3.0, dir: [-13, 15, -9], tint: '#ffffff', hill: '#d6edf0' },
  { top: '#2b98de', mid: '#83d0f2', low: '#dff5f4', sun: '#fff5de', power: 3.4, dir: [-9, 19, -4], tint: '#eafcff', hill: '#c0e2f0' },
  { top: '#6a78c9', mid: '#ff9f86', low: '#ffd796', sun: '#ffb469', power: 3.5, dir: [-17, 10, -9], tint: '#ffd9c8', hill: '#cfa0bd' },
].map(mood);
const NIGHT = mood({ top: '#111f55', mid: '#2c4c94', low: '#7a83bd', sun: '#b9ccff', power: 1.9, dir: [-15, 13, -10], tint: '#7f92d8', hill: '#5a6ba6' });

export function createWorld(scene, { stations, length, lite, night }) {
  const MOODS = night ? [DAY[0], DAY[1], NIGHT] : DAY;
  const [zb, zt, zk] = stations.map((s) => -(s.d + 13));
  const bell = (z, c, w) => Math.exp(-(((z - c) / w) ** 2));
  // the shore is on the right, like on the real way from the Bay of Bones north to Ohrid
  const shoreX = (z) => 9 + Math.sin(z * 0.085) * 1.2 + Math.sin(z * 0.21 + 1) * 0.5 + 12 * bell(z, zb, 17) + 2.5 * bell(z, zk, 14);
  const hill = (z, u) => {
    const bump = Math.sin(z * 0.05) * 0.5 + Math.sin(z * 0.11 + 2) * 0.35 + 1.15;
    const town = 10 * bell(z, zt, 21) * THREE.MathUtils.smoothstep(u, 2, 21);
    return -0.35 + 0.42 * Math.min(1, u / 0.8) + Math.pow(Math.max(0, u - 1) / 20, 1.2) * 7.5 * bump * (1 - 0.75 * bell(z, zt, 24)) + town + Math.sin(u * 0.9 + z * 0.3) * 0.12 * Math.min(1, u / 3);
  };
  const at = (z, u, dy = 0) => [shoreX(z) - 0.45 + u, hill(z, u) + dy, z];

  // ------------------------------------------------------------- sky
  const skyU = { uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uStars: { value: 0 }, uT: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uTop, uMid, uLow, uSun, uSunC; uniform float uStars, uT; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = d.y;
        vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.17, h)); c = mix(c, uTop, smoothstep(0.12, 0.55, h));
        float a = max(dot(d, normalize(uSun)), 0.0);
        c += uSunC * (pow(a, 14.0) * 0.22 + smoothstep(0.9955, 0.9968, a) * 0.8);
        if (uStars > 0.0) { vec2 p = vec2(atan(d.x, -d.z) * 26.0, h * 34.0), i = floor(p); float r = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5);
          float s = smoothstep(0.13 * r, 0.0, length(fract(p) - 0.3 - 0.4 * fract(r * 57.0))) * step(0.55, r); c += s * uStars * smoothstep(0.05, 0.25, h) * (0.75 + 0.25 * sin(uT * 2.0 + r * 60.0)); }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -1;
  scene.add(sky);
  scene.fog = new THREE.Fog('#ffffff', 62, 150);

  const sun = new THREE.DirectionalLight('#ffffff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1536 : 2048);
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 30, bottom: -14, near: 1, far: 80 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  // ------------------------------------------------------------- lake
  const uni = { uTime: { value: 0 }, uFogC: { value: new THREE.Color() }, uTint: { value: new THREE.Color() }, uSunD: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uBoat: { value: new THREE.Vector3() }, uSpeed: { value: 0 }, uPlace: { value: new THREE.Vector2(zb, zk) } };
  const geo = new THREE.PlaneGeometry(260, 210, 120, 130);
  geo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0);
        float near = 1.0 - smoothstep(30.0, 80.0, distance(w.xz, cameraPosition.xz));
        vH = sin(w.x*0.55 + uTime*1.3)*0.06 + sin(w.z*0.42 - uTime*1.1 + w.x*0.2)*0.08; w.y += vH*near; vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime, uSpeed; uniform vec3 uFogC, uTint, uBoat, uSunD, uSunC; uniform vec2 uPlace; varying vec3 vW; varying float vH;
      vec2 h(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
      float web(vec2 p){ vec2 i=floor(p), f=fract(p); float a=8.0,b=8.0;
        for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=0.5+0.45*sin(uTime*0.8+6.2831*h(mod(i+g, 97.0))); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
        return b-a; }
      float bell(float z, float c, float w){ float q=(z-c)/w; return exp(-q*q); }
      float shore(float z){ return 9.0 + sin(z*0.085)*1.2 + sin(z*0.21+1.0)*0.5 + 12.0*bell(z,uPlace.x,17.0) + 2.5*bell(z,uPlace.y,14.0); }
      void main(){
        float d = distance(vW, cameraPosition);
        float s = shore(vW.z) - vW.x;
        vec3 deep = vec3(0.02,0.30,0.55), mid = vec3(0.04,0.55,0.70), shal = vec3(0.34,0.83,0.76);
        vec3 c = mix(shal, mid, smoothstep(0.0, 5.0, s));
        c = mix(c, deep, smoothstep(6.0, 26.0, s)) * uTint;
        c = mix(c, c*1.28 + 0.02, smoothstep(-0.05, 0.14, vH)*0.45);
        float fade = 1.0 - smoothstep(14.0, 60.0, d);
        float w1 = 1.0 - smoothstep(0.015, 0.10, web(vW.xz*0.95 + vec2(0.0, uTime*0.05)));
        float w2 = smoothstep(0.7, 1.0, sin(vW.z*0.5 + sin(vW.x*0.35)*1.5 - uTime*0.6));
        c += (w1*0.075 + w2*0.05) * fade * vec3(0.75,1.0,0.95);
        float foam = smoothstep(0.55 + 0.25*sin(uTime*1.2 + vW.z*0.7), 0.0, abs(s - 0.25)) + smoothstep(0.13,0.0,abs(s-1.15-0.35*sin(uTime*0.9+vW.z*0.35)))*0.5;
        c = mix(c, vec3(1.0,0.99,0.94), clamp(foam,0.0,1.0)*0.9);
        float low = 1.0 - smoothstep(0.1, 1.0, uBoat.y);
        vec2 q = vW.xz - uBoat.xz; float back = q.y;
        float arm = abs(abs(q.x) - 0.35 - back*0.24);
        float wake = smoothstep(0.34 + back*0.03, 0.0, arm) * smoothstep(-0.6, 0.6, back) * (1.0 - smoothstep(3.0, 15.0, back)) * uSpeed * low;
        float churn = smoothstep(0.6 + back*0.06, 0.0, abs(q.x)) * smoothstep(1.0,1.6,back) * (1.0-smoothstep(2.0,10.0,back)) * uSpeed * low;
        float br = 0.65 + 0.35*sin(back*5.0 - uTime*9.0 + q.x*4.0);
        c = mix(c, vec3(1.0), clamp(wake*0.8*br + churn*0.55*br, 0.0, 0.9));
        c *= 1.0 - (0.4 - 0.12*min(uBoat.y, 2.0))*smoothstep(1.0, 0.35, length(q/vec2(0.95,1.65)));
        vec3 v = normalize(cameraPosition - vW);
        vec3 n = normalize(vec3(sin(vW.x*1.3+uTime*0.9)*0.05, 1.0, sin(vW.z*0.9-uTime)*0.05));
        float g = pow(max(dot(reflect(-normalize(uSunD), n), v), 0.0), 22.0);
        float tw = 1.0 - smoothstep(0.02, 0.2, web(vW.xz*vec2(1.5,2.6) + vec2(uTime*0.25, 3.0)));
        c += uSunC * g * (0.16 + tw*0.4*(1.0 - smoothstep(25.0, 70.0, d)));
        float fr = pow(1.0 - max(v.y, 0.0), 4.0);
        c = mix(c, uFogC*0.92, fr*0.5);
        c = mix(c, uFogC, smoothstep(60.0, 140.0, d));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  water.frustumCulled = false;
  scene.add(water);

  // ------------------------------------------------------------- land, in pieces so that only the near part is drawn
  const Z0 = 45, Z1 = -(length + 190), PIECE = 90, STEP = 1.8;
  const cols = [0, 0.4, 0.8, 1.6, 2.6, 4, 6, 8.5, 11.5, 15, 20, 27, 38];
  const landMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  for (let zs = Z0; zs > Z1; zs -= PIECE) {
    const rows = PIECE / STEP, pos = [], col = [], nor = [], idx = [];
    const c = new THREE.Color(), a = new THREE.Color(), b = new THREE.Color('#5f9a52'), n = new THREE.Vector3();
    for (let r = 0; r <= rows; r++) {
      const z = zs - r * STEP;
      cols.forEach((u, j) => {
        pos.push(...at(z, u));
        const e = 0.3;
        n.set(-(hill(z, u + e) - hill(z, u)) / e, 1, -(hill(z + e, u) - hill(z, u)) / e).normalize();
        nor.push(n.x, n.y, n.z);
        if (u < 1.4) c.set('#f3dca6');
        else { a.set(Math.sin(z * 0.4 + u) > 0 ? '#a9c95a' : '#93bd52'); c.copy(a).lerp(b, THREE.MathUtils.smoothstep(u, 7, 24)); }
        col.push(c.r, c.g, c.b);
        if (r < rows && j < cols.length - 1) { const p = r * cols.length + j, q = p + cols.length; idx.push(p, p + 1, q, p + 1, q + 1, q); }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, landMat);
    m.receiveShadow = true;
    scene.add(m);
  }

  const rnd = Math.random, dummy = new THREE.Object3D();
  function scatter(parts, perPiece, place) {
    const g = mergeGeometries(parts);
    for (let zs = Z0; zs > Z1; zs -= PIECE) {
      const spots = [];
      for (let i = 0; i < perPiece; i++) { const p = place(zs - rnd() * PIECE); if (p) spots.push(p); }
      if (!spots.length) continue;
      const m = new THREE.InstancedMesh(g, toyMaterial(), spots.length);
      spots.forEach(({ z, u, s, ry = rnd() * 6.28 }, i) => { dummy.position.set(...at(z, u, -0.05)); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      m.castShadow = m.receiveShadow = true;
      m.computeBoundingSphere();
      scene.add(m);
    }
  }
  const near = (z, c, w) => Math.abs(z - c) < w;
  const free = (z, u) => !(near(z, zt, 25) && u < 26) && !(near(z, zk, 9) && u < 9);
  scatter(roundTreeParts(), lite ? 42 : 72, (z) => { const u = 2.4 + Math.pow(rnd(), 0.8) * 24; return free(z, u) && { z, u, s: 1.7 + rnd() * 1.6 }; });
  scatter(cypressParts(), lite ? 14 : 24, (z) => { const u = 2 + rnd() * 11; return free(z, u) && { z, u, s: 1.6 + rnd() * 1 }; });
  scatter(houseParts(PAL.white, PAL.roof), 5, (z) => !near(z, zb, 30) && free(z, 6) && { z, u: 2.8 + rnd() * 8, s: 2.6 + rnd() * 0.8, ry: -Math.PI / 2 + (rnd() - 0.5) * 0.5 });
  const flowers = [];
  for (let i = 0; i < 9; i++) { const x = Math.sin(i * 7.3) * 0.6, z = Math.cos(i * 4.1) * 0.6; flowers.push(part(cyl(0.012, 0.015, 0.26, 4), '#6da345', [x, 0.13, z]), part(ball(0.075, 7), ['#ff7d6b', '#ffd34e', '#ffffff', '#d48be0'][i % 4], [x, 0.28, z])); }
  scatter(flowers, 26, (z) => ({ z, u: 1.7 + rnd() * 3, s: 1 + rnd() * 0.6 }));
  const reeds = [];
  for (let i = 0; i < 9; i++) { const x = Math.sin(i * 9.1) * 0.5, z = Math.cos(i * 5.7) * 0.5, h = 0.9 + Math.abs(Math.sin(i * 3)) * 0.6; reeds.push(part(cyl(0.02, 0.03, h, 5), '#86a94c', [x, h / 2, z], [Math.sin(i) * 0.12, 0, Math.cos(i) * 0.12]), part(cyl(0.05, 0.05, 0.22, 6), PAL.woodDark, [x, h, z])); }
  scatter(reeds, 15, (z) => !near(z, zt, 25) && { z, u: -0.5 + rnd() * 0.5, s: 0.9 + rnd() * 0.6 });

  // ------------------------------------------------------------- 1. Bay of Bones: a village on wooden posts
  {
    const v = [], X = 11.5;
    const post = (x, z, h = 1.9) => v.push(part(cyl(0.09, 0.11, h, 7), PAL.woodDark, [x, h / 2 - 0.7, z]));
    v.push(part(box(12, 0.18, 15, 0.04), PAL.woodLight, [0, 1.2, 0]));
    for (let i = 0; i < 24; i++) v.push(part(box(12.05, 0.03, 0.05, 0.01), PAL.wood, [0, 1.3, -7.2 + i * 0.63]));
    for (let x = -5.7; x <= 5.8; x += 1.63) for (const z of [-7.2, -4.3, -1.4, 1.5, 4.4, 7.2]) post(x, z);
    const thatch = (g, p, r) => v.push(part(g, PAL.thatch, p, r));
    const hut = (x, z, ry, w = 2.6, l = 3.2) => {
      const h = [part(box(w, 1.5, l, 0.05), '#c99a62', [0, 0.75, 0])];
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) h.push(part(cyl(0.05, 0.05, 1.5, 5), PAL.wood, [-w / 2 + (i * w) / 8, 0.75, s * (l / 2 + 0.02)]), part(cyl(0.05, 0.05, 1.5, 5), PAL.wood, [s * (w / 2 + 0.02), 0.75, -l / 2 + (i * l) / 8]));
      h.push(part(gable(w, 1.75, l, 0.4), PAL.thatch, [0, 1.42, 0]), part(gable(w * 0.8, 1.3, l, 0.5), '#e6c27a', [0, 2.02, 0]), part(cyl(0.1, 0.1, l + 1.2, 8), PAL.woodDark, [0, 3.28, 0], [Math.PI / 2, 0, 0]), part(archPanel(0.8, 1.25, 0.05), PAL.window, [0, 0, l / 2 + 0.05]));
      const g = mergeGeometries(h); g.rotateY(ry); g.translate(x, 1.3, z); v.push(g);
    };
    const round = (x, z) => { v.push(part(cyl(1.35, 1.35, 1.5, 18), '#c99a62', [x, 2.05, z])); for (let i = 0; i < 18; i++) v.push(part(cyl(0.05, 0.05, 1.5, 5), PAL.wood, [x + Math.cos(i * 0.349) * 1.37, 2.05, z + Math.sin(i * 0.349) * 1.37])); thatch(cone(1.95, 1.9, 18), [x, 3.72, z]); v.push(part(cone(1.35, 1.35, 18), '#e6c27a', [x, 4.12, z]), part(archPanel(0.75, 1.2, 0.05), PAL.window, [x - 0.6, 1.3, z + 1.25], [0, -0.45, 0])); };
    hut(-3.7, 4.6, 0.2); round(-3.9, 0.4); hut(-3.4, -4.5, -0.25); hut(0.3, 2.6, -0.5); round(0.6, -2.2); hut(3.8, 4.8, 0.9); hut(4.1, 0.6, 0.1); hut(3.5, -4.8, 0.5);
    // bridge to the shore, ladder, drying fish, smoke hole fire
    v.push(part(box(9, 0.14, 1.3, 0.03), PAL.wood, [9.5, 1.2, 1.5]));
    for (let x = 6.6; x < 13; x += 1.6) { post(x, 1); post(x, 2.1); }
    for (const z of [6.4, 7]) v.push(part(cyl(0.05, 0.05, 2.1, 6), PAL.wood, [-6.1, 0.4, z], [0, 0, -0.2]));
    for (let i = 0; i < 5; i++) v.push(part(cyl(0.035, 0.035, 0.6, 6), PAL.wood, [-6.25 + i * 0.075, -0.2 + i * 0.36, 6.7], [Math.PI / 2, 0, 0]));
    for (const z of [-1.5, 2.2]) v.push(part(cyl(0.05, 0.05, 1.5, 6), PAL.woodDark, [-5.7, 2, z]));
    v.push(part(cyl(0.025, 0.025, 3.8, 5), PAL.woodDark, [-5.7, 2.7, 0.35], [Math.PI / 2, 0, 0]));
    for (let i = 0; i < 7; i++) v.push(part(ball(0.13, 9), i % 2 ? '#bccbd3' : '#d8e3e8', [-5.7, 2.4, -1.1 + i * 0.48], [0, 0, 0], [0.4, 1.9, 0.8]));
    const m = model(v);
    m.position.set(X, 0, zb);
    scene.add(m);
    const canoe = model(boatParts());
    canoe.position.set(X - 7.2, 0, zb + 3); canoe.rotation.y = 0.2;
    canoe.scale.setScalar(0.7);
    scene.add(canoe);
  }

  // ------------------------------------------------------------- 2. Ohrid old town under Samuel's fortress
  {
    // typical Ohrid house: every floor is a little wider than the one below, white walls, dark beams, many windows
    const oldHouse = (roof, floors, long) => {
      const a = [part(box(1.5, 0.9, 1.5, 0.03), '#e9d9bd', [0, 0.45, 0])];
      [[1.62, 1.35], [1.8, 2.25]].slice(0, floors).forEach(([w, y]) => {
        a.push(part(box(w, 0.88, w, 0.03), PAL.white, [0, y, 0]), part(box(w + 0.07, 0.09, w + 0.07, 0.02), PAL.woodDark, [0, y - 0.45, 0]));
        for (const x of [-0.6, 0, 0.6]) { a.push(part(box(0.3, 0.5, 0.05, 0.01), PAL.woodDark, [x, y, w / 2]), part(box(0.2, 0.4, 0.06, 0.01), '#8fc4d6', [x, y, w / 2 + 0.01])); a.push(part(box(0.05, 0.5, 0.3, 0.01), PAL.woodDark, [-w / 2, y, x]), part(box(0.06, 0.4, 0.2, 0.01), '#8fc4d6', [-w / 2 - 0.01, y, x])); }
      });
      a.push(part(new THREE.ConeGeometry(floors > 1 ? 1.5 : 1.38, 0.62, 4).rotateY(Math.PI / 4), roof, [0, 1.8 + (floors - 1) * 0.9 + 0.3, 0]), part(box(0.24, 0.6, 0.24, 0.02), PAL.white, [0.4, 1.8 + (floors - 1) * 0.9 + 0.45, 0.2]), part(archPanel(0.42, 0.72, 0.04), PAL.wood, [0.2, 0, 0.74]), part(archPanel(0.42, 0.72, 0.04), PAL.wood, [-0.77, 0, 0], [0, -Math.PI / 2, 0]));
      const g = mergeGeometries(a);
      g.scale(1, 1, long);
      return g;
    };
    const kinds = [[PAL.roof, 2, 1.25], ['#d9794c', 1, 1.6], [PAL.roofDark, 2, 1]].map((k) => oldHouse(...k));
    const spots = [[], [], []];
    let k = 0;
    for (let r = 0; r < 6; r++) for (let i = 0; i < 8 - Math.floor(r / 2); i++) { const z = zt + 18 - i * 4.8 - (r % 2) * 2.3 + (rnd() - 0.5) * 0.9, u = 2.6 + r * 2.8 + rnd() * 0.5; spots[k++ % 3].push([z, u, 0.92 + rnd() * 0.25, (rnd() - 0.5) * 0.35]); }
    kinds.forEach((g, i) => { const m = new THREE.InstancedMesh(g, toyMaterial(), spots[i].length); spots[i].forEach(([z, u, s, ry], j) => { dummy.position.set(...at(z, u, -0.35)); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(j, dummy.matrix); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); });
    const tree = new THREE.InstancedMesh(mergeGeometries(cypressParts()), toyMaterial(), 34);
    for (let i = 0; i < 34; i++) { dummy.position.set(...at(zt + 19 - (i % 9) * 4.8 + (rnd() - 0.5), 4.2 + Math.floor(i / 9) * 4.2 + rnd(), -0.1)); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1.7 + rnd() * 0.9); dummy.updateMatrix(); tree.setMatrixAt(i, dummy.matrix); }
    tree.castShadow = true;
    tree.computeBoundingSphere();
    scene.add(tree);
    // fortress
    const f = [];
    const tower = (x, z, h, r = 1.25) => { f.push(part(cyl(r, r * 1.08, h, 14), PAL.stone, [x, h / 2, z]), part(cyl(r * 1.12, r * 1.05, 0.4, 14), PAL.stoneDark, [x, h, z])); for (let i = 0; i < 8; i++) f.push(part(box(0.42, 0.5, 0.42, 0.04), PAL.stone, [x + Math.cos(i * 0.785) * r * 0.98, h + 0.42, z + Math.sin(i * 0.785) * r * 0.98], [0, -i * 0.785, 0])); f.push(part(box(0.1, 0.6, 0.3, 0.02), PAL.window, [x - r * 1.01, h * 0.62, z])); };
    const wall = (z0, z1, x) => { const l = Math.abs(z1 - z0); f.push(part(box(0.9, 3, l, 0.05), '#e0c597', [x, 1.5, (z0 + z1) / 2])); for (let z = Math.min(z0, z1) + 0.4; z < Math.max(z0, z1); z += 0.95) f.push(part(box(0.9, 0.5, 0.5, 0.04), PAL.stone, [x, 3.2, z])); };
    wall(-11, -2, 0); wall(2, 11, 0); tower(-0.2, -2, 5); tower(-0.2, 2, 5); tower(0, -11.5, 4.2); tower(0, 11.5, 4.2);
    f.push(part(box(1, 3.4, 3, 0.05), PAL.stone, [0.2, 1.7, 0]), part(archPanel(1.5, 2.4, 0.1), PAL.window, [-0.32, 0, 0], [0, -Math.PI / 2, 0]), part(cyl(0.05, 0.05, 3, 6), PAL.woodDark, [-0.2, 7, 2]));
    const fort = model(f);
    fort.position.set(...at(zt, 20.5, -0.6));
    scene.add(fort);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide }));
    flag.position.copy(fort.position).add(new THREE.Vector3(-1.3, 7.8, 2));
    scene.add(flag);
    // harbour wall with little boats
    const quay = [part(box(1.6, 0.9, 44, 0.05), PAL.stoneDark, [0, 0.1, 0]), part(box(1.7, 0.12, 44.1, 0.03), PAL.stone, [0, 0.58, 0])];
    for (let i = 0; i < 9; i++) quay.push(part(cyl(0.05, 0.07, 1.5, 6), PAL.dark, [-0.5, 1.3, -20 + i * 5]), part(ball(0.17, 9), '#ffe49a', [-0.5, 2.1, -20 + i * 5]));
    const q = model(quay);
    q.position.set(9.9, 0, zt);
    scene.add(q);
    const bg = mergeGeometries(boatParts());
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(bg, toyMaterial()); b.position.set(7.9 + (i % 2) * 0.3, 0, zt + 17 - i * 6.5); b.rotation.y = (i % 2 ? 0.25 : -0.2); b.scale.setScalar(0.85); b.castShadow = true; scene.add(b); }
  }

  // ------------------------------------------------------------- 3. Kaneo on its cliff, at one fixed place
  {
    const g = new THREE.Group(), cliff = [];
    [[0, 0.8, 0, 4.6, 1.0], [-2.4, 0.2, 1.6, 2.7, 0.95], [3.6, 1.4, -1.2, 4.9, 1.0], [-1.2, 0.4, -3.4, 3.4, 0.9], [-3.6, -0.6, -1.0, 2.0, 0.8], [-0.9, -0.4, 3.9, 2.1, 0.8]].forEach(([x, y, z, r, q], i) => cliff.push(part(rockGeo(r, i * 2.7 + 1, q, 2), [PAL.rockLight, '#e3d2b2', PAL.rock][i % 3], [x, y, z], [0, i, 0])));
    cliff.push(part(rockGeo(4.1, 3, 0.3, 3), '#97bf58', [0.7, 4.15, 0], [0, 0, 0], [1.12, 1, 0.95]), part(ball(3.6, 18), '#8ab753', [4.6, 3.7, -1.2], [0, 0, 0], [1.2, 0.72, 1.3]));
    g.add(model(cliff));
    const church = model(kaneoParts());
    church.scale.setScalar(2.7);
    church.position.set(0.2, 5.1, 0);
    church.rotation.y = 0.35;
    g.add(church);
    const cy = mergeGeometries(cypressParts());
    for (const [x, z, s] of [[4.1, 1.9, 2.6], [3.6, -2.7, 3.1], [5.4, 0.2, 2.8], [-2.8, -2.3, 2.0], [6.6, 2.1, 2.4], [2.4, -3.4, 2.3]]) { const m = new THREE.Mesh(cy, toyMaterial()); m.scale.setScalar(s); m.position.set(x, 4.7, z); m.castShadow = true; g.add(m); }
    g.position.set(11.2, -0.2, zk);
    g.scale.setScalar(1.12);
    if (night) { const l = new THREE.PointLight('#ffc777', 260, 34, 1.8); l.position.set(-5, 8.5, 6.5); g.add(l); }
    scene.add(g);
  }

  // ------------------------------------------------------------- far mountains, clouds, gulls
  const far = new THREE.Group(), hillMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  [[-100, -122, 34, 24, '#f4f6f4'], [-60, -132, 32, 30, '#ecf2f2'], [-22, -136, 30, 20, '#f8f8f4'], [18, -135, 34, 28, '#eef2ee'], [62, -128, 36, 34, '#e6ece6'], [-84, -114, 24, 13, '#dce6e4'], [-40, -120, 25, 12, '#e0e8e6'], [96, -120, 34, 30, '#e2eae2']].forEach(([x, z, r, h, c]) => {
    const g = part(rockGeo(r, x, h / r, 3), c, [x, -2, z]), p = g.attributes.position, q = g.attributes.color, k = new THREE.Color(), base = new THREE.Color(c);
    for (let i = 0; i < p.count; i++) { // light at the foot, snow on the highest tops
      const f = (p.getY(i) + 2) / h;
      k.copy(base).multiplyScalar(0.8 + 0.22 * THREE.MathUtils.smoothstep(1 - f, 0.2, 1));
      if (h > 25 && f > 0.76 + Math.sin(p.getX(i) * 0.7) * 0.05) k.set('#ffffff').multiplyScalar(1.12);
      q.setXYZ(i, k.r, k.g, k.b);
    }
    far.add(new THREE.Mesh(g, hillMat));
  });
  [[28, 30, -100, 6], [-22, 36, -110, 7], [-60, 27, -104, 6], [66, 38, -106, 7]].forEach(([x, y, z, s], i) => { const c = cloudMesh(i * 1.7); c.material.fog = false; c.material.emissive.set(night ? '#c9d4ff' : '#ffffff'); c.material.emissiveIntensity = night ? 0.35 : 0.72; c.castShadow = false; c.position.set(x, y, z); c.scale.setScalar(s); far.add(c); });
  scene.add(far);
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0.95, 0.06, 0.12], 3));
  wing.setIndex([0, 1, 2]);
  wing.computeVertexNormals();
  const wm = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const gulls = Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.Group(), l = new THREE.Mesh(wing, wm), r = new THREE.Mesh(wing, wm);
    l.scale.x = -1;
    g.add(l, r, new THREE.Mesh(part(ball(0.13, 8), '#ffffff', [0, 0, 0], [0, 0, 0], [0.8, 0.8, 2.3]), wm));
    g.userData = { l, r, i };
    scene.add(g);
    return g;
  });

  const col = (k, a, b, t, out) => out.copy(MOODS[a][k]).lerp(MOODS[b][k], t);
  const dir = new THREE.Vector3(), low = new THREE.Color();
  return {
    stationView: { bay: new THREE.Vector4(9.5, 1.2, zb, -1.6), town: new THREE.Vector4(14, 4.6, zt, 3.6), kaneo: new THREE.Vector4(9.8, 4.6, zk, 3.4) },
    update(t, x, y, bz, speed, dist) {
      // the light changes just after each stop
      const leg = stations.reduce((n, s) => n + THREE.MathUtils.smoothstep(dist, s.d + 5, s.d + 95), 0);
      const a = Math.min(2, Math.floor(leg)), b = Math.min(2, a + 1), f = Math.min(leg, 2) - a;
      col('top', a, b, f, skyU.uTop.value); col('mid', a, b, f, skyU.uMid.value); col('low', a, b, f, low); skyU.uLow.value.copy(low);
      col('sun', a, b, f, sun.color); skyU.uSunC.value.copy(sun.color); uni.uSunC.value.copy(sun.color);
      col('tint', a, b, f, uni.uTint.value); col('hill', a, b, f, hillMat.color);
      dir.copy(MOODS[a].dir).lerp(MOODS[b].dir, f);
      sun.intensity = THREE.MathUtils.lerp(MOODS[a].power, MOODS[b].power, f);
      const dark = night ? clamp01(leg - 1) : 0;
      skyU.uStars.value = dark; skyU.uT.value = t; scene.environmentIntensity = 0.7 - 0.3 * dark;
      scene.fog.color.copy(hillMat.color).multiplyScalar(0.94); uni.uFogC.value.copy(low); skyU.uSun.value.copy(dir).setZ(dir.z * 2.2); uni.uSunD.value.copy(skyU.uSun.value);
      sun.position.set(dir.x * 1.5 + 5, dir.y * 1.5, bz - 8 + dir.z * 1.5);
      sun.target.position.set(5, 0, bz - 8);
      sky.position.set(x, 0, bz);
      far.position.set(x * 0.4, 0, bz);
      water.position.set(0, 0, Math.round((bz - 72) / 1.6154) * 1.6154);
      uni.uTime.value = t; uni.uBoat.value.set(x, y, bz); uni.uSpeed.value = Math.min(1, speed / 7);
      gulls.forEach((g) => { const { l, r, i } = g.userData, p = t * (0.24 + i * 0.03) + i * 2.1; g.position.set(-4 + Math.sin(p) * 13 + i, 7.5 + i * 0.7 + Math.sin(t * 0.7 + i), bz - 24 - i * 5 + Math.cos(p) * 9); g.rotation.y = p + (Math.PI / 2); const w = Math.sin(t * 7 + i * 2) * 0.5; r.rotation.z = w; l.rotation.z = -w; });
    },
  };
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export const flagTexture = () => canvasTexture(256, 128, (x, w, h) => {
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
