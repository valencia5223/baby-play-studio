// 🐶🚗 유나의 모험: 단지 산책 친구(강아지·고양이) · 420동 앞 주차장과 차 (three.js 모델)
//  - 산책 친구: makePet(kind). 원점 = 발바닥 가운데, 앞이 +z. 목줄은 collar(목걸이 고리) 위치에 묶는다
//  - 차: makeCar(type, color). 옆모습 단면(앞이 +x)을 폭만큼 밀어 만든다. 아빠 차는 'pilot'
//    (혼다 파일럿 4세대 2023 은 makePilot 에서 실제 생김새대로 따로 만든다)
//  - buildParking: 420동 동쪽(집 창 쪽) 길 사이 주차장 칸 + 차들, 길찾기에서 차 자리를 막는다
import * as THREE from 'three';
import { COMPLEX, inPoly, segDist, polyDist } from './AdventureOutdoor.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const mk = (parent, geo, mat, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; parent.add(m); return m;
};

// ─────────────────────────────── 산책 친구 ───────────────────────────────
export function makePet(kind) {
  const cat = kind === 'cat';
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = L(cat ? '#f4a259' : '#f3e2c7'), fur2 = L(cat ? '#fff4e6' : '#c99a6b'), stripe = L('#d9792b'), dark = L('#2b1d16'), pink = L('#ff8fab');
  const legH = cat ? 0.15 : 0.14;
  // 몸통 (앞뒤로 긴 캡슐)
  mk(body, new THREE.CapsuleGeometry(cat ? 0.075 : 0.092, cat ? 0.22 : 0.17, 6, 12), fur, 0, legH + 0.07, 0, { r: [Math.PI / 2, 0, 0] });
  mk(body, new THREE.SphereGeometry(cat ? 0.06 : 0.075, 12, 8), fur2, 0, legH + 0.045, 0.06, { s: [1, 0.7, 1.4] });   // 배·가슴
  if (cat) [-0.06, 0.0, 0.06].forEach(z => mk(body, new THREE.TorusGeometry(0.074, 0.012, 6, 16, Math.PI), stripe, 0, legH + 0.072, z, { r: [0, Math.PI / 2, 0] }));   // 줄무늬
  // 다리 4개 (엉덩이·어깨에서 흔들림): 0 앞왼 1 앞오 2 뒤왼 3 뒤오
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const p = new THREE.Group(); p.position.set(sx * 0.048, legH + 0.02, sz * (cat ? 0.1 : 0.085)); body.add(p);
    mk(p, new THREE.CylinderGeometry(0.024, 0.021, legH, 8), fur, 0, -legH / 2, 0);
    mk(p, new THREE.SphereGeometry(0.028, 8, 6), cat ? fur2 : fur, 0, -legH + 0.01, 0.01, { s: [1, 0.6, 1.3] });
    return p;
  });
  // 머리
  const head = new THREE.Group(); head.position.set(0, legH + 0.2, cat ? 0.17 : 0.15); body.add(head);
  mk(head, new THREE.SphereGeometry(cat ? 0.085 : 0.095, 16, 12), fur, 0, 0, 0);
  [-1, 1].forEach(k => {
    mk(head, new THREE.SphereGeometry(0.016, 8, 6), dark, k * 0.038, 0.018, cat ? 0.075 : 0.083);
    mk(head, new THREE.SphereGeometry(0.005, 6, 4), L('#ffffff'), k * 0.038 + 0.005, 0.025, cat ? 0.089 : 0.097);
    if (cat) {   // 뾰족 귀
      mk(head, new THREE.ConeGeometry(0.034, 0.07, 4), fur, k * 0.05, 0.08, -0.005, { r: [0, Math.PI / 4, k * -0.25] });
      mk(head, new THREE.ConeGeometry(0.02, 0.045, 4), pink, k * 0.05, 0.075, 0.008, { r: [0, Math.PI / 4, k * -0.25] });
    } else {     // 늘어진 귀
      mk(head, new THREE.SphereGeometry(0.045, 10, 8), fur2, k * 0.085, -0.01, -0.01, { s: [0.55, 1.35, 0.85], r: [0, 0, k * 0.25] });
    }
  });
  if (cat) {
    mk(head, new THREE.SphereGeometry(0.035, 10, 8), fur2, 0, -0.03, 0.065, { s: [1.3, 0.8, 0.8] });   // 입 둘레
    mk(head, new THREE.SphereGeometry(0.012, 8, 6), pink, 0, -0.012, 0.09, { s: [1.3, 0.8, 0.7] });     // 코
    const wm = new THREE.LineBasicMaterial({ color: '#5c4033' });
    [-1, 1].forEach(k => [-0.012, 0.004].forEach(dy => {   // 수염
      const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(k * 0.03, -0.025 + dy, 0.085), new THREE.Vector3(k * 0.1, -0.02 + dy * 2.2, 0.075)]), wm); head.add(ln);
    }));
  } else {
    mk(head, new THREE.SphereGeometry(0.05, 12, 8), fur, 0, -0.03, 0.08, { s: [1, 0.8, 1.15] });       // 주둥이
    mk(head, new THREE.SphereGeometry(0.019, 8, 6), dark, 0, -0.012, 0.135, { s: [1.3, 0.9, 0.8] });  // 코
    mk(head, new THREE.SphereGeometry(0.018, 8, 6), pink, 0, -0.07, 0.11, { s: [1, 0.4, 1.3] });      // 혀
  }
  // 목걸이 + 고리 (목줄을 여기에 묶음)
  const collarM = L(cat ? '#4dabf7' : '#f03e3e');
  mk(body, new THREE.TorusGeometry(cat ? 0.055 : 0.065, 0.013, 6, 18), collarM, 0, legH + 0.135, cat ? 0.135 : 0.115, { r: [Math.PI / 2 - 0.5, 0, 0] });
  const collar = new THREE.Object3D(); collar.position.set(0, legH + 0.11, cat ? 0.17 : 0.155); body.add(collar);
  mk(body, new THREE.SphereGeometry(0.016, 8, 6), L('#fcc419'), 0, legH + 0.1, cat ? 0.172 : 0.158);   // 방울·이름표
  // 꼬리
  const tail = new THREE.Group(); tail.position.set(0, legH + 0.11, cat ? -0.17 : -0.14); body.add(tail);
  if (cat) {
    mk(tail, new THREE.CapsuleGeometry(0.02, 0.16, 4, 8), fur, 0, 0.06, -0.06, { r: [-0.75, 0, 0] });
    mk(tail, new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), stripe, 0, 0.2, -0.142, { r: [-0.2, 0, 0] });   // 끝은 첫 마디 위에 이어서
  } else {
    mk(tail, new THREE.CapsuleGeometry(0.022, 0.09, 4, 8), fur2, 0, 0.05, -0.03, { r: [-0.6, 0, 0] });
  }
  return { root, body, legs, head, tail, collar, kind };
}

