// 🏘️ 실사 타운하우스(용인 타운하우스): 벽돌 담장 테라스 · 현관과 신발 벤치 · 대리석 조리대 섬과 매달린 등. roomModels.js 의 buildHome 이 home.town 인 집에서 불러 쓴다
//  - 나무·덤불·꽃·야외 식탁은 양평집 마당과 같은 모형(Poly Haven, CC0)
import * as THREE from 'three';
import { canvasTex, std, fabric, put, rbox, cyl, loadTex, real as scanned, rnd, boxUV } from './roomBase.js';
import { mergeStatic } from './advMerge.js';
import { glb, sit, lawnTex, brickUV, brickSkin, grassBlades } from './realYard.js';

const PI = Math.PI, black = () => std('#232528', 0.5, { metalness: 0.45 }), steel = () => std('#b4b8bd', 0.3, { metalness: 0.92 });
// 두 점 사이에 늘어진 전구 줄
export const garland = (g, a, b, n, wire, bulb, cap) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), at = (k) => { const p = A.clone().lerp(B, k); p.y -= Math.sin(k * PI) * 0.2; return p; }, c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8)));
  put(g, new THREE.TubeGeometry(c, 28, 0.006, 5), wire, 0, 0, 0).castShadow = false; for (let i = 1; i < n; i++) { const p = at(i / n); put(g, cyl(0.013, 0.013, 0.04, 8), cap, p.x, p.y - 0.022, p.z).castShadow = false; put(g, new THREE.SphereGeometry(0.03, 12, 9), bulb, p.x, p.y - 0.064, p.z).castShadow = false; }
};

