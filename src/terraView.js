// 🏜️ 파충류 사육장 들여다보기 (유나의 방에서 사육장을 누르면): 모래·바위·나뭇가지·다육이가 있는 유리 상자 안
//  - 방과 같은 렌더러·캔버스에 다른 장면을 그린다(그동안 방은 쉼). 작은 장면이라 그림자를 매 프레임 그려도 가볍다
//  - 소품은 Poly Haven(CC0) 모형을 줄인 것(public/room/models/terra). 나갈 때 dispose 로 비운다
import * as THREE from 'three';
import { loadGLB, freshImages } from './glbImages.js';
import { makeReptile } from './reptiles.js';

const SIZE = { gecko: 1.6, skink: 1.55, turtle: 1.6, chameleon: 2.35, agama: 1.65, flygecko: 1.6, pinkgecko: 1.6, painted: 1.6, corn: 1.65, ballpy: 1.6 }, PACE = { gecko: 0.15, skink: 0.115, turtle: 0.04, agama: 0.13, flygecko: 0.1, pinkgecko: 0.1, painted: 0.035, corn: 0.07, ballpy: 0.045 };   // 방 안 모형보다 몇 배 크게 · 걷는 빠르기(m/초)
const GREEN = ['turtle', 'painted'], SNAKE = ['corn', 'ballpy'];   // 상추 먹는 거북이 · 달걀 먹는 뱀 (나머지는 귀뚜라미)
const START = { gecko: [-0.08, 0.2], skink: [0.44, 0.0], turtle: [0.28, 0.24], chameleon: [-0.3, -0.2], agama: [0.12, 0.06], flygecko: [-0.34, 0.03], pinkgecko: [0.6, 0.18], painted: [-0.28, 0.3], corn: [0.1, 0.34], ballpy: [-0.62, 0.32] };
const BLOCK = [[-0.5, 0.2, 0.13], [-0.12, -0.12, 0.1]];   // 물그릇 · 가지 밑동 [x, z, 반지름]
const SND = '/room/sound/';   // 실제로 녹음한 소리 (IMAGE_CREDITS.md)
export const TERRA_SOUND = (night) => [`${SND}terra_${night ? 'insects' : 'stream'}.mp3`, night ? 0.6 : 0.9];
// 동물 소리: 뱀은 쉿- · 거북이는 느릿한 숨소리 · 도마뱀은 혀를 차듯 짹짹짹
export const reptileSound = (audio, id) => { if (SNAKE.includes(id)) audio.playNoise(0.9, 0.3, 5200, 0.7); else if (GREEN.includes(id)) audio.playNoise(0.45, 0.3, 700, 0.9); else [0, 130, 260].forEach(ms => setTimeout(() => audio.playNoise(0.06, 0.55, 2100, 4), ms)); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k;
const wave = (x, z) => Math.sin(x * 5.1 + 0.7) * Math.cos(z * 7.3 + x * 2) * 0.009 + Math.sin(x * 11 + z * 9) * 0.004 + Math.max(0, -z - 0.12) * 0.16;

export async function makeTerra({ renderer, makeEnv, audio, emo, night, ids }) {
  renderer.resetState(); let envRT = makeEnv(); const scene = new THREE.Scene(); scene.environment = envRT.texture; scene.environmentIntensity = night ? 0.2 : 0.34; scene.background = new THREE.Color(night ? '#0d0f1a' : '#3a2c20');
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 12), own = [], keep = (o) => { own.push(o); return o; }; let dead = false;
  const hemi = new THREE.HemisphereLight(night ? '#7f92cf' : '#fdf6ec', '#8c7760', night ? 0.75 : 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight(night ? '#8fa6e8' : '#fff0da', night ? 1.1 : 2.5); sun.position.set(-0.7, 1.7, 1.3); scene.add(sun, sun.target);
  const spot = new THREE.SpotLight('#ffd09a', night ? 4.5 : 8, 3, 0.62, 0.75, 1.6); spot.position.set(0.5, 1.02, 0.12); spot.target.position.set(0.45, 0, -0.02); scene.add(spot, spot.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.1, right: 1.1, top: 1, bottom: -0.7, near: 0.3, far: 4 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.006; sun.shadow.radius = 4;

  const tex = async (f, srgb) => { const t = keep(await new THREE.TextureLoader().loadAsync(`/room/tex/terra_${f}.jpg`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2.35); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const glb = async (n) => { const o = (await loadGLB(`/room/models/terra/${n}.glb`)).scene; o.traverse(q => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; own.push(q.geometry, q.material); ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'].forEach(k => { const m = q.material[k]; if (m) { m.anisotropy = 8; own.push(m); } }); } }); return o; };
  // 놓기: 가로 폭을 맞추고 바닥에 앉힌다
  const sit = (o, w, x, z, { r = 0, tilt = [0, 0], sink = 0, y = null, squash = 1, axis = 'x' } = {}) => { const g = new THREE.Group(), i = new THREE.Group(); i.add(o); i.rotation.set(tilt[0], 0, tilt[1]); g.add(i); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = w / (axis === 'y' ? s.y : Math.max(s.x, s.z)); i.position.set(-c.x, -b.min.y, -c.z); const h = new THREE.Group(); g.scale.set(k, k * squash, k); h.add(g); h.position.set(x, (y == null ? wave(x, z) : y) - sink, z); h.rotation.y = r; scene.add(h); return h; };
  const [sand, sandN, wall, rock, rock2, trunk, fern, plant1, plant2, leaf, stones] = await Promise.all([tex('sand_diff', true), tex('sand_nor'), ...['wall', 'rock1', 'rock2', 'trunk', 'fern', 'plant1', 'plant2', 'leaf', 'stones'].map(glb)]);

  const G = keep(new THREE.PlaneGeometry(3.2, 2.6, 90, 74).rotateX(-Math.PI / 2).translate(0, 0, 0.35)), gp = G.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, wave(gp.getX(i), gp.getZ(i))); G.computeVertexNormals();
  const ground = new THREE.Mesh(G, keep(new THREE.MeshStandardMaterial({ map: sand, normalMap: sandN, roughness: 1, color: '#f6e7d2' }))); ground.receiveShadow = true; scene.add(ground);
  wall.traverse(q => { if (q.isMesh) q.material.color.set('#cfc8be'); }); const back = sit(wall, 3.1, 0, -0.95, { sink: 0.1, y: 0 }); back.scale.z = 0.42; back.position.z = -0.78;
  const bask = sit(rock, 0.44, 0.45, -0.04, { r: 0.9, squash: 0.62, sink: 0.03 }); sit(rock2, 0.3, 0.76, -0.24, { r: 2.1, sink: 0.01, squash: 1.4 }); sit(rock2.clone(), 0.2, -0.78, -0.02, { r: 0.4, sink: 0.01 });
  sit(trunk, 0.95, 0.18, -0.36, { tilt: [0, 1.25], r: 0.25, sink: 0.03 }); sit(fern, 0.42, -0.76, -0.3, { r: 1 }); sit(leaf, 0.46, 0.8, -0.44, { r: 0.6, sink: 0.01 }); sit(leaf.clone(), 0.36, -0.95, -0.5, { r: 2.4 });
  sit(plant2, 0.17, 0.14, -0.14, { r: 1 }); sit(plant2.clone(), 0.12, 0.72, 0.1, { r: 2.6 }); sit(plant1, 0.17, -0.72, 0.13, { r: 2 }); const st = sit(stones, 0.9, 0.18, 0.33, { r: 0.05, sink: 0.004 }); st.scale.y = 0.8;
  // 돌 물그릇
  const dish = new THREE.Group(), bowl = new THREE.Mesh(keep(new THREE.LatheGeometry([[0, 0.006], [0.085, 0.008], [0.098, 0.03], [0.106, 0.034], [0.114, 0.028], [0.11, 0.004], [0.1, 0]].map(p => new THREE.Vector2(...p)), 40)), keep(new THREE.MeshStandardMaterial({ color: '#8d8378', roughness: 0.85, normalMap: sandN }))); bowl.castShadow = bowl.receiveShadow = true;
  const water = new THREE.Mesh(keep(new THREE.CircleGeometry(0.099, 40).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: '#4f7f86', roughness: 0.04, transparent: true, opacity: 0.72 }))); water.position.y = 0.027; dish.add(bowl, water); dish.position.set(-0.5, wave(-0.5, 0.2) - 0.002, 0.2); scene.add(dish);
  // 열 전구
  const lamp = new THREE.Group(), shade = new THREE.Mesh(keep(new THREE.LatheGeometry([[0.018, 0.13], [0.03, 0.12], [0.075, 0.05], [0.088, 0], [0.084, 0], [0.07, 0.05], [0.022, 0.115]].map(p => new THREE.Vector2(...p)), 36)), keep(new THREE.MeshStandardMaterial({ color: '#2c2f33', roughness: 0.35, metalness: 0.7, side: THREE.DoubleSide }))), bulb = new THREE.Mesh(keep(new THREE.SphereGeometry(0.036, 20, 16)), keep(new THREE.MeshBasicMaterial({ color: '#ffe3b0' }))), cord = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.006, 0.006, 1.2, 8)), shade.material); bulb.position.y = 0.022; cord.position.y = 0.72; lamp.add(shade, bulb, cord); lamp.position.set(0.5, 0.98, -0.02); scene.add(lamp);

  // ── 사는 친구들 ──
  const ray = new THREE.Raycaster(), D = new THREE.Vector3(0, -1, 0), at = new THREE.Vector3(), pets = [], fx = [];
  const high = (x, z) => { let y = wave(x, z); if (Math.hypot(x - 0.45, z + 0.04) < 0.27) { ray.set(at.set(x, 1, z), D); const h = ray.intersectObject(bask, true)[0]; if (h) y = Math.max(y, h.point.y); } return y; };
  const pop = (ch, A, n = 1) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emo(ch), transparent: true, depthTest: false, toneMapped: false, opacity: 0 })); s.scale.setScalar(0.085); s.renderOrder = 9; const p = A.R.perch ? A.face : A.R.root.position; s.position.set(p.x + (Math.random() - 0.5) * 0.16, p.y + 0.13, p.z + 0.05); s.userData.t = -i * 0.22; scene.add(s); fx.push(s); } };
  const branch = (A) => { const K = A.R.part; if (!K) return; A.face = K.mouth.clone().applyMatrix4(A.R.hold.matrixWorld); };
  const add = async (id, show = true) => {
    const R = makeReptile(id, SIZE[id]), A = { id, R, x: START[id][0], z: START[id][1], y: 0, rot: ({ skink: -0.7, turtle: -1, ballpy: 0.9, pinkgecko: -1.2, painted: 1.9, flygecko: 2.2 })[id] || 1.1, tgt: null, next: 1 + Math.random() * 2, nap: 0, happy: 0, hide: 0, eat: 0, busy: false, face: new THREE.Vector3(-0.4, 0.5, -0.15) };
    if (SNAKE.includes(id)) R.root.userData.high = high; A.y = high(A.x, A.z); pets.push(A); R.root.position.set(A.x, R.perch ? wave(A.x, A.z) - 0.012 : A.y, A.z); R.root.rotation.y = R.perch ? -0.12 : A.rot; R.root.rotation.order = 'YXZ'; scene.add(R.root); await R.ready; if (dead) { R.dispose(); return A; }
    if (R.perch) { R.root.updateMatrixWorld(true); branch(A); } A.show = show; if (R.perch && !show) R.part && (R.part.animal.visible = false); return A;
  };
  // 카멜레온이 없어도 나뭇가지는 놓아둔다
  await Promise.all([...ids.map(id => add(id)), ...(ids.includes('chameleon') ? [] : [add('chameleon', false)])]);
  const free = (x, z, A) => !BLOCK.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 0.06 && Math.hypot(x - a, z - b) < Math.hypot(A.x - a, A.z - b)) && !pets.some(B => { if (B === A || !B.show || B.R.perch) return false; const d = Math.hypot(x - B.x, z - B.z); return d < 0.13 && d < Math.hypot(A.x - B.x, A.z - B.z); });   // 이미 가까이 있으면 멀어지는 길은 괜찮다
  const clear = (A, T) => { for (let i = 1; i <= 8; i++) if (!free(lerp(A.x, T.x, i / 8), lerp(A.z, T.z, i / 8), A)) return false; return true; };
  const wander = (A) => { for (let i = 0; i < 24; i++) { const bk = A.id === 'skink' && i < 2 && Math.random() < 0.5, T = bk ? { x: 0.45, z: -0.03 } : { x: (Math.random() * 2 - 1) * half, z: -0.1 + Math.random() * 0.42 }; if (Math.hypot(T.x - A.x, T.z - A.z) > 0.15 && clear(A, T)) { A.tgt = T; if (Math.random() < 0.4) audio.playClip(`${SND}rustle.mp3`, 0.18); return; } } };
  let half = 0.62, t = 0;
  const step = (A, dt) => {
    let go = 0; const R = A.R; if (A.happy > 0) A.happy -= dt; if (A.hide > 0) A.hide -= dt;
    if (!A.show) { R.tick(0); return; }
    if (R.perch) { if (A.eat > 0) tongue(A, dt); R.tick(dt, 0, { nap: night && !A.busy, eat: A.eat > 0 }); return; }
    if (A.nap > 0) { A.nap -= dt; A.z3 = (A.z3 || 0) - dt; if (A.z3 <= 0) { A.z3 = 2.6; pop('💤', A); } }
    else if (A.eat > 0) { A.eat -= dt; if (A.eat <= 0 && A.then) { const f = A.then; A.then = null; f(); } }
    else if (A.tgt) {
      const dx = A.tgt.x - A.x, dz = A.tgt.z - A.z, L = Math.hypot(dx, dz); let q = Math.atan2(dx, dz) - A.rot; q = Math.atan2(Math.sin(q), Math.cos(q)); const v = PACE[A.id] * (A.rush || 1) * dt * clamp(1.25 - Math.abs(q), 0.15, 1); go = A.rush ? 1.4 : 1;
      if (L > 0.02) A.rot += clamp(q, -dt * 1.9, dt * 1.9); if (L <= v + 0.004) { const f = A.tgt.then; A.tgt = null; A.rush = 0; A.next = 2 + Math.random() * 5; if (f) f(); } else { A.x += Math.sin(A.rot) * Math.min(v, L); A.z += Math.cos(A.rot) * Math.min(v, L); A.x = clamp(A.x, -0.85, 0.85); A.z = clamp(A.z, -0.14, 0.36); A.lost = (A.lost || 0) + dt; if (A.lost > 9) { A.lost = 0; A.x = lerp(A.x, A.tgt.x, 0.02); A.rot = Math.atan2(dx, dz); } }
    } else { A.lost = 0; if (A.turnTo != null) { let q = A.turnTo - A.rot; q = Math.atan2(Math.sin(q), Math.cos(q)); A.rot += q * Math.min(1, dt * 3); if (Math.abs(q) > 0.15) go = 0.5; else A.turnTo = null; } if (!A.busy) { A.next -= dt; if (A.next <= 0) { A.next = 2 + Math.random() * 4; if (night && Math.random() < 0.5 && A.id !== 'gecko') A.nap = 12; else if (Math.random() < 0.75) wander(A); } } }
    const e = 0.07, f = high(A.x + Math.sin(A.rot) * e, A.z + Math.cos(A.rot) * e), b = high(A.x - Math.sin(A.rot) * e, A.z - Math.cos(A.rot) * e), k = Math.min(1, dt * 8);
    A.y = lerp(A.y, Math.max(high(A.x, A.z), (f + b) / 2), k); A.pt = lerp(A.pt || 0, clamp(Math.atan2(b - f, e * 2), -0.5, 0.5), k); R.root.position.set(A.x, A.y - 0.002, A.z); R.root.rotation.set(A.pt, A.rot, 0);
    R.tick(dt, go, { nap: A.nap > 0, hide: A.hide > 0, eat: A.eat > 0 });
  };
  // ── 밥: 귀뚜라미는 앞에서 팔딱, 거북이는 상추, 카멜레온은 혀를 쭉 ──
  const bug = () => { const g = new THREE.Group(), m = keep(new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.5 })), s = keep(new THREE.SphereGeometry(1, 14, 10)), c = keep(new THREE.CylinderGeometry(0.0007, 0.0007, 0.03, 5)); [[0, 0.009, 0, 0.0075, 0.007, 0.018], [0, 0.011, 0.019, 0.0062, 0.0062, 0.0062]].forEach(([x, y, z, a, b, d]) => { const q = new THREE.Mesh(s, m); q.position.set(x, y, z); q.scale.set(a, b, d); q.castShadow = true; g.add(q); }); [-1, 1].forEach(k => { const q = new THREE.Mesh(c, m); q.position.set(k * 0.01, 0.014, -0.01); q.rotation.set(0.7, 0, k * 0.5); g.add(q); const a = new THREE.Mesh(c, m); a.position.set(k * 0.005, 0.02, 0.033); a.rotation.set(1.1, 0, k * -0.3); g.add(a); }); return g; };
  const egg = () => { const q = new THREE.Mesh(keep(new THREE.SphereGeometry(0.0135, 20, 16).scale(1, 0.95, 1.3).translate(0, 0.0125, 0)), keep(new THREE.MeshStandardMaterial({ color: '#f3e6d2', roughness: 0.55 }))), g = new THREE.Group(); q.castShadow = true; g.add(q); return g; };   // 메추리알
  const lettuce = () => { const g = new THREE.Group(), m = keep(new THREE.MeshStandardMaterial({ color: '#7fbf4d', roughness: 0.7, side: THREE.DoubleSide })); for (let i = 0; i < 4; i++) { const p = keep(new THREE.PlaneGeometry(0.075, 0.095, 10, 10)), a = p.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k) / 0.0375, y = a.getY(k) / 0.0475, r = Math.hypot(x, y); if (r > 1) { a.setX(k, a.getX(k) / r); a.setY(k, a.getY(k) / r); } a.setZ(k, Math.sin(Math.atan2(y, x) * 9 + i) * 0.007 * Math.min(1, r) + r * r * 0.016); } p.computeVertexNormals(); const q = new THREE.Mesh(p, m); q.rotation.set(-Math.PI / 2 + 0.2, 0, i * 1.7); q.position.set(Math.cos(i * 1.7) * 0.02, 0.008 + i * 0.006, Math.sin(i * 1.7) * 0.02); q.castShadow = q.receiveShadow = true; g.add(q); } return g; };
  const tg = new THREE.Group(), tm = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.0048, 0.0062, 1, 10).translate(0, 0.5, 0).rotateX(Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: '#e08a86', roughness: 0.3 }))), tip = new THREE.Mesh(keep(new THREE.SphereGeometry(0.0115, 14, 10)), tm.material); tg.add(tm, tip); tg.visible = false; scene.add(tg);
  const tongue = (A, dt) => { A.eat -= dt; const e = 2.2 - A.eat, food = A.food, L = food.at.distanceTo(A.face), k = e < 1.1 ? 0 : e < 1.28 ? (e - 1.1) / 0.18 : e < 1.75 ? 1 - (e - 1.28) / 0.47 : 0; tg.visible = k > 0.02; tg.position.copy(A.face); tg.lookAt(food.at); tm.scale.z = Math.max(0.001, L * k); tip.position.z = L * k; if (e > 1.28 && !food.got) { food.got = true; audio.playNoise(0.07, 0.6, 1500, 1.5); } if (food.got) food.o.position.copy(A.face).lerp(food.at, k); if (e > 1.72) food.o.visible = false; if (A.eat <= 0) { tg.visible = false; scene.remove(food.o); const f = A.then; A.then = null; if (f) f(); } };
  const of = (id) => pets.find(A => A.id === id && A.show);
  const feed = (id, done) => {
    const A = of(id); if (!A || A.busy) return false; A.busy = true; A.nap = 0; A.hide = 0; const end = () => { A.busy = false; A.happy = 2; A.next = 2; pop('💖', A, 3); done(); };
    if (A.R.perch) { const o = bug(), p = A.face.clone().add(new THREE.Vector3(-0.2, 0.05, 0.14)); o.position.copy(p); scene.add(o); audio.playClip(`${SND}cricket.mp3`, 0.5); A.food = { o, at: p }; A.eat = 2.2; A.then = end; return true; }
    const gr = GREEN.includes(A.id), sn = SNAKE.includes(A.id), o = gr ? lettuce() : sn ? egg() : bug(), s = gr ? 0.16 : sn ? 0.035 : 0.14; let T = null; for (let i = 0; i < 24 && !T; i++) { const a = A.rot + (i % 2 ? 1 : -1) * i * 0.26, x = A.x + Math.sin(a) * (s + 0.2), z = A.z + Math.cos(a) * (s + 0.2); if (Math.abs(x) < half && z > -0.02 && z < 0.32 && free(x, z, A)) T = { x, z }; } if (!T) T = { x: clamp(A.x, -0.3, 0.3), z: 0.2 };
    o.position.set(T.x, high(T.x, T.z), T.z); o.rotation.y = A.rot + 2; scene.add(o); if (!gr && !sn) audio.playClip(`${SND}cricket.mp3`, 0.5); const a = Math.atan2(T.x - A.x, T.z - A.z); A.rush = gr ? 1.7 : 1.5;
    A.tgt = { x: T.x - Math.sin(a) * s, z: T.z - Math.cos(a) * s, then: () => { A.eat = gr ? 2.6 : 1.1; const n = gr ? 4 : 2; for (let i = 1; i <= n; i++) setTimeout(() => { if (dead) return; audio.playNoise(gr ? 0.14 : 0.08, 0.55, gr ? 2600 : sn ? 900 : 3200, 1.1); o.scale.setScalar(Math.max(0.001, 1 - i / n)); }, i * (gr ? 600 : 420)); A.then = () => { scene.remove(o); end(); }; } }; return true;
  };
  // ── 물 뿌리기: 물방울이 내려앉는다 ──
  const N = 260, dg = keep(new THREE.BufferGeometry()), dp = new Float32Array(N * 3), ds = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random()]); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const rain = new THREE.Points(dg, keep(new THREE.PointsMaterial({ color: '#dff3ff', size: 0.013, transparent: true, opacity: 0.8, depthWrite: false }))); rain.visible = false; rain.frustumCulled = false; scene.add(rain); let wet = 0, wetEnd = null;
  const mist = (done) => { if (wet > 0) return false; wet = 3.2; wetEnd = done; pets.forEach(A => { A.nap = 0; }); return true; };
  const pat = (id) => { const A = of(id); if (!A || A.busy) return false; if (A.nap > 0) { pop('💤', A, 2); return true; } A.happy = 2.4; A.next = 4; A.tgt = null; A.turnTo = Math.atan2(camera.position.x - A.x, camera.position.z - A.z) * 0.8; if (A.id === 'turtle') A.hide = 1.3; pop('💖', A, 3); return true; };
  // 아이패드: 새 친구를 들이는 순간 그래픽 메모리가 모자라면 먼저 있던 그림이 지워져 검게 보인다 → 빛과 무늬를 다시 올린다
  const fresh = async () => { await freshImages([scene]); if (dead) return; renderer.resetState(); const o = envRT; envRT = makeEnv(); scene.environment = envRT.texture; o.dispose(); renderer.shadowMap.needsUpdate = true; };
  const resize = (w, h) => { camera.aspect = w / h; const wide = clamp(1.72 * camera.aspect / 1.7, 1.12, 1.72), v = Math.tan(camera.fov * Math.PI / 360), d = Math.max(wide / (2 * v * camera.aspect), 0.92 / (2 * v)); half = clamp(wide / 2 - 0.2, 0.36, 0.64); const ty = Math.min(0.44, d * v * 0.72); camera.position.set(0, ty + 0.2, d + 0.13); camera.lookAt(0, ty - 0.02, 0); camera.setViewOffset(w, h, 0, h * 0.13, w, h); /* 아래 단추에 가리지 않게 그림을 위로 */ camera.updateProjectionMatrix(); pets.forEach(A => { if (!A.R.perch) A.x = clamp(A.x, -half, half); }); };
  const aim = new THREE.Vector2(), v3 = new THREE.Vector3();
  const tap = (x, y) => { ray.setFromCamera(aim.set(x, y), camera); let best = null, bd = 1e9; pets.filter(A => A.show).forEach(A => { v3.copy(A.R.perch ? A.face : A.R.root.position); if (A.R.perch) { v3.x += 0.13; } else v3.y += 0.04; let d = ray.ray.distanceToPoint(v3); const ch = A.R.part && A.R.part.chain; if (ch) for (let i = 6; i < ch.length; i += 6) d = Math.min(d, ray.ray.distanceToPoint(ch[i]) * 1.3); if (d < (A.R.perch ? 0.19 : 0.15) && d < bd) { bd = d; best = A; } }); if (best) return best.id;
    const h = ray.intersectObject(ground)[0]; if (h) { const c = pets.filter(A => A.show && !A.R.perch && !A.busy && !(A.nap > 0)).sort((a, b) => Math.hypot(a.x - h.point.x, a.z - h.point.z) - Math.hypot(b.x - h.point.x, b.z - h.point.z))[0], T = { x: clamp(h.point.x, -half, half), z: clamp(h.point.z, -0.06, 0.3) }; if (c && free(T.x, T.z, c)) { c.tgt = T; c.rush = 1.25; audio.playClip(`${SND}rustle.mp3`, 0.35); } } return null; };
  const draw = (dt) => {
    t += dt; pets.forEach(A => step(A, dt)); spot.intensity = (night ? 4.5 : 8) * (1 + Math.sin(t * 1.3) * 0.02);
    for (let i = fx.length - 1; i >= 0; i--) { const s = fx[i]; s.userData.t += dt; const q = s.userData.t / 1.5; if (q < 0) continue; s.position.y += dt * 0.1; s.material.opacity = q < 0.65 ? 1 : Math.max(0, (1 - q) / 0.35); if (q >= 1) { scene.remove(s); s.material.dispose(); fx.splice(i, 1); } }
    if (wet > 0) { wet -= dt; rain.visible = true; ds.forEach(([a, b, c], i) => { const f = ((3.2 - wet) * (0.55 + c * 0.3) + b) % 1; dp[i * 3] = (a * 2 - 1) * 0.85; dp[i * 3 + 1] = 1 - f; dp[i * 3 + 2] = -0.35 + c * 0.75; }); dg.attributes.position.needsUpdate = true; rain.material.opacity = Math.min(0.8, wet, (3.2 - wet) * 2); if (wet <= 0) { rain.visible = false; const f = wetEnd; wetEnd = null; pets.filter(A => A.show).forEach(A => pop('✨', A, 2)); if (f) f(); } }
    renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
  };
  const dispose = () => { dead = true; pets.forEach(A => A.R.dispose()); fx.forEach(s => s.material.dispose()); envRT.dispose(); [sun, spot].forEach(l => l.dispose()); own.forEach(o => o.dispose()); };
  return { fresh, draw, resize, tap, feed, mist, pat, dispose, pets, scene, camera, get wet() { return wet > 0; }, add: async (id) => { const old = pets.findIndex(A => A.id === id && !A.show); if (old >= 0) { const A = pets[old]; A.show = true; if (A.R.part) A.R.part.animal.visible = true; pop('💖', A, 4); return; } const A = await add(id); pop('💖', A, 4); setTimeout(fresh, 120); setTimeout(fresh, 4200); } };
}