// ─────────────────────────────── 차 ───────────────────────────────
// 옆모습: x 뒤(-)→앞(+), y 위. pts 는 시계 반대 방향 둘레. win = 옆 유리, ws/rw = 앞·뒤 유리가 붙는 둘레 점 번호
const PROFILES = {
  pilot: { W: 1.99, wheel: 0.385, axle: [-1.45, 1.44],
    pts: [[-2.48, 0.3], [2.44, 0.3], [2.535, 0.42], [2.535, 0.96], [2.4, 1.04], [1.4, 1.14], [0.62, 1.79], [-2.18, 1.8], [-2.43, 1.7], [-2.535, 1.08], [-2.535, 0.55]],
    win: [[-2.3, 1.15], [1.22, 1.16], [0.56, 1.71], [-2.12, 1.71], [-2.36, 1.62]], ws: [5, 6], rw: [8, 9], pillars: [-1.33, -0.32], rails: true },
  suv: { W: 1.86, wheel: 0.35, axle: [-1.35, 1.32],
    pts: [[-2.22, 0.3], [2.2, 0.3], [2.3, 0.42], [2.3, 0.9], [2.15, 0.98], [1.15, 1.08], [0.45, 1.66], [-1.9, 1.68], [-2.15, 1.58], [-2.3, 1.05], [-2.3, 0.52]],
    win: [[-2.08, 1.1], [1.0, 1.11], [0.4, 1.59], [-1.86, 1.6], [-2.07, 1.5]], ws: [5, 6], rw: [8, 9], pillars: [-1.15, -0.25], rails: true },
  sedan: { W: 1.84, wheel: 0.33, axle: [-1.42, 1.45],
    pts: [[-2.35, 0.3], [2.3, 0.3], [2.42, 0.42], [2.42, 0.76], [2.25, 0.85], [1.05, 1.0], [0.3, 1.44], [-1.2, 1.44], [-1.85, 1.02], [-2.4, 0.96], [-2.42, 0.55]],
    win: [[-1.68, 1.04], [0.95, 1.04], [0.26, 1.38], [-1.15, 1.38]], ws: [5, 6], rw: [7, 8], pillars: [-0.42] },
  hatch: { W: 1.78, wheel: 0.31, axle: [-1.25, 1.25],
    pts: [[-1.98, 0.3], [1.95, 0.3], [2.05, 0.4], [2.05, 0.74], [1.92, 0.84], [0.95, 0.98], [0.25, 1.5], [-1.6, 1.52], [-1.88, 1.42], [-2.03, 1.02], [-2.05, 0.52]],
    win: [[-1.85, 1.04], [0.85, 1.01], [0.2, 1.44], [-1.58, 1.45], [-1.8, 1.36]], ws: [5, 6], rw: [8, 9], pillars: [-0.55] }
};
const shared = {};
const SM = (key, make) => shared[key] || (shared[key] = make());
function plateTex(text) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 64);
  c.strokeStyle = '#1f2937'; c.lineWidth = 5; c.strokeRect(3, 3, 250, 58);
  c.fillStyle = '#1f2937'; c.font = "bold 40px 'Jua', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 35);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ── 아빠 차: 혼다 파일럿 4세대 (2023, 엘리트, 흰색 펄) ──
