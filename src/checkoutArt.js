// 🧾 유나가 보는 계산대의 단계별 차이: 1 나무 계산대(벨트 없음, 바구니에서 바로 찍음) · 2 철제 벨트 · 3 빨간 벨트 + 유리 스캐너 · 4 대리석·금테 벨트 + 스캔 아치
// 벨트가 있으면 손님이 물건을 하나씩 올려놓고, 벨트가 스캐너 앞까지 옮겨 준다. 움직임은 ShopGame 의 g.belt
import { hazard } from './martLook.js';
const TAU = Math.PI * 2, GOLD = '#d9b25f';
const BELT = [null, null, { rail: ['#eef2f6', '#8e9aa7'], top: ['#23272d', '#3c434c'], line: '#ffd02e', v: 2.2 }, { rail: ['#f4636f', '#b3202f'], top: ['#1f242b', '#39414b'], line: '#ffffff', v: 3 }, { rail: ['#fff3cf', '#b98a35'], top: ['#33285f', '#4d3f8c'], line: '#f0d38c', v: 3.8 }];
export const beltSpeed = (L) => L.br * BELT[L.lv].v;
// 벨트 자리: bk 바구니 · a~b 벨트 · s 물건이 놓이는 곳 · stop 물건이 서는 곳 · gx 스캐너 · bag 봉투
export function beltGeo(L) {
  if (L.lv < 2) return null; const r = L.br, b = L.bx + r * 0.5, bk = L.counterX + r * 1.05;
  return { bk, a: L.counterX + r * 0.3, b, s: bk + r * 1.2, stop: b - r * 0.45, gx: b + r * 0.45, bag: b + r * 1.42, y: L.counterY + L.d * 0.62, r: r * 0.42, gap: r * 0.86 };
}
const lg = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

