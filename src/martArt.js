// 🛒 유나마트 그림: 포장 상품(병·캔·상자·봉지…)·매장(벽 진열대·과일 매대·셀프계산대)·배치. ShopGame.jsx 가 쓴다
//  - 상품은 u = 반지름쯤 되는 크기로 원점 가운데에 그린다 (ShopGame 의 drawGood 이 한 번 그려 두고 복사)
//  - 매장과 물건은 화면 크기·재고가 바뀔 때만 다시 그려 두고 통째로 복사한다 (아이패드에서 가볍게)
import { freeCanvas } from './spriteBank.js';
import { isBlank } from './dropPics.js';
import { SHOP_UNITS, SHOP_ISLANDS, PRICE, unitsAt, UNITS_PER_SCREEN, isPremium, MART_LV } from './shopData.js';
import { PREMIUM_FN } from './martPremium.js';
import { FASHION_FN } from './martFashion.js';
import { drawLogo } from './martLogo.js';
import { seasonOf } from './season.js';
import { garland } from './seasonArt.js';
import { paintDesk } from './checkoutArt.js';
import { layoutBig, paintMall, aisle, zoneSign, cratesU, plaza, shopFront, awning, marblePod, plant, tint } from './martBig.js';
import { LOOK, paintShell, hangSign, hazard, planks } from './martLook.js';