// 테라스: 뒤·왼쪽은 벽돌 담장과 유리 난간, 석재 바닥에 잔디 한 조각 · 나무 화분 · 모래 놀이터 · 야외 식탁
export async function townTerrace({ root, home, r: [x0, z0, x1, z1], solids, low }) {
  const G = new THREE.Group(), U = new THREE.Group(), B = new THREE.Group(); G.userData.keep = true; root.add(G); G.add(U, B); const rd = rnd(33), [tree, bush, table, daisy, peri, sandN] = await Promise.all([...['tree', 'bush', 'table', 'daisy', 'peri'].map(glb), loadTex('terra_sand_nor.jpg')]), sandD = await loadTex('terra_sand_diff.jpg', { srgb: true });
  const brick = std('#ead9cd', 0.9, brickSkin()), stone = std('#d8d4cc', 0.7), fe = black(), glass = std('#cfe2e6', 0.05, { transparent: true, opacity: 0.16, depthWrite: false }), cedar = scanned('oak', '#a07a56', 0.68, 0.9, 1.1), soil = std('#4a382a', 1);
  // 담장: 안쪽에 벽돌을 붙이고 돌을 얹은 뒤 유리 난간
  const rail = (len, x, z, turn) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; B.add(g); g.add(brickUV(new THREE.BoxGeometry(len, low, 0.04), brick, 0, low / 2, 0.02));
    const q = new THREE.Group(); q.position.copy(g.position); q.rotation.y = turn; U.add(q); put(q, rbox(len - 0.08, 0.045, 0.24, 0.008), stone, turn ? 0.04 : -0.04, low + 0.022, -0.05);
    const n = Math.round(len / 1.15); for (let i = 0; i <= n; i++) put(q, new THREE.BoxGeometry(0.03, 0.46, 0.03), fe, -len / 2 + 0.03 + (len - 0.06) * i / n, low + 0.27, -0.06); put(q, rbox(len, 0.03, 0.05, 0.008), fe, 0, low + 0.5, -0.06); put(q, new THREE.BoxGeometry(len - 0.06, 0.37, 0.008), glass, 0, low + 0.265, -0.06).castShadow = false;
  };
  rail(x1 - x0, (x0 + x1) / 2, z0, 0); rail(z1 - z0, x0, (z0 + z1) / 2, PI / 2);
  // 잔디 한 조각과 쇠 테두리
  const a0 = x0 + 0.06, a1 = x0 + 1.62, b0 = z0 + 0.62, b1 = z1 - 0.1, lawn = new THREE.Mesh(new THREE.PlaneGeometry(a1 - a0, b1 - b0), std('#ffffff', 1, { map: (() => { const t = lawnTex().clone(); t.repeat.set((a1 - a0) / 1.9, (b1 - b0) / 1.9); t.needsUpdate = true; return t; })(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); lawn.rotation.x = -PI / 2; lawn.position.set((a0 + a1) / 2, 0.005, (b0 + b1) / 2); lawn.receiveShadow = true; G.add(lawn);
  put(U, new THREE.BoxGeometry(0.018, 0.03, b1 - b0), fe, a1, 0.014, (b0 + b1) / 2).castShadow = false; put(U, new THREE.BoxGeometry(a1 - a0, 0.03, 0.018), fe, (a0 + a1) / 2, 0.014, b1).castShadow = false;
  // 모래 놀이터: 삼나무 틀 · 모래 · 양동이와 삽
  const sx = x0 + 0.66, sz = z1 - 0.66, W = 0.96; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([i, j]) => put(U, rbox(i ? 0.08 : W, 0.15, i ? W - 0.16 : 0.08, 0.008), cedar, sx + i * (W / 2 - 0.04), 0.075, sz + j * (W / 2 - 0.04)));
  const sg = new THREE.PlaneGeometry(W - 0.16, W - 0.16, 22, 22), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, Math.sin(x * 15 + 1) * Math.cos(y * 12) * 0.009 + 0.05 * Math.exp(-((x + 0.16) ** 2 + (y - 0.14) ** 2) / 0.012)); } sg.computeVertexNormals(); const sand = new THREE.Mesh(sg, std('#ffffff', 1, { map: sandD, normalMap: sandN })); sand.material.color.setRGB(2.3, 2.15, 1.85); sand.rotation.x = -PI / 2; sand.position.set(sx, 0.095, sz); sand.receiveShadow = true; G.add(sand);
  const toy = std('#d9796a', 0.45), toy2 = std('#7ba7b8', 0.45); put(U, cyl(0.062, 0.046, 0.1, 26), toy, sx + 0.2, 0.15, sz - 0.12); put(U, new THREE.TorusGeometry(0.056, 0.005, 8, 24, PI), std('#f3f0ea', 0.5), sx + 0.2, 0.198, sz - 0.12, [0.5, 0.4, 0]); put(U, cyl(0.007, 0.007, 0.17, 10), toy2, sx + 0.08, 0.125, sz + 0.2, [PI / 2, 0, 0.7]); put(U, rbox(0.06, 0.012, 0.075, 0.006), toy2, sx + 0.16, 0.118, sz + 0.27, [0, -0.7, 0]);
  solids.push({ x: sx, z: sz, hw: W / 2, hd: W / 2 });
  // 뒤쪽 담장 앞 나무 화분 (판재를 가로로 댄 상자)
  const pot = (cx, cz, w, d, H) => { const n = Math.round(H / 0.1); put(U, new THREE.BoxGeometry(w - 0.03, H - 0.03, d - 0.03), fe, cx, H / 2, cz); for (let i = 0; i < n; i++) { const y = H / n * (i + 0.5); [-1, 1].forEach(k => { put(U, new THREE.BoxGeometry(w, H / n - 0.01, 0.02), cedar, cx, y, cz + k * (d / 2 - 0.01)); put(U, new THREE.BoxGeometry(0.02, H / n - 0.01, d), cedar, cx + k * (w / 2 - 0.01), y, cz); }); } put(U, new THREE.BoxGeometry(w - 0.05, 0.01, d - 0.05), soil, cx, H - 0.022, cz); solids.push({ x: cx, z: cz, hw: w / 2, hd: d / 2 }); };
  pot(x0 + 0.34, z0 + 0.34, 0.56, 0.54, 0.46); pot(x0 + 1.24, z0 + 0.29, 1.16, 0.42, 0.34);
  if (tree) tree.userData.trunk = true; sit(G, tree, 2.35, x0 + 0.34, z0 + 0.34, { r: 2.2, y: 0.42, tint: '#ffffff' });
  sit(G, bush, 0.95, x0 + 1.2, z0 + 0.27, { by: 'x', r: 0.1, y: 0.3, tint: '#eef4d8' });
  [[x0 + 0.78, z0 + 0.34], [x0 + 1.68, z0 + 0.34], [x0 + 1.5, z0 + 0.4], [x0 + 0.95, z0 + 0.42], [x0 + 1.2, z0 + 0.43]].forEach(([x, z], i) => sit(G, i % 2 ? daisy : peri, i % 2 ? 0.34 : 0.28, x, z, { by: i % 2 ? 'x' : 'y', r: i * 1.3, y: 0.315, tint: '#ffffff' }));
  if (sit(G, table, 1.4, x1 - 0.82, z0 + 0.5, { by: 'z', r: PI / 2 })) solids.push({ x: x1 - 0.82, z: z0 + 0.5, hw: 0.73, hd: 0.34 });
  grassBlades(G, [a0 + 0.02, b0 + 0.02, a1 - 0.03, b1 - 0.03], 1500, rd, (x, z) => Math.abs(x - sx) < W / 2 + 0.01 && Math.abs(z - sz) < W / 2 + 0.01);
  // 기둥 셋과 전구 줄
  const H = 2.25, P = [[x0 + 0.05, z1 - 0.07], [x0 + 0.05, z0 + 0.05], [x1 - 0.07, z0 + 0.05]], bulb = new THREE.MeshBasicMaterial({ color: '#ffe3ac', toneMapped: false }); P.forEach(([x, z]) => put(U, new THREE.BoxGeometry(0.04, H, 0.04), fe, x, H / 2, z));
  const top = (i) => [P[i][0], H - 0.03, P[i][1]]; garland(U, top(0), top(1), 8, fe, bulb, fe); garland(U, top(1), top(2), 9, fe, bulb, fe); garland(U, top(0), top(2), 12, fe, bulb, fe);
  boxUV(U); mergeStatic(U); mergeStatic(B);
}

