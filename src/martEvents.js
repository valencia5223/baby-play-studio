// 🦝🎅 유나마트에 가끔 생기는 일: 너구리 도둑(콕콕 세 번 눌러 쫓아냄) · 산타 할아버지(콕 누르면 물건을 선물로 채워 줌)
//  - 여기는 그림과 숫자만. 움직임은 ShopGame.jsx 의 stepEvent / tapEvent
const TAU = Math.PI * 2;
export const EV_FIRST = [70, 110], EV_EVERY = [150, 260];   // 처음 · 그다음 나타나는 간격(초). 마트 화면을 보고 있을 때만 시간이 간다
export const THIEF_HITS = 3, THIEF_WAIT = 11, THIEF_KINDS = 3, THIEF_N = 2;   // 몇 번 눌러야 도망가나 · 몇 초 안에 · 훔치는 물건 가짓수 · 가지마다 개수
export const SANTA_WAIT = 16, SANTA_KINDS = 6, SANTA_N = 3;                   // 기다려 주는 시간(초) · 선물 가짓수 · 가지마다 개수
// 12월에는 산타가 더 자주 온다. 같은 일이 세 번 이어지지 않는다
export const pickEvent = (last = [], month = new Date().getMonth()) => {
  if (last.length > 1 && last[0] === last[1]) return last[0] === 'santa' ? 'thief' : 'santa';
  return Math.random() < (month === 11 ? 0.6 : 0.45) ? 'santa' : 'thief';
};
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const fillEl = (c, col, ...a) => { c.fillStyle = col; ell(c, ...a); c.fill(); };
const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const grad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

// 자루: 입구를 묶은 천 주머니 (full 0~1 만큼 불룩)
function sack(c, x, y, r, full, col, dark, tie) {
  const w = r * (0.6 + 0.4 * full), h = r * (0.75 + 0.35 * full);
  c.fillStyle = grad(c, y - h * 2, y, col, dark); c.beginPath(); c.moveTo(x - w * 0.24, y - h * 1.75); c.bezierCurveTo(x - w * 1.5, y - h * 1.1, x - w * 1.2, y, x, y); c.bezierCurveTo(x + w * 1.2, y, x + w * 1.5, y - h * 1.1, x + w * 0.24, y - h * 1.75); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(x - w * 0.24, y - h * 1.72); c.lineTo(x - w * 0.46, y - h * 2.08); c.quadraticCurveTo(x, y - h * 1.92, x + w * 0.46, y - h * 2.08); c.lineTo(x + w * 0.24, y - h * 1.72); c.closePath(); c.fill();
  line(c, tie, r * 0.1, [[x - w * 0.26, y - h * 1.73], [x + w * 0.26, y - h * 1.73]]);
}

