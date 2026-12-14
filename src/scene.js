import * as THREE from 'three';
import { buildTextures } from './textures.js';

const BLOCK = 1;
const GRID = 38;
const FOG_COLOR = new THREE.Color('#b9dcff');
const SUN_DIR = new THREE.Vector3(-0.78, 0.58, -0.24).normalize();

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function terrainHeight(x, z) {
  const n = smoothNoise(x * 0.14, z * 0.14) * 5.2 + smoothNoise(x * 0.32 + 11, z * 0.32 + 7) * 2.1 + smoothNoise(x * 0.7 + 40, z * 0.7 + 90) * 0.7;
  return Math.floor(n) + 1;
}

function makeBoxMaterials(textures, { top, side, bottom }) {
  const mk = (tex) => new THREE.MeshLambertMaterial({ map: tex });
  const t = mk(top); const s = mk(side); const b = mk(bottom);
  return [s, s, t, b, s, s];
}

function makeSky() {
  const uniforms = { uTop: { value: new THREE.Color('#1257b8') }, uMid: { value: new THREE.Color('#5ea9f2') }, uBottom: { value: new THREE.Color('#cfe9ff') }, uSunDir: { value: SUN_DIR.clone() }, uTime: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBottom; uniform vec3 uSunDir; uniform float uTime; varying vec3 vDir; float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } void main() { vec3 d = normalize(vDir); float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0); vec3 col = mix(uBottom, uMid, smoothstep(0.42, 0.66, h)); col = mix(col, uTop, smoothstep(0.66, 1.0, h)); col = mix(col, vec3(0.86, 0.94, 1.0), pow(1.0 - clamp(d.y * 3.0, 0.0, 1.0), 3.0) * 0.22); float sun = max(dot(d, normalize(uSunDir)), 0.0); col += vec3(1.0, 0.82, 0.55) * pow(sun, 6.0) * 0.16; col += vec3(1.0, 0.86, 0.62) * pow(sun, 48.0) * 0.35; col += vec3(1.0, 0.95, 0.85) * pow(sun, 900.0) * 2.2; float ang = atan(d.z, d.x); float rays = 0.5 + 0.5 * sin(ang * 26.0 + uTime * 0.05); col += vec3(1.0, 0.9, 0.72) * pow(sun, 34.0) * rays * 0.18; float cloudBand = smoothstep(0.62, 0.9, h); float n = hash(floor(d.xz * 22.0 + uTime * 0.008)); col = mix(col, vec3(1.0), cloudBand * step(0.9, n) * 0.4); float dither = (hash(gl_FragCoord.xy) - 0.5) * 0.01; gl_FragColor = vec4(col + dither, 1.0); }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(320, 40, 26), material);
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

