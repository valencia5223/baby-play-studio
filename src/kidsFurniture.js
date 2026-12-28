// 🧸 유나의 방 키즈 가구·가전: 파스텔 색, 둥근 모서리, 구름·동물 모양으로 직접 만든 모형 (roomModels.js 가 불러다 쓴다)
//  - 원점 = 바닥 가운데, 앞이 +z (벽 장식은 뒤쪽이 벽). 유나 키가 1m 남짓이라 앉는 높이는 0.3m 안팎
//  - 움직이는 부분은 part(이름): door(여닫이) · spin(앞을 보고 도는 것) · roll(바닥에서 도는 것), 불이 들어오는 재질은 lit()
import * as THREE from 'three';
import { mergeStatic } from './advMerge.js';
import { canvasTex, std, fabric, fur, cotton, paint, woodMat, put, rbox, cyl, soft, rnd } from './roomBase.js';

const PI = Math.PI, V2 = (a) => a.map(p => new THREE.Vector2(...p));
const HEX = { white: '#fffdf9', cream: '#fff1da', pink: '#f9b4c3', rose: '#f58ea6', mint: '#a5dcc9', teal: '#6fc3b2', yellow: '#ffd878', sky: '#a6d2f3', blue: '#74b2e8', lav: '#cbbcf1', coral: '#ff9c86', brown: '#c99463', dark: '#4b4050', gray: '#d9dee6' };
const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const C = (k, rough = 0.42) => memo(k + rough, () => paint(HEX[k] || k, rough));                 // 칠한 나무·플라스틱
const F = (k) => memo('f' + k, () => fabric(HEX[k] || k));                                    // 천
const W = () => memo('wood', () => woodMat('#f6dcb6'));                                       // 밝은 자작나무
const M = () => memo('metal', () => std('#dfe3e8', 0.2, { metalness: 0.95 }));                 // 스테인리스
const S = (k) => memo('s' + k, () => cotton(HEX[k] || k));                                    // 면 (이불·베개)
const EYE = () => C('#3b3038', 0.2);

const ball = (g, r, m, x, y, z, sc, rot) => { const o = put(g, new THREE.SphereGeometry(r, 24, 16), m, x, y, z, rot); if (sc) o.scale.set(...sc); return o; };
const ext = (shape, depth, bev = 0.012) => { const q = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.002, depth - bev * 2), bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 14 }); q.translate(0, 0, -(depth - bev * 2) / 2); return q; };
// 동그라미를 겹친 바깥 테두리 (구름 등). [x, y, r] 목록, floor 아래는 평평하게
const blobShape = (cs, cx, cy, floor = -9) => { const pts = []; for (let i = 0; i < 84; i++) { const a = i / 84 * PI * 2, c = Math.cos(a), s = Math.sin(a); let best = 0.01; cs.forEach(([x, y, r]) => { const dx = x - cx, dy = y - cy, b = dx * c + dy * s, q = b * b - (dx * dx + dy * dy - r * r); if (q > 0) best = Math.max(best, b + Math.sqrt(q)); }); let py = cy + s * best; const px = cx + c * best; if (py < floor) py = floor; pts.push(new THREE.Vector2(px, py)); } return new THREE.Shape(pts); };
const cloud = (w, h) => blobShape([[-w * 0.3, h * 0.36, w * 0.19], [0, h * 0.58, h * 0.42], [w * 0.29, h * 0.42, w * 0.2], [w * 0.05, h * 0.3, w * 0.28], [-w * 0.12, h * 0.3, w * 0.24]], 0, h * 0.35, 0);
const star = (r, k = 0.55) => new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, q = i % 2 ? r * k : r; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }));
const heart = (s) => { const h = new THREE.Shape(); h.moveTo(0, -s); h.bezierCurveTo(-s * 1.6, 0.05 * s, -s * 0.9, s * 1.2, 0, s * 0.45); h.bezierCurveTo(s * 0.9, s * 1.2, s * 1.6, 0.05 * s, 0, -s); return h; };
const poly = (a) => new THREE.Shape(V2(a));
const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, PI / 2, PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5); return s; };
const lathe = (g, pts, m, x = 0, y = 0, z = 0, n = 32) => put(g, new THREE.LatheGeometry(V2(pts), n), m, x, y, z);
const decal = (g, w, h, px, draw, x, y, z, rot) => { const t = canvasTex(px, Math.round(px * h / w), draw, { repeat: false }); const m = put(g, new THREE.PlaneGeometry(w, h), std('#ffffff', 0.6, { map: t, transparent: true, alphaTest: 0.02, polygonOffset: true, polygonOffsetFactor: -2 }), x, y, z, rot); m.castShadow = false; return m; };
const legs = (g, x, z, h, m, r = 0.022) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(g, cyl(r * 1.15, r * 0.8, h, 14), m, a * x, h / 2, b * z, [b * -0.08, 0, a * 0.08]));
const knob = (g, x, y, z, k = 'yellow', r = 0.018) => ball(g, r, C(k, 0.3), x, y, z);
// 웃는 얼굴: 눈·입·볼
const face = (g, x, y, z, s = 1, { cheek = true, gap = 0.05 } = {}) => {
  [-1, 1].forEach(k => { ball(g, 0.0105 * s, EYE(), x + k * gap * s, y, z, [1, 1.15, 0.45]); if (cheek) ball(g, 0.015 * s, C('#ff9fb0', 0.7), x + k * gap * 1.65 * s, y - 0.024 * s, z - 0.002, [1.1, 0.7, 0.25]); });
  put(g, new THREE.TorusGeometry(0.013 * s, 0.0032 * s, 8, 14, PI), EYE(), x, y - 0.013 * s, z, [0, 0, PI]);
};
const part = (g, name, x, y, z, build) => { const s = new THREE.Group(); s.name = name; build(s); mergeStatic(s); s.traverse(o => { if (o.isMesh) o.userData.keep = true; }); s.position.set(x, y, z); g.add(s); return s; };
const lit = (g, geo, color, x, y, z, rot, em = '#ffcf8a') => { const m = memo('lit' + color + em, () => std(color, 0.85, { emissive: em, emissiveIntensity: 0, side: THREE.DoubleSide })), o = put(g, geo, m, x, y, z, rot); o.castShadow = false; o.userData.keep = o.userData.glow = true; return o; };
const pillow = (g, k, y, z, w = 0.5) => put(g, soft(w, 0.12, 0.3, { r: 0.06, puff: 0.045, wrinkle: 0.006, seed: 7 }), S(k), 0, y, z, [0.2, 0, 0]);
const bedding = (g, w, d, y, k, dots) => {   // 매트리스 + 이불 (무늬는 별·동그라미)
  put(g, soft(w, 0.16, d, { r: 0.05, puff: 0.012 }), S('white'), 0, y - 0.08, 0);
  const t = canvasTex(256, 256, (c, q) => { c.fillStyle = HEX[k]; c.fillRect(0, 0, q, q); const r = rnd(8); for (let i = 0; i < 16; i++) { const x = (i % 4 + 0.5 + (i / 4 | 0) % 2 * 0.5) * 64 % 256, yy = ((i / 4 | 0) + 0.5) * 64; c.fillStyle = dots === 'star' ? '#fff3b8' : ['#ffffff', '#ffe9a8', '#ffffff'][i % 3]; c.beginPath(); if (dots === 'star') for (let j = 0; j < 10; j++) { const a = j * PI / 5 + r() * 0.05, s = j % 2 ? 5 : 11; c.lineTo(x + Math.sin(a) * s, yy - Math.cos(a) * s); } else c.arc(x, yy, 7, 0, 7); c.fill(); } });
  put(g, soft(w + 0.05, 0.12, d * 0.62, { r: 0.06, puff: 0.045, wrinkle: 0.007, seed: 3, seg: 26 }), fabric('#ffffff', { map: t }), 0, y + 0.015, d * 0.18);
  put(g, soft(w + 0.05, 0.075, 0.22, { r: 0.036, puff: 0.014, wrinkle: 0.006, seed: 5 }), S('white'), 0, y + 0.065, -d * 0.1);
  pillow(g, 'white', y + 0.055, -d / 2 + 0.24, w * 0.62);
};
const books = (g, x0, x1, y, z, seed = 1, h = 0.2) => { const r = rnd(seed * 97 + 5), ks = ['coral', 'yellow', 'mint', 'sky', 'lav', 'pink', 'blue']; let x = x0; while (x < x1 - 0.02) { const w = 0.018 + r() * 0.02, q = h * (0.72 + r() * 0.28); put(g, new THREE.BoxGeometry(w - 0.002, q, 0.15), C(ks[r() * 7 | 0], 0.7), x + w / 2, y + q / 2, z); x += w; } };
const animal = (g, k, o = {}) => {   // 앉아 있는 인형 (귀 모양만 다름)
  const f = memo('fur' + k, () => fur(HEX[k] || k)), l = F(o.belly || 'cream'), s = (r, m, x, y, z, sc, rot) => ball(g, r, m, x, y, z, sc, rot);
  s(0.1, f, 0, 0.105, 0, [1, 1.05, 0.9]); s(0.07, l, 0, 0.1, 0.038, [0.95, 1, 0.85]); s(0.105, f, 0, 0.29, 0.012, [1.1, 0.96, 0.96]);
  [-1, 1].forEach(q => {
    if (o.ear === 'long') { s(0.034, f, q * 0.05, 0.44, -0.005, [0.85, 2.7, 0.55], [0, 0, q * -0.16]); s(0.02, F('pink'), q * 0.052, 0.445, 0.012, [0.8, 2.9, 0.4], [0, 0, q * -0.16]); } else { s(0.04, f, q * 0.085, 0.372, 0, [1, 1, 0.6]); s(0.024, l, q * 0.085, 0.372, 0.016, [1, 1, 0.45]); }
    s(0.047, f, q * 0.075, 0.045, 0.1, [0.85, 0.85, 1.45]); s(0.029, l, q * 0.077, 0.047, 0.16, [1, 1, 0.35]); s(0.036, f, q * 0.112, 0.15, 0.035, [0.85, 1.6, 0.85], [-0.5, 0, q * 0.55]); s(0.012, EYE(), q * 0.042, 0.3, 0.108, [1, 1.1, 0.6]); s(0.017, C('#ff9fb0', 0.7), q * 0.074, 0.272, 0.092, [1, 0.7, 0.4]);
  });
  s(0.036, l, 0, 0.268, 0.09, [1.15, 0.8, 0.7]); s(0.011, EYE(), 0, 0.282, 0.117, [1.35, 0.85, 0.7]);
  [-1, 1].forEach(q => s(0.028, F(o.bow || 'rose'), q * 0.03, 0.196, 0.086, [1.1, 0.7, 0.45], [0, 0, q * 0.35])); s(0.013, F(o.bow || 'rose'), 0, 0.196, 0.096);
};
const flower = (g, x, y, z, k, s = 1) => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; ball(g, 0.03 * s, C(k, 0.6), x + Math.cos(a) * 0.036 * s, y + Math.sin(a) * 0.036 * s, z, [1, 1, 0.4]); } ball(g, 0.024 * s, C(k === 'yellow' ? 'brown' : 'yellow', 0.6), x, y, z + 0.008, [1, 1, 0.6]); };

