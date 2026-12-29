// 보관함 가구 자동 배치: 가구마다 어울리는 방(침실·놀이방·부엌·거실)의 벽에 붙이거나 가운데에 놓는다.
// 문 앞과 가구 앞은 비우고, 유나가 갈 수 없는 곳이 생기는 자리는 쓰지 않는다. 자리가 없으면 false (보관함에 그대로 남는다)
const SLEEP = ['bedSingle', 'bedCar', 'bedHouse', 'bedBunk', 'bedPrincess'];
const BED_ROOM = [...SLEEP, 'wardrobe', 'drawers', 'vanity', 'styler', 'sideTable'];
const COOK = ['fridge', 'sink', 'dishwasher', 'oven', 'dining', 'washer', 'dryer', 'microwave', 'toaster', 'cake'];
const PLAY = ['desk', 'shelf', 'toyBox', 'chairRabbit', 'chairSchool', 'stool', 'rugRect', 'hedgeHouse', 'terrarium'];
const TV = ['tvStand', 'bigTv'], SOFA = ['sofaCream', 'sofaBear', 'massage'];
const ON = { tv: ['tvStand', 'drawers'], computer: ['desk'], microwave: ['dishwasher', 'oven', 'sideTable'], toaster: ['dining', 'dishwasher'], cake: ['dining', 'tableRound'], lampTable: ['sideTable', 'vanity', 'desk'], lampRabbit: ['sideTable', 'drawers'], clockAlarm: ['sideTable', 'desk'], globe: ['desk', 'drawers'] };
const WALL_Y = { ac: 'top', garland: 'top', wallHeight: 'floor' };

// 큰 것부터: 러그 → 벽에 붙는 큰 가구 → 가운데 놓는 것 → 위에 올리는 소품 → 벽걸이
const FIRST = [...SLEEP, ...SOFA, 'wardrobe', 'fridge', 'sink', 'dining', 'tvStand', 'desk'];
export const autoOrder = (ids, by) => {
  const k = (id) => { const it = by[id], n = FIRST.indexOf(id); return it.kind === 'rug' ? 100 : it.kind === 'floor' ? (n >= 0 ? n : it.mid ? 60 : 40) : it.kind === 'wall' ? 80 : ON[id] ? 70 : 90; };
  return [...ids].sort((a, b) => k(a) - k(b));
};

