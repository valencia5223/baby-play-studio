// 🐍 뱀 (콘스네이크·볼파이톤): 모형 파일 없이 만든다. 몸은 점을 이은 사슬이라 머리가 지나간 길을 그대로 따라 스르르 기어간다
//  - 점은 세계 좌표로 두고, 그릴 때 묶음(root) 안쪽 좌표로 바꾼다. 물결은 땅에 붙어 있어서(지나간 거리로 셈) 미끄러지지 않고 기어가는 것처럼 보인다
import * as THREE from 'three';

const N = 64, M = 14;   // 몸 길이 쪽 · 둘레 쪽 칸 수
const LOOK = {
  corn: { rad: 0.0125, neck: 0.62, hw: 0.94, base: '#e08a4a', dark: '#7c2414', spot: '#c43d1f', belly: '#f4e3cc', eye: '#b8431c' },
  ballpy: { rad: 0.0215, neck: 0.4, hw: 0.64, base: '#3b2a1c', dark: '#1d130c', spot: '#b98d55', belly: '#efe2c8', eye: '#1c130d' }
};
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// 무늬: 가로 = 머리→꼬리, 세로 = 몸 둘레 (가운데가 등, 위아래 끝이 배)
function skin(id) {
  const L = LOOK[id], c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = 2048; c.height = b.height = 256; const x = c.getContext('2d'), y = b.getContext('2d'), r = rnd(id === 'corn' ? 77 : 41);
  x.fillStyle = L.base; x.fillRect(0, 0, 2048, 256);
  const blob = (cx, cy, rx, ry, seed) => { x.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * Math.PI * 2, k = 1 + Math.sin(a * 3 + seed) * 0.1 + Math.sin(a * 5 + seed * 2) * 0.06; x.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); } x.closePath(); };
  if (id === 'corn') {
    for (let i = 0, p = 150; p < 2030; i++) { const w = 27 + r() * 7, q = 1 - p / 2900; blob(p, 128, w * q + 5, 47, i); x.fillStyle = L.dark; x.fill(); blob(p, 128, w * q, 40, i); x.fillStyle = L.spot; x.fill(); [52, 204].forEach((v, k) => { blob(p + 34 * q, v, 13 * q + 2, 15, i + k); x.fillStyle = L.dark; x.fill(); blob(p + 34 * q, v, 9 * q + 1, 11, i + k); x.fillStyle = L.spot; x.fill(); }); p += 72 * q + 8; }
    x.fillStyle = L.spot; x.strokeStyle = L.dark; x.lineWidth = 6; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(34, 128); x.quadraticCurveTo(70, 128 + s * 34, 132, 128 + s * 26); x.lineWidth = 15; x.stroke(); x.strokeStyle = L.spot; x.lineWidth = 8; x.stroke(); x.strokeStyle = L.dark; });
  } else {
    for (let i = 0, p = 150; p < 2040; i++) { const w = 30 + r() * 26; [-1, 1].forEach(s => { const cy = 128 + s * (47 + r() * 14), cx = p + r() * 26; blob(cx, cy, w, 33 + r() * 11, i + s); x.fillStyle = L.spot; x.fill(); blob(cx, cy + s * 9, w * 0.34, 10, i * 2 + s); x.fillStyle = L.base; x.fill(); }); if (r() < 0.55) { blob(p + 50, 128, 20 + r() * 16, 8 + r() * 5, i); x.fillStyle = L.spot; x.fill(); } p += w * 2 + 15; }
    x.strokeStyle = L.spot; x.lineWidth = 9; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(6, 128 + s * 34); x.quadraticCurveTo(64, 128 + s * 44, 140, 128 + s * 36); x.stroke(); });
  }
  const g = x.createLinearGradient(0, 0, 0, 256); [[0, 1], [0.1, 1], [0.17, 0], [0.83, 0], [0.9, 1], [1, 1]].forEach(([p, a]) => g.addColorStop(p, `${L.belly}${a ? 'ff' : '00'}`)); x.fillStyle = g; x.fillRect(0, 0, 2048, 256);
  // 비늘: 어긋난 마름모
  y.fillStyle = '#808080'; y.fillRect(0, 0, 2048, 256);
  for (let j = 0; j < 25; j++) for (let i = -1; i < 172; i++) { const px = (i + (j % 2) * 0.5) * 12, py = j * 10.6, l = 0.86 + r() * 0.26; x.fillStyle = l < 1 ? `rgba(0,0,0,${(1 - l) * 0.9})` : `rgba(255,255,255,${(l - 1) * 0.9})`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 7, py - 6); x.lineTo(px + 14, py); x.lineTo(px + 7, py + 6); x.fill(); const q = y.createRadialGradient(px + 7, py, 0.5, px + 7, py, 7.4); q.addColorStop(0, '#e8e8e8'); q.addColorStop(0.7, '#b0b0b0'); q.addColorStop(1, '#4a4a4a'); y.fillStyle = q; y.beginPath(); y.moveTo(px, py); y.lineTo(px + 7, py - 6); y.lineTo(px + 14, py); y.lineTo(px + 7, py + 6); y.fill(); }
  const tx = (q, s) => { const t = new THREE.CanvasTexture(q); if (s) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }; return [tx(c, true), tx(b)];
}
// 몸 굵기 (0 코끝 → 1 꼬리 끝): 둥근 머리, 잘록한 목, 통통한 몸, 가는 꼬리. 돌려주는 값 [너비, 높이]
const shape = (u, L) => {
  const body = L.neck + (1 - L.neck) * Math.min(1, Math.max(0, (u - 0.075) / 0.2)), tail = u > 0.72 ? Math.max(0.05, 1 - ((u - 0.72) / 0.28) ** 1.35) : 1, hd = Math.max(0, 1 - Math.abs(u - 0.038) / 0.043), w = u < 0.038 ? Math.sqrt(Math.max(0, 1 - ((0.038 - u) / 0.0385) ** 2)) : 1, head = L.hw;
  const q = u < 0.082 ? (u < 0.038 ? head * (0.3 + 0.7 * w) * Math.min(1, u * 90) : L.neck + (head - L.neck) * hd * hd * (3 - 2 * hd)) : body; return [q * tail, q * tail * (u < 0.07 ? 0.66 : 0.9)];
};