// 너구리 도둑. 발밑 가운데가 원점, 키 약 1.15S, 오른쪽을 본다. o = { walk: 걸음 위상 | null, hit: 0~1 (방금 맞음), full: 자루, run }
export function drawThief(c, S, t, { walk = null, hit = 0, full = 0, run = false } = {}) {
  const u = S, st = walk == null ? 0 : Math.sin(walk), bob = walk == null ? Math.sin(t * 3) * 0.008 : Math.abs(Math.cos(walk)) * 0.03;
  c.save(); c.translate(0, -bob * u); if (hit > 0) c.rotate(Math.sin(hit * 20) * 0.16 * hit); else if (run) c.rotate(0.1);
  // 꼬리 (줄무늬)
  c.save(); c.translate(-0.17 * u, -0.27 * u); c.rotate(-0.5 + Math.sin(t * 5) * 0.12); for (let i = 0; i < 5; i++) fillEl(c, i % 2 ? '#3d3f4a' : '#8d8f9c', -(0.05 + i * 0.062) * u, -i * 0.018 * u, 0.062 * u, (0.078 - i * 0.006) * u); c.restore();
  if (full > 0) sack(c, -0.29 * u, -0.28 * u, 0.24 * u, full, '#d8b483', '#a97c48', '#7a5229');
  // 다리 · 몸 (흑백 줄무늬 옷)
  [[-0.08, st], [0.08, -st]].forEach(([x, k]) => { line(c, '#4a4c59', 0.1 * u, [[x * u, -0.24 * u], [(x + k * 0.11) * u, (-0.05 - Math.max(0, k) * 0.03) * u]]); fillEl(c, '#2f313b', (x + k * 0.11 + 0.03) * u, (-0.03 - Math.max(0, k) * 0.03) * u, 0.08 * u, 0.04 * u); });
  c.save(); ell(c, 0, -0.37 * u, 0.2 * u, 0.215 * u); c.fillStyle = '#f7f7fa'; c.fill(); c.clip(); c.fillStyle = '#34363f'; for (let i = 0; i < 4; i++) c.fillRect(-u, (-0.55 + i * 0.105) * u, 2 * u, 0.052 * u); c.restore();
  // 팔: 살금살금 앞으로 뻗거나, 맞으면 번쩍
  const ay = hit > 0 ? -0.72 : -0.42 + Math.sin(t * 6) * 0.015; line(c, '#6d6f7d', 0.075 * u, [[0.13 * u, -0.46 * u], [(hit > 0 ? 0.27 : 0.3) * u, ay * u]]); fillEl(c, '#2f313b', (hit > 0 ? 0.27 : 0.32) * u, ay * u, 0.048 * u, 0.048 * u);
  line(c, '#6d6f7d', 0.075 * u, [[-0.13 * u, -0.46 * u], [(hit > 0 ? -0.28 : -0.24) * u, (hit > 0 ? -0.72 : full > 0 ? -0.55 : -0.36) * u]]); fillEl(c, '#2f313b', (hit > 0 ? -0.28 : -0.24) * u, (hit > 0 ? -0.72 : full > 0 ? -0.55 : -0.36) * u, 0.046 * u, 0.046 * u);
  // 머리
  const hy = -0.8 * u; [-1, 1].forEach(k => { fillEl(c, '#6d6f7d', k * 0.17 * u, hy - 0.17 * u, 0.075 * u, 0.085 * u, k * 0.35); fillEl(c, '#e9b9c4', k * 0.17 * u, hy - 0.16 * u, 0.038 * u, 0.047 * u, k * 0.35); });
  c.fillStyle = grad(c, hy - 0.24 * u, hy + 0.2 * u, '#a3a5b2', '#7d7f8d'); ell(c, 0, hy, 0.265 * u, 0.225 * u); c.fill();
  fillEl(c, '#f2f2f5', 0.03 * u, hy + 0.1 * u, 0.15 * u, 0.105 * u); [-1, 1].forEach(k => fillEl(c, '#f2f2f5', (0.02 + k * 0.12) * u, hy - 0.09 * u, 0.075 * u, 0.026 * u, k * 0.25));
  // 검은 눈가리개
  c.fillStyle = '#25262e'; c.beginPath(); c.roundRect(-0.235 * u, hy - 0.075 * u, 0.5 * u, 0.115 * u, 0.055 * u); c.fill(); line(c, '#25262e', 0.03 * u, [[-0.23 * u, hy - 0.02 * u], [-0.33 * u, hy - 0.05 * u + Math.sin(t * 7) * 0.012 * u]]); line(c, '#25262e', 0.026 * u, [[-0.23 * u, hy - 0.01 * u], [-0.32 * u, hy + 0.03 * u]]);
  const look = walk == null ? Math.sin(t * 1.7) * 0.02 : 0.016;
  [-1, 1].forEach(k => { const x = (0.025 + k * 0.1) * u; if (hit > 0) { line(c, '#ffffff', 0.02 * u, [[x - 0.03 * u, hy - 0.045 * u], [x + 0.025 * u, hy - 0.018 * u], [x - 0.03 * u, hy + 0.01 * u]].map(([a, b]) => [k < 0 ? a : 2 * x - a, b])); return; } fillEl(c, '#ffffff', x, hy - 0.018 * u, 0.046 * u, 0.048 * u); fillEl(c, '#1b1b22', x + look * u, hy - 0.014 * u, 0.026 * u, 0.03 * u); fillEl(c, '#ffffff', x + (look + 0.009) * u, hy - 0.026 * u, 0.009 * u, 0.009 * u); });
  fillEl(c, '#25262e', 0.045 * u, hy + 0.062 * u, 0.034 * u, 0.025 * u);
  if (hit > 0) fillEl(c, '#8c3040', 0.045 * u, hy + 0.135 * u, 0.034 * u, 0.034 * u); else { c.strokeStyle = '#25262e'; c.lineWidth = 0.014 * u; c.lineCap = 'round'; c.beginPath(); c.arc(0.045 * u, hy + 0.1 * u, 0.045 * u, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  // 비니 모자
  c.fillStyle = '#34363f'; c.beginPath(); c.ellipse(0, hy - 0.13 * u, 0.215 * u, 0.15 * u, 0, Math.PI, TAU); c.closePath(); c.fill(); c.fillStyle = '#4c4f5c'; c.beginPath(); c.roundRect(-0.225 * u, hy - 0.165 * u, 0.45 * u, 0.055 * u, 0.027 * u); c.fill();
  c.restore();
}

// 산타 할아버지. 발밑 가운데가 원점, 키 약 1.6S. o = { walk, wave, give: 0~1 자루를 여는 중, full }
export function drawSanta(c, S, t, { walk = null, wave = false, happy = false, full = 1 } = {}) {
  const u = S, st = walk == null ? 0 : Math.sin(walk), bob = walk == null ? Math.sin(t * 2.2) * 0.006 : Math.abs(Math.cos(walk)) * 0.025;
  c.save(); sack(c, -0.42 * u, 0, 0.36 * u, 0.3 + 0.7 * full, '#c98d4f', '#8f5a2a', '#e0b04a');
  c.translate(0, -bob * u - (happy ? Math.abs(Math.sin(t * 6)) * 0.04 * u : 0));
  [[-0.11, st], [0.11, -st]].forEach(([x, k]) => { line(c, '#b3202c', 0.17 * u, [[x * u, -0.34 * u], [(x + k * 0.1) * u, -0.13 * u]]); c.fillStyle = '#2a2a30'; c.beginPath(); c.roundRect((x + k * 0.1 - 0.09) * u, (-0.14 - Math.max(0, k) * 0.03) * u, 0.21 * u, 0.14 * u, 0.05 * u); c.fill(); c.fillStyle = '#fbfbfd'; c.beginPath(); c.roundRect((x + k * 0.1 - 0.1) * u, (-0.18 - Math.max(0, k) * 0.03) * u, 0.2 * u, 0.055 * u, 0.027 * u); c.fill(); });
  // 왼팔(자루 끈) → 몸 → 오른팔
  line(c, '#a81c28', 0.14 * u, [[-0.25 * u, -0.76 * u], [-0.37 * u, -0.6 * u]]); fillEl(c, '#3f7d4e', -0.39 * u, -0.57 * u, 0.066 * u, 0.066 * u);
  const g = c.createRadialGradient(-0.08 * u, -0.7 * u, 0.05 * u, 0, -0.58 * u, 0.42 * u); g.addColorStop(0, '#ea4452'); g.addColorStop(1, '#b61f2c'); c.fillStyle = g; ell(c, 0, -0.58 * u, 0.33 * u, 0.34 * u); c.fill();
  c.fillStyle = '#fbfbfd'; c.beginPath(); c.roundRect(-0.05 * u, -0.88 * u, 0.1 * u, 0.6 * u, 0.05 * u); c.fill(); c.beginPath(); c.roundRect(-0.3 * u, -0.34 * u, 0.6 * u, 0.09 * u, 0.045 * u); c.fill();
  c.fillStyle = '#2a2a30'; c.beginPath(); c.roundRect(-0.325 * u, -0.55 * u, 0.65 * u, 0.085 * u, 0.03 * u); c.fill(); c.strokeStyle = '#f2c14e'; c.lineWidth = 0.026 * u; c.beginPath(); c.roundRect(-0.065 * u, -0.565 * u, 0.13 * u, 0.115 * u, 0.02 * u); c.stroke();
  const wa = wave ? -1.13 + Math.sin(t * 9) * 0.05 : -0.55, wx = wave ? 0.42 + Math.sin(t * 9) * 0.04 : 0.36; line(c, '#c9283a', 0.14 * u, [[0.25 * u, -0.76 * u], [wx * u, (wa + 0.05) * u]]); fillEl(c, '#fbfbfd', (wx * 0.93 + 0.01) * u, (wa + 0.09) * u, 0.082 * u, 0.05 * u, wave ? 0.3 : -0.5); fillEl(c, '#3f7d4e', wx * u, wa * u, 0.07 * u, 0.07 * u);
  // 머리: 얼굴 → 수염 → 콧수염 → 모자
  const hy = -1.1 * u; fillEl(c, '#fbd6c0', 0, hy, 0.21 * u, 0.2 * u); [-1, 1].forEach(k => fillEl(c, 'rgba(240,120,120,0.45)', k * 0.12 * u, hy + 0.035 * u, 0.045 * u, 0.032 * u));
  c.fillStyle = grad(c, hy, hy + 0.36 * u, '#ffffff', '#e3e7f0'); c.beginPath(); c.moveTo(-0.215 * u, hy - 0.02 * u); c.bezierCurveTo(-0.29 * u, hy + 0.2 * u, -0.12 * u, hy + 0.36 * u, 0, hy + 0.37 * u); c.bezierCurveTo(0.12 * u, hy + 0.36 * u, 0.29 * u, hy + 0.2 * u, 0.215 * u, hy - 0.02 * u); c.quadraticCurveTo(0.13 * u, hy + 0.1 * u, 0, hy + 0.075 * u); c.quadraticCurveTo(-0.13 * u, hy + 0.1 * u, -0.215 * u, hy - 0.02 * u); c.fill();
  fillEl(c, '#a34150', 0, hy + 0.135 * u, 0.042 * u, (happy || wave ? 0.036 : 0.018) * u); [-1, 1].forEach(k => fillEl(c, '#ffffff', k * 0.066 * u, hy + 0.09 * u, 0.085 * u, 0.036 * u, k * 0.28)); fillEl(c, '#f2a58c', 0, hy + 0.045 * u, 0.042 * u, 0.034 * u);
  const blink = t % 3.4 > 3.25; [-1, 1].forEach(k => { const x = k * 0.082 * u; line(c, '#f4f6fa', 0.026 * u, [[x - 0.032 * u, hy - 0.072 * u], [x + 0.032 * u, hy - 0.078 * u]]); if (blink || happy) { c.strokeStyle = '#3a2a22'; c.lineWidth = 0.014 * u; c.beginPath(); c.arc(x, hy - 0.004 * u, 0.026 * u, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { fillEl(c, '#2b1d16', x, hy - 0.016 * u, 0.02 * u, 0.025 * u); fillEl(c, '#ffffff', x + 0.007 * u, hy - 0.025 * u, 0.007 * u, 0.007 * u); } });
  const sw = Math.sin(t * 2.5) * 0.02; c.fillStyle = grad(c, hy - 0.45 * u, hy - 0.1 * u, '#ea4452', '#b61f2c'); c.beginPath(); c.moveTo(-0.215 * u, hy - 0.1 * u); c.quadraticCurveTo(-0.14 * u, hy - 0.42 * u, 0.08 * u, hy - 0.4 * u); c.quadraticCurveTo((0.27 + sw) * u, hy - 0.36 * u, (0.3 + sw) * u, hy - 0.14 * u); c.quadraticCurveTo(0.24 * u, hy - 0.24 * u, 0.2 * u, hy - 0.1 * u); c.closePath(); c.fill();
  c.fillStyle = '#fbfbfd'; c.beginPath(); c.roundRect(-0.235 * u, hy - 0.155 * u, 0.47 * u, 0.09 * u, 0.045 * u); c.fill(); fillEl(c, '#ffffff', (0.3 + sw) * u, hy - 0.12 * u, 0.055 * u, 0.055 * u);
  c.restore();
}
