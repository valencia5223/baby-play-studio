// 🏠 유나의 방 3D 모형: 스캔 가구(GLB) 불러오기 · 직접 만든 가구 · 집(벽·창·바닥)
//  - 원점 = 바닥 가운데, 앞이 +z. 벽 장식은 원점 = 벽에 닿는 뒤쪽 가운데
//  - 아이패드 프로 1세대 기준: 재질은 MeshStandardMaterial 까지만, 텍스처 512px 안팎, 비싼 효과(투과·클리어코트) 없음
import * as THREE from 'three';
import { loadGLB } from './glbImages.js';
import { mergeStatic } from './advMerge.js';
import { ITEM_BY_ID, SKIN_BY_ID } from './roomData.js';
import { loadTex, canvasTex, std, fabric, paint, woodMat, put, rbox, cyl, realReady, boxUV } from './roomBase.js';
import { KIDS } from './kidsFurniture.js';
import { realItem } from './realFurniture.js';
import { japan, shojiPanel } from './japanHome.js';
import { REAL_SKIN, soften, wallShade, floorShade, oakDoor, realKitchen, realBath, realFront, smallThings } from './realHome.js';
import { townTerrace, glassWall, glassDoor, nightGlow, townFront, townIsland } from './townHome.js';
import { villaDeck, villaPool, holedPlane, poolHole, poolGlow, surfboard } from './villaHome.js';
import { makeYard, woodFront, realFire, realTub, yardReady, dropYard } from './realYard.js';

