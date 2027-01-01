// 🎎 일본식 집(roomData.js 의 jp): 다다미방(다다미 바닥·창호지 미닫이문·도코노마), 창문의 쇼지, 좁은 베란다의 빨래 봉. roomModels.js 의 buildHome 이 부른다
import * as THREE from 'three';
import { canvasTex, std, put, rbox, cyl, rnd, woodMat } from './roomBase.js';

const PI = Math.PI, wood = () => woodMat('#c9a06e');
// 다다미: 1.8×0.9m 짜리를 엇갈리게 깐 무늬(한 변 1.82m). 골풀 결이 장마다 방향이 다르고 긴 변에 짙은 천을 둘렀다
let tat = null;
export const tatamiTex = () => tat || (tat = canvasTex(1024, 1024, (c, w) => {
  const r = rnd(5), h = w / 2, one = (x, y, a, b, tone) => {
    c.fillStyle = tone; c.fillRect(x, y, a, b); const wide = a >= b;
    for (let i = 0; i < (wide ? a : b); i += 3) { const v = r(); c.fillStyle = v > 0.5 ? `rgba(255,250,205,${(v - 0.5) * 0.34})` : `rgba(96,92,40,${(0.5 - v) * 0.3})`; wide ? c.fillRect(x + i, y, 2, b) : c.fillRect(x, y + i, a, 2); }
    for (let i = 8; i < (wide ? b : a); i += 13) { c.fillStyle = 'rgba(92,88,44,0.12)'; wide ? c.fillRect(x, y + i, a, 1.5) : c.fillRect(x + i, y, 1.5, b); }
    c.fillStyle = '#3c4a3a'; const e = 15; wide ? (c.fillRect(x, y, a, e), c.fillRect(x, y + b - e, a, e)) : (c.fillRect(x, y, e, b), c.fillRect(x + a - e, y, e, b));
    c.strokeStyle = 'rgba(40,40,24,0.55)'; c.lineWidth = 2; c.strokeRect(x, y, a, b);
  };
  one(0, 0, w, h, '#c6c08a'); one(0, h, w, h, '#beb982');
}));
// 창호지 한 짝: 나무 살 + 은은하게 비치는 종이. ghost 를 주면 방문처럼 늘 따로 그린다
const paper = () => new THREE.MeshStandardMaterial({ color: '#fbf6ea', roughness: 0.95, emissive: '#fff3da', emissiveIntensity: 0.28, side: THREE.DoubleSide });
export function shojiPanel(W, H, { cols = 3, rows = 5, board = 0.3, ghost = false } = {}) {
  const g = new THREE.Group(), wd = std('#b98d5c', 0.55), add = (geo, m, x, y, z) => { const o = put(g, geo, m, x, y, z); if (ghost) o.userData.ghost = true; return o; }, t = 0.032;
  add(new THREE.PlaneGeometry(W - t, H - t), paper(), W / 2, H / 2, 0); if (board) [-1, 1].forEach(k => add(new THREE.BoxGeometry(W - t, board, 0.006), std('#d9b88a', 0.6), W / 2, board / 2 + t / 2, k * 0.005));
  [[t / 2, H / 2, t, H], [W - t / 2, H / 2, t, H], [W / 2, t / 2, W, t], [W / 2, H - t / 2, W, t], ...(board ? [[W / 2, board + t, W, 0.022]] : [])].forEach(([x, y, a, b]) => add(new THREE.BoxGeometry(a, b, 0.028), wd, x, y, 0));
  const b0 = board ? board + t : t; for (let i = 1; i < cols; i++) add(new THREE.BoxGeometry(0.011, H - b0 - t, 0.018), wd, W * i / cols, b0 + (H - b0 - t) / 2, 0); for (let i = 1; i < rows; i++) add(new THREE.BoxGeometry(W - t, 0.011, 0.018), wd, W / 2, b0 + (H - b0 - t) * i / rows, 0);
  return g;
}
// 족자 그림: 후지산과 붉은 해
const scroll = () => canvasTex(256, 640, (c, w, h) => {
  c.fillStyle = '#6d7f6a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6efdd'; c.fillRect(26, 70, w - 52, h - 150); c.fillStyle = '#d8553f'; c.beginPath(); c.arc(168, 180, 34, 0, 7); c.fill();
  c.fillStyle = '#5b748c'; c.beginPath(); c.moveTo(26, 420); c.quadraticCurveTo(92, 372, 112, 268); c.lineTo(144, 268); c.quadraticCurveTo(168, 372, 230, 420); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(104, 306); c.lineTo(112, 268); c.lineTo(144, 268); c.lineTo(153, 306); c.lineTo(140, 296); c.lineTo(128, 312); c.lineTo(116, 296); c.fill();
  c.strokeStyle = 'rgba(70,90,110,0.5)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); for (let x = 30; x < w - 28; x += 6) c.lineTo(x, 448 + i * 16 + Math.sin(x / 15 + i) * 3); c.stroke(); }
}, { repeat: false });
export function japan({ home, root, h, solids, block }) {
  const J = home.jp, wd = wood();
  { // 도코노마: 한 단 높은 마루에 족자와 꽃
    const [x, W] = J.toko, z0 = -home.d / 2, g = new THREE.Group(); g.position.set(x, 0, z0); root.add(g);
    put(g, rbox(W, 0.13, 0.46, 0.01), wd, 0, 0.065, 0.23); put(g, new THREE.BoxGeometry(W, h - 0.5, 0.012), std('#cdbf9c', 0.95), 0, (h - 0.5) / 2, 0.008); put(g, cyl(0.05, 0.055, h - 0.06, 16), std('#8a5f3a', 0.5), -W / 2 - 0.03, (h - 0.06) / 2, 0.42); put(g, new THREE.BoxGeometry(W + 0.06, 0.1, 0.05), wd, 0, h - 0.5, 0.42);
    const s = put(g, new THREE.PlaneGeometry(0.4, 1.0), std('#ffffff', 0.9, { map: scroll() }), 0.02, 1.3, 0.022); s.castShadow = false; s.material.userData = { box: 0 }; [1.81, 0.79].forEach(y => put(g, cyl(0.013, 0.013, 0.46, 10), std('#4a2f1c', 0.5), 0.02, y, 0.03, [0, 0, PI / 2]));
    const v = std('#35506b', 0.25); put(g, new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.075, 0.05], [0.07, 0.11], [0.032, 0.17], [0.04, 0.2]].map(p => new THREE.Vector2(...p)), 28), v, 0.16, 0.13, 0.26); const br = std('#5a4028', 0.9), fl = [std('#f3a6bb', 0.7), std('#fbd5de', 0.7)];
    [[0.3, 0.42], [-0.35, 0.34], [0.05, 0.5]].forEach(([a, L], i) => { put(g, cyl(0.004, 0.006, L, 6), br, 0.16 + Math.sin(a) * L / 2, 0.32 + Math.cos(a) * L / 2, 0.26, [0, 0, -a]); for (let k = 0; k < 6; k++) { const q = 0.35 + k * 0.13; put(g, new THREE.SphereGeometry(0.017, 8, 6), fl[(k + i) % 2], 0.16 + Math.sin(a) * L * q + (k % 2 ? 0.016 : -0.016), 0.32 + Math.cos(a) * L * q, 0.26 + (k % 3 - 1) * 0.014); } });
    solids.push({ x, z: z0 + 0.24, hw: W / 2 + 0.06, hd: 0.25 }); block({ side: 'b', u: x }, -W / 2 - 0.1, W / 2 + 0.05, 0, h);
  }
  { // 다다미방 구석의 종이 등
    const [x, z] = J.lamp, g = new THREE.Group(); g.position.set(x, 0, z); root.add(g); g.userData.keep = true; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(g, new THREE.BoxGeometry(0.018, 0.56, 0.018), wd, a * 0.11, 0.28, b * 0.11)); put(g, new THREE.BoxGeometry(0.2, 0.42, 0.2), new THREE.MeshBasicMaterial({ color: '#ffe9bd', toneMapped: false }), 0, 0.32, 0); [0.1, 0.55].forEach(y => put(g, new THREE.BoxGeometry(0.25, 0.018, 0.25), wd, 0, y, 0)); solids.push({ x, z, hw: 0.14, hd: 0.14 });
  }
  { // 베란다: 빨래 봉과 이불, 실외기
    const [pz, a0, a1] = J.pole, x = 0, z0 = 0, z1 = a1 - a0, out = root; root = new THREE.Group(); root.position.set(a0, 0, pz); root.rotation.y = PI / 2; out.add(root);   // 봉은 벽을 따라(x 방향)
    const st = std('#c4c9ce', 0.3, { metalness: 0.9 }), L = z1 - z0, m = (z0 + z1) / 2; put(root, cyl(0.014, 0.014, L, 12), st, x, 1.5, m, [PI / 2, 0, 0]); [z0, z1].forEach(z => put(root, cyl(0.014, 0.014, 1.5, 10), st, x, 0.75, z)); [['#f4f1ea', -0.5, 0.8], ['#bcd3e6', 0.42, 0.55]].forEach(([c, dz, w]) => { put(root, new THREE.BoxGeometry(0.03, 0.62, w), std(c, 0.95), x + 0.022, 1.2, m + dz); put(root, new THREE.BoxGeometry(0.03, 0.5, w), std(c, 0.95), x - 0.022, 1.26, m + dz); });
    const [cx, cz] = J.ac, ax = 0, az = 0; root = new THREE.Group(); root.position.set(cx, 0, cz); root.rotation.y = PI / 2; out.add(root); put(root, rbox(0.3, 0.56, 0.76, 0.02), std('#e9e7e1', 0.5), ax, 0.32, az); put(root, cyl(0.2, 0.2, 0.02, 30), std('#9aa0a4', 0.5), ax - 0.155, 0.33, az - 0.1, [0, 0, PI / 2]); solids.push({ x: cx, z: cz, hw: 0.4, hd: 0.17 }, { x: (a0 + a1) / 2, z: pz, hw: L / 2, hd: 0.06 }); root = out;
  }
  { // 겐칸(현관): 신발을 벗고 올라서는 나무 턱
    const x = -home.w / 2 + 0.8, z = home.door[1]; put(root, rbox(0.1, 0.05, 1.16, 0.012), wd, x, 0.025, z);
  }
}
