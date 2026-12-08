// 🛝 유나의 모험 · 단지 산책 거리 (three.js): AdventureGame.jsx 가 buildWalk(ctx) 로 붙인다
//  - 놀이터(미끄럼틀 · 그네 · 시소 · 모래놀이), 계절 꽃밭(꽃 냄새 맡기, 꺾지 않기), 이웃 인사(경비 아저씨 · 할머니 · 택배 아저씨),
//    다람쥐(주운 도토리 · 밤 · 솔방울 주기), 물웅덩이 첨벙(비 올 때), 눈사람(눈이 쌓였을 때), 눈 발자국
//  - 실제 날씨(adventureWalkData.fetchWeather): 하늘색 · 빛 · 안개 · 구름 · 비 · 눈 · 쌓인 눈 · 우산 · 추우면 털모자, 실제 시계로 저녁 · 밤
//  - 계절: 나무 색(벚꽃 · 초록 · 단풍 · 겨울), 잔디 색, 꽃 종류, 주울 것(makeFind)
//  - 유나가 무엇을 하는 동안은 g.act: 매 프레임 pose() 가 유나 · 엄마(아빠) 자세를 덮어쓴다. 다른 곳을 누르면 stopAct()
import * as THREE from 'three';
import { COMPLEX, segDist } from './AdventureOutdoor.js';
import { makeNut, makePet } from './AdventureExtras.js';
import { mergeStatic } from './advMerge.js';
import { FIND_INFO, FLOWERS, SEASON_FLOWERS, NEIGHBORS, PLAYGROUND, fetchWeather, nightAmount } from './adventureWalkData.js';

const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const mk = (parent, geo, mat, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; parent.add(m); return m;
};
const canvasT = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// ─────────────────────────────── 주울 것 (주머니) ───────────────────────────────
// 원점 = 땅. 도토리 · 밤은 AdventureExtras.makeNut
export function makeFind(kind) {
  if (kind === 'acorn' || kind === 'chestnut') return makeNut(kind);
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  if (kind === 'leaf') {   // 빨간 단풍잎: 손바닥 모양 다섯 갈래
    const sh = new THREE.Shape(); const R = [0.075, 0.05, 0.08, 0.05, 0.075, 0.05, 0.065, 0.03, 0.03, 0.065];
    for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i - 4.5) / 10 * Math.PI * 1.75, r = R[i]; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    sh.lineTo(0.008, -0.02); sh.lineTo(-0.008, -0.02);
    mk(body, new THREE.ShapeGeometry(sh), L('#e03131', { side: THREE.DoubleSide }), 0, 0.012, 0, { r: [-Math.PI / 2, 0, 0] });
    mk(body, new THREE.CylinderGeometry(0.004, 0.004, 0.05, 4), L('#862e2e'), 0, 0.014, 0.04, { r: [Math.PI / 2, 0, 0] });
    root.scale.setScalar(1.7);
  } else if (kind === 'petal') {   // 벚꽃잎 다섯 장 (끝이 살짝 파인 하트 모양)
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.03, 0.01, 0.035, 0.05, 0.012, 0.06); sh.lineTo(0, 0.05); sh.lineTo(-0.012, 0.06); sh.bezierCurveTo(-0.035, 0.05, -0.03, 0.01, 0, 0);
    const geo = new THREE.ShapeGeometry(sh), m = L('#ffc9de', { side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) { const p = mk(body, geo, m, Math.cos(i * 1.3) * 0.05, 0.01 + i * 0.002, Math.sin(i * 1.3) * 0.05, { r: [-Math.PI / 2, 0, i * 1.9] }); p.scale.setScalar(0.9 + (i % 2) * 0.2); }
    root.scale.setScalar(1.8);
  } else if (kind === 'cicada') {   // 매미 허물: 반투명 갈색 껍질 (줄기에 붙음: 앞이 위 +y)
    const m = new THREE.MeshPhongMaterial({ color: '#b5783a', transparent: true, opacity: 0.85, shininess: 80 });
    mk(body, new THREE.SphereGeometry(0.03, 12, 10), m, 0, 0, 0, { s: [1, 1.7, 0.85] });
    mk(body, new THREE.SphereGeometry(0.024, 10, 8), m, 0, 0.055, 0.004, { s: [1.1, 0.9, 0.9] });
    [-1, 1].forEach(k => { mk(body, new THREE.SphereGeometry(0.008, 6, 4), L('#5c3a1c'), k * 0.016, 0.068, 0.02); [-0.02, 0.0, 0.02].forEach((y, i) => mk(body, new THREE.CylinderGeometry(0.003, 0.003, 0.04, 4), m, k * 0.03, y + 0.01, 0.01, { r: [0, 0, k * (1.1 + i * 0.25)] })); });
    for (let i = 0; i < 4; i++) mk(body, new THREE.TorusGeometry(0.028, 0.003, 4, 12), L('#8d5524'), 0, -0.035 + i * 0.012, 0, { r: [Math.PI / 2, 0, 0], s: [1, 0.8, 1] });
    root.scale.setScalar(1.7);
  } else if (kind === 'pinecone') {   // 솔방울: 비늘이 층층이
    const sc = L('#8a5a2b'), sc2 = L('#6b4423');
    body.rotation.z = 1.3; body.position.y = 0.04;
    for (let i = 0; i < 6; i++) {
      const y = -0.045 + i * 0.018, r = 0.032 * Math.sin((i + 1) / 7 * Math.PI) + 0.008;
      for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + i * 0.45; mk(body, new THREE.ConeGeometry(0.012, 0.026, 4), i % 2 ? sc : sc2, Math.cos(a) * r, y, Math.sin(a) * r, { r: [Math.cos(a) * 1.2, 0, -Math.sin(a) * 1.2] }); }
    }
    mk(body, new THREE.CylinderGeometry(0.02, 0.012, 0.1, 8), sc2, 0, 0, 0);
    root.scale.setScalar(1.6);
  }
  mergeStatic(root);   // 솔방울 비늘 42개 등 작은 조각을 한 덩어리로 (땅에 수십 개가 깔려 버벅임)
  return { root, kind };
}
let FIND_THUMBS = null;
export function findThumbs() {
  if (FIND_THUMBS) return FIND_THUMBS;
  FIND_THUMBS = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(200, 200, false);
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#d8cfc4', 2.2));
    const dl = new THREE.DirectionalLight('#ffffff', 1.8); dl.position.set(1, 2, 1.5); sc.add(dl);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10); cam.position.set(0.32, 0.38, 0.5); cam.lookAt(0, 0.07, 0);
    Object.keys(FIND_INFO).forEach(k => {
      const n = makeFind(k); if (k === 'cicada') { n.root.rotation.x = -0.9; n.root.position.y = 0.07; }
      sc.add(n.root); r.render(sc, cam); FIND_THUMBS[k] = r.domElement.toDataURL(); sc.remove(n.root);
      n.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    });
    r.dispose(); r.forceContextLoss();
  } catch { /* 그림 없이 */ }
  return FIND_THUMBS;
}

// ─────────────────────────────── 꽃 ───────────────────────────────
function makeFlower(id, rnd) {
  const f = FLOWERS[id], g = new THREE.Group(), leaf = L(f.leaf), bl = L(f.c), stem = L('#5c940d');
  const blossoms = (n, r, h, size, mat, geo) => { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, u = rnd(), rr = r * Math.sqrt(1 - u * u); mk(g, geo || new THREE.IcosahedronGeometry(size, 0), mat, Math.cos(a) * rr, h + u * r * 0.9, Math.sin(a) * rr, { cast: false }); } };
  if (f.shape === 'shrub') {   // 개나리 · 진달래 · 동백: 둥근 덤불에 꽃이 다닥다닥
    const s = 0.75 + rnd() * 0.3;
    mk(g, new THREE.IcosahedronGeometry(0.32 * s, 1), leaf, 0, 0.3 * s, 0, { s: [1.2, 0.9, 1] });
    mk(g, new THREE.IcosahedronGeometry(0.22 * s, 1), leaf, 0.2 * s, 0.25 * s, 0.05, {});
    blossoms(id === 'camellia' ? 14 : 34, 0.36 * s, 0.3 * s, id === 'camellia' ? 0.06 : 0.04, bl);
    if (id === 'camellia') blossoms(10, 0.34 * s, 0.3 * s, 0.018, L('#ffe066'));
  } else if (f.shape === 'cup') {   // 튤립
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.12 + (rnd() - 0.5) * 0.05, z = (rnd() - 0.5) * 0.12, h = 0.34 + rnd() * 0.08;
      mk(g, new THREE.CylinderGeometry(0.008, 0.01, h, 5), stem, x, h / 2, z, { cast: false });
      mk(g, new THREE.SphereGeometry(0.045, 6, 6), leaf, x + 0.03, 0.08, z, { s: [0.5, 2.2, 0.25], r: [0, rnd() * 3, 0.35] });
      mk(g, new THREE.SphereGeometry(0.055, 10, 8, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.72), L(['#f03e3e', '#ff922b', '#f783ac', '#fcc419'][i % 4], { side: THREE.DoubleSide }), x, h + 0.03, z, { s: [1, 1.35, 1], r: [Math.PI, 0, 0] });
    }
  } else if (f.shape === 'sun') {   // 해바라기: 키가 크고 얼굴이 남쪽(카메라 쪽)을 본다
    const h = 1.15 + rnd() * 0.35;
    mk(g, new THREE.CylinderGeometry(0.018, 0.025, h, 6), stem, 0, h / 2, 0);
    [0.35, 0.7].forEach((y, i) => mk(g, new THREE.SphereGeometry(0.09, 8, 6), leaf, (i ? -1 : 1) * 0.09, y * h, 0, { s: [1.3, 0.25, 0.9], r: [0, 0, (i ? 1 : -1) * 0.4] }));
    const head = new THREE.Group(); head.position.set(0, h, 0.03); head.rotation.x = 0.35; g.add(head);
    mk(head, new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16), L('#6b3e1f'), 0, 0, 0, { r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; mk(head, new THREE.SphereGeometry(0.05, 6, 4), bl, Math.cos(a) * 0.14, Math.sin(a) * 0.14, -0.005, { s: [1.5, 0.55, 0.25], r: [0, 0, a] }); }
  } else if (f.shape === 'ball') {   // 수국: 덤불 위에 파랗고 보라빛 큰 공
    mk(g, new THREE.IcosahedronGeometry(0.34, 1), leaf, 0, 0.3, 0, { s: [1.2, 0.85, 1] });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + rnd(); mk(g, new THREE.IcosahedronGeometry(0.13, 1), L(['#748ffc', '#9775fa', '#91a7ff', '#da77f2'][i % 4]), Math.cos(a) * 0.22, 0.48 + rnd() * 0.1, Math.sin(a) * 0.2, {}); }
  } else if (f.shape === 'vine') {   // 나팔꽃: 작은 울타리를 타고 올라간다
    const wood = L('#c08457');
    [-0.35, 0.35].forEach(x => mk(g, new THREE.BoxGeometry(0.04, 0.9, 0.04), wood, x, 0.45, 0));
    [0.3, 0.6, 0.88].forEach(y => mk(g, new THREE.BoxGeometry(0.74, 0.03, 0.03), wood, 0, y, 0));
    for (let i = 0; i < 18; i++) mk(g, new THREE.SphereGeometry(0.05, 6, 4), leaf, (rnd() - 0.5) * 0.7, 0.15 + rnd() * 0.75, 0.03, { s: [1, 1, 0.35], cast: false });
    for (let i = 0; i < 9; i++) mk(g, new THREE.ConeGeometry(0.045, 0.07, 10, 1, true), L(['#9775fa', '#5c7cfa', '#e64980'][i % 3], { side: THREE.DoubleSide }), (rnd() - 0.5) * 0.66, 0.2 + rnd() * 0.7, 0.07, { r: [-Math.PI / 2, 0, 0], cast: false });
  } else if (f.shape === 'flat') {   // 코스모스: 가는 줄기에 납작한 꽃 여러 송이
    for (let i = 0; i < 6; i++) {
      const x = (rnd() - 0.5) * 0.5, z = (rnd() - 0.5) * 0.3, h = 0.55 + rnd() * 0.3, c = ['#f783ac', '#ffffff', '#e64980', '#fcc2d7'][i % 4];
      mk(g, new THREE.CylinderGeometry(0.006, 0.008, h, 4), stem, x, h / 2, z, { cast: false });
      const fl = new THREE.Group(); fl.position.set(x, h, z); fl.rotation.x = -1.1 + rnd() * 0.3; g.add(fl);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; mk(fl, new THREE.SphereGeometry(0.035, 6, 4), L(c), Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0, { s: [1.3, 0.6, 0.15], r: [0, 0, a], cast: false }); }
      mk(fl, new THREE.SphereGeometry(0.018, 6, 4), L('#fab005'), 0, 0, 0.01, { cast: false });
    }
  } else if (f.shape === 'mound') {   // 국화: 둥근 화분 덤불에 작은 노란 꽃
    mk(g, new THREE.CylinderGeometry(0.2, 0.15, 0.2, 10), L('#c2703d'), 0, 0.1, 0);
    mk(g, new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), leaf, 0, 0.18, 0);
    blossoms(30, 0.26, 0.2, 0.035, bl);
  } else if (f.shape === 'berry') {   // 남천: 붉은 잎 + 빨간 열매 송이
    for (let i = 0; i < 5; i++) {
      const x = (rnd() - 0.5) * 0.4, z = (rnd() - 0.5) * 0.25, h = 0.45 + rnd() * 0.25;
      mk(g, new THREE.CylinderGeometry(0.008, 0.01, h, 4), L('#7c4a2b'), x, h / 2, z, { cast: false });
      for (let k = 0; k < 6; k++) mk(g, new THREE.SphereGeometry(0.04, 6, 4), L(k % 2 ? '#c92a2a' : '#a61e4d'), x + (rnd() - 0.5) * 0.18, h - 0.05 + (rnd() - 0.5) * 0.12, z + (rnd() - 0.5) * 0.12, { s: [1.4, 0.35, 0.7], r: [0, rnd() * 3, 0], cast: false });
      for (let k = 0; k < 7; k++) mk(g, new THREE.SphereGeometry(0.018, 6, 4), bl, x + (rnd() - 0.5) * 0.08, h + 0.02 - k * 0.012, z + (rnd() - 0.5) * 0.08, { cast: false });
    }
  }
  return g;
}

