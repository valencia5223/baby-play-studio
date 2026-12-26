// 🏠 유나의 방 3D 모형: 스캔 가구(GLB) 불러오기 · 직접 만든 가구 · 집(벽·창·바닥)
//  - 원점 = 바닥 가운데, 앞이 +z. 벽 장식은 원점 = 벽에 닿는 뒤쪽 가운데
//  - 아이패드 프로 1세대 기준: 재질은 MeshStandardMaterial 까지만, 텍스처 512px 안팎, 비싼 효과(투과·클리어코트) 없음
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeStatic } from './advMerge.js';
import { ITEM_BY_ID, SKIN_BY_ID } from './roomData.js';
import { loadTex, canvasTex, std, fabric, paint, woodMat, put, rbox, cyl, realReady, boxUV } from './roomBase.js';
import { KIDS } from './kidsFurniture.js';

// ── 모형 불러오기 ──
const protos = new Map();
const gltf = new GLTFLoader();
function tidyMaterial(m) {   // 비싼 재질은 가벼운 것으로
  if (/glass/i.test(m.name)) return new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false });
  if (!m.isMeshPhysicalMaterial) return m;
  const s = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(s, m);
  if (m.transmission > 0) { s.transparent = true; s.opacity = 0.12; s.roughness = 0.05; s.depthWrite = false; }
  return s;
}
// 가구 하나의 원본을 만든다 → { obj, size(가로·높이·깊이) }. 같은 가구를 여러 개 놓아도 모양·재질은 함께 쓴다
export function loadItem(id) {
  if (protos.has(id)) return protos.get(id);
  const it = ITEM_BY_ID[id];
  const job = (async () => {
    await realReady(); let obj;
    if (!it.model) { obj = KIDS[it.make || id](); const ud = obj.userData; boxUV(obj); mergeStatic(obj); obj.userData = ud; }
    else {
      const g = await gltf.loadAsync(`/room/models/${it.model}.glb`); obj = g.scene;
      obj.traverse(o => { if (!o.isMesh) return; o.material = tidyMaterial(o.material); const see = o.material.transparent; o.castShadow = !see; o.receiveShadow = !see; ['map', 'normalMap'].forEach(k => { if (o.material[k]) o.material[k].anisotropy = 4; }); });
    }
    const inner = new THREE.Group(); inner.add(obj); if (it.scale) obj.scale.multiplyScalar(it.scale); if (it.turn) obj.rotation.y = it.turn;
    inner.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(inner), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    // 바닥 가운데(벽 장식은 뒤쪽 가운데)를 원점으로
    obj.position.x -= c.x; obj.position.y -= it.kind === 'wall' ? c.y : bb.min.y; obj.position.z -= it.kind === 'wall' ? bb.min.z : c.z;
    return { obj: inner, w: size.x, h: size.y, d: size.z, ud: obj.userData };
  })();
  job.catch(() => protos.delete(id)); protos.set(id, job); return job;
}
// 화면에 놓을 복사본. 켜고 끄는 것(TV 화면·전등갓)은 재질을 따로 가진다
export async function spawnItem(id) {
  const p = await loadItem(id), obj = p.obj.clone(true), out = { obj, w: p.w, h: p.h, d: p.d, glow: null, screen: null, door: null, spin: null, lightY: p.ud.lightY || 0 };
  obj.traverse(o => {
    if (o.name === 'door' || o.name === 'spin') out[o.name] = o;
    if (o.userData.glow) o.material = out.glow = out.glow || o.material.clone();
    if (o.userData.screen) { o.material = o.material.clone(); out.screen = o; }
  });
  return out;
}

