// 🏢 실사 집(roomData.js 의 real: true): 실제 아파트처럼 보이는 벽 그늘·타일·부엌·문·현관. roomModels.js 의 buildHome 이 불러 쓴다
//  - 모두 한 번 만들어 두는 것이라 움직일 때 드는 힘은 예전과 같다 (stillLayer.js 가 멈춘 화면을 다시 쓴다)
import * as THREE from 'three';
import { canvasTex, std, fabric, put, rbox, cyl, real as scanned, rnd } from './roomBase.js';
import { lawnTex } from './realYard.js';
import { tatamiTex } from './japanHome.js';

const PI = Math.PI, memoC = new Map(), memo = (k, f) => { if (!memoC.has(k)) memoC.set(k, f()); return memoC.get(k); };
const steel = () => std('#b4b8bd', 0.3, { metalness: 0.92 });

// ── 타일·돌 무늬 ──
const speck = (c, w, h, n, seed, a) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const v = r() > 0.5 ? 255 : 60; c.fillStyle = `rgba(${v},${v},${v},${r() * a})`; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
const veins = (c, w, h, n, seed, col) => { const r = rnd(seed); for (let i = 0; i < n; i++) { let x = r() * w, y = r() * h, a = r() * 7; c.strokeStyle = `rgba(${col},${0.05 + r() * 0.13})`; c.lineWidth = 0.6 + r() * 2; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 16; y += Math.sin(a) * 16; c.lineTo(x, y); } c.stroke(); } };
// n×m 칸 타일. 칸마다 밝기가 조금씩 다르고 줄눈이 들어간다
const tiles = (n, m, tones, grout, gap, seed, off) => canvasTex(512, 512, (c, w, h) => {
  const r = rnd(seed), tw = w / n, th = h / m; c.fillStyle = grout; c.fillRect(0, 0, w, h);
  for (let j = 0; j < m; j++) for (let i = -1; i <= n; i++) { const x = (i + (off && j % 2 ? 0.5 : 0)) * tw, y = j * th, t = tones[Math.floor(r() * tones.length)]; c.fillStyle = t; c.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap); const g = c.createLinearGradient(x, y, x + tw, y + th); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(40,40,50,0.05)'); c.fillStyle = g; c.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap); }
  if (!off) { veins(c, w, h, 26, seed + 3, '120,116,110'); speck(c, w, h, 2600, seed + 5, 0.07); }
});
const bathT = () => memo('bath', () => tiles(2, 2, ['#c9c5be', '#c4c0b9', '#cdc9c2'], '#a8a49d', 3, 11));
const balT = () => memo('bal', () => tiles(3, 3, ['#b9b0a4', '#b3aa9e', '#beb6aa'], '#8f887e', 4, 29));
const paveT = () => memo('pave', () => tiles(2, 2, ['#aaa7a1', '#a4a19b', '#b0ada7'], '#77746f', 4, 53));
const subT = () => memo('sub', () => tiles(3, 8, ['#f3f1ec', '#eeece7', '#f6f4f0'], '#d3cfc8', 3, 17, true));
const stoneT = () => memo('stone', () => canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#ebe8e2'; c.fillRect(0, 0, w, h); veins(c, w, h, 40, 7, '150,140,128'); speck(c, w, h, 5200, 9, 0.16); }));
export const REAL_SKIN = {
  realBath: { id: 'realBath', part: 'bare', draw: bathT, size: 1.2 },
  realBalcony: { id: 'realBalcony', part: 'bare', draw: balT, size: 1.2 },
  realPave: { id: 'realPave', part: 'bare', draw: paveT, size: 1.2 },
  realLawn: { id: 'realLawn', part: 'bare', draw: lawnTex, size: 1.9 },
  tatami: { id: 'tatami', part: 'bare', draw: tatamiTex, size: 1.82 }
};
// 단색 벽지는 실크 벽지처럼 차분한 색으로 (그림 벽지는 그대로)
const SILK = { cream: '#efebe3', mint: '#d3ded6', pink: '#e8d8d3', sky: '#d0dae2' };
export const soften = (m, id) => { if (SILK[id]) m.color.set(SILK[id]); if (id === 'planks') m.color.setRGB(1.42, 1.51, 1.58);   // 흰 널벽은 환하게
  if (m.normalScale) m.normalScale.set(0.45, 0.45); };

// ── 그늘 (한 번 그려 두는 빛) ──
// 벽: 바닥·천장·모서리와 방 벽이 만나는 곳이 어둡고 창 둘레는 밝다
export function wallShade(len, h, holes, joints) {
  const t = canvasTex(Math.min(1024, Math.round(len * 64)), 160, (c, w, H) => {
    const k = w / len; c.fillStyle = '#fff'; c.fillRect(0, 0, w, H);
    const grad = (x0, y0, x1, y1, a, x, y, ww, hh) => { const g = c.createLinearGradient(x0, y0, x1, y1); [[0, a], [0.25, a * 0.56], [0.55, a * 0.2], [1, 0]].forEach(([q, v]) => g.addColorStop(q, `rgba(58,44,34,${v})`)); c.fillStyle = g; c.fillRect(x, y, ww, hh); };
    grad(0, H, 0, H - 0.75 * H / h, 0.62, 0, 0, w, H); grad(0, 0, 0, 0.5 * H / h, 0.34, 0, 0, w, H);
    grad(0, 0, 0.7 * k, 0, 0.6, 0, 0, w, H); grad(w, 0, w - 0.7 * k, 0, 0.6, 0, 0, w, H);
    joints.filter(u => Math.abs(u) < len / 2 - 0.1).forEach(u => { const x = (u + len / 2) * k; grad(x, 0, x + 0.45 * k, 0, 0.4, x, 0, 0.45 * k, H); grad(x, 0, x - 0.45 * k, 0, 0.4, x - 0.45 * k, 0, 0.45 * k, H); });
    holes.forEach(([a, b, y0]) => { const x = (a + len / 2) * k, ww = (b - a) * k, y = H - y0 * H / h; grad(0, y, 0, y + 0.3 * H / h, 0.4, x - 4, y, ww + 8, 0.3 * H / h); });   // 창턱 아래
  }, { srgb: false, repeat: false });
  return t;
}
// 바닥: 방을 나누는 벽 밑의 그늘
export function floorShade(home, root) {
  const { w, d } = home, K = 72, t = canvasTex(Math.round(w * K), Math.round(d * K), (c, W, H) => {
    const X = (x) => (x + w / 2) * K, Z = (z) => (z + d / 2) * K, R = 0.42 * K;
    const edge = (x0, z0, x1, z1) => { const v = x0 === x1; [-1, 1].forEach(s => { const g = v ? c.createLinearGradient(X(x0), 0, X(x0) + s * R, 0) : c.createLinearGradient(0, Z(z0), 0, Z(z0) + s * R); [[0, 0.3], [0.3, 0.15], [0.65, 0.05], [1, 0]].forEach(([q, a]) => g.addColorStop(q, `rgba(44,30,20,${a})`)); c.fillStyle = g; if (v) c.fillRect(s > 0 ? X(x0) : X(x0) - R, Z(z0), R, (z1 - z0) * K); else c.fillRect(X(x0), s > 0 ? Z(z0) : Z(z0) - R, (x1 - x0) * K, R); }); };
    const seen = new Set();
    home.rooms.forEach(({ r: [x0, z0, x1, z1], doors }) => [['l', x0, z0, x0, z1], ['r', x1, z0, x1, z1], ['b', x0, z0, x1, z0], ['f', x0, z1, x1, z1]].forEach(([s, a, b, e, f]) => {
      if (Math.abs(a === e ? a : b) > (a === e ? w : d) / 2 - 0.05 && (s === 'l' || s === 'b')) return; const key = [a, b, e, f].join(); if (seen.has(key)) return; seen.add(key);
      const cuts = doors.filter(q => q[0] === s).map(q => q[1]).sort((p, q) => p - q), v = a === e; let p = v ? b : a; const end = v ? f : e; [...cuts, null].forEach(u => { const q = u == null ? end : u - 0.4; if (q > p) v ? edge(a, p, a, q) : edge(p, b, q, b); if (u != null) p = u + 0.4; });
    }));
  }, { repeat: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5 })); m.rotation.x = -PI / 2; m.position.y = 0.0025; m.renderOrder = 1; root.add(m);
}