export function makeSnake(id, root, len) {
  const L = LOOK[id], k = len / (id === 'corn' ? 0.34 : 0.3), rad = L.rad * k, seg = len / N, [map, bump] = skin(id);
  const mat = new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.1, roughness: 0.42 }), G = new THREE.BufferGeometry(), n = (N + 1) * (M + 1), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), U = new Float32Array(n * 2), ix = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i * (M + 1) + j; U[a * 2] = i / N; U[a * 2 + 1] = j / M; if (i < N && j < M) ix.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setIndex(ix);
  const box = new THREE.Group(), mesh = new THREE.Mesh(G, mat); mesh.frustumCulled = false; box.add(mesh);
  const face = new THREE.Group(), hr = rad * L.hw, ball = new THREE.SphereGeometry(hr * 0.18, 14, 10), eye = new THREE.MeshStandardMaterial({ color: L.eye, roughness: 0.08 }), pupil = new THREE.MeshBasicMaterial({ color: '#080505' }), red = new THREE.MeshStandardMaterial({ color: '#b3313a', roughness: 0.4, side: THREE.DoubleSide });
  [-1, 1].forEach(s => { const e = new THREE.Mesh(ball, eye), p = new THREE.Mesh(ball, pupil); e.position.set(s * hr * 0.74, hr * 0.86, -len * 0.036); p.scale.setScalar(0.62); p.position.copy(e.position); p.position.x += s * hr * 0.08; face.add(e, p); });
  const fork = new THREE.Shape([[-0.07, 0], [0.07, 0], [0.07, 1], [0.34, 1.7], [0, 1.15], [-0.34, 1.7], [-0.07, 1]].map(([x, y]) => new THREE.Vector2(x * hr, y * hr))), tg = new THREE.ShapeGeometry(fork).rotateX(Math.PI / 2), tongue = new THREE.Mesh(tg, red); tongue.position.set(0, hr * 0.42, -hr * 0.2); face.add(tongue); box.add(face);
  const pts = Array.from({ length: N + 1 }, () => new THREE.Vector3()), view = Array.from({ length: N + 1 }, () => new THREE.Vector3()), H = new THREE.Vector3(), F = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), inv = new THREE.Matrix4(), one = new THREE.Vector3(); let far = 0, ready = false, tt = 1;
  // 처음에는 머리 뒤로 몸을 말고 있다
  const curl = (sg) => { const fx = F.x, fz = F.z, R0 = len * 0.115 * (sg / seg); pts[0].copy(H); let a = 0; const cx = H.x - fx * sg * 9 + fz * R0, cz = H.z - fz * sg * 9 - fx * R0, a0 = Math.atan2(-fz * R0, -(-fx * R0)); void a0; for (let i = 1; i <= N; i++) { if (i <= 9) pts[i].set(H.x - fx * sg * i, H.y, H.z - fz * sg * i); else { const r = R0 * (1 + a * 0.052); a += sg / r; const s0 = [-fz, fx]; pts[i].set(cx + (s0[0] * Math.cos(a) - fx * Math.sin(a)) * r, H.y, cz + (s0[1] * Math.cos(a) - fz * Math.sin(a)) * r); } } };
  const tick = (dt, go, s, t) => {
    root.updateWorldMatrix(true, false); const e = root.matrixWorld.elements, ws = Math.hypot(e[0], e[1], e[2]), sg = seg * ws; H.set(e[12], e[13], e[14]); F.set(e[8], 0, e[10]).normalize(); inv.copy(root.matrixWorld).invert();
    if (!ready || H.distanceTo(pts[0]) > sg * 12) { curl(sg); ready = true; } else {
      const mv = Math.hypot(H.x - pts[0].x, H.z - pts[0].z); far += mv; const dy = H.y - pts[0].y; if (Math.abs(dy) > 0 && !root.userData.high) pts.forEach(p => { p.y += dy; }); pts[0].copy(H);
      for (let i = 1; i <= N; i++) { const a = pts[i - 1], b = pts[i]; if (i < 5) { d.copy(H).addScaledVector(F, -sg * i); b.x += (d.x - b.x) * 0.35; b.z += (d.z - b.z) * 0.35; } d.set(b.x - a.x, 0, b.z - a.z); const l = d.length() || 1; b.x = a.x + d.x / l * sg; b.z = a.z + d.z / l * sg; if (root.userData.high) { const y = root.userData.high(b.x, b.z); b.y += (y - b.y) * Math.min(1, dt * 9); } }
    }
    // 물결: 옆으로 살짝 굽이친다
    for (let i = 0; i <= N; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)]; side.set(b.z - a.z, 0, a.x - b.x).normalize(); const am = rad * ws * 0.95 * Math.min(1, Math.max(0, i - 5) / 12) * (1 - 0.5 * i / N); view[i].copy(pts[i]).addScaledVector(side, Math.sin((far - i * sg) / (sg * 17) * Math.PI * 2) * am).applyMatrix4(inv); }
    const fl = s.nap ? 0 : Math.sin(t * 0.9) * 0.3, lift = (s.nap ? 0 : 0.55 + Math.sin(t * 1.3) * 0.25) * rad;
    for (let i = 0; i < 7; i++) { const q = 1 - i / 7; view[i].x += fl * rad * 1.1 * q * q; view[i].y += lift * q * q * 1.6; }
    for (let i = 0; i <= N; i++) {
      const a = view[Math.max(0, i - 1)], b = view[Math.min(N, i + 1)], u = i / N, [w, h] = shape(u, L), br = 1 + (u > 0.15 && u < 0.6 ? Math.sin(t * 2 - u * 3) * 0.012 : 0), rw = rad * w * br, rh = rad * h * br; d.subVectors(a, b).normalize(); side.set(d.z, 0, -d.x).normalize(); up.crossVectors(d, side).normalize(); if (up.y < 0) up.negate(); const c = view[i];
      for (let j = 0; j <= M; j++) { const an = (j / M) * Math.PI * 2 - Math.PI / 2, ca = Math.cos(an), sa = Math.sin(an), flat = sa < 0 ? 0.72 : 1, v = (i * (M + 1) + j) * 3; P[v] = c.x + side.x * ca * rw + up.x * (sa * rh * flat + rh * 0.72); P[v + 1] = c.y + side.y * ca * rw + up.y * (sa * rh * flat + rh * 0.72); P[v + 2] = c.z + side.z * ca * rw + up.z * (sa * rh * flat + rh * 0.72); one.copy(side).multiplyScalar(ca / (rw || 1e-5)).addScaledVector(up, sa / (rh || 1e-5)).normalize(); Q[v] = one.x; Q[v + 1] = one.y; Q[v + 2] = one.z; }
    }
    G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true;
    d.subVectors(view[0], view[3]); face.position.copy(view[0]); face.rotation.set(-Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(d.x, d.z), 0, 'YXZ');
    tt -= dt; if (tt < -0.45) tt = 1 + Math.random() * 2.5; tongue.visible = tt < 0 && !s.nap; tongue.scale.z = Math.max(0.05, Math.sin(-tt / 0.45 * Math.PI)) * 1.25; tongue.rotation.x = Math.sin(t * 40) * 0.22;
  };
  return { box, raw: true, done: true, chain: pts, own: [G, mat, map, bump, ball, eye, pupil, red, tg], tick };
}