// ── 바닥에 닿는 부분의 부드러운 그늘 ──
let blobT = null;
const blobTex = () => blobT || (blobT = canvasTex(128, 128, (c, w) => {
  const im = c.createImageData(w, w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = Math.max(0, Math.abs(x - w / 2) - w * 0.28), dy = Math.max(0, Math.abs(y - w / 2) - w * 0.28), a = Math.max(0, 1 - Math.hypot(dx, dy) / (w * 0.21)); im.data[(y * w + x) * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  c.putImageData(im, 0, 0);
}, { repeat: false }));
let blobMat = null;
export function makeBlob(w, d, opacity = 0.5) {
  blobMat = blobMat || new Map(); if (!blobMat.has(opacity)) blobMat.set(opacity, new THREE.MeshBasicMaterial({ map: blobTex(), color: '#2a1a10', transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.42 + 0.06, d * 1.42 + 0.06), blobMat.get(opacity)); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = 1; return m;
}

// ── 벽지·바닥 재질 ──
// 그림 벽지·놀이 매트: 한 칸 무늬를 그려 이어 붙인다
const starAt = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * 0.55 : r; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); };
const heartAt = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.4); c.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.7, y - r * 0.1, x, y + r); c.fill(); };
const ART = {
  dot: (c, w) => { c.fillStyle = '#fdeaec'; c.fillRect(0, 0, w, w); [['#f9b9c6', 64, 64], ['#ffffff', 192, 64], ['#ffffff', 64, 192], ['#ffd98a', 192, 192]].forEach(([k, x, y]) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); }); },
  stripe: (c, w) => { ['#fff6e2', '#ffe9b8', '#fff6e2', '#d6efe4'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * w / 4, 0, w / 4, w); }); },
  cloud: (c, w) => { c.fillStyle = '#cfe6f7'; c.fillRect(0, 0, w, w); c.fillStyle = '#ffffff'; [[70, 80, 1], [190, 200, 0.8]].forEach(([x, y, s]) => [[-26, 4, 17], [0, -8, 24], [26, 4, 17], [0, 8, 17]].forEach(([a, b, r]) => { c.beginPath(); c.arc(x + a * s, y + b * s, r * s, 0, 7); c.fill(); })); },
  star: (c, w) => { c.fillStyle = '#ddd6f4'; c.fillRect(0, 0, w, w); [['#fff6cf', 60, 66, 17], ['#ffffff', 190, 40, 9], ['#ffffff', 128, 134, 10], ['#fff6cf', 196, 194, 17], ['#ffffff', 52, 200, 9]].forEach(([k, x, y, r]) => { c.fillStyle = k; starAt(c, x, y, r); }); },
  heart: (c, w) => { c.fillStyle = '#fff3f0'; c.fillRect(0, 0, w, w); [['#f7a8b8', 64, 60, 17], ['#ffd3a8', 192, 60, 11], ['#ffd3a8', 64, 188, 11], ['#f7a8b8', 192, 188, 17]].forEach(([k, x, y, r]) => { c.fillStyle = k; heartAt(c, x, y, r); }); },
  flower: (c, w) => { c.fillStyle = '#eef6e6'; c.fillRect(0, 0, w, w); [['#f79db4', 62, 60, 13], ['#ffffff', 190, 78, 11], ['#b9a5ec', 66, 192, 11], ['#ffc46b', 194, 200, 13]].forEach(([k, x, y, r]) => { c.strokeStyle = '#9cc58a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 7, y + 20, x, y + 40); c.stroke(); c.fillStyle = '#9cc58a'; c.beginPath(); c.ellipse(x + 11, y + 27, 9, 4.5, -0.6, 0, 7); c.fill(); c.fillStyle = k; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, 0, 7); c.fill(); } c.fillStyle = k === '#ffc46b' ? '#ffffff' : '#ffd95e'; c.beginPath(); c.arc(x, y, r * 0.6, 0, 7); c.fill(); }); },
  rainbow: (c, w) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, w); [[72, 92, 1], [198, 216, 0.82]].forEach(([x, y, q]) => { ['#f79aa6', '#ffc58a', '#ffe38f', '#a9ddb8', '#a4cdf2'].forEach((k, i) => { c.strokeStyle = k; c.lineWidth = 8.4 * q; c.beginPath(); c.arc(x, y, (50 - i * 8) * q, Math.PI, 0); c.stroke(); }); c.fillStyle = '#dcebf7'; [-1, 1].forEach(e => [[-9, 0, 9], [2, -5, 12], [12, 1, 8]].forEach(([a, b, r]) => { c.beginPath(); c.arc(x + (e * 36 + a) * q, y + (4 + b) * q, r * q, 0, 7); c.fill(); })); }); c.fillStyle = '#ffd98a'; starAt(c, 196, 72, 11); starAt(c, 66, 204, 11); },
  balloon: (c, w) => { c.fillStyle = '#e4f1fb'; c.fillRect(0, 0, w, w); [['#f58ea0', 60, 58], ['#ffcf66', 186, 84], ['#8fd0b4', 82, 184], ['#a99bee', 208, 206]].forEach(([k, x, y]) => { c.strokeStyle = '#b9c7d6'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y + 24); c.bezierCurveTo(x + 9, y + 34, x - 9, y + 42, x, y + 54); c.stroke(); c.fillStyle = k; c.beginPath(); c.ellipse(x, y, 20, 24, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 5, y + 29); c.lineTo(x + 5, y + 29); c.lineTo(x, y + 21); c.fill(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(x - 7, y - 9, 4, 7, 0.5, 0, 7); c.fill(); }); },
  forest: (c, w) => { c.fillStyle = '#edf5ea'; c.fillRect(0, 0, w, w); [[56, 118, '#a5cfa0', 1], [134, 112, '#c2dfb4', 0.8], [206, 120, '#8fc3a4', 1.05], [20, 246, '#c2dfb4', 0.8], [96, 246, '#8fc3a4', 1.05], [174, 246, '#a5cfa0', 1]].forEach(([x, y, k, q]) => { c.fillStyle = '#c9a17c'; c.fillRect(x - 5 * q, y - 24 * q, 10 * q, 24 * q); c.fillStyle = k; [[34, -20, 40], [28, -44, 34], [20, -64, 28]].forEach(([a, b, h]) => { c.beginPath(); c.moveTo(x - a * q, y + b * q); c.quadraticCurveTo(x, y + (b + 8) * q, x + a * q, y + b * q); c.lineTo(x, y + (b - h) * q); c.fill(); }); }); c.fillStyle = '#f4a26c'; [[134, 208], [18, 88]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 9, 6, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 9, y - 6, 5, 0, 7); c.fill(); }); },
  sea: (c, w) => { c.fillStyle = '#d5eef5'; c.fillRect(0, 0, w, w); [['#ffae7a', 62, 60, 1], ['#ffd766', 190, 92, -1], ['#f79db4', 76, 176, -1], ['#8fb8ee', 196, 210, 1]].forEach(([k, x, y, e]) => { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, 24, 16, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - e * 18, y); c.lineTo(x - e * 38, y - 14); c.quadraticCurveTo(x - e * 31, y, x - e * 38, y + 14); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x + e * 11, y - 4, 5.5, 0, 7); c.fill(); c.fillStyle = '#33415c'; c.beginPath(); c.arc(x + e * 12, y - 4, 2.8, 0, 7); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3; [[118, 34, 7], [132, 18, 4], [128, 142, 8], [142, 122, 4], [22, 122, 6], [238, 150, 6]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }); },
  gingham: (c, w) => { c.fillStyle = '#fffdf8'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(247,158,176,0.42)'; [0, w / 2].forEach(q => { c.fillRect(q, 0, w / 4, w); c.fillRect(0, q, w, w / 4); }); },
  grass: (c, w) => { c.fillStyle = '#a8d68d'; c.fillRect(0, 0, w, w); for (let i = 0; i < 420; i++) { const x = (i * 97.3) % w, y = (i * 57.7 + i * i * 0.31) % w; c.strokeStyle = ['#8fc576', '#bfe3a4', '#98cd80'][i % 3]; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ((i * 13) % 7) - 3, y - 8); c.stroke(); } [['#ffffff', 58, 70], ['#ffffff', 196, 186], ['#ffe07a', 178, 52], ['#ffc2d2', 74, 204]].forEach(([k, x, y]) => { c.fillStyle = k; for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.6, 0, 7); c.fill(); } c.fillStyle = '#ffc93c'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); }); },
  checker: (c, w) => { [['#fdf6ec', 0], ['#dcbfa3', 1], ['#dcbfa3', 2], ['#fdf6ec', 3]].forEach(([k, i]) => { c.fillStyle = k; c.fillRect((i % 2) * w / 2, (i >> 1) * w / 2, w / 2, w / 2); }); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; [0, w / 2].forEach(q => { c.strokeRect(q, -9, w / 2, w + 18); c.strokeRect(-9, q, w + 18, w / 2); }); },
  hearts: (c, w) => { [['#ffd5dd', '#ffffff'], ['#fff1d0', '#ffc06b'], ['#e2dcfa', '#ffffff'], ['#d3eee2', '#7cc9a6']].forEach(([k, q], i) => { const x = (i % 2) * w / 2, y = (i >> 1) * w / 2; c.fillStyle = k; c.fillRect(x, y, w / 2, w / 2); c.fillStyle = q; heartAt(c, x + w / 4, y + w / 4, 26); }); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; [0, w / 2].forEach(q => { c.strokeRect(q, -9, w / 2, w + 18); c.strokeRect(-9, q, w + 18, w / 2); }); },
  road: (c, w) => { c.fillStyle = '#b4dfa4'; c.fillRect(0, 0, w, w); c.fillStyle = '#8b95a5'; c.fillRect(w / 2 - 25, 0, 50, w); c.fillRect(0, w / 2 - 25, w, 50); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.setLineDash([12, 9.33]); c.beginPath(); [[w / 2, 4, w / 2, w / 2 - 27], [w / 2, w / 2 + 31, w / 2, w], [4, w / 2, w / 2 - 27, w / 2], [w / 2 + 31, w / 2, w, w / 2]].forEach(([a, b, d, e]) => { c.moveTo(a, b); c.lineTo(d, e); }); c.stroke(); c.setLineDash([]); [['#f79aa6', 48, 46], ['#ffd36e', 208, 210]].forEach(([k, x, y]) => { c.fillStyle = '#fffaf0'; c.fillRect(x - 17, y - 8, 34, 26); c.fillStyle = k; c.beginPath(); c.moveTo(x - 24, y - 7); c.lineTo(x, y - 27); c.lineTo(x + 24, y - 7); c.fill(); c.fillRect(x - 5, y + 4, 10, 14); }); c.fillStyle = '#7fc07c'; [[206, 34], [222, 56], [36, 206], [58, 222]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); }); },
  mat: (c, w) => { ['#f9c3cd', '#ffe29a', '#b5e2d2', '#b4d8f4'].forEach((k, i) => { c.fillStyle = k; c.fillRect((i % 2) * w / 2, (i >> 1) * w / 2, w / 2, w / 2); }); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 3; [0, w / 2].forEach(q => { c.strokeRect(q, -9, w / 2, w + 18); c.strokeRect(-9, q, w + 18, w / 2); }); },
  tile: (c, w) => { c.fillStyle = '#f6fbfd'; c.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) { c.fillStyle = ['#cfe9f3', '#dff1f7', '#c4e6e4', '#e3f3f4'][(i * 7 + (i >> 2)) % 4]; c.beginPath(); c.roundRect((i % 4) * 64 + 3, (i >> 2) * 64 + 3, 58, 58, 8); c.fill(); } }
};
const artTex = new Map(), artOf = (id) => { if (!artTex.has(id)) artTex.set(id, canvasTex(256, 256, ART[id])); return artTex.get(id); };
export const skinPic = (s) => (s.art ? artOf(s.art).image.toDataURL() : `/room/tex/${s.tex}_diff.jpg`);   // 가구점에 보이는 벽지·바닥 견본
async function skinMat(id, w, h) {
  const s = SKIN_BY_ID[id], m = std(s.color || '#ffffff', s.part === 'wall' ? 0.92 : 0.5);
  if (s.bright) m.color.multiplyScalar(s.bright);
  const file = s.tex || 'beige_wall_001', size = s.size || 1.5;
  const [diff, nor, rough] = await Promise.all([s.art ? artOf(s.art) : s.tex ? loadTex(`${file}_diff.jpg`, { srgb: true }) : null, loadTex(`${file}_nor.jpg`), s.tex && s.part === 'floor' ? loadTex(`${file}_rough.jpg`) : null]);
  const rep = (t) => { if (!t) return null; const c = t.clone(); c.repeat.set(w / size, h / size); c.needsUpdate = true; return c; };
  m.map = rep(diff); m.normalMap = rep(nor); m.roughnessMap = rep(rough); if (m.roughnessMap) m.roughness = s.id === 'marble' ? 0.55 : 0.85; if (m.normalMap) m.normalScale.set(0.7, 0.7);
  return m;
}
const freeSkin = (m) => { ['map', 'normalMap', 'roughnessMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); };

// ── 집 ──
// 심즈처럼 네 벽(b 뒤 · l 왼쪽 · f 앞 · r 오른쪽)과 문 달린 방이 있고 천장만 없는 집. 카메라 쪽 바깥벽은 비치는 벽으로 바뀌고(setView), 방 벽은 늘 반투명이다
// 창으로 햇빛이 들어오고, 보이지 않는 천장이 빛을 막아 바닥에 창 모양 볕이 생긴다. 그림자는 보이지 않는 벽(shade)이 따로 던진다
export async function buildHome(home) {
  await realReady();
  const { w, d, h } = home, root = new THREE.Group(), T = 0.14, solids = [], keeps = [], blocks = { b: [], l: [], f: [], r: [] }, sides = {}, doors = [];
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const ghost = (m) => { m.userData.ghost = true; m.renderOrder = 2; return m; }, veil = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }), edge = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false }), rimM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  const white = std('#f8f6f1', 0.5), cap = std('#d9d4cb', 0.9), frame = home.lattice ? std('#7a4a2b', 0.6) : std('#fbf9f5', 0.45);
  const parts = { wall: [], floor: null };

  // 바닥 판
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std('#c9a77f')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor); parts.floor = floor;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w + T * 2, 0.16, d + T * 2), cap); slab.position.set(0, -0.082, 0); slab.receiveShadow = true; root.add(slab);

  // 벽: 창·문 자리를 비운 모양을 두께 있게
  const wall = (side, len) => {
    const holes = home.win.filter(q => q[0] === side).map(([, c, ww, y, hh]) => ({ x0: c - ww / 2, x1: c + ww / 2, y0: y, y1: Math.min(h - 0.12, y + hh), win: true }));
    holes.forEach(q => blocks[side].push([q.x0 - 0.08, q.x1 + 0.08, q.y0 - 0.08, q.y1 + 0.08]));
    if (side === 'l' && home.door) blocks.l.push([home.d / 2 - 0.1 - 0.95 - 0.08, home.d / 2, 0, 2.15]);
    // u = 벽을 정면에서 볼 때 왼→오. 왼쪽 벽은 안에서 보면 z 가 커질수록 왼쪽이라 부호를 뒤집는다
    const U = (q) => side === 'l' ? [-q.x1, -q.x0] : [q.x0, q.x1];
    const sh = new THREE.Shape([[-len / 2, 0], [len / 2, 0], [len / 2, h], [-len / 2, h]].map(p => new THREE.Vector2(...p)));
    holes.forEach(q => { const [a, b] = U(q); sh.holes.push(new THREE.Path([[a, q.y0], [a, q.y1], [b, q.y1], [b, q.y0]].map(p => new THREE.Vector2(...p)))); });
    const geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); const uv = geo.attributes.uv, ps = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + len / 2) / len, ps.getY(i) / h);
    const m = new THREE.Mesh(geo, [std('#eee8dd', 0.9), cap]); m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); m.position.z = -T;
    // 늘 그 자리에 있는 것: 그림자만 던지는 벽 · 낮은 턱 · 비치는 벽 (카메라 쪽일 때 g 대신 보임)
    const G = new THREE.Group(), cast = new THREE.Mesh(geo, shade), thin = ghost(new THREE.Mesh(geo, veil)), rim = ghost(new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, T * 0.6), edge)), curb = new THREE.Mesh(new THREE.BoxGeometry(len + T * 2, 0.07, T), white);
    cast.position.z = thin.position.z = -T; cast.castShadow = side === 'b' || side === 'l'; cast.renderOrder = -3; rim.position.set(0, h, -T / 2); curb.position.set(0, 0.035, -T / 2 - 0.002); thin.visible = rim.visible = false; G.add(cast, thin, rim, curb); root.add(G);
    [g, G].forEach(q => { if (side === 'b') q.position.z = -d / 2; else if (side === 'l') { q.position.x = -w / 2; q.rotation.y = Math.PI / 2; } else if (side === 'f') { q.position.z = d / 2; q.rotation.y = Math.PI; } else { q.position.x = w / 2; q.rotation.y = -Math.PI / 2; } });
    sides[side] = { g, thin, rim, out: side === 'b' ? [0, -1] : side === 'l' ? [-1, 0] : side === 'f' ? [0, 1] : [1, 0], see: true };
    parts.wall.push({ m, len, dim: side === 'f' || side === 'r' });
    // 창틀·유리
    holes.forEach(q => {
      const [a, b] = U(q), cw = b - a, ch = q.y1 - q.y0, n = Math.max(1, Math.round(cw / (home.glass ? 1.35 : 1.0))), f = 0.045;
      const bar = (x, y, bw, bh, z = -0.05, bd = 0.09) => put(g, new THREE.BoxGeometry(bw, bh, bd), frame, x, y, z);
      bar((a + b) / 2, q.y0 + f / 2, cw, f); bar((a + b) / 2, q.y1 - f / 2, cw, f); bar(a + f / 2, (q.y0 + q.y1) / 2, f, ch - f * 2); bar(b - f / 2, (q.y0 + q.y1) / 2, f, ch - f * 2);
      for (let i = 1; i < n; i++) bar(a + cw * i / n, (q.y0 + q.y1) / 2, f, ch - f * 2);
      if (q.y0 > 0.4) put(g, rbox(cw + 0.12, 0.035, 0.17, 0.01), white, (a + b) / 2, q.y0 - 0.012, 0.03);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), std('#dfeef5', 0.05, { transparent: true, opacity: 0.1, depthWrite: false })); glass.position.set((a + b) / 2, (q.y0 + q.y1) / 2, -0.06); g.add(glass);
      if (home.lattice) {   // 한옥 창살
        const wd = std('#8a5a36', 0.6), nx = Math.round(cw / 0.17), ny = Math.round(ch / 0.21); for (let i = 1; i < nx; i++) put(g, new THREE.BoxGeometry(0.014, ch, 0.02), wd, a + cw * i / nx, (q.y0 + q.y1) / 2, -0.03); for (let i = 1; i < ny; i++) put(g, new THREE.BoxGeometry(cw, 0.014, 0.02), wd, (a + b) / 2, q.y0 + ch * i / ny, -0.028);
      } else if (!home.glass) {   // 커튼
        const cloth = fabric({ studio: '#ffe08f', villa: '#f9bfca', apt: '#fff3da', house: '#b9e2d3' }[home.id] || home.curtain, { side: THREE.DoubleSide }), top = Math.min(h - 0.06, q.y1 + 0.13), bot = q.y0 > 0.4 ? q.y0 - 0.12 : 0.03;
        put(g, cyl(0.012, 0.012, cw + 0.5, 10), std('#8a7256', 0.4, { metalness: 0.5 }), (a + b) / 2, top, 0.085, [0, 0, Math.PI / 2]);
        [-1, 1].forEach(k => { const cwid = Math.min(0.36, cw * 0.2), q2 = new THREE.PlaneGeometry(cwid, top - bot, 36, 6), p = q2.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getX(i) / cwid; p.setZ(i, Math.sin(v * Math.PI * 9) * 0.026 * (1.15 - p.getY(i) / (top - bot) * 0.5)); } q2.computeVertexNormals(); put(g, q2, cloth, k < 0 ? a - 0.06 + cwid * 0.2 : b + 0.06 - cwid * 0.2, (top + bot) / 2, 0.085); });
        blocks[side].push([q.x0 - 0.22, q.x1 + 0.22, bot, top + 0.04]);
      }
    });
    if (home.lattice) { const wd = std('#7a4a2b', 0.65), n = Math.round(len / 2.6); put(g, rbox(len, 0.17, 0.1, 0.02), wd, 0, h - 0.09, 0.05); for (let i = 0; i <= n; i++) { const x = -len / 2 + 0.07 + (len - 0.14) * i / n; if (!holes.some(q => { const [a, b] = U(q); return x > a - 0.09 && x < b + 0.09; }) && !(side === 'l' && x < -(d / 2 - 1.15) && x > -(d / 2 - 0.1))) put(g, rbox(0.13, h, 0.07, 0.02), wd, x, h / 2, 0.035); } }   // 한옥 들보와 기둥
    // 걸레받이 (바닥까지 내려오는 창과 문 앞은 비움)
    const gaps = holes.filter(q => q.y0 < 0.15).map(U); if (side === 'l' && home.door) gaps.push([-(d / 2 - 0.1), -(d / 2 - 0.1 - 0.95)]);
    let x = -len / 2; [...gaps.sort((p, q) => p[0] - q[0]), [len / 2, len / 2]].forEach(([p, q]) => { if (p - x > 0.05) put(g, new THREE.BoxGeometry(p - x, 0.09, 0.016), white, (x + p) / 2, 0.045, 0.008); x = Math.max(x, q); });
    root.add(g); return g;
  };
  const back = wall('b', w), left = wall('l', d); const front = wall('f', w), right = wall('r', d);

  // 현관문 (왼쪽 벽 앞쪽 끝)
  {
    const u = -(d / 2 - 0.1 - 0.475), dm = std({ studio: '#9ed6c6', villa: '#9cc9ec', apt: '#f8b3c1', house: '#8fcbb9', pent: '#c5b5ee' }[home.id] || home.front, 0.5), gold = std('#c9a45c', 0.3, { metalness: 0.9 });
    put(left, rbox(0.95, 2.1, 0.05, 0.01), white, u, 1.05, 0.0); put(left, rbox(0.84, 2.03, 0.05, 0.01), dm, u, 1.015, 0.014);
    [1.5, 0.62].forEach((y, i) => { put(left, rbox(0.6, i ? 0.72 : 0.78, 0.012, 0.005), dm, u, y, 0.042); });
    put(left, new THREE.SphereGeometry(0.03, 16, 12), gold, u + 0.33, 1.0, 0.085); put(left, cyl(0.012, 0.012, 0.05, 10), gold, u + 0.33, 1.0, 0.055, [Math.PI / 2, 0, 0]);
    const mat = new THREE.Mesh(rbox(0.5, 0.012, 0.74, 0.005), fabric('#f3c07e')); mat.position.set(-w / 2 + 0.36, 0.006, -u); mat.receiveShadow = true; root.add(mat);
  }
  // 원룸 부엌 (뒤쪽 벽 오른쪽)
  if (home.kitchen) {
    const K = home.kitchen, g = new THREE.Group(), body = paint('#bfe3d8', 0.45), top = woodMat('#f6dcb6'), steel = std('#b9bec4', 0.25, { metalness: 0.9 }), dark = std('#1d1f23', 0.2);
    g.position.set(w / 2 - (home.wc || 0) - K / 2 - 0.02 - (home.wc ? 0.06 : 0), 0, -d / 2); root.add(g);
    const n = Math.round(K / 0.42);
    put(g, new THREE.BoxGeometry(K, 0.76, 0.54), body, 0, 0.46, 0.28); put(g, new THREE.BoxGeometry(K, 0.08, 0.48), dark, 0, 0.04, 0.25); put(g, rbox(K + 0.02, 0.035, 0.59, 0.008), top, 0, 0.86, 0.295);
    put(g, new THREE.BoxGeometry(K, 0.62, 0.32), body, 0, 1.82, 0.165); put(g, new THREE.BoxGeometry(K, 0.62, 0.012), std('#dfe3df', 0.25), 0, 1.2, 0.007);
    for (let i = 0; i < n; i++) { const x = -K / 2 + K / n * (i + 0.5); put(g, rbox(K / n - 0.012, 0.73, 0.018, 0.006), body, x, 0.46, 0.555); put(g, rbox(K / n - 0.012, 0.6, 0.018, 0.006), body, x, 1.82, 0.332); put(g, cyl(0.006, 0.006, 0.13, 8), steel, x + (i % 2 ? -1 : 1) * (K / n / 2 - 0.05), 0.72, 0.578); put(g, cyl(0.006, 0.006, 0.13, 8), steel, x + (i % 2 ? -1 : 1) * (K / n / 2 - 0.05), 1.62, 0.352); }
    put(g, rbox(0.5, 0.012, 0.38, 0.005), steel, -K / 2 + 0.36, 0.879, 0.3); put(g, rbox(0.42, 0.01, 0.3, 0.004), std('#8f959b', 0.35, { metalness: 0.8 }), -K / 2 + 0.36, 0.883, 0.3);
    put(g, cyl(0.013, 0.013, 0.24, 12), steel, -K / 2 + 0.36, 0.99, 0.09); put(g, new THREE.TorusGeometry(0.06, 0.012, 10, 20, Math.PI), steel, -K / 2 + 0.36, 1.11, 0.15, [0, Math.PI / 2, 0]);
    put(g, rbox(0.5, 0.012, 0.4, 0.005), dark, K / 2 - 0.36, 0.882, 0.3); [[-0.11, 0], [0.11, 0]].forEach(([x]) => put(g, new THREE.TorusGeometry(0.075, 0.003, 6, 32), std('#6d737a', 0.4), K / 2 - 0.36 + x, 0.889, 0.3, [Math.PI / 2, 0, 0]));
    put(g, cyl(0.085, 0.08, 0.09, 24), std('#f58ea6', 0.3), K / 2 - 0.25, 0.935, 0.3);
    const kr = w / 2 - (home.wc ? home.wc + 0.06 : 0); solids.push({ x: kr - K / 2, z: -d / 2 + 0.3, hw: K / 2 + 0.02, hd: 0.3 }); blocks.b.push([kr - K - 0.04, kr, 0, 2.2]);
  }
  // 바닥이 다른 방
  await Promise.all((home.zones || []).map(async ([x0, x1, dep, id]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, dep), await skinMat(id, x1 - x0, dep)); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.0015, -d / 2 + dep / 2); m.receiveShadow = true; root.add(m);
    Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  }));
  // 방: 천장까지 올라간 반투명 벽 + 가까이 가면 열리는 문
  parts.div = []; const DW = 0.8, DH = 2.0, th = 0.09, doorCol = { studio: ['#f9b4c3'], villa: ['#9ed6c6', '#f9b4c3'], apt: ['#9cc9ec', '#ffd98a', '#f9b4c3'], house: ['#f9b4c3', '#9cc9ec', '#ffd98a'], pent: ['#f9b4c3', '#9cc9ec', '#ffd98a'] }[home.id] || home.doors;
  const inner = (x, z, len, turn, y0 = 0) => {   // 가운데(x, z), 길이, 돌아간 벽인지, 아래 높이(문 위 벽)
    const H = h - y0, m = ghost(new THREE.Mesh(new THREE.BoxGeometry(len, H, th), [rimM, rimM, rimM, rimM, veil, veil])), g = new THREE.Group(), c = new THREE.Mesh(m.geometry, shade); g.position.set(x, 0, z); if (turn) g.rotation.y = Math.PI / 2; m.position.y = c.position.y = y0 + H / 2; c.castShadow = true; c.renderOrder = -3; g.add(m, c); parts.div.push({ m, L: len, H });
    if (!y0) { put(g, new THREE.BoxGeometry(len, 0.07, th + 0.03), white, 0, 0.035, 0); solids.push(turn ? { x, z, hw: th / 2 + 0.03, hd: len / 2 } : { x, z, hw: len / 2, hd: th / 2 + 0.03 }); }
    root.add(g);
  };
  const lines = new Map(); (home.div || []).forEach(([x, L]) => lines.set(x, L)); (home.rooms || []).forEach(([x0, x1, L]) => [x0, x1].forEach(x => { if (Math.abs(x) < w / 2 - 0.05) lines.set(x, Math.max(L, lines.get(x) || 0)); }));
  lines.forEach((L, x) => { inner(x, -d / 2 + L / 2, L, true); blocks.b.push([x - 0.08, x + 0.08, 0, h]); });
  (home.rooms || []).forEach(([x0, x1, L, dx], i) => {
    const z = -d / 2 + L, a = dx - DW / 2, b = dx + DW / 2; if (a - x0 > 0.03) inner((x0 + a) / 2, z, a - x0, false); if (x1 - b > 0.03) inner((b + x1) / 2, z, x1 - b, false); inner(dx, z, DW, false, DH);
    [a + 0.02, b - 0.02].forEach(x => put(root, new THREE.BoxGeometry(0.04, DH, th + 0.03), white, x, DH / 2, z)); put(root, new THREE.BoxGeometry(DW, 0.05, th + 0.03), white, dx, DH, z);
    const leaf = new THREE.Group(), dm = new THREE.MeshLambertMaterial({ color: doorCol[i % doorCol.length], transparent: true, opacity: 0.72, depthWrite: false }), gold = std('#e2b65c', 0.3, { metalness: 0.7 }), W = DW - 0.09; leaf.position.set(a + 0.045, 0, z);
    const pl = ghost(new THREE.Mesh(new THREE.BoxGeometry(W, DH - 0.05, 0.035), dm)); pl.position.set(W / 2, DH / 2 - 0.015, 0); leaf.add(pl);
    [-1, 1].forEach(k => { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), gold); kn.position.set(W - 0.07, 0.85, k * 0.045); kn.userData.ghost = true; leaf.add(kn); const hs = new THREE.Shape(); hs.moveTo(0, -0.09); hs.bezierCurveTo(-0.17, 0.02, -0.09, 0.13, 0, 0.05); hs.bezierCurveTo(0.09, 0.13, 0.17, 0.02, 0, -0.09); const ht = new THREE.Mesh(new THREE.ShapeGeometry(hs), rimM); ht.position.set(W / 2, 1.5, k * 0.019); if (k < 0) ht.rotation.y = Math.PI; ghost(ht).renderOrder = 3; leaf.add(ht); });
    leaf.userData.keep = true; root.add(leaf); doors.push({ leaf, x: dx, z, a: 0 }); keeps.push({ x: dx, z: z - 0.3, hw: DW / 2 - 0.04, hd: 0.27 }, { x: dx, z: z + 0.3, hw: DW / 2 - 0.04, hd: 0.27 });
  });
  // 욕실 (뒤쪽 벽 왼쪽 끝): 욕조 · 세면대 · 거울
  if (home.bath) {
    const g = new THREE.Group(), x0 = -w / 2, tub = std('#fffdf9', 0.2), pk = std('#f9b4c3', 0.35), steel = std('#dfe5ec', 0.22, { metalness: 0.8 }), foam = std('#ffffff', 0.9); g.position.set(x0, 0, -d / 2); root.add(g);
    const B = 1.35, cx = B / 2 + 0.06, rim = new THREE.Shape(); const rr = (s, a, b, r) => { s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
    rr(rim, B / 2, 0.36, 0.3); rim.holes.push(rr(new THREE.Path(), B / 2 - 0.07, 0.29, 0.24)); put(g, new THREE.ExtrudeGeometry(rim, { depth: 0.44, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 }), tub, cx, 0.08, 0.42).rotation.x = -Math.PI / 2;
    const wt = new THREE.Mesh(new THREE.ShapeGeometry(rr(new THREE.Shape(), B / 2 - 0.05, 0.31, 0.25)), std('#9fdcf0', 0.12)); wt.rotation.x = -Math.PI / 2; wt.position.set(cx, 0.42, 0.42); g.add(wt);
    const r = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; for (let i = 0; i < 26; i++) put(g, new THREE.SphereGeometry(0.035 + r(i) * 0.05, 12, 8), foam, cx - 0.5 + r(i + 40) * 0.75, 0.43, 0.24 + r(i + 80) * 0.36);
    [[-0.5, 0.2], [0.5, 0.2], [-0.5, 0.62], [0.5, 0.62]].forEach(([a, b]) => put(g, new THREE.SphereGeometry(0.05, 14, 10), pk, cx + a, 0.045, b)); put(g, cyl(0.016, 0.016, 0.2, 12), steel, cx + 0.42, 0.62, 0.1); put(g, new THREE.TorusGeometry(0.05, 0.015, 10, 18, Math.PI), steel, cx + 0.42, 0.72, 0.15, [0, Math.PI / 2, 0]);
    const sx = B + 0.5; put(g, rbox(0.56, 0.5, 0.4, 0.03), std('#a5dcc9', 0.4), sx, 0.27, 0.22); put(g, rbox(0.6, 0.05, 0.45, 0.02), tub, sx, 0.545, 0.235); put(g, cyl(0.16, 0.12, 0.07, 30), tub, sx, 0.6, 0.25); put(g, cyl(0.135, 0.135, 0.004, 28), std('#9fdcf0', 0.12), sx, 0.633, 0.25); put(g, cyl(0.012, 0.012, 0.17, 10), steel, sx, 0.65, 0.07); put(g, new THREE.SphereGeometry(0.022, 14, 10), pk, sx - 0.13, 0.42, 0.425); put(g, new THREE.SphereGeometry(0.022, 14, 10), pk, sx + 0.13, 0.42, 0.425);
    put(g, cyl(0.27, 0.27, 0.03, 40), pk, sx, 1.15, 0.02, [Math.PI / 2, 0, 0]); put(g, cyl(0.225, 0.225, 0.034, 40), std('#eaf4fb', 0.06, { metalness: 0.6 }), sx, 1.15, 0.022, [Math.PI / 2, 0, 0]);
    solids.push({ x: x0 + cx, z: -d / 2 + 0.42, hw: B / 2 + 0.03, hd: 0.4 }, { x: x0 + sx, z: -d / 2 + 0.23, hw: 0.31, hd: 0.24 }); blocks.b.push([x0, x0 + sx + 0.3, 0, 1.45]);
  }
  // 변기 (유나가 앉아 쉬를 하고 손을 씻는다: RoomGame 의 'wc'). 작은 집은 화장실에 세면대도 같이
  {
    const g = new THREE.Group(), tub = std('#fffdf9', 0.2), pk = std('#f9b4c3', 0.35), mint = paint('#a5dcc9', 0.45), steel = std('#dfe5ec', 0.22, { metalness: 0.8 }), water = std('#9fdcf0', 0.12);
    const wx = home.wc ? w / 2 - home.wc + 0.38 : -w / 2, wz = home.wc ? -d / 2 : -d / 2 + 1.5, rot = home.wc ? 0 : Math.PI / 2; g.position.set(wx, 0, wz); g.rotation.y = rot; root.add(g);
    put(g, rbox(0.42, 0.36, 0.17, 0.045), tub, 0, 0.52, 0.11); put(g, rbox(0.45, 0.05, 0.2, 0.02), pk, 0, 0.72, 0.11); put(g, cyl(0.03, 0.03, 0.02, 18), steel, 0, 0.753, 0.11);
    put(g, cyl(0.13, 0.15, 0.2, 28), tub, 0, 0.1, 0.36).scale.z = 1.25; put(g, cyl(0.2, 0.13, 0.16, 32), tub, 0, 0.26, 0.4).scale.z = 1.2; put(g, rbox(0.3, 0.3, 0.2, 0.04), tub, 0, 0.19, 0.17);
    const seat = put(g, new THREE.TorusGeometry(0.15, 0.042, 12, 36), pk, 0, 0.35, 0.41, [Math.PI / 2, 0, 0]); seat.scale.set(1, 1.2, 0.6); put(g, cyl(0.125, 0.125, 0.004, 28), water, 0, 0.335, 0.41).scale.z = 1.2;
    const lid = put(g, cyl(0.19, 0.19, 0.03, 32), pk, 0, 0.56, 0.225, [Math.PI / 2 - 0.12, 0, 0]); lid.scale.z = 1.12;
    put(g, cyl(0.055, 0.055, 0.1, 20), std('#ffffff', 0.95), 0.33, 0.55, 0.07, [0, 0, Math.PI / 2]); put(g, rbox(0.14, 0.02, 0.05, 0.008), steel, 0.33, 0.62, 0.03);
    const at = (z) => ({ x: wx + Math.sin(rot) * z, z: wz + Math.cos(rot) * z });
    parts.toilet = { g, ...at(0.34), r: rot, w: 0.46, d: 0.68 }; solids.push({ ...at(0.32), hw: rot ? 0.32 : 0.24, hd: rot ? 0.24 : 0.32 });
    if (home.wc) {
      const s = new THREE.Group(), sx = w / 2 - 0.32; s.position.set(sx, 0, -d / 2); root.add(s);
      put(s, rbox(0.46, 0.5, 0.36, 0.03), mint, 0, 0.27, 0.2); put(s, rbox(0.5, 0.05, 0.42, 0.02), tub, 0, 0.545, 0.22); put(s, cyl(0.15, 0.11, 0.07, 30), tub, 0, 0.6, 0.23); put(s, cyl(0.127, 0.127, 0.004, 28), water, 0, 0.634, 0.23); put(s, cyl(0.012, 0.012, 0.17, 10), steel, 0, 0.65, 0.06); put(s, cyl(0.01, 0.01, 0.1, 10), steel, 0, 0.73, 0.1, [Math.PI / 2, 0, 0]);
      [-0.1, 0.1].forEach(x => put(s, new THREE.SphereGeometry(0.02, 14, 10), pk, x, 0.4, 0.385)); put(s, cyl(0.22, 0.22, 0.03, 40), pk, 0, 1.15, 0.02, [Math.PI / 2, 0, 0]); put(s, cyl(0.18, 0.18, 0.034, 40), std('#eaf4fb', 0.06, { metalness: 0.6 }), 0, 1.15, 0.022, [Math.PI / 2, 0, 0]);
      put(s, cyl(0.035, 0.04, 0.1, 18), std('#ffd878', 0.4), 0.18, 0.62, 0.12); put(s, new THREE.SphereGeometry(0.022, 12, 8), tub, 0.18, 0.68, 0.12);
      solids.push({ x: sx, z: -d / 2 + 0.22, hw: 0.26, hd: 0.23 }); parts.sink = { x: sx, z: -d / 2 + 0.22 }; blocks.b.push([w / 2 - home.wc, w / 2, 0, 1.42]);
    } else { parts.sink = { x: -w / 2 + 1.85, z: -d / 2 + 0.23 }; blocks.l.push([wz - 0.26, wz + 0.4, 0, 0.8]); }
  }
  // 실내 수영장
  if (home.pool) {
    const [px, pz, pw, pd] = home.pool, g = new THREE.Group(), rim = std('#fffdf9', 0.35), T2 = 0.2, H = 0.24; g.position.set(px, 0, pz); root.add(g);
    [[0, -pd / 2 + T2 / 2, pw, T2], [0, pd / 2 - T2 / 2, pw, T2], [-pw / 2 + T2 / 2, 0, T2, pd], [pw / 2 - T2 / 2, 0, T2, pd]].forEach(([x, z, a, b]) => put(g, rbox(a, H, b, 0.05), rim, x, H / 2, z));
    const t = canvasTex(256, 256, (c, q) => { c.fillStyle = '#7fd0ee'; c.fillRect(0, 0, q, q); c.lineWidth = 5; for (let k = 0; k < 3; k++) for (let i = -1; i < 5; i++) { c.strokeStyle = `rgba(255,255,255,${0.5 - k * 0.13})`; c.beginPath(); for (let x = 0; x <= q; x += 8) c.lineTo(x, i * 64 + 20 + k * 17 + Math.sin(x / q * Math.PI * 4 + i * 2 + k) * 13); c.stroke(); } }); t.repeat.set(pw / 1.4, pd / 1.4);
    const wt = new THREE.Mesh(new THREE.PlaneGeometry(pw - T2, pd - T2), std('#ffffff', 0.1, { map: t })); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.17; wt.receiveShadow = true; g.add(wt); parts.water = t;
    const ring = (x, z, k, y = 0.2) => { for (let i = 0; i < 8; i++) put(g, new THREE.TorusGeometry(0.21, 0.075, 12, 8, Math.PI / 4), std(i % 2 ? '#ffffff' : k, 0.3), x, y, z, [-Math.PI / 2, 0, i * Math.PI / 4]); }; ring(-pw * 0.22, 0.2, '#f58ea6'); ring(pw * 0.2, -pd * 0.18, '#ffd878');
    const steel = std('#e2e8ef', 0.2, { metalness: 0.85 }); [-0.16, 0.16].forEach(z => put(g, new THREE.TorusGeometry(0.17, 0.018, 10, 22, Math.PI), steel, -pw / 2 + 0.12, 0.24, z + pd * 0.2));
    solids.push({ x: px, z: pz, hw: pw / 2, hd: pd / 2 });
  }
  // 벽난로
  if (home.fireplace != null) {
    const x = home.fireplace, g = new THREE.Group(); g.position.set(x, 0, -d / 2); root.add(g);
    const brick = await skinMat('brick', 1, 1), dark = std('#17120f', 1), shelf = woodMat('#f0cfa2');
    put(g, new THREE.BoxGeometry(1.5, h, 0.34), brick, 0, h / 2, 0.17).userData.keep = true; put(g, new THREE.BoxGeometry(0.8, 0.66, 0.02), dark, 0, 0.42, 0.342); put(g, new THREE.BoxGeometry(1.7, 0.09, 0.5), std('#6f6a64', 0.8), 0, 0.045, 0.25);
    put(g, rbox(1.72, 0.1, 0.46, 0.015), shelf, 0, 1.16, 0.23);
    [-0.12, 0.1, 0].forEach((dx, i) => put(g, cyl(0.045, 0.05, 0.5, 10), std('#4a3122', 1), dx * 0.5, 0.17 + (i === 2 ? 0.09 : 0), 0.38 + dx * 0.25, [0, i * 0.2, Math.PI / 2]));
    const fl = canvasTex(128, 128, (c, q) => { [['#ff7a1a', 1], ['#ffb52e', 0.72], ['#fff1a8', 0.4]].forEach(([k, s]) => { c.fillStyle = k; c.beginPath(); c.moveTo(q / 2 - 56 * s, q); c.bezierCurveTo(q / 2 - 62 * s, q - 60 * s, q / 2 - 20 * s, q - 60 * s, q / 2 - 12 * s, q - 122 * s); c.bezierCurveTo(q / 2 + 8 * s, q - 80 * s, q / 2 + 22 * s, q - 92 * s, q / 2 + 26 * s, q - 104 * s); c.bezierCurveTo(q / 2 + 34 * s, q - 60 * s, q / 2 + 64 * s, q - 50 * s, q / 2 + 54 * s, q); c.fill(); }); }, { repeat: false });
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.42), new THREE.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false, toneMapped: false })); fire.position.set(0, 0.42, 0.4); g.add(fire); parts.fire = fire; parts.firePos = new THREE.Vector3(x, 0.6, -d / 2 + 0.75);
    solids.push({ x, z: -d / 2 + 0.25, hw: 0.86, hd: 0.27 }); blocks.b.push([x - 0.9, x + 0.9, 0, 1.45]);
  }

  boxUV(root);
  // 창밖 풍경: 창에서 떨어진 곳에 세운 사진 (보는 방향이 바뀌면 살짝 다르게 보인다)
  const views = [];
  const [dayT, nightT] = await Promise.all([loadTex(`view_${home.view}.jpg`, { srgb: true }), home.night ? loadTex(`view_${home.night}.jpg`, { srgb: true }) : null]);
  const addView = (side, len) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.9, len * 0.475 * 1.9), new THREE.MeshBasicMaterial({ map: dayT, toneMapped: false }));
    const y = home.view === 'canary_wharf' ? 0.2 : home.id === 'apt' ? 0.9 : home.id === 'beach' ? 1.3 : 1.1;
    if (side === 'b') m.position.set(0, y, -d / 2 - 1.6); else { m.position.set(-w / 2 - 1.6, y, 0); m.rotation.y = Math.PI / 2; m.material.map = dayT && dayT.clone(); if (m.material.map) { m.material.map.offset.x = 0.45; m.material.map.needsUpdate = true; } }
    views.push(m); return m;
  };
  if (home.win.some(q => q[0] === 'b')) addView('b', w); if (home.win.some(q => q[0] === 'l')) addView('l', w);
  // 풍경은 창 구멍으로만 보이게 한다: 벽 바깥으로 삐져나온 부분은 스텐실로 자른다
  views.forEach((m, i) => { m.renderOrder = -1; m.material.stencilWrite = true; m.material.stencilRef = i + 1; m.material.stencilFunc = THREE.EqualStencilFunc; m.material.depthWrite = false; });
  let vi = 0;
  [['b', back], ['l', left]].forEach(([side, g]) => {
    const list = home.win.filter(q => q[0] === side); if (!list.length) return; const ref = ++vi;
    list.forEach(([, c, ww, y, hh]) => {
      const y1 = Math.min(h - 0.12, y + hh), mk = new THREE.Mesh(new THREE.PlaneGeometry(ww, y1 - y), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: ref, stencilZPass: THREE.ReplaceStencilOp }));
      mk.position.set(side === 'l' ? -c : c, (y + y1) / 2, -T - 0.002); mk.renderOrder = -2; g.add(mk);
    });
    root.add(views[ref - 1]);
  });

  // 보이지 않는 천장·바깥벽: 해가 창으로만 들어오게 그림자만 던진다
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w + 6, 0.05, d + 6), shade); ceil.position.set(3 - T, h + 0.03, 3 - T); ceil.castShadow = true; ceil.renderOrder = -3; root.add(ceil);
  // 벽 밑·모서리 그늘
  const ao = canvasTex(8, 64, (c, q, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, 'rgba(40,25,15,0)'); g.addColorStop(1, 'rgba(40,25,15,0.42)'); c.fillStyle = g; c.fillRect(0, 0, q, hh); }, { repeat: false });
  const aoM = new THREE.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const strip = (len, wid, pos, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), aoM); m.position.set(...pos); m.rotation.set(...rot); m.renderOrder = 1; root.add(m); };
  strip(w, 0.5, [0, 0.003, -d / 2 + 0.25], [-Math.PI / 2, 0, Math.PI]); strip(d, 0.5, [-w / 2 + 0.25, 0.003, 0], [-Math.PI / 2, 0, -Math.PI / 2]);
  [back, left, front, right].forEach(g => mergeStatic(g)); root.updateMatrixWorld(true);

  // 벽지·바닥 바꾸기
  const setSkin = async (part, id) => {
    if (part === 'floor') { const m = await skinMat(id, w, d); freeSkin(floor.material); floor.material = m; return; }
    await Promise.all(parts.wall.map(async ({ m, len, dim }) => { const mt = await skinMat(id, len, h); if (dim) { mt.emissive.copy(mt.color); mt.emissiveMap = mt.map; mt.emissiveIntensity = parts.night ? 0.04 : 0.3; }   // 해를 등진 벽이 어둡지 않게
      freeSkin(m.material[0]); m.material = [mt, cap]; }));
    await Promise.all(parts.div.map(async ({ m, L, H }) => { const q = await skinMat(id, L, H), o = m.material[4], mt = new THREE.MeshLambertMaterial({ map: q.map, color: q.color, transparent: true, opacity: 0.5, depthWrite: false }); q.map = null; freeSkin(q); if (o !== veil) freeSkin(o); m.material = [rimM, rimM, rimM, rimM, mt, mt]; }));
  };
  const setNight = (on) => {
    parts.night = on; parts.wall.forEach(({ m, dim }) => { if (dim) m.material[0].emissiveIntensity = on ? 0.04 : 0.3; });
    views.forEach(m => { const mm = m.material; if (nightT && m === views[0]) mm.map = on ? nightT : dayT; mm.color.set(on ? (nightT && m === views[0] ? '#ffffff' : '#26304a') : '#ffffff'); mm.needsUpdate = true; });
  };
  // 카메라가 바라보는 방향(yaw)에 맞춰 앞을 가리는 바깥벽을 비치게. 바뀌면 true
  const setView = (yaw) => {
    let ch = false; Object.values(sides).forEach(q => { const see = q.out[0] * Math.sin(yaw) + q.out[1] * Math.cos(yaw) < 0.06; if (see === q.see) return; q.see = see; ch = true; q.g.visible = see; q.thin.visible = q.rim.visible = !see; }); return ch;
  };
  const dispose = () => root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => m.dispose()); } });
  return { root, solids, keeps, blocks, sides, doors, setView, setSkin, setNight, fire: parts.fire, water: parts.water, toilet: parts.toilet, sink: parts.sink, firePos: parts.firePos, dispose };
}