export function autoSpot(P, { g, fits, flood, floorMap, box, inside, overlap, surfOf, busy }) {
  const h = g.home, H = g.H, id = P.id, it = P.it, TH = 0.1;
  // ── 방 나누기: 0 = 거실, 1.. = 문 달린 방 ──
  const rooms = (h.rooms || []).map((q, i) => ({ i: i + 1, r: q.r, out: !!q.out, area: (q.r[2] - q.r[0]) * (q.r[3] - q.r[1]) }));
  const at = (x, z) => { const q = rooms.find(o => x > o.r[0] && x < o.r[2] && z > o.r[1] && z < o.r[3]); return q ? q.i : 0; };
  const bath = H.toilet ? at(H.toilet.x, H.toilet.z) : -1;
  const kp = h.kitchen ? ({ b: [h.kitchen[1], -h.d / 2 + 0.7], f: [h.kitchen[1], h.d / 2 - 0.7], l: [-h.w / 2 + 0.7, h.kitchen[1]], r: [h.w / 2 - 0.7, h.kitchen[1]] })[h.kitchen[0]] : [0, 0], cook = at(kp[0], kp[1]);
  const inn = rooms.filter(q => !q.out && q.i !== bath && q.i !== cook).sort((a, b) => b.area - a.area).map(q => q.i);
  const bed = inn[0] ?? 0, play = inn[1] ?? 0, has = (r, ids) => g.items.some(o => o !== P && ids.includes(o.id) && at(o.x, o.z) === r);
  const want = SLEEP.includes(id) ? [...inn.filter(r => !has(r, SLEEP)), ...inn, 0] : BED_ROOM.includes(id) ? [...inn.filter(r => has(r, SLEEP)), bed, ...inn, 0]
    : COOK.includes(id) ? [cook, 0] : PLAY.includes(id) || it.cat === 'toy' ? [play, 0, ...inn.slice(1), bed] : it.kind === 'wall' ? [0, ...inn] : [0, cook, play, ...inn];
  const rank = (r) => { if (r === bath) return 99; const q = rooms.find(o => o.i === r); if (q && q.out) return id === 'sunflower' ? 1 : 99; const n = want.indexOf(r); return n < 0 ? 6 : Math.min(n, 5); };
  const near = (x, z) => (COOK.includes(id) ? Math.min(6, Math.hypot(x - kp[0], z - kp[1])) * 0.7 : 0);

  // ── 위에 올리는 소품 ──
  if (it.kind === 'top') {
    const pref = ON[id] || [], tops = g.items.filter(o => o !== P && o.it.surf && !SLEEP.includes(o.id) && !SOFA.includes(o.id) && surfOf(o) < 1.15 && o.w > P.w * 0.85)
      .map(T => ({ T, q: (pref.includes(T.id) ? pref.indexOf(T.id) - 10 : 0) + rank(at(T.x, T.z)) + g.items.filter(c => c.on === T.uid).length * 2 })).sort((a, b) => a.q - b.q);
    for (const { T } of tops) for (const u of [0, -0.3, 0.3, -0.6, 0.6]) {
      P.on = T.uid; P.r = T.r; P.y = surfOf(T); const s = u * Math.max(0, T.w - P.w * 0.8) / 1.2; P.x = T.x + Math.cos(T.r) * s; P.z = T.z - Math.sin(T.r) * s; if (fits(P)) return true;
    }
    P.on = null; P.y = 0; if (it.cat !== 'toy' && id !== 'pillows') return false;   // 인형·장난감은 바닥에 놓아도 된다
  }

  // ── 벽걸이 ──
  if (it.kind === 'wall') {
    const list = [], y = WALL_Y[id] === 'top' ? h.h - P.h / 2 - 0.12 : WALL_Y[id] === 'floor' ? P.h / 2 + 0.14 : 1.5, sofa = TV.includes(id) && g.items.find(o => SOFA.includes(o.id));
    ['b', 'l', 'f', 'r'].forEach((s, si) => {
      const v = s === 'l' || s === 'r', L = v ? h.d : h.w, k = s === 'f' || s === 'r' ? 1 : -1;
      for (let c = -L / 2 + P.w / 2 + 0.12; c <= L / 2 - P.w / 2 - 0.12; c += 0.15) {
        const x = v ? k * (h.w / 2 - 0.2) : c, z = v ? c : k * (h.d / 2 - 0.2), e = P.w / 2 - 0.02, rk = Math.max(...[-e, 0, e].map(o => rank(at(v ? x : c + o, v ? c + o : z)))); if (rk > 50) continue;
        if (g.items.some(o => o.it.kind === 'floor' && o.h > y - P.h / 2 && Math.abs((v ? o.x : o.z) - (v ? x : z)) < (Math.abs(Math.sin(o.r)) > 0.5 === v ? o.d : o.w) / 2 + 0.25 && Math.abs((v ? o.z : o.x) - c) < (o.w + P.w) / 2)) continue;   // 키 큰 가구 뒤에 가려진다
        const mates = g.items.filter(o => o !== P && o.it.kind === 'wall' && o.side === s).map(o => Math.abs((v ? o.z : o.x) - c) - (o.w + P.w) / 2), gap = Math.min(1.2, ...mates);
        list.push({ s, c, q: rk * 2 - gap * 2 + si * 0.2 + (sofa ? (Math.sin(sofa.r) * (x - sofa.x) + Math.cos(sofa.r) * (z - sofa.z) > 0.8 ? -6 : 0) + Math.abs(Math.cos(sofa.r) * (x - sofa.x) - Math.sin(sofa.r) * (z - sofa.z)) : 0) });
      }
    });
    list.sort((a, b) => a.q - b.q);
    for (const p of list) for (const dy of [0, 0.15, -0.15, 0.3, -0.3]) { P.side = p.s; P.x = P.z = p.c; P.y = y + dy; if (fits(P)) return true; }
    return false;
  }

  // ── 바닥에 놓는 것 ──
  const cs = [], push = (x, z, r, q) => { const rk = rank(at(x, z)); if (rk < 50) cs.push({ x, z, r, q: q + rk * 2.5 + near(x, z) }); };
  const middle = () => {   // 방 가운데: 둘레가 넓게 빈 곳
    const bl = [...H.solids, ...g.items.filter(o => o !== P && !o.on && (it.kind === 'rug' ? true : o.it.kind !== 'rug') && o.it.kind !== 'wall').map(box)], R = Math.max(P.w, P.d) / 2;
    const gapAt = (x, z) => { let m = Math.min(h.w / 2 - Math.abs(x), h.d / 2 - Math.abs(z)); bl.forEach(b => { const s = Math.abs(Math.sin(b.r || 0)) > 0.5, a = s ? b.hd : b.hw, c = s ? b.hw : b.hd; m = Math.min(m, Math.hypot(Math.max(0, Math.abs(x - b.x) - a), Math.max(0, Math.abs(z - b.z) - c))); }); return m - R; };
    const kin = it.cat === 'toy' ? g.items.filter(o => o !== P && o.it.cat === 'toy' && !o.on) : [];
    for (let x = -h.w / 2 + 0.4; x < h.w / 2 - 0.3; x += 0.25) for (let z = -h.d / 2 + 0.4; z < h.d / 2 - 0.3; z += 0.25) { const m = gapAt(x, z); if (m > -0.25) push(x, z, 0, -Math.min(m, 0.9) * 4 + (kin.length ? Math.min(3, Math.min(...kin.map(o => Math.hypot(o.x - x, o.z - z)))) * 0.4 : 0)); }
  };
  const walls = () => {   // 벽 따라: 등을 벽에 붙이고 방 안쪽을 본다
    const E = 0.03, seg = (r, t, only = 'blrf') => [['b', r[0], r[2], r[1] + t], ['l', r[1], r[3], r[0] + t], ['r', r[1], r[3], r[2] - t], ['f', r[0], r[2], r[3] - t]].filter(e => only.includes(e[0])).forEach(([s, a, b, line]) => {
      const F = { b: 0, l: Math.PI / 2, r: -Math.PI / 2, f: Math.PI }[s], v = s === 'l' || s === 'r', k = s === 'b' || s === 'l' ? 1 : -1, p = line + k * (P.d / 2 + E), tall = P.h > 0.95;
      const outer = Math.abs(line) > (v ? h.w : h.d) / 2 - 0.15, lo = a + P.w / 2 + 0.08, hi = b - P.w / 2 - 0.08; if (hi < lo) return;
      const n = Math.max(1, Math.ceil((hi - lo) / 0.14)); for (let i = 0; i <= n; i++) {
        const c = lo + (hi - lo) * i / n, x = v ? p : c, z = v ? c : p; let q = Math.min(1.5, c - lo, hi - c) * 0.6 + (s === 'f' || s === 'r' ? 0.5 : 0);   // 구석부터, 뒤쪽·왼쪽 벽 먼저
        if (outer && H.blocks[s].some(w => c - P.w / 2 < w[1] && c + P.w / 2 > w[0] && P.h > w[2] + 0.1)) q += tall ? 5 : 1.5;   // 창·붙박이를 가리지 않게
        if (SOFA.includes(id) || TV.includes(id)) {
          q += Math.min(1.5, Math.abs(c - (a + b) / 2)) * 0.8 - Math.min(1.5, c - lo, hi - c) * 0.6; const o = g.items.find(m => m !== P && (SOFA.includes(id) ? TV : SOFA).includes(m.id));   // 소파와 텔레비전은 마주 본다
          if (o && o.it.kind === 'floor') { const dx = x - o.x, dz = z - o.z, front = Math.sin(o.r) * dx + Math.cos(o.r) * dz, side = Math.abs(Math.cos(o.r) * dx - Math.sin(o.r) * dz); q += front > 1 && Math.cos(F - o.r) < -0.5 ? Math.min(4, side) - 4 : 2; }
        }
        push(x, z, F, q);
      }
    });
    seg([-h.w / 2, -h.d / 2, h.w / 2, h.d / 2], 0); rooms.forEach(q => seg(q.r, TH));
    rooms.forEach(q => { const [x0, z0, x1, z1] = q.r;   // 거실 쪽에서 본 방 벽
      seg([x0, z1, x1, h.d / 2], TH, 'b'); seg([x0, -h.d / 2, x1, z0], TH, 'f'); seg([x1, z0, h.w / 2, z1], TH, 'l'); seg([-h.w / 2, z0, x0, z1], TH, 'r'); });
  };
  if (it.kind === 'rug' || (it.mid && id !== 'robot')) middle(); else walls();

  const people = busy(), fronts = g.items.filter(o => o !== P && o.it.kind === 'floor' && !o.it.mid && o.id !== 'robot'), ahead = (o, k) => ({ x: o.x + Math.sin(o.r) * (o.d / 2 + k), z: o.z + Math.cos(o.r) * (o.d / 2 + k) });
  const others = () => { const i = g.items.indexOf(P); g.items.splice(i, 1); const f = flood(), m = floorMap(), n = m.free.reduce((a, b) => a + b, 0) - (f ? f.q.length : 0), size = (h.w / m.nx) * (h.d / m.nz); g.items.splice(i, 0, P); return { n, size }; };
  const base = it.kind === 'rug' ? null : others();
  const good = () => {
    if (!fits(P)) return false; const b = box(P);
    if (it.kind === 'rug') return !g.items.some(o => o !== P && !o.on && o.it.kind !== 'wall' && overlap(b, box(o)));
    if (people.some(p => inside(b, p.x, p.z, -0.18))) return false;
    if (fronts.some(o => { const p = ahead(o, 0.3); return inside(b, p.x, p.z, -0.16); })) return false;   // 다른 가구 앞을 막지 않는다
    if (H.toilet) { const p = ahead(H.toilet, 0.3); if (inside(b, p.x, p.z, -0.2)) return false; }
    const f = flood(); if (!f) return false; const m = floorMap();
    if ((m.free.reduce((a, c) => a + c, 0) - f.q.length - base.n) * base.size > 0.5) return false;   // 못 가는 곳이 생긴다
    if (!it.mid) { const p = ahead(P, 0.32); if (!f.q.some(k => { const q = f.pt(k); return Math.hypot(q.x - p.x, q.z - p.z) < 0.2; })) return false; }
    return true;
  };
  const run = () => { cs.sort((a, b) => a.q - b.q); let n = 0; for (const c of cs) { P.x = c.x; P.z = c.z; P.r = c.r; if (!fits(P)) continue; if (good()) return true; if (++n > 60) break; } return false; };
  if (run()) return true;
  if (['chairRabbit', 'chairSchool', 'stool', 'beanbag'].includes(id)) { cs.length = 0; middle(); return run(); } if (it.kind === 'floor' && it.mid) { cs.length = 0; walls(); return run(); }
  return false;
}
