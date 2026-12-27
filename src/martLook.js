// 🏬 가게 크기(1 동네마트 · 2 식자재마트 · 3 대형마트 · 4 복합쇼핑몰 · 5 백화점 · 6 고급 백화점)마다 다른 생김새. 본점(martArt.js)과 전국 지점(BranchMap.jsx)이 같이 쓴다
import { drawLogo } from './martLogo.js';
import { shellBig } from './martBig.js';
const TAU = Math.PI * 2, JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const put = (c, x, y, w, h, r, col) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
const fit = (c, txt, x, y, w, size, col) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px ${JUA}`; const m = c.measureText(txt).width; if (m > w) c.font = `${size * w / m}px ${JUA}`; c.fillStyle = col; c.fillText(txt, x, y); };

// brand 간판 색, dark 진한 색, sun 포인트 색, on 간판 글자 색 / say 간판 양옆 글
export const LOOK = [null,
  { brand: '#2b8a57', dark: '#1b5c39', sun: '#ffc93c', on: '#5a3417', say: ['우리 동네 가게', '어서 오세요'] },
  { brand: '#1f55a8', dark: '#143a75', sun: '#ffd02e', on: '#ffd02e', say: ['통째로 싸게', '한 상자 가득'] },
  { brand: '#d93a48', dark: '#98202d', sun: '#ffc93c', on: '#ffffff', say: ['없는 게 없어요', '오늘도 반가워요'] },
  { brand: '#4a3a8f', dark: '#2f2466', sun: '#e7b84b', on: '#ffe9b0', say: ['지구만큼 큰 즐거움', '천천히 둘러봐요'] },
  { brand: '#7d1f3a', dark: '#541226', sun: '#e0b354', on: '#fff3d6' },
  { brand: '#14463f', dark: '#0b2d28', sun: '#f0cd7a', on: '#ffe9b0' }];

// 노랑·검정 안전 띠
export const hazard = (c, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#ffd02e'; c.fillRect(x, y, w, h); c.fillStyle = '#2a3038'; for (let k = x - h * 2; k < x + w; k += h * 2.6) { c.beginPath(); c.moveTo(k, y + h); c.lineTo(k + h, y); c.lineTo(k + h * 2.3, y); c.lineTo(k + h * 1.3, y + h); c.fill(); } c.restore(); };
// 나무 판자 (세로 골)
export const planks = (c, x, y, w, h, n, col = ['#c89a63', '#a5743f']) => { c.fillStyle = lg(c, 0, y, 0, y + h, [[0, col[0]], [1, col[1]]]); c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(80,45,15,0.32)'; c.lineWidth = 1.2; for (let i = 1; i < n; i++) { c.beginPath(); c.moveTo(x + w * i / n, y); c.lineTo(x + w * i / n, y + h); c.stroke(); } };
const smile = (c, x, y, r, col, line) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = line; c.lineWidth = r * 0.22; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + r * 0.06, r * 0.5, 0.3, Math.PI - 0.3); c.stroke(); c.fillStyle = line; [-1, 1].forEach(k => { c.beginPath(); c.arc(x + k * r * 0.34, y - r * 0.22, r * 0.11, 0, TAU); c.fill(); }); };

// 천장·간판·벽·바닥. m = { W, H, ceil 천장 아래, fasc 간판 아래, fy 바닥 시작, unit 간격 기준, mids 간판 글자 자리, title, tw 글자 폭, say 양옆 글 }
export function paintShell(c, m, lv) {
  const { W, H, ceil, fasc, fy, unit } = m, T = LOOK[lv], fh = H - fy, sh = fasc - ceil, n = Math.max(4, Math.round(W / unit * 6));
  if (lv === 3 || lv === 4) shellBig(c, m, lv); else {
  // 벽
  if (lv === 1) { c.fillStyle = lg(c, 0, fasc, 0, fy, [[0, '#fbf1dc'], [1, '#f1dfbe']]); c.fillRect(0, 0, W, fy); planks(c, 0, fasc + (fy - fasc) * 0.6, W, (fy - fasc) * 0.4, n * 5, ['#e2c08d', '#cfa569']); }
  else if (lv === 2) { c.fillStyle = lg(c, 0, 0, 0, fy, [[0, '#aeb9c5'], [1, '#c9d1da']]); c.fillRect(0, 0, W, fy); const g = unit * 0.016; for (let x = 0; x < W; x += g) { c.fillStyle = 'rgba(70,85,105,0.2)'; c.fillRect(x, 0, g * 0.35, fy); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + g * 0.5, 0, g * 0.25, fy); } }
  else if (lv === 3) { c.fillStyle = lg(c, 0, 0, 0, fy, [[0, '#ffffff'], [1, '#eef1f5']]); c.fillRect(0, 0, W, fy); c.fillStyle = '#ffe3a1'; c.fillRect(0, fasc, W, (fy - fasc) * 0.1); }
  else { c.fillStyle = lg(c, 0, 0, 0, fy, lv === 6 ? [[0, '#f3f7f4'], [1, '#dfe9e3']] : [[0, '#fffaf0'], [1, '#f1e6d6']]); c.fillRect(0, 0, W, fy); }
  // 천장
  if (lv === 1) { planks(c, 0, 0, W, ceil, n * 2, ['#8a5a30', '#a8733f']); for (let i = 0; i < n; i++) { const x = W * (i + 0.5) / n; c.save(); c.shadowColor = '#ffdf8a'; c.shadowBlur = ceil; c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(x, ceil * 0.55, ceil * 0.26, 0, TAU); c.fill(); c.restore(); } }
  else if (lv === 2) { c.fillStyle = '#394452'; c.fillRect(0, 0, W, ceil); c.strokeStyle = '#8a98a9'; c.lineWidth = Math.max(1.5, ceil * 0.09); c.beginPath(); for (let i = 0; i <= n * 8; i++) c.lineTo(W * i / (n * 8), i % 2 ? ceil * 0.14 : ceil * 0.88); c.stroke(); c.fillStyle = '#8a98a9'; c.fillRect(0, 0, W, ceil * 0.12); c.fillRect(0, ceil * 0.88, W, ceil * 0.12); for (let i = 0; i < n; i += 2) { const x = W * (i + 0.5) / n, r = ceil * 0.5; c.save(); c.shadowColor = '#e9f6ff'; c.shadowBlur = r * 2; c.fillStyle = '#f4fbff'; c.beginPath(); c.moveTo(x - r * 0.5, ceil * 0.3); c.lineTo(x + r * 0.5, ceil * 0.3); c.lineTo(x + r * 1.1, ceil * 0.8); c.lineTo(x - r * 1.1, ceil * 0.8); c.fill(); c.restore(); } }
  else if (lv === 3) { c.fillStyle = '#dfe5ec'; c.fillRect(0, 0, W, ceil); for (let i = 0; i < n * 2; i++) { const w = W / (n * 2); c.save(); c.shadowColor = '#fff'; c.shadowBlur = 10; put(c, w * (i + 0.12), ceil * 0.18, w * 0.76, ceil * 0.6, 2, '#ffffff'); c.restore(); } }
  else if (lv > 4) { c.fillStyle = lv === 5 ? '#efe3d2' : '#d9c48e'; c.fillRect(0, 0, W, ceil); const w = W / (n * 2); for (let i = 0; i < n * 2; i++) { put(c, w * (i + 0.08), ceil * 0.12, w * 0.84, ceil * 0.66, 2, lv === 5 ? '#fffaf0' : '#f7ebc8'); c.save(); c.shadowColor = '#fff3c4'; c.shadowBlur = 8; c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(w * (i + 0.5), ceil * 0.45, ceil * 0.16, 0, TAU); c.fill(); c.restore(); } c.fillStyle = T.sun; c.fillRect(0, ceil * 0.88, W, ceil * 0.14); }
  else { c.fillStyle = lg(c, 0, 0, 0, ceil, [[0, '#86c8ef'], [1, '#d7effc']]); c.fillRect(0, 0, W, ceil); c.strokeStyle = '#fff'; c.lineWidth = 2; const w = W / (n * 2); for (let i = 0; i <= n * 2; i++) { c.beginPath(); c.moveTo(i * w - w / 2, ceil); c.lineTo(i * w, 0); c.lineTo(i * w + w / 2, ceil); c.stroke(); } c.fillStyle = T.sun; c.fillRect(0, ceil * 0.9, W, ceil * 0.12); }
  // 간판 띠
  if (lv === 1) {   // 줄무늬 차양 + 나무 간판
    const s = sh * 0.62, k = Math.ceil(W / s); for (let i = 0; i < k; i++) { const x = i * s; c.fillStyle = lg(c, 0, ceil, 0, fasc, i % 2 ? [[0, '#fffdf6'], [1, '#efe6d2']] : [[0, '#37a068'], [1, T.brand]]); c.beginPath(); c.moveTo(x, ceil); c.lineTo(x + s, ceil); c.lineTo(x + s, fasc - s * 0.32); c.arc(x + s / 2, fasc - s * 0.42, s / 2, 0.2, Math.PI - 0.2); c.lineTo(x, ceil); c.fill(); }
  } else {
    c.fillStyle = lg(c, 0, ceil, 0, fasc, lv === 2 ? [[0, '#2a66c2'], [1, T.brand]] : lv === 3 ? [[0, '#ee5662'], [1, T.brand]] : [[0, ['', '', '', '', '#6250b3', '#9c2f4f', '#1f6359'][lv]], [1, T.brand]]); c.fillRect(0, ceil, W, sh);
    if (lv === 2) hazard(c, 0, fasc - sh * 0.13, W, sh * 0.13); else { c.fillStyle = T.sun; c.fillRect(0, fasc - sh * 0.09, W, sh * 0.09); if (lv === 3) { c.fillStyle = '#fff'; c.fillRect(0, fasc - sh * 0.15, W, sh * 0.06); } else c.fillRect(0, ceil, W, sh * 0.05); }
    c.fillStyle = lg(c, 0, fasc, 0, fasc + H * 0.03, [[0, 'rgba(30,50,60,0.25)'], [1, 'rgba(30,50,60,0)']]); c.fillRect(0, fasc, W, H * 0.03);
  }
  m.mids.forEach(mid => {
    const z = sh * (lv === 1 ? 0.56 : lv === 2 ? 0.68 : 0.7), y = ceil + sh * (lv === 1 ? 0.45 : 0.45), opt = { max: (m.tw || W * 0.5) - z, tail: m.tail || '' };
    if (lv === 1) { const w = drawLogo(c, 1, 0, 0, z, { ...opt, measure: true }) + z * 0.9; c.save(); c.shadowColor = 'rgba(60,30,5,0.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2; put(c, mid - w / 2, y - sh * 0.4, w, sh * 0.8, sh * 0.1, '#7a4a22'); c.restore(); put(c, mid - w / 2 + z * 0.09, y - sh * 0.35, w - z * 0.18, sh * 0.7, sh * 0.07, '#5a3417'); }
    drawLogo(c, lv, mid, y, z, opt);
  });
  if (m.say) { c.textBaseline = 'middle'; c.font = `${sh * 0.3}px ${JUA}`; [[W * 0.02, 'left', T.say[0]], [W * 0.98, 'right', T.say[1]]].forEach(([x, a, s]) => { if (lv === 1) { const w = c.measureText(s).width + sh * 0.4; put(c, a === 'left' ? x - sh * 0.2 : x - w + sh * 0.2, ceil + sh * 0.2, w, sh * 0.5, sh * 0.1, '#fffaf0'); } c.textAlign = a; c.fillStyle = lv === 1 ? T.dark : 'rgba(255,255,255,0.92)'; c.fillText(s, x, ceil + sh * 0.46); }); }
  }
  // 바닥
  c.save(); c.beginPath(); c.rect(0, fy, W, fh); c.clip();
  const F = [null, ['#c8935a', '#e0b37c', '#edc794'], ['#a9b0b8', '#bcc2c9', '#cbd0d5'], ['#dde2e8', '#f1f4f7', '#ffffff'], ['#e3d6c3', '#f4ebdf', '#fffaf2'], ['#d9cdbf', '#f1e8dd', '#fffdf9'], ['#cdd9d2', '#ecf3ee', '#ffffff']][lv]; c.fillStyle = lg(c, 0, fy, 0, H, [[0, F[0]], [0.35, F[1]], [1, F[2]]]); c.fillRect(0, fy, W, fh);
  const row = (k, q) => fy + fh * Math.pow(k / q, 1.5), fan = (x) => W / 2 + (x - W / 2) * 1.9;
  if (lv === 1) { c.strokeStyle = 'rgba(110,65,25,0.35)'; c.lineWidth = 1.3; for (let k = 1; k < 11; k++) { const a = row(k - 1, 10), b = row(k, 10); c.beginPath(); c.moveTo(0, b); c.lineTo(W, b); c.stroke(); for (let x = (k % 3) * unit * 0.07 - unit * 0.1; x < W; x += unit * 0.21) { c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.stroke(); } } }
  else {
    c.strokeStyle = lv === 2 ? 'rgba(70,80,92,0.35)' : lv === 3 ? 'rgba(120,135,150,0.22)' : 'rgba(165,130,80,0.35)'; c.lineWidth = lv === 2 ? 2 : 1.2; const q = lv === 2 ? 4 : 9, d = unit * (lv === 2 ? 0.2 : 0.075);
    if (lv > 2) { c.fillStyle = lv === 3 ? 'rgba(217,58,72,0.13)' : T.brand + (lv === 4 ? '20' : '30'); for (let k = 0; k < q; k++) for (let i = -Math.ceil(W / d / 2); i < W / d / 2; i++) if (lv === 3 ? k === 3 || k === 4 : (i + k) % 2 === 0) { const a = row(k, q), b = row(k + 1, q), f = (x, y) => x + (fan(x) - x) * (y - fy) / fh, x = W / 2 + i * d; c.beginPath(); c.moveTo(f(x, a), a); c.lineTo(f(x + d, a), a); c.lineTo(f(x + d, b), b); c.lineTo(f(x, b), b); c.fill(); } }
    for (let k = 1; k < q; k++) { c.beginPath(); c.moveTo(0, row(k, q)); c.lineTo(W, row(k, q)); c.stroke(); } for (let i = -Math.ceil(W / d / 2); i <= W / d / 2; i++) { const x = W / 2 + i * d; c.beginPath(); c.moveTo(x, fy); c.lineTo(fan(x), H); c.stroke(); }
    if (lv === 2) { c.fillStyle = '#ffd02e'; [0.14, 0.62].forEach(k => c.fillRect(0, fy + fh * k, W, Math.max(3, fh * 0.018))); }
    else for (let i = 0; i < n; i++) { const x = W * (i + 0.5) / n, w = unit * 0.035; c.fillStyle = lg(c, 0, fy, 0, H, [[0, 'rgba(255,255,255,0.85)'], [0.7, 'rgba(255,255,255,0)']]); c.beginPath(); c.moveTo(x - w, fy); c.lineTo(x + w, fy); c.lineTo(x + w * 2.4, H); c.lineTo(x - w * 2.4, H); c.fill(); }
  }
  c.restore(); c.fillStyle = lg(c, 0, fy, 0, fy + fh * 0.07, [[0, 'rgba(40,55,70,0.3)'], [1, 'rgba(40,55,70,0)']]); c.fillRect(0, fy, W, fh * 0.07);
}

// 코너 이름표
export function hangSign(c, x, y, w, h, col, txt, lv) {
  c.save(); c.shadowColor = 'rgba(20,40,60,0.3)'; c.shadowBlur = 6; c.shadowOffsetY = 2; const x0 = x - w / 2, y0 = y - h / 2;
  if (lv === 1) { put(c, x0, y0, w, h, h * 0.14, '#9a6636'); c.restore(); put(c, x0 + h * 0.1, y0 + h * 0.1, w - h * 0.2, h * 0.8, h * 0.08, '#33463d'); fit(c, txt, x, y + h * 0.02, w - h * 0.5, h * 0.58, '#fffbe8'); put(c, x - w * 0.2, y0 + h * 0.78, w * 0.4, h * 0.07, 1, col); return; }
  if (lv === 2) { c.fillStyle = '#5d6b7c'; [-0.36, 0.36].forEach(k => c.fillRect(x + w * k - 1, y0 - h * 0.25, 2, h * 0.3)); put(c, x0, y0, w, h, 2, '#ffd02e'); c.restore(); c.fillStyle = col; c.fillRect(x0, y0 + h * 0.86, w, h * 0.14); fit(c, txt, x, y + h * -0.02, w * 0.92, h * 0.7, '#1c2430'); return; }
  put(c, x0, y0, w, h, h * 0.3, lv === 3 ? col : LOOK[lv].dark); c.restore(); if (lv > 3) { c.strokeStyle = LOOK[lv].sun; c.lineWidth = Math.max(1, h * 0.07); rr(c, x0, y0, w, h, h * 0.3); c.stroke(); } fit(c, txt, x, y + h * 0.04, w * 0.9, h * 0.66, '#fff');
}
