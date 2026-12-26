// 🧒🐶 친구 모형 (three.js): 아이 makeKid(유나와 같은 체형, 동물 친구는 머리만 다름) · 이름표 nameTag · 반려동물 makeRoomPet
//  - 원점 = 발바닥 가운데, 앞이 +z. 팔·다리·머리 묶음은 그대로 두고 그 안의 조각만 재질별로 합쳐 그리기 횟수를 줄인다(pack)
import * as THREE from 'three';
import { mergeStatic } from './advMerge.js';
import { makePet } from './AdventureExtras.js';
import { fur as furMat, boxUV } from './roomBase.js';
import { dressKid } from './peopleModel.js';

const L = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const mk = (parent, geo, mat, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.s) m.scale.set(...o.s); if (o.r) m.rotation.set(...o.r);
  m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; parent.add(m); return m;
};
const ball = (p, r, m, x, y, z, s, rot) => mk(p, new THREE.SphereGeometry(r, r > 0.04 ? 26 : 16, r > 0.04 ? 18 : 12), m, x, y, z, { s, r: rot });

// 동물 친구 머리: 귀·주둥이·코 (눈·볼은 아이와 같이 쓴다)
function animalHead(h, f, fur, F = L) {
  const muz = F(f.muzzle || f.skin), nose = f.nose === f.skin ? fur : L(f.nose), ear = F(f.earC || f.skin), pink = F('#f9b8c6');
  if (f.muzzle) ball(h, 0.075, muz, 0, -0.075, 0.15, [1.25, 0.85, 0.75]);
  if (f.id === 'pig') { mk(h, new THREE.CylinderGeometry(0.056, 0.06, 0.06, 18), nose, 0, -0.06, 0.19, { r: [Math.PI / 2, 0, 0] }); [-1, 1].forEach(k => ball(h, 0.011, L('#b5546d'), k * 0.02, -0.06, 0.221, [0.8, 1.3, 0.4])); }
  else if (f.id === 'elephant') [[-0.07, 0.19, 0.046], [-0.12, 0.225, 0.043], [-0.17, 0.24, 0.04], [-0.215, 0.255, 0.037], [-0.25, 0.285, 0.035]].forEach(([y, z, r]) => ball(h, r, fur, 0, y, z));
  else { ball(h, 0.024, nose, 0, -0.048, 0.208, [1.35, 0.85, 0.7]); mk(h, new THREE.TorusGeometry(0.02, 0.004, 6, 14, Math.PI), nose, 0, -0.082, 0.203, { r: [0.2, 0, Math.PI] }); }
  if (f.id === 'panda') [-1, 1].forEach(k => { ball(h, 0.05, ear, k * 0.076, 0, 0.158, [0.95, 1.2, 0.5], [0, 0, k * 0.5]); ball(h, 0.031, L('#ffffff'), k * 0.072, 0.002, 0.18, [1, 1.1, 0.4]); });
  if (f.ear === 'mane') { const m = F('#b9692a'); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; ball(h, 0.075, m, Math.cos(a) * 0.2, Math.sin(a) * 0.2 + 0.01, -0.03, [1, 1, 0.9]); } }
  [-1, 1].forEach(k => {
    if (f.ear === 'long') { ball(h, 0.055, ear, k * 0.085, 0.29, -0.02, [0.85, 2.7, 0.55], [0, 0, k * -0.14]); ball(h, 0.034, pink, k * 0.086, 0.29, 0.008, [0.8, 2.9, 0.4], [0, 0, k * -0.14]); }
    if (f.ear === 'round') { ball(h, 0.07, ear, k * 0.15, 0.15, -0.01, [1, 1, 0.6]); if (!f.earC) ball(h, 0.04, muz, k * 0.15, 0.15, 0.025, [1, 1, 0.4]); }
    if (f.ear === 'mane') ball(h, 0.055, ear, k * 0.14, 0.17, 0.04, [1, 1, 0.6]);
    if (f.ear === 'side') { ball(h, 0.075, ear, k * 0.215, 0, -0.01, [0.7, 1, 0.6]); ball(h, 0.048, muz, k * 0.22, 0, 0.02, [0.7, 1, 0.5]); ball(h, 0.095, muz, k * 0.066, 0.01, 0.105, [0.9, 1, 0.92]); }
    if (f.ear === 'big') { ball(h, 0.15, ear, k * 0.27, 0.01, -0.05, [0.95, 1.1, 0.25], [0, k * -0.35, 0]); ball(h, 0.105, pink, k * 0.272, 0.01, -0.025, [0.95, 1.1, 0.25], [0, k * -0.35, 0]); }
    if (f.ear === 'point') { mk(h, new THREE.ConeGeometry(0.075, 0.16, 16), ear, k * 0.115, 0.2, -0.01, { s: [1, 1, 0.55], r: [0, 0, k * -0.28] }); mk(h, new THREE.ConeGeometry(0.045, 0.105, 14), muz, k * 0.113, 0.19, 0.014, { s: [1, 1, 0.5], r: [0, 0, k * -0.28] }); }
    if (f.ear === 'flap') mk(h, new THREE.ConeGeometry(0.07, 0.13, 14), ear, k * 0.115, 0.175, 0.03, { s: [1, 1, 0.5], r: [0.7, 0, k * -0.3] });
  });
}

