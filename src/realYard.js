// 🌳 실사 단독주택(양평 마당 있는 집): 잔디 마당·데크·나무·울타리 · 나무 현관문 · 벽난로 · 욕조. roomModels.js 의 buildHome 이 real 집에서 불러 쓴다
//  - 나무·덤불·꽃·야외 식탁은 Poly Haven(CC0) 모형을 줄인 것(public/room/models/yard). 못 받으면 그것만 빠진다
//  - 모두 움직이지 않아서 멈춘 화면(stillLayer.js)에 한 번만 그려진다
import * as THREE from 'three';
import { loadGLB } from './glbImages.js';
import { canvasTex, std, fabric, put, rbox, cyl, loadTex, real as scanned, rnd, boxUV } from './roomBase.js';
import { mergeStatic } from './advMerge.js';

const PI = Math.PI, store = new Map();
export const glb = (n) => { if (!store.has(n)) store.set(n, loadGLB(`/room/models/yard/${n}.glb`).then(g => g.scene).catch(e => { store.delete(n); console.warn('마당 모형을 못 받았어요', n, e); return null; })); return store.get(n); };
const iron = () => std('#26282b', 0.55, { metalness: 0.5 });
export const dropYard = () => store.clear();   // 이사할 때: 다음에 쓸 때 다시 불러온다
let lawnT = null, paveT = null;
export const lawnTex = () => lawnT || (lawnT = canvasTex(512, 512, (c, w, h) => {
  const r = rnd(5); c.fillStyle = '#5f7a38'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, R = 30 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, r() > 0.5 ? 'rgba(122,146,70,0.3)' : 'rgba(66,88,40,0.3)'); g.addColorStop(1, 'rgba(90,110,50,0)'); [-w, 0, w].forEach(a => [-h, 0, h].forEach(b => { c.save(); c.translate(a, b); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); c.restore(); })); }
  const col = ['#6f8d40', '#86a050', '#4c6a2c', '#9aac60', '#5b7a34', '#b0b070']; for (let i = 0; i < 9000; i++) { const x = r() * w, y = r() * h, a = r() * 7, l = 4 + r() * 8; c.strokeStyle = col[Math.floor(r() * (r() > 0.85 ? 6 : 5))]; c.globalAlpha = 0.35 + r() * 0.5; c.lineWidth = 0.7 + r() * 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1;
}));
const pave = () => paveT || (paveT = canvasTex(256, 256, (c, w, h) => { const r = rnd(8); c.fillStyle = '#a7a298'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = r() > 0.5 ? 225 : 70; c.fillStyle = `rgba(${v},${v - 4},${v - 12},${r() * 0.2})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } }));

// 모형 놓기: 높이(또는 가로)를 맞추고 바닥에 앉힌다
export const sit = (root, src, size, x, z, { r = 0, by = 'y', tint, y = 0, shadow = true } = {}) => {
  if (!src) return null; const o = src.clone(true), b = new THREE.Box3().setFromObject(o, true), s = b.getSize(new THREE.Vector3()), k = size / s[by], g = new THREE.Group(); o.position.set(by === 'y' && src.userData.trunk ? 0 : -(b.min.x + b.max.x) / 2, -b.min.y, by === 'y' && src.userData.trunk ? 0 : -(b.min.z + b.max.z) / 2);
  o.traverse(q => { if (q.isMesh) { q.castShadow = shadow; q.receiveShadow = true; q.material = q.material.clone(); if (tint) q.material.color.set(tint); q.userData.keep = true; } }); g.add(o); g.scale.setScalar(k); g.position.set(x, y, z); g.rotation.y = r; root.add(g); return g;
};

export function grassBlades(G, [x0, z0, x1, z1], n, rd, skip) {
  // 잔디 잎: 한 포기 = 잎 6장
  const q = new THREE.BufferGeometry(), P = [], C = []; for (let i = 0; i < 6; i++) { const a = rd() * 7, R = rd() * 0.03, px = Math.cos(a * 3) * R, pz = Math.sin(a * 3) * R, h = 0.022 + rd() * 0.022, lx = Math.cos(a + 1) * 0.014, lz = Math.sin(a + 1) * 0.014, w = 0.0034; P.push(px - Math.sin(a) * w, 0, pz + Math.cos(a) * w, px + Math.sin(a) * w, 0, pz - Math.cos(a) * w, px + lx, h, pz + lz); C.push(0.62, 0.62, 0.62, 0.62, 0.62, 0.62, 1.15, 1.15, 1.15); }
  q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const grass = new THREE.InstancedMesh(q, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n), M = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color(), tone = ['#7d9a48', '#8fa957', '#64833a', '#9db063', '#73913f']; let k = 0;
  while (k < n) { const x = x0 + rd() * (x1 - x0), z = z0 + rd() * (z1 - z0); if (skip(x, z)) continue; const s = 0.8 + rd() * 0.7; M.compose(v.set(x, 0, z), Q.setFromEuler(e.set(0, rd() * 7, 0)), sc.set(s, s, s)); grass.setMatrixAt(k, M); grass.setColorAt(k, col.set(tone[Math.floor(rd() * 5)])); k++; }
  grass.receiveShadow = true; grass.frustumCulled = false; grass.userData.keep = true; grass.raycast = () => {}; G.add(grass);
}

// 마당: 집에 붙은 쪽은 나무 데크, 나머지는 잔디. 바깥 두 변(앞·오른쪽)에 나무 울타리와 화단
export async function makeYard({ root, home, r: [x0, z0, x1, z1], solids }) {
  const G = new THREE.Group(); G.userData.keep = true; root.add(G); const rd = rnd(21), deckZ = z0 + 1.25, side = (home.rooms.find(q => q.out).doors.find(q => q[0] === 'l') || [])[1];
  const [tree, bush, table, daisy, peri] = await Promise.all(['tree', 'bush', 'table', 'daisy', 'peri'].map(glb));
  // 데크 (놀이 바닥이라 높이는 잔디와 같다)
  const dw = x1 - x0 - 0.05, U = new THREE.Group(), plank = scanned('oak', '#a8917a', 0.72, 1.1, 1.3), gapM = std('#2e241c', 1), nb = Math.floor((deckZ - z0 - 0.05) / 0.125); G.add(U);
  put(U, new THREE.BoxGeometry(dw, 0.012, nb * 0.125), gapM, x0 + 0.025 + dw / 2, 0.006, z0 + 0.05 + nb * 0.0625).castShadow = false; for (let i = 0; i < nb; i++) put(U, new THREE.BoxGeometry(dw, 0.012, 0.117), plank, x0 + 0.025 + dw / 2, 0.014, z0 + 0.05 + (i + 0.5) * 0.125).castShadow = false;
  // 옆문에서 나오는 디딤돌
  const stones = []; if (side != null) { const m = std('#ffffff', 0.9, { map: pave() }); for (let i = 0; i < 4; i++) { const x = x0 + 0.42 + i * 0.62, z = side - (i > 1 ? (i - 1) * 0.34 : 0); stones.push([x, z]); const s = put(U, rbox(0.46, 0.02, 0.4, 0.012), m, x, 0.004, z, [0, (rd() - 0.5) * 0.25, 0]); s.castShadow = false; } }
  grassBlades(G, [x0 + 0.06, deckZ + 0.03, x1 - 0.08, z1 - 0.07], 3400, rd, (x, z) => stones.some(([a, b]) => Math.abs(x - a) < 0.24 && Math.abs(z - b) < 0.21));
  // 나무 울타리
  const wood = scanned('oak', '#a88e74', 0.75, 0.9, 1.1), F = U, H = 0.74, slat = (len, x, z, turn) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; for (let i = 0; i < 5; i++) put(g, new THREE.BoxGeometry(len, 0.115, 0.018), wood, 0, 0.105 + i * 0.132, 0); const c = Math.round(len / 1.35); for (let i = 0; i <= c; i++) put(g, new THREE.BoxGeometry(0.07, H + 0.02, 0.07), wood, -len / 2 + 0.035 + (len - 0.07) * i / c, H / 2, -0.03); put(g, new THREE.BoxGeometry(len + 0.02, 0.025, 0.1), wood, 0, H + 0.01, -0.02); F.add(g); };
  slat(x1 - x0 - 0.04, (x0 + x1) / 2, z1 - 0.06, PI); slat(z1 - z0 - 0.06, x1 - 0.06, (z0 + z1) / 2, -PI / 2);
  // 나무 · 덤불 · 꽃 · 야외 식탁
  if (tree) tree.userData.trunk = true; (home.trees || []).forEach(([x, z]) => { sit(G, tree, 2.9, x, z, { r: 2.2, tint: '#ffffff' }); solids.push({ x, z, hw: 0.16, hd: 0.16 }); });
  const soil = std('#5a4431', 1), bed = (x, z, a, b) => { const o = put(U, cyl(1, 1, 0.03, 40), soil, x, 0.004, z); o.scale.set(a, 1, b); o.castShadow = false; }; bed(x1 - 0.55, z1 - 0.34, 0.5, 0.24); bed(x0 + 1.2, z1 - 0.3, 1.0, 0.19); bed((x0 + x1) / 2 + 0.45, z1 - 0.28, 0.62, 0.16);
  sit(G, bush, 1.5, x0 + 1.15, z1 - 0.34, { by: 'x', r: 0.1, tint: '#eef4d8' });
  [[x0 + 0.5, z1 - 0.26], [x0 + 1.9, z1 - 0.3], [x0 + 2.85, z1 - 0.26], [x0 + 3.15, z1 - 0.3], [x0 + 3.45, z1 - 0.25], [x0 + 2.65, z1 - 0.34], [x0 + 0.34, z1 - 0.36], [x0 + 2.1, z1 - 0.24], [x1 - 0.85, z1 - 0.28], [x1 - 0.3, z1 - 0.36]].forEach(([x, z], i) => sit(G, i % 2 ? daisy : peri, i % 2 ? 0.44 : 0.36, x, z, { by: i % 2 ? 'x' : 'y', r: i * 1.3, y: 0.015, tint: '#ffffff' }));
  if (sit(G, table, 1.5, x1 - 0.95, z0 + 0.55, { by: 'z', r: PI / 2 })) solids.push({ x: x1 - 0.95, z: z0 + 0.55, hw: 0.78, hd: 0.34 });
  boxUV(U); mergeStatic(U);   // 널·울타리·흙을 재질별로 한 덩어리로
}

// 단독주택 현관: 나무 문 + 세로 유리 + 긴 손잡이
export function woodFront({ left, u, root, x, keeps, white }) {
  const wood = scanned('oak', '#86694f', 0.5, 0.7, 1), dark = iron(), glass = std('#c9dce0', 0.12);
  put(left, rbox(0.99, 2.13, 0.06, 0.006), white, u, 1.065, 0.0); for (let i = 0; i < 6; i++) put(left, rbox(0.141, 2.04, 0.05, 0.005), wood, u - 0.3575 + i * 0.143, 1.03, 0.016);
  put(left, rbox(0.15, 1.35, 0.03, 0.004), dark, u - 0.2, 1.2, 0.032); put(left, rbox(0.115, 1.31, 0.012, 0.003), glass, u - 0.2, 1.2, 0.046); [0.33, 0, -0.33].forEach(k => put(left, new THREE.BoxGeometry(0.12, 0.012, 0.016), dark, u - 0.2, 1.2 + k, 0.049));
  put(left, cyl(0.013, 0.013, 0.7, 14), dark, u + 0.33, 1.08, 0.095); [0.8, 1.36].forEach(y => put(left, cyl(0.008, 0.008, 0.055, 10), dark, u + 0.33, y, 0.068, [PI / 2, 0, 0])); put(left, cyl(0.026, 0.026, 0.012, 20), dark, u + 0.33, 1.52, 0.046, [PI / 2, 0, 0]);
  const t = pave().clone(); t.repeat.set(0.9, 1.3); t.needsUpdate = true; const hall = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.2), std('#e6e0d6', 0.7, { map: t, polygonOffset: true, polygonOffsetFactor: -1.2 })); hall.rotation.x = -PI / 2; hall.position.set(x + 0.39, 0.002, -u); hall.receiveShadow = true; root.add(hall);
  const mat = new THREE.Mesh(rbox(0.46, 0.014, 0.74, 0.005), fabric('#9a7f5c')); mat.position.set(x + 0.38, 0.009, -u); mat.receiveShadow = true; root.add(mat); keeps.push({ x: x + 0.3, z: -u, hw: 0.28, hd: 0.42 });
}

// 벽난로: 벽돌 굴뚝 + 굵은 나무 선반 + 검은 쇠 화구. 불꽃 판을 돌려준다
export function realFire(g, h) {
  const t = loadTexSoon(), brick = std('#d8cfc6', 0.92, t), bk = (w, h2, d, x, y, z) => { const q = new THREE.BoxGeometry(w, h2, d), p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) { const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z, sd = Math.abs(n.getX(i)) > 0.5; uv.setXY(i, (sd ? Z : X) / 1.1, (Math.abs(n.getY(i)) > 0.5 ? Z : Y) / 1.1); } put(g, q, brick, x, y, z); }, beam = scanned('oak', '#7f654d', 0.7, 0.8, 1.3), dark = std('#14100d', 1), fe = iron(), stone = std('#8b857c', 0.85, { map: pave() });
  bk(0.36, 1.06, 0.34, -0.57, 0.62, 0.17); bk(0.36, 1.06, 0.34, 0.57, 0.62, 0.17); bk(0.78, 0.34, 0.34, 0, 0.98, 0.17); bk(1.3, h - 1.26, 0.28, 0, 1.26 + (h - 1.26) / 2, 0.14);
  put(g, new THREE.BoxGeometry(0.8, 0.74, 0.02), dark, 0, 0.45, 0.06); [-0.39, 0.39].forEach(x => put(g, new THREE.BoxGeometry(0.02, 0.74, 0.28), dark, x, 0.45, 0.2)); put(g, rbox(1.72, 0.09, 0.56, 0.008), stone, 0, 0.045, 0.28);
  put(g, rbox(1.74, 0.13, 0.42, 0.014), beam, 0, 1.21, 0.22); [-0.395, 0.395].forEach(x => put(g, new THREE.BoxGeometry(0.03, 0.74, 0.02), fe, x, 0.45, 0.345)); put(g, new THREE.BoxGeometry(0.82, 0.03, 0.02), fe, 0, 0.815, 0.345);
  const bark = std('#3a281c', 1), end = std('#a9835a', 0.9); [[-0.1, 0.17, 0.24, 0.06, 0.15], [0.09, 0.175, 0.16, -0.1, 0.9], [0.02, 0.255, 0.2, 0.12, 2.1]].forEach(([x, y, z, tilt, a]) => { const l = new THREE.Group(); l.position.set(x, y, z); l.rotation.set(0, a * 0.25 - 0.2, PI / 2 + tilt); put(l, cyl(0.048, 0.053, 0.5, 14), bark); [-0.2515, 0.2515].forEach(k => put(l, cyl(0.041, 0.041, 0.002, 14), end, 0, k, 0)); g.add(l); });
  [-0.24, 0.24].forEach(x => { put(g, rbox(0.022, 0.022, 0.3, 0.004), fe, x, 0.11, 0.2); put(g, rbox(0.022, 0.2, 0.022, 0.004), fe, x, 0.19, 0.345); });
  const glow = canvasTex(64, 64, (c, q) => { const k = c.createRadialGradient(q / 2, q * 0.7, 0, q / 2, q * 0.7, q * 0.6); k.addColorStop(0, 'rgba(255,140,50,0.75)'); k.addColorStop(1, 'rgba(255,90,20,0)'); c.fillStyle = k; c.fillRect(0, 0, q, q); }, { repeat: false }), gl = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.7), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, toneMapped: false })); gl.position.set(0, 0.45, 0.075); gl.userData.keep = true; g.add(gl);
  const fl = canvasTex(256, 256, (c, q) => {   // 여러 갈래 불꽃을 겹쳐 부드럽게
    c.globalCompositeOperation = 'lighter'; const r = rnd(17); for (let i = 0; i < 46; i++) { const x = q * (0.5 + (r() - 0.5) * 0.62), hh = q * (0.34 + r() * 0.56) * (1 - Math.abs(x / q - 0.5) * 1.3), w = 7 + r() * 16, s = (r() - 0.5) * 30, gr = c.createLinearGradient(0, q, 0, q - hh); gr.addColorStop(0, 'rgba(255,190,90,0.30)'); gr.addColorStop(0.45, 'rgba(255,120,30,0.24)'); gr.addColorStop(1, 'rgba(200,40,5,0)'); c.fillStyle = gr; c.filter = 'blur(2px)'; c.beginPath(); c.moveTo(x - w, q); c.bezierCurveTo(x - w * 1.2, q - hh * 0.4, x + s - w * 0.3, q - hh * 0.6, x + s, q - hh); c.bezierCurveTo(x + s + w * 0.3, q - hh * 0.6, x + w * 1.2, q - hh * 0.4, x + w, q); c.fill(); }
  }, { repeat: false }), fire = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.5), new THREE.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false, toneMapped: false })); fire.position.set(0, 0.42, 0.3); g.add(fire); return fire;
}
let brickT = null; export const brickSkin = () => brickT || {};
// 벽돌 무늬를 실제 크기(1.1m)로 입힌 상자
export const brickUV = (q, mat, x, y, z) => { const p = q.attributes.position, n = q.attributes.normal, uv = q.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i) + x) / 1.1, (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i) + y) / 1.1); const m = new THREE.Mesh(q, mat); m.position.set(x, y, z); m.receiveShadow = true; return m; };
const loadTexSoon = () => brickT || {};
export const yardReady = async () => { if (!brickT) { const [map, normalMap, roughnessMap] = await Promise.all([loadTex('brick_wall_003_diff.jpg', { srgb: true }), loadTex('brick_wall_003_nor.jpg'), loadTex('brick_wall_003_rough.jpg')]); brickT = { map, normalMap, roughnessMap }; } };

// 욕조 · 세면장 (크기·자리는 예전 욕실과 같다). 물 높이 0.42
export function realTub(g) {
  const B = 1.35, cx = B / 2 + 0.06, sx = B + 0.5, pot = std('#fbfbf9', 0.1), st = std('#b9bdc2', 0.25, { metalness: 0.92 }), oak = scanned('oak', '#ffffff', 0.5, 0.8, 0.9), top = std('#efece6', 0.25), tile = std('#e4e1da', 0.3), wet = std('#cfe3e8', 0.05, { transparent: true, opacity: 0.85 });
  const rr = (s, a, b, r) => { s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5); return s; };
  const rim = rr(new THREE.Shape(), B / 2, 0.36, 0.03); rim.holes.push(rr(new THREE.Path(), B / 2 - 0.08, 0.28, 0.16)); put(g, new THREE.ExtrudeGeometry(rim, { depth: 0.04, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 4, curveSegments: 20 }), pot, cx, 0.49, 0.37).rotation.x = -PI / 2;
  put(g, new THREE.BoxGeometry(B - 0.01, 0.49, 0.02), pot, cx, 0.245, 0.715); [-1, 1].forEach(k => put(g, new THREE.BoxGeometry(0.02, 0.49, 0.7), pot, cx + k * (B / 2 - 0.015), 0.245, 0.37)); put(g, new THREE.BoxGeometry(B, 1.1, 0.012), tile, cx, 1.06, 0.006);
  const w = new THREE.Mesh(new THREE.ShapeGeometry(rr(new THREE.Shape(), B / 2 - 0.07, 0.29, 0.16)), wet); w.rotation.x = -PI / 2; w.position.set(cx, 0.45, 0.37); g.add(w); put(g, new THREE.BoxGeometry(B - 0.1, 0.02, 0.6), pot, cx, 0.3, 0.37);
  put(g, rbox(0.2, 0.05, 0.05, 0.015), st, cx + 0.42, 0.68, 0.05); put(g, cyl(0.012, 0.012, 0.1, 12), st, cx + 0.42, 0.66, 0.11, [PI / 2, 0, 0]); put(g, cyl(0.01, 0.01, 0.85, 12), st, cx + 0.42, 1.15, 0.045); put(g, cyl(0.055, 0.03, 0.03, 24), st, cx + 0.42, 1.55, 0.1, [0.5, 0, 0]);
  put(g, rbox(0.56, 0.42, 0.4, 0.006), oak, sx, 0.31, 0.22); [-0.14, 0.14].forEach(k => { put(g, rbox(0.27, 0.4, 0.016, 0.003), oak, sx + k, 0.31, 0.428); put(g, rbox(0.1, 0.01, 0.014, 0.003), st, sx + k, 0.47, 0.442); }); put(g, rbox(0.6, 0.035, 0.45, 0.006), top, sx, 0.54, 0.235); put(g, cyl(0.17, 0.13, 0.1, 40), pot, sx, 0.605, 0.25); put(g, cyl(0.15, 0.15, 0.004, 36), std('#dfe9ea', 0.08), sx, 0.654, 0.25);
  put(g, cyl(0.013, 0.015, 0.22, 16), st, sx, 0.66, 0.06); put(g, cyl(0.01, 0.01, 0.12, 12), st, sx, 0.765, 0.11, [PI / 2, 0, 0]); put(g, rbox(0.5, 0.66, 0.018, 0.006), std('#2c2e31', 0.4), sx, 1.26, 0.012); put(g, new THREE.PlaneGeometry(0.475, 0.635), std('#dfe8ec', 0.05, { metalness: 0.75 }), sx, 1.26, 0.0225);
  put(g, cyl(0.026, 0.028, 0.12, 18), std('#c98f5a', 0.3), sx + 0.22, 0.617, 0.1); put(g, rbox(0.18, 0.05, 0.26, 0.02), fabric('#e9e2d5'), cx - 0.5, 0.56, 0.37); return { cx, sx, B };
}
