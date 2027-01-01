// 🦎 진짜 같은 파충류 (유나의 방 사육장): 실제 도마뱀을 스캔·제작한 모형(CC BY, IMAGE_CREDITS.md)에 걷기·숨쉬기·고개 돌리기를 붙인다
//  - makeReptile(id) 는 바로 빈 묶음을 돌려주고, 모형은 받는 대로 들어온다(ready). 앞이 +z, 발바닥이 y 0, 길이 단위 m
//  - petModel.js 의 makeFurPet 과 같은 꼴 + tick(dt, 걷는 정도 0~1, { nap, look, hide }). 카멜레온은 나뭇가지째라 걷지 않는다(perch)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { makeSnake } from './snakes.js';

// len = 코끝에서 꼬리 끝까지(카멜레온은 가지째). 뱀은 모형 파일 없이 만든다(snakes.js)
const SPEC = { gecko: { turn: Math.PI, len: 0.175 }, skink: { turn: 0, len: 0.15 }, turtle: { turn: Math.PI, len: 0.11 }, chameleon: { turn: 0, len: 0.27 }, agama: { turn: Math.PI, len: 0.2 }, flygecko: { turn: Math.PI, len: 0.15 }, pinkgecko: { turn: 0, len: 0.13 }, painted: { turn: 0, len: 0.105 }, corn: { len: 0.3, snake: true }, ballpy: { len: 0.27, snake: true } };
const store = new Map(), get = (id) => { if (!store.has(id)) store.set(id, new GLTFLoader().loadAsync(`/room/models/reptile/${id}.glb`).catch(e => { store.delete(id); throw e; })); return store.get(id); };
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
const sz = new THREE.Vector3(), mid = new THREE.Vector3();