// 인형 머리 (동물 친구): 북슬북슬한 털 질감 + 반짝이는 눈. 여러 조각을 재질별로 합친다
function plushHead(f) {
  const h = new THREE.Group(), fur = furMat(f.skin), eye = new THREE.MeshStandardMaterial({ color: '#1d1410', roughness: 0.12 });
  mk(h, new THREE.SphereGeometry(0.2, 36, 26), fur, 0, 0, 0); animalHead(h, f, fur, furMat);
  [-1, 1].forEach(k => { ball(h, 0.026, eye, k * 0.074, 0.004, 0.184, [1, 1.12, 0.6]); ball(h, 0.008, L('#ffffff'), k * 0.074 + 0.008, 0.016, 0.2); ball(h, 0.034, L('#ff9fb0', { transparent: true, opacity: 0.4 }), k * 0.125, -0.055, 0.15, [1, 0.7, 0.35]); });
  boxUV(h); mergeStatic(h, { byColor: true }); return h;
}

// 아이 (유나와 같은 체형): 여자아이는 원피스 + 머리 모양, 남자아이는 티셔츠 + 바지 + 짧은 머리
export function makeKid(f) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = L(f.skin || '#ffe0c7'), limb = f.limb ? L(f.limb) : skin, hair = L(f.hair || '#3b2a20'), top = L(f.top), sock = L('#ffffff');
  const legs = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.07, 0.32, 0); body.add(p);
    mk(p, new THREE.CylinderGeometry(0.045, 0.04, 0.28, 10), f.boy ? L(f.bottom) : limb, 0, -0.14, 0);
    mk(p, new THREE.SphereGeometry(0.06, 12, 8), f.animal ? limb : f.boy ? L('#495057') : sock, 0, -0.29, 0.025, { s: [1, 0.6, 1.45] });
    return p;
  });
  if (f.boy) {
    mk(body, new THREE.CylinderGeometry(0.11, 0.13, 0.12, 14), L(f.bottom), 0, 0.33, 0);   // 반바지 허리
    mk(body, new THREE.CylinderGeometry(0.12, 0.14, 0.3, 14), top, 0, 0.5, 0);
    mk(body, new THREE.SphereGeometry(0.12, 12, 8), top, 0, 0.64, 0, { s: [1.1, 0.55, 1] });
  } else {
    mk(body, new THREE.CylinderGeometry(0.1, 0.2, 0.36, 16), top, 0, 0.47, 0);
    mk(body, new THREE.SphereGeometry(0.1, 12, 8), top, 0, 0.64, 0, { s: [1.15, 0.6, 1] });
  }
  const arms = [-1, 1].map(k => {
    const p = new THREE.Group(); p.position.set(k * 0.135, 0.62, 0); body.add(p);
    mk(p, new THREE.CylinderGeometry(0.036, 0.032, 0.14, 8), top, 0, -0.05, 0);
    mk(p, new THREE.CylinderGeometry(0.032, 0.03, 0.16, 8), limb, 0, -0.18, 0);
    mk(p, new THREE.SphereGeometry(0.04, 10, 8), limb, 0, -0.27, 0);
    p.rotation.z = k * 0.12; return p;
  });
  const head = new THREE.Group(); head.position.set(0, 0.87, 0); body.add(head);
  mk(head, new THREE.SphereGeometry(0.2, 22, 16), skin, 0, 0, 0);
  if (f.animal) animalHead(head, f, skin);
  else if (f.boy) {
    mk(head, new THREE.SphereGeometry(0.21, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, 0.03, -0.02);
    mk(head, new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.22), hair, 0, 0.06, 0.035, { r: [0.5, 0, 0] });
  } else {
    mk(head, new THREE.SphereGeometry(0.212, 22, 16), hair, 0, 0.035, -0.035);
    mk(head, new THREE.SphereGeometry(0.19, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), hair, 0, 0.03, 0.02, { r: [0.35, 0, 0] });
    const rib = L(f.ribbon || '#ff8787');
    if (f.style === 'pigtails') [-1, 1].forEach(k => { mk(head, new THREE.SphereGeometry(0.085, 12, 10), hair, k * 0.235, 0, -0.03, { s: [0.85, 1.25, 0.85] }); mk(head, new THREE.SphereGeometry(0.035, 8, 6), rib, k * 0.185, 0.085, -0.01); });
    else if (f.style === 'bob') { mk(head, new THREE.CylinderGeometry(0.2, 0.23, 0.2, 18, 1, true, 1.05, Math.PI * 2 - 2.1), hair, 0, -0.06, -0.02, { s: [1, 1, 0.95] }); mk(head, new THREE.BoxGeometry(0.12, 0.03, 0.03), rib, 0.08, 0.17, 0.1, { r: [0, 0.4, 0.3] }); }
    else if (f.style === 'long') { mk(head, new THREE.CylinderGeometry(0.19, 0.2, 0.42, 16), hair, 0, -0.17, -0.07, { s: [1, 1, 0.7] }); mk(head, new THREE.TorusGeometry(0.2, 0.018, 6, 20, Math.PI), rib, 0, 0.06, 0.02, { r: [-0.3, 0, 0] }); }
    else { mk(head, new THREE.SphereGeometry(0.08, 12, 10), hair, 0, 0.12, -0.2); mk(head, new THREE.CylinderGeometry(0.05, 0.03, 0.26, 10), hair, 0, -0.02, -0.26, { r: [0.35, 0, 0] }); mk(head, new THREE.SphereGeometry(0.035, 8, 6), rib, 0, 0.1, -0.25); [-1, 1].forEach(k => mk(head, new THREE.SphereGeometry(0.042, 10, 8), rib, 0.1 + k * 0.045, 0.2, 0.09, { s: [1.1, 0.75, 0.5], r: [0, 0.3, k * 0.4 - 0.4] })); mk(head, new THREE.SphereGeometry(0.02, 8, 6), rib, 0.1, 0.2, 0.105); }
  }
  [-1, 1].forEach(k => {
    mk(head, new THREE.SphereGeometry(0.026, 10, 8), L('#2b1d16'), k * 0.072, 0.0, 0.186, { s: [1, 1.15, 0.5] });
    mk(head, new THREE.SphereGeometry(0.008, 6, 6), L('#ffffff'), k * 0.072 + 0.008, 0.012, 0.199);
    mk(head, new THREE.SphereGeometry(0.035, 10, 8), L('#fb7185', { transparent: true, opacity: 0.5 }), k * 0.115, -0.06, 0.158, { s: [1, 0.7, 0.4] });
  });
  if (!f.animal) mk(head, new THREE.SphereGeometry(0.022, 10, 8), L('#e11d48'), 0, -0.085, 0.188, { s: [1.3, 0.7, 0.5] });
  return { root, body, legs, arms, head };
}

