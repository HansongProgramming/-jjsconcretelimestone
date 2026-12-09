// The example Hills backyard, built in five stages under one real day's sky.
// Light: Poly Haven (CC0) HDRIs for image-based light, backdrops pre-graded with the same ACES
// curve, and a directional sun aligned with each HDRI's measured sun. Surfaces: scanned PBR.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GroundedSkybox } from 'three/addons/objects/GroundedSkybox.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import SHOTS from './shots.json';

const A = `${import.meta.env.BASE_URL}assets/`;
const SKIES = ['sunrise', 'morning', 'sunset', 'night'];
// where each sky's sun (or after-glow) sits, as atan2(z, x) in world degrees
const SUN_AZ = { sunrise: -98, morning: 36, sunset: -78, night: -96 };
// sun colours set by eye: the sampled discs clip and run green-yellow at the warm ends
const SUN_COL = { sunrise: '#ffbe86', morning: '#fff3e4', sunset: '#ff7c38', night: '#9db6ff' };
const SUN_I = { sunrise: 4.6, morning: 2.2, sunset: 4.2, night: 0.16 };
const SUN_MIN_Y = { sunrise: 0.085, morning: 0.2, sunset: 0.08, night: 0.32 };
const ENV_I = { sunrise: 0.42, morning: 0.42, sunset: 0.36, night: 0.85 };

const YARD = { x0: -7, x1: 7, z0: -9.8, z1: -0.2 };
const COURSE = 0.35, BLOCK_L = 0.7, BLOCK_T = 0.35, JOINT = 0.008;
const WALL = { z: -10, courses: 3, t: BLOCK_T };
WALL.h = WALL.courses * COURSE; // 1.05
const CAP_H = 0.07;
const WALL_TOP = WALL.h + CAP_H; // 1.12
const PLINTH_TOP = COURSE + 0.06; // one course + a thin cap
const GLOW = new THREE.Color('#7FF5D2');

// camera shots, one per story panel (p = 0..5), authored in the camera director (?director in dev)
// and saved to ./shots.json: position, look-at point, field of view and depth of field.
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);
const seg = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function valueNoise2(seedFn) {
  const N = 64, g = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = seedFn();
  const at = (x, y) => g[((y % N + N) % N) * N + ((x % N + N) % N)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), xf), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), xf), yf);
  };
}