//  실제 제원: 길이 5.09 · 폭 1.99 · 높이 1.80 · 축간거리 2.89m, 앞 오버행 약 0.98 · 뒤 1.20, 255/50R20 (바퀴 반지름 0.383)
//  생김새: 곧게 선 팔각 그릴(유광 검정 가로 메시) + 그릴 위 모서리의 가는 LED 헤드램프, 길고 평평한 보닛,
//  아래 범퍼 넓은 검은 흡기구 + 양옆 세로 안개등, 유광 검정 B·C 필러, 굵은 차체색 D 필러, 허리선 크롬, 어깨 캐릭터 라인,
//  넓은 가로 미등이 옆판에서 테일게이트로 이어짐, 차체색 루프 스포일러, 테일게이트에 H 엠블럼 + 'PILOT' 글자, 루프랙 · 파노라마 선루프 · 샤크핀
function emblemTex(dark) {   // 혼다 H 엠블럼 (크롬, dark = 그릴·휠 캡의 검은 크롬)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 104;
  const c = cv.getContext('2d');
  const gr = c.createLinearGradient(0, 0, 0, 104); (dark ? ['#9aa1a9', '#495057', '#868e96'] : ['#f8f9fa', '#adb5bd', '#e9ecef']).forEach((col, i) => gr.addColorStop(i / 2, col));
  c.strokeStyle = gr; c.lineWidth = 9; c.beginPath();
  if (c.roundRect) c.roundRect(7, 7, 114, 90, [26, 26, 34, 34]); else c.rect(7, 7, 114, 90); c.stroke();
  c.fillStyle = gr; c.beginPath();   // 위가 넓고 다리가 살짝 벌어진 H
  c.moveTo(30, 20); c.lineTo(46, 20); c.lineTo(50, 45); c.lineTo(78, 45); c.lineTo(82, 20); c.lineTo(98, 20);
  c.lineTo(90, 86); c.lineTo(76, 86); c.lineTo(78, 60); c.lineTo(50, 60); c.lineTo(52, 86); c.lineTo(38, 86); c.closePath(); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function letterTex(text, color = '#3d4248') {   // 테일게이트 글자 (어두운 크롬, 띄엄띄엄)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = color; c.font = 'bold 50px Arial, sans-serif'; c.textBaseline = 'middle';
  const n = text.length; for (let i = 0; i < n; i++) { c.textAlign = 'center'; c.fillText(text[i], 40 + i * (432 / (n - 1)), 34); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makePilot() {
  // 엔카 매물 사진(2023.08 파일럿 4세대 3.5 엘리트 AWD 흰색)을 보고 맞춤
  const root = new THREE.Group();
  const W = 1.99, HW = W / 2, GW = 1.8, R = 0.383, AX = [-1.335, 1.555];
  const paint = L('#fbfcfe'), gloss = L('#101316', { side: THREE.DoubleSide }), black = SM('black', () => L('#1d2228', { side: THREE.DoubleSide }));
  const glass = L('#1b2229', { side: THREE.DoubleSide }), chrome = L('#d5d9de'), dgray = L('#4a4f56'), skid = L('#8d939a');
  const head = L('#e7f5ff', { emissive: '#000000' }), tail = L('#8f1018', { emissive: '#000000' }), tailLed = L('#ff3b3b', { emissive: '#000000' });
  const ext = (pts, depth, bev, mat) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: depth - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.04, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -(depth - bev * 2) / 2); const m = mk(root, g, mat, 0, 0, 0); m.receiveShadow = true; return m;
  };
  const box = (w, h, d, mat, x, y, z, o) => mk(root, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: false, ...o });
  const both = (fn) => [-1, 1].forEach(fn);
  const sideShape = (pts, mat, z) => mk(root, new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat, 0, 0, z, { cast: false });
  const face = (pts, mat, x, back) => { const m = mk(root, new THREE.ShapeGeometry(new THREE.Shape(pts.map(([zz, y]) => new THREE.Vector2(zz, y)))), mat, x, 0, 0, { cast: false }); m.rotation.y = back ? -Math.PI / 2 : Math.PI / 2; return m; };
  // 몸통: 높은 보닛(앞 끝 1.14m) · 허리선 1.22m, 위 유리 부분은 안쪽으로 좁게
  ext([[-2.5, 0.33], [2.45, 0.33], [2.535, 0.46], [2.545, 1.1], [2.45, 1.15], [1.22, 1.21], [-2.4, 1.23], [-2.525, 1.15], [-2.535, 0.55]], W, 0.07, paint);
  ext([[1.28, 1.16], [0.28, 1.77], [0.05, 1.8], [-2.12, 1.77], [-2.43, 1.74], [-2.47, 1.62], [-2.5, 1.16]], GW, 0.09, paint);
  // ── 옆 ──
  both(k => {
    const zs = k * (HW + 0.004), zg = k * (GW / 2 + 0.005);
    // 앞문·뒷문 유리(검은 틀) · 유광 검정 B 필러 · 차체색 C 필러 · 따로 떨어진 뒤 쪽창
    sideShape([[1.16, 1.22], [0.36, 1.73], [-1.34, 1.73], [-1.34, 1.23]], gloss, zg);
    sideShape([[1.1, 1.25], [0.37, 1.7], [-1.3, 1.7], [-1.3, 1.26]], glass, k * (GW / 2 + 0.008));
    box(0.12, 0.47, 0.01, gloss, -0.2, 1.48, k * (GW / 2 + 0.011));
    sideShape([[-1.52, 1.27], [-1.52, 1.66], [-1.98, 1.64], [-2.08, 1.5], [-2.1, 1.27]], glass, k * (GW / 2 + 0.007));
    // 어깨선 · 아래 문 굴곡선 · 문 틈 · 손잡이
    box(4.7, 0.02, 0.012, paint, -0.05, 1.04, k * (HW + 0.012));
    box(2.6, 0.014, 0.012, L('#e3e6ea'), -0.1, 0.63, k * (HW + 0.01));
    [[1.14, 0.5, 1.21], [-0.2, 0.5, 1.22], [-1.32, 0.86, 1.22]].forEach(([x, y0, y1]) => box(0.012, y1 - y0, 0.01, dgray, x, (y0 + y1) / 2, zs));
    [0.15, -1.12].forEach(x => { box(0.2, 0.04, 0.035, paint, x, 1.08, k * (HW + 0.02)); box(0.2, 0.008, 0.036, chrome, x, 1.06, k * (HW + 0.021)); });
    // 검은 아래 클래딩(문 아래) + 앞뒤 범퍼 아래 검은 부분
    box(2.45, 0.16, 0.02, black, 0.11, 0.42, zs);
    box(0.62, 0.3, 0.02, black, -2.25, 0.47, zs); box(0.5, 0.22, 0.02, black, 2.27, 0.43, zs);
    box(0.1, 0.012, 0.015, L('#ffd8a8'), -2.48, 0.6, zs);   // 옆 반사판
  });
  // ── 지붕: 검은 루프랙 · 파노라마 선루프 · 흰 샤크핀 · 스포일러 ──
  box(1.55, 0.012, 1.28, glass, -0.6, 1.835, 0);
  both(k => { box(2.5, 0.045, 0.06, black, -0.95, 1.87, k * 0.74); [0.25, -2.15].forEach(x => box(0.14, 0.07, 0.07, black, x, 1.83, k * 0.74)); });
  { const f = mk(root, new THREE.ConeGeometry(0.07, 0.22, 4), paint, -2.15, 1.88, 0, { r: [0, 0, Math.PI / 2] }); f.scale.set(0.6, 1, 0.45); }
  box(0.2, 0.06, 1.74, paint, -2.5, 1.76, 0, { cast: true });
  box(0.03, 0.02, 0.45, tailLed, -2.61, 1.74, 0);
  // 앞유리
  const slab = (a, b, w, mat, off = 0.06) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const m = box(len, 0.02, w, mat, (a[0] + b[0]) / 2 + Math.sin(ang) * off, (a[1] + b[1]) / 2 - Math.cos(ang) * off, 0); m.rotation.z = ang; return m;
  };
  slab([1.24, 1.15], [0.3, 1.75], 1.64, glass);
  // ── 앞 ──
  const FX = 2.588;
  // 육각 그릴 (위가 넓고 아래로 좁아짐, 유광 검정 + 가로 육각 무늬) · 위에 크롬 띠가 헤드램프까지
  face([[-0.6, 1.06], [0.6, 1.06], [0.6, 0.78], [0.47, 0.6], [-0.47, 0.6], [-0.6, 0.78]], gloss, FX);
  for (let r = 0, y = 0.65; y < 1.03; y += 0.055, r++) {
    const half = y < 0.78 ? 0.47 + (y - 0.6) / 0.18 * 0.13 : 0.6;
    for (let zz = -half + 0.07 + (r % 2) * 0.06; zz < half - 0.05; zz += 0.12) { const c = box(0.012, 0.03, 0.1, dgray, FX + 0.006, y, zz); c.scale.set(1, 1, 1); }
  }
  box(0.02, 0.016, 1.9, chrome, FX + 0.01, 1.07, 0);
  { const em = mk(root, new THREE.PlaneGeometry(0.2, 0.165), new THREE.MeshBasicMaterial({ map: emblemTex(true), transparent: true }), FX + 0.016, 0.9, 0, { cast: false }); em.rotation.y = Math.PI / 2; }
  both(k => {   // 가는 헤드램프: 그릴 위 모서리에서 바깥으로 길게, 아래쪽에 LED 주간등 줄, 끝에 주황 깜빡이
    face([[0.6, 1.08], [0.97, 1.1], [0.97, 1.02], [0.6, 0.98]].map(([zz, y]) => [k * zz, y]), SM('lamp', () => L('#23282d', { side: THREE.DoubleSide })), FX + 0.004);
    box(0.02, 0.018, 0.34, head, FX + 0.012, 1.0, k * 0.78);
    box(0.02, 0.03, 0.05, L('#ff922b'), FX + 0.012, 1.06, k * 0.94);
    box(0.16, 0.06, 0.02, SM('lamp', () => L('#23282d', { side: THREE.DoubleSide })), 2.48, 1.06, k * (HW + 0.012));
    // 범퍼 양옆 세로 공기구멍 (크롬 테두리 + 검은 칸)
    box(0.02, 0.32, 0.08, gloss, FX - 0.01, 0.58, k * 0.88);
    box(0.022, 0.32, 0.015, chrome, FX - 0.005, 0.6, k * 0.82);
    box(0.022, 0.015, 0.09, chrome, FX - 0.005, 0.76, k * 0.86);
  });
  const plate = new THREE.MeshBasicMaterial({ map: plateTex('아빠 차') });
  { const p = mk(root, new THREE.PlaneGeometry(0.52, 0.11), plate, FX + 0.02, 0.53, 0, { cast: false }); p.rotation.y = Math.PI / 2; }
  box(0.03, 0.13, 1.5, gloss, FX - 0.005, 0.42, 0);                 // 아래 넓은 검은 흡기구
  for (let zz = -0.68; zz <= 0.68; zz += 0.09) box(0.032, 0.1, 0.012, dgray, FX + 0.002, 0.42, zz);
  box(0.06, 0.06, 1.3, skid, FX - 0.02, 0.33, 0);                    // 회색 하부
  // ── 뒤 ──
  const BX = -2.578;
  box(0.03, 0.48, 1.62, gloss, BX + 0.05, 1.5, 0);                   // 큰 뒷유리 둘레 유광 검정
  box(0.02, 0.36, 1.42, glass, BX + 0.03, 1.5, 0);
  box(0.02, 0.025, 0.55, black, BX + 0.015, 1.37, 0.12, { r: [0.25, 0, 0] });   // 뒷와이퍼
  box(0.02, 0.09, 1.1, gloss, BX - 0.005, 1.18, 0);                  // 미등 사이 검은 띠 + PILOT 글자
  { const lt = mk(root, new THREE.PlaneGeometry(0.78, 0.07), new THREE.MeshBasicMaterial({ map: letterTex('PILOT'), transparent: true }), BX - 0.018, 1.18, 0, { cast: false }); lt.rotation.y = -Math.PI / 2; }
  { const em = mk(root, new THREE.PlaneGeometry(0.15, 0.125), new THREE.MeshBasicMaterial({ map: emblemTex(), transparent: true }), BX - 0.004, 1.29, 0, { cast: false }); em.rotation.y = -Math.PI / 2; }
  both(k => {   // 미등: 윗모서리, 옆판으로 감김. 어두운 안쪽 + 빨간 LED ㄷ자
    face([[0.55, 1.26], [0.97, 1.25], [0.97, 1.08], [0.55, 1.12]].map(([zz, y]) => [k * zz, y]), tail, BX - 0.004, true);
    box(0.02, 0.02, 0.4, tailLed, BX - 0.012, 1.235, k * 0.76); box(0.02, 0.02, 0.36, tailLed, BX - 0.012, 1.12, k * 0.78);
    box(0.02, 0.13, 0.02, tailLed, BX - 0.012, 1.18, k * 0.57);
    box(0.36, 0.15, 0.02, tail, -2.38, 1.17, k * (HW + 0.01)); box(0.3, 0.02, 0.022, tailLed, -2.36, 1.21, k * (HW + 0.012));
    box(0.02, 0.03, 0.1, L('#c92a2a'), BX + 0.02, 0.56, k * 0.78);                     // 범퍼 반사판
    box(0.03, 0.06, 0.2, chrome, BX + 0.01, 0.4, k * 0.7);                            // 사각 머플러 팁
    box(0.031, 0.04, 0.17, L('#111111'), BX + 0.005, 0.4, k * 0.7);
  });
  { const p = mk(root, new THREE.PlaneGeometry(0.52, 0.11), plate, BX - 0.015, 1.0, 0, { cast: false }); p.rotation.y = -Math.PI / 2; }
  [['AWD', -0.55], ['ELITE', 0.55]].forEach(([t, zz]) => { const m = mk(root, new THREE.PlaneGeometry(0.17, 0.04), new THREE.MeshBasicMaterial({ map: letterTex(t, '#7a8088'), transparent: true }), BX - 0.012, 0.86, zz, { cast: false }); m.rotation.y = -Math.PI / 2; });
  box(0.02, 0.012, 1.7, dgray, BX + 0.002, 0.77, 0);                 // 테일게이트 아래 선
  box(0.05, 0.3, 1.96, black, BX + 0.02, 0.47, 0);                    // 검은 아래 범퍼
  box(0.04, 0.13, 1.0, skid, BX - 0.005, 0.43, 0);                    // 회색 가운데
  // 사이드미러 (흰 몸체 + 검은 받침)
  both(k => {
    box(0.18, 0.05, 0.12, black, 1.02, 1.24, k * (HW + 0.02));
    box(0.17, 0.14, 0.18, paint, 0.98, 1.33, k * (HW + 0.1), { cast: true });
  });
  // 바퀴: 20인치, 5쌍(10개) 스포크 — 윗면은 은색 깎은 면, 옆은 짙은 회색, 가운데 짙은 회색 캡 + H
  const tire = SM('tire', () => L('#202326')), well = SM('well', () => new THREE.MeshBasicMaterial({ color: '#15181b', side: THREE.DoubleSide }));
  const capM = new THREE.MeshBasicMaterial({ map: emblemTex(true), transparent: true });
  AX.forEach(ax => both(k => {
    const zc = k * (HW - 0.12);
    mk(root, new THREE.CylinderGeometry(R, R, 0.255, 24), tire, ax, R, zc, { r: [Math.PI / 2, 0, 0] });
    mk(root, new THREE.CylinderGeometry(0.275, 0.275, 0.02, 24), dgray, ax, R, zc + k * 0.12, { r: [Math.PI / 2, 0, 0], cast: false });
    for (let s2 = 0; s2 < 10; s2++) {
      const a = Math.floor(s2 / 2) * Math.PI * 2 / 5 + (s2 % 2 ? 0.17 : -0.17);
      const sp = box(0.055, 0.2, 0.012, chrome, ax + Math.sin(a) * 0.15, R + Math.cos(a) * 0.15, zc + k * 0.133); sp.rotation.z = -a + (s2 % 2 ? -0.12 : 0.12);
    }
    mk(root, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14), dgray, ax, R, zc + k * 0.14, { r: [Math.PI / 2, 0, 0], cast: false });
    { const c = mk(root, new THREE.PlaneGeometry(0.07, 0.06), capM, ax, R, zc + k * 0.152, { cast: false }); if (k < 0) c.rotation.y = Math.PI; }
    const wl = mk(root, new THREE.CircleGeometry(R + 0.05, 20, 0, Math.PI), well, ax, R - 0.02, k * (HW + 0.003), { cast: false }); if (k < 0) wl.rotation.y = Math.PI;
    const ar = mk(root, new THREE.RingGeometry(R + 0.05, R + 0.14, 22, 1, -0.15, Math.PI + 0.3), black, ax, R - 0.02, k * (HW + 0.008), { cast: false }); if (k < 0) ar.rotation.y = Math.PI;   // 두꺼운 검은 휠 아치
  }));
  const setLights = (on) => { head.emissive.set(on ? '#fff3bf' : '#000000'); tail.emissive.set(on ? '#9b1c1c' : '#000000'); tailLed.emissive.set(on ? '#ff6b6b' : '#000000'); };
  root.scale.x = 5.09 / 5.07;   // 실제 전장 5,090mm (단면은 5.07 기준으로 그림)
  return { root, setLights, length: 5.09, width: W };
}