// 이름표 (머리 위 말풍선)
export function nameTag(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const c = cv.getContext('2d');
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.roundRect(8, 8, 240, 70, 34); c.fill();
  c.strokeStyle = color; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#343a40'; c.font = "bold 46px 'Paperlogy', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 128, 45);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false })); sp.scale.set(0.8, 0.3, 1); sp.renderOrder = 5; return sp;
}

// 팔·다리·머리는 따로 움직여야 하므로 묶음마다 따로 합친다
const pack = (body, parts) => { [...parts, body].forEach(p => { mergeStatic(p, { byColor: true }); p.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.keep = true; } }); }); };
export function makeGuest(f) {
  const k = makeKid(f); pack(k.body, [...k.legs, ...k.arms, k.head]);
  if (!f.animal) { const tag = nameTag(f.name, f.top); tag.position.set(0, 1.27, 0); k.root.add(tag); k.tag = tag; }
  const y = { ...k, legs: k.legs.map(p => ({ p })) }; y.ready = dressKid(y, f, { plush: plushHead }).catch(() => y); return y;   // 유나(makeYuna)와 같은 꼴
}

// 반려동물: { root, body, legs, head, tail }
export function makeRoomPet(id) {
  if (id === 'dog' || id === 'cat') { const p = makePet(id); pack(p.body, [...p.legs, p.head, p.tail]); p.root.scale.setScalar(1.35); return p; }
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(); root.add(body); body.add(head, tail);
  const dark = L('#2b1d16'), white = L('#ffffff'), blush = L('#ff9fb0'), legs = [];
  const leg = (x, y, z, m, r = 0.026) => { const p = new THREE.Group(); p.position.set(x, y, z); body.add(p); ball(p, r, m, 0, -y + r * 0.55, 0.01, [1, 0.6, 1.5]); if (y > 0.07) mk(p, new THREE.CylinderGeometry(r * 0.6, r * 0.6, y - 0.02, 8), m, 0, -y / 2, 0); legs.push(p); };
  const eyes = (x, y, z, r) => [-1, 1].forEach(k => { ball(head, r, dark, k * x, y, z, [1, 1.15, 0.6]); ball(head, r * 0.34, white, k * x + r * 0.3, y + r * 0.45, z + r * 0.5); ball(head, r * 1.25, blush, k * x * 1.55, y - r * 2, z - r * 0.8, [1, 0.6, 0.4]); });
  if (id === 'rabbit') {
    const fur = L('#f7ece3'), f2 = L('#ffffff'), pink = L('#f9b8c6');
    ball(body, 0.115, fur, 0, 0.13, -0.03, [0.95, 0.95, 1.2]); ball(body, 0.08, f2, 0, 0.12, 0.05, [0.95, 1, 0.9]);
    head.position.set(0, 0.25, 0.09); ball(head, 0.1, fur, 0, 0, 0, [1.05, 0.96, 1]); ball(head, 0.045, f2, 0, -0.03, 0.075, [1.25, 0.8, 0.7]); ball(head, 0.013, pink, 0, -0.012, 0.107, [1.3, 0.9, 0.6]); eyes(0.052, 0.012, 0.084, 0.017);
    [-1, 1].forEach(k => { ball(head, 0.034, fur, k * 0.042, 0.15, -0.02, [0.85, 2.8, 0.55], [-0.15, 0, k * -0.16]); ball(head, 0.021, pink, k * 0.043, 0.15, -0.002, [0.8, 3, 0.4], [-0.15, 0, k * -0.16]); });
    tail.position.set(0, 0.14, -0.17); ball(tail, 0.045, f2, 0, 0, 0); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(a * 0.06, 0.06, b > 0 ? 0.07 : -0.09, b > 0 ? f2 : fur, b > 0 ? 0.027 : 0.036));
  } else if (id === 'hamster') {
    const fur = L('#f0a858'), f2 = L('#fff6e8'), pink = L('#f9b8c6');
    ball(body, 0.105, fur, 0, 0.105, -0.02, [1.02, 0.92, 1.12]); ball(body, 0.085, f2, 0, 0.088, 0.03, [0.98, 0.88, 1]);
    head.position.set(0, 0.17, 0.075); ball(head, 0.088, fur, 0, 0, 0, [1.1, 0.95, 0.95]); [-1, 1].forEach(k => { ball(head, 0.046, f2, k * 0.042, -0.03, 0.052, [1, 0.85, 0.8]); ball(head, 0.032, fur, k * 0.065, 0.078, -0.01, [1, 1, 0.5]); ball(head, 0.02, pink, k * 0.065, 0.078, 0.007, [1, 1, 0.4]); });
    ball(head, 0.011, pink, 0, -0.008, 0.088); eyes(0.045, 0.016, 0.073, 0.016);
    tail.position.set(0, 0.09, -0.14); ball(tail, 0.018, pink, 0, 0, 0); [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => leg(a * 0.055, 0.045, b > 0 ? 0.07 : -0.07, pink, 0.022));
  } else {   // 병아리
    const y = L('#ffdb4d'), y2 = L('#ffc929'), or = L('#ff922b');
    ball(body, 0.1, y, 0, 0.14, -0.01, [1, 0.95, 1.1]); [-1, 1].forEach(k => ball(body, 0.055, y2, k * 0.09, 0.14, -0.01, [0.4, 0.8, 1.2], [0.25, 0, 0]));
    head.position.set(0, 0.255, 0.05); ball(head, 0.078, y, 0, 0, 0); mk(head, new THREE.ConeGeometry(0.022, 0.045, 10), or, 0, -0.008, 0.092, { r: [Math.PI / 2, 0, 0], s: [1.2, 1, 0.8] }); eyes(0.038, 0.018, 0.066, 0.014);
    [-0.25, 0, 0.25].forEach(a => ball(head, 0.012, y2, a * 0.05, 0.085, -0.005, [0.8, 2, 0.8], [0, 0, -a]));
    tail.position.set(0, 0.17, -0.11); ball(tail, 0.035, y2, 0, 0, 0, [0.8, 0.6, 1.2], [0.5, 0, 0]); [-1, 1].forEach(k => leg(k * 0.042, 0.075, 0, or, 0.024));
  }
  pack(body, [...legs, head, tail]); root.scale.setScalar(1.3); return { root, body, legs, head, tail, kind: id };
}
