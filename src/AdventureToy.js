// 🧸 유나의 모험: 장난감도서관(군포시가족센터) — 가는 길 · 건물 간판 · 지하주차장 내려가는 길 · 빌려 온 장난감(집 거실)
//  - 가는 길 · 건물은 src/adventureTripToy.json (scripts/update-trip-toy.mjs, © OpenStreetMap contributors). AdventureOutdoor.js 가 할머니 댁 길(TRIP)에 합쳐 그린다
//  - 건물 안(2층 아이사랑 놀이터 · 장난감 도서관)은 ToyCenter.jsx 화면
import * as THREE from 'three';
import TOY_TRIP from './adventureTripToy.json';

export const TOY = TOY_TRIP.dest;   // { park: 찻길 끝(건물 앞), bldPts, bld, boundary }

import { TOY_BY_ID } from './toyData.js';
export { TOYS, TOY_BY_ID, TOY_RENT_MAX, loadRented, saveRented } from './toyData.js';

const L = (c) => new THREE.MeshLambertMaterial({ color: c });
function canvasT(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ── 건물 간판 · 지하주차장 경사로 ──
// 찻길 끝(TOY.park)에서 찻길 방향 그대로 건물 벽까지 내려가는 경사로. 땅은 스텐실 구멍(어린이집 계단과 같은 방식)으로 비운다
export function buildToyCenter(parent, groundY) {
  const G = new THREE.Group(); parent.add(G);
  const road = TOY_TRIP.roads.find(r => Math.hypot(r.pts[0][0] - TOY.park[0], r.pts[0][1] - TOY.park[1]) < 0.5) || TOY_TRIP.roads.find(r => Math.hypot(r.pts[r.pts.length - 1][0] - TOY.park[0], r.pts[r.pts.length - 1][1] - TOY.park[1]) < 0.5);
  const prev = road ? (Math.hypot(road.pts[0][0] - TOY.park[0], road.pts[0][1] - TOY.park[1]) < 0.5 ? road.pts[1] : road.pts[road.pts.length - 2]) : [TOY.park[0], TOY.park[1] - 10];
  let dx = TOY.park[0] - prev[0], dz = TOY.park[1] - prev[1]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
  // 경사로 길이: 건물 벽까지 (벽과 만나는 곳)
  const P = TOY.bldPts; let hitT = 12;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
    const t = ((a[0] - TOY.park[0]) * ez - (a[1] - TOY.park[1]) * ex) / den, u = ((a[0] - TOY.park[0]) * dz - (a[1] - TOY.park[1]) * dx) / den;
    if (t > 3 && u >= 0 && u <= 1) hitT = Math.min(hitT, t);
  }
  const S0 = 1.2, LEN = Math.max(6, hitT - S0 - 0.1), DEPTH = 3.0, WID = 4.4;
  const R = new THREE.Group(); G.add(R);
  R.position.set(TOY.park[0] + dx * S0, groundY, TOY.park[1] + dz * S0); R.rotation.y = Math.atan2(dx, dz);   // 로컬 +z = 내려가는 방향
  const box = (x0, x1, y0, y1, z0, z1, mat, par = R) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  // 1) 땅 구멍
  { const hole = new THREE.Mesh(new THREE.PlaneGeometry(WID + 0.6, LEN).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
    hole.position.set(0, 0.03, LEN / 2); hole.renderOrder = -10; R.add(hole); }
  // 2) 경사 바닥 · 양옆 옹벽 · 노란 줄
  const conc = L('#bfc3c8'), asph = L('#5f646b'), yel = L('#ffd43b');
  { const slope = Math.atan2(DEPTH, LEN), L2 = Math.hypot(LEN, DEPTH);
    const f = new THREE.Mesh(new THREE.BoxGeometry(WID, 0.12, L2), asph); f.position.set(0, -DEPTH / 2 - 0.06, LEN / 2); f.rotation.x = slope; f.receiveShadow = true; R.add(f);
    [-1, 1].forEach(k => { const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, L2), yel); st.position.set(k * (WID / 2 - 0.3), -DEPTH / 2 + 0.01, LEN / 2); st.rotation.x = slope; R.add(st); });
    [-1, 1].forEach(k => box(k * WID / 2 - 0.15, k * WID / 2 + 0.15, -DEPTH - 0.2, 0.9, 0, LEN, conc));   // 옹벽 (땅 위로 난간 높이만큼)
    box(-WID / 2 - 0.15, WID / 2 + 0.15, -DEPTH - 0.2, -DEPTH, LEN - 0.2, LEN + 0.4, asph); }
  // 3) 입구 (건물 벽 쪽): 검은 입구 · 노랑검정 머리 · 'P 지하주차장' 간판
  box(-WID / 2, WID / 2, -DEPTH - 0.1, 0.4, LEN + 0.05, LEN + 0.3, new THREE.MeshBasicMaterial({ color: '#15171a' }));
  { const stripe = new THREE.MeshLambertMaterial({ map: canvasT(256, 32, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#212529' : '#ffd43b'; c.beginPath(); c.moveTo(i * 16, 32); c.lineTo(i * 16 + 16, 0); c.lineTo(i * 16 + 32, 0); c.lineTo(i * 16 + 16, 32); c.fill(); } }) });
    box(-WID / 2 - 0.2, WID / 2 + 0.2, 0.4, 1.0, LEN - 0.1, LEN + 0.06, stripe); }
  { const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: canvasT(384, 96, (c, w, h) => { c.fillStyle = '#1c4f9c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(10, 12, 72, 72); c.fillStyle = '#1c4f9c'; c.font = "bold 64px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 46, 52); c.fillStyle = '#fff'; c.font = "bold 40px 'Paperlogy', sans-serif"; c.fillText('지하주차장', 230, 50); }) }));
    sign.material.userData.label = true; sign.position.set(0, 1.55, LEN - 0.2); sign.rotation.y = Math.PI; R.add(sign); }
  // 4) 건물 간판 (찻길 쪽 벽)
  { let best = null;
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(mx - TOY.park[0], mz - TOY.park[1]); if (l > 8 && (!best || d < best.d)) best = { a, b, mx, mz, l, d }; }
    if (best) {
      const ex = (best.b[0] - best.a[0]) / best.l, ez = (best.b[1] - best.a[1]) / best.l; let nx = -ez, nz = ex;
      if ((TOY.park[0] - best.mx) * nx + (TOY.park[1] - best.mz) * nz < 0) { nx = -nx; nz = -nz; }
      const tex = canvasT(768, 256, (c, w, h) => {
        c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w / 6, h - 22, w / 6, 22); });
        c.fillStyle = '#e8590c'; c.font = "bold 92px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('군포시가족센터', w / 2, 88);
        c.fillStyle = '#1c7ed6'; c.font = "bold 54px 'Paperlogy', sans-serif"; c.fillText('🧸 장난감도서관 · 아이사랑놀이터', w / 2, 180);
      });
      const W2 = Math.min(13, best.l * 0.7), m = new THREE.Mesh(new THREE.PlaneGeometry(W2, W2 / 3), new THREE.MeshBasicMaterial({ map: tex }));
      m.material.userData.label = true; m.position.set(best.mx + nx * 0.15, groundY + 7.4, best.mz + nz * 0.15); m.rotation.y = Math.atan2(nx, nz); G.add(m);
    }
  }
  // 차가 내려가는 길: 찻길 끝 → 경사로 아래 (점: x, z, 높이)
  const W = (z, y) => [R.position.x + dx * z, R.position.z + dz * z, y];
  // 경사로: 위아래 꺾이는 곳은 살짝 둥글게(차가 덜컥 기울지 않게), 점을 촘촘히
  const down = [], N = 16, E = LEN * 0.92;
  for (let i = 0; i <= N; i++) { const z = E * i / N; down.push(W(z, -DEPTH * z / LEN)); }
  return { down, start: W(0, 0), dir: [dx, dz] };
}