// 테라스와 거실 사이 유리벽 한 칸 (g 안에 x 를 따라 선다. y0 부터 h 까지)
const pane = () => std('#d5e6ea', 0.05, { transparent: true, opacity: 0.1, depthWrite: false });
export function glassWall(g, len, h, y0) {
  const fe = black(), H = h - y0, n = Math.max(1, Math.round(len / 1.1)), u = new THREE.Group(); g.add(u); put(u, new THREE.BoxGeometry(len, H, 0.012), pane(), 0, y0 + H / 2, 0).castShadow = false;
  put(u, new THREE.BoxGeometry(len, 0.05, 0.07), fe, 0, h - 0.025, 0); put(u, new THREE.BoxGeometry(len, 0.05, 0.07), fe, 0, y0 + 0.025, 0); if (!y0) for (let i = 0; i <= n; i++) put(u, new THREE.BoxGeometry(0.04, h - 0.1, 0.06), fe, -len / 2 + 0.02 + (len - 0.04) * i / n, h / 2, 0); return u;
}
// 테라스로 나가는 유리문 (W×H, 경첩이 x=0)
export function glassDoor(W, H) {
  const g = new THREE.Group(), fe = black(); [[0.03, H / 2, 0.06, H], [W - 0.03, H / 2, 0.06, H], [W / 2, 0.05, W, 0.1], [W / 2, H - 0.03, W, 0.06]].forEach(([x, y, w, h]) => put(g, new THREE.BoxGeometry(w, h, 0.036), fe, x, y + 0.01, 0));
  put(g, new THREE.BoxGeometry(W - 0.1, H - 0.14, 0.01), pane(), W / 2, H / 2 + 0.03, 0).castShadow = false; [-1, 1].forEach(k => { put(g, cyl(0.009, 0.009, 0.4, 10), steel(), W - 0.03, 1.0, k * 0.05); [0.83, 1.17].forEach(y => put(g, cyl(0.006, 0.006, 0.04, 8), steel(), W - 0.03, y, k * 0.032, [PI / 2, 0, 0])); }); return g;
}

