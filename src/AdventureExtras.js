// 🐶🚗 유나의 모험: 단지 산책 친구(강아지·고양이) · 420동 앞 주차장과 차 (three.js 모델)
//  - 산책 친구: makePet(kind). 원점 = 발바닥 가운데, 앞이 +z. 목줄은 collar(목걸이 고리) 위치에 묶는다
//  - 차: makeCar(type, color). 옆모습 단면(앞이 +x)을 폭만큼 밀어 만든다. 아빠 차는 DAD_CAR(지금은 낡은 세단 'oldSedan', 파일럿 'pilot' 은 잠깐 숨김)
//    (혼다 파일럿 4세대 2023 은 makePilot 에서 실제 생김새대로 따로 만든다)
//  - buildParking: 420동 동쪽(집 창 쪽) 길 사이 주차장 칸 + 차들, 길찾기에서 차 자리를 막는다
import * as THREE from 'three';
import { COMPLEX, TRIP, inPoly, segDist, polyDist, paveMat, PAVE_M } from './AdventureOutdoor.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeStatic } from './advMerge.js';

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
    win: [[-1.85, 1.04], [0.85, 1.01], [0.2, 1.44], [-1.58, 1.45], [-1.8, 1.36]], ws: [5, 6], rw: [8, 9], pillars: [-0.55] },
  // 전기차: 매끈한 패스트백 · 그릴 없이 막힌 앞 · 앞 가로 조명 띠 · 파란 번호판
  ev: { W: 1.89, wheel: 0.36, axle: [-1.5, 1.5], ev: true,
    pts: [[-2.3, 0.3], [2.25, 0.3], [2.36, 0.45], [2.36, 0.8], [2.18, 0.9], [1.1, 1.04], [0.3, 1.56], [-1.3, 1.6], [-2.15, 1.34], [-2.34, 1.0], [-2.36, 0.52]],
    win: [[-1.98, 1.1], [1.0, 1.09], [0.28, 1.5], [-1.28, 1.54], [-1.98, 1.32]], ws: [5, 6], rw: [7, 8], pillars: [-0.45] },
  // 미니밴(승합): 길고 높은 상자 모양 · 미닫이 뒷문 레일
  minivan: { W: 1.99, wheel: 0.36, axle: [-1.55, 1.55], rails: true, slide: true,
    pts: [[-2.55, 0.3], [2.5, 0.3], [2.6, 0.45], [2.6, 0.9], [2.4, 1.0], [1.6, 1.12], [0.9, 1.78], [-2.35, 1.8], [-2.55, 1.62], [-2.6, 1.0], [-2.6, 0.52]],
    win: [[-2.4, 1.15], [1.45, 1.15], [0.85, 1.72], [-2.3, 1.73], [-2.45, 1.55]], ws: [5, 6], rw: [8, 9], pillars: [0.45, -0.95, -1.95] },
  // 경차: 짧고 높은 상자
  compact: { W: 1.6, wheel: 0.29, axle: [-1.2, 1.2],
    pts: [[-1.75, 0.28], [1.72, 0.28], [1.8, 0.4], [1.8, 0.72], [1.65, 0.82], [1.05, 0.95], [0.55, 1.55], [-1.6, 1.57], [-1.75, 1.4], [-1.8, 0.95], [-1.8, 0.5]],
    win: [[-1.65, 1.0], [0.95, 0.98], [0.5, 1.5], [-1.55, 1.51], [-1.68, 1.36]], ws: [5, 6], rw: [8, 9], pillars: [-0.35] },
  // 1톤 탑차: 낮은 앞 운전석 + 뒤 높은 짐칸 상자
  truck: { W: 1.74, wheel: 0.33, axle: [-1.25, 1.55], truck: true, mirrorY: 1.6, lampY: 0.82,
    pts: [[-2.6, 0.5], [2.4, 0.5], [2.5, 0.62], [2.5, 1.15], [2.38, 1.25], [2.22, 1.95], [1.3, 2.0], [1.2, 2.0], [1.2, 2.35], [-2.6, 2.35]],
    win: [[1.32, 1.3], [2.26, 1.3], [2.14, 1.86], [1.32, 1.9]], ws: [4, 5], rw: null, pillars: [] }
};
// 단지 차 종류 (아빠 차 파일럿은 단지에 딱 한 대: 아빠 칸에만)
export const FLEET_TYPES = ['sedan', 'sedan', 'sedan', 'suv', 'suv', 'suv', 'hatch', 'hatch', 'ev', 'ev', 'ev', 'minivan', 'minivan', 'compact', 'compact', 'truck'];
const shared = {};
const SM = (key, make) => shared[key] || (shared[key] = make());
function plateTex(text) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 64);
  c.strokeStyle = '#1f2937'; c.lineWidth = 5; c.strokeRect(3, 3, 250, 58);
  c.fillStyle = '#1f2937'; c.font = "bold 40px 'Paperlogy', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 35);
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
const PILOT_DOORS = { doors: { fl: [-1, -0.2, 1.14], rl: [-1, -1.32, -0.2], fr: [1, -0.2, 1.14], rr: [1, -1.32, -0.2] }, panel: [0.82, 0.8], glass: [1.46, 0.42], handleY: 1.07, hole: [1.08, 1.28], faceX: [0.38, -0.78], faceY: 1.47, faceS: 1, thirdX: -1.8 };
// 아빠 차 문 4개 · 좌석 그림 · 유리에 보이는 얼굴 (파일럿 · 세단 같이 씀). o: 문 자리 · 높이
function fitDoors(root, { HW, GW, paint, glass, gloss, chrome }, o) {
  // ── 문 4개 (앞 경첩, 열면 바깥으로) · 열린 문 안쪽(좌석) · 앉은 사람은 옆 유리에 얼굴이 보임 ──
  //  fl 운전석(왼쪽 앞, 차 기준 -z) · rl 운전석 뒤(카시트) · fr 조수석 · rr 조수석 뒤
  const DOORS = o.doors;
  const doors = {}, seats = {};
  const cardM = L('#5b6168', { side: THREE.DoubleSide });
  Object.entries(DOORS).forEach(([id, [k, x0, x1]]) => {
    const Ld = x1 - x0, front = id[0] === 'f';
    const pivot = new THREE.Group(); pivot.position.set(x1, 0, k * (HW + 0.03)); root.add(pivot); pivot.visible = false;
    const pb = (w, h, d, mat, x, y, z) => mk(pivot, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: false });
    pb(Ld, o.panel[1], 0.05, paint, -Ld / 2, o.panel[0], 0);                          // 바깥 판
    pb(Ld - 0.04, o.panel[1] - 0.06, 0.02, cardM, -Ld / 2, o.panel[0] + 0.01, -k * 0.035);         // 안쪽 판
    pb(Ld - 0.08, o.glass[1], 0.02, glass, -Ld / 2 - (front ? 0.1 : 0), o.glass[0], -k * 0.06);   // 유리
    pb(Ld - 0.02, 0.04, 0.05, gloss, -Ld / 2, o.glass[0] + o.glass[1] / 2 + 0.02, -k * 0.06);          // 유리 위 틀
    pb(0.04, o.glass[1] + 0.04, 0.05, gloss, -Ld + 0.03, o.glass[0], -k * 0.06);
    pb(0.2, 0.04, 0.04, chrome, -Ld + 0.3, o.handleY, k * 0.03);              // 손잡이
    // 문 자리(열렸을 때 보이는 차 안): 캔버스에 좌석 · 사람
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const hole = mk(root, new THREE.PlaneGeometry(Ld - 0.04, o.hole[1]), new THREE.MeshBasicMaterial({ map: tex }), (x0 + x1) / 2, o.hole[0], k * (HW + 0.012), { cast: false });
    if (k < 0) hole.rotation.y = Math.PI; hole.visible = false;
    if (k > 0) { tex.repeat.x = -1; tex.offset.x = 1; }   // 그림은 차 앞이 왼쪽: 오른쪽 문에서 보면 차 앞이 오른쪽이라 뒤집음
    // 옆 유리에 비치는 얼굴 (문이 닫혀도 누가 탔는지 보이게)
    const fcv = document.createElement('canvas'); fcv.width = 128; fcv.height = 128;
    const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace;
    const fx = front ? o.faceX[0] : o.faceX[1], fsz = (front ? 0.4 : 0.42) * o.faceS;
    const face = mk(root, new THREE.PlaneGeometry(fsz, fsz), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 0.85, depthWrite: false }), fx, o.faceY, k * (GW / 2 + 0.02), { cast: false });
    if (k < 0) face.rotation.y = Math.PI; face.visible = false;
    doors[id] = { pivot, k, open: 0 };
    seats[id] = { cv, tex, hole, fcv, ftex, face, front, who: null, child: id === 'rl', driver: id === 'fl' };
    drawSeat(seats[id]);
  });
  const setDoor = (id, v) => {
    const d = doors[id]; d.open = v; d.pivot.rotation.y = d.k * 1.15 * v; d.pivot.visible = v > 0.015;
    seats[id].hole.visible = v > 0.015;
  };
  // 3열 (트렁크 앞 쪽창): 문은 없고 쪽창에 얼굴만. tl = 3열 왼쪽(운전석 쪽) · tr = 3열 오른쪽
  [['tl', -1], ['tr', 1]].forEach(([id, k]) => {
    const fcv = document.createElement('canvas'); fcv.width = 128; fcv.height = 128;
    const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace;
    const face = mk(root, new THREE.PlaneGeometry(0.36 * o.faceS, 0.36 * o.faceS), new THREE.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 0.85, depthWrite: false }), o.thirdX, o.faceY, k * (GW / 2 + 0.02), { cast: false });
    if (k < 0) face.rotation.y = Math.PI; face.visible = false;
    seats[id] = { cv: null, fcv, ftex, face, front: false, who: null, child: false };
  });
  // child: 카시트가 그 자리에 있는지 (유나가 3열로 옮기면 카시트도 같이)
  const setSeat = (id, who, child) => { const st = seats[id]; st.who = who; if (child != null) st.child = child; drawSeat(st); st.face.visible = !!who; };
  return { setDoor, setSeat, doors };
}

function makePilot() {
  // 엔카 매물 사진(2023.08 파일럿 4세대 3.5 엘리트 AWD 흰색)을 보고 맞춤
  const root = new THREE.Group();
  const W = 1.99, HW = W / 2, GW = 1.8, R = 0.383, AX = [-1.335, 1.555];
  const paint = L('#fbfcfe'), gloss = L('#101316', { side: THREE.DoubleSide }), black = SM('black', () => L('#1d2228', { side: THREE.DoubleSide }));
  const glass = L('#1b2229', { side: THREE.DoubleSide }), chrome = L('#d5d9de'), dgray = L('#4a4f56'), skid = L('#8d939a');
  const head = L('#e7f5ff', { emissive: '#000000' }), tail = L('#8f1018', { emissive: '#000000' }), tailLed = L('#ff3b3b', { emissive: '#000000' });
  // 옆모습 모서리를 둥글게 (꼭짓점마다 반지름 rs[i])
  const rounded = (pts, rs) => {
    const sh = new THREE.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const k = Math.min(rs[i] || 0, la * 0.45, lb * 0.45);
      const p1 = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], p2 = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k];
      if (i === 0) sh.moveTo(p1[0], p1[1]); else sh.lineTo(p1[0], p1[1]);
      sh.quadraticCurveTo(p[0], p[1], p2[0], p2[1]);
    });
    sh.closePath(); return sh;
  };
  // 밀어 만든 몸통: 옆 모서리도 둥글게 (bevelOffset 으로 크기는 그대로)
  const ext = (pts, depth, bev, mat, rs, bs) => {
    const g = new THREE.ExtrudeGeometry(rs ? rounded(pts, rs) : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: depth - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bs || 0.04, bevelOffset: bs ? -bs : 0, bevelSegments: bs ? 6 : 3, curveSegments: 6 });
    g.translate(0, 0, -(depth - bev * 2) / 2); const m = mk(root, g, mat, 0, 0, 0); m.receiveShadow = true; return m;
  };
  const box = (w, h, d, mat, x, y, z, o) => mk(root, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: false, ...o });
  const both = (fn) => [-1, 1].forEach(fn);
  const sideShape = (pts, mat, z) => mk(root, new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat, 0, 0, z, { cast: false });
  const face = (pts, mat, x, back) => { const m = mk(root, new THREE.ShapeGeometry(new THREE.Shape(pts.map(([zz, y]) => new THREE.Vector2(zz, y)))), mat, x, 0, 0, { cast: false }); m.rotation.y = back ? -Math.PI / 2 : Math.PI / 2; return m; };
  // 몸통: 높은 보닛(앞 끝 1.14m) · 허리선 1.22m, 위 유리 부분은 안쪽으로 좁게
  ext([[-2.5, 0.33], [2.45, 0.33], [2.535, 0.46], [2.545, 1.1], [2.45, 1.15], [1.22, 1.21], [-2.4, 1.23], [-2.525, 1.15], [-2.535, 0.55]], W, 0.18, paint, [0.04, 0.1, 0.12, 0.14, 0.16, 0.3, 0.14, 0.12, 0.1], 0.12);
  ext([[1.28, 1.16], [0.28, 1.77], [0.05, 1.8], [-2.12, 1.77], [-2.43, 1.74], [-2.47, 1.62], [-2.5, 1.16]], GW, 0.1, paint, [0.02, 0.2, 0.3, 0.2, 0.16, 0.1, 0.02], 0.06);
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
    mk(root, new THREE.SphereGeometry(0.1, 16, 12), paint, 0.98, 1.33, k * (HW + 0.1), { s: [0.85, 0.72, 1.0] });   // 둥근 거울 몸체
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
  const DD = fitDoors(root, { HW, GW, paint, glass, gloss, chrome }, PILOT_DOORS);
  root.scale.x = 5.09 / 5.07;   // 실제 전장 5,090mm (단면은 5.07 기준으로 그림)
  return { root, setLights, length: 5.09, width: W, ...DD };
}