export function makeCar(type, color) {
  if (type === 'pilot') return makePilot();
  const P = PROFILES[type] || PROFILES.sedan, W = P.W, pilot = false;
  const root = new THREE.Group();
  const glass = SM('glass', () => L('#26323f', { side: THREE.DoubleSide })), black = SM('black', () => L('#1d2228', { side: THREE.DoubleSide })), tire = SM('tire', () => L('#202326'));
  const rim = SM('rim', () => L('#c3c8ce')), well = SM('well', () => new THREE.MeshBasicMaterial({ color: '#15181b', side: THREE.DoubleSide }));
  const head = L('#e7f5ff', { emissive: '#000000' }), tail = L('#c92a2a', { emissive: '#000000' });
  const paint = L(color);
  // 몸통: 옆모습을 폭만큼 민다 (모서리는 둥글게)
  const BT = 0.07, shape = new THREE.Shape(P.pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: W - BT * 2, bevelEnabled: true, bevelThickness: BT, bevelSize: 0.05, bevelSegments: 2, curveSegments: 4 });
  geo.translate(0, 0, -(W - BT * 2) / 2);
  const bodyM = mk(root, geo, paint, 0, 0, 0); bodyM.receiveShadow = true;
  const side = (z, fn) => [-1, 1].forEach(k => fn(k, k * (W / 2 + z)));
  // 옆 유리 + 기둥
  const winGeo = new THREE.ShapeGeometry(new THREE.Shape(P.win.map(([x, y]) => new THREE.Vector2(x, y))));
  side(0.004, (k, z) => mk(root, winGeo, glass, 0, 0, z, { cast: false }));
  const wy0 = Math.min(...P.win.map(p => p[1])), wy1 = Math.max(...P.win.map(p => p[1]));
  side(0.008, (k, z) => P.pillars.forEach(px => mk(root, new THREE.BoxGeometry(0.1, wy1 - wy0, 0.01), pilot ? black : paint, px, (wy0 + wy1) / 2, z, { cast: false })));
  // 앞·뒤 유리: 둘레의 경사진 변에 붙인다
  const slab = ([i, j], wScale) => {
    const a = P.pts[i], b = P.pts[j], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const nx = Math.sin(ang), ny = -Math.cos(ang);   // 바깥쪽 (시계 반대 둘레의 오른쪽)
    const m = mk(root, new THREE.BoxGeometry(len * 0.92, 0.02, W * wScale), glass, (a[0] + b[0]) / 2 + nx * 0.055, (a[1] + b[1]) / 2 + ny * 0.055, 0, { cast: false });
    m.rotation.z = ang;
  };
  slab(P.ws, 0.88); slab(P.rw, 0.84);
  const front = P.pts[2][0], rear = P.pts[P.pts.length - 1][0], roofY = P.pts[6][1];
  // 바퀴 + 휠 아치(검은 반원)
  P.axle.forEach(ax => side(0, (k) => {
    const zc = k * (W / 2 - 0.1);
    mk(root, new THREE.CylinderGeometry(P.wheel, P.wheel, 0.24, 20), tire, ax, P.wheel, zc, { r: [Math.PI / 2, 0, 0] });
    mk(root, new THREE.CylinderGeometry(P.wheel * 0.62, P.wheel * 0.62, 0.02, 16), rim, ax, P.wheel, zc + k * 0.115, { r: [Math.PI / 2, 0, 0], cast: false });
    for (let s = 0; s < 5; s++) mk(root, new THREE.BoxGeometry(0.035, P.wheel * 1.1, 0.01), SM('spoke', () => L('#868e96')), ax, P.wheel, zc + k * 0.128, { r: [0, 0, s * Math.PI * 2 / 5], cast: false });
    const wl = mk(root, new THREE.CircleGeometry(P.wheel + 0.05, 20, 0, Math.PI), well, ax, P.wheel - 0.02, k * (W / 2 + 0.003), { cast: false }); if (k < 0) wl.rotation.y = Math.PI;
    if (pilot || type === 'suv') { const ar = mk(root, new THREE.RingGeometry(P.wheel + 0.05, P.wheel + 0.13, 20, 1, 0, Math.PI), black, ax, P.wheel - 0.02, k * (W / 2 + 0.006), { cast: false }); if (k < 0) ar.rotation.y = Math.PI; }
  }));
  // 아래 검은 띠 (SUV 클래딩)
  if (pilot || type === 'suv') side(0.002, (k, z) => mk(root, new THREE.BoxGeometry(front - rear - 0.3, 0.13, 0.012), black, (front + rear) / 2, 0.37, z, { cast: false }));
  // 앞: 그릴 · 헤드램프 · 번호판
  const fz = front + 0.05;
  if (pilot) {
    mk(root, new THREE.BoxGeometry(0.04, 0.4, 1.28), black, fz, 0.72, 0);                                           // 큰 사각 그릴
    for (let y = 0.58; y < 0.9; y += 0.07) mk(root, new THREE.BoxGeometry(0.045, 0.012, 1.2), SM('bar', () => L('#3b4148')), fz + 0.005, y, 0, { cast: false });
    mk(root, new THREE.SphereGeometry(0.055, 12, 8), rim, fz + 0.03, 0.8, 0, { s: [0.4, 0.8, 1] });               // 가운데 은색 장식 (상표 대신)
    side(0, (k) => {   // 가는 헤드램프: 어두운 틀 + LED 두 줄
      mk(root, new THREE.BoxGeometry(0.04, 0.11, 0.46), SM('lamp', () => L('#3b4148')), fz - 0.005, 0.925, k * 0.8, { cast: false });
      mk(root, new THREE.BoxGeometry(0.03, 0.028, 0.44), head, fz + 0.02, 0.955, k * 0.8, { cast: false });
      mk(root, new THREE.BoxGeometry(0.03, 0.02, 0.3), head, fz + 0.02, 0.9, k * 0.86, { cast: false });
    });
    mk(root, new THREE.BoxGeometry(0.06, 0.12, 1.5), black, fz - 0.01, 0.4, 0);                                     // 아래 범퍼 흡기구
    mk(root, new THREE.BoxGeometry(0.06, 0.05, 1.1), SM('skid', () => L('#adb5bd')), fz, 0.33, 0, { cast: false });  // 은색 하부
  } else {
    mk(root, new THREE.BoxGeometry(0.04, 0.16, W * 0.5), black, fz - 0.02, 0.58, 0);
    side(0, (k) => mk(root, new THREE.BoxGeometry(0.05, 0.1, 0.36), head, fz - 0.04, 0.72, k * (W / 2 - 0.28), { cast: false }));
  }
  const plateM = pilot ? new THREE.MeshBasicMaterial({ map: plateTex('아빠 차') }) : SM('plate', () => L('#f1f3f5'));
  const pf = mk(root, new THREE.PlaneGeometry(0.5, 0.12), plateM, fz + 0.02, 0.5, 0, { cast: false }); pf.rotation.y = Math.PI / 2;
  // 뒤: 미등 · 번호판
  const rz = rear - 0.05;
  side(0, (k) => {
    mk(root, new THREE.BoxGeometry(0.05, pilot ? 0.11 : 0.1, pilot ? 0.5 : 0.4), tail, rz, pilot ? 1.02 : 0.86, k * (W / 2 - (pilot ? 0.3 : 0.26)), { cast: false });
    if (pilot) mk(root, new THREE.BoxGeometry(0.22, 0.09, 0.03), tail, rear + 0.1, 1.02, k * (W / 2 + 0.005), { cast: false });   // 옆으로 감기는 미등
  });
  const pr = mk(root, new THREE.PlaneGeometry(0.5, 0.12), plateM, rz - 0.02, 0.62, 0, { cast: false }); pr.rotation.y = -Math.PI / 2;
  // 사이드미러 · 루프랙
  const mx = P.pts[P.ws[0]][0] - 0.12;
  side(0.1, (k, z) => mk(root, new THREE.BoxGeometry(0.16, 0.12, 0.16), pilot ? black : paint, mx, 1.14, z));
  if (P.rails) side(-0.2, (k, z) => mk(root, new THREE.BoxGeometry(P.pts[6][0] - P.pts[7][0] - 0.3, 0.04, 0.05), black, (P.pts[6][0] + P.pts[7][0]) / 2, roofY + 0.04, z, { cast: false }));
  // 불 깜빡이기 (아빠 차가 인사)
  const setLights = (on) => { head.emissive.set(on ? '#fff3bf' : '#000000'); tail.emissive.set(on ? '#ff6b6b' : '#000000'); };
  return { root, setLights, length: front - rear, width: W };
}

