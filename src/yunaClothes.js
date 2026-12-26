// 👗 유나 옷 갈아입히기 (three.js): 몸에 붙는 옷은 그림(public/room/people/fit_<id>.webp)을 바꾸고, 치마·머리 장식은 따로 만들어 붙인다
//  - makeClothes(y): dressYuna 를 마친 y 에 한 번만 부른다 → set({ body, hat }) 로 갈아입힌다
//  - 치마는 y.box(몸 전체)에, 머리 장식은 'head' 마디에 붙는다. 앉으면 앉은 모양 치마로 바뀐다 (y.sitK, y.stride 는 peopleModel 의 sync 가 준다)
import * as THREE from 'three';
import { std, fabric, boxUV, realReady } from './roomBase.js';

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const pics = new Map();
const pic = (id) => { if (!pics.has(id)) pics.set(id, new THREE.TextureLoader().loadAsync(`/room/people/fit_${id}.webp`).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }, e => { pics.delete(id); throw e; })); return pics.get(id); };
const cloth = (c, o = {}) => { const m = fabric(c, o); m.side = THREE.DoubleSide; return m; };
const mesh = (g, geo, mat, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s); m.raycast = () => {}; m.frustumCulled = false; g.add(m); return m; };

// 주름치마: 위(허리)에서 아래로 넓어지는 통. rows = [높이, 반지름x, 반지름z, 주름 깊이]
function skirtGeo(rows, folds, seat = 0) {
  const n = 96, pos = [], uv = [], ix = [];
  rows.forEach(([y, rx, rz, f], j) => { for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, w = 1 + f * Math.cos(a * folds) + f * 0.4 * Math.cos(a * folds * 2 + 1), sn = Math.sin(a), cs = Math.cos(a), k = j / (rows.length - 1);
    let X = sn * rx * w, Y = y, Z = cs * rz * w;
    if (seat) {   // 앉으면 앞자락이 허벅지를 덮고 무릎에서 아래로 떨어진다
      const s = rows[0][0] - y, fr = THREE.MathUtils.smoothstep(cs, -0.45, 0.35), fw = Math.min(s, seat), dn = Math.max(0, s - seat); const zf = rows[0][2] * cs * w + fw * 1.05 + dn * 0.12, yf = rows[0][0] + 0.006 - 0.035 * Math.pow(fw / seat, 2) * (0.5 + 0.5 * Math.abs(cs)) - dn - 0.07 * Math.abs(sn) * Math.min(1, s / 0.1);
      Z = lerp(Z, zf, fr); Y = lerp(y, yf, fr); X = lerp(X, sn * Math.min(rx, 0.15 + 0.1 * dn) * w, fr);
    }
    pos.push(X, Y, Z); uv.push(i / n * 3, k);
  } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < rows.length; j++) { const a = j * (n + 1), b = a + n; const v = new THREE.Vector3().fromBufferAttribute(N, a).add(new THREE.Vector3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const curve = (top, bot, r0, r1, f, { n = 9, puff = 0.55, flat = 0.86 } = {}) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = lerp(r0, r1, Math.pow(t, puff)); return [lerp(top, bot, t), r, r * lerp(flat, 0.98, t), f * t]; });
// 치마 한 겹: 선 모양과 앉은 모양을 같이 만든다
function layer(g, rows, folds, mat, seat = 0.17) { const a = mesh(g, skirtGeo(rows, folds), mat), b = mesh(g, skirtGeo(rows, folds, seat), mat); b.visible = false; g.userData.pairs.push([a, b]); return a; }
const bowOf = (g, mat, x, y, z, s, o = {}) => { const b = new THREE.Group(); [-1, 1].forEach(k => mesh(b, new THREE.SphereGeometry(0.5, 16, 12), mat, k * 0.5, 0.05, 0, { s: [1.05, 0.72, 0.4], r: [0, 0, k * 0.35] })); mesh(b, new THREE.SphereGeometry(0.22, 12, 10), mat, 0, 0, 0.06); if (o.tails) [-1, 1].forEach(k => mesh(b, new THREE.BoxGeometry(0.22, o.tails, 0.06), mat, k * 0.16, -o.tails / 2, 0, { r: [0, 0, k * 0.14] })); b.position.set(x, y, z); b.scale.setScalar(s); g.add(b); return b; };

// 높이는 모두 유나 몸(발바닥 0, 키 약 0.98m) 기준
const SKIRTS = {
  dress(g) { layer(g, curve(0.475, 0.235, 0.088, 0.185, 0.045), 14, cloth('#ff9fb8')); layer(g, curve(0.47, 0.222, 0.08, 0.172, 0.045), 14, cloth('#ffffff'), 0.165); mesh(g, new THREE.TorusGeometry(0.089, 0.011, 8, 40), std('#e8506a', 0.6), 0, 0.474, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] }); bowOf(g, std('#e8506a', 0.6), 0, 0.474, 0.084, 0.042); },
  princess(g) {
    layer(g, curve(0.478, 0.075, 0.08, 0.246, 0.05, { puff: 0.5, n: 14 }), 12, cloth('#a98cf5'), 0.165); layer(g, curve(0.482, 0.2, 0.096, 0.243, 0.05, { puff: 0.42 }), 12, cloth('#d8c8ff'), 0.18);
    mesh(g, new THREE.TorusGeometry(0.09, 0.012, 8, 40), std('#ffd76a', 0.3, { metalness: 0.4 }), 0, 0.482, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] }); bowOf(g, std('#ffd76a', 0.35, { metalness: 0.3 }), 0, 0.482, 0.09, 0.05);
    const p = std('#fffdf5', 0.2); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; mesh(g, new THREE.SphereGeometry(0.0075, 10, 8), p, Math.sin(a) * 0.243, 0.206, Math.cos(a) * 0.239); } g.userData.stand = g.children.slice(-14);
  },
  ballet(g) { const net = new THREE.MeshLambertMaterial({ color: '#ffc4dd', side: THREE.DoubleSide }); [['#ff9ec4', 0.405, 0.2], ['#ffc4dd', 0.385, 0.212], ['#ffe3ef', 0.362, 0.205]].forEach(([c, y, r], i) => { const m = net.clone(); m.color.set(c); layer(g, curve(0.452, y, 0.09, r, 0.05 + i * 0.012, { puff: 0.8, n: 6 }), 22 + i * 3, m, 0.03); }); mesh(g, new THREE.TorusGeometry(0.09, 0.009, 8, 40), std('#ff7fb0', 0.4), 0, 0.455, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] }); },
  hanbok(g) {
    layer(g, curve(0.56, 0.065, 0.098, 0.235, 0.028, { puff: 0.55, n: 14 }), 16, cloth('#e0474c'), 0.18); mesh(g, new THREE.TorusGeometry(0.099, 0.012, 8, 40), cloth('#ffffff'), 0, 0.558, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1] });
    const rib = std('#c92a4b', 0.5); mesh(g, new THREE.BoxGeometry(0.02, 0.2, 0.006), rib, 0.018, 0.5, 0.115, { r: [-0.16, 0, 0.06] }); mesh(g, new THREE.BoxGeometry(0.02, 0.16, 0.006), rib, 0.042, 0.52, 0.112, { r: [-0.16, 0, 0.16] }); mesh(g, new THREE.SphereGeometry(0.02, 14, 10), rib, -0.008, 0.6, 0.1, { s: [1.7, 0.7, 0.5], r: [0, 0, 0.3] });
  }
};
// 머리 장식: 'head' 마디 단위 (머리 반지름 약 12.5, 정수리 높이 약 14)
const HATS = {
  bunny(g) { const w = fabric('#ffffff'), p = fabric('#ffb3c7'); mesh(g, new THREE.TorusGeometry(12.6, 0.75, 10, 48, Math.PI), std('#ffb3c7', 0.6), 0, 0.8, 0.6, { s: [0.98, 1.09, 1] }); [-1, 1].forEach(k => { const e = new THREE.Group(); e.position.set(k * 5, 13.2, 0.6); e.rotation.z = k * -0.2; mesh(e, new THREE.SphereGeometry(1, 22, 18), w, 0, 6, 0, { s: [2.7, 7.6, 1.5] }); mesh(e, new THREE.SphereGeometry(1, 18, 14), p, 0, 5.8, 0.95, { s: [1.55, 5.8, 0.85] }); g.add(e); }); },
  garland(g) { const leaf = std('#5fb36a', 0.8), cols = ['#ff8fb1', '#ffd43b', '#ffffff', '#b197fc', '#ff9f6b'], mid = std('#ffb703', 0.7), c = cols.map(k => std(k, 0.75)); const at = (a) => [Math.sin(a) * 12.6, 7.6 + Math.cos(a) * 1.6, Math.cos(a) * 12.9 - 0.4]; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, f = new THREE.Group(), big = i % 2 ? 1 : 1.3; f.position.set(...at(a)); f.rotation.y = a; f.scale.setScalar(big); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; mesh(f, new THREE.SphereGeometry(1, 10, 8), c[i % 5], Math.cos(q) * 1.15, Math.sin(q) * 1.15, 0.3, { s: [0.95, 0.95, 0.5] }); } mesh(f, new THREE.SphereGeometry(0.72, 10, 8), mid, 0, 0, 0.7); g.add(f); const b = a + TAU / 30, l = mesh(g, new THREE.SphereGeometry(1, 10, 8), leaf, ...at(b), { s: [1.9, 0.9, 0.5], r: [0, b, 0.5] }); l.position.y -= 0.5; } },
  straw(g) { const s = fabric('#ecc98a'), band = std('#ff6b81', 0.6), P = [[0, 9.6], [5, 9.3], [8.6, 7.8], [10.8, 4.6], [11.9, 0.6], [13.6, 0.1], [17.5, -0.5], [20.4, -1.4], [20.8, -1.9], [20.2, -2]].map(q => new THREE.Vector2(...q)); s.side = THREE.DoubleSide; const t = new THREE.Group(); t.position.set(0, 7.4, -1.8); t.rotation.x = -0.24; mesh(t, new THREE.LatheGeometry(new THREE.SplineCurve(P.reverse()).getPoints(40), 56), s, 0, 0, 0, { s: [1.03, 1, 1.07] }); mesh(t, new THREE.CylinderGeometry(11.5, 12.1, 2.4, 48, 1, true), band, 0, 1.8, 0, { s: [1.04, 1, 1.08] }); bowOf(t, band, 11.4, 2, 5.6, 4.4).rotation.y = 1.15; g.add(t); },
  party(g) { const t = new THREE.Group(), col = ['#ff6b81', '#ffd43b', '#4dabf7', '#69db7c'].map(k => std(k, 0.6)); t.position.set(3.2, 12.3, 0.6); t.rotation.z = -0.22; mesh(t, new THREE.ConeGeometry(6.2, 14, 40), std('#8ecbff', 0.6), 0, 5.4, 0); for (let i = 0; i < 22; i++) { const y = 0.4 + (i * 0.618 % 1) * 9, r = 6.2 * (1 - (y + 1.6) / 14), a = i * 2.4; mesh(t, new THREE.SphereGeometry(0.72, 10, 8), col[i % 4], Math.sin(a) * r, y, Math.cos(a) * r); } mesh(t, new THREE.IcosahedronGeometry(2, 2), fabric('#ffe066'), 0, 12.8, 0); mesh(t, new THREE.TorusGeometry(6, 0.7, 8, 40), fabric('#ffffff'), 0, -1.4, 0, { r: [Math.PI / 2, 0, 0] }); g.add(t); },
  santa(g) { const red = fabric('#e03131'), w = fabric('#ffffff'), t = new THREE.Group(); red.side = THREE.DoubleSide; t.position.set(0, 6.6, -1.4); t.rotation.x = -0.2; const cv = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 5.5, 0], [2.4, 9.6, -0.6], [8, 11.4, -1.4], [13.6, 7.4, -1.6]].map(q => new THREE.Vector3(...q))), n = 26, m = 28, pos = [], ix = []; for (let i = 0; i <= n; i++) { const u = i / n, p = cv.getPoint(u), d = cv.getTangent(u), s = new THREE.Vector3(0, 0, 1), q = s.clone().cross(d).normalize(), r = lerp(13, 1.1, Math.pow(u, 0.72)); for (let j = 0; j <= m; j++) { const a = j / m * TAU, k = 1 + 0.03 * Math.sin(a * 3 + u * 9) * u * 3; pos.push(p.x + q.x * Math.cos(a) * r * k + s.x * Math.sin(a) * r, p.y + q.y * Math.cos(a) * r * k, p.z + Math.sin(a) * r * k * 1.05); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); mesh(t, G, red); mesh(t, new THREE.TorusGeometry(12.9, 2.1, 14, 56), w, 0, 0.2, 0, { r: [Math.PI / 2, 0, 0], s: [1.02, 1.06, 1] }); mesh(t, new THREE.IcosahedronGeometry(2.7, 3), w, 14, 5.6, -1.6); g.add(t); },
  crown(g) { const gold = std('#ffc93c', 0.24, { metalness: 0.65 }), n = 80, H = 6.4, pos = [], ix = [], R = 8.6; gold.side = THREE.DoubleSide; for (let i = 0; i <= n; i++) { const a = i / n * TAU, w = Math.abs(((i / n * 7) % 1) - 0.5) * 2, h = lerp(2.6, H, Math.pow(w, 1.3)); [[0, 1], [h, 1.13]].forEach(([y, k]) => pos.push(Math.sin(a) * R * k, y, Math.cos(a) * R * k)); } for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setIndex(ix); G.computeVertexNormals(); const t = new THREE.Group(); t.position.set(0, 11.2, -0.4); t.rotation.x = -0.08; mesh(t, G, gold); mesh(t, new THREE.TorusGeometry(R, 0.62, 10, 56), gold, 0, 0.1, 0, { r: [Math.PI / 2, 0, 0] }); const gem = ['#ff5c8a', '#4dabf7', '#51cf66', '#b197fc'].map(k => std(k, 0.12)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, b = a + TAU / 14; mesh(t, new THREE.SphereGeometry(0.85, 14, 10), std('#fffdf5', 0.2), Math.sin(a) * R * 1.13, H + 0.5, Math.cos(a) * R * 1.13); mesh(t, new THREE.SphereGeometry(0.95, 14, 10), gem[i % 4], Math.sin(b) * R * 1.03, 1.5, Math.cos(b) * R * 1.03); } g.add(t); }
};

