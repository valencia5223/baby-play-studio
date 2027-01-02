// 🌴 실사 바닷가 별장(제주 바닷가 별장): 땅속으로 파인 타일 수영장 · 나무 데크 · 현무암 돌담 · 돌하르방 · 감귤나무 · 야자수 · 수국 · 일광욕 의자. roomModels.js 의 buildHome 이 home.villa 인 집에서 불러 쓴다
//  - 물에 비친 빛(water)만 매 프레임 움직이고, 나머지는 멈춘 화면(stillLayer.js)에 한 번만 그려진다
import * as THREE from 'three';
import { canvasTex, std, fabric, put, rbox, cyl, soft, real as scanned, rnd, boxUV } from './roomBase.js';
import { mergeStatic } from './advMerge.js';
import { glb, sit } from './realYard.js';
import { garland } from './townHome.js';

const PI = Math.PI, V3 = THREE.Vector3, COPE = 0.24, DEEP = 0.38;
// 수영장 물이 있는 자리 (돌 테두리 안쪽) [x0, z0, x1, z1]
export const poolHole = (home) => { const [x, z, w, d] = home.pool; return [x - w / 2 + COPE, z - d / 2 + COPE, x + w / 2 - COPE, z + d / 2 - COPE]; };
// [x0,z0,x1,z1] 판에서 hole 을 뺀 네 조각
const around = ([x0, z0, x1, z1], [a, b, c, d]) => [[x0, z0, x1, b], [x0, d, x1, z1], [x0, b, a, d], [c, b, x1, d]];
// 수영장 자리가 뚫린 바닥 판 (눕히기 전 PlaneGeometry 와 같은 좌표·uv)
export function holedPlane(w, d, hole) {
  const g = new THREE.BufferGeometry(), P = [], U = [], I = []; around([-w / 2, -d / 2, w / 2, d / 2], hole).forEach(([a, b, c, e], i) => { [[a, b], [c, b], [a, e], [c, e]].forEach(([x, z]) => { P.push(x, -z, 0); U.push((x + w / 2) / w, (d / 2 - z) / d); }); const k = i * 4; I.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(I); return g;
}

// ── 현무암: 구멍이 숭숭 난 검은 돌 ──
let pitT = null, basC = null;
const basaltTex = () => basC || (basC = canvasTex(256, 256, (c, w, h) => { const r = rnd(12); c.fillStyle = '#8d8a86'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = r() > 0.55 ? 190 : 62; c.fillStyle = `rgba(${v},${v - 3},${v - 8},${r() * 0.3})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, q = 0.8 + r() * r() * 4; c.fillStyle = `rgba(26,24,24,${0.45 + r() * 0.45})`; c.beginPath(); c.ellipse(x, y, q, q * (0.6 + r() * 0.4), r() * 3, 0, 7); c.fill(); } }));
const pits = () => pitT || (pitT = canvasTex(256, 256, (c, w, h) => { const r = rnd(12); c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = r() > 0.55 ? 220 : 130; c.fillStyle = `rgba(${v},${v},${v},${r() * 0.4})`; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); } for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, q = 0.8 + r() * r() * 4; c.fillStyle = 'rgba(0,0,0,0.85)'; c.beginPath(); c.ellipse(x, y, q, q * (0.6 + r() * 0.4), r() * 3, 0, 7); c.fill(); } }, { srgb: false }));
const basalt = (color = '#6f6c69', box = 0) => { const m = std(color, 0.96, { map: basaltTex(), bumpMap: pits(), bumpScale: 2.2 }); m.color.multiplyScalar(1.9); if (box) m.userData.box = box; return m; };
const rocks = [];
const rockGeo = (k) => rocks[k] || (rocks[k] = (() => {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3(), s = k * 7.3 + 1; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = Math.pow(Math.pow(Math.abs(v.x), 4) + Math.pow(Math.abs(v.y), 4) + Math.pow(Math.abs(v.z), 4), -0.25), n = 1 + 0.13 * Math.sin(v.x * 3.1 + s) * Math.cos(v.y * 2.7 + s * 2) + 0.07 * Math.sin(v.z * 6.3 + s * 3 + v.x * 4); v.multiplyScalar((0.55 + 0.45 * q) * n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g;
})());
// list: [x, y, z, 반지름x, y, z, 도는 각]
const stones = (G, list, rd) => { const mat = basalt('#8b8886'), M = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), col = new THREE.Color(), tone = ['#8f8c8a', '#73706f', '#a3a09c', '#827d78', '#67656a']; [0, 1, 2].forEach(k => { const L = list.filter((_, i) => i % 3 === k); if (!L.length) return; const m = new THREE.InstancedMesh(rockGeo(k), mat, L.length); L.forEach(([x, y, z, a, b, c, r], i) => { M.compose(new V3(x, y, z), q.setFromEuler(e.set((rd() - 0.5) * 0.34, r + (rd() - 0.5) * 0.24, (rd() - 0.5) * 0.34)), new V3(a, b, c)); m.setMatrixAt(i, M); m.setColorAt(i, col.set(tone[Math.floor(rd() * 5)])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; m.raycast = () => {}; G.add(m); }); };
// 돌담: a→b 를 따라 높이 H 까지 크고 작은 돌을 쌓는다
const wallStones = (L, [ax, az], [bx, bz], H, rd) => { const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, rot = -Math.atan2(uz, ux); let y = 0; while (y < H - 0.05) { const hh = Math.min(0.1 + rd() * 0.025, (H - y) / 2 + 0.012); let t = rd() * 0.08; while (t < len - 0.04) { const w = Math.min(0.1 + rd() * 0.075, (len - t) / 2 + 0.01); const c = t + w; L.push([ax + ux * c, y + hh * 0.93, az + uz * c, w * 1.06, hh * (1.0 + rd() * 0.14), 0.085 + rd() * 0.02, rot]); t += w * 1.94; } y += hh * 1.84; } };

// ── 돌하르방 ──
function hareubang(G, x, z, r, k) {
  const g = new THREE.Group(), m = basalt('#7b7875', 0.34), dark = basalt('#494746', 0.34), S = (rr, a = 26, b = 18) => new THREE.SphereGeometry(rr, a, b), at = (geo, px, py, pz, sx = 1, sy = 1, sz = 1, rot, mt = m) => { const o = put(g, geo, mt, px, py, pz, rot); o.scale.set(sx, sy, sz); return o; }; g.position.set(x, 0, z); g.rotation.y = r; g.scale.setScalar(k); G.add(g);
  const P = [[0, 0], [0.19, 0], [0.205, 0.04], [0.215, 0.16], [0.208, 0.3], [0.19, 0.42], [0.165, 0.49], [0.15, 0.53], [0.155, 0.58], [0.168, 0.68], [0.166, 0.78], [0.15, 0.85], [0, 0.87]].map(q => new THREE.Vector2(...q)), body = at(new THREE.LatheGeometry(new THREE.SplineCurve(P.slice(1, -1)).getPoints(40).concat([new THREE.Vector2(0.001, 0.87)]), 36), 0, 0, 0, 1, 1, 0.86); body.geometry.computeVertexNormals();
  at(cyl(0.2, 0.215, 0.05, 36), 0, 0.845, 0, 1, 1, 0.95); at(S(0.16), 0, 0.87, 0, 1, 0.92, 0.95); at(cyl(0.25, 0.25, 0.05, 30), 0, 0.02, 0, 1, 1, 0.95, null, dark);   // 벙거지와 받침
  [-1, 1].forEach(s => { at(S(0.043), s * 0.068, 0.73, 0.128, 1.1, 0.95, 0.62); at(new THREE.TorusGeometry(0.05, 0.011, 10, 26), s * 0.068, 0.73, 0.136, 1.08, 0.95, 1, [0, s * 0.35, 0]); at(S(0.04), s * 0.168, 0.69, 0.005, 0.5, 1.7, 0.9); at(new THREE.CapsuleGeometry(0.042, 0.2, 8, 16), s * 0.19, 0.38, 0.05, 1, 1, 1, [-0.35, 0, s * 0.2]); });
  at(S(0.045), 0, 0.655, 0.152, 1.15, 0.85, 0.85); at(new THREE.CapsuleGeometry(0.024, 0.08, 6, 14), 0, 0.7, 0.142); at(new THREE.CapsuleGeometry(0.007, 0.075, 5, 10), 0, 0.592, 0.13, 1, 1, 1, [0, 0, PI / 2], dark); at(new THREE.CapsuleGeometry(0.014, 0.07, 5, 10), 0, 0.573, 0.126, 1, 1, 1, [0, 0, PI / 2]);
  // 배에 얹은 두 손 (한 손이 더 위)
  [[1, 0.33], [-1, 0.22]].forEach(([s, y]) => { at(S(0.06), s * 0.075, y, 0.165, 1.35, 0.72, 0.6, [0, s * 0.3, 0]); [0, 1, 2, 3].forEach(i => at(new THREE.CapsuleGeometry(0.0125, 0.06, 5, 10), s * 0.012, y + 0.032 - i * 0.021, 0.19, 1, 1, 1, [0, s * 0.12, PI / 2])); });
}

// ── 야자수 ──
function palm(G, U, x, z, H, rd, lean) {
  const bark = [std('#8a7460', 1), std('#75614e', 1)], n = Math.round(H / 0.1); let top = new V3(); for (let i = 0; i < n; i++) { const k = i / n, px = x + lean[0] * k * k, pz = z + lean[1] * k * k, r = 0.085 - k * 0.03 + Math.exp(-k * 14) * 0.045; put(U, cyl(r * 1.13, r * 0.94, H / n * 1.04, 16), bark[i % 2], px, H * (k + 0.5 / n), pz, [lean[1] * k * 0.7, i, -lean[0] * k * 0.7]); top.set(px, H, pz); }
  const P = [], C = [], tone = ['#5f8a3c', '#74a04a', '#4d7734', '#88ad55'].map(c => new THREE.Color(c)), tri = (a, b, c, col, k = 1) => { P.push(...a.toArray(), ...b.toArray(), ...c.toArray()); [0.78, 0.86, 1.16].forEach(q => C.push(col.r * q * k, col.g * q * k, col.b * q * k)); }, N = 19;
  for (let f = 0; f < N; f++) {
    const a = f * 2.399, up = 0.95 - f / N * 1.25, L = 0.95 + rd() * 0.25, dir = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-dir.z, 0, dir.x), at = (t) => top.clone().addScaledVector(dir, L * (t * 0.95)).add(new V3(0, L * (up * t - 1.15 * t * t * (0.72 + Math.max(0, up) * 0.3)), 0)), col = tone[f % 4];
    for (let i = 0; i < 12; i++) { const A = at(i / 12), B = at((i + 1) / 12), w = 0.011 * (1 - i / 14); tri(A.clone().addScaledVector(side, -w), A.clone().addScaledVector(side, w), B, tone[3], 0.9); }
    for (let i = 2; i < 34; i++) { const t = i / 34, A = at(t), B = at(Math.min(1, t + 0.02)), fw = B.clone().sub(A).normalize(), l = 0.36 * Math.pow(Math.sin(Math.min(1, t * 1.02 + 0.06) * PI), 0.55) + 0.03; [-1, 1].forEach(s => { const q = side.clone().multiplyScalar(s).addScaledVector(fw, 0.75).add(new V3(0, 0.12 - rd() * 0.22, 0)).normalize(), mid = A.clone().addScaledVector(q, l * 0.45), tip = A.clone().addScaledVector(q, l).add(new V3(0, -l * 0.42, 0)), w = fw.clone().multiplyScalar(0.0135); tri(A, mid.clone().add(w), mid.clone().sub(w), col, 0.95); tri(mid.clone().sub(w), mid.clone().add(w), tip, col, 0.92 + rd() * 0.16); }); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => [0.1, 0.95, 0.28][i % 3]), 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; m.userData.keep = true; m.raycast = () => {}; G.add(m);
  for (let i = 0; i < 5; i++) { const a = i * 1.3; put(U, new THREE.SphereGeometry(0.055, 14, 10), bark[1], top.x + Math.cos(a) * 0.09, H - 0.08, top.z + Math.sin(a) * 0.09); }
}

// ── 수국: 꽃잎 네 장짜리 작은 꽃이 둥글게 모인 송이 ──
function hydrangea(G, heads, rd) {
  const q = new THREE.BufferGeometry(), P = []; for (let i = 0; i < 4; i++) { const a = i * PI / 2, at = (r, t, y) => [Math.cos(a + t) * r, y, Math.sin(a + t) * r]; P.push(0, 0, 0, ...at(0.014, 0.62, 0.002), ...at(0.021, 0, 0.0005), 0, 0, 0, ...at(0.021, 0, 0.0005), ...at(0.014, -0.62, 0.002)); } q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const n = 70, m = new THREE.InstancedMesh(q, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), heads.length * n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new V3(0, 1, 0), c = new THREE.Color(), tone = [['#7f9be0', '#a8bcf0', '#8f86d8'], ['#b58fd6', '#cdb2ea', '#9a86dc'], ['#e59bbd', '#f3c0d4', '#d680ab'], ['#dfe6f6', '#c2d1f2', '#f3f4fb']]; let k = 0;
  heads.forEach(([x, y, z, r, t]) => { for (let i = 0; i < n; i++) { const v = 1 - (i + 0.5) / n * 1.45, a = i * 2.399, s = Math.sqrt(Math.max(0, 1 - v * v)), d = new V3(Math.cos(a) * s, v, Math.sin(a) * s), g = r / 0.085 * (0.95 + rd() * 0.3); M.compose(new V3(x, y, z).addScaledVector(d, r * (0.95 + rd() * 0.1)), Q.setFromUnitVectors(Y, d), new V3(g, g, g)); m.setMatrixAt(k, M); m.setColorAt(k++, c.set(tone[t][Math.floor(rd() * 3)]).multiplyScalar(0.72 + 0.3 * (v + 0.45))); } });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.keep = true; m.raycast = () => {}; G.add(m);
  // 송이 속(꽃 사이가 비쳐 보이지 않게)과 넓은 잎
  const core = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshLambertMaterial(), heads.length); heads.forEach(([x, y, z, r, t], i) => { core.setMatrixAt(i, M.makeScale(r * 0.97, r * 0.9, r * 0.97).setPosition(x, y, z)); core.setColorAt(i, c.set(tone[t][0]).multiplyScalar(0.8)); });
  const lp = [], lc = [], lf = new THREE.BufferGeometry(), row = [[0, 0, 0], [0.22, 0.3, 0.05], [0.3, 0.55, 0.07], [0.2, 0.82, 0.03], [0, 1, -0.05]]; for (let i = 0; i < 4; i++) [-1, 1].forEach(s => { const [a, b, e] = row[i], [a2, b2, e2] = row[i + 1], mid = (q, h) => [0, h - 0.03, q], V = [mid(b, e), [s * a, e, b], [s * a2, e2, b2], mid(b, e), [s * a2, e2, b2], mid(b2, e2)]; V.forEach(v => { lp.push(...v); const k = Math.abs(v[0]) > 0.01 ? 1.05 : 0.78; lc.push(k, k, k); }); });
  lf.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lf.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lf.setAttribute('normal', new THREE.Float32BufferAttribute(lp.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const K = 5, leaf = new THREE.InstancedMesh(lf, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), heads.length * K), E = new THREE.Euler(), g2 = ['#4f7d3a', '#5f9047', '#436d33', '#6f9f50'];
  heads.forEach(([x, y, z, r], i) => { for (let j = 0; j < K; j++) { const a = j / K * PI * 2 + i, s = 0.13 + rd() * 0.05; M.compose(new V3(x + Math.sin(a) * r * 0.5, y - r * 0.55 - rd() * 0.06, z + Math.cos(a) * r * 0.5), Q.setFromEuler(E.set(0.15 + rd() * 0.5, a, 0, 'YXZ')), new V3(s, s, s)); leaf.setMatrixAt(i * K + j, M); leaf.setColorAt(i * K + j, c.set(g2[Math.floor(rd() * 4)])); } });
  [core, leaf].forEach(o => { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.keep = true; o.raycast = () => {}; G.add(o); });
}

// ── 수영장 ──
const mosaic = () => canvasTex(512, 512, (c, w) => { const r = rnd(61), n = 24, s = w / n, tone = ['#5fb7c9', '#6cc3d2', '#54abc0', '#7accd8', '#63bccb', '#8ad5de']; c.fillStyle = '#cfe6e6'; c.fillRect(0, 0, w, w); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = tone[Math.floor(r() * 6)]; c.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); c.fillStyle = `rgba(255,255,255,${r() * 0.16})`; c.fillRect(i * s + 1, j * s + 1, s - 2, (s - 2) * 0.45); } });
// 물결이 바닥에 만드는 그물 모양 빛: 가까운 두 점까지의 거리 차이로 그린다 (사방으로 이어지는 무늬)
const caustic = () => canvasTex(256, 256, (c, w) => {
  const r = rnd(44), K = 26, pt = Array.from({ length: K }, () => [r() * w, r() * w]), im = c.createImageData(w, w), f = (a) => { a = Math.abs(a); return a > w / 2 ? w - a : a; }; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X = x + Math.sin(y / w * PI * 4) * 7, Y = y + Math.sin(x / w * PI * 4 + 1) * 7; let a = 1e9, b = 1e9; for (let i = 0; i < K; i++) { const d = Math.hypot(f((X - pt[i][0]) % w), f((Y - pt[i][1]) % w)); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = Math.exp(-(b - a) / 2.6) * 0.85 + Math.exp(-(b - a) / 11) * 0.22, k = (y * w + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.min(255, v * 200); } c.putImageData(im, 0, 0);
});
export function villaPool({ root, home, solids }) {
  const [px, pz, pw, pd] = home.pool, [x0, z0, x1, z1] = poolHole(home), W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, G = new THREE.Group(), U = new THREE.Group(), st = std('#c3c8cc', 0.18, { metalness: 0.95 }); G.userData.keep = true; root.add(G); G.add(U);
  const tile = (w, h, x, y, z, rot, c) => { const t = mosaic(); t.repeat.set(w / 1.1, h / 1.1); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(c, 0.3, { map: t })); m.position.set(x, y, z); m.rotation.set(...rot); m.receiveShadow = true; G.add(m); };
  tile(W, D, cx, -DEEP, cz, [-PI / 2, 0, 0], '#e9fbff'); tile(W, DEEP + 0.03, cx, -DEEP / 2 + 0.015, z0, [0, 0, 0], '#ffffff'); tile(W, DEEP + 0.03, cx, -DEEP / 2 + 0.015, z1, [0, PI, 0], '#cfeaf0'); tile(D, DEEP + 0.03, x0, -DEEP / 2 + 0.015, cz, [0, PI / 2, 0], '#ffffff'); tile(D, DEEP + 0.03, x1, -DEEP / 2 + 0.015, cz, [0, -PI / 2, 0], '#dcf1f5');
  // 물: 옅은 청록 한 겹과 움직이는 빛무늬
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std('#3fb8cf', 0.04, { transparent: true, opacity: 0.42, depthWrite: false })); tint.rotation.x = -PI / 2; tint.position.set(cx, -0.06, cz); tint.renderOrder = 1; G.add(tint);
  const t = caustic(); t.repeat.set(W / 1.5, D / 1.5); const lit = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.5, depthWrite: false })); lit.rotation.x = -PI / 2; lit.position.set(cx, -0.055, cz); lit.renderOrder = 2; G.add(lit);
  // 들어가는 계단
  [0, 1].forEach(i => put(G, new THREE.BoxGeometry(0.3, DEEP - 0.1 - i * 0.14, 0.95), std('#a9dbe2', 0.35), x0 + 0.15 + i * 0.3, -DEEP + (DEEP - 0.1 - i * 0.14) / 2, z0 + 0.5));
  // 돌 테두리
  const stone = std('#e6e0d5', 0.75), ring = (x, z, w, d, n, along) => { for (let i = 0; i < n; i++) put(U, rbox((along ? w / n : w) - 0.006, 0.05, (along ? d : d / n) - 0.006, 0.012), stone, x + (along ? -w / 2 + w / n * (i + 0.5) : 0), 0.012, z + (along ? 0 : -d / 2 + d / n * (i + 0.5))); };
  ring(px, pz - pd / 2 + COPE / 2, pw, COPE + 0.03, 9, true); ring(px, pz + pd / 2 - COPE / 2, pw, COPE + 0.03, 9, true); ring(px - pw / 2 + COPE / 2, pz, COPE + 0.03, pd - COPE * 2, 3, false); ring(px + pw / 2 - COPE / 2, pz, COPE + 0.03, pd - COPE * 2, 3, false);
  [-0.2, 0.2].forEach(k => { const c = new THREE.CatmullRomCurve3([[-0.14, 0, 0], [-0.14, 0.34, 0], [-0.02, 0.46, 0], [0.16, 0.36, 0], [0.2, 0.05, 0], [0.2, -0.28, 0]].map(q => new V3(...q))); put(U, new THREE.TubeGeometry(c, 36, 0.016, 12), st, x0, 0.02, z0 + 0.5 + k * 1.9); });
  // 물에 뜬 튜브와 공
  const tube = (x, z, a, b) => { [[a, 0], [b, 1]].forEach(([c, o]) => { const m = std(c, 0.16); for (let i = 0; i < 4; i++) put(U, new THREE.TorusGeometry(0.235, 0.085, 18, 14, PI / 4 + 0.002), m, x, 0.0, z, [-PI / 2, 0, (i * 2 + o) * PI / 4]); }); }; tube(cx + W * 0.24, cz - D * 0.12, '#e8665a', '#f7f4ee');
  const ball = canvasTex(256, 64, (c, w, h) => ['#f4f2ec', '#e8665a', '#f4f2ec', '#f0c24b', '#f4f2ec', '#3f9fb8'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 6, 0, w / 6 + 1, h); })), b = put(G, new THREE.SphereGeometry(0.14, 30, 20), std('#ffffff', 0.25, { map: ball }), cx - W * 0.13, 0.05, cz + D * 0.2, [0.7, 0.4, 0.5]); b.castShadow = true;
  solids.push({ x: px, z: pz, hw: pw / 2, hd: pd / 2 }); mergeStatic(U); return t;
}

// ── 데크와 마당 ──
export async function villaDeck({ root, home, r: [x0, z0, x1, z1], solids, low, h }) {
  const G = new THREE.Group(), U = new THREE.Group(); G.userData.keep = true; root.add(G); G.add(U); const rd = rnd(77), [tree, bush, daisy] = await Promise.all(['tree', 'bush', 'daisy'].map(glb)), [px, pz, pw, pd] = home.pool, hole = [px - pw / 2, pz - pd / 2, px + pw / 2, pz + pd / 2];
  const fe = std('#2a2c2e', 0.5, { metalness: 0.5 }), teak = scanned('oak', '#a98563', 0.62, 0.9, 1.1), cream = fabric('#efe9dc'), L = [];
  // 나무 널 바닥: 수영장에서 끊긴다
  const gap = std('#33281f', 1), planks = ['#b08f70', '#a58364', '#b99a7b'].map(c => scanned('oak', c, 0.7, 1.1, 1.2)); around([x0, z0, x1, z1], hole).forEach(([a, b, c, d]) => { const o = put(U, new THREE.BoxGeometry(c - a, 0.004, d - b), gap, (a + c) / 2, 0.003, (b + d) / 2); o.castShadow = false; });
  const B = 0.13, nb = Math.ceil((z1 - z0) / B); for (let i = 0; i < nb; i++) { const a = z0 + i * B, c = Math.min(z1, a + B) - 0.007, cut = c > hole[1] && a < hole[3], zs = cut && a < hole[1] ? [[a, hole[1], x0, x1]] : cut && c > hole[3] ? [[hole[3], c, x0, x1]] : []; if (cut) zs.push([Math.max(a, hole[1]), Math.min(c, hole[3]), x0, hole[0]], [Math.max(a, hole[1]), Math.min(c, hole[3]), hole[2], x1]); else zs.push([a, c, x0, x1]);
    zs.forEach(([p, q, e, f]) => { if (q - p < 0.004) return; let s = e; while (s < f - 0.01) { let t = Math.min(f, s + 2.0 + rd() * 1.1); if (f - t < 0.5) t = f; put(U, new THREE.BoxGeometry(t - s - 0.004, 0.016, q - p), planks[Math.floor(rd() * 3)], (s + t) / 2, 0.01, (p + q) / 2).castShadow = false; s = t; } }); }
  // 오른쪽은 현무암 돌담, 앞(바다 쪽)은 낮은 돌 위에 유리 난간
  wallStones(L, [x1 - 0.11, z0 + 0.08], [x1 - 0.11, z1 - 0.06], low, rd); wallStones(L, [x0 + 0.05, z1 - 0.1], [x1 - 0.1, z1 - 0.1], 0.2, rd);
  const glass = std('#cfe6ea', 0.05, { transparent: true, opacity: 0.16, depthWrite: false }), n = 8, seg = (x1 - x0 - 0.3) / n; for (let i = 0; i < n; i++) put(U, new THREE.BoxGeometry(seg - 0.03, 0.46, 0.01), glass, x0 + 0.05 + seg * (i + 0.5), 0.45, z1 - 0.1).castShadow = false; for (let i = 0; i <= n; i++) put(U, new THREE.BoxGeometry(0.026, 0.5, 0.026), fe, x0 + 0.05 + seg * i, 0.44, z1 - 0.1); put(U, rbox(x1 - x0 - 0.3, 0.03, 0.05, 0.008), teak, (x0 + x1) / 2 - 0.1, 0.695, z1 - 0.1);
  // 감귤나무: 돌로 두른 둥근 화단
  const [tx, tz] = home.trees[0], R = 0.56, soil = std('#4d3a2b', 1); for (let i = 0; i < 17; i++) { const a = i / 17 * PI * 2; L.push([tx + Math.cos(a) * R, 0.085, tz + Math.sin(a) * R, 0.118, 0.1 + rd() * 0.02, 0.085, -a + PI / 2]); } put(U, cyl(R, R, 0.1, 36), soil, tx, 0.06, tz).castShadow = false; solids.push({ x: tx, z: tz, hw: R + 0.07, hd: R + 0.07 });
  if (tree) { tree.userData.trunk = true; const g = sit(G, tree, 2.05, tx, tz, { r: 0.6, y: 0.1, tint: '#dfeec0' }); g.updateMatrixWorld(true); const pts = [], v = new V3(), C = new V3(tx, 1.45, tz); g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y > 0.95 && Math.hypot(v.x - tx, v.z - tz) > 0.24) pts.push(v.clone()); } });
    const skin = [std('#ef8a1e', 0.5), std('#f59d2c', 0.5)], got = []; for (let i = 0; i < 900 && got.length < 34 && pts.length; i++) { const p = pts[Math.floor(rd() * pts.length)].clone(); p.add(p.clone().sub(C).normalize().multiplyScalar(0.03)); if (got.some(q => q.distanceTo(p) < 0.13)) continue; got.push(p); const o = put(U, new THREE.SphereGeometry(0.041 + rd() * 0.008, 18, 14), skin[got.length % 2], p.x, p.y, p.z); o.scale.y = 0.88; } }
  [0.4, 2.2, 3.6, 5.2].forEach((a, i) => sit(G, daisy, 0.24, tx + Math.cos(a) * 0.36, tz + Math.sin(a) * 0.36, { by: 'x', r: i * 1.4, y: 0.105, tint: '#ffffff' }));
  // 야자수와 수국: 오른쪽 돌담 앞 모서리
  const qx = x1 - 0.62, qz = z1 - 0.62; put(U, rbox(0.96, 0.1, 0.96, 0.02), soil, x1 - 0.66, 0.05, z1 - 0.66).castShadow = false; for (let i = 0; i < 5; i++) { L.push([x1 - 1.17, 0.085, z1 - 0.3 - i * 0.21, 0.085, 0.1, 0.112, 0.1]); L.push([x1 - 0.28 - i * 0.21, 0.085, z1 - 1.17, 0.112, 0.1, 0.085, 0.1]); } solids.push({ x: x1 - 0.66, z: z1 - 0.66, hw: 0.64, hd: 0.64 });
  palm(G, U, qx, qz, 2.45, rd, [-0.28, -0.1]);
  const heads = [], shrub = (x, z, w, t, y) => { sit(G, bush, w, x, z, { by: 'x', r: rd() * 6, y, tint: '#cfe6b0' }); const k = w / 0.9; for (let i = 0; i < 10; i++) { const a = i * 2.399, q = Math.sqrt(i / 10) * 0.36 * k; heads.push([x + Math.cos(a) * q, y + (0.36 - q * 0.42 + rd() * 0.04) * k, z + Math.sin(a) * q * 0.8, 0.07 + rd() * 0.018, (t + (i % 4 === 3 ? 1 : 0)) % 4]); } };
  shrub(x1 - 0.95, z1 - 0.42, 0.62, 0, 0.08); shrub(x1 - 0.42, z1 - 0.98, 0.6, 1, 0.08);
  // 거실 유리벽 옆 수국 화단과 돌하르방
  const fx = x0 + 0.52, fz = z0 + 0.36; for (let i = 0; i < 5; i++) L.push([fx - 0.42 + i * 0.21, 0.08, fz + 0.3, 0.112, 0.095, 0.08, 0]); [0, 1].forEach(i => L.push([fx + 0.5, 0.08, fz - 0.1 + i * 0.21, 0.08, 0.095, 0.112, 0])); put(U, new THREE.BoxGeometry(0.96, 0.09, 0.56), soil, fx, 0.05, fz).castShadow = false; shrub(fx - 0.18, fz - 0.02, 0.66, 2, 0.07); shrub(fx + 0.24, fz + 0.04, 0.54, 3, 0.07); solids.push({ x: fx, z: fz, hw: 0.6, hd: 0.4 });
  const hx = x0 + 1.55, hz = z0 + 0.42; hareubang(U, hx, hz, 0.22, 0.98); solids.push({ x: hx, z: hz, hw: 0.27, hd: 0.27 });
  // 일광욕 의자 둘과 파라솔
  const bed = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -PI / 2; U.add(g); const W2 = 0.56, len = 1.42; [-1, 1].forEach(s => { put(g, rbox(0.045, 0.05, len, 0.008), teak, s * (W2 / 2 - 0.022), 0.235, 0); [-len / 2 + 0.06, len / 2 - 0.06].forEach(q => put(g, rbox(0.045, 0.23, 0.045, 0.006), teak, s * (W2 / 2 - 0.022), 0.115, q)); }); for (let i = 0; i < 9; i++) put(g, rbox(W2 - 0.09, 0.016, 0.07, 0.004), teak, 0, 0.25, len / 2 - 0.06 - i * 0.1);
    put(g, soft(W2 - 0.05, 0.075, 0.9, { r: 0.035, puff: 0.012, seed: 3 }), cream, 0, 0.3, len / 2 - 0.47); const bk = new THREE.Group(); bk.position.set(0, 0.26, -0.22); bk.rotation.x = 0.72; g.add(bk); put(bk, rbox(W2 - 0.05, 0.03, 0.56, 0.008), teak, 0, 0, -0.27); put(bk, soft(W2 - 0.05, 0.075, 0.58, { r: 0.035, puff: 0.012, seed: 5 }), cream, 0, 0.05, -0.28); put(bk, soft(0.36, 0.07, 0.17, { r: 0.034, puff: 0.02, seed: 8 }), fabric('#4f97a6'), 0, 0.115, -0.42); put(g, soft(0.34, 0.024, 0.36, { r: 0.01, puff: 0.003, seed: 9 }), fabric('#e3a08f'), 0.04, 0.35, 0.4); solids.push({ x, z, hw: 0.74, hd: 0.3 }); };
  const sx = x1 - 1.0; bed(sx, z0 + 0.95); bed(sx, z0 + 1.95); const ux = x1 - 0.55, uz = z0 + 1.45; put(U, cyl(0.02, 0.02, 2.05, 16), teak, ux, 1.02, uz); put(U, cyl(0.17, 0.19, 0.07, 28), basalt('#8a8784', 0.34), ux, 0.05, uz);
  const cone = new THREE.ConeGeometry(0.78, 0.3, 8, 1, true); cone.computeVertexNormals(); const shadeM = fabric('#f0e8d8', { side: THREE.DoubleSide }); shadeM.flatShading = true; put(U, cone, shadeM, ux, 1.98, uz, [0, PI / 8, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, q = 0.78 * Math.cos(PI / 8); put(U, new THREE.BoxGeometry(0.6, 0.075, 0.004), shadeM, ux + Math.sin(a) * q, 1.797, uz + Math.cos(a) * q, [0, a, 0]); } put(U, new THREE.SphereGeometry(0.028, 14, 10), teak, ux, 2.14, uz);
  // 감귤 바구니를 올린 나무 탁자
  put(U, cyl(0.15, 0.15, 0.025, 30), teak, sx - 0.2, 0.34, uz); put(U, cyl(0.03, 0.05, 0.32, 16), teak, sx - 0.2, 0.17, uz); put(U, cyl(0.105, 0.075, 0.07, 26), std('#c8a06a', 0.9), sx - 0.2, 0.388, uz); [[0, 0], [0.05, 0.02], [-0.045, 0.03], [0.005, -0.052], [0.01, 0.01]].forEach(([a, b], i) => put(U, new THREE.SphereGeometry(0.032, 16, 12), std('#f0902a', 0.5), sx - 0.2 + a, 0.43 + (i === 4 ? 0.04 : 0), uz + b));
  stones(G, L, rd); hydrangea(G, heads, rd);
  // 전구 줄: 집 벽에서 바다 쪽 기둥으로
  const bulb = new THREE.MeshBasicMaterial({ color: '#ffe3ac', toneMapped: false }), H = 2.2, post = [x0 + 0.08, (x0 + x1) / 2 - 0.1, x1 - 0.1], wall = [x0 + 2.7, x1 - 2.6]; post.forEach(x => put(U, new THREE.BoxGeometry(0.04, H, 0.04), fe, x, H / 2, z1 - 0.1));
  [[post[0], wall[0]], [post[1], wall[0]], [post[1], wall[1]], [post[2], wall[1]]].forEach(([a, b]) => garland(U, [a, H - 0.02, z1 - 0.1], [b, h - 0.35, z0], 8, fe, bulb, fe));
  boxUV(U); mergeStatic(U);
}

// 밤: 물속 조명이 켜진 수영장
export function poolGlow(root, home) {
  const [x0, z0, x1, z1] = poolHole(home), m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color: '#14788f', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2); m.renderOrder = 1; m.raycast = () => {}; m.visible = false; m.userData.keep = true; root.add(m); return m;
}

// 벽에 기대 세운 서핑 보드 (왼쪽 벽, z 자리)
export function surfboard({ left, spot, solid, block }, z) {
  const u = -z, s = new THREE.Shape(), N2 = 40, pt = (k) => { const t = k / N2, y = -0.95 + 1.9 * t; return [0.245 * Math.pow(Math.sin(PI * Math.min(1, t * 0.97 + 0.03)), 0.55) * (0.86 + 0.14 * Math.sin(t * PI * 0.9 + 0.3)), y]; }; for (let i = 0; i <= N2; i++) { const [a, b] = pt(i); i ? s.lineTo(a, b) : s.moveTo(a, b); } for (let i = N2; i >= 0; i--) { const [a, b] = pt(i); s.lineTo(-a, b); }
  const g = new THREE.Group(); g.position.set(u, 0.98, 0.1); g.rotation.x = -0.075; left.add(g); put(g, new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4 }), std('#f3f0e8', 0.22), 0, 0, -0.01); put(g, new THREE.BoxGeometry(0.014, 1.86, 0.003), std('#b48a5c', 0.4), 0, 0, 0.036);
  [['#2f8391', 0.3, 0.1], ['#e58a6a', 0.17, 0.045]].forEach(([c, y, hh]) => put(g, new THREE.BoxGeometry(0.47, hh, 0.003), std(c, 0.3), 0, -y, 0.0355)); const F = spot('l', z); solid(F, 0, 0.1, 0.28, 0.12); block(F, -0.3, 0.3, 0, 2.05);
}
