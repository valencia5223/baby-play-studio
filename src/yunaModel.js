// 👧 유나의 방에 있는 유나 3D 모형 (public/room/yuna.glb, 28개월 아기 비율)
//  - makeYuna()(AdventureGame) 의 뼈대 { root, body, legs, arms, head } 를 그대로 조종하면 sync() 가 새 모형의 뼈를 같은 자세로 맞춘다
//  - 불러오는 동안이나 실패했을 때는 예전 모형이 그대로 보인다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HIP = 0.32, SIZE = 1.28;   // 예전 모형의 엉덩이 높이 · 가구에 맞춘 크기
const DOWN = new THREE.Vector3(0, -1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

export async function dressYuna(y) {
  const obj = (await new GLTFLoader().loadAsync('/room/yuna.glb')).scene, box = new THREE.Group();
  obj.scale.multiplyScalar(SIZE); box.add(obj); box.updateMatrixWorld(true);
  const B = {}; obj.traverse(o => { if (o.isBone) B[o.name.replace('Bip01_', '')] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material.map) o.material.map.anisotropy = 4; } });
  const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion()), wp = (o) => o.getWorldPosition(new THREE.Vector3());
  const face = {}; ['open', 'happy', 'blink'].forEach(n => { face[n] = obj.getObjectByName(n); });
  // 뼈마다 '처음 자세'를 적어 둔다. 0 = 화면에서 왼쪽(x 음수, 오른팔·오른다리)
  const arms = ['R', 'L'].map(s => { const up = B[`${s}_UpperArm`], lo = B[`${s}_Forearm`], ha = B[`${s}_Hand`]; const d1 = wp(lo).sub(wp(up)).normalize(), d2 = wp(ha).sub(wp(lo)).normalize(); return { up, lo, a: new THREE.Quaternion().setFromUnitVectors(d1, DOWN).multiply(wq(up)), b: new THREE.Quaternion().setFromUnitVectors(d2, DOWN).multiply(wq(lo)) }; });
  const legs = ['R', 'L'].map(s => { const up = B[`${s}_Thigh`], lo = B[`${s}_Calf`]; const ft = B[`${s}_Foot`]; return { up, lo, ft, a: wq(up), b: wq(lo), c: wq(ft) }; });
  const head = { b: B.Head, q: wq(B.Head) }, hip = wp(B.L_Thigh).y;
  const inv = new THREE.Quaternion(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const put = (bone, want) => { bone.parent.getWorldQuaternion(inv); bone.quaternion.copy(inv.invert().multiply(rootQ).multiply(want)); bone.updateMatrixWorld(true); };   // want = 모형 기준 방향
  const rootQ = new THREE.Quaternion();
  y.root.traverse(o => { if (o.isMesh) o.visible = false; });
  y.root.add(box); let wink = 2;
  y.sync = (A, t) => {
    const l0 = y.legs[0].p.rotation.x, l1 = y.legs[1].p.rotation.x, sit = THREE.MathUtils.clamp((-Math.min(l0, l1) - 0.75) / 0.35, 0, 1);
    const zz = A.mode === 'act' && A.kind === 'sleep', deep = A.mode === 'act' && A.act && !A.act.it.rock && A.act.d > 0.6;   // 깊은 소파에서는 다리를 뻗고, 의자에서는 무릎을 굽힌다
    box.position.set(0, zz ? -0.03 : (HIP + 0.02 - hip) * sit, 0); box.rotation.x = y.body.rotation.x; box.scale.y = y.body.scale.y;
    y.root.updateWorldMatrix(true, true); box.getWorldQuaternion(rootQ);
    arms.forEach((a, i) => { const r = y.arms[i].rotation; q.setFromEuler(r); const s = i ? 1 : -1; q2.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(Z, s * 0.10)); put(a.up, q2.clone().multiply(a.a)); q2.multiply(new THREE.Quaternion().setFromAxisAngle(X, -0.30)); put(a.lo, q2.clone().multiply(a.b)); });
    legs.forEach((l, i) => { const r = y.legs[i].p.rotation.x, bend = r < -0.75 ? THREE.MathUtils.clamp((-r - 0.75) / 0.6, 0, 1) * (deep ? 0.12 : 1.15) : Math.max(0, r) * 0.9 + 0.04; put(l.up, q.setFromAxisAngle(X, r).clone().multiply(l.a)); put(l.lo, q.setFromAxisAngle(X, r + bend).clone().multiply(l.b)); put(l.ft, q.setFromAxisAngle(X, r + bend + (zz ? 1.05 : 0)).clone().multiply(l.c)); });
    put(head.b, q.setFromEuler(y.head.rotation).clone().multiply(head.q));
    const joy = A.happy > 0 || A.dance > 0 || A.kind === 'slide' && A.mode === 'act'; if (t > wink + 0.14) wink = t + 2 + Math.random() * 3;
    const f = zz ? 'blink' : joy ? 'happy' : t > wink ? 'blink' : 'open'; for (const k in face) face[k].visible = k === f;
  };
  return y;
}