// ─────────────────────────────── 주차장 ───────────────────────────────
// x0~x1 (후면주차: 차 뒤가 x0 = 건물 쪽), stalls = [[za, zb], ...] 칸, gap = [za, zb] 사람 다니는 길, dad = 아빠 차 칸 번호
export function buildParking(parent, nav, { x0, x1, groundY, stalls, gap, walk, dad, seed = 7 }) {
  const G = new THREE.Group(); parent.add(G);
  const Y = groundY;
  const flat = (xa, za, xb, zb, color, dy) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(xb - xa, zb - za), new THREE.MeshLambertMaterial({ color }));
    m.rotation.x = -Math.PI / 2; m.position.set((xa + xb) / 2, Y + dy, (za + zb) / 2); m.receiveShadow = true; G.add(m); return m;
  };
  const zs = stalls.flat(), zMin = Math.min(...zs), zMax = Math.max(...zs);
  if (walk) flat(walk[0], zMin - 0.6, walk[1], zMax + 0.6, '#ddd6c8', 0.012);   // 건물 앞 보도
  flat(x0, zMin, x1, zMax, '#8f959d', 0.014);                                    // 아스팔트
  if (gap) { flat(x0, gap[0], x1, gap[1], '#ddd6c8', 0.016);                     // 건널목 (1층 통로 → 길)
    for (let z = gap[0] + 0.35; z < gap[1] - 0.3; z += 0.8) flat(x0 + 0.4, z, x1 - 0.4, z + 0.4, '#ffffff', 0.018); }
  const lineM = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const edges = new Set(); stalls.forEach(([a, b]) => { edges.add(a.toFixed(2)); edges.add(b.toFixed(2)); });
  edges.forEach(zt => { const z = +zt, m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.4, 0.1), lineM); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2 + 0.2, Y + 0.019, z); G.add(m); });
  // 칸마다 차 (빈칸도 조금), 차 앞 바퀴 멈춤턱
  let s = seed; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const COLORS = ['#e9ecef', '#212529', '#868e96', '#ced4da', '#1c3d6e', '#495057', '#f8f9fa', '#7b2d26', '#2f4858'];
  const TYPES = ['sedan', 'suv', 'hatch', 'sedan', 'suv'];
  const cars = []; let dadCar = null, dadRect = null;
  stalls.forEach(([za, zb], i) => {
    const zc = (za + zb) / 2;
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 1.4), SM('stop', () => L('#f1f3f5'))); stop.position.set(x0 + 0.35, Y + 0.05, zc); G.add(stop);
    const isDad = i === dad;
    if (!isDad && R() < 0.22) return;   // 빈칸
    const type = isDad ? 'pilot' : TYPES[Math.floor(R() * TYPES.length)], car = makeCar(type, isDad ? '#f8f9fa' : COLORS[Math.floor(R() * COLORS.length)]);
    const cx = x0 + 0.5 + car.length / 2;
    car.root.position.set(cx, Y, zc); car.root.rotation.y = 0;   // 후면주차: 뒤가 건물 쪽, 앞이 길 쪽(+x)
    G.add(car.root);
    const rect = [cx - car.length / 2, zc - car.width / 2, cx + car.length / 2, zc + car.width / 2];
    nav.blockRect(rect);
    cars.push({ ...car, rect, type });
    if (isDad) { dadCar = car; dadRect = rect; }
  });
  // 아빠 차 위 표시
  if (dadCar) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
    const c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.beginPath(); if (c.roundRect) c.roundRect(6, 6, 244, 84, 40); else c.rect(6, 6, 244, 84); c.fill();
    c.strokeStyle = '#e64980'; c.lineWidth = 8; c.stroke();
    c.fillStyle = '#e64980'; c.font = "bold 50px 'Jua', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💗 아빠 차', 128, 52);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
    sp.scale.set(1.9, 0.71, 1); sp.position.set(0, 3.3, 0); dadCar.root.add(sp); dadCar.sign = sp;
  }
  return { group: G, cars, dadCar, dadRect };
}

