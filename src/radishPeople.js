// 🌱 무 뽑기의 사람: 실제 같은 3D 유나·엄마·아빠를 작은 WebGL 캔버스에 자세대로 찍어 2D 밭 그림에 붙인다
//  - 자세는 RadishGame 의 rigOf 가 계산한 관절(엉덩이·기울기·손·발)을 그대로 쓴다. 모형 팔다리 길이에 맞춰 다시 굽힌다
//  - 모형을 아직 못 받았거나 WebGL 이 안 되면 drawReal 이 false → 만화 그림(drawPerson)으로
import * as THREE from 'three';
import { figure } from './peopleModel.js';

const PX = 640, VW = 1.7, VH = 1.7, UP = 1.3;   // 그림 한 칸이 덮는 크기 (키 = 1), 발 위로 UP
const TURN = { yuna: 0.85, mom: 0.95, dad: 0.95 }, SCALE = { yuna: 1, mom: 1, dad: 1.05 }, DOWN = new THREE.Vector3(0, -1, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
let R = null, scene, cam, job = null; const men = {}, q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), inv = new THREE.Quaternion(), v = new THREE.Vector3(), v2 = new THREE.Vector3();

export function loadRadishPeople() {
  if (job) return job;
  job = (async () => {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(PX, PX, false); r.setClearColor(0, 0);
    scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffffff', '#e8d8c4', 2.3)); const sun = new THREE.DirectionalLight('#fff4e2', 1.7); sun.position.set(1.2, 2, 2.4); scene.add(sun);
    cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, UP, UP - VH, 0.1, 10); cam.position.z = 5;
    await Promise.all(['yuna', 'mom', 'dad'].map(async id => {
      const obj = await figure(id), box = new THREE.Group(), B = {}; box.add(obj); box.updateMatrixWorld(true);
      let top = 0; obj.traverse(o => { if (o.isBone) B[o.name.replace('Bip01_', '')] = o; if (o.isMesh) { const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, vertexColors: m.vertexColors, side: m.side, alphaTest: m.alphaTest }); o.frustumCulled = false; } });
      const wp = (b) => b.getWorldPosition(new THREE.Vector3()), wq = (b) => b.getWorldQuaternion(new THREE.Quaternion()), turn = (a, b, c) => { const d = wp(b).sub(wp(a)).normalize(); return new THREE.Quaternion().setFromUnitVectors(d, DOWN).multiply(wq(c)); };
      top = wp(B.Head).y; const hd = obj.getObjectByName('head'); top = hd ? wp(hd).y + 12.6 * hd.getWorldScale(v).y : top + 0.2;
      const limb = (a, b, c) => ({ up: B[a], lo: B[b], end: B[c], l1: wp(B[a]).distanceTo(wp(B[b])) / top, l2: wp(B[b]).distanceTo(wp(B[c])) / top, a: turn(B[a], B[b], B[a]), b: turn(B[b], B[c], B[b]), c: wq(B[c]) });
      const face = {}; ['open', 'happy', 'blink'].forEach(n => { const f = obj.getObjectByName(n); if (f) face[n] = f; });
      const hip = wp(B.L_Thigh).add(wp(B.R_Thigh)).multiplyScalar(0.5), foot = wp(B.L_Foot).y / top, pivot = new THREE.Group(); box.position.set(-hip.x, -hip.y, -hip.z); pivot.add(box); pivot.scale.setScalar(1 / top); pivot.visible = false; scene.add(pivot);
      men[id] = { pivot, face, foot, arms: ['R', 'L'].map(s => limb(`${s}_UpperArm`, `${s}_Forearm`, `${s}_Hand`)), legs: ['R', 'L'].map(s => limb(`${s}_Thigh`, `${s}_Calf`, `${s}_Foot`)), head: B.Head, hq: wq(B.Head) };
    }));
    R = r;
  })().catch(() => { job = null; });
  return job;
}

