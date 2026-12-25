// 유나의 방 3D 모형이 함께 쓰는 재질·모양 도우미
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TEX = '/room/tex/';
const texCache = new Map();
export const loadTex = (file, { srgb = false, repeat = true } = {}) => {
  const key = file + srgb;
  if (!texCache.has(key)) {
    texCache.set(key, new Promise((res) => {
      new THREE.TextureLoader().load(TEX + file, t => {
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4; res(t);
      }, undefined, () => { texCache.delete(key); res(null); });
    }));
  }
  return texCache.get(key);
};
export const canvasTex = (w, h, draw, { srgb = true, repeat = true } = {}) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
};
export const rnd = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };

// ── 재질 ──
let weave = null;
const weaveTex = () => weave || (weave = canvasTex(128, 128, (c, w, h) => {   // 천 짜임 (요철)
  const r = rnd(5);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = ((x + y) / 4) % 2 ? 150 : 95; c.fillStyle = `rgb(${v + r() * 50 | 0},0,0)`.replace(/,0,0\)/, (m, i, s) => { const n = s.match(/\d+/)[0]; return `,${n},${n})`; }); c.fillRect(x, y, 4, 4); }
}, { srgb: false }));
export const std = (color, rough = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...o });
export const fabric = (color, o = {}) => std(color, 0.95, { bumpMap: weaveTex(), bumpScale: 0.8, ...o });
let grain = null;   // 밝은 나뭇결 (연하게)
const grainTex = () => grain || (grain = canvasTex(256, 256, (c, w, h) => { const r = rnd(33); c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const y = r() * h, a = r() * 7; c.strokeStyle = `rgba(176,128,80,${0.06 + r() * 0.13})`; c.lineWidth = 0.6 + r() * 2.2; c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / w * Math.PI * 2 + a) * 2.5); c.stroke(); } }));
export const woodMat = (tint = '#ffffff') => std(tint, 0.55, { map: grainTex() });

// ── 모양 도우미 ──
export const put = (g, geo, mat, x = 0, y = 0, z = 0, rot) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
export const rbox = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
export const cyl = (r1, r2, h, n = 24) => new THREE.CylinderGeometry(r1, r2, h, n);
// 푹신한 상자: 모서리를 둥글리고 위를 부풀리고 잔주름을 넣는다 (원점 = 가운데)
export function soft(w, h, d, { r = 0.06, puff = 0.03, wrinkle = 0.004, seed = 1, seg = 22 } = {}) {
  let g = new THREE.BoxGeometry(w, h, d, seg, 6, Math.max(8, Math.round(seg * d / w)));
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
  r = Math.min(r, w / 2, h / 2, d / 2);
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    q.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    n.copy(v).sub(q); if (n.lengthSq() > 1e-9) { n.normalize().multiplyScalar(r); v.copy(q).add(n); }
    const ex = 1 - Math.pow(Math.abs(2 * v.x / w), 4), ez = 1 - Math.pow(Math.abs(2 * v.z / d), 4), a = seed * 1.7;
    v.y += Math.sign(v.y) * puff * Math.max(0, ex) * Math.max(0, ez) * Math.abs(2 * v.y / h);
    const wr = Math.sin(v.x * 17 + v.z * 9 + a) * Math.sin(v.z * 13 - v.x * 6 + a * 2) + 0.6 * Math.sin(v.x * 31 - v.z * 23 + a);
    v.y += wr * wrinkle * (v.y > 0 ? 1 : 0.2); v.x += wr * wrinkle * 0.5; v.z += wr * wrinkle * 0.5;
    p.setXYZ(i, v.x, v.y, v.z); uv[i * 2] = (v.x + v.y * 0.7) * 6; uv[i * 2 + 1] = (v.z + v.y * 0.7) * 6;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