// 현관: 남색 나무 문 + 세로 유리 옆창 + 육각 타일 바닥 · 옆에는 나무 살 벽과 신발 벤치
const hexT = () => canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#b9b4aa'; c.fillRect(0, 0, w, h); const r = rnd(9), R = w / 16 / Math.sqrt(3) * 2 * 0.5 * 2, dx = w / 8, dy = h / 8; for (let j = -1; j <= 8; j++) for (let i = -1; i <= 8; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * dx + dx / 2, y = j * dy + dy / 2, ii = (i + 8) % 8, jj = (j + 8) % 8, dark = jj % 4 === 1 && ii % 4 === 1 || jj % 4 === 3 && ii % 4 === 3; c.fillStyle = dark ? '#3a4148' : ['#f2efe8', '#edeae2', '#f5f3ed'][Math.floor(r() * 3)]; c.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 3 * k + PI / 6; c.lineTo(x + Math.cos(a) * (R - 2.5), y + Math.sin(a) * (R - 2.5) * 0.87); } c.closePath(); c.fill(); }
});
export function townFront({ left, u, root, x, keeps, white, solid, block, spot, home }) {
  const door = std(home.front, 0.42), dark = black(), m = steel(), glass = std('#c9dce0', 0.12);
  put(left, rbox(1.0, 2.13, 0.06, 0.006), dark, u, 1.065, 0.0); put(left, rbox(0.7, 2.05, 0.05, 0.005), door, u + 0.11, 1.03, 0.018); for (let i = 1; i < 6; i++) put(left, new THREE.BoxGeometry(0.7, 0.008, 0.003), dark, u + 0.11, 0.02 + i * 0.342, 0.0435);
  put(left, rbox(0.17, 2.0, 0.014, 0.003), glass, u - 0.37, 1.03, 0.034); [0.7, 1.37].forEach(y => put(left, new THREE.BoxGeometry(0.18, 0.016, 0.02), dark, u - 0.37, y, 0.038));
  put(left, rbox(0.07, 0.27, 0.028, 0.012), std('#101215', 0.12), u + 0.37, 1.14, 0.056); put(left, cyl(0.012, 0.012, 0.62, 14), m, u - 0.14, 1.06, 0.1); [0.8, 1.32].forEach(y => put(left, cyl(0.008, 0.008, 0.055, 10), m, u - 0.14, y, 0.072, [PI / 2, 0, 0]));
  const t = hexT(); t.repeat.set(1.1, 1.75); const hall = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.36), std('#ffffff', 0.42, { map: t, polygonOffset: true, polygonOffsetFactor: -1.2 })); hall.rotation.x = -PI / 2; hall.position.set(x + 0.43, 0.002, -u); hall.receiveShadow = true; root.add(hall); put(root, new THREE.BoxGeometry(0.02, 0.012, 1.36), m, x + 0.87, 0.006, -u);
  const mat = new THREE.Mesh(rbox(0.46, 0.014, 0.74, 0.005), fabric('#6f7b80')); mat.position.set(x + 0.4, 0.009, -u); mat.receiveShadow = true; root.add(mat); keeps.push({ x: x + 0.3, z: -u, hw: 0.28, hd: 0.42 });
  // 신발 벤치: 나무 살 벽 · 옷걸이 · 아기 신발
  const [bz, W] = (home.town || home.villa).bench, v = -bz, oak = scanned('oak', '#d2b48d', 0.55, 0.9, 1), deep = std('#5a4836', 0.9), F = spot('l', bz), brass = std('#b8935a', 0.35, { metalness: 0.85 });
  put(left, new THREE.BoxGeometry(W, 1.72, 0.014), deep, v, 0.95, 0.008); const n = Math.round(W / 0.05); for (let i = 0; i < n; i++) put(left, new THREE.BoxGeometry(0.03, 1.72, 0.02), oak, v - W / 2 + W / n * (i + 0.5), 0.95, 0.024);
  put(left, rbox(W, 0.05, 0.38, 0.008), oak, v, 0.42, 0.2); [-1, 1].forEach(k => put(left, rbox(0.04, 0.4, 0.36, 0.006), oak, v + k * (W / 2 - 0.02), 0.2, 0.19)); put(left, rbox(W - 0.08, 0.025, 0.34, 0.005), oak, v, 0.15, 0.19); put(left, rbox(W - 0.1, 0.05, 0.34, 0.022), fabric('#c9c3b6'), v, 0.468, 0.2);
  [-0.36, -0.12, 0.12, 0.36].forEach(k => { put(left, cyl(0.016, 0.016, 0.02, 16), brass, v + k * W, 1.42, 0.045, [PI / 2, 0, 0]); put(left, cyl(0.007, 0.007, 0.06, 10), brass, v + k * W, 1.42, 0.07, [PI / 2, 0, 0]); put(left, new THREE.SphereGeometry(0.014, 12, 8), brass, v + k * W, 1.42, 0.1); });
  [[-0.3, '#e9e4da'], [0.02, '#d9a59b'], [0.3, '#7f95a3']].forEach(([k, c]) => [-0.045, 0.045].forEach(e => { const s = std(c, 0.7); const o = put(left, new THREE.SphereGeometry(0.05, 18, 12), s, v + k + e, 0.2, 0.25); o.scale.set(0.62, 0.72, 1.25); put(left, rbox(0.066, 0.014, 0.13, 0.006), std('#f4f1ea', 0.7), v + k + e, 0.172, 0.25); }));
  solid(F, 0, 0.19, W / 2, 0.2); block(F, -W / 2, W / 2, 0, 1.85);
}

