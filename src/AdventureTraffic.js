// ═════════════════════════════════════════════════════════════════════════════
// 🚦 유나의 모험: 할머니 댁 가는 큰길의 신호등 · 횡단보도 · 지나가는 차 (버스 · 트럭 · 승용차)
//  - 신호등: 할머니 댁 가는 길(TRIP.route) 위 큰 교차로마다. 평소엔 초록불이고, 아빠 차가 다가갈 때 가끔(세 번에 한 번쯤)
//    노란불 → 빨간불이 되어 멈추는 걸 보여 주고, 차가 서면 곧 초록불로 바뀐다 (지루하지 않게)
//  - stopFor(x, z, h): 그 자리 · 방향으로 가는 차 앞의 빨간(노란)불 정지선까지 거리 → 아빠 차 · 지나가는 차가 멈춘다
//  - 지나가는 차: 큰길을 이어 붙인 줄(chain)마다 양쪽 차로(우측통행)로 다닌다. 앞차 · 아빠 차 · 신호를 보고 멈춤
// ═════════════════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { mergeStatic } from './advMerge.js';
import { COMPLEX, TRIP, segDist } from './AdventureOutdoor.js';
import { makeCar, FLEET_TYPES } from './AdventureExtras.js';

const RED_CHANCE = 0.35, YELLOW_SEC = 1.6, RED_WAIT = 2.5, RED_MAX = 12;   // 빨간불: 차가 선 뒤 2.5초면 초록 (길어도 12초)

// 큰길: 할머니 댁 가는 길의 7m 이상 길 + 단지 둘레 큰길(번영로)
const bigRoads = () => [...TRIP.roads.filter(r => r.w >= 7), ...COMPLEX.roads.filter(r => !r.tunnel && r.w >= 10)];
const key = (p) => Math.round(p[0] * 2) / 2 + ',' + Math.round(p[1] * 2) / 2;

// 버스: 앞 = +x, 길이 10.5m
function makeBus(color) {
  const root = new THREE.Group(), L = (c) => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; root.add(m); return m; };
  const body = L(color), white = L('#f8f9fa'), glass = L('#1f2a36'), dark = L('#202326'), wheelM = L('#343a40');
  add(new THREE.BoxGeometry(10.5, 2.55, 2.5), body, 0, 1.75, 0);                 // 몸통
  add(new THREE.BoxGeometry(10.52, 0.5, 2.52), white, 0, 2.85, 0);               // 지붕 쪽 흰 띠
  add(new THREE.BoxGeometry(8.6, 0.95, 2.54), glass, -0.6, 2.15, 0);             // 옆 창
  add(new THREE.BoxGeometry(0.06, 1.3, 2.2), glass, 5.26, 2.1, 0);               // 앞 유리
  add(new THREE.BoxGeometry(0.06, 0.32, 1.6), L('#111418'), 5.27, 2.92, 0);      // 행선지 판
  add(new THREE.BoxGeometry(0.06, 0.16, 0.9), L('#ffd43b'), 5.29, 2.92, 0);
  add(new THREE.BoxGeometry(0.9, 1.9, 0.05), glass, 4.3, 1.5, 1.27);             // 앞문
  add(new THREE.BoxGeometry(0.9, 1.9, 0.05), glass, 0.2, 1.5, 1.27);             // 가운데 문
  [-1, 1].forEach(k => add(new THREE.BoxGeometry(0.08, 0.16, 0.36), L('#fff3bf'), 5.26, 0.85, k * 0.9));   // 앞등
  [3.4, -3.3].forEach(x => [-1, 1].forEach(k => { const w = add(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 16), wheelM, x, 0.5, k * 1.12); w.rotation.x = Math.PI / 2; }));
  add(new THREE.BoxGeometry(10.4, 0.3, 2.3), dark, 0, 0.55, 0);
  return { root, length: 10.5 };
}

