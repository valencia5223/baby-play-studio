// 🐶 반려동물 3D 모형 (유나의 방): 강아지 · 고양이 · 아기 토끼 · 햄스터 · 병아리 · 고슴도치(털) · 도마뱀 · 거북이(매끈한 피부, skinMesh). 실제 비율과 진짜 같은 털
//  - 원점 = 발바닥 가운데, 앞이 +z, 단위 m. makeFurPet(id) → { root, body, legs(앞왼·앞오·뒤왼·뒤오, 병아리는 둘), head, tail, kind, front(앞다리 자리 [y, z]), lie(엎드릴 때 내려가는 높이) }
//  - 몸은 타원 여러 개를 매끈하게 이어 붙인 모양(blob)이고, 털은 그 겉을 조금씩 키운 여러 겹(SH)에 점무늬로 구멍을 내서 만든다(furMesh). 묶음 하나가 그리기 한 번
import * as THREE from 'three';

const SH = 8, V = (...a) => new THREE.Vector3(...a), C = (h) => new THREE.Color(h), clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep;
// 털 끝 점무늬: 칸마다 털 한 올 (밝을수록 길다)
let dots = null;
const furTex = () => {
  if (dots) return dots; const n = 256, cell = 8, m = n / cell, a = new Uint8Array(n * n * 4); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const P = Array.from({ length: m * m }, () => [0.25 + r() * 0.5, 0.25 + r() * 0.5, 0.45 + r() * 0.55, r()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const cx = Math.floor(x / cell), cy = Math.floor(y / cell); let best = 0, tone = 0.5; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = (cx + i + m) % m, v = (cy + j + m) % m, p = P[v * m + u], d = Math.hypot(x / cell - cx - i - p[0], y / cell - cy - j - p[1]), h = p[2] * (1 - (d / 0.78) ** 2); if (h > best) { best = h; tone = p[3]; } } const k = (y * n + x) * 4; a[k] = clamp(best, 0, 1) * 255; a[k + 1] = tone * 255; a[k + 3] = 255; }
  dots = new THREE.DataTexture(a, n, n); dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.generateMipmaps = true; dots.minFilter = THREE.LinearMipmapLinearFilter; dots.magFilter = THREE.LinearFilter; dots.anisotropy = 4; dots.needsUpdate = true; return dots;
};
let mat = null;
const furMat = () => {
  if (mat) return mat; mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true, envMapIntensity: 0.9 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.dots = { value: furTex() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sh; attribute vec2 fuv; varying float vSh; varying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSh = sh; vF = fuv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dots; varying float vSh; varying vec2 vF;').replace('#include <color_fragment>', '#include <color_fragment>\nvec4 hq = texture2D(dots, vF); if (vSh > 0.01 && hq.r < vSh) discard; float big = texture2D(dots, vF * 0.13).g; diffuseColor.rgb *= mix(0.42, 1.12, pow(vSh, 0.75)) * mix(0.74, 1.18, hq.g) * mix(0.9, 1.08, big);');
  };
  mat.customProgramCacheKey = () => 'petfur'; return mat;
};
// ── 매끈하게 이어진 덩어리 ──  prim = { c: 가운데, r: 반지름, rx·rz: 기울기, k: 이어지는 부드러움 }
const E = (c, r, o = {}) => ({ c: V(...c), r: V(...r), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).invert(), k: o.k || 0.02 });
const pA = V(), pB = V();
const dist = (P, p) => { let d = 1e9; for (const e of P) { pA.copy(p).sub(e.c).applyQuaternion(e.q); const k0 = pB.copy(pA).divide(e.r).length(), k1 = pB.divide(e.r).length(), q = k1 < 1e-9 ? -Math.min(e.r.x, e.r.y, e.r.z) : k0 * (k0 - 1) / k1; if (d > 1e8) d = q; else { const h = Math.max(e.k - Math.abs(d - q), 0) / e.k; d = Math.min(d, q) - h * h * e.k / 4; } } return d; };
const grad = (P, p) => { const h = 0.0008, q = V(), g = V(); ['x', 'y', 'z'].forEach(a => { q.copy(p); q[a] += h; const u = dist(P, q); q[a] -= 2 * h; g[a] = u - dist(P, q); }); return g.normalize(); };
// at: 가운데, n: 결의 촘촘함, len: 털 길이(수 또는 p → 길이), comb: 털이 눕는 쪽, col: (자리, 법선) → 색
function blob(P, at, { n = 13, len = 0.012, comb = [0, -0.35, -0.6], col, size = 0.1, shells = SH }) {
  const box = new THREE.BoxGeometry(2, 2, 2, n, n, n), bp = box.attributes.position, buv = box.attributes.uv, N = bp.count, o = V(...at), ps = [], ns = [], cs = [], ls = [], d = V(), p = V();
  for (let i = 0; i < N; i++) {
    d.fromBufferAttribute(bp, i); const { x, y, z } = d; d.set(x * Math.sqrt(1 - y * y / 2 - z * z / 2 + y * y * z * z / 3), y * Math.sqrt(1 - z * z / 2 - x * x / 2 + z * z * x * x / 3), z * Math.sqrt(1 - x * x / 2 - y * y / 2 + x * x * y * y / 3)).normalize();
    let t = 0.45; for (let k = 0; k < 60; k++) { p.copy(o).addScaledVector(d, t); const q = dist(P, p); if (Math.abs(q) < 0.0002) break; t -= q * 0.8; if (t < 0.001) { t = 0.001; break; } }
    p.copy(o).addScaledVector(d, t); const g = grad(P, p); ps.push(p.clone()); ns.push(g); cs.push(col(p, g)); ls.push(typeof len === 'function' ? len(p, g) : len);
  }
  const cb = V(...comb), pos = [], nor = [], clr = [], sh = [], uv = [], ix = [], id = box.index.array, tile = size / 0.05;
  for (let L = 0; L < shells; L++) {
    const t = shells > 1 ? L / (shells - 1) : 0; for (let i = 0; i < N; i++) { const l = ls[i], g = ns[i], q = ps[i], dn = cb.dot(g), T = t * l, B = t * t * l * 0.9; pos.push(q.x + g.x * T + (cb.x - g.x * dn) * B, q.y + g.y * T + (cb.y - g.y * dn) * B, q.z + g.z * T + (cb.z - g.z * dn) * B); nor.push(g.x, g.y, g.z); clr.push(cs[i].r, cs[i].g, cs[i].b); sh.push(l > 0.0005 ? t * 0.96 : 0); uv.push(buv.getX(i) * tile, buv.getY(i) * tile); }
    for (let k = 0; k < id.length; k++) ix.push(id[k] + L * N);
  }
  box.dispose(); return { pos, nor, clr, sh, uv, ix };
}
function furMesh(g, list) {
  const o = { pos: [], nor: [], clr: [], sh: [], uv: [], ix: [] }; list.forEach(b => { const n = o.pos.length / 3; for (const k of ['pos', 'nor', 'clr', 'sh', 'uv']) for (const v of b[k]) o[k].push(v); for (const v of b.ix) o.ix.push(v + n); });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(o.clr, 3)); G.setAttribute('sh', new THREE.Float32BufferAttribute(o.sh, 1)); G.setAttribute('fuv', new THREE.Float32BufferAttribute(o.uv, 2)); G.setIndex(o.ix);
  const m = new THREE.Mesh(G, furMat()); g.add(m); return m;
}
// 털 없는 매끈한 피부 (도마뱀·거북이): blob 을 한 겹만 (shells: 1)
const skins = new Map();
const skinMat = (rough) => { if (!skins.has(rough)) skins.set(rough, new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0, vertexColors: true, envMapIntensity: 1 })); return skins.get(rough); };
function skinMesh(g, list, rough = 0.55) {
  const o = { pos: [], nor: [], clr: [], ix: [] }; list.forEach(b => { const n = o.pos.length / 3; for (const k of ['pos', 'nor', 'clr']) for (const v of b[k]) o[k].push(v); for (const v of b.ix) o.ix.push(v + n); });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(o.nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(o.clr, 3)); G.setIndex(o.ix);
  const m = new THREE.Mesh(G, skinMat(rough)); g.add(m); return m;
}
const gloss = (c, r = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const dot = (g, r, m, x, y, z, s = [1, 1, 1], rot) => { const q = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), m); q.position.set(x, y, z); q.scale.set(...s); if (rot) q.rotation.set(...rot); g.add(q); return q; };
// 눈: 까만 테두리 + 눈동자 + 반짝임. 머리 겉면에 붙인다
function eyes(h, P, x, y, r, { iris = null, slit = false, sink = 0.35 } = {}) {
  const black = gloss('#120c0a', 0.06), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  [-1, 1].forEach(k => {
    let z = 0.3; const p = V(); for (let i = 0; i < 80; i++) { p.set(k * x, y, z); const q = dist(P, p); if (q < 0.0003) break; z -= q * 0.8; } const n = grad(P, p), g = new THREE.Group(); g.position.copy(p).addScaledVector(n, -r * sink); g.lookAt(p.clone().add(V(n.x * 0.55, n.y * 0.3, 1))); h.add(g);
    dot(g, r * 1.14, gloss('#2a1c16', 0.5), 0, 0, -r * 0.12, [1.06, 1, 0.8]); dot(g, r, iris ? gloss(iris, 0.08) : black, 0, 0, 0); if (iris) dot(g, r * 0.9, black, 0, 0, r * 0.2, [slit ? 0.62 : 0.78, 0.92, 0.92]);
    dot(g, r * 0.24, white, r * 0.3, r * 0.42, r * 0.84); dot(g, r * 0.11, white, -r * 0.3, -r * 0.3, r * 0.93);
  });
}
// 얼굴 겉면의 z (코·입·눈이 털에 묻히지 않게)
const zAt = (P, x, y) => { let z = 0.3; const p = V(); for (let i = 0; i < 80; i++) { p.set(x, y, z); const q = dist(P, p); if (q < 0.0003) break; z -= q * 0.8; } return z; };
const line = (g, pts, r, m) => { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 10, r, 5), m); g.add(q); return q; };
const mouth = (h, P, y, w, m, d = 0.006, up = 0.0028, r = 0.001) => { const q = (x, yy) => [x, yy, zAt(P, x, yy) + up]; line(h, [q(0, y + d), q(0, y + d * 0.5), q(0, y)], r, m); [-1, 1].forEach(k => line(h, [q(0, y), q(k * w * 0.35, y - d * 0.5), q(k * w * 0.7, y - d * 0.45), q(k * w, y + d * 0.1)], r, m)); };
const whisk = (h, x, y, z, L, c = '#ffffff') => { const m = new THREE.MeshBasicMaterial({ color: c }); [-1, 1].forEach(k => [-1, 0, 1].forEach(i => line(h, [[k * x, y + i * 0.004, z], [k * (x + L * 0.55), y + i * 0.009 + 0.002, z - L * 0.12], [k * (x + L), y + i * 0.016 - 0.003, z - L * 0.4]], 0.00035, m))); };
const mix = (a, b, k) => a.clone().lerp(b, clamp(k, 0, 1));

