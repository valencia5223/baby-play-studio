// 🏢 유나의 모험: 아파트 단지 배치 받기 → src/adventureComplex.json
//  - OpenStreetMap(Overpass)에서 단지 경계·동 건물·단지 안 길·옆 단지·학교를 받아 게임 좌표(m)로 바꿔 저장한다 (게임은 이 파일만 읽음)
//  - 게임 좌표: 우리 동(HOME_BLD)을 기준으로, 긴 쪽이 z, 복도(실제로 북쪽을 보는 면)가 서쪽(x 작은 쪽)이 되게 돌린다.
//    north = 실제 북쪽이 게임에서 가리키는 방향 (복도식 아파트는 복도가 북쪽, 집이 남쪽을 본다 → 게임이 동마다 복도 면을 고른다)
//    우리 동 바닥 = x HB.x0~x1, z HB.z0~z1 (AdventureGame.jsx 의 14층 복도·집 자리와 맞춤)
//  - 실행: node scripts/update-complex.mjs  (단지가 바뀌었을 때만. 지도 자료 © OpenStreetMap contributors, ODbL)
//    받아 둔 Overpass 결과가 있으면: node scripts/update-complex.mjs 파일.json
//  - 층수는 OSM building:levels (K-apt 공식 정보: 산본한라2차 16개 동, 모두 복도식, 최고 25층과 맞는지 확인함)
import fs from 'fs';

const CENTER = [126.9265, 37.3437];            // 받을 범위의 가운데 (단지 가운데쯤)
const RADIUS = 420;                            // m
const COMPLEX = /한라 ?주공4단지 ?2차/;          // 단지 경계 이름
const HOME_BLD = '420동';
const HB = { x0: -1.72, x1: 10.12, z0: -27.04, z1: 6.96 };   // 게임 속 우리 동 바닥 (AdventureGame.jsx 와 같아야 함)
const OUT = new URL('../src/adventureComplex.json', import.meta.url);

const q = `[out:json][timeout:50];
(
  way(around:${RADIUS},${CENTER[1]},${CENTER[0]})[building];
  way(around:${RADIUS},${CENTER[1]},${CENTER[0]})[landuse=residential];
  way(around:${RADIUS},${CENTER[1]},${CENTER[0]})[leisure];
  way(around:${RADIUS},${CENTER[1]},${CENTER[0]})[highway];
  way(around:${RADIUS},${CENTER[1]},${CENTER[0]})[amenity=school];
);
out tags geom;`;
const EPS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
let data = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : null;
for (let round = 0; round < 3 && !data; round++) for (const ep of EPS) {
  try {
    const r = await fetch(ep, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'baby-play-studio-map-builder' }, signal: AbortSignal.timeout(70000) });
    const t = await r.text();
    if (r.ok && t.startsWith('{')) { data = JSON.parse(t); break; }
    console.log(ep, r.status);
  } catch (e) { console.log(ep, e.message); }
}
if (!data) throw new Error('Overpass 에서 받지 못했어요. 잠시 뒤 다시 실행해 주세요');