export function buildTraffic(parent, groundY) {
  const G = new THREE.Group(); parent.add(G);
  const R = bigRoads();

  // ── 교차로 찾기: 큰길 2개 이상이 만나고 갈래가 3개 이상, 할머니 댁 가는 길 위 (35m 안에 겹치면 하나만) ──
  const M = new Map();
  R.forEach((r, ri) => r.pts.forEach((p, i) => {
    const k = key(p); if (!M.has(k)) M.set(k, { p, roads: new Set(), arms: [], big: false });
    const n = M.get(k); n.roads.add(ri); if (r.w >= 10) n.big = true;
    [i - 1, i + 1].forEach(j => { if (j >= 0 && j < r.pts.length) n.arms.push({ q: r.pts[j], w: r.w }); });
  }));
  const routeD = (x, z) => { let d = Infinity; for (let i = 0; i + 1 < TRIP.route.length; i++) d = Math.min(d, segDist(x, z, TRIP.route[i], TRIP.route[i + 1])); return d; };
  const signals = [];
  [...M.values()].filter(n => n.roads.size >= 2 && n.arms.length >= 3 && n.big && routeD(n.p[0], n.p[1]) < 15).forEach(n => {
    if (signals.some(s => Math.hypot(s.x - n.p[0], s.z - n.p[1]) < 35)) return;
    const maxW = Math.max(...n.arms.map(a => a.w));
    const arms = n.arms.map(a => { const dx = a.q[0] - n.p[0], dz = a.q[1] - n.p[1], l = Math.hypot(dx, dz) || 1; return { dx: dx / l, dz: dz / l, w: a.w }; });
    signals.push({ x: n.p[0], z: n.p[1], sd: maxW / 2 + 4.5, arms, light: 'green', decided: false, t0: 0, stopT: 0 });
  });

  // ── 신호등 · 횡단보도 그리기 ──
  const stripes = [], stopL = [];
  const quad = (arr, a, b, c, d) => arr.push(a[0], 0, a[1], b[0], 0, b[1], c[0], 0, c[1], a[0], 0, a[1], c[0], 0, c[1], d[0], 0, d[1]);
  const poleM = new THREE.MeshLambertMaterial({ color: '#495057' }), headM = new THREE.MeshLambertMaterial({ color: '#212529' });
  signals.forEach(s => {
    const lamps = { red: new THREE.MeshBasicMaterial({ color: '#4a1414' }), yellow: new THREE.MeshBasicMaterial({ color: '#4a3d10' }), green: new THREE.MeshBasicMaterial({ color: '#0f3a1f' }) };
    s.lamps = lamps;
    s.arms.forEach(a => {
      const px = -a.dz, pz = a.dx;   // 길을 가로지르는 방향
      // 횡단보도 (정지선 바로 안쪽, 길 폭만큼 흰 줄무늬)
      const c0 = s.sd - 2.2, half = a.w / 2;
      for (let o = -half + 0.4; o < half - 0.2; o += 1.0) {
        const ax = s.x + a.dx * c0 + px * o, az = s.z + a.dz * c0 + pz * o, L2 = 1.5, W2 = 0.25;
        quad(stripes, [ax - a.dx * L2 + px * W2, az - a.dz * L2 + pz * W2], [ax + a.dx * L2 + px * W2, az + a.dz * L2 + pz * W2], [ax + a.dx * L2 - px * W2, az + a.dz * L2 - pz * W2], [ax - a.dx * L2 - px * W2, az - a.dz * L2 - pz * W2]);
      }
      // 들어오는 차(교차로 쪽으로 오는 차)의 오른쪽 방향
      const rx = a.dz, rz = -a.dx;
      // 정지선: 들어오는 차로에만
      { const sx = s.x + a.dx * s.sd, sz = s.z + a.dz * s.sd;
        const A = [sx, sz], B = [sx + rx * half, sz + rz * half];
        quad(stopL, [A[0] - a.dx * 0.2, A[1] - a.dz * 0.2], [B[0] - a.dx * 0.2, B[1] - a.dz * 0.2], [B[0] + a.dx * 0.2, B[1] + a.dz * 0.2], [A[0] + a.dx * 0.2, A[1] + a.dz * 0.2]); }
      // 기둥: 들어오는 차 오른쪽 길가 (정지선 근처), 팔이 길 위로 나와 가로 신호등이 차를 본다
      const bx = s.x + a.dx * (s.sd + 0.5) + rx * (half + 1.2), bz = s.z + a.dz * (s.sd + 0.5) + rz * (half + 1.2);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6, 8), poleM); pole.position.set(bx, groundY + 3, bz); pole.castShadow = true; G.add(pole);
      const armLen = half * 0.8 + 1.2, ang = Math.atan2(-rz, rx);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(armLen, 0.12, 0.12), poleM); arm.position.set(bx - rx * armLen / 2, groundY + 5.8, bz - rz * armLen / 2); arm.rotation.y = ang; G.add(arm);
      const hx = bx - rx * (armLen - 0.6), hz = bz - rz * (armLen - 0.6);
      const head = new THREE.Group(); head.position.set(hx, groundY + 5.45, hz); head.rotation.y = ang; G.add(head);
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.42, 0.32), headM); head.add(box);
      // 가로 3구: 운전하는 사람 왼쪽부터 빨강 · 노랑 · 초록 (차가 오는 쪽 = 갈래 방향으로 얼굴)
      const face = Math.atan2(a.dx, a.dz);
      [['red', -0.4], ['yellow', 0], ['green', 0.4]].forEach(([c, o]) => {
        const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.15, 16), lamps[c]);
        lamp.position.set(hx + rx * o + a.dx * 0.17, groundY + 5.45, hz + rz * o + a.dz * 0.17); lamp.rotation.y = face; lamp.userData.keep = true; G.add(lamp);
      });
    });
  });
  const flat = (arr, color, dy) => { if (!arr.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.position.y = groundY + dy; m.receiveShadow = true; G.add(m); };
  flat(stripes, '#f8f9fa', 0.011); flat(stopL, '#f8f9fa', 0.012);
  mergeStatic(G);   // 신호등 기둥 · 팔 · 상자는 한 덩어리로 (불빛은 색이 바뀌니 그대로, 지나가는 차는 아래에서 따로 넣음)

  const ON = { red: '#ff3b30', yellow: '#ffd43b', green: '#2ee66b' }, OFF = { red: '#4a1414', yellow: '#4a3d10', green: '#0f3a1f' };
  const setLight = (s, l) => { s.light = l; ['red', 'yellow', 'green'].forEach(c => s.lamps[c].color.set(c === l ? ON[c] : OFF[c])); };
  signals.forEach(s => setLight(s, 'green'));
  let greensInRow = 0;
  // player: 아빠 차 {x, z, h, v} (운전 중일 때만)
  const updateSignals = (t, player) => signals.forEach(s => {
    if (player) {
      const fx = Math.cos(player.h), fz = -Math.sin(player.h), vx = s.x - player.x, vz = s.z - player.z;
      const along = vx * fx + vz * fz, lat = Math.abs(vx * fz - vz * fx), incoming = s.arms.some(a => a.dx * fx + a.dz * fz < -0.7);
      // 다가오는 아빠 차: 정지선 40~60m 앞에서 한 번 정함 (세 번 연속 초록이면 이번엔 꼭 빨강)
      if (!s.decided && incoming && lat < 9 && along - s.sd > 35 && along - s.sd < 60) {
        s.decided = true;
        if (Math.random() < RED_CHANCE || greensInRow >= 2) { greensInRow = 0; setLight(s, 'yellow'); s.t0 = t; s.stopT = 0; } else greensInRow++;
      }
      if (s.decided && Math.hypot(vx, vz) > 90 && s.light === 'green') s.decided = false;
    }
    if (s.light === 'yellow' && t - s.t0 > YELLOW_SEC) { setLight(s, 'red'); s.t0 = t; s.stopT = 0; }
    else if (s.light === 'red') {
      const waiting = player && player.v < 0.3 && Math.hypot(s.x - player.x, s.z - player.z) < s.sd + 14;
      if (waiting) { if (!s.stopT) s.stopT = t; } else s.stopT = 0;
      if ((s.stopT && t - s.stopT > RED_WAIT) || t - s.t0 > RED_MAX) setLight(s, 'green');
    }
  });

  // 그 자리 · 방향(h: 앞 = (cos h, -sin h))으로 가는 차 앞의 빨간(노란)불 정지선까지 거리
  const stopFor = (x, z, h, v = 0) => {
    const fx = Math.cos(h), fz = -Math.sin(h);
    let best = null;
    for (const s of signals) {
      if (s.light === 'green') continue;
      const vx = s.x - x, vz = s.z - z, along = vx * fx + vz * fz; if (along < 0 || along > 60) continue;
      if (Math.abs(vx * fz - vz * fx) > 9) continue;
      // 들어오는 갈래: 차가 오는 쪽 (갈래 방향이 차 진행과 반대)
      if (!s.arms.some(a => a.dx * fx + a.dz * fz < -0.7)) continue;
      const d = along - s.sd;
      if (d < -0.3) continue;   // 이미 정지선을 넘음 → 그냥 지나감
      if (s.light === 'yellow' && d < v * v / 10) continue;   // 노란불인데 멈추기엔 너무 가까움
      if (!best || d < best.d) best = { d, light: s.light, s };
    }
    return best;
  };

  // ── 지나가는 차: 큰길을 이어 붙여 긴 줄로 ──
  const chains = R.map(r => ({ pts: r.pts.map(p => [p[0], p[1], r.w]) }));
  for (let merged = true; merged;) {
    merged = false;
    for (let i = 0; i < chains.length && !merged; i++) for (let j = 0; j < chains.length && !merged; j++) {
      if (i === j) continue;
      const A = chains[i].pts, B = chains[j].pts;
      const tryJoin = (a, b) => {   // a 끝 = b 시작, 꺾임이 작으면 잇는다
        if (key(a[a.length - 1]) !== key(b[0]) || a.length < 2 || b.length < 2) return null;
        const d1 = Math.atan2(a[a.length - 1][1] - a[a.length - 2][1], a[a.length - 1][0] - a[a.length - 2][0]), d2 = Math.atan2(b[1][1] - b[0][1], b[1][0] - b[0][0]);
        let dd = Math.abs(d1 - d2); if (dd > Math.PI) dd = Math.PI * 2 - dd;
        return dd < 0.6 ? [...a, ...b.slice(1)] : null;
      };
      const j1 = tryJoin(A, B) || tryJoin(A, [...B].reverse()) || tryJoin([...A].reverse(), B);
      if (j1) { chains[i].pts = j1; chains.splice(j, 1); merged = true; }
    }
  }
  // 차로 (우측통행: 가는 방향 오른쪽으로 길 폭의 1/4)
  const lanes = [];
  chains.forEach(c => {
    [c.pts, [...c.pts].reverse()].forEach(pts => {
      const L = pts.map((p, i) => {
        let ox = 0, oz = 0, n = 0;
        [[pts[i - 1], p], [p, pts[i + 1]]].forEach(([a, b]) => { if (!a || !b) return; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 0.01) return; ox += -dz / l * p[2] / 4; oz += dx / l * p[2] / 4; n++; });
        return n ? [p[0] + ox / n, p[1] + oz / n] : [p[0], p[1]];
      });
      const cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
      if (cum[cum.length - 1] > 90) lanes.push({ pts: L, cum, len: cum[cum.length - 1], cars: [] });
    });
  });
  const COLS = ['#f1f3f5', '#212529', '#868e96', '#ced4da', '#1c3d6e', '#f8f9fa', '#7b2d26', '#495057', '#e03131', '#1971c2'];
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cars = [];
  const totalLen = lanes.reduce((a, l) => a + l.len, 0), MAXC = 24;
  lanes.forEach(lane => {
    const n = Math.max(1, Math.round(lane.len / totalLen * MAXC));
    for (let k = 0; k < n; k++) {
      const r = rnd(), kind = r < 0.16 ? 'bus' : r < 0.32 ? 'truck' : 'car';
      const m = kind === 'bus' ? makeBus(rnd() < 0.5 ? '#2b8a3e' : '#1971c2') : makeCar(kind === 'truck' ? 'truck' : FLEET_TYPES.filter(t => t !== 'truck')[Math.floor(rnd() * 15)], COLS[Math.floor(rnd() * COLS.length)]);
      const len = kind === 'bus' ? 10.5 : m.length || 4.7;
      const c = { lane, s: (k + rnd() * 0.6) / n * lane.len, v: 0, vmax: kind === 'bus' ? 10 : kind === 'truck' ? 11 : 12 + rnd() * 2, len, root: m.root, seg: 0 };
      mergeStatic(m.root); m.root.visible = false; G.add(m.root); lane.cars.push(c); cars.push(c);   // 지나가는 차도 한 대를 몇 덩어리로
    }
  });

  const posAt = (c) => {
    const { pts, cum } = c.lane;
    while (c.seg < cum.length - 2 && cum[c.seg + 1] < c.s) c.seg++;
    while (c.seg > 0 && cum[c.seg] > c.s) c.seg--;
    const a = pts[c.seg], b = pts[c.seg + 1], l = cum[c.seg + 1] - cum[c.seg] || 1, k = (c.s - cum[c.seg]) / l;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(-(b[1] - a[1]), b[0] - a[0])];
  };
  // player: 아빠 차 {x, z, h, v} (운전 중이 아니면 null), view: 보이는 범위 가운데 {x, z}
  const update = (dt, t, player, view) => {
    updateSignals(t, player);
    cars.forEach(c => {
      const [x, z, h] = posAt(c), fx = Math.cos(h), fz = -Math.sin(h);
      let want = c.vmax;
      // 앞차
      c.lane.cars.forEach(o => { if (o === c) return; const gap = o.s - c.s - (o.len + c.len) / 2; if (gap > -1 && gap < 30) want = Math.min(want, Math.max(0, (gap - 3) * 1.1)); });
      // 아빠 차가 앞 차로에 있으면
      if (player) { const vx = player.x - x, vz = player.z - z, al = vx * fx + vz * fz, lat = Math.abs(vx * fz - vz * fx); if (al > 0 && al < 30 && lat < 2) want = Math.min(want, Math.max(0, (al - c.len / 2 - 6) * 1.1)); }
      // 신호
      const st = stopFor(x + fx * c.len / 2, z + fz * c.len / 2, h, c.v); if (st) want = Math.min(want, Math.sqrt(Math.max(0, 2 * 4 * (st.d - 0.8))));
      c.v += Math.max(-7 * dt, Math.min(2.2 * dt, want - c.v));
      c.s += c.v * dt;
      if (c.s > c.lane.len - 2) { c.s = 2; c.seg = 0; c.v = c.vmax * 0.6; }   // 줄 끝에 가면 처음으로
      const [nx, nz, nh] = posAt(c);
      const show = !view || Math.hypot(nx - view.x, nz - view.z) < 280;
      c.root.visible = show;
      if (show) { c.root.position.set(nx, groundY, nz); c.root.rotation.y = nh; }
    });
  };
  return { group: G, signals, stopFor, update, cars };
}