// 사람 모양 이웃: makeParent 로 만들고 옷 색 · 모자 · 상자를 바꾼다
function dressNeighbor(person, id) {
  const swap = (from, to) => person.root.traverse(o => { if (o.material && o.material.color && '#' + o.material.color.getHexString() === from) { o.material = o.material.clone(); o.material.color.set(to); } });
  if (id === 'guard') {
    swap('#4dabf7', '#3d5a80'); swap('#5c636e', '#2b2d42');
    mk(person.head, new THREE.CylinderGeometry(0.15, 0.15, 0.07, 16), L('#2b2d42'), 0, 0.12, 0);
    mk(person.head, new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16), L('#1d1f2e'), 0, 0.09, 0.1, { s: [1, 1, 0.8] });
    mk(person.head, new THREE.SphereGeometry(0.022, 8, 6), L('#ffd43b'), 0, 0.13, 0.15);
  } else if (id === 'granny') {
    swap('#b197fc', '#63c27c'); swap('#868e96', '#6c5b7b');
  } else if (id === 'parcel') {
    swap('#4dabf7', '#3b8a4a'); swap('#5c636e', '#343a40');
    mk(person.head, new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), L('#3b8a4a'), 0, 0.04, 0);   // 모자
    mk(person.head, new THREE.BoxGeometry(0.2, 0.015, 0.12), L('#2f6f3b'), 0, 0.05, 0.14);
    const box = new THREE.Group(); box.position.set(0, 1.08, 0.32); person.root.add(box);
    mk(box, new THREE.BoxGeometry(0.42, 0.3, 0.32), L('#c99a6b'), 0, 0, 0);
    mk(box, new THREE.BoxGeometry(0.43, 0.06, 0.33), L('#e9d8a6'), 0, 0.02, 0);
    person.box = box;
  }
}

// 다람쥐: 원점 = 발, 앞 +z
function makeSquirrel() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = L('#a0602e'), belly = L('#f3d9b1'), dark = L('#2b1d16'), stripe = L('#5a3418');
  mk(body, new THREE.SphereGeometry(0.06, 12, 10), fur, 0, 0.075, 0, { s: [0.9, 1.1, 1.25] });
  mk(body, new THREE.SphereGeometry(0.045, 10, 8), belly, 0, 0.07, 0.035, { s: [0.85, 1, 0.8] });
  [-0.02, 0.02].forEach(x => mk(body, new THREE.BoxGeometry(0.008, 0.06, 0.1), stripe, x, 0.125, -0.01, { r: [0.25, 0, 0], cast: false }));
  const head = new THREE.Group(); head.position.set(0, 0.15, 0.06); body.add(head);
  mk(head, new THREE.SphereGeometry(0.042, 12, 10), fur, 0, 0, 0, { s: [1, 0.95, 1.1] });
  mk(head, new THREE.SphereGeometry(0.022, 8, 6), belly, 0, -0.012, 0.035);
  [-1, 1].forEach(k => {
    mk(head, new THREE.SphereGeometry(0.009, 6, 4), dark, k * 0.022, 0.012, 0.035);
    mk(head, new THREE.ConeGeometry(0.014, 0.03, 6), fur, k * 0.022, 0.045, -0.005, { r: [0, 0, -k * 0.2] });
  });
  mk(head, new THREE.SphereGeometry(0.007, 6, 4), dark, 0, -0.004, 0.058);
  const hands = new THREE.Group(); hands.position.set(0, 0.105, 0.06); body.add(hands);
  [-1, 1].forEach(k => mk(hands, new THREE.SphereGeometry(0.012, 6, 4), fur, k * 0.018, 0, 0));
  [-1, 1].forEach(k => mk(body, new THREE.SphereGeometry(0.025, 8, 6), fur, k * 0.035, 0.03, -0.02, { s: [0.8, 0.7, 1.3] }));
  const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.06); body.add(tail);
  [[0, 0.02, -0.03, 0.035], [0, 0.08, -0.06, 0.042], [0, 0.15, -0.05, 0.045], [0, 0.2, -0.01, 0.04]].forEach(([x, y, z, r]) => mk(tail, new THREE.SphereGeometry(r, 10, 8), fur, x, y, z));
  root.scale.setScalar(1.9);
  return { root, body, head, hands, tail };
}

// 그네 · 미끄럼 · 시소 · 모래놀이를 놓을 때 쓰는 나무 바닥 무늬
function rubberTex() {
  return canvasT(512, 384, (c, w, h) => {
    c.fillStyle = '#86c9a3'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '40,100,70' : '255,255,255'},0.12)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    [['#f6b26b', 120, 120, 70], ['#ffe08a', 380, 260, 60], ['#9fc5f8', 300, 90, 40], ['#f6b26b', 450, 70, 30]].forEach(([col, x, y, r]) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); });
  });
}
function signTex(text) {
  return canvasT(256, 96, (c, w, h) => {
    c.fillStyle = '#fff8e1'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e8590c'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#d9480f'; c.font = 'bold 52px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 3);
  });
}

// ═════════════════════════════════════════════════════════════════════════════
const CHALK_KEY = 'bps_adv_dirt_v1';   // 놀이터 흙바닥 그림 (비가 오면 지워짐)

// ─────────────────────────────── 새 (비둘기 · 까치) ───────────────────────────────
// 원점 = 발, 앞 +z. 위에서도 보이게 실제보다 조금 크게
function makeBird(kind) {
  const mag = kind === 'magpie';
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const main = L(mag ? '#1f2329' : '#8f99a8'), dark = L(mag ? '#111418' : '#5f6b7a'), light = L(mag ? '#ffffff' : '#b7c0cc'), neck = L(mag ? '#1f2329' : '#5c8f7a');
  mk(body, new THREE.SphereGeometry(0.07, 12, 10), main, 0, 0.1, 0, { s: [0.85, 0.8, 1.35] });
  if (mag) mk(body, new THREE.SphereGeometry(0.058, 10, 8), light, 0, 0.085, 0.01, { s: [0.9, 0.75, 1.1] });   // 흰 배
  mk(body, new THREE.SphereGeometry(0.045, 10, 8), neck, 0, 0.15, 0.06);
  const head = new THREE.Group(); head.position.set(0, 0.19, 0.085); body.add(head);
  mk(head, new THREE.SphereGeometry(0.038, 12, 10), mag ? main : dark, 0, 0, 0);
  mk(head, new THREE.ConeGeometry(0.012, 0.04, 6), L(mag ? '#111418' : '#3d3d3d'), 0, -0.005, 0.045, { r: [Math.PI / 2, 0, 0] });
  [-1, 1].forEach(k => mk(head, new THREE.SphereGeometry(0.008, 6, 4), L(mag ? '#000000' : '#e8590c'), k * 0.024, 0.01, 0.022));
  const wings = [-1, 1].map(k => {
    const w = new THREE.Group(); w.position.set(k * 0.05, 0.13, 0.01); body.add(w);
    mk(w, new THREE.BoxGeometry(0.12, 0.012, 0.13), mag ? main : light, k * 0.055, 0, -0.01);
    mk(w, new THREE.BoxGeometry(0.06, 0.01, 0.1), mag ? light : dark, k * 0.075, 0.006, -0.03);   // 날개 무늬 (까치는 흰 점)
    return w;
  });
  mk(body, new THREE.BoxGeometry(0.06, 0.012, mag ? 0.2 : 0.1), dark, 0, 0.11, mag ? -0.17 : -0.11, { r: [0.25, 0, 0] });   // 꼬리 (까치는 길게)
  [-1, 1].forEach(k => mk(body, new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4), L(mag ? '#111418' : '#e64980'), k * 0.025, 0.03, 0));
  root.scale.setScalar(1.7);
  return { root, body, head, wings, headZ: head.position.z };
}