function rig(kind) { const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); root.add(body); body.add(head, tail); return { root, body, head, tail, legs: [], kind }; }
const leg = (R, at, P, o) => { const g = new THREE.Group(); g.position.set(...at); R.body.add(g); const b = blob(P, o.at || [0, -at[1] * 0.5, 0], o.skin ? { ...o, shells: 1 } : o); if (o.skin) skinMesh(g, [b], o.skin); else furMesh(g, [b]); R.legs.push(g); return g; };

const MAKE = {
  // 골든 리트리버 새끼
  dog() {
    const R = rig('dog'), gold = C('#c98f4e'), pale = C('#efd7ae'), deep = C('#9c6630'), H = 0.125;
    const B = [E([0, 0.152, -0.055], [0.056, 0.055, 0.075]), E([0, 0.158, 0.035], [0.058, 0.062, 0.065], { k: 0.04 }), E([0, 0.196, 0.075], [0.042, 0.05, 0.042], { k: 0.04 }), E([0, 0.142, 0.072], [0.044, 0.046, 0.036], { k: 0.03 })];
    furMesh(R.body, [blob(B, [0, 0.155, -0.01], { n: 16, len: (p) => 0.0125 + 0.012 * ss(p.z, 0.07, 0.11) + 0.007 * ss(0.12 - p.y, 0, 0.03), size: 0.2, col: (p, n) => mix(mix(gold, deep, ss(p.y, 0.19, 0.215) * ss(-p.z, -0.05, 0.05) * 0.55), pale, Math.max(ss(-n.y, 0.1, 0.8), ss(p.z, 0.075, 0.11) * 0.9)) })]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { const f = b > 0; leg(R, [a * 0.036, H, f ? 0.058 : -0.082], f ? [E([0, -0.022, 0], [0.021, 0.045, 0.027]), E([0, -0.08, 0.001], [0.0145, 0.036, 0.0155], { k: 0.03 }), E([0, -0.1125, 0.009], [0.0185, 0.0125, 0.0245], { k: 0.014 })] : [E([0, -0.018, 0.006], [0.028, 0.046, 0.038]), E([0, -0.078, -0.012], [0.016, 0.034, 0.018], { k: 0.03, rx: 0.25 }), E([0, -0.113, 0.006], [0.02, 0.0125, 0.027], { k: 0.015 })], { n: 9, len: 0.008, size: 0.1, at: [0, -0.06, 0], comb: [0, -0.8, -0.2], col: (p) => mix(gold, pale, ss(-p.y, 0.05, 0.11)) }); });
    const h = R.head; h.position.set(0, 0.242, 0.1);
    const P = [E([0, 0.012, 0], [0.054, 0.05, 0.053]), E([0, -0.012, 0.052], [0.027, 0.023, 0.032], { k: 0.028 }), E([0, -0.024, 0.044], [0.021, 0.016, 0.03], { k: 0.012 }), E([-0.03, -0.012, 0.018], [0.027, 0.028, 0.028], { k: 0.02 }), E([0.03, -0.012, 0.018], [0.027, 0.028, 0.028], { k: 0.02 })];
    const face = blob(P, [0, 0, 0.012], { n: 17, len: (p) => (p.z > 0.045 ? 0.003 : 0.0085), size: 0.15, comb: [0, -0.2, -0.9], col: (p) => mix(mix(gold, deep, ss(p.y, 0.035, 0.06) * 0.25), pale, Math.max(ss(p.z, 0.048, 0.066), ss(-p.y, 0.012, 0.036), ss(p.z, 0.03, 0.05) * ss(0.012 - Math.abs(p.x), 0, 0.012) * 0.7)) });
    const ear = (k) => { const e = blob([E([k * 0.057, 0.0, -0.004], [0.0125, 0.04, 0.026], { rz: k * 0.2, rx: -0.1 }), E([k * 0.046, 0.034, -0.004], [0.017, 0.014, 0.022], { k: 0.02 })], [k * 0.055, 0.008, -0.004], { n: 9, len: 0.0065, size: 0.08, comb: [0, -1, 0], col: () => mix(gold, deep, 0.6) }); return e; };
    furMesh(h, [face, ear(-1), ear(1)]); eyes(h, P, 0.0245, 0.0145, 0.0088, { iris: '#4a2a14' });
    const nose = gloss('#1b1412', 0.22); dot(h, 0.0108, nose, 0, -0.0005, 0.0832, [1.08, 0.78, 0.62]); mouth(h, P, -0.021, 0.0165, gloss('#3a221c', 0.6), 0.012, 0.0036); dot(h, 0.0075, gloss('#ef8a97', 0.35), 0, -0.0325, zAt(P, 0, -0.0325) + 0.0015, [0.85, 0.9, 0.5], [0.5, 0, 0]);
    const red = gloss('#e5484d', 0.5), col = new THREE.Mesh(new THREE.TorusGeometry(0.0535, 0.0066, 10, 40), red); col.position.set(0, 0.205, 0.084); col.rotation.x = Math.PI / 2 + 0.42; R.body.add(col); dot(R.body, 0.0095, new THREE.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.25, metalness: 0.7 }), 0, 0.168, 0.143, [1, 1, 0.5]);
    R.tail.position.set(0, 0.185, -0.118); furMesh(R.tail, [blob([E([0, 0.012, -0.03], [0.014, 0.015, 0.042], { rx: 0.5 }), E([0, 0.042, -0.062], [0.012, 0.024, 0.015], { k: 0.02, rx: -0.4 })], [0, 0.018, -0.038], { n: 9, len: 0.014, size: 0.1, comb: [0, 0.2, -1], col: (p) => mix(gold, pale, ss(-p.z, 0.04, 0.075) * 0.7) })]);
    return { ...R, front: [H, 0.058], lie: 0.082 };
  },
  // 치즈 고양이
  cat() {
    const R = rig('cat'), org = C('#d08a48'), stripe = C('#96501f'), cream = C('#fff3e2'), H = 0.12;
    const band = (v, f, a = 0.35) => ss(Math.sin(v * f), a, a + 0.4);
    const B = [E([0, 0.142, -0.07], [0.047, 0.05, 0.06]), E([0, 0.143, 0.0], [0.043, 0.045, 0.07], { k: 0.04 }), E([0, 0.15, 0.055], [0.041, 0.048, 0.042], { k: 0.04 }), E([0, 0.185, 0.082], [0.031, 0.04, 0.032], { k: 0.035 })];
    furMesh(R.body, [blob(B, [0, 0.145, -0.01], { n: 18, len: 0.0095, size: 0.24, col: (p, n) => mix(mix(org, stripe, band(p.z + p.y * 0.25, 190) * ss(n.y, -0.35, 0.2)), cream, Math.max(ss(-n.y, 0.25, 0.75), ss(p.z, 0.082, 0.105) * ss(0.2 - p.y, 0, 0.03))) })]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { const f = b > 0; leg(R, [a * 0.027, H, f ? 0.055 : -0.088], f ? [E([0, -0.03, 0], [0.018, 0.05, 0.02]), E([0, -0.08, 0], [0.013, 0.036, 0.013], { k: 0.03 }), E([0, -0.11, 0.008], [0.0165, 0.0105, 0.021], { k: 0.012 })] : [E([0, -0.015, 0.008], [0.021, 0.042, 0.034]), E([0, -0.075, -0.012], [0.0125, 0.036, 0.014], { k: 0.03, rx: 0.3 }), E([0, -0.11, 0.004], [0.0155, 0.0105, 0.023], { k: 0.012 })], { n: 9, len: 0.0055, size: 0.1, at: [0, -0.058, 0], comb: [0, -0.8, -0.2], col: (p) => mix(mix(org, stripe, band(p.y, 230, 0.5) * 0.8), cream, ss(-p.y, 0.082, 0.1)) }); });
    const h = R.head; h.position.set(0, 0.228, 0.1);
    const P = [E([0, 0.004, 0], [0.047, 0.041, 0.042]), E([-0.0115, -0.0135, 0.033], [0.0145, 0.0115, 0.0145], { k: 0.012 }), E([0.0115, -0.0135, 0.033], [0.0145, 0.0115, 0.0145], { k: 0.008 }), E([0, -0.003, 0.034], [0.0095, 0.012, 0.012], { k: 0.012 }), E([0, -0.025, 0.026], [0.012, 0.01, 0.014], { k: 0.012 })];
    const face = blob(P, [0, 0, 0.006], { n: 18, len: (p) => (p.z > 0.034 ? 0.002 : 0.0065), size: 0.13, comb: [0, 0.1, -0.9], col: (p) => { const top = ss(p.y, 0.014, 0.024); return mix(mix(org, stripe, Math.max(top * band(p.x + 0.0082, 380, 0.3), ss(Math.abs(p.x), 0.03, 0.036) * band(p.y, 420, 0.4))), cream, Math.max(ss(p.z, 0.034, 0.041) * ss(0.008 - p.y, 0, 0.012), ss(-p.y, 0.012, 0.024))); } });
    const ear = (k) => blob([E([k * 0.028, 0.044, -0.006], [0.0155, 0.02, 0.0075], { rz: k * -0.32 }), E([k * 0.034, 0.06, -0.006], [0.0062, 0.0125, 0.0045], { rz: k * -0.3, k: 0.014 })], [k * 0.029, 0.046, -0.006], { n: 9, len: 0.003, size: 0.05, comb: [0, 0.8, 0], col: (p, n) => mix(org, C('#f4b7a6'), ss(n.z, 0.45, 0.85)) });
    furMesh(h, [face, ear(-1), ear(1)]); eyes(h, P, 0.0198, 0.0065, 0.0098, { iris: '#8a8f3a', slit: true, sink: 0.4 });
    dot(h, 0.0046, gloss('#e98b8f', 0.4), 0, -0.0058, zAt(P, 0, -0.0058) + 0.0012, [1.15, 0.72, 0.6]); mouth(h, P, -0.0145, 0.0105, gloss('#6b3a30', 0.6), 0.005, 0.0024, 0.0007); whisk(h, 0.018, -0.0125, 0.043, 0.042);
    const cy = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.0048, 10, 40), gloss('#3aa7d8', 0.5)); cy.position.set(0, 0.196, 0.085); cy.rotation.x = Math.PI / 2 + 0.38; R.body.add(cy); dot(R.body, 0.0082, new THREE.MeshStandardMaterial({ color: '#ffc93c', roughness: 0.25, metalness: 0.7 }), 0, 0.173, 0.13);
    R.tail.position.set(0, 0.158, -0.122); furMesh(R.tail, [blob([E([0, 0.016, -0.026], [0.0105, 0.0105, 0.036], { rx: 0.6 }), E([0, 0.058, -0.052], [0.01, 0.036, 0.0105], { k: 0.03, rx: -0.15 }), E([0, 0.098, -0.048], [0.0095, 0.024, 0.0105], { k: 0.03, rx: 0.35 })], [0, 0.05, -0.044], { n: 13, len: 0.0085, size: 0.14, comb: [0, 0.9, 0], col: (p) => mix(org, stripe, band(p.y, 260, 0.2)) })]);
    return { ...R, front: [H, 0.055], lie: 0.082 };
  },
  // 갈색 아기 토끼
  rabbit() {
    const R = rig('rabbit'), tan = C('#b48c66'), dk = C('#7d5a3b'), wh = C('#fffaf3'), H = 0.05;
    const B = [E([0, 0.079, -0.03], [0.053, 0.06, 0.063]), E([0, 0.075, 0.03], [0.041, 0.047, 0.045], { k: 0.045 }), E([0, 0.045, 0.02], [0.04, 0.03, 0.06], { k: 0.03 })];
    furMesh(R.body, [blob(B, [0, 0.074, -0.01], { n: 16, len: 0.0125, size: 0.2, col: (p, n) => mix(mix(tan, dk, ss(p.y, 0.1, 0.14) * 0.45), wh, Math.max(ss(-n.y, 0.15, 0.7), ss(p.z, 0.05, 0.072))) })]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => { const f = b > 0; leg(R, [a * (f ? 0.022 : 0.036), H, f ? 0.045 : -0.035], f ? [E([0, -0.02, 0], [0.013, 0.028, 0.013]), E([0, -0.041, 0.006], [0.0125, 0.009, 0.018], { k: 0.012 })] : [E([0, -0.004, 0], [0.02, 0.034, 0.036]), E([a * 0.003, -0.04, 0.016], [0.0135, 0.0095, 0.036], { k: 0.012 })], { n: 9, len: 0.0065, size: 0.08, at: [0, -0.024, 0.004], comb: [0, -0.5, 0.3], col: (p) => mix(tan, wh, ss(-p.y, 0.026, 0.042) * 0.9) }); });
    const h = R.head; h.position.set(0, 0.138, 0.066);
    const P = [E([0, 0.004, 0], [0.037, 0.036, 0.041]), E([0, -0.009, 0.026], [0.022, 0.019, 0.02], { k: 0.022 }), E([-0.014, -0.013, 0.014], [0.021, 0.019, 0.022], { k: 0.015 }), E([0.014, -0.013, 0.014], [0.021, 0.019, 0.022], { k: 0.015 })];
    const face = blob(P, [0, 0, 0.004], { n: 16, len: (p) => (p.z > 0.034 ? 0.0025 : 0.008), size: 0.12, comb: [0, 0, -0.9], col: (p) => mix(tan, wh, Math.max(ss(p.z, 0.034, 0.043) * 0.9, ss(-p.y, 0.012, 0.026))) });
    const ear = (k) => blob([E([k * 0.0165, 0.062, -0.012], [0.0125, 0.041, 0.0062], { rz: k * -0.13, rx: -0.2 }), E([k * 0.013, 0.03, -0.006], [0.0085, 0.014, 0.0078], { k: 0.014 })], [k * 0.016, 0.055, -0.011], { n: 11, len: 0.0032, size: 0.09, comb: [0, 0.8, 0], col: (p, n) => mix(mix(tan, dk, ss(p.y, 0.085, 0.102) * 0.6), C('#f2b8b4'), ss(n.z, 0.5, 0.85) * ss(p.y, 0.03, 0.045)) });
    furMesh(h, [face, ear(-1), ear(1)]); eyes(h, P, 0.0262, 0.0062, 0.0082, { iris: '#38200f', sink: 0.3 }); dot(h, 0.0044, gloss('#e08c90', 0.45), 0, -0.0028, zAt(P, 0, -0.0028) + 0.0018, [1.3, 0.8, 0.6]); mouth(h, P, -0.0125, 0.0066, gloss('#8a5a4a', 0.6), 0.0065, 0.0028, 0.0006); whisk(h, 0.013, -0.008, 0.041, 0.03, '#fff6ea');
    R.tail.position.set(0, 0.072, -0.092); furMesh(R.tail, [blob([E([0, 0.004, -0.004], [0.016, 0.017, 0.015])], [0, 0.004, -0.004], { n: 7, len: 0.012, size: 0.06, comb: [0, 0, 0], col: () => wh })]);
    return { ...R, front: [H, 0.045], lie: 0.016 };
  },
  // 골든 햄스터
  hamster() {
    const R = rig('hamster'), au = C('#c27a38'), wh = C('#fff8ec'), pink = C('#f3b4ac'), H = 0.026;
    const B = [E([0, 0.046, -0.016], [0.037, 0.038, 0.042]), E([0, 0.045, 0.02], [0.031, 0.032, 0.03], { k: 0.03 })];
    furMesh(R.body, [blob(B, [0, 0.045, -0.003], { n: 14, len: 0.0085, size: 0.13, col: (p, n) => mix(au, wh, Math.max(ss(-n.y, 0.0, 0.45), ss(p.z, 0.032, 0.046))) })]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(R, [a * (b > 0 ? 0.015 : 0.022), H, b > 0 ? 0.03 : -0.026], [E([0, -0.01, 0], [0.0068, 0.013, 0.0068]), E([0, -0.0215, 0.005], [0.0068, 0.0042, 0.0105], { k: 0.006 })], { n: 6, len: 0.0008, size: 0.03, at: [0, -0.014, 0.002], col: () => pink }));
    const h = R.head; h.position.set(0, 0.067, 0.042);
    const P = [E([0, 0.002, 0], [0.0285, 0.0265, 0.027]), E([0, -0.005, 0.02], [0.0125, 0.011, 0.0125], { k: 0.014 }), E([-0.0155, -0.0095, 0.007], [0.0155, 0.013, 0.0155], { k: 0.01 }), E([0.0155, -0.0095, 0.007], [0.0155, 0.013, 0.0155], { k: 0.01 })];
    const face = blob(P, [0, 0, 0.003], { n: 14, len: (p) => (p.z > 0.025 ? 0.0015 : 0.006), size: 0.09, comb: [0, 0, -0.9], col: (p) => mix(au, wh, Math.max(ss(-p.y, 0.001, 0.011), ss(p.z, 0.026, 0.031))) });
    const ear = (k) => blob([E([k * 0.0195, 0.0255, -0.007], [0.0098, 0.0108, 0.0032], { rz: k * -0.4, ry: k * 0.3 })], [k * 0.0195, 0.0255, -0.007], { n: 8, len: 0.0012, size: 0.03, col: (p, n) => mix(C('#b9763a'), pink, ss(n.z, 0.35, 0.8)) });
    furMesh(h, [face, ear(-1), ear(1)]); eyes(h, P, 0.0142, 0.0052, 0.0059, { sink: 0.15 }); dot(h, 0.0027, gloss('#e67f84', 0.4), 0, -0.0012, zAt(P, 0, -0.0012) + 0.001, [1.25, 0.8, 0.7]); mouth(h, P, -0.0075, 0.0046, gloss('#8a4a3c', 0.6), 0.004, 0.0018, 0.0005); whisk(h, 0.008, -0.004, 0.028, 0.021);
    R.tail.position.set(0, 0.034, -0.058); furMesh(R.tail, [blob([E([0, 0, -0.003], [0.0045, 0.0045, 0.008])], [0, 0, -0.003], { n: 5, len: 0.0008, size: 0.02, col: () => pink })]);
    return { ...R, front: [H, 0.03], lie: 0.012 };
  },
  // 솜털 병아리
  chick() {
    const R = rig('chick'), ye = C('#ffd84a'), dp = C('#f2b42c'), li = C('#fff0a6'), H = 0.044, or = gloss('#f08a24', 0.5);
    const B = [E([0, 0.072, -0.006], [0.036, 0.034, 0.042]), E([0, 0.083, 0.018], [0.029, 0.031, 0.027], { k: 0.03 })];
    const wing = (k) => blob([E([k * 0.036, 0.074, -0.01], [0.0085, 0.02, 0.029], { rx: -0.35, rz: k * 0.12 })], [k * 0.036, 0.074, -0.01], { n: 8, len: 0.007, size: 0.06, comb: [0, -0.2, -1], col: (p) => mix(ye, dp, 0.35 + ss(-p.z, 0.0, 0.035) * 0.5) });
    furMesh(R.body, [blob(B, [0, 0.074, 0], { n: 14, len: 0.0115, size: 0.13, comb: [0, -0.3, -0.5], col: (p, n) => mix(ye, li, ss(-n.y, -0.1, 0.8)) }), wing(-1), wing(1)]);
    const h = R.head; h.position.set(0, 0.123, 0.026);
    const P = [E([0, 0, 0], [0.0265, 0.0255, 0.0265]), E([0, -0.017, -0.004], [0.018, 0.018, 0.017], { k: 0.02 })];
    furMesh(h, [blob(P, [0, -0.002, 0], { n: 13, len: (p) => (p.z > 0.019 ? 0.0035 : 0.0088), size: 0.08, comb: [0, 0.1, -0.6], col: (p) => mix(ye, dp, ss(p.y, 0.012, 0.028) * 0.35) })]); eyes(h, P, 0.0158, 0.0035, 0.0045, { sink: 0 });
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.0062, 0.0155, 16), or); bk.position.set(0, -0.0032, 0.0335); bk.rotation.x = Math.PI / 2 + 0.12; bk.scale.set(1, 1, 0.72); h.add(bk); line(h, [[-0.005, -0.0042, 0.0315], [0, -0.0045, 0.041], [0.005, -0.0042, 0.0315]], 0.0004, gloss('#a9551a', 0.6));
    [-1, 1].forEach(k => { const g = new THREE.Group(); g.position.set(k * 0.0155, H, 0.002); R.body.add(g); line(g, [[0, 0, 0], [0, -0.02, 0.001], [0, -0.041, 0]], 0.0026, or); [-0.55, 0, 0.55].forEach(a => line(g, [[0, -0.041, 0], [Math.sin(a) * 0.012, -0.0405, Math.cos(a) * 0.012], [Math.sin(a) * 0.022, -0.0425, Math.cos(a) * 0.022]], 0.0021, or)); line(g, [[0, -0.041, 0], [0, -0.0425, -0.011]], 0.0019, or); R.legs.push(g); });
    R.tail.position.set(0, 0.083, -0.044); furMesh(R.tail, [blob([E([0, 0.004, -0.004], [0.0125, 0.008, 0.016], { rx: 0.5 })], [0, 0.004, -0.004], { n: 7, len: 0.007, size: 0.05, comb: [0, 0.3, -1], col: () => mix(ye, dp, 0.4) })]);
    return { ...R, front: [H, 0], lie: 0.03 };
  },
  // 레오파드 게코: 노란 몸에 까만 점, 통통한 꼬리, 웃는 입. 다리는 옆으로 벌어져 있다
  gecko() {
    const R = rig('gecko'), ye = C('#f2c14e'), dk = C('#3d3128'), cr = C('#f7ecd4'), lil = C('#e9dcc9'), H = 0.014, one = { shells: 1 };
    const spot = (p) => ss(Math.sin(p.x * 520 + 1.3) * Math.sin(p.z * 430 + p.y * 210) + Math.sin(p.x * 260 - p.z * 610) * 0.6, 0.72, 0.95);
    const col = (p, n) => mix(mix(ye, dk, spot(p) * ss(n.y, -0.15, 0.35)), cr, ss(-n.y, 0.25, 0.7));
    skinMesh(R.body, [blob([E([0, 0.02, -0.006], [0.02, 0.0125, 0.042]), E([0, 0.021, 0.034], [0.0145, 0.0105, 0.018], { k: 0.02 })], [0, 0.02, 0], { ...one, n: 18, col })], 0.5);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(R, [a * 0.016, H, b > 0 ? 0.026 : -0.03], [E([a * 0.008, 0, 0], [0.01, 0.0045, 0.0055], { rz: a * -0.35 }), E([a * 0.0165, -0.008, 0.004], [0.0058, 0.0025, 0.0068], { k: 0.008 })], { skin: 0.55, n: 10, at: [a * 0.01, -0.004, 0.001], col: () => mix(ye, cr, 0.25) }));
    const h = R.head; h.position.set(0, 0.023, 0.058);
    const P = [E([0, 0.002, 0], [0.0185, 0.0125, 0.02]), E([0, -0.0005, 0.017], [0.0125, 0.0085, 0.013], { k: 0.014 }), E([-0.0115, -0.002, 0.003], [0.01, 0.0095, 0.012], { k: 0.01 }), E([0.0115, -0.002, 0.003], [0.01, 0.0095, 0.012], { k: 0.01 })];
    skinMesh(h, [blob(P, [0, 0, 0.004], { ...one, n: 18, col: (p, n) => mix(mix(ye, dk, spot(p) * ss(n.y, 0.2, 0.6) * 0.8), cr, ss(-n.y, 0.2, 0.6)) })], 0.45);
    eyes(h, P, 0.0118, 0.0052, 0.0047, { iris: '#2a2520', sink: 0.25 }); mouth(h, P, -0.0035, 0.0125, gloss('#6b4a3a', 0.6), 0.0015, 0.0012, 0.0006); [-1, 1].forEach(k => dot(h, 0.0009, gloss('#3a2a20', 0.5), k * 0.0032, 0.0026, zAt(P, k * 0.0032, 0.0026) - 0.0002));
    R.tail.position.set(0, 0.018, -0.046); skinMesh(R.tail, [blob([E([0, 0, -0.02], [0.0125, 0.009, 0.026]), E([0, -0.003, -0.05], [0.0082, 0.0066, 0.02], { k: 0.02 }), E([0, -0.005, -0.072], [0.0038, 0.0038, 0.012], { k: 0.012 })], [0, -0.002, -0.032], { ...one, n: 16, col: (p, n) => mix(mix(ye, lil, ss(Math.sin(p.z * 300), 0.3, 0.6) * 0.7), dk, spot(p) * ss(n.y, -0.1, 0.4) * 0.8) })], 0.5);
    return { ...R, front: [H, 0.026], lie: 0.004, flat: true, wag: 0.25 };
  },
  // 러시아 육지거북: 등딱지 무늬, 짧고 굵은 다리
  turtle() {
    const R = rig('turtle'), base = C('#a9823f'), light = C('#d1ac62'), dark = C('#5b4222'), plast = C('#e6cf94'), skin = C('#a59c6c'), pale = C('#d8cf9e'), H = 0.022, one = { shells: 1 };
    const shell = (p, n) => {
      if (n.y < -0.35) return plast;
      const rim = p.y < 0.03, lat = Math.abs(Math.abs(p.x) - 0.019), zf = (((p.z + 0.08) / 0.032) % 1 + 1) % 1, zl = Math.min(zf, 1 - zf) * 0.032, rl = Math.abs(Math.sin(Math.atan2(p.z, p.x) * 11));
      let edge = rim ? 1 - ss(rl, 0, 0.22) : Math.max(1 - ss(lat, 0.0008, 0.0035), (Math.abs(p.x) < 0.019 || p.y > 0.06 ? 1 - ss(zl, 0.0008, 0.0035) : 1 - ss(Math.abs(Math.sin(Math.atan2(p.z, p.x) * 4)), 0, 0.12)));
      edge = Math.max(edge, 1 - ss(Math.abs(p.y - 0.031), 0, 0.0025));
      return mix(mix(base, light, ss(n.y, 0.45, 0.95) * 0.55 + (1 - edge) * 0.15), dark, edge * 0.8);
    };
    skinMesh(R.body, [blob([E([0, 0.043, 0], [0.047, 0.031, 0.057]), E([0, 0.027, 0], [0.051, 0.011, 0.061], { k: 0.014 })], [0, 0.035, 0], { ...one, n: 22, col: shell })], 0.42);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(R, [a * 0.035, H, b > 0 ? 0.036 : -0.038], [E([0, -0.006, 0], [0.012, 0.015, 0.012]), E([a * 0.002, -0.017, b * 0.004], [0.0135, 0.0055, 0.0135], { k: 0.01 })], { skin: 0.7, n: 10, at: [0, -0.01, 0], col: (p) => mix(skin, dark, ss(Math.sin(p.x * 900) * Math.sin(p.z * 800), 0.5, 0.9) * 0.4) }));
    const h = R.head; h.position.set(0, 0.03, 0.066);
    const P = [E([0, 0.004, 0.009], [0.0145, 0.0135, 0.0185]), E([0, -0.002, -0.012], [0.0115, 0.011, 0.018], { k: 0.012 })];
    skinMesh(h, [blob(P, [0, 0.001, 0], { ...one, n: 16, col: (p, n) => mix(skin, pale, ss(-n.y, 0.1, 0.6)) })], 0.6); eyes(h, P, 0.0092, 0.0075, 0.0038, { sink: 0.2 }); mouth(h, P, -0.002, 0.0085, gloss('#4a3a24', 0.6), 0.0012, 0.0012, 0.0006);
    R.tail.position.set(0, 0.022, -0.06); skinMesh(R.tail, [blob([E([0, 0, -0.006], [0.0055, 0.0045, 0.011])], [0, 0, -0.006], { ...one, n: 7, col: () => skin })], 0.7);
    return { ...R, front: [H, 0.036], lie: 0.012, flat: true, wag: 0.12 };
  },
  // 아기 고슴도치: 등은 가시, 얼굴과 배는 뽀얀 털, 까만 코
  hedgehog() {
    const R = rig('hedgehog'), sp = C('#5a4636'), tip = C('#f1e6d3'), cr = C('#f2e4cf'), pink = C('#e4b3a3'), H = 0.012;
    const back = (p, n) => ss(n.y, -0.3, 0.15) * (1 - ss(p.z, 0.03, 0.052));
    furMesh(R.body, [blob([E([0, 0.036, -0.008], [0.04, 0.031, 0.052]), E([0, 0.027, 0.03], [0.03, 0.022, 0.03], { k: 0.03 })], [0, 0.033, 0], { n: 18, len: (p, n) => 0.003 + 0.021 * back(p, n), size: 0.07, comb: [0, 0.35, -1], col: (p, n) => mix(cr, mix(sp, tip, ss(Math.sin(p.x * 700 + p.z * 500) * Math.sin(p.y * 650), 0.35, 0.95) * 0.75), back(p, n)) })]);
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(R, [a * 0.02, H, b > 0 ? 0.026 : -0.026], [E([0, -0.004, 0], [0.007, 0.008, 0.007]), E([0, -0.01, 0.004], [0.0068, 0.0028, 0.009], { k: 0.006 })], { n: 7, len: 0.0012, size: 0.03, at: [0, -0.006, 0.002], col: () => pink }));
    const h = R.head; h.position.set(0, 0.03, 0.052);
    const P = [E([0, 0, 0], [0.021, 0.019, 0.021]), E([0, -0.006, 0.021], [0.0095, 0.0078, 0.016], { k: 0.014 })];
    const ear = (k) => blob([E([k * 0.0155, 0.0155, -0.006], [0.0068, 0.0068, 0.003], { ry: k * 0.4 })], [k * 0.0155, 0.0155, -0.006], { n: 6, len: 0.001, size: 0.03, col: () => pink });
    furMesh(h, [blob(P, [0, -0.002, 0.004], { n: 15, len: (p) => (p.z > 0.03 ? 0.001 : 0.004), size: 0.07, comb: [0, 0.2, -0.9], col: (p) => mix(cr, C('#d9c0a6'), ss(p.z, 0.025, 0.036) * 0.6) }), ear(-1), ear(1)]);
    eyes(h, P, 0.0102, 0.0042, 0.0042, { sink: 0.12 }); dot(h, 0.0032, gloss('#1a1210', 0.2), 0, -0.006, zAt(P, 0, -0.006) + 0.001, [1.2, 0.9, 0.8]);
    R.tail.position.set(0, 0.03, -0.058); furMesh(R.tail, [blob([E([0, 0, -0.002], [0.004, 0.004, 0.005])], [0, 0, -0.002], { n: 5, len: 0.001, size: 0.02, col: () => pink })]);
    return { ...R, front: [H, 0.026], lie: 0.008, flat: true, wag: 0.05 };
  }
};
// 방에서 보기 좋은 크기 (강아지 어깨 높이 약 20cm, 유나 키는 약 1m). 작은 동물은 실제보다 조금 크게
const SIZE = { dog: 1.05, cat: 1.05, rabbit: 1.15, hamster: 1.45, chick: 1.3, gecko: 1.6, turtle: 1.5, hedgehog: 1.45 };
export function makeFurPet(id) {
  const R = MAKE[id](); R.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.12; hit.scale.setScalar(1 / SIZE[id]); R.root.add(hit);   // 작아도 손가락으로 누르기 쉽게
  R.root.scale.setScalar(SIZE[id]); return R;
}