// 안 움직이는 부분 (paintCounter 가 부른다)
export function paintDesk(c, L) {
  const { counterX: x0, counterY: y0, d, lv } = L, G = beltGeo(L), r = L.br;
  if (!G) {   // 동네마트: 물건 올려놓는 체크무늬 천
    const w = r * 2.5, x = L.bx - w / 2; box(c, x, y0 + d * 0.12, w, d * 0.76, d * 0.08, '#fffaf0'); c.save(); c.beginPath(); c.roundRect(x, y0 + d * 0.12, w, d * 0.76, d * 0.08); c.clip(); c.fillStyle = 'rgba(39,137,90,0.32)'; const q = d * 0.19; for (let i = 0; i * q < w; i += 2) c.fillRect(x + i * q, y0, q, d); for (let i = 0; i < 5; i += 2) c.fillRect(x, y0 + d * 0.12 + i * q, w, q); c.restore(); return;
  }
  const T = BELT[lv]; if (lv === 4) { c.strokeStyle = 'rgba(150,140,170,0.35)'; c.lineWidth = 1.2; [0.2, 0.55, 0.8].forEach((k, i) => { c.beginPath(); c.moveTo(G.b + r * 0.9 + i * r * 0.5, y0 + 2); c.quadraticCurveTo(G.b + r * (1.3 + i * 0.6), y0 + d * k, G.b + r * (1.1 + i * 0.7), y0 + d); c.stroke(); }); }
  box(c, G.a - d * 0.12, y0 + d * 0.06, G.b - G.a + d * 0.24, d * 0.88, d * 0.12, lg(c, y0, y0 + d, ...T.rail)); if (lv === 2) hazard(c, G.a, y0 + d * 0.87, G.b - G.a, d * 0.1);
  // 스캐너 자리
  const w = r * 0.78; box(c, G.gx - w / 2 - 3, y0 + d * 0.1, w + 6, d * 0.8, d * 0.08, lv === 4 ? GOLD : '#7f8b98'); box(c, G.gx - w / 2, y0 + d * 0.16, w, d * 0.68, d * 0.06, lg(c, y0, y0 + d, '#10161d', '#33414f'));
  if (lv === 3) { c.fillStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.moveTo(G.gx - w * 0.1, y0 + d * 0.16); c.lineTo(G.gx + w * 0.2, y0 + d * 0.16); c.lineTo(G.gx - w * 0.15, y0 + d * 0.84); c.lineTo(G.gx - w * 0.42, y0 + d * 0.84); c.fill(); }
}
// 매 프레임: 벨트 무늬·스캐너 빛 (off = 벨트가 움직인 거리, flash = 삑 0~1)
export function drawBelt(c, L, off, t, flash) {
  const G = beltGeo(L), T = BELT[L.lv], { counterY: y0, d } = L, y = y0 + d * 0.17, h = d * 0.66, q = L.br * 0.55;
  c.save(); c.beginPath(); c.roundRect(G.a, y, G.b - G.a, h, d * 0.07); c.clip(); c.fillStyle = lg(c, y, y + h, ...T.top); c.fillRect(G.a, y, G.b - G.a, h);
  c.lineWidth = Math.max(1.5, L.br * 0.045); c.strokeStyle = T.line; c.globalAlpha = 0.5; c.lineJoin = 'round'; for (let x = G.a - q + off % q; x < G.b + q; x += q) { c.beginPath(); c.moveTo(x, y + h * 0.25); c.lineTo(x + h * 0.22, y + h * 0.5); c.lineTo(x, y + h * 0.75); c.stroke(); }   // 가는 쪽을 가리키는 꺾쇠
  c.globalAlpha = 1; [[G.a, 1], [G.b, -1]].forEach(([x, k]) => { const g = c.createLinearGradient(x, 0, x + k * d * 0.35, 0); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(Math.min(x, x + k * d * 0.35), y, d * 0.35, h); }); c.restore();
  const w = L.br * 0.66, col = L.lv === 4 ? '190,140,255' : '255,70,70'; c.save(); c.strokeStyle = `rgba(${col},${0.55 + 0.2 * Math.sin(t * 8) + 0.25 * flash})`; c.lineWidth = L.br * (0.035 + 0.05 * flash); c.beginPath(); c.moveTo(G.gx - w / 2, y + h / 2); c.lineTo(G.gx + w / 2, y + h / 2); if (L.lv > 2) { c.moveTo(G.gx, y + h * 0.1); c.lineTo(G.gx, y + h * 0.9); } c.stroke();
  if (flash > 0) { const g = c.createRadialGradient(G.gx, y, 0, G.gx, y, L.br); g.addColorStop(0, `rgba(${col},${0.6 * flash})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(G.gx, y, L.br, 0, TAU); c.fill(); } c.restore();
}
// 어스필드: 물건이 지나가는 금빛 스캔 아치. 물건보다 나중에 그린다
export function drawArch(c, L, t, flash) {
  if (L.lv !== 4) return; const G = beltGeo(L), r = L.br, w = r * 0.98, y1 = L.counterY + L.d * 0.94, h = r * 1.32, y = y1 - h; c.save();
  c.fillStyle = `rgba(178,140,255,${0.13 + 0.3 * flash})`; c.beginPath(); c.roundRect(G.gx - w / 2, y, w, h, [w * 0.45, w * 0.45, 0, 0]); c.fill();
  const g = c.createLinearGradient(G.gx - w / 2, 0, G.gx + w / 2, 0); g.addColorStop(0, '#a87d33'); g.addColorStop(0.45, '#fff0b8'); g.addColorStop(1, '#a87d33'); c.strokeStyle = g; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(G.gx - w / 2, y1); c.lineTo(G.gx - w / 2, y + w * 0.45); c.arc(G.gx, y + w * 0.45, w / 2, Math.PI, 0); c.lineTo(G.gx + w / 2, y1); c.stroke();
  c.fillStyle = flash > 0.05 ? '#5be39a' : '#b9a3ff'; for (let i = 0; i < 5; i++) { const a = Math.PI * (1.2 + i * 0.15); c.globalAlpha = flash > 0.05 ? 1 : 0.55 + 0.45 * Math.sin(t * 5 - i); c.beginPath(); c.arc(G.gx + Math.cos(a) * w / 2, y + w * 0.45 + Math.sin(a) * w / 2, r * 0.04, 0, TAU); c.fill(); } c.restore();
}
// 금전등록기 색 [몸통 위·아래, 윗면 위·아래, 앞줄, 서랍 위·아래]
export const REG = [null, ['#fbf7ef', '#d8cfbf', '#ffffff', '#ece5d8', '#27895a', '#ece6da', '#bfb5a2'], ['#cfd8e1', '#8b98a6', '#eef2f6', '#c3ccd6', '#ffd02e', '#dfe5eb', '#9aa6b3'], ['#ffffff', '#d5dbe2', '#ffffff', '#eceff3', '#d93a48', '#f3f5f7', '#c2cad3'], ['#54468f', '#2f2466', '#6f60b0', '#4d3f8c', '#e6c573', '#f3dda2', '#bb9040']];
