// 🛋️ 실사 집(roomData.js 의 real: true)에서 쓰는 가구: 실제 상품 모형(GLB) · 진짜 같은 가전 · 나머지는 재질만 차분하게
//  - 가로·깊이·앉는 높이는 kidsFurniture.js 의 같은 가구와 맞춘다 (저장한 배치·앉기·눕기가 그대로 되게)
//  - 이름이 곧 모양인 것(토끼 의자·고양이 시계 등)은 바꾸지 않는다. 유나가 음성으로 이름을 듣는다
//  - 상품 모형은 Amazon Berkeley Objects(CC BY 4.0, IMAGE_CREDITS.md)를 삼각형 7천 개·텍스처 512px 아래로 줄인 것
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeStatic } from './advMerge.js';
import { KIDS } from './kidsFurniture.js';
import { canvasTex, std, fabric, cotton, put, rbox, cyl, soft, boxUV, loadTex, real as scan } from './roomBase.js';

const PI = Math.PI, memoC = new Map(), memo = (k, f) => { if (!memoC.has(k)) memoC.set(k, f()); return memoC.get(k); };
const E = (c, r = 0.3) => memo(c + r, () => std(c, r));                                              // 법랑·도장 면
const steel = () => memo('steel', () => std('#c3c7cb', 0.34, { metalness: 0.92 }));                  // 헤어라인 스테인리스
const chrome = () => memo('chrome', () => std('#e4e7ea', 0.14, { metalness: 1 }));
const black = () => memo('black', () => std('#0e1013', 0.07));                                       // 검은 유리
const rubber = () => memo('rubber', () => std('#2b2d31', 0.85));
const part = (g, name, x, y, z, build) => { const s = new THREE.Group(); s.name = name; build(s); mergeStatic(s); s.traverse(o => { if (o.isMesh) o.userData.keep = true; }); s.position.set(x, y, z); g.add(s); return s; };
const lit = (g, geo, color, em, x, y, z, rot) => { const o = put(g, geo, memo('lit' + color + em, () => std(color, 0.5, { emissive: em, emissiveIntensity: 0 })), x, y, z, rot); o.castShadow = false; o.userData.keep = o.userData.glow = true; return o; };
const screen = (g, w, h, x, y, z) => { const s = put(g, new THREE.PlaneGeometry(w, h), std('#0c0e12', 0.1, { emissive: '#ffffff', emissiveIntensity: 0 }), x, y, z); s.castShadow = false; s.userData.keep = s.userData.screen = true; };
const feet = (g, x, z) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(g, cyl(0.02, 0.02, 0.03, 10), rubber(), a * x, 0.015, b * z));
const label = (g, w, h, draw, x, y, z, rot) => { const m = put(g, new THREE.PlaneGeometry(w, h), std('#ffffff', 0.4, { map: canvasTex(256, Math.round(256 * h / w), draw, { repeat: false }), transparent: true, alphaTest: 0.03, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, rot); m.castShadow = false; return m; };
const led = (c, w, h, t, k = '#dff1ff') => { c.clearRect(0, 0, w, h); c.fillStyle = k; c.font = `600 ${h * 0.72}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h / 2); };

// ── 실제 상품 모형 ──
// w·d: 맞출 가로·깊이, top: [x, z, 높이] 그 자리의 윗면(매트리스·방석·상판)을 이 높이로, h: 전체 높이, tint: 천 색, add: 덧붙일 것
const cloth = (c) => memo('cloth' + c, () => { const m = cotton(c); m.map = null; if (m.normalScale) m.normalScale.set(0.7, 0.7); return m; });   // 면 (얼룩 없이 올만)
const duvet = (g, w, d, y, z, color, seed = 2) => { put(g, soft(w, 0.1, d, { r: 0.05, puff: 0.03, wrinkle: 0.011, seed, seg: 34 }), cloth(color), 0, y, z); put(g, soft(w, 0.07, 0.24, { r: 0.033, puff: 0.012, wrinkle: 0.006, seed: seed + 3 }), cloth('#fbf8f2'), 0, y + 0.035, z - d / 2 + 0.06); };
const pillow = (g, color, x, y, z, w = 0.5, seed = 7) => put(g, soft(w, 0.13, 0.32, { r: 0.064, puff: 0.05, wrinkle: 0.009, seed }), cloth(color), x, y, z, [0.24, 0, 0]);
// 화분 속 꽃: 휘어진 잎과 꽃잎
const blade = (w, l, bend, cup = 0.25) => { const q = new THREE.PlaneGeometry(w, l, 4, 8), p = q.attributes.position; q.translate(0, l / 2, 0); for (let i = 0; i < p.count; i++) { const t = p.getY(i) / l, k = Math.sin(Math.min(1, t * 1.02 + 0.06) * PI) ** 0.7, x = p.getX(i) * k; p.setXYZ(i, x, p.getY(i) * (1 - t * bend * 0.35), -t * t * bend * l + Math.abs(x) * cup); } q.computeVertexNormals(); return q; };
const plant = (g) => {
  const leaf = ['#4f7d42', '#5f8f4c', '#426f3a'].map(c => std(c, 0.55, { side: THREE.DoubleSide })), stem = E('#6a8f4a', 0.7), pet = std('#f0b73a', 0.7, { side: THREE.DoubleSide }), eye = E('#5a3a22', 0.95); put(g, cyl(0.13, 0.13, 0.02, 28), E('#4a3728', 1), 0, 0.33, 0);
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.5 + (i % 5) * 0.1, m = put(g, blade(0.11, 0.3 + (i % 4) * 0.05, 0.75), leaf[i % 3], Math.cos(a) * 0.03, 0.34 + (i % 6) * 0.045, Math.sin(a) * 0.03); m.rotation.set(0, 0, 0); m.rotateY(a); m.rotateX(-r); }
  [[0, 1.0, 0.02, 0.1], [-0.15, 0.85, 0.06, -0.5], [0.15, 0.88, -0.02, 0.6], [0.05, 0.74, 0.14, 0.2]].forEach(([x, y, z, t]) => { const h = y - 0.33, s = put(g, cyl(0.006, 0.008, Math.hypot(h, x, z), 8), stem, x / 2, 0.33 + h / 2, z / 2); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, h, z).normalize()); const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.set(0.5, t, 0); g.add(f); for (let k = 0; k < 30; k++) { const q = put(f, blade(0.032, k % 2 ? 0.085 : 0.095, 0.15, 0.3), pet, 0, 0, k % 2 ? 0.004 : 0); q.rotation.set(0, 0, k * PI / 15); } put(f, new THREE.SphereGeometry(0.036, 20, 12), eye, 0, 0, 0.004).scale.z = 0.4; });
};
const GLB = {
  bedSingle: { glb: 'bedSingle', w: 1.14, d: 1.88, top: [0, 0.1, 0.43], add: g => { duvet(g, 1.06, 1.16, 0.455, 0.28, '#b9cfe0'); pillow(g, '#fbf8f2', 0, 0.5, -0.64, 0.6); } },
  bedPrincess: { glb: 'bedQueen', w: 1.42, d: 2.0, top: [0, 0.25, 0.47], tint: '#ffe9ea', add: g => duvet(g, 1.44, 1.2, 0.49, 0.36, '#eab9c2', 5) },
  sofaCream: { glb: 'sofa', w: 1.51, d: 0.74, top: [0.3, 0.08, 0.37], tint: '#f7d3d3', add: g => { pillow(g, '#fbf3e4', -0.45, 0.5, -0.06, 0.36, 3).rotation.set(1.15, 0, 0.2); } },
  beanbag: { glb: 'beanbag', bright: 1.7, w: 0.84, d: 0.84, top: [0, 0.14, 0.27] },
  chairSchool: { glb: 'chair', w: 0.44, d: 0.46, top: [0, 0.04, 0.38] },
  dining: { glb: 'kidsTable', w: 1.06, d: 1.08, top: [0, 0, 0.55] },
  tableRound: { glb: 'oval', w: 0.96, d: 0.57, h: 0.44 },
  desk: { glb: 'desk', w: 1.0, d: 0.5, h: 0.56 },
  sideTable: { glb: 'nightstand', w: 0.48, d: 0.4, h: 0.42, bright: 1.5 },
  toyBox: { glb: 'toyShelf', w: 1.03, d: 0.4, h: 0.725 },
  wardrobe: { glb: 'wardrobe', w: 0.95, d: 0.53, h: 1.75 },
  tvStand: { glb: 'tvStand', w: 1.34, d: 0.43, h: 0.44 },
  sunflower: { glb: 'planter', w: 0.36, d: 0.36, h: 0.36, add: g => plant(g) },
  lampFloor: { glb: 'globeLamp', w: 0.24, d: 0.24, h: 1.48, lightY: 1.4, add: g => lit(g, new THREE.SphereGeometry(0.119, 32, 22), '#fff8ea', '#ffdca0', 0, 1.363, 0) }
};
const gltf = new GLTFLoader(), ray = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
async function product(q) {
  const obj = (await gltf.loadAsync(`/room/models/real/${q.glb}.glb`)).scene, root = new THREE.Group(), box = new THREE.Box3();
  obj.traverse(o => {
    if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; ['map', 'normalMap'].forEach(k => { if (m[k]) m[k].anisotropy = 4; });
    if (q.tint) m.color.set(q.tint); if (q.bright) m.color.multiplyScalar(q.bright); m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide;
  });
  if (q.turn) obj.rotation.y = q.turn; root.add(obj); root.updateMatrixWorld(true); box.setFromObject(root);
  const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), kx = q.w / s.x, kz = q.d / s.z; let ky = q.h ? q.h / s.y : (kx + kz) / 2;
  if (q.top) { const [x, z, y] = q.top; ray.set(new THREE.Vector3(c.x + x / kx, box.max.y + 1, c.z + z / kz), DOWN); const hit = ray.intersectObject(root, true)[0]; if (hit) ky = y / (hit.point.y - box.min.y); }
  const fit = new THREE.Group(); obj.position.set(obj.position.x - c.x, obj.position.y - box.min.y, obj.position.z - c.z); fit.scale.set(kx, ky, kz); fit.add(obj);
  const g = new THREE.Group(); g.add(fit); if (q.add) { const a = new THREE.Group(); q.add(a); boxUV(a); mergeStatic(a); g.add(a); }
  g.userData.lightY = q.lightY || 0; return g;
}

// ── 가전: 얼굴 그림 없이 실제 제품처럼 ──
const drum = (g, y, z, cloths) => {   // 드럼 세탁기 문
  put(g, new THREE.TorusGeometry(0.2, 0.03, 18, 60), chrome(), 0, y, z + 0.004); put(g, new THREE.TorusGeometry(0.168, 0.014, 12, 50), rubber(), 0, y, z + 0.008); put(g, cyl(0.17, 0.17, 0.01, 44), E('#1b1e23', 0.35), 0, y, z - 0.002, [PI / 2, 0, 0]);
  part(g, 'spin', 0, y, z + 0.004, s => cloths.forEach((k, i) => { const a = i * PI * 2 / cloths.length, c = put(s, new THREE.SphereGeometry(0.075, 20, 14), fabric(k), Math.cos(a) * 0.072, Math.sin(a) * 0.072, 0, [0, 0, a + 0.5]); c.scale.set(1.25, 0.9, 0.16); }));
  const gl = put(g, new THREE.SphereGeometry(0.17, 36, 14, 0, PI * 2, 0, PI / 2), std('#a9bccb', 0.03, { transparent: true, opacity: 0.2, depthWrite: false }), 0, y, z + 0.012, [PI / 2, 0, 0]); gl.scale.y = 0.22; gl.castShadow = false;
  put(g, rbox(0.03, 0.09, 0.02, 0.008), steel(), 0.222, y, z + 0.03);
};
const machine = (body, time, cloths, H) => () => {
  const g = new THREE.Group(), z = 0.262, m = E(body, 0.32); put(g, rbox(0.6, H - 0.03, 0.52, 0.012), m, 0, H / 2 + 0.015, 0); put(g, rbox(0.596, 0.115, 0.012, 0.004), black(), 0, H - 0.075, z); put(g, rbox(0.6, 0.004, 0.006, 0.001), rubber(), 0, 0.12, z + 0.001);
  put(g, cyl(0.036, 0.038, 0.03, 40), chrome(), 0, H - 0.075, z + 0.018, [PI / 2, 0, 0]); label(g, 0.14, 0.05, (c, w, h) => led(c, w, h, time), 0.17, H - 0.075, z + 0.008); label(g, 0.15, 0.03, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(225,235,245,0.7)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(28 + i * 50, h / 2, 8, 0, 7); c.fill(); } }, -0.18, H - 0.075, z + 0.008);
  drum(g, H * 0.47, z, cloths); feet(g, 0.25, 0.2); return g;
};
const MADE = {
  washer: machine('#f2f1ee', '0:42', ['#d98f97', '#e9e4da', '#7f9fbe', '#d9c48f'], 0.87),
  dryer: machine('#d9d3e3', '1:10', ['#f1ede4', '#e3b9bf', '#a9c3b4'], 0.93),
  fridge() {
    const g = new THREE.Group(), b = E('#e9e6df', 0.5), w = 0.62, wl = (x, y, ww, h, d, z) => put(g, rbox(ww, h, d, 0.006), b, x, y, z), mint = E('#a9c9bb', 0.36), cream = E('#efe7d8', 0.36);
    wl(-w / 2 + 0.02, 0.7, 0.04, 1.3, 0.5, 0); wl(w / 2 - 0.02, 0.7, 0.04, 1.3, 0.5, 0); wl(0, 0.7, w, 1.3, 0.04, -0.23); wl(0, 1.335, w, 0.04, 0.5, 0); wl(0, 0.08, w, 0.06, 0.5, 0); wl(0, 0.945, w, 0.03, 0.5, 0); put(g, rbox(w - 0.08, 0.82, 0.008, 0.002), E('#f7f8f8', 0.3), 0, 0.52, -0.205); put(g, rbox(w - 0.04, 0.04, 0.46, 0.004), rubber(), 0, 0.03, -0.01);
    const shelf = std('#d5e6e8', 0.05, { transparent: true, opacity: 0.5, depthWrite: false }); [0.36, 0.64].forEach(y => { put(g, rbox(w - 0.09, 0.01, 0.38, 0.003), shelf, 0, y, -0.01).castShadow = false; put(g, rbox(w - 0.09, 0.014, 0.01, 0.003), chrome(), 0, y, 0.18); });
    const sph = (r, k, x, y, z) => put(g, new THREE.SphereGeometry(r, 22, 16), E(k, 0.45), x, y, z); [[-0.17, '#b8342c'], [-0.08, '#c8463a'], [0.02, '#e08a2c'], [0.12, '#e39a3c']].forEach(([x, k], i) => sph(0.043, k, x, 0.155, 0.02 + (i % 2) * 0.05)); [[-0.18, '#5f8c3c'], [-0.1, '#6f9c48']].forEach(([x, k]) => sph(0.052, k, x, 0.415, 0.04));
    put(g, rbox(0.085, 0.17, 0.085, 0.004), E('#f7f6f2', 0.5), 0.15, 0.45, 0.04); put(g, rbox(0.086, 0.06, 0.086, 0.003), E('#3b6fa5', 0.5), 0.15, 0.42, 0.04); put(g, cyl(0.032, 0.034, 0.16, 20), E('#d98a2b', 0.15), 0.05, 0.446, 0.04); put(g, cyl(0.095, 0.095, 0.06, 32), E('#f0e6d2', 0.6), -0.06, 0.676, 0.02);
    put(g, rbox(w - 0.004, 0.385, 0.045, 0.006), cream, 0, 1.155, 0.272); put(g, rbox(w - 0.02, 0.014, 0.03, 0.003), rubber(), 0, 0.955, 0.265); put(g, rbox(0.075, 0.012, 0.004, 0.001), chrome(), 0, 1.3, 0.296);
    part(g, 'door', -w / 2, 0.51, 0.25, s => { put(s, rbox(w - 0.004, 0.86, 0.045, 0.006), mint, w / 2, 0, 0.022); put(s, rbox(0.012, 0.5, 0.014, 0.004), E('#8fae9f', 0.5), w - 0.02, 0.1, 0.044); put(s, rbox(w - 0.05, 0.78, 0.012, 0.004), E('#f4f5f4', 0.4), w / 2, 0, -0.006); });
    return g;
  },
  styler() {
    const g = new THREE.Group(), w = 0.5, H = 1.42, d = 0.47, b = E('#4b4f57', 0.3); put(g, rbox(w, H, d - 0.03, 0.008), b, 0, H / 2 + 0.02, -0.015); const gl = put(g, rbox(w - 0.004, H - 0.004, 0.014, 0.004), std('#1a1c21', 0.05), 0, H / 2 + 0.02, d / 2 - 0.016); gl.castShadow = false;
    lit(g, rbox(0.012, H - 0.24, 0.006, 0.002), '#3a4048', '#bfe3ff', w / 2 - 0.045, H / 2 + 0.03, d / 2 - 0.007); label(g, 0.16, 0.05, (c, a, h) => led(c, a, h, '스타일링', '#cfd8e2'), -0.1, 1.18, d / 2 - 0.008); put(g, rbox(w, 0.004, 0.01, 0.001), rubber(), 0, 0.2, d / 2 - 0.012); feet(g, 0.2, 0.18); return g;
  },
  dishwasher() {
    const g = new THREE.Group(), z = 0.25; put(g, rbox(0.58, 0.7, 0.48, 0.006), E('#d7d9db', 0.45), 0, 0.37, 0); put(g, rbox(0.6, 0.024, 0.52, 0.004), E('#eceae5', 0.22), 0, 0.732, 0); put(g, rbox(0.576, 0.56, 0.022, 0.006), steel(), 0, 0.345, z); put(g, rbox(0.576, 0.075, 0.022, 0.004), black(), 0, 0.672, z); put(g, rbox(0.576, 0.06, 0.01, 0.002), rubber(), 0, 0.03, z - 0.02);
    put(g, cyl(0.009, 0.009, 0.44, 14), chrome(), 0, 0.575, z + 0.045, [0, 0, PI / 2]); [-0.19, 0.19].forEach(x => put(g, cyl(0.006, 0.006, 0.035, 8), chrome(), x, 0.575, z + 0.028, [PI / 2, 0, 0])); label(g, 0.13, 0.042, (c, w, h) => led(c, w, h, '0:59'), 0.15, 0.672, z + 0.013); return g;
  },
  oven() {
    const g = new THREE.Group(), z = 0.25; put(g, rbox(0.6, 0.7, 0.48, 0.006), E('#efe9df', 0.35), 0, 0.37, 0); put(g, rbox(0.605, 0.014, 0.505, 0.004), black(), 0, 0.735, 0); [[-0.14, 0.09, 0.09], [0.14, 0.09, 0.075], [-0.14, -0.13, 0.075], [0.14, -0.13, 0.09]].forEach(([x, q, r]) => put(g, new THREE.TorusGeometry(r, 0.0022, 6, 48), E('#8a8f96', 0.4), x, 0.743, q, [PI / 2, 0, 0]));
    put(g, rbox(0.596, 0.1, 0.02, 0.004), steel(), 0, 0.668, z); [-0.23, -0.15, 0.15, 0.23].forEach(x => { put(g, cyl(0.022, 0.025, 0.028, 28), chrome(), x, 0.668, z + 0.022, [PI / 2, 0, 0]); put(g, rbox(0.004, 0.02, 0.004, 0.001), rubber(), x, 0.677, z + 0.037); }); put(g, rbox(0.14, 0.045, 0.006, 0.002), black(), 0, 0.668, z + 0.011); label(g, 0.1, 0.034, (c, w, h) => led(c, w, h, '180°', '#ffc58a'), 0, 0.668, z + 0.0155);
    put(g, rbox(0.596, 0.48, 0.02, 0.006), black(), 0, 0.36, z); lit(g, new THREE.PlaneGeometry(0.44, 0.27), '#1d1613', '#ff9c42', 0, 0.335, z + 0.0115); [-0.11, 0, 0.11].forEach(x => { const b = put(g, new THREE.SphereGeometry(0.045, 20, 14), E('#a9692f', 0.8), x, 0.29, z + 0.012); b.scale.set(1.05, 0.72, 0.16); b.castShadow = false; }); for (let i = 0; i < 2; i++) put(g, rbox(0.43, 0.005, 0.006, 0.001), chrome(), 0, 0.255 + i * 0.12, z + 0.014);
    put(g, cyl(0.011, 0.011, 0.48, 16), chrome(), 0, 0.552, z + 0.05, [0, 0, PI / 2]); [-0.2, 0.2].forEach(x => put(g, cyl(0.007, 0.007, 0.045, 8), chrome(), x, 0.552, z + 0.03, [PI / 2, 0, 0])); put(g, rbox(0.596, 0.085, 0.02, 0.004), steel(), 0, 0.07, z); return g;
  },
  microwave() {
    const g = new THREE.Group(); put(g, rbox(0.44, 0.26, 0.31, 0.012), E('#eee8dc', 0.35), 0, 0.142, 0); put(g, rbox(0.325, 0.235, 0.012, 0.006), black(), -0.05, 0.142, 0.156); lit(g, new THREE.PlaneGeometry(0.24, 0.15), '#17181b', '#ffc27a', -0.055, 0.142, 0.1625); put(g, rbox(0.085, 0.235, 0.012, 0.004), E('#e4ddd0', 0.35), 0.168, 0.142, 0.156);
    label(g, 0.07, 0.028, (c, w, h) => { c.fillStyle = '#0f1114'; c.fillRect(0, 0, w, h); c.fillStyle = '#9fe6c4'; c.font = `600 ${h * 0.72}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('12:30', w / 2, h / 2); }, 0.168, 0.226, 0.1635); [0.168, 0.1].forEach(y => put(g, cyl(0.02, 0.022, 0.02, 28), chrome(), 0.168, y, 0.17, [PI / 2, 0, 0])); put(g, cyl(0.007, 0.007, 0.19, 12), chrome(), 0.1, 0.142, 0.19); [-0.08, 0.08].forEach(y => put(g, cyl(0.005, 0.005, 0.03, 8), chrome(), 0.1, 0.142 + y, 0.175, [PI / 2, 0, 0])); feet(g, 0.17, 0.11); return g;
  },
  toaster() {
    const g = new THREE.Group(); put(g, rbox(0.29, 0.185, 0.165, 0.045), E('#e3b3b6', 0.25), 0, 0.112, 0); put(g, rbox(0.27, 0.02, 0.15, 0.008), chrome(), 0, 0.016, 0); [-0.03, 0.03].forEach(z => { put(g, rbox(0.2, 0.004, 0.026, 0.001), rubber(), 0, 0.2045, z); });
    const crust = E('#a7672e', 0.9), crumb = E('#e2b877', 0.95); [-0.03, 0.03].forEach(z => { put(g, rbox(0.145, 0.1, 0.016, 0.007), crust, 0, 0.228, z); put(g, rbox(0.125, 0.09, 0.018, 0.006), crumb, 0, 0.224, z); }); put(g, rbox(0.012, 0.1, 0.012, 0.003), rubber(), 0.146, 0.12, 0); put(g, rbox(0.032, 0.014, 0.04, 0.005), chrome(), 0.158, 0.15, 0); put(g, cyl(0.014, 0.015, 0.012, 22), chrome(), 0.147, 0.06, 0.035, [0, 0, PI / 2]); return g;
  },
  tv() {
    const g = new THREE.Group(); put(g, rbox(1.0, 0.585, 0.024, 0.006), E('#16181c', 0.3), 0, 0.375, 0); put(g, rbox(0.7, 0.3, 0.035, 0.012), E('#1f2126', 0.6), 0, 0.28, -0.022); [-1, 1].forEach(k => put(g, rbox(0.018, 0.1, 0.2, 0.006), E('#26292e', 0.35), k * 0.36, 0.045, 0, [0, 0, k * 0.22])); screen(g, 0.985, 0.554, 0, 0.379, 0.0128); return g;
  },
  bigTv() { const g = new THREE.Group(); put(g, rbox(1.52, 0.87, 0.03, 0.006), E('#121418', 0.3), 0, 0, 0.035); put(g, rbox(0.9, 0.5, 0.02, 0.006), E('#1f2126', 0.6), 0, -0.06, 0.012); screen(g, 1.504, 0.846, 0, 0.004, 0.0508); put(g, rbox(1.1, 0.07, 0.09, 0.02), fabric('#3a3d43'), 0, -0.53, 0.05); return g; },
  computer() {
    const g = new THREE.Group(), al = E('#d4d6d9', 0.32); put(g, rbox(0.56, 0.335, 0.014, 0.006), E('#15171b', 0.3), 0, 0.335, -0.08); put(g, rbox(0.5, 0.26, 0.014, 0.006), al, 0, 0.335, -0.09); screen(g, 0.545, 0.307, 0, 0.339, -0.0725); put(g, rbox(0.05, 0.26, 0.012, 0.004), al, 0, 0.15, -0.105, [0.12, 0, 0]); put(g, rbox(0.2, 0.008, 0.16, 0.004), al, 0, 0.005, -0.08);
    put(g, rbox(0.38, 0.014, 0.13, 0.006), al, -0.04, 0.009, 0.09); const key = E('#f6f5f2', 0.55); for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) put(g, rbox(0.026, 0.006, 0.024, 0.002), key, -0.205 + i * 0.03, 0.018, 0.047 + r * 0.028); const m = put(g, new THREE.SphereGeometry(0.033, 24, 16), E('#f6f5f2', 0.3), 0.22, 0.008, 0.09); m.scale.set(0.85, 0.6, 1.5); return g;
  },
  ac() {
    const g = new THREE.Group(), b = E('#f4f3f0', 0.35); put(g, rbox(0.82, 0.265, 0.19, 0.03), b, 0, 0, 0.096); put(g, rbox(0.74, 0.04, 0.05, 0.006), rubber(), 0, -0.108, 0.155); put(g, rbox(0.73, 0.006, 0.06, 0.002), b, 0, -0.118, 0.19, [0.45, 0, 0]); put(g, rbox(0.8, 0.003, 0.004, 0.001), E('#b9bab8', 0.5), 0, -0.068, 0.191); lit(g, rbox(0.05, 0.005, 0.003, 0.001), '#c8d2d8', '#62c0ff', 0.31, -0.04, 0.192); return g;
  },
  airClean() {
    const g = new THREE.Group(), b = E('#eeece7', 0.45); put(g, rbox(0.38, 0.66, 0.28, 0.035), b, 0, 0.35, 0); put(g, rbox(0.33, 0.46, 0.008, 0.004), fabric('#cfcac0'), 0, 0.3, 0.14); for (let i = 0; i < 13; i++) put(g, rbox(0.3, 0.006, 0.009, 0.002), rubber(), 0, 0.684, -0.1 + i * 0.0155); put(g, rbox(0.3, 0.02, 0.2, 0.006), rubber(), 0, 0.01, 0);
    lit(g, new THREE.TorusGeometry(0.026, 0.0035, 8, 36), '#cfe2d8', '#4fe0a0', 0, 0.6, 0.142); label(g, 0.045, 0.03, (c, w, h) => led(c, w, h, '12', '#4a5158'), 0, 0.6, 0.1425); return g;
  },
  async terrarium() {   // 유리 사육장: 검은 틀 + 참나무 장. 안쪽 바닥 높이·자리는 RoomGame.jsx 의 CAGE, 소품은 사육장 안 화면(terraView.js)과 같은 모형
    const g = new THREE.Group(), w = 0.84, d = 0.42, oak = scan('oak', '#e6d8c6', 0.55, 0.8, 0.9), fr = E('#1d1f22', 0.45), fine = std('#eef4f2', 0.04, { transparent: true, opacity: 0.1, depthWrite: false }), sand = std('#e9d3b0', 1, { map: await loadTex('terra_sand_diff.jpg', { srgb: true }) }); sand.userData.box = 0.4;
    put(g, rbox(w, 0.4, d, 0.006), oak, 0, 0.25, 0); put(g, new THREE.BoxGeometry(w - 0.06, 0.05, d - 0.05), fr, 0, 0.025, 0); [-0.208, 0.208].forEach(x => { put(g, rbox(0.408, 0.37, 0.016, 0.003), oak, x, 0.25, d / 2 + 0.004); put(g, rbox(0.012, 0.11, 0.014, 0.004), fr, x - Math.sign(x) * 0.17, 0.33, d / 2 + 0.018); }); put(g, rbox(w + 0.01, 0.02, d + 0.01, 0.004), oak, 0, 0.46, 0);
    [0.482, 0.89].forEach(y => { [-1, 1].forEach(k => { put(g, new THREE.BoxGeometry(w - 0.03, 0.022, 0.016), fr, 0, y, k * (d / 2 - 0.018)); put(g, new THREE.BoxGeometry(0.016, 0.022, d - 0.04), fr, k * (w / 2 - 0.023), y, 0); }); }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(g, new THREE.BoxGeometry(0.014, 0.4, 0.014), fr, a * (w / 2 - 0.022), 0.685, b * (d / 2 - 0.017)));
    put(g, new THREE.BoxGeometry(w - 0.06, 0.38, d - 0.05), fine, 0, 0.685, 0).castShadow = false; put(g, soft(w - 0.07, 0.05, d - 0.06, { r: 0.015, puff: 0.006, wrinkle: 0.005, seed: 3 }), sand, 0, 0.498, 0);
    const add = async (n, s, x, z, { r = 0, y = 0.515, tilt = 0, sq = 1 } = {}) => { try { const o = (await new GLTFLoader().loadAsync(`/room/models/terra/${n}.glb`)).scene, i = new THREE.Group(), q = new THREE.Group(); i.add(o); i.rotation.z = tilt; q.add(i); const b = new THREE.Box3().setFromObject(q, true), z3 = b.getSize(new THREE.Vector3()), k = s / Math.max(z3.x, z3.z), c = b.getCenter(new THREE.Vector3()); i.position.set(-c.x, -b.min.y, -c.z); q.scale.set(k, k * sq, k); const h = new THREE.Group(); h.add(q); h.position.set(x, y, z); h.rotation.y = r; h.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.add(h); return h; } catch { return null; } };   // 못 받으면 그것만 빠진다
    const [wall] = await Promise.all([add('wall', w - 0.06, 0, -d / 2 + 0.05, { y: 0.5, sq: 0.62 }), add('rock1', 0.17, 0.27, -0.09, { r: 0.9, sq: 0.6, y: 0.51 }), add('trunk', 0.34, -0.13, -0.11, { tilt: 1.25, r: 0.25, y: 0.512 }), add('fern', 0.17, -0.31, -0.09, { r: 1 }), add('leaf', 0.17, 0.34, -0.1, { r: 0.6 }), add('plant2', 0.06, 0.1, -0.12)]); if (wall) wall.scale.z = 0.16;
    put(g, cyl(0.05, 0.046, 0.016, 30), std('#8d8378', 0.85), -0.3, 0.528, 0.11); put(g, cyl(0.042, 0.042, 0.003, 30), std('#5f8f96', 0.05), -0.3, 0.536, 0.11); put(g, new THREE.BoxGeometry(w - 0.07, 0.004, d - 0.07), std('#15171a', 0.8, { transparent: true, opacity: 0.35, depthWrite: false }), 0, 0.9, 0).castShadow = false;
    put(g, new THREE.LatheGeometry([[0.012, 0.1], [0.022, 0.095], [0.055, 0.04], [0.064, 0], [0.06, 0], [0.02, 0.09]].map(a => new THREE.Vector2(...a)), 32), std('#2c2f33', 0.35, { metalness: 0.7, side: THREE.DoubleSide }), 0.24, 0.905, -0.04); put(g, new THREE.SphereGeometry(0.026, 18, 12), std('#ffe0a8', 0.4, { emissive: '#ffb860', emissiveIntensity: 1.1 }), 0.24, 0.922, -0.04); return g;
  },
  robot() {
    const g = new THREE.Group(), q = put(g, new THREE.LatheGeometry([[0, 0.01], [0.158, 0.01], [0.17, 0.022], [0.172, 0.068], [0.166, 0.078], [0, 0.08]].map(a => new THREE.Vector2(...a)), 60), E('#f0efec', 0.3)); q.castShadow = false; put(g, new THREE.TorusGeometry(0.171, 0.005, 8, 60), rubber(), 0, 0.04, 0, [PI / 2, 0, 0]); put(g, cyl(0.05, 0.054, 0.024, 40), E('#33363b', 0.35), 0, 0.09, -0.04); put(g, cyl(0.044, 0.044, 0.004, 40), chrome(), 0, 0.104, -0.04); lit(g, rbox(0.05, 0.003, 0.012, 0.001), '#cfe2d8', '#4fe0a0', 0, 0.081, 0.075); return g;
  }
};