export function createYard(canvas, opts = {}) {
  const mobile = opts.mobile ?? matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const fixedStage = opts.stage;
  const reduced = opts.reducedMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 900);
  scene.fog = new THREE.Fog(0x8a8170, 45, 330); // distance haze, coloured from each sky's horizon
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const load = { done: 0, total: 0 };
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_, done, total) => { load.done = done; load.total = total; };
  const texLoader = new THREE.TextureLoader(manager);
  const hdrLoader = new HDRLoader(manager);
  const gltf = new GLTFLoader(manager);
  gltf.setMeshoptDecoder(MeshoptDecoder);
  const pmrem = new THREE.PMREMGenerator(renderer);

  let meta = null;
  const sky = {};
  const state = { p: fixedStage ?? 0, target: fixedStage ?? 0, dirty: true, pointer: new THREE.Vector2(), pointerS: new THREE.Vector2() };
  const r = rng(7);
  const n1 = valueNoise2(r), n2 = valueNoise2(r), n3 = valueNoise2(r);
  const macro = (x, z) => 0.86 + 0.2 * n3(x * 0.32 + 40, z * 0.32 + 40) + 0.06 * n2(x * 1.3, z * 1.3);

  // ---------- helpers
  function tex(name, repeat = 1, srgb = false) {
    const t = texLoader.load(A + 'tex/' + name);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = maxAniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function pbr(name, repeat = 1, extra = {}) {
    const arm = tex(`${name}_arm.webp`, repeat);
    return new THREE.MeshStandardMaterial({
      map: tex(`${name}_diff.webp`, repeat, true),
      normalMap: tex(`${name}_nor.webp`, repeat),
      aoMap: arm, roughnessMap: arm, metalnessMap: arm,
      metalness: 1, roughness: 1, ...extra,
    });
  }
  // planar ground in metres with per-vertex macro tint (breaks texture repetition)
  function groundPlane(w, d, sx, sz, uvSize, heightFn, cx = 0, cz = 0) {
    const g = new THREE.PlaneGeometry(w, d, sx, sz);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + cx, z = pos.getZ(i) + cz;
      const [h, tint = 1] = heightFn ? heightFn(x, z) : [0, 1];
      pos.setY(i, h);
      uv.setXY(i, x / uvSize, z / uvSize);
      const m = macro(x, z) * tint;
      col[i * 3] = m; col[i * 3 + 1] = m; col[i * 3 + 2] = m * 0.985;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // uv1 spans the plane once: fade masks read it, the tiled surface maps read uv
    const uv1 = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { uv1[i * 2] = (pos.getX(i)) / w + 0.5; uv1[i * 2 + 1] = 0.5 - pos.getZ(i) / d; }
    g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    g.computeVertexNormals();
    return g;
  }
  function boxUV(w, h, d, size) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      let u, v;
      if (ny > 0.5) { u = x; v = z; } else if (nx > 0.5) { u = z; v = y; } else { u = x; v = y; }
      uv.setXY(i, u / size, v / size);
    }
    return g;
  }
  // ---------- post: depth of field, only when a shot asks for it (or the director is open)
  const invAcesU = { value: 0 }, exposureU = { value: 1 };
  let composer = null, bokeh = null;
  function ensureComposer() {
    if (composer) return;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0, maxblur: 0.01 });
    composer.addPass(bokeh);
    composer.addPass(new OutputPass());
    composer.setPixelRatio(renderer.getPixelRatio());
    const sz = renderer.getSize(new THREE.Vector2());
    composer.setSize(sz.x, sz.y);
  }

  // ---------- sky layers
  const skyA = new GroundedSkybox(new THREE.Texture(), 2.2, 160, mobile ? 64 : 128);
  const skyB = new GroundedSkybox(new THREE.Texture(), 2.2, 159, mobile ? 64 : 128);
  for (const s of [skyA, skyB]) {
    s.position.y = 2.2 - 0.01;
    s.material.toneMapped = false; // backdrops are pre-graded with the same ACES curve
    s.material.fog = false;
    s.material.depthWrite = false;
    s.renderOrder = -10;
    scene.add(s);
  }
  skyB.material.transparent = true;
  skyB.renderOrder = -9;
  // the photo's own ground (blurred, low-res, projected) is never shown: below the horizon it gives way to haze
  for (const s of [skyA, skyB]) {
    s.userData.haze = { value: new THREE.Color() };
    s.material.onBeforeCompile = (sh) => {
      sh.uniforms.uHaze = s.userData.haze;
      sh.uniforms.uInvAces = invAcesU;
      sh.uniforms.uExposure = exposureU;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vDirY;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDirY = normalize(position).y;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vDirY;\nuniform vec3 uHaze;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uHaze, smoothstep(0.006, -0.035, vDirY));')
        // under post-processing the output pass applies ACES to everything: pre-invert the already-graded backdrop
        .replace('#include <common>', `#include <common>
uniform float uInvAces;
uniform float uExposure;
vec3 invAces(vec3 y) {
  const mat3 IN = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
  const mat3 OUT = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
  vec3 v = clamp(inverse(OUT) * clamp(y, 0.0, 1.0), 0.0, 0.995);
  vec3 A = 0.983729 * v - 1.0, B = 0.4329510 * v - 0.0245786, C = 0.238081 * v + 0.000090537;
  vec3 x = (-B - sqrt(max(B * B - 4.0 * A * C, 0.0))) / (2.0 * A);
  return max(inverse(IN) * x, 0.0) * 0.6 / uExposure;
}`)
        .replace('#include <opaque_fragment>', 'if (uInvAces > 0.5) outgoingLight = invAces(outgoingLight);\n#include <opaque_fragment>');
    };
  }

  async function loadSky(id) {
    if (sky[id]?.ready) return sky[id];
    if (sky[id]?.promise) return sky[id].promise;
    const entry = (sky[id] = {});
    entry.promise = (async () => {
      const [hdr, bg] = await Promise.all([
        hdrLoader.loadAsync(`${A}sky/${id}_1k.hdr`),
        texLoader.loadAsync(`${A}sky/${id}_${mobile ? 2048 : 4096}.jpg`),
      ]);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      entry.env = pmrem.fromEquirectangular(hdr).texture;
      hdr.dispose();
      bg.colorSpace = THREE.SRGBColorSpace;
      bg.anisotropy = maxAniso;
      entry.bg = bg;
      const m = meta[id];
      const d = new THREE.Vector3(...m.sunDir);
      entry.theta = Math.atan2(d.z, d.x) - THREE.MathUtils.degToRad(SUN_AZ[id]);
      entry.sunDir = d.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), entry.theta);
      entry.sunDir.y = Math.max(entry.sunDir.y, SUN_MIN_Y[id]);
      entry.sunDir.normalize();
      entry.sunColor = new THREE.Color(SUN_COL[id]);
      entry.exposure = m.exposure;
      entry.fog = fogFromHorizon(m.horizon, m.exposure);
      entry.haze = new THREE.Color().setRGB(...m.horizon, THREE.SRGBColorSpace);
      entry.ready = true;
      state.dirty = true;
      return entry;
    })();
    return entry.promise;
  }

  // the haze colour that, once lit and tone-mapped, lands on the backdrop's own horizon colour
  function fogFromHorizon(h, exposure) {
    const a = 0.0245786, b = 0.000090537, c = 0.983729, d = 0.432951, e = 0.238081;
    const out = h.map((v) => {
      const y = Math.min(0.97, v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
      const A = y * c - 1, B = y * d - a, C = y * e + b; // (yc-1)x^2 + (yd-a)x + (ye+b) = 0
      const x = (-B - Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A);
      return Math.max(0, (x * 0.6) / exposure);
    });
    return new THREE.Color(out[0], out[1], out[2]);
  }

  // ---------- lights
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.target.position.set(0, 0, -5);
  scene.add(sun, sun.target);
  const porch = new THREE.SpotLight(0xffc48a, 0, 16, 0.9, 0.7, 1.6);
  porch.position.set(-0.5, 2.7, 2.2);
  porch.target.position.set(-0.5, 0, -3.5);
  scene.add(porch, porch.target);

  // ---------- the land: dry grass beyond, rising Hills ground behind the block
  const grassMat = pbr('grass', 1, { vertexColors: true });
  grassMat.color.set('#d9cfb8');
  // the land runs on to the horizon in long, low rises, so the backdrop only ever supplies sky and far ranges
  const groundH = (x, z) => {
    const dist = Math.hypot(x, z + 5);
    const k = smooth(clamp01((dist - 38) / 140));
    return k * (7 * n1(x * 0.011 + 7, z * 0.011 + 7) + 2.2 * n2(x * 0.034 + 3, z * 0.034 + 3) - 3.2) - 0.006;
  };
  const outer = new THREE.Mesh(groundPlane(760, 760, mobile ? 110 : 170, mobile ? 110 : 170, 3.2, (x, z) => [groundH(x, z), 1], 0, -5), grassMat);
  outer.position.set(0, 0, -5);
  outer.receiveShadow = true;
  scene.add(outer);

  // the natural slope behind the yard; the dig cuts its face back to the wall line
  const CUT0 = -8.6, CUT1 = WALL.z - BLOCK_T / 2 - 0.02; // final face sits just behind the wall's back face: the wall holds the bank
  function slopeFront(x, cut) { return cut + 0.45 * (n1(x * 0.35 + 9, 2) - 0.5) * clamp01((cut - CUT1) / 0.6); }
  function bankHeight(x, z, cut) {
    const f = slopeFront(x, cut);
    const front = smooth(clamp01((f - z) / lerp(0.2, 2.2, clamp01((cut - CUT1) / 1.6))));
    const rise = 1.0 + 0.022 * Math.max(0, -10 - z) + 0.1 * n1(x * 0.22 + 3, z * 0.22 + 3);
    const side = smooth(clamp01((16 - Math.abs(x)) / 7)) * smooth(clamp01((z + 30.5) / 7)); // eases back to grade before the slope's far edge
    return WALL.h * front * rise * side + 0.05 * n2(x * 1.1, z * 1.1) * side;
  }
  // explicit rows: dense through the cut (so the face stays where the maths puts it), coarse up the rise
  const bankZ = [];
  for (let z = -9.0; z > -9.9; z -= 0.3) bankZ.push(z);
  for (let z = -9.9; z > -11.0; z -= 0.035) bankZ.push(z);
  for (let z = -11.0; z >= -31; z -= mobile ? 0.4 : 0.26) bankZ.push(z);
  const bankCols = mobile ? 110 : 150, BW = 36;
  const bankGeo = new THREE.BufferGeometry();
  {
    const nx = bankCols + 1, nz = bankZ.length;
    const pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), uv1 = new Float32Array(nx * nz * 2), col = new Float32Array(nx * nz * 3);
    const idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = -BW / 2 + (BW * i) / bankCols, z = bankZ[j];
      pos[k * 3] = x; pos[k * 3 + 2] = z;
      uv1[k * 2] = i / bankCols; uv1[k * 2 + 1] = j / (nz - 1);
      const m = macro(x, z); col[k * 3] = m; col[k * 3 + 1] = m; col[k * 3 + 2] = m * 0.985;
      if (i < bankCols && j < nz - 1) { const a = k, b = k + 1, c = k + nx, d = k + nx + 1; idx.push(a, c, b, b, c, d); }
    }
    bankGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    bankGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    bankGeo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    bankGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    bankGeo.setIndex(idx);
  }
  const bankBase = bankGeo.attributes.position.array.slice();
  const bankMat = pbr('sand', 1, { vertexColors: true });
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.position.set(0, 0, 0);
  bank.receiveShadow = true;
  bank.castShadow = true;
  scene.add(bank);
  function updateBank(cut) {
    const pos = bankGeo.attributes.position, uv = bankGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = bankBase[i * 3], z = bankBase[i * 3 + 2];
      const y = bankHeight(x, z, cut);
      pos.setY(i, y);
      uv.setXY(i, x / 3.2, (z - y) / 3.2); // the cut face takes its texture from height, so it never streaks
    }
    pos.needsUpdate = true;
    bankGeo.computeVertexNormals();
  }
  let lastCut = null;

  // ---------- compacted roadbase, revealed as the loose sand is cut away
  const baseMat = pbr('base', 1, { vertexColors: true });
  baseMat.color.set('#eee3cf');
  const base = new THREE.Mesh(groundPlane(14.8, 10.6, 74, 53, 2.6, (x, z) => [0.002 * Math.sin(x * 6.3) * Math.sin(z * 0.9), 0.95 + 0.05 * Math.sin(z * 4.2)], 0, -4.95), baseMat);
  base.position.set(0, 0, -4.95);
  base.receiveShadow = true;
  scene.add(base);

  // ---------- loose sand: a flat-graded block with bobcat tracks that is cut away in the dig
  const tracks = [
    new THREE.CatmullRomCurve3([[-7.5, 0, -1.6], [-3, 0, -2.3], [1.5, 0, -4.4], [5.2, 0, -7.2], [8.5, 0, -8.2]].map((v) => new THREE.Vector3(...v))),
    new THREE.CatmullRomCurve3([[-6.8, 0, -8.8], [-3.6, 0, -6.8], [0.2, 0, -6.4], [3.2, 0, -3.3], [4.8, 0, 1.6]].map((v) => new THREE.Vector3(...v))),
  ].map((c) => c.getSpacedPoints(90));
  function trackDepth(x, z) {
    let d = 0;
    for (const pts of tracks) {
      let best = 1e9;
      for (let i = 0; i < pts.length; i++) {
        const dx = x - pts[i].x, dz = z - pts[i].z, dd = dx * dx + dz * dz;
        if (dd < best) best = dd;
      }
      const dist = Math.sqrt(best);
      if (dist > 1.1) continue;
      const k = Math.abs(dist - 0.58);
      if (k < 0.16) d = Math.max(d, Math.cos((k / 0.16) * Math.PI / 2) ** 2);
    }
    return d;
  }
  const SW = 17.5, SD = 12.6;
  const sandGeo = groundPlane(SW, SD, mobile ? 175 : 250, mobile ? 126 : 180, 3.0, (x, z) => {
    let h = 0.06 + 0.045 * n1(x * 0.45 + 20, z * 0.45 + 20) + 0.012 * n2(x * 2.6, z * 2.6);
    const t = trackDepth(x, z);
    h -= 0.028 * t;
    const d = Math.hypot(x - 3.9, z + 2.6) / 1.1; // a low spoil heap by the spade
    if (d < 1.8) h += 0.16 * Math.exp(-d * d * 1.8);
    const ex = Math.min(SW / 2 - Math.abs(x), 1.4) / 1.4, ez = Math.min(SD / 2 - Math.abs(z + 5), 1.4) / 1.4;
    const e = smooth(clamp01(Math.min(ex, ez)));
    return [h * e - 0.03 * (1 - e), 1 - 0.1 * t];
  }, 0, -5);
  const sandMat = pbr('sand', 1, { vertexColors: true });
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.position.z = -5;
  sand.receiveShadow = true;
  sand.castShadow = !mobile;
  scene.add(sand);

  // ---------- limestone: sawn blocks laid one by one (back wall: 3 courses; side plinths: 1)
  const blockMat = pbr('block', 1);
  blockMat.normalScale.set(1.5, 1.5);
  blockMat.onBeforeCompile = (sh) => {
    // every block samples a different patch of the stone scan
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 jj = vec2(fract(float(gl_InstanceID) * 0.6180339), fract(float(gl_InstanceID) * 0.3819660));
        #ifdef USE_MAP
          vMapUv += jj;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv += jj;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv += jj;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv += jj;
        #endif
        #ifdef USE_METALNESSMAP
          vMetalnessMapUv += jj;
        #endif
      #endif`);
  };
  const blockGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.02);
  {
    const uv = blockGeo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.25);
  }
  const blocks = [];
  const br = rng(31);
  function layRun(axis, fixed, from, to, y0, courses, len, h, depth, orderBase) {
    for (let c = 0; c < courses; c++) {
      let a = from - (c % 2 ? len / 2 : 0);
      while (a < to - 0.01) {
        const s = Math.max(a, from), e = Math.min(a + len, to);
        const L = e - s - JOINT;
        if (L > 0.12) {
          const mid = (s + e) / 2, y = y0 + c * h + h / 2;
          const dd = depth - br() * 0.008;
          blocks.push({
            pos: axis === 'x' ? new THREE.Vector3(mid, y, fixed) : new THREE.Vector3(fixed, y, mid),
            size: axis === 'x' ? new THREE.Vector3(L, h - JOINT, dd) : new THREE.Vector3(dd, h - JOINT, L),
            order: orderBase + c * 100 + (mid - from) / len,
            tint: 0.88 + br() * 0.16,
          });
        }
        a += len;
      }
    }
  }
  layRun('x', WALL.z, YARD.x0 - BLOCK_T / 2, YARD.x1 + BLOCK_T / 2, 0, WALL.courses, BLOCK_L, COURSE, BLOCK_T, 0);
  layRun('x', WALL.z + 0.02, YARD.x0 - BLOCK_T / 2 - 0.02, YARD.x1 + BLOCK_T / 2 + 0.02, WALL.h, 1, BLOCK_L, CAP_H, BLOCK_T + 0.08, 300);
  for (const sx of [YARD.x0, YARD.x1]) {
    layRun('z', sx, WALL.z + BLOCK_T / 2, YARD.z1 + 0.2, 0, 1, BLOCK_L, COURSE, BLOCK_T, 400);
    layRun('z', sx, WALL.z + BLOCK_T / 2, YARD.z1 + 0.2, COURSE, 1, BLOCK_L, 0.06, BLOCK_T + 0.06, 500);
  }
  blocks.sort((a, b) => a.order - b.order);
  const blockMesh = new THREE.InstancedMesh(blockGeo, blockMat, blocks.length);
  blockMesh.castShadow = true; blockMesh.receiveShadow = true;
  blocks.forEach((b, i) => blockMesh.setColorAt(i, new THREE.Color(b.tint * 0.98, b.tint * 0.89, b.tint * 0.7)));
  scene.add(blockMesh);
  // mortar bed behind the joints
  const mortarMat = new THREE.MeshStandardMaterial({ color: '#b8a985', roughness: 0.95 });
  const mortar = new THREE.Group();
  const mBack = new THREE.Mesh(new THREE.BoxGeometry(YARD.x1 - YARD.x0 + BLOCK_T - 0.02, 1, BLOCK_T - 0.03), mortarMat);
  mBack.position.set(0, 0.5, WALL.z);
  mortar.add(mBack);
  for (const sx of [YARD.x0, YARD.x1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_T - 0.03, 1, YARD.z1 - WALL.z), mortarMat);
    m.position.set(sx, 0.5, (WALL.z + YARD.z1) / 2 + 0.1);
    m.userData.max = PLINTH_TOP - 0.01;
    mortar.add(m);
  }
  mBack.userData.max = WALL_TOP - 0.01;
  mortar.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = true; } });
  scene.add(mortar);
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v0 = new THREE.Vector3(), s0 = new THREE.Vector3();
  function layBlocks(w) {
    const N = blocks.length;
    const k = w * (N + 6);
    let backTop = 0, sideTop = 0;
    for (let i = 0; i < N; i++) {
      const b = blocks[i];
      const t = clamp01((k - i) / 2.5);
      if (t <= 0) { s0.set(0, 0, 0); blockMesh.setMatrixAt(i, mtx.compose(b.pos, q0, s0)); continue; }
      const e = 1 - Math.pow(1 - t, 3);
      v0.copy(b.pos); v0.y += 0.1 * (1 - e);
      blockMesh.setMatrixAt(i, mtx.compose(v0, q0, b.size));
      const top = b.pos.y + b.size.y / 2;
      if (b.size.x > b.size.z) backTop = Math.max(backTop, top * e); else sideTop = Math.max(sideTop, top * e);
    }
    blockMesh.instanceMatrix.needsUpdate = true;
    mortar.children.forEach((m) => {
      const h = Math.min(m === mBack ? backTop : sideTop, m.userData.max) - 0.02;
      m.visible = h > 0.01;
      m.scale.y = Math.max(h, 0.001); m.position.y = m.scale.y / 2;
    });
  }

  // the delivery: a pallet of sawn blocks beside the cut
  const PALLET_N = 12;
  const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.13, 1.15), new THREE.MeshStandardMaterial({ color: '#a8835a', roughness: 0.9 }));
  pallet.position.set(-5.2, 0.065, -6.6);
  pallet.castShadow = pallet.receiveShadow = true;
  scene.add(pallet);
  const palletBlocks = new THREE.InstancedMesh(blockGeo, blockMat, PALLET_N);
  for (let i = 0; i < PALLET_N; i++) {
    const layer = Math.floor(i / 3), row = i % 3;
    // fill from the top layer down so the stack shrinks the way it's used
    const li = 3 - layer;
    mtx.compose(new THREE.Vector3(-5.2, 0.13 + li * COURSE + COURSE / 2, -6.6 - 0.36 + row * 0.36), q0, new THREE.Vector3(BLOCK_L - 0.01, COURSE - 0.01, BLOCK_T - 0.01));
    palletBlocks.setMatrixAt(PALLET_N - 1 - i, mtx);
    palletBlocks.setColorAt(PALLET_N - 1 - i, new THREE.Color(0.97, 0.88, 0.68));
  }
  palletBlocks.castShadow = palletBlocks.receiveShadow = true;
  scene.add(palletBlocks);

  // ---------- liquid limestone slab: formwork, a screed riding the wet front, then it dries
  const slabW = YARD.x1 - YARD.x0 - BLOCK_T, slabD = YARD.z1 - WALL.z - BLOCK_T / 2 + 0.2;
  const slabZ0 = WALL.z + BLOCK_T / 2, slabZc = slabZ0 + slabD / 2;
  const slabGeo = boxUV(slabW, 0.1, slabD, 2.6);
  {
    // a second UV set spanning the whole slab once, for the glow aggregate mask
    const pos = slabGeo.attributes.position, uv1 = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) { uv1[i * 2] = pos.getX(i) / slabW + 0.5; uv1[i * 2 + 1] = 0.5 - pos.getZ(i) / slabD; }
    slabGeo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
  }
  const pathCurve = new THREE.CatmullRomCurve3([
    // from the back door step, past the table, out to the big pot in the garden corner
    new THREE.Vector3(1.6, 0, -0.35), new THREE.Vector3(0.9, 0, -2.0), new THREE.Vector3(0.1, 0, -3.5),
    new THREE.Vector3(-2.1, 0, -6.1), new THREE.Vector3(-4.5, 0, -7.3), new THREE.Vector3(-5.55, 0, -8.55),
  ]);
  function glowMask() {
    const W = 1024, H = Math.round(1024 * slabD / slabW);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const toPx = (x, z) => [(x / slabW + 0.5) * W, (0.5 - (z - slabZc) / slabD) * H];
    const pts = pathCurve.getSpacedPoints(400).map((p) => toPx(p.x, p.z));
    const pxPerM = W / slabW;
    // the faint light the stones throw on the slab around them
    g.filter = `blur(${Math.round(pxPerM * 0.16)}px)`;
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = pxPerM * 0.6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.filter = 'none';
    // the aggregate itself: crushed glow stones exposed in the finished surface
    const rr = rng(11);
    for (let i = 0; i < 5200; i++) {
      const t = rr(), p = pathCurve.getPointAt(t), tan = pathCurve.getTangentAt(t);
      const off = ((rr() + rr() + rr() - 1.5) / 1.5) * 0.3;
      const [x, y] = toPx(p.x - tan.z * off, p.z + tan.x * off);
      const rad = (0.004 + rr() * 0.009) * pxPerM;
      g.fillStyle = `rgba(255,255,255,${0.55 + rr() * 0.45})`;
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + rr() * 0.4), rr() * 3.14, 0, Math.PI * 2); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.channel = 1; t.anisotropy = maxAniso;
    return t;
  }
  const slabMat = pbr('slab', 1, { roughness: 1, emissive: GLOW, emissiveIntensity: 0 });
  slabMat.emissiveMap = glowMask();
  slabMat.color.setRGB(0.9, 0.88, 0.85); // cured liquid limestone sits below paper-white
  slabMat.normalScale.set(0.5, 0.5);
  const pourClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), slabZ0);
  slabMat.clippingPlanes = [pourClip];
  slabMat.clipShadows = true;
  const wetU = { uFront: { value: slabZ0 }, uDry: { value: 0 } };
  slabMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wetU);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWZ;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWZ = (modelMatrix * vec4(transformed, 1.0)).z;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vWZ;\nuniform float uFront;\nuniform float uDry;')
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float fresh = smoothstep(uFront - 4.5, uFront - 0.05, vWZ);
        float wet = clamp((1.0 - uDry) * mix(0.62, 1.0, fresh), 0.0, 1.0);
        roughnessFactor = mix(roughnessFactor, 0.045, wet);
        diffuseColor.rgb *= mix(1.0, 0.66, wet);`);
  };
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.set(0, 0.05, slabZc);
  slab.receiveShadow = true;
  scene.add(slab);
  // formwork along the open front edge, stakes behind it
  const timber = new THREE.MeshStandardMaterial({ color: '#a27b52', roughness: 0.85 });
  const formwork = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(slabW + 0.1, 0.15, 0.032), timber);
  board.position.set(0, 0.07, YARD.z1 + 0.216);
  formwork.add(board);
  for (let x = YARD.x0 + 0.8; x < YARD.x1 - 0.5; x += 1.4) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.32, 0.04), timber);
    st.position.set(x, 0.1, YARD.z1 + 0.26);
    formwork.add(st);
  }
  formwork.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(formwork);
  const screed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.035), new THREE.MeshStandardMaterial({ color: '#b9bcbf', metalness: 0.9, roughness: 0.35 }));
  screed.castShadow = true;
  scene.add(screed);
  const jointMat = new THREE.MeshStandardMaterial({ color: '#57524a', roughness: 1, transparent: true, opacity: 0, clippingPlanes: [pourClip] });
  const joints = new THREE.Group();
  for (const x of [-3.4, 0, 3.4]) {
    const j = new THREE.Mesh(new THREE.PlaneGeometry(0.01, slabD), jointMat);
    j.rotation.x = -Math.PI / 2; j.position.set(x, 0.1012, slabZc); joints.add(j);
  }
  for (const z of [-6.6, -3.0]) {
    const j = new THREE.Mesh(new THREE.PlaneGeometry(slabW, 0.01), jointMat);
    j.rotation.x = -Math.PI / 2; j.position.set(0, 0.1012, z); joints.add(j);
  }
  scene.add(joints);
  const soak = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.016, 48), new THREE.MeshStandardMaterial({ color: '#8f8c86', roughness: 0.85, clippingPlanes: [pourClip] }));
  soak.position.set(5.6, 0.103, -1.4);
  soak.receiveShadow = true;
  scene.add(soak);

  // ---------- set-out: timber pegs with painted tops, a taut red line at one height
  const pegMat = new THREE.MeshStandardMaterial({ color: '#9b764c', roughness: 0.9 });
  const pegTopMat = new THREE.MeshStandardMaterial({ color: '#ff6a1a', roughness: 0.6, emissive: '#ff4a00', emissiveIntensity: 0.08 });
  const stringMat = new THREE.MeshStandardMaterial({ color: '#d8321f', roughness: 0.55, emissive: '#E0412E', emissiveIntensity: 0.25 });
  function peg(group, x, z, h) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.05), pegMat);
    p.position.set(x, h / 2 - 0.12, z); p.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.07, 0.052), pegTopMat);
    top.position.set(x, h - 0.12 - 0.035, z);
    group.add(p, top);
  }
  function string(group, a, b, y) {
    const va = new THREE.Vector3(a[0], y, a[1]), vb = new THREE.Vector3(b[0], y, b[1]);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, va.distanceTo(vb), 6), stringMat);
    c.position.copy(va).add(vb).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    c.castShadow = true;
    group.add(c);
  }
  const setout = new THREE.Group();
  const SY = 0.42, ZB = -8.9, ZF = -0.45;
  const run = [[-6.75, ZB], [-6.75, ZF], [6.75, ZF], [6.75, ZB]];
  for (let i = 0; i < run.length - 1; i++) {
    const [a, b] = [run[i], run[i + 1]];
    string(setout, a, b, SY);
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2);
    for (let k = 0; k <= n; k++) peg(setout, lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), 0.68);
  }
  scene.add(setout);
  const levelLine = new THREE.Group();
  for (const x of [-6.5, 6.5]) peg(levelLine, x, WALL.z + 0.42, 1.42);
  string(levelLine, [-6.5, WALL.z + 0.42], [6.5, WALL.z + 0.42], WALL_TOP + 0.02);
  scene.add(levelLine);

  // ---------- Colorbond: ours on the plinths and wall; a neighbour's older run up the rise
  // Colorbond's ribs live in a mip-mapped normal map, so they resolve cleanly at any distance
  function corrugationNormals() {
    const W = 64, c = document.createElement('canvas'); c.width = W; c.height = 4;
    const g = c.getContext('2d'), img = g.createImageData(W, 4);
    const prof = (u) => { const s = Math.sin(u * Math.PI * 2); return Math.sign(s) * Math.pow(Math.abs(s), 0.45); };
    for (let x = 0; x < W; x++) {
      const d = (prof((x + 0.5) / W) - prof((x - 0.5) / W)) * 1.6; // slope across the rib
      const n = new THREE.Vector3(-d, 0, 1).normalize();
      for (let y = 0; y < 4; y++) {
        const k = (y * W + x) * 4;
        img.data[k] = (n.x * 0.5 + 0.5) * 255; img.data[k + 1] = 128; img.data[k + 2] = (n.z * 0.5 + 0.5) * 255; img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2.36 / 0.076, 1);
    t.anisotropy = maxAniso;
    t.colorSpace = THREE.NoColorSpace;
    return t;
  }
  const panelGeo = new THREE.PlaneGeometry(2.36, 1.8);
  const colorbond = new THREE.MeshPhysicalMaterial({ color: '#34363a', roughness: 0.46, metalness: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.35, side: THREE.DoubleSide, normalMap: corrugationNormals(), normalScale: new THREE.Vector2(1, 1) });
  const sideClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PLINTH_TOP);
  const backClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WALL_TOP);
  const fenceSideMat = colorbond.clone(); fenceSideMat.clippingPlanes = [sideClip]; fenceSideMat.clipShadows = true;
  const fenceBackMat = colorbond.clone(); fenceBackMat.clippingPlanes = [backClip]; fenceBackMat.clipShadows = true;
  function fencePanel(mat, step) {
    const g = new THREE.Group();
    const panel = new THREE.Mesh(panelGeo, mat);
    panel.scale.x = step / 2.36;
    panel.position.y = 0.9;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.86, 0.05), mat);
    post.position.set(step / 2, 0.93, 0);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(step, 0.035, 0.04), mat);
    rail.position.y = 1.8;
    g.add(panel, post, rail);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }
  const fencePanels = [];
  function fenceRun(from, to, baseY, mat, place) {
    const len = Math.abs(to - from), n = Math.ceil(len / 2.38), step = len / n;
    for (let i = 0; i < n; i++) {
      const g = fencePanel(mat, step);
      place(g, Math.min(from, to) + step * (i + 0.5));
      scene.add(g);
      fencePanels.push({ g, baseY });
    }
  }
  fenceRun(YARD.x0, YARD.x1, WALL_TOP, fenceBackMat, (g, c) => g.position.set(c, 0, WALL.z - 0.02));
  const backCount = fencePanels.length;
  fenceRun(WALL.z, YARD.z1 + 0.2, PLINTH_TOP, fenceSideMat, (g, c) => { g.rotation.y = Math.PI / 2; g.position.set(YARD.x0, 0, c); });
  const leftEnd = fencePanels.length;
  fenceRun(WALL.z, YARD.z1 + 0.2, PLINTH_TOP, fenceSideMat, (g, c) => { g.rotation.y = Math.PI / 2; g.position.set(YARD.x1, 0, c); });
  fencePanels.forEach((f, i) => { f.order = i < backCount ? i * 0.5 : 4 + (i < leftEnd ? i - backCount : i - leftEnd); });
  const maxOrder = Math.max(...fencePanels.map((f) => f.order));
  // ---------- models (lazy): spade, setting, pots, dry grass, jacarandas
  const props = { spade: null, setting: null, pots: [] };
  function fadeable(root) {
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        o.material = o.material.clone();
        o.material.transparent = true;
      }
    });
    return root;
  }
  function setOpacity(root, a) {
    if (!root) return;
    root.visible = a > 0.01;
    root.traverse((o) => { if (o.isMesh) { o.material.opacity = a; o.material.depthWrite = a > 0.98; } });
  }
  function loadModels() {
    gltf.loadAsync(A + 'models/rusted_spade_01.glb').then((g) => {
      props.spade = fadeable(g.scene);
      props.spade.position.set(3.4, 0.16, -2.2);
      props.spade.rotation.set(0.18, 0.7, 0.14);
      scene.add(props.spade); state.dirty = true;
    });
    gltf.loadAsync(A + 'models/outdoor_table_chair_set_01.glb').then((g) => {
      props.setting = fadeable(g.scene);
      props.setting.position.set(-1.7, 0.1, -4.4);
      props.setting.rotation.y = 0.5;
      scene.add(props.setting); state.dirty = true;
    });
    gltf.loadAsync(A + 'models/planter_pot_clay.glb').then((g) => {
      for (const [x, z, s] of [[-6.3, -9.3, 1.25], [6.25, -9.3, 1.0], [6.2, -8.65, 0.8]]) {
        const pot = fadeable(g.scene.clone(true));
        pot.position.set(x, 0.1, z); pot.scale.setScalar(s);
        props.pots.push(pot); scene.add(pot);
      }
      state.dirty = true;
    });
    gltf.loadAsync(A + 'models/grass_medium_01.glb').then((g) => {
      let src = null;
      g.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
      if (!src) return;
      const mat = src.material.clone();
      const dry = texLoader.load(A + 'models/grass_dry.webp'); // the scan's own late-summer albedo
      dry.colorSpace = THREE.SRGBColorSpace; dry.flipY = false;
      if (mat.map) { dry.wrapS = mat.map.wrapS; dry.wrapT = mat.map.wrapT; dry.channel = mat.map.channel; }
      mat.map = dry;
      mat.color = new THREE.Color(0.95, 0.9, 0.8);
      mat.side = THREE.DoubleSide;
      const count = mobile ? 140 : 340;
      const inst = new THREE.InstancedMesh(src.geometry, mat, count);
      const rr = rng(23), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
      let i = 0, guard = 0;
      while (i < count && guard++ < 8000) {
        const onSlope = rr() < 0.6;
        const x = (rr() - 0.5) * (onSlope ? 32 : 46), z = onSlope ? -14 - rr() * 10 : -5 + (rr() - 0.7) * 36;
        const inYard = x > YARD.x0 - 0.5 && x < YARD.x1 + 0.5 && z > WALL.z - 0.6 && z < YARD.z1 + 1.4;
        if (inYard || z > -1 || Math.hypot(x, z + 5) < 11) continue; // distance only: close up, cards smear
        const y = Math.max(z < WALL.z ? bankHeight(x, z, CUT1) : 0, groundH(x, z)) - 0.07;
        const sc = 0.35 + rr() * 0.55;
        p.set(x, y, z); s.set(sc, sc * (0.7 + rr() * 0.5), sc);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rr() * 6.28);
        inst.setMatrixAt(i++, m.compose(p, q, s));
      }
      inst.count = i;
      inst.castShadow = true; inst.receiveShadow = true;
      scene.add(inst); state.dirty = true;
    });
    const contactMat = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g2 = c.getContext('2d'), gr = g2.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
      return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    })();
    gltf.loadAsync(A + 'models/jacaranda_tree.glb').then((g) => {
      const box = new THREE.Box3().setFromObject(g.scene);
      const h = box.max.y - box.min.y;
      // placed by angle from the hero camera: they frame the right of the shot, never the headline
      const spots = [[-8, -34, 9.5, 0.4], [-2, -30, 8.2, 1.3], [14, -18, 7.5, 2.1], [-16, -38, 10, 3.0], [9, -26, 8.6, 4.2], [20, -8, 7.2, 5.1], [3, -40, 9.5, 0.9]];
      for (const [x, z, height, ry] of spots.slice(0, mobile ? 3 : spots.length)) {
        const t = g.scene.clone(true);
        t.scale.setScalar(height / h);
        const gy = Math.max(bankHeight(x, z, CUT1), groundH(x, z));
        t.position.set(x, gy - box.min.y * (height / h) - 0.05, z);
        const blot = new THREE.Mesh(new THREE.PlaneGeometry(height * 0.9, height * 0.9), contactMat);
        blot.rotation.x = -Math.PI / 2; blot.position.set(x, gy + 0.03, z);
        scene.add(blot);
        t.rotation.y = ry;
        t.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        scene.add(t);
      }
      state.dirty = true;
    });
  }

  // ---------- layout
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    state.dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let shots = opts.shots || SHOTS.shots;
  let camPos, camLook, useDof = false;
  function setShots(next) {
    shots = next;
    camPos = new THREE.CatmullRomCurve3(shots.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
    camLook = new THREE.CatmullRomCurve3(shots.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');
    useDof = !!opts.director || shots.some((k) => k.aperture > 0);
    if (useDof) ensureComposer();
    invAcesU.value = useDof ? 1 : 0;
    state.dirty = true;
  }
  // between beats the lens settings ease from one shot to the next
  const lens = { fov: 36, focus: 10, aperture: 0, maxblur: 0.012 };
  function lensAt(p) {
    const i = Math.min(4, Math.max(0, Math.floor(p))), t = p >= 5 ? 1 : smooth(clamp01(p - i));
    const a = shots[i], b = shots[i + 1];
    for (const k of ['fov', 'focus', 'aperture', 'maxblur']) lens[k] = lerp(a[k], b[k], t);
    return lens;
  }
  const fovFor = (fov) => fov * (camera.aspect < 0.8 ? 1.6 : camera.aspect < 1.2 ? 1.28 : 1);
  const free = { on: false, dof: null };
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  function placeCamera(p) {
    if (free.on) return; // the director is flying the camera
    const L = lensAt(p);
    const fov = fovFor(L.fov);
    if (Math.abs(camera.fov - fov) > 1e-4) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (reduced && fixedStage === undefined) {
      camera.position.set(6.4, 3.6, 6.6); tmpB.set(-1, 0.3, -5);
    } else {
      const t = clamp01(p / 5);
      camPos.getPoint(t, camera.position); camLook.getPoint(t, tmpB);
    }
    if (camera.aspect < 1) {
      tmpA.copy(camera.position).sub(tmpB).multiplyScalar(0.28 * (1 - camera.aspect));
      camera.position.add(tmpA); camera.position.y += 0.6 * (1 - camera.aspect);
    }
    if (!reduced && !opts.director) {
      camera.position.x += state.pointerS.x * 0.18;
      camera.position.y += state.pointerS.y * 0.1;
    }
    camera.lookAt(tmpB);
  }

  // ---------- story progress -> world
  const c1 = new THREE.Color();
  function skyPair(p) {
    if (p < 1.5) return ['sunrise', 'morning', seg(p, 0.55, 1.5)];
    if (p < 4.1) return ['morning', null, 0];
    if (p < 4.52) return ['morning', 'sunset', seg(p, 4.1, 4.5)]; // golden hour arrives as the fence beat is read
    return ['sunset', 'night', seg(p, 4.55, 4.97)];
  }
  function apply(p) {
    const [ia, ib, tb] = skyPair(p);
    const a = sky[ia]?.ready ? sky[ia] : null;
    const b = ib && sky[ib]?.ready ? sky[ib] : null;
    const t = b ? tb : 0;
    if (a && skyA.userData.map !== a.bg) { skyA.material.map = a.bg; skyA.material.needsUpdate = true; skyA.userData.map = a.bg; }
    if (a) { skyA.rotation.y = a.theta; skyA.userData.haze.value.copy(a.haze); }
    if (b) {
      if (skyB.userData.map !== b.bg) { skyB.material.map = b.bg; skyB.material.needsUpdate = true; skyB.userData.map = b.bg; }
      skyB.rotation.y = b.theta;
      skyB.userData.haze.value.copy(b.haze);
    }
    skyB.visible = !!b && t > 0.001;
    skyB.material.opacity = t;
    const env = t > 0.5 && b ? b : a;
    if (env) {
      scene.environment = env.env;
      scene.environmentRotation.y = env.theta;
      const ea = ENV_I[ia], eb = ib ? ENV_I[ib] : ea;
      scene.environmentIntensity = lerp(ea, eb, t) * (1 - 0.18 * Math.sin(Math.PI * t));
      renderer.toneMappingExposure = lerp(a.exposure, b ? b.exposure : a.exposure, t);
      tmpA.copy(a.sunDir); if (b) tmpA.lerp(b.sunDir, t); tmpA.normalize();
      sun.position.copy(sun.target.position).addScaledVector(tmpA, 45);
      c1.copy(a.sunColor); if (b) c1.lerp(b.sunColor, t);
      sun.color.copy(c1);
      sun.intensity = lerp(SUN_I[ia], ib ? SUN_I[ib] : SUN_I[ia], t);
      scene.fog.color.copy(a.fog); if (b) scene.fog.color.lerp(b.fog, t);
    }
    const night = seg(p, 4.45, 4.95);

    // dig: loose sand cut away to the compacted base; the slope's face cut back to the wall line
    const dig = seg(p, 0.35, 1.15);
    sand.position.y = lerp(0, -0.36, dig);
    sand.visible = dig < 0.999;
    const cut = lerp(CUT0, CUT1, dig);
    if (lastCut === null || Math.abs(cut - lastCut) > 0.004) { updateBank(cut); lastCut = cut; }
    if (props.spade) setOpacity(props.spade, 1 - seg(p, 0.95, 1.2));

    // wall: blocks laid one at a time, to the level line
    const wallW = seg(p, 1.4, 2.25);
    layBlocks(wallW);
    const left = p > 0.9 && p < 2.3 ? Math.ceil(PALLET_N * (1 - wallW)) : 0;
    palletBlocks.count = left;
    pallet.visible = p > 0.9 && p < 2.3;
    setout.visible = p < 1.4;
    levelLine.visible = p > 1.2 && p < 2.4;

    // pour: wet front travels from the wall to the house with the screed on it, then dries
    const pour = seg(p, 2.3, 3.05);
    const front = lerp(slabZ0, YARD.z1 + 0.2, pour);
    pourClip.constant = front;
    wetU.uFront.value = front;
    wetU.uDry.value = seg(p, 3.0, 3.85);
    slab.visible = soak.visible = joints.visible = pour > 0.001;
    screed.visible = pour > 0.01 && pour < 0.985;
    screed.position.set(lerp(-2.2, 1.8, pour), 0.15, front - 0.02);
    formwork.visible = p > 2.1 && p < 3.55;
    jointMat.opacity = 0.55 * seg(p, 2.98, 3.15);

    // fence: back run first, then both sides from the back forwards
    const fence = seg(p, 3.3, 4.2);
    for (const f of fencePanels) {
      const e = 1 - Math.pow(1 - clamp01((fence * (maxOrder + 3) - f.order) / 2.5), 3);
      f.g.position.y = f.baseY - 1.9 * (1 - e);
      f.g.visible = e > 0.001;
    }

    const live = seg(p, 3.95, 4.35);
    setOpacity(props.setting, live);
    for (const pot of props.pots) setOpacity(pot, live);

    // night: the aggregate lights up, evenly, along the path
    slabMat.emissiveIntensity = seg(p, 4.55, 5.0) * 7;
    porch.intensity = night * 12;
  }

  // ---------- loop
  let raf = 0, visible = true, running = true;
  function frame() {
    raf = requestAnimationFrame(frame);
    if (!visible || !running) return;
    state.pointerS.lerp(state.pointer, 0.05);
    const dp = state.target - state.p;
    const moving = Math.abs(dp) > 0.0005 || state.pointerS.distanceToSquared(state.pointer) > 1e-6;
    if (!moving && !state.dirty && !free.on) return;
    state.p += reduced ? dp : dp * 0.085;
    apply(state.p);
    placeCamera(state.p);
    if (useDof) {
      const L = free.on && free.dof ? free.dof : lensAt(state.p);
      exposureU.value = renderer.toneMappingExposure;
      bokeh.uniforms.focus.value = L.focus;
      bokeh.uniforms.aperture.value = L.aperture * 1e-3; // shots store aperture in thousandths
      bokeh.uniforms.maxblur.value = L.maxblur;
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    state.dirty = false;
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; state.dirty = true; });
  io.observe(canvas);
  if (!reduced && fixedStage === undefined && !opts.director && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      state.pointer.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    }, { passive: true });
  }

  setShots(shots);
  const ready = (async () => {
    meta = await (await fetch(A + 'sky/sky.json')).json();
    const [first, second] = fixedStage === undefined ? ['sunrise', null] : skyPair(fixedStage);
    await loadSky(first);
    if (second) await loadSky(second);
    resize();
    apply(state.p); placeCamera(state.p);
    renderer.compile(scene, camera);
    await new Promise((res) => {
      const t0 = performance.now();
      const check = () => (load.done >= load.total || performance.now() - t0 > 20000 ? res() : setTimeout(check, 60));
      check();
    });
    state.dirty = true;
    frame();
    loadModels();
    for (const s of SKIES) loadSky(s);
  })();

  return {
    ready,
    setProgress(p, snap = false) { state.target = Math.max(0, Math.min(5, p)); if (snap) { state.p = state.target; state.dirty = true; } },
    get progress() { return state.p; },
    // ---- camera director (dev only)
    camera, scene, renderer,
    get shots() { return shots; },
    setShots,
    fovFor,
    lensAt: (p) => ({ ...lensAt(p) }),
    setFree(on) { free.on = on; state.dirty = true; },
    setFreeLens(l) { free.dof = l ? { ...l, fov: l.fov } : null; if (l && free.on) { const f = fovFor(l.fov); if (Math.abs(camera.fov - f) > 1e-4) { camera.fov = f; camera.updateProjectionMatrix(); } } state.dirty = true; },
    // distance from the camera to whatever sits at a point on screen (ndc), for pull-focus
    pickDistance(x = 0, y = 0) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      const hits = ray.intersectObjects(scene.children, true).filter((h) => h.object !== skyA && h.object !== skyB && h.object.visible && (h.object.material?.opacity ?? 1) > 0.5);
      return hits.length ? hits[0].distance : null;
    },
    pause() { running = false; },
    resume() { running = true; state.dirty = true; },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); },
  };
}
