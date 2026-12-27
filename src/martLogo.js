// ✒️ 가게 로고 (1 유나마트 · 2 YN 식자재 · 3 U-MART · 4 어스필드 · 5 YN백화점 · 6 YN 팰리스). 글씨는 logoPaths.js 의 벡터라 글꼴을 기다리지 않는다
import { LOGO_PATH } from './logoPaths.js';
const TAU = Math.PI * 2, paths = {}, JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const P = (k) => paths[k] || (paths[k] = new Path2D(LOGO_PATH[k][0]));
const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const GOLD = [[0, '#fff6d8'], [0.42, '#eccb7c'], [0.55, '#c99a45'], [1, '#f3d994']], GOLD_D = [[0, '#b98a35'], [0.5, '#8f6419'], [1, '#b98a35']];
// 글씨 하나: 왼쪽 x, 기준선 y, 크기 s
const word = (c, k, x, y, s, fill) => { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fillStyle = Array.isArray(fill) ? lg(c, 0, -82, 0, 6, fill) : fill; c.fill(P(k)); c.restore(); };
const wide = (k, s) => LOGO_PATH[k][1] * s / 100;
const ring = (c, r, w, f) => { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); };
const leaf = (c, x, y, a, l, w) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -w, l, 0); c.quadraticCurveTo(l * 0.5, w, 0, 0); c.fill(); c.restore(); };
const laurel = (c, r, f) => { c.fillStyle = f; [-1, 1].forEach(q => { for (let i = 0; i < 7; i++) { const a = Math.PI / 2 - q * (0.28 + i * 0.32), x = Math.cos(a) * r, y = Math.sin(a) * r; leaf(c, x, y, a - q * 1.2, r * 0.36, r * 0.1); leaf(c, x, y, a - q * 2.1, r * 0.3, r * 0.09); } }); };

// 마크: 가운데 원점, 반지름 r. on = 어두운 바탕 위인가
const MARK = [null,
  (c, r, on) => {   // 새싹이 돋은 장바구니
    const g = on ? '#fff6dc' : '#1f6b41', b = on ? '#1f6b41' : '#fff6dc'; c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = b; c.lineWidth = r * 0.05; c.beginPath(); c.arc(0, 0, r * 0.88, 0, TAU); c.stroke();
    c.fillStyle = b; c.beginPath(); c.moveTo(-r * 0.52, r * 0.06); c.lineTo(r * 0.52, r * 0.06); c.lineTo(r * 0.38, r * 0.6); c.quadraticCurveTo(r * 0.36, r * 0.64, r * 0.3, r * 0.64); c.lineTo(-r * 0.3, r * 0.64); c.quadraticCurveTo(-r * 0.36, r * 0.64, -r * 0.38, r * 0.6); c.fill(); c.strokeStyle = g; c.lineWidth = r * 0.05; [-0.2, 0, 0.2].forEach(k => { c.beginPath(); c.moveTo(k * r * 1.15, r * 0.18); c.lineTo(k * r * 0.95, r * 0.52); c.stroke(); });
    c.strokeStyle = b; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, r * 0.06); c.quadraticCurveTo(-r * 0.03, -r * 0.2, 0, -r * 0.34); c.stroke(); leaf(c, 0, -r * 0.24, -0.55, r * 0.5, r * 0.2); leaf(c, 0, -r * 0.2, Math.PI + 0.55, r * 0.46, r * 0.18);
  },
  (c, r, on) => {   // YN 방패와 이삭
    c.fillStyle = '#ffd02e'; c.beginPath(); c.moveTo(-r * 0.92, -r * 0.86); c.lineTo(r * 0.92, -r * 0.86); c.lineTo(r * 0.92, r * 0.22); c.quadraticCurveTo(r * 0.88, r * 0.72, 0, r); c.quadraticCurveTo(-r * 0.88, r * 0.72, -r * 0.92, r * 0.22); c.closePath(); c.fill(); c.strokeStyle = on ? '#143a75' : '#1f55a8'; c.lineWidth = r * 0.07; c.save(); c.scale(0.88, 0.88); c.stroke(); c.restore();
    word(c, 'ynBold', -wide('ynBold', r * 0.92) / 2, r * 0.12, r * 0.92, '#143a75'); c.fillStyle = '#143a75'; [-1, 1].forEach(q => { for (let i = 0; i < 3; i++) leaf(c, q * r * 0.12 * i, r * (0.62 - i * 0.03), q > 0 ? -0.75 : Math.PI + 0.75, r * 0.24, r * 0.07); });
  },
  (c, r, on) => {   // 손잡이 달린 장바구니가 된 U
    const a = on ? '#ffffff' : '#d93a48', b = on ? '#d93a48' : '#ffffff'; c.fillStyle = a; c.beginPath(); c.roundRect(-r, -r, r * 2, r * 2, r * 0.46); c.fill();
    c.strokeStyle = b; c.lineWidth = r * 0.44; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-r * 0.44, -r * 0.3); c.lineTo(-r * 0.44, r * 0.14); c.arc(0, r * 0.14, r * 0.44, Math.PI, 0, true); c.lineTo(r * 0.44, -r * 0.3); c.stroke();
    c.strokeStyle = '#ffb81f'; c.lineWidth = r * 0.13; c.lineCap = 'round'; c.beginPath(); c.arc(0, -r * 0.36, r * 0.4, Math.PI, 0); c.stroke();
  },
  (c, r, on) => {   // 지평선이 겹친 지구와 별
    const g = on ? GOLD : GOLD_D, f = lg(c, -r, -r, r, r, g); ring(c, r * 0.94, r * 0.07, f); c.save(); c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.clip(); c.fillStyle = f; [[0.1, 1.5], [0.42, 1.35], [0.74, 1.2]].forEach(([y, w], i) => { c.globalAlpha = [0.5, 0.78, 1][i]; c.beginPath(); c.moveTo(-r, r); c.lineTo(-r, r * (y + 0.12)); c.quadraticCurveTo(i % 2 ? r * 0.3 : -r * 0.3, r * (y - 0.32), r, r * (y + (i % 2 ? 0.1 : -0.02))); c.lineTo(r, r); c.fill(); }); c.restore();
    c.fillStyle = f; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, q = i % 2 ? 0.075 : 0.34; c.lineTo(r * 0.16 + Math.cos(a) * r * q, -r * 0.36 + Math.sin(a) * r * q); } c.fill();
  },
  (c, r, on) => {   // 두 겹 금테 안의 Y·N
    const f = lg(c, 0, -r, 0, r, on ? GOLD : GOLD_D); ring(c, r * 0.95, r * 0.08, f); ring(c, r * 0.81, r * 0.025, f); c.fillStyle = f; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; c.save(); c.translate(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); c.rotate(Math.PI / 4); c.fillRect(-r * 0.08, -r * 0.08, r * 0.16, r * 0.16); c.restore(); }
    word(c, 'y', -r * 0.6, r * 0.24, r * 0.98, f); word(c, 'n', -r * 0.2, r * 0.5, r * 0.88, f);
  },
  (c, r, on) => {   // 월계수와 왕관
    const f = lg(c, 0, -r, 0, r, on ? GOLD : GOLD_D); laurel(c, r * 0.76, f); c.beginPath(); c.moveTo(-r * 0.44, r * 0.2); c.lineTo(-r * 0.54, -r * 0.36); c.lineTo(-r * 0.24, -r * 0.08); c.lineTo(0, -r * 0.54); c.lineTo(r * 0.24, -r * 0.08); c.lineTo(r * 0.54, -r * 0.36); c.lineTo(r * 0.44, r * 0.2); c.closePath(); c.fill(); c.fillRect(-r * 0.44, r * 0.27, r * 0.88, r * 0.1); [[-0.54, -0.42], [0, -0.62], [0.54, -0.42]].forEach(([x, y]) => { c.beginPath(); c.arc(x * r, y * r, r * 0.09, 0, TAU); c.fill(); });
  }];
