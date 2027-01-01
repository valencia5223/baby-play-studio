// 🖼️ GLB 모형 불러오기 + 겉그림 원본 보관
//  아이패드는 그래픽 메모리가 모자라면 풀어 둔 그림(ImageBitmap)까지 지운다. 그 뒤에 같은 그림을 다시 올리면 새까맣게 나오므로
//  (유나·동물·가구가 검게 변하던 문제) 압축된 원본(blob, 작음)을 들고 있다가 freshImages() 로 새로 풀어 입힌다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const raw = new WeakMap(), SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'], loader = new GLTFLoader();   // raw: 그림(Source) → 원본
export async function loadGLB(url) {
  const g = await loader.loadAsync(url), P = g.parser, J = P.json;
  try {
    await Promise.all([...P.associations].map(async ([t, a]) => {
      if (!t.isTexture || a.textures == null || raw.has(t.source)) return; const d = J.textures[a.textures], im = J.images[Object.values(d.extensions || {}).find(e => e.source != null)?.source ?? d.source];
      if (im && im.bufferView != null) raw.set(t.source, new Blob([await P.getDependency('bufferView', im.bufferView)], { type: im.mimeType }));
    }));
  } catch (e) { console.warn('겉그림 원본을 못 챙겼어요', url, e); }
  return g;
}
const viaImage = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
const unpack = async (blob, old) => {
  if (typeof ImageBitmap !== 'undefined' && old instanceof ImageBitmap) return createImageBitmap(blob, { colorSpaceConversion: 'none' });
  const u = URL.createObjectURL(blob); setTimeout(() => URL.revokeObjectURL(u), 30000); return viaImage(u);
};
// roots 안의 겉그림을 모두 원본에서 새로 풀어 다시 올린다
export async function freshImages(roots) {
  const by = new Map(); roots.forEach(r => r && r.traverse(o => [].concat(o.material || []).forEach(m => SLOTS.forEach(k => { const t = m[k]; if (!t || !t.source || !t.source.data || t.isRenderTargetTexture) return; if (!by.has(t.source)) by.set(t.source, new Set()); by.get(t.source).add(t); }))));
  await Promise.all([...by].map(async ([s, list]) => {
    const old = s.data, b = raw.get(s); try {
      const img = b ? await unpack(b, old) : old instanceof HTMLImageElement && /^(https?:)?\/|^http/.test(old.src) ? await viaImage(old.src) : null;
      if (img) { s.data = img; if (old.close) old.close(); }
    } catch (e) { console.warn('겉그림을 다시 못 풀었어요', e); return; }
    s.needsUpdate = true; list.forEach(t => { t.dispose(); t.needsUpdate = true; });   // 지워진 그림으로 한 번 그렸으면 칸이 엉뚱한 크기로 굳어 있어서 칸까지 새로 만든다
  }));
}
// 모형이 새까맣게 그려지는지 작은 그림으로 찍어 본다
export function isBlack(renderer, scene, root) {
  const rt = new THREE.WebGLRenderTarget(24, 24), box = new THREE.Box3().setFromObject(root), c = box.getCenter(new THREE.Vector3()), h = Math.max(0.3, box.max.y - box.min.y) / 2, cam = new THREE.OrthographicCamera(-h, h, h, -h, 0.01, 8), px = new Uint8Array(24 * 24 * 4), bg = scene.background, old = [];
  cam.position.set(c.x + 2, c.y + 1.2, c.z + 2); cam.lookAt(c); cam.layers.set(5); scene.traverse(o => { if (o.isLight) { old.push([o, o.layers.mask]); o.layers.enable(5); } }); root.traverse(o => { old.push([o, o.layers.mask]); o.layers.enable(5); });
  const need = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; scene.background = null; renderer.setRenderTarget(rt); renderer.setClearColor('#000000', 0); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, 24, 24, px); renderer.setRenderTarget(null);
  scene.background = bg; renderer.shadowMap.needsUpdate = need; old.forEach(([o, m]) => { o.layers.mask = m; }); rt.dispose();
  let n = 0, lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) { n++; if (Math.max(px[i], px[i + 1], px[i + 2]) > 6) lit++; }
  isBlack.last = [n, lit]; return n > 20 && lit < n * 0.35;
}