// 차 안 그림: 어두운 실내 + 좌석(운전석은 핸들, 운전석 뒤는 분홍 카시트) + 앉은 사람
function drawFace(c, who, cx, cy, r) {   // 위에서 아래로: 머리카락 · 얼굴 · 옷
  const gm = who === 'grandma', gp = who === 'grandpa', mom = who === 'mom' || gm, dad = who === 'dad' || gp;
  const hairC = gm || gp ? '#c8c8c8' : dad ? '#2b2622' : mom ? '#4a3426' : '#3b2a20';
  c.fillStyle = gm ? '#b197fc' : gp ? '#a9744f' : dad ? '#4dabf7' : mom ? '#ff8fab' : '#ffd43b';   // 옷 (makeParent · makeYuna 와 같은 색)
  c.beginPath(); c.ellipse(cx, cy + r * 1.9, r * 1.25, r * 0.95, 0, Math.PI, 0); c.fill();
  c.fillStyle = hairC;
  if (gm) { c.beginPath(); c.arc(cx, cy - r * 1.05, r * 0.45, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(cx, cy + r * 0.05, r * 1.15, r * 1.05, 0, 0, Math.PI * 2); c.fill(); }   // 쪽진 파마머리
  else if (mom) { c.beginPath(); c.ellipse(cx, cy + r * 0.35, r * 1.15, r * 1.35, 0, 0, Math.PI * 2); c.fill(); }
  if (!mom && !dad) [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 1.1, cy - r * 0.1, r * 0.42, 0, Math.PI * 2); c.fill(); });   // 양 갈래
  c.fillStyle = '#ffe0c7'; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = hairC;
  c.beginPath(); c.arc(cx, cy - r * 0.12, r * 1.04, Math.PI * 1.05, Math.PI * 1.95); c.fill();
  if (gp) { c.strokeStyle = '#495057'; c.lineWidth = Math.max(2, r * 0.07); [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.38, cy + r * 0.12, r * 0.24, 0, Math.PI * 2); c.stroke(); }); }   // 할아버지 안경
  c.fillStyle = '#2b1d16'; [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.36, cy + r * 0.12, r * 0.12, 0, Math.PI * 2); c.fill(); });
  c.fillStyle = 'rgba(251,113,133,0.55)'; [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.58, cy + r * 0.42, r * 0.17, 0, Math.PI * 2); c.fill(); });
  c.strokeStyle = '#e11d48'; c.lineWidth = Math.max(2, r * 0.08); c.beginPath(); c.arc(cx, cy + r * 0.38, r * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  if (!mom && !dad) { c.fillStyle = '#f472b6'; [-1, 1].forEach(k => { c.beginPath(); c.arc(cx + k * r * 0.85, cy - r * 0.55, r * 0.16, 0, Math.PI * 2); c.fill(); }); }
}
function drawSeat(st) {
  if (!st.cv) { drawSeatFace(st); return; }   // 3열: 쪽창 얼굴만
  const c = st.cv.getContext('2d'), W2 = 256;
  c.fillStyle = '#2f3439'; c.fillRect(0, 0, W2, W2);
  c.fillStyle = '#23272b'; c.fillRect(0, 196, W2, 60);                                   // 바닥
  c.fillStyle = '#3c4248'; c.fillRect(0, 0, W2, 22);                                     // 천장
  c.fillStyle = '#495057'; c.fillRect(20, 46, 150, 70);                                  // 창 아래 실내 (차 뒤쪽 = 오른쪽)
  // 좌석 (뒤로 기운 등받이 + 방석)
  c.fillStyle = st.child ? '#4a4f55' : '#3a3f45';
  c.beginPath(); c.moveTo(150, 60); c.lineTo(200, 60); c.lineTo(210, 190); c.lineTo(160, 190); c.closePath(); c.fill();
  c.fillRect(70, 170, 140, 30);
  if (st.child) {   // 분홍 카시트 (등받이 · 날개 · 방석 · 벨트)
    c.fillStyle = '#f06595'; c.beginPath(); if (c.roundRect) c.roundRect(110, 52, 82, 136, 26); else c.rect(110, 52, 82, 136); c.fill();
    c.fillStyle = '#faa2c1'; c.beginPath(); if (c.roundRect) c.roundRect(122, 68, 58, 104, 18); else c.rect(122, 68, 58, 104); c.fill();
    c.fillStyle = '#f06595'; c.fillRect(96, 150, 104, 34);
  }
  if (st.front) {   // 운전석·조수석: 앞쪽(왼쪽)에 대시보드 (운전석은 핸들)
    c.fillStyle = '#1f2328'; c.fillRect(0, 96, 52, 104);
  }
  if (st.who) {
    const child = st.who === 'yuna';
    drawFace(c, st.who, child ? 151 : 160, child ? 104 : 86, child ? 30 : 34);
    if (child) { c.strokeStyle = '#343a40'; c.lineWidth = 6; c.beginPath(); c.moveTo(126, 128); c.lineTo(176, 168); c.moveTo(176, 128); c.lineTo(126, 168); c.stroke(); c.fillStyle = '#adb5bd'; c.fillRect(144, 140, 14, 14); }   // 카시트 벨트
  }
  if (st.driver) {   // 핸들 (사람 앞에)
    c.strokeStyle = '#111418'; c.lineWidth = 12; c.beginPath(); c.ellipse(84, 112, 22, 40, 0, 0, Math.PI * 2); c.stroke();
  }
  st.tex.needsUpdate = true;
  drawSeatFace(st);
}
function drawSeatFace(st) {
  const f = st.fcv.getContext('2d'); f.clearRect(0, 0, 128, 128);
  if (st.who) { if (st.who === 'yuna') { f.fillStyle = 'rgba(240,101,149,0.8)'; f.fillRect(30, 20, 68, 108); } drawFace(f, st.who, 64, 58, 30); }
  st.ftex.needsUpdate = true;
}

// ── 아빠 차 (지금): 오래된 흰색 세단 '똥차' — 누렇게 바랜 흰색, 녹 · 찌그러진 곳 · 짝짝이 휠캡 · 범퍼 테이프 · 누렇게 바랜 전조등 ──
//  파일럿은 잠깐 숨김: DAD_CAR 를 'pilot' 으로 바꾸면 돌아온다. 문 · 좌석 · 얼굴은 fitDoors 를 같이 쓴다
export const DAD_CAR = 'oldSedan';
const SEDAN_DOORS = { doors: { fl: [-1, -0.15, 0.95], rl: [-1, -1.2, -0.15], fr: [1, -0.15, 0.95], rr: [1, -1.2, -0.15] }, panel: [0.65, 0.64], glass: [1.18, 0.33], handleY: 0.9, hole: [0.86, 1.12], faceX: [0.32, -0.68], faceY: 1.18, faceS: 0.85, thirdX: -1.42 };
function makeOldSedan() {
  const root = new THREE.Group();
  const W = 1.76, HW = W / 2, GW = 1.62, R = 0.31, AX = [-1.33, 1.36];
  const paint = L('#efede8'), glass = L('#2a333c', { side: THREE.DoubleSide }), gloss = L('#22262b', { side: THREE.DoubleSide }), chrome = L('#b8bec5');
  const black = SM('black', () => L('#1d2228', { side: THREE.DoubleSide })), rust = L('#8a4b25'), rust2 = L('#a8612f'), prim = L('#8f959b'), tape = L('#aeb4ba');
  const head = L('#f3dc9c', { emissive: '#000000' }), tail = L('#b3262b', { emissive: '#000000' });
  const box = (w, h, d, mat, x, y, z, o) => mk(root, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: false, ...o });
  const both = (fn) => [-1, 1].forEach(fn);
  // 몸통: 옆모습(트렁크가 따로 튀어나온 세단)을 폭만큼 민다
  const pts = [[-2.33, 0.3], [2.28, 0.3], [2.37, 0.42], [2.37, 0.78], [2.2, 0.85], [0.95, 0.97], [0.25, 1.4], [-1.05, 1.42], [-1.68, 1.0], [-2.28, 0.95], [-2.36, 0.55]];
  { const BT = 0.07, g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: W - BT * 2, bevelEnabled: true, bevelThickness: BT, bevelSize: 0.05, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -(W - BT * 2) / 2); const m = mk(root, g, paint, 0, 0, 0); m.receiveShadow = true; }
  // 옆 유리 + 기둥
  const winGeo = new THREE.ShapeGeometry(new THREE.Shape([[-1.58, 1.0], [0.88, 1.0], [0.22, 1.35], [-1.0, 1.36]].map(([x, y]) => new THREE.Vector2(x, y))));
  both(k => { mk(root, winGeo, glass, 0, 0, k * (HW + 0.004), { cast: false }); box(0.1, 0.36, 0.01, paint, -0.15, 1.18, k * (HW + 0.008)); });
  // 앞 · 뒤 유리
  const slab = (a, b, w) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const m = box(len * 0.92, 0.02, w, glass, (a[0] + b[0]) / 2 + Math.sin(ang) * 0.055, (a[1] + b[1]) / 2 - Math.cos(ang) * 0.055, 0); m.rotation.z = ang; };
  slab(pts[5], pts[6], W * 0.86); slab(pts[7], pts[8], W * 0.84);
  // 옆: 문 틈 · 손잡이 · 고무 띠 · 녹 · 찌그러진 앞 펜더 · 뒷문 한 짝은 다른 색(바꿔 단 중고 문)
  both(k => {
    const zs = k * (HW + 0.006);
    [[0.95, 0.34, 0.97], [-0.15, 0.34, 0.98], [-1.2, 0.36, 0.98]].forEach(([x, y0, y1]) => box(0.012, y1 - y0, 0.01, gloss, x, (y0 + y1) / 2, zs));
    [0.6, -0.5].forEach(x => box(0.18, 0.04, 0.03, chrome, x, 0.9, k * (HW + 0.015)));
    box(3.3, 0.05, 0.02, black, -0.1, 0.55, zs);                               // 옆 고무 몰딩
    box(0.22, 0.05, 0.012, rust, AX[0] + 0.38, 0.36, k * (HW + 0.009));        // 휠 아치 옆 녹
    box(0.1, 0.07, 0.012, rust2, AX[1] - 0.42, 0.4, k * (HW + 0.009));
    box(0.3, 0.035, 0.012, rust, 0.4, 0.34, k * (HW + 0.009));                 // 문 아래 녹
  });
  box(0.98, 0.6, 0.012, prim, -0.67, 0.66, -(HW + 0.009));                     // 운전석 뒷문: 회색 짝짝이
  { const d = mk(root, new THREE.SphereGeometry(0.16, 12, 8), L('#d6d3cb'), 1.55, 0.72, HW - 0.1, { s: [1.3, 0.8, 0.35], cast: false }); d.renderOrder = 1; }   // 조수석 앞 펜더 찌그러짐
  // 지붕 안테나 (낚싯대처럼 긴 것)
  mk(root, new THREE.CylinderGeometry(0.006, 0.01, 0.8, 5), black, -1.0, 1.8, -0.5, { r: [0, 0, 0.35], cast: false });
  // 앞: 크롬 가로 그릴 · 누렇게 바랜 네모 전조등 · 번호판 · 범퍼
  const FX = 2.41;
  box(0.04, 0.18, 0.9, gloss, FX, 0.66, 0);
  for (let y = 0.6; y < 0.74; y += 0.045) box(0.045, 0.012, 0.86, chrome, FX + 0.005, y, 0);
  both(k => { box(0.04, 0.14, 0.34, head, FX - 0.01, 0.68, k * 0.66); box(0.03, 0.08, 0.08, L('#ffa94d'), FX - 0.015, 0.6, k * 0.84); });
  box(0.08, 0.14, W + 0.02, L('#a9adb1'), FX - 0.02, 0.42, 0);                 // 바랜 앞 범퍼
  const plate = new THREE.MeshBasicMaterial({ map: plateTex('아빠 차') });
  { const p = mk(root, new THREE.PlaneGeometry(0.5, 0.12), plate, FX + 0.03, 0.44, 0, { cast: false }); p.rotation.y = Math.PI / 2; }
  // 뒤: 미등(한쪽은 금 가서 테이프) · 번호판 · 범퍼 테이프 · 머플러
  const BX = -2.40;
  both(k => box(0.04, 0.16, 0.42, tail, BX + 0.01, 0.8, k * 0.6));
  box(0.045, 0.03, 0.3, tape, BX - 0.002, 0.82, 0.6, { r: [0.5, 0, 0] }); box(0.045, 0.03, 0.3, tape, BX - 0.002, 0.8, 0.6, { r: [-0.5, 0, 0] });
  { const p = mk(root, new THREE.PlaneGeometry(0.5, 0.12), plate, BX - 0.01, 0.62, 0, { cast: false }); p.rotation.y = -Math.PI / 2; }
  box(0.08, 0.14, W + 0.02, L('#a9adb1'), BX + 0.02, 0.42, 0);
  [0.3, 0.5].forEach(zz => box(0.09, 0.04, 0.22, tape, BX + 0.0, 0.43, zz, { r: [0, 0, 0.2] }));    // 범퍼 덕테이프
  box(0.2, 0.06, 0.06, rust, BX - 0.05, 0.3, -0.55);                           // 녹슨 머플러
  // 사이드미러
  both(k => box(0.14, 0.1, 0.14, black, 0.85, 1.04, k * (HW + 0.08)));
  // 바퀴: 검은 철제 휠 + 플라스틱 휠캡 (하나는 빠져 있음)
  const tire = SM('tire', () => L('#202326')), well = SM('well', () => new THREE.MeshBasicMaterial({ color: '#15181b', side: THREE.DoubleSide }));
  AX.forEach((ax, i) => both(k => {
    const zc = k * (HW - 0.1);
    mk(root, new THREE.CylinderGeometry(R, R, 0.22, 20), tire, ax, R, zc, { r: [Math.PI / 2, 0, 0] });
    const lost = i === 0 && k < 0;
    mk(root, new THREE.CylinderGeometry(R * 0.6, R * 0.6, 0.02, 16), lost ? L('#2b2f33') : chrome, ax, R, zc + k * 0.11, { r: [Math.PI / 2, 0, 0], cast: false });
    if (lost) for (let s2 = 0; s2 < 5; s2++) { const a = s2 * Math.PI * 2 / 5; mk(root, new THREE.CylinderGeometry(0.018, 0.018, 0.02, 6), rust2, ax + Math.cos(a) * 0.1, R + Math.sin(a) * 0.1, zc + k * 0.122, { r: [Math.PI / 2, 0, 0], cast: false }); }
    else for (let s2 = 0; s2 < 6; s2++) box(0.03, R * 1.0, 0.01, L('#8f959b'), ax, R, zc + k * 0.124, { r: [0, 0, s2 * Math.PI / 6] });
    const wl = mk(root, new THREE.CircleGeometry(R + 0.05, 20, 0, Math.PI), well, ax, R - 0.02, k * (HW + 0.003), { cast: false }); if (k < 0) wl.rotation.y = Math.PI;
  }));
  const setLights = (on) => { head.emissive.set(on ? '#fff3bf' : '#000000'); tail.emissive.set(on ? '#ff6b6b' : '#000000'); };
  const DD = fitDoors(root, { HW, GW, paint, glass, gloss, chrome }, SEDAN_DOORS);
  return { root, setLights, length: 4.73, width: W, ...DD };
}

