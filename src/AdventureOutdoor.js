// ═════════════════════════════════════════════════════════════════════════════
// 🏢 유나의 모험: 아파트 단지 (1층 계단으로 나오면 펼쳐지는 바깥)
//  - 배치는 src/adventureComplex.json (scripts/update-complex.mjs 가 OpenStreetMap 에서 만든 것, © OpenStreetMap contributors)
//    좌표는 AdventureGame.jsx 와 같은 게임 좌표(m, x = 동쪽, z = 남쪽). 우리 동(420동)은 x -1.72~10.12, z -27.04~6.96
//  - 바깥 땅 높이는 groundY(= -DROP). 1층 로비·계단은 AdventureGame.jsx 가 그린다
//  - 길찾기는 넓은 땅이라 0.4m 격자 + 힙 A* (makeOutNav)
// ═════════════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import CX from './adventureComplex.json';
import TRIP from './adventureTrip.json';   // 할머니 댁(삼익소월아파트)까지 가는 길 · 둘레 건물 (scripts/update-trip.mjs)
import TOY_TRIP from './adventureTripToy.json';   // 장난감도서관(군포시가족센터)까지 가는 길 · 둘레 건물 (scripts/update-trip-toy.mjs)

// 장난감도서관 길을 할머니 댁 길에 합친다 (그리기 · 운전 · 길찾기 · 신호등이 모두 TRIP.roads 를 본다)
// 단지 남쪽 번영로는 지하차도(단지 파일의 tunnel 길)로만 이어져서, 그 두 길을 땅 위 찻길로 한 번 더 넣는다
if (!TRIP.toyMerged) {
  TRIP.toyMerged = true;
  TRIP.roads.push(...TOY_TRIP.roads, ...CX.roads.filter(r => r.tunnel && r.w >= 7).map(r => ({ ...r, tunnel: false, name: r.name || '번영로' })));
  TRIP.buildings.push(...TOY_TRIP.buildings.map(({ dest, ...b }) => ({ ...b, toy: !!dest })));
}

export const COMPLEX = CX;
export { TRIP };
const FLOOR = 2.75;   // 다른 동의 층 높이 (m)

// 결정적인 난수 (나무 위치가 매번 같게)
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const inPoly = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; let t = l ? ((x - a[0]) * dx + (z - a[1]) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const polyDist = (x, z, poly) => { if (inPoly(x, z, poly)) return 0; let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(x, z, poly[i], poly[(i + 1) % poly.length])); return d; };
const bboxOf = (pts) => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; pts.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return [x0, z0, x1, z1]; };
const centroid = (pts) => pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
export { inPoly, segDist, polyDist, bboxOf };   // 주차장 배치(AdventureExtras.js)도 같이 쓴다