const TAU = Math.PI * 2;
const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
export const SUN = '#ffc93c';
const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
// 둥근 통에 빛이 도는 느낌 (왼쪽 밝고 오른쪽 어둡게)
const round = (c, x0, x1, col) => lg(c, x0, 0, x1, 0, [[0, shade(col, -0.28)], [0.18, shade(col, 0.05)], [0.34, shade(col, 0.5)], [0.5, col], [0.82, shade(col, -0.14)], [1, shade(col, -0.4)]]);
const fit = (c, txt, x, y, w, size, col, line) => {
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px ${JUA}`; const m = c.measureText(txt).width; if (m > w) c.font = `${size * w / m}px ${JUA}`;
  if (line) { c.strokeStyle = line; c.lineWidth = size * 0.22; c.lineJoin = 'round'; c.strokeText(txt, x, y); } c.fillStyle = col; c.fillText(txt, x, y);
};
// 포장지에 넣는 작은 그림
const PIC = {
  chip: (c, s) => { [[-0.3, 0.1, -0.4], [0.3, 0.05, 0.5], [0, -0.2, 0.1]].forEach(([x, y, a]) => { c.save(); c.translate(x * s, y * s); c.rotate(a); c.fillStyle = '#f6c343'; c.beginPath(); c.ellipse(0, 0, s * 0.42, s * 0.3, 0, 0, TAU); c.fill(); c.strokeStyle = '#d99a1c'; c.lineWidth = s * 0.05; c.stroke(); c.restore(); }); },
  ring: (c, s) => { c.strokeStyle = '#f59e54'; c.lineWidth = s * 0.2; [[-0.25, 0.1], [0.28, 0], [0, -0.25]].forEach(([x, y]) => { c.beginPath(); c.arc(x * s, y * s, s * 0.24, 0.5, 5.4); c.stroke(); }); },
  cookie: (c, s) => { c.fillStyle = '#c98a4b'; c.beginPath(); c.arc(0, 0, s * 0.5, 0, TAU); c.fill(); c.fillStyle = '#4b2a17'; [[-0.2, -0.15], [0.18, -0.2], [0, 0.1], [-0.25, 0.2], [0.27, 0.15]].forEach(([x, y]) => { c.beginPath(); c.arc(x * s, y * s, s * 0.08, 0, TAU); c.fill(); }); },
  corn: (c, s) => { c.fillStyle = '#fff3d0'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i * 2.4) * s * 0.3, Math.sin(i * 2.4) * s * 0.25, s * 0.2, 0, TAU); c.fill(); c.strokeStyle = '#e8b64c'; c.lineWidth = s * 0.03; c.stroke(); } },
  gummy: (c, s) => ['#ef4444', '#facc15', '#22c55e'].forEach((k, i) => { c.fillStyle = k; const x = (i - 1) * s * 0.42, y = (i % 2) * s * 0.18; c.beginPath(); c.arc(x, y - s * 0.16, s * 0.15, 0, TAU); c.ellipse(x, y + s * 0.12, s * 0.17, s * 0.22, 0, 0, TAU); c.fill(); }),
  noodle: (c, s) => { c.fillStyle = '#c2410c'; c.beginPath(); c.ellipse(0, 0.05 * s, s * 0.6, s * 0.36, 0, 0, TAU); c.fill(); c.strokeStyle = '#fcd34d'; c.lineWidth = s * 0.07; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i - 1.5) * s * 0.22, 0.05 * s, s * 0.18, 0, TAU); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s * 0.2, -0.08 * s, s * 0.17, s * 0.13, 0, 0, TAU); c.fill(); c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(s * 0.2, -0.08 * s, s * 0.07, 0, TAU); c.fill(); },
  fish: (c, s) => { c.fillStyle = '#e0f2fe'; c.beginPath(); c.ellipse(-0.08 * s, 0, s * 0.42, s * 0.2, 0, 0, TAU); c.moveTo(s * 0.25, 0); c.lineTo(s * 0.55, -s * 0.22); c.lineTo(s * 0.55, s * 0.22); c.fill(); c.fillStyle = '#0f172a'; c.beginPath(); c.arc(-s * 0.3, -s * 0.04, s * 0.04, 0, TAU); c.fill(); },
  berry: (c, s) => { c.fillStyle = '#e11d48'; c.beginPath(); c.moveTo(0, s * 0.5); c.bezierCurveTo(-s * 0.6, s * 0.05, -s * 0.45, -s * 0.4, 0, -s * 0.25); c.bezierCurveTo(s * 0.45, -s * 0.4, s * 0.6, s * 0.05, 0, s * 0.5); c.fill(); c.fillStyle = '#fde68a'; [[-0.18, 0], [0.15, -0.03], [0, 0.2]].forEach(([x, y]) => { c.beginPath(); c.arc(x * s, y * s, s * 0.035, 0, TAU); c.fill(); }); c.fillStyle = '#22a34a'; c.beginPath(); c.ellipse(0, -s * 0.3, s * 0.28, s * 0.09, 0, 0, TAU); c.fill(); },
  ball: (col) => (c, s) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0.04 * s, s * 0.42, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(-s * 0.14, -s * 0.12, s * 0.12, s * 0.08, -0.6, 0, TAU); c.fill(); c.fillStyle = '#2f9e44'; c.beginPath(); c.ellipse(s * 0.12, -s * 0.42, s * 0.16, s * 0.08, -0.4, 0, TAU); c.fill(); },
  grape: (c, s) => { c.fillStyle = '#6d28d9'; [[-0.24, -0.15], [0, -0.18], [0.24, -0.15], [-0.12, 0.06], [0.12, 0.06], [0, 0.28]].forEach(([x, y]) => { c.beginPath(); c.arc(x * s, y * s, s * 0.15, 0, TAU); c.fill(); }); },
  drop: (c, s) => { c.fillStyle = '#7dd3fc'; c.beginPath(); c.moveTo(0, -s * 0.45); c.bezierCurveTo(s * 0.5, s * 0.15, s * 0.25, s * 0.45, 0, s * 0.45); c.bezierCurveTo(-s * 0.25, s * 0.45, -s * 0.5, s * 0.15, 0, -s * 0.45); c.fill(); },
  bubble: (c, s) => ['#a5f3fc', '#fbcfe8', '#ddd6fe'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc((i - 1) * s * 0.3, (i % 2 ? -0.2 : 0.12) * s, s * 0.22, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = s * 0.04; c.stroke(); }),
  star: (c, s) => { c.fillStyle = SUN; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? 0.2 : 0.48; c.lineTo(Math.cos(a) * s * q, Math.sin(a) * s * q); } c.fill(); },
  stick: (c, s) => [-0.3, -0.1, 0.1, 0.3].forEach(x => { c.save(); c.translate(x * s, 0); c.rotate(x * 0.5); c.fillStyle = '#e9b872'; c.fillRect(-s * 0.045, -s * 0.5, s * 0.09, s); c.fillStyle = '#4b2a17'; c.fillRect(-s * 0.055, -s * 0.5, s * 0.11, s * 0.72); c.restore(); }),
  crayon: (c, s) => ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].forEach((k, i) => { const x = (i - 2) * s * 0.22; c.fillStyle = k; c.fillRect(x - s * 0.08, -s * 0.2, s * 0.16, s * 0.6); c.beginPath(); c.moveTo(x - s * 0.08, -s * 0.2); c.lineTo(x, -s * 0.45); c.lineTo(x + s * 0.08, -s * 0.2); c.fill(); }),
  cross: (c, s) => { c.save(); c.rotate(-0.5); c.fillStyle = '#e8b48a'; rr(c, -s * 0.5, -s * 0.16, s, s * 0.32, s * 0.16); c.fill(); c.fillStyle = '#f7dcc4'; c.fillRect(-s * 0.16, -s * 0.16, s * 0.32, s * 0.32); c.restore(); }
};
const dot = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
Object.assign(PIC, {
  icebar: (c, s) => { c.fillStyle = '#e9b872'; c.fillRect(-s * 0.06, s * 0.2, s * 0.12, s * 0.32); c.fillStyle = '#f0557f'; rr(c, -s * 0.24, -s * 0.5, s * 0.48, s * 0.78, s * 0.22); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; rr(c, -s * 0.14, -s * 0.38, s * 0.08, s * 0.5, s * 0.04); c.fill(); },
  pizza: (c, s) => { c.fillStyle = '#d99441'; c.beginPath(); c.moveTo(0, s * 0.5); c.lineTo(-s * 0.46, -s * 0.36); c.quadraticCurveTo(0, -s * 0.6, s * 0.46, -s * 0.36); c.fill(); c.fillStyle = '#ffd35c'; c.beginPath(); c.moveTo(0, s * 0.42); c.lineTo(-s * 0.36, -s * 0.24); c.lineTo(s * 0.36, -s * 0.24); c.fill(); dot(c, -s * 0.12, -s * 0.08, s * 0.1, s * 0.1, '#d23a2a'); dot(c, s * 0.14, -s * 0.12, s * 0.09, s * 0.09, '#d23a2a'); dot(c, 0, s * 0.16, s * 0.08, s * 0.08, '#d23a2a'); },
  nugget: (c, s) => { [[-0.2, -0.1], [0.22, -0.16], [0.02, 0.2]].forEach(([x, y]) => { dot(c, x * s, y * s, s * 0.26, s * 0.2, '#b9691c'); dot(c, x * s - s * 0.02, y * s - s * 0.03, s * 0.21, s * 0.15, '#e6a33c'); }); },
  dumpling: (c, s) => { c.fillStyle = '#f7ead0'; c.strokeStyle = '#c9a56a'; c.lineWidth = s * 0.04; c.beginPath(); c.arc(0, s * 0.2, s * 0.46, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); [-0.26, -0.09, 0.09, 0.26].forEach(x => { c.beginPath(); c.moveTo(x * s, -s * 0.18 + Math.abs(x) * s * 0.4); c.lineTo(x * s * 0.8, s * 0.04); c.stroke(); }); },
  ice: (c, s) => [[-0.2, -0.16], [0.22, -0.1], [0, 0.22]].forEach(([x, y]) => { c.fillStyle = '#bfe6fb'; c.strokeStyle = '#5fb2de'; c.lineWidth = s * 0.04; rr(c, x * s - s * 0.18, y * s - s * 0.18, s * 0.36, s * 0.36, s * 0.07); c.fill(); c.stroke(); }),
  bread: (c, s) => { c.fillStyle = '#b8702c'; rr(c, -s * 0.44, -s * 0.36, s * 0.88, s * 0.72, s * 0.2); c.fill(); c.fillStyle = '#f8e2b8'; rr(c, -s * 0.35, -s * 0.27, s * 0.7, s * 0.56, s * 0.14); c.fill(); },
  bun: (c, s) => { dot(c, 0, 0, s * 0.46, s * 0.36, '#b8702c'); dot(c, 0, -s * 0.05, s * 0.4, s * 0.27, '#e0a04e'); [-0.14, 0, 0.14].forEach(x => dot(c, x * s, -s * 0.1, s * 0.03, s * 0.04, '#fff3d6')); },
  roll: (c, s) => { dot(c, 0, 0, s * 0.45, s * 0.45, '#d99441'); c.strokeStyle = '#fff'; c.lineWidth = s * 0.09; c.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.32, r = s * 0.36 * i / 40; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); },
  muffin: (c, s) => { c.fillStyle = '#e8c08a'; c.beginPath(); c.moveTo(-s * 0.3, 0); c.lineTo(-s * 0.2, s * 0.44); c.lineTo(s * 0.2, s * 0.44); c.lineTo(s * 0.3, 0); c.fill(); dot(c, 0, -s * 0.1, s * 0.42, s * 0.28, '#8a4f24'); [[-0.18, -0.14], [0.05, -0.24], [0.2, -0.08]].forEach(([x, y]) => dot(c, x * s, y * s, s * 0.05, s * 0.05, '#3f1f0d')); },
  macaron: (c, s) => [['#f48fb1', -0.22], ['#fbd35a', 0.22]].forEach(([k, x]) => { dot(c, x * s, -s * 0.12, s * 0.22, s * 0.14, k); dot(c, x * s, s * 0.12, s * 0.22, s * 0.14, k); c.fillStyle = '#fff'; c.fillRect(x * s - s * 0.2, -s * 0.05, s * 0.4, s * 0.1); }),
  bone: (c, s) => { c.save(); c.rotate(-0.5); c.fillStyle = '#fdf6e6'; c.strokeStyle = '#b99b6a'; c.lineWidth = s * 0.05; [[-0.34, -0.12], [-0.34, 0.12], [0.34, -0.12], [0.34, 0.12]].forEach(([x, y]) => { c.beginPath(); c.arc(x * s, y * s, s * 0.15, 0, TAU); c.fill(); c.stroke(); }); c.fillRect(-s * 0.36, -s * 0.12, s * 0.72, s * 0.24); c.restore(); },
  papers: (c, s) => ['#ef4444', '#facc15', '#22c55e', '#3b82f6'].forEach((k, i) => { c.save(); c.rotate((i - 1.5) * 0.28); c.fillStyle = k; c.fillRect(-s * 0.27, -s * 0.27, s * 0.54, s * 0.54); c.restore(); })
});
const pic = (c, name, x, y, s) => { c.save(); c.translate(x, y); (typeof name === 'function' ? name : PIC[name])(c, s); c.restore(); };

// ── 포장 모양 ──
const FORM = {
  bottle(c, u, o) {   // 병 (liq = 속 색, 라벨 색 col)
    const w = u * (o.w || 0.62), top = -u * 0.98, bot = u * 0.95, L = o.liq, sh = top + u * 0.62;
    const body = () => { c.beginPath(); c.moveTo(-w * 0.2, top + u * 0.16); c.lineTo(w * 0.2, top + u * 0.16); c.bezierCurveTo(w * 0.22, top + u * 0.4, w * 0.5, top + u * 0.42, w * 0.5, sh); c.lineTo(w * 0.5, bot - u * 0.1); c.quadraticCurveTo(w * 0.5, bot, w * 0.36, bot); c.lineTo(-w * 0.36, bot); c.quadraticCurveTo(-w * 0.5, bot, -w * 0.5, bot - u * 0.1); c.lineTo(-w * 0.5, sh); c.bezierCurveTo(-w * 0.5, top + u * 0.42, -w * 0.22, top + u * 0.4, -w * 0.2, top + u * 0.16); c.closePath(); };
    body(); c.fillStyle = round(c, -w * 0.5, w * 0.5, L); c.fill(); c.save(); body(); c.clip();
    c.fillStyle = round(c, -w * 0.5, w * 0.5, o.col); c.fillRect(-w, sh + u * 0.1, w * 2, u * 0.72); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fillRect(-w, sh + u * 0.1, w * 2, u * 0.035); c.fillRect(-w, sh + u * 0.785, w * 2, u * 0.035);
    if (o.pic) pic(c, o.pic, 0, sh + u * 0.6, u * 0.3); fit(c, o.txt, 0, sh + u * (o.pic ? 0.28 : 0.45), w * 0.86, u * 0.3, o.ink || '#fff'); c.restore();
    c.fillStyle = round(c, -w * 0.25, w * 0.25, o.cap || '#ffffff'); rr(c, -w * 0.25, top, w * 0.5, u * 0.18, u * 0.04); c.fill();
  },
  pump(c, u, o) { c.fillStyle = '#e5e7eb'; c.fillRect(-u * 0.04, -u * 0.98, u * 0.08, u * 0.3); rr(c, -u * 0.34, -u * 1.02, u * 0.42, u * 0.12, u * 0.05); c.fill(); c.fillStyle = round(c, -u * 0.36, u * 0.36, o.col); rr(c, -u * 0.38, -u * 0.66, u * 0.76, u * 1.6, u * 0.16); c.fill(); c.fillStyle = 'rgba(255,255,255,0.93)'; rr(c, -u * 0.27, -u * 0.36, u * 0.54, u * 0.95, u * 0.1); c.fill(); fit(c, o.txt, 0, -u * 0.12, u * 0.48, u * 0.26, o.ink); pic(c, o.pic, 0, u * 0.28, u * 0.34); },
  can(c, u, o) { const w = u * 0.9, t = -u * 0.32, b = u * 0.55; c.fillStyle = round(c, -w, w, o.col); c.beginPath(); c.moveTo(-w, t); c.lineTo(-w, b); c.ellipse(0, b, w, u * 0.24, 0, Math.PI, 0, true); c.lineTo(w, t); c.closePath(); c.fill(); c.fillStyle = lg(c, -w, 0, w, 0, [[0, '#9ca3af'], [0.35, '#ffffff'], [1, '#94a3b8']]); c.beginPath(); c.ellipse(0, t, w, u * 0.24, 0, 0, TAU); c.fill(); c.strokeStyle = '#94a3b8'; c.lineWidth = u * 0.04; c.beginPath(); c.ellipse(0, t, w * 0.82, u * 0.18, 0, 0, TAU); c.stroke(); fit(c, o.txt, 0, u * 0.24, w * 1.1, u * 0.34, '#fff'); pic(c, o.pic, 0, u * 0.57, u * 0.42); },
  box(c, u, o) {   // 상자: 앞면 + 윗면·옆면
    const w = u * (o.w || 1.2), h = u * (o.h || 1.7), d = u * 0.18, x = -w / 2 - d * 0.3, y = -h / 2 + d * 0.4 + u * (o.dy || 0), s = Math.min(w, h);
    c.fillStyle = shade(o.col, 0.35); c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - d * 0.7); c.lineTo(x + w + d, y - d * 0.7); c.lineTo(x + w, y); c.fill(); c.fillStyle = shade(o.col, -0.3); c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + d, y - d * 0.7); c.lineTo(x + w + d, y + h - d * 0.7); c.lineTo(x + w, y + h); c.fill();
    c.fillStyle = lg(c, x, y, x + w, y + h, [[0, shade(o.col, 0.14)], [1, shade(o.col, -0.1)]]); c.fillRect(x, y, w, h);
    if (o.band) { c.fillStyle = o.band; c.beginPath(); c.moveTo(x, y + h * 0.62); c.quadraticCurveTo(x + w / 2, y + h * 0.46, x + w, y + h * 0.62); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); }
    if (w > h * 1.4) { fit(c, o.txt, x + w * 0.38, y + h * 0.52, w * 0.6, h * 0.5, o.ink || '#fff'); pic(c, o.pic, x + w * 0.83, y + h * 0.5, h * 0.62); }
    else { fit(c, o.txt, x + w / 2, y + h * 0.23, w * 0.88, s * 0.32, o.ink || '#fff'); pic(c, o.pic, x + w / 2, y + h * 0.65, s * 0.62); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, y, w, u * 0.03);
  },
  bag(c, u, o) {   // 과자 봉지 (빵빵한 비닐)
    const w = u * 0.68, h = u * 0.95, p = () => { c.beginPath(); c.moveTo(-w, -h); for (let i = 0; i < 8; i++) c.lineTo(-w + w * 2 * (i + 0.5) / 8, -h + (i % 2 ? 0 : u * 0.05)); c.lineTo(w, -h); c.bezierCurveTo(w * 0.86, -h * 0.5, w * 1.14, h * 0.4, w * 0.96, h); c.lineTo(-w * 0.96, h); c.bezierCurveTo(-w * 1.14, h * 0.4, -w * 0.86, -h * 0.5, -w, -h); c.closePath(); };
    p(); c.fillStyle = round(c, -w * 1.1, w * 1.1, o.col); c.fill(); c.save(); p(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(-w * 1.2, -h, w * 2.4, u * 0.16); c.fillRect(-w * 1.2, h - u * 0.13, w * 2.4, u * 0.13);
    c.fillStyle = o.band || 'rgba(255,255,255,0.92)'; c.beginPath(); c.ellipse(0, u * 0.36, w * 0.82, u * 0.42, 0, 0, TAU); c.fill(); pic(c, o.pic, 0, u * 0.36, u * 0.66); fit(c, o.txt, 0, -u * 0.36, w * 1.6, u * 0.46, '#fff', shade(o.col, -0.45));
    c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(-w * 0.62, -u * 0.1, w * 0.1, u * 0.55, 0.06, 0, TAU); c.fill(); c.restore();
  },
  carton(c, u, o) { const w = u * 0.46, d = u * 0.24, t = -u * 0.5, b = u * 0.94; c.fillStyle = shade(o.col, -0.25); c.fillRect(w - d * 0.2, t, d, b - t); c.beginPath(); c.moveTo(w - d * 0.2, t); c.lineTo(w * 0.9, -u * 0.84); c.lineTo(w + d * 0.8, t); c.fill(); c.fillStyle = lg(c, -w, 0, w, 0, [[0, shade(o.col, 0.25)], [1, o.col]]); c.fillRect(-w - d * 0.2, t, w * 2, b - t); c.fillStyle = shade(o.col, 0.4); c.beginPath(); c.moveTo(-w - d * 0.2, t); c.lineTo(-w * 0.86, -u * 0.84); c.lineTo(w * 0.9, -u * 0.84); c.lineTo(w - d * 0.2, t); c.fill(); c.fillStyle = shade(o.col, 0.6); c.fillRect(-w * 0.86, -u * 0.96, w * 1.76, u * 0.13); c.fillStyle = '#fff'; c.fillRect(-w - d * 0.2, u * 0.0, w * 2, u * 0.72); fit(c, o.txt, -d * 0.2, -u * 0.24, w * 1.8, u * 0.32, o.ink || '#fff'); pic(c, o.pic, -d * 0.2, u * 0.36, u * 0.52); },
  cup(c, u, o) { const w = u * 0.66, t = -u * 0.5, b = u * 0.85; c.beginPath(); c.moveTo(-w, t); c.lineTo(-w * 0.76, b); c.quadraticCurveTo(0, b + u * 0.16, w * 0.76, b); c.lineTo(w, t); c.closePath(); c.fillStyle = round(c, -w, w, o.col); c.fill(); c.fillStyle = 'rgba(255,255,255,0.92)'; c.beginPath(); c.moveTo(-w * 0.95, -u * 0.12); c.quadraticCurveTo(0, u * 0.08, w * 0.95, -u * 0.12); c.lineTo(w * 0.86, u * 0.36); c.quadraticCurveTo(0, u * 0.56, -w * 0.86, u * 0.36); c.fill(); fit(c, o.txt, 0, u * 0.2, w * 1.5, u * 0.36, o.ink || shade(o.col, -0.3)); if (o.pic) pic(c, o.pic, 0, u * 0.68, u * 0.34); c.fillStyle = lg(c, -w, 0, w, 0, [[0, '#e5e7eb'], [0.4, '#fff'], [1, '#cbd5e1']]); c.beginPath(); c.ellipse(0, t, w * 1.05, u * 0.17, 0, 0, TAU); c.fill(); },
  jar(c, u, o) { const w = u * 0.6; c.fillStyle = round(c, -w, w, o.liq); rr(c, -w, -u * 0.5, w * 2, u * 1.4, u * 0.22); c.fill(); c.fillStyle = '#fffdf6'; rr(c, -w * 0.94, -u * 0.12, w * 1.88, u * 0.72, u * 0.05); c.fill(); fit(c, o.txt, 0, u * 0.06, w * 1.6, u * 0.28, o.ink); pic(c, o.pic, 0, u * 0.38, u * 0.38); c.fillStyle = round(c, -w * 0.9, w * 0.9, o.col); rr(c, -w * 0.9, -u * 0.8, w * 1.8, u * 0.32, u * 0.06); c.fill(); },
  tub(c, u, o) { const w = u * 0.92, t = -u * 0.3, b = u * 0.6; c.fillStyle = round(c, -w, w, '#eef2f7'); c.beginPath(); c.moveTo(-w, t); c.lineTo(-w * 0.86, b); c.lineTo(w * 0.86, b); c.lineTo(w, t); c.fill(); c.fillStyle = lg(c, 0, t - u * 0.3, 0, t + u * 0.1, [[0, shade(o.col, 0.3)], [1, o.col]]); c.beginPath(); c.moveTo(-w * 1.04, t); c.lineTo(-w * 0.86, t - u * 0.36); c.lineTo(w * 0.86, t - u * 0.36); c.lineTo(w * 1.04, t); c.fill(); c.fillStyle = shade(o.col, -0.2); c.fillRect(-w * 1.04, t, w * 2.08, u * 0.08); fit(c, o.txt, 0, u * 0.2, w * 1.3, u * 0.42, shade(o.col, -0.35)); }
};
const mk = (form, o) => (c, u) => FORM[form](c, u, o);
const ballOf = (x, y, r, col) => (c, u) => { const g = c.createRadialGradient(x * u - r * u * 0.35, y * u - r * u * 0.4, 0, x * u, y * u, r * u); g.addColorStop(0, shade(col, 0.5)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.35)); c.fillStyle = g; c.beginPath(); c.arc(x * u, y * u, r * u, 0, TAU); c.fill(); };
export const MART_FN = {
  ...PREMIUM_FN, ...FASHION_FN,
  // 본점을 넓히면 들어오는 물건
  icebar: mk('bag', { col: '#38a3d8', txt: '아이스바', pic: 'icebar' }),
  pizza: mk('box', { col: '#d9482b', w: 1.7, h: 1.5, band: '#fff3d6', txt: '피자', pic: 'pizza' }),
  nugget: mk('bag', { col: '#e59a1c', txt: '너겟', pic: 'nugget' }),
  fdumpling: mk('bag', { col: '#2f9e6e', txt: '만두', pic: 'dumpling' }),
  cutlet: mk('box', { col: '#a85a2a', w: 1.7, h: 1.3, dy: 0.15, band: '#fdf0d8', txt: '돈가스', pic: 'nugget' }),
  icepack: mk('bag', { col: '#7cc4ea', txt: '얼음', pic: 'ice' }),
  tteokbokki: mk('tub', { col: '#d92f2f', txt: '떡볶이' }),
  icetub: mk('cup', { col: '#ef8fb5', txt: '아이스크림', pic: 'berry' }),
  loaf: mk('bag', { col: '#c98a45', txt: '식빵', pic: 'bread' }),
  castella: mk('box', { col: '#f0b93a', w: 1.9, h: 1.0, dy: 0.32, txt: '카스텔라', ink: '#7c4a03', pic: 'bread' }),
  rollcake: mk('box', { col: '#e88aa6', w: 1.8, h: 1.1, dy: 0.28, txt: '롤케이크', pic: 'roll' }),
  creambread: mk('bag', { col: '#5fa8d6', txt: '크림빵', pic: 'bun' }),
  redbread: mk('bag', { col: '#a3423a', txt: '단팥빵', pic: 'bun' }),
  muffin: mk('bag', { col: '#7b5bb5', txt: '머핀', pic: 'muffin' }),
  pie: mk('box', { col: '#c8472f', w: 1.6, h: 1.3, dy: 0.12, band: '#fff3d6', txt: '파이', pic: 'pizza' }),
  macaron: mk('box', { col: '#8ccfb4', w: 1.8, h: 1.1, dy: 0.28, txt: '마카롱', ink: '#1f5f49', pic: 'macaron' }),
  dogfood: mk('bag', { col: '#c2622c', txt: '강아지밥', pic: 'bone' }),
  catfood: mk('bag', { col: '#6a5bc9', txt: '고양이밥', pic: 'fish' }),
  dogsnack: mk('box', { col: '#3f9a72', w: 1.1, h: 1.7, band: '#fff3d6', txt: '간식', pic: 'bone' }),
  catcan: mk('can', { col: '#d9588c', txt: '야옹', pic: 'fish' }),
  fishfood: mk('jar', { col: '#2f7fc4', liq: '#e8852b', ink: '#1d6fb8', txt: '물고기밥', pic: 'fish' }),
  petball: (c, u) => { ballOf(0, 0.2, 0.72, '#f2b632')(c, u); c.fillStyle = '#7a4c0a'; c.fillRect(-u * 0.4, u * 0.42, u * 0.8, u * 0.09); c.beginPath(); c.arc(0, u * 0.46, u * 0.14, 0, TAU); c.fill(); c.strokeStyle = '#d6343c'; c.lineWidth = u * 0.12; c.beginPath(); c.arc(0, -u * 0.62, u * 0.18, 0, TAU); c.stroke(); },
  petshampoo: mk('pump', { col: '#3aa6a0', txt: '샴푸', ink: '#1c6f6b', pic: 'bone' }),
  birdfood: mk('bag', { col: '#e0b11e', txt: '새 모이', pic: 'corn' }),
  picturebook: mk('box', { col: '#3b7dd8', w: 1.35, h: 1.75, band: '#fff7e0', txt: '그림책', pic: 'star' }),
  colorpaper: mk('box', { col: '#f4f6f9', w: 1.5, h: 1.5, ink: '#1e2b4a', txt: '색종이', pic: 'papers' }),
  glue: mk('bottle', { col: '#22a06b', liq: '#f8fafc', cap: '#ef4444', txt: '풀' }),
  pencil: mk('box', { col: '#2f9e6e', w: 1.0, h: 1.8, txt: '연필', pic: 'crayon' }),
  paints: mk('box', { col: '#7c4bb8', w: 1.8, h: 1.2, dy: 0.22, txt: '물감', pic: 'bubble' }),
  notebook: mk('box', { col: '#ef9f2f', w: 1.3, h: 1.7, band: '#ffffff', txt: '공책', pic: 'papers' }),
  stickers: mk('box', { col: '#ee7fae', w: 1.3, h: 1.6, txt: '스티커', pic: 'star' }),
  puzzlebox: mk('box', { col: '#d6432f', w: 1.75, h: 1.4, dy: 0.1, txt: '퍼즐', pic: 'papers' }),
  yogurt: mk('cup', { col: '#f472b6', txt: '요구르트', pic: 'berry' }), butter: mk('box', { col: '#f6c945', w: 1.9, h: 0.95, dy: 0.35, txt: '버터', ink: '#7c4a03', pic: PIC.star }), tofu: mk('tub', { col: '#4f9d69', txt: '두부' }), orangejuice: mk('carton', { col: '#f97316', txt: '오렌지', pic: PIC.ball('#fb923c') }),
  water: mk('bottle', { col: '#3b82f6', liq: '#d6efff', cap: '#3b82f6', txt: '생수', pic: 'drop' }), cola: mk('bottle', { col: '#dc2626', liq: '#3b1510', cap: '#dc2626', txt: '콜라' }), cider: mk('bottle', { col: '#16a34a', liq: '#bfeccd', cap: '#16a34a', txt: '사이다' }), barley: mk('bottle', { col: '#a16207', liq: '#c98a3a', cap: '#78350f', txt: '보리차' }),
  grapejuice: mk('bottle', { col: '#7c3aed', liq: '#5b21b6', cap: '#facc15', txt: '포도', pic: 'grape' }), applejuice: mk('carton', { col: '#e5484d', txt: '사과', pic: PIC.ball('#e5484d') }), strawmilk: mk('carton', { col: '#f48fb1', txt: '딸기우유', pic: 'berry' }), chocomilk: mk('carton', { col: '#7b4a2b', txt: '초코우유', pic: 'cookie' }),
  potatochip: mk('bag', { col: '#f2b01e', txt: '감자칩', pic: 'chip' }), shrimpsnack: mk('bag', { col: '#e5484d', txt: '새우칩', pic: 'ring' }), cookie: mk('box', { col: '#2f6fc4', w: 1.5, h: 1.6, band: '#fdf3df', txt: '쿠키', pic: 'cookie' }), chocolate: mk('box', { col: '#5b2f1a', w: 0.95, h: 1.8, band: '#e8b04a', txt: '초콜릿', pic: PIC.star }),
  popcorn: mk('bag', { col: '#c8322d', txt: '팝콘', pic: 'corn' }), jelly: mk('bag', { col: '#22a06b', txt: '젤리', pic: 'gummy' }), cracker: mk('box', { col: '#e8852b', w: 1.4, h: 1.7, band: '#fff3d6', txt: '크래커', pic: 'cookie' }), stick: mk('box', { col: '#d92f3a', w: 1.05, h: 1.8, band: '#ffe9a8', txt: '막대과자', pic: 'stick' }),
  ramen: mk('bag', { col: '#dd3b1f', txt: '라면', pic: 'noodle' }), cupnoodle: mk('cup', { col: '#e4572e', txt: '컵라면' }), tuna: mk('can', { col: '#1d6fb8', txt: '참치', pic: 'fish' }), jam: mk('jar', { col: '#f3f4f6', liq: '#b91c3c', ink: '#9f1239', txt: '딸기잼', pic: 'berry' }),
  rice: (c, u) => { c.fillStyle = round(c, -u * 0.72, u * 0.72, '#f4efe3'); c.beginPath(); c.moveTo(-u * 0.55, -u * 0.95); c.quadraticCurveTo(-u * 0.95, 0, -u * 0.72, u * 0.92); c.quadraticCurveTo(0, u * 1.02, u * 0.72, u * 0.92); c.quadraticCurveTo(u * 0.95, 0, u * 0.55, -u * 0.95); c.closePath(); c.fill(); c.fillStyle = '#2f8f5b'; c.beginPath(); c.arc(0, u * 0.12, u * 0.48, 0, TAU); c.fill(); fit(c, '쌀', 0, u * 0.14, u * 0.7, u * 0.62, '#fff'); c.fillStyle = 'rgba(120,95,50,0.35)'; c.fillRect(-u * 0.6, -u * 0.74, u * 1.2, u * 0.05); },
  cereal: mk('box', { col: '#f59e0b', w: 1.25, h: 1.8, band: '#fff7e0', txt: '시리얼', pic: 'ring' }), ketchup: mk('bottle', { col: '#ffffff', liq: '#dc2626', cap: '#ffffff', ink: '#b91c1c', txt: '케첩', pic: PIC.ball('#dc2626') }),
  tissue: (c, u) => { [[-0.46, 0.45], [0.46, 0.45], [0, -0.38]].forEach(([x, y]) => { const X = x * u, Y = y * u; c.fillStyle = lg(c, X - u * 0.45, 0, X + u * 0.45, 0, [[0, '#dfe5ec'], [0.35, '#fff'], [1, '#cdd6e0']]); c.fillRect(X - u * 0.44, Y - u * 0.3, u * 0.88, u * 0.7); c.beginPath(); c.ellipse(X, Y + u * 0.4, u * 0.44, u * 0.1, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(X, Y - u * 0.3, u * 0.44, u * 0.14, 0, 0, TAU); c.fill(); c.fillStyle = '#b08a5b'; c.beginPath(); c.ellipse(X, Y - u * 0.3, u * 0.14, u * 0.05, 0, 0, TAU); c.fill(); }); },
  wipes: mk('box', { col: '#38bdf8', w: 1.8, h: 1.0, dy: 0.3, txt: '물티슈', pic: 'drop' }), toothbrush: (c, u) => { c.fillStyle = '#f1f5f9'; rr(c, -u * 0.5, -u * 0.98, u, u * 1.95, u * 0.08); c.fill(); c.fillStyle = '#0ea5a0'; rr(c, -u * 0.5, -u * 0.98, u, u * 0.44, u * 0.08); c.fill(); fit(c, '칫솔', 0, -u * 0.74, u * 0.86, u * 0.34, '#fff'); [['#f43f5e', -0.2], ['#3b82f6', 0.2]].forEach(([k, x]) => { c.fillStyle = k; rr(c, x * u - u * 0.055, -u * 0.42, u * 0.11, u * 1.28, u * 0.05); c.fill(); c.fillStyle = '#fff'; c.fillRect(x * u + u * 0.04, -u * 0.4, u * 0.13, u * 0.34); c.strokeStyle = '#cbd5e1'; c.lineWidth = u * 0.02; c.strokeRect(x * u + u * 0.04, -u * 0.4, u * 0.13, u * 0.34); }); },
  toothpaste: mk('box', { col: '#ef4444', w: 1.95, h: 0.62, dy: 0.5, txt: '치약', pic: PIC.star }), shampoo: mk('pump', { col: '#8b5cf6', txt: '샴푸', ink: '#6d28d9', pic: 'bubble' }), soap: mk('box', { col: '#5fb59b', w: 1.6, h: 0.95, dy: 0.32, txt: '비누', pic: 'bubble' }), detergent: mk('box', { col: '#2563eb', w: 1.35, h: 1.6, band: '#ffd84d', txt: '세제', pic: 'bubble' }), bandage: mk('box', { col: '#f0f4f8', w: 1.5, h: 1.15, dy: 0.2, ink: '#c2410c', txt: '반창고', pic: 'cross' }),
  bear: (c, u) => { [[-0.36, -0.72, 0.2], [0.36, -0.72, 0.2]].forEach(q => ballOf(...q, '#b07a45')(c, u)); ballOf(-0.46, 0.18, 0.2, '#b07a45')(c, u); ballOf(0.46, 0.18, 0.2, '#b07a45')(c, u); ballOf(0, 0.38, 0.5, '#b07a45')(c, u); ballOf(0, -0.4, 0.46, '#b9834c')(c, u); ballOf(-0.32, 0.8, 0.21, '#a87040')(c, u); ballOf(0.32, 0.8, 0.21, '#a87040')(c, u); ballOf(0, 0.42, 0.28, '#e3c39a')(c, u); ballOf(0, -0.28, 0.19, '#ecd3b0')(c, u); c.fillStyle = '#2a1a10'; [[-0.17, -0.46, 0.05], [0.17, -0.46, 0.05], [0, -0.34, 0.06]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x * u, y * u, q * u, 0, TAU); c.fill(); }); c.fillStyle = '#d6343c'; c.beginPath(); c.moveTo(0, u * 0.04); c.lineTo(-u * 0.24, -u * 0.06); c.lineTo(-u * 0.24, u * 0.16); c.closePath(); c.moveTo(0, u * 0.04); c.lineTo(u * 0.24, -u * 0.06); c.lineTo(u * 0.24, u * 0.16); c.fill(); },
  balloon: (c, u) => { [[-0.36, -0.28, '#ef4444'], [0.36, -0.28, '#3b82f6'], [0, -0.52, '#facc15']].forEach(([x, y, k]) => { c.strokeStyle = '#94a3b8'; c.lineWidth = u * 0.03; c.beginPath(); c.moveTo(x * u, (y + 0.3) * u); c.quadraticCurveTo(x * u * 0.3, u * 0.5, 0, u * 0.9); c.stroke(); ballOf(x, y, 0.38, k)(c, u); }); },
  soccer: (c, u) => { ballOf(0, 0.12, 0.8, '#eef1f5')(c, u); c.save(); c.beginPath(); c.arc(0, u * 0.12, u * 0.8, 0, TAU); c.clip(); c.fillStyle = '#1f2937'; const pent = (x, y, r, a) => { c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(x * u + Math.cos(a + i / 5 * TAU) * r * u, y * u + Math.sin(a + i / 5 * TAU) * r * u); c.fill(); }; pent(0, 0.12, 0.26, -Math.PI / 2); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; pent(Math.cos(a) * 0.76, 0.12 + Math.sin(a) * 0.76, 0.24, a + Math.PI); c.strokeStyle = '#475569'; c.lineWidth = u * 0.03; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.26, u * 0.12 + Math.sin(a) * u * 0.26); c.lineTo(Math.cos(a) * u * 0.55, u * 0.12 + Math.sin(a) * u * 0.55); c.stroke(); } c.restore(); },
  crayons: mk('box', { col: '#facc15', w: 1.5, h: 1.35, dy: 0.12, txt: '크레용', ink: '#b45309', pic: 'crayon' }), sketchbook: mk('box', { col: '#4caf82', w: 1.5, h: 1.7, band: '#fef6e4', txt: '스케치북', pic: PIC.star }), bubbles: mk('bottle', { col: '#ec4899', liq: '#a5f3fc', cap: '#facc15', txt: '비눗방울', pic: 'bubble', w: 0.7 }),
  blocks: (c, u) => [[-0.42, 0.55, '#ef4444'], [0.42, 0.55, '#3b82f6'], [0, -0.12, '#facc15']].forEach(([x, y, k]) => { const s = u * 0.38, X = x * u, Y = y * u; c.fillStyle = shade(k, 0.35); c.beginPath(); c.moveTo(X - s, Y - s); c.lineTo(X - s * 0.7, Y - s * 1.3); c.lineTo(X + s * 1.25, Y - s * 1.3); c.lineTo(X + s, Y - s); c.fill(); c.fillStyle = shade(k, -0.3); c.beginPath(); c.moveTo(X + s, Y - s); c.lineTo(X + s * 1.25, Y - s * 1.3); c.lineTo(X + s * 1.25, Y + s * 0.7); c.lineTo(X + s, Y + s); c.fill(); c.fillStyle = k; c.fillRect(X - s, Y - s, s * 2, s * 2); fit(c, x < 0 ? '가' : x > 0 ? '나' : '다', X, Y, s * 1.6, s * 1.2, '#fff'); }),
  toycar: (c, u) => { c.fillStyle = lg(c, 0, -u * 0.5, 0, u * 0.5, [[0, '#ff6b5e'], [1, '#b91c1c']]); c.beginPath(); c.moveTo(-u * 0.95, u * 0.45); c.lineTo(-u * 0.92, u * 0.05); c.quadraticCurveTo(-u * 0.6, -u * 0.05, -u * 0.48, -u * 0.12); c.quadraticCurveTo(-u * 0.3, -u * 0.52, 0, -u * 0.52); c.lineTo(u * 0.3, -u * 0.52); c.quadraticCurveTo(u * 0.5, -u * 0.5, u * 0.62, -u * 0.08); c.quadraticCurveTo(u * 0.98, 0, u * 0.95, u * 0.45); c.closePath(); c.fill(); c.fillStyle = '#c9ecff'; c.beginPath(); c.moveTo(-u * 0.34, -u * 0.1); c.quadraticCurveTo(-u * 0.2, -u * 0.4, 0, -u * 0.4); c.lineTo(0, -u * 0.1); c.moveTo(u * 0.08, -u * 0.1); c.lineTo(u * 0.08, -u * 0.4); c.lineTo(u * 0.28, -u * 0.4); c.quadraticCurveTo(u * 0.4, -u * 0.36, u * 0.48, -u * 0.1); c.fill(); [-0.5, 0.5].forEach(x => { ballOf(x, 0.48, 0.25, '#27303d')(c, u); ballOf(x, 0.48, 0.11, '#dbe2ea')(c, u); }); c.fillStyle = '#fde68a'; c.beginPath(); c.ellipse(-u * 0.88, u * 0.16, u * 0.07, u * 0.1, 0, 0, TAU); c.fill(); },
  grape: (c, u) => { c.strokeStyle = '#7a5a34'; c.lineWidth = u * 0.1; c.beginPath(); c.moveTo(0, -u * 0.65); c.lineTo(u * 0.08, -u * 0.98); c.stroke(); [[-0.45, -0.42], [0, -0.5], [0.45, -0.42], [-0.6, -0.05], [-0.2, -0.1], [0.22, -0.1], [0.6, -0.05], [-0.4, 0.28], [0, 0.26], [0.4, 0.28], [-0.2, 0.6], [0.2, 0.6], [0, 0.88]].forEach(([x, y]) => ballOf(x, y, 0.25, '#6b3fa0')(c, u)); },
  watermelon: (c, u) => { ballOf(0, 0.05, 0.92, '#3f9a4c')(c, u); c.save(); c.beginPath(); c.arc(0, u * 0.05, u * 0.92, 0, TAU); c.clip(); c.strokeStyle = 'rgba(16,72,32,0.75)'; c.lineWidth = u * 0.13; [-0.75, -0.38, 0, 0.38, 0.75].forEach(k => { c.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, x = k * Math.sin(a) * 0.95 + (i % 2 ? 0.04 : -0.04), y = 0.05 - Math.cos(a) * 0.92; c.lineTo(x * u, y * u); } c.stroke(); }); c.restore(); c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(-u * 0.35, -u * 0.45, u * 0.24, u * 0.12, -0.6, 0, TAU); c.fill(); }
};

// ═══════════════ 배치 ═══════════════
//  가로: 벽 진열대 6칸 한 줄 / 세로 화면·폰: 같은 구성을 좁게 (폰은 진열대를 두 줄로)
//  lv = 본점 크기: 1단계는 한 화면에 다 들어오고, 넓히면 왼쪽으로 길어진다(L.W > L.W0). 화면은 계산대 쪽을 보여 준다
export function martLayout(W, H, lv = 1) {
  const land = W >= H * 1.1, phone = W < 600, L = land ? {
    land, W, H, S: H * 0.2, ceil: H * 0.035, fasc: H * 0.105, shelfTop: H * 0.165, shelfBot: H * 0.515, wallBot: H * 0.528,
    door: { x0: W * 0.012, x1: W * 0.108, y0: H * 0.16 }, ux: [0.124, 0.988],
    backY: H * 0.585, laneY: H * 0.87, laneD: H * 0.02, isl: { y0: H * 0.61, y1: H * 0.7, y2: H * 0.755 }, islX: [[0.155, 0.468], [0.54, 0.98]], gaps: [0.115, 0.504],
    counterX: W * 0.485, counterY: H * 0.815, d: H * 0.07, gx: W * 0.675, bx: W * 0.785, br: Math.min(W * 0.052, H * 0.082), px: W * 0.912, pr: Math.min(W * 0.068, H * 0.105),
    queueX: W * 0.555, doorX: W * 0.06, stackX: W * 0.135, speed: 0.15, kx: [0.075, 0.205, 0.335], kw: W * 0.118, ky: H * 0.86, kyk: 1.05, selfQ: 0.43 }
    : { land, W, H, S: Math.min(H * 0.135, W * 0.2), ceil: H * 0.025, fasc: H * 0.08, shelfTop: H * 0.125, shelfBot: H * (phone ? 0.5 : 0.478), wallBot: H * (phone ? 0.51 : 0.488),
      door: { x0: W * 0.01, x1: W * 0.098, y0: H * 0.13 }, ux: [0.108, 0.99],
      backY: H * (phone ? 0.55 : 0.52), laneY: H * 0.84, laneD: H * 0.015, isl: { y0: H * (phone ? 0.57 : 0.545), y1: H * (phone ? 0.635 : 0.63), y2: H * (phone ? 0.67 : 0.675) }, islX: [[0.13, 0.46], [0.55, 0.98]], gaps: [0.09, 0.505],
      counterX: W * 0.41, counterY: H * 0.8, d: H * 0.065, gx: W * 0.545, bx: W * 0.7, br: Math.min(W * 0.082, H * 0.06), px: W * 0.88, pr: Math.min(W * 0.1, H * 0.078),
      queueX: W * 0.45, doorX: W * 0.054, stackX: W * 0.125, speed: 0.2, kx: [0.1, 0.285], kw: W * 0.165, ky: H * 0.845, kyk: 1.0, selfQ: 0.38 };
  const units = unitsAt(lv), n = units.length, n0 = UNITS_PER_SCREEN, rows = land ? 1 : 2, per = Math.ceil(n / rows), uw = (L.ux[1] - L.ux[0]) * W / (n0 / rows), head = land ? 0 : H * (phone ? 0.036 : 0.043), uh = (L.shelfBot - L.shelfTop - head * (rows - 1)) / rows;
  L.per = per; L.units = units.map((_, i) => { const t = Math.floor(i / per), k = i % per; return { x0: L.ux[0] * W + uw * k + W * 0.004, x1: L.ux[0] * W + uw * (k + 1) - W * 0.004, y0: L.shelfTop + (uh + head) * t, y1: L.shelfTop + (uh + head) * t + uh }; });
  Object.assign(L, land ? { yx: W * 0.868, yy: H * 0.91, yS: H * 0.33, px: W * 0.952, pr: Math.min(W * 0.042, H * 0.075), bx: W * 0.775, gx: W * 0.665 } : { yx: W * 0.825, yy: H * 0.87, yS: Math.min(H * 0.24, W * 0.34), px: W * 0.94, pr: W * 0.052, bx: W * 0.685, gx: W * 0.545 });   // yx·yy·yS = 계산대에 선 유나
  L.signH = phone ? H * 0.024 : H * (land ? 0.045 : 0.034); L.phone = phone; L.lv = lv; L.W0 = W;
  // 셀프계산대: 1번이 계산대 바로 옆, 넓힌 만큼 왼쪽으로 늘어난다
  const VW = lv > 2 ? layoutBig(L, units, phone) : W + (per - n0 / rows) * uw, E = VW - W, nk = land ? 4 : phone ? 2 : 3, gap = (land ? 0.425 : 0.37) * W / nk, right = (land ? 0.437 : 0.382) * W + E;
  L.kx = Array.from({ length: Math.min(9, nk + Math.floor(E / gap + 0.02)) }, (_, i) => (right - gap * (i + 0.5)) / VW); L.kw = Math.min(L.kw, gap * 0.92);
  if (E > 0) {   // 넓어진 길이
    const e = E / W, f = (v) => v * W / VW;
    ['counterX', 'gx', 'bx', 'px', 'yx', 'queueX'].forEach(k => { L[k] += E; });
    L.islX = [[f(L.islX[0][0]), f(L.islX[0][1] + e / 2)], [f(L.islX[1][0] + e / 2), f(L.islX[1][1] + e)]]; L.gaps = [f(L.gaps[0]), f(L.gaps[1] + e / 2)];
    L.selfQ = f(L.selfQ + e); L.speed *= W / VW * [0, 1, 1.25, 1.35, 2.1][lv]; L.W = VW;
  }
  if (L.f2Y) L.yk2 = (L.f2Y - L.backY) / (L.laneY - L.backY);
  return L;
}
// 물건 칸 (벽 = 4단 × 2, 매대 = 앞뒤 2줄 × 4)
export function martCells(L, inv) {
  const out = [];
  unitsAt(L.lv).forEach((G, u) => { const U = L.units[u], nc = L.cols || 2, w = (U.x1 - U.x0) / nc, h = (U.y1 - U.y0) * nc / 8; G.items.forEach((id, j) => out.push({ id, i: out.length, n: inv[id] || 0, f2: U.f2, x: U.x0 + w * (j % nc + 0.5), base: U.y0 + h * (Math.floor(j / nc) + 1) - h * 0.2, w, h: h * 0.78 })); });
  SHOP_ISLANDS.forEach((G, u) => { const [a, b] = L.islX[u], w = (b - a) * L.W / 4, h = (L.isl.y1 - L.isl.y0) / 2; G.items.forEach((id, j) => { const row = Math.floor(j / 4); out.push({ id, i: out.length, n: inv[id] || 0, isl: true, row, x: a * L.W + w * (j % 4 + 0.5), base: L.isl.y0 + h * (row + 1), w, h: h * 1.05 }); }); });
  return out;
}

// ═══════════════ 매장 ═══════════════
function paintStore(c, L) {
  const { W, H, lv } = L, T = LOOK[lv], fy = L.wallBot, fh = H - fy;
  paintShell(c, { W, H, ceil: L.ceil, fasc: L.fasc, fy, unit: L.W0, mids: W > L.W0 && W < L.W0 * 1.7 && lv === 2 ? [W - L.W0 / 2] : W > L.W0 ? [L.W0 / 2, W - L.W0 / 2] : [W / 2], say: !L.phone, tw: L.W0 * (L.phone ? 0.96 : 0.46), logoH: L.big ? Math.min(L.fasc * (lv === 3 ? 0.46 : 0.8), L.W0 * 0.14) : 0, logoY: L.big ? L.fasc * (lv === 3 ? 0.27 : 0.47) : 0 }, lv);
  if (lv === 3) L.aisles.forEach(([a, b], i) => aisle(c, a, b, L.shelfTop - L.signH, fy, i * 3));
  if (lv === 4) paintMall(c, L);
  { const mids = lv === 2 && W > L.W0 ? [W - L.W0 / 2] : W > L.W0 ? [L.W0 / 2, W - L.W0 / 2] : [W / 2], hw = Math.max(L.W0 * (L.land ? 0.1 : 0.17), (L.fasc - L.ceil) * (lv < 3 ? 2.6 : 1)); garland(c, seasonOf(), 0, W, L.ceil + H * 0.004, H * (lv < 3 ? 0.011 : 0.014), [...mids.map(m => [m, hw]), ...(lv < 3 && !L.phone ? [[0, L.W0 * 0.09], [W, L.W0 * 0.09]] : [])]); }
  // 자동문 밖 풍경
  const D = L.door, dw = D.x1 - D.x0, dh = fy - D.y0; c.fillStyle = lg(c, 0, D.y0, 0, fy, [[0, '#8fcdf2'], [0.7, '#e6f5fd']]); c.fillRect(D.x0, D.y0, dw, dh); c.fillStyle = '#b9c6d3'; [[0.05, 0.3, 0.3], [0.38, 0.45, 0.24], [0.66, 0.24, 0.3]].forEach(([x, y, w]) => { c.fillRect(D.x0 + dw * x, D.y0 + dh * y, dw * w, dh * (0.8 - y)); }); c.fillStyle = '#5fae69'; [0.1, 0.5, 0.92].forEach(x => { c.beginPath(); c.arc(D.x0 + dw * x, fy - dh * 0.24, dw * 0.2, 0, TAU); c.fill(); }); c.fillStyle = '#aab4bf'; c.fillRect(D.x0, fy - dh * 0.18, dw, dh * 0.18);
  c.strokeStyle = '#4b5a6b'; c.lineWidth = Math.max(3, dw * 0.06); c.strokeRect(D.x0, D.y0, dw, dh); c.fillStyle = '#3e4a58'; c.beginPath(); c.moveTo(D.x0, fy); c.lineTo(D.x1, fy); c.lineTo(D.x1 + dw * 0.2, fy + fh * 0.075); c.lineTo(D.x0 - dw * 0.1, fy + fh * 0.075); c.fill();
  { const h = L.signH; c.fillStyle = T.brand; rr(c, D.x0 - dw * 0.03, D.y0 - h * 1.1, dw * 1.06, h, h * 0.16); c.fill(); fit(c, '입구', (D.x0 + D.x1) / 2, D.y0 - h * 0.56, dw * 0.9, h * 0.62, '#fff'); }
  // 벽 진열대
  const FR = [null, ['#94602f', '#fbf0d9', '#ecd6ae'], ['#1f55a8', '#e9edf2', '#c9d2dc'], ['#c3ccd6', '#ffffff', '#eef2f6'], ['#cda24a', '#fffaf0', '#f4e9d8']][lv];   // 틀, 안쪽
  L.units.forEach((U, u) => {
    const G = SHOP_UNITS[u], w = U.x1 - U.x0, h = U.y1 - U.y0, rh = h / 4, p = Math.max(2, W * 0.003), cold = G.kind === 'fridge';
    if (lv === 4) { mallShop(c, L, U, G, u, cold); return; }
    c.save(); c.shadowColor = 'rgba(25,40,60,0.35)'; c.shadowBlur = 9; c.shadowOffsetY = 3; c.fillStyle = cold ? '#39424e' : FR[0]; c.fillRect(U.x0 - p, U.y0 - p, w + p * 2, h + p + (!L.big && u + L.per < L.units.length ? 0 : fy - L.shelfBot)); c.restore();
    c.fillStyle = cold ? lg(c, 0, U.y0, 0, U.y1, [[0, '#f3fbff'], [1, '#c3dff0']]) : lg(c, 0, U.y0, 0, U.y1, [[0, FR[1]], [1, FR[2]]]); c.fillRect(U.x0, U.y0, w, h);
    if (cold) { c.save(); c.shadowColor = '#e0f6ff'; c.shadowBlur = 10; c.fillStyle = '#fff'; c.fillRect(U.x0 + 2, U.y0 + 1, w - 4, 3); c.restore(); }
    for (let r = 0; r < 4; r++) { const y = U.y0 + rh * (r + 1) - rh * 0.2; c.fillStyle = lg(c, 0, y - rh * 0.75, 0, y - rh * 0.45, [[0, 'rgba(40,50,60,0.24)'], [1, 'rgba(40,50,60,0)']]); c.fillRect(U.x0, y - rh * 0.75, w, rh * 0.3); c.fillStyle = '#fdfdfd'; c.fillRect(U.x0, y - rh * 0.03, w, rh * 0.05); c.fillStyle = cold || lv > 2 ? G.color : lv === 1 ? '#c08a52' : '#ee7a1f'; c.fillRect(U.x0, y + rh * 0.02, w, rh * 0.18); c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(U.x0, y + rh * 0.165, w, rh * 0.035); }
    if (lv === 2 && !cold) { c.fillStyle = '#1f55a8'; c.fillRect((U.x0 + U.x1) / 2 - p * 0.7, U.y0, p * 1.4, h); }   // 창고 선반 기둥
    if (lv === 3) { c.fillStyle = G.color; c.fillRect(U.x0 - 2, U.y0 - L.signH, w + 4, L.signH); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(U.x0 - 2, U.y0 - L.signH, w + 4, L.signH * 0.1); fit(c, G.name, (U.x0 + U.x1) / 2, U.y0 - L.signH * 0.46, w * 0.92, L.signH * 0.64, '#fff'); return; }
    hangSign(c, (U.x0 + U.x1) / 2, U.y0 - L.signH * (L.phone ? 0.58 : 0.66), w * (L.phone ? 0.94 : 0.86), L.signH, G.color, G.name, lv);
  });
  if (lv === 3) L.zones.forEach(z => { const h = L.signH * 1.05; zoneSign(c, (z.x0 + z.x1) / 2, L.shelfTop - L.signH * 2.45, Math.min((z.x1 - z.x0) * 0.8, L.W0 * 0.34), h, z.n, z.name, z.col, L.fasc * 0.6); });
  if (lv === 4) plaza(c, L);
  if (lv === 4) [L.lib[0] + H * 0.03, L.lib[1] - H * 0.03, L.units[0].x0 - H * 0.02].forEach(x => plant(c, x, L.wallBot + H * 0.02, H * 0.11));
  // 과일·채소 매대: 나무 진열장
  SHOP_ISLANDS.forEach((G, u) => {
    const x0 = L.islX[u][0] * W, x1 = L.islX[u][1] * W, { y0, y1, y2 } = L.isl, w = x1 - x0, s = (y1 - y0) * 0.16;
    c.fillStyle = 'rgba(30,40,55,0.2)'; c.beginPath(); c.ellipse((x0 + x1) / 2, y2, w * 0.52, H * 0.012, 0, 0, TAU); c.fill();
    if (lv > 2) { if (lv === 3) cratesU(c, x0, x1, y0, y1, y2, 4, G.color); else marblePod(c, x0, x1, y0, y1, y2, G.color); const ph = (y2 - y1) * 0.62; c.fillStyle = lv === 3 ? G.color : LOOK[4].dark; rr(c, (x0 + x1) / 2 - ph * 3.2, y1 + (y2 - y1) * 0.3, ph * 6.4, ph, lv === 3 ? ph * 0.15 : ph / 2); c.fill(); fit(c, G.name, (x0 + x1) / 2, y1 + (y2 - y1) * 0.3 + ph * 0.54, ph * 5.6, ph * 0.7, lv === 3 ? '#fff' : '#ffe9b0'); return; }
    c.fillStyle = ['', '#7c5534', '#1f55a8', '#c3ccd6', '#cda24a'][lv]; c.beginPath(); c.moveTo(x0 + s * 1.5, y0 - s); c.lineTo(x1 - s * 1.5, y0 - s); c.lineTo(x1, y1 + s); c.lineTo(x0, y1 + s); c.fill(); c.fillStyle = ['', '#4a3320', '#173f7d', '#35513c', '#3b3357'][lv]; c.beginPath(); c.moveTo(x0 + s * 2, y0 - s * 0.4); c.lineTo(x1 - s * 2, y0 - s * 0.4); c.lineTo(x1 - s * 0.7, y1); c.lineTo(x0 + s * 0.7, y1); c.fill();
    const fh2 = y2 - y1 - s * 0.4;
    if (lv === 1) planks(c, x0, y1 + s * 0.4, w, fh2, 8);
    else if (lv === 2) { c.fillStyle = lg(c, 0, y1, 0, y2, [[0, '#3f7ed6'], [1, '#1f55a8']]); c.fillRect(x0, y1 + s * 0.4, w, fh2 * 0.72); c.fillStyle = 'rgba(10,35,80,0.35)'; for (let i = 0; i < 16; i++) c.fillRect(x0 + w * (i + 0.2) / 16, y1 + s + fh2 * 0.12, w * 0.6 / 16, fh2 * 0.4); c.fillStyle = '#b98146'; c.fillRect(x0, y1 + s * 0.4 + fh2 * 0.76, w, fh2 * 0.1); for (let i = 0; i < 6; i++) c.fillRect(x0 + w * i / 5.4, y1 + s * 0.4 + fh2 * 0.84, w * 0.07, fh2 * 0.16); }   // 파란 상자 + 나무 깔판
    else { c.fillStyle = lg(c, 0, y1, 0, y2, [[0, '#ffffff'], [1, '#d5dce4']]); c.fillRect(x0, y1 + s * 0.4, w, fh2); c.fillStyle = G.color; c.fillRect(x0, y2 - fh2 * 0.16, w, fh2 * 0.16); }
    c.fillStyle = ['', '#e3bb84', '#ffd02e', '#eef2f6', '#e7c983'][lv]; c.fillRect(x0 - 2, y1 + s * 0.2, w + 4, s * 0.7);
    const ph = (y2 - y1) * 0.66; c.fillStyle = G.color; rr(c, (x0 + x1) / 2 - ph * 3, y1 + (y2 - y1) * 0.28, ph * 6, ph, ph * 0.2); c.fill(); fit(c, G.name, (x0 + x1) / 2, y1 + (y2 - y1) * 0.28 + ph * 0.54, ph * 5.6, ph * 0.72, '#fff');
  });
}
// 어스필드 상점: 두 단 선반에 네 개씩
function mallShop(c, L, U, G, u, cold) {
  const w = U.x1 - U.x0, rh = (U.y1 - U.y0) / 2; shopFront(c, U, L.H * 0.042, G.name, G.color, u + (U.f2 ? 1 : 0), cold);
  for (let r = 0; r < 2; r++) { const y = U.y0 + rh * (r + 1) - rh * 0.2; c.fillStyle = 'rgba(70,45,20,0.12)'; c.fillRect(U.x0, y - rh * 0.06, w, rh * 0.06); c.fillStyle = lg(c, 0, y, 0, y + rh * 0.2, [[0, '#fffdf6'], [0.12, cold ? '#8fb7cf' : '#e2bd7c'], [1, cold ? '#6f9cb8' : '#c0914a']]); c.fillRect(U.x0, y, w, rh * 0.2); }
}
const tag = (c, x, y, h, cell) => { const wait = cell.n <= 0 && isPremium(cell.id), out = cell.n <= 0 && !wait, t = out ? '품절' : PRICE[cell.id].sell.toLocaleString('ko-KR'); c.font = `${h * 0.86}px ${JUA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; let w = c.measureText(t).width + h * 0.6; if (w > cell.w * 0.98) { c.font = `${h * 0.86 * cell.w * 0.98 / w}px ${JUA}`; w = cell.w * 0.98; } c.fillStyle = out ? '#e5484d' : wait ? '#dfe4ea' : '#fff'; rr(c, x - w / 2, y - h / 2, w, h, h * 0.18); c.fill(); c.fillStyle = out ? '#fff' : wait ? '#6b7688' : '#1e2b4a'; c.fillText(t, x, y + h * 0.05); };
function paintCell(c, cell, drawGood) {
  const { x, base, w, h, n, id, row } = cell;
  if (cell.isl) {   // 수북이 쌓인 과일
    const r = Math.min(w * 0.13, h * 0.5), k = Math.min(n, 6) * 2; [[-0.1, -0.42], [0.13, -0.42], [-0.34, -0.42], [0.36, -0.42], [0.02, -0.78], [-0.23, -0.78], [0.25, -0.78], [-0.1, -1.1], [0.14, -1.1], [-0.33, -1.02], [0.35, -1.02], [0.02, -1.32]].slice(0, k).sort((a, b) => a[1] - b[1]).forEach(([dx, dy], q) => drawGood(c, id, x + dx * w, base + dy * h * 0.85, r * 1.15, (q % 3 - 1) * 0.16));
    if (row || n <= 0) tag(c, x, base + h * 0.02, Math.max(8, h * 0.32), cell); return;   // 뒷줄 값표는 앞줄 과일에 가려서 품절일 때만 (누르면 값이 나온다)
  }
  if (isPremium(id)) {   // 비싼 물건은 크게 하나씩. 아직 안 들여놓은 것은 흐리게 보여 준다
    const R = Math.min(w * 0.3, h * 0.47), Y = base - R * 0.96; if (n <= 0) { c.save(); c.globalAlpha = 0.28; drawGood(c, id, x, Y, R); c.restore(); } else { if (n > 1) drawGood(c, id, x - R * 0.72, Y - R * 0.12, R * 0.82); drawGood(c, id, x + (n > 1 ? R * 0.5 : 0), Y, R); }
    if (h > 11 || n <= 0) tag(c, x, base + h * 0.145, Math.max(7.5, h * 0.215), cell); return;
  }
  const r = Math.min(w * 0.17, h * 0.45), y = base - r * 0.98, back = Math.min(3, Math.max(0, n - 3));   // 앞줄 3개 + 뒷줄 (뒤는 살짝 위·어둡게)
  for (let i = 0; i < back; i++) drawGood(c, id, x + (i - (back - 1) / 2) * w * 0.3, y - r * 0.28, r * 0.93); if (back) { c.fillStyle = 'rgba(50,60,75,0.16)'; c.fillRect(x - w * 0.48, y - r * 1.4, w * 0.96, r * 2.3); }
  const f = Math.min(3, n); for (let i = 0; i < f; i++) drawGood(c, id, x + (i - (f - 1) / 2) * w * 0.31, y, r);
  if (h > 11 || n <= 0) tag(c, x, base + h * 0.145, Math.max(7.5, h * 0.215), cell);
}
let cache = null, room = 7e6;   // room: 매장 그림판 한 장의 점 수 한계. 메모리가 모자라 지워진 적이 있으면 줄인다
const cellBox = (k) => { const up = k.isl ? 2.3 : 1.2, dn = k.isl ? 0.5 : 0.35; return [k.x - k.w * 0.68, k.base - k.h * up, k.x + k.w * 0.68, k.base + k.h * dn]; };
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
export function drawMart(ctx, L, cells, drawGood) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(room / (L.W * L.H))), font = document.fonts ? document.fonts.check(`20px 'Paperlogy'`) : true, key = `${L.W}x${L.H}|${L.lv}|${font}|${seasonOf()}|${room}`, sig = cells.map(k => k.n);
  const mkCv = () => { const cv = document.createElement('canvas'); cv.width = Math.round(L.W * dpr); cv.height = Math.round(L.H * dpr); return cv; };
  const paint = (c, list, units) => { list.forEach(k => paintCell(c, k, drawGood)); units.forEach(([U, u]) => { if (SHOP_UNITS[u].kind === 'fridge') glassDoor(c, U); else if (L.lv === 4 && u % 3 === 0) awning(c, U, SHOP_UNITS[u].color, L.H * 0.016); }); };
  if (!cache || cache.key !== key) { if (cache) { freeCanvas(cache.bg); freeCanvas(cache.full); } cache = null; const bg = mkCv(), full = mkCv(); try { const c = bg.getContext('2d'); c.scale(dpr, dpr); paintStore(c, L); full.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); } catch (e) { freeCanvas(bg); freeCanvas(full); lessRoom(); throw e; } cache = { key, bg, full, sig: null }; }
  const old = cache.sig, diff = old && old.length === sig.length ? cells.filter((k, i) => old[i] !== sig[i]) : null, units = L.units.map((U, u) => [U, u]);
  if (!diff || diff.length) {
    const c = cache.full.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
    if (!diff || diff.length > 12) { c.drawImage(cache.bg, 0, 0); c.scale(dpr, dpr); paint(c, cells, units); }
    else diff.forEach(k => {   // 팔린 칸 둘레만 다시 그린다 (이웃 칸과 겹치는 부분까지)
      const b = cellBox(k), x = Math.max(0, Math.floor(b[0] * dpr)), y = Math.max(0, Math.floor(b[1] * dpr)), w = Math.min(cache.full.width, Math.ceil(b[2] * dpr)) - x, h = Math.min(cache.full.height, Math.ceil(b[3] * dpr)) - y; if (w <= 0 || h <= 0) return;
      const q = [x / dpr, y / dpr, (x + w) / dpr, (y + h) / dpr]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(cache.bg, x, y, w, h, x, y, w, h); c.scale(dpr, dpr); paint(c, cells.filter(o => hit(cellBox(o), q)), units.filter(([U]) => hit([U.x0 - 4, U.y0 - L.H * 0.05, U.x1 + 4, U.y1 + 4], q))); c.restore();
    });
    cache.sig = sig;
  }
  ctx.drawImage(cache.full, 0, 0, L.W, L.H);
}
const lessRoom = () => { room = Math.max(3e6, room * 0.75); };
export const martCache = () => cache;
// 아이패드가 매장 그림을 지웠는지 (dropPics.js). 지워졌으면 다음부터 조금 작게 그린다
export const martLost = () => { if (!cache || !(isBlank(cache.bg) || isBlank(cache.full))) return false; lessRoom(); return true; };
export const clearMart = () => { if (cache) { freeCanvas(cache.bg); freeCanvas(cache.full); cache = null; } };
function glassDoor(c, U) {
  const w = (U.x1 - U.x0) / 2, h = U.y1 - U.y0; [0, 1].forEach(k => { const x = U.x0 + k * w; c.save(); c.beginPath(); c.rect(x, U.y0, w, h); c.clip(); c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.moveTo(x + w * 0.5, U.y0); c.lineTo(x + w * 0.74, U.y0); c.lineTo(x + w * 0.3, U.y1); c.lineTo(x + w * 0.06, U.y1); c.fill(); c.restore(); c.strokeStyle = '#4b5665'; c.lineWidth = Math.max(1.5, w * 0.025); c.strokeRect(x + 1, U.y0 + 1, w - 2, h - 2); c.fillStyle = '#e5e9ee'; rr(c, k ? x + w * 0.05 : x + w * 0.91, U.y0 + h * 0.4, w * 0.04, h * 0.2, 2); c.fill(); });
}