// ─────────────────────────────── 단지 지상 주차 · 지하주차장 입구 ───────────────────────────────
// K-apt 공식 정보: 지상 주차 460대 · 지하 690대. 항공사진을 보면 단지 안 길 양옆에 직각으로 빽빽이 대어 있어서,
// 단지 안 길(service) 양옆에 칸(2.5 × 5m)을 만들고(건물·놀이터·다른 길·단지 밖과 겹치면 뺌) 최대 460칸, 80% 쯤 차를 세운다.
// 차는 모두 후면주차(앞이 길 쪽). 차가 수백 대라 종류별로 부품을 합쳐 InstancedMesh 로 그린다

const STALL_W = 2.5, STALL_D = 5.0, GROUND_STALLS = 460;
export function planParking({ exclude = [], seed = 11 } = {}) {
  const CXd = COMPLEX, bd = CXd.boundary;
  const solids = [...CXd.buildings, ...CXd.others].map(b => b.pts);
  const areas = CXd.areas.filter(a => a.kind === 'playground' || a.kind === 'pitch').map(a => a.pts);
  const roads = CXd.roads.filter(r => !r.tunnel && r.w >= 4 && r.pts.filter(p => inPoly(p[0], p[1], bd)).length / r.pts.length > 0.5);
  const allRoads = CXd.roads.filter(r => !r.tunnel);
  const segs = []; allRoads.forEach((r, ri) => { for (let i = 0; i + 1 < r.pts.length; i++) segs.push({ a: r.pts[i], b: r.pts[i + 1], w: r.w, ri, i }); });
  const inEx = (x, z) => exclude.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  const okRect = (corners, cx, cz, skipSeg, clear) => {
    for (const [x, z] of [...corners, [cx, cz]]) {
      if (!inPoly(x, z, bd) || inEx(x, z)) return false;
      for (const s of solids) if (polyDist(x, z, s) < clear) return false;
      for (const a of areas) if (inPoly(x, z, a)) return false;
    }
    for (const sg of segs) {
      if (sg === skipSeg) continue;
      const d = Math.min(...[...corners, [cx, cz]].map(([x, z]) => segDist(x, z, sg.a, sg.b)));
      if (d < sg.w / 2 + 0.2) return false;
    }
    return true;
  };
  const rect = (cx, cz, u, n, hu, hn) => [[cx + u[0] * hu + n[0] * hn, cz + u[1] * hu + n[1] * hn], [cx - u[0] * hu + n[0] * hn, cz - u[1] * hu + n[1] * hn], [cx - u[0] * hu - n[0] * hn, cz - u[1] * hu - n[1] * hn], [cx + u[0] * hu - n[0] * hn, cz + u[1] * hu - n[1] * hn]];
  // 지하주차장 입구 2곳: 길가에 4.4 × 9m 빈 땅. 하나는 우리 동(420동) 가까이, 하나는 거기서 가장 먼 곳
  const rampCands = [];
  segs.filter(sg => roads.some((r) => r === allRoads[sg.ri])).forEach(sg => {
    const L = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]); if (L < 12) return;
    const u = [(sg.b[0] - sg.a[0]) / L, (sg.b[1] - sg.a[1]) / L], n = [-u[1], u[0]];
    for (let s = 6; s < L - 6; s += 3) for (const side of [-1, 1]) {
      const m = [sg.a[0] + u[0] * s, sg.a[1] + u[1] * s], d0 = sg.w / 2 + 0.3, cx = m[0] + n[0] * side * (d0 + 4.5), cz = m[1] + n[1] * side * (d0 + 4.5);
      if (okRect(rect(cx, cz, u, n, 2.6, 4.7), cx, cz, sg, 1.5)) rampCands.push({ x: cx, z: cz, u, n: [n[0] * side, n[1] * side], edge: [m[0] + n[0] * side * d0, m[1] + n[1] * side * d0] });
    }
  });
  const ramps = [];
  if (rampCands.length) {
    const byHome = rampCands.map(c => ({ c, d: Math.hypot(c.x - 4, c.z + 10) })).filter(o => o.d > 18).sort((p, q) => p.d - q.d);
    const r1 = (byHome[0] || { c: rampCands[0] }).c; ramps.push(r1);
    const far = rampCands.map(c => ({ c, d: Math.hypot(c.x - r1.x, c.z - r1.z) })).sort((p, q) => q.d - p.d)[0];
    if (far && far.d > 60) ramps.push(far.c);
  }
  const rampRects = ramps.map(r => rect(r.x, r.z, r.u, r.n, 3.2, 5.6));
  // 칸: 길을 따라 2.5m 마다, 길 가장자리에서 0.3m 띄우고 양옆
  const stalls = [];
  const R = rng2(seed);
  segs.filter(sg => roads.includes(allRoads[sg.ri])).forEach(sg => {
    const L = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]); if (L < 6) return;
    const u = [(sg.b[0] - sg.a[0]) / L, (sg.b[1] - sg.a[1]) / L], n = [-u[1], u[0]];
    for (let s = 3.5; s < L - 3.5; s += STALL_W) for (const side of [-1, 1]) {
      const m = [sg.a[0] + u[0] * s, sg.a[1] + u[1] * s], d0 = sg.w / 2 + 0.3 + STALL_D / 2;
      const cx = m[0] + n[0] * side * d0, cz = m[1] + n[1] * side * d0;
      const cs = rect(cx, cz, u, n, STALL_W / 2 - 0.02, STALL_D / 2);
      if (!okRect(cs, cx, cz, sg, 0.9)) continue;
      if (rampRects.some(rr => cs.some(([x, z]) => inPoly(x, z, rr)) || inPoly(cx, cz, rr))) continue;
      if (stalls.some(o => Math.hypot(o.x - cx, o.z - cz) < (o.sg === sg && o.side === side ? STALL_W - 0.05 : 5.2))) continue;
      const f = [-n[0] * side, -n[1] * side];   // 앞 = 길 쪽 (후면주차)
      stalls.push({ x: cx, z: cz, sg, side, u, f, corners: cs, rot: Math.atan2(-f[1], f[0]) });
    }
  });
  // 너무 많으면 고르게 줄여 460칸
  while (stalls.length > GROUND_STALLS) stalls.splice(Math.floor(R() * stalls.length), 1);
  const COLORS = [['#f1f3f5', 30], ['#f8f9fa', 8], ['#212529', 22], ['#868e96', 14], ['#ced4da', 10], ['#495057', 6], ['#1c3d6e', 4], ['#7b2d26', 3], ['#2f4858', 2], ['#a5d8ff', 1]];
  const tot = COLORS.reduce((a, c) => a + c[1], 0);
  const pick = () => { let r = R() * tot; for (const [c, w] of COLORS) { if ((r -= w) < 0) return c; } return COLORS[0][0]; };
  const TYPES = ['sedan', 'suv', 'suv', 'hatch', 'sedan', 'suv'];
  stalls.forEach(st => { if (R() < 0.82) { st.car = { type: TYPES[Math.floor(R() * TYPES.length)], color: pick() }; } });
  const boxes = [...stalls.map(s => bboxOf2(s.corners)), ...rampRects.map(bboxOf2)];
  return { stalls, ramps, boxes };
}
function rng2(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const bboxOf2 = (pts) => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];

