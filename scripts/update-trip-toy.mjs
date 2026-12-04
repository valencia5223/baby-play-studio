// 🚗 유나의 모험: 장난감도서관(군포시가족센터, 번영로200번길 72 · OSM 이름 '군포시육아종합지원센터 영어도서관')까지 가는 길 받기 → src/adventureTripToy.json
//  - update-trip.mjs(할머니 댁 길)와 같은 방식 · 같은 게임 좌표. 단지 파일 · 할머니 댁 길 파일에 이미 있는 길 · 건물은 뺀다
//  - 실행: node scripts/update-trip-toy.mjs  (받아 둔 Overpass 결과가 있으면: node scripts/update-trip-toy.mjs 파일.json)
//    지도 자료 © OpenStreetMap contributors, ODbL
import fs from 'fs';

const CENTER = [126.9265, 37.3437];   // update-complex.mjs 와 같아야 함
const HB = { x0: -1.72, x1: 10.12, z0: -27.04, z1: 6.96 };
const HOME_BLD = '420동', DEST = '군포시가족센터', DEST_WAY = 1357212561;
const START = [94, 60];                // 게임 좌표: 정문 밖 동쪽 길 (adventureComplex 의 길)
const BBOX = '37.332,126.917,37.3565,126.9405';
const CORRIDOR = 70;                   // 길 양옆 몇 m 까지 건물 · 옆길을 둘지
const OUT = new URL('../src/adventureTripToy.json', import.meta.url);
const TR1 = JSON.parse(fs.readFileSync(new URL('../src/adventureTrip.json', import.meta.url), 'utf8'));
const CX = JSON.parse(fs.readFileSync(new URL('../src/adventureComplex.json', import.meta.url), 'utf8'));

const q = `[out:json][timeout:90];
(
  way(${BBOX})[highway~"^(primary|secondary|tertiary|unclassified|residential|service|living_street|primary_link|secondary_link|tertiary_link)$"];
  way(${BBOX})[building];
  way(${BBOX})[landuse=residential][name];
);
out tags geom;`;
const EPS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
let data = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : null;
for (let round = 0; round < 3 && !data; round++) for (const ep of EPS) {
  try {
    const r = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'baby-play-studio-map-builder' }, signal: AbortSignal.timeout(100000) });
    const t = await r.text();
    if (r.ok && t.startsWith('{')) { data = JSON.parse(t); break; }
    console.log(ep, r.status);
  } catch (e) { console.log(ep, e.message); }
}
if (!data) throw new Error('Overpass 에서 받지 못했어요. 잠시 뒤 다시 실행해 주세요');

// ── 좌표 바꾸기 (update-complex.mjs 와 같은 방식) ──
const KX = 111320 * Math.cos(CENTER[1] * Math.PI / 180), KY = 110950;
const toM = (p) => [(p.lon - CENTER[0]) * KX, (CENTER[1] - p.lat) * KY];
const ring = (e) => { const p = e.geometry.map(toM); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop(); return p; };
const els = data.elements.filter(e => e.geometry);
const home = els.find(e => e.tags?.name === HOME_BLD && e.tags.building);
if (!home) throw new Error('우리 동을 못 찾았어요');
const hp = ring(home);
let best = 0, u = [0, 1];
for (let i = 0; i < hp.length; i++) { const a = hp[i], b = hp[(i + 1) % hp.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; } }
if (u[0] > 0) u = [-u[0], -u[1]];
const v = [u[1], -u[0]];
const hc = hp.reduce((s, p) => [s[0] + p[0] / hp.length, s[1] + p[1] / hp.length], [0, 0]);
const gc = [(HB.x0 + HB.x1) / 2, (HB.z0 + HB.z1) / 2];
const toG = ([x, z]) => { const d = [x - hc[0], z - hc[1]]; return [+(gc[0] + d[0] * v[0] + d[1] * v[1]).toFixed(2), +(gc[1] + d[0] * u[0] + d[1] * u[1]).toFixed(2)]; };
const G = (p) => toG(toM(p));