// ── 방문: 참나무 무늬목 (판 세 칸이 살짝 들어간 문) ──
export const oakDoor = () => {
  const t = memo('oakDoor', () => canvasTex(256, 640, (c, w, h) => {
    const r = rnd(41); c.fillStyle = '#d9bf9b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const x = r() * w, a = r() * 7; c.strokeStyle = `rgba(${r() > 0.35 ? '150,110,70' : '245,225,195'},${0.05 + r() * 0.15})`; c.lineWidth = 0.5 + r() * 1.8; c.beginPath(); for (let y = 0; y <= h; y += 20) c.lineTo(x + Math.sin(y / h * 5 + a) * 3, y); c.stroke(); }
    [[34, 44, w - 68, 250], [34, 334, w - 68, 262]].forEach(([x, y, ww, hh]) => { c.lineWidth = 5; c.strokeStyle = 'rgba(92,62,34,0.5)'; c.strokeRect(x, y, ww, hh); c.lineWidth = 2; c.strokeStyle = 'rgba(255,240,215,0.75)'; c.strokeRect(x + 4, y + 4, ww, hh); });
  }, { repeat: false }));
  return new THREE.MeshLambertMaterial({ map: t, transparent: true, opacity: 0.86, depthWrite: false });
};
// 현관: 어두운 방화문 + 번호 자물쇠 + 현관 타일
export function realFront({ left, u, root, x, keeps, white }) {
  const body = std('#5b5f63', 0.42, { metalness: 0.25 }), dark = std('#111316', 0.12), m = steel();
  put(left, rbox(0.99, 2.13, 0.06, 0.006), white, u, 1.065, 0.0); put(left, rbox(0.86, 2.05, 0.05, 0.006), body, u, 1.03, 0.016); [-0.24, 0.24].forEach(k => put(left, new THREE.BoxGeometry(0.008, 1.96, 0.003), dark, u + k, 1.03, 0.0425));
  put(left, rbox(0.075, 0.3, 0.03, 0.012), dark, u + 0.34, 1.05, 0.056); put(left, rbox(0.032, 0.24, 0.032, 0.012), m, u + 0.34, 0.99, 0.09); put(left, cyl(0.011, 0.011, 0.008, 18), m, u, 1.5, 0.044, [PI / 2, 0, 0]); put(left, rbox(0.1, 0.045, 0.05, 0.006), m, u - 0.3, 1.99, 0.06);
  const t = balT().clone(); t.repeat.set(0.62, 0.95); t.needsUpdate = true; const hall = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.14), std('#ffffff', 0.5, { map: t, polygonOffset: true, polygonOffsetFactor: -1.2 })); hall.rotation.x = -PI / 2; hall.position.set(x + 0.37, 0.002, -u); hall.receiveShadow = true; root.add(hall);
  put(root, new THREE.BoxGeometry(0.02, 0.012, 1.14), std('#8f8a82', 0.4, { metalness: 0.3 }), x + 0.75, 0.006, -u);
  const mat = new THREE.Mesh(rbox(0.46, 0.014, 0.74, 0.005), fabric('#8d8577')); mat.position.set(x + 0.38, 0.009, -u); mat.receiveShadow = true; root.add(mat); keeps.push({ x: x + 0.3, z: -u, hw: 0.28, hd: 0.42 });
}

