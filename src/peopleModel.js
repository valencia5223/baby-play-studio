// 👨‍👩‍👧 사람 3D 모형 (public/room/yuna.glb · public/room/people/): 유나 · 엄마 · 아빠 · 선생님 · 어린이집 친구 · 동물 친구
//  - makeYuna()·makeParent()(AdventureGame), makeKid()(friendModels) 의 뼈대 { root, legs, arms, head } 를 그대로 조종하면 sync() 가 새 모형의 뼈를 같은 자세로 맞춘다
//    → 화면을 그리기 직전에 sync(상태, 시각) 을 부를 것. 불러오는 동안이나 실패했을 때는 예전 모형이 그대로 보인다
//  - 아이들은 유나 몸·얼굴을 같이 쓰고 옷 그림(kid_<id>.webp)과 머리 모양(hair.glb 의 hair_<이름>)만 다르다. 동물 친구는 머리만 인형 머리
//  - fit: 어깨·엉덩이·머리 자리를 새 모형에 맞춘다 (모자·신발을 씌우거나 손을 맞잡는 곳에서) · lambert: 가벼운 재질
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const DOWN = new THREE.Vector3(0, -1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), ONE = new THREE.Vector3(1, 1, 1);
const DIR = '/room/people/', cache = new Map(), done = new Map();
const keep = (key, make) => { if (!cache.has(key)) cache.set(key, make().then(v => { done.set(key, v); return v; }, e => { cache.delete(key); throw e; })); return cache.get(key); };
const glb = (url) => keep(url, async () => (await new GLTFLoader().loadAsync(url)).scene);
const pic = (url) => keep(url, async () => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
const YUNA = '/room/yuna.glb', HAIR = DIR + 'hair.glb';

// obj(뼈가 든 모형)를 y(예전 뼈대)에 입힌다
function wear(y, obj, { size = 1, fit = false, lambert = false, cast = false }) {
  const box = new THREE.Group(), adult = !y.legs[0].p, body = y.body || y.root;
  obj.scale.multiplyScalar(size); box.add(obj); box.updateMatrixWorld(true);
  const swap = new Map(), mat = (m) => { if (!lambert) return m; if (!swap.has(m)) { const q = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, vertexColors: m.vertexColors, side: m.side, alphaTest: m.alphaTest }); swap.set(m, q); } return swap.get(m); };
  const B = {}; obj.traverse(o => { if (o.isBone) B[o.name.replace('Bip01_', '')] = o; if (o.isMesh) { o.material = mat(o.material); o.frustumCulled = false; o.castShadow = cast && o.isSkinnedMesh; o.raycast = () => {}; if (o.material.map) o.material.map.anisotropy = 4; } });
  const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion()), wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const face = {}; ['open', 'happy', 'blink'].forEach(n => { const f = obj.getObjectByName(n); if (f) face[n] = f; });
  const legG = y.legs.map(l => l.p || l), HIP = legG[0].position.y;   // 예전 모형의 엉덩이 높이
  // 뼈마다 '처음 자세'를 적어 둔다. 0 = 화면에서 왼쪽(x 음수, 오른팔·오른다리)
  const arms = ['R', 'L'].map(s => { const up = B[`${s}_UpperArm`], lo = B[`${s}_Forearm`], ha = B[`${s}_Hand`]; const d1 = wp(lo).sub(wp(up)).normalize(), d2 = wp(ha).sub(wp(lo)).normalize(); return { up, lo, len: wp(up).distanceTo(wp(lo)) + wp(lo).distanceTo(wp(ha)), at: wp(up), a: new THREE.Quaternion().setFromUnitVectors(d1, DOWN).multiply(wq(up)), b: new THREE.Quaternion().setFromUnitVectors(d2, DOWN).multiply(wq(lo)) }; });
  const legs = ['R', 'L'].map(s => { const up = B[`${s}_Thigh`], lo = B[`${s}_Calf`], ft = B[`${s}_Foot`]; return { up, lo, ft, at: wp(up), foot: wp(ft), rest: ft.matrixWorld.clone().invert(), a: wq(up), b: wq(lo), c: wq(ft) }; });
  const head = { b: B.Head, q: wq(B.Head) }, hip = legs[1].at.y, hd = obj.getObjectByName('head');
  if (fit) {
    y.arms.forEach((a, i) => a.position.copy(arms[i].at)); legG.forEach((l, i) => l.position.copy(legs[i].at)); const old = adult ? 0.14 : 0.206;
    if (hd) { y.head.position.copy(wp(hd)); y.head.scale.setScalar(hd.getWorldScale(new THREE.Vector3()).x * 12.7 / old); } else { y.head.position.copy(wp(B.Head)); y.head.position.y += 0.08; y.head.scale.setScalar(0.78); }
  }
  y.arm = arms[0].len; y.straight = [0, 0];   // 팔 길이(어깨~손목) · 1 이면 그 팔은 굽히지 않는다 (맞잡은 손)
  const inv = new THREE.Quaternion(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), rootQ = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3();
  const put = (bone, want) => { bone.parent.getWorldQuaternion(inv); bone.quaternion.copy(inv.invert().multiply(rootQ).multiply(want)); bone.updateMatrixWorld(true); };   // want = 모형 기준 방향
  if (y.olds) y.olds.forEach(o => { o.visible = false; }); else y.root.traverse(o => { if (o.isMesh) o.visible = false; }); y.legs.forEach(l => { if (l.foot) l.foot = { visible: false }; });
  y.root.add(box); y.box = box; let wink = 2;
  y.sync = (A = {}, t = 0) => {
    const l0 = legG[0].rotation.x, l1 = legG[1].rotation.x, sit = THREE.MathUtils.clamp((-Math.min(l0, l1) - 0.75) / 0.35, 0, 1), act = A.mode === 'act';
    const zz = act && A.kind === 'sleep', deep = act && A.act && !A.act.it.rock && A.act.d > 0.6;   // 깊은 소파에서는 다리를 뻗고, 의자에서는 무릎을 굽힌다
    box.position.set(0, zz ? -0.03 : (HIP + 0.02 - hip) * sit + (A.up || 0), -(A.sink || 0)); if (A.tilt) box.rotation.x = A.tilt; if (y.body) { box.rotation.copy(body.rotation); box.scale.y = body.scale.y; }
    y.root.updateWorldMatrix(true, true); box.getWorldQuaternion(rootQ);
    arms.forEach((a, i) => { const s = i ? 1 : -1, k = 1 - y.straight[i]; q2.copy(y.arms[i].quaternion).multiply(q.setFromAxisAngle(Z, s * 0.10 * k)); put(a.up, q3.copy(q2).multiply(a.a)); q2.multiply(q.setFromAxisAngle(X, -0.30 * k)); put(a.lo, q3.copy(q2).multiply(a.b)); });
    legs.forEach((l, i) => {
      const g = legG[i], r = g.rotation.x, bend = r < -0.75 ? THREE.MathUtils.clamp((-r - 0.75) / 0.6, 0, 1) * (deep ? 0.12 : 1.15) : Math.max(0, r) * 0.9 + 0.04;
      put(l.up, q3.copy(g.quaternion).multiply(l.a)); q2.copy(g.quaternion).multiply(q.setFromAxisAngle(X, bend)); put(l.lo, q3.copy(q2).multiply(l.b)); if (zz) q2.multiply(q.setFromAxisAngle(X, 1.05)); put(l.ft, q3.copy(q2).multiply(l.c));
      const sh = y.legs[i].shoe; if (sh && sh.parent !== l.ft) { l.ft.add(sh); M.compose(new THREE.Vector3(l.foot.x, 0.002, l.foot.z + 0.022), new THREE.Quaternion(), new THREE.Vector3().copy(ONE).multiplyScalar(size * 0.92)).premultiply(l.rest); M.decompose(sh.position, sh.quaternion, sh.scale); }
    });
    if (A.floor != null && sit > 0) {   // 쪼그려 앉을 때 발이 바닥 아래로 들어가지 않게
      const low = Math.min(...legs.map(l => l.ft.getWorldPosition(P).y)) - legs[0].foot.y - A.floor; if (low < 0) { box.position.y -= low; box.updateMatrixWorld(true); }
    }
    y.sitK = sit; if (y.onSync) y.onSync(sit, l0 - l1);   // 치마 (yunaClothes)
    put(head.b, q3.copy(y.head.quaternion).multiply(head.q));
    if (!face.open) return;
    const joy = A.happy > 0 || A.dance > 0 || A.kind === 'slide' && act; if (t > wink + 0.14 || wink > t + 9) wink = t + 2 + Math.random() * 3;
    const f = zz || A.asleep ? 'blink' : joy ? 'happy' : t > wink ? 'blink' : 'open'; for (const k in face) face[k].visible = k === f;
  };
  return y;
}