// 위경도 → 동쪽·남쪽 m
const KX = 111320 * Math.cos(CENTER[1] * Math.PI / 180), KY = 110950;
const toM = (p) => [(p.lon - CENTER[0]) * KX, (CENTER[1] - p.lat) * KY];
const ring = (e) => { const p = e.geometry.map(toM); if (p.length > 1 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop(); return p; };

const els = data.elements.filter(e => e.geometry);
const home = els.find(e => e.tags?.name === HOME_BLD && e.tags.building);
const complex = els.find(e => e.tags?.landuse === 'residential' && COMPLEX.test(e.tags.name || ''));
if (!home || !complex) throw new Error('우리 동이나 단지 경계를 못 찾았어요');

// 우리 동의 긴 변 방향 u → 게임 z 축, v = (uz, -ux) → 게임 x 축. 복도(북쪽 면)가 게임 서쪽(-x)이 되게 u 의 방향을 고른다
const hp = ring(home);
let best = 0, u = [0, 1];
for (let i = 0; i < hp.length; i++) {
  const a = hp[i], b = hp[(i + 1) % hp.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L > best) { best = L; u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; }
}
// 게임 서쪽(-x) = 실제 -v. 그 면이 북쪽(실제 남쪽 성분 < 0)을 보게: -v[1] < 0 → v[1] > 0
if (u[0] > 0) u = [-u[0], -u[1]];
const v = [u[1], -u[0]];
const hc = hp.reduce((s, p) => [s[0] + p[0] / hp.length, s[1] + p[1] / hp.length], [0, 0]);
const gc = [(HB.x0 + HB.x1) / 2, (HB.z0 + HB.z1) / 2];
const toG = ([x, z]) => { const d = [x - hc[0], z - hc[1]]; return [+(gc[0] + d[0] * v[0] + d[1] * v[1]).toFixed(2), +(gc[1] + d[0] * u[0] + d[1] * u[1]).toFixed(2)]; };

const boundary = ring(complex).map(toG);
const inPoly = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > pt[1]) !== (zj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - zi) / (zj - zi) + xi) c = !c; } return c; };
const cen = (p) => p.reduce((s, q2) => [s[0] + q2[0] / p.length, s[1] + q2[1] / p.length], [0, 0]);

const buildings = [], others = [];
for (const e of els) {
  const t = e.tags || {};
  if (!t.building) continue;
  const pts = ring(e).map(toG), c = cen(pts);
  const lv = Math.round(+t['building:levels'] || (t.height ? +t.height / 2.8 : 0) || (t.building === 'apartments' ? 15 : 2));
  const mine = inPoly(c, boundary);
  const b = { name: t.name || '', lv, kind: t.building === 'apartments' ? 'apt' : t.building === 'school' || t.amenity === 'school' ? 'school' : t.building === 'garage' ? 'garage' : 'small', pts };
  if (t.name === HOME_BLD) { b.home = true; b.pts = [[HB.x0, HB.z0], [HB.x1, HB.z0], [HB.x1, HB.z1], [HB.x0, HB.z1]]; }
  (mine ? buildings : others).push(b);
}
const roads = [];
for (const e of els) {
  const t = e.tags || {};
  if (!t.highway) continue;
  const w = { primary: 14, secondary: 12, tertiary: 10, residential: 7, service: 5, pedestrian: 4, footway: 2.4, path: 2, steps: 2 }[t.highway];
  if (!w) continue;
  const pts = e.geometry.map(toM).map(toG);
  roads.push({ w, kind: t.highway, name: t.tunnel ? '' : (t.name || ''), tunnel: t.tunnel === 'yes', pts });
}
const areas = [];
for (const e of els) {
  const t = e.tags || {};
  const kind = t.leisure === 'playground' ? 'playground' : t.leisure === 'pitch' ? 'pitch' : t.leisure === 'park' ? 'park' : t.amenity === 'school' ? 'school' : t.landuse === 'residential' && e !== complex ? 'residential' : null;
  if (!kind || !e.geometry.length) continue;
  areas.push({ kind, name: t.name || '', pts: ring(e).map(toG) });
}
const north = [+(-v[1]).toFixed(4), +(-u[1]).toFixed(4)];   // 실제 북쪽 (0,-1) → 게임 방향
const out = { north, source: '© OpenStreetMap contributors (ODbL)', updated: new Date().toISOString().slice(0, 10), homeBuilding: HOME_BLD, boundary, buildings, others, roads, areas };
fs.writeFileSync(OUT, JSON.stringify(out));
const xs = boundary.map(p => p[0]), zs = boundary.map(p => p[1]);
console.log(`저장: src/adventureComplex.json (단지 동 ${buildings.length}개, 주변 건물 ${others.length}개, 길 ${roads.length}개, 구역 ${areas.length}개)`);
console.log(`단지 범위 x ${Math.min(...xs).toFixed(0)}~${Math.max(...xs).toFixed(0)}, z ${Math.min(...zs).toFixed(0)}~${Math.max(...zs).toFixed(0)}`);
console.log(buildings.map(b => `${b.name}(${b.lv}층)`).join(' '));