export function buildWalk(ctx) {
  const { W, OUT, nav, Y, g, yuna, par, P, PN, audio, say, pop, later, addTap, tapObjs, goTo, VOICE, season, keepClear = [], makePerson } = ctx;
  const G = new THREE.Group(); W.lobbyG.add(G);
  let seed = 7321; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // ── 빈 자리 찾기: 길찾기 칸이 비어 있고 찻길에서 떨어진 곳 ──
  const roads = COMPLEX.roads.filter(r => !r.tunnel);
  const nearRoad = (x, z, pad) => roads.some(r => { for (let i = 0; i + 1 < r.pts.length; i++) if (segDist(x, z, r.pts[i], r.pts[i + 1]) < r.w / 2 + pad) return true; return false; });
  const inKeep = (x, z) => keepClear.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  const rectOk = (cx, cz, w, d, pad = 0.5) => {
    for (let x = -w / 2 - pad; x <= w / 2 + pad + 1e-6; x += 0.4) for (let z = -d / 2 - pad; z <= d / 2 + pad + 1e-6; z += 0.4) {
      const px = cx + x, pz = cz + z;
      if (!nav.freeAt(px, pz) || inKeep(px, pz) || !OUT.inside(px, pz)) return false;
    }
    return !nearRoad(cx, cz, Math.max(w, d) / 2 + 1.2);
  };
  const findSpot = (ax, az, w, d, maxR = 14, pad = 0.5) => {
    for (let r = 0; r <= maxR; r += 0.8) {
      const n = Math.max(1, Math.round(r * 2 * Math.PI / 0.8));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = ax + Math.cos(a) * r, z = az + Math.sin(a) * r; if (rectOk(x, z, w, d, pad)) return { x, z }; }
    }
    return null;
  };
  const standNear = (x, z) => nav.nearestFreePoint(x, z) || { x, z };

  // ═════════════ 놀이터 ═════════════
  const PG = PLAYGROUND, px0 = PG.cx - PG.w / 2, pz0 = PG.cz - PG.d / 2, px1 = PG.cx + PG.w / 2, pz1 = PG.cz + PG.d / 2;
  const pgG = new THREE.Group(); G.add(pgG);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(PG.w, PG.d), new THREE.MeshLambertMaterial({ map: rubberTex() })); m.rotation.x = -Math.PI / 2; m.position.set(PG.cx, Y + 0.012, PG.cz); m.receiveShadow = true; pgG.add(m); }
  // 낮은 울타리 (서쪽 · 북쪽 가운데는 드나드는 문)
  { const post = L('#f8f9fa'), rail = L('#4dabf7'), openW = 3.2;
    const side = (ax, az, bx, bz, gap) => {
      const Lg = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / Lg, uz = (bz - az) / Lg;
      const parts = gap ? [[0, Lg / 2 - openW / 2], [Lg / 2 + openW / 2, Lg]] : [[0, Lg]];
      parts.forEach(([s0, s1]) => {
        for (let s = s0; s <= s1 + 0.01; s += 1.2) mk(pgG, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), post, ax + ux * s, Y + 0.35, az + uz * s);
        [0.3, 0.6].forEach(h => { const r = mk(pgG, new THREE.BoxGeometry(s1 - s0, 0.06, 0.05), rail, ax + ux * (s0 + s1) / 2, Y + h, az + uz * (s0 + s1) / 2); r.rotation.y = -Math.atan2(uz, ux); });
        const x0 = ax + ux * s0, z0 = az + uz * s0, x1 = ax + ux * s1, z1 = az + uz * s1;
        nav.blockRect([Math.min(x0, x1) - 0.05, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, Math.max(z0, z1) + 0.05]);
      });
    };
    side(px0, pz0, px1, pz0, true); side(px0, pz1, px1, pz1, false); side(px0, pz0, px0, pz1, true); side(px1, pz0, px1, pz1, false);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshBasicMaterial({ map: signTex('놀이터'), side: THREE.DoubleSide }));
    sg.position.set(px0 - 0.05, Y + 1.15, PG.cz - 2.2); sg.rotation.y = Math.PI / 4; pgG.add(sg);
    [-0.6, 0.6].forEach(dz => mk(pgG, new THREE.CylinderGeometry(0.035, 0.035, 1.4, 6), L('#adb5bd'), px0 - 0.07, Y + 0.7, PG.cz - 2.2 + dz));
    // 벤치 두 개
    [[PG.cx - 1.4, pz1 - 0.6], [PG.cx + 1.4, pz1 - 0.6]].forEach(([x, z]) => {
      mk(pgG, new THREE.BoxGeometry(1.4, 0.06, 0.4), L('#c08457'), x, Y + 0.42, z); mk(pgG, new THREE.BoxGeometry(1.4, 0.35, 0.05), L('#c08457'), x, Y + 0.65, z + 0.2);
      [-0.6, 0.6].forEach(dx => mk(pgG, new THREE.BoxGeometry(0.06, 0.42, 0.36), L('#6b7280'), x + dx, Y + 0.21, z));
      nav.blockRect([x - 0.72, z - 0.22, x + 0.72, z + 0.25]);
    });
  }

  // ── 미끄럼틀 (앞 +x 로 내려온다) ──
  const SL = { x: PG.cx - 4.6, z: PG.cz - 2.4, top: 1.2 };
  { const s = new THREE.Group(); s.position.set(SL.x, Y, SL.z); pgG.add(s);
    const blue = L('#339af0'), red = L('#fa5252'), yel = L('#fcc419'), grn = L('#51cf66');
    mk(s, new THREE.BoxGeometry(1.0, 0.1, 1.0), yel, 0, SL.top - 0.05, 0);
    [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([x, z]) => mk(s, new THREE.CylinderGeometry(0.05, 0.05, 2.25, 8), blue, x, 1.125, z));
    { const roof = mk(s, new THREE.ConeGeometry(0.85, 0.55, 4), red, 0, 2.5, 0); roof.rotation.y = Math.PI / 4; }
    [-0.5, 0.5].forEach(z => { mk(s, new THREE.BoxGeometry(1.0, 0.05, 0.05), grn, 0, SL.top + 0.45, z); mk(s, new THREE.BoxGeometry(1.0, 0.4, 0.03), new THREE.MeshLambertMaterial({ color: '#8ce99a', transparent: true, opacity: 0.6 }), 0, SL.top + 0.22, z, { cast: false }); });
    // 사다리 (서쪽)
    const lad = new THREE.Group(); lad.position.set(-0.92, 0, 0); s.add(lad);
    const ang = Math.atan2(SL.top, 0.42);
    [-0.25, 0.25].forEach(z => { const r = mk(lad, new THREE.BoxGeometry(0.06, 1.38, 0.06), blue, 0, 0.62, z); r.rotation.z = -(Math.PI / 2 - ang); });
    for (let i = 0; i < 5; i++) { const u = (i + 0.7) / 5.6; mk(lad, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), yel, -0.21 + u * 0.42, u * SL.top, 0, { r: [Math.PI / 2, 0, 0] }); }
    // 미끄럼 판: x 0.5(높이 top) → 3.0(높이 0.3), 끝은 평평하게 3.4 까지
    const len = Math.hypot(2.5, SL.top - 0.3), slope = Math.atan2(SL.top - 0.3, 2.5);
    const chute = new THREE.Group(); chute.position.set(1.75, (SL.top + 0.3) / 2, 0); chute.rotation.z = -slope; s.add(chute);
    mk(chute, new THREE.BoxGeometry(len, 0.05, 0.62), red, 0, 0, 0);
    [-0.33, 0.33].forEach(z => mk(chute, new THREE.BoxGeometry(len, 0.18, 0.05), red, 0, 0.08, z));
    mk(s, new THREE.BoxGeometry(0.45, 0.05, 0.62), red, 3.2, 0.28, 0);
    [-0.33, 0.33].forEach(z => mk(s, new THREE.BoxGeometry(0.45, 0.14, 0.05), red, 3.2, 0.34, z));
    [[3.35, 0.3]].forEach(([x, h]) => [-0.28, 0.28].forEach(z => mk(s, new THREE.CylinderGeometry(0.035, 0.035, h, 6), blue, x, h / 2, z)));
    nav.blockRect([SL.x - 1.25, SL.z - 0.6, SL.x + 3.5, SL.z + 0.6]);
    SL.objs = [s]; SL.stand = standNear(SL.x - 1.75, SL.z); SL.exit = standNear(SL.x + 4.0, SL.z);
  }
  // ── 그네 (남북으로 흔들림, 유나는 남쪽(카메라)을 본다) ──
  const SW = { x: PG.cx + 3.6, z: PG.cz - 2.8, bar: 2.3, len: 1.8, seats: [] };
  { const s = new THREE.Group(); s.position.set(SW.x, Y, SW.z); pgG.add(s);
    const frame = L('#ff922b'), chainM = new THREE.LineBasicMaterial({ color: '#868e96' });
    mk(s, new THREE.CylinderGeometry(0.06, 0.06, 3.4, 10), frame, 0, SW.bar, 0, { r: [0, 0, Math.PI / 2] });
    [-1.6, 1.6].forEach(x => [-1, 1].forEach(k => { const l = mk(s, new THREE.CylinderGeometry(0.055, 0.055, 2.45, 8), frame, x, SW.bar / 2, k * 0.42); l.rotation.x = k * 0.37; }));
    [-0.7, 0.7].forEach(x => {
      const pv = new THREE.Group(); pv.position.set(x, SW.bar, 0); s.add(pv);
      mk(pv, new THREE.BoxGeometry(0.5, 0.05, 0.24), L('#fa5252'), 0, -SW.len, 0);
      [-0.22, 0.22].forEach(dx => pv.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(dx, 0, 0), new THREE.Vector3(dx, -SW.len, 0)]), chainM)));
      SW.seats.push({ pv, x, th: 0, v: 0 });
    });
    nav.blockRect([SW.x - 1.75, SW.z - 0.7, SW.x + 1.75, SW.z + 0.7]);
    SW.objs = [s]; SW.stand = standNear(SW.x - 0.7, SW.z + 1.1); SW.exit = SW.stand;
  }
  // ── 시소 (동서로 기울어짐) ──
  const SS = { x: PG.cx + 3.6, z: PG.cz + 2.6, h: 0.45, half: 1.45, phi: 0 };
  { const s = new THREE.Group(); s.position.set(SS.x, Y, SS.z); pgG.add(s);
    mk(s, new THREE.BoxGeometry(0.3, SS.h, 0.3), L('#7950f2'), 0, SS.h / 2, 0);
    const beam = new THREE.Group(); beam.position.set(0, SS.h, 0); s.add(beam);
    mk(beam, new THREE.BoxGeometry(SS.half * 2, 0.07, 0.3), L('#fcc419'), 0, 0.04, 0);
    [-1, 1].forEach(k => { mk(beam, new THREE.BoxGeometry(0.34, 0.05, 0.34), L('#fa5252'), k * (SS.half - 0.2), 0.1, 0); mk(beam, new THREE.CylinderGeometry(0.025, 0.025, 0.36, 6), L('#339af0'), k * (SS.half - 0.55), 0.26, 0); mk(beam, new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), L('#339af0'), k * (SS.half - 0.55), 0.44, 0, { r: [Math.PI / 2, 0, 0] }); });
    SS.beam = beam; nav.blockRect([SS.x - SS.half - 0.1, SS.z - 0.3, SS.x + SS.half + 0.1, SS.z + 0.3]);
    SS.objs = [s]; SS.stand = standNear(SS.x - SS.half - 0.5, SS.z + 0.6); SS.exit = SS.stand;
  }
  // ── 모래놀이터 (모래성 쌓기) ──
  const SB = { x: PG.cx - 4.2, z: PG.cz + 2.5, n: 3.2, stage: 0 };
  { const s = new THREE.Group(); s.position.set(SB.x, Y, SB.z); pgG.add(s);
    const wood = L('#b07a45'), half = SB.n / 2;
    [[0, -half, SB.n + 0.24, 0.2], [0, half, SB.n + 0.24, 0.2]].forEach(([x, z, w, d]) => mk(s, new THREE.BoxGeometry(w, 0.22, d), wood, x, 0.11, z));
    [[-half, 0], [half, 0]].forEach(([x, z]) => mk(s, new THREE.BoxGeometry(0.2, 0.22, SB.n), wood, x, 0.11, z));
    const sand = mk(s, new THREE.BoxGeometry(SB.n - 0.1, 0.12, SB.n - 0.1), L('#f2d8a7'), 0, 0.06, 0, { recv: true, cast: false });
    mk(s, new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12, 1, true), L('#ff6b6b', { side: THREE.DoubleSide }), 0.9, 0.2, -0.9);   // 양동이
    mk(s, new THREE.BoxGeometry(0.08, 0.02, 0.3), L('#4dabf7'), 1.0, 0.13, -0.5, { r: [0, 0.6, 0] });                             // 삽
    const castle = new THREE.Group(); castle.position.set(0.25, 0.12, -0.2); s.add(castle);
    const sm = L('#e9c995'), parts = [];
    parts.push([mk(castle, new THREE.CylinderGeometry(0.42, 0.55, 0.22, 16), sm, 0, 0.11, 0)]);
    parts.push([mk(castle, new THREE.CylinderGeometry(0.16, 0.18, 0.4, 12), sm, 0, 0.42, 0), mk(castle, new THREE.ConeGeometry(0.2, 0.22, 12), sm, 0, 0.73, 0)]);
    parts.push([-1, 1].flatMap(k => [mk(castle, new THREE.CylinderGeometry(0.11, 0.12, 0.28, 10), sm, k * 0.3, 0.36, 0.05), mk(castle, new THREE.ConeGeometry(0.13, 0.16, 10), sm, k * 0.3, 0.58, 0.05)]));
    parts.push([mk(castle, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), L('#868e96'), 0, 0.98, 0), mk(castle, new THREE.BoxGeometry(0.14, 0.09, 0.01), L('#ff6b6b'), 0.07, 1.08, 0), ...[0, 1, 2, 3].map(i => mk(castle, new THREE.SphereGeometry(0.03, 6, 4), L(['#74c0fc', '#ffd43b', '#ff8787', '#ffffff'][i]), Math.cos(i * 1.6) * 0.45, 0.13, Math.sin(i * 1.6) * 0.4))]);
    parts.forEach(p => p.forEach(m => { m.visible = false; }));
    SB.parts = parts; SB.objs = [s]; SB.sand = sand;
    SB.stand = standNear(SB.x - 0.3, SB.z + half + 0.6); SB.spot = { x: SB.x - 0.35, z: SB.z + 0.5 }; SB.exit = SB.stand;
  }
  const PG_RECT = [px0, pz0, px1, pz1];

  // ═════════════ 꽃밭 (계절 꽃) ═════════════
  const flowerIds = SEASON_FLOWERS[season];
  const beds = [];
  [[-9, -4], [-8, -22], [14, -32], [13, 12], [26, 8], [PG.cx - 2, pz0 - 2.2], [PG.cx + 5, pz1 + 2.2], [30, -12], [-6, 14]].forEach(([ax, az], i) => {
    const sp = findSpot(ax, az, 2.6, 1.0, 9, 0.7); if (!sp) return;
    const id = flowerIds[i % flowerIds.length], b = new THREE.Group(); b.position.set(sp.x, Y, sp.z); G.add(b);
    mk(b, new THREE.BoxGeometry(2.6, 0.14, 1.0), L('#7a5236'), 0, 0.07, 0, { recv: true, cast: false });
    [-0.53, 0.53].forEach(z => mk(b, new THREE.BoxGeometry(2.76, 0.2, 0.08), L('#d6cbb8'), 0, 0.1, z));
    [-1.34, 1.34].forEach(x => mk(b, new THREE.BoxGeometry(0.08, 0.2, 1.0), L('#d6cbb8'), x, 0.1, 0));
    const n = FLOWERS[id].shape === 'sun' ? 5 : FLOWERS[id].shape === 'vine' ? 3 : 4;
    for (let k = 0; k < n; k++) { const p = makeFlower(id, rnd); p.position.set(-1.0 + k * (2.0 / (n - 1)) + (rnd() - 0.5) * 0.1, 0.12, (rnd() - 0.5) * 0.25); p.rotation.y = FLOWERS[id].shape === 'sun' || FLOWERS[id].shape === 'vine' ? 0 : rnd() * Math.PI * 2; b.add(p); }
    mergeStatic(b, { byColor: true });   // 꽃 한 포기가 작은 공 수십 개라 꽃밭 하나를 몇 덩어리로 합친다 (아이패드 버벅임)
    nav.blockRect([sp.x - 1.4, sp.z - 0.56, sp.x + 1.4, sp.z + 0.56]);
    const bed = { id, x: sp.x, z: sp.z, root: b, stand: standNear(sp.x + (rnd() - 0.5) * 1.2, sp.z + 1.05) };
    beds.push(bed);
    tapObjs.push(...addTap([b], [bed.stand.x, bed.stand.z], [sp.x, sp.z], () => smellFlower(bed)));
  });

  // ═════════════ 경비실 · 이웃 ═════════════
  const npcs = [];
  const booth = findSpot(-9, -14, 2.2, 2.0, 12, 0.6);
  if (booth) {
    const b = new THREE.Group(); b.position.set(booth.x, Y, booth.z); G.add(b);
    mk(b, new THREE.BoxGeometry(2.2, 2.3, 2.0), L('#f1eadc'), 0, 1.15, 0, { recv: true });
    mk(b, new THREE.BoxGeometry(2.4, 0.14, 2.2), L('#8d6e63'), 0, 2.37, 0);
    mk(b, new THREE.BoxGeometry(1.3, 0.8, 0.04), new THREE.MeshLambertMaterial({ color: '#a5d8ff', emissive: '#1c3a5e' }), 0.2, 1.4, 1.01, { cast: false });
    mk(b, new THREE.BoxGeometry(0.6, 1.7, 0.04), L('#adb5bd'), -0.65, 0.85, 1.01, { cast: false });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.38), new THREE.MeshBasicMaterial({ map: signTex('경비실') })); sg.position.set(0.2, 2.05, 1.02); b.add(sg);
    b.userData.win = b.children[2];
    nav.blockRect([booth.x - 1.15, booth.z - 1.05, booth.x + 1.15, booth.z + 1.05]);
  }
  const addNpc = (id, kind, route, speed, fixed) => {
    const person = makePerson(kind); dressNeighbor(person, id); G.add(person.root);
    const st = route[0];
    const n = { id, person, x: st.x, z: st.z, rot: 0, route, ri: 0, path: [], speed, fixed, waitUntil: 0, phase: 0, greet: null };
    person.root.position.set(n.x, Y, n.z);
    tapObjs.push(...addTap([person.root], null, null, () => greetNpc(n)));
    npcs.push(n); return n;
  };
  if (booth) { const gp = standNear(booth.x + 0.4, booth.z + 1.7); addNpc('guard', 'dad', [gp], 0, true).rot = 0; }
  { const pts = [[-7, -2], [-6, -30], [18, -36], [26, 6], [8, 16]].map(([x, z]) => nav.nearestFreePoint(x, z)).filter(Boolean); if (pts.length > 1) addNpc('granny', 'grandma', pts, 0.75); }
  { const stops = OUT.buildings.filter(b => b.mine && /^(418|419|421|422|425)동$/.test(b.name)).map(b => nav.nearestFreePoint(b.c[0], b.bb[3] + 3)).filter(Boolean); if (stops.length > 1) addNpc('parcel', 'dad', stops, 1.25); }

  // ═════════════ 다람쥐 ═════════════
  const squirrels = [];
  { const cand = OUT.trees.filter(t => OUT.inside(t.x, t.z)).map(t => ({ t, d: Math.hypot(t.x - 4, t.z + 10) })).filter(o => o.d > 10 && o.d < 70).sort((a, b) => a.d - b.d);
    const used = [];
    for (const { t } of cand) {
      if (squirrels.length >= 3) break;
      if (used.some(u => Math.hypot(u.x - t.x, u.z - t.z) < 18)) continue;
      const st = nav.nearestFreePoint(t.x, t.z + 1.1 * t.s); if (!st || Math.hypot(st.x - t.x, st.z - t.z) > 2.2) continue;
      used.push(t);
      const sq = makeSquirrel(); G.add(sq.root);
      const S = { tree: t, mdl: sq, x: t.x, z: t.z + 0.42 * t.s, y: 0, rot: 0, mode: 'idle', modeT: 0, hop: 0, hopV: 0, eat: null, gone: 0, stand: st };
      squirrels.push(S);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.y = 0.25; sq.root.add(hit);
      tapObjs.push(...addTap([sq.root], [st.x, st.z], [S.x, S.z], () => feedSquirrel(S)));
    }
  }

  // ═════════════ 물웅덩이 · 눈사람 자리 ═════════════
  const puddles = [], snowmen = [];
  { const pm = new THREE.MeshPhongMaterial({ color: '#7d93a8', transparent: true, opacity: 0.75, shininess: 120, specular: '#ffffff', depthWrite: false });
    [[-6, -6], [-5, -16], [12, -2], [20, 18], [PG.cx - 1, PG.cz - 1], [30, 0], [2, 12]].forEach(([ax, az]) => {
      const sp = findSpot(ax, az, 1.4, 1.0, 8, 0.2); if (!sp) return;
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), pm); m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.7 + rnd() * 0.3, 1); m.position.set(sp.x, Y + 0.018, sp.z); m.visible = false; G.add(m);
      const p = { x: sp.x, z: sp.z, mesh: m }; puddles.push(p);
      tapObjs.push(...addTap([m], null, null, () => { if (m.visible) { const s = standNear(sp.x, sp.z + 0.1); goTo(s.x, s.z, () => splash()); } }));
    });
    const snowM = L('#ffffff'), coal = L('#212529'), carrot = L('#ff922b'), stick = L('#6b4423');
    [[-7, -9], [14, 4], [PG.cx - 1.5, pz1 + 2.5]].forEach(([ax, az]) => {
      const sp = findSpot(ax, az, 1.2, 1.2, 8, 0.3); if (!sp) return;
      const s = new THREE.Group(); s.position.set(sp.x, Y, sp.z); s.visible = false; G.add(s);
      const pile = mk(s, new THREE.SphereGeometry(0.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), snowM, 0, 0, 0, { s: [1.3, 0.35, 1.1] });
      const parts = [
        [mk(s, new THREE.SphereGeometry(0.36, 16, 12), snowM, 0, 0.32, 0)],
        [mk(s, new THREE.SphereGeometry(0.25, 16, 12), snowM, 0, 0.86, 0)],
        [...[-1, 1].map(k => mk(s, new THREE.SphereGeometry(0.03, 8, 6), coal, k * 0.08, 0.92, 0.22)), mk(s, new THREE.ConeGeometry(0.035, 0.18, 8), carrot, 0, 0.86, 0.32, { r: [Math.PI / 2, 0, 0] }),
          ...[-1, 1].map(k => mk(s, new THREE.CylinderGeometry(0.015, 0.012, 0.5, 5), stick, k * 0.48, 0.62, 0, { r: [0, 0, k * 1.0] })),
          mk(s, new THREE.TorusGeometry(0.21, 0.05, 6, 16), L('#e03131'), 0, 0.66, 0, { r: [Math.PI / 2, 0, 0] }), mk(s, new THREE.CylinderGeometry(0.16, 0.2, 0.2, 14), L('#1c7ed6'), 0, 1.15, 0)]
      ];
      parts.forEach(p => p.forEach(m => { m.visible = false; }));
      const sm = { x: sp.x, z: sp.z, root: s, pile, parts, stage: 0, stand: standNear(sp.x, sp.z + 0.95) };
      snowmen.push(sm);
      nav.blockCircle(sp.x, sp.z, 0.35);
      tapObjs.push(...addTap([s], [sm.stand.x, sm.stand.z], [sp.x, sp.z], () => buildSnowman(sm), () => buildSnowman(sm)));
    });
  }
  // 물보라 · 반짝이 알갱이 (돌려 씀)
  const drops = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#a5d8ff', transparent: true })); m.visible = false; G.add(m); return { m, vx: 0, vy: 0, vz: 0, t: 0 }; });
  const spray = (x, z, color, n = 12, up = 2.4) => { let k = 0; for (const d of drops) { if (d.m.visible) continue; d.m.visible = true; d.m.material.color.set(color); d.m.position.set(x, Y + 0.08, z); const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.3; d.vx = Math.cos(a) * s; d.vz = Math.sin(a) * s; d.vy = up * (0.6 + Math.random() * 0.6); d.t = 0; if (++k >= n) break; } };

  // ═════════════ 날씨 · 계절 ═════════════
  const wx = { kind: 'clear', temp: 15, isDay: true, snowy: false, wind: 2, ready: false };
  const sky = new THREE.Color(), tmpC = new THREE.Color(), DAY_SKY = { clear: '#cdeafd', partly: '#c6e0f5', cloudy: '#b9c4ce', rain: '#9eabb7', snow: '#d5dde5', fog: '#d3d8dc' };
  const LIGHT = { clear: [1.9, 1.5], partly: [1.85, 1.15], cloudy: [1.75, 0.45], rain: [1.5, 0.3], snow: [1.85, 0.45], fog: [1.7, 0.35] };
  const hemi = W.hemi, sun = W.sun, baseBg = W.scene.background.clone();
  const nightLamp = new THREE.PointLight('#ffd8a8', 0, 16, 1.4); W.scene.add(nightLamp);
  // 구름
  const clouds = [];
  { const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false });
    for (let i = 0; i < 18; i++) {
      const c = new THREE.Group(); for (let k = 0; k < 5; k++) mk(c, new THREE.SphereGeometry(3 + rnd() * 2.5, 10, 8), cm, (k - 2) * 3.2, rnd() * 1.5, (rnd() - 0.5) * 3, { cast: false });
      c.position.set((rnd() - 0.5) * 300, 45 + rnd() * 20, (rnd() - 0.5) * 300); c.visible = false; W.scene.add(c); clouds.push(c);
    }
    clouds.mat = cm; }
  // 비 (선) · 눈 (점): 카메라가 보는 곳 둘레 상자 안에서 떨어진다
  const RN = 1400, rainPos = new Float32Array(RN * 6), rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#c5d6e6', transparent: true, opacity: 0.6 })); rain.frustumCulled = false; rain.visible = false; W.scene.add(rain);
  const rainP = Array.from({ length: RN }, () => [(Math.random() - 0.5) * 44, Math.random() * 22, (Math.random() - 0.5) * 44]);
  const SN = 1600, snowPos = new Float32Array(SN * 3), snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const flakeTex = canvasT(32, 32, (c) => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.16, map: flakeTex, transparent: true, depthWrite: false })); snow.frustumCulled = false; snow.visible = false; W.scene.add(snow);
  const snowP = Array.from({ length: SN }, () => [(Math.random() - 0.5) * 44, Math.random() * 22, (Math.random() - 0.5) * 44, Math.random() * 6]);
  // 눈 발자국
  const FP = 90, fpMat = new THREE.MeshBasicMaterial({ color: '#b8c4cf', transparent: true, opacity: 0.7, depthWrite: false }), fpGeo = new THREE.CircleGeometry(0.05, 10).rotateX(-Math.PI / 2);
  const prints = Array.from({ length: FP }, () => { const m = new THREE.Mesh(fpGeo, fpMat); m.scale.set(1, 1, 1.6); m.visible = false; G.add(m); return m; }); let fpI = 0, fpT = 0, fpSide = 1;
  // 우산 · 털모자
  const umbrella = (color, r) => { const u = new THREE.Group(); mk(u, new THREE.SphereGeometry(r, 16, 6, 0, Math.PI * 2, 0, Math.PI * 0.38), L(color, { side: THREE.DoubleSide }), 0, -r * 0.72, 0, { cast: false }); mk(u, new THREE.CylinderGeometry(0.012, 0.012, r * 1.6, 6), L('#495057'), 0, -r * 0.6, 0); mk(u, new THREE.SphereGeometry(0.02, 6, 4), L('#495057'), 0, r * 0.3, 0); u.visible = false; return u; };
  const yUmb = umbrella('#ffd43b', 0.5); yUmb.position.set(0, 1.55, 0); yuna.root.add(yUmb);
  const pUmb = umbrella('#4dabf7', 0.62); pUmb.position.set(0, 2.25, 0); par.root.add(pUmb);
  const hat = new THREE.Group(); { mk(hat, new THREE.SphereGeometry(0.222, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), L('#f783ac'), 0, 0.02, -0.02, { cast: false }); mk(hat, new THREE.TorusGeometry(0.2, 0.035, 8, 22), L('#ffffff'), 0, 0.03, -0.02, { r: [Math.PI / 2 - 0.15, 0, 0] }); mk(hat, new THREE.SphereGeometry(0.06, 10, 8), L('#ffffff'), 0, 0.25, -0.04); }
  hat.visible = false; yuna.head.add(hat);

  // 계절 나무 · 잔디 색 (눈이 쌓이면 하얗게)
  const TREE = { spring: ['#ffc9de', '#ffb3cf', '#a9e34b', '#94d82d', '#ffd6e7'], summer: ['#2f9e44', '#37b24d', '#2b8a3e', '#40c057'], autumn: ['#f59f00', '#e8590c', '#fab005', '#c92a2a', '#74b816'], winter: ['#9c8f80', '#8d7b68', '#2b5d34', '#a39584'] };
  const GRASS = { spring: ['#b5d98f', '#a6d87c'], summer: ['#9fd07a', '#8fca69'], autumn: ['#c9cf86', '#bfc678'], winter: ['#c8c3a0', '#bdb893'] };
  let paintedSnowy = null;
  const paintSeason = () => {
    const snowy = wx.snowy; if (paintedSnowy === snowy) return; paintedSnowy = snowy;
    const pal = TREE[season], col = new THREE.Color(), white = new THREE.Color('#f4f7fa');
    (OUT.crownMeshes || []).forEach(cm => { for (let i = 0; i < cm.count; i++) { const t = OUT.trees[i] || { c: (i * 0.618) % 1 }; col.set(pal[Math.floor((t.c * 7.3 % 1) * pal.length)]); if (snowy) col.lerp(white, 0.6); cm.setColorAt(i, col); } if (cm.instanceColor) cm.instanceColor.needsUpdate = true; });
    (OUT.grassMats || []).forEach((m, i) => m.color.set(snowy ? (i ? '#eef2f6' : '#e6ecf1') : GRASS[season][i ? 1 : 0]));
    snowmen.forEach(s => { s.root.visible = snowy; });
  };
  paintSeason();
  const setWeather = (w) => {
    Object.assign(wx, w, { ready: true }); paintSeason();
    const n = wx.kind === 'clear' ? 3 : wx.kind === 'partly' ? 9 : wx.kind === 'fog' ? 0 : 18;
    clouds.forEach((c, i) => { c.visible = i < n; });
    clouds.mat.color.set(wx.kind === 'rain' ? '#8a96a3' : wx.kind === 'cloudy' ? '#c3cad1' : wx.kind === 'snow' ? '#dde3e8' : '#ffffff');
    puddles.forEach(p => { p.mesh.visible = wx.kind === 'rain'; });
    ctx.onWeather && ctx.onWeather({ ...wx });
  };
  const loadWx = () => fetchWeather().then(setWeather).catch(() => setWeather({ kind: 'clear', temp: 15, isDay: true, snowy: false, failed: true }));
  loadWx(); const wxTimer = setInterval(loadWx, 20 * 60 * 1000);

  // ═════════════ 하는 일 (g.act) ═════════════
  let act = null;
  const sitLegs = (a = -1.45) => { yuna.legs[0].p.rotation.set(a, 0, 0); yuna.legs[1].p.rotation.set(a, 0, 0); };
  const resetYuna = () => { yuna.root.rotation.set(0, g.rot, 0); yuna.body.rotation.set(0, 0, 0); yuna.body.position.set(0, 0, 0); yuna.head.rotation.set(0, 0, 0); };
  const parTo = (x, z, rot) => { P.x = x; P.z = z; P.rot = rot; par.root.position.set(x, Y, z); par.root.rotation.set(0, rot, 0); par.legs.forEach(l => { l.rotation.x = 0; }); };
  const startAct = (a) => {
    if (act) endAct(true);
    act = a; g.act = a; a.t0 = g.t; g.path = []; g.pending = null;
  };
  const endAct = (quiet) => {
    if (!act) return; const a = act; act = null; g.act = null;
    if (a.exit) { g.x = a.exit.x; g.z = a.exit.z; }
    if (a.exitRot != null) g.rot = a.exitRot;
    g.y = Y; resetYuna(); par.root.rotation.set(0, P.rot, 0);
    if (a.onEnd) a.onEnd(quiet);
  };
  const busy = () => !!act;

  // 미끄럼틀: 사다리로 올라가서 → 앉아서 → 슝
  const doSlide = () => {
    once('slideUp', () => say(VOICE.advSlideUp()));
    let said = false;
    startAct({
      kind: 'slide', dur: 5.4, exit: SL.exit, exitRot: Math.PI / 2,
      pose: (k) => {
        let x, y, sit = 0, climb = 0, armsUp = 0;
        if (k < 0.35) { x = lerp(-1.6, -1.35, k / 0.35); y = 0; }
        else if (k < 2.0) { const u = (k - 0.35) / 1.65; x = lerp(-1.35, -0.55, u); y = SL.top * u; climb = 1; }
        else if (k < 2.45) { x = lerp(-0.55, 0.2, (k - 2.0) / 0.45); y = SL.top; }
        else if (k < 2.85) { x = 0.2; y = SL.top; sit = (k - 2.45) / 0.4; }
        else if (k < 4.05) { const u = Math.pow((k - 2.85) / 1.2, 1.5); x = lerp(0.4, 3.0, u); y = lerp(SL.top, 0.3, u); sit = 1; armsUp = 1; if (!said) { said = true; audio.playFreq(900, 'sine', 0.9, 0.12); later(() => audio.playFreq(500, 'sine', 0.5, 0.1), 300); } }
        else if (k < 4.5) { x = lerp(3.0, 3.4, (k - 4.05) / 0.45); y = 0.3; sit = 1; armsUp = 1; }
        else { const u = ease((k - 4.5) / 0.5); x = lerp(3.4, 3.8, u); y = lerp(0.3, 0, u); sit = 1 - u; }
        g.x = SL.x + x; g.z = SL.z; g.rot = Math.PI / 2;
        yuna.root.position.set(g.x, Y + y - sit * 0.22, g.z); yuna.root.rotation.set(0, g.rot, 0);
        const sw = climb ? Math.sin(k * 9) : 0;
        yuna.legs[0].p.rotation.set(-1.45 * sit + sw * 0.6 - climb * 0.3, 0, 0); yuna.legs[1].p.rotation.set(-1.45 * sit - sw * 0.6 - climb * 0.3, 0, 0);
        yuna.arms[0].rotation.set(climb ? -2.2 + sw * 0.4 : -armsUp * 0.3, 0, -0.12 - armsUp * 2.5); yuna.arms[1].rotation.set(climb ? -2.2 - sw * 0.4 : -armsUp * 0.3, 0, 0.12 + armsUp * 2.5);
        yuna.body.rotation.set(-sit * 0.12, 0, 0);
        // 엄마·아빠는 미끄럼 끝 옆에서 손뼉
        const clap = k > 2.8 ? Math.abs(Math.sin(k * 10)) : 0;
        parTo(SL.x + 3.9, SL.z + 1.0, -2.2);
        par.arms[0].rotation.set(-1.2, 0, -0.35 + clap * 0.35); par.arms[1].rotation.set(-1.2, 0, 0.35 - clap * 0.35);
        if (k > 4.1 && !act.done) { act.done = true; say(VOICE.advSlideDown()); g.happyUntil = g.t + 1.6; for (let i = 0; i < 4; i++) later(() => pop(['⭐', '💗'][i % 2], SL.x + 3.6, Y + 1.5, SL.z), i * 140); }
      }
    });
  };
  // 그네: 앉으면 엄마·아빠가 뒤에서 밀어 준다. 그네를 또 누르면 더 높이
  const seat = SW.seats[0];
  const pushSwing = (big) => { seat.v += big ? 0.9 : 0.6; audio.playFreq(big ? 780 : 620, 'sine', 0.12, 0.2); act && (act.lastPush = g.t); };
  const doSwing = () => {
    say(VOICE.advSwing(PN)); seat.th = 0; seat.v = 0;
    startAct({
      kind: 'swing', exit: SW.exit, exitRot: 0, lastPush: g.t, nextAuto: g.t + 1.2, highSaid: false,
      during: () => { pushSwing(true); if (Math.abs(seat.th) > 0.45 && !act.highSaid) { act.highSaid = true; say(VOICE.advSwingHigh()); } },
      pose: (k, dt) => {
        if (k < 0.6) { const u = ease(k / 0.6); g.x = lerp(SW.stand.x, SW.x + seat.x, u); g.z = lerp(SW.stand.z, SW.z, u); }
        else { g.x = SW.x + seat.x; g.z = SW.z; }
        // 진자: 각속도 v, 각도 th (+면 북쪽 = 뒤로)
        if (g.t > act.nextAuto && seat.th > 0.05 && seat.v < 0) { act.nextAuto = g.t + 2.6; pushSwing(false); }
        seat.v += (-9.8 / SW.len * Math.sin(seat.th)) * dt; seat.v *= 1 - dt * 0.12; seat.th += seat.v * dt; seat.th = Math.max(-0.95, Math.min(0.95, seat.th));
        if (g.t - act.lastPush > 9) { act.ending = true; }
        if (act.ending) { seat.v *= 1 - dt * 1.5; if (Math.abs(seat.th) < 0.05 && Math.abs(seat.v) < 0.1) { endAct(); return; } }
        seat.pv.rotation.x = seat.th;
        const sy = SW.bar - SW.len * Math.cos(seat.th), sz = SW.z - SW.len * Math.sin(seat.th);
        const sitK = Math.min(1, k / 0.6);
        g.rot = 0;
        yuna.root.position.set(g.x, Y + lerp(0, sy - 0.27, sitK), k < 0.6 ? g.z : sz); yuna.root.rotation.set(sitK * seat.th, 0, 0);
        const kick = Math.sin(Math.atan2(seat.v, 1)) * 0.5;
        yuna.legs[0].p.rotation.set(-1.4 * sitK + kick, 0, 0); yuna.legs[1].p.rotation.set(-1.4 * sitK + kick, 0, 0);
        yuna.arms[0].rotation.set(-2.75 * sitK, 0, -0.05); yuna.arms[1].rotation.set(-2.75 * sitK, 0, 0.05);
        // 엄마·아빠: 그네 뒤(북쪽)에서 민다
        const near = seat.th > 0.1 ? 1 : 0;
        parTo(SW.x + seat.x + 0.05, SW.z - 1.45, 0);
        par.arms[0].rotation.set(-1.3 - near * 0.25, 0, -0.1); par.arms[1].rotation.set(-1.3 - near * 0.25, 0, 0.1);
      },
      onEnd: () => { seat.th = 0; seat.v = 0; seat.pv.rotation.x = 0; }
    });
  };
  // 시소: 유나는 서쪽 끝에 앉고, 엄마·아빠는 동쪽 끝을 손으로 눌러 준다
  const doSeesaw = () => {
    say(VOICE.advSeesaw(PN));
    let lastSide = 0;
    startAct({
      kind: 'seesaw', dur: 9.5, exit: SS.exit, exitRot: 0,
      during: () => { act.t0 = Math.min(act.t0 + 3, g.t - 1); },   // 더 타기
      pose: (k) => {
        const run = k > 1 && k < 8.6, amp = run ? 0.27 : 0;
        SS.phi += ((run ? Math.sin((k - 1) * 2.1) * amp : 0) - SS.phi) * 0.18;
        SS.beam.rotation.z = SS.phi;
        const side = Math.sign(Math.sin((k - 1) * 2.1)); if (run && side !== lastSide) { lastSide = side; audio.playNoise(0.08, 0.2, 260, 1); if (side < 0) g.happyUntil = g.t + 0.6; }
        const ex = -(SS.half - 0.2), sy = SS.h + 0.1 + ex * Math.sin(SS.phi);
        const sitK = Math.min(1, k / 0.8);
        g.x = lerp(SS.stand.x, SS.x + ex * Math.cos(SS.phi), sitK); g.z = lerp(SS.stand.z, SS.z, sitK); g.rot = Math.PI / 2;
        yuna.root.position.set(g.x, Y + lerp(0, sy - 0.3, sitK), g.z); yuna.root.rotation.set(0, g.rot, 0);
        sitLegs(-1.45 * sitK);
        yuna.arms[0].rotation.set(-1.4 * sitK, 0, -0.1); yuna.arms[1].rotation.set(-1.4 * sitK, 0, 0.1);
        yuna.body.rotation.set(0, 0, 0);
        parTo(SS.x + SS.half + 0.35, SS.z, -Math.PI / 2);
        const push = Math.max(0, Math.sin((k - 1) * 2.1));
        par.arms[0].rotation.set(-0.9 - push * 0.3, 0, -0.05); par.arms[1].rotation.set(-0.9 - push * 0.3, 0, 0.05);
      },
      onEnd: () => { SS.phi = 0; SS.beam.rotation.z = 0; }
    });
  };
  // 모래놀이: 쪼그려 앉아서 콕콕 → 모래성 한 단씩. 다 지은 뒤 또 누르면 와르르
  const sandTap = () => {
    if (SB.stage >= SB.parts.length) { SB.parts.forEach(p => p.forEach(m => { m.visible = false; })); SB.stage = 0; audio.playNoise(0.5, 0.3, 500, 0.8); spray(SB.x + 0.25, SB.z - 0.2, '#e9c995', 14, 1.8); say(VOICE.advSandBoom()); return; }
    SB.parts[SB.stage].forEach(m => { m.visible = true; }); SB.stage++;
    audio.playNoise(0.18, 0.25, 900, 0.9); spray(SB.x + 0.25, SB.z - 0.2, '#e9c995', 6, 1.2); act && (act.scoop = g.t);
    if (SB.stage === SB.parts.length) { later(() => { audio.playFanfare(); say(VOICE.advSandDone()); g.happyUntil = g.t + 1.5; for (let i = 0; i < 5; i++) later(() => pop(['⭐', '🏰'][i % 2], SB.x + 0.25, Y + 1.3, SB.z - 0.2), i * 140); }, 300); }
  };
  const doSand = () => {
    if (!act || act.kind !== 'sand') say(VOICE.advSand());
    startAct({ kind: 'sand', exit: SB.stand, exitRot: 0, scoop: -9, during: sandTap, pose: (k) => squat(k, SB.spot, SB.x + 0.25, SB.z - 0.2, act.scoop) });
    later(() => { if (act && act.kind === 'sand') sandTap(); }, 700);
  };
  // 쪼그려 앉아 무언가를 만지는 자세 (모래성 · 눈사람)
  const squat = (k, spot, lx, lz, scoopT) => {
    const u = Math.min(1, k / 0.5);
    g.x = spot.x; g.z = spot.z; g.rot = Math.atan2(lx - g.x, lz - g.z);
    yuna.root.position.set(g.x, Y - 0.14 * u, g.z); yuna.root.rotation.set(0, g.rot, 0);
    sitLegs(-1.1 * u); yuna.body.rotation.set(0.3 * u, 0, 0);
    const sc = Math.max(0, 1 - (g.t - scoopT) / 0.5), wob = Math.sin(g.t * 14) * sc;
    yuna.arms[0].rotation.set(-1.0 * u - wob * 0.5, 0, -0.1); yuna.arms[1].rotation.set(-1.0 * u + wob * 0.5, 0, 0.1);
    // 엄마·아빠는 유나 뒤(남쪽)에서 쪼그려 보며 손뼉
    const clap = Math.abs(Math.sin(g.t * 6)) * (g.t < g.happyUntil ? 1 : 0);
    parTo(spot.x + 0.35, spot.z + 1.3, Math.atan2(lx - spot.x - 0.35, lz - spot.z - 1.3));
    par.arms[0].rotation.set(-1.1, 0, -0.3 + clap * 0.3); par.arms[1].rotation.set(-1.1, 0, 0.3 - clap * 0.3);
  };
  // 눈사람: 콕 → 큰 공 → 머리 → 얼굴 · 모자 · 목도리. 다 만든 뒤엔 꼭 안아 주기
  const buildSnowman = (sm) => {
    if (!wx.snowy) return;
    if (!act || act.kind !== 'snow' || act.sm !== sm) {
      startAct({ kind: 'snow', sm, exit: sm.stand, exitRot: 0, scoop: -9, during: () => buildSnowman(sm), pose: (k) => squat(k, { x: sm.x - 0.45, z: sm.z + 0.55 }, sm.x, sm.z, act.scoop) });
      if (sm.stage === 0) { say(VOICE.advSnowStart()); later(() => { if (act && act.sm === sm) buildSnowman(sm); }, 900); return; }
    }
    if (sm.stage >= sm.parts.length) { audio.playPopSound(); g.happyUntil = g.t + 1.2; say(VOICE.advSnowHug()); for (let i = 0; i < 3; i++) later(() => pop('💗', sm.x, Y + 1.4, sm.z), i * 150); return; }
    sm.parts[sm.stage].forEach(m => { m.visible = true; }); sm.stage++; if (act) act.scoop = g.t;
    audio.playNoise(0.3, 0.25, 1500, 0.6); spray(sm.x, sm.z, '#ffffff', 8, 1.4);
    if (sm.stage === 1) sm.pile.visible = false;
    if (sm.stage === sm.parts.length) later(() => { audio.playFanfare(); say(VOICE.advSnowDone()); g.happyUntil = g.t + 1.5; for (let i = 0; i < 5; i++) later(() => pop(['⛄', '⭐'][i % 2], sm.x, Y + 1.5, sm.z), i * 140); }, 350);
  };
  // 꽃 냄새 맡기
  const seenFlowers = (() => { try { return JSON.parse(localStorage.getItem('bps_adv_flowers_v1') || '{}') || {}; } catch { return {}; } })();
  const smellFlower = (bed) => {
    const F = FLOWERS[bed.id];
    startAct({
      kind: 'flower', dur: 3.6, exit: bed.stand,
      pose: (k) => {
        const u = Math.min(1, k / 0.45) * (k > 3.1 ? Math.max(0, 1 - (k - 3.1) / 0.5) : 1);
        g.rot = Math.atan2(bed.x - g.x, bed.z - g.z);
        yuna.root.position.set(g.x, Y - 0.12 * u, g.z); yuna.root.rotation.set(0, g.rot, 0);
        sitLegs(-0.9 * u); yuna.body.rotation.set(0.42 * u, 0, 0);
        yuna.head.rotation.set(0.15 * u + Math.sin(k * 7) * 0.06 * u, 0, 0);
        yuna.arms[0].rotation.set(-0.7 * u, 0, -0.15); yuna.arms[1].rotation.set(-0.7 * u, 0, 0.15);
      }
    });
    audio.playFreq(1046, 'sine', 0.2, 0.12); later(() => audio.playFreq(1318, 'sine', 0.3, 0.12), 180);
    say(VOICE.advFlower(bed.id));
    for (let i = 0; i < 3; i++) later(() => pop(F.emoji, bed.x + (Math.random() - 0.5) * 1.5, Y + 1.0, bed.z), 500 + i * 220);
    seenFlowers[bed.id] = (seenFlowers[bed.id] || 0) + 1;
    try { localStorage.setItem('bps_adv_flowers_v1', JSON.stringify(seenFlowers)); } catch { /* 무시 */ }
    ctx.onFlowers && ctx.onFlowers({ ...seenFlowers });
  };
  // 이웃 인사: 가까이 가서 배꼽 인사 → 이웃도 인사
  const greetNpc = (n) => {
    if (n.greet && g.t - n.greet < 4) return;
    n.waitUntil = g.t + 9; n.path = [];
    const dx = g.x - n.x, dz = g.z - n.z, d = Math.hypot(dx, dz) || 1;
    const go = () => {
      n.greet = g.t; n.rot = Math.atan2(g.x - n.x, g.z - n.z);
      const face = Math.atan2(n.x - g.x, n.z - g.z);
      startAct({
        kind: 'greet', dur: 3.4, exit: { x: g.x, z: g.z }, exitRot: face,
        pose: (k) => {
          g.rot = face; yuna.root.position.set(g.x, Y, g.z); yuna.root.rotation.set(0, face, 0);
          const bow = k > 0.2 && k < 1.2 ? Math.sin((k - 0.2) * Math.PI) : 0;
          yuna.body.rotation.set(bow * 0.55, 0, 0); sitLegs(0);
          const wave = k > 1.4 ? 1 : 0;
          yuna.arms[0].rotation.set(bow * -0.25, 0, -0.1); yuna.arms[1].rotation.set(bow * -0.25, 0, 0.1 + wave * (2.5 + Math.sin(k * 12) * 0.35));
        }
      });
      say(VOICE.advHello(n.id)); later(() => { for (let i = 0; i < 3; i++) later(() => pop(['👋', '💗'][i % 2], n.x, Y + 2.1, n.z), i * 160); }, 1300);
    };
    if (d > 1.7) { const s = standNear(n.x + dx / d * 1.2, n.z + dz / d * 1.2); goTo(s.x, s.z, go); } else go();
  };
  // 다람쥐에게 먹이 주기 (도토리 → 밤 → 솔방울 순서로)
  const feedSquirrel = (S) => {
    if (S.gone > g.t) return;
    const pocket = ctx.getPocket(), kind = ['acorn', 'chestnut', 'pinecone'].find(k => (pocket[k] || 0) > 0);
    S.rot = Math.atan2(g.x - S.x, g.z - S.z);
    if (!kind) { say(VOICE.advSquirrelHungry()); S.mode = 'beg'; S.modeT = g.t + 3; S.hopV = 1.8; return; }
    const item = makeFind(kind); item.root.scale.multiplyScalar(0.8); G.add(item.root);
    // 유나 앞 땅에 살며시 놓고(손으로 주지 않음) 기다리면 다람쥐가 나무에서 내려와 가져가 먹는다
    const dx0 = S.tree.x - g.x, dz0 = S.tree.z - g.z, d0 = Math.hypot(dx0, dz0) || 1, ux = dx0 / d0, uz = dz0 / d0;
    const face = Math.atan2(ux, uz), dropX = g.x + ux * 0.55, dropZ = g.z + uz * 0.55;
    const s0 = { x: S.tree.x - ux * 0.3 * S.tree.s, z: S.tree.z - uz * 0.3 * S.tree.s }, eatX = dropX + ux * 0.12, eatZ = dropZ + uz * 0.12;
    S.tx = null; S.y = 0; S.x = s0.x; S.z = s0.z; S.rot = face + Math.PI;
    startAct({
      kind: 'feed', dur: 5.4, exit: { x: g.x, z: g.z }, exitRot: face,
      pose: (k) => {
        g.rot = face;
        const down = k < 1.4 ? Math.min(1, k / 0.5) : Math.max(0.55, 1 - (k - 1.4) / 0.5);   // 놓고 나면 손을 거두고 쪼그린 채 지켜보기
        const u = k > 4.9 ? down * Math.max(0, 1 - (k - 4.9) / 0.5) : down;
        yuna.root.position.set(g.x, Y - 0.12 * u, g.z); yuna.root.rotation.set(0, face, 0);
        sitLegs(-1.0 * u); yuna.body.rotation.set(0.35 * u, 0, 0);
        const reach = k < 1.4 ? Math.min(1, k / 0.6) : Math.max(0, 1 - (k - 1.4) / 0.4);
        yuna.arms[0].rotation.set(-0.4 * u, 0, -0.22); yuna.arms[1].rotation.set(-0.4 * u - 0.9 * reach, 0, 0.12);
        // 손 → 땅에 놓기 → (다람쥐가 오면) 다람쥐 입으로
        const hx = g.x + ux * 0.33, hz = g.z + uz * 0.33;
        if (k < 0.8) item.root.position.set(hx, Y + 0.3, hz);
        else if (k < 1.3) { const v = (k - 0.8) / 0.5; item.root.position.set(lerp(hx, dropX, v), Y + lerp(0.3, 0.04, v), lerp(hz, dropZ, v)); }
        else if (k < 3.0) item.root.position.set(dropX, Y + 0.04, dropZ);
        else item.root.position.set(S.x + Math.sin(S.rot) * 0.12, Y + 0.22 + Math.sin(g.t * 20) * 0.01, S.z + Math.cos(S.rot) * 0.12);
        // 다람쥐: 잠깐 망설이다가 쪼르르 와서 들고 먹기
        if (k > 1.9 && k < 2.9) { const v = (k - 1.9) / 1.0; S.x = lerp(s0.x, eatX, v); S.z = lerp(s0.z, eatZ, v); S.rot = face + Math.PI; if (S.hop <= 0) S.hopV = 1.5; }
        else if (k >= 2.9) { S.x = eatX; S.z = eatZ; }
      },
      onEnd: () => { G.remove(item.root); item.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); S.mode = 'happy'; S.modeT = g.t + 1.5; S.hopV = 2.4; S.tx = s0.x; S.tz = s0.z; }
    });
    S.mode = 'beg'; S.modeT = g.t + 30;
    later(() => { ctx.usePocket(kind); say(VOICE.advFeed(kind)); audio.playFreq(1500, 'sine', 0.06, 0.15); }, 1300);
    later(() => { S.mode = 'eat'; S.modeT = g.t + 3; }, 3000);
    later(() => { for (let i = 0; i < 3; i++) later(() => pop('💗', S.x, Y + 0.9, S.z), i * 160); }, 3600);
  };
  // 물웅덩이 첨벙
  const splash = () => {
    startAct({
      kind: 'splash', dur: 2.3, exit: { x: g.x, z: g.z },
      pose: (k) => {
        const j = Math.abs(Math.sin(k * Math.PI * 1.75)) * (k < 2 ? 0.2 : 0);
        yuna.root.position.set(g.x, Y + j, g.z); yuna.root.rotation.set(0, g.rot, 0); sitLegs(-j * 1.5);
        yuna.arms[0].rotation.set(0, 0, -0.12 - 2.2 * (j > 0.05 ? 1 : 0)); yuna.arms[1].rotation.set(0, 0, 0.12 + 2.2 * (j > 0.05 ? 1 : 0));
      }
    });
    [0, 570, 1140].forEach(ms => later(() => { audio.playNoise(0.25, 0.35, 700, 0.7); spray(g.x, g.z, '#a5d8ff', 10, 2.2); }, ms));
    say(VOICE.advPuddle()); g.happyUntil = g.t + 2.3;
  };

  // ═════════════ 놀이터 흙바닥 그림판 ═════════════
  // 고무 바닥 놀이터 한쪽에 따로 둔 흙바닥: 흙을 누르면 유나가 쪼그려 앉고 화면에 흙 그림판이 열려 손가락으로 판다. 비가 오면 빗물에 천천히 지워진다
  const CK = { x: PG.cx - 0.2, z: PG.cz + 2.4, w: 3.0, d: 2.0, ink: false, washK: 0, washT: 0, open: false, drew: false };
  {
    const CW = 768, CHH = 512;
    const bg = document.createElement('canvas'); bg.width = CW; bg.height = CHH;
    { const c = bg.getContext('2d'); c.fillStyle = '#9c7650'; c.fillRect(0, 0, CW, CHH);   // 흙: 갈색 바탕 + 알갱이 + 작은 돌
      for (let i = 0; i < 14000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '90,60,35' : '205,170,125'},${0.12 + Math.random() * 0.2})`; c.fillRect(Math.random() * CW, Math.random() * CHH, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      for (let i = 0; i < 70; i++) { c.fillStyle = ['#c9b79c', '#a89880', '#d8cbb5'][i % 3]; c.beginPath(); c.ellipse(Math.random() * CW, Math.random() * CHH, 3 + Math.random() * 5, 2 + Math.random() * 4, Math.random() * 3, 0, Math.PI * 2); c.fill(); }
      const gr = c.createRadialGradient(CW / 2, CHH / 2, CHH * 0.3, CW / 2, CHH / 2, CW * 0.6); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,0.35)'); c.fillStyle = gr; c.fillRect(0, 0, CW, CHH); }
    const art = document.createElement('canvas'); art.width = CW; art.height = CHH;
    const view = document.createElement('canvas'); view.width = CW; view.height = CHH;
    view.style.cssText = 'width:100%;height:100%;display:block;border-radius:18px;touch-action:none;cursor:crosshair;box-shadow:0 10px 24px -12px rgba(0,0,0,0.6)';   // 그림판 창에 그대로 붙인다
    const ac = art.getContext('2d'), vc = view.getContext('2d');
    const tex = new THREE.CanvasTexture(view); tex.colorSpace = THREE.SRGBColorSpace;
    const compose = () => { vc.globalCompositeOperation = 'source-over'; vc.drawImage(bg, 0, 0); vc.drawImage(art, 0, 0); tex.needsUpdate = true; };
    compose();
    const board = new THREE.Mesh(new THREE.PlaneGeometry(CK.w, CK.d), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));   // 흙바닥 (그림이 그대로 보임)
    board.rotation.x = -Math.PI / 2; board.position.set(CK.x, Y + 0.016, CK.z); board.receiveShadow = true; pgG.add(board);
    // 흙바닥 둘레 돌 테두리 + 한쪽에 나뭇가지 하나
    const bucket = new THREE.Group(); bucket.position.set(CK.x, Y, CK.z); pgG.add(bucket);
    { const stone = L('#cfc6b8'), stone2 = L('#b5ab9c'); let k = 0;
      const edge = (ax, az, bx, bz) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / 0.22); for (let i = 0; i <= n; i++) { const u = i / n; mk(bucket, new THREE.SphereGeometry(0.09, 8, 6), (k++ % 2) ? stone : stone2, ax + (bx - ax) * u, 0.02, az + (bz - az) * u, { s: [1.2, 0.55, 1], r: [0, k * 0.7, 0] }); } };
      const hx = CK.w / 2 + 0.05, hz = CK.d / 2 + 0.05; edge(-hx, -hz, hx, -hz); edge(hx, -hz, hx, hz); edge(hx, hz, -hx, hz); edge(-hx, hz, -hx, -hz);
      mk(bucket, new THREE.CylinderGeometry(0.012, 0.016, 0.42, 6), L('#7a5230'), CK.w / 2 - 0.35, 0.03, -CK.d / 2 + 0.3, { r: [Math.PI / 2, 0, 0.9] }); }
    CK.view = view; CK.spot = { x: CK.x, z: CK.z + CK.d / 2 + 0.15 }; CK.stand = standNear(CK.spot.x, CK.spot.z + 0.3);
    // 그리기 (u, v = 0~1)
    let last = null;
    CK.down = (u, v) => { last = [u * CW, v * CHH]; CK.line(u, v); };
    CK.line = (u, v) => {
      if (!last) return; const x = u * CW, y = v * CHH;
      ac.globalCompositeOperation = 'source-over'; ac.lineCap = 'round'; ac.lineJoin = 'round';
      // 손가락으로 판 홈: 밝은 흙둑(아래쪽) → 어두운 홈 → 더 어두운 가운데
      [[2, 3, 'rgba(222,190,145,0.55)', 18], [0, 0, 'rgba(92,60,34,0.9)', 15], [0, 0, 'rgba(60,38,20,0.9)', 6]].forEach(([ox, oy, col, w]) => { ac.strokeStyle = col; ac.lineWidth = w; ac.beginPath(); ac.moveTo(last[0] + ox, last[1] + oy); ac.lineTo(x + ox + 0.01, y + oy); ac.stroke(); });
      // 분필 느낌: 선 위를 군데군데 살짝 긁어 낸다
      const n = Math.max(2, Math.hypot(x - last[0], y - last[1]) / 2);   // 홈 둘레로 튄 흙 알갱이
      for (let i = 0; i < n; i++) { const f = Math.random(), a = Math.random() * 6.28, r = 9 + Math.random() * 6; ac.fillStyle = Math.random() < 0.5 ? 'rgba(80,52,30,0.6)' : 'rgba(215,182,138,0.6)'; ac.fillRect(last[0] + (x - last[0]) * f + Math.cos(a) * r, last[1] + (y - last[1]) * f + Math.sin(a) * r, 2, 2); }
      last = [x, y]; CK.ink = true; CK.drew = true; CK.washK = 0; compose();
      if (act && act.kind === 'chalk') act.scoop = g.t;
    };
    CK.up = () => { last = null; };
    CK.clear = () => { ac.clearRect(0, 0, CW, CHH); CK.ink = false; compose(); audio.playNoise(0.4, 0.25, 500, 0.8); };   // 흙 고르기
    CK.save = () => { try { if (CK.ink) localStorage.setItem(CHALK_KEY, art.toDataURL('image/png')); else localStorage.removeItem(CHALK_KEY); } catch { /* 꽉 차면 저장 안 함 */ } };
    // 빗물: 조금씩 지운다 (약 10초)
    CK.wash = () => { ac.globalCompositeOperation = 'destination-out'; ac.fillStyle = 'rgba(0,0,0,0.13)'; ac.fillRect(0, 0, CW, CHH);
      for (let i = 0; i < 40; i++) ac.fillRect(Math.random() * CW, Math.random() * CHH, 3, 10 + Math.random() * 30);   // 빗줄기 자국
      ac.globalCompositeOperation = 'source-over'; compose(); };
    CK.wipe = () => { ac.clearRect(0, 0, CW, CHH); CK.ink = false; compose(); CK.save(); };
    try { const d = localStorage.getItem(CHALK_KEY); if (d) { const im = new Image(); im.onload = () => { ac.drawImage(im, 0, 0); CK.ink = true; compose(); }; im.src = d; } } catch { /* 무시 */ }
    CK.objs = [board, bucket];
  }
  const doChalk = () => {
    if (!act || act.kind !== 'chalk') {
      startAct({ kind: 'chalk', exit: CK.stand, exitRot: Math.PI, scoop: -9, during: () => ctx.openChalk && ctx.openChalk(CK), pose: (k) => squat(k, CK.spot, CK.x, CK.z, act.scoop),
        onEnd: () => { if (CK.open) { CK.open = false; ctx.closeChalkUi && ctx.closeChalkUi(); } } });
    }
    CK.open = true; CK.drew = false;
    say(wx.kind === 'rain' ? VOICE.advChalkWet() : VOICE.advChalk());
    ctx.openChalk && ctx.openChalk(CK);
  };
  // 그림판 창을 닫으면 (AdventureGame 이 부름)
  const closeChalk = () => {
    if (!CK.open) return; CK.open = false; CK.save();
    if (CK.drew && CK.ink) { say(VOICE.advChalkDone()); g.happyUntil = g.t + 1.6; for (let i = 0; i < 4; i++) later(() => pop(['⭐', '✋'][i % 2], CK.x, Y + 1.2, CK.z), i * 150); }
    if (act && act.kind === 'chalk') endAct(true);
  };

  // ═════════════ 새 (비둘기 · 까치) ═════════════
  // 땅에서 콕콕 쪼다가, 유나가 가까이 오거나 손뼉을 치면 푸드덕 날아갔다가 한참 뒤 다른 곳에 내려앉는다
  const flocks = [];
  {
    const spots = [[-4, 2], [22, -20], [6, 20], [32, 10], [-10, -30], [PG.cx - 9, PG.cz + 4]].map(([x, z]) => findSpot(x, z, 2.4, 2.4, 10, 0.3)).filter(Boolean);
    [['pigeon', 4], ['magpie', 2], ['pigeon', 3]].forEach(([kind, n], fi) => {
      if (!spots.length) return;
      const home = spots[fi % spots.length];
      const F = { kind, birds: [], x: home.x, z: home.z, state: 'ground', backT: 0, spots, si: fi % spots.length };
      for (let i = 0; i < n; i++) {
        const b = makeBird(kind); G.add(b.root);
        const a = i / n * Math.PI * 2 + rnd(), r = 0.3 + rnd() * 0.7;
        const B = { mdl: b, x: home.x + Math.cos(a) * r, z: home.z + Math.sin(a) * r, y: 0, rot: rnd() * 6.28, vx: 0, vy: 0, vz: 0, tx: null, tz: 0, peckT: rnd() * 3, ph: rnd() * 6, hopV: 0, hop: 0 };
        F.birds.push(B);
        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.y = 0.15; b.root.add(hit);
        tapObjs.push(...addTap([b.root], null, null, () => watchBirds(F), () => scareBirds(F, true)));
      }
      flocks.push(F);
    });
  }
  const birdSound = (kind) => {
    if (kind === 'magpie') [0, 180].forEach(ms => later(() => audio.playFreq(1250, 'square', 0.09, 0.08), ms));
    else [0, 260].forEach((ms, i) => later(() => { audio.playFreq(i ? 300 : 340, 'sine', 0.22, 0.18); }, ms));
  };
  const scareBirds = (F, byYuna) => {
    if (F.state !== 'ground') return;
    F.state = 'fly'; F.backT = g.t + 25 + Math.random() * 15;
    for (let i = 0; i < 6; i++) later(() => audio.playNoise(0.05, 0.25, 1400 + Math.random() * 600, 0.8), i * 60);
    F.birds.forEach(B => { const a = Math.atan2(B.x - g.x, B.z - g.z) + (Math.random() - 0.5) * 1.2, s = 3 + Math.random() * 1.5; B.vx = Math.sin(a) * s; B.vz = Math.cos(a) * s; B.vy = 2.2 + Math.random(); B.rot = a; });
    if (byYuna) { say(VOICE.advBirdFly()); g.happyUntil = g.t + 1.5; for (let i = 0; i < 3; i++) later(() => pop('🪶', F.x, Y + 1.2, F.z), i * 160); }
    if (act && act.kind === 'birds') later(() => { if (act && act.kind === 'birds') endAct(true); }, 1800);
  };
  const watchBirds = (F) => {
    if (F.state !== 'ground') return;
    const dx = g.x - F.x, dz = g.z - F.z, d = Math.hypot(dx, dz) || 1;
    const go = () => {
      if (F.state !== 'ground') return;
      const face = Math.atan2(F.x - g.x, F.z - g.z), spot = { x: g.x, z: g.z };
      startAct({ kind: 'birds', exit: spot, exitRot: face, scoop: -9, during: () => scareBirds(F, true),
        pose: (k) => { squat(k, spot, F.x, F.z, -9); const clap = act.clapT && g.t - act.clapT < 0.6 ? Math.abs(Math.sin((g.t - act.clapT) * 20)) : 0; yuna.arms[0].rotation.z = -0.1 - clap * 0.5; yuna.arms[1].rotation.z = 0.1 + clap * 0.5; } });
      say(VOICE.advBird(F.kind)); birdSound(F.kind);
      later(() => { if (act && act.kind === 'birds' && F.state === 'ground') { act.clapT = g.t; audio.playNoise(0.06, 0.4, 2500, 1); scareBirds(F, true); } }, 6500);   // 한참 보면 저절로 날아감
    };
    if (d > 2.2) { const s = standNear(F.x + dx / d * 1.8, F.z + dz / d * 1.8); goTo(s.x, s.z, go); } else go();
  };

  // ═════════════ 길고양이 ═════════════
  // 벤치 옆 · 나무 밑에서 식빵 굽거나 어슬렁. 누르면 유나가 조금 떨어진 곳에 쪼그려 앉아 지켜본다(만지지 않음): 고양이는 제자리에서 세수 → 발라당. 강아지랑 같이 가면 도망간다
  const cats = [];
  {
    const looks = [{ fur: '#a5a5a5', stripe: '#5f5f5f', belly: '#f1f3f5' }, { fur: '#2b2b2b', stripe: '#1a1a1a', belly: '#ffffff' }];
    [[PG.cx + 1.4, PG.cz + 4.6], [-7, -18], [26, 14]].slice(0, 3).forEach(([ax, az], i) => {
      const sp = i === 0 ? nav.nearestFreePoint(ax, az) : findSpot(ax, az, 1.0, 1.0, 10, 0.2); if (!sp) return;
      const c = makePet('cat'), lk = looks[i % 2];
      c.root.traverse(o => { if (!o.material || !o.material.color) return; const h = '#' + o.material.color.getHexString(); o.material = o.material.clone();
        if (h === '#f4a259') o.material.color.set(lk.fur); else if (h === '#d9792b') o.material.color.set(lk.stripe); else if (h === '#fff4e6') o.material.color.set(lk.belly); else if (h === '#4dabf7' || h === '#fcc419') o.visible = false; });   // 목걸이 · 방울은 없음
      c.root.scale.setScalar(1.45); G.add(c.root);
      const C = { mdl: c, home: sp, x: sp.x, z: sp.z, rot: rnd() * 6.28, mode: 'loaf', modeT: g.t + 3, tx: null, tz: 0, ph: 0, roll: 0, rub: 0, goneT: 0 };
      cats.push(C);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); hit.position.y = 0.2; c.root.add(hit);
      tapObjs.push(...addTap([c.root], null, null, () => meetCat(C), () => petCat()));
    });
  }
  const catRun = (C) => {
    if (C.mode === 'run' || C.mode === 'gone') return;
    const a = Math.atan2(C.x - g.x, C.z - g.z), far = nav.nearestFreePoint(C.x + Math.sin(a) * 12, C.z + Math.cos(a) * 12) || { x: C.x + Math.sin(a) * 12, z: C.z + Math.cos(a) * 12 };
    C.mode = 'run'; C.tx = far.x; C.tz = far.z; C.modeT = g.t + 4; C.goneT = g.t + 35;
    audio.playFreq(700, 'sawtooth', 0.15, 0.08); say(VOICE.advCatRun());
  };
  // 지켜보는 중에 또 누르면: 다가가지 않고 '쉿, 만지지 않아요'
  const petCat = () => {
    if (!act || act.kind !== 'cat') return;
    if (g.t - (act.shhT || -9) < 4) return;
    act.shhT = g.t; ctx.meow && ctx.meow(); say(VOICE.advCatNoTouch());
    pop('🤫', g.x, Y + 1.3, g.z);
  };
  const meetCat = (C) => {
    if (C.mode === 'run' || C.mode === 'gone') return;
    if (g.pet === 'dog') { const d = Math.hypot(g.x - C.x, g.z - C.z); if (d < 6) catRun(C); else { const s = standNear(C.x, C.z + 1.2); goTo(s.x, s.z, null); } return; }
    const dx = g.x - C.x, dz = g.z - C.z, d = Math.hypot(dx, dz) || 1;
    const go = () => {
      if (C.mode === 'run' || C.mode === 'gone') return;
      const spot = { x: g.x, z: g.z }, face = Math.atan2(C.x - g.x, C.z - g.z);
      // 고양이는 오지 않는다: 제자리에서 유나 쪽을 한 번 보고 세수(rub 자세) → 발라당
      C.tx = null; C.mode = 'watch'; C.modeT = g.t + 30;
      startAct({ kind: 'cat', exit: spot, exitRot: face, scoop: -9, during: petCat,
        pose: (k) => { squat(k, spot, C.x, C.z, -9); const u = Math.min(1, k / 0.5); yuna.arms[0].rotation.set(-0.45 * u, 0, -0.25); yuna.arms[1].rotation.set(-0.45 * u, 0, 0.25); },   // 손은 무릎 위에 (만지지 않음)
        onEnd: () => { if (C.mode === 'watch' || C.mode === 'rub' || C.mode === 'roll') { C.mode = 'loaf'; C.modeT = g.t + 6; } } });
      later(() => { if (act && act.kind === 'cat') { ctx.meow && ctx.meow(); say(VOICE.advCat()); C.mode = 'rub'; C.rub = g.t + 4; } }, 1300);
      later(() => { if (act && act.kind === 'cat') { C.mode = 'roll'; C.modeT = g.t + 5; say(VOICE.advCatRoll()); g.happyUntil = g.t + 1.6; for (let i = 0; i < 3; i++) later(() => pop('💗', C.x, Y + 0.6, C.z), i * 160); } }, 7200);
      later(() => { if (act && act.kind === 'cat') endAct(); }, 12500);
    };
    // 고양이에게서 2m 쯤 떨어진 곳까지만 간다
    if (d > 2.6 || d < 1.5) { const s = standNear(C.x + dx / d * 2.0, C.z + dz / d * 2.0); goTo(s.x, s.z, go); } else go();
  };
  const updateCritters = (dt, t, outMode) => {
    // 새
    flocks.forEach(F => {
      if (F.state === 'ground') {
        const dY = Math.hypot(g.x - F.x, g.z - F.z);
        if (g.mode === 'lobby' && (!act || act.kind !== 'birds') && (dY < 1.1 || (g.running && dY < 3.5) || (g.pet === 'dog' && dY < 2))) scareBirds(F, false);
      } else if (F.state === 'fly' && t > F.backT) {   // 다른 곳으로 내려앉기
        F.si = (F.si + 1 + Math.floor(Math.random() * (F.spots.length - 1))) % F.spots.length; const s = F.spots[F.si]; F.x = s.x; F.z = s.z; F.state = 'land';
        F.birds.forEach((B, i) => { const a = i * 2.1 + Math.random(), r = 0.3 + Math.random() * 0.7; B.lx = F.x + Math.cos(a) * r; B.lz = F.z + Math.sin(a) * r; B.x = B.lx - 6; B.z = B.lz - 4; B.y = 7; B.rot = Math.atan2(6, 4); });
      }
      let landed = 0;
      F.birds.forEach(B => {
        const m = B.mdl; B.ph += dt;
        let flap = 0;
        if (F.state === 'fly') { B.x += B.vx * dt; B.z += B.vz * dt; B.y += B.vy * dt; B.vy = Math.max(0.6, B.vy - dt * 0.5); flap = 1; }
        else if (F.state === 'land') { const dx = B.lx - B.x, dz = B.lz - B.z, d = Math.hypot(dx, dz); const st = Math.min(d, dt * 3.5); if (d > 0.01) { B.x += dx / d * st; B.z += dz / d * st; } B.y = Math.max(0, B.y - dt * 3.2); flap = B.y > 0.5 ? 0.6 : 1; if (d < 0.05 && B.y <= 0) landed++; }
        else {   // 땅: 몇 걸음 걷고 콕콕
          if (B.tx == null && Math.random() < dt * 0.4) { const a = Math.random() * 6.28, r = Math.random() * 0.9; B.tx = F.x + Math.cos(a) * r; B.tz = F.z + Math.sin(a) * r; }
          if (B.tx != null) { const dx = B.tx - B.x, dz = B.tz - B.z, d = Math.hypot(dx, dz); if (d < 0.03) B.tx = null; else { const st = Math.min(d, dt * (F.kind === 'magpie' ? 0.9 : 0.5)); B.x += dx / d * st; B.z += dz / d * st; B.rot += wrapA(Math.atan2(dx, dz) - B.rot) * Math.min(1, dt * 8); if (F.kind === 'magpie' && B.hop <= 0) B.hopV = 1.3; } }
          B.hopV -= 9 * dt; B.hop = Math.max(0, B.hop + B.hopV * dt); if (B.hop === 0) B.hopV = Math.max(0, B.hopV);
        }
        m.root.position.set(B.x, Y + B.y + B.hop, B.z); m.root.rotation.set(flap ? -0.25 : 0, B.rot, 0, 'YXZ');
        const fl = flap ? Math.sin(t * 26 + B.ph) * 1.0 * flap : 0;
        m.wings[0].rotation.z = flap ? 0.3 + fl : 0; m.wings[1].rotation.z = flap ? -0.3 - fl : 0;
        const peck = !flap && B.tx == null ? Math.max(0, Math.sin(t * 5 + B.ph * 3)) : 0; m.head.rotation.x = peck * 0.9;
        if (!flap && F.kind === 'pigeon' && B.tx != null) m.head.position.z = m.headZ + Math.sin(t * 14 + B.ph) * 0.015;
        m.root.visible = outMode && !(F.state === 'fly' && B.y > 14);
      });
      if (F.state === 'land' && landed === F.birds.length) { F.state = 'ground'; F.birds.forEach(B => { B.tx = null; }); }
    });
    // 고양이
    cats.forEach(C => {
      const m = C.mdl; let spd = 0;
      if (C.mode === 'gone') { if (t > C.goneT) { C.mode = 'loaf'; C.x = C.home.x; C.z = C.home.z; C.modeT = t + 5; } m.root.visible = false; return; }
      if (C.mode === 'run' && t > C.modeT) { C.mode = 'gone'; m.root.visible = false; return; }
      if (C.mode !== 'run' && g.pet === 'dog' && g.mode === 'lobby' && Math.hypot(g.x - C.x, g.z - C.z) < 2.5) catRun(C);
      if (C.mode === 'loaf' && t > C.modeT && !act) {   // 가끔 집 둘레를 어슬렁
        if (Math.random() < 0.5) { const a = Math.random() * 6.28, r = Math.random() * 2.2, p = nav.nearestFreePoint(C.home.x + Math.cos(a) * r, C.home.z + Math.sin(a) * r); if (p) { C.tx = p.x; C.tz = p.z; } }
        C.modeT = t + 6 + Math.random() * 8;
      }
      if (C.mode === 'watch') C.rot += wrapA(Math.atan2(g.x - C.x, g.z - C.z) - C.rot) * Math.min(1, dt * 3);
      if (C.tx != null && C.mode !== 'rub' && C.mode !== 'roll' && C.mode !== 'watch') {
        const dx = C.tx - C.x, dz = C.tz - C.z, d = Math.hypot(dx, dz);
        if (d < 0.04) C.tx = null; else { spd = C.mode === 'run' ? 4.5 : 0.7; const st = Math.min(d, dt * spd); C.x += dx / d * st; C.z += dz / d * st; C.rot += wrapA(Math.atan2(dx, dz) - C.rot) * Math.min(1, dt * 7); }
      }
      if (C.mode === 'rub' || C.mode === 'roll') { const want = Math.atan2(g.x - C.x, g.z - C.z) + (C.mode === 'rub' ? 0.6 : 0); C.rot += wrapA(want - C.rot) * Math.min(1, dt * 4); }
      const moving = C.tx != null && spd > 0; C.ph += moving ? dt * (C.mode === 'run' ? 18 : 7) : 0;
      const sw = moving ? Math.sin(C.ph) * 0.6 : 0;
      m.legs[0].rotation.x = m.legs[3].rotation.x = sw; m.legs[1].rotation.x = m.legs[2].rotation.x = -sw;
      const rollK = C.mode === 'roll' ? Math.min(1, (C.roll += dt * 2)) : (C.roll = Math.max(0, C.roll - dt * 3));
      const loaf = C.mode === 'loaf' && !moving ? 1 : 0;
      m.body.position.y = -loaf * 0.1 + (moving ? Math.abs(Math.sin(C.ph)) * 0.01 : 0);
      m.legs.forEach(l => { l.scale.y = loaf ? 0.25 : 1; });
      m.root.position.set(C.x, Y + rollK * 0.03, C.z); m.root.rotation.set(0, C.rot, rollK * 1.45 + (C.mode === 'roll' ? Math.sin(t * 3) * 0.12 : 0), 'YXZ');
      const rubbing = C.mode === 'rub' || t < C.rub;
      m.body.rotation.z = rubbing && C.mode !== 'roll' ? Math.sin(t * 4) * 0.12 : 0;
      m.head.rotation.set(rubbing ? -0.25 : 0, 0, rubbing ? Math.sin(t * 4) * 0.25 : 0);
      m.tail.rotation.z = Math.sin(t * (rubbing ? 5 : 1.6) + C.home.x) * (rubbing ? 0.5 : 0.25); m.tail.rotation.x = rubbing ? -0.4 : 0;
      m.root.visible = outMode;
    });
    // 비: 바닥 그림이 천천히 지워진다
    if (wx.kind === 'rain' && CK.ink && t > CK.washT) {
      CK.washT = t + 0.3; CK.wash(); CK.washK++;
      if (CK.washK > 28) { CK.wipe(); CK.washK = 0; if (g.mode === 'lobby' && g.outside && (CK.open || Math.hypot(g.x - CK.x, g.z - CK.z) < 25)) say(VOICE.advChalkRain()); }
    }
  };

  // 놀이기구 누르기
  tapObjs.push(...addTap(SL.objs, [SL.stand.x, SL.stand.z], [SL.x, SL.z], () => doSlide()));
  tapObjs.push(...addTap(SW.objs, [SW.stand.x, SW.stand.z], [SW.x - 0.7, SW.z], () => doSwing(), () => SW_DURING()));
  const SW_DURING = () => act && act.kind === 'swing' ? act.during() : doSwing();
  tapObjs.push(...addTap(SS.objs, [SS.stand.x, SS.stand.z], [SS.x, SS.z], () => doSeesaw(), () => act && act.kind === 'seesaw' ? act.during() : doSeesaw()));
  tapObjs.push(...addTap(SB.objs, [SB.stand.x, SB.stand.z], [SB.x, SB.z], () => doSand(), () => act && act.kind === 'sand' ? sandTap() : doSand()));
  tapObjs.push(...addTap(CK.objs, [CK.stand.x, CK.stand.z], [CK.x, CK.z], () => doChalk(), () => doChalk()));

  const said = {}; const once = (k, fn) => { if (!said[k]) { said[k] = true; fn(); } };

  // ═════════════ 매 프레임 ═════════════
  const center = new THREE.Vector3();
  const update = (dt, t, { outMode, wide, outside, camera }) => {
    updateCritters(dt, t, outMode);
    // 놀이터에 처음 들어가면
    if (outside && g.mode === 'lobby' && g.x > PG_RECT[0] && g.x < PG_RECT[2] && g.z > PG_RECT[1] && g.z < PG_RECT[3]) once('pg', () => { if (!act) say(VOICE.advPlayground()); });
    // 하늘 · 빛
    const night = nightAmount(new Date(), wx.isDay);
    const kind = wx.kind in DAY_SKY ? wx.kind : 'clear';
    if (outMode) {
      sky.set(DAY_SKY[kind]); tmpC.set('#f2a679'); sky.lerp(tmpC, Math.sin(Math.min(1, night) * Math.PI) * 0.4); tmpC.set('#14213d'); sky.lerp(tmpC, night * 0.85);
      W.scene.background.lerp(sky, Math.min(1, dt * 2));
      const [h, s] = LIGHT[kind];
      hemi.intensity += (lerp(h, 0.75, night) - hemi.intensity) * Math.min(1, dt * 2);
      sun.intensity += (lerp(s, 0.18, night) - sun.intensity) * Math.min(1, dt * 2);
      sun.color.set(night > 0.15 && night < 0.85 ? '#ffc9a0' : night >= 0.85 ? '#b4c6ff' : '#fff3dd');
      nightLamp.intensity = night * 2.2; nightLamp.position.set(g.x, Y + 3.2, g.z + 0.8);
      const fogFar = wide ? 0 : kind === 'fog' ? 70 : kind === 'rain' ? 260 : kind === 'snow' ? 200 : 0;
      if (fogFar) { if (!W.scene.fog) W.scene.fog = new THREE.Fog(W.scene.background.clone(), 10, fogFar); W.scene.fog.color.copy(W.scene.background); W.scene.fog.near = kind === 'fog' ? 6 : 30; W.scene.fog.far = fogFar; }
      else if (W.scene.fog) W.scene.fog = null;
    } else {
      W.scene.background.lerp(baseBg, Math.min(1, dt * 3)); hemi.intensity += (1.9 - hemi.intensity) * Math.min(1, dt * 3); sun.intensity += (1.5 - sun.intensity) * Math.min(1, dt * 3); sun.color.set('#fff3dd'); nightLamp.intensity = 0;
      if (W.scene.fog) W.scene.fog = null;
    }
    // 구름: 바람 따라 천천히
    if (outMode) clouds.forEach(c => { if (!c.visible) return; c.position.x += dt * (0.6 + wx.wind * 0.15); if (c.position.x - g.x > 160) c.position.x -= 320; if (c.position.x - g.x < -160) c.position.x += 320; if (c.position.z - g.z > 160) c.position.z -= 320; if (c.position.z - g.z < -160) c.position.z += 320; });
    // 비 · 눈: 카메라가 보는 곳 둘레
    camera.getWorldDirection(center); center.multiplyScalar(14).add(camera.position); center.y = Y;
    const showRain = outMode && kind === 'rain' && !wide, showSnow = outMode && kind === 'snow' && !wide;
    rain.visible = showRain; snow.visible = showSnow;
    if (showRain) {
      const wxs = 0.12 + wx.wind * 0.02;
      for (let i = 0; i < RN; i++) { const p = rainP[i]; p[1] -= dt * 16; if (p[1] < 0) { p[1] += 22; p[0] = (Math.random() - 0.5) * 44; p[2] = (Math.random() - 0.5) * 44; } const x = center.x + p[0], y = Y + p[1], z = center.z + p[2]; rainPos.set([x, y, z, x - wxs, y + 0.45, z], i * 6); }
      rainGeo.attributes.position.needsUpdate = true;
      if (t > (g.rainSndT || 0)) { g.rainSndT = t + 0.45; audio.playNoise(0.6, 0.025, 2400, 0.4); }
    }
    if (showSnow) {
      for (let i = 0; i < SN; i++) { const p = snowP[i]; p[1] -= dt * 1.1; if (p[1] < 0) { p[1] += 22; p[0] = (Math.random() - 0.5) * 44; p[2] = (Math.random() - 0.5) * 44; } snowPos.set([center.x + p[0] + Math.sin(t * 0.8 + p[3]) * 0.4, Y + p[1], center.z + p[2] + Math.cos(t * 0.6 + p[3]) * 0.3], i * 3); }
      snowGeo.attributes.position.needsUpdate = true;
    }
    // 우산 · 털모자 (밖에서만)
    const outWalk = outside && (g.mode === 'lobby');
    const umb = outWalk && kind === 'rain' && (!act || act.kind === 'greet' || act.kind === 'splash');   // 놀이기구 · 쪼그려 앉을 때는 접음
    yUmb.visible = umb && !g.scoot; pUmb.visible = umb;   // 킥보드 탈 때 유나는 두 손으로 핸들
    if (umb && !act) { const fr = g.pside > 0 ? 1 : 0; yUmb.position.x = fr ? 0.1 : -0.1; if (!g.pet || g.pet === 'none') yuna.arms[fr].rotation.set(-0.5, 0, fr ? 0.3 : -0.3); }   // 엄마·아빠 손을 안 잡은 손으로
    hat.visible = outWalk && wx.temp <= 5 && !g.scoot;   // 킥보드 탈 땐 헬멧
    // 눈 발자국
    if (wx.snowy && outWalk && g.moving && t > fpT) {
      fpT = t + (g.running ? 0.16 : 0.26); fpSide = -fpSide;
      const m = prints[fpI = (fpI + 1) % FP], sx = Math.cos(g.rot) * 0.06 * fpSide, sz = -Math.sin(g.rot) * 0.06 * fpSide;
      m.position.set(g.x + sx, Y + 0.02, g.z + sz); m.rotation.y = g.rot; m.visible = true; m.userData.t = t;
    }
    if (FP) prints.forEach(m => { if (m.visible && t - m.userData.t > 60) m.visible = false; });
    // 물보라
    drops.forEach(d => { if (!d.m.visible) return; d.t += dt; d.vy -= 9 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.material.opacity = Math.max(0, 1 - d.t / 0.8); if (d.m.position.y < Y || d.t > 0.8) d.m.visible = false; });
    // 그네 (안 탈 때는 천천히 멈춤)
    if (!act || act.kind !== 'swing') SW.seats.forEach(s => { s.v += (-9.8 / SW.len * Math.sin(s.th)) * dt; s.v *= 1 - dt * 0.6; s.th += s.v * dt; s.pv.rotation.x = s.th; });
    // 다람쥐
    squirrels.forEach(S => {
      const m = S.mdl, tr = S.tree;
      if (S.mode === 'idle' && t > S.modeT) { S.modeT = t + 2 + Math.random() * 4; const r = Math.random(); if (r < 0.25) { S.mode = 'climb'; S.modeT = t + 5 + Math.random() * 4; } else { const a = Math.random() * Math.PI * 2, rr = 0.45 + Math.random() * 0.5; S.tx = tr.x + Math.cos(a) * rr * tr.s; S.tz = tr.z + Math.sin(a) * rr * tr.s; S.hopV = 1.6; } }
      if (S.mode === 'climb') { S.y = Math.min(1.5 * tr.s, S.y + dt * 1.5); if (t > S.modeT) { S.mode = 'down'; } }
      else if (S.mode === 'down') { S.y = Math.max(0, S.y - dt * 1.5); if (S.y <= 0) { S.mode = 'idle'; S.modeT = t + 2; } }
      else if (S.mode !== 'eat' && S.y > 0) S.y = Math.max(0, S.y - dt * 1.5);
      if ((S.mode === 'happy' || S.mode === 'beg') && t > S.modeT) { S.mode = 'idle'; S.modeT = t + 2; }
      if (S.tx != null && S.mode === 'idle') { const dx = S.tx - S.x, dz = S.tz - S.z, d = Math.hypot(dx, dz); if (d > 0.03) { const st = Math.min(d, dt * 1.6); S.x += dx / d * st; S.z += dz / d * st; S.rot = Math.atan2(dx, dz); if (S.hop <= 0) S.hopV = 1.4; } }
      S.hopV -= 9 * dt; S.hop += S.hopV * dt; if (S.hop < 0) { S.hop = 0; S.hopV = 0; }
      const climbing = S.y > 0.02;
      if (climbing) { const a = Math.atan2(S.x - tr.x, S.z - tr.z); m.root.position.set(tr.x + Math.sin(a) * 0.2 * tr.s, Y + S.y, tr.z + Math.cos(a) * 0.2 * tr.s); m.root.rotation.set(-Math.PI / 2, a + Math.PI, 0, 'YXZ'); }
      else { m.root.position.set(S.x, Y + S.hop, S.z); m.root.rotation.set(0, S.rot, 0); }
      const eating = S.mode === 'eat';
      m.body.rotation.x = eating || S.mode === 'beg' ? -0.5 : 0;
      m.head.rotation.x = eating ? Math.sin(t * 22) * 0.12 : 0;
      m.hands.position.y = eating ? 0.125 : 0.105;
      m.tail.rotation.x = Math.sin(t * 3 + tr.x) * 0.15;
      m.root.visible = outMode;
    });
    // 이웃: 다니거나 서서 기다린다
    npcs.forEach(n => {
      const pm = n.person; let moving = false;
      if (n.greet && t - n.greet < 3.4) {   // 인사 받기: 유나를 보고 고개 숙였다가 손 흔들기
        const k = t - n.greet, face = Math.atan2(g.x - n.x, g.z - n.z); n.rot += wrapA(face - n.rot) * Math.min(1, dt * 8);
        const bow = k > 0.9 && k < 1.8 ? Math.sin((k - 0.9) / 0.9 * Math.PI) : 0;
        pm.root.rotation.set(bow * 0.35, n.rot, 0, 'YXZ');
        pm.arms[1].rotation.set(0, 0, k > 1.9 ? 2.6 + Math.sin(t * 10) * 0.35 : 0.08); pm.arms[0].rotation.set(0, 0, -0.08);
        if (pm.box) pm.arms[1].rotation.set(-1.2, 0, 0.1);
      } else {
        if (!n.fixed && t > n.waitUntil) {
          if (!n.path.length) { n.ri = (n.ri + 1) % n.route.length; const tg = n.route[n.ri]; n.path = nav.find(n.x, n.z, tg.x, tg.z); if (!n.path.length) n.path = [tg]; n.waitUntil = 0; }
          const q = n.path[0]; if (q) { const dx = q.x - n.x, dz = q.z - n.z, d = Math.hypot(dx, dz), st = n.speed * dt; if (d <= st) { n.x = q.x; n.z = q.z; n.path.shift(); if (!n.path.length) n.waitUntil = t + 3 + Math.random() * 4; } else { n.x += dx / d * st; n.z += dz / d * st; n.rot += wrapA(Math.atan2(dx, dz) - n.rot) * Math.min(1, dt * 6); moving = true; } }
        }
        if (n.fixed) { const d = Math.hypot(g.x - n.x, g.z - n.z); const want = d < 9 ? Math.atan2(g.x - n.x, g.z - n.z) : 0; n.rot += wrapA(want - n.rot) * Math.min(1, dt * 3); }
        pm.root.rotation.set(0, n.rot, 0);
        n.phase += moving ? dt * 7 * n.speed : 0;
        const sw = moving ? Math.sin(n.phase) : 0;
        pm.legs[0].rotation.x = sw * 0.45; pm.legs[1].rotation.x = -sw * 0.45;
        if (pm.box) { pm.arms[0].rotation.set(-1.2, 0, -0.1); pm.arms[1].rotation.set(-1.2, 0, 0.1); }
        else if (n.id === 'granny') { pm.arms[0].rotation.set(0.3, 0, -0.08); pm.arms[1].rotation.set(0.3, 0, 0.08); }
        else { pm.arms[0].rotation.set(-sw * 0.35, 0, -0.08); pm.arms[1].rotation.set(sw * 0.35, 0, 0.08); }
        // 유나가 지나가면 먼저 손 흔들어 주기 (한참에 한 번)
        const near = Math.hypot(g.x - n.x, g.z - n.z) < 3.2;
        if (near && t - (n.waveT || -99) > 40 && g.mode === 'lobby') { n.waveT = t; n.waveUntil = t + 2; }
        if (t < (n.waveUntil || 0) && !pm.box) pm.arms[1].rotation.set(0, 0, 2.6 + Math.sin(t * 10) * 0.35);
      }
      pm.root.position.set(n.x, Y + (moving ? Math.abs(Math.sin(n.phase)) * 0.02 : 0), n.z);
      pm.root.visible = outMode;
    });
  };

  // 유나 · 엄마(아빠) 자세 덮어쓰기 (AdventureGame 의 자세 계산 뒤에 부름)
  const pose = (t, dt) => {
    if (!act) return;
    if (g.mode !== 'lobby') { endAct(true); return; }
    const k = t - act.t0;
    g.focusUntil = t + 0.6;
    act.pose(k, dt);
    if (act && act.dur && k > act.dur) endAct();
  };
  const tapDuring = (tp) => { if (act && tp.during) { tp.during(); return true; } return false; };
  const stopAct = () => { if (act) endAct(true); };
  const dispose = () => { clearInterval(wxTimer); };
  return { closeChalk, chalk: CK, flocks, cats, meetCat, watchBirds, update, pose, tapDuring, stopAct, busy, dispose, weather: () => ({ ...wx }), seenFlowers: () => ({ ...seenFlowers }), playgroundRect: PG_RECT, smellFlower, greetNpc, feedSquirrel, buildSnowman, snowmen, squirrels, npcs, beds, doSlide, doSwing, doSeesaw, doSand, splash, puddles, SL, SW, SS, SB };
}

// ─────────────────────────────── 집 안 보물 바구니 ───────────────────────────────
// 거실(러그 오른쪽)에 바구니: 주머니에 모은 것을 몇 개씩 담아 보여 준다
export function buildTreasureBasket(W, x = 8.05, z = 5.42) {
  const root = new THREE.Group(); root.position.set(x, 0, z); W.floorG.add(root);
  const wicker = L('#c9955c'), wicker2 = L('#a87442');
  mk(root, new THREE.CylinderGeometry(0.26, 0.2, 0.2, 18, 1, true), new THREE.MeshLambertMaterial({ color: '#c9955c', side: THREE.DoubleSide }), 0, 0.1, 0);
  mk(root, new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18), wicker2, 0, 0.01, 0);
  for (let i = 0; i < 3; i++) mk(root, new THREE.TorusGeometry(0.21 + i * 0.022, 0.01, 4, 24), wicker2, 0, 0.04 + i * 0.065, 0, { r: [Math.PI / 2, 0, 0] });
  mk(root, new THREE.TorusGeometry(0.26, 0.018, 6, 24), wicker, 0, 0.2, 0, { r: [Math.PI / 2, 0, 0] });
  const handle = mk(root, new THREE.TorusGeometry(0.24, 0.016, 6, 20, Math.PI), wicker2, 0, 0.2, 0); handle.rotation.y = Math.PI / 2;
  const items = new THREE.Group(); root.add(items);
  W.solids.push([x - 0.28, z - 0.28, x + 0.28, z + 0.28]);
  const refresh = (pocket) => {
    while (items.children.length) { const o = items.children.pop(); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }
    const list = []; Object.keys(FIND_INFO).forEach(k => { for (let i = 0; i < Math.min(3, pocket[k] || 0); i++) list.push(k); });
    list.slice(0, 12).forEach((k, i) => { const f = makeFind(k); const a = i * 2.4, r = i < 5 ? 0.11 : 0.05; f.root.position.set(Math.cos(a) * r, 0.17 + (i >= 5 ? 0.035 : 0), Math.sin(a) * r); f.root.rotation.y = a; f.root.scale.multiplyScalar(0.75); items.add(f.root); });
    return list.length;
  };
  return { root, refresh, x, z };
}