export const KIDS = {
  // ── 침대·의자 ──
  bedSingle() {   // 구름 침대
    const g = new THREE.Group();
    put(g, ext(cloud(1.12, 0.72), 0.07, 0.02), C('white'), 0, 0.12, -0.92); face(g, 0, 0.56, -0.878, 1.9);
    put(g, ext(rr(1.04, 0.34, 0.08), 0.06, 0.018), C('white'), 0, 0.21, 0.9); [-1, 1].forEach(k => put(g, rbox(0.05, 0.16, 1.78, 0.02), C('white'), k * 0.49, 0.22, 0));
    [[-0.46, -0.88], [0.46, -0.88], [-0.46, 0.88], [0.46, 0.88]].forEach(([x, z]) => put(g, cyl(0.035, 0.028, 0.14, 14), W(), x, 0.07, z));
    bedding(g, 0.94, 1.74, 0.4, 'sky', 'star'); return g;
  },
  bedHouse() {   // 지붕 침대: 집 모양 뼈대에 별 가랜드
    const g = new THREE.Group(), w = W(), X = 0.53, Z = 0.95, H = 1.05, T = 1.5;
    const bar = (a, b, r = 0.022) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), m = put(g, cyl(r, r, d.length() + r, 12), w); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    [-Z, Z].forEach(z => { [-X, X].forEach(x => bar([x, 0, z], [x, H, z])); bar([-X, H, z], [0, T, z]); bar([X, H, z], [0, T, z]); bar([-X, 0.3, z], [X, 0.3, z]); });
    [-X, X].forEach(x => { bar([x, H, -Z], [x, H, Z]); bar([x, 0.24, -Z], [x, 0.24, Z], 0.03); }); bar([0, T, -Z], [0, T, Z]);
    for (let i = 0; i < 9; i++) bar([-X + X * 2 * (i + 1) / 10, 0.3, -Z], [-X + X * 2 * (i + 1) / 10, 0.68, -Z], 0.011); bar([-X, 0.68, -Z], [X, 0.68, -Z]);
    ['rose', 'yellow', 'mint', 'sky', 'lav'].forEach((k, i) => { const u = (i + 0.5) / 5; put(g, ext(star(0.06), 0.02, 0.006), C(k), 0, T - 0.09 - Math.sin(u * PI) * 0.1, -Z + u * Z * 2, [0, PI / 2, 0]); });
    const veil = fabric('#ffeef2', { side: THREE.DoubleSide, transparent: true, opacity: 0.82 }); [-1, 1].forEach(k => { const q = new THREE.PlaneGeometry(0.42, 0.98, 30, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 60) * 0.018); q.computeVertexNormals(); put(g, q, veil, k * (X + 0.02), 0.58, -Z + 0.24, [0, PI / 2, 0]); });
    bedding(g, 0.98, 1.84, 0.38, 'mint'); return g;
  },
  bedCar() {   // 자동차 침대
    const g = new THREE.Group(), r = C('#ff8a7d', 0.28), side = new THREE.Shape(); side.moveTo(-1.0, 0.1); side.lineTo(1.0, 0.1); side.bezierCurveTo(1.12, 0.1, 1.1, 0.34, 0.95, 0.38); side.lineTo(0.2, 0.46); side.bezierCurveTo(0, 0.5, -0.1, 0.62, -0.35, 0.62); side.lineTo(-0.95, 0.62); side.bezierCurveTo(-1.06, 0.62, -1.06, 0.1, -1.0, 0.1);
    [-1, 1].forEach(k => {
      put(g, ext(side, 0.08, 0.025), r, k * 0.54, 0, 0, [0, -PI / 2, 0]);
      [-0.62, 0.62].forEach(z => { put(g, cyl(0.19, 0.19, 0.1, 30), C('dark', 0.7), k * 0.58, 0.19, z, [0, 0, PI / 2]); put(g, cyl(0.105, 0.105, 0.115, 24), C('white'), k * 0.58, 0.19, z, [0, 0, PI / 2]); put(g, cyl(0.045, 0.045, 0.128, 18), C('yellow'), k * 0.58, 0.19, z, [0, 0, PI / 2]); });
      put(g, ext(star(0.1), 0.02, 0.006), C('yellow'), k * 0.592, 0.42, -0.62 + 0.42, [0, PI / 2, 0]);
      ball(g, 0.075, C('#fff3c0', 0.2), k * 0.33, 0.3, 1.01, [1, 1, 0.5]);
    });
    put(g, rbox(1.08, 0.32, 0.12, 0.05), r, 0, 0.25, 0.97); put(g, rbox(1.14, 0.08, 0.1, 0.035), C('white'), 0, 0.13, 1.03); put(g, new THREE.TorusGeometry(0.075, 0.012, 10, 18, PI), EYE(), 0, 0.28, 1.035, [0, 0, PI]); put(g, rbox(1.08, 0.56, 0.1, 0.05), r, 0, 0.4, -0.98); put(g, rbox(1.2, 0.06, 0.24, 0.025), C('yellow'), 0, 0.74, -0.99); [-0.35, 0.35].forEach(x => put(g, rbox(0.05, 0.14, 0.06, 0.01), C('white'), x, 0.68, -0.98));
    bedding(g, 0.98, 1.84, 0.42, 'yellow'); return g;
  },
  bedPrincess() {   // 공주님 침대: 하트 머리판 + 동그란 캐노피
    const g = new THREE.Group(), p = F('pink');
    put(g, soft(1.3, 0.24, 1.98, { r: 0.06, puff: 0, wrinkle: 0.001 }), p, 0, 0.2, 0);
    put(g, ext(blobShape([[-0.4, 0.46, 0.27], [0, 0.62, 0.3], [0.4, 0.46, 0.27], [0, 0.3, 0.5]], 0, 0.4, 0), 0.12, 0.04), p, 0, 0.12, -0.96); put(g, ext(heart(0.11), 0.03, 0.01), C('yellow', 0.3), 0, 0.77, -0.885);
    for (let i = -1; i < 2; i++) ball(g, 0.022, C('white'), i * 0.32, 0.6 + (i ? 0 : -0.02), -0.895);
    put(g, new THREE.TorusGeometry(0.4, 0.018, 10, 40), C('white'), 0, 1.78, -0.62, [PI / 2, 0, 0]); ball(g, 0.05, C('yellow', 0.3), 0, 1.98, -0.62); lathe(g, [[0.4, 0], [0.24, 0.1], [0.05, 0.19], [0, 0.19]], fabric('#ffdbe4', { side: THREE.DoubleSide }), 0, 1.78, -0.62);
    const veil = fabric('#ffe9ef', { side: THREE.DoubleSide, transparent: true, opacity: 0.72 }), q = new THREE.CylinderGeometry(0.4, 0.74, 1.66, 90, 8, true, PI * 0.62, PI * 0.76), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getX(i), a.getZ(i)), k = 1 + Math.sin(an * 34) * 0.035; a.setXYZ(i, a.getX(i) * k, a.getY(i), Math.max(-0.42, a.getZ(i) * k)); } q.computeVertexNormals(); put(g, q, veil, 0, 0.95, -0.62).castShadow = false;
    [-1, 1].forEach(k => [-0.85, 0.85].forEach(z => ball(g, 0.05, C('white'), k * 0.55, 0.05, z))); bedding(g, 1.18, 1.86, 0.44, 'rose'); return g;
  },
  bedBunk() {   // 이층 침대
    const g = new THREE.Group(), w = W(), X = 0.53, Z = 0.96;
    [[-X, -Z], [X, -Z], [-X, Z], [X, Z]].forEach(([x, z]) => { put(g, rbox(0.065, 1.62, 0.065, 0.02), C('white'), x, 0.81, z); ball(g, 0.042, C('yellow'), x, 1.65, z); });
    [0.24, 1.08].forEach(y => { [-X, X].forEach(x => put(g, rbox(0.05, 0.14, Z * 2, 0.018), w, x, y, 0)); [-Z, Z].forEach(z => put(g, rbox(X * 2, 0.14, 0.05, 0.018), w, 0, y, z)); });
    [-1, 1].forEach(k => [1.3, 1.46].forEach(y => put(g, rbox(0.03, 0.05, Z * 2, 0.012), C('mint'), k * X, y, 0))); [-Z, Z].forEach(z => [1.3, 1.46].forEach(y => put(g, rbox(X * 2, 0.05, 0.03, 0.012), C('mint'), 0, y, z)));
    [-0.17, 0.17].forEach(x => put(g, cyl(0.02, 0.02, 1.52, 12), w, x + 0.2, 0.75, Z + 0.13, [-0.09, 0, 0])); for (let i = 0; i < 5; i++) put(g, cyl(0.017, 0.017, 0.36, 12), C(['rose', 'yellow', 'mint', 'sky', 'lav'][i]), 0.2, 0.22 + i * 0.26, Z + 0.175 - i * 0.023, [0, 0, PI / 2]);
    bedding(g, 0.98, 1.84, 0.4, 'lav', 'star'); const up = new THREE.Group(); bedding(up, 0.98, 1.84, 1.24, 'yellow'); [...up.children].forEach(o => g.add(o)); return g;
  },
  sofaCream() {   // 솜사탕 소파
    const g = new THREE.Group(), f = F('pink');
    put(g, soft(1.34, 0.2, 0.7, { r: 0.07, puff: 0, wrinkle: 0.001 }), f, 0, 0.17, 0); [-0.42, 0, 0.42].forEach((x, i) => ball(g, i === 1 ? 0.3 : 0.26, f, x, i === 1 ? 0.5 : 0.44, -0.22, [1, 0.95, 0.5]));
    [-1, 1].forEach(k => { ball(g, 0.17, f, k * 0.62, 0.3, 0.04, [0.8, 1, 1.75]); put(g, soft(0.54, 0.13, 0.54, { r: 0.055, puff: 0.03, wrinkle: 0.003, seed: 3 + k }), F('cream'), k * 0.265, 0.3, 0.08); [-0.24, 0.24].forEach(z => put(g, cyl(0.028, 0.02, 0.1, 12), W(), k * 0.5, 0.05, z)); });
    put(g, ext(star(0.17, 0.62), 0.11, 0.05), F('yellow'), -0.4, 0.5, 0.04, [-0.3, 0.3, 0.1]); return g;
  },
  sofaBear() {   // 곰돌이 소파
    const g = new THREE.Group(), f = F('#d8a878'), l = F('cream');
    put(g, soft(1.0, 0.22, 0.66, { r: 0.08, puff: 0, wrinkle: 0.001 }), f, 0, 0.17, 0.02); ball(g, 0.42, f, 0, 0.52, -0.2, [1.12, 0.86, 0.42]);
    [-1, 1].forEach(k => { ball(g, 0.125, f, k * 0.33, 0.85, -0.22, [1, 1, 0.5]); ball(g, 0.075, l, k * 0.33, 0.85, -0.17, [1, 1, 0.35]); ball(g, 0.15, f, k * 0.47, 0.3, 0.08, [0.85, 0.95, 1.7]); ball(g, 0.075, l, k * 0.47, 0.3, 0.32, [1, 1, 0.3]); });
    put(g, soft(0.68, 0.13, 0.52, { r: 0.055, puff: 0.03, seed: 4 }), l, 0, 0.3, 0.09); ball(g, 0.1, l, 0, 0.62, -0.035, [1.2, 0.8, 0.35]); face(g, 0, 0.7, -0.025, 2.4); return g;
  },
  beanbag() { const g = new THREE.Group(); ball(g, 0.4, F('mint'), 0, 0.2, 0, [1.05, 0.55, 1.05]); ball(g, 0.32, F('mint'), 0, 0.42, -0.17, [1.05, 0.85, 0.62], [-0.3, 0, 0]); ball(g, 0.035, C('yellow'), 0, 0.7, -0.24); ball(g, 0.27, F('#c4ebdd'), 0, 0.31, 0.08, [1, 0.32, 0.95]); return g; },
  chairRabbit() {   // 토끼 의자
    const g = new THREE.Group(), w = C('white'); put(g, ext(rr(0.4, 0.38, 0.12), 0.05, 0.016), F('pink'), 0, 0.31, 0, [PI / 2, 0, 0]); legs(g, 0.14, 0.13, 0.29, W());
    put(g, ext(blobShape([[0, 0.14, 0.175], [0, 0.1, 0.17]], 0, 0.12), 0.045, 0.015), w, 0, 0.36, -0.17); [-1, 1].forEach(k => { put(g, ext(rr(0.085, 0.26, 0.042), 0.04, 0.012), w, k * 0.085, 0.75, -0.17, [0, 0, k * -0.14]); put(g, ext(rr(0.035, 0.17, 0.017), 0.008, 0.003), C('pink'), k * 0.085, 0.75, -0.147, [0, 0, k * -0.14]); }); face(g, 0, 0.53, -0.145, 1.5); return g;
  },
  chairSchool() {   // 빙글 공부 의자
    const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; put(g, rbox(0.04, 0.03, 0.22, 0.012), C('white'), Math.sin(a) * 0.12, 0.07, Math.cos(a) * 0.12, [0, a, 0]); ball(g, 0.027, C('dark'), Math.sin(a) * 0.22, 0.027, Math.cos(a) * 0.22); }
    put(g, cyl(0.022, 0.022, 0.24, 14), M(), 0, 0.18, 0); put(g, soft(0.42, 0.08, 0.4, { r: 0.038, puff: 0.012, wrinkle: 0.001 }), F('sky'), 0, 0.33, 0.01); put(g, rbox(0.05, 0.26, 0.025, 0.01), C('white'), 0, 0.46, -0.2); put(g, ext(cloud(0.42, 0.27), 0.05, 0.018), C('sky'), 0, 0.5, -0.18); return g;
  },
  stool() {   // 버섯 의자
    const g = new THREE.Group(); lathe(g, [[0, 0], [0.12, 0], [0.125, 0.03], [0.085, 0.12], [0.09, 0.22], [0, 0.22]], C('cream')); lathe(g, [[0, 0.19], [0.17, 0.19], [0.205, 0.215], [0.2, 0.25], [0.15, 0.3], [0.07, 0.325], [0, 0.33]], F('coral'));
    [[0, 0.02], [0.11, 0.05], [-0.1, 0.07], [0.03, -0.12], [-0.08, -0.07], [0.05, 0.14]].forEach(([x, z]) => { const r = Math.hypot(x, z); ball(g, 0.027, C('white', 0.8), x, 0.328 - r * r * 1.9, z, [1, 0.25, 1], [z * 3, 0, -x * 3]); }); return g;
  },
  horse() {   // 흔들 목마
    const g = new THREE.Group(), w = C('white'), m = F('rose');
    [-1, 1].forEach(k => { put(g, new THREE.TorusGeometry(0.75, 0.022, 10, 30, 1.15), W(), k * 0.15, 0.772, 0, [PI, PI / 2, 0]).rotation.set(0, PI / 2, 0); });
    g.children.forEach(o => { o.geometry = o.geometry.clone().rotateZ(-PI / 2 - 0.575); });
    ball(g, 0.15, w, 0, 0.42, 0, [0.82, 0.85, 1.6]); [-1, 1].forEach(k => [-0.17, 0.17].forEach(z => put(g, cyl(0.035, 0.026, 0.36, 12), w, k * 0.1, 0.22, z * 1.15, [z > 0 ? -0.12 : 0.12, 0, k * 0.16])));
    put(g, cyl(0.065, 0.1, 0.32, 18), w, 0, 0.6, 0.23, [0.5, 0, 0]); ball(g, 0.095, w, 0, 0.77, 0.34, [0.82, 0.85, 1.4], [0.45, 0, 0]); [-1, 1].forEach(k => { ball(g, 0.026, w, k * 0.045, 0.87, 0.28, [0.7, 1.7, 0.6]); ball(g, 0.012, EYE(), k * 0.073, 0.8, 0.38); ball(g, 0.018, C('#ff9fb0', 0.7), k * 0.07, 0.755, 0.41, [0.5, 0.8, 1]); });
    for (let i = 0; i < 6; i++) ball(g, 0.045, m, 0, 0.88 - i * 0.055, 0.24 - i * 0.035, [0.8, 1, 1]); [0, 1, 2].forEach(i => ball(g, 0.045, m, 0, 0.44 - i * 0.055, -0.25 - i * 0.025, [0.8, 1.1, 0.8])); put(g, soft(0.26, 0.07, 0.27, { r: 0.034, puff: 0.012 }), F('sky'), 0, 0.555, -0.03); put(g, cyl(0.016, 0.016, 0.32, 12), W(), 0, 0.7, 0.27, [0, 0, PI / 2]); return g;
  },

  // ── 탁자·수납 ──
  tableRound() { const g = new THREE.Group(); put(g, ext(blobShape([[-0.18, 0, 0.27], [0.18, 0, 0.27], [0, 0, 0.25]], 0, 0), 0.045, 0.016), C('yellow'), 0, 0.42, 0, [PI / 2, 0, 0]); legs(g, 0.26, 0.14, 0.4, W()); return g; },
  desk() {   // 구름 공부 책상
    const g = new THREE.Group(); put(g, rbox(1.0, 0.035, 0.5, 0.015), W(), 0, 0.54, 0); [-1, 1].forEach(k => [-0.2, 0.2].forEach(z => put(g, cyl(0.024, 0.017, 0.53, 14), C('white'), k * 0.45, 0.265, z))); put(g, rbox(0.4, 0.13, 0.42, 0.015), C('white'), 0.24, 0.455, 0); knob(g, 0.24, 0.455, 0.215, 'rose'); put(g, ext(cloud(0.92, 0.3), 0.035, 0.012), C('sky'), 0, 0.55, -0.23); return g;
  },
  sideTable() { const g = new THREE.Group(); put(g, ext(cloud(0.46, 0.34), 0.04, 0.015), C('white'), 0, 0.4, 0.16, [-PI / 2, 0, 0]); legs(g, 0.12, 0.09, 0.39, W()); return g; },
  shelf() {   // 집 모양 책장
    const g = new THREE.Group(), m = C('white'), w = 0.84, H = 0.96;
    put(g, ext(poly([[-w / 2, 0.05], [w / 2, 0.05], [w / 2, H], [0, H + 0.36], [-w / 2, H]]), 0.02, 0.004), C('#ffe3ea'), 0, 0, -0.13); [-1, 1].forEach(k => { put(g, rbox(0.035, H, 0.3, 0.01), m, k * w / 2, H / 2, 0); put(g, rbox(0.035, 0.58, 0.34, 0.01), C('rose'), k * 0.215, H + 0.185, 0, [0, 0, k * 0.866]); });
    [0.06, 0.37, 0.67, 0.96].forEach(y => put(g, rbox(w, 0.03, 0.29, 0.008), m, 0, y, 0)); put(g, rbox(0.025, 0.31, 0.27, 0.008), m, -0.06, 0.52, 0);
    books(g, -0.38, -0.1, 0.385, 0, 1, 0.24); books(g, 0.02, 0.24, 0.685, 0, 4, 0.23); books(g, 0.2, 0.38, 0.385, 0, 7, 0.2); [[-0.2, 'yellow'], [0.2, 'mint']].forEach(([x, k]) => { put(g, rbox(0.36, 0.22, 0.25, 0.03), C(k), x, 0.19, 0.01); put(g, ext(star(0.045), 0.01, 0.003), C('white'), x, 0.19, 0.14); });
    const t = new THREE.Group(); animal(t, 'lav', { ear: 'long' }); t.scale.setScalar(0.52); t.position.set(-0.24, 0.685, 0.02); g.add(t); ball(g, 0.055, C('coral'), 0.07, 0.44, 0.03); put(g, ext(cloud(0.24, 0.15), 0.03, 0.01), C('sky'), 0, 1.03, 0.02); return g;
  },
  toyBox() {   // 장난감 정리함
    const g = new THREE.Group(); [-1, 1].forEach(k => put(g, rbox(0.035, 0.7, 0.36, 0.012), W(), k * 0.5, 0.35, 0)); put(g, rbox(1.02, 0.03, 0.36, 0.01), W(), 0, 0.71, 0); put(g, rbox(0.98, 0.64, 0.02, 0.006), W(), 0, 0.38, -0.165);
    ['rose', 'yellow', 'mint', 'sky', 'lav', 'coral'].forEach((k, i) => { const x = (i % 3 - 1) * 0.315, y = i < 3 ? 0.5 : 0.19; put(g, rbox(0.29, 0.2, 0.3, 0.035), C(k), x, y, 0.03, [0.13, 0, 0]); put(g, rbox(0.3, 0.025, 0.32, 0.012), C('white'), x, y + 0.095, 0.045, [0.13, 0, 0]); const r = rnd(i + 3); for (let j = 0; j < 5; j++) { const q = ['coral', 'sky', 'yellow', 'mint', 'pink'][(i + j) % 5]; j % 2 ? ball(g, 0.045, C(q), x - 0.1 + r() * 0.2, y + 0.115, r() * 0.12) : put(g, rbox(0.07, 0.07, 0.07, 0.01), C(q), x - 0.1 + r() * 0.2, y + 0.115, r() * 0.12, [r(), r(), r()]); } }); return g;
  },
  drawers() {   // 무지개 서랍장
    const g = new THREE.Group(); put(g, rbox(0.78, 0.74, 0.4, 0.03), C('white'), 0, 0.45, 0); [[-0.32, -0.14], [0.32, -0.14], [-0.32, 0.14], [0.32, 0.14]].forEach(([x, z]) => put(g, cyl(0.026, 0.02, 0.09, 12), W(), x, 0.045, z));
    ['pink', 'yellow', 'mint', 'sky'].forEach((k, i) => { const y = 0.72 - i * 0.172; put(g, rbox(0.7, 0.155, 0.03, 0.014), C(k), 0, y, 0.2); [-0.18, 0.18].forEach(x => put(g, ext(heart(0.02), 0.022, 0.006), C('white'), x, y, 0.225)); }); return g;
  },
  wardrobe() {   // 구름 옷장
    const g = new THREE.Group(); put(g, rbox(0.9, 1.3, 0.46, 0.035), C('sky'), 0, 0.72, 0); [-1, 1].forEach(k => { put(g, rbox(0.4, 1.16, 0.03, 0.02), C('white'), k * 0.212, 0.72, 0.232); put(g, ext(cloud(0.24, 0.14), 0.012, 0.004), C('#d8ecfb'), k * 0.212, 0.95, 0.25); knob(g, k * 0.05, 0.7, 0.258, 'yellow', 0.02); [-0.15, 0.15].forEach(z => put(g, cyl(0.03, 0.024, 0.08, 12), W(), k * 0.37, 0.04, z)); }); put(g, ext(cloud(0.86, 0.26), 0.08, 0.025), C('white'), 0, 1.36, 0.1); return g;
  },
  tvStand() { const g = new THREE.Group(); put(g, rbox(1.3, 0.3, 0.38, 0.03), C('white'), 0, 0.27, 0); put(g, rbox(1.34, 0.03, 0.4, 0.012), W(), 0, 0.43, 0); [['pink', -0.42], ['yellow', 0], ['mint', 0.42]].forEach(([k, x]) => { put(g, rbox(0.395, 0.23, 0.025, 0.012), C(k), x, 0.268, 0.19); knob(g, x, 0.29, 0.21, 'white'); }); [[-0.56, -0.13], [0.56, -0.13], [-0.56, 0.13], [0.56, 0.13]].forEach(([x, z]) => put(g, cyl(0.026, 0.02, 0.12, 12), W(), x, 0.06, z)); return g; },
  vanity() {   // 유나 화장대
    const g = new THREE.Group(); put(g, rbox(0.8, 0.14, 0.38, 0.025), C('white'), 0, 0.5, 0); [-0.19, 0.19].forEach(x => { put(g, rbox(0.34, 0.1, 0.02, 0.01), C('pink'), x, 0.5, 0.19); knob(g, x, 0.5, 0.205); }); [-1, 1].forEach(k => [-0.14, 0.14].forEach(z => put(g, cyl(0.024, 0.016, 0.44, 14), C('white'), k * 0.35, 0.22, z)));
    put(g, ext(heart(0.27), 0.04, 0.018), C('pink'), 0, 0.86, -0.15); put(g, ext(heart(0.215), 0.012, 0.004), std('#eaf4fb', 0.08, { metalness: 0.55 }), 0, 0.862, -0.125); [['coral', -0.28], ['lav', -0.21]].forEach(([k, x]) => { put(g, cyl(0.022, 0.026, 0.07, 14), C(k), x, 0.605, 0.02); ball(g, 0.016, C('yellow'), x, 0.65, 0.02); }); ball(g, 0.035, F('rose'), 0.27, 0.6, 0.03, [1.5, 0.8, 0.8]); return g;
  },

  dining() {   // 식탁 세트: 네모 식탁 + 의자 넷
    const g = new THREE.Group(); put(g, ext(rr(1.05, 0.62, 0.12), 0.045, 0.014), W(), 0, 0.53, 0, [PI / 2, 0, 0]); legs(g, 0.4, 0.2, 0.51, C('white'), 0.026);
    [[-0.27, 1, 'rose'], [0.27, 1, 'mint'], [-0.27, -1, 'yellow'], [0.27, -1, 'sky']].forEach(([x, k, c]) => { const s = new THREE.Group(); put(s, rbox(0.3, 0.035, 0.28, 0.016), C(c), 0, 0.3, 0); put(s, soft(0.26, 0.035, 0.24, { r: 0.016, puff: 0.008 }), F('cream'), 0, 0.325, 0); [-1, 1].forEach(q => put(s, cyl(0.012, 0.012, 0.3, 10), C('white'), q * 0.11, 0.45, 0.125, [0.08, 0, 0])); put(s, ext(cloud(0.3, 0.17), 0.026, 0.01), C(c), 0, 0.5, 0.135); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(s, cyl(0.014, 0.011, 0.29, 10), W(), a * 0.11, 0.145, b * 0.1)); s.position.set(x, 0, k * 0.4); if (k < 0) s.rotation.y = PI; g.add(s); });
    return g;
  },
  massage() {   // 안마의자
    const g = new THREE.Group(), out = C('#e8dccd', 0.3), f = F('#b98d6d'), l = F('#e9c9ab');
    put(g, rbox(0.62, 0.14, 0.86, 0.06), C('#5a4b46', 0.35), 0, 0.09, 0); [-1, 1].forEach(k => { const s = new THREE.Shape(); s.moveTo(-0.44, 0.08); s.bezierCurveTo(-0.56, 0.5, -0.5, 0.72, -0.3, 0.76); s.bezierCurveTo(-0.05, 0.62, 0.2, 0.62, 0.36, 0.52); s.bezierCurveTo(0.46, 0.42, 0.42, 0.16, 0.34, 0.08); s.lineTo(-0.44, 0.08); put(g, ext(s, 0.12, 0.045), out, k * 0.36, 0, 0, [0, -PI / 2, 0]); put(g, rbox(0.012, 0.03, 0.5, 0.005), C('sky', 0.2), k * 0.428, 0.32, -0.02); });
    put(g, soft(0.54, 0.16, 0.56, { r: 0.07, puff: 0.03 }), f, 0, 0.31, 0.07); put(g, soft(0.54, 0.17, 0.74, { r: 0.075, puff: 0.03, seed: 4 }), f, 0, 0.68, -0.33, [PI / 2 - 0.42, 0, 0]); [-0.14, 0.02, 0.18].forEach(y => put(g, soft(0.4, 0.05, 0.13, { r: 0.024, puff: 0.012 }), l, 0, 0.66 + y, -0.235 - y * 0.42, [PI / 2 - 0.42, 0, 0]));
    put(g, soft(0.36, 0.1, 0.17, { r: 0.048, puff: 0.02 }), l, 0, 0.98, -0.37, [PI / 2 - 0.42, 0, 0]); [-1, 1].forEach(k => ball(g, 0.075, f, k * 0.2, 1.07, -0.47, [1, 1, 0.5])); put(g, soft(0.5, 0.13, 0.36, { r: 0.06, puff: 0.02 }), f, 0, 0.22, 0.45, [0.85, 0, 0]); put(g, rbox(0.1, 0.15, 0.025, 0.01), C('dark', 0.25), 0.4, 0.64, 0.12, [-0.5, 0, 0]); return g;
  },

  // ── 가전 ──
  dryer() {   // 구름 건조기
    const g = new THREE.Group(), z = 0.262; put(g, rbox(0.62, 0.78, 0.52, 0.045), C('lav', 0.25), 0, 0.41, 0); put(g, rbox(0.56, 0.1, 0.02, 0.01), C('white'), 0, 0.71, z); put(g, rbox(0.16, 0.05, 0.01, 0.006), C('#4b5a78', 0.2), 0.0, 0.71, z + 0.012); knob(g, 0.19, 0.71, z + 0.012, 'rose', 0.03); put(g, new THREE.TorusGeometry(0.205, 0.034, 14, 44), C('white', 0.25), 0, 0.37, z + 0.005); put(g, cyl(0.2, 0.2, 0.01, 40), C('#7c86a8', 0.25), 0, 0.37, z, [PI / 2, 0, 0]);
    part(g, 'spin', 0, 0.37, z + 0.008, s => { [['white', 0.0], ['yellow', 2.1], ['pink', 4.2]].forEach(([k, a]) => { const c = put(s, ext(cloud(0.15, 0.1), 0.02, 0.008), F(k), Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0, [0, 0, a]); c.scale.z = 0.5; }); }); put(g, ext(cloud(0.3, 0.16), 0.05, 0.018), C('white'), 0, 0.79, -0.02); [[-0.24, -0.18], [0.24, -0.18], [-0.24, 0.18], [0.24, 0.18]].forEach(([x, q]) => put(g, cyl(0.026, 0.026, 0.03, 12), C('dark'), x, 0.015, q)); return g;
  },
  styler() {   // 옷 관리기 (옷이 걸려 있다)
    const g = new THREE.Group(), b = C('#cfe0ee', 0.25), w = 0.5, H = 1.42, d = 0.46; [-1, 1].forEach(k => put(g, rbox(0.035, H, d, 0.015), b, k * (w / 2 - 0.018), H / 2 + 0.03, 0)); put(g, rbox(w, H, 0.03, 0.012), b, 0, H / 2 + 0.03, -d / 2 + 0.015); put(g, rbox(w, 0.05, d, 0.02), b, 0, H + 0.02, 0); put(g, rbox(w, 0.24, d, 0.02), C('white', 0.25), 0, 0.15, 0);
    lit(g, new THREE.PlaneGeometry(w - 0.08, H - 0.36), '#eef6fc', 0, 0.84, -d / 2 + 0.034, null, '#bfe6ff'); put(g, cyl(0.012, 0.012, w - 0.06, 10), M(), 0, 1.33, 0, [0, 0, PI / 2]); [['rose', -0.12], ['yellow', 0.01], ['mint', 0.14]].forEach(([k, x], i) => { put(g, new THREE.TorusGeometry(0.02, 0.004, 6, 14), M(), x, 1.33, 0.0); put(g, ext(poly([[-0.05, 0], [-0.17, -0.1], [-0.12, -0.17], [-0.09, -0.14], [-0.13 - i * 0.02, -0.46], [0.13 + i * 0.02, -0.46], [0.09, -0.14], [0.12, -0.17], [0.17, -0.1], [0.05, 0]]), 0.035, 0.012), F(k), x, 1.28, 0.02, [0, PI / 2 - 0.35, 0]); });
    const gl = put(g, rbox(w - 0.05, H - 0.32, 0.012, 0.01), std('#dcecf7', 0.05, { transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.85, d / 2 - 0.01); gl.castShadow = false; put(g, cyl(0.01, 0.01, 0.4, 10), M(), w / 2 - 0.07, 0.86, d / 2 + 0.02); face(g, 0, 0.17, d / 2 + 0.002, 2); return g;
  },
  dishwasher() {   // 식기세척기
    const g = new THREE.Group(), z = 0.25; put(g, rbox(0.56, 0.7, 0.48, 0.03), C('#dbe7f1', 0.25), 0, 0.37, 0); put(g, rbox(0.6, 0.035, 0.52, 0.012), W(), 0, 0.735, 0); put(g, rbox(0.5, 0.5, 0.025, 0.02), C('white', 0.2), 0, 0.31, z); put(g, rbox(0.5, 0.09, 0.02, 0.01), C('teal', 0.25), 0, 0.645, z); put(g, cyl(0.012, 0.012, 0.36, 10), M(), 0, 0.53, z + 0.035, [0, 0, PI / 2]); [-0.16, -0.1, -0.04].forEach((x, i) => knob(g, x, 0.645, z + 0.012, ['yellow', 'rose', 'white'][i], 0.013)); put(g, rbox(0.13, 0.045, 0.01, 0.005), C('#3c4a62', 0.2), 0.13, 0.645, z + 0.011);
    put(g, cyl(0.12, 0.12, 0.012, 34), C('sky'), 0, 0.29, z + 0.018, [PI / 2, 0, 0]); put(g, cyl(0.08, 0.08, 0.014, 30), C('white'), 0, 0.29, z + 0.02, [PI / 2, 0, 0]); face(g, 0, 0.295, z + 0.029, 1.7); [[-0.15, 0.4, 0.024], [0.17, 0.19, 0.03], [0.14, 0.42, 0.018]].forEach(([x, y, r]) => ball(g, r, C('sky', 0.1), x, y, z + 0.014, [1, 1, 0.3])); return g;
  },
  oven() {   // 빵 굽는 오븐
    const g = new THREE.Group(), z = 0.25; put(g, rbox(0.6, 0.7, 0.48, 0.035), C('coral', 0.25), 0, 0.37, 0); put(g, rbox(0.62, 0.03, 0.5, 0.012), C('white'), 0, 0.73, 0); [[-0.14, 0.09], [0.14, 0.09], [-0.14, -0.12], [0.14, -0.12]].forEach(([x, q]) => { put(g, cyl(0.075, 0.075, 0.01, 28), C('dark'), x, 0.75, q); put(g, new THREE.TorusGeometry(0.05, 0.007, 8, 24), M(), x, 0.757, q, [PI / 2, 0, 0]); }); [-0.2, -0.1, 0.1, 0.2].forEach((x, i) => knob(g, x, 0.645, z, ['white', 'yellow', 'yellow', 'white'][i], 0.024));
    put(g, rbox(0.5, 0.44, 0.025, 0.02), C('white', 0.25), 0, 0.34, z); lit(g, new THREE.PlaneGeometry(0.38, 0.25), '#5a4238', 0, 0.32, z + 0.014, null, '#ffb35c'); [-0.1, 0, 0.1].forEach(x => { const b = ball(g, 0.042, C('#e3a55d', 0.8), x, 0.285, z + 0.012, [1.05, 0.8, 0.3]); b.castShadow = false; }); put(g, rbox(0.36, 0.008, 0.012, 0.003), M(), 0, 0.25, z + 0.018); put(g, cyl(0.012, 0.012, 0.36, 10), M(), 0, 0.51, z + 0.035, [0, 0, PI / 2]); [-1, 1].forEach(k => put(g, cyl(0.03, 0.024, 0.05, 12), W(), k * 0.23, 0.025, 0.15)); return g;
  },
  bigTv() {   // 커다란 벽 텔레비전
    const g = new THREE.Group(); put(g, rbox(1.5, 0.88, 0.05, 0.02), C('#2c313d', 0.25), 0, 0, 0.03); put(g, rbox(1.52, 0.02, 0.055, 0.008), M(), 0, -0.44, 0.03); put(g, rbox(0.86, 0.085, 0.08, 0.035), C('#3b4150', 0.5), 0, -0.53, 0.045); const s = put(g, new THREE.PlaneGeometry(1.44, 0.81), std('#23283a', 0.2, { emissive: '#ffffff', emissiveIntensity: 0 }), 0, 0.005, 0.0565); s.castShadow = false; s.userData.keep = s.userData.screen = true; return g;
  },
  computer() {   // 유나 컴퓨터: 모니터 · 자판 · 토끼 마우스
    const g = new THREE.Group(); put(g, rbox(0.56, 0.35, 0.03, 0.022), C('pink', 0.3), 0, 0.32, -0.08); const s = put(g, new THREE.PlaneGeometry(0.5, 0.281), std('#2d3142', 0.22, { emissive: '#ffffff', emissiveIntensity: 0 }), 0, 0.325, -0.0635); s.castShadow = false; s.userData.keep = s.userData.screen = true; put(g, cyl(0.018, 0.022, 0.14, 14), C('white'), 0, 0.09, -0.1); put(g, cyl(0.1, 0.11, 0.014, 34), C('white'), 0, 0.008, -0.09); [-1, 1].forEach(k => ball(g, 0.04, C('pink', 0.3), k * 0.17, 0.5, -0.08, [1, 1, 0.4]));
    put(g, rbox(0.38, 0.018, 0.13, 0.008), C('white', 0.35), -0.04, 0.012, 0.09); for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) put(g, rbox(0.028, 0.012, 0.028, 0.004), C(['cream', 'sky', 'pink', 'mint', 'yellow'][(i + r) % 5]), -0.198 + i * 0.035, 0.024, 0.053 + r * 0.037); ball(g, 0.034, C('white', 0.25), 0.22, 0.016, 0.09, [0.85, 0.55, 1.2]); [-1, 1].forEach(k => ball(g, 0.011, C('pink'), 0.22 + k * 0.013, 0.033, 0.066, [0.8, 0.6, 2])); return g;
  },
  karaoke() {   // 노래방 마이크와 스피커
    const g = new THREE.Group(); put(g, rbox(0.34, 0.62, 0.3, 0.05), C('lav', 0.3), -0.12, 0.33, -0.05); [[0.2, 0.1], [0.44, 0.075]].forEach(([y, r]) => { put(g, cyl(r, r, 0.02, 34), C('white'), -0.12, y, 0.1, [PI / 2, 0, 0]); put(g, cyl(r * 0.78, r * 0.78, 0.026, 32), C('#5b5470', 0.6), -0.12, y, 0.1, [PI / 2, 0, 0]); ball(g, r * 0.32, C('yellow'), -0.12, y, 0.112, [1, 1, 0.5]); }); ['coral', 'yellow', 'mint'].forEach((k, i) => knob(g, -0.2 + i * 0.08, 0.58, 0.1, k, 0.014)); put(g, ext(star(0.07), 0.03, 0.01), C('yellow'), -0.12, 0.7, -0.05);
    put(g, cyl(0.11, 0.12, 0.018, 32), C('white'), 0.2, 0.01, 0.06); put(g, cyl(0.011, 0.011, 0.72, 12), M(), 0.2, 0.37, 0.06); put(g, cyl(0.022, 0.015, 0.14, 16), C('rose', 0.25), 0.2, 0.75, 0.085, [0.9, 0, 0]); ball(g, 0.038, std('#c9ced6', 0.35, { metalness: 0.7 }), 0.2, 0.8, 0.15); return g;
  },
  fridge() {   // 민트 냉장고 (문이 열린다)
    const g = new THREE.Group(), b = C('mint', 0.25), w = 0.62, wall = (x, y, ww, h, d, z) => put(g, rbox(ww, h, d, 0.02), b, x, y, z);
    wall(-w / 2 + 0.025, 0.7, 0.05, 1.3, 0.5, 0); wall(w / 2 - 0.025, 0.7, 0.05, 1.3, 0.5, 0); wall(0, 0.7, w, 1.3, 0.05, -0.23); wall(0, 1.335, w, 0.05, 0.5, 0); wall(0, 0.09, w, 0.07, 0.5, 0); wall(0, 0.93, w, 0.05, 0.5, 0); put(g, rbox(w - 0.09, 0.8, 0.01, 0.003), C('white'), 0, 0.52, -0.2);
    [0.36, 0.64].forEach(y => put(g, rbox(w - 0.1, 0.012, 0.36, 0.004), C('#e3f3fb', 0.1), 0, y, -0.02)); [[-0.16, 0.13, 'coral'], [0, 0.13, 'yellow'], [0.15, 0.13, 'rose'], [-0.12, 0.37, 'mint']].forEach(([x, y, k]) => ball(g, 0.05, C(k), x, y + 0.05, 0.05)); put(g, rbox(0.09, 0.17, 0.09, 0.01), C('white'), 0.13, 0.46, 0.04); put(g, rbox(0.09, 0.05, 0.092, 0.004), C('blue'), 0.13, 0.43, 0.04); put(g, cyl(0.1, 0.1, 0.07, 24), C('cream'), -0.05, 0.685, 0.02); ball(g, 0.028, C('rose'), -0.05, 0.74, 0.02);
    [[-0.24, -0.17], [0.24, -0.17], [-0.24, 0.17], [0.24, 0.17]].forEach(([x, z]) => put(g, cyl(0.025, 0.02, 0.06, 12), M(), x, 0.03, z)); put(g, rbox(w, 0.38, 0.05, 0.022), b, 0, 1.155, 0.27); put(g, cyl(0.013, 0.013, 0.2, 10), M(), 0.23, 1.12, 0.32); put(g, ext(cloud(0.2, 0.12), 0.014, 0.005), C('white'), -0.08, 1.12, 0.3);
    part(g, 'door', -w / 2, 0.51, 0.25, s => { put(s, rbox(w, 0.86, 0.05, 0.022), b, w / 2, 0, 0.02); put(s, cyl(0.013, 0.013, 0.3, 10), M(), w - 0.08, 0.2, 0.07); face(s, w / 2 - 0.03, 0.12, 0.048, 2.6); put(s, ext(star(0.035), 0.01, 0.003), C('yellow'), 0.13, -0.18, 0.05); put(s, ext(heart(0.026), 0.01, 0.003), C('rose'), 0.4, -0.24, 0.05); });
    return g;
  },
  washer() {   // 동글 세탁기
    const g = new THREE.Group(), z = 0.262; put(g, rbox(0.62, 0.78, 0.52, 0.045), C('white', 0.25), 0, 0.41, 0); put(g, rbox(0.56, 0.1, 0.02, 0.01), C('sky'), 0, 0.71, z); knob(g, 0.17, 0.71, z + 0.012, 'yellow', 0.032); [-0.2, -0.13].forEach((x, i) => knob(g, x, 0.71, z + 0.01, i ? 'mint' : 'rose', 0.016));
    put(g, new THREE.TorusGeometry(0.195, 0.032, 14, 44), C('sky', 0.25), 0, 0.37, z + 0.005); put(g, cyl(0.19, 0.19, 0.01, 40), C('#5d6f8c', 0.3), 0, 0.37, z, [PI / 2, 0, 0]);
    part(g, 'spin', 0, 0.37, z + 0.008, s => { ['rose', 'yellow', 'white', 'mint', 'lav'].forEach((k, i) => { const a = i * 1.257; ball(s, 0.062, F(k), Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0, [1.1, 0.8, 0.16], [0, 0, a]); }); });
    [-1, 1].forEach(k => ball(g, 0.055, C('sky'), k * 0.2, 0.82, -0.02, [1, 1, 0.5])); [[-0.24, -0.18], [0.24, -0.18], [-0.24, 0.18], [0.24, 0.18]].forEach(([x, q]) => put(g, cyl(0.026, 0.026, 0.03, 12), C('dark'), x, 0.015, q)); return g;
  },
  sink() {   // 꼬마 주방: 개수대 + 가스레인지 + 오븐
    const g = new THREE.Group(), w = 1.16; put(g, rbox(w, 0.52, 0.46, 0.02), C('white'), 0, 0.3, 0); put(g, rbox(w + 0.03, 0.035, 0.49, 0.012), W(), 0, 0.575, 0); put(g, rbox(w, 0.44, 0.03, 0.012), C('#d4efe6'), 0, 0.81, -0.225); put(g, rbox(w, 0.03, 0.16, 0.01), W(), 0, 1.03, -0.17);
    [-0.4, -0.02].forEach((x, i) => { put(g, rbox(0.35, 0.42, 0.025, 0.015), C(i ? 'yellow' : 'mint'), x, 0.3, 0.232); knob(g, x + (i ? -0.12 : 0.12), 0.42, 0.25, 'white'); }); put(g, rbox(0.35, 0.42, 0.025, 0.015), C('pink'), 0.37, 0.3, 0.232); put(g, rbox(0.25, 0.17, 0.01, 0.02), C('#5b6478', 0.15), 0.37, 0.27, 0.245); put(g, cyl(0.011, 0.011, 0.26, 10), M(), 0.37, 0.4, 0.265, [0, 0, PI / 2]); [0.28, 0.37, 0.46].forEach((x, i) => knob(g, x, 0.47, 0.25, ['coral', 'yellow', 'sky'][i], 0.017));
    put(g, rbox(0.38, 0.012, 0.3, 0.03), M(), -0.33, 0.592, 0.03); put(g, rbox(0.31, 0.008, 0.23, 0.03), C('#b9c4d0', 0.3), -0.33, 0.597, 0.03); put(g, cyl(0.013, 0.013, 0.2, 12), M(), -0.33, 0.69, -0.13); put(g, new THREE.TorusGeometry(0.045, 0.013, 10, 18, PI), M(), -0.33, 0.79, -0.085, [0, PI / 2, 0]);
    [0.25, 0.47].forEach(x => { put(g, cyl(0.085, 0.085, 0.012, 28), C('dark'), x, 0.597, 0.02); put(g, new THREE.TorusGeometry(0.058, 0.008, 8, 24), C('coral'), x, 0.605, 0.02, [PI / 2, 0, 0]); }); put(g, cyl(0.08, 0.075, 0.09, 26), C('rose', 0.25), 0.25, 0.652, 0.02); put(g, cyl(0.083, 0.083, 0.012, 26), C('white'), 0.25, 0.702, 0.02); knob(g, 0.25, 0.718, 0.02); [-1, 1].forEach(k => ball(g, 0.02, C('white'), 0.25 + k * 0.092, 0.67, 0.02));
    [['yellow', -0.42], ['sky', -0.33], ['rose', -0.24]].forEach(([k, x]) => { put(g, cyl(0.03, 0.026, 0.06, 16), C(k), x, 1.076, -0.16); }); ball(g, 0.045, C('mint'), 0.1, 1.09, -0.16); [0.36, 0.44].forEach((x, i) => put(g, cyl(0.03, 0.03, 0.1, 16), C(i ? 'lav' : 'coral'), x, 1.095, -0.16)); return g;
  },
  microwave() {   // 전자레인지
    const g = new THREE.Group(); put(g, rbox(0.44, 0.26, 0.3, 0.035), C('yellow', 0.3), 0, 0.14, 0); lit(g, new THREE.PlaneGeometry(0.26, 0.16), '#5e5a66', -0.055, 0.145, 0.153); [[0.13, 0], [0.13, 0]].forEach(() => {}); put(g, ext(rr(0.3, 0.2, 0.03), 0.01, 0.003), C('white'), -0.055, 0.145, 0.148); g.children[1].position.z = 0.158; put(g, cyl(0.009, 0.009, 0.16, 10), M(), 0.105, 0.145, 0.17); knob(g, 0.165, 0.19, 0.153, 'coral', 0.022); knob(g, 0.165, 0.12, 0.153, 'mint', 0.022); [-1, 1].forEach(k => [-0.1, 0.1].forEach(z => put(g, cyl(0.016, 0.016, 0.015, 10), C('dark'), k * 0.17, 0.007, z))); [-1, 1].forEach(k => ball(g, 0.04, C('yellow', 0.3), k * 0.15, 0.27, 0, [1, 1, 0.55])); return g;
  },
  toaster() { const g = new THREE.Group(); put(g, rbox(0.3, 0.19, 0.17, 0.06), C('rose', 0.25), 0, 0.11, 0); put(g, rbox(0.24, 0.02, 0.1, 0.008), C('dark'), 0, 0.2, 0); [-0.025, 0.025].forEach(z => { put(g, ext(rr(0.15, 0.13, 0.035), 0.02, 0.006), C('#f3d19c', 0.9), 0, 0.225, z); }); face(g, 0, 0.125, 0.086, 1.4); put(g, rbox(0.03, 0.02, 0.04, 0.006), C('white'), 0.16, 0.14, 0); [-1, 1].forEach(k => ball(g, 0.018, C('dark'), k * 0.1, 0.014, 0.04)); return g; },
  fan() {   // 꽃 선풍기 (날개가 돈다)
    const g = new THREE.Group(); lathe(g, [[0, 0], [0.16, 0], [0.165, 0.02], [0.05, 0.05], [0, 0.05]], C('white')); put(g, cyl(0.018, 0.02, 0.62, 14), C('white'), 0, 0.35, 0); put(g, cyl(0.055, 0.06, 0.14, 20), C('white'), 0, 0.77, -0.04, [PI / 2, 0, 0]); knob(g, 0, 0.055, 0.1, 'rose', 0.018);
    [0.2, 0.135, 0.07].forEach(r => [0.09, -0.005].forEach(z => put(g, new THREE.TorusGeometry(r, 0.005, 6, 40), C('white'), 0, 0.77, z))); for (let i = 0; i < 12; i++) put(g, cyl(0.0035, 0.0035, 0.4, 6), C('white'), 0, 0.77, 0.092, [0, 0, i * PI / 12]); put(g, new THREE.TorusGeometry(0.205, 0.014, 10, 44), C('mint'), 0, 0.77, 0.043); ball(g, 0.035, C('yellow'), 0, 0.77, 0.095, [1, 1, 0.4]);
    part(g, 'spin', 0, 0.77, 0.045, s => { for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; ball(s, 0.075, C(['rose', 'yellow', 'mint', 'sky', 'lav'][i]), Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0, [1.1, 0.72, 0.09], [0.25, 0, a]); } }); return g;
  },
  airClean() {   // 곰돌이 공기청정기
    const g = new THREE.Group(); put(g, rbox(0.4, 0.62, 0.3, 0.1), C('white', 0.35), 0, 0.33, 0); [-1, 1].forEach(k => { ball(g, 0.075, C('white', 0.35), k * 0.13, 0.65, 0, [1, 1, 0.6]); ball(g, 0.043, C('pink'), k * 0.13, 0.65, 0.032, [1, 1, 0.4]); }); face(g, 0, 0.5, 0.153, 1.9); for (let i = 0; i < 6; i++) put(g, rbox(0.26, 0.012, 0.012, 0.005), C('gray'), 0, 0.13 + i * 0.035, 0.152); lit(g, new THREE.CircleGeometry(0.016, 20), '#cfe9df', 0, 0.38, 0.156, null, '#48e0a4'); return g;
  },
  humid() { const g = new THREE.Group(); put(g, ext(cloud(0.32, 0.22), 0.16, 0.05), C('white', 0.3), 0, 0.045, 0); put(g, rbox(0.3, 0.03, 0.18, 0.014), C('sky'), 0, 0.015, 0); face(g, 0, 0.14, 0.082, 1.4); put(g, cyl(0.018, 0.024, 0.025, 16), C('sky'), 0, 0.27, 0); return g; },
  robot() {   // 로봇 청소기 (바닥을 돌아다닌다)
    const g = new THREE.Group(); lathe(g, [[0, 0.012], [0.16, 0.012], [0.172, 0.025], [0.172, 0.062], [0.155, 0.08], [0, 0.084]], C('white', 0.25)); put(g, new THREE.TorusGeometry(0.17, 0.009, 8, 44), C('mint'), 0, 0.045, 0, [PI / 2, 0, 0]); [-1, 1].forEach(k => { ball(g, 0.05, C('white', 0.25), k * 0.085, 0.09, -0.085, [1, 0.6, 0.5]); ball(g, 0.03, C('pink'), k * 0.085, 0.094, -0.072, [1, 0.6, 0.4]); });
    [-1, 1].forEach(k => { ball(g, 0.017, EYE(), k * 0.055, 0.085, 0.055, [1, 0.35, 1.1]); ball(g, 0.022, C('#ff9fb0', 0.7), k * 0.095, 0.082, 0.085, [1.1, 0.2, 0.7]); }); put(g, new THREE.TorusGeometry(0.02, 0.0045, 8, 14, PI), EYE(), 0, 0.087, 0.075, [PI / 2, 0, 0]); lit(g, cyl(0.022, 0.022, 0.004, 20), '#d8f2e8', 0, 0.086, -0.03, null, '#3fd99a'); return g;
  },
  tv() {   // 곰돌이 텔레비전
    const g = new THREE.Group(); put(g, rbox(1.0, 0.6, 0.06, 0.03), C('white', 0.3), 0, 0.38, 0); [-1, 1].forEach(k => { ball(g, 0.09, C('white', 0.3), k * 0.34, 0.69, 0, [1, 1, 0.35]); ball(g, 0.052, C('pink'), k * 0.34, 0.69, 0.024, [1, 1, 0.25]); put(g, cyl(0.02, 0.026, 0.1, 12), W(), k * 0.3, 0.05, 0.02); }); put(g, rbox(0.7, 0.02, 0.2, 0.009), W(), 0, 0.01, 0.01);
    const s = put(g, new THREE.PlaneGeometry(0.9, 0.506), std('#2d3142', 0.22, { emissive: '#ffffff', emissiveIntensity: 0 }), 0, 0.385, 0.0315); s.castShadow = false; s.userData.keep = s.userData.screen = true; return g;
  },
  ac() {   // 구름 에어컨 (벽)
    const g = new THREE.Group(); put(g, rbox(0.82, 0.27, 0.19, 0.05), C('white', 0.3), 0, 0, 0.095); put(g, rbox(0.7, 0.03, 0.03, 0.01), C('#8fa0b5'), 0, -0.095, 0.185); put(g, rbox(0.72, 0.012, 0.06, 0.005), C('white'), 0, -0.115, 0.2, [0.5, 0, 0]); put(g, ext(cloud(0.19, 0.11), 0.012, 0.004), C('sky'), -0.24, -0.01, 0.192); face(g, 0.02, 0.03, 0.191, 1.6); lit(g, new THREE.CircleGeometry(0.013, 16), '#d8e8f5', 0.31, 0.03, 0.1925, null, '#3aa8ff'); return g;
  },
  boombox() {   // 분홍 카세트
    const g = new THREE.Group(), b = C('pink', 0.3); put(g, rbox(0.46, 0.24, 0.13, 0.05), b, 0, 0.125, 0); put(g, new THREE.TorusGeometry(0.13, 0.013, 10, 26, PI), C('white'), 0, 0.23, 0); [-1, 1].forEach(k => { put(g, cyl(0.075, 0.075, 0.012, 30), C('white'), k * 0.135, 0.115, 0.066, [PI / 2, 0, 0]); put(g, cyl(0.056, 0.056, 0.016, 28), C('mint'), k * 0.135, 0.115, 0.068, [PI / 2, 0, 0]); ball(g, 0.022, C('yellow'), k * 0.135, 0.115, 0.075, [1, 1, 0.5]); }); put(g, rbox(0.085, 0.06, 0.012, 0.008), C('cream'), 0, 0.09, 0.066); [-0.05, 0, 0.05].forEach((x, i) => knob(g, x, 0.19, 0.065, ['coral', 'yellow', 'sky'][i], 0.013)); return g;
  },
  piano() {   // 하얀 꼬마 피아노
    const g = new THREE.Group(), b = C('#ffd3dd', 0.22), key = C('white', 0.3), blk = C('dark', 0.3); put(g, rbox(1.06, 0.5, 0.24, 0.02), b, 0, 0.33, -0.12); put(g, rbox(1.1, 0.36, 0.2, 0.025), b, 0, 0.7, -0.13); put(g, rbox(1.14, 0.03, 0.26, 0.012), C('white'), 0, 0.89, -0.12); put(g, rbox(1.08, 0.06, 0.26, 0.015), b, 0, 0.47, 0.1); [-1, 1].forEach(k => { put(g, cyl(0.028, 0.022, 0.45, 14), C('white'), k * 0.49, 0.225, 0.18); put(g, rbox(0.05, 0.1, 0.25, 0.02), b, k * 0.52, 0.54, 0.1); });
    for (let i = 0; i < 21; i++) put(g, rbox(0.0445, 0.022, 0.14, 0.004), key, (i - 10) * 0.0465, 0.508, 0.145); for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) put(g, rbox(0.022, 0.024, 0.085, 0.004), blk, (i - 9.5) * 0.0465, 0.526, 0.12);
    put(g, rbox(0.34, 0.2, 0.012, 0.005), C('white'), 0, 0.68, -0.012, [-0.18, 0, 0]); put(g, ext(heart(0.045), 0.014, 0.005), C('rose'), -0.36, 0.7, -0.022); put(g, ext(star(0.055), 0.014, 0.005), C('yellow'), 0.36, 0.7, -0.022);
    put(g, soft(0.4, 0.07, 0.28, { r: 0.034, puff: 0.012, wrinkle: 0 }), F('rose'), 0, 0.3, 0.5); [[-0.15, 0.41], [0.15, 0.41], [-0.15, 0.59], [0.15, 0.59]].forEach(([x, z]) => put(g, cyl(0.02, 0.016, 0.27, 12), C('white'), x, 0.135, z)); return g;
  },

  // ── 조명 ──
  lampFloor() {   // 달님 스탠드
    const g = new THREE.Group(); put(g, ext(cloud(0.36, 0.2), 0.16, 0.05), C('white'), 0, 0.05, 0); put(g, cyl(0.013, 0.013, 0.86, 12), W(), 0, 0.6, 0); const s = new THREE.Shape(); s.absarc(0, 0, 0.2, 0.55, PI * 2 - 0.55); s.absarc(0.115, 0, 0.12, -1.05, 1.05, true); const m = ext(s, 0.075, 0.03); lit(g, m, '#ffe9a6', 0, 1.2, 0, [0, 0, 0.35], '#ffcf6a'); g.userData.lightY = 1.2; put(g, ext(star(0.05), 0.02, 0.007), C('yellow'), 0.15, 1.24, 0); return g;
  },
  lampTable() {   // 버섯 램프
    const g = new THREE.Group(); lathe(g, [[0, 0], [0.065, 0], [0.068, 0.012], [0.042, 0.07], [0.045, 0.16], [0, 0.16]], C('cream')); lit(g, new THREE.LatheGeometry(V2([[0.02, 0.145], [0.115, 0.14], [0.13, 0.16], [0.12, 0.2], [0.08, 0.245], [0.03, 0.265], [0, 0.268]]), 32), '#ffb0a0', 0, 0, 0, null, '#ff9a70'); [[0, 0], [0.07, 0.03], [-0.06, 0.05], [0.01, -0.08], [-0.05, -0.05], [0.03, 0.09]].forEach(([x, z]) => { const r = Math.hypot(x, z); ball(g, 0.016, C('white', 0.8), x, 0.27 - r * r * 4.6, z, [1, 0.4, 1], [z * 6, 0, -x * 6]); }); face(g, 0, 0.09, 0.044, 0.8); g.userData.lightY = 0.3; return g;
  },
  lampRabbit() { const g = new THREE.Group(), l = (r, x, y, z, sc, rot) => { const q = new THREE.SphereGeometry(r, 24, 16); q.scale(...(sc || [1, 1, 1])); lit(g, q, '#fff4e6', x, y, z, rot); }; l(0.1, 0, 0.085, 0, [1.08, 0.85, 1]); l(0.075, 0, 0.19, 0.01); [-1, 1].forEach(k => l(0.024, k * 0.035, 0.29, 0, [0.9, 2.5, 0.6], [0, 0, k * -0.18])); face(g, 0, 0.195, 0.083, 0.85); g.userData.lightY = 0.25; return g; },
  lightStar() {   // 별 전구 (벽)
    const g = new THREE.Group(), w = 1.4, y = (x) => 0.14 * (Math.pow(x / (w / 2), 2)) - 0.04; for (let i = 0; i < 14; i++) { const a = -w / 2 + w * i / 14, b = a + w / 14; put(g, cyl(0.004, 0.004, Math.hypot(b - a, y(b) - y(a)) + 0.004, 6), C('white'), (a + b) / 2, (y(a) + y(b)) / 2, 0.015, [0, 0, Math.atan2(y(b) - y(a), b - a) - PI / 2]); } for (let i = 0; i < 8; i++) { const x = -w / 2 + w * (i + 0.5) / 8; lit(g, ext(star(0.052), 0.025, 0.009), '#ffe58f', x, y(x) - 0.055, 0.02, null, '#ffd04a'); } g.userData.lightY = 0; return g;
  },

  // ── 소품·장난감 ──
  teddy() { const g = new THREE.Group(); animal(g, '#d49a62'); return g; },
  bunny() { const g = new THREE.Group(); animal(g, 'white', { ear: 'long', belly: 'pink', bow: 'sky' }); return g; },
  bigBear() { const g = new THREE.Group(), s = new THREE.Group(); animal(s, '#e6b98c', { bow: 'mint' }); s.scale.setScalar(2.5); g.add(s); return g; },
  toyCar() {   // 빨간 전동차: 앞이 +z
    const g = new THREE.Group(), r = C('#ef5350', 0.22), w = C('white', 0.3), k = C('dark', 0.6); put(g, rbox(0.5, 0.16, 0.94, 0.07), r, 0, 0.2, 0); put(g, rbox(0.48, 0.15, 0.32, 0.07), r, 0, 0.31, 0.28); [-1, 1].forEach(s => { put(g, rbox(0.07, 0.17, 0.46, 0.03), r, s * 0.215, 0.32, -0.16); }); put(g, rbox(0.46, 0.3, 0.1, 0.045), r, 0, 0.4, -0.4, [-0.12, 0, 0]); put(g, soft(0.34, 0.07, 0.3, { r: 0.03, puff: 0.012 }), F('cream'), 0, 0.3, -0.16); put(g, soft(0.32, 0.06, 0.2, { r: 0.028, puff: 0.012 }), F('cream'), 0, 0.42, -0.335, [PI / 2 - 0.12, 0, 0]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { put(g, cyl(0.125, 0.125, 0.09, 30), k, a * 0.245, 0.125, b * 0.3, [0, 0, PI / 2]); put(g, cyl(0.07, 0.07, 0.096, 24), w, a * 0.246, 0.125, b * 0.3, [0, 0, PI / 2]); ball(g, 0.022, C('yellow'), a * 0.293, 0.125, b * 0.3, [0.5, 1, 1]); }); [-1, 1].forEach(s => { ball(g, 0.052, w, s * 0.15, 0.325, 0.42, [1, 1, 0.6]); ball(g, 0.024, EYE(), s * 0.145, 0.322, 0.448, [1, 1, 0.5]); }); put(g, new THREE.TorusGeometry(0.05, 0.009, 8, 20, PI), w, 0, 0.255, 0.455, [0, 0, PI]);
    put(g, new THREE.TorusGeometry(0.075, 0.013, 10, 30), k, 0, 0.47, 0.1, [-0.7, 0, 0]); put(g, cyl(0.012, 0.012, 0.14, 10), k, 0, 0.42, 0.15, [0.87, 0, 0]); put(g, rbox(0.4, 0.12, 0.014, 0.008), std('#dcf0fa', 0.05, { transparent: true, opacity: 0.4 }), 0, 0.44, 0.19, [-0.4, 0, 0]); return g;
  },
  ballpit() {   // 볼풀
    const g = new THREE.Group(), R = 0.58, r = rnd(11), ks = ['coral', 'yellow', 'mint', 'sky', 'pink', 'lav']; put(g, new THREE.TorusGeometry(R, 0.1, 18, 56), F('#f7efe4'), 0, 0.24, 0, [PI / 2, 0, 0]); put(g, new THREE.CylinderGeometry(R + 0.08, R + 0.08, 0.24, 56, 1, true), F('#f7efe4'), 0, 0.13, 0); put(g, cyl(R, R, 0.02, 48), F('cream'), 0, 0.02, 0); for (let i = 0; i < 90; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 90) * (R - 0.13); const o = put(g, new THREE.SphereGeometry(0.052, 14, 10), C(ks[r() * 6 | 0], 0.3), Math.cos(a) * q, 0.17 + r() * 0.05, Math.sin(a) * q); o.castShadow = false; } [[0.66, 0.3], [-0.62, 0.42]].forEach(([x, z], i) => ball(g, 0.052, C(ks[i]), x, 0.052, z)); put(g, ext(star(0.08), 0.02, 0.007), C('yellow'), 0, 0.13, R + 0.085); return g;
  },
  trampoline() {   // 트램펄린
    const g = new THREE.Group(), R = 0.55; put(g, cyl(R - 0.08, R - 0.08, 0.012, 52), C('#4a5878', 0.8), 0, 0.235, 0); put(g, new THREE.TorusGeometry(R - 0.03, 0.05, 12, 60), F('sky'), 0, 0.24, 0, [PI / 2, 0, 0]); put(g, ext(star(0.2), 0.006, 0.002), C('yellow'), 0, 0.243, 0, [-PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.5; put(g, cyl(0.018, 0.018, 0.23, 12), M(), Math.cos(a) * (R - 0.04), 0.115, Math.sin(a) * (R - 0.04)); ball(g, 0.026, C('rose'), Math.cos(a) * (R - 0.04), 0.02, Math.sin(a) * (R - 0.04)); }
    [-1, 1].forEach(k => put(g, cyl(0.017, 0.017, 0.56, 12), M(), k * 0.26, 0.5, -R + 0.07)); put(g, cyl(0.03, 0.03, 0.56, 16), F('rose'), 0, 0.78, -R + 0.07, [0, 0, PI / 2]); return g;
  },
  playKitchen() {   // 주방 놀이
    const g = new THREE.Group(), w = 0.82; put(g, rbox(w, 0.5, 0.34, 0.025), C('white'), 0, 0.26, 0); put(g, rbox(w + 0.03, 0.03, 0.37, 0.012), W(), 0, 0.52, 0); put(g, rbox(w, 0.52, 0.025, 0.012), C('#ffe3ea'), 0, 0.78, -0.155); put(g, rbox(w + 0.02, 0.026, 0.15, 0.01), W(), 0, 0.93, -0.1); [-1, 1].forEach(k => put(g, rbox(0.03, 0.42, 0.13, 0.01), C('white'), k * (w / 2 - 0.015), 0.72, -0.1)); for (let i = 0; i < 6; i++) ball(g, 0.075, C(i % 2 ? 'rose' : 'white'), -w / 2 + 0.07 + i * 0.136, 1.03, -0.09, [1, 0.75, 1]);
    put(g, rbox(0.36, 0.37, 0.02, 0.015), C('mint'), -0.2, 0.25, 0.172); put(g, rbox(0.25, 0.16, 0.01, 0.02), C('#5b6478', 0.15), -0.2, 0.23, 0.184); put(g, cyl(0.01, 0.01, 0.24, 10), M(), -0.2, 0.37, 0.2, [0, 0, PI / 2]); put(g, rbox(0.36, 0.37, 0.02, 0.015), C('yellow'), 0.2, 0.25, 0.172); face(g, 0.2, 0.27, 0.184, 2); [-0.29, -0.12].forEach(x => { put(g, cyl(0.065, 0.065, 0.01, 26), C('dark'), x, 0.541, 0.02); }); put(g, cyl(0.06, 0.05, 0.06, 24), C('coral', 0.25), -0.29, 0.578, 0.02); put(g, cyl(0.007, 0.007, 0.11, 8), W(), -0.2, 0.592, 0.06, [PI / 2, 0, 0.9]); ball(g, 0.03, C('white', 0.7), -0.12, 0.555, 0.02, [1.3, 0.35, 1.1]); ball(g, 0.015, C('yellow'), -0.12, 0.565, 0.02);
    put(g, cyl(0.1, 0.09, 0.02, 30), M(), 0.2, 0.538, 0.02); put(g, new THREE.TorusGeometry(0.045, 0.011, 8, 18, PI), M(), 0.2, 0.62, -0.05, [0, PI / 2, 0]); put(g, cyl(0.011, 0.011, 0.09, 10), M(), 0.2, 0.575, -0.095); [['rose', -0.3], ['yellow', -0.22], ['sky', -0.14]].forEach(([k, x]) => put(g, cyl(0.028, 0.024, 0.055, 16), C(k), x, 0.972, -0.09)); [['coral', 0.12], ['mint', 0.2]].forEach(([k, x]) => ball(g, 0.036, C(k), x, 0.978, -0.09)); return g;
  },
  tent() {
    const g = new THREE.Group(), wood = W(), S = 0.58, H = 1.3;
    const cloth = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#fff6ea'; c.fillRect(0, 0, w, h); const k = ['#f9b4c3', '#a6d2f3', '#ffd878', '#a5dcc9']; let i = 0; for (let y = 18; y < h; y += 42) for (let x = (y / 42 | 0) % 2 ? 12 : 33; x < w; x += 42) { c.fillStyle = k[i++ % 4]; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); } }), cm = fabric('#ffffff', { map: cloth, side: THREE.DoubleSide });
    const tri = (a, b, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 1, 2.4], 2)); q.computeVertexNormals(); put(g, q, cm); };
    const top = [0, H, 0], A = [-S, 0, S], B = [S, 0, S], D = [S, 0, -S], G = [-S, 0, -S], l = [-0.05, H * 0.86, 0.09], r = [0.05, H * 0.86, 0.09]; tri(B, D, top); tri(D, G, top); tri(G, A, top); tri(A, [-0.31, 0, S], l); tri(A, l, top); tri([0.31, 0, S], B, r); tri(r, B, top);
    [A, B, D, G].forEach(p => { const v = new THREE.Vector3(-p[0], H, -p[2]).normalize(), L = 1.72, m = put(g, cyl(0.013, 0.015, L, 10), wood, p[0] + v.x * L / 2, v.y * L / 2, p[2] + v.z * L / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); });
    put(g, soft(0.94, 0.07, 0.94, { r: 0.035, puff: 0.02, seed: 4 }), F('mint'), 0, 0.04, -0.02); put(g, ext(star(0.17, 0.62), 0.11, 0.05), F('yellow'), 0.14, 0.2, -0.26, [-0.35, -0.2, 0]); return g;
  },
  slide() {   // 미끄럼틀: 뒤에서 올라가 앞으로 내려온다
    const g = new THREE.Group(), Y = 0.72; [-1, 1].forEach(k => { const s = new THREE.Shape(); s.moveTo(-0.34, Y - 0.05); s.lineTo(-0.1, Y - 0.05); s.bezierCurveTo(0.3, 0.45, 0.45, 0.1, 0.92, 0.07); s.lineTo(0.92, 0.17); s.bezierCurveTo(0.5, 0.2, 0.36, 0.6, -0.08, Y + 0.09); s.lineTo(-0.34, Y + 0.09); put(g, ext(s, 0.045, 0.016), C('yellow'), k * 0.215, 0, 0, [0, -PI / 2, 0]); put(g, ext(poly([[-0.72, 0], [-0.62, 0], [-0.3, Y - 0.06], [-0.34, Y + 0.02]]), 0.04, 0.012), C('sky'), k * 0.2, 0, 0, [0, -PI / 2, 0]); put(g, rbox(0.04, Y - 0.06, 0.09, 0.015), C('sky'), k * 0.2, Y / 2 - 0.03, -0.14); put(g, new THREE.TorusGeometry(0.12, 0.016, 10, 20, PI), C('coral'), k * 0.215, Y + 0.08, -0.22, [0, PI / 2, 0]); });
    const bed = new THREE.Shape(); bed.moveTo(-0.34, Y); bed.lineTo(-0.1, Y); bed.bezierCurveTo(0.3, 0.5, 0.45, 0.15, 0.92, 0.12); bed.lineTo(0.92, 0.095); bed.bezierCurveTo(0.44, 0.12, 0.28, 0.47, -0.11, Y - 0.028); bed.lineTo(-0.34, Y - 0.028); put(g, ext(bed, 0.4, 0.003), C('mint', 0.25), 0, 0, 0, [0, -PI / 2, 0]); [0.17, 0.35, 0.53].forEach((y, i) => put(g, rbox(0.4, 0.035, 0.1, 0.014), C(['rose', 'yellow', 'lav'][i]), 0, y, -0.64 + y * 0.48)); return g;
  },
  dollHouse() {   // 인형의 집
    const g = new THREE.Group(), w = 0.74, H = 0.7; put(g, ext(poly([[-w / 2, 0], [w / 2, 0], [w / 2, H], [0, H + 0.3], [-w / 2, H]]), 0.02, 0.004), C('#fff0f3'), 0, 0.02, -0.14); [-1, 1].forEach(k => { put(g, rbox(0.03, H, 0.3, 0.008), C('white'), k * w / 2, H / 2 + 0.02, 0); put(g, rbox(0.03, 0.53, 0.35, 0.01), C('coral'), k * 0.195, H + 0.17, 0, [0, 0, k * 0.89]); }); [0.02, 0.37, 0.7].forEach(y => put(g, rbox(w, 0.025, 0.3, 0.006), y > 0.1 ? C('white') : W(), 0, y + 0.012, 0)); put(g, rbox(0.02, 0.34, 0.26, 0.005), C('white'), 0.06, 0.2, 0); put(g, rbox(0.02, 0.32, 0.26, 0.005), C('white'), -0.08, 0.55, 0);
    [[-0.19, 0.2, 'mint'], [0.21, 0.2, 'sky'], [-0.23, 0.55, 'yellow'], [0.14, 0.55, 'pink']].forEach(([x, y, k], i) => put(g, rbox([0.36, 0.28, 0.26, 0.4][i], 0.31, 0.008, 0.002), C(k), x, y, -0.123)); put(g, rbox(0.16, 0.05, 0.11, 0.02), C('rose'), -0.21, 0.09, 0); put(g, rbox(0.16, 0.09, 0.04, 0.02), C('rose'), -0.21, 0.11, -0.05); put(g, cyl(0.05, 0.05, 0.01, 20), W(), 0.21, 0.13, 0.02); put(g, cyl(0.008, 0.008, 0.09, 8), W(), 0.21, 0.085, 0.02); put(g, rbox(0.11, 0.05, 0.18, 0.015), C('lav'), -0.24, 0.43, 0); put(g, rbox(0.17, 0.05, 0.1, 0.01), C('white'), 0.18, 0.43, -0.03); put(g, rbox(0.1, 0.13, 0.05, 0.01), C('blue'), 0.0, 0.46, -0.08); put(g, ext(heart(0.05), 0.012, 0.004), C('white'), 0, 0.86, -0.12); return g;
  },
  blocks() { const g = new THREE.Group(), L = ['가', '나', '다', '라']; [[-0.11, 0, 'coral'], [0.0, 0.02, 'yellow'], [0.115, 0, 'sky'], [-0.055, 0.0, 'mint', 1], [0.06, 0.01, 'lav', 1]].forEach(([x, z, k, u], i) => { put(g, rbox(0.1, 0.1, 0.1, 0.014), C(k), x, u ? 0.15 : 0.05, z, [0, (i - 2) * 0.12, 0]); if (i < 4) decal(g, 0.07, 0.07, 64, (c) => { c.fillStyle = '#ffffff'; c.font = '900 50px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L[i], 32, 35); }, x + Math.sin((i - 2) * 0.12) * 0.051, u ? 0.15 : 0.05, z + Math.cos((i - 2) * 0.12) * 0.051, [0, (i - 2) * 0.12, 0]); }); put(g, ext(poly([[-0.07, 0], [0.07, 0], [0, 0.08]]), 0.09, 0.01), C('rose'), 0, 0.212, 0.005); return g; },
  toyTrain() { const g = new THREE.Group(); [['rose', 0.2], ['yellow', 0], ['mint', -0.19]].forEach(([k, x], i) => { put(g, rbox(0.16, 0.05, 0.1, 0.015), W(), x, 0.055, 0); if (i) { put(g, rbox(0.14, 0.06, 0.09, 0.015), C(k), x, 0.105, 0); [-0.035, 0.035].forEach((q, j) => ball(g, 0.03, C(j ? 'sky' : 'lav'), x + q, 0.15, 0)); } else { put(g, cyl(0.042, 0.042, 0.11, 20), C(k), x + 0.025, 0.12, 0, [0, 0, PI / 2]); put(g, rbox(0.06, 0.12, 0.09, 0.012), C('sky'), x - 0.045, 0.14, 0); put(g, rbox(0.08, 0.018, 0.11, 0.008), C('yellow'), x - 0.045, 0.207, 0); put(g, cyl(0.018, 0.012, 0.05, 14), C('yellow'), x + 0.05, 0.18, 0); } [-0.05, 0.05].forEach(q => [-1, 1].forEach(s => put(g, cyl(0.026, 0.026, 0.014, 18), C('dark'), x + q, 0.027, s * 0.052, [PI / 2, 0, 0]))); if (i < 2) put(g, cyl(0.005, 0.005, 0.05, 6), C('dark'), x - 0.095, 0.05, 0, [0, 0, PI / 2]); }); return g; },
  toyBall() { const g = new THREE.Group(); ['coral', 'white', 'yellow', 'white', 'sky', 'white'].forEach((k, i) => put(g, new THREE.SphereGeometry(0.15, 10, 20, i * PI / 3, PI / 3), C(k, 0.35), 0, 0.15, 0, [0.35, 0, 0.3])); return g; },
  sunflower() { const g = new THREE.Group(), leaf = C('#7cc48a', 0.6); lathe(g, [[0, 0], [0.12, 0], [0.13, 0.02], [0.165, 0.24], [0.17, 0.27], [0.15, 0.27], [0, 0.25]], C('sky')); face(g, 0, 0.16, 0.15, 1.6); [[0, 0.95, 0.02, 'yellow', 2.6], [-0.15, 0.7, 0.05, 'pink', 1.9], [0.16, 0.62, 0.04, 'white', 1.7]].forEach(([x, y, z, k, s]) => { put(g, cyl(0.011, 0.013, Math.hypot(x, y - 0.24), 10), leaf, x / 2, (y + 0.24) / 2, z / 2, [0, 0, -Math.atan2(x, y - 0.24)]); flower(g, x, y, z + 0.02, k, s); }); [[-0.09, 0.45, 0.6], [0.1, 0.42, -0.6], [0.04, 0.62, -0.7], [-0.05, 0.36, 0.8]].forEach(([x, y, r]) => ball(g, 0.07, leaf, x, y, 0.02, [1.3, 0.5, 0.22], [0, 0, -r])); return g; },
  aquarium() {   // 물고기 어항
    const g = new THREE.Group(); put(g, rbox(0.8, 0.42, 0.36, 0.03), C('white'), 0, 0.22, 0); [['sky', -0.195], ['mint', 0.195]].forEach(([k, x]) => { put(g, rbox(0.37, 0.34, 0.02, 0.012), C(k), x, 0.22, 0.18); knob(g, x - Math.sign(x) * 0.13, 0.24, 0.195, 'yellow'); }); put(g, rbox(0.78, 0.04, 0.34, 0.012), W(), 0, 0.45, 0); put(g, rbox(0.78, 0.045, 0.34, 0.015), C('blue', 0.3), 0, 0.965, 0);
    const wt = put(g, rbox(0.72, 0.46, 0.29, 0.012), std('#5cc0ea', 0.08, { transparent: true, opacity: 0.2, depthWrite: false }), 0, 0.705, 0); wt.castShadow = false; const gl = put(g, rbox(0.76, 0.49, 0.32, 0.012), std('#e4f6ff', 0.04, { transparent: true, opacity: 0.16, depthWrite: false }), 0, 0.71, 0); gl.castShadow = false; put(g, new THREE.BoxGeometry(0.72, 0.45, 0.006), C('#a8def5', 0.8), 0, 0.71, -0.148); put(g, soft(0.72, 0.06, 0.28, { r: 0.02, puff: 0.012, wrinkle: 0.006 }), C('#f3dcae', 0.95), 0, 0.5, 0);
    [['coral', -0.2, 0.74, 0.05, 1], ['yellow', 0.08, 0.82, -0.02, -1], ['#ff8a3d', 0.22, 0.65, 0.06, 1], ['rose', -0.05, 0.63, 0.02, -1]].forEach(([k, x, y, z, s]) => { const m = C(k, 0.3); ball(g, 0.042, m, x, y, z, [1.35, 0.95, 0.55]); put(g, ext(poly([[0, 0], [-0.05, 0.038], [-0.05, -0.038]]), 0.012, 0.004), m, x - s * 0.045, y, z, [0, s < 0 ? PI : 0, 0]); ball(g, 0.008, C('white'), x + s * 0.032, y + 0.012, z + 0.02); ball(g, 0.005, EYE(), x + s * 0.035, y + 0.012, z + 0.026); });
    [[-0.29, 0.3], [-0.25, 0.22], [0.3, 0.26], [0.27, 0.18]].forEach(([x, h], i) => { for (let j = 0; j < 5; j++) ball(g, 0.02, C('#5fbf7a', 0.7), x + Math.sin(j + i) * 0.012, 0.53 + j * h / 5, -0.05, [0.7, h * 6.5, 0.35]); }); put(g, ext(poly([[-0.05, 0], [0.05, 0], [0.05, 0.08], [0.03, 0.08], [0.03, 0.1], [-0.03, 0.1], [-0.03, 0.08], [-0.05, 0.08]]), 0.05, 0.008), C('pink'), 0.12, 0.53, -0.04); [[0.17, 0.72], [0.175, 0.79], [0.165, 0.86]].forEach(([x, y]) => ball(g, 0.009, C('white', 0.1), x, y, 0)); return g;
  },
  cactus() { const g = new THREE.Group(), m = C('#8fd0a0', 0.7); lathe(g, [[0, 0], [0.06, 0], [0.08, 0.1], [0.07, 0.1], [0, 0.09]], C('coral')); ball(g, 0.066, m, 0, 0.18, 0, [1, 1.5, 1]); [-1, 1].forEach(k => ball(g, 0.028, m, k * 0.078, 0.18 + k * 0.02, 0, [1, 1.5, 1])); face(g, 0, 0.19, 0.063, 0.85); flower(g, 0.02, 0.285, 0.0, 'rose', 0.55); return g; },
  pillows() { const g = new THREE.Group(); put(g, ext(star(0.19, 0.62), 0.13, 0.06), F('yellow'), -0.11, 0.17, 0, [-0.35, 0.15, 0.1]); put(g, ext(heart(0.14), 0.13, 0.06), F('rose'), 0.16, 0.17, 0.07, [-0.4, -0.2, -0.08]); return g; },
  cake() { const g = new THREE.Group(); put(g, cyl(0.15, 0.13, 0.015, 36), C('sky'), 0, 0.008, 0); put(g, cyl(0.12, 0.12, 0.05, 36), C('#f6d6a4', 0.8), 0, 0.04, 0); put(g, cyl(0.12, 0.12, 0.016, 36), C('rose'), 0, 0.072, 0); put(g, cyl(0.12, 0.12, 0.035, 36), C('#f6d6a4', 0.8), 0, 0.097, 0); put(g, cyl(0.124, 0.124, 0.026, 36), C('white', 0.7), 0, 0.126, 0); for (let i = 0; i < 8; i++) { const a = i * PI / 4; ball(g, 0.02, C('white', 0.7), Math.cos(a) * 0.098, 0.145, Math.sin(a) * 0.098); if (i % 2) lathe(g, [[0, 0], [0.018, 0.012], [0.02, 0.022], [0, 0.045]].map(p => [p[0], 0.045 - p[1]]).reverse(), C('#ff6b6b', 0.35), Math.cos(a) * 0.06, 0.137, Math.sin(a) * 0.06, 16); } put(g, cyl(0.006, 0.006, 0.07, 8), C('sky'), 0, 0.17, 0); ball(g, 0.011, C('yellow'), 0, 0.215, 0, [0.8, 1.5, 0.8]); return g; },
  globe() { const g = new THREE.Group(); put(g, cyl(0.075, 0.085, 0.02, 28), W(), 0, 0.01, 0); put(g, cyl(0.01, 0.01, 0.06, 10), W(), 0, 0.045, 0); put(g, new THREE.TorusGeometry(0.128, 0.008, 8, 30, PI * 1.1), C('yellow'), 0, 0.19, 0, [0, 0, PI * 1.12]); ball(g, 0.11, C('blue', 0.35), 0, 0.19, 0); [[0.2, 0.5, 0.06], [0.5, -0.2, 0.05], [-0.7, 0.3, 0.055], [-0.4, -0.5, 0.045], [2.2, 0.2, 0.07], [3.6, 0.1, 0.06], [0.9, 0.7, 0.04]].forEach(([a, b, r]) => ball(g, r, C('#8fd6a0', 0.6), Math.sin(a) * Math.cos(b) * 0.092, 0.19 + Math.sin(b) * 0.092, Math.cos(a) * Math.cos(b) * 0.092, [0.7, 0.65, 0.7])); return g; },

  // ── 깔개 ──
  rugRound() {
    const t = canvasTex(512, 512, (c, w) => { const r = rnd(9), cols = ['#f9b4c3', '#ffd2a8', '#ffe79c', '#b9e6cd', '#b3daf5', '#d5c8f5', '#fffaf2']; cols.forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(w / 2, w / 2, w / 2 * (1 - i * 0.12), 0, 7); c.fill(); }); for (let i = 0; i < 22000; i++) { const a = r() * 7, q = Math.sqrt(r()) * w / 2; c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(120,80,90,0.07)'; c.beginPath(); c.arc(w / 2, w / 2, q, a, a + 0.02 + 4 / (q + 20)); c.stroke(); } }, { repeat: false });
    const g = new THREE.Group(), side = F('pink'), top = fabric('#ffffff', { map: t }), m = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.86, 0.02, 56), [side, top, side]); m.position.y = 0.01; m.receiveShadow = true; g.add(m); return g;
  },
  rugCloud() { const g = new THREE.Group(); put(g, ext(cloud(1.7, 1.15), 0.03, 0.012), F('white'), 0, 0.015, 0.5, [-PI / 2, 0, 0]); [-1, 1].forEach(k => { put(g, cyl(0.035, 0.035, 0.004, 20), F('dark'), k * 0.16, 0.031, 0.02); put(g, cyl(0.06, 0.06, 0.004, 20), F('pink'), k * 0.3, 0.031, 0.1); }); put(g, new THREE.TorusGeometry(0.06, 0.012, 6, 18, PI), F('dark'), 0, 0.03, 0.06, [PI / 2, 0, 0]); g.children.forEach(o => { o.castShadow = false; }); return g; },
  rugRect() {   // 자동차 길 러그
    const t = canvasTex(768, 512, (c, w, h) => { const r = rnd(4); c.fillStyle = '#bfe6c4'; c.fillRect(0, 0, w, h); const road = () => { c.beginPath(); c.roundRect(76, 70, w - 152, h - 140, 90); c.moveTo(w / 2, 70); c.bezierCurveTo(w / 2 + 90, h * 0.4, w / 2 - 90, h * 0.6, w / 2, h - 70); }; c.lineWidth = 74; c.strokeStyle = '#ffffff'; road(); c.stroke(); c.lineWidth = 62; c.strokeStyle = '#a9b4c6'; road(); c.stroke(); c.lineWidth = 5; c.strokeStyle = '#fff6cf'; c.setLineDash([22, 18]); road(); c.stroke(); c.setLineDash([]);
      [[215, 200, '#f9b4c3', '#f58ea6'], [560, 190, '#ffe29a', '#ff9c86'], [215, 330, '#a6d2f3', '#74b2e8'], [555, 335, '#d7cbf6', '#a893e6']].forEach(([x, y, a, b]) => { c.fillStyle = a; c.fillRect(x - 32, y - 14, 64, 48); c.fillStyle = b; c.beginPath(); c.moveTo(x - 44, y - 12); c.lineTo(x, y - 52); c.lineTo(x + 44, y - 12); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 9, y + 8, 18, 26); }); [[140, 265], [300, 265], [470, 265], [635, 265], [290, 170], [480, 350]].forEach(([x, y]) => { c.fillStyle = '#7cc48a'; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); }); [[76, 210, '#ff8a7d'], [690, 320, '#ffd24a'], [330, 70, '#74b2e8'], [470, 442, '#f58ea6']].forEach(([x, y, k], i) => { const v = i < 2; c.fillStyle = k; c.beginPath(); c.roundRect(x - (v ? 14 : 22), y - (v ? 22 : 14), v ? 28 : 44, v ? 44 : 28, 9); c.fill(); c.fillStyle = '#e8f5fd'; c.beginPath(); c.roundRect(x - 9, y - 9, 18, 18, 4); c.fill(); }); for (let i = 0; i < 20000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(50,60,70,0.05)'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1.4); } }, { repeat: false });
    const g = new THREE.Group(), side = F('mint'), m = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.016, 1.27), [side, side, fabric('#ffffff', { map: t }), side, side, side]); m.position.y = 0.008; m.receiveShadow = true; g.add(m); return g;
  },

  // ── 벽 장식 ──
  painting() { return frame(0.72, 0.52, 'white', (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#bfe4fb'); q.addColorStop(1, '#eaf8ff'); c.fillStyle = q; c.fillRect(0, 0, w, h); ['#ff8f8f', '#ffb877', '#ffe07a', '#9fdcae', '#8cc7f2', '#bda9ee'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = 17; c.beginPath(); c.arc(w / 2, h * 0.86, w * 0.36 - i * 17, PI, 0); c.stroke(); }); c.fillStyle = '#fff'; [[0.16, 1], [0.84, 1]].forEach(([x]) => [[-34, 0, 26], [0, -16, 34], [34, 0, 26], [0, 10, 30]].forEach(([a, b, r]) => { c.beginPath(); c.arc(w * x + a, h * 0.84 + b, r, 0, 7); c.fill(); })); }); },
  poster() { return frame(0.52, 0.66, 'mint', (c, w, h) => { c.fillStyle = '#fff4d6'; c.fillRect(0, 0, w, h); const b = '#8fd0a0', e = (x, y, a, d, r = 0) => { c.beginPath(); c.ellipse(x * w, y * h, a * w, d * h, r, 0, 7); c.fill(); }; c.fillStyle = '#ffd878'; for (let i = 0; i < 5; i++) { c.beginPath(); const x = (0.4 - i * 0.055) * w, y = (0.46 + i * 0.085) * h; c.moveTo(x - 24, y + 12); c.lineTo(x - 34, y - 26); c.lineTo(x + 16, y - 10); c.fill(); } c.fillStyle = b; e(0.5, 0.68, 0.25, 0.17); e(0.6, 0.34, 0.2, 0.125); c.beginPath(); c.moveTo(w * 0.42, h * 0.36); c.lineTo(w * 0.72, h * 0.4); c.lineTo(w * 0.7, h * 0.66); c.lineTo(w * 0.3, h * 0.62); c.fill(); e(0.2, 0.76, 0.17, 0.05, 0.5); e(0.38, 0.85, 0.075, 0.06); e(0.63, 0.85, 0.075, 0.06); e(0.76, 0.58, 0.07, 0.03, 0.3); c.fillStyle = '#fff4d6'; e(0.55, 0.71, 0.14, 0.11); c.fillStyle = '#4b4050'; e(0.62, 0.31, 0.022, 0.022); c.fillStyle = '#ff9fb0'; e(0.55, 0.37, 0.035, 0.018); c.strokeStyle = '#4b4050'; c.lineWidth = 5; c.beginPath(); c.arc(w * 0.68, h * 0.36, 16, 0.2, 2.6); c.stroke(); }); },
  posterSpace() { return frame(0.58, 0.58, 'yellow', (c, w, h) => { c.fillStyle = '#5a63a8'; c.fillRect(0, 0, w, h); const r = rnd(12); c.fillStyle = '#fff3b8'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 3.5, 0, 7); c.fill(); } c.fillStyle = '#ffc48a'; c.beginPath(); c.arc(w * 0.78, h * 0.25, 42, 0, 7); c.fill(); c.strokeStyle = '#ffe7ba'; c.lineWidth = 9; c.beginPath(); c.ellipse(w * 0.78, h * 0.25, 70, 18, -0.3, 0, 7); c.stroke(); c.translate(w * 0.42, h * 0.55); c.rotate(0.45); c.fillStyle = '#ff8a7d'; [-1, 1].forEach(k => { c.beginPath(); c.moveTo(k * 34, 40); c.lineTo(k * 78, 100); c.lineTo(k * 28, 92); c.fill(); }); c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-24, 95); c.lineTo(0, 158); c.lineTo(24, 95); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -130); c.bezierCurveTo(68, -60, 56, 50, 34, 98); c.lineTo(-34, 98); c.bezierCurveTo(-56, 50, -68, -60, 0, -130); c.fill(); c.fillStyle = '#74b2e8'; c.beginPath(); c.arc(0, -20, 25, 0, 7); c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 8; c.stroke(); }); },
  terrarium() {   // 파충류 사육장: 낮은 수납장 위 유리 상자 (모래·통나무·숨는 굴·물그릇·열 램프). 동물이 사는 바닥 높이는 RoomGame.jsx 의 CAGE
    const g = new THREE.Group(), w = 0.84, d = 0.42, gl = std('#e8f6ef', 0.04, { transparent: true, opacity: 0.15, depthWrite: false }), rim = C('mint');
    put(g, rbox(w, 0.42, d, 0.03), C('white'), 0, 0.22, 0); [['yellow', -0.205], ['sky', 0.205]].forEach(([k, x]) => { put(g, rbox(0.39, 0.34, 0.02, 0.012), C(k), x, 0.22, d / 2); knob(g, x - Math.sign(x) * 0.14, 0.24, d / 2 + 0.016, 'white'); }); put(g, rbox(w - 0.02, 0.04, d - 0.02, 0.012), W(), 0, 0.45, 0);
    put(g, rbox(w - 0.04, 0.05, d - 0.02, 0.012), rim, 0, 0.495, 0); put(g, rbox(w - 0.04, 0.026, d - 0.02, 0.01), rim, 0, 0.887, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(g, rbox(0.024, 0.39, 0.024, 0.008), rim, a * (w / 2 - 0.032), 0.69, b * (d / 2 - 0.022)));
    const box = put(g, rbox(w - 0.06, 0.38, d - 0.04, 0.01), gl, 0, 0.69, 0); box.castShadow = false;
    put(g, rbox(w - 0.08, 0.34, 0.012, 0.004), C('#e6cfa6', 0.95), 0, 0.69, -d / 2 + 0.03); [[-0.22, 0.62, 0.11], [0.12, 0.6, 0.08], [0.3, 0.66, 0.06]].forEach(([x, y, r]) => ball(g, r, C('#d6b98c', 0.95), x, y, -d / 2 + 0.035, [1.4, 1, 0.25]));   // 뒤 바위 그림
    put(g, soft(w - 0.08, 0.05, d - 0.06, { r: 0.015, puff: 0.01, wrinkle: 0.006, seed: 3 }), C('#efd39c', 0.98), 0, 0.5, 0);
    const log = C('#b47c4c', 0.85); put(g, cyl(0.036, 0.042, 0.32, 18), log, -0.19, 0.555, -0.125, [0, 0.25, PI / 2]); [-1, 1].forEach(k => put(g, cyl(0.03, 0.03, 0.004, 18), C('#e7c08e', 0.8), -0.19 + k * 0.155, 0.555 - k * 0.04, -0.125, [0, 0.25, PI / 2]));
    ball(g, 0.085, C('#c9a27a', 0.9), 0.28, 0.525, -0.1, [1.25, 0.72, 1]); ball(g, 0.04, C('#5a4232', 0.9), 0.27, 0.545, -0.03, [1, 0.9, 0.35]);   // 숨는 굴
    put(g, cyl(0.055, 0.048, 0.022, 26), C('sky'), -0.3, 0.535, 0.115); put(g, cyl(0.046, 0.046, 0.004, 26), std('#5cc0ea', 0.05, { transparent: true, opacity: 0.8 }), -0.3, 0.545, 0.115);
    [[0.04, -0.15, 0.03], [0.08, -0.13, 0.024], [0.0, -0.13, 0.022]].forEach(([x, z, r], i) => ball(g, r, C(['#7cc48a', '#9ad49a', '#6fb87e'][i], 0.6), x, 0.535 + r * 0.6, z, [1, 1.5, 1]));   // 작은 다육이
    [[0.17, 0.12, 0.022], [0.21, 0.1, 0.016], [-0.06, 0.14, 0.014]].forEach(([x, z, r]) => ball(g, r, C('#cfd3d8', 0.8), x, 0.53, z, [1.2, 0.6, 1]));
    put(g, rbox(w - 0.06, 0.006, d - 0.04, 0.002), std('#5b6478', 0.6, { transparent: true, opacity: 0.3, depthWrite: false }), 0, 0.903, 0);   // 그물 뚜껑
    put(g, cyl(0.055, 0.085, 0.075, 24), C('yellow'), 0.24, 0.945, -0.04); ball(g, 0.04, std('#ffd08a', 0.4, { emissive: '#ffb24a', emissiveIntensity: 0.7 }), 0.24, 0.91, -0.04, [1, 0.6, 1]);   // 열 램프
    return g;
  },
  hedgeHouse() {   // 고슴도치 집: 낮은 투명 울타리 + 톱밥 + 이글루 + 쳇바퀴(spin)
    const g = new THREE.Group(), w = 0.9, d = 0.62, gl = std('#eef8ff', 0.04, { transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), rim = C('pink');
    put(g, rbox(w, 0.08, d, 0.03), rim, 0, 0.04, 0);
    [[0, d / 2, w, 0.012], [0, -d / 2, w, 0.012]].forEach(([x, z, a, b]) => { const m = put(g, rbox(a - 0.02, 0.2, b, 0.004), gl, x, 0.18, z - Math.sign(z) * 0.01); m.castShadow = false; }); [-1, 1].forEach(k => { const m = put(g, rbox(0.012, 0.2, d - 0.02, 0.004), gl, k * (w / 2 - 0.01), 0.18, 0); m.castShadow = false; });
    [[0, d / 2 - 0.01, w, 0.022], [0, -d / 2 + 0.01, w, 0.022]].forEach(([x, z, a, b]) => put(g, rbox(a, 0.022, b, 0.01), rim, x, 0.29, z)); [-1, 1].forEach(k => put(g, rbox(0.022, 0.022, d, 0.01), rim, k * (w / 2 - 0.01), 0.29, 0));
    put(g, soft(w - 0.05, 0.03, d - 0.05, { r: 0.012, puff: 0.012, wrinkle: 0.008, seed: 9 }), C('#f6e2bd', 0.98), 0, 0.085, 0);   // 톱밥
    ball(g, 0.12, C('lav'), -0.27, 0.09, -0.1, [1, 0.88, 1]); ball(g, 0.048, C('#5f4f6a', 0.8), -0.27, 0.125, 0.0, [1, 1.15, 0.32]); put(g, new THREE.TorusGeometry(0.05, 0.01, 8, 20, PI), C('white'), -0.27, 0.125, 0.008);   // 이글루 (문은 앞)
    [-1, 1].forEach(k => put(g, rbox(0.018, 0.13, 0.018, 0.006), C('white'), 0.26 + k * 0.08, 0.15, -0.2, [0, 0, k * -0.35])); put(g, rbox(0.2, 0.02, 0.05, 0.008), C('white'), 0.26, 0.095, -0.2);
    part(g, 'spin', 0.26, 0.22, -0.12, s => { const drum = put(s, new THREE.CylinderGeometry(0.115, 0.115, 0.13, 30, 1, true), memo('drum', () => paint('#a5dcc9', 0.45)), 0, 0, 0, [PI / 2, 0, 0]); drum.material.side = THREE.DoubleSide; put(s, cyl(0.118, 0.118, 0.012, 30), C('mint'), 0, 0, -0.07, [PI / 2, 0, 0]); put(s, new THREE.TorusGeometry(0.115, 0.009, 8, 30), C('white'), 0, 0, 0.065); for (let i = 0; i < 4; i++) put(s, rbox(0.21, 0.012, 0.006, 0.003), C('white'), 0, 0, 0.066, [0, 0, i * PI / 4]); });   // 쳇바퀴: 앞을 보고 돈다
    put(g, cyl(0.045, 0.04, 0.02, 22), C('yellow'), 0.06, 0.105, 0.2); [[0.05, 0.2], [0.07, 0.19], [0.06, 0.21]].forEach(([x, z]) => ball(g, 0.008, C('#9a6a3e', 0.8), x, 0.117, z));   // 밥그릇
    put(g, cyl(0.022, 0.022, 0.14, 16), std('#dff3ff', 0.05, { transparent: true, opacity: 0.6 }), 0.38, 0.2, 0.2); put(g, cyl(0.024, 0.024, 0.02, 16), C('sky'), 0.38, 0.28, 0.2); put(g, cyl(0.005, 0.005, 0.05, 8), M(), 0.38, 0.115, 0.2);   // 물병
    return g;
  },
  clockWall() {   // 고양이 벽시계
    const g = new THREE.Group(); [-1, 1].forEach(k => put(g, ext(poly([[-0.075, 0], [0.075, 0], [k * 0.03, 0.12]]), 0.03, 0.01), C('coral'), k * 0.12, 0.13, 0.02, [0, 0, k * -0.35])); put(g, cyl(0.2, 0.2, 0.04, 44), C('coral'), 0, 0, 0.02, [PI / 2, 0, 0]); decal(g, 0.35, 0.35, 256, (c, w) => { c.fillStyle = '#fffdf8'; c.beginPath(); c.arc(128, 128, 127, 0, 7); c.fill(); c.fillStyle = '#5a4a5c'; c.font = '900 30px Pretendard, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i < 13; i++) { const a = i * PI / 6; c.fillStyle = ['#f58ea6', '#6fc3b2', '#74b2e8', '#ffb347'][i % 4]; c.fillText(i, 128 + Math.sin(a) * 100, 130 - Math.cos(a) * 100); } c.strokeStyle = '#5a4a5c'; c.lineCap = 'round'; c.lineWidth = 11; c.beginPath(); c.moveTo(128, 128); c.lineTo(88, 100); c.stroke(); c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(186, 86); c.stroke(); c.fillStyle = '#ff9fb0'; c.beginPath(); c.arc(128, 128, 12, 0, 7); c.fill(); }, 0, 0, 0.0415); return g;
  },
  mirror() { const g = new THREE.Group(); put(g, ext(cloud(0.66, 0.5), 0.04, 0.016), C('sky'), 0, -0.22, 0.02); const q = ext(cloud(0.56, 0.41), 0.01, 0.003); put(g, q, std('#eaf4fb', 0.06, { metalness: 0.6 }), 0, -0.185, 0.042); return g; },
  garland() {   // 알록달록 깃발
    const g = new THREE.Group(), w = 1.6, y = (x) => 0.16 * Math.pow(x / (w / 2), 2) - 0.02; for (let i = 0; i < 14; i++) { const a = -w / 2 + w * i / 14, b = a + w / 14; put(g, cyl(0.005, 0.005, Math.hypot(b - a, y(b) - y(a)) + 0.004, 6), C('white'), (a + b) / 2, (y(a) + y(b)) / 2, 0.012, [0, 0, Math.atan2(y(b) - y(a), b - a) - PI / 2]); } ['rose', 'yellow', 'mint', 'sky', 'lav', 'coral', 'yellow'].forEach((k, i) => { const x = -w / 2 + w * (i + 0.5) / 7; put(g, ext(poly([[-0.085, 0], [0.085, 0], [0, -0.19]]), 0.01, 0.003), F(k), x, y(x), 0.014, [0, 0, x * 0.3]); }); return g;
  },
  wallHeight() {   // 기린 키재기
    const g = new THREE.Group(), y = C('yellow'), b = C('brown'); put(g, rbox(0.2, 1.3, 0.025, 0.012), y, 0, -0.1, 0.0125); put(g, ext(rr(0.3, 0.2, 0.09), 0.03, 0.01), y, 0.05, 0.62, 0.02); [-1, 1].forEach(k => { put(g, cyl(0.01, 0.01, 0.08, 8), y, 0.02 + k * 0.045, 0.76, 0.02); ball(g, 0.02, b, 0.02 + k * 0.045, 0.8, 0.02); }); ball(g, 0.06, C('cream'), 0.13, 0.6, 0.032, [1.2, 0.9, 0.25]); face(g, 0.05, 0.66, 0.036, 1.4, { cheek: false }); [[-0.05, 0.4], [0.04, 0.22], [-0.04, 0.02], [0.05, -0.18], [-0.05, -0.38], [0.03, -0.58]].forEach(([x, q]) => ball(g, 0.036, b, x, q, 0.024, [1.1, 0.8, 0.2])); for (let i = 0; i < 12; i++) put(g, new THREE.BoxGeometry(i % 2 ? 0.03 : 0.055, 0.006, 0.004), C('dark'), 0.1 - (i % 2 ? 0.015 : 0.0275), -0.68 + i * 0.1, 0.027); return g;
  }
};
function frame(w, h, k, draw) { const g = new THREE.Group(); put(g, rbox(w, h, 0.03, 0.014), C(k), 0, 0, 0.015); const m = decal(g, w - 0.08, h - 0.08, 420, draw, 0, 0, 0.0315); m.material.transparent = false; return g; }