// ── 계산대 앞판 (손님보다 앞): 벨트 계산대 + 셀프계산대 몸통 ──
export function paintCounter(c, L) {
  const { W, H, lv } = L, T = LOOK[lv], x0 = L.counterX, y0 = L.counterY, d = L.d, p = y0 + d + 8;
  c.save(); c.shadowColor = 'rgba(25,35,50,0.35)'; c.shadowBlur = 14; c.shadowOffsetY = 4; c.fillStyle = lg(c, 0, y0, 0, y0 + d, lv === 1 ? [[0, '#f0d3a2'], [1, '#d3a76c']] : lv === 2 ? [[0, '#dfe5eb'], [1, '#a7b2be']] : [[0, '#ffffff'], [1, '#dbe1e8']]); rr(c, x0, y0, W - x0 + 20, d, [d * 0.2, 0, 0, 0]); c.fill(); c.restore();
  paintDesk(c, L);
  c.fillStyle = '#aeb7c1'; c.fillRect(x0, y0 + d, W - x0, 8); const ph = H - p;
  if (lv === 1) { planks(c, x0 + 4, p, W - x0, ph, 14); c.fillStyle = '#8a5a30'; c.fillRect(x0 + 4, p, W - x0, ph * 0.09); c.fillRect(x0 + 4, H - ph * 0.07, W - x0, ph * 0.07); }
  else if (lv === 2) { c.fillStyle = lg(c, 0, p, 0, H, [[0, '#dbe1e8'], [1, '#b3bdc8']]); c.fillRect(x0 + 4, p, W - x0, ph); c.fillStyle = 'rgba(70,85,105,0.16)'; for (let x = x0 + 10; x < W; x += 14) c.fillRect(x, p, 4, ph); hazard(c, x0 + 4, p, W - x0, ph * 0.14); }
  else if (lv === 4) { c.fillStyle = lg(c, 0, p, 0, H, [[0, '#3d2f7d'], [1, '#241a52']]); c.fillRect(x0 + 4, p, W - x0, ph); c.strokeStyle = '#d9b25f'; c.lineWidth = 2; c.strokeRect(x0 + 14, p + ph * 0.16, W - x0, ph * 0.72); c.fillStyle = lg(c, x0, 0, W, 0, [[0, '#b08537'], [0.5, '#f6dd9f'], [1, '#b08537']]); c.fillRect(x0 + 4, p, W - x0, ph * 0.06); }
  else { c.fillStyle = lg(c, 0, p, 0, H, [[0, lv === 4 ? '#6250b3' : '#ee5662'], [1, T.brand]]); c.fillRect(x0 + 4, p, W - x0, ph); c.fillStyle = '#fff'; c.fillRect(x0 + 4, p + ph * 0.08, W - x0, ph * 0.05); c.fillStyle = T.sun; c.fillRect(x0 + 4, p + ph * 0.13, W - x0, ph * 0.07); }
  // 계산대 번호등
  { const s = L.S * 0.3, x = x0 + s * 0.75, y = y0 - L.S * 0.78; c.fillStyle = '#9aa5b1'; c.fillRect(x - s * 0.06, y, s * 0.12, y0 - y + d * 0.2); c.save(); c.shadowColor = 'rgba(80,220,140,0.8)'; c.shadowBlur = 10; c.fillStyle = T.brand; rr(c, x - s * 0.62, y - s * 0.5, s * 1.24, s, s * 0.2); c.fill(); c.restore(); fit(c, '계산대', x, y + s * 0.02, s * 1.05, s * 0.42, '#fff'); }
  { const h = H - p; drawLogo(c, lv, (x0 + W) / 2, p + h * (lv === 4 ? 0.56 : 0.58), Math.min(h * 0.5, 64), { on: lv !== 2, max: (W - x0) * 0.6 }); }
  // 셀프계산대 몸통
  L.kx.forEach((k, i) => { const x = k * W, w = L.kw, y = L.ky, h = Math.min(H * 0.985, y + (L.land ? H : w * 1.5)) - y; c.fillStyle = 'rgba(30,40,55,0.22)'; c.beginPath(); c.ellipse(x, y + h, w * 0.52, H * 0.012, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, x - w / 2, 0, x + w / 2, 0, lv === 1 ? [[0, '#d9b27c'], [0.5, '#f0d3a2'], [1, '#c79a5f']] : lv === 2 ? [[0, '#b7c1cc'], [0.5, '#e3e8ed'], [1, '#9fabb8']] : [[0, '#e8ecf0'], [0.5, '#fff'], [1, '#d2d9e1']]); rr(c, x - w * 0.46, y + h * 0.1, w * 0.92, h * 0.9, [0, 0, 6, 6]); c.fill(); c.fillStyle = T.brand; c.fillRect(x - w * 0.46, y + h * 0.36, w * 0.92, h * 0.34); if (lv === 2) hazard(c, x - w * 0.46, y + h * 0.7, w * 0.92, h * 0.07); fit(c, `셀프계산 ${i + 1}`, x, y + h * 0.54, w * 0.8, Math.min(h * 0.2, w * 0.15), '#fff'); c.fillStyle = lg(c, 0, y, 0, y + h * 0.2, [[0, '#dfe5ea'], [1, '#a9b3be']]); rr(c, x - w / 2, y, w, h * 0.2, 5); c.fill(); c.fillStyle = '#2a3038'; rr(c, x - w * 0.09, y + h * 0.045, w * 0.18, h * 0.09, 2); c.fill(); });
}
// 셀프계산대 화면·안내등 (매 프레임)
export function drawKioskTop(ctx, L, i, st, t) {
  const w = L.kw, x = L.kx[i] * L.W + w * 0.33, y = L.ky, sw = w * 0.44, sh = sw * 0.68, top = y - sh * 1.75; ctx.fillStyle = '#77828e'; ctx.fillRect(x - w * 0.02, top + sh * 0.9, w * 0.04, y - top - sh * 0.8);
  ctx.fillStyle = '#28303a'; rr(ctx, x - sw / 2, top, sw, sh, sw * 0.07); ctx.fill(); ctx.fillStyle = st.ok ? '#1f9d63' : st.on ? '#eaf6ff' : '#eef3f2'; rr(ctx, x - sw * 0.45, top + sh * 0.08, sw * 0.9, sh * 0.84, sw * 0.04); ctx.fill();
  if (st.on) { fit(ctx, st.a, x, top + sh * 0.33, sw * 0.8, sh * 0.26, st.ok ? '#fff' : '#51617a'); fit(ctx, st.b, x, top + sh * 0.66, sw * 0.84, sh * 0.34, st.ok ? '#fff' : '#1e2b4a'); } else fit(ctx, '어서 오세요', x, top + sh * 0.52, sw * 0.8, sh * 0.3, LOOK[L.lv].dark);
  ctx.fillStyle = '#77828e'; ctx.fillRect(x + sw * 0.36, top - sh * 0.4, sw * 0.04, sh * 0.42); ctx.fillStyle = st.on ? (st.ok || Math.sin(t * 5) > -0.6 ? '#ffb020' : '#b97a10') : '#35c878'; ctx.beginPath(); ctx.arc(x + sw * 0.38, top - sh * 0.42, sw * 0.085, 0, TAU); ctx.fill();
}