const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > pt[1]) !== (zj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - zi) / (zj - zi) + xi) c = !c; } return c; };
const cen = (p) => p.reduce((s, q2) => [s[0] + q2[0] / p.length, s[1] + q2[1] / p.length], [0, 0]);
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz; let t = l ? ((x - a[0]) * dx + (z - a[1]) * dz) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const lineDist = (x, z, pts) => { let d = Infinity; for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, segDist(x, z, pts[i], pts[i + 1])); return d; };

const dBld = els.find(e => e.type === 'way' && e.id === DEST_WAY);
if (!dBld) throw new Error('가족센터 건물을 못 찾았어요');
const bldPts = ring(dBld).map(toG), bldC = cen(bldPts);
// 가족센터 터: 건물 둘레 18m (건물 앞 찻길 끝까지 닿게)
const bx = bldPts.map(p => p[0]), bz = bldPts.map(p => p[1]), PAD = 18;
const destB = [[Math.min(...bx) - PAD, Math.min(...bz) - PAD], [Math.max(...bx) + PAD, Math.min(...bz) - PAD], [Math.max(...bx) + PAD, Math.max(...bz) + PAD], [Math.min(...bx) - PAD, Math.max(...bz) + PAD]].map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]);

// ── 찻길 그래프 (OSM 점을 그대로 이음) → 정문 밖 길에서 382동 앞까지 가장 짧은 길 ──
const WIDTH = { primary: 14, secondary: 12, tertiary: 10, unclassified: 7, residential: 7, living_street: 5, service: 5, primary_link: 7, secondary_link: 7, tertiary_link: 7 };
// 단지 남쪽으로 나가는 번영로는 지하차도(단지 파일의 tunnel 길)로만 이어져서 지하차도 · 고가도 길찾기에 넣는다 (게임은 땅 위에 그림)
const roadsAll = els.filter(e => e.tags?.highway && WIDTH[e.tags.highway] && e.tags.area !== 'yes');
const key = (p) => p.lat.toFixed(7) + ',' + p.lon.toFixed(7);
const pos = new Map(), adj = new Map();
const addE = (a, b, d, r) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push([b, d, r]); };
roadsAll.forEach(r => {
  const g = r.geometry, pen = r.tags.highway === 'service' ? 1.6 : 1;   // 단지 안 길로 질러가지 않게
  for (let i = 0; i + 1 < g.length; i++) {
    const a = key(g[i]), b = key(g[i + 1]); pos.set(a, G(g[i])); pos.set(b, G(g[i + 1]));
    const d = Math.hypot(pos.get(b)[0] - pos.get(a)[0], pos.get(b)[1] - pos.get(a)[1]) * pen;
    addE(a, b, d, r); addE(b, a, d, r);
  }
});
const nearKey = (x, z, ok = () => true) => { let bk = null, bd = Infinity; pos.forEach((p, k) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && ok(k)) { bd = d; bk = k; } }); return bk; };
const sKey = nearKey(START[0], START[1]);
// 가족센터 앞: 건물에 가장 가까운 찻길 점 (큰길(primary)은 빼고)
const bigKeys = new Set(); roadsAll.forEach(r => { if (/^primary/.test(r.tags.highway)) r.geometry.forEach(p => bigKeys.add(key(p))); });
const tKey = nearKey(bldC[0], bldC[1], k => !bigKeys.has(k));
const dist = new Map([[sKey, 0]]), prev = new Map(), done = new Set(), pq = [[0, sKey]];
while (pq.length) {
  let mi = 0; for (let i = 1; i < pq.length; i++) if (pq[i][0] < pq[mi][0]) mi = i;
  const [d, k] = pq.splice(mi, 1)[0]; if (done.has(k)) continue; done.add(k); if (k === tKey) break;
  for (const [n, w] of adj.get(k) || []) if (d + w < (dist.get(n) ?? Infinity)) { dist.set(n, d + w); prev.set(n, k); pq.push([d + w, n]); }
}
if (!dist.has(tKey)) throw new Error('길을 못 찾았어요');
const route = []; for (let k = tKey; k; k = prev.get(k)) { route.unshift(pos.get(k)); if (k === sKey) break; }
const routeKeys = new Set(); for (let k = tKey; k; k = prev.get(k)) { routeKeys.add(k); if (k === sKey) break; }