// ─────────────────────────────── 넓은 땅 길찾기 ───────────────────────────────
const BODY = 0.17;
export function makeOutNav([X0, Z0, X1, Z1], cell = 0.4) {
  const GW = Math.ceil((X1 - X0) / cell), GH = Math.ceil((Z1 - Z0) / cell), N = GW * GH;
  const blocked = new Uint8Array(N);
  const cellOf = (x, z) => [Math.floor((x - X0) / cell), Math.floor((z - Z0) / cell)];
  const centerOf = (i, j) => [X0 + (i + 0.5) * cell, Z0 + (j + 0.5) * cell];
  const range = ([x0, z0, x1, z1], pad) => {
    const [i0, j0] = cellOf(x0 - pad, z0 - pad), [i1, j1] = cellOf(x1 + pad, z1 + pad);
    return [Math.max(0, i0), Math.max(0, j0), Math.min(GW - 1, i1), Math.min(GH - 1, j1)];
  };
  const each = (r, pad, fn) => { const [i0, j0, i1, j1] = range(r, pad); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const [x, z] = centerOf(i, j); fn(i, j, x, z); } };
  const blockRect = (r) => each(r, BODY, (i, j, x, z) => { if (x > r[0] - BODY && x < r[2] + BODY && z > r[1] - BODY && z < r[3] + BODY) blocked[j * GW + i] = 1; });
  const blockPoly = (pts, pad = BODY) => each(bboxOf(pts), pad, (i, j, x, z) => { if (polyDist(x, z, pts) < pad) blocked[j * GW + i] = 1; });
  const blockCircle = (cx, cz, r) => each([cx, cz, cx, cz], r + BODY, (i, j, x, z) => { if (Math.hypot(x - cx, z - cz) < r + BODY) blocked[j * GW + i] = 1; });
  const keepInside = (poly) => { for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const [x, z] = centerOf(i, j); if (!inPoly(x, z, poly)) blocked[j * GW + i] = 1; } };
  const free = (i, j) => i >= 0 && j >= 0 && i < GW && j < GH && !blocked[j * GW + i];
  const freeAt = (x, z) => { const [i, j] = cellOf(x, z); return free(i, j); };
  const nearestFree = (i, j, R = 90) => {
    if (free(i, j)) return [i, j];
    for (let r = 1; r < R; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) === r && free(i + di, j + dj)) return [i + di, j + dj];
    }
    return null;
  };
  const nearestFreePoint = (x, z) => { const c = nearestFree(...cellOf(x, z)); if (!c) return null; const [px, pz] = centerOf(...c); return { x: px, z: pz }; };
  const sight = (x0, z0, x1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / (cell * 0.5)));
    for (let k = 0; k <= n; k++) if (!freeAt(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false;
    return true;
  };
  // A* (힙). 배열은 한 번만 만들고 세대 번호로 지운다
  const gs = new Float32Array(N), from = new Int32Array(N), seen = new Uint32Array(N), shut = new Uint32Array(N);
  let gen = 0;
  const find = (sx, sz, tx, tz) => {
    const s = nearestFree(...cellOf(sx, sz), 20), e = nearestFree(...cellOf(tx, tz));
    if (!s || !e) return [];
    gen++;
    const si = s[1] * GW + s[0], ei = e[1] * GW + e[0];
    const h = (k) => { const dx = Math.abs(k % GW - e[0]), dz = Math.abs(((k / GW) | 0) - e[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const hk = [], hf = [];   // 힙: 칸 번호 · f 값
    const push = (k, f) => { let i = hk.length; hk.push(k); hf.push(f); while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hk[i] = hk[p]; hf[i] = hf[p]; i = p; } hk[i] = k; hf[i] = f; };
    const pop = () => { const top = hk[0], lk = hk.pop(), lf = hf.pop(); if (hk.length) { let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i, mf = lf; if (a < hk.length && hf[a] < mf) { m = a; mf = hf[a]; } if (b < hk.length && hf[b] < mf) { m = b; } if (m === i) break; hk[i] = hk[m]; hf[i] = hf[m]; i = m; } hk[i] = lk; hf[i] = lf; } return top; };
    seen[si] = gen; gs[si] = 0; from[si] = -1; push(si, h(si));
    let found = si === ei;
    while (hk.length && !found) {
      const cur = pop();
      if (shut[cur] === gen) continue; shut[cur] = gen;
      if (cur === ei) { found = true; break; }
      const ci = cur % GW, cj = (cur / GW) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (!free(ni, nj)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue;
        const nk = nj * GW + ni, ng = gs[cur] + (di && dj ? 1.414 : 1);
        if (seen[nk] !== gen || ng < gs[nk]) { seen[nk] = gen; gs[nk] = ng; from[nk] = cur; push(nk, ng + h(nk)); }
      }
    }
    if (!found) return [];
    const cells = []; for (let k = ei; k >= 0; k = from[k]) { cells.push(k); if (k === si) break; }
    cells.reverse();
    const pts = cells.map(k => { const [x, z] = centerOf(k % GW, (k / GW) | 0); return { x, z }; });
    if (freeAt(tx, tz) && pts.length) pts[pts.length - 1] = { x: tx, z: tz };
    // 쭉 보이는 곳까지는 한 번에 (꺾이는 점만 남김)
    const out = []; let ax = sx, az = sz, k = 0;
    while (k < pts.length) {
      let far = k;
      while (far + 1 < pts.length && sight(ax, az, pts[far + 1].x, pts[far + 1].z)) far++;
      out.push(pts[far]); ax = pts[far].x; az = pts[far].z; k = far + 1;
    }
    return out;
  };
  return { find, freeAt, nearestFreePoint, blockRect, blockPoly, blockCircle, keepInside };
}

// ─────────────────────────────── 그림 재료 ───────────────────────────────
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// 벽 그림: 가로 3m · 높이 한 층이 그림 한 장 (uv 를 그 단위로 만든다)
const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// 베란다 쪽 (집이 보는 면): 창 + 난간
const winTex = (wall, glass) => rep(canvasTex(64, 64, (c, w, h) => {
  c.fillStyle = wall; c.fillRect(0, 0, w, h);
  c.fillStyle = glass; c.fillRect(6, 10, 52, 34);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(6, 10, 52, 3); c.fillRect(31, 10, 2, 34);
  c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(0, 44, w, 4);
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(0, 60, w, 4);
}));
// 복도 쪽 (복도식 아파트): 층마다 긴 복도 + 현관문, 아래는 콘크리트 난간
const corrTex = (wall) => rep(canvasTex(64, 64, (c, w, h) => {
  c.fillStyle = '#5d6875'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#8f9aa7'; c.fillRect(22, 8, 18, 30);                 // 현관문
  c.fillStyle = '#c3cdd8'; c.fillRect(46, 12, 12, 10);                // 작은 창
  c.fillStyle = wall; c.fillRect(0, 34, w, 30);                       // 난간 벽
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, 34, w, 3);
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, 60, w, 4);
}));
// 옆벽 (측벽): 거의 빈 벽
const sideTex = (wall) => rep(canvasTex(64, 64, (c, w, h) => {
  c.fillStyle = wall; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, 62, w, 2);
}));
const roofTex = () => rep(canvasTex(32, 32, (c, w, h) => { c.fillStyle = '#c9c1b2'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, h); }));