// w 글씨, s 글씨 크기(높이 1 기준), sub 아래 작은 글씨 / 색 [어두운 바탕, 밝은 바탕]
const SET = [null,
  { w: 'yuna', s: 0.82, col: ['#fff8e4', '#1f5a39'] },
  { w: 'food', s: 0.8, sub: 'subFood', col: ['#ffffff', '#143a75'], sc: ['#ffd02e', '#1f55a8'] },
  { w: 'umart', s: 0.92, col: ['#ffffff', '#d93a48'] },
  { w: 'earth', s: 0.66, sub: 'subEarth', col: ['#fffaf0', '#2f2466'], sc: [GOLD, GOLD_D] },
  { w: 'dept', s: 0.7, sub: 'subDept', col: [GOLD, '#6d1830'], sc: [GOLD, GOLD_D] },
  { w: 'palace', s: 0.7, sub: 'subPalace', col: [GOLD, '#14463f'], sc: [GOLD, GOLD_D] }];
// 가운데 (x, y), 높이 h 로 마크 + 글씨. max 폭을 넘으면 줄인다. tail = 뒤에 붙는 지점 이름. 돌려주는 값 = 폭
export function drawLogo(c, lv, x, y, h, { on = true, max = 1e9, tail = '', noMark = false, measure = false } = {}) {
  const T = SET[lv], calc = (z) => { c.font = `${z * 0.5}px ${JUA}`; const m = noMark ? 0 : z * 1.18, w = wide(T.w, z * T.s), t = tail ? c.measureText(tail).width + z * 0.34 : 0; return { m, w, t, all: m + w + t }; };
  let z = h, k = calc(z); if (k.all > max) { z *= max / k.all; k = calc(z); } if (measure) return k.all;
  const i = on ? 0 : 1, x0 = x - k.all / 2; c.save();
  if (!noMark) { c.save(); c.translate(x0 + z * 0.5, y); MARK[lv](c, z * 0.5, on); c.restore(); }
  const wx = x0 + k.m, s = z * T.s, by = T.sub ? y + z * 0.14 : y + s * (lv === 3 ? 0.35 : 0.36); word(c, T.w, wx, by, s, T.col[i]);
  if (T.sub) { const q = k.w / LOGO_PATH[T.sub][1] * 100; word(c, T.sub, wx, y + z * 0.45, q, T.sc[i]); }
  if (tail) { const u = wx + k.w + z * 0.16; c.fillStyle = on ? 'rgba(255,255,255,0.55)' : 'rgba(40,40,60,0.35)'; c.fillRect(u, y - z * 0.28, Math.max(1, z * 0.03), z * 0.56); c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = `${z * 0.5}px ${JUA}`; c.fillStyle = Array.isArray(T.col[i]) ? '#ffeebf' : T.col[i]; c.fillText(tail, u + z * 0.18, y + z * 0.02); }
  c.restore(); return k.all;
}