const put = (bone, want) => { bone.parent.getWorldQuaternion(inv); bone.quaternion.copy(inv.invert().multiply(want)); bone.updateMatrixWorld(true); };
// 두 마디 팔다리: a(뼈 시작)에서 (tx, ty) 로. sign = 굽는 쪽
function reach(m, tx, ty, sign, yaw) {
  m.up.getWorldPosition(v); const dx = tx - v.x, dy = ty - v.y, d = Math.max(Math.abs(m.l1 - m.l2) + 1e-3, Math.min((m.l1 + m.l2) * 0.999, Math.hypot(dx, dy))), base = Math.atan2(dy, dx);
  const bend = Math.acos(Math.max(-1, Math.min(1, (m.l1 * m.l1 + d * d - m.l2 * m.l2) / (2 * m.l1 * d)))), a1 = base + sign * bend, kx = v.x + Math.cos(a1) * m.l1, ky = v.y + Math.sin(a1) * m.l1, a2 = Math.atan2(v.y + Math.sin(base) * d - ky, v.x + Math.cos(base) * d - kx);
  const swing = (a) => q2.setFromAxisAngle(Z, a + Math.PI / 2).multiply(yaw);   // 아래(-y)를 보던 뼈를 a 방향으로
  put(m.up, swing(a1).multiply(m.a)); put(m.lo, swing(a2).multiply(m.b)); return a2;
}

export function drawReal(c, L, rig, o) {
  const m = men[L.id]; if (!R || !m) return false;
  const S = rig.S, P = L.P, k = SCALE[L.id], u = 1 / (S * k), lift = (m.foot + (m.legs[0].l1 + m.legs[0].l2) * 0.995) / (P.leg * 0.99 * u * S), yaw = new THREE.Quaternion().setFromAxisAngle(Y, TURN[L.id]);
  for (const id in men) men[id].pivot.visible = id === L.id;
  m.pivot.position.set(rig.hip[0] * u, Math.max(0.1, -rig.hip[1] * u * lift), 0); m.pivot.quaternion.setFromAxisAngle(Z, -rig.lean * 0.9).multiply(yaw); m.pivot.updateMatrixWorld(true);
  const arm = P.upper + P.fore;
  rig.arms.forEach((a, i) => { const q0 = m.arms[i]; if (rig.rel) { const s = (q0.l1 + q0.l2) / (arm * S); q0.up.getWorldPosition(v2); reach(q0, v2.x + (a.hx - a.ax) * s, v2.y - (a.hy - a.ay) * s, -1, yaw); } else reach(q0, rig.want[i][0] * u, -rig.want[i][1] * u, -1, yaw); });
  rig.legs.forEach((l, i) => { const q0 = m.legs[i], a2 = reach(q0, l.fx * u + (i ? 0.02 : -0.02), Math.max(m.foot, -l.fy * u - 0.03 + m.foot), 1, yaw), sole = Math.min(1.3, Math.max(0, (a2 + Math.PI / 2) - 0.5)); put(q0.end, q2.setFromAxisAngle(Z, sole).multiply(yaw).multiply(m.legs[i].c)); });
  put(m.head, q.setFromAxisAngle(Z, -rig.lean * 0.5).multiply(q2.setFromAxisAngle(Y, TURN[L.id] * 0.6)).multiply(m.hq));
  if (m.face.open) { const f = o.face === 'laugh' ? 'happy' : o.face === 'strain' || o.face === 'ouch' || (o.t % 3.7) < 0.12 ? 'blink' : 'open'; for (const n in m.face) m.face[n].visible = n === f; }
  R.render(scene, cam);
  c.save(); c.translate(o.x, o.y); c.scale(o.dir || 1, 1);
  if (o.shadow !== false) { c.beginPath(); c.ellipse(rig.hip[0] * 0.5, 0, S * 0.17, S * 0.03, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(60,40,20,0.18)'; c.fill(); }
  c.imageSmoothingQuality = 'high'; c.drawImage(R.domElement, -VW / 2 * S * k, -UP * S * k, VW * S * k, VH * S * k); c.restore(); return true;
}