// ── 모형 불러오기 ──
const protos = new Map();
function tidyMaterial(m) {   // 비싼 재질은 가벼운 것으로
  if (/glass/i.test(m.name)) return new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false });
  if (!m.isMeshPhysicalMaterial) return m;
  const s = new THREE.MeshStandardMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(s, m);
  if (m.transmission > 0) { s.transparent = true; s.opacity = 0.12; s.roughness = 0.05; s.depthWrite = false; }
  return s;
}
// 가구 하나의 원본을 만든다 → { obj, size(가로·높이·깊이) }. 같은 가구를 여러 개 놓아도 모양·재질은 함께 쓴다
export function loadItem(id, real = false) {   // real: 실사 집의 가구 (realFurniture.js)
  const key = real ? `${id}*` : id; if (protos.has(key)) return protos.get(key);
  const it = ITEM_BY_ID[id];
  const job = (async () => {
    await realReady(); let obj;
    if (real && !it.model) { const q = await realItem(id, it.make), ud = q.obj.userData; obj = q.obj; if (!q.merged) { boxUV(obj); mergeStatic(obj); } obj.userData = ud; }
    else if (!it.model) { obj = KIDS[it.make || id](); const ud = obj.userData; boxUV(obj); mergeStatic(obj); obj.userData = ud; }
    else {
      const g = await loadGLB(`/room/models/${it.model}.glb`); obj = g.scene;
      obj.traverse(o => { if (!o.isMesh) return; o.material = tidyMaterial(o.material); const see = o.material.transparent; o.castShadow = !see; o.receiveShadow = !see; ['map', 'normalMap'].forEach(k => { if (o.material[k]) o.material[k].anisotropy = 4; }); });
    }
    const inner = new THREE.Group(); inner.add(obj); if (it.scale) obj.scale.multiplyScalar(it.scale); if (it.turn) obj.rotation.y = it.turn;
    inner.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(inner), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
    // 바닥 가운데(벽 장식은 뒤쪽 가운데)를 원점으로
    obj.position.x -= c.x; obj.position.y -= it.kind === 'wall' ? c.y : bb.min.y; obj.position.z -= it.kind === 'wall' ? bb.min.z : c.z;
    return { obj: inner, w: size.x, h: size.y, d: size.z, ud: obj.userData };
  })();
  job.catch(() => protos.delete(key)); protos.set(key, job); return job;
}
// ── 이사할 때 그래픽 메모리 비우기 ──
//  재질을 dispose() 해도 겉그림은 그대로 남는다. 예전에는 이사할 때마다 쌓여서 아이패드가 그래픽을 껐다 켰고(검은 화면), 소리까지 끊겼다
//  겉그림은 다시 쓸 때 저절로 새로 올라가므로 함께 쓰는 것을 비워도 괜찮다
const wipe = (root, seen = new Set()) => root.traverse(o => {
  if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose();
  [].concat(o.material || []).forEach(m => { if (seen.has(m)) return; seen.add(m); Object.values(m).forEach(t => { if (t && t.isTexture && !t.isRenderTargetTexture) t.dispose(); }); m.dispose(); });
  (o.userData.lit || []).forEach(t => t.dispose());
});
// 새 집에 없는 가구의 원본을 버린다 (ids: 남길 가구)
export function trimItems(ids, real) {
  const keep = new Set(ids.map(id => (real ? `${id}*` : id)));
  [...protos].forEach(([k, job]) => { if (keep.has(k)) return; protos.delete(k); job.then(p => wipe(p.obj)).catch(() => { }); });
}
// 화면에 놓을 복사본. 켜고 끄는 것(TV 화면·전등갓)은 재질을 따로 가진다
export async function spawnItem(id, real) {
  const p = await loadItem(id, real), obj = p.obj.clone(true), out = { obj, w: p.w, h: p.h, d: p.d, glow: null, screen: null, door: null, spin: null, lightY: p.ud.lightY || 0 };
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
// 낮 풍경 사진을 밤으로: 어둡고 푸르게 하고, 하늘·바다(푸른 곳)와 숲이 아닌 건물에만 작은 불빛을 켠다
function litNight(img, lamps = 5200) {
  return canvasTex(1024, 455, (c, w, h) => {
    c.drawImage(img, 0, 0, w, h); const px = c.getImageData(0, 0, w, h).data; c.globalCompositeOperation = 'multiply'; c.fillStyle = '#26345c'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over';
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, col = ['#ffe2a0', '#ffd27a', '#fff4d6', '#cfe4ff'];
    for (let i = 0; i < lamps; i++) { const x = Math.floor(r() * (w / 4)) * 4, y = Math.floor(r() * (h / 5)) * 5, k = (y * w + x) * 4, [R, G, B] = [px[k], px[k + 1], px[k + 2]], a = 0.35 + r() * 0.6, q = Math.floor(r() * 4); if (y < h * 0.12 || B > R + 24 || G > R + 6 || R + G + B < 210 || R + G + B > 640) continue; c.globalAlpha = a; c.fillStyle = col[q]; c.fillRect(x, y, 2, 2); }
    c.globalAlpha = 1;
  });
}
async function skinMat(id, w, h) {
  const s = REAL_SKIN[id] || SKIN_BY_ID[id], m = std(s.color || '#ffffff', s.part === 'wall' ? 0.92 : 0.5);
  if (s.bright) m.color.multiplyScalar(s.bright);
  const file = s.tex || 'beige_wall_001', size = s.size || 1.5;
  const [diff, nor, rough] = await Promise.all([s.draw ? s.draw() : s.art ? artOf(s.art) : s.tex ? loadTex(`${file}_diff.jpg`, { srgb: true }) : null, loadTex(`${file}_nor.jpg`), s.tex && s.part === 'floor' ? loadTex(`${file}_rough.jpg`) : null]);
  const rep = (t) => { if (!t) return null; const c = t.clone(); c.repeat.set(w / size, h / size); c.needsUpdate = true; return c; };
  m.map = rep(diff); m.normalMap = rep(nor); m.roughnessMap = rep(rough); if (m.roughnessMap) m.roughness = s.id === 'marble' ? 0.55 : 0.85; if (m.normalMap) m.normalScale.set(0.7, 0.7);
  return m;
}
const freeSkin = (m) => { ['map', 'normalMap', 'roughnessMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); };

// 높은 층에서 내려다본 도시 (낮·밤). 위 1/4 이 하늘
const cityT = [], cityTex = (night) => cityT[+night] || (cityT[+night] = canvasTex(1024, 512, (c, w, hh) => {
  const r = (i) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1, H = 512, sky = c.createLinearGradient(0, 0, 0, 170);
  (night ? [[0, '#1b2550'], [1, '#5a5a94']] : [[0, '#8fcaf2'], [1, '#e6f5fb']]).forEach(q => sky.addColorStop(...q)); c.fillStyle = sky; c.fillRect(0, 0, w, H);
  if (night) { c.fillStyle = '#fff6cf'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(r(i) * w, r(i + 50) * 100, 1 + r(i + 90), 0, 7); c.fill(); } c.beginPath(); c.arc(790, 44, 17, 0, 7); c.fill(); }
  else { c.fillStyle = 'rgba(255,255,255,0.92)'; [[150, 46, 1], [470, 70, 0.8], [830, 40, 1.1]].forEach(([x, y, k]) => [[-32, 6, 16], [-8, -4, 24], [22, 2, 19], [44, 9, 12]].forEach(([a, b, q]) => { c.beginPath(); c.arc(x + a * k, y + b * k, q * k, 0, 7); c.fill(); })); }
  c.fillStyle = night ? '#38407a' : '#b5d8c6'; for (let x = 0; x <= w; x += 128) { c.beginPath(); c.ellipse(x, 152, 100, 26 + r(x) * 20 * (x % w ? 1 : 0), 0, 0, 7); c.fill(); }
  c.fillStyle = night ? '#2a3364' : '#a9d3a2'; c.fillRect(0, 148, w, H - 148);
  c.strokeStyle = night ? '#4b5da0' : '#8ccdea'; c.lineWidth = 34; c.beginPath(); for (let x = -8; x <= w + 8; x += 8) c.lineTo(x, 210 + Math.sin(x / w * Math.PI * 2) * 12); c.stroke();
  const day = ['#f6d9c0', '#f3ecdf', '#cfe0ee', '#e9cfd6', '#d8e6d2', '#f1e2b4', '#d9d3ea'], dark = ['#3b447c', '#454d86', '#343c70', '#4d4f88'];
  for (let row = 0; row < 7; row++) { const y = 176 + row * row * 6.6 + row * 14, k = 0.45 + row * 0.2, n = Math.round(30 - row * 2.6); for (let i = 0; i < n; i++) {   // 뒤에서 앞으로 갈수록 크게
    const id = row * 40 + i, bw = w / n * (0.52 + r(id) * 0.28), bh = (34 + r(id + 7) * 62) * k, x = (i + 0.12 + r(id + 3) * 0.16) * w / n; if (row === 1 || r(id + 9) < 0.12) { c.fillStyle = night ? '#2f4a58' : '#7fbb7a'; [0, 0.4, 0.8].forEach(q => { c.beginPath(); c.arc(x + bw * q, y, 9 * k, 0, 7); c.fill(); }); if (row === 1) continue; }
    c.fillStyle = (night ? dark : day)[id * 7 % (night ? 4 : 7)]; c.fillRect(x, y - bh, bw, bh); c.fillStyle = night ? 'rgba(10,14,50,0.28)' : 'rgba(80,95,130,0.16)'; c.fillRect(x + bw * 0.74, y - bh, bw * 0.26, bh); c.fillStyle = night ? '#5b63a0' : '#ffffff'; c.fillRect(x - 1, y - bh, bw + 2, 3 * k);
    const nx = Math.max(2, Math.floor(bw * 0.7 / (8 * k))), ny = Math.floor(bh / (10 * k)); for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { c.fillStyle = night ? (r(id * 31 + a * 7 + b) < 0.55 ? '#ffd97a' : '#2b3266') : '#8db4d6'; c.fillRect(x + bw * 0.06 + a * bw * 0.68 / nx, y - bh + (6 + b * 10) * k, bw * 0.4 / nx, 5 * k); }
  } }
}));

// ── 집 ──
// 심즈처럼 네 벽(b 뒤 · l 왼쪽 · f 앞 · r 오른쪽)과 문 달린 방이 있고 천장만 없는 집. 카메라 쪽 바깥벽은 비치는 벽으로 바뀌고(setView), 방 벽은 늘 반투명이다
// 창으로 햇빛이 들어오고, 보이지 않는 천장이 빛을 막아 바닥에 창 모양 볕이 생긴다. 그림자는 보이지 않는 벽(shade)이 따로 던진다
export async function buildHome(home) {
  await realReady();
  const { w, d, h } = home, root = new THREE.Group(), T = 0.14, solids = [], keeps = [], FENCE = 0.62, dz = home.door[1], blocks = { b: [], l: [], f: [], r: [] }, sides = {}, doors = [];
  const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const ghost = (m) => { m.userData.ghost = true; m.renderOrder = 2; return m; }, veil = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }), edge = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.28, depthWrite: false }), rimM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  const old = home.style === 'old', neo = home.style === 'new', real = !!home.real, jp = home.jp, white = std(jp ? '#d6b384' : old ? '#8a4f36' : '#f8f6f1', 0.5), cap = std(neo ? '#c9ced6' : '#d9d4cb', 0.9), frame = home.lattice ? std('#7a4a2b', 0.6) : std(old ? '#8a4f36' : neo ? '#3d4658' : home.town || home.villa ? '#26282b' : '#fbf9f5', 0.45);   // 구축은 체리색 나무, 신축은 짙은 금속 창틀
  const parts = { wall: [], floor: null }, yard = real && (home.rooms || []).find(q => q.out && q.floor === 'grass'), look = home.look, town = home.town, villa = home.villa, deck = (town || villa) && home.rooms.find(q => q.out); if (yard || deck) await yardReady();   // 잔디 마당이 있는 실사 집

  // 바닥 판
  const floor = new THREE.Mesh(villa ? holedPlane(w, d, poolHole(home)) : new THREE.PlaneGeometry(w, d), std('#c9a77f')); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor); parts.floor = floor;
  const base = (x0, z0, x1, z1, H) => { const slab = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, H, z1 - z0), cap); slab.position.set((x0 + x1) / 2, -0.002 - H / 2, (z0 + z1) / 2); slab.receiveShadow = true; root.add(slab); }, E = w / 2 + T, F0 = d / 2 + T;
  if (villa) { const [a, b, c, e] = poolHole(home); base(-E, -F0, E, b, 0.42); base(-E, e, E, F0, 0.42); base(-E, b, a, e, 0.42); base(c, b, E, e, 0.42); } else base(-E, -F0, E, F0, 0.16);   // 수영장이 파인 집은 받침이 두껍다

  // 바깥벽 side 의 u 자리(뒤·앞벽은 x, 옆벽은 z)에 붙는 붙박이의 틀. 안쪽을 보고 선 채 x 는 벽을 따라, z 는 방 안으로
  const spot = (side, u) => ({ side, u, x: side === 'l' ? -w / 2 : side === 'r' ? w / 2 : u, z: side === 'b' ? -d / 2 : side === 'f' ? d / 2 : u, r: { b: 0, l: Math.PI / 2, f: Math.PI, r: -Math.PI / 2 }[side] });
  const pt = (F, x, z) => ({ x: F.x + x * Math.cos(F.r) + z * Math.sin(F.r), z: F.z - x * Math.sin(F.r) + z * Math.cos(F.r) });
  const solid = (F, x, z, hw, hd) => { const t = Math.abs(Math.sin(F.r)) > 0.5; solids.push({ ...pt(F, x, z), hw: t ? hd : hw, hd: t ? hw : hd }); };
  const block = (F, a, b, y0, y1) => { const k = F.side === 'l' || F.side === 'f' ? -1 : 1; blocks[F.side].push([F.u + Math.min(a * k, b * k), F.u + Math.max(a * k, b * k), y0, y1]); };
  const stand = (F, x = 0) => { const g = new THREE.Group(), p = pt(F, x, 0); g.position.set(p.x, 0, p.z); g.rotation.y = F.r; root.add(g); return g; };
  // 마당·테라스가 닿은 바깥벽은 낮은 담장
  const low = { b: [], l: [], f: [], r: [] };
  (home.rooms || []).filter(q => q.out).forEach(({ r: [x0, z0, x1, z1] }) => { if (z0 < -d / 2 + 0.05) low.b.push([x0, x1]); if (z1 > d / 2 - 0.05) low.f.push([x0, x1]); if (x0 < -w / 2 + 0.05) low.l.push([z0, z1]); if (x1 > w / 2 - 0.05) low.r.push([z0, z1]); });
  Object.keys(low).forEach(s => low[s].forEach(([a, b]) => blocks[s].push([a, b, 0, h])));

  // 벽: 창·문 자리를 비운 모양을 두께 있게
  const wall = (side, len) => {
    const holes = home.win.filter(q => q[0] === side).map(([, c, ww, y, hh]) => ({ x0: c - ww / 2, x1: c + ww / 2, y0: y, y1: Math.min(h - 0.12, y + hh), win: true, shoji: jp && jp.shoji === c }));
    holes.forEach(q => blocks[side].push([q.x0 - 0.08, q.x1 + 0.08, q.y0 - 0.08, q.y1 + 0.08]));
    if (side === 'l' && home.door) blocks.l.push([dz - 0.56, dz + 0.56, 0, 2.15]);
    // u = 벽을 정면에서 볼 때 왼→오. 왼쪽 벽은 안에서 보면 z 가 커질수록 왼쪽이라 부호를 뒤집는다
    const U = (q) => side === 'l' ? [-q.x1, -q.x0] : [q.x0, q.x1];
    const dips = low[side].map(([a, b]) => (side === 'l' || side === 'f' ? [-b, -a] : [a, b])).sort((p, q) => q[0] - p[0]), top = [], tops = []; let e = len / 2;   // 오른쪽 끝부터 왼쪽으로 벽 윗선
    dips.forEach(([a, b]) => { if (e - b > 0.05) { top.push([e, h], [b, h]); tops.push([b, e, h]); } top.push([b, FENCE], [a, FENCE]); tops.push([a, b, FENCE]); e = a; }); if (e + len / 2 > 0.05) { top.push([e, h], [-len / 2, h]); tops.push([-len / 2, e, h]); }
    const inDip = (x) => dips.some(([a, b]) => x > a - 0.05 && x < b + 0.05);
    const sh = new THREE.Shape([[-len / 2, 0], [len / 2, 0], ...top].map(p => new THREE.Vector2(...p)));
    holes.forEach(q => { const [a, b] = U(q); sh.holes.push(new THREE.Path([[a, q.y0], [a, q.y1], [b, q.y1], [b, q.y0]].map(p => new THREE.Vector2(...p)))); });
    const geo = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false }); const uv = geo.attributes.uv, ps = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + len / 2) / len, ps.getY(i) / h);
    const m = new THREE.Mesh(geo, [std('#eee8dd', 0.9), cap]); m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); m.position.z = -T;
    // 늘 그 자리에 있는 것: 그림자만 던지는 벽 · 낮은 턱 · 비치는 벽 (카메라 쪽일 때 g 대신 보임)
    const G = new THREE.Group(), cast = new THREE.Mesh(geo, shade), thin = ghost(new THREE.Mesh(geo, veil)), rim = new THREE.Group(), curb = new THREE.Mesh(new THREE.BoxGeometry(len + T * 2, 0.07, T), white);
    cast.position.z = thin.position.z = -T; cast.castShadow = side === 'b' || side === 'l'; cast.renderOrder = -3; tops.forEach(([a, b, y]) => { const q = ghost(new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.03, T * 0.6), edge)); q.position.set((a + b) / 2, y, -T / 2); rim.add(q); }); curb.position.set(0, 0.035, -T / 2 - 0.002); thin.visible = rim.visible = false; G.add(cast, thin, rim, curb); root.add(G);
    [g, G].forEach(q => { if (side === 'b') q.position.z = -d / 2; else if (side === 'l') { q.position.x = -w / 2; q.rotation.y = Math.PI / 2; } else if (side === 'f') { q.position.z = d / 2; q.rotation.y = Math.PI; } else { q.position.x = w / 2; q.rotation.y = -Math.PI / 2; } });
    sides[side] = { g, thin, rim, out: side === 'b' ? [0, -1] : side === 'l' ? [-1, 0] : side === 'f' ? [0, 1] : [1, 0], see: true };
    parts.wall.push({ m, len, dim: side === 'f' || side === 'r', shade: real ? wallShade(len, h, holes.map(q => [...U(q), q.y0, q.y1]), (home.rooms || []).flatMap(({ r: [x0, z0, x1, z1] }) => { const t = { b: z0 < -d / 2 + 0.1, f: z1 > d / 2 - 0.1, l: x0 < -w / 2 + 0.1, r: x1 > w / 2 - 0.1 }[side]; return !t ? [] : side === 'b' ? [x0, x1] : side === 'f' ? [-x0, -x1] : side === 'l' ? [-z0, -z1] : [z0, z1]; })) : null });
    // 창틀·유리
    holes.forEach(q => {
      const [a, b] = U(q), cw = b - a, ch = q.y1 - q.y0, n = Math.max(1, Math.round(cw / (home.glass || neo ? 1.5 : old ? 0.6 : 1.0))), f = 0.045;
      const bar = (x, y, bw, bh, z = -0.05, bd = 0.09) => put(g, new THREE.BoxGeometry(bw, bh, bd), frame, x, y, z);
      bar((a + b) / 2, q.y0 + f / 2, cw, f); bar((a + b) / 2, q.y1 - f / 2, cw, f); bar(a + f / 2, (q.y0 + q.y1) / 2, f, ch - f * 2); bar(b - f / 2, (q.y0 + q.y1) / 2, f, ch - f * 2);
      for (let i = 1; i < n; i++) bar(a + cw * i / n, (q.y0 + q.y1) / 2, f, ch - f * 2);
      if (q.y0 > 0.4) put(g, rbox(cw + 0.12, 0.035, 0.17, 0.01), white, (a + b) / 2, q.y0 - 0.012, 0.03);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), std('#dfeef5', 0.05, { transparent: true, opacity: 0.1, depthWrite: false })); glass.position.set((a + b) / 2, (q.y0 + q.y1) / 2, -0.06); g.add(glass);
      if (home.lattice) {   // 한옥 창살
        const wd = std('#8a5a36', 0.6), nx = Math.round(cw / 0.17), ny = Math.round(ch / 0.21); for (let i = 1; i < nx; i++) put(g, new THREE.BoxGeometry(0.014, ch, 0.02), wd, a + cw * i / nx, (q.y0 + q.y1) / 2, -0.03); for (let i = 1; i < ny; i++) put(g, new THREE.BoxGeometry(cw, 0.014, 0.02), wd, (a + b) / 2, q.y0 + ch * i / ny, -0.028);
      } else if (q.shoji) {   // 일본식 집: 커튼 대신 양쪽으로 밀어 둔 창호지 미닫이
        const pw = cw * 0.34; [a - 0.04, b + 0.04 - pw].forEach(x => { const p = shojiPanel(pw, ch + 0.04, { cols: 3, rows: 6, board: 0 }); p.position.set(x, q.y0 - 0.02, 0.035); g.add(p); }); put(g, new THREE.BoxGeometry(cw + 0.2, 0.05, 0.07), white, (a + b) / 2, q.y1 + 0.045, 0.035); put(g, new THREE.BoxGeometry(cw + 0.2, 0.03, 0.07), white, (a + b) / 2, q.y0 - 0.03, 0.035);
      } else if (!home.glass && !neo) {   // 커튼
        const cloth = fabric(home.curtain, { side: THREE.DoubleSide }), top = Math.min(h - 0.06, q.y1 + 0.13), bot = q.y0 > 0.4 ? q.y0 - 0.12 : 0.03;
        put(g, cyl(0.012, 0.012, cw + 0.5, 10), std('#8a7256', 0.4, { metalness: 0.5 }), (a + b) / 2, top, 0.085, [0, 0, Math.PI / 2]);
        [-1, 1].forEach(k => { const cwid = Math.min(0.36, cw * 0.2), q2 = new THREE.PlaneGeometry(cwid, top - bot, 36, 6), p = q2.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getX(i) / cwid; p.setZ(i, Math.sin(v * Math.PI * 9) * 0.026 * (1.15 - p.getY(i) / (top - bot) * 0.5)); } q2.computeVertexNormals(); put(g, q2, cloth, k < 0 ? a - 0.06 + cwid * 0.2 : b + 0.06 - cwid * 0.2, (top + bot) / 2, 0.085); });
        blocks[side].push([q.x0 - 0.22, q.x1 + 0.22, bot, top + 0.04]);
      }
    });
    if (home.lattice) { const wd = std('#7a4a2b', 0.65), n = Math.round(len / 2.6); tops.forEach(([a, b, y]) => { if (y === h) put(g, rbox(b - a, 0.17, 0.1, 0.02), wd, (a + b) / 2, h - 0.09, 0.05); }); for (let i = 0; i <= n; i++) { const x = -len / 2 + 0.07 + (len - 0.14) * i / n; if (!holes.some(q => { const [a, b] = U(q); return x > a - 0.09 && x < b + 0.09; }) && !inDip(x) && !(side === 'l' && Math.abs(x + dz) < 0.6)) put(g, rbox(0.13, h, 0.07, 0.02), wd, x, h / 2, 0.035); } }   // 한옥 들보와 기둥
    if (real) tops.forEach(([a, b, y]) => { if (y === h) { put(g, new THREE.BoxGeometry(b - a, 0.07, 0.03), white, (a + b) / 2, h - 0.035, 0.015); put(g, new THREE.BoxGeometry(b - a, 0.022, 0.05), white, (a + b) / 2, h - 0.011, 0.025); } });   // 천장 몰딩
    if (old) tops.forEach(([a, b, y]) => { if (y === h) put(g, rbox(b - a, 0.11, 0.07, 0.015), white, (a + b) / 2, h - 0.055, 0.035); });   // 체리 몰딩
    if (neo) tops.forEach(([a, b, y]) => { if (y === h) put(g, new THREE.BoxGeometry(b - a - 0.1, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: '#fff0cf', toneMapped: false }), (a + b) / 2, h - 0.05, 0.03); });   // 간접조명
    // 걸레받이 (바닥까지 내려오는 창과 문 앞은 비움)
    const gaps = holes.filter(q => q.y0 < 0.15).map(U); if (side === 'l' && home.door) gaps.push([-dz - 0.475, -dz + 0.475]);
    let x = -len / 2; [...gaps.sort((p, q) => p[0] - q[0]), [len / 2, len / 2]].forEach(([p, q]) => { if (p - x > 0.05) put(g, new THREE.BoxGeometry(p - x, 0.09, 0.016), white, (x + p) / 2, 0.045, 0.008); x = Math.max(x, q); });
    root.add(g); return g;
  };
  const back = wall('b', w), left = wall('l', d); const front = wall('f', w), right = wall('r', d);

  // 현관문 (왼쪽 벽)
  if (real) (town || villa ? townFront : yard ? woodFront : realFront)({ left, u: -dz, root, x: -w / 2, keeps, white, solid, block, spot, home });
  else {
    const u = -dz, dm = std(home.front, 0.5), gold = std('#c9a45c', 0.3, { metalness: 0.9 });
    put(left, rbox(0.95, 2.1, 0.05, 0.01), white, u, 1.05, 0.0); put(left, rbox(0.84, 2.03, 0.05, 0.01), dm, u, 1.015, 0.014);
    [1.5, 0.62].forEach((y, i) => { put(left, rbox(0.6, i ? 0.72 : 0.78, 0.012, 0.005), dm, u, y, 0.042); });
    put(left, new THREE.SphereGeometry(0.03, 16, 12), gold, u + 0.33, 1.0, 0.085); put(left, cyl(0.012, 0.012, 0.05, 10), gold, u + 0.33, 1.0, 0.055, [Math.PI / 2, 0, 0]);
    const mat = new THREE.Mesh(rbox(0.5, 0.012, 0.74, 0.005), fabric('#f3c07e')); mat.position.set(-w / 2 + 0.36, 0.006, -u); mat.receiveShadow = true; root.add(mat); keeps.push({ x: -w / 2 + 0.3, z: dz, hw: 0.28, hd: 0.42 });
  }
  // 부엌
  if (home.kitchen && real) { const [ks, ku, K] = home.kitchen, Q = spot(ks, ku); realKitchen(stand(Q), K, ks === 'f' || ks === 'r'); solid(Q, 0, 0.3, K / 2 + 0.02, 0.3); block(Q, -K / 2 - 0.04, K / 2 + 0.04, 0, 2.3); }
  else if (home.kitchen) {
    const [ks, ku, K] = home.kitchen, Q = spot(ks, ku), g = stand(Q), body = paint(old ? '#e9c79c' : neo ? '#eef0f4' : '#bfe3d8', 0.45), top = neo ? std('#5b6577', 0.3) : woodMat('#f6dcb6'), tall = ks === 'b' || ks === 'l', steel = std('#b9bec4', 0.25, { metalness: 0.9 }), dark = std('#1d1f23', 0.2);
    const n = Math.round(K / 0.42);
    put(g, new THREE.BoxGeometry(K, 0.76, 0.54), body, 0, 0.46, 0.28); put(g, new THREE.BoxGeometry(K, 0.08, 0.48), dark, 0, 0.04, 0.25); put(g, rbox(K + 0.02, 0.035, 0.59, 0.008), top, 0, 0.86, 0.295);
    if (tall) put(g, new THREE.BoxGeometry(K, 0.62, 0.32), body, 0, 1.82, 0.165); if (tall) put(g, new THREE.BoxGeometry(K, 0.62, 0.012), std('#dfe3df', 0.25), 0, 1.2, 0.007);
    for (let i = 0; i < n; i++) { const x = -K / 2 + K / n * (i + 0.5); put(g, rbox(K / n - 0.012, 0.73, 0.018, 0.006), body, x, 0.46, 0.555); if (tall) put(g, rbox(K / n - 0.012, 0.6, 0.018, 0.006), body, x, 1.82, 0.332); put(g, cyl(0.006, 0.006, 0.13, 8), steel, x + (i % 2 ? -1 : 1) * (K / n / 2 - 0.05), 0.72, 0.578); if (tall) put(g, cyl(0.006, 0.006, 0.13, 8), steel, x + (i % 2 ? -1 : 1) * (K / n / 2 - 0.05), 1.62, 0.352); }
    put(g, rbox(0.5, 0.012, 0.38, 0.005), steel, -K / 2 + 0.36, 0.879, 0.3); put(g, rbox(0.42, 0.01, 0.3, 0.004), std('#8f959b', 0.35, { metalness: 0.8 }), -K / 2 + 0.36, 0.883, 0.3);
    put(g, cyl(0.013, 0.013, 0.24, 12), steel, -K / 2 + 0.36, 0.99, 0.09); put(g, new THREE.TorusGeometry(0.06, 0.012, 10, 20, Math.PI), steel, -K / 2 + 0.36, 1.11, 0.15, [0, Math.PI / 2, 0]);
    put(g, rbox(0.5, 0.012, 0.4, 0.005), dark, K / 2 - 0.36, 0.882, 0.3); [[-0.11, 0], [0.11, 0]].forEach(([x]) => put(g, new THREE.TorusGeometry(0.075, 0.003, 6, 32), std('#6d737a', 0.4), K / 2 - 0.36 + x, 0.889, 0.3, [Math.PI / 2, 0, 0]));
    put(g, cyl(0.085, 0.08, 0.09, 24), std('#f58ea6', 0.3), K / 2 - 0.25, 0.935, 0.3);
    solid(Q, 0, 0.3, K / 2 + 0.02, 0.3); block(Q, -K / 2 - 0.04, K / 2 + 0.04, 0, tall ? 2.2 : 1.3);
  }
  if (villa) surfboard({ left, spot, solid, block }, villa.board);
  if (town || villa) townIsland({ root, home, h, solids });
  else if (home.island) {   // 조리대 섬
    const [x, z, K] = home.island, g = new THREE.Group(), body = paint(neo ? '#dfe3ea' : '#ffe3b0', 0.45), top = neo ? std('#fbfaf7', 0.2) : woodMat('#f6dcb6'); g.position.set(x, 0, z); root.add(g);
    put(g, new THREE.BoxGeometry(K, 0.78, 0.56), body, 0, 0.45, 0); put(g, new THREE.BoxGeometry(K - 0.06, 0.07, 0.5), std('#8a7256', 0.8), 0, 0.035, 0); put(g, rbox(K + 0.1, 0.045, 0.72, 0.015), top, 0, 0.86, 0);
    const n = Math.round(K / 0.5); for (let i = 0; i < n; i++) [-1, 1].forEach(k => put(g, rbox(K / n - 0.03, 0.66, 0.016, 0.006), body, -K / 2 + K / n * (i + 0.5), 0.46, k * 0.285));
    put(g, cyl(0.16, 0.1, 0.08, 28), std('#9cc9ec', 0.3), K * 0.22, 0.92, 0); [[-0.05, 0, '#f58e7e'], [0.05, 0.03, '#ffcf66'], [0, -0.05, '#9fd08a']].forEach(([a, b, k]) => put(g, new THREE.SphereGeometry(0.05, 16, 12), std(k, 0.45), K * 0.22 + a, 0.97, b));
    solids.push({ x, z, hw: K / 2 + 0.05, hd: 0.36 });
  }
  if (yard) await makeYard({ root, home, r: yard.r, solids }); else if (villa) await villaDeck({ root, home, r: deck.r, solids, low: FENCE, h }); else if (deck) await townTerrace({ root, home, r: deck.r, solids, low: FENCE }); else (home.trees || []).forEach(([x, z], i) => {   // 마당의 나무와 꽃
    const g = new THREE.Group(), leaf = ['#8fca7c', '#a4d68c', '#7dbd74']; g.position.set(x, 0, z); root.add(g);
    put(g, cyl(0.06, 0.09, 0.9, 12), std('#a9774f', 0.9), 0, 0.45, 0); [[0, 1.25, 0, 0.42], [-0.26, 1.05, 0.1, 0.28], [0.27, 1.08, -0.06, 0.29], [0.04, 1.02, 0.26, 0.26], [0.02, 1.55, -0.04, 0.27]].forEach(([a, b, c, r], k) => put(g, new THREE.SphereGeometry(r, 18, 14), std(leaf[(k + i) % 3], 0.95), a, b, c));
    [[-0.2, 1.3, 0.34, '#ff9aa8'], [0.22, 1.42, 0.28, '#ff9aa8'], [0.36, 1.05, 0.2, '#ff9aa8'], [-0.02, 1.0, 0.5, '#ff9aa8']].forEach(([a, b, c, k]) => put(g, new THREE.SphereGeometry(0.055, 12, 10), std(k, 0.5), a, b, c));
    [[-0.36, 0.1], [0.34, 0.2], [0.1, -0.36]].forEach(([a, b], k) => { put(g, cyl(0.008, 0.008, 0.16, 6), std('#7dbd74', 0.9), a, 0.08, b); put(g, new THREE.SphereGeometry(0.045, 12, 10), std(['#ffd766', '#ffffff', '#f7a8c4'][k], 0.7), a, 0.18, b); });
    solids.push({ x, z, hw: 0.16, hd: 0.16 });
  });
  // 바닥이 다른 방
  await Promise.all([...(home.zones || []), ...(home.rooms || []).filter(q => q.floor && !(villa && q === deck) && (!real || q.out || q.floor === 'tile' || q.floor === 'tatami')).map(q => [...q.r, real ? (q === yard ? 'realLawn' : q === deck ? 'realPave' : q.out ? 'realBalcony' : q.floor === 'tatami' ? 'tatami' : 'realBath') : q.floor])].map(async ([x0, z0, x1, z1, id]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), await skinMat(id, x1 - x0, z1 - z0)); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.0015, (z0 + z1) / 2); m.receiveShadow = true; root.add(m);
    Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  }));
  // 방: 천장까지 올라간 반투명 벽 + 가까이 가면 열리는 문
  if (real) rimM.opacity = 0.9;
  parts.div = []; const DW = 0.8, DH = 2.0, th = 0.09, doorCol = home.doors;
  const inner = (x, z, len, turn, y0 = 0) => {   // 가운데(x, z), 길이, 돌아간 벽인지, 아래 높이(문 위 벽)
    if (deck && (villa ? !turn && Math.abs(z - deck.r[1]) < 0.05 && x > deck.r[0] : turn ? Math.abs(x - deck.r[2]) < 0.05 && z < deck.r[3] : Math.abs(z - deck.r[3]) < 0.05 && x < deck.r[2])) {   // 테라스와 맞닿은 벽은 유리
      const g = new THREE.Group(); g.position.set(x, 0, z); if (turn) g.rotation.y = Math.PI / 2; glassWall(g, len, h, y0); if (!y0) solids.push(turn ? { x, z, hw: th / 2 + 0.03, hd: len / 2 } : { x, z, hw: len / 2, hd: th / 2 + 0.03 }); root.add(g); return;
    }
    const H = h - y0, m = ghost(new THREE.Mesh(new THREE.BoxGeometry(len, H, th), [rimM, rimM, rimM, rimM, veil, veil])), g = new THREE.Group(), c = new THREE.Mesh(m.geometry, shade); g.position.set(x, 0, z); if (turn) g.rotation.y = Math.PI / 2; m.position.y = c.position.y = y0 + H / 2; c.castShadow = true; c.renderOrder = -3; g.add(m, c); parts.div.push({ m, L: len, H });
    if (!y0) { put(g, new THREE.BoxGeometry(len, 0.07, th + 0.03), white, 0, 0.035, 0); solids.push(turn ? { x, z, hw: th / 2 + 0.03, hd: len / 2 } : { x, z, hw: len / 2, hd: th / 2 + 0.03 }); }
    root.add(g);
  };
  // 방 벽을 선마다 모아 겹치는 곳은 한 번만 세운다. 열쇠 'v:x'(z 를 따라가는 벽) · 'h:z'(x 를 따라가는 벽)
  const lines = new Map(), line = (v, c, a, b) => { const k = `${v ? 'v' : 'h'}:${c.toFixed(2)}`; if (!lines.has(k)) lines.set(k, { v, c, spans: [], cuts: [] }); if (b > a) lines.get(k).spans.push([a, b]); return lines.get(k); }, gates = [];
  (home.div || []).forEach(([x0, z0, x1, z1]) => (x0 === x1 ? line(true, x0, z0, z1) : line(false, z0, x0, x1)));
  (home.rooms || []).forEach(({ r: [x0, z0, x1, z1], doors: ds }, i) => {
    [x0, x1].forEach(x => { if (Math.abs(x) < w / 2 - 0.05) line(true, x, z0, z1); }); [z0, z1].forEach(z => { if (Math.abs(z) < d / 2 - 0.05) line(false, z, x0, x1); });
    ds.forEach(([s, u, slide]) => { const v = s === 'l' || s === 'r', c = { l: x0, r: x1, b: z0, f: z1 }[s]; line(v, c, 0, 0).cuts.push(u); gates.push({ v, c, u, i, slide }); });
  });
  lines.forEach(({ v, c, spans, cuts }) => {
    spans.sort((p, q) => p[0] - q[0]); const run = []; spans.forEach(([a, b]) => { const t = run[run.length - 1]; if (t && a <= t[1] + 0.01) t[1] = Math.max(t[1], b); else run.push([a, b]); });
    run.forEach(([a, b]) => {
      const E = v ? d / 2 : w / 2; if (a < -E + 0.05) blocks[v ? 'b' : 'l'].push([c - 0.08, c + 0.08, 0, h]); if (b > E - 0.05) blocks[v ? 'f' : 'r'].push([c - 0.08, c + 0.08, 0, h]);
      let q = a; [...cuts.filter(u => u > a && u < b).sort((x, y) => x - y), null].forEach(u => { const e = u == null ? b : u - DW / 2; if (e - q > 0.03) { const m = (q + e) / 2; v ? inner(c, m, e - q, true) : inner(m, c, e - q, false); } if (u != null) q = u + DW / 2; });
    });
  });
  gates.forEach(({ v, c, u, i, slide }) => {
    const x = v ? c : u, z = v ? u : c, fr = new THREE.Group(), a = -DW / 2, b = DW / 2, gl = deck && home.rooms[i] === deck; inner(x, z, DW, v, DH); fr.position.set(x, 0, z); if (v) fr.rotation.y = Math.PI / 2; root.add(fr);
    if (gl) { const leaf = new THREE.Group(); leaf.add(glassDoor(DW - 0.02, DH - 0.04)); leaf.position.x = a + 0.01; leaf.userData.keep = true; fr.add(leaf); doors.push({ leaf, x, z, v, a: 0 }); [-0.3, 0.3].forEach(k => keeps.push({ x: x + k, z, hw: 0.27, hd: DW / 2 - 0.04 })); return; }
    [a + 0.02, b - 0.02].forEach(q => put(fr, new THREE.BoxGeometry(0.04, DH, th + 0.03), white, q, DH / 2, 0)); put(fr, new THREE.BoxGeometry(DW, 0.05, th + 0.03), white, 0, DH, 0);
    if (slide) {   // 다다미방 창호지 미닫이문: 옆으로 밀린다 (slide = 밀리는 쪽)
      const leaf = new THREE.Group(), p = shojiPanel(DW - 0.02, DH - 0.06, { cols: 3, rows: 6, board: 0.34, ghost: true }); p.position.set(a + 0.01, 0.03, 0.012); leaf.add(p); leaf.userData.keep = true; fr.add(leaf); doors.push({ leaf, x, z, v, a: 0, slide });
      [-0.3, 0.3].forEach(k => keeps.push(v ? { x: x + k, z, hw: 0.27, hd: DW / 2 - 0.04 } : { x, z: z + k, hw: DW / 2 - 0.04, hd: 0.27 })); return;
    }
    const leaf = new THREE.Group(), dm = real ? oakDoor() : new THREE.MeshLambertMaterial({ color: doorCol[i % doorCol.length], transparent: true, opacity: 0.72, depthWrite: false }), gold = std('#e2b65c', 0.3, { metalness: 0.7 }), W = DW - 0.09; leaf.position.set(a + 0.045, 0, 0);
    const pl = ghost(new THREE.Mesh(new THREE.BoxGeometry(W, DH - 0.05, 0.035), dm)); pl.position.set(W / 2, DH / 2 - 0.015, 0); leaf.add(pl);
    if (real) [-1, 1].forEach(k => { const m = std('#b9bdc2', 0.3, { metalness: 0.9 }); [[rbox(0.035, 0.14, 0.008, 0.003), W - 0.06, 0.95, k * 0.021], [rbox(0.12, 0.016, 0.014, 0.006), W - 0.1, 0.98, k * 0.05], [new THREE.BoxGeometry(0.014, 0.014, 0.03), W - 0.05, 0.98, k * 0.035]].forEach(([q, a2, b2, c2]) => { const o = new THREE.Mesh(q, m); o.position.set(a2, b2, c2); o.userData.ghost = true; leaf.add(o); }); });
    else [-1, 1].forEach(k => { const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), gold); kn.position.set(W - 0.07, 0.85, k * 0.045); kn.userData.ghost = true; leaf.add(kn); const hs = new THREE.Shape(); hs.moveTo(0, -0.09); hs.bezierCurveTo(-0.17, 0.02, -0.09, 0.13, 0, 0.05); hs.bezierCurveTo(0.09, 0.13, 0.17, 0.02, 0, -0.09); const ht = new THREE.Mesh(new THREE.ShapeGeometry(hs), rimM); ht.position.set(W / 2, 1.5, k * 0.019); if (k < 0) ht.rotation.y = Math.PI; ghost(ht).renderOrder = 3; leaf.add(ht); });
    leaf.userData.keep = true; fr.add(leaf); doors.push({ leaf, x, z, v, a: 0 }); [-0.3, 0.3].forEach(k => keeps.push(v ? { x: x + k, z, hw: 0.27, hd: DW / 2 - 0.04 } : { x, z: z + k, hw: DW / 2 - 0.04, hd: 0.27 }));
  });
  // 욕실: 욕조 · 세면대 · 거울
  if (home.bath) {
    const Q = spot(...home.bath), g = stand(Q, -1.1), B = 1.35, cx = B / 2 + 0.06, sx = B + 0.5; if (real) realTub(g); else {
    const tub = std('#fffdf9', 0.2), pk = std('#f9b4c3', 0.35), steel = std('#dfe5ec', 0.22, { metalness: 0.8 }), foam = std('#ffffff', 0.9);
    const rim = new THREE.Shape(); const rr = (s, a, b, r) => { s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
    rr(rim, B / 2, 0.36, 0.3); rim.holes.push(rr(new THREE.Path(), B / 2 - 0.07, 0.29, 0.24)); put(g, new THREE.ExtrudeGeometry(rim, { depth: 0.44, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 }), tub, cx, 0.08, 0.42).rotation.x = -Math.PI / 2;
    const wt = new THREE.Mesh(new THREE.ShapeGeometry(rr(new THREE.Shape(), B / 2 - 0.05, 0.31, 0.25)), std('#9fdcf0', 0.12)); wt.rotation.x = -Math.PI / 2; wt.position.set(cx, 0.42, 0.42); g.add(wt);
    const r = (i) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; for (let i = 0; i < 26; i++) put(g, new THREE.SphereGeometry(0.035 + r(i) * 0.05, 12, 8), foam, cx - 0.5 + r(i + 40) * 0.75, 0.43, 0.24 + r(i + 80) * 0.36);
    [[-0.5, 0.2], [0.5, 0.2], [-0.5, 0.62], [0.5, 0.62]].forEach(([a, b]) => put(g, new THREE.SphereGeometry(0.05, 14, 10), pk, cx + a, 0.045, b)); put(g, cyl(0.016, 0.016, 0.2, 12), steel, cx + 0.42, 0.62, 0.1); put(g, new THREE.TorusGeometry(0.05, 0.015, 10, 18, Math.PI), steel, cx + 0.42, 0.72, 0.15, [0, Math.PI / 2, 0]);
    put(g, rbox(0.56, 0.5, 0.4, 0.03), std('#a5dcc9', 0.4), sx, 0.27, 0.22); put(g, rbox(0.6, 0.05, 0.45, 0.02), tub, sx, 0.545, 0.235); put(g, cyl(0.16, 0.12, 0.07, 30), tub, sx, 0.6, 0.25); put(g, cyl(0.135, 0.135, 0.004, 28), std('#9fdcf0', 0.12), sx, 0.633, 0.25); put(g, cyl(0.012, 0.012, 0.17, 10), steel, sx, 0.65, 0.07); put(g, new THREE.SphereGeometry(0.022, 14, 10), pk, sx - 0.13, 0.42, 0.425); put(g, new THREE.SphereGeometry(0.022, 14, 10), pk, sx + 0.13, 0.42, 0.425);
    put(g, cyl(0.27, 0.27, 0.03, 40), pk, sx, 1.15, 0.02, [Math.PI / 2, 0, 0]); put(g, cyl(0.225, 0.225, 0.034, 40), std('#eaf4fb', 0.06, { metalness: 0.6 }), sx, 1.15, 0.022, [Math.PI / 2, 0, 0]);
    }
    solid(Q, cx - 1.1, 0.42, B / 2 + 0.03, 0.4); solid(Q, sx - 1.1, 0.23, 0.31, 0.24); block(Q, -1.1, 1.1, 0, 1.45); parts.sink = { ...pt(Q, sx - 1.1, 0.23), r: Q.r };
  }
  // 변기 (유나가 앉아 쉬를 하고 손을 씻는다: RoomGame 의 'wc'). 작은 집은 화장실에 세면대도 같이
  {
    const g = new THREE.Group(), tub = std('#fffdf9', 0.2), pk = std('#f9b4c3', 0.35), mint = paint('#a5dcc9', 0.45), steel = std('#dfe5ec', 0.22, { metalness: 0.8 }), water = std('#9fdcf0', 0.12);
    if (real) realBath({ tub, pk, mint, water });
    const Q = home.wc ? spot(home.wc[0], home.wc[1]) : { x: home.toilet[0], z: home.toilet[1], r: home.toilet[2] * Math.PI / 180 }, W = home.wc ? home.wc[2] : 0, tx = home.wc ? -W / 2 + 0.34 : 0, { x: wx, z: wz } = pt(Q, tx, 0), rot = Q.r; g.position.set(wx, 0, wz); g.rotation.y = rot; root.add(g);
    put(g, rbox(0.42, 0.36, 0.17, 0.045), tub, 0, 0.52, 0.11); put(g, rbox(0.45, 0.05, 0.2, 0.02), pk, 0, 0.72, 0.11); put(g, cyl(0.03, 0.03, 0.02, 18), steel, 0, 0.753, 0.11);
    put(g, cyl(0.13, 0.15, 0.2, 28), tub, 0, 0.1, 0.36).scale.z = 1.25; put(g, cyl(0.2, 0.13, 0.16, 32), tub, 0, 0.26, 0.4).scale.z = 1.2; put(g, rbox(0.3, 0.3, 0.2, 0.04), tub, 0, 0.19, 0.17);
    const seat = put(g, new THREE.TorusGeometry(0.15, 0.042, 12, 36), pk, 0, 0.35, 0.41, [Math.PI / 2, 0, 0]); seat.scale.set(1, 1.2, 0.6); put(g, cyl(0.125, 0.125, 0.004, 28), water, 0, 0.335, 0.41).scale.z = 1.2;
    const lid = put(g, cyl(0.19, 0.19, 0.03, 32), pk, 0, 0.56, 0.225, [Math.PI / 2 - 0.12, 0, 0]); lid.scale.z = 1.12;
    put(g, cyl(0.055, 0.055, 0.1, 20), std('#ffffff', 0.95), 0.33, 0.55, 0.07, [0, 0, Math.PI / 2]); put(g, rbox(0.14, 0.02, 0.05, 0.008), steel, 0.33, 0.62, 0.03);
    const at = (z) => ({ x: wx + Math.sin(rot) * z, z: wz + Math.cos(rot) * z });
    parts.toilet = { g, ...at(0.34), r: rot, w: 0.46, d: 0.68 }; solid(Q, tx, 0.32, 0.24, 0.32);
    if (home.wc) {
      const sx = W / 2 - 0.29, s = stand(Q, sx);
      put(s, rbox(0.46, 0.5, 0.36, 0.03), mint, 0, 0.27, 0.2); put(s, rbox(0.5, 0.05, 0.42, 0.02), tub, 0, 0.545, 0.22); put(s, cyl(0.15, 0.11, 0.07, 30), tub, 0, 0.6, 0.23); put(s, cyl(0.127, 0.127, 0.004, 28), water, 0, 0.634, 0.23); put(s, cyl(0.012, 0.012, 0.17, 10), steel, 0, 0.65, 0.06); put(s, cyl(0.01, 0.01, 0.1, 10), steel, 0, 0.73, 0.1, [Math.PI / 2, 0, 0]);
      [-0.1, 0.1].forEach(x => put(s, new THREE.SphereGeometry(0.02, 14, 10), pk, x, 0.4, 0.385)); put(s, cyl(0.22, 0.22, 0.03, 40), pk, 0, 1.15, 0.02, [Math.PI / 2, 0, 0]); put(s, cyl(0.18, 0.18, 0.034, 40), std('#eaf4fb', 0.06, { metalness: 0.6 }), 0, 1.15, 0.022, [Math.PI / 2, 0, 0]);
      put(s, cyl(0.035, 0.04, 0.1, 18), std('#ffd878', 0.4), 0.18, 0.62, 0.12); put(s, new THREE.SphereGeometry(0.022, 12, 8), tub, 0.18, 0.68, 0.12);
      solid(Q, sx, 0.22, 0.26, 0.23); parts.sink = { ...pt(Q, sx, 0.22), r: Q.r }; block(Q, -W / 2, W / 2, 0, 1.42);
    }
  }
  // 실내 수영장
  if (villa) parts.water = villaPool({ root, home, solids }); else if (home.pool) {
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
    const Q = spot(...home.fireplace), g = stand(Q); if (real) parts.fire = realFire(g, h); else {
    const brick = await skinMat('brick', 1, 1), dark = std('#17120f', 1), shelf = woodMat('#f0cfa2');
    put(g, new THREE.BoxGeometry(1.5, h, 0.34), brick, 0, h / 2, 0.17).userData.keep = true; put(g, new THREE.BoxGeometry(0.8, 0.66, 0.02), dark, 0, 0.42, 0.342); put(g, new THREE.BoxGeometry(1.7, 0.09, 0.5), std('#6f6a64', 0.8), 0, 0.045, 0.25);
    put(g, rbox(1.72, 0.1, 0.46, 0.015), shelf, 0, 1.16, 0.23);
    [-0.12, 0.1, 0].forEach((dx, i) => put(g, cyl(0.045, 0.05, 0.5, 10), std('#4a3122', 1), dx * 0.5, 0.17 + (i === 2 ? 0.09 : 0), 0.38 + dx * 0.25, [0, i * 0.2, Math.PI / 2]));
    const fl = canvasTex(128, 128, (c, q) => { [['#ff7a1a', 1], ['#ffb52e', 0.72], ['#fff1a8', 0.4]].forEach(([k, s]) => { c.fillStyle = k; c.beginPath(); c.moveTo(q / 2 - 56 * s, q); c.bezierCurveTo(q / 2 - 62 * s, q - 60 * s, q / 2 - 20 * s, q - 60 * s, q / 2 - 12 * s, q - 122 * s); c.bezierCurveTo(q / 2 + 8 * s, q - 80 * s, q / 2 + 22 * s, q - 92 * s, q / 2 + 26 * s, q - 104 * s); c.bezierCurveTo(q / 2 + 34 * s, q - 60 * s, q / 2 + 64 * s, q - 50 * s, q / 2 + 54 * s, q); c.fill(); }); }, { repeat: false });
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.42), new THREE.MeshBasicMaterial({ map: fl, transparent: true, depthWrite: false, toneMapped: false })); fire.position.set(0, 0.42, 0.4); g.add(fire); parts.fire = fire; } parts.fire.userData.keep = true; { const p = pt(Q, 0, 0.75); parts.firePos = new THREE.Vector3(p.x, 0.6, p.z); }
    solid(Q, 0, 0.25, 0.86, 0.27); block(Q, -0.9, 0.9, 0, 1.45);
  }

  if (jp) japan({ home, root, h, solids, block });
  if (real) smallThings({ back, left, right, home, yard });
  boxUV(root);
  if (real) [...root.children].forEach(q => { if (q.isGroup && !q.userData.keep && !Object.values(sides).some(s => s.g === q) && !q.children.some(c => c.userData.keep)) mergeStatic(q); });   // 부엌·욕실 조각을 재질별로 한 덩어리로
  // 창밖 풍경: 창에서 떨어진 곳에 세운 사진 (보는 방향이 바뀌면 살짝 다르게 보인다)
  const views = [];
  const city = home.view === 'city', [dayT, nightT] = city ? [cityTex(false), cityTex(true)] : [await loadTex(`view_${home.view}.jpg`, { srgb: true }), null];
  const darkT = look && dayT ? litNight(dayT.image, look.trees ? 0 : 5200) : null;   // 밤에는 건물 창에 불이 켜진 사진
  const addView = (side, len) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.9, look ? look.H : yard ? 4 : city ? Math.min(9, len * 0.95) : len * 0.475 * 1.9), new THREE.MeshBasicMaterial({ map: dayT, toneMapped: false }));
    const y = look ? look.y : yard ? 0.55 : city ? 0.25 - Math.min(9, len * 0.95) * 0.21 : real ? 0.85 : home.view === 'binnenalster' ? 0.9 : home.view === 'beach' ? 1.3 : 1.1;
    if (side === 'b') m.position.set(0, y, -d / 2 - 1.6); else { m.position.set(-w / 2 - 1.6, y, 0); m.rotation.y = Math.PI / 2; m.material.map = dayT && dayT.clone(); if (m.material.map) { if (yard) m.material.map.repeat.x = len * 1.9 / 9.8; m.material.map.offset.x = 0.45; m.material.map.needsUpdate = true; } }
    if (look && m.material.map) { const t = side === 'b' ? m.material.map : m.material.map, r = len * 1.9 / (look.H * 2.25); t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.x = r; t.offset.x = side === 'b' ? look.u - (0.5 + look.x / (len * 1.9)) * r : look.l || 0; t.needsUpdate = true; if (darkT) { const k = darkT.clone(); k.wrapS = THREE.MirroredRepeatWrapping; k.repeat.copy(t.repeat); k.offset.copy(t.offset); k.needsUpdate = true; m.userData.lit = [t, k]; } }   // look: 사진 높이 H·가운데 y, 창 x 에 사진의 u 자리가 오게
    views.push(m); return m;
  };
  if (yard && dayT) { dayT.wrapS = THREE.MirroredRepeatWrapping; dayT.repeat.x = w * 1.9 / 9.8; dayT.needsUpdate = true; } else if (real && dayT && !look) dayT.repeat.x = 2;   // 아파트 단지 사진을 조금 멀리 보이게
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
  const roof = (x0, z0, x1, z1) => { const ceil = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.05, z1 - z0), shade); ceil.position.set((x0 + x1) / 2, h + 0.03, (z0 + z1) / 2); ceil.castShadow = true; ceil.renderOrder = -3; root.add(ceil); }, X0 = -w / 2 - T, Z0 = -d / 2 - T;
  const open = yard || (villa && deck); if (open) { roof(X0, Z0, w / 2 + 6 - T, open.r[1]); roof(X0, open.r[1], open.r[0], d / 2 + 6 - T); } else if (deck) { roof(X0, deck.r[3], w / 2 + 6 - T, d / 2 + 6 - T); roof(deck.r[2], Z0, w / 2 + 6 - T, deck.r[3]); } else roof(X0, Z0, w / 2 + 6 - T, d / 2 + 6 - T);   // 마당 위는 열어 둔다
  // 벽 밑·모서리 그늘
  const ao = canvasTex(8, 64, (c, q, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, 'rgba(40,25,15,0)'); g.addColorStop(1, 'rgba(40,25,15,0.42)'); c.fillStyle = g; c.fillRect(0, 0, q, hh); }, { repeat: false });
  const aoM = new THREE.MeshBasicMaterial({ map: ao, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const strip = (len, wid, pos, rot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), aoM); m.position.set(...pos); m.rotation.set(...rot); m.renderOrder = 1; root.add(m); };
  strip(w, 0.5, [0, 0.003, -d / 2 + 0.25], [-Math.PI / 2, 0, Math.PI]); strip(d, 0.5, [-w / 2 + 0.25, 0.003, 0], [-Math.PI / 2, 0, -Math.PI / 2]);
  if (real) floorShade(home, root);
  [back, left, front, right].forEach(g => mergeStatic(g)); root.updateMatrixWorld(true);

  // 벽지·바닥 바꾸기
  const setSkin = async (part, id) => {
    if (part === 'floor') { const m = await skinMat(id, w, d); if (real && m.roughnessMap) { m.roughness = 0.62; m.envMapIntensity = 1.25; } if (real && id === 'marble') { m.color.setRGB(1.5, 1.62, 1.95); m.roughness = 0.45; }   // 실사 집의 대리석은 밝은 아이보리로
    freeSkin(floor.material); floor.material = m; return; }
    await Promise.all(parts.wall.map(async ({ m, len, dim, shade: sh }) => { const mt = await skinMat(id, len, h); if (real) { soften(mt, id); mt.aoMap = sh; } if (dim) { mt.emissive.copy(mt.color); mt.emissiveMap = mt.map; mt.emissiveIntensity = parts.night ? 0.04 : real ? 0.16 : 0.3; }   // 해를 등진 벽이 어둡지 않게
      freeSkin(m.material[0]); m.material = [mt, cap]; }));
    await Promise.all(parts.div.map(async ({ m, L, H }) => { const q = await skinMat(id, L, H), o = m.material[4]; if (real) soften(q, id); const mt = new THREE.MeshLambertMaterial({ map: q.map, color: q.color, transparent: true, opacity: 0.5, depthWrite: false }); q.map = null; freeSkin(q); if (o !== veil) freeSkin(o); m.material = [rimM, rimM, rimM, rimM, mt, mt]; }));
  };
  const glow = deck ? nightGlow(root, home, deck.r) : null, pglow = villa ? poolGlow(root, home) : null;
  const setNight = (on) => {
    if (glow) glow.visible = on; if (pglow) pglow.visible = on;
    parts.night = on; parts.wall.forEach(({ m, dim }) => { if (dim) m.material[0].emissiveIntensity = on ? 0.04 : real ? 0.16 : 0.3; });
    views.forEach(m => { const mm = m.material; if (nightT) mm.map = on ? nightT : dayT; const L = m.userData.lit; if (L) mm.map = L[on ? 1 : 0]; mm.color.set(on && !nightT && !L ? '#26304a' : '#ffffff'); mm.needsUpdate = true; });
  };
  // 카메라가 바라보는 방향(yaw)에 맞춰 앞을 가리는 바깥벽을 비치게. 바뀌면 true
  const setView = (yaw) => {
    let ch = false; Object.values(sides).forEach(q => { const see = q.out[0] * Math.sin(yaw) + q.out[1] * Math.cos(yaw) < 0.06; if (see === q.see) return; q.see = see; ch = true; q.g.visible = see; q.thin.visible = q.rim.visible = !see; }); return ch;
  };
  const dispose = () => { wipe(root); if (darkT) { darkT.dispose(); darkT.image.width = darkT.image.height = 1; } dropYard(); };
  return { root, solids, keeps, blocks, sides, doors, setView, setSkin, setNight, fire: parts.fire, water: parts.water, toilet: parts.toilet, sink: parts.sink, firePos: parts.firePos, dispose };
}
