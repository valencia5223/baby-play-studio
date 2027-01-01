// 🦔 아기 고슴도치 3D 모형과 털 무늬 (유나의 방). 강아지·고양이·토끼·햄스터·병아리는 realPets.js, 파충류는 reptiles.js
//  - 원점 = 발바닥 가운데, 앞이 +z, 단위 m. makeFurPet(id) → { root, body, legs(앞왼·앞오·뒤왼·뒤오, 병아리는 둘), head, tail, kind, front(앞다리 자리 [y, z]), lie(엎드릴 때 내려가는 높이) }
//  - 몸은 타원 여러 개를 매끈하게 이어 붙인 모양(blob)이고, 털은 그 겉을 조금씩 키운 여러 겹(SH)에 점무늬로 구멍을 내서 만든다(furMesh). 묶음 하나가 그리기 한 번
import * as THREE from 'three';

const SH = 8, V = (...a) => new THREE.Vector3(...a), C = (h) => new THREE.Color(h), clamp = THREE.MathUtils.clamp, ss = THREE.MathUtils.smoothstep;
// 털 끝 점무늬: 칸마다 털 한 올 (밝을수록 길다)
let dots = null;
export const furTex = () => {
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
const leg = (R, at, P, o) => { const g = new THREE.Group(); g.position.set(...at); R.body.add(g); const b = blob(P, o.at || [0, -at[1] * 0.5, 0], o); furMesh(g, [b]); R.legs.push(g); return g; };

// 가시: 등에 한 올씩 심은 가는 뿔(밑동 갈색 → 크림색 → 짙은 띠 → 흰 끝). 모두 한 덩어리
const spines = (P, at, where, N = 2600) => {
  const pos = [], nor = [], clr = [], ix = [], o = V(...at), d = V(), p = V(), a = V(), b = V(), dir = V(), up = V(), cs = [C('#7a6350'), C('#e9dcc6'), C('#5d493a'), C('#fbf4e6')], ring = [[0, 0.001], [0.5, 0.00105], [0.78, 0.0008]]; let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + 0.5) / N, q = Math.sqrt(1 - y * y), f = i * 2.39996; d.set(Math.cos(f) * q + r() * 0.06, y + r() * 0.06, Math.sin(f) * q + r() * 0.06).normalize(); let t = 0.3; for (let k = 0; k < 50; k++) { p.copy(o).addScaledVector(d, t); const e = dist(P, p); if (Math.abs(e) < 0.0002) break; t -= e * 0.8; }
    const n = grad(P, p), w = where(p, n); if (w < 0.35) continue; const L = (0.013 + 0.006 * (r() + 0.5)) * (0.5 + 0.5 * w); dir.copy(n).multiplyScalar(0.8).add(up.set(r() * 0.5, 0.12 + r() * 0.4, -0.62 + r() * 0.5)).normalize(); a.crossVectors(dir, up.set(0.3, 1, 0.2)).normalize(); b.crossVectors(dir, a); const k0 = pos.length / 3;
    ring.forEach(([h, rr], m) => { for (let c = 0; c < 3; c++) { const g = c * 2.0944, cx = Math.cos(g), sx = Math.sin(g), nx = a.x * cx + b.x * sx, ny = a.y * cx + b.y * sx, nz = a.z * cx + b.z * sx; pos.push(p.x + dir.x * L * h + nx * rr, p.y + dir.y * L * h + ny * rr, p.z + dir.z * L * h + nz * rr); nor.push(nx * 0.5 + n.x * 0.7, ny * 0.5 + n.y * 0.7, nz * 0.5 + n.z * 0.7); clr.push(cs[m].r, cs[m].g, cs[m].b); } });
    pos.push(p.x + dir.x * L, p.y + dir.y * L, p.z + dir.z * L); nor.push(dir.x, dir.y, dir.z); clr.push(cs[3].r, cs[3].g, cs[3].b);
    for (let m = 0; m < 2; m++) for (let c = 0; c < 3; c++) { const e = (c + 1) % 3, u = k0 + m * 3; ix.push(u + c, u + e, u + c + 3, u + e, u + e + 3, u + c + 3); } for (let c = 0; c < 3; c++) ix.push(k0 + 6 + c, k0 + 6 + (c + 1) % 3, k0 + 9);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); G.setIndex(ix); return new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }));
};

