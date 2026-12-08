// 🚀 유나의 모험 성능: 움직이지 않는 장식(꽃밭 · 세워 둔 차 등)을 재질 색별로 한 덩어리로 합친다
//  - 물체 수천 개를 따로 그리면 아이패드에서 프레임마다 그리기 호출이 수천 번이라 버벅인다 → 같은 모양 재질끼리 메시 하나로
//  - 합친 뒤에는 원래 메시를 지우므로, 나중에 하나하나 움직이거나 숨기거나 누르는(userData.tap) 물체에는 쓰지 말 것
//  - addTap 처럼 자식에게 userData 를 붙이는 일은 합친 다음에 한다
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const matKey = (m) => [m.type, m.color ? m.color.getHexString() : '', m.emissive ? m.emissive.getHexString() : '', m.map ? m.map.uuid : '', m.transparent ? m.opacity : 1, m.side, m.depthWrite, m.flatShading ? 1 : 0, m.vertexColors ? 1 : 0].join('|');

// root 아래 메시를 합쳐 root 의 자식으로 넣는다. 그림자는 '던지는 것' · '안 던지는 것'을 따로 묶는다
//  기본은 '같은 재질 객체'끼리만 합친다 (차 전조등처럼 나중에 재질 색을 바꾸는 것도 그대로 동작)
//  byColor: 재질을 메시마다 새로 만든 장식(꽃 등)은 색이 같으면 합친다 — 나중에 재질을 바꾸지 않는 것에만
export function mergeStatic(root, { minCount = 2, byColor = false } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), rel = new THREE.Matrix4();
  const groups = new Map(), victims = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.keep || Array.isArray(o.material)) return;
    for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return;   // 숨겨 둔 것은 그대로 (나중에 켜질 수 있음)
    rel.multiplyMatrices(inv, o.matrixWorld);
    if (rel.determinant() < 0) return;   // 뒤집힌 크기는 면 방향이 바뀌므로 건너뜀
    const m = o.material, hasMap = !!m.map, key = (byColor ? matKey(m) : m.uuid) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal' && !(k === 'uv' && hasMap)) g.deleteAttribute(k); });
    if (!g.attributes.normal) g.computeVertexNormals();
    if (hasMap && !g.attributes.uv) return;
    g.morphAttributes = {}; g.clearGroups();
    g.applyMatrix4(rel);
    if (!groups.has(key)) groups.set(key, { mat: m, cast: o.castShadow, recv: o.receiveShadow, geos: [], srcs: [] });
    const G = groups.get(key); G.geos.push(g); G.srcs.push(o);
  });
  let made = 0, removed = 0;
  groups.forEach(G => {
    if (G.geos.length < minCount) { G.geos.forEach(g => g.dispose()); return; }
    const geo = mergeGeometries(G.geos, false); G.geos.forEach(g => g.dispose());
    if (!geo) return;
    const mesh = new THREE.Mesh(geo, G.mat); mesh.castShadow = G.cast; mesh.receiveShadow = G.recv;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix(); root.add(mesh); made++;
    victims.push(...G.srcs); removed += G.srcs.length;
  });
  victims.forEach(o => { if (o.parent) o.parent.remove(o); });
  return { made, removed };
}