export const dressYuna = async (y, o = {}) => wear(y, clone(await glb(YUNA)), { size: 1.28, ...o });   // 1.28 = 가구에 맞춘 크기

// 엄마(mom) · 아빠(dad) · 선생님(teacher). 미리 불러 두면(loadParents) wearParent 로 바로 입힌다
export const dressParent = async (p, kind, o = {}) => wear(p, clone(await glb(DIR + kind + '.glb')), o);
export const figure = async (id) => clone(await glb(id === 'yuna' ? YUNA : DIR + id + '.glb'));   // 뼈대만 따로 쓰는 곳 (radishPeople)
export const loadParents = () => Promise.all(['mom', 'dad'].map(k => glb(DIR + k + '.glb'))).catch(() => null);
export const wearParent = (p, kind, o = {}) => { const s = done.get(DIR + kind + '.glb'); return s ? wear(p, clone(s), o) : null; };

const BOYS = { hyeongeun: 'boyA', hyeonbin: 'boyB', junwoo: 'boyC' }, TONE = { hyeonbin: '#f6cfb8', junwoo: '#f8d3bd', jiyu: '#fde0d0', soyul: '#fbd6c2' };   // 머리 모양 · 살빛 (기본 #fbd9c6)
const SHAPE = { hyeongeun: [1.03, 0.98], hyeonbin: [0.97, 1.02], junwoo: [1.0, 1.0], sarang: [1.02, 0.97], jiyu: [0.96, 1.0], soyul: [0.98, 1.03], yewon: [1.0, 0.99] };
const ratio = (a, b) => { const p = new THREE.Color(a), q = new THREE.Color(b); return new THREE.Color(p.r / q.r, p.g / q.g, p.b / q.b); };
// 어린이집 친구 · 동물 친구. plush: 동물 머리를 만드는 함수(friendModels 의 plushHead)
export async function dressKid(k, f, { plush, ...o } = {}) {
  const [base, hair, map] = await Promise.all([glb(YUNA), f.animal ? null : glb(HAIR), pic(`${DIR}kid_${f.id}.webp`)]), obj = clone(base), own = new Map(), hd = obj.getObjectByName('head');
  const mat = (m, fn) => { if (!own.has(m)) { const q = m.clone(); fn(q); own.set(m, q); } return own.get(m); };
  ['crown', 'locks', 'band', 'bow', 'braid'].forEach(n => obj.getObjectByName(n)?.removeFromParent());
  const skin = f.animal ? f.limb || f.skin : TONE[f.id] || '#fbd9c6', tone = ratio(skin, '#fbd9c6');
  obj.traverse(q => { if (!q.isMesh) return; if (q.name === 'body') q.material = mat(q.material, m => { m.map = map; }); else if (q.name === 'neck' || !q.material.map) q.material = mat(q.material, m => { m.color.multiply(tone); if (f.animal) m.vertexColors = false; }); else if (q.material.roughness > 0.5) q.material = mat(q.material, m => { m.color.multiply(tone); }); });
  if (f.animal) { [...hd.children].forEach(c => c.removeFromParent()); const p = plush(f), s = hd.getWorldScale(new THREE.Vector3()).x; p.scale.multiplyScalar(0.52 / 1.28 / s); hd.add(p); }
  else {
    const h = clone(hair.getObjectByName('hair_' + (f.boy ? BOYS[f.id] || 'boyA' : f.style || 'ponytail'))), tint = ratio(f.hair, '#35241b');
    h.traverse(q => { if (q.isMesh) q.material = mat(q.material, m => { if (m.map) m.color.copy(tint); else m.color.set(f.ribbon || '#ff8787'); }); }); hd.add(h); const sh = SHAPE[f.id] || [1, 1]; hd.scale.x *= sh[0]; hd.scale.y *= sh[1];
  }
  return wear(k, obj, { size: 1.28, ...o });
}