// 밤에 켜지는 불빛: 전구 줄·매달린 등 아래에 번지는 노란 빛 [x, z, 가로, 세로, 높이, 세기]
export function nightGlow(root, home, [x0, z0, x1, z1]) {
  const t = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); [[0, 1], [0.35, 0.55], [0.7, 0.14], [1, 0]].forEach(([q, a]) => g.addColorStop(q, `rgba(255,190,105,${a})`)); c.fillStyle = g; c.fillRect(0, 0, w, w); }, { repeat: false }), G = new THREE.Group(), [ix, iz, K] = home.island; G.userData.keep = true; root.add(G);
  [[(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0 - 0.1, z1 - z0 - 0.1, 0.05, 0.42], [ix, iz, K + 0.08, 0.7, 0.906, 0.5], [ix, iz + 0.35, K + 2.2, 2.4, 0.006, 0.3]].forEach(([x, z, w, d, y, o]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.renderOrder = 1; m.raycast = () => {}; G.add(m); });
  G.visible = false; return G;
}

// 조리대 섬: 옆까지 흘러내린 대리석 · 짙은 초록 나무 문 · 등받이 없는 의자 둘 · 매달린 등 셋
const marbleT = () => canvasTex(1024, 512, (c, w, h) => {
  c.fillStyle = '#f1efeb'; c.fillRect(0, 0, w, h); const r = rnd(71); for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, R = 40 + r() * 130, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(190,188,186,0.16)'); g.addColorStop(1, 'rgba(190,188,186,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let i = 0; i < 15; i++) { let x = r() * w, y = r() * h, a = 0.5 + r() * 0.5; for (let k = 0; k < 46; k++) { a += (r() - 0.5) * 0.5; const nx = x + Math.cos(a) * 13, ny = y + Math.sin(a) * 13; c.strokeStyle = `rgba(${i % 4 ? '128,128,132' : '170,148,118'},${(i < 5 ? 0.5 : 0.2) * (0.4 + r() * 0.6)})`; c.lineWidth = (i < 5 ? 2.4 : 1) * (0.4 + r()); c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; } }
});
export function townIsland({ root, home, h, solids }) {
  const [x, z, K] = home.island, g = new THREE.Group(), D = 0.72, W = K + 0.1; g.position.set(x, 0, z); root.add(g);
  const mt = marbleT(), top = std('#ffffff', 0.2, { map: mt }), body = std(home.isle || '#50625a', 0.5), dark = black(), brass = std('#b8935a', 0.32, { metalness: 0.88 }), oak = scanned('oak', '#c9a77e', 0.55, 0.9, 1); top.userData.box = 1.5;
  put(g, rbox(W, 0.045, D, 0.006), top, 0, 0.88, 0); [-1, 1].forEach(k => put(g, rbox(0.045, 0.86, D, 0.006), top, k * (W / 2 - 0.0225), 0.43, 0));
  put(g, new THREE.BoxGeometry(W - 0.09, 0.78, 0.44), body, 0, 0.47, -0.08); put(g, new THREE.BoxGeometry(W - 0.09, 0.08, 0.4), dark, 0, 0.04, -0.08);
  const n = Math.round(K / 0.5), w = (W - 0.1) / n; for (let i = 0; i < n; i++) { const a = -W / 2 + 0.05 + w * (i + 0.5); [[-0.302, -1], [0.142, 1]].forEach(([q, s]) => { put(g, rbox(w - 0.008, 0.74, 0.016, 0.003), body, a, 0.47, q); [[0, 0.33, w - 0.1, 0.012], [0, -0.33, w - 0.1, 0.012], [-(w / 2 - 0.05), 0, 0.012, 0.66], [w / 2 - 0.05, 0, 0.012, 0.66]].forEach(([e, f, l, t]) => put(g, new THREE.BoxGeometry(l, t, 0.008), body, a + e, 0.47 + f, q + s * 0.01)); }); put(g, rbox(0.1, 0.012, 0.014, 0.004), brass, a, 0.76, -0.325); }
  // 과일 접시
  put(g, cyl(0.16, 0.085, 0.065, 36), std('#ece7de', 0.35), K * 0.26, 0.935, 0); [[-0.055, 0.01, '#e3b53c'], [0.05, 0.04, '#b8433a'], [0.012, -0.06, '#7f9c45'], [0.0, 0.0, '#cf6f3c']].forEach(([a, b, k], i) => put(g, new THREE.SphereGeometry(0.043, 20, 14), std(k, 0.42), K * 0.26 + a, 0.985 + (i === 3 ? 0.045 : 0), b));
  // 의자 둘
  [-K * 0.25, K * 0.25].forEach(a => { const s = new THREE.Group(); s.position.set(a, 0, 0.44); g.add(s); put(s, cyl(0.165, 0.155, 0.04, 36), oak, 0, 0.62, 0); [0, 1, 2, 3].forEach(i => { const q = PI / 4 + i * PI / 2; put(s, cyl(0.011, 0.011, 0.62, 10), dark, Math.cos(q) * 0.145, 0.305, Math.sin(q) * 0.145, [-Math.sin(q) * 0.1, 0, Math.cos(q) * 0.1]); }); put(s, new THREE.TorusGeometry(0.147, 0.008, 8, 36), dark, 0, 0.22, 0, [PI / 2, 0, 0]); });
  // 매달린 등
  const warm = new THREE.MeshBasicMaterial({ color: '#ffe9c0', toneMapped: false }), shell = std('#2b2e31', 0.45, { side: THREE.DoubleSide, metalness: 0.3 }); [-0.34, 0, 0.34].forEach(k => { const a = k * K, y = 1.78; put(g, cyl(0.004, 0.004, h - y - 0.1, 6), dark, a, (h + y + 0.1) / 2, 0).castShadow = false; put(g, new THREE.SphereGeometry(0.13, 32, 14, 0, PI * 2, 0, PI / 2), shell, a, y, 0).castShadow = false; put(g, cyl(0.022, 0.03, 0.05, 16), brass, a, y + 0.145, 0).castShadow = false; put(g, new THREE.SphereGeometry(0.042, 18, 12), warm, a, y + 0.02, 0).castShadow = false; });
  solids.push({ x, z: z + 0.06, hw: W / 2, hd: 0.5 });
}