// 걷는(헤엄치는) 동작이 들어 있는 것: 토케이 게코, 초록·분홍 도마뱀, 비단거북. 머리는 동작 위에 살짝 얹어 두리번거린다(base 로 늘 되돌리지 않으면 머리가 계속 돌아가 목이 꼬이고 검게 보인다)
const moving = (speed, from = 0) => (obj, anims) => {
  const mix = new THREE.AnimationMixer(obj), a = mix.clipAction(anims[0]); a.play(); mix.update(from); let head = null; obj.traverse(o => { if (o.isBone && !head && /head/i.test(o.name) && !/end|tip/i.test(o.name)) head = o; }); const base = head && head.quaternion.clone();
  return { box: obj, tick: (dt, go, s, t) => { if (head) head.quaternion.copy(base); if (go) { mix.update(dt * speed * go); if (head) base.copy(head.quaternion); } if (head && !s.nap) head.rotateZ(Math.sin(t * 0.7) * 0.12 + Math.sin(t * 1.9) * 0.04); } };
};
// 뼈대 없는 아가마: 몸통은 살랑살랑 휘고, 꼬리는 물결치고, 네 다리는 번갈아 내딛게 셰이더로 움직인다
function agama(obj) {
  obj.updateMatrixWorld(true); const list = [], own = [], all = new THREE.Box3(); obj.traverse(o => { if (o.isMesh) { const G = o.geometry.clone().applyMatrix4(o.matrixWorld).rotateY(Math.PI); G.computeBoundingBox(); all.union(G.boundingBox); list.push([G, o.material]); } }); all.getSize(sz); const L = sz.z, top = all.max.z; let cx = 0, n = 0; { const p = list[0][0].attributes.position; for (let i = 0; i < p.count; i += 5) if (p.getZ(i) > top - L * 0.16) { cx += p.getX(i); n++; } cx /= n || 1; }
  const u = { ph: { value: 0 }, go: { value: 0 }, hd: { value: 0 }, t: { value: 0 } }, g = new THREE.Group(), mats = new Map();
  list.forEach(([G, m0]) => {
    G.translate(-cx, -all.min.y, -(top - L / 2)).scale(1 / L, 1 / L, 1 / L); if (!mats.has(m0)) { const m = m0.clone(); mats.set(m0, m); own.push(m); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tPh: u.ph, tGo: u.go, tHd: u.hd, tT: u.t });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tPh, tGo, tHd, tT;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float z = position.z, tl = 1. - smoothstep(-.42, -.14, z), lg = smoothstep(.045, .12, abs(position.x)) * smoothstep(-.3, -.24, z) * (1. - smoothstep(.42, .46, z)), lp = tPh + (position.x * (z - .1) > 0. ? 0. : 3.1416);
        transformed.x += sin(tPh * .5 - z * 9.) * .018 * tGo * (1. - lg) + sin(tPh * .5 - z * 11.) * .05 * tl * tGo + sin(tT * .8 + z * 6.) * .022 * tl;
        transformed.z += sin(lp) * .05 * lg * tGo; transformed.y += max(0., cos(lp)) * .03 * lg * tGo;
        float hm = smoothstep(.34, .48, z); transformed.x += tHd * .045 * hm; transformed.y += abs(tHd) * .006 * hm;`);
    }; }
    own.push(G); g.add(new THREE.Mesh(G, mats.get(m0)));
  });
  return { box: g, own, done: true, tick: (dt, go, s, t) => { u.ph.value += dt * 9 * go; u.go.value += ((go ? 1 : 0) - u.go.value) * Math.min(1, dt * 6); u.t.value = t; u.hd.value = s.nap ? 0 : Math.sin(t * 0.8); } };
}
// 뼈대만 있는 붉은눈 도마뱀: 척추를 물결치듯 휘고 다리를 번갈아 내딛는다
function skink(obj) {
  obj.updateMatrixWorld(true); const inv = obj.getWorldQuaternion(new THREE.Quaternion()).invert(), B = {};
  obj.traverse(o => { if (o.isBone) B[o.name.replace(/_\d+$/, '').replace(/[._]/g, '')] = { o, r: o.quaternion.clone(), p: inv.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())) }; });
  const rot = (n, list) => { const b = B[n]; if (!b) return; q2.identity(); list.forEach(([ax, a]) => q2.multiply(q1.setFromAxisAngle(ax, a))); b.o.quaternion.copy(b.p).invert().multiply(q2).multiply(b.p).multiply(b.r); };
  const spine = ['spine001', 'spine002', 'spine003', 'spine004'], tail = ['tail', 'tail001', 'tail002', 'tail003', 'tail004'], legs = [['frontthighL', 1, 0], ['frontthighR', -1, Math.PI], ['thighL', 1, Math.PI], ['thighR', -1, 0]]; let ph = 0;
  const pose = (dt, go, s, t) => {
    ph += dt * 9 * go; const k = go ? 1 : 0;
    spine.forEach((n, i) => rot(n, [[Y, Math.sin(ph + i * 0.9) * 0.1 * k]]));
    tail.forEach((n, i) => rot(n, [[Y, Math.sin(ph - i * 0.8) * 0.13 * k + Math.sin(t * 0.8 - i * 0.5) * 0.05], [X, i ? -0.17 : -0.2]]));
    legs.forEach(([n, side, o]) => { const a = ph + o; rot(n, [[Y, Math.sin(a) * 0.42 * k * -side], [Z, Math.max(0, Math.cos(a)) * 0.24 * k * side]]); });
    rot('head', [[Y, s.nap ? 0 : Math.sin(t * 0.6) * 0.22 * (1 - k * 0.6)], [X, s.nap ? 0.12 : Math.sin(t * 1.1) * 0.05]]);
  };
  pose(0, 0, {}, 0); return { box: obj, tick: pose };
}
// 뼈대 없는 거북이: 길이 1 로 맞춘 모형의 네 다리와 머리 자리만 셰이더로 움직인다
function turtle(obj) {
  obj.updateMatrixWorld(true); let src; obj.traverse(o => { if (o.isMesh) src = o; }); const G = src.geometry.clone().applyMatrix4(src.matrixWorld).rotateY(Math.PI); G.computeBoundingBox(); const b = G.boundingBox; b.getSize(sz); b.getCenter(mid); G.translate(-mid.x, -b.min.y, -mid.z).scale(1 / sz.z, 1 / sz.z, 1 / sz.z);
  const u = { ph: { value: 0 }, go: { value: 0 }, hd: { value: new THREE.Vector3() } }, m = src.material.clone(); m.roughness = 0.72;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tPh: u.ph, tGo: u.go, tHd: u.hd });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tPh, tGo; uniform vec3 tHd;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float lm = (1. - smoothstep(.07, .15, position.y)) * smoothstep(.13, .22, abs(position.x)) * smoothstep(.06, .16, abs(position.z)), lp = tPh + (position.x * position.z > 0. ? 0. : 3.1416);
      transformed.z += sin(lp) * .075 * lm * tGo; transformed.y += max(0., cos(lp)) * .045 * lm * tGo;
      float hm = smoothstep(.33, .44, position.z) * (1. - smoothstep(.12, .2, abs(position.x))); transformed += vec3(tHd.x, tHd.y, -tHd.z) * hm;`);
  };
  const mesh = new THREE.Mesh(G, m), g = new THREE.Group(); g.add(mesh); let hide = 0;
  return { box: g, own: [G, m], done: true, tick: (dt, go, s, t) => { u.ph.value += dt * 5 * go; u.go.value += ((go ? 1 : 0) - u.go.value) * Math.min(1, dt * 6); hide += ((s.hide || s.nap ? 1 : 0) - hide) * Math.min(1, dt * 4); u.hd.value.set(Math.sin(t * 0.7) * 0.045 * (1 - hide), Math.sin(t * 1.1) * 0.02 - (s.eat ? Math.abs(Math.sin(t * 7)) * 0.07 : 0) - hide * 0.03, hide * 0.13); } };
}
// 나뭇가지에 앉은 카멜레온: 나뭇잎 흉내로 앞뒤로 살랑살랑 흔들린다
function chameleon(obj) {
  obj.updateMatrixWorld(true); const C = obj.getObjectByName('Chameleon'), W = new THREE.Group(), b = new THREE.Box3().setFromObject(C); b.getCenter(mid); W.position.set(mid.x + (b.max.x - b.min.x) * 0.1, b.min.y + (b.max.y - b.min.y) * 0.42, mid.z); obj.add(W); obj.worldToLocal(W.position); W.updateMatrixWorld(true); W.attach(C);
  const keep = W.rotation.clone(); let k = 0;
  return { box: obj, animal: W, mouth: new THREE.Vector3(b.min.x + (b.max.x - b.min.x) * 0.05, b.min.y + (b.max.y - b.min.y) * 0.62, mid.z), tick: (dt, go, s, t) => { k += ((s.nap ? 0.15 : 1) - k) * Math.min(1, dt); W.rotation.set(keep.x + Math.sin(t * 2.1) * 0.025 * k, keep.y + Math.sin(t * 0.5) * 0.06 * k, keep.z + (Math.sin(t * 1.7) * 0.035 + Math.sin(t * 2.9) * 0.015) * k - (s.eat ? 0.1 : 0)); } };
}
// 어느 쪽에서 보아도 검어지지 않게 몸 색이 스스로 조금 빛나게 (불을 등져도 무늬가 보임)
const lift = (m) => { if (m.isMeshStandardMaterial && !m.transparent) { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = m.map ? 0.16 : 0; } };
const KIND = { gecko: moving(1.5, 0.8), skink, turtle, chameleon, agama, flygecko: moving(1.6), pinkgecko: moving(1.4), painted: moving(0.9) };