export function makeCar(type, color) {
  if (type === 'pilot') return makePilot();
  if (type === 'oldSedan') return makeOldSedan();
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
  slab(P.ws, 0.88); if (P.rw) slab(P.rw, 0.84);
  const front = P.pts[2][0], rear = P.pts[P.pts.length - 1][0], roofY = P.pts[6][1];
  if (P.truck) {   // 짐칸 상자 뒤 문 틈 · 아래 검은 뼈대
    mk(root, new THREE.BoxGeometry(0.02, 1.7, 0.012), black, rear - 0.005, 1.45, 0, { cast: false }).rotation.y = Math.PI / 2;
    mk(root, new THREE.BoxGeometry(3.6, 0.16, W * 0.7), black, -0.6, 0.42, 0, { cast: false });
    side(0.006, (k, z) => mk(root, new THREE.BoxGeometry(3.7, 0.04, 0.01), SM('bar', () => L('#3b4148')), -0.72, 2.2, z, { cast: false }));
  }
  if (P.slide) side(0.006, (k, z) => mk(root, new THREE.BoxGeometry(1.5, 0.025, 0.012), black, -1.25, 1.17, z, { cast: false }));   // 미닫이문 레일
  // 바퀴 + 휠 아치(검은 반원)
  P.axle.forEach(ax => side(0, (k) => {
    const zc = k * (W / 2 - 0.1);
    mk(root, new THREE.CylinderGeometry(P.wheel, P.wheel, 0.24, 20), tire, ax, P.wheel, zc, { r: [Math.PI / 2, 0, 0] });
    mk(root, new THREE.CylinderGeometry(P.wheel * 0.62, P.wheel * 0.62, 0.02, 16), rim, ax, P.wheel, zc + k * 0.115, { r: [Math.PI / 2, 0, 0], cast: false });
    for (let s = 0; s < 5; s++) mk(root, new THREE.BoxGeometry(0.035, P.wheel * 1.1, 0.01), SM('spoke', () => L('#868e96')), ax, P.wheel, zc + k * 0.128, { r: [0, 0, s * Math.PI * 2 / 5], cast: false });
    const wl = mk(root, new THREE.CircleGeometry(P.wheel + 0.05, 20, 0, Math.PI), well, ax, P.wheel - 0.02, k * (W / 2 + 0.003), { cast: false }); if (k < 0) wl.rotation.y = Math.PI;
    if (pilot || type === 'suv' || type === 'minivan') { const ar = mk(root, new THREE.RingGeometry(P.wheel + 0.05, P.wheel + 0.13, 20, 1, 0, Math.PI), black, ax, P.wheel - 0.02, k * (W / 2 + 0.006), { cast: false }); if (k < 0) ar.rotation.y = Math.PI; }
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
  } else if (P.ev) {   // 그릴 없음: 앞 가로 조명 띠 + 아래 검은 띠
    mk(root, new THREE.BoxGeometry(0.04, 0.035, W * 0.86), head, fz - 0.03, 0.8, 0, { cast: false });
    mk(root, new THREE.BoxGeometry(0.04, 0.1, W * 0.6), black, fz - 0.03, 0.4, 0, { cast: false });
  } else {
    const ly = P.lampY || 0.72;
    mk(root, new THREE.BoxGeometry(0.04, 0.16, W * 0.5), black, fz - 0.02, ly - 0.14, 0);
    side(0, (k) => mk(root, new THREE.BoxGeometry(0.05, 0.1, 0.36), head, fz - 0.04, ly, k * (W / 2 - 0.28), { cast: false }));
  }
  const plateM = pilot ? new THREE.MeshBasicMaterial({ map: plateTex('아빠 차') }) : P.ev ? SM('plateEV', () => L('#74c0fc')) : SM('plate', () => L('#f1f3f5'));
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
  side(0.1, (k, z) => mk(root, new THREE.BoxGeometry(0.16, 0.12, 0.16), pilot ? black : paint, mx, P.mirrorY || 1.14, z));
  if (P.rails) side(-0.2, (k, z) => mk(root, new THREE.BoxGeometry(P.pts[6][0] - P.pts[7][0] - 0.3, 0.04, 0.05), black, (P.pts[6][0] + P.pts[7][0]) / 2, roofY + 0.04, z, { cast: false }));
  // 불 깜빡이기 (아빠 차가 인사)
  const setLights = (on) => { head.emissive.set(on ? '#fff3bf' : '#000000'); tail.emissive.set(on ? '#ff6b6b' : '#000000'); };
  return { root, setLights, length: front - rear, width: W };
}

// ─────────────────────────────── 주차장 ───────────────────────────────
// x0~x1 (후면주차: 차 뒤가 x0 = 건물 쪽), stalls = [[za, zb], ...] 칸, gap = [za, zb] 사람 다니는 길, dad = 아빠 차 칸 번호
export function buildParking(parent, nav, { x0, x1, groundY, stalls, gap, walk, dad, empty = [], seed = 7 }) {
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
  const TYPES = FLEET_TYPES.filter(t => t !== 'truck');
  const cars = []; let dadCar = null, dadRect = null;
  stalls.forEach(([za, zb], i) => {
    const zc = (za + zb) / 2;
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 1.4), SM('stop', () => L('#f1f3f5'))); stop.position.set(x0 + 0.35, Y + 0.05, zc); G.add(stop);
    const isDad = i === dad;
    if (!isDad && (R() < 0.22 || empty.includes(i))) return;   // 빈칸 (empty: 엄마가 차 오른쪽 문으로 타러 가는 칸)
    const type = isDad ? DAD_CAR : TYPES[Math.floor(R() * TYPES.length)], car = makeCar(type, isDad ? '#f8f9fa' : COLORS[Math.floor(R() * COLORS.length)]);
    const cx = x0 + 0.5 + car.length / 2;
    mergeStatic(car.root);   // 차 한 대가 조각 수십~수백 개 (파일럿은 485개) → 재질별 한 덩어리 (문 · 얼굴처럼 숨겨 둔 것은 그대로)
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
    c.fillStyle = '#e64980'; c.font = "bold 50px 'Paperlogy', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('💗 아빠 차', 128, 52);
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
  const roads = CXd.roads.filter(r => !r.tunnel && r.w >= 5 && r.pts.filter(p => inPoly(p[0], p[1], bd)).length / r.pts.length > 0.5);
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
  // 보도: 단지 안 찻길 양옆. 주차 칸이 있으면 칸 바깥(차 뒤)에, 없으면 길 바로 옆에 폭 1.6m
  const WALK_W = 1.6, walks = [];
  segs.filter(sg => roads.includes(allRoads[sg.ri])).forEach(sg => {
    const L = Math.hypot(sg.b[0] - sg.a[0], sg.b[1] - sg.a[1]); if (L < 2) return;
    const u = [(sg.b[0] - sg.a[0]) / L, (sg.b[1] - sg.a[1]) / L], n = [-u[1], u[0]];
    const mine = stalls.filter(o => o.sg === sg);
    const n2 = Math.max(1, Math.round(L / STALL_W)), step = L / n2;
    for (let i = 0; i < n2; i++) for (const side of [-1, 1]) {
      const s = step * (i + 0.5), m = [sg.a[0] + u[0] * s, sg.a[1] + u[1] * s];
      const behind = mine.some(o => o.side === side && Math.abs((o.x - sg.a[0]) * u[0] + (o.z - sg.a[1]) * u[1] - s) < STALL_W * 0.75);
      const base = sg.w / 2 + (behind ? 0.3 + STALL_D + 0.05 : 0.05), d = base + WALK_W / 2;
      const cx = m[0] + n[0] * side * d, cz = m[1] + n[1] * side * d;
      const cs = rect(cx, cz, u, n, step / 2 + 0.05, WALK_W / 2);
      let ok = true;
      for (const [x, z] of [...cs, [cx, cz]]) {
        if (!inPoly(x, z, bd) || inEx(x, z)) { ok = false; break; }
        if (solids.some(sp => polyDist(x, z, sp) < 0.2)) { ok = false; break; }
        if (segs.some(o => o !== sg && segDist(x, z, o.a, o.b) < o.w / 2 - 0.05)) { ok = false; break; }
      }
      if (!ok) continue;
      if (rampRects.some(rr => inPoly(cx, cz, rr))) continue;
      if (stalls.some(o => Math.abs(o.x - cx) < 4 && Math.abs(o.z - cz) < 4 && (inPoly(cx, cz, o.corners) || cs.some(([x, z]) => inPoly(x, z, o.corners))))) continue;
      walks.push(cs);
    }
  });
  const COLORS = [['#f1f3f5', 30], ['#f8f9fa', 8], ['#212529', 22], ['#868e96', 14], ['#ced4da', 10], ['#495057', 6], ['#1c3d6e', 4], ['#7b2d26', 3], ['#2f4858', 2], ['#a5d8ff', 1]];
  const tot = COLORS.reduce((a, c) => a + c[1], 0);
  const pick = () => { let r = R() * tot; for (const [c, w] of COLORS) { if ((r -= w) < 0) return c; } return COLORS[0][0]; };
  stalls.forEach(st => { if (R() < 0.82) { const type = FLEET_TYPES[Math.floor(R() * FLEET_TYPES.length)]; st.car = { type, color: type === 'truck' && R() < 0.6 ? '#e9ecef' : pick() }; } });
  const boxes = [...stalls.map(s => bboxOf2(s.corners)), ...rampRects.map(bboxOf2), ...walks.map(bboxOf2)];
  return { stalls, ramps, boxes, walks };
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
  // 보도 (보도블럭 무늬는 땅 좌표 그대로)
  if (plan.walks && plan.walks.length) {
    const wp = []; plan.walks.forEach(c => quad(wp, c));
    const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    const uv = []; for (let i = 0; i < wp.length; i += 3) uv.push(wp[i] / PAVE_M, wp[i + 2] / PAVE_M);
    gw.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gw.computeVertexNormals();
    const mw = new THREE.Mesh(gw, paveMat()); mw.position.y = Y + 0.008; mw.receiveShadow = true; G.add(mw);
  }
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
  c.fillStyle = '#ffffff'; c.font = "bold 62px 'Paperlogy', Arial, sans-serif"; c.fillText('지하주차장', 300, 68);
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
        const types = FLEET_TYPES.filter(t => t !== 'truck'), car = makeCar(types[Math.floor(Math.random() * types.length)], ['#f1f3f5', '#212529', '#868e96', '#1c3d6e'][Math.floor(Math.random() * 4)]);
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

// ─────────────────────────────── 상가 · 어린이집 · 관리사무소 · 정문 차단기 ───────────────────────────────
// OpenStreetMap 건물(주소)로 찾음: 번영로 330 = 정문 옆 상가(세븐일레븐), 344 = 관리사무소, 346 = 한라어린이집(관리사무소 옆)
// 상가 가게 이름은 세븐일레븐만 실제, 나머지는 지어낸 동네 가게
export const LANDMARKS = { shop: [76.4, 113.8], office: [5.3, 227.3], daycare: [-12.9, 236.7] };
// 정문(상가 앞, 단지 안 길 z=100 이 동쪽 큰길 x=94 와 만나는 곳): 나가는 길 1칸(상가 쪽, 남쪽 +z) · 들어오는 길 2칸(상가 반대쪽)
// 우리나라는 오른쪽 통행: 동쪽(+x)으로 나가는 차는 남쪽, 서쪽(-x)으로 들어오는 차는 북쪽 차로
export const GATE = {
  x: 87.0,
  lanes: [{ id: 'out', z0: 100.75, z1: 103.65, dir: 1, unit: 103.95 }, { id: 'inA', z0: 97.3, z1: 100.05, dir: -1, unit: 100.4 }, { id: 'inB', z0: 93.9, z1: 96.85, dir: -1, unit: 97.08 }],
  islands: [[85.7, 100.05, 89.3, 100.75], [86.2, 96.85, 88.4, 97.3]],
  pad: [[76, 97.5], [82, 93.4], [92.6, 93.4], [92.6, 104.25], [82, 104.25], [76, 102.5]],
  clear: [74, 91.5, 93.5, 105.4]   // 주차 칸 · 나무를 두지 않는 곳
};
function canvasT(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
const rr = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const SHOPS = [
  { name: '세븐일레븐', brand: '7eleven', bg: '#ffffff', fg: '#008061', awn: null },
  { name: '한라 부동산', bg: '#1c4f9c', fg: '#ffffff', awn: '#4dabf7' },
  { name: '미소 미용실', bg: '#f783ac', fg: '#ffffff', awn: '#fcc2d7' },
  { name: '튼튼 태권도', bg: '#e03131', fg: '#ffffff', awn: '#ffe066' },
  { name: '도레미 피아노', bg: '#5f3dc4', fg: '#ffffff', awn: '#b197fc' },
  { name: '반짝 세탁소', bg: '#1098ad', fg: '#ffffff', awn: '#99e9f2' },
  { name: '동네 빵집', bg: '#a0522d', fg: '#fff4e6', awn: '#ffd8a8' },
  { name: '행복 약국', bg: '#2f9e44', fg: '#ffffff', awn: '#b2f2bb' },
  { name: '바삭 치킨', bg: '#f59f00', fg: '#3d2600', awn: '#e03131' },
  { name: '새싹 문구', bg: '#74b816', fg: '#ffffff', awn: '#d8f5a2' }
];
// 세븐일레븐 실제 간판: 흰 바탕 + 왼쪽 7-ELEVEn 로고(주황·빨강·초록 띠 위에 초록 7, 빨간 ELEVEn) + 아래로 이어지는 주황·빨강·초록 띠
function draw711(c, x, y, s) {   // 로고 한 변 s 의 정사각형
  c.fillStyle = '#ffffff'; rr(c, x, y, s, s, s * 0.08); c.fill();
  const bh = s * 0.2, by = y + s * 0.2;
  [['#f58220', 0], ['#ee1c25', 1], ['#008061', 2]].forEach(([col, i]) => { c.fillStyle = col; c.fillRect(x + s * 0.04, by + i * bh, s * 0.92, bh); });
  // 큰 7 (초록, 흰 테두리)
  c.save(); c.translate(x + s * 0.5, y + s * 0.5);
  c.beginPath(); c.moveTo(-s * 0.3, -s * 0.42); c.lineTo(s * 0.3, -s * 0.42); c.lineTo(s * 0.3, -s * 0.28); c.lineTo(-s * 0.02, s * 0.44); c.lineTo(-s * 0.2, s * 0.44); c.lineTo(s * 0.1, -s * 0.26); c.lineTo(-s * 0.3, -s * 0.26); c.closePath();
  c.lineJoin = 'round'; c.lineWidth = s * 0.07; c.strokeStyle = '#ffffff'; c.stroke(); c.fillStyle = '#008061'; c.fill();
  c.restore();
  // ELEVEn (빨강, 흰 테두리): 마지막 n 만 소문자
  c.font = `900 ${Math.round(s * 0.2)}px Arial Black, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = s * 0.06; c.strokeStyle = '#ffffff'; c.strokeText('ELEVEn', x + s * 0.5, y + s * 0.52); c.fillStyle = '#ee1c25'; c.fillText('ELEVEn', x + s * 0.5, y + s * 0.52);
}
function shopTex(sp) {
  if (sp.brand === '7eleven') return canvasT(256, 192, (c) => {
    c.fillStyle = '#e9e2d6'; c.fillRect(0, 0, 256, 192);
    c.fillStyle = '#ffffff'; c.fillRect(4, 4, 248, 56);
    draw711(c, 8, 6, 52);
    c.fillStyle = '#008061'; c.font = "bold 30px 'Paperlogy', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('세븐일레븐', 160, 30);
    [['#f58220', 0], ['#ee1c25', 1], ['#008061', 2]].forEach(([col, i]) => { c.fillStyle = col; c.fillRect(4, 60 + i * 5, 248, 5); });
    const gy = 80;
    c.fillStyle = '#9cc3e0'; c.fillRect(10, gy, 236, 192 - gy - 6);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(20, gy + 8); c.lineTo(60, gy + 8); c.lineTo(30, 180); c.lineTo(20, 180); c.fill();
    c.strokeStyle = '#495057'; c.lineWidth = 5; c.strokeRect(10, gy, 236, 192 - gy - 6);
    c.fillStyle = '#7ba7c7'; c.fillRect(150, gy + 4, 60, 192 - gy - 12); c.strokeRect(150, gy + 4, 60, 192 - gy - 12);
    c.fillStyle = '#adb5bd'; c.fillRect(155, gy + 50, 6, 26);
    draw711(c, 40, gy + 22, 44);   // 유리창 로고 스티커
    c.fillStyle = '#008061'; c.font = "bold 16px 'Paperlogy', Arial, sans-serif"; c.fillText('24시간', 62, gy + 82);
  });
  return canvasT(256, 192, (c) => {
    c.fillStyle = '#e9e2d6'; c.fillRect(0, 0, 256, 192);
    // 간판
    c.fillStyle = sp.bg; c.fillRect(4, 6, 248, 44);
    if (sp.stripes) sp.stripes.forEach((col, i) => { c.fillStyle = col; c.fillRect(4, 40 + i * 4, 248, 4); });
    c.fillStyle = sp.fg; c.font = "bold 30px 'Paperlogy', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(sp.name, 128, sp.stripes ? 25 : 29);
    // 차양
    if (sp.awn) for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : sp.awn; c.beginPath(); c.moveTo(4 + i * 31, 54); c.lineTo(35 + i * 31, 54); c.lineTo(35 + i * 31, 70); c.arc(19.5 + i * 31, 70, 15.5, 0, Math.PI); c.closePath(); c.fill(); }
    // 유리창 + 문
    const gy = sp.awn ? 84 : 64;
    c.fillStyle = '#9cc3e0'; c.fillRect(10, gy, 236, 192 - gy - 6);
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.moveTo(20, gy + 8); c.lineTo(60, gy + 8); c.lineTo(30, 180); c.lineTo(20, 180); c.fill();
    c.strokeStyle = '#495057'; c.lineWidth = 5; c.strokeRect(10, gy, 236, 192 - gy - 6);
    c.fillStyle = '#7ba7c7'; c.fillRect(150, gy + 4, 60, 192 - gy - 12); c.strokeRect(150, gy + 4, 60, 192 - gy - 12);
    c.fillStyle = '#adb5bd'; c.fillRect(155, gy + 50, 6, 26);
    if (sp.sub) { c.fillStyle = '#0b7a3b'; c.font = "bold 18px 'Paperlogy', Arial, sans-serif"; c.fillText(sp.sub, 78, gy + 22); }
  });
}
function signTex(text, bg, fg, rainbow) {
  return canvasT(512, 128, (c) => {
    rr(c, 4, 4, 504, 120, 30); c.fillStyle = bg; c.fill();
    if (rainbow) ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => { c.fillStyle = col; c.fillRect(30 + i * 75, 104, 75, 12); });
    c.fillStyle = fg; c.font = "bold 66px 'Paperlogy', Arial, sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, rainbow ? 56 : 66);
  });
}
// 건물 둘레 벽: 바깥쪽 법선(nx, nz)과 길이
function wallsOf(pts) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    let n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (inPoly(m[0] + n[0] * 0.3, m[1] + n[1] * 0.3, pts)) n = [-n[0], -n[1]];
    out.push({ a, b, L, n, m, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] });
  }
  return out;
}
export function buildLandmarks(parent, OUT, groundY) {
  const Y = groundY, taps = [];
  const find = (c) => OUT.buildings.filter(b => !b.name || !/동$/.test(b.name)).map(b => ({ b, d: Math.hypot(b.c[0] - c[0], b.c[1] - c[1]) })).sort((p, q) => p.d - q.d)[0];
  const addFacade = (rec, w, h, y, wl, along, tex, off = 0.07) => {
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: true }); m.userData.label = true; rec.mats.push(m);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(wl.a[0] + wl.u[0] * along + wl.n[0] * off, Y + y, wl.a[1] + wl.u[1] * along + wl.n[1] * off);
    mesh.rotation.y = Math.atan2(wl.n[0], wl.n[1]); parent.add(mesh); rec.extra.push(mesh); return mesh;
  };
  const tint = (rec, col) => rec.mats.slice(0, 3).forEach(m => m.color.set(col));
  // 상가: 1층 벽마다 가게 (길 쪽 동쪽 끝이 세븐일레븐)
  const S = find(LANDMARKS.shop);
  if (S && S.d < 8) {
    const rec = S.b; tint(rec, '#fff4e0');
    const walls = wallsOf(rec.pts).filter(w => w.L >= 3.2);
    const units = [];
    walls.forEach(wl => { const n = Math.max(1, Math.floor(wl.L / 4.2)), uw = wl.L / n; for (let i = 0; i < n; i++) units.push({ wl, along: uw * (i + 0.5), w: uw - 0.35 }); });
    // 세븐일레븐: 길(북쪽, -z)을 보는 벽 중 정문에 가장 가까운 칸
    const road = units.filter(u => u.wl.n[1] < -0.7).sort((p, q) => (q.wl.a[0] + q.wl.u[0] * q.along) - (p.wl.a[0] + p.wl.u[0] * p.along));
    const first = road[0] || units[0];
    let k = 1;
    units.forEach(u => { const sp = u === first ? SHOPS[0] : SHOPS[1 + ((k++ - 1) % (SHOPS.length - 1))]; addFacade(rec, u.w, u.w * 0.75 > 3.1 ? 3.1 : u.w * 0.75, Math.min(3.1, u.w * 0.75) / 2 + 0.05, u.wl, u.along, shopTex(sp)); });
    // 지붕 위 큰 간판 (하늘에서 보임)
    const top = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: signTex('🏪 한라 상가', '#ffffff', '#e8590c'), transparent: true }));
    top.material.userData.label = true; rec.mats.push(top.material);
    top.position.set(rec.c[0], rec.top + 0.08, rec.c[1]); parent.add(top); rec.extra.push(top);
    const fp = [first.wl.a[0] + first.wl.u[0] * first.along, first.wl.a[1] + first.wl.u[1] * first.along];
    taps.push({ kind: 'shop', rec, objs: [rec.mesh, ...rec.extra], c: rec.c, show: fp, stand: [first.wl.a[0] + first.wl.u[0] * first.along + first.wl.n[0] * 1.6, first.wl.a[1] + first.wl.u[1] * first.along + first.wl.n[1] * 1.6] });
  }
  // 관리사무소 · 한라어린이집
  [['office', '관리사무소', '#1c4f9c', '#ffffff', false, '#eef3f8'], ['daycare', '한라어린이집', '#fff9db', '#e8590c', true, '#fff0f6']].forEach(([kind, text, bg, fg, rainbow, wall]) => {
    const F = find(LANDMARKS[kind]); if (!F || F.d > 8) return;
    const rec = F.b; tint(rec, wall);
    const tex = signTex(text, bg, fg, rainbow);
    wallsOf(rec.pts).filter(w => w.L >= 6).forEach(wl => addFacade(rec, Math.min(6, wl.L * 0.7), Math.min(6, wl.L * 0.7) / 4, 3.4, wl, wl.L / 2, tex));
    if (rainbow) {   // 어린이집: 벽을 두르는 무지개 띠
      const band = canvasT(256, 32, (c) => ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * 5.4, 256, 5.4); }));
      wallsOf(rec.pts).forEach(wl => addFacade(rec, wl.L, 0.5, 2.7, wl, wl.L / 2, band, 0.05));
    }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    top.material.userData.label = true; rec.mats.push(top.material);
    top.position.set(rec.c[0], rec.top + 0.08, rec.c[1]); parent.add(top); rec.extra.push(top);
    taps.push({ kind, rec, objs: [rec.mesh, ...rec.extra], c: rec.c, stand: kind === 'daycare' ? (({ x, z }) => [x, z])(dyW(-1.1, (DAYCARE_PIT.f1d + DAYCARE_PIT.D) / 2)) : null });   // 어린이집은 대문 앞
  });
  return taps;
}

// ─────────────────────────────── 한라어린이집 들어가는 길 (반지하 입구) ───────────────────────────────
// 지상에 대문 → 오른쪽으로 내려가다 ㄱ자로 꺾여 건물 쪽으로 내려가는 계단 → 아래 마당(선생님이 기다림) → 반지하 입구
// 건물 남서쪽 벽(D(-22.5,238.6) → A(-10.4,246.2)) 기준 좌표: a = 벽을 따라(밖에서 보면 오른쪽), d = 벽에서 바깥으로
const DY_D = [-22.5, 238.6], DY_A = [-10.4, 246.2];
const DY_U = (() => { const dx = DY_A[0] - DY_D[0], dz = DY_A[1] - DY_D[1], L0 = Math.hypot(dx, dz); return [dx / L0, dz / L0]; })();
const DY_N = [-DY_U[1], DY_U[0]];   // 바깥쪽
const DY_O = [DY_D[0] + DY_U[0] * 8.5, DY_D[1] + DY_U[1] * 8.5];
export const DAYCARE_PIT = { A: 4.8, D: 3.6, depth: 1.6, f1: 3.4, f1d: 2.6, f2d: 1.4, land: 1.0 };   // 구덩이 크기 · 첫 계단 끝(a) · 첫 계단 안쪽(d) · 둘째 계단 끝(d) · 층계참 높이
export const dyW = (a, d) => ({ x: DY_O[0] + DY_U[0] * a + DY_N[0] * d, z: DY_O[1] + DY_U[1] * a + DY_N[1] * d });
export const dyL = (x, z) => { const rx = x - DY_O[0], rz = z - DY_O[1]; return { a: rx * DY_U[0] + rz * DY_U[1], d: rx * DY_N[0] + rz * DY_N[1] }; };
export const DAYCARE_YARD_BOX = (() => { const ps = [dyW(-1.6, -0.2), dyW(5.4, -0.2), dyW(5.4, 4.4), dyW(-1.6, 4.4)]; return [Math.min(...ps.map(p => p.x)), Math.min(...ps.map(p => p.z)), Math.max(...ps.map(p => p.x)), Math.max(...ps.map(p => p.z))]; })();
// 땅에서 얼마나 내려갔는지 (구덩이 밖이면 null): 걸을 때 높이
export function daycarePitH(x, z) {
  const { a, d } = dyL(x, z), P = DAYCARE_PIT;
  if (d < 0 && d > -1.2 && a > 0.9 && a < 2.3) return -P.depth;   // 입구 안쪽 (반지하 복도)
  if (a < 0 || a > P.A || d < 0 || d > P.D) return null;
  if (d >= P.f1d) return a < P.f1 ? -(a / P.f1) * P.land : -P.land;   // 첫 계단(벽을 따라 오른쪽으로) · 층계참
  if (a >= P.f1 && d >= P.f2d) return -P.land - (P.f1d - d) / (P.f1d - P.f2d) * (P.depth - P.land);   // 꺾여서 건물 쪽으로
  return -P.depth;   // 아래 마당
}
export function buildDaycareYard(parent, nav, groundY, groundRoot) {
  const G = new THREE.Group(); parent.add(G);
  const Y = groundY, P = DAYCARE_PIT;
  G.position.set(DY_O[0], Y, DY_O[1]); G.rotation.y = Math.atan2(-DY_U[1], DY_U[0]);   // 로컬 +x = a(벽을 따라), 로컬 +z = d(바깥쪽)
  const box = (a0, a1, d0, d1, y0, y1, mat, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a1 - a0, y1 - y0, d1 - d0), mat); m.position.set((a0 + a1) / 2, (y0 + y1) / 2, (d0 + d1) / 2); m.castShadow = cast; m.receiveShadow = true; G.add(m); return m; };
  // 1) 땅에 구멍: 구멍 판이 먼저 스텐실에 1 을 쓰고, 땅(잔디·길)은 스텐실 1 인 곳을 그리지 않는다
  { const hole = new THREE.Mesh(new THREE.PlaneGeometry(P.A, P.D).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
    hole.position.set(P.A / 2, 0.03, P.D / 2); hole.renderOrder = -10; G.add(hole);
    const seen = new Set();
    groundRoot.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
      const bb = new THREE.Box3().setFromObject(o); if (bb.isEmpty() || bb.max.y - bb.min.y > 0.05) return;
      if (Math.abs((bb.min.y + bb.max.y) / 2 - Y) > 0.08) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (seen.has(m)) return; seen.add(m); Object.assign(m, { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.KeepStencilOp }); });
    }); }
  const conc = L('#d8d2c8'), conc2 = L('#c9c2b6'), floorM = L('#f3e2c4'), yel = L('#ffd43b'), wallM = L('#fff0f6'), railM = L('#ffffff'), postM = L('#ff8787');
  // 2) 바닥 · 둘레 옹벽 · 건물 쪽 반지하 벽
  box(0, P.A, 0, P.D, -P.depth - 0.1, -P.depth, floorM, false);
  box(-0.15, 0, 0, P.D + 0.15, -P.depth, 0.06, conc); box(P.A, P.A + 0.15, 0, P.D + 0.15, -P.depth, 0.06, conc); box(0, P.A, P.D, P.D + 0.15, -P.depth, 0.06, conc);
  box(-0.15, P.A + 0.15, -0.12, 0, -P.depth, 0.02, wallM);
  { const band = new THREE.Mesh(new THREE.PlaneGeometry(P.A, 0.18), new THREE.MeshBasicMaterial({ map: canvasT(256, 32, (c) => ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, i * 5.4, 256, 5.4); })) }));
    band.position.set(P.A / 2, -0.25, 0.005); G.add(band); }
  // 3) 첫 계단 (벽을 따라 오른쪽으로 내려감) · 층계참 · 꺾인 둘째 계단 (건물 쪽으로)
  const n1 = 6, sl = P.f1 / n1;
  for (let i = 0; i < n1; i++) { const top = -(i + 1) / n1 * P.land; box(i * sl, (i + 1) * sl, P.f1d, P.D, -P.depth, top, i % 2 ? conc : conc2); box(i * sl, i * sl + 0.07, P.f1d, P.D, top, top + 0.012, yel, false); }
  box(P.f1, P.A, P.f1d, P.D, -P.depth, -P.land, conc);
  const n2 = 3, sd = (P.f1d - P.f2d) / n2;
  for (let j = 0; j < n2; j++) { const top = -P.land - (j + 1) / (n2 + 1) * (P.depth - P.land); box(P.f1, P.A, P.f1d - (j + 1) * sd, P.f1d - j * sd, -P.depth, top, j % 2 ? conc : conc2); box(P.f1, P.A, P.f1d - j * sd - 0.07, P.f1d - j * sd, top, top + 0.012, yel, false); }
  // 4) 난간: 계단 안쪽(아래 마당 쪽) 손잡이 · 땅 위 둘레 울타리
  const rail = (a0, d0, y0, a1, d1, y1, h = 0.75, posts = true) => {
    const L1 = Math.hypot(a1 - a0, d1 - d0, y1 - y0);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L1, 8), railM);
    m.position.set((a0 + a1) / 2, (y0 + y1) / 2 + h, (d0 + d1) / 2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(a1 - a0, y1 - y0, d1 - d0).normalize()); m.castShadow = true; G.add(m);
    if (posts) { const n = Math.max(1, Math.round(Math.hypot(a1 - a0, d1 - d0) / 0.6)); for (let k = 0; k <= n; k++) { const t = k / n; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, h, 6), postM); p.position.set(a0 + (a1 - a0) * t, y0 + (y1 - y0) * t + h / 2, d0 + (d1 - d0) * t); G.add(p); } }
  };
  rail(0, P.f1d, 0, P.f1, P.f1d, -P.land); rail(P.f1, P.f1d, -P.land, P.f1, P.f2d, -P.depth);
  rail(0, 0, 0.06, 0, P.f1d, 0.06, 0.9); rail(P.A + 0.07, 0, 0.06, P.A + 0.07, P.D + 0.07, 0.06, 0.9); rail(0.1, P.D + 0.07, 0.06, P.A + 0.07, P.D + 0.07, 0.06, 0.9);
  rail(0, 0, 0.06, 0, P.f1d, 0.06, 0.45, false); rail(P.A + 0.07, 0, 0.06, P.A + 0.07, P.D + 0.07, 0.06, 0.45, false); rail(0.1, P.D + 0.07, 0.06, P.A + 0.07, P.D + 0.07, 0.06, 0.45, false);
  // 5) 대문 (지상, 첫 계단 위): 기둥 둘 + 여닫는 문짝 + 위에 무지개 간판
  const gate = new THREE.Group(); gate.position.set(-0.08, 0, P.D + 0.05); G.add(gate);
  { const pm = L('#f783ac');
    [P.f1d - 0.07, P.D + 0.05].forEach(d => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), pm); p.position.set(-0.08, 0.75, d); p.castShadow = true; G.add(p); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), yel); cap.position.set(-0.08, 1.56, d); G.add(cap); });
    const leaf = new THREE.Group(); gate.add(leaf); const w = P.D - P.f1d + 0.05, gm = L('#ffffff');
    [[0.12, 0.05], [1.0, 0.05]].forEach(([y]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, w), gm); b.position.set(0, y, -w / 2); leaf.add(b); });
    for (let k = 0; k <= 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.04), k % 2 ? L('#74c0fc') : L('#ffd43b')); b.position.set(0, 0.57, -0.06 - k * (w - 0.12) / 6); b.castShadow = true; leaf.add(b); }
    gate.userData.leaf = leaf;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshBasicMaterial({ map: signTex('한라어린이집', '#fff9db', '#e8590c', true), transparent: true, side: THREE.DoubleSide }));
    sign.position.set(-0.08, 1.85, (P.f1d + P.D) / 2); sign.rotation.y = -Math.PI / 2; G.add(sign);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, P.D - P.f1d + 0.3), pm); bar.position.set(-0.08, 1.62, (P.f1d + P.D) / 2); G.add(bar); }
  // 6) 반지하 입구: 유리문 · 차양 · 어서 오세요 · 화분
  const door = new THREE.Group(); door.position.set(1.6, -P.depth, 0.02); G.add(door);
  { const fr = L('#74c0fc'), glass = new THREE.MeshLambertMaterial({ color: '#d0ebff', transparent: true, opacity: 0.75 });
    const fb = (x, y, w, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), fr); m.position.set(x, y, 0.02); door.add(m); };
    fb(-0.65, 1.0, 0.1, 2.0); fb(0.65, 1.0, 0.1, 2.0); fb(0, 2.0, 1.4, 0.12); fb(0, 0.03, 1.4, 0.06);
    const leaves = [-1, 1].map(k => { const g2 = new THREE.Group(); g2.position.set(k * 0.6, 0, 0.03); door.add(g2); const m = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.9, 0.03), glass); m.position.set(-k * 0.29, 0.98, 0); g2.add(m); const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.35, 0.05), L('#495057')); h.position.set(-k * 0.5, 1.0, 0.03); g2.add(h); return g2; });
    door.userData.leaves = leaves;
    const can = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.9), L('#ff922b')); can.position.set(0, 2.25, 0.45); can.castShadow = true; door.add(can);
    const wel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), new THREE.MeshBasicMaterial({ map: signTex('🌞 어서 오세요', '#ffffff', '#e8590c', false), transparent: true }));
    wel.position.set(1.85, 1.5, 0.03); door.add(wel);
    [[-0.95, 0.35], [2.9, 0.35], [-1.3, 2.2]].forEach(([x, z], i) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 12), L(['#ff8787', '#74c0fc', '#ffd43b'][i])); pot.position.set(x, 0.15, z); door.add(pot); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), L('#69db7c')); fl.position.set(x, 0.42, z); fl.scale.y = 0.8; door.add(fl); [0, 1, 2].forEach(k => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), L(['#f06595', '#fcc419', '#ffffff'][k])); b.position.set(x + Math.cos(k * 2.1) * 0.13, 0.55, z + Math.sin(k * 2.1) * 0.13); door.add(b); }); });
  }
  // 7) 길찾기: 구덩이는 막는다 (들어가고 나오는 길은 AdventureGame 이 직접 걷게 한다)
  nav.blockPoly([dyW(-0.2, -0.2), dyW(P.A + 0.2, -0.2), dyW(P.A + 0.2, P.D + 0.2), dyW(-0.2, P.D + 0.2)].map(p => [p.x, p.z]), 0.1);
  const leafOf = gate.userData.leaf, doorLeaves = door.userData.leaves;
  return {
    group: G,
    setGate: (k) => { leafOf.rotation.y = -k * 1.6; },   // 0 닫힘 → 1 열림 (안쪽으로)
    setDoor: (k) => { doorLeaves.forEach((g2, i) => { g2.position.x = (i ? 1 : -1) * (0.6 + k * 0.5); }); },
    // 걷는 길 (세상 좌표): 대문 앞 → 대문 → 첫 계단 → 층계참 → 둘째 계단 → 아래 마당 (선생님 앞)
    front: dyW(-1.1, (P.f1d + P.D) / 2),
    down: [dyW(0.25, (P.f1d + P.D) / 2), dyW(P.f1 - 0.1, (P.f1d + P.D) / 2), dyW((P.f1 + P.A) / 2, (P.f1d + P.D) / 2), dyW((P.f1 + P.A) / 2, P.f2d - 0.2), dyW((P.f1 + P.A) / 2, 0.95), dyW(2.7, 0.95)],
    teacher: dyW(1.55, 1.05), doorIn: dyW(1.6, 0.35), doorInside: dyW(1.6, -0.6), momWait: dyW(3.3, 1.1),
    look: dyW(1.6, 0)
  };
}

// 정문 차단기: 차로마다 노란 기둥 + 빨강·흰 줄 막대. 차가 맞는 방향으로 다가가면 올라가고, 지나가면 내려간다
export function buildGate(parent, nav, groundY) {
  const G = new THREE.Group(); parent.add(G);
  const Y = groundY, X = GATE.x;
  { const sh = new THREE.Shape(GATE.pad.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6f757d' })); m.position.y = Y + 0.009; m.receiveShadow = true; G.add(m); }
  const white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), yellow = new THREE.MeshBasicMaterial({ color: '#fcc419' });
  const flat = (x0, z0, x1, z1, mat, dy = 0.013) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), mat); m.position.set((x0 + x1) / 2, Y + dy, (z0 + z1) / 2); G.add(m); return m; };
  // 차로 선: 들어오는 두 차로 사이 흰 점선, 나가고 들어오는 사이 노란 실선, 정지선
  for (let x = 82.5; x < 92.3; x += 1.6) if (x < 86 || x > 88.6) flat(x, 96.98, x + 0.9, 97.16, white);
  flat(82.3, 100.3, 85.7, 100.5, yellow); flat(89.3, 100.3, 92.5, 100.5, yellow);
  GATE.lanes.forEach(l => flat(X - l.dir * 1.2 - 0.12, l.z0 + 0.1, X - l.dir * 1.2 + 0.12, l.z1 - 0.1, white));
  // 바닥 화살표 (가는 방향)
  const arrowTex = canvasT(128, 64, (c) => { c.fillStyle = '#ffffff'; c.fillRect(8, 24, 76, 16); c.beginPath(); c.moveTo(78, 6); c.lineTo(122, 32); c.lineTo(78, 58); c.closePath(); c.fill(); });
  const arrowM = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false });
  GATE.lanes.forEach(l => [-3.6, 3.4].forEach(dx => {   // 막대 앞 · 뒤에 하나씩
    const a = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1).rotateX(-Math.PI / 2), arrowM);
    a.position.set(X + l.dir * dx, Y + 0.014, (l.z0 + l.z1) / 2); a.rotation.y = l.dir > 0 ? 0 : Math.PI; G.add(a);
  }));
  // 가운데 섬 (연석)
  const curbM = L('#ced4da'), unitM = L('#fcc419'), darkM = L('#343a40');
  GATE.islands.forEach(([x0, z0, x1, z1]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.16, z1 - z0), curbM); m.position.set((x0 + x1) / 2, Y + 0.08, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; G.add(m); nav.blockRect([x0, z0, x1, z1]); });
  const stripeTex = canvasT(256, 16, (c) => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#e03131'; c.fillRect(i * 25.6, 0, 25.6, 16); } });
  const armM = new THREE.MeshLambertMaterial({ map: stripeTex });
  const signIn = signTex('들어오는 길 ←', '#1c7ed6', '#ffffff'), signOut = signTex('나가는 길 →', '#2f9e44', '#ffffff');
  const tapList = [];
  const arms = GATE.lanes.map(l => {
    const ux = X + 0.05, uz = l.unit;
    const u = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.34), unitM); u.position.set(ux, Y + 0.66, uz); u.castShadow = true; G.add(u);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.36), darkM); cap.position.set(ux, Y + 1.19, uz); G.add(cap);
    nav.blockCircle(ux, uz, 0.25);
    const pivot = new THREE.Group(); pivot.position.set(ux, Y + 1.0, uz - 0.18); G.add(pivot);
    const len = uz - 0.18 - l.z0 + 0.1;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, len), armM); arm.position.set(0, 0, -len / 2); arm.castShadow = true; pivot.add(arm);
    // 번호 인식 카메라 기둥 (차가 오는 쪽) + 차로 표지판
    const cx = X - l.dir * 1.6, cz = l.unit;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), L('#868e96')); pole.position.set(cx, Y + 0.85 + 0.16, cz); G.add(pole);
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.16), L('#f1f3f5')); cam.position.set(cx - l.dir * 0.1, Y + 1.8, cz); G.add(cam);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.33), new THREE.MeshBasicMaterial({ map: l.dir > 0 ? signOut : signIn, side: THREE.DoubleSide })); sg.position.set(cx, Y + 1.45, cz); sg.rotation.y = -l.dir * Math.PI / 2; G.add(sg);
    nav.blockCircle(cx, cz, 0.12);
    tapList.push(u, cap, arm, pole, cam, sg);
    return { l, pivot, open: 0, target: 0, holdUntil: 0 };
  });
  // 차: {x, z, h} (h = 차 방향, 앞 = (cos h, -sin h)) · t = 지금 시각
  const update = (dt, t, car) => {
    arms.forEach(a => {
      let want = t < a.holdUntil ? 1 : 0;
      if (car) {
        const fx = Math.cos(car.h), inLane = car.z > a.l.z0 - 0.5 && car.z < a.l.z1 + 0.5;
        const ahead = (X - car.x) * a.l.dir;   // 차 앞쪽(가는 방향)에 막대가 있으면 +
        if (inLane && fx * a.l.dir > 0.35 && ahead > -4 && ahead < 8) want = 1;
        if (inLane && Math.abs(car.x - X) < 3.2 && a.open > 0.5) want = 1;   // 지나가는 중에는 안 내림
      }
      if (want !== a.target) a.target = want;
      a.open += Math.max(-dt / 1.1, Math.min(dt / 1.1, a.target - a.open));
      a.pivot.rotation.x = a.open * 1.45;
    });
  };
  // 이 점에 차가 있으면 안 되는가: 섬 · 기둥 · 내려간 막대
  const blocks = (x, z) => {
    for (const [x0, z0, x1, z1] of GATE.islands) if (x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1) return 'island';
    for (const a of arms) if (a.open < 0.6 && Math.abs(x - X) < 0.3 && z > a.l.z0 - 0.1 && z < a.l.z1 + 0.2) return a.l.dir > 0 ? 'barOut' : 'barIn';
    return null;
  };
  const lift = (t) => arms.forEach(a => { a.holdUntil = t + 3.5; });
  return { group: G, update, blocks, lift, arms, tapObjs: tapList, stand: [X - 3.5, 104.8], look: [X, 99] };
}

// 차가 다닐 수 있는 곳: 찻길(폭 5m 이상, 땅속 길 제외) · 정문 앞 넓은 곳 · rects(아빠 차 칸에서 길로 나가는 곳)
// tol = 길 가장자리에서 조금 밖까지 봐줌 (꺾을 때 모서리)
// 차가 다니는 길: 단지 둘레 찻길 + 할머니 댁 가는 길
const DRIVE_ROADS = () => [...COMPLEX.roads, ...TRIP.roads].filter(r => !r.tunnel && r.w >= 5);
export function makeRoadCheck(rects = [], tol = 0.35) {
  const segs = [];
  DRIVE_ROADS().forEach(r => { for (let i = 0; i + 1 < r.pts.length; i++) segs.push({ a: r.pts[i], b: r.pts[i + 1], w: r.w }); });
  // 길이 많아(할머니 댁 가는 길까지) 16m 칸마다 가까운 선분만 본다
  const CS = 16, grid = new Map(), ck = (i, j) => i * 100003 + j;
  segs.forEach(s => {
    const pad = s.w / 2 + 3, i0 = Math.floor((Math.min(s.a[0], s.b[0]) - pad) / CS), i1 = Math.floor((Math.max(s.a[0], s.b[0]) + pad) / CS), j0 = Math.floor((Math.min(s.a[1], s.b[1]) - pad) / CS), j1 = Math.floor((Math.max(s.a[1], s.b[1]) + pad) / CS);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = ck(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); }
  });
  const cell = (x, z) => grid.get(ck(Math.floor(x / CS), Math.floor(z / CS))) || [];
  const check = (x, z, extra = 0) => {
    if (rects.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3])) return true;
    if (inPoly(x, z, GATE.pad)) return true;
    for (const s of cell(x, z)) if (segDist(x, z, s.a, s.b) < s.w / 2 + tol + extra) return true;
    return false;
  };
  // 가장 가까운 찻길: 가운데 선 위의 점과 방향 (차선 도우미가 씀)
  check.near = (x, z) => {
    let best = null;
    for (const s of (cell(x, z).length ? cell(x, z) : segs)) {
      const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l2 = dx * dx + dz * dz; if (!l2) continue;
      const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l2)), px = s.a[0] + dx * t, pz = s.a[1] + dz * t, d = Math.hypot(x - px, z - pz);
      if (!best || d - s.w / 2 < best.d - best.w / 2) { const l = Math.sqrt(l2); best = { d, w: s.w, px, pz, ux: dx / l, uz: dz / l }; }
    }
    return best;
  };
  return check;
}

// 찻길 길찾기 (바닥을 누르면 아빠 차가 찻길을 따라 거기로): 찻길 점들을 이은 그래프 + 다익스트라
//  끝점이 다른 길 중간에 붙은 곳(T자 길)도 이어 준다. 정문을 지날 때는 가는 방향의 차로(들어올 때 북쪽 2칸 중 하나, 나갈 때 상가 쪽)로
export function makeRoadGraph() {
  const nodes = [], adj = [];
  const nodeAt = (p) => { for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]) < 1.2) return i; nodes.push([p[0], p[1]]); adj.push([]); return nodes.length - 1; };
  // 단지 안팎을 오가는 길은 정문(세븐일레븐 앞)만 쓴다: 경계를 넘는 다른 길은 잇지 않음
  const BD = COMPLEX.boundary, atGate = (x, z) => x > 78 && x < 100 && z > 90 && z < 110;
  const link = (i, j) => {
    if (i === j) return;
    const [ax, az] = nodes[i], [bx, bz] = nodes[j];
    if (inPoly(ax, az, BD) !== inPoly(bx, bz, BD) && !atGate((ax + bx) / 2, (az + bz) / 2)) return;
    const d = Math.hypot(bx - ax, bz - az); adj[i].push([j, d]); adj[j].push([i, d]);
  };
  const roads = DRIVE_ROADS();
  const segs = [];
  roads.forEach(r => { for (let i = 0; i + 1 < r.pts.length; i++) segs.push({ a: r.pts[i], b: r.pts[i + 1], w: r.w, ia: nodeAt(r.pts[i]), ib: nodeAt(r.pts[i + 1]), extra: [] }); });
  const proj = (s, x, z) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l2)); return { t, x: s.a[0] + dx * t, z: s.a[1] + dz * t }; };
  // T자 길: 길 끝점이 다른 길 가운데 가까이 있으면 그 자리에 점을 만들어 잇는다
  roads.forEach(r => [r.pts[0], r.pts[r.pts.length - 1]].forEach(p => {
    const ip = nodeAt(p);
    segs.forEach(s => {
      if (s.ia === ip || s.ib === ip) return;
      const q = proj(s, p[0], p[1]);
      if (q.t > 0.02 && q.t < 0.98 && Math.hypot(q.x - p[0], q.z - p[1]) < s.w / 2 + 2.5) { const iq = nodeAt([q.x, q.z]); s.extra.push({ t: q.t, i: iq }); link(ip, iq); }
    });
  }));
  segs.forEach(s => { s.chain = [{ t: 0, i: s.ia }, ...s.extra.sort((p, q) => p.t - q.t), { t: 1, i: s.ib }]; for (let k = 0; k + 1 < s.chain.length; k++) link(s.chain[k].i, s.chain[k + 1].i); });
  const nearest = (x, z) => { let best = null; segs.forEach(s => { const q = proj(s, x, z), d = Math.hypot(q.x - x, q.z - z) - s.w / 2; if (!best || d < best.d) best = { s, q, d }; }); return best; };
  const nbrs = (n) => { const c = n.s.chain; let k = 0; while (k + 1 < c.length && c[k + 1].t < n.q.t) k++; return [c[k], c[Math.min(k + 1, c.length - 1)]]; };
  const route = (sx, sz, tx, tz) => {
    const A = nearest(sx, sz), B = nearest(tx, tz); if (!A || !B) return null;
    const P = (n) => [n.q.x, n.q.z];
    let pts;
    if (A.s === B.s) pts = [P(A), P(B)];
    else {
      const N = nodes.length, dist = new Array(N).fill(Infinity), prev = new Array(N).fill(-1), done = new Array(N).fill(false);
      nbrs(A).forEach(c => { const d = Math.hypot(nodes[c.i][0] - A.q.x, nodes[c.i][1] - A.q.z); if (d < dist[c.i]) dist[c.i] = d; });
      const goal = new Map(nbrs(B).map(c => [c.i, Math.hypot(nodes[c.i][0] - B.q.x, nodes[c.i][1] - B.q.z)]));
      let bestEnd = -1, bestLen = Infinity;
      for (;;) {
        let u = -1; for (let i = 0; i < N; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
        if (u < 0 || dist[u] >= bestLen) break;
        done[u] = true;
        if (goal.has(u) && dist[u] + goal.get(u) < bestLen) { bestLen = dist[u] + goal.get(u); bestEnd = u; }
        adj[u].forEach(([v, w]) => { if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; } });
      }
      if (bestEnd < 0) return null;
      const mid = []; for (let u = bestEnd; u >= 0; u = prev[u]) mid.unshift(nodes[u]);
      pts = [P(A), ...mid, P(B)];
    }
    // 정문: 가로지르면 방향에 맞는 차로 가운데로
    const out = [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const p = pts[k - 1], q = pts[k];
      if ((p[0] - GATE.x) * (q[0] - GATE.x) < 0 && Math.abs((p[1] + q[1]) / 2 - 100) < 6) {
        const east = q[0] > p[0], lz = east ? (GATE.lanes[0].z0 + GATE.lanes[0].z1) / 2 : (GATE.lanes[1].z0 + GATE.lanes[1].z1) / 2;
        // 세 번째 값 = 가는 방향(+1 동쪽, -1 서쪽): 차로 점은 지나치기 전까지 꼭 거친다
        const d = east ? 1 : -1, w0 = east ? GATE.x - 5.5 : 91.6, w1 = east ? 91.6 : GATE.x - 5.5;
        out.push([w0, lz, d], [w1, lz, d]);
      }
      out.push(q);
    }
    return out;
  };
  return { route, nodes };
}

// 할머니 댁(삼익소월아파트 382동) 앞 주차장: 길에서 건물 쪽으로 한 줄 주차 칸 + 세워 둔 차들
//  할머니 · 할아버지가 서 계신 칸(TRIP.dest.stand)은 비워 둔다
export function buildDestParking(parent, groundY) {
  const D = TRIP.dest, G = new THREE.Group(); parent.add(G);
  const dx = D.stand[0] - D.park[0], dz = D.stand[1] - D.park[1], l = Math.hypot(dx, dz) || 1, u = [dx / l, dz / l], p = [-u[1], u[0]];
  const ROAD_HALF = 2.5, DEPTH = 5.4, SW = 2.5, N = 8;   // 길 가장자리부터 칸 깊이 · 칸 폭 · 한쪽 칸 수
  const at = (a, b) => [D.park[0] + u[0] * a + p[0] * b, D.park[1] + u[1] * a + p[1] * b];
  const pos = [], line = [];
  const quad = (arr, c) => { const [a, b, cc, d] = c; arr.push(a[0], 0, a[1], b[0], 0, b[1], cc[0], 0, cc[1], a[0], 0, a[1], cc[0], 0, cc[1], d[0], 0, d[1]); };
  const a0 = ROAD_HALF - 0.2, a1 = ROAD_HALF + DEPTH, b0 = -(N + 0.5) * SW, b1 = (N + 0.5) * SW;
  quad(pos, [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)]);
  for (let k = -N; k <= N + 1; k++) { const b = (k - 0.5) * SW; quad(line, [at(ROAD_HALF + 0.3, b - 0.05), at(a1 - 0.2, b - 0.05), at(a1 - 0.2, b + 0.05), at(ROAD_HALF + 0.3, b + 0.05)]); }
  const mesh = (arr, color, dy) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); m.position.y = groundY + dy; m.receiveShadow = true; G.add(m); };
  mesh(pos, '#8f959d', 0.009); mesh(line, '#ffffff', 0.013);
  // 세워 둔 차 (앞이 건물 쪽). 가운데 칸(할머니 자리)과 그 옆 한 칸은 비움
  const COLS = ['#f1f3f5', '#212529', '#868e96', '#ced4da', '#1c3d6e', '#f8f9fa', '#7b2d26', '#495057'];
  let s = 382; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const h = Math.atan2(-u[1], u[0]);
  for (let k = -N; k <= N; k++) {
    if (k === 0 || k === 1 || rnd() < 0.25) continue;
    const car = makeCar(FLEET_TYPES[Math.floor(rnd() * FLEET_TYPES.length)], COLS[Math.floor(rnd() * COLS.length)]);
    const [x, z] = at(ROAD_HALF + DEPTH / 2 + 0.1, k * SW);
    car.root.position.set(x, groundY, z); car.root.rotation.y = h; G.add(car.root);
  }
  mergeStatic(G);   // 세워 둔 차는 움직이지 않으니 한 덩어리로
  return G;
}

// ─────────────── 아빠 차 실내: 혼다 파일럿 4세대(2023 엘리트, 검정 가죽) — 카시트에 앉은 유나 눈으로 본다 ───────────────
//  차 기준 좌표(makePilot 과 같음): x 앞(+) · y 위 · z 오른쪽(+). 운전석 = 왼쪽(-z)
//  생김새: 대시보드를 가로지르는 벌집 무늬 메시 띠(송풍구를 숨김) · 대시 위에 따로 선 9인치 화면 · 10.2인치 디지털 계기판(차양) ·
//  3스포크 핸들(H 엠블럼) · 버튼식 변속(P R N D) · 무선 충전 받침 · 높은 가운데 콘솔 · 2열 캡틴 시트 · 파노라마 선루프 · 검정 가죽 + 회색 스티치
//  makePilotCabin(kind) → { root, setPeople({fl, fr, rl, rr, tl, tr}), setPet(kind), eye(seat), update(dt, t, o) }
//  kind 'oldSedan' (지금 아빠 차): 같은 실내를 세단 모양으로 — 파일럿 크기로 그린 뒤 0.8배로 줄인다 (지붕 1.40m). 3열이 없어
//   tl = 뒷자리 왼쪽(카시트 자리 그대로), tr = 뒷자리 가운데. 회색 천 시트 · 막대 기어 · 대시에 붙인 내비 · 방향제
function hexTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 32; const c = cv.getContext('2d');
  c.fillStyle = '#16191c'; c.fillRect(0, 0, 512, 32);
  c.strokeStyle = '#5c636b'; c.lineWidth = 1.6;
  const r = 4.2, w = r * Math.sqrt(3);
  for (let row = 0, y = 2; y < 36; y += r * 1.5, row++) for (let x = (row % 2) * w / 2; x < 520; x += w) {
    c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function btnTex(text, on) {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#1b1e22'; c.fillRect(0, 0, 64, 64); c.fillStyle = on ? '#ff6b6b' : '#e9ecef'; c.font = 'bold 40px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 32, 35);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const UPV = new THREE.Vector3(0, 1, 0);
function limb(m, a, b) {   // 원기둥(길이 1, 세로)을 a → b 로
  const d = new THREE.Vector3().subVectors(b, a), len = d.length() || 0.001;
  m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UPV, d.multiplyScalar(1 / len));
}
// 앉은 사람 (원점 = 엉덩이, 앞 = +x). 뒤에서 보면 머리카락 · 어깨, 옆에서 보면 얼굴 옆모습
function cabinPerson(who) {
  const gm = who === 'grandma', gp = who === 'grandpa', mom = who === 'mom' || gm, dad = who === 'dad' || gp;
  const hairC = gm || gp ? '#c8c8c8' : dad ? '#2b2622' : '#4a3426';
  const shirt = gm ? '#b197fc' : gp ? '#a9744f' : dad ? '#4dabf7' : '#ff8fab';
  const G = new THREE.Group(), skin = L('#ffe0c7'), hair = L(hairC), cloth = L(shirt), pants = L(dad ? '#495057' : '#5c7cfa');
  const o = { cast: false };
  // 몸통 (살짝 뒤로 기댐) · 허벅지
  const torso = new THREE.Group(); torso.position.set(-0.06, 0.05, 0); torso.rotation.z = 0.16; G.add(torso);
  mk(torso, new THREE.CapsuleGeometry(0.15, 0.26, 4, 12), cloth, 0, 0.3, 0, { ...o, s: [0.75, 1, 1.25] });
  mk(torso, new THREE.CylinderGeometry(0.045, 0.05, 0.08, 10), skin, 0, 0.58, 0, o);   // 목
  const head = new THREE.Group(); head.position.set(0.01, 0.7, 0); torso.add(head);
  mk(head, new THREE.SphereGeometry(0.1, 18, 14), skin, 0, 0, 0, o);
  const cap = mk(head, new THREE.SphereGeometry(0.108, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), hair, -0.006, 0.006, 0, o); cap.rotation.z = 0.85;   // 머리카락: 위 · 뒤
  if (mom) mk(head, new THREE.CapsuleGeometry(0.075, 0.12, 4, 10), hair, -0.06, -0.08, 0, { ...o, s: [0.8, 1, 1.5] });   // 긴 머리
  if (gm) mk(head, new THREE.SphereGeometry(0.05, 10, 8), hair, -0.09, 0.07, 0, o);   // 쪽진 머리
  [-1, 1].forEach(k => {
    mk(head, new THREE.SphereGeometry(0.012, 8, 6), L('#2b1d16'), 0.092, 0.012, k * 0.035, o);   // 눈
    mk(head, new THREE.SphereGeometry(0.018, 8, 6), L('#ffb3c1'), 0.08, -0.025, k * 0.06, { ...o, s: [0.5, 0.7, 1] });   // 볼
    mk(head, new THREE.SphereGeometry(0.024, 8, 6), skin, -0.005, 0, k * 0.1, { ...o, s: [0.6, 1, 0.5] });   // 귀
    if (gp) mk(head, new THREE.TorusGeometry(0.022, 0.004, 6, 14), L('#343a40'), 0.1, 0.012, k * 0.036, { ...o, r: [0, Math.PI / 2, 0] });   // 안경
  });
  mk(head, new THREE.SphereGeometry(0.016, 8, 6), L('#e8a798'), 0.1, -0.01, 0, o);   // 코
  [-1, 1].forEach(k => mk(G, new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), pants, 0.2, 0.04, k * 0.1, { ...o, r: [0, 0, Math.PI / 2 - 0.08] }));   // 허벅지
  // 팔: 어깨 → 팔꿈치 → 손 (update 에서 손 자리를 정함)
  const arms = [-1, 1].map(k => {
    const up = mk(G, new THREE.CylinderGeometry(0.045, 0.042, 1, 8), cloth, 0, 0, 0, o), lo = mk(G, new THREE.CylinderGeometry(0.038, 0.034, 1, 8), cloth, 0, 0, 0, o);
    const hand = mk(G, new THREE.SphereGeometry(0.038, 8, 6), skin, 0, 0, 0, o);
    return { k, up, lo, hand };
  });
  return { root: G, torso, head, arms, who };
}
export function makePilotCabin(kind = 'pilot') {
  const root = new THREE.Group(), sedan = kind === 'oldSedan';
  const o = { cast: false };
  const box = (w, h, d, mat, x, y, z, r) => mk(root, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { ...o, r });
  const both = (fn) => [-1, 1].forEach(fn);
  const DS = THREE.DoubleSide;
  const trim = L(sedan ? '#4b4f55' : '#383c42', { side: DS }), dash = L(sedan ? '#2f3135' : '#26292d', { side: DS }), soft = L(sedan ? '#5a5e64' : '#474c54'), leather = L(sedan ? '#62676e' : '#303439'), insert = L(sedan ? '#7b8088' : '#3e434a'), stitch = L('#8a9098');
  const carpet = L('#1a1c1f'), head = L(sedan ? '#aaa597' : '#5b5f66', { side: DS }), piano = L('#0d0f11'), silver = L('#9ea4ab'), chromeM = L('#c9ced4');
  // 바닥 · 천장(파노라마 선루프 구멍) · 뒤 벽
  box(4.9, 0.04, 1.78, carpet, -0.6, 0.38, 0);
  if (sedan) {   // 세단: 선루프 없는 천장 · 뒷유리 아래 선반 · 트렁크 쪽 벽
    box(1.65, 0.03, 1.78, head, -0.5, 1.745, 0);
    box(0.04, 0.84, 1.7, trim, -2.1, 0.8, 0); box(0.6, 0.03, 1.74, dash, -1.82, 1.2, 0);
    const a = [-1.3, 1.75], b = [-2.1, 1.21], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = mk(root, new THREE.PlaneGeometry(len, 1.6), new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.07, depthWrite: false, side: DS }), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, o);
    m.rotation.order = 'ZXY'; m.rotation.set(Math.PI / 2, 0, Math.atan2(b[1] - a[1], b[0] - a[0]));
  } else {
    [[-2.0, -1.4], [0.15, 0.35]].forEach(([a, b]) => box(b - a, 0.03, 1.78, head, (a + b) / 2, 1.745, 0));
    box(1.55, 0.03, 0.29, head, -0.62, 1.745, -0.745); box(1.55, 0.03, 0.29, head, -0.62, 1.745, 0.745);
    box(0.1, 0.035, 1.25, head, -0.62, 1.74, 0);   // 선루프 가운데 살
    mk(root, new THREE.PlaneGeometry(1.55, 1.2), new THREE.MeshBasicMaterial({ color: '#9ec5fe', transparent: true, opacity: 0.18, depthWrite: false, side: DS }), -0.62, 1.77, 0, { ...o, r: [Math.PI / 2, 0, 0] });
    box(0.04, 0.38, 1.6, trim, -2.42, 1.0, 0);    // 트렁크 쪽 (3열 등받이 뒤)
  }
  // 옆 벽: 창 구멍(앞문 · 뒷문 · 3열 쪽창)이 뚫린 판
  const winHoles = sedan ? [[[1.1, 1.25], [0.33, 1.69], [-0.14, 1.69], [-0.14, 1.25]], [[-0.26, 1.25], [-0.26, 1.69], [-1.25, 1.7], [-1.92, 1.25]]]
    : [[[1.1, 1.25], [0.37, 1.7], [-0.14, 1.7], [-0.14, 1.25]], [[-0.26, 1.25], [-0.26, 1.7], [-1.3, 1.7], [-1.3, 1.25]], [[-1.52, 1.27], [-1.52, 1.66], [-1.98, 1.64], [-2.08, 1.5], [-2.1, 1.27]]];
  both(k => {
    const sh = new THREE.Shape((sedan ? [[1.3, 0.38], [1.3, 1.16], [0.3, 1.76], [-1.3, 1.77], [-2.12, 1.22], [-2.12, 0.38]] : [[1.3, 0.38], [1.3, 1.16], [0.3, 1.76], [-2.45, 1.76], [-2.45, 0.38]]).map(([x, y]) => new THREE.Vector2(x, y)));
    winHoles.forEach(h => sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)).reverse())));
    mk(root, new THREE.ShapeGeometry(sh), trim, 0, 0, k * 0.88, o);
    // 문 안쪽: 허리 가죽 띠 · 팔걸이 · 손잡이 · 스피커 · 창문 스위치 · 문 주머니
    [[1.1, -0.2], sedan ? [-0.2, -1.5] : [-0.2, -1.32]].forEach(([x1, x0]) => {
      const cx = (x0 + x1) / 2, Ld = x1 - x0;
      box(Ld - 0.06, 0.06, 0.03, soft, cx, 1.19, k * 0.86);
      box(Ld - 0.06, 0.006, 0.032, stitch, cx, 1.165, k * 0.86);
      box(Ld * 0.55, 0.05, 0.1, soft, cx - Ld * 0.05, 0.93, k * 0.82);   // 팔걸이
      box(0.1, 0.03, 0.03, chromeM, cx + Ld * 0.28, 1.07, k * 0.855);     // 안쪽 손잡이
      box(0.06, 0.02, 0.06, piano, cx - Ld * 0.1, 0.965, k * 0.8);         // 창문 스위치
      mk(root, new THREE.CircleGeometry(0.075, 16), L('#3f444a'), cx + Ld * 0.15, 0.6, k * 0.855, { ...o, r: [0, k < 0 ? 0 : Math.PI, 0] });   // 스피커
      box(Ld * 0.6, 0.12, 0.06, dash, cx, 0.5, k * 0.84);                  // 문 주머니
    });
    // 기둥: A(앞유리 옆, 비스듬히) · B · C · D
    { const a = [1.24, 1.15], b = [0.3, 1.75], len = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = box(len, 0.09, 0.1, trim, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, k * 0.82); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    box(0.14, 0.52, 0.08, trim, -0.2, 1.48, k * 0.84);
    if (sedan) { const a = [-1.28, 1.75], b = [-1.98, 1.24], len = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = box(len, 0.16, 0.1, trim, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, k * 0.82); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }   // 비스듬한 C 기둥
    else { box(0.24, 0.5, 0.08, trim, -1.41, 1.48, k * 0.84); box(0.36, 0.5, 0.08, trim, -2.27, 1.48, k * 0.84); }
    // 해가리개 · 손잡이
    box(0.2, 0.02, 0.4, head, 0.38, 1.71, k * 0.42, [0, 0, 0.25]);
  });
  // 앞유리 (아주 옅게)
  { const a = [1.24, 1.15], b = [0.3, 1.75], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = mk(root, new THREE.PlaneGeometry(len, 1.62), new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.07, depthWrite: false, side: DS }), (a[0] + b[0]) / 2 + 0.01, (a[1] + b[1]) / 2, 0, o);
    m.rotation.order = 'ZXY'; m.rotation.set(Math.PI / 2, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); }
  // ── 대시보드 ──
  { const sh = new THREE.Shape([[0.62, 0.62], [1.3, 0.62], [1.3, 1.13], [1.12, 1.17], [0.82, 1.15], [0.66, 1.09], [0.6, 0.98], [0.62, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.74, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); g.translate(0, 0, -0.87);
    mk(root, g, dash, 0, 0, 0, o); }
  box(0.08, 0.05, 1.72, soft, 0.63, 0.92, 0);           // 가죽 띠 (벌집 메시 아래)
  box(0.002, 0.004, 1.7, stitch, 0.594, 0.905, 0);
  if (!sedan) { const ht = hexTex(); ht.wrapS = THREE.RepeatWrapping; ht.repeat.set(2, 1);
    const m = mk(root, new THREE.PlaneGeometry(1.7, 0.07), new THREE.MeshBasicMaterial({ map: ht }), 0.592, 1.0, 0, o); m.rotation.y = -Math.PI / 2;   // 벌집 메시 띠 (대시 전체)
    box(0.012, 0.006, 1.7, silver, 0.594, 1.038, 0); box(0.012, 0.006, 1.7, silver, 0.594, 0.963, 0); }
  // 송풍구 손잡이 (메시 뒤 날개를 움직이는 작은 탭) 4개
  if (sedan) [-0.72, -0.12, 0.12, 0.72].forEach(z => { box(0.02, 0.07, 0.16, piano, 0.6, 1.0, z); for (let i = 0; i < 3; i++) box(0.022, 0.006, 0.15, L('#6c727a'), 0.598, 0.98 + i * 0.02, z); });   // 네모 송풍구
  else [-0.72, -0.12, 0.12, 0.72].forEach(z => box(0.02, 0.02, 0.05, silver, 0.585, 1.0, z));
  // 계기판 10.2인치 (운전석 앞, 차양 아래)
  const clCv = document.createElement('canvas'); clCv.width = 320; clCv.height = 128; const clTex = new THREE.CanvasTexture(clCv); clTex.colorSpace = THREE.SRGBColorSpace;
  { const m = mk(root, new THREE.PlaneGeometry(0.27, 0.105), new THREE.MeshBasicMaterial({ map: clTex }), 0.71, 1.1, -0.42, o); m.rotation.set(0, -Math.PI / 2, 0); m.rotateX(-0.25);
    box(0.16, 0.025, 0.32, dash, 0.69, 1.17, -0.42, [0, 0, -0.15]); }
  // 가운데 9인치 화면 (대시 위에 따로 섬) + 왼쪽 볼륨 손잡이
  const scCv = document.createElement('canvas'); scCv.width = 384; scCv.height = 224; const scTex = new THREE.CanvasTexture(scCv); scTex.colorSpace = THREE.SRGBColorSpace;
  if (sedan) { box(0.02, 0.09, 0.02, piano, 0.74, 1.17, 0); mk(root, new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12), piano, 0.75, 1.13, 0, o); }   // 똥차: 대시 위에 붙여 쓰는 내비 (받침대)
  { box(0.03, 0.15, 0.26, piano, 0.76, 1.235, 0, [0, 0, -0.12]);
    const m = mk(root, new THREE.PlaneGeometry(0.23, 0.13), new THREE.MeshBasicMaterial({ map: scTex }), 0.744, 1.237, 0, o); m.rotation.set(0, -Math.PI / 2, 0); m.rotateX(-0.12);
    mk(root, new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12), silver, 0.74, 1.21, -0.145, { ...o, r: [0, 0, Math.PI / 2] }); }
  // 공조 패널: 온도 손잡이 2개 + 버튼 줄
  box(0.03, 0.07, 0.42, piano, 0.6, 0.83, 0);
  [-0.17, 0.17].forEach(z => mk(root, new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16), silver, 0.585, 0.83, z, { ...o, r: [0, 0, Math.PI / 2] }));
  for (let i = 0; i < 5; i++) box(0.01, 0.018, 0.04, L('#4a5058'), 0.585, 0.83, -0.1 + i * 0.05);
  // 아래: 무선 충전 받침 · 버튼식 변속 · 가운데 콘솔 · 컵홀더 · 팔걸이
  box(0.16, 0.012, 0.22, piano, 0.5, 0.72, 0, [0, 0, -0.35]);
  box(0.62, 0.32, 0.28, dash, 0.15, 0.6, 0);
  box(0.6, 0.02, 0.27, soft, 0.15, 0.77, 0);
  if (sedan) { mk(root, new THREE.CylinderGeometry(0.012, 0.016, 0.2, 8), piano, 0.3, 0.86, 0, o); mk(root, new THREE.SphereGeometry(0.035, 12, 10), L('#2b2b2b'), 0.3, 0.97, 0, o); box(0.12, 0.01, 0.1, L('#3a3d42'), 0.3, 0.775, 0); }   // 막대 기어
  else [['P', 0.36], ['R', 0.3], ['N', 0.24], ['D', 0.18]].forEach(([s, x], i) => { const b = mk(root, new THREE.BoxGeometry(0.04, 0.016, 0.045), [silver, silver, new THREE.MeshBasicMaterial({ map: btnTex(s, i === 3) }), silver, silver, silver], x, 0.785, 0.07, o); b.rotation.y = -Math.PI / 2; });
  [0.0, 0.08].forEach(x => mk(root, new THREE.CylinderGeometry(0.035, 0.035, 0.01, 14), piano, x - 0.02, 0.785, -0.06, o));
  box(0.42, 0.1, 0.28, soft, -0.32, 0.78, 0); box(0.42, 0.005, 0.005, stitch, -0.32, 0.832, 0.13); box(0.42, 0.005, 0.005, stitch, -0.32, 0.832, -0.13);
  box(0.5, 0.36, 0.26, dash, -0.32, 0.56, 0);
  // 룸미러 · 천장 콘솔
  box(0.04, 0.03, 0.03, dash, 0.62, 1.69, 0); box(0.03, 0.07, 0.26, dash, 0.6, 1.63, 0);
  mk(root, new THREE.PlaneGeometry(0.24, 0.06), L('#c5d3e0'), 0.583, 1.63, 0, { ...o, r: [0, -Math.PI / 2, 0] });
  box(0.24, 0.035, 0.3, dash, 0.32, 1.72, 0);
  if (sedan) { box(0.004, 0.1, 0.004, L('#f1f3f5'), 0.6, 1.55, 0.05); mk(root, new THREE.ConeGeometry(0.035, 0.1, 6), L('#2f9e44'), 0.6, 1.46, 0.05, o); }   // 나무 모양 방향제
  // ── 핸들: 3스포크 + 가운데 H (spin 이 돈다) ──
  const swBase = new THREE.Group(); swBase.position.set(0.47, 0.99, -0.42); swBase.rotation.z = 0.42; root.add(swBase);
  mk(swBase, new THREE.CylinderGeometry(0.035, 0.045, 0.22, 10), dash, 0.1, 0, 0, { ...o, r: [0, 0, Math.PI / 2] });   // 기둥
  const spin = new THREE.Group(); swBase.add(spin);
  mk(spin, new THREE.TorusGeometry(0.18, 0.024, 10, 36), leather, 0, 0, 0, { ...o, r: [0, Math.PI / 2, 0] });
  mk(spin, new THREE.CylinderGeometry(0.06, 0.065, 0.05, 18), dash, 0.01, -0.01, 0, { ...o, r: [0, 0, Math.PI / 2] });
  if (!sedan) { const em = mk(spin, new THREE.PlaneGeometry(0.05, 0.04), new THREE.MeshBasicMaterial({ map: emblemTex(), transparent: true }), -0.017, -0.005, 0, o); em.rotation.y = -Math.PI / 2; }
  both(k => { mk(spin, new THREE.BoxGeometry(0.03, 0.04, 0.12), dash, 0, -0.01, k * 0.11, o); mk(spin, new THREE.BoxGeometry(0.012, 0.03, 0.05), silver, -0.016, -0.008, k * 0.1, o); });
  mk(spin, new THREE.BoxGeometry(0.03, 0.12, 0.05), dash, 0, -0.11, 0, o);
  // ── 좌석 ──
  const seatMeshes = {};
  const seat = (id, x, z, front, bench) => {
    const S = new THREE.Group(); S.position.set(x, 0, z); root.add(S);
    const sm = (geo, mat, px, py, pz, r) => mk(S, geo, mat, px, py, pz, { ...o, r });
    const cy = front ? 0.66 : bench ? 0.7 : 0.68;
    sm(new THREE.BoxGeometry(0.5, 0.12, 0.52), leather, 0.04, cy, 0);                  // 방석
    sm(new THREE.BoxGeometry(0.42, 0.02, 0.3), insert, 0.06, cy + 0.065, 0);
    const back = new THREE.Group(); back.position.set(-0.2, cy + 0.04, 0); back.rotation.z = 0.2; S.add(back);
    mk(back, new THREE.BoxGeometry(0.12, 0.62, 0.52), leather, 0, 0.31, 0, o);
    mk(back, new THREE.BoxGeometry(0.02, 0.48, 0.3), insert, 0.06, 0.3, 0, o);
    mk(back, new THREE.BoxGeometry(0.004, 0.5, 0.004), stitch, 0.071, 0.3, 0.15, o); mk(back, new THREE.BoxGeometry(0.004, 0.5, 0.004), stitch, 0.071, 0.3, -0.15, o);
    [-1, 1].forEach(k => mk(back, new THREE.BoxGeometry(0.14, 0.5, 0.06), leather, 0.03, 0.3, k * 0.25, o));   // 옆 날개
    if (front) mk(back, new THREE.BoxGeometry(0.02, 0.26, 0.36), dash, -0.07, 0.3, 0, o);   // 등받이 뒤 주머니
    [-1, 1].forEach(k => mk(back, new THREE.CylinderGeometry(0.007, 0.007, 0.06), silver, -0.01, 0.64, k * 0.07, o));
    mk(back, new THREE.BoxGeometry(0.09, 0.13, 0.24), leather, 0.0, 0.7, 0, o);      // 머리 받침 (머리 뒤, 머리 위쪽은 보임)
    if (!front && !bench) [-1, 1].forEach(k => mk(S, new THREE.BoxGeometry(0.3, 0.04, 0.06), leather, -0.04, cy + 0.26, k * 0.27, o));   // 캡틴 시트 팔걸이
    seatMeshes[id] = { S, cy };
    return S;
  };
  seat('fl', 0.02, -0.42, true); seat('fr', 0.02, 0.42, true);
  if (sedan) {   // 뒷자리 긴 의자 (가운데까지) · tl = 뒷자리 왼쪽 · tr = 뒷자리 가운데
    seat('rl', -0.84, -0.44, false, true); seat('rr', -0.84, 0.44, false, true);   // 똥차라 뒷자리 무릎 앞이 좁다
    { const mid = seat('tr', -0.84, 0, false, true); mid.scale.z = 0.7; }
    seatMeshes.tl = seatMeshes.rl;
  } else {
    seat('rl', -0.88, -0.42, false); seat('rr', -0.88, 0.42, false);
    seat('tl', -1.85, -0.42, false, true); seat('tr', -1.85, 0.42, false, true);
  }
  // ── 유나 카시트: 조이(Joie) 스핀 360 — 검정 천 · 짙은 회색 안쪽 쿠션 · 큰 차양(그물 창) · 옆 그물 패널 · 둥근 회전 받침 + ISOFIX + 바닥 지지다리 ──
  const kidSeat = new THREE.Group(); root.add(kidSeat);
  { const blk = L('#1e2023', { side: DS }), blk2 = L('#2a2c30'), inner = L('#46494f'), baseM = L('#2b2d31'), ks = (geo, mat, x, y, z, r) => mk(kidSeat, geo, mat, x, y, z, { ...o, r });
    // 받침: 둥근 회전판 · 은색 띠 · ISOFIX 팔 · 앞쪽 바닥 지지다리
    ks(new THREE.CylinderGeometry(0.21, 0.23, 0.08, 32), baseM, 0.0, 0.76, 0);
    ks(new THREE.TorusGeometry(0.215, 0.007, 6, 36), L('#adb5bd'), 0.0, 0.79, 0, [Math.PI / 2, 0, 0]);
    [-1, 1].forEach(k => ks(new THREE.BoxGeometry(0.22, 0.03, 0.03), L('#868e96'), -0.2, 0.74, k * 0.15));
    ks(new THREE.BoxGeometry(0.035, 0.36, 0.05), L('#3d4046'), 0.26, 0.56, 0); ks(new THREE.BoxGeometry(0.09, 0.03, 0.1), L('#3d4046'), 0.27, 0.4, 0);
    // 의자 통: 둥근 앞 · 깊은 옆 (둥글게)
    ks(new THREE.BoxGeometry(0.34, 0.1, 0.38), blk, 0.0, 0.85, 0);
    ks(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 16), blk, 0.17, 0.86, 0, [Math.PI / 2, 0, 0]);   // 둥근 앞 끝
    ks(new THREE.BoxGeometry(0.28, 0.03, 0.26), inner, 0.03, 0.91, 0);
    ks(new THREE.BoxGeometry(0.08, 0.66, 0.42), blk, -0.18, 1.14, 0, [0, 0, 0.1]);         // 등받이
    ks(new THREE.BoxGeometry(0.03, 0.56, 0.28), inner, -0.13, 1.14, 0, [0, 0, 0.1]);
    [-1, 1].forEach(k => {
      ks(new THREE.SphereGeometry(1, 20, 14), blk, -0.03, 1.04, k * 0.21, null).scale.set(0.2, 0.24, 0.06);   // 몸 옆 날개 (둥글게)
      ks(new THREE.SphereGeometry(1, 16, 10), blk2, 0.0, 1.0, k * 0.265, null).scale.set(0.12, 0.12, 0.01);   // 옆 그물 패널
      ks(new THREE.SphereGeometry(1, 18, 12), inner, -0.05, 1.42, k * 0.17, null).scale.set(0.12, 0.13, 0.035);   // 머리 쿠션
      ks(new THREE.SphereGeometry(1, 18, 12), blk, -0.06, 1.42, k * 0.205, null).scale.set(0.15, 0.17, 0.04);     // 머리 날개
      ks(new THREE.BoxGeometry(0.08, 0.1, 0.05), inner, -0.02, 1.2, k * 0.08);               // 어깨 패드
    });
    ks(new THREE.BoxGeometry(0.08, 0.3, 0.38), blk, -0.13, 1.44, 0);                        // 머리 받침
    // 큰 차양: 머리 위 반원 지붕이 앞으로 나와 있고, 위에 그물 창
    { const cn = ks(new THREE.CylinderGeometry(0.23, 0.23, 0.44, 24, 1, true, -Math.PI / 2, Math.PI), blk, 0.05, 1.38, 0, [0, 0, Math.PI / 2]);
      cn.rotation.set(-Math.PI / 2, 0, Math.PI / 2);   // 원기둥 축 → 앞뒤(x), 반쪽 → 위
      ks(new THREE.TorusGeometry(0.23, 0.012, 6, 24, Math.PI), blk2, 0.27, 1.38, 0, [0, Math.PI / 2, 0]);   // 앞 테두리
      ks(new THREE.BoxGeometry(0.16, 0.01, 0.12), L('#5c636b', { transparent: true, opacity: 0.55 }), 0.02, 1.612, 0);   // 그물 창
    }
    // 옆 'Joie' 글자 (문 쪽)
    { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const c = cv.getContext('2d'); c.fillStyle = '#ffffff'; c.font = 'italic bold 34px Arial'; c.textBaseline = 'middle'; c.fillText('Joie', 20, 26);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const lg = ks(new THREE.PlaneGeometry(0.1, 0.0375), new THREE.MeshBasicMaterial({ map: tx, transparent: true }), 0.08, 0.86, -0.192); lg.rotation.y = Math.PI; }
    // 유나 몸 · 다리 (노래하면 콩콩) · 5점식 벨트 + 가슴 클립
    ks(new THREE.CapsuleGeometry(0.1, 0.12, 4, 10), L('#ffd43b'), -0.03, 1.03, 0, null).scale.set(0.8, 1, 1.1);
    const legs = new THREE.Group(); legs.position.set(0.06, 0.94, 0); kidSeat.add(legs);
    [-1, 1].forEach(k => { const lg = new THREE.Group(); lg.position.z = k * 0.06; legs.add(lg);
      mk(lg, new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), L('#ffa8c5'), 0.13, 0, 0, { ...o, r: [0, 0, Math.PI / 2 - 0.25] });
      mk(lg, new THREE.SphereGeometry(0.05, 10, 8), L('#ffffff'), 0.27, -0.04, 0, { ...o, s: [1.4, 0.8, 1] });
      lg.userData.k = k; });
    kidSeat.userData.legs = legs;
    const strapM = L('#2b2f34'), strap = (a, b2) => { const m = mk(kidSeat, new THREE.BoxGeometry(0.035, 1, 0.012), strapM, 0, 0, 0, o); limb(m, new THREE.Vector3(...a), new THREE.Vector3(...b2)); };
    [-1, 1].forEach(k => { strap([-0.08, 1.24, k * 0.07], [0.06, 1.0, k * 0.045]); strap([0.06, 1.0, k * 0.045], [0.1, 0.93, 0]); strap([0.0, 0.92, k * 0.12], [0.1, 0.93, 0]); });
    ks(new THREE.BoxGeometry(0.03, 0.035, 0.09), L('#e03131'), 0.05, 1.07, 0);            // 가슴 클립
    ks(new THREE.BoxGeometry(0.04, 0.05, 0.06), L('#ced4da'), 0.11, 0.94, 0);             // 버클
  }
  // ── 사람 · 산책 친구 ──
  const people = {};
  const setPeople = (map) => {
    ['fl', 'fr', 'rl', 'rr', 'tl', 'tr'].forEach(id => {
      const who = map[id] || null, cur = people[id];
      if (cur && cur.who === who) return;
      if (cur) { root.remove(cur.root); people[id] = null; }
      if (!who || who === 'yuna') return;
      const P = cabinPerson(who), sm = seatMeshes[id]; P.root.position.set(sm.S.position.x + 0.02, sm.cy + 0.06, sm.S.position.z); root.add(P.root); P.seat = id; people[id] = P;
    });
    const ys = map.tl === 'yuna' ? 'tl' : 'rl', sm = seatMeshes[ys];
    kidSeat.position.set(sm.S.position.x, 0, eye(ys).p[2]); kidSeat.userData.seat = ys;   // 카시트 가운데 = 유나 눈
  };
  let pet = null;
  const setPet = (kind) => {
    if (pet && pet.kind === kind) return; if (pet) { root.remove(pet.root); pet = null; } if (!kind) return;
    pet = makePet(kind); pet.root.traverse(m => { m.castShadow = false; }); pet.root.scale.setScalar(1.2); pet.root.position.set(sedan ? -0.6 : -0.85, 0.4, 0.02); pet.root.rotation.y = Math.PI / 2; root.add(pet.root);
  };
  // 유나 눈 자리 (차 기준): 카시트 위 · 앞을 조금 오른쪽(가운데)으로 바라봄
  const eye = (seatId) => sedan ? { p: [-0.86, 1.4, -0.29], look: [1.9, 0.95, 0.3] } : seatId === 'tl' ? { p: [-1.83, 1.36, -0.26], look: [1.9, 0.95, 0.3] } : { p: [-0.9, 1.4, -0.27], look: [1.9, 0.95, 0.3] };
  const SC = sedan ? 0.8 : 1, eyeOut = (seatId) => { const e = eye(seatId); return { p: e.p.map(v => v * SC), look: e.look.map(v => v * SC) }; };   // 밖에서 쓰는 눈 자리 (줄인 만큼)
  // ── 화면 그리기 ──
  let lastDraw = -1, lastKey = '';
  const draw = (t, op) => {
    const kmh = Math.round(Math.abs(op.v || 0) * 3.6);
    { const c = clCv.getContext('2d'), Wc = 320, Hc = 128;
      c.fillStyle = '#05070a'; c.fillRect(0, 0, Wc, Hc);
      const ring = (cx, val, col) => { c.lineWidth = 8; c.strokeStyle = '#1f2937'; c.beginPath(); c.arc(cx, 70, 46, Math.PI * 0.75, Math.PI * 2.25); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(cx, 70, 46, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, val)); c.stroke(); };
      ring(62, kmh / 120, '#4dabf7'); ring(258, 0.18 + Math.min(0.6, kmh / 140), '#e9ecef');
      c.fillStyle = '#ffffff'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(kmh), 62, 68);
      c.font = '13px Arial'; c.fillStyle = '#adb5bd'; c.fillText('km/h', 62, 96); c.fillText('POWER', 258, 96);
      c.fillStyle = '#e9ecef'; c.font = 'bold 22px Arial'; c.fillText('D', 160, 30);
      c.fillStyle = '#69db7c'; c.font = '15px Arial'; c.fillText('ECON', 160, 108);
      c.fillStyle = '#f8f9fa'; c.beginPath(); c.moveTo(160, 52); c.lineTo(176, 88); c.lineTo(160, 80); c.lineTo(144, 88); c.closePath(); c.fill();
      clTex.needsUpdate = true; }
    { const c = scCv.getContext('2d'), Wc = 384, Hc = 224;
      if (op.title) {
        const gr = c.createLinearGradient(0, 0, Wc, Hc); gr.addColorStop(0, '#3b1f5c'); gr.addColorStop(1, '#0b3b5c'); c.fillStyle = gr; c.fillRect(0, 0, Wc, Hc);
        c.fillStyle = '#ffd43b'; c.font = '54px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🎵', 70, 92);
        c.fillStyle = '#ffffff'; c.font = "bold 30px 'Paperlogy', sans-serif"; c.textAlign = 'left';
        let tt = op.title; while (c.measureText(tt).width > 250 && tt.length > 2) tt = tt.slice(0, -2) + '…';
        c.fillText(tt, 118, 80); c.font = "20px 'Paperlogy', sans-serif"; c.fillStyle = '#ced4da'; c.fillText('아빠 차 노래', 118, 114);
        for (let i = 0; i < 16; i++) { const h = 10 + Math.abs(Math.sin(t * 5 + i * 0.9) * Math.cos(t * 3.1 + i * 1.7)) * 46; c.fillStyle = `hsl(${(i * 22 + t * 40) % 360},80%,65%)`; c.fillRect(30 + i * 21, 205 - h, 14, h); }
      } else {   // 지도: 길 · 파란 경로 · 내 차 화살표
        c.fillStyle = '#e9ecef'; c.fillRect(0, 0, Wc, Hc);
        c.save(); c.translate(Wc / 2, Hc * 0.66); c.rotate(-(op.h || 0) + Math.PI / 2);
        c.strokeStyle = '#ffffff'; c.lineWidth = 14; const off = ((op.x || 0) * 3) % 80, offz = ((op.z || 0) * 3) % 80;
        for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 80 - off, -300); c.lineTo(i * 80 - off, 300); c.stroke(); c.beginPath(); c.moveTo(-300, i * 80 - offz); c.lineTo(300, i * 80 - offz); c.stroke(); }
        c.fillStyle = '#b2f2bb'; c.fillRect(30 - off, 20 - offz, 40, 40); c.fillRect(-130 - off, -60 - offz, 40, 40);
        c.restore();
        if (op.route) { c.strokeStyle = '#339af0'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(Wc / 2, Hc * 0.66); c.lineTo(Wc / 2, 26); c.stroke(); }
        c.fillStyle = '#1c7ed6'; c.beginPath(); c.moveTo(Wc / 2, Hc * 0.66 - 16); c.lineTo(Wc / 2 + 12, Hc * 0.66 + 12); c.lineTo(Wc / 2, Hc * 0.66 + 5); c.lineTo(Wc / 2 - 12, Hc * 0.66 + 12); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.94)'; c.fillRect(0, 0, Wc, 34); c.fillStyle = '#212529'; c.font = "bold 20px 'Paperlogy', sans-serif"; c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(op.route ? `🧭 ${op.route}` : '🚗 아빠가 운전해요', 12, 18);
      }
      scTex.needsUpdate = true; }
  };
  // 매 프레임: 핸들 돌리기 · 아빠 손 · 노래하면 고개 까딱 · 유나 발 콩콩 · 화면
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vE = new THREE.Vector3(), hands = [new THREE.Object3D(), new THREE.Object3D()];
  hands[0].position.set(-0.01, 0.06, -0.17); hands[1].position.set(-0.01, 0.06, 0.17); hands.forEach(h => spin.add(h));
  const update = (dt, t, op) => {
    spin.rotation.x += ((op.steer || 0) * -2.6 - spin.rotation.x) * Math.min(1, dt * 6);
    const music = !!op.title;
    root.updateMatrixWorld(true);
    Object.values(people).forEach((P, n) => {
      if (!P) return;
      const bob = music ? Math.sin(t * 5.2 + n * 1.3) : 0;
      P.head.rotation.z = bob * 0.12; P.head.rotation.x = (music ? Math.sin(t * 2.6 + n) * 0.1 : 0);
      if (P.who === 'mom' && !music) P.head.rotation.y = Math.max(0, Math.sin(t * 0.35)) * -0.6 * (P.seat[1] === 'r' ? -1 : 1);   // 엄마는 가끔 유나 쪽을 봄
      P.arms.forEach((A, i) => {
        // 어깨 (사람 기준)
        vA.set(-0.08, 0.5, A.k * 0.19); P.torso.localToWorld(vA); P.root.worldToLocal(vA);
        if (P.seat === 'fl') { hands[i].getWorldPosition(vE); P.root.worldToLocal(vE); }
        else vE.set(0.28 + (music && P.seat[0] !== 'f' ? Math.max(0, Math.sin(t * 5.2 + i * Math.PI)) * 0.06 : 0), 0.18 + (music ? Math.max(0, Math.sin(t * 5.2 + i * Math.PI)) * 0.12 : 0), A.k * 0.13);
        vB.copy(vA).lerp(vE, 0.5); vB.y -= 0.1; vB.z += A.k * 0.05;
        limb(A.up, vA, vB); limb(A.lo, vB, vE); A.hand.position.copy(vE);
      });
    });
    const legs = kidSeat.userData.legs; legs.children.forEach(lg => { lg.rotation.z = music ? Math.max(0, Math.sin(t * 5.2 + lg.userData.k * 1.6)) * 0.35 : Math.sin(t * 0.8 + lg.userData.k) * 0.05; });
    if (pet) pet.root.position.y = 0.4 + (music ? Math.abs(Math.sin(t * 5.2)) * 0.05 : 0);
    const key = `${op.title}|${op.route}`;
    if (t - lastDraw > (music ? 0.12 : 0.3) || key !== lastKey) { lastDraw = t; lastKey = key; draw(t, op); }
  };
  root.visible = false; root.scale.setScalar(SC);
  return { root, setPeople, setPet, eye: eyeOut, update };
}

// ─────────────────────────────── 유아 킥보드 (스쿳앤라이드 하이웨이킥 1, 로즈 핑크, 사용자가 준 사진대로) ───────────────────────────────
// 원점 = 땅, 앞 +z. 앞바퀴 둘(검은 타이어 + 분홍 살 휠) · 뒷바퀴 하나, 앞쪽 분홍 몸통에서 뒤로 이어진 안장(검은 방석),
// 은색 기둥 위 낮은 T 핸들(아이용), 발판 뒤쪽에서 올라가는 키 큰 검은 밀대 + T 손잡이(어른용)
export function makeScooter() {
  const root = new THREE.Group();
  const rose = L('#e6a2ad'), roseD = L('#c9707f'), black = L('#26262b'), silver = L('#c9ccd1'), white = L('#f1f3f5');
  const tube = (a, b, r, mat) => {   // a → b 로 이어지는 둥근 막대
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), mat); m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); m.castShadow = true; root.add(m); return m;
  };
  // 바퀴: 검은 타이어 + 흰 테 + 분홍 살 휠
  const wheels = [];
  [[-0.125, 0.2, 0.068], [0.125, 0.2, 0.068], [0, -0.34, 0.045]].forEach(([x, z, r]) => {
    const w = new THREE.Group(); w.position.set(x, r, z); root.add(w);
    mk(w, new THREE.TorusGeometry(r * 0.78, r * 0.24, 8, 20), black, 0, 0, 0, { r: [0, Math.PI / 2, 0] });
    mk(w, new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.03, 18), white, 0, 0, 0, { r: [0, 0, Math.PI / 2] });
    mk(w, new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.034, 18), roseD, 0, 0, 0, { r: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 4; i++) mk(w, new THREE.BoxGeometry(0.036, r * 1.05, 0.008), L('#f2c4cc'), 0, 0, 0, { r: [i * Math.PI / 4, 0, 0], cast: false });   // 살 (굴러가는 게 보임)
    mk(w, new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.04, 10), white, 0, 0, 0, { r: [0, 0, Math.PI / 2] });
    wheels.push({ w, r });
  });
  // 앞 몸통: 앞바퀴 사이에서 위로 솟은 분홍 덩어리 (사진의 둥근 머리 부분) + 앞 바퀴 축 덮개
  mk(root, new THREE.BoxGeometry(0.2, 0.05, 0.16), rose, 0, 0.075, 0.2);
  mk(root, new THREE.SphereGeometry(0.085, 16, 12), rose, 0, 0.2, 0.17, { s: [0.95, 1.25, 1.05] });
  mk(root, new THREE.CylinderGeometry(0.05, 0.065, 0.06, 14), black, 0, 0.1, 0.19);   // 목 부분 검은 이음매
  mk(root, new THREE.BoxGeometry(0.035, 0.05, 0.02), black, 0, 0.22, 0.25);   // 앞 손잡이 고리
  // 안장: 앞 몸통에서 뒤로 길게 + 검은 방석
  mk(root, new THREE.SphereGeometry(0.1, 16, 12), rose, 0, 0.23, 0.02, { s: [0.75, 0.38, 1.55] });
  mk(root, new THREE.SphereGeometry(0.08, 14, 10), black, 0, 0.262, 0.0, { s: [0.7, 0.18, 1.45] });
  tube([0, 0.09, -0.06], [0, 0.21, -0.02], 0.025, rose);   // 안장 받침
  // 발판: 앞에서 뒤까지 낮은 분홍 판, 위에 검은 고무
  mk(root, new THREE.BoxGeometry(0.14, 0.035, 0.5), rose, 0, 0.075, -0.1);
  mk(root, new THREE.BoxGeometry(0.11, 0.004, 0.3), black, 0, 0.094, -0.17, { cast: false });
  mk(root, new THREE.SphereGeometry(0.05, 10, 8), rose, 0, 0.08, -0.34, { s: [0.8, 0.7, 1] });   // 뒷바퀴 덮개(브레이크)
  // 아이용 낮은 핸들: 은색 기둥 + 검은 T
  tube([0, 0.27, 0.16], [0, 0.42, 0.14], 0.014, silver);
  tube([0, 0.43, 0.14], [0, 0.4, 0.14], 0.025, black);
  tube([-0.15, 0.44, 0.13], [0.15, 0.44, 0.13], 0.016, black);
  [-1, 1].forEach(k => { tube([k * 0.1, 0.44, 0.13], [k * 0.15, 0.44, 0.13], 0.024, black); mk(root, new THREE.SphereGeometry(0.03, 10, 8), black, k * 0.16, 0.44, 0.13); });
  // 어른용 키 큰 밀대: 발판 뒤에서 위로, 끝에 검은 T 손잡이 + 동그란 로고
  tube([0, 0.09, -0.27], [0, 0.82, -0.31], 0.018, black);
  mk(root, new THREE.BoxGeometry(0.05, 0.07, 0.05), black, 0, 0.13, -0.27);   // 밀대 받침
  tube([-0.17, 0.83, -0.31], [0.17, 0.83, -0.31], 0.016, black);
  [-1, 1].forEach(k => { tube([k * 0.11, 0.83, -0.31], [k * 0.17, 0.83, -0.31], 0.024, black); mk(root, new THREE.SphereGeometry(0.03, 10, 8), black, k * 0.18, 0.83, -0.31); });
  mk(root, new THREE.CylinderGeometry(0.026, 0.026, 0.012, 14), white, 0, 0.83, -0.295, { r: [Math.PI / 2, 0, 0] });
  const roll = (d) => wheels.forEach(({ w, r }) => { w.rotation.x += d / r; });
  return { root, roll, seatY: 0.28, seatZ: -0.01, barZ: -0.31, barY: 0.83 };
}
