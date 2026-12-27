// 🏬 U-MART(대형마트)·어스필드(복합쇼핑몰)의 매장 구조. 작은 마트와 뼈대가 다르다. martArt.js(본점)와 BranchMap.jsx(전국 지점)가 같이 쓴다
//  U-MART: 높은 철골 천장 + 진열대 묶음(세 칸) 사이로 안쪽까지 뻗은 통로 + 천장에 매단 구역 번호판
//  어스필드: 유리 천장 + 2층 상점가. 손님은 에스컬레이터로 오르내린다 (L.esc, 2층 = yk 가 L.yk2)
import { drawLogo } from './martLogo.js';
const TAU = Math.PI * 2, JUA = "'Paperlogy', 'Gowun Dodum', sans-serif", GOLD = '#d9b25f', NIGHT = '#2f2466';
const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const fit = (c, txt, x, y, w, size, col) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px ${JUA}`; const m = c.measureText(txt).width; if (m > w) c.font = `${size * w / m}px ${JUA}`; c.fillStyle = col; c.fillText(txt, x, y); };
const glow = (c, col, b, f) => { c.save(); c.shadowColor = col; c.shadowBlur = b; f(); c.restore(); };
export const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// U-MART 의 구역 (진열대 id 셋씩). 어스필드는 1층·2층 일곱 칸씩
export const ZONES = [['시원한 먹거리', '#2f7fd1', ['dairy', 'drink', 'frozen']], ['맛있는 먹거리', '#e0702b', ['cookie', 'grocery', 'bread']], ['우리 집 생활', '#2c8a4b', ['home', 'pet', 'book']], ['장난감·가전', '#8b3fa8', ['toy', 'gadget', 'gift']]];
export const FLOORS = [['dairy', 'drink', 'frozen', 'cookie', 'grocery', 'bread', 'home'], ['pet', 'book', 'toy', 'gadget', 'gift', 'fashion', 'beauty']];

// 배치: units = [{x0,x1,y0,y1,f2}] (SHOP_UNITS 순서), 돌려주는 값 = 매장 전체 폭
export function layoutBig(L, units, phone) {
  const { W, H, land } = L, left = L.ux[0] * W, at = (id) => units.findIndex(u => u.id === id);
  L.big = true; L.units = units.map(() => null);
  if (L.lv === 3) {
    Object.assign(L, { ceil: H * 0.02, fasc: H * (land ? 0.205 : 0.175), shelfTop: H * (land ? 0.262 : 0.225), shelfBot: H * (land ? 0.54 : 0.49), wallBot: H * (land ? 0.55 : 0.5) }); L.door = { ...L.door, y0: H * (land ? 0.265 : 0.225) };
    const uw = Math.max(W * 0.108, H * (phone ? 0.15 : 0.19)), ai = uw * 0.82; let x = left; L.aisles = []; L.zones = [];
    ZONES.forEach(([name, col, ids], z) => { const x0 = x; ids.forEach(id => { L.units[at(id)] = { x0: x + 2, x1: x + uw - 2, y0: L.shelfTop, y1: L.shelfBot }; x += uw; }); L.zones.push({ x0, x1: x, name, col, n: z + 1 }); if (z < 3) { L.aisles.push([x, x + ai]); x += ai; } });
    return Math.max(W, x + W * 0.012);
  }
  const top = H * (land ? 0.166 : 0.152), h = H * (land ? 0.16 : 0.147), f2 = top + h + H * 0.036, y1 = f2 + H * (land ? 0.085 : 0.075), uw = Math.max(W * 0.165, H * (phone ? 0.3 : 0.34)), ew = Math.max(W * 0.3, H * 0.52);
  Object.assign(L, { ceil: H * 0.012, fasc: H * (land ? 0.112 : 0.1), cols: 4, f2Y: f2 + H * 0.008, slab: [f2, f2 + H * 0.032], shelfTop: y1, shelfBot: y1 + h * 1.08, wallBot: y1 + h * 1.08 + H * 0.012 });
  L.door = { ...L.door, y0: y1 - H * 0.006 }; L.backY = L.wallBot + H * 0.032; L.isl = { y0: L.backY + H * 0.026, y1: L.backY + H * 0.088, y2: L.backY + H * 0.132 };
  const ex = left + uw * 4 + W * 0.02; L.lib = [ex, ex + ew]; L.esc = { up: [ex + ew * 0.14, ex + ew * 0.84], dn: [ex + ew * 0.84, ex + ew * 0.14] };   // [아래 x, 위 x]
  FLOORS.forEach((ids, f) => ids.forEach((id, k) => { const x = left + uw * k + (k > 3 ? ew + W * 0.04 : 0), y = f ? top : y1, i = at(id); L.units[i] = { x0: x + uw * 0.035, x1: x + uw * 0.965, y0: y, y1: y + (f ? h : h * 1.08), f2: !!f }; }));
  return left + uw * 7 + ew + W * 0.05;
}

// ═══════════════ 천장·벽 (m = paintShell 의 m) ═══════════════
export function shellBig(c, m, lv) {
  const { W, fasc: B, fy, unit } = m;
  if (lv === 3) {   // 철골 천장: 앞으로 올수록 벌어지는 형광등 줄, 배관, 가로 보
    c.fillStyle = lg(c, 0, 0, 0, fy, [[0, '#f7f9fb'], [1, '#e4e9ee']]); c.fillRect(0, 0, W, fy);
    c.fillStyle = lg(c, 0, 0, 0, B, [[0, '#323a45'], [1, '#6d7987']]); c.fillRect(0, 0, W, B);
    const y = (k) => B * (1 - Math.pow(1 - k, 1.7)); c.strokeStyle = 'rgba(20,26,34,0.45)'; for (let i = 1; i < 6; i++) { c.lineWidth = Math.max(1, B * 0.045 * (1 - i / 7)); c.beginPath(); c.moveTo(0, y(i / 6)); c.lineTo(W, y(i / 6)); c.stroke(); }
    const n = Math.round(W / unit * 7), mid = W / 2, fan = (x) => mid + (x - mid) * 1.16;
    for (let i = 0; i < n; i++) { const x = W * (i + 0.5) / n, w = unit * 0.011; line(c, 'rgba(15,20,28,0.4)', 2, [x + W / n / 2, B], [fan(x + W / n / 2), 0]); glow(c, '#ffffff', 12, () => [0.02, 0.36, 0.62].forEach((a, k) => { const b = [0.28, 0.55, 0.78][k], X = (q) => fan(x) + (x - fan(x)) * y(q) / B, z = (q) => w * (2.3 - 1.5 * y(q) / B); poly(c, '#ffffff', [X(a) - z(a), y(a)], [X(a) + z(a), y(a)], [X(b) + z(b), y(b)], [X(b) - z(b), y(b)]); })); }
    [[0.3, 0.1], [0.62, 0.05]].forEach(([k, r]) => { c.fillStyle = lg(c, 0, B * k, 0, B * (k + r), [[0, '#dfe6ec'], [0.4, '#aeb9c4'], [1, '#66727f']]); c.fillRect(0, B * k, W, B * r); for (let x = unit * 0.1; x < W; x += unit * 0.22) { c.fillStyle = '#4f5a66'; c.fillRect(x, B * k - 1, unit * 0.006, B * r + 2); } });
    c.fillStyle = '#d93a48'; c.fillRect(0, B, W, (fy - B) * 0.05); c.fillStyle = '#ffc93c'; c.fillRect(0, B + (fy - B) * 0.05, W, (fy - B) * 0.016);
  } else {   // 유리 천장: 하늘이 비치고 금빛 살이 부챗살처럼
    c.fillStyle = lg(c, 0, 0, 0, fy, [[0, '#fffdf8'], [1, '#f0e6d8']]); c.fillRect(0, 0, W, fy); c.fillStyle = lg(c, 0, 0, 0, B, [[0, '#5fb0e6'], [1, '#d4eefb']]); c.fillRect(0, 0, W, B);
    c.fillStyle = 'rgba(255,255,255,0.75)'; for (let x = unit * 0.12, i = 0; x < W; x += unit * 0.31, i++) [[0, 0, 1], [0.8, 0.2, 0.7], [-0.8, 0.25, 0.6]].forEach(([a, b, r]) => { const q = B * 0.16; c.beginPath(); c.ellipse(x + a * q * 1.6, B * (0.3 + (i % 3) * 0.13) + b * q, q * r * 1.7, q * r * 0.8, 0, 0, TAU); c.fill(); });
    const n = Math.round(W / unit * 14), mid = W / 2; for (let i = 0; i <= n; i++) { const x = W * i / n; line(c, 'rgba(255,255,255,0.95)', i % 2 ? 1.4 : 3, [x, B], [mid + (x - mid) * 1.12, 0]); } [0.28, 0.6].forEach(k => line(c, '#ffffff', 2, [0, B * k], [W, B * k]));
    c.fillStyle = lg(c, 0, B * 0.9, 0, B * 1.12, [[0, '#f6dd9f'], [0.5, GOLD], [1, '#a87d33']]); c.fillRect(0, B * 0.92, W, B * 0.16);
  }
  // 천장에 매단 로고 간판
  const h = m.logoH || B * 0.5; m.mids.forEach(mid => {
    const opt = { max: (m.tw || unit * 0.5) - h, tail: m.tail || '' }, w = drawLogo(c, lv, 0, 0, h * 0.66, { ...opt, measure: true }) + h * 0.9, y = m.logoY || B * 0.47; [-0.38, 0.38].forEach(k => line(c, lv === 3 ? '#cfd6dd' : '#a87d33', 2, [mid + w * k, 0], [mid + w * k, y - h / 2]));
    c.save(); c.shadowColor = 'rgba(10,15,35,0.45)'; c.shadowBlur = h * 0.25; c.shadowOffsetY = h * 0.08; box(c, mid - w / 2, y - h / 2, w, h, lv === 3 ? h * 0.16 : h * 0.5, lv === 3 ? '#d93a48' : NIGHT); c.restore(); c.strokeStyle = lv === 3 ? 'rgba(255,255,255,0.65)' : GOLD; c.lineWidth = Math.max(1.5, h * 0.035); c.beginPath(); c.roundRect(mid - w / 2 + h * 0.06, y - h * 0.44, w - h * 0.12, h * 0.88, lv === 3 ? h * 0.12 : h * 0.44); c.stroke();
    drawLogo(c, lv, mid, y, h * 0.66, opt);
  });
}

// ═══════════════ U-MART ═══════════════
const STOCK = ['#e8590c', '#f2b705', '#2f9e61', '#d6336c', '#3b82f6', '#8b5cf6', '#ffffff', '#e03131'];
// 진열대 사이 통로: 안쪽 벽까지 선반이 좁아지며 이어진다
export function aisle(c, x0, x1, y0, fy, seed = 0) {
  const m = (x0 + x1) / 2, w = x1 - x0, h = fy - y0, fw = w * 0.17, ft = y0 + h * 0.3, fb = y0 + h * 0.62;
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = lg(c, 0, y0, 0, ft, [[0, '#8894a1'], [1, '#cdd5dd']]); c.fillRect(x0, y0, w, h);
  for (let i = 0; i < 4; i++) { const q = i / 4, a = 0.09 * (1 - q); poly(c, '#ffffff', [m - w * a, y0 + (ft - y0) * q], [m + w * a, y0 + (ft - y0) * q], [m + w * a * 0.8, y0 + (ft - y0) * (q + 0.14)], [m - w * a * 0.8, y0 + (ft - y0) * (q + 0.14)]); }
  poly(c, lg(c, 0, fb, 0, fy, [[0, '#cfd6dd'], [1, '#f6f8fa']]), [x0, fy], [m - fw, fb], [m + fw, fb], [x1, fy]); poly(c, 'rgba(255,255,255,0.9)', [m - w * 0.07, fy], [m - w * 0.02, fb], [m + w * 0.02, fb], [m + w * 0.07, fy]);
  box(c, m - fw, ft, fw * 2, fb - ft, 0, '#fff2cf'); box(c, m - fw, ft, fw * 2, (fb - ft) * 0.2, 0, '#d93a48'); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) box(c, m - fw * 0.86 + i * fw * 0.45, ft + (fb - ft) * (0.32 + r * 0.34), fw * 0.34, (fb - ft) * 0.22, 1, STOCK[(i + r * 3 + seed) % 8]);
  [-1, 1].forEach(q => {   // 양옆 선반 면
    const X = (k) => m + q * (w / 2 + (fw - w / 2) * k), T = (k) => y0 + (ft - y0) * k, D = (k) => fy + (fb - fy) * k; poly(c, lg(c, X(0), 0, X(1), 0, [[0, '#e6ebf0'], [1, '#aeb9c4']]), [X(0), T(0)], [X(1), T(1)], [X(1), D(1)], [X(0), D(0)]);
    const n = 7, z = (i) => 1 - Math.pow(1 - i / n, 1.5); for (let r = 0; r < 5; r++) { for (let i = 0; i < n; i++) { const a = z(i) + 0.012, b = z(i + 1) - 0.012, Y = (k, v) => T(k) + (D(k) - T(k)) * v; poly(c, STOCK[(i * 3 + r * 2 + seed + (q > 0 ? 1 : 4)) % 8], [X(a), Y(a, r / 5 + 0.05)], [X(b), Y(b, r / 5 + 0.05)], [X(b), Y(b, r / 5 + 0.16)], [X(a), Y(a, r / 5 + 0.16)]); } line(c, '#fbfcfd', 2, [X(0), T(0) + (D(0) - T(0)) * (r + 0.86) / 5], [X(1), T(1) + (D(1) - T(1)) * (r + 0.86) / 5]); }
    poly(c, lg(c, X(0), 0, X(1), 0, [[0, 'rgba(30,40,60,0)'], [1, 'rgba(30,40,60,0.3)']]), [X(0), T(0)], [X(1), T(1)], [X(1), D(1)], [X(0), D(0)]);
  });
  c.restore();
}
// 매단 구역 번호판
export function zoneSign(c, x, y, w, h, n, name, col, topY) {
  [-0.36, 0.36].forEach(k => line(c, '#c8d0d8', 1.5, [x + w * k, topY], [x + w * k, y])); c.save(); c.shadowColor = 'rgba(15,25,40,0.4)'; c.shadowBlur = 7; c.shadowOffsetY = 3; box(c, x - w / 2, y, w, h, h * 0.14, col); c.restore(); box(c, x - w / 2 + h * 0.1, y + h * 0.1, h * 0.8, h * 0.8, h * 0.1, '#fff'); fit(c, String(n), x - w / 2 + h * 0.5, y + h * 0.54, h * 0.7, h * 0.66, col); fit(c, name, x + h * 0.45, y + h * 0.54, w - h * 1.3, h * 0.52, '#fff');
}
// 과일·채소: 기울어진 나무 상자 진열대 네 개
export function cratesU(c, x0, x1, y0, y1, y2, n, col) {
  const w = (x1 - x0) / n, g = w * 0.035; for (let i = 0; i < n; i++) { const a = x0 + w * i + g, b = x0 + w * (i + 1) - g, s = (y1 - y0) * 0.14; poly(c, '#b9824a', [a + s, y0 - s], [b - s, y0 - s], [b, y1 + s], [a, y1 + s]); poly(c, '#2f6a3d', [a + s * 1.6, y0 - s * 0.4], [b - s * 1.6, y0 - s * 0.4], [b - s * 0.7, y1], [a + s * 0.7, y1]);
    c.fillStyle = lg(c, 0, y1, 0, y2, [[0, '#d9a669'], [1, '#a87038']]); c.fillRect(a, y1 + s * 0.6, b - a, y2 - y1 - s * 0.6); c.fillStyle = 'rgba(85,50,15,0.4)'; [0.36, 0.68].forEach(k => c.fillRect(a, y1 + (y2 - y1) * k, b - a, 1.5)); c.fillStyle = col; c.fillRect(a, y1 + s * 0.3, b - a, (y2 - y1) * 0.16); }
}

// ═══════════════ 어스필드 ═══════════════
const COLS = ['#8c3b2e', '#c9803a', '#2f5d62', '#e8d5a8', '#4a3a8f', '#a23e54', '#5b8a72', '#d9a441', '#33475b', '#efe6d2'];
// 천장까지 닿는 책장
export function library(c, x0, x1, y0, y1) {
  const w = x1 - x0, h = y1 - y0; c.fillStyle = lg(c, 0, y0, 0, y1, [[0, '#8a5a34'], [1, '#5e3a1e']]); c.fillRect(x0, y0, w, h); const nc = Math.max(5, Math.round(w / h * 6)), nr = 9, cw = w / nc, rh = h / nr;
  for (let r = 0; r < nr; r++) for (let i = 0; i < nc; i++) { const x = x0 + cw * i + cw * 0.05, y = y0 + rh * r + rh * 0.08, W = cw * 0.9, H = rh * 0.82; c.fillStyle = lg(c, 0, y, 0, y + H, [[0, '#ffdf9a'], [0.5, '#8a5c33'], [1, '#4d2f17']]); c.fillRect(x, y, W, H); let b = 0, k = r * 7 + i * 5; while (b < 0.92) { const t = 0.075 + (k * 37 % 5) * 0.014, z = 0.56 + (k * 53 % 7) * 0.05; if (k % 9 !== 4) { c.fillStyle = COLS[k % 10]; c.fillRect(x + W * b, y + H * (1 - z), W * t * 0.88, H * z); } b += t; k++; } }
  c.fillStyle = lg(c, x0, 0, x1, 0, [[0, 'rgba(40,20,5,0.45)'], [0.15, 'rgba(40,20,5,0)'], [0.85, 'rgba(40,20,5,0)'], [1, 'rgba(40,20,5,0.45)']]); c.fillRect(x0, y0, w, h);
}
// 상점 하나: 간판 + 아치·차양 + 은은한 조명 (안쪽 진열은 부르는 쪽이 그린다). 간판 모양은 세 가지가 돌아간다
export function shopFront(c, U, head, name, col, k, cold) {
  const { x0, x1, y0, y1 } = U, w = x1 - x0, p = w * 0.035, st = k % 3; c.save(); c.shadowColor = 'rgba(60,40,20,0.35)'; c.shadowBlur = 8; box(c, x0 - p, y0 - head, w + p * 2, y1 - y0 + head + p * 0.4, [st === 1 ? head * 0.7 : 3, st === 1 ? head * 0.7 : 3, 0, 0], st === 0 ? '#fffdf8' : st === 1 ? tint(col, 0.12) : '#3a2c22'); c.restore();
  c.fillStyle = cold ? lg(c, 0, y0, 0, y1, [[0, '#f4fcff'], [1, '#bcdcef']]) : lg(c, 0, y0, 0, y1, [[0, '#fffaf0'], [0.5, tint(col, 0.86)], [1, tint(col, 0.74)]]); c.fillRect(x0, y0, w, y1 - y0);
  for (let i = 0; i < 4; i++) { const x = x0 + w * (i + 0.5) / 4; poly(c, 'rgba(255,240,190,0.5)', [x - w * 0.012, y0], [x + w * 0.012, y0], [x + w * 0.09, y0 + (y1 - y0) * 0.5], [x - w * 0.09, y0 + (y1 - y0) * 0.5]); box(c, x - w * 0.014, y0, w * 0.028, w * 0.014, 1, '#fffbe6'); }
  const cy = y0 - head * 0.5; if (st === 0) { box(c, x0 + w * 0.02, y0 - head * 0.9, w * 0.96, head * 0.78, head * 0.12, col); fit(c, name, (x0 + x1) / 2, cy, w * 0.85, head * 0.52, '#fff'); }
  else if (st === 1) fit(c, name, (x0 + x1) / 2, cy, w * 0.8, head * 0.58, '#fff');
  else { fit(c, name, (x0 + x1) / 2, cy - head * 0.03, w * 0.85, head * 0.54, '#ffe3a0'); line(c, GOLD, 1.5, [x0 + w * 0.1, y0 - head * 0.12], [x1 - w * 0.1, y0 - head * 0.12]); }
}
export const awning = (c, U, col, d) => { const w = U.x1 - U.x0, n = Math.max(6, Math.round(w / d)), s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fffdf6' : col; c.beginPath(); c.moveTo(U.x0 + s * i, U.y0); c.lineTo(U.x0 + s * (i + 1), U.y0); c.lineTo(U.x0 + s * (i + 1), U.y0 + d * 0.5); c.arc(U.x0 + s * (i + 0.5), U.y0 + d * 0.5, s / 2, 0, Math.PI); c.fill(); } };
export const pillar = (c, x, w, y0, y1) => { c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#d8cbb8'], [0.35, '#ffffff'], [1, '#c4b49c']]); c.fillRect(x, y0, w, y1 - y0); [y0, y1 - w * 0.5].forEach(y => { c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#b08537'], [0.4, '#f6dd9f'], [1, '#a87d33']]); c.fillRect(x - w * 0.15, y, w * 1.3, w * 0.5); }); };
export const plant = (c, x, y, s) => { c.fillStyle = 'rgba(40,30,20,0.2)'; c.beginPath(); c.ellipse(x, y, s * 0.34, s * 0.06, 0, 0, TAU); c.fill(); [[-0.2, -0.62, 0.22], [0.2, -0.6, 0.23], [0, -0.86, 0.27], [-0.09, -0.6, 0.2]].forEach(([a, b, r], i) => { c.fillStyle = ['#3f8f55', '#4da366', '#5cb576', '#3a8450'][i]; c.beginPath(); c.arc(x + a * s, y + b * s, r * s, 0, TAU); c.fill(); }); c.fillStyle = '#7a5430'; c.fillRect(x - s * 0.03, y - s * 0.5, s * 0.06, s * 0.2); poly(c, lg(c, x - s * 0.2, 0, x + s * 0.2, 0, [[0, '#e6dccb'], [0.4, '#fff'], [1, '#cbbda6']]), [x - s * 0.22, y - s * 0.34], [x + s * 0.22, y - s * 0.34], [x + s * 0.16, y], [x - s * 0.16, y]); c.fillStyle = GOLD; c.fillRect(x - s * 0.22, y - s * 0.34, s * 0.44, s * 0.05); };
// 2층 바닥
export const slab = (c, x0, x1, y0, y1) => { c.fillStyle = lg(c, 0, y0, 0, y1, [[0, '#fffdf8'], [0.35, '#f1e5d1'], [1, '#c9b28a']]); c.fillRect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = GOLD; c.fillRect(x0, y1 - (y1 - y0) * 0.16, x1 - x0, (y1 - y0) * 0.16); glow(c, '#ffe9a8', 8, () => { c.fillStyle = '#fff6d6'; for (let x = x0 + 20; x < x1; x += (y1 - y0) * 3.4) c.fillRect(x, y1 - 1, (y1 - y0) * 0.9, 2.5); }); };
// 에스컬레이터 한 대: (xb, yb) 아래 → (xt, yt) 위, d 굵기. t = 움직이는 디딤판
export function escalator(c, xb, yb, xt, yt, d, t, up, dark = NIGHT) {
  const q = Math.sign(xt - xb), f = d * 0.9; c.lineCap = 'butt'; c.lineJoin = 'round'; const P = [[xb - q * f, yb], [xb, yb], [xt, yt], [xt + q * f, yt]];
  if (t == null) { c.save(); c.shadowColor = 'rgba(20,10,40,0.4)'; c.shadowBlur = 10; c.shadowOffsetY = 5; line(c, dark, d, ...P.map(([x, y]) => [x, y + d * 0.45])); c.restore(); line(c, '#cfd6de', d * 0.2, ...P); return; }
  c.setLineDash([d * 0.2, d * 0.16]); c.lineDashOffset = (up ? -1 : 1) * t * d * 0.9; line(c, '#59636f', d * 0.16, ...P); c.setLineDash([]); c.lineDashOffset = 0;
  const G = P.map(([x, y]) => [x, y - d * 0.42]); line(c, 'rgba(190,226,245,0.38)', d * 0.8, ...G); line(c, '#1d2027', d * 0.13, ...P.map(([x, y]) => [x, y - d * 0.86])); line(c, GOLD, d * 0.05, ...P.map(([x, y]) => [x, y + d * 0.1]));
}
export const railing = (c, x0, x1, y, h, step) => { c.fillStyle = 'rgba(178,220,242,0.34)'; c.fillRect(x0, y - h, x1 - x0, h); c.fillStyle = 'rgba(255,255,255,0.55)'; for (let x = x0 + step * 0.2; x < x1; x += step) c.fillRect(x, y - h, 1.5, h); c.fillStyle = lg(c, 0, y - h * 1.1, 0, y - h * 0.94, [[0, '#f6dd9f'], [1, '#a87d33']]); c.fillRect(x0, y - h * 1.1, x1 - x0, Math.max(2.5, h * 0.13)); };

// 매 프레임: 2층 손님 앞의 유리 난간과 에스컬레이터 (1층 손님보다 뒤)
export function drawMallFront(ctx, L, t) {
  const { H } = L, d = H * 0.036; railing(ctx, 0, L.W, L.f2Y + H * 0.004, H * 0.034, H * 0.13);
  const yb = L.backY - d * 0.5; escalator(ctx, L.esc.dn[0], yb, L.esc.dn[1], L.f2Y, d, t, false); escalator(ctx, L.esc.up[0], yb, L.esc.up[1], L.f2Y, d, t, true);
}
// 매장 뼈대 (물건 칸·과일 매대·문은 martArt.js)
export function paintMall(c, L) {
  const { W, H } = L, [x0, x1] = L.lib, p = H * 0.022;
  { const D = L.door, x = D.x0, w = D.x1 - D.x0, y = L.fasc * 1.3, h = L.slab[0] - y - H * 0.012; box(c, x, y, w, h, [w / 2, w / 2, 0, 0], GOLD); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#9fd6f5'], [1, '#fff4d6']]); c.beginPath(); c.roundRect(x + 4, y + 4, w - 8, h - 4, [w / 2, w / 2, 0, 0]); c.fill(); [0.25, 0.5, 0.75].forEach(k => line(c, GOLD, 2, [x + w * k, y + (k === 0.5 ? 4 : h * 0.1)], [x + w * k, y + h])); line(c, GOLD, 2, [x + 4, y + h * 0.5], [x + w - 4, y + h * 0.5]); }   // 입구 위 아치 창
  library(c, x0, x1, L.fasc * 1.08, L.wallBot); slab(c, 0, W, ...L.slab);
  [x0 - p, x1].forEach(x => pillar(c, x, p, L.fasc * 1.08, L.wallBot));
  [0.28, 0.5, 0.72].forEach((k, i) => { const x = x0 + (x1 - x0) * k, y = L.fasc * 1.35 + (i % 2) * H * 0.04; line(c, '#a87d33', 1.5, [x, 0], [x, y]); glow(c, '#ffe29a', 18, () => { c.fillStyle = '#fff3cc'; c.beginPath(); c.arc(x, y, H * 0.02, 0, TAU); c.fill(); }); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, H * 0.03, H * 0.009, 0.4, 0, TAU); c.stroke(); });
  { const w = (x1 - x0) * 0.42, h = H * 0.042, y = L.slab[0] - H * 0.085; box(c, (x0 + x1 - w) / 2, y, w, h, h / 2, NIGHT); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.stroke(); fit(c, '별빛 책마루', (x0 + x1) / 2, y + h * 0.54, w * 0.8, h * 0.62, '#ffe9b0'); }
  const d = H * 0.036, yb = L.backY - d * 0.5; escalator(c, L.esc.dn[0], yb, L.esc.dn[1], L.f2Y, d, null); escalator(c, L.esc.up[0], yb, L.esc.up[1], L.f2Y, d, null);
}
// 셀프계산대 왼쪽 빈 자리: 분수 광장
export function plaza(c, L) {
  const { W, H } = L, x1 = L.kx[L.kx.length - 1] * W - L.kw * 0.7, w = x1 - W * 0.01; if (w < H * 0.24) return; const y = H * 0.955, n = Math.max(1, Math.floor(w / (H * 0.75))), r = Math.min(H * 0.13, w / n * 0.2);
  for (let i = 0; i < n; i++) { const x = W * 0.01 + w * (i + 0.5) / n, e = (rx, ry, dy, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y + dy, rx, ry, 0, 0, TAU); c.fill(); };
    e(r * 1.12, r * 0.34, r * 0.1, 'rgba(60,45,30,0.2)'); c.fillStyle = lg(c, x - r, 0, x + r, 0, [[0, '#d8cbb8'], [0.4, '#ffffff'], [1, '#c4b49c']]); c.beginPath(); c.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI); c.lineTo(x - r, y - r * 0.24); c.lineTo(x + r, y - r * 0.24); c.fill(); e(r, r * 0.3, -r * 0.24, '#f6efe2'); e(r * 0.9, r * 0.25, -r * 0.23, '#8fd3ee'); e(r * 0.55, r * 0.14, -r * 0.25, 'rgba(255,255,255,0.45)');
    box(c, x - r * 0.07, y - r * 0.85, r * 0.14, r * 0.62, 2, '#efe4d2'); e(r * 0.36, r * 0.1, -r * 0.85, '#f6efe2'); e(r * 0.3, r * 0.07, -r * 0.86, '#a9def3'); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = Math.max(1.5, r * 0.035); c.lineCap = 'round'; [-0.8, -0.5, -0.22, 0.22, 0.5, 0.8].forEach(k => { c.beginPath(); c.moveTo(x, y - r * 1.25); c.quadraticCurveTo(x + k * r * 0.6, y - r * (1.45 - Math.abs(k) * 0.2), x + k * r, y - r * 0.26); c.stroke(); });
    [-1, 1].forEach(q => { const X = x + q * r * 1.75; if (Math.abs(q * r * 2.3) < w / n / 2) { box(c, X - r * 0.42, y - r * 0.3, r * 0.84, r * 0.12, 3, '#b9824a'); box(c, X - r * 0.42, y - r * 0.55, r * 0.84, r * 0.1, 3, '#c9945a'); [-0.32, 0.28].forEach(k => box(c, X + k * r, y - r * 0.5, r * 0.05, r * 0.52, 1, '#4b3f63')); } if (r * 3 < w / n / 2) plant(c, x + q * r * 2.7, y, r * 1.1); });
  }
}
// 어스필드 식품 매대: 둥근 대리석 받침
export function marblePod(c, x0, x1, y0, y1, y2, col) {
  const s = (y1 - y0) * 0.16, r = (y2 - y1) * 0.55; c.fillStyle = lg(c, 0, y1, 0, y2, [[0, '#ffffff'], [1, '#dccfbb']]); c.beginPath(); c.roundRect(x0 - s, y1 - s, x1 - x0 + s * 2, y2 - y1 + s, [2, 2, r, r]); c.fill(); c.strokeStyle = 'rgba(160,140,110,0.35)'; c.lineWidth = 1; for (let x = x0 + 20; x < x1; x += (y2 - y1) * 2.2) { c.beginPath(); c.moveTo(x, y1); c.quadraticCurveTo(x + (y2 - y1) * 0.7, y1 + (y2 - y1) * 0.4, x + (y2 - y1) * 0.4, y2 - 2); c.stroke(); }
  poly(c, lg(c, x0, 0, x1, 0, [[0, '#b08537'], [0.5, '#f3d994'], [1, '#b08537']]), [x0 + s * 1.5, y0 - s], [x1 - s * 1.5, y0 - s], [x1 + s, y1 + s * 0.6], [x0 - s, y1 + s * 0.6]); poly(c, tint(col, 0.08), [x0 + s * 2, y0 - s * 0.4], [x1 - s * 2, y0 - s * 0.4], [x1 - s * 0.3, y1], [x0 + s * 0.3, y1]); poly(c, 'rgba(25,20,45,0.62)', [x0 + s * 2, y0 - s * 0.4], [x1 - s * 2, y0 - s * 0.4], [x1 - s * 0.3, y1], [x0 + s * 0.3, y1]);
}

// ═══════════════ 전국 지점 (작은 화면 한 칸) ═══════════════
// 안 움직이는 것. row(x0, w, y, h, n, g, back, lip) = 물건 한 줄
export function paintBranchBig(c, W, H, lv, pick, drawGood) {
  const goods = (g, x0, w, y, r, n) => { for (let k = 0; k < n; k++) drawGood(c, g[k % g.length], x0 + w * (k + 0.5) / n, y - r * 0.95, r); };
  if (lv === 3) {
    const y0 = H * 0.375, fy = H * 0.73, blk = (x0, x1, name, col, n, gs) => {
      box(c, x0 - 3, y0 - H * 0.055, x1 - x0 + 6, fy - y0 + H * 0.055, 2, '#c3ccd6'); const w = (x1 - x0) / 2; gs.forEach(([nm, cl, g], i) => { const x = x0 + w * i; box(c, x + 1, y0, w - 2, fy - y0 - 2, 0, '#fff'); box(c, x + 1, y0 - H * 0.05, w - 2, H * 0.05, 0, cl); fit(c, nm, x + w / 2, y0 - H * 0.023, w * 0.9, H * 0.036, '#fff'); [0, 1, 2].forEach(r => { const y = y0 + (fy - y0) * (r + 0.84) / 3; goods(g.slice(r).concat(g), x, w, y, Math.min(H * 0.044, w * 0.15), 3); box(c, x + 1, y, w - 2, H * 0.016, 0, cl); }); }); zoneSign(c, (x0 + x1) / 2, H * 0.225, (x1 - x0) * 0.82, H * 0.072, n, name, col, H * 0.1); };
    aisle(c, W * 0.4, W * 0.6, y0 - H * 0.055, fy, 2);
    blk(W * 0.02, W * 0.395, '맛있는 먹거리', '#e0702b', 1, [['간식', '#cf4436', ['cookie', 'ramen', 'honey']], ['우리 동네 인기', '#2c8a4b', [pick(1), 'apple', 'milk']]]); blk(W * 0.605, W * 0.98, '장난감·가전', '#8b3fa8', 2, [['장난감', '#d24a86', ['bear', 'soccer', 'toycar']], ['가전', '#3d5a80', ['fan', 'toaster', 'ricecooker']]]);
  } else {
    const shop = (x0, x1, y0, y1, nm, col, k, g) => { const U = { x0, x1, y0, y1 }; shopFront(c, U, H * 0.062, nm, col, k); goods(g, x0, x1 - x0, y1 - H * 0.012, H * 0.044, 3); box(c, x0, y1 - H * 0.012, x1 - x0, H * 0.014, 0, '#d9b277'); if (k === 0) awning(c, U, col, H * 0.026); };
    library(c, W * 0.335, W * 0.665, H * 0.2, H * 0.72); slab(c, 0, W, H * 0.455, H * 0.49); [0.322, 0.665].forEach(x => pillar(c, W * x, W * 0.013, H * 0.2, H * 0.72));
    [['장난감', '#d24a86', 1, ['bear', 'toycar', 'soccer']], ['옷·신발', '#6250b3', 0, ['dressk', 'tshirt', 'sneakers']]].forEach(([n, l, k, g], i) => shop(W * (0.015 + i * 0.155), W * (0.155 + i * 0.155), H * 0.28, H * 0.435, n, l, k, g)); [['화장품', '#c2527f', 2, ['lipstick', 'perfume', 'lotion']], ['가전', '#3d5a80', 1, ['fan', 'toaster', 'blender']]].forEach(([n, l, k, g], i) => shop(W * (0.69 + i * 0.155), W * (0.83 + i * 0.155), H * 0.28, H * 0.435, n, l, k, g));
    [['빵집', '#b9772e', 0, ['castella', 'loaf', 'muffin']], ['꽃집', '#2c8a4b', 2, ['bouquet']]].forEach(([n, l, k, g], i) => shop(W * (0.015 + i * 0.155), W * (0.155 + i * 0.155), H * 0.57, H * 0.71, n, l, k, g)); [['맛집', '#cf4436', 1, [pick(1), 'cookie', 'ramen']], ['책·문구', '#4a63b8', 0, ['picturebook', 'pencil', 'paints']]].forEach(([n, l, k, g], i) => shop(W * (0.69 + i * 0.155), W * (0.83 + i * 0.155), H * 0.57, H * 0.71, n, l, k, g));
    const d = H * 0.04; escalator(c, W * 0.6, H * 0.76, W * 0.4, H * 0.46, d, null); escalator(c, W * 0.4, H * 0.76, W * 0.6, H * 0.46, d, null); [0.335, 0.668].forEach(x => plant(c, W * x, H * 0.76, H * 0.15));
  }
}
// ── 백화점: 5 = 층층이 뚫린 가운데와 엇갈린 에스컬레이터, 6 = 돔 아래 큰 계단이 있는 궁전 ──
const MARBLE = [[0, '#d9cfc2'], [0.35, '#ffffff'], [1, '#c9bdad']];
const archShop = (c, x, w, y0, y1, col, drawGood, g, name, H, dark) => {   // 아치 진열창 (물건은 아래쪽, 이름은 아치 안 위쪽)
  c.save(); c.shadowColor = 'rgba(50,20,20,0.3)'; c.shadowBlur = 5; c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#b08537'], [0.5, '#f6dd9f'], [1, '#a87d33']]); c.beginPath(); c.roundRect(x, y0, w, y1 - y0, [w * 0.3, w * 0.3, 0, 0]); c.fill(); c.restore(); const p = w * 0.035; c.fillStyle = lg(c, 0, y0, 0, y1, [[0, '#fff3cf'], [0.6, '#fffaf0'], [1, '#f0dfc6']]); c.beginPath(); c.roundRect(x + p, y0 + p, w - p * 2, y1 - y0 - p, [w * 0.27, w * 0.27, 0, 0]); c.fill();
  box(c, x + w * 0.16, y0 + (y1 - y0) * 0.13, w * 0.68, H * 0.05, H * 0.012, dark); fit(c, name, x + w / 2, y0 + (y1 - y0) * 0.13 + H * 0.027, w * 0.6, H * 0.034, '#ffe9b0'); const r = Math.min(H * 0.042, w * 0.13); g.forEach((id, k) => { const X = x + w * (k + 0.5) / g.length; box(c, X - r * 0.95, y1 - H * 0.03, r * 1.9, H * 0.03, 1, col); drawGood(c, id, X, y1 - H * 0.03 - r * 0.96, r); }); c.fillStyle = 'rgba(200,232,250,0.2)'; c.fillRect(x + p, y0 + (y1 - y0) * 0.45, w - p * 2, (y1 - y0) * 0.55);
};
const bayShop = (c, x, w, y0, y1, T, drawGood, g, name, H) => {
  const sh = H * 0.052, a = y0 + sh + H * 0.008, h = y1 - a, r = Math.min(h * 0.33, w / g.length * 0.4); box(c, x, a, w, h, [h * 0.35, h * 0.35, 0, 0], GOLD); c.fillStyle = lg(c, 0, a, 0, y1, [[0, '#fff3cf'], [0.5, '#fffdf8'], [1, '#f3e2c8']]); c.beginPath(); c.roundRect(x + 2.5, a + 2.5, w - 5, h - 2.5, [h * 0.32, h * 0.32, 0, 0]); c.fill();
  g.forEach((id, k) => { const X = x + w * (k + 0.5) / g.length; box(c, X - r, y1 - h * 0.17, r * 2, h * 0.17, 1.5, T.brand); drawGood(c, id, X, y1 - h * 0.17 - r * 0.96, r); }); c.fillStyle = lg(c, 0, y0, 0, y0 + sh, [[0, '#8c2a47'], [1, T.dark]]); c.fillRect(x - w * 0.05, y0 + H * 0.003, w * 1.1, sh); c.fillStyle = GOLD; c.fillRect(x - w * 0.05, y0 + sh, w * 1.1, 1.5); fit(c, name, x + w / 2, y0 + sh * 0.56, w, H * 0.04, '#ffe9b0');
};
const F5 = [0.37, 0.552];   // YN백화점 3층·2층 바닥
export function paintDept(c, W, H, lv, T, drawGood) {
  const top = H * 0.19, fy = H * 0.72;
  if (lv === 5) {
    const F = [H * F5[0], H * F5[1], fy + H * 0.015], names = [[['시계·보석', ['watch', 'mirror']], ['가방', ['handbag', 'backpack']]], [['여성 옷', ['dressk', 'cap']], ['구두·운동화', ['sneakers', 'socks']]], [['화장품', ['lipstick', 'perfume', 'lotion']], ['꽃·선물', ['bouquet', 'fruitbasket', 'wholecake']]]];
    c.fillStyle = lg(c, W * 0.34, 0, W * 0.66, 0, [[0, '#e9d9c4'], [0.5, '#fffaf0'], [1, '#e9d9c4']]); c.fillRect(W * 0.34, top, W * 0.32, fy - top); for (let i = 0; i < 5; i++) { const x = W * (0.375 + i * 0.0535); c.fillStyle = lg(c, 0, top, 0, fy, [[0, '#bfe4f8'], [1, '#fdf3dc']]); c.beginPath(); c.roundRect(x, top + H * 0.03, W * 0.036, fy - top - H * 0.09, [W * 0.018, W * 0.018, 0, 0]); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.stroke(); }   // 높은 아치 창
    F.forEach((y, f) => { const y0 = f ? F[f - 1] + H * 0.026 : top; names[f].forEach(([n, g], i) => { const x = W * (i ? 0.675 : 0.015); box(c, x, y0, W * 0.31, y - y0, 0, '#f6ead9'); bayShop(c, x + W * 0.03, W * 0.25, y0, y, T, drawGood, g, n, H); }); if (f < 2) { [[0, 0.345], [0.655, 1]].forEach(([a, b]) => { slab(c, W * a, W * b, y, y + H * 0.026); }); } });
    [0.33, 0.655].forEach(x => pillar(c, W * x, W * 0.018, top, fy)); [0, 0.985].forEach(x => pillar(c, W * x, W * 0.015, top, fy));
    const d = H * 0.036; escalator(c, W * 0.36, F[1], W * 0.64, F[0], d, null, true, T.dark); escalator(c, W * 0.64, fy + H * 0.03, W * 0.36, F[1], d, null, true, T.dark);
    { const x = W / 2, y = top + H * 0.005; line(c, GOLD, 2, [x, y], [x, y + H * 0.04]); glow(c, '#ffe9a0', 10, () => { for (let i = -3; i <= 3; i++) { c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x + i * W * 0.022, y + H * (0.05 - Math.abs(i) * 0.005), H * 0.011, 0, TAU); c.fill(); } }); }
    return;
  }
  // 돔 천장
  c.fillStyle = lg(c, 0, top, 0, fy, [[0, '#f3efe2'], [1, '#e4ddca']]); c.fillRect(0, top, W, fy - top); const dx = W / 2, dy = H * 0.435, rx = W * 0.23, ry = H * 0.235;
  c.save(); c.beginPath(); c.ellipse(dx, dy, rx, ry, 0, Math.PI, TAU); c.closePath(); c.clip(); c.fillStyle = lg(c, 0, dy - ry, 0, dy, [[0, '#1f6f66'], [0.6, '#7cc8bd'], [1, '#fff1c4']]); c.fillRect(dx - rx, dy - ry, rx * 2, ry); for (let i = 0; i < 12; i++) { const a = Math.PI + (i + 0.5) / 12 * Math.PI; c.fillStyle = i % 2 ? 'rgba(240,205,122,0.55)' : 'rgba(178,60,80,0.35)'; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(a - 0.13) * rx * 1.2, dy + Math.sin(a - 0.13) * ry * 1.2); c.lineTo(dx + Math.cos(a + 0.13) * rx * 1.2, dy + Math.sin(a + 0.13) * ry * 1.2); c.fill(); } [0.35, 0.68].forEach(k => { c.strokeStyle = '#f6dd9f'; c.lineWidth = 2; c.beginPath(); c.ellipse(dx, dy, rx * k, ry * k, 0, Math.PI, TAU); c.stroke(); }); for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; line(c, '#f6dd9f', 1.6, [dx, dy], [dx + Math.cos(a) * rx, dy + Math.sin(a) * ry]); } c.restore();
  c.strokeStyle = GOLD; c.lineWidth = H * 0.018; c.beginPath(); c.ellipse(dx, dy, rx, ry, 0, Math.PI, TAU); c.stroke();
  // 2층 회랑과 아치 상점 (양옆 위·아래)
  const g2 = H * 0.455; [['보석', ['watch', 'mirror'], 0.015], ['향수', ['perfume', 'lipstick'], 0.745]].forEach(([n, g, x]) => archShop(c, W * x, W * 0.24, top + H * 0.02, g2, T.brand, drawGood, g, n, H, T.dark)); slab(c, 0, W, g2, g2 + H * 0.03);
  box(c, W * 0.36, g2 + H * 0.03, W * 0.28, fy - g2, 0, lg(c, 0, g2, 0, fy, [[0, '#cfc4ab'], [1, '#efe6d2']])); [['명품 가방', ['handbag', 'handbag'], 0.015], ['드레스', ['dressk', 'dressk'], 0.745]].forEach(([n, g, x]) => archShop(c, W * x, W * 0.24, g2 + H * 0.045, fy, T.brand, drawGood, g, n, H, T.dark));
  // 양쪽으로 갈라지는 큰 계단: 위 두 갈래 → 가운데 층계참 → 아래로 넓게
  const ly = H * 0.585, n = 6; [-1, 1].forEach(q => { for (let i = 0; i < n; i++) { const a = i / n, y = g2 + H * 0.012 + (ly - g2 - H * 0.012) * a, x = dx + q * W * (0.215 - 0.125 * a), w = W * 0.075; c.fillStyle = i % 2 ? '#f3eee0' : '#ffffff'; c.fillRect(x - w / 2, y, w, (ly - g2) / n + 1); c.fillStyle = '#b3203a'; c.fillRect(x - w * 0.27, y, w * 0.54, (ly - g2) / n + 1); c.fillStyle = 'rgba(60,20,20,0.22)'; c.fillRect(x - w / 2, y + (ly - g2) / n - 1, w, 1.6); } [0, 1].forEach(k => { const o = (k ? 0.045 : -0.045); line(c, GOLD, 3, [dx + q * W * (0.215 + o), g2 - H * 0.035], [dx + q * W * (0.09 + o), ly - H * 0.045]); for (let i = 0; i < 6; i++) { const a = i / 5, X = dx + q * W * (0.215 + o - 0.125 * a), Y = g2 - H * 0.035 + (ly - g2 - H * 0.01) * a; line(c, GOLD, 1.3, [X, Y], [X, Y + H * 0.05]); } }); });
  box(c, dx - W * 0.13, ly, W * 0.26, H * 0.025, 2, '#fffdf6'); box(c, dx - W * 0.07, ly, W * 0.14, H * 0.025, 0, '#b3203a');
  for (let i = 0; i < 6; i++) { const a = i / 6, y = ly + H * 0.025 + (H * 0.76 - ly - H * 0.025) * a, w = W * (0.2 + a * 0.12), h = (H * 0.76 - ly - H * 0.025) / 6 + 1; c.fillStyle = i % 2 ? '#f0eadb' : '#ffffff'; c.fillRect(dx - w / 2, y, w, h); c.fillStyle = '#c92a45'; c.fillRect(dx - w * 0.29, y, w * 0.58, h); c.fillStyle = 'rgba(60,20,20,0.2)'; c.fillRect(dx - w / 2, y + h - 2, w, 1.6); }
  poly(c, lg(c, 0, H * 0.76, 0, H, [[0, '#c92a45'], [1, '#a01c33']]), [dx - W * 0.093, H * 0.76], [dx + W * 0.093, H * 0.76], [dx + W * 0.17, H], [dx - W * 0.17, H]); [-1, 1].forEach(q => line(c, GOLD, 2.5, [dx + q * W * 0.083, H * 0.76], [dx + q * W * 0.152, H]));
  [0.262, 0.72].forEach(x => pillar(c, W * x, W * 0.02, top, fy)); [0, 0.985].forEach(x => pillar(c, W * x, W * 0.015, top, fy));
  // 샹들리에
  const cy = H * 0.31; line(c, GOLD, 2.5, [dx, top], [dx, cy]); [0.1, 0.062].forEach((q, j) => { const y = cy + j * H * 0.034; c.strokeStyle = GOLD; c.lineWidth = 2.5; c.beginPath(); c.ellipse(dx, y, W * q, H * 0.017, 0, 0, TAU); c.stroke(); const k = 8 - j * 2; for (let i = 0; i <= k; i++) { const x = dx + W * q * (i / k * 2 - 1); glow(c, '#ffe9a0', 9, () => { c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(x, y - H * 0.008, H * 0.01, 0, TAU); c.fill(); }); c.fillStyle = '#e4f6ff'; c.beginPath(); c.ellipse(x, y + H * 0.024, H * 0.006, H * 0.013, 0, 0, TAU); c.fill(); } });
}
// 매 프레임: walker(번호, 바닥 y, 키, 한 바퀴 초, [x0, x1]) 로 위층 손님을 그리고 그 앞에 난간·에스컬레이터
export function branchFront(c, W, H, lv, t, walker, T) {
  if (lv === 4) { [[4, 12], [7, 15]].forEach(([i, s]) => walker(i, H * 0.462, H * 0.15, s)); railing(c, 0, W, H * 0.465, H * 0.06, W * 0.07); const d = H * 0.04; escalator(c, W * 0.6, H * 0.76, W * 0.4, H * 0.46, d, t, false); escalator(c, W * 0.4, H * 0.76, W * 0.6, H * 0.46, d, t, true); }
  if (lv === 5) { const F = [H * F5[0], H * F5[1]]; F.forEach((y, f) => [[0, 0.34], [0.66, 1]].forEach(([a, b], k) => { c.save(); c.beginPath(); c.rect(W * a, 0, W * (b - a), H); c.clip(); if ((f + k) % 2 === 0) walker(4 + f * 2 + k, y + H * 0.004, H * 0.1, 11 + f * 3 + k * 2, a, b); c.restore(); railing(c, W * a, W * b, y + H * 0.006, H * 0.03, W * 0.06); })); const d = H * 0.036; escalator(c, W * 0.36, F[1], W * 0.64, F[0], d, t, true, T.dark); escalator(c, W * 0.64, H * 0.75, W * 0.36, F[1], d, t, true, T.dark); }
  if (lv === 6) [[0, 0.26], [0.74, 1]].forEach(([a, b], k) => { c.save(); c.beginPath(); c.rect(W * a, 0, W * (b - a), H); c.clip(); walker(4 + k, H * 0.462, H * 0.12, 10 + k * 3, a, b); c.restore(); railing(c, W * a, W * b, H * 0.465, H * 0.055, W * 0.05); });
}