export function makeReptile(id, scale = 1) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), Q = SPEC[id]; root.add(body); body.add(head, tail); let K = null, t = Math.random() * 9, dead = false;
  const hit = new THREE.Mesh(new THREE.SphereGeometry(Q.len * 0.6 * scale, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = Q.len * 0.25 * scale; root.add(hit);
  const R = { root, body, head, tail, legs: [], kind: id, front: [0, 0], lie: 0, flat: true, wag: 0, perch: id === 'chameleon', hit, tick: (dt, go = 0, s = {}) => { t += dt; if (K) { K.tick(dt, go, s, t); if (!K.raw) K.box.scale.y = K.sy * (1 + Math.sin(t * 2.4) * 0.008); } }, get part() { return K; }, dispose: () => { dead = true; if (K && K.own) K.own.forEach(o => o.dispose()); } };
  if (Q.snake) { K = makeSnake(id, root, Q.len * scale); K.sy = 1; K.box.traverse(q => { if (q.isMesh) { q.castShadow = scale > 1; lift(q.material); } }); body.add(K.box); R.hold = body; R.tick(0); R.ready = Promise.resolve(R); return R; }
  R.ready = get(id).then(g => {
    if (dead) return R; const obj = clone(g.scene); K = KIND[id](obj, g.animations); const o = K.box, hold = new THREE.Group();
    if (!K.done) { o.rotation.y = Q.turn; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); b.getSize(sz); b.getCenter(mid); const k = Q.len * scale / (R.perch ? sz.x : sz.z); hold.scale.setScalar(k); hold.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); } else hold.scale.setScalar(Q.len * scale);
    K.sy = o.scale.y; o.traverse(q => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = scale > 1; q.receiveShadow = false; lift(q.material); if (q.material.map) q.material.map.anisotropy = 4; } }); hold.add(o); body.add(hold); R.hold = hold; R.tick(0); return R;
  }).catch(e => { console.warn('파충류 모형을 못 받았어요', id, e); return R; });
  return R;
}