// ── 남길 길: 지나가는 길 · 삼익소월 안 길 · 둘레의 큰길(둘레 안 부분만) ──
const known = new Set(); [...CX.roads, ...TR1.roads].forEach(r => r.pts.forEach(p => known.add(p[0].toFixed(1) + ',' + p[1].toFixed(1))));
const isKnown = (pts) => pts.length > 1 && pts.every(p => known.has(p[0].toFixed(1) + ',' + p[1].toFixed(1)));
const roads = [];
roadsAll.forEach(r => {
  const pts = r.geometry.map(G), w = WIDTH[r.tags.highway];
  if (isKnown(pts)) return;
  const onRoute = r.geometry.some((p, i) => i + 1 < r.geometry.length && routeKeys.has(key(p)) && routeKeys.has(key(r.geometry[i + 1])));
  const inDest = pts.some(p => inPoly(p, destB));
  if (onRoute || inDest) { roads.push({ w, kind: r.tags.highway, name: r.tags.name || '', pts }); return; }
  if (w < 7) return;
  // 큰 옆길: 둘레 안에 든 점들만 (끊긴 곳마다 따로)
  let cur = [];
  const flush = () => { if (cur.length > 1) roads.push({ w, kind: r.tags.highway, name: r.tags.name || '', pts: cur }); cur = []; };
  pts.forEach(p => { if (lineDist(p[0], p[1], route) < CORRIDOR) cur.push(p); else flush(); });
  flush();
});

// ── 남길 건물: 길 둘레 · 삼익소월 안 (단지 파일에 있는 건물은 뺌) ──
const knownB = [...CX.buildings, ...CX.others, ...TR1.buildings].map(b => cen(b.pts));
const buildings = [];
els.forEach(e => {
  const t = e.tags || {}; if (!t.building) return;
  const pts = ring(e).map(toG), c = cen(pts);
  if (knownB.some(k => Math.hypot(k[0] - c[0], k[1] - c[1]) < 1)) return;
  const inDest = e === dBld;
  if (!inDest && lineDist(c[0], c[1], route) > CORRIDOR) return;
  if (roads.some(r => lineDist(c[0], c[1], r.pts) < r.w / 2)) return;   // 길 위에 걸친 건물(지붕 덮개 등)은 뺌
  const lv = Math.round(+t['building:levels'] || (t.height ? +t.height / 2.8 : 0) || (t.building === 'apartments' ? 15 : 2));
  buildings.push({ name: inDest ? DEST : (t.name || ''), lv: inDest ? 4 : lv, kind: t.building === 'apartments' ? 'apt' : 'small', pts, ...(inDest ? { dest: true } : {}) });
});

// 할머니 · 할아버지가 서 계실 곳: 382동 앞 길에서 건물 쪽으로 길 가장자리 밖
const park = pos.get(tKey);
let near = null; for (let i = 0; i < bldPts.length; i++) { const a = bldPts[i], b = bldPts[(i + 1) % bldPts.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, tt = Math.max(0, Math.min(1, ((park[0] - a[0]) * dx + (park[1] - a[1]) * dz) / l)), px = a[0] + dx * tt, pz = a[1] + dz * tt, d = Math.hypot(px - park[0], pz - park[1]); if (!near || d < near.d) near = { d, px, pz }; }
const ux = (near.px - park[0]) / near.d, uz = (near.pz - park[1]) / near.d;
const stand = [+(park[0] + ux * 4.2).toFixed(2), +(park[1] + uz * 4.2).toFixed(2)];

const out = {
  source: '© OpenStreetMap contributors (ODbL)', updated: new Date().toISOString().slice(0, 10),
  dest: { name: DEST, building: '장난감도서관', boundary: destB, park, stand, bld: bldC.map(v2 => +v2.toFixed(2)), bldPts },
  route: route.filter((p, i) => i === 0 || i === route.length - 1 || Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) > 3),
  roads, buildings
};
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`저장: src/adventureTripToy.json (길 ${roads.length}개, 건물 ${buildings.length}개, 가는 길 ${dist.get(tKey).toFixed(0)}m)`);
console.log('가족센터 앞', park, '입구 쪽', stand);