function makeWater(textures) {
  const uniforms = { uMap: { value: textures.water }, uTime: { value: 0 }, uFog: { value: FOG_COLOR }, uSunDir: { value: SUN_DIR.clone() }, uDeep: { value: new THREE.Color('#12518f') }, uShallow: { value: new THREE.Color('#4fb0e6') }, uSky: { value: new THREE.Color('#9fd4ff') } };
  const material = new THREE.ShaderMaterial({
    transparent: true, uniforms,
    vertexShader: `uniform float uTime; varying vec2 vUv; varying vec3 vWorld; varying float vDepth; varying float vWave; void main() { vUv = uv * 30.0; vec3 p = position; float w1 = sin(p.x * 0.55 + uTime * 1.1) * 0.055; float w2 = cos(p.y * 0.75 - uTime * 0.85) * 0.045; float w3 = sin((p.x + p.y) * 0.28 + uTime * 0.55) * 0.05; p.z += w1 + w2 + w3; vWave = w1 + w2 + w3; vec4 world = modelMatrix * vec4(p, 1.0); vWorld = world.xyz; vec4 mv = viewMatrix * world; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uTime; uniform vec3 uFog; uniform vec3 uSunDir; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSky; varying vec2 vUv; varying vec3 vWorld; varying float vDepth; varying float vWave; void main() { vec2 uv = vUv; uv.x += uTime * 0.02; uv.y += uTime * 0.01; vec3 tex = texture2D(uMap, uv).rgb; float ripple = sin(vWorld.x * 0.9 + uTime * 1.1) * 0.5 + sin(vWorld.z * 1.1 - uTime * 0.9) * 0.5; vec3 n = normalize(vec3(ripple * 0.018, 1.0, ripple * 0.018)); vec3 viewDir = normalize(cameraPosition - vWorld); float fres = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 2.4); vec3 base = mix(uDeep, uShallow, 0.35 + 0.25 * vWave * 8.0); base *= tex * 1.12; vec3 col = mix(base, uSky, clamp(fres * 0.45, 0.0, 0.4)); vec3 sunDir = normalize(uSunDir); float spec = pow(max(dot(reflect(-sunDir, n), viewDir), 0.0), 320.0); col += vec3(1.0, 0.95, 0.8) * spec * 0.22; float sheen = pow(max(dot(viewDir, sunDir), 0.0), 18.0) * 0.045; col += vec3(1.0, 0.92, 0.75) * sheen; float fade = smoothstep(55.0, 145.0, vDepth); col = mix(col, uFog, fade); gl_FragColor = vec4(col, mix(0.92, 1.0, fade)); }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(240, 240, 64, 64), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 1.35;
  return { mesh, material, uniforms };
}

function makeGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, 'rgba(255,245,220,0.55)'); g.addColorStop(1, outer);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SKY_PRESETS = { day: { top: '#1257b8', mid: '#5ea9f2', bottom: '#cfe9ff', fog: '#b9dcff', sun: 1.95, hemi: 0.55, glow: 0.85 }, sunset: { top: '#2b2a63', mid: '#ef8348', bottom: '#ffd9a0', fog: '#f2c49b', sun: 1.25, hemi: 0.5, glow: 1 }, night: { top: '#050a1e', mid: '#0d1b3f', bottom: '#22335c', fog: '#16233f', sun: 0.4, hemi: 0.3, glow: 0.35 }, storm: { top: '#39434e', mid: '#6b7681', bottom: '#aab4bd', fog: '#9aa5ad', sun: 0.65, hemi: 0.45, glow: 0.2 } };
const WATER_PRESETS = { blue: { deep: '#12518f', shallow: '#4fb0e6', sky: '#9fd4ff' }, teal: { deep: '#0d5a5f', shallow: '#3fc3b0', sky: '#9ff0e2' }, purple: { deep: '#2a1a5e', shallow: '#7d5bd8', sky: '#c9b6ff' }, dark: { deep: '#0a1b2c', shallow: '#24425e', sky: '#6c8ba3' } };

export function initScene() {
  const canvas = document.getElementById('scene');
  if (!canvas) return;
  const textures = buildTextures();
  const isSmall = window.innerWidth < 900;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shadowsOn = !isSmall && !reduceMotion;
  let pixelCap = isSmall ? 1 : 1.25;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, powerPreference: 'high-performance', stencil: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  if (shadowsOn) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG_COLOR, 55, 190);
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 700);
  const sky = makeSky(); scene.add(sky.mesh);
  const hemi = new THREE.HemisphereLight(0xcfe9ff, 0x46603a, 0.55); scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.95); sunLight.position.copy(SUN_DIR).multiplyScalar(38); sunLight.target.position.set(0, 0, -2); scene.add(sunLight, sunLight.target);
  if (shadowsOn) { sunLight.castShadow = true; sunLight.shadow.mapSize.set(2048, 2048); const cam = sunLight.shadow.camera; cam.left = -30; cam.right = 30; cam.top = 30; cam.bottom = -30; cam.near = 1; cam.far = 110; cam.updateProjectionMatrix(); sunLight.shadow.bias = -0.0006; sunLight.shadow.normalBias = 0.04; }
  const fill = new THREE.DirectionalLight(0x9fd0ff, 0.32); fill.position.set(22, 14, -16); scene.add(fill);
  const glowTex = makeGlowTexture('rgba(255,252,240,1)', 'rgba(255,214,150,0)');
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.85, fog: false }));
  sunSprite.scale.setScalar(70); scene.add(sunSprite);
  const world = new THREE.Group(); scene.add(world);
  const materialsFor = { grass: makeBoxMaterials(textures, { top: textures.grassTop, side: textures.grassSide, bottom: textures.dirt }), dirt: makeBoxMaterials(textures, { top: textures.dirt, side: textures.dirt, bottom: textures.dirt }), stone: makeBoxMaterials(textures, { top: textures.stone, side: textures.stone, bottom: textures.stone }) };
  const half = GRID / 2; const halfBlock = BLOCK / 2; const heights = new Map();
  const heightAt = (x, z) => { const key = x + ',' + z; if (!heights.has(key)) heights.set(key, terrainHeight(x, z)); return heights.get(key); };
  const buckets = { grass: [], dirt: [], stone: [] };
  for (let x = -half; x < half; x++) { for (let z = -half; z < half; z++) { const h = heightAt(x, z); const minNeighbour = Math.min(heightAt(x - 1, z), heightAt(x + 1, z), heightAt(x, z - 1), heightAt(x, z + 1), h); const from = Math.max(0, Math.min(minNeighbour + 1, h - 2)); for (let y = from; y <= h; y++) { const depth = h - y; const type = depth === 0 ? 'grass' : depth <= 2 ? 'dirt' : 'stone'; buckets[type].push([x * BLOCK, y * BLOCK + halfBlock - 2, z * BLOCK]); } } }
  const geometry = new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK); const flatGeo = geometry.clone(); flatGeo.clearGroups(); const dummy = new THREE.Object3D(); const tint = new THREE.Color();
  function buildInstanced(materials, positions, { tintAmount = 0.05, shadow = true } = {}) { if (!positions.length) return null; const mesh = new THREE.InstancedMesh(flatGeo, materials, positions.length); positions.forEach((pos, i) => { dummy.position.set(pos[0], pos[1], pos[2]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); if (tintAmount > 0) { const v = 1 + (Math.random() - 0.5) * tintAmount; tint.setRGB(v, v, v); mesh.setColorAt(i, tint); } }); mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; mesh.castShadow = shadow; mesh.receiveShadow = shadow; mesh.frustumCulled = false; world.add(mesh); return mesh; }
  Object.entries(buckets).forEach(([type, positions]) => { buildInstanced(materialsFor[type], positions, { tintAmount: 0.07 }); });
  const trunkMat = new THREE.MeshLambertMaterial({ map: textures.planks }); const leafMat = new THREE.MeshLambertMaterial({ map: textures.leaves });
  const trunkSpots = []; const leafSpots = [];
  const candidates = [];
  for (let x = -half + 3; x < half - 3; x++) { for (let z = -half + 3; z < half - 3; z++) { const h = terrainHeight(x, z); if (h < 2) continue; candidates.push({ x, z, h, d: x * x + z * z }); } }
  candidates.sort((a, b) => a.d - b.d);
  const treeSpots = [];
  candidates.forEach((c) => { if (treeSpots.length >= 7) return; const tooClose = treeSpots.some((t) => Math.abs(t[0] - c.x) < 5 && Math.abs(t[1] - c.z) < 5); if (!tooClose) treeSpots.push([c.x, c.z]); });
  treeSpots.forEach(([tx, tz], i) => { const base = terrainHeight(tx, tz) - 0.5; const trunkH = 3 + (i % 2); for (let ty = 0; ty < trunkH; ty++) trunkSpots.push([tx, base + ty, tz]); for (let lx = -2; lx <= 2; lx++) { for (let lz = -2; lz <= 2; lz++) { for (let ly = 0; ly < 3; ly++) { const dist = Math.abs(lx) + Math.abs(lz) + ly; if (dist > 4) continue; if (Math.abs(lx) === 2 && Math.abs(lz) === 2) continue; if (ly === 2 && (Math.abs(lx) > 1 || Math.abs(lz) > 1)) continue; leafSpots.push([tx + lx, base + trunkH - 2 + ly, tz + lz]); } } } });
  buildInstanced(trunkMat, trunkSpots, { tintAmount: 0 }); buildInstanced(leafMat, leafSpots, { tintAmount: 0.12 });
  const water = makeWater(textures); world.add(water.mesh);
  const floaters = new THREE.Group(); world.add(floaters);
  const islandSpots = [[-12, 13, -9], [9.5, 15.5, -7], [1, 19, -18], [-15, 11, 2], [17, 22, -24], [-22, 18, -26], [22, 12, 6]];
  const islandGrassMat = new THREE.MeshLambertMaterial({ map: textures.grassSide }); const islandTopMat = new THREE.MeshLambertMaterial({ map: textures.grassTop }); const capGeo = new THREE.BoxGeometry(1, 0.08, 1); capGeo.clearGroups(); const islandStoneMat = new THREE.MeshLambertMaterial({ map: textures.stone }); const goldMat = new THREE.MeshLambertMaterial({ map: textures.gold }); const goldGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7); goldGeo.clearGroups();
  islandSpots.forEach(([x, y, z], idx) => { const island = new THREE.Group(); const grassCells = []; const stoneCells = []; for (let i = -2; i <= 2; i++) { for (let j = -2; j <= 2; j++) { if (Math.abs(i) + Math.abs(j) > 3) continue; grassCells.push([i, 0, j]); if (Math.abs(i) + Math.abs(j) < 2) { stoneCells.push([i, -1, j]); stoneCells.push([i * 0.7, -2, j * 0.7, 0.85]); } } } const mkIslandMesh = (materials, cells) => { const mesh = new THREE.InstancedMesh(flatGeo, materials, cells.length); cells.forEach((c, k) => { dummy.position.set(c[0], c[1], c[2]); dummy.scale.setScalar(c[3] || 1); dummy.updateMatrix(); mesh.setMatrixAt(k, dummy.matrix); }); mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; island.add(mesh); }; mkIslandMesh(islandGrassMat, grassCells); mkIslandMesh(islandStoneMat, stoneCells); const caps = new THREE.InstancedMesh(capGeo, islandTopMat, grassCells.length); grassCells.forEach((c, k) => { dummy.position.set(c[0], c[1] + 0.47, c[2]); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); caps.setMatrixAt(k, dummy.matrix); }); caps.instanceMatrix.needsUpdate = true; caps.frustumCulled = false; island.add(caps); island.position.set(x, y, z); island.scale.setScalar(0.85); island.userData.baseY = y; island.userData.phase = idx * 1.7; floaters.add(island); });
  const goldMesh = new THREE.InstancedMesh(goldGeo, goldMat, islandSpots.length); goldMesh.castShadow = true; goldMesh.frustumCulled = false;
  const goldBase = islandSpots.map(([x, y, z], idx) => ({ x, y: y + 2.4, z, spin: 0.4 + idx * 0.12, phase: idx * 1.3 }));

  const SKIN_SIZE = 64;
  const rects = { head: { px: [0, 8, 8, 8], nx: [16, 8, 8, 8], py: [8, 0, 8, 8], ny: [16, 0, 8, 8], pz: [8, 8, 8, 8], nz: [24, 8, 8, 8] }, body: { px: [16, 20, 4, 12], nx: [28, 20, 4, 12], py: [20, 16, 8, 4], ny: [28, 16, 8, 4], pz: [20, 20, 8, 12], nz: [32, 20, 8, 12] }, armR: { px: [40, 20, 4, 12], nx: [48, 20, 4, 12], py: [44, 16, 4, 4], ny: [48, 16, 4, 4], pz: [44, 20, 4, 12], nz: [52, 20, 4, 12] }, armL: { px: [32, 52, 4, 12], nx: [40, 52, 4, 12], py: [36, 48, 4, 4], ny: [40, 48, 4, 4], pz: [36, 52, 4, 12], nz: [44, 52, 4, 12] }, legR: { px: [0, 20, 4, 12], nx: [8, 20, 4, 12], py: [4, 16, 4, 4], ny: [8, 16, 4, 4], pz: [4, 20, 4, 12], nz: [12, 20, 4, 12] }, legL: { px: [16, 52, 4, 12], nx: [24, 52, 4, 12], py: [20, 48, 4, 4], ny: [24, 48, 4, 4], pz: [20, 52, 4, 12], nz: [28, 52, 4, 12] } };
  const skinGeometry = (w, h, d, map, scale = 1) => { const size = SKIN_SIZE * scale; const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv; ['px', 'nx', 'py', 'ny', 'pz', 'nz'].forEach((key, face) => { const [u, v, rw, rh] = map[key]; const u0 = u / size; const u1 = (u + rw) / size; const v0 = 1 - (v + rh) / size; const v1 = 1 - v / size; uv.setXY(face * 4 + 0, u0, v1); uv.setXY(face * 4 + 1, u1, v1); uv.setXY(face * 4 + 2, u0, v0); uv.setXY(face * 4 + 3, u1, v0); }); uv.needsUpdate = true; return geo; };
  const charGroup = new THREE.Group(); const headPivot = new THREE.Group(); headPivot.position.set(0, 1.03, 0); charGroup.add(headPivot); let headMesh = null; const armR = new THREE.Group(); const armL = new THREE.Group(); armR.position.set(0.365, 1.005, 0); armL.position.set(-0.365, 1.005, 0); charGroup.add(armR, armL);
  const buildCharacter = (skinTexture, skinScale = 1) => { for (const group of [headPivot, charGroup, armR, armL]) { for (let i = group.children.length - 1; i >= 0; i--) { const child = group.children[i]; if (child.isMesh) { group.remove(child); child.geometry.dispose(); } } } const skinMat = skinTexture ? new THREE.MeshLambertMaterial({ map: skinTexture, emissive: 0xffffff, emissiveMap: skinTexture, emissiveIntensity: 0.22 }) : new THREE.MeshLambertMaterial({ color: 0xd9a67f, emissive: 0x6b5b4c }); const add = (parent, geo, mat, x, y, z) => { const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; }; headMesh = add(headPivot, skinGeometry(0.5, 0.5, 0.5, rects.head, skinScale), skinMat, 0, 0.23, 0); add(charGroup, skinGeometry(0.5, 0.75, 0.25, rects.body, skinScale), skinMat, 0, 0.65, 0); add(armR, skinGeometry(0.25, 0.75, 0.25, rects.armR, skinScale), skinMat, 0, -0.37, 0); add(armL, skinGeometry(0.25, 0.75, 0.25, rects.armL, skinScale), skinMat, 0, -0.37, 0); add(charGroup, skinGeometry(0.25, 0.75, 0.25, rects.legR, skinScale), skinMat, -0.125, -0.1, 0); add(charGroup, skinGeometry(0.25, 0.75, 0.25, rects.legL, skinScale), skinMat, 0.125, -0.1, 0); };
  scene.add(camera); camera.add(charGroup);
  const charLight = new THREE.PointLight(0xffffff, 1.6, 14, 1.4); charLight.position.set(2.6, 3.4, -7.5); camera.add(charLight);
  charGroup.position.set(2.4, -0.75, -10); charGroup.rotation.y = 0; charGroup.scale.setScalar(0.76);
  const skinImage = new Image();
  skinImage.onload = () => { const tex = new THREE.Texture(skinImage); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true; buildCharacter(tex, Math.max(1, Math.round(skinImage.naturalWidth / 64))); };
  skinImage.onerror = () => buildCharacter(null);
  const loadSkin = (url) => { if (!url) return; const image = new Image(); image.crossOrigin = 'anonymous'; image.onload = () => { const tex = new THREE.Texture(image); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true; buildCharacter(tex, Math.max(1, Math.round(image.naturalWidth / 64))); }; image.src = url; };
  if (window.__zvSettings && window.__zvSettings.skin) loadSkin(window.__zvSettings.skin); else skinImage.src = '/brand/skin.png';
  world.add(goldMesh);
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.94 });
  const cloudChunks = [];
  for (let i = 0; i < 14; i++) { const parts = 3 + (i % 3); const cx = (Math.random() - 0.5) * 160; const cy = 20 + Math.random() * 13; const cz = (Math.random() - 0.5) * 160; for (let p = 0; p < parts; p++) cloudChunks.push({ x: cx + p * 2.4 - parts, y: cy + (p % 2) * 0.7, z: cz + (p % 3) * 1.6 - 1.6, sx: 2.6, sy: 0.8, sz: 2.2 + (p % 2) * 1.2, speed: 0.5 + ((i * 7) % 10) * 0.09 }); }
  const cloudMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cloudMat, cloudChunks.length); cloudMesh.frustumCulled = false; scene.add(cloudMesh);
  const farMat = new THREE.MeshLambertMaterial({ color: 0x6f9ab8 }); const farSpots = [];
  const farClusters = [[-115, -125, 4], [90, -150, 5], [-160, 45, 3], [130, 95, 4], [15, -165, 5], [-75, 155, 3], [170, -35, 3]];
  farClusters.forEach(([cx, cz, h], idx) => { const w = 5 + (idx % 2) * 2; for (let i = -3; i <= 3; i++) { for (let j = -3; j <= 3; j++) { if (Math.abs(i) + Math.abs(j) > 4) continue; const peak = Math.max(1, h - Math.abs(i) - Math.abs(j)); for (let y = 0; y < peak; y++) farSpots.push([cx + i * w, y * 2.4 - 3, cz + j * w, w]); } } });
  const farMesh = new THREE.InstancedMesh(flatGeo, farMat, farSpots.length); farSpots.forEach((f, i) => { dummy.position.set(f[0], f[1], f[2]); dummy.scale.setScalar(f[3]); dummy.updateMatrix(); farMesh.setMatrixAt(i, dummy.matrix); }); farMesh.instanceMatrix.needsUpdate = true; farMesh.frustumCulled = false; world.add(farMesh);
  const dustCount = isSmall ? 90 : 170; const dustPos = new Float32Array(dustCount * 3); const dustSeed = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) { dustPos[i * 3] = (Math.random() - 0.5) * 70; dustPos[i * 3 + 1] = Math.random() * 16 + 1; dustPos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 6; dustSeed[i] = Math.random() * Math.PI * 2; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: makeGlowTexture('rgba(255,250,230,1)', 'rgba(255,235,180,0)'), size: 0.3, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false })); dust.frustumCulled = false; scene.add(dust);
  const introFrom = new THREE.Vector3(30, 34, 52); const heroPos = new THREE.Vector3(10.5, 12.6, 19); const lookTarget = new THREE.Vector3(0, 2.6, -5); camera.position.copy(reduceMotion ? heroPos : introFrom);
  const startTime = performance.now(); const introDuration = 3200; let scrollWalker = 0; let pointerX = 0; let pointerY = 0;
  window.addEventListener('pointermove', (e) => { pointerX = (e.clientX / window.innerWidth - 0.5) * 2; pointerY = (e.clientY / window.innerHeight - 0.5) * 2; }, { passive: true });
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  let lastSkin = ''; let halfRate = false; let frameNo = 0;
  const applyScene = (cfg = {}) => { const skyPreset = SKY_PRESETS[cfg.sky] || SKY_PRESETS.day; const waterPreset = WATER_PRESETS[cfg.water] || WATER_PRESETS.blue; sky.uniforms.uTop.value.set(skyPreset.top); sky.uniforms.uMid.value.set(skyPreset.mid); sky.uniforms.uBottom.value.set(skyPreset.bottom); scene.fog.color.set(skyPreset.fog); sunLight.intensity = skyPreset.sun; hemi.intensity = skyPreset.hemi; sunSprite.material.opacity = skyPreset.glow; water.uniforms.uDeep.value.set(waterPreset.deep); water.uniforms.uShallow.value.set(waterPreset.shallow); water.uniforms.uSky.value.set(waterPreset.sky); water.uniforms.uFog.value.copy(scene.fog.color); if (charGroup) charGroup.visible = cfg.character !== false; if (cfg.skin && cfg.skin !== lastSkin) { lastSkin = cfg.skin; loadSkin(cfg.skin); } const light = cfg.lowFx === true; if (renderer.shadowMap.enabled !== !light) { renderer.shadowMap.enabled = !light; renderer.setPixelRatio(light ? 1 : Math.min(window.devicePixelRatio || 1, 1.6)); } if (dust) dust.visible = !light; halfRate = light; };
  window.addEventListener('zv:settings', (event) => applyScene(event.detail)); applyScene(window.__zvSettings || {});
  const clock = new THREE.Clock(); let ready = false;
  const headWorld = new THREE.Vector3(); const aimRay = new THREE.Raycaster(); const aimPointer = new THREE.Vector2(); const aimPlane = new THREE.Plane(); const aimNormal = new THREE.Vector3(); const aimTarget = new THREE.Vector3(); const aimDummy = new THREE.Object3D(); const aimParentQ = new THREE.Quaternion(); const aimLocalQ = new THREE.Quaternion(); const aimEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  let slowFrames = 0; let lowered = false; let loweredHard = false; let hardFrames = 0; let lastFrameAt = performance.now(); let sceneVisible = true;
  window.addEventListener('scroll', () => { sceneVisible = window.scrollY < window.innerHeight * 1.2; }, { passive: true });
  function frame() { const now = performance.now(); const dt = now - lastFrameAt; lastFrameAt = now; if (!lowered && now - startTime > 1200) { if (dt > 34) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1); if (slowFrames > 12) { lowered = true; pixelCap = 0.85; renderer.setPixelRatio(0.85); renderer.setSize(window.innerWidth, window.innerHeight); if (shadowsOn) renderer.shadowMap.enabled = false; halfRate = true; if (dust) dust.visible = false; document.documentElement.dataset.lowfx = 'on'; } } if (lowered && !loweredHard && now - startTime > 2600) { if (dt > 70) hardFrames++; else hardFrames = Math.max(0, hardFrames - 1); if (hardFrames > 10) { loweredHard = true; renderer.setPixelRatio(0.6); renderer.setSize(window.innerWidth, window.innerHeight); if (charGroup) charGroup.visible = false; } } const elapsed = clock.getElapsedTime(); const introT = reduceMotion ? 1 : Math.min(1, (now - startTime) / introDuration); const e = easeOutCubic(introT); const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); const targetScroll = Math.min(1, window.scrollY / maxScroll); scrollWalker += (targetScroll - scrollWalker) * 0.06; const drift = Math.sin(elapsed * 0.22) * 0.55; const driftY = Math.cos(elapsed * 0.17) * 0.28; const narrow = THREE.MathUtils.clamp(1 / Math.max(camera.aspect, 0.4), 1, 2.1); const pull = 1 + (narrow - 1) * 0.5; const from = introFrom.clone().multiplyScalar(pull); const to = heroPos.clone().multiplyScalar(pull); camera.position.lerpVectors(from, to, e); camera.position.x += drift + pointerX * 0.8 + scrollWalker * 3; camera.position.y += driftY + scrollWalker * 9 - pointerY * 0.5; camera.position.z -= scrollWalker * 6; const look = lookTarget.clone(); look.y += scrollWalker * 5; look.x += scrollWalker * -2; camera.lookAt(look); camera.fov = THREE.MathUtils.lerp(62, 50, e); camera.updateProjectionMatrix(); sky.mesh.position.copy(camera.position); sky.uniforms.uTime.value = elapsed; sunSprite.position.copy(camera.position).addScaledVector(SUN_DIR, 220); water.material.uniforms.uTime.value = elapsed; cloudChunks.forEach((c, i) => { c.x += 0.02 * c.speed; if (c.x > 95) c.x = -95; dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(c.sx, c.sy, c.sz); dummy.updateMatrix(); cloudMesh.setMatrixAt(i, dummy.matrix); }); cloudMesh.instanceMatrix.needsUpdate = true; armR.rotation.z = -0.75 + Math.sin(elapsed * 2.2) * 0.45; armL.rotation.z = Math.sin(elapsed * 1.1) * 0.08; charGroup.position.y = 2.5 + Math.sin(elapsed * 1.1) * 0.06; if (headMesh && headPivot) { headPivot.getWorldPosition(headWorld); aimRay.setFromCamera(aimPointer.set(pointerX, -pointerY), camera); aimPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(aimNormal), headWorld); const hit = aimRay.ray.intersectPlane(aimPlane, aimTarget); if (hit) { aimDummy.position.copy(headWorld); aimDummy.lookAt(hit); headPivot.parent.getWorldQuaternion(aimParentQ); aimLocalQ.copy(aimParentQ).invert().multiply(aimDummy.quaternion); aimEuler.setFromQuaternion(aimLocalQ, 'YXZ'); aimEuler.y = THREE.MathUtils.clamp(aimEuler.y, -0.85, 0.85); aimEuler.x = THREE.MathUtils.clamp(aimEuler.x, -0.45, 0.4); aimEuler.z = THREE.MathUtils.clamp(aimEuler.z, -0.2, 0.2); aimLocalQ.setFromEuler(aimEuler); headPivot.quaternion.slerp(aimLocalQ, 0.16); } } floaters.children.forEach((child) => { const d = child.userData; if (d.baseY !== undefined) { child.position.y = d.baseY + Math.sin(elapsed * 0.7 + d.phase) * 0.5; child.rotation.y = Math.sin(elapsed * 0.18 + d.phase) * 0.08; } }); goldBase.forEach((g, i) => { dummy.position.set(g.x, g.y + Math.sin(elapsed * 1.4 + g.phase) * 0.14, g.z); dummy.rotation.set(Math.sin(elapsed * 0.6 + g.phase) * 0.25, elapsed * g.spin, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); goldMesh.setMatrixAt(i, dummy.matrix); }); goldMesh.instanceMatrix.needsUpdate = true; if (!halfRate || frameNo % 3 === 0) { const pos = dust.geometry.attributes.position; for (let i = 0; i < dustCount; i++) { let y = pos.getY(i) + 0.004 + (i % 5) * 0.0008; const x = pos.getX(i) + Math.sin(elapsed * 0.4 + dustSeed[i]) * 0.004; if (y > 18) y = 1.2; pos.setXY(i, x, y); } pos.needsUpdate = true; dust.rotation.y = Math.sin(elapsed * 0.05) * 0.05; } frameNo++; const skipFrame = halfRate && sceneVisible && frameNo % 2 === 1; if ((sceneVisible && !skipFrame) || !ready) renderer.render(scene, camera); if (!ready) { ready = true; window.dispatchEvent(new CustomEvent('zainverse:ready')); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) renderer.setAnimationLoop(null); else { lastFrameAt = performance.now(); renderer.setAnimationLoop(frame); } });
  renderer.setAnimationLoop(frame);
  window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowered ? 1 : pixelCap)); renderer.setSize(window.innerWidth, window.innerHeight); });
}
