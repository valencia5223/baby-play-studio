// 🐶🚗 유나의 모험: 단지 산책 친구(강아지·고양이) · 420동 앞 주차장과 차 (three.js 모델)
//  - 산책 친구: makePet(kind). 원점 = 발바닥 가운데, 앞이 +z. 목줄은 collar(목걸이 고리) 위치에 묶는다
//  - 차: makeCar(type, color). 옆모습 단면(앞이 +x)을 폭만큼 밀어 만든다. 아빠 차는 'pilot'
//    (혼다 파일럿 4세대 2023 은 makePilot 에서 실제 생김새대로 따로 만든다)
//  - buildParking: 420동 동쪽(집 창 쪽) 길 사이 주차장 칸 + 차들, 길찾기에서 차 자리를 막는다
import * as THREE from 'three';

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
//  실제 제원: 길이 5.07 · 폭 1.99 · 높이 1.80 · 축간거리 2.89m, 앞 오버행 약 0.98 · 뒤 1.20, 255/50R20 (바퀴 반지름 0.383)
//  생김새: 곧게 선 팔각 그릴(유광 검정 가로 메시) + 그릴 위 모서리의 가는 LED 헤드램프, 길고 평평한 보닛,
//  아래 범퍼 넓은 검은 흡기구 + 양옆 세로 안개등, 유광 검정 B·C 필러, 굵은 차체색 D 필러, 허리선 크롬, 어깨 캐릭터 라인,
//  넓은 가로 미등이 옆판에서 테일게이트로 이어짐, 차체색 루프 스포일러, 테일게이트에 H 엠블럼 + 'PILOT' 글자, 루프랙 · 파노라마 선루프 · 샤크핀
function emblemTex() {   // 혼다 H 엠블럼 (크롬)
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 104;
  const c = cv.getContext('2d');
  const gr = c.createLinearGradient(0, 0, 0, 104); gr.addColorStop(0, '#f8f9fa'); gr.addColorStop(0.5, '#adb5bd'); gr.addColorStop(1, '#e9ecef');
  c.strokeStyle = gr; c.lineWidth = 9; c.beginPath();
  if (c.roundRect) c.roundRect(7, 7, 114, 90, [26, 26, 34, 34]); else c.rect(7, 7, 114, 90); c.stroke();
  c.fillStyle = gr; c.beginPath();   // 위가 넓고 다리가 살짝 벌어진 H
  c.moveTo(30, 20); c.lineTo(46, 20); c.lineTo(50, 45); c.lineTo(78, 45); c.lineTo(82, 20); c.lineTo(98, 20);
  c.lineTo(90, 86); c.lineTo(76, 86); c.lineTo(78, 60); c.lineTo(50, 60); c.lineTo(52, 86); c.lineTo(38, 86); c.closePath(); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function letterTex(text) {   // 테일게이트 글자 (어두운 크롬, 띄엄띄엄)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
  const c = cv.getContext('2d'); c.fillStyle = '#5c636b'; c.font = 'bold 50px Arial, sans-serif'; c.textBaseline = 'middle';
  const n = text.length; for (let i = 0; i < n; i++) { c.textAlign = 'center'; c.fillText(text[i], 40 + i * (432 / (n - 1)), 34); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makePilot() {
  const root = new THREE.Group();
  const W = 1.99, HW = W / 2, GW = 1.8, R = 0.383, AX = [-1.335, 1.555];
  const paint = L('#fbfcfe'), gloss = L('#111417', { side: THREE.DoubleSide }), black = SM('black', () => L('#1d2228', { side: THREE.DoubleSide }));
  const glass = SM('glass', () => L('#26323f', { side: THREE.DoubleSide })), chrome = L('#d5d9de'), dgray = L('#3a3f45');
  const head = L('#e7f5ff', { emissive: '#000000' }), tail = L('#b3121b', { emissive: '#000000' }), tailLed = L('#ff4d4f', { emissive: '#000000' });
  const ext = (pts, depth, bev, mat) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: depth - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.04, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -(depth - bev * 2) / 2); const m = mk(root, g, mat, 0, 0, 0); m.receiveShadow = true; return m;
  };
  const box = (w, h, d, mat, x, y, z, o) => mk(root, new THREE.BoxGeometry(w, h, d), mat, x, y, z, { cast: false, ...o });
  const both = (fn) => [-1, 1].forEach(fn);
  // 아랫몸 (허리선까지, 폭 전체) + 윗몸(유리 있는 부분, 안쪽으로 좁게)
  ext([[-2.5, 0.33], [2.45, 0.33], [2.535, 0.46], [2.54, 0.99], [2.44, 1.08], [1.22, 1.17], [-2.4, 1.21], [-2.525, 1.13], [-2.535, 0.55]], W, 0.07, paint);
  ext([[1.28, 1.12], [0.28, 1.76], [0.05, 1.79], [-2.12, 1.78], [-2.43, 1.75], [-2.47, 1.62], [-2.5, 1.12]], GW, 0.09, paint);
  // 어깨 캐릭터 라인 · 허리선 크롬 · 문 틈 · 손잡이
  both(k => {
    const z = k * (HW + 0.004);
    box(4.6, 0.018, 0.012, paint, -0.05, 1.0, k * (HW + 0.01));
    box(3.3, 0.022, 0.012, chrome, -0.5, 1.2, k * (GW / 2 + 0.015));
    [[1.12, 0.47, 1.17], [-0.18, 0.4, 1.19], [-1.3, 0.86, 1.2]].forEach(([x, y0, y1]) => box(0.012, y1 - y0, 0.01, dgray, x, (y0 + y1) / 2, z));
    [0.2, -1.1].forEach(x => box(0.2, 0.035, 0.03, chrome, x, 1.06, k * (HW + 0.015)));
    box(4.3, 0.12, 0.014, black, -0.05, 0.39, z);   // 아래 검은 클래딩
  });
  // 옆 유리 (앞문 · 뒷문 · 뒤 쪽창) + 유광 검정 B·C 필러
  const dlo = new THREE.ShapeGeometry(new THREE.Shape([[1.12, 1.21], [0.38, 1.69], [-1.95, 1.7], [-2.1, 1.44], [-2.14, 1.22]].map(([x, y]) => new THREE.Vector2(x, y))));
  both(k => {
    const z = k * (GW / 2 + 0.006);
    mk(root, dlo, glass, 0, 0, z, { cast: false });
    box(0.13, 0.5, 0.012, gloss, -0.18, 1.45, k * (GW / 2 + 0.012));
    box(0.15, 0.5, 0.012, gloss, -1.28, 1.45, k * (GW / 2 + 0.012));
  });
  // 앞유리 · 뒷유리 (경사면에 붙임)
  const slab = (a, b, w, mat, off = 0.06) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const m = box(len, 0.02, w, mat, (a[0] + b[0]) / 2 + Math.sin(ang) * off, (a[1] + b[1]) / 2 - Math.cos(ang) * off, 0); m.rotation.z = ang; return m;
  };
  slab([1.24, 1.15], [0.3, 1.75], 1.62, glass);
  slab([-2.47, 1.62], [-2.5, 1.2], 1.36, glass, 0.1);
  box(0.02, 0.025, 0.55, black, -2.6, 1.3, 0.15, { r: [0.3, 0, 0] });   // 뒷와이퍼
  // 지붕: 파노라마 선루프 · 루프랙 · 샤크핀 · 스포일러(+보조 제동등)
  box(1.5, 0.012, 1.24, glass, -0.62, 1.835, 0);
  both(k => { box(2.2, 0.045, 0.06, black, -1.0, 1.86, k * 0.72); [0.05, -2.05].forEach(x => box(0.12, 0.06, 0.07, black, x, 1.83, k * 0.72)); });
  { const f = mk(root, new THREE.ConeGeometry(0.06, 0.2, 4), gloss, -2.0, 1.88, 0, { r: [0, 0, Math.PI / 2] }); f.scale.set(0.6, 1, 0.5); }
  box(0.18, 0.05, 1.72, paint, -2.5, 1.76, 0, { cast: true });
  box(0.02, 0.02, 0.5, tailLed, -2.6, 1.745, 0);
  // ── 앞 ──
  const FX = 2.585;
  const face = (shape, mat, x, dy = 0) => { const m = mk(root, new THREE.ShapeGeometry(new THREE.Shape(shape.map(([zz, y]) => new THREE.Vector2(zz, y + dy)))), mat, x, 0, 0, { cast: false }); m.rotation.y = Math.PI / 2; return m; };
  face([[-0.65, 0.98], [0.65, 0.98], [0.65, 0.68], [0.48, 0.52], [-0.48, 0.52], [-0.65, 0.68]], gloss, FX);   // 팔각 그릴
  for (let y = 0.56; y < 0.96; y += 0.055) { const w = y < 0.68 ? 0.96 + (y - 0.52) / 0.16 * 0.34 : 1.28; box(0.02, 0.014, w, dgray, FX + 0.008, y, 0); }
  box(0.02, 0.025, 1.3, gloss, FX + 0.01, 0.985, 0);
  { const em = mk(root, new THREE.PlaneGeometry(0.22, 0.18), new THREE.MeshBasicMaterial({ map: emblemTex(), transparent: true }), FX + 0.022, 0.8, 0, { cast: false }); em.rotation.y = Math.PI / 2; }
  both(k => {   // 가는 LED 헤드램프 (그릴 위 모서리에서 바깥으로) + 안쪽으로 꺾인 주간등
    box(0.03, 0.13, 0.31, SM('lamp', () => L('#2b3036')), FX - 0.005, 0.93, k * 0.81);
    box(0.02, 0.022, 0.3, head, FX + 0.012, 0.985, k * 0.81);
    box(0.02, 0.06, 0.02, head, FX + 0.012, 0.95, k * 0.665);
    box(0.16, 0.09, 0.02, SM('lamp', () => L('#2b3036')), 2.47, 0.94, k * (HW + 0.012));   // 옆으로 감기는 램프 끝
    box(0.14, 0.018, 0.022, head, 2.48, 0.975, k * (HW + 0.014));
    [0.74, 0.86].forEach(zz => mk(root, new THREE.SphereGeometry(0.03, 10, 8), chrome, FX + 0.005, 0.92, k * zz, { cast: false }));
    box(0.025, 0.17, 0.09, gloss, FX, 0.5, k * 0.84);           // 안개등 자리 (세로)
    box(0.02, 0.1, 0.03, head, FX + 0.01, 0.51, k * 0.84);
  });
  box(0.03, 0.12, 1.24, gloss, FX, 0.43, 0);                       // 아래 흡기구
  box(0.03, 0.035, 1.0, chrome, FX + 0.005, 0.355, 0);             // 은색 하부 가니시
  const plate = new THREE.MeshBasicMaterial({ map: plateTex('아빠 차') });
  { const p = mk(root, new THREE.PlaneGeometry(0.52, 0.11), plate, FX + 0.025, 0.44, 0, { cast: false }); p.rotation.y = Math.PI / 2; }
  // ── 뒤 ──
  const BX = -2.578;
  both(k => {   // 넓은 가로 미등: 옆판에서 테일게이트로
    box(0.03, 0.13, 0.55, tail, BX, 1.13, k * 0.69);
    box(0.02, 0.03, 0.5, tailLed, BX - 0.012, 1.17, k * 0.7);
    box(0.02, 0.07, 0.02, tailLed, BX - 0.012, 1.13, k * 0.46);
    box(0.32, 0.11, 0.02, tail, -2.4, 1.13, k * (HW + 0.01));
    box(0.02, 0.04, 0.12, tail, BX, 0.47, k * 0.82);               // 범퍼 반사판
  });
  { const em = mk(root, new THREE.PlaneGeometry(0.2, 0.165), new THREE.MeshBasicMaterial({ map: emblemTex(), transparent: true }), BX - 0.015, 1.1, 0, { cast: false }); em.rotation.y = -Math.PI / 2; }
  { const lt = mk(root, new THREE.PlaneGeometry(0.72, 0.09), new THREE.MeshBasicMaterial({ map: letterTex('PILOT'), transparent: true }), BX - 0.012, 0.96, 0, { cast: false }); lt.rotation.y = -Math.PI / 2; }
  { const p = mk(root, new THREE.PlaneGeometry(0.52, 0.11), plate, BX - 0.015, 0.76, 0, { cast: false }); p.rotation.y = -Math.PI / 2; }
  box(0.04, 0.17, 1.9, black, BX + 0.005, 0.42, 0);
  box(0.03, 0.035, 0.9, chrome, BX - 0.01, 0.36, 0);
  // 사이드미러 (차체색 + 방향지시등)
  both(k => {
    box(0.18, 0.05, 0.12, black, 1.02, 1.2, k * (HW + 0.02));
    box(0.16, 0.13, 0.17, paint, 0.98, 1.28, k * (HW + 0.09), { cast: true });
    box(0.06, 0.015, 0.12, L('#ffa94d'), 1.06, 1.24, k * (HW + 0.1));
  });
  // 바퀴: 20인치, 은색 투톤 5쌍 스포크 + 검은 휠 아치
  const tire = SM('tire', () => L('#202326')), well = SM('well', () => new THREE.MeshBasicMaterial({ color: '#15181b', side: THREE.DoubleSide }));
  AX.forEach(ax => both(k => {
    const zc = k * (HW - 0.12);
    mk(root, new THREE.CylinderGeometry(R, R, 0.255, 24), tire, ax, R, zc, { r: [Math.PI / 2, 0, 0] });
    mk(root, new THREE.CylinderGeometry(0.27, 0.27, 0.02, 20), dgray, ax, R, zc + k * 0.12, { r: [Math.PI / 2, 0, 0], cast: false });
    for (let s2 = 0; s2 < 10; s2++) { const a = s2 * Math.PI / 5 + (s2 % 2 ? 0.12 : -0.12); const sp = box(0.032, 0.25, 0.012, chrome, ax + Math.sin(a) * 0.125, R + Math.cos(a) * 0.125, zc + k * 0.132); sp.rotation.z = -a; }
    mk(root, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), dgray, ax, R, zc + k * 0.14, { r: [Math.PI / 2, 0, 0], cast: false });
    const wl = mk(root, new THREE.CircleGeometry(R + 0.05, 20, 0, Math.PI), well, ax, R - 0.02, k * (HW + 0.003), { cast: false }); if (k < 0) wl.rotation.y = Math.PI;
    const ar = mk(root, new THREE.RingGeometry(R + 0.05, R + 0.11, 20, 1, 0, Math.PI), black, ax, R - 0.02, k * (HW + 0.006), { cast: false }); if (k < 0) ar.rotation.y = Math.PI;
  }));
  const setLights = (on) => { head.emissive.set(on ? '#fff3bf' : '#000000'); tail.emissive.set(on ? '#c92a2a' : '#000000'); tailLed.emissive.set(on ? '#ff6b6b' : '#000000'); };
  return { root, setLights, length: 5.07, width: W };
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
// x0~x1 (차 앞이 x0 = 건물 쪽), stalls = [[za, zb], ...] 칸, gap = [za, zb] 사람 다니는 길, dad = 아빠 차 칸 번호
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
    car.root.position.set(cx, Y, zc); car.root.rotation.y = Math.PI;   // 앞이 건물 쪽(-x)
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