// ── 부엌: 무광 하얀 상부장 · 참나무 하부장 · 인조 대리석 · 하얀 벽돌 타일 ──
export function realKitchen(g, K, low0) {   // low0: 앞벽·오른쪽 벽이면 시야를 가리지 않게 위 찬장 없이
  const up = std('#f1efea', 0.5), low = scanned('oak', '#e8dccb', 0.55, 0.8, 0.9), st = steel(), dark = std('#101215', 0.08), gap = std('#3a3733', 0.9), n = Math.round(K / 0.5);
  const stone = stoneT().clone(); stone.repeat.set(1 / 0.9, 1 / 0.9); stone.needsUpdate = true; const top = std('#ffffff', 0.22, { map: stone }); top.userData.box = 0.9;
  const sub = subT().clone(); sub.repeat.set(K / 0.66, 0.62 / 0.6); sub.needsUpdate = true;
  put(g, new THREE.BoxGeometry(K, 0.74, 0.53), up, 0, 0.47, 0.266); put(g, new THREE.BoxGeometry(K - 0.01, 0.735, 0.008), gap, 0, 0.47, 0.5365); put(g, new THREE.BoxGeometry(K, 0.1, 0.48), std('#8d8880', 0.6), 0, 0.05, 0.24); put(g, rbox(K + 0.02, 0.03, 0.6, 0.004), top, 0, 0.862, 0.3); put(g, rbox(K + 0.02, 0.05, 0.012, 0.003), top, 0, 0.9, 0.012);
  put(g, new THREE.PlaneGeometry(K, 0.62), std('#ffffff', 0.22, { map: sub }), 0, 1.19, 0.008).castShadow = false;
  if (!low0) put(g, new THREE.BoxGeometry(K, 0.72, 0.32), up, 0, 1.87, 0.165); put(g, new THREE.BoxGeometry(K - 0.1, 0.006, 0.02), new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }), 0, 1.505, 0.27).castShadow = false;
  const glow = canvasTex(8, 64, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(255,226,178,0.5)'); q.addColorStop(1, 'rgba(255,226,178,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }, { repeat: false }), gl = new THREE.Mesh(new THREE.PlaneGeometry(K, 0.55), new THREE.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false })); gl.position.set(0, 1.225, 0.011); if (!low0) g.add(gl);   // 장 밑 조명이 벽에 번진 빛
  for (let i = 0; i < n; i++) { const W = K / n, x = -K / 2 + W * (i + 0.5); if (i === 1) [0.24, 0.5, 0.725].forEach((y, j) => put(g, rbox(W - 0.006, j === 2 ? 0.17 : 0.254, 0.018, 0.003), low, x, y, 0.55)); else put(g, rbox(W - 0.006, 0.7, 0.018, 0.003), low, x, 0.46, 0.55); if (!low0) put(g, rbox(W - 0.006, 0.715, 0.018, 0.003), up, x, 1.87, 0.334); }
  put(g, new THREE.BoxGeometry(K, 0.012, 0.02), dark, 0, 0.832, 0.548);   // 손잡이 없는 홈
  const sx = -K / 2 + 0.42; put(g, rbox(0.56, 0.006, 0.42, 0.003), st, sx, 0.879, 0.31); put(g, rbox(0.5, 0.004, 0.35, 0.002), std('#6f757b', 0.4, { metalness: 0.85 }), sx, 0.8835, 0.315); put(g, cyl(0.022, 0.022, 0.004, 20), dark, sx, 0.887, 0.315);
  put(g, cyl(0.012, 0.014, 0.3, 16), st, sx, 1.02, 0.075); put(g, new THREE.TorusGeometry(0.075, 0.011, 12, 26, PI), st, sx, 1.17, 0.15, [0, PI / 2, 0]); put(g, cyl(0.011, 0.011, 0.05, 12), st, sx, 1.145, 0.225); put(g, rbox(0.05, 0.01, 0.014, 0.004), st, sx + 0.04, 0.93, 0.08);
  const hx = K / 2 - 0.42; put(g, rbox(0.56, 0.006, 0.44, 0.003), dark, hx, 0.88, 0.31); [[-0.13, 0.07, 0.085], [0.13, 0.07, 0.07], [0, -0.1, 0.06]].forEach(([a, b, r]) => put(g, new THREE.TorusGeometry(r, 0.0016, 6, 44), std('#8b9097', 0.4), hx + a, 0.8835, 0.31 + b, [PI / 2, 0, 0]));
  put(g, cyl(0.08, 0.078, 0.1, 36), std('#d98d86', 0.25), hx - 0.13, 0.935, 0.38); put(g, cyl(0.082, 0.082, 0.012, 36), std('#d98d86', 0.25), hx - 0.13, 0.99, 0.38); put(g, cyl(0.012, 0.014, 0.02, 16), st, hx - 0.13, 1.005, 0.38);
  if (!low0) put(g, rbox(0.56, 0.04, 0.3, 0.006), st, hx, 1.488, 0.17);   // 후드
  const r = [[0, 0.03, '#f5f2ea'], [0.085, 0.028, '#cfd8cf']]; r.forEach(([a, q, c]) => put(g, cyl(q, q, 0.15, 24), std(c, 0.35), a + 0.02, 0.955, 0.1)); put(g, rbox(0.26, 0.34, 0.02, 0.006), scanned('oak', '#ffffff', 0.6, 0.8, 0.9), -0.24, 1.05, 0.06, [-0.12, 0, 0]);
}
export const realBath = ({ tub, pk, mint, water }) => { tub.color.set('#fbfbf9'); tub.roughness = 0.1; pk.color.set('#f4f3f0'); pk.roughness = 0.16; mint.color.set('#cbb89c'); water.color.set('#cfe3e8'); };