// 차 한 종류를 부품(재질)별로 합친 틀 → 여러 대를 한 번에 그린다
const fleetCache = {};
function carParts(type) {
  if (fleetCache[type]) return fleetCache[type];
  const car = makeCar(type, '#ffffff'), paintMat = car.root.children[0].material;
  car.root.updateMatrixWorld(true);
  const groups = new Map();
  car.root.traverse(o => {
    if (!o.isMesh) return;
    const key = o.material === paintMat ? 'paint' : o.material.type + o.material.color.getHexString();
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); });
    g.applyMatrix4(o.matrixWorld);
    if (!groups.has(key)) groups.set(key, { mat: o.material, geos: [] });
    groups.get(key).geos.push(g);
  });
  const parts = [...groups.entries()].map(([key, { mat, geos }]) => ({ key, mat: key === 'paint' ? new THREE.MeshLambertMaterial({ color: '#ffffff' }) : mat.clone(), geo: mergeGeometries(geos) }));
  fleetCache[type] = { parts, length: car.length, width: car.width };
  return fleetCache[type];
}

export function buildFleet(parent, nav, plan, groundY) {
  const G = new THREE.Group(); parent.add(G);
  const Y = groundY;
  // 칸 바닥(아스팔트) + 흰 선: 한 덩어리
  const pave = [], line = [];
  const quad = (arr, p) => arr.push(p[0][0], 0, p[0][1], p[1][0], 0, p[1][1], p[2][0], 0, p[2][1], p[0][0], 0, p[0][1], p[2][0], 0, p[2][1], p[3][0], 0, p[3][1]);
  plan.stalls.forEach(st => {
    quad(pave, st.corners);
    const n = [-st.f[0], -st.f[1]];
    [-1, 1].forEach(k => {
      const cx = st.x + st.u[0] * k * STALL_W / 2, cz = st.z + st.u[1] * k * STALL_W / 2, hu = 0.05, hn = STALL_D / 2 - 0.1;
      quad(line, [[cx + st.u[0] * hu + n[0] * hn, cz + st.u[1] * hu + n[1] * hn], [cx - st.u[0] * hu + n[0] * hn, cz - st.u[1] * hu + n[1] * hn], [cx - st.u[0] * hu - n[0] * hn, cz - st.u[1] * hu - n[1] * hn], [cx + st.u[0] * hu - n[0] * hn, cz + st.u[1] * hu - n[1] * hn]]);
    });
  });
  const flatMesh = (arr, color, dy) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.position.y = Y + dy; m.receiveShadow = true; G.add(m); return m; };
  if (pave.length) flatMesh(pave, '#8f959d', 0.011);
  if (line.length) flatMesh(line, '#ffffff', 0.015);
  // 차: 종류별 InstancedMesh
  const byType = {};
  plan.stalls.forEach(st => { if (st.car) (byType[st.car.type] = byType[st.car.type] || []).push(st); });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  Object.entries(byType).forEach(([type, list]) => {
    const T = carParts(type);
    T.parts.forEach(p => {
      const im = new THREE.InstancedMesh(p.geo, p.mat, list.length);
      list.forEach((st, i) => { q.setFromAxisAngle(up, st.rot); m4.compose(new THREE.Vector3(st.x, Y, st.z), q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); if (p.key === 'paint') im.setColorAt(i, col.set(st.car.color)); });
      im.castShadow = p.key === 'paint'; im.receiveShadow = false; G.add(im);
    });
    list.forEach(st => {   // 차 자리는 못 지나감
      const hl = T.length / 2, hw = T.width / 2, f = st.f, s2 = [-f[1], f[0]];
      nav.blockPoly([[st.x + f[0] * hl + s2[0] * hw, st.z + f[1] * hl + s2[1] * hw], [st.x - f[0] * hl + s2[0] * hw, st.z - f[1] * hl + s2[1] * hw], [st.x - f[0] * hl - s2[0] * hw, st.z - f[1] * hl - s2[1] * hw], [st.x + f[0] * hl - s2[0] * hw, st.z + f[1] * hl - s2[1] * hw]]);
    });
  });
  return { group: G, count: plan.stalls.filter(s => s.car).length, stalls: plan.stalls.length };
}