// ── 집 거실에 놓는 빌린 장난감 (러그 위, 0.7m 안쪽 크기) ──
// update(t, k): k = 누른 뒤 지난 초 (안 눌렀으면 큰 수)
export function makeHomeToy(id) {
  const root = new THREE.Group(), add = (geo, col, x, y, z, rot, par = root) => { const m = new THREE.Mesh(geo, typeof col === 'string' ? L(col) : col); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); m.castShadow = true; par.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Sp = (r) => new THREE.SphereGeometry(r, 14, 10), Cy = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, n);
  let update = () => {};
  if (id === 'car') {   // 붕붕카
    const body = new THREE.Group(); root.add(body);
    add(B(0.34, 0.16, 0.58), '#ff6b6b', 0, 0.2, 0, null, body); add(B(0.3, 0.06, 0.24), '#ffffff', 0, 0.31, -0.08, null, body);
    add(Cy(0.016, 0.2), '#343a40', 0, 0.36, 0.14, [0.5, 0, 0], body); add(new THREE.TorusGeometry(0.07, 0.016, 8, 18), '#343a40', 0, 0.45, 0.18, [0.5 - Math.PI / 2, 0, 0], body);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(Cy(0.07, 0.05), '#212529', sx * 0.19, 0.07, sz * 0.2, [0, 0, Math.PI / 2], body));
    add(Sp(0.035), '#ffe066', -0.1, 0.22, 0.29, null, body); add(Sp(0.035), '#ffe066', 0.1, 0.22, 0.29, null, body);
    update = (t, k) => { const a = k < 1.4 ? Math.sin(k * 9) * 0.08 * (1 - k / 1.4) : 0; body.position.z = a; body.position.y = k < 1.4 ? Math.abs(Math.sin(k * 18)) * 0.01 : 0; };
  } else if (id === 'horse') {   // 흔들말
    const rock = new THREE.Group(); root.add(rock);
    [-1, 1].forEach(s => add(new THREE.TorusGeometry(0.34, 0.02, 6, 24, Math.PI * 0.55), '#c08552', s * 0.13, 0.36, 0, [0, Math.PI / 2, Math.PI * 1.225], rock));
    add(B(0.18, 0.2, 0.42), '#f59f00', 0, 0.3, 0, null, rock); add(B(0.14, 0.24, 0.12), '#f59f00', 0, 0.48, 0.17, [0.35, 0, 0], rock);
    add(B(0.13, 0.12, 0.2), '#f59f00', 0, 0.58, 0.26, null, rock); add(B(0.04, 0.2, 0.2), '#7c4a1e', 0, 0.54, 0.12, [0.3, 0, 0], rock);
    add(Sp(0.02), '#212529', -0.065, 0.61, 0.32, null, rock); add(Sp(0.02), '#212529', 0.065, 0.61, 0.32, null, rock);
    add(B(0.2, 0.04, 0.16), '#e03131', 0, 0.42, -0.02, null, rock); add(Cy(0.012, 0.18), '#adb5bd', 0, 0.56, 0.14, [0, 0, Math.PI / 2], rock);
    update = (t, k) => { rock.rotation.x = k < 3 ? Math.sin(k * 5) * 0.25 * (1 - k / 3) : 0; };
  } else if (id === 'slide') {   // 미끄럼틀
    add(B(0.34, 0.5, 0.26), '#ffa8a8', 0, 0.25, -0.2); add(B(0.36, 0.04, 0.28), '#ff8787', 0, 0.52, -0.2);
    for (let i = 0; i < 3; i++) add(B(0.3, 0.03, 0.08), '#ffffff', 0, 0.12 + i * 0.13, -0.36);
    const sl = add(B(0.3, 0.03, 0.64), '#ffd43b', 0, 0.27, 0.15, [-0.68, 0, 0]);
    [-1, 1].forEach(s => add(B(0.03, 0.08, 0.64), '#ffc078', s * 0.16, 0.31, 0.15, [-0.68, 0, 0]));
    const ball = add(Sp(0.06), '#4dabf7', 0, 0.58, -0.12);
    update = (t, k) => { const u = Math.min(1, k / 1.1); if (k < 1.6) { ball.position.set(0, 0.58 - u * 0.48 + 0.04, -0.12 + u * 0.55); ball.rotation.x = u * 9; } else ball.position.set(0, 0.6, -0.2); sl.material.color.set(k < 1.1 ? '#ffe066' : '#ffd43b'); };
  } else if (id === 'kitchen') {   // 주방놀이
    add(B(0.6, 0.5, 0.3), '#ffd8a8', 0, 0.25, 0); add(B(0.62, 0.03, 0.32), '#ffffff', 0, 0.515, 0);
    add(B(0.6, 0.42, 0.02), '#ffc078', 0, 0.75, -0.15);
    [-0.15, 0.13].forEach(x => add(Cy(0.07, 0.01, 18), '#495057', x, 0.535, 0.02));
    const pot = add(Cy(0.07, 0.08, 16), '#ff6b6b', -0.15, 0.58, 0.02); add(Cy(0.075, 0.015, 16), '#e03131', -0.15, 0.625, 0.02);
    [-0.2, 0, 0.2].forEach(x => add(Sp(0.025), '#4dabf7', x, 0.4, 0.16));
    add(B(0.22, 0.18, 0.02), '#a5d8ff', 0.15, 0.28, 0.155);
    update = (t, k) => { pot.position.y = 0.58 + (k < 2 ? Math.abs(Math.sin(k * 14)) * 0.02 : 0); };
  } else if (id === 'tent') {   // 볼풀 텐트
    const cone = add(new THREE.ConeGeometry(0.36, 0.7, 6, 1, true), new THREE.MeshLambertMaterial({ color: '#74c0fc', side: THREE.DoubleSide }), 0, 0.35, 0);
    add(new THREE.ConeGeometry(0.08, 0.12, 6), '#ffd43b', 0, 0.74, 0);
    const balls = [];
    ['#ff6b6b', '#ffd43b', '#69db7c', '#f783ac', '#4dabf7', '#ffa94d', '#b197fc'].forEach((c, i) => { const a = i * 0.9, r = 0.22 + (i % 2) * 0.12; balls.push({ m: add(Sp(0.05), c, Math.cos(a) * r, 0.05, 0.25 + Math.sin(a) * 0.12), a, r }); });
    update = (t, k) => { cone.rotation.y = k < 1 ? Math.sin(k * 20) * 0.05 : 0; balls.forEach((b, i) => { b.m.position.y = 0.05 + (k < 1.8 ? Math.max(0, Math.sin((k - i * 0.08) * 6)) * 0.25 * (1 - k / 1.8) : 0); }); };
  } else if (id === 'dino') {   // 공룡 인형
    const d = new THREE.Group(); root.add(d);
    add(Sp(0.17), '#8ce99a', 0, 0.2, 0, null, d).scale.set(1, 1, 1.3); add(Sp(0.12), '#8ce99a', 0, 0.42, 0.14, null, d);
    add(Sp(0.09), '#8ce99a', 0, 0.38, 0.24, null, d).scale.set(1, 0.7, 1.1);
    add(new THREE.ConeGeometry(0.08, 0.32, 10), '#8ce99a', 0, 0.18, -0.3, [-Math.PI / 2 - 0.3, 0, 0], d);
    [-0.12, 0.12].forEach(x => add(Cy(0.05, 0.12), '#69db7c', x, 0.06, 0.03, null, d));
    [-0.05, 0.05].forEach(x => add(Sp(0.02), '#212529', x, 0.47, 0.24, null, d));
    for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.035, 0.08, 6), '#ffd43b', 0, 0.38 - i * 0.05, 0.05 - i * 0.1, [-0.4, 0, 0], d);
    update = (t, k) => { d.position.y = k < 1 ? Math.abs(Math.sin(k * Math.PI * 2)) * 0.12 : 0; d.rotation.y = k < 1 ? Math.sin(k * 12) * 0.2 : 0; };
  } else if (id === 'xylo') {   // 실로폰
    add(B(0.62, 0.05, 0.3), '#c08552', 0, 0.06, 0);
    const bars = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#748ffc', '#b197fc'].map((c, i) => add(B(0.07, 0.03, 0.26 - i * 0.02), c, -0.24 + i * 0.08, 0.1, 0));
    const stick = add(Cy(0.008, 0.26), '#868e96', 0.1, 0.18, 0.2, [0, 0.4, Math.PI / 2 - 0.2]); add(Sp(0.025), '#ff6b6b', -0.02, 0.2, 0.15, null, stick.parent);
    update = (t, k) => { bars.forEach((b, i) => { const on = k < 1.6 && Math.floor(k / 0.2) === i; b.position.y = on ? 0.085 : 0.1; }); };
  } else if (id === 'train') {   // 꼬마 기차 (작은 동그란 철길을 돈다)
    add(new THREE.TorusGeometry(0.28, 0.02, 6, 36), '#868e96', 0, 0.02, 0, [Math.PI / 2, 0, 0]);
    const tr = new THREE.Group(); root.add(tr);
    const car = (col, a, chimney) => { const g = new THREE.Group(); tr.add(g); add(B(0.1, 0.09, 0.14), col, 0, 0.08, 0, null, g); if (chimney) { add(Cy(0.02, 0.06), '#212529', 0, 0.15, 0.04, null, g); add(B(0.09, 0.05, 0.05), '#212529', 0, 0.15, -0.04, null, g); } [-1, 1].forEach(s => add(Cy(0.025, 0.02), '#212529', s * 0.055, 0.03, 0, [0, 0, Math.PI / 2], g)); g.userData.a = a; return g; };
    const cars = [car('#4dabf7', 0, true), car('#ffd43b', -0.55), car('#ff8787', -1.1)];
    let ang = 0, last = 0;
    update = (t, k) => { const dt = Math.min(0.05, t - last); last = t; if (k < 4) ang += dt * 2.2; cars.forEach(g => { const a = ang + g.userData.a; g.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28); g.rotation.y = -a; }); };
    update(0, 99);
  }
  else {   // 그 밖의 장난감: 둥근 받침 위에 그림 팻말 (늘 화면 쪽을 봄)
    const T = TOY_BY_ID[id];
    add(Cy(0.26, 0.04, 24), '#ffffff', 0, 0.02, 0);
    const tex = canvasT(256, 256, (c) => { c.font = '200px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(T ? T.emoji : '🎁', 128, 140); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); sp.scale.set(0.55, 0.55, 1); sp.position.y = 0.32; root.add(sp);
    update = (t, k) => { sp.position.y = 0.32 + (k < 1.2 ? Math.abs(Math.sin(k * Math.PI * 2.5)) * 0.15 * (1 - k / 1.2) : Math.sin(t * 2) * 0.01); sp.material.rotation = k < 1.2 ? Math.sin(k * 14) * 0.15 : 0; };
  }
  root.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
  return { root, update };
}