export function makeClothes(y) {
  const box = y.box, head = box.getObjectByName('head'), body = box.getObjectByName('body'), own = body.material = body.material.clone(), first = own.map, bows = ['band', 'bow'].map(n => box.getObjectByName(n)).filter(Boolean);
  const skirts = {}, hats = {}; let S = null, turn = 0;
  const make = (map, all, id, parent) => { if (!map[id]) return null; if (!all[id]) { const g = all[id] = new THREE.Group(); g.userData.pairs = []; map[id](g); if (parent === box) boxUV(g); parent.add(g); } return all[id]; };
  y.onSync = (sit, stride) => { if (!S) return; const down = sit > 0.45; S.userData.pairs.forEach(([a, b]) => { a.visible = !down; b.visible = down; }); if (S.userData.stand) S.userData.stand.forEach(o => { o.visible = !down; }); S.scale.z = 1 + Math.abs(stride) * 0.22; };
  return {
    async set({ body: b = 'basic', hat = 'none' }) {
      const k = ++turn, [map] = await Promise.all([b === 'basic' ? first : pic(b), realReady()]); if (k !== turn) return;
      own.map = map; own.needsUpdate = true; Object.values(skirts).forEach(o => { o.visible = false; }); Object.values(hats).forEach(o => { o.visible = false; });
      S = make(SKIRTS, skirts, b, box); if (S) S.visible = true; const h = make(HATS, hats, hat, head); if (h) h.visible = true; bows.forEach(o => { o.visible = !h; }); y.onSync(y.sitK || 0, 0);
    }
  };
}