// ── 벽에 붙은 자잘한 것: 스위치·콘센트·월패드 ──
export function smallThings({ back, left, right, home, yard }) {
  const w = std('#f7f6f2', 0.35), d = std('#15171a', 0.1), line = std('#cfccc5', 0.5), dz = home.door[1];
  const sw = (g, x, y = 1.15) => { put(g, rbox(0.075, 0.12, 0.009, 0.003), w, x, y, 0.005); put(g, rbox(0.045, 0.085, 0.006, 0.002), w, x, y, 0.011); put(g, new THREE.BoxGeometry(0.045, 0.0015, 0.001), line, x, y, 0.0145); };
  const out = (g, x) => { put(g, rbox(0.12, 0.075, 0.009, 0.003), w, x, 0.3, 0.005); [-0.028, 0.028].forEach(k => put(g, cyl(0.019, 0.019, 0.003, 22), line, x + k, 0.3, 0.0105, [PI / 2, 0, 0])); };
  sw(left, -dz - 0.72); put(left, rbox(0.22, 0.15, 0.022, 0.006), w, -dz - 0.95, 1.4, 0.012); put(left, new THREE.PlaneGeometry(0.15, 0.1), d, -dz - 0.965, 1.4, 0.0236);   // 현관 옆 월패드
  const ok = (s, L) => (x) => Math.abs(x) < L / 2 - 0.3 && !home.win.some(q => q[0] === s && q[3] < 0.45 && Math.abs(x - q[1]) < q[2] / 2 + 0.1);   // 바닥까지 오는 창 앞은 비움
  const low = (s, x) => home.rooms.some(({ out: o, r: [a, b, e, f] }) => o && (s === 'b' ? b < -home.d / 2 + 0.1 && x > a - 0.1 && x < e + 0.1 : a < -home.w / 2 + 0.1 && x > b - 0.1 && x < f + 0.1));   // 테라스 담장에는 콘센트가 없다
  [-5.6, -0.5, 3.7].filter(x => !low('b', x)).filter(ok('b', home.w)).forEach(x => out(back, x)); [-3.9, 2.2].filter(z => !low('l', z) && !home.town).filter(ok('l', home.d)).forEach(x => out(left, -x)); [-3.2, ...(yard ? [] : [3.4])].forEach(x => out(right, x)); if (!yard) sw(right, 1.2);
}