// ── 나머지 키즈 가구: 모양은 그대로, 물감처럼 쨍한 색과 번들거림만 실물처럼 차분하게 ──
const calm = new Map(), hsl = {};
function natural(root) {
  root.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return; const m = o.material; if (!m.isMeshStandardMaterial) return;
    if (!calm.has(m)) {
      const c = m.clone(); c.userData = { ...m.userData }; if (m.userData.box === 0.5) c.map = null; c.color.getHSL(hsl);
      if (hsl.s > 0.12 && !m.metalness) c.color.setHSL(hsl.h, hsl.s * (hsl.l > 0.8 ? 0.7 : 0.62), hsl.l * 0.94); if (m.normalMap) c.normalScale = m.normalScale.clone().multiplyScalar(1.25); if (!m.metalness && m.roughness < 0.3) c.roughness = 0.34;
      calm.set(m, c);
    }
    o.material = calm.get(m);
  });
  return root;
}
// 누워 있는 사람이 덮는 이불 (동그란 이불 대신). 크기는 RoomGame.jsx 의 blanketOf 에 맞춘 것
export const quilt = () => { const geometry = soft(0.74, 0.3, 0.98, { r: 0.13, puff: 0.07, wrinkle: 0.016, seed: 9, seg: 26 }); geometry.translate(0, 0.14, 0.16); return { geometry, material: memo('quilt', () => { const m = cloth('#f3e3c4').clone(); m.normalMap = null; return m; }) }; };
// 실사 집의 가구 원본. merged: 이미 boxUV·합치기까지 끝난 것인지
export async function realItem(id, make) {
  if (GLB[id]) return { obj: await product(GLB[id]), merged: true };
  return { obj: MADE[id] ? await MADE[id]() : natural(KIDS[make || id]()), merged: false };
}