const MAKE = {
  // 아기 고슴도치: 등은 가시, 얼굴과 배는 뽀얀 털, 까만 코
  hedgehog() {
    const R = rig('hedgehog'), sp = C('#5a4636'), tip = C('#f1e6d3'), cr = C('#f2e4cf'), pink = C('#e4b3a3'), H = 0.012;
    const back = (p, n) => ss(n.y, -0.3, 0.05) * (1 - ss(p.z, 0.026, 0.046)), B = [E([0, 0.036, -0.008], [0.04, 0.031, 0.052]), E([0, 0.027, 0.03], [0.03, 0.022, 0.03], { k: 0.03 })];
    furMesh(R.body, [blob(B, [0, 0.033, 0], { n: 14, len: (p, n) => 0.0055 * (1 - back(p, n)), size: 0.16, comb: [0, -0.3, -0.9], col: (p, n) => mix(cr, C('#8d7560'), back(p, n)) })]); R.body.add(spines(B, [0, 0.033, 0], back));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(R, [a * 0.02, H, b > 0 ? 0.026 : -0.026], [E([0, -0.004, 0], [0.007, 0.008, 0.007]), E([0, -0.01, 0.004], [0.0068, 0.0028, 0.009], { k: 0.006 })], { n: 7, len: 0.0012, size: 0.03, at: [0, -0.006, 0.002], col: () => pink }));
    const h = R.head; h.position.set(0, 0.03, 0.052);
    const P = [E([0, 0, 0], [0.021, 0.019, 0.021]), E([0, -0.006, 0.021], [0.0095, 0.0078, 0.016], { k: 0.014 })];
    const ear = (k) => blob([E([k * 0.0165, 0.019, -0.002], [0.0068, 0.0075, 0.0028], { ry: k * 0.4 })], [k * 0.0165, 0.019, -0.002], { n: 8, len: 0.0004, size: 0.03, col: () => pink });
    furMesh(h, [blob(P, [0, -0.002, 0.004], { n: 18, len: (p) => (p.z > 0.03 ? 0.001 : 0.004) * ss(Math.hypot(Math.abs(p.x) - 0.0102, p.y - 0.0042, p.z - 0.0185), 0.005, 0.0085), size: 0.15, comb: [0, 0.2, -0.9], col: (p) => mix(cr, C('#d9c0a6'), ss(p.z, 0.025, 0.036) * 0.6) }), ear(-1), ear(1)]);
    eyes(h, P, 0.0102, 0.0042, 0.0042, { sink: 0.12 }); dot(h, 0.0032, gloss('#1a1210', 0.2), 0, -0.006, zAt(P, 0, -0.006) + 0.001, [1.2, 0.9, 0.8]);
    R.tail.position.set(0, 0.03, -0.058); furMesh(R.tail, [blob([E([0, 0, -0.002], [0.004, 0.004, 0.005])], [0, 0, -0.002], { n: 5, len: 0.001, size: 0.02, col: () => pink })]);
    return { ...R, front: [H, 0.026], lie: 0.008, flat: true, wag: 0.05 };
  }
};
// 방에서 보기 좋은 크기 (강아지 어깨 높이 약 20cm, 유나 키는 약 1m). 작은 동물은 실제보다 조금 크게
const SIZE = { hedgehog: 1.45 };
export function makeFurPet(id) {
  const R = MAKE[id](); R.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.12; hit.scale.setScalar(1 / SIZE[id]); R.root.add(hit);   // 작아도 손가락으로 누르기 쉽게
  R.root.scale.setScalar(SIZE[id]); return R;
}