// 건물 한 동: 변마다 벽 사각형 + 지붕. 그룹 0 복도 면 · 1 창 면 · 2 옆벽 · 3 지붕
//  복도식이면 실제 북쪽을 보는 긴 변이 복도 면이다. 4각형 건물의 짧은 변 · 6m 보다 짧은 변은 옆벽
function buildingGeo(pts, y0, h, floorH, corridor, north) {
  let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1, lens = pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
  const shortRect = pts.length === 4 ? Math.min(...lens) * 1.3 : 0;
  const G = [[], [], [], []], edges = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], l = lens[i] || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const n = sgn > 0 ? [dz, -dx] : [-dz, dx];
    const kind = l < 6 || l < shortRect ? 2 : corridor && n[0] * north[0] + n[1] * north[1] > 0.45 ? 0 : 1;
    edges.push({ a, b, l, n, kind });
    const u1 = l / 3, v1 = h / floorH;
    const P = [[a[0], y0, a[1], 0, 0], [b[0], y0, b[1], u1, 0], [b[0], y0 + h, b[1], u1, v1], [a[0], y0 + h, a[1], 0, v1]];
    (sgn > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).forEach(k => G[kind].push(P[k][0], P[k][1], P[k][2], n[0], 0, n[1], P[k][3], P[k][4]));
  });
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
  tris.forEach(t => {
    const [p0, p1, p2] = t.map(k => pts[k]);
    if ((p1[1] - p0[1]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[1] - p0[1]) < 0) t = [t[0], t[2], t[1]];   // 위에서 볼 때 반시계
    t.forEach(k => G[3].push(pts[k][0], y0 + h, pts[k][1], 0, 1, 0, pts[k][0] / 4, pts[k][1] / 4));
  });
  const pos = [], nor = [], uv = [], geo = new THREE.BufferGeometry();
  let start = 0;
  G.forEach((arr, gi) => {
    for (let k = 0; k < arr.length; k += 8) { pos.push(arr[k], arr[k + 1], arr[k + 2]); nor.push(arr[k + 3], arr[k + 4], arr[k + 5]); uv.push(arr[k + 6], arr[k + 7]); }
    const cnt = arr.length / 8; geo.addGroup(start, cnt, gi); start += cnt;
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return { geo, edges };
}
function labelTex(text, bg, fg) {
  return canvasTex(256, 128, (c, w, h) => {
    if (bg) { c.fillStyle = bg; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 26); c.fill(); }
    c.fillStyle = fg; c.font = "bold 74px 'Paperlogy', 'Gowun Dodum', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 4);
  });
}
const shapeOf = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); return s; };
// 바닥에 눕힌 다각형 (y 높이)
function flatPoly(pts, mat, y, parent) {
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(pts)), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; parent.add(m); return m;
}
// 길: 선분마다 사각형 + 꺾이는 점에 동그라미, 한 덩어리로
function stripGeo(lines) {
  const pos = [];
  const quad = (a, b, c, d) => pos.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1], a[0], 0, a[1], c[0], 0, c[1], d[0], 0, d[1]);
  lines.forEach(({ pts, w }) => {
    const r = w / 2;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * r, nz = (bx - ax) / l * r;
      quad([ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]);
    }
    pts.forEach(([x, z]) => { for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = (k + 1) / 10 * Math.PI * 2; pos.push(x, 0, z, x + Math.cos(b) * r, 0, z + Math.sin(b) * r, x + Math.cos(a) * r, 0, z + Math.sin(a) * r); } });
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] / PAVE_M, pos[i + 2] / PAVE_M);   // 땅 좌표 그대로 (보도블럭 무늬가 길마다 이어짐)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); return g;
}
// 보도블럭: 한 장(그림 하나)이 PAVE_M m. 벽돌 무늬(반 장씩 엇갈림), 붉은 벽돌 사이에 회색·밝은 블럭을 섞음
const PAVE_M = 1.6;
const paveTex = () => rep(canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#8a6f63'; c.fillRect(0, 0, w, h);   // 줄눈
  const BW = 64, BH = 32, cols = ['#c98b73', '#c2836c', '#d09a84', '#b9a596', '#c98b73', '#d8c3b0', '#bf7f69'];
  let k = 0;
  for (let r = 0; r < h / BH; r++) for (let i = -1; i < w / BW + 1; i++) {
    const x = i * BW + (r % 2 ? BW / 2 : 0), y = r * BH;
    c.fillStyle = cols[(k++ * 5 + r * 3) % cols.length]; c.fillRect(x + 2, y + 2, BW - 4, BH - 4);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 2, y + 2, BW - 4, 3);
  }
}));
let PAVE_MAT = null;
export const paveMat = () => PAVE_MAT || (PAVE_MAT = new THREE.MeshLambertMaterial({ map: paveTex(), side: THREE.DoubleSide }));
export { PAVE_M };
// 바닥을 위에서 보면 삼각형 방향이 섞여 있어 양면으로 그린다
const flatMat = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });

// ─────────────────────────────── 단지 만들기 ───────────────────────────────
// home: { top, x0, x1, z0, z1, baseY, homeFloor, floorH } 우리 동의 2층 바닥(baseY)부터 꼭대기까지. 1층(로비 둘레)은 AdventureGame 이 그린다
// skip: 나무를 심지 않을 사각형들 (로비·계단 앞)
export function buildComplex(parent, { groundY, home, skip = [] }) {
  const G = new THREE.Group(); parent.add(G);
  const Y = groundY;
  const bd = CX.boundary, [bx0, bz0, bx1, bz1] = bboxOf(bd);

  // ── 땅: 먼 곳까지 잔디, 단지 안은 밝은 잔디 ──
  const grassMats = [new THREE.MeshLambertMaterial({ color: '#b5d98f' }), flatMat('#a6d87c')];   // 계절 · 눈에 따라 색을 바꿈 (AdventureWalk.js)
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4600), grassMats[0]); m.rotation.x = -Math.PI / 2; m.position.set((bx0 + bx1) / 2, Y - 0.05, (bz0 + bz1) / 2); m.receiveShadow = true; G.add(m); }
  flatPoly(bd, grassMats[1], Y - 0.02, G);
  flatPoly(TRIP.dest.boundary, grassMats[1], Y - 0.02, G);   // 할머니 댁 단지
  flatPoly(TOY_TRIP.dest.boundary, flatMat('#e9e4da'), Y - 0.02, G);   // 가족센터 앞마당
  const AREA = { playground: '#ffe8a3', pitch: '#8fd18a', school: '#ece6da', residential: '#d4e4bf', park: '#9fd884' };
  CX.areas.forEach((a, i) => flatPoly(a.pts, flatMat(AREA[a.kind] || '#d4e4bf'), Y - 0.015 + i * 0.0003, G));

  // ── 길: 큰길(진한 아스팔트) · 단지 안 찻길(조금 밝은 아스팔트) · 산책길(붉은 보도블럭). 찻길 옆 보도는 주차 칸 바깥에 (AdventureExtras planParking) ──
  const roads = CX.roads.filter(r => !r.tunnel), tripRoads = TRIP.roads;
  const paveM = paveMat();
  const groups = [
    [[...roads, ...tripRoads].filter(r => r.w >= 7), flatMat('#6f757d'), 0.004],
    [[...roads, ...tripRoads].filter(r => r.w >= 5 && r.w < 7), flatMat('#7d838a'), 0.005],
    [roads.filter(r => r.w < 5), paveM, 0.006],
    [tripRoads.filter(r => r.w >= 7).map(r => ({ pts: r.pts, w: r.w + 4.4 })), paveM, 0.002],   // 할머니 댁 가는 큰길 양옆 보도
    [tripRoads.filter(r => r.w >= 10).map(r => ({ pts: r.pts, w: 0.32 })), flatMat('#f5c842'), 0.007]   // 큰길 가운데 노란 선
  ];
  groups.forEach(([ls, mat, dy]) => { if (!ls.length) return; const m = new THREE.Mesh(stripGeo(ls), mat); m.position.y = Y + dy; m.receiveShadow = true; G.add(m); });

  // ── 건물 (단지 안 아파트는 복도식: 실제 북쪽 면이 복도) ──
  const buildings = [];
  const north = CX.north || [0, -1];
  const TEX = {
    mine: [corrTex('#f1eadc'), winTex('#f4eee3', '#9cc3e0'), sideTex('#efe7da')],
    other: [corrTex('#e4e0d8'), winTex('#e8e4dc', '#aebfcc'), sideTex('#e4e0d8')],
    small: [winTex('#efe3cf', '#b9d0df'), winTex('#efe3cf', '#b9d0df'), sideTex('#efe3cf')]
  };
  const roofT = roofTex();
  const addBuilding = (b, mine) => {
    const isApt = b.kind === 'apt', floorH = b.home ? home.floorH : isApt ? FLOOR : 3.2;
    const y0 = b.home ? home.baseY : Y, h = b.home ? home.top - home.baseY : Math.max(1, b.lv) * floorH;
    const set = !isApt ? TEX.small : mine || b.home ? TEX.mine : TEX.other;
    const mats = [...set.map(t => new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })), new THREE.MeshLambertMaterial({ map: roofT, side: THREE.DoubleSide })];
    const { geo, edges } = buildingGeo(b.pts, y0, h, floorH, isApt, north);
    const mesh = new THREE.Mesh(geo, mats); mesh.castShadow = true; mesh.receiveShadow = true; G.add(mesh);
    const extra = [];
    // 옥상: 엘리베이터 기계실 (복도 쪽)
    if (isApt) {
      const c = centroid(b.pts), m = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 4), mats[3]);
      m.position.set(c[0], y0 + h + 1.5, c[1]); m.castShadow = true; G.add(m); extra.push(m);
    }
    // 동 번호: 옆벽(측벽) 꼭대기 근처 (옆벽이 없으면 가장 긴 창 쪽 벽)
    if (b.name && isApt) {
      const lm = new THREE.MeshBasicMaterial({ map: labelTex(b.name, null, b.home ? '#e8590c' : '#1f4e79'), transparent: true, depthWrite: false });
      lm.userData.label = true; mats.push(lm);
      let spots = edges.filter(e => e.kind === 2 && e.l >= 8);
      if (!spots.length) spots = [edges.filter(e => e.kind === 1).sort((p, q) => q.l - p.l)[0] || edges[0]];
      spots.forEach(e => {
        const w = Math.min(9, e.l * 0.8), m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), lm);
        m.position.set((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.12, y0 + h - w / 4 - 1.2, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.12);
        m.rotation.y = Math.atan2(e.n[0], e.n[1]);
        G.add(m); extra.push(m);
      });
    }
    // 1층 높이 작은 동 번호판 (가까이 서면 꼭대기 번호가 안 보여서): 긴 벽마다
    if (b.name && isApt && !b.home) {
      const sm = new THREE.MeshBasicMaterial({ map: labelTex(b.name, '#ffffff', '#1f4e79'), transparent: true, depthWrite: false });
      sm.userData.label = true; mats.push(sm);
      edges.filter(e => e.l >= 8).forEach(e => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), sm);
        m.position.set((e.a[0] + e.b[0]) / 2 + e.n[0] * 0.08, y0 + 3.2, (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.08);
        m.rotation.y = Math.atan2(e.n[0], e.n[1]); G.add(m); extra.push(m);
      });
    }
    const rec = { name: b.name, home: !!b.home, mine, mesh, mats, extra, bb: bboxOf(b.pts), pts: b.pts, c: centroid(b.pts), top: y0 + h, fade: 1 };
    buildings.push(rec); return rec;
  };
  CX.buildings.forEach(b => addBuilding(b, true));
  CX.others.forEach(b => addBuilding(b, false));
  TRIP.buildings.forEach(b => addBuilding(b, false));
  // 우리 동: '유나네 집' 표시 (14층 복도 쪽 = 서쪽 벽, 1404호 자리)
  const homeRec = buildings.find(b => b.home);
  if (homeRec) {
    const lm = new THREE.MeshBasicMaterial({ map: labelTex('💗 유나네 집', '#ffffff', '#e64980'), transparent: true, depthWrite: false });
    lm.userData.label = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), lm); m.rotation.y = -Math.PI / 2;
    m.position.set(home.x0 - 0.15, home.baseY + (home.homeFloor - 2) * home.floorH + 1.2, home.mark);
    G.add(m); homeRec.extra.push(m); homeRec.mats.push(lm);
  }

  // ── 길찾기: 단지 안만, 건물·나무는 막힘 (우리 동 1층은 로비·계단 통로가 있어 AdventureGame 이 막을 곳을 따로 넣는다) ──
  const NB = [bx0 - 4, bz0 - 4, bx1 + 4, bz1 + 4];
  const nav = makeOutNav(NB, 0.4);
  nav.keepInside(bd);
  buildings.forEach(b => { if (!b.home) nav.blockPoly(b.pts); });

  // ── 나무: 단지 안 빈 잔디에 (길·건물·로비 앞은 비움) ──
  const R = rng(4202), trees = [];
  const nearRoad = (x, z, pad) => roads.some(r => { for (let i = 0; i + 1 < r.pts.length; i++) if (segDist(x, z, r.pts[i], r.pts[i + 1]) < r.w / 2 + pad) return true; return false; });
  for (let z = bz0; z < bz1; z += 8) for (let x = bx0; x < bx1; x += 8) {
    const tx = x + (R() - 0.5) * 6, tz = z + (R() - 0.5) * 6;
    if (!inPoly(tx, tz, bd) || nearRoad(tx, tz, 1.6)) continue;
    if (buildings.some(b => b.mine && tx > b.bb[0] - 5 && tx < b.bb[2] + 5 && tz > b.bb[1] - 5 && tz < b.bb[3] + 5 && polyDist(tx, tz, b.pts) < 4)) continue;
    if (skip.some(r => tx > r[0] && tx < r[2] && tz > r[1] && tz < r[3])) continue;
    trees.push({ x: tx, z: tz, s: 0.8 + R() * 0.6, c: R() });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.6, 7), crownGeo = new THREE.IcosahedronGeometry(1.25, 1);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: '#8d6e4f' }), trees.length);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), trees.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), col = new THREE.Color();
  const setTree = (i, show) => {
    const t = trees[i], k = show ? t.s : 0.001;
    M.compose(V.set(t.x, Y + 0.8 * k, t.z), Q, S.set(k, k, k)); trunks.setMatrixAt(i, M);
    M.compose(V.set(t.x, Y + (1.6 + 1.0) * k, t.z), Q, S.set(k, k * 1.1, k)); crowns.setMatrixAt(i, M);
  };
  trees.forEach((t, i) => { setTree(i, true); crowns.setColorAt(i, col.set(['#40c057', '#37b24d', '#51cf66', '#2f9e44'][Math.floor(t.c * 4)])); t.shown = true; nav.blockCircle(t.x, t.z, 0.3 * t.s); });
  trunks.castShadow = crowns.castShadow = true; G.add(trunks, crowns);
  // 할머니 댁 가는 큰길 가로수 (길찾기 · 숨기기와 상관없이 그냥 서 있음)
  { const st = [], R2 = rng(382), allRoads = [...roads, ...tripRoads].filter(r => r.w >= 5);
    tripRoads.filter(r => r.w >= 7).forEach(r => {
      for (let i = 0; i + 1 < r.pts.length; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1) continue;
        const ux = (bx - ax) / L, uz = (bz - az) / L, off = r.w / 2 + 2.8;   // 보도 바깥 (오른쪽 차로를 따라가는 카메라에 가리지 않게)
        for (let s2 = 6; s2 < L - 4; s2 += 13) [-1, 1].forEach(k => {
          const x = ax + ux * s2 - uz * off * k, z = az + uz * s2 + ux * off * k;
          if (allRoads.some(o => { for (let j = 0; j + 1 < o.pts.length; j++) if (segDist(x, z, o.pts[j], o.pts[j + 1]) < o.w / 2 + 1) return true; return false; })) return;
          if (TRIP.buildings.some(b => polyDist(x, z, b.pts) < 1.5)) return;
          st.push({ x, z, s: 0.8 + R2() * 0.4, c: R2() });
        });
      }
    });
    if (st.length) {
      const tk = new THREE.InstancedMesh(trunkGeo, trunks.material, st.length), cr = new THREE.InstancedMesh(crownGeo, crowns.material, st.length);
      st.forEach((t, i) => {
        M.compose(V.set(t.x, Y + 0.8 * t.s, t.z), Q, S.set(t.s, t.s, t.s)); tk.setMatrixAt(i, M);
        M.compose(V.set(t.x, Y + 2.6 * t.s, t.z), Q, S.set(t.s, t.s * 1.1, t.s)); cr.setMatrixAt(i, M);
        cr.setColorAt(i, col.set(['#40c057', '#37b24d', '#51cf66', '#2f9e44'][Math.floor(t.c * 4)]));
      });
      tk.castShadow = cr.castShadow = true; G.add(tk, cr);
    } }

  // 카메라와 유나 사이를 가리는 나무는 잠깐 숨긴다 (카메라는 유나 남쪽 위)
  const hideTreesNear = (x, z, camX, camZ) => {
    const dx0 = camX - x, dz0 = camZ - z, L = Math.hypot(dx0, dz0) || 1, ux = dx0 / L, uz = dz0 / L;
    let changed = false;
    trees.forEach((t, i) => {
      const ax = t.x - x, az = t.z - z, along = ax * ux + az * uz, side = Math.abs(ax * uz - az * ux);
      const want = !(along > -1.2 && along < 7 && side < 2.2 * t.s);
      if (want !== t.shown) { t.shown = want; setTree(i, want); changed = true; }
    });
    if (changed) { trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true; }
  };
  const showAllTrees = () => { let changed = false; trees.forEach((t, i) => { if (!t.shown) { t.shown = true; setTree(i, true); changed = true; } }); if (changed) { trunks.instanceMatrix.needsUpdate = true; crowns.instanceMatrix.needsUpdate = true; } };

  // 유나 근처나 카메라 쪽(남쪽)에 있는 건물은 흐리게
  const segHitsBox = (x0, z0, x1, z1, b, pad) => {
    let t0 = 0, t1 = 1; const d = [x1 - x0, z1 - z0], o = [x0, z0], lo = [b[0] - pad, b[1] - pad], hi = [b[2] + pad, b[3] + pad];
    for (let k = 0; k < 2; k++) {
      if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo[k] || o[k] > hi[k]) return false; continue; }
      let a = (lo[k] - o[k]) / d[k], c = (hi[k] - o[k]) / d[k]; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
    }
    return true;
  };
  const fadeBuildings = (x, z, camX, camZ, wide, dt) => {
    buildings.forEach(b => {
      let want = 1;
      if (!wide) {
        if (polyDist(camX, camZ, b.pts) < 1.5) want = 0;   // 카메라가 건물 위(안)에 있으면 아예 숨김
        else if (segHitsBox(x, z, camX, camZ, b.bb, 1.2) && polyDist(x, z, b.pts) < 40) want = 0.18;   // 카메라와 유나 사이를 가림
      }
      if (Math.abs(b.fade - want) < 0.005) return;
      b.fade += (want - b.fade) * Math.min(1, dt * 8); if (Math.abs(b.fade - want) < 0.01) b.fade = want;
      const tr = b.fade < 0.98;
      b.mats.forEach(m => {
        if (m.userData.label) { m.opacity = b.fade; return; }   // 글자판은 늘 투명 재질
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.opacity = tr ? b.fade : 1; m.depthWrite = !tr;
      });
      b.mesh.castShadow = !tr;
      const vis = b.fade > 0.04; b.mesh.visible = vis; b.extra.forEach(m => { m.visible = vis; });
      if (b.onFade) b.onFade(vis);
    });
  };

  const wide = { cx: (bx0 + bx1) / 2, cz: (bz0 + bz1) / 2, size: Math.max(bx1 - bx0, bz1 - bz0) };
  return { group: G, nav, buildings, homeRec, trees, crownMeshes: [crowns], grassMats, wide, fadeBuildings, hideTreesNear, showAllTrees, inside: (x, z) => inPoly(x, z, bd) };
}