// 지하주차장 입구: 길에서 안쪽으로 내려가는 경사로 + 양옆 벽 + 지붕 + 검은 입구 + 'P 지하주차장' 표지 · 높이 제한 막대
// 가끔 차 한 대가 길에서 들어와 땅속으로 내려간다
function rampSignTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d'); c.fillStyle = '#1c4f9c'; c.fillRect(0, 0, 512, 128);
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 46, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1c4f9c'; c.font = "bold 70px Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 64, 68);
  c.fillStyle = '#ffffff'; c.font = "bold 62px 'Jua', Arial, sans-serif"; c.fillText('지하주차장', 300, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function rampFloorTex() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const c = cv.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(1, '#9aa0a8'); g.addColorStop(0.45, '#4b5058'); g.addColorStop(0, '#0b0d10'); c.fillStyle = g; c.fillRect(0, 0, 64, 256);
  c.fillStyle = 'rgba(255,255,255,0.16)'; for (let y = 8; y < 256; y += 18) c.fillRect(0, y, 64, 4);   // 미끄럼 방지 홈
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function buildRamps(parent, nav, plan, groundY) {
  const Y = groundY, list = [];
  const wallM = L('#d6d1c7'), roofM = L('#5f8f6a'), darkM = new THREE.MeshBasicMaterial({ color: '#07090b' });
  const floorTex = rampFloorTex(), signTex = rampSignTex();
  plan.ramps.forEach(r => {
    const g = new THREE.Group(); parent.add(g);
    // 지역 좌표: +x = 길에서 안쪽(내려가는 방향), z = 폭. 원점 = 길 가장자리 가운데
    g.position.set(r.edge[0], Y, r.edge[1]); g.rotation.y = Math.atan2(-r.n[1], r.n[0]);
    const D = 9, Wd = 4.4;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.4, D).rotateZ(-Math.PI / 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: floorTex })); fl.position.set(D / 2, 0.02, 0); fl.receiveShadow = true; g.add(fl);   // 길 쪽은 밝고 안으로 갈수록 어두움
    [-1, 1].forEach(k => {   // 양옆 벽: 길 쪽은 낮고 안쪽으로 높아짐
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(D, 0), new THREE.Vector2(D, 2.9), new THREE.Vector2(0, 0.45)]);
      const w = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false }), wallM); w.position.set(0, 0, k * (Wd / 2) - (k > 0 ? 0.22 : 0)); w.castShadow = true; w.receiveShadow = true; g.add(w);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(D * 0.55, 0.18, Wd + 0.3), roofM); roof.position.set(D * 0.72, 2.98, 0); roof.castShadow = true; g.add(roof);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(Wd - 0.44, 2.9), darkM); back.rotation.y = -Math.PI / 2; back.position.set(D - 0.05, 1.45, 0); g.add(back);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(D * 0.5, Wd - 0.44), darkM); hole.rotation.x = -Math.PI / 2; hole.position.set(D * 0.74, 2.88, 0); g.add(hole);   // 지붕 밑은 어둡게
    // 높이 제한 막대(노랑·검정) + 표지판
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, Wd), new THREE.MeshLambertMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 16; const c = cv.getContext('2d'); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#212529' : '#fcc419'; c.fillRect(i * 16, 0, 16, 16); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })() }));
    bar.position.set(0.3, 2.35, 0); g.add(bar);
    [-1, 1].forEach(k => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.42, 8), L('#adb5bd')); p.position.set(0.3, 1.21, k * (Wd / 2 + 0.1)); g.add(p); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })); sign.rotation.y = -Math.PI / 2; sign.position.set(0.22, 2.85, 0); g.add(sign);
    const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85).rotateX(-Math.PI / 2), sign.material); sign2.position.set(D * 0.72, 3.08, 0); g.add(sign2);   // 지붕 위 (하늘에서 보임)
    // 길찾기: 벽과 안쪽은 막고 입구 앞만
    const toW = (lx, lz) => { const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return [g.position.x + lx * c + lz * s, g.position.z - lx * s + lz * c]; };
    nav.blockPoly([toW(1.5, -Wd / 2 - 0.3), toW(D + 0.3, -Wd / 2 - 0.3), toW(D + 0.3, Wd / 2 + 0.3), toW(1.5, Wd / 2 + 0.3)]);
    list.push({ root: g, stand: toW(-0.2, Wd / 2 + 0.9), look: toW(4, 0), toW, D });
  });
  // 들어가는 차 (가장 가까운 입구에서, 25초쯤마다)
  let mover = null, nextT = 6;
  const update = (t, dt, px, pz) => {
    if (!list.length) return;
    if (!mover && t > nextT) {
      const rp = list.map(r => ({ r, d: Math.hypot(r.root.position.x - px, r.root.position.z - pz) })).sort((a, b) => a.d - b.d)[0];
      if (rp.d < 45) {
        const types = ['sedan', 'suv', 'hatch'], car = makeCar(types[Math.floor(Math.random() * 3)], ['#f1f3f5', '#212529', '#868e96', '#1c3d6e'][Math.floor(Math.random() * 4)]);
        rp.r.root.add(car.root); car.root.position.set(-4, 0, 0); mover = { car, r: rp.r, x: -4 };
      }
      nextT = t + 25;
    }
    if (mover) {
      mover.x += dt * 2.4; const x = mover.x;
      mover.car.root.position.set(x, x > 0 ? -x * 0.3 : 0, 0); mover.car.root.rotation.z = x > 0 ? -0.29 : 0;   // 경사로를 따라 내려감
      if (x > mover.r.D + 2) { mover.r.root.remove(mover.car.root); mover.car.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); mover = null; }
    }
  };
  return { list, update };
}

// ─────────────────────────────── 나무 밑 도토리 · 밤 (주워서 주머니에) ───────────────────────────────
// 원점 = 땅, 실제보다 크게(약 15cm) 그려서 위에서도 보이게. NUT_INFO 는 주머니 창 이름
export const NUT_INFO = { acorn: { name: '도토리' }, chestnut: { name: '밤' } };
export function makeNut(kind) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  if (kind === 'acorn') {
    body.rotation.z = 1.35; body.position.y = 0.05;   // 옆으로 누운 도토리
    mk(body, new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshPhongMaterial({ color: '#b8692a', shininess: 60 }), 0, -0.01, 0, { s: [0.85, 1.25, 0.85] });
    mk(body, new THREE.SphereGeometry(0.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), L('#6e4a26'), 0, 0.03, 0, { s: [0.98, 0.75, 0.98] });   // 깍정이
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mk(body, new THREE.SphereGeometry(0.009, 5, 4), L('#5a3a1c'), Math.cos(a) * 0.04, 0.045 + (i % 2) * 0.008, Math.sin(a) * 0.04); }
    mk(body, new THREE.CylinderGeometry(0.006, 0.008, 0.03, 6), L('#5a3a1c'), 0, 0.075, 0);
    mk(body, new THREE.ConeGeometry(0.012, 0.02, 8), L('#7a3f12'), 0, -0.075, 0, { r: [Math.PI, 0, 0] });
  } else {
    body.position.y = 0.045;
    mk(body, new THREE.SphereGeometry(0.06, 18, 14), new THREE.MeshPhongMaterial({ color: '#6e3512', shininess: 90, specular: '#5a4030' }), 0, 0, 0, { s: [1, 0.78, 0.62] });
    mk(body, new THREE.SphereGeometry(0.045, 14, 8), L('#d9b38a'), 0, -0.035, 0, { s: [1.1, 0.35, 0.8] });                     // 아래 밝은 부분
    mk(body, new THREE.ConeGeometry(0.014, 0.03, 8), L('#d9b38a'), 0, 0.055, 0);                                               // 뾰족한 끝
    mk(body, new THREE.SphereGeometry(0.012, 6, 4), L('#c8a27c'), 0, 0.073, 0);
  }
  root.scale.setScalar(1.6);
  return { root, kind };
}
let NUT_THUMBS = null;
export function nutThumbs() {
  if (NUT_THUMBS) return NUT_THUMBS;
  NUT_THUMBS = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(200, 200, false);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#d8cfc4', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 1.8); dl.position.set(1, 2, 1.5); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10); cam.position.set(0.32, 0.38, 0.5); cam.lookAt(0, 0.07, 0);
    Object.keys(NUT_INFO).forEach(k => {
      const n = makeNut(k); sc.add(n.root); r.render(sc, cam); NUT_THUMBS[k] = r.domElement.toDataURL(); sc.remove(n.root);
      n.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    });
    r.dispose(); r.forceContextLoss();
  } catch { /* 그림 없이 */ }
  return NUT_THUMBS;
}
