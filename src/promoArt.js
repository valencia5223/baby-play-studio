// 🍳 판촉 행사 그림: 시식 조리대(가스버너·프라이팬에서 바로 구워 준다)와 행사 장식(상자 더미·산지 직송·선물·행운 돌림판)
import { LOOK } from './martLook.js';
const TAU = Math.PI * 2, JUA = "'Paperlogy', 'Gowun Dodum', sans-serif", COL = ['#ff6b81', '#ffd43b', '#4dabf7', '#69db7c', '#b197fc', '#ff922b'];
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const el = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const word = (c, s, x, y, w, size, col) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${size}px ${JUA}`; const m = c.measureText(s).width; if (m > w) c.font = `${size * w / m}px ${JUA}`; c.fillStyle = col; c.fillText(s, x, y); };

// 구워 주는 음식 (r = 반지름쯤)
const FOOD = {
  dumpling: (c, r) => { c.fillStyle = '#f0c987'; c.beginPath(); c.moveTo(-r, r * 0.35); c.quadraticCurveTo(0, -r * 1.3, r, r * 0.35); c.quadraticCurveTo(0, r * 0.75, -r, r * 0.35); c.fill(); c.strokeStyle = '#c98f45'; c.lineWidth = r * 0.13; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.3, -r * (0.42 - Math.abs(i) * 0.12)); c.lineTo(i * r * 0.24, -r * 0.02); c.stroke(); } },
  sausage: (c, r) => { c.strokeStyle = '#c4482f'; c.lineCap = 'round'; c.lineWidth = r * 0.75; c.beginPath(); c.moveTo(-r * 0.62, 0); c.quadraticCurveTo(0, -r * 0.35, r * 0.62, 0); c.stroke(); c.strokeStyle = '#7e2413'; c.lineWidth = r * 0.12; [-0.45, 0, 0.45].forEach(k => { c.beginPath(); c.moveTo(r * (k - 0.12), -r * 0.36); c.lineTo(r * (k + 0.12), r * 0.08); c.stroke(); }); },
  meat: (c, r) => { box(c, -r * 0.9, -r * 0.42, r * 1.8, r * 0.95, r * 0.3, '#8a4526'); box(c, -r * 0.78, -r * 0.42, r * 1.56, r * 0.55, r * 0.22, '#b4673a'); c.strokeStyle = '#5b2a14'; c.lineWidth = r * 0.13; [-0.42, 0, 0.42].forEach(k => { c.beginPath(); c.moveTo(r * (k - 0.14), -r * 0.34); c.lineTo(r * (k + 0.12), r * 0.06); c.stroke(); }); }
};
const NAME = { dumpling: '군만두', sausage: '소시지', meat: '불고기' };
export const tasteFood = (lv, k) => [['dumpling', 'sausage'], ['meat', 'dumpling'], ['sausage', 'meat'], ['meat', 'sausage']][lv - 1][k];
export function drawTaste(c, food, x, y, r, pick = false) { c.save(); c.translate(x, y); if (pick) { c.strokeStyle = '#d9b27c'; c.lineWidth = r * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 0.5, -r * 1.7); c.stroke(); } FOOD[food](c, r); c.restore(); }

// 조리대. (x, y) = 앞면 가운데 바닥, S = 손님 키, pop = 펼쳐지는 정도 0~1, on = 굽는 중
const BOOTH_H = 0.74;
export function drawBooth(c, x, y, S, t, { lv, k, pop, on }) {
  const T = LOOK[lv], food = tasteFood(lv, k), w = S * 1.36, h = S * BOOTH_H, f = k ? -1 : 1; if (pop <= 0) return;
  c.save(); c.translate(x, y); c.scale(1, pop);
  el(c, 0, 0, w * 0.55, S * 0.05, 'rgba(30,30,40,0.22)');
  // 몸통: 줄무늬 천 + 음식 간판
  box(c, -w / 2, -h, w, h, S * 0.02, '#fffaf0'); const n = 9; for (let i = 0; i < n; i += 2) { c.fillStyle = T.brand; c.fillRect(-w / 2 + w * i / n, -h, w / n, h); }
  c.fillStyle = 'rgba(30,40,55,0.14)'; c.fillRect(-w / 2, -h * 0.86, w, h * 0.05); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? T.brand : '#fffaf0'; c.beginPath(); c.arc(-w / 2 + w * (i + 0.5) / n, -h * 0.88, w / n / 2, 0, Math.PI); c.fill(); }
  box(c, -w * 0.33, -h * 0.66, w * 0.66, h * 0.44, S * 0.04, '#fff'); c.strokeStyle = T.sun; c.lineWidth = S * 0.018; c.stroke(); drawTaste(c, food, -w * 0.2, -h * 0.43, S * 0.085); word(c, NAME[food], w * 0.09, -h * 0.54, w * 0.42, S * 0.12, '#1e2b4a'); word(c, '맛보세요', w * 0.09, -h * 0.34, w * 0.4, S * 0.09, '#d6336c');
  // 상판
  box(c, -w * 0.53, -h - S * 0.07, w * 1.06, S * 0.1, S * 0.02, '#dfe5eb'); box(c, -w * 0.53, -h + S * 0.012, w * 1.06, S * 0.022, S * 0.01, '#9aa7b5');
  const top = -h - S * 0.035, px = -f * w * 0.29, pw = S * 0.23;
  // 휴대용 가스버너 + 불꽃 + 프라이팬
  box(c, px - S * 0.25, top - S * 0.1, S * 0.5, S * 0.12, S * 0.02, '#3a4553'); box(c, px - S * 0.25, top - S * 0.03, S * 0.5, S * 0.05, S * 0.015, '#222b36'); el(c, px + f * S * 0.19, top - S * 0.005, S * 0.02, S * 0.02, '#ffb703');
  if (on) for (let i = -2; i <= 2; i++) { const fh = S * (0.035 + 0.012 * Math.sin(t * 17 + i * 2)); c.fillStyle = '#4dabf7'; c.beginPath(); c.moveTo(px + i * S * 0.06 - S * 0.02, top - S * 0.1); c.lineTo(px + i * S * 0.06, top - S * 0.1 - fh); c.lineTo(px + i * S * 0.06 + S * 0.02, top - S * 0.1); c.fill(); }
  const py = top - S * 0.16; c.strokeStyle = '#2a3038'; c.lineWidth = S * 0.04; c.lineCap = 'round'; c.beginPath(); c.moveTo(px - f * pw, py); c.lineTo(px - f * pw * 1.6, py - S * 0.05); c.stroke();
  c.fillStyle = '#2a3038'; c.beginPath(); c.ellipse(px, py, pw, S * 0.075, 0, 0, TAU); c.fill(); el(c, px, py - S * 0.012, pw * 0.88, S * 0.055, '#4b5665');
  [[-0.5, 0], [0.02, 0.012], [0.52, -0.004]].forEach(([dx, dy], i) => { const q = (t * 0.55 + i / 3) % 1, up = on && q < 0.2 ? Math.sin(q / 0.2 * Math.PI) : 0; c.save(); c.translate(px + dx * pw, py - S * (0.03 + dy) - up * S * 0.15); c.rotate(on && q < 0.2 ? q / 0.2 * TAU * f : 0); FOOD[food](c, S * 0.062); c.restore(); });
  // 김
  if (on) for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4) % 1; c.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(q * Math.PI)})`; c.lineWidth = S * 0.024; c.beginPath(); const sx = px + (i - 1.5) * S * 0.09, sy = py - S * (0.1 + q * 0.32); c.moveTo(sx, sy); c.quadraticCurveTo(sx + S * 0.05 * Math.sin(t * 2 + i), sy - S * 0.06, sx, sy - S * 0.12); c.stroke(); }
  // 이쑤시개를 꽂아 둔 접시
  const sx = f * w * 0.32; el(c, sx, top - S * 0.02, S * 0.19, S * 0.045, '#aeb9c5'); el(c, sx, top - S * 0.032, S * 0.18, S * 0.04, '#ffffff'); [-0.11, 0, 0.11].forEach(d => drawTaste(c, food, sx + d * S, top - S * 0.06, S * 0.046, true));
  c.restore();
}

// 행사 장식 하나 (매대 끝에 세운다). (x, y) = 바닥 가운데
export function drawPromoStand(c, id, x, y, S, t, i, drawGood) {
  c.save(); c.translate(x, y);
  if (id === 'box') { [[-0.17, 0], [0.17, 0], [0, 1]].forEach(([dx, up], q) => { const z = S * 0.32; box(c, dx * S - z / 2, -z * (up + 1), z, z * 0.98, S * 0.015, ['#c89a63', '#d8ae78', '#bf8c52'][q]); c.fillStyle = '#efd9b0'; c.fillRect(dx * S - z * 0.09, -z * (up + 1), z * 0.18, z * 0.98); }); box(c, -S * 0.2, -S * 0.42, S * 0.4, S * 0.2, S * 0.03, '#e03131'); word(c, '박스 할인', 0, -S * 0.315, S * 0.36, S * 0.13, '#fff'); }
  else if (id === 'harvest') { const g = ['strawberry', 'carrot', 'apple', 'corn'][i % 4]; [-0.18, -0.06, 0.06, 0.18].forEach((d, q) => drawGood(c, g, d * S, -S * (0.27 + (q % 2) * 0.05), S * 0.1, 0)); [-0.12, 0, 0.12].forEach(d => drawGood(c, g, d * S, -S * 0.4, S * 0.1, 0)); box(c, -S * 0.28, -S * 0.24, S * 0.56, S * 0.24, S * 0.015, '#b9803f'); c.fillStyle = 'rgba(70,40,10,0.35)'; [0.08, 0.16].forEach(k => c.fillRect(-S * 0.28, -S * k, S * 0.56, S * 0.012)); c.fillStyle = '#7a4a22'; c.fillRect(S * 0.25, -S * 0.86, S * 0.025, S * 0.86); const v = Math.sin(t * 3 + i) * S * 0.02; c.fillStyle = '#2f9e44'; c.beginPath(); c.moveTo(S * 0.26, -S * 0.86); c.lineTo(-S * 0.18, -S * 0.86 + v); c.lineTo(-S * 0.18, -S * 0.64 + v); c.lineTo(S * 0.26, -S * 0.64); c.fill(); word(c, '산지 직송', S * 0.03, -S * 0.745 + v / 2, S * 0.38, S * 0.12, '#fff'); }
  else if (id === 'gift' && i === 1) {   // 행운의 돌림판
    const r = S * 0.34, a = t * 1.6 + Math.sin(t * 0.7) * 2; c.strokeStyle = '#8a5a30'; c.lineWidth = S * 0.05; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -S * 0.62); c.lineTo(-S * 0.2, 0); c.moveTo(0, -S * 0.62); c.lineTo(S * 0.2, 0); c.stroke(); c.save(); c.translate(0, -S * 0.68); el(c, 0, 0, r * 1.1, r * 1.1, '#e7b84b'); c.rotate(a); for (let k = 0; k < 6; k++) { c.fillStyle = COL[k]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, k / 6 * TAU, (k + 1) / 6 * TAU); c.fill(); } el(c, 0, 0, r * 0.18, r * 0.18, '#fff'); c.restore(); c.fillStyle = '#e03131'; c.beginPath(); c.moveTo(-S * 0.05, -S * 1.1); c.lineTo(S * 0.05, -S * 1.1); c.lineTo(0, -S * 0.98); c.fill();
  } else if (id === 'gift') { [[-0.16, 0, 0.34], [0.17, 0, 0.28], [-0.02, 0.33, 0.25]].forEach(([dx, up, z], q) => { const s = z * S, X = dx * S, Y = -up * S; box(c, X - s / 2, Y - s, s, s, s * 0.06, COL[(q + i) % 6]); c.fillStyle = '#fff'; c.fillRect(X - s * 0.08, Y - s, s * 0.16, s); [-1, 1].forEach(k => el(c, X + k * s * 0.16, Y - s * 1.08, s * 0.17, s * 0.1, '#fff', k * -0.4)); }); }
  c.restore();
}

// 동물 친구 공연 무대. guest(c, S, t, i) 가 춤추는 친구를 그린다
export function drawStage(c, x, y, S, t, k, guest) {
  c.save(); c.translate(x, y); const w = S * 1.9, h = S * 1.35; el(c, 0, 0, w * 0.55, S * 0.06, 'rgba(30,30,40,0.22)');
  box(c, -w / 2, -h, w, h, S * 0.05, '#3a2a6b'); for (let i = 0; i < 3; i++) { const a = Math.sin(t * 1.4 + i * 2) * 0.35; c.fillStyle = 'rgba(255,236,150,0.22)'; c.beginPath(); c.moveTo((i - 1) * w * 0.3, -h * 0.95); c.lineTo((i - 1) * w * 0.3 + Math.sin(a - 0.16) * h, -S * 0.12); c.lineTo((i - 1) * w * 0.3 + Math.sin(a + 0.16) * h, -S * 0.12); c.fill(); }
  [-1, 1].forEach(d => { for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#c92a3f' : '#e8475c'; c.beginPath(); c.roundRect(d < 0 ? -w / 2 + i * S * 0.1 : w / 2 - (i + 1) * S * 0.1, -h, S * 0.1, h * 0.92, [0, 0, S * 0.05, S * 0.05]); c.fill(); } });
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#c92a3f' : '#e8475c'; c.beginPath(); c.arc(-w / 2 + w * (i + 0.5) / 8, -h, w / 16, 0, Math.PI); c.fill(); }
  [-0.42, 0.42].forEach((d, i) => { c.save(); c.translate(d * S + Math.sin(t * 2 + i) * S * 0.05, -S * 0.12 - Math.abs(Math.sin(t * 5 + i * 1.5)) * S * 0.1); c.rotate(Math.sin(t * 5 + i) * 0.12); guest(c, S * 0.72, t, k * 2 + i); c.restore(); });
  box(c, -w * 0.53, -S * 0.13, w * 1.06, S * 0.13, S * 0.02, '#e7b84b'); for (let i = 0; i < 9; i++) el(c, -w / 2 + w * (i + 0.5) / 9, -S * 0.065, S * 0.028, S * 0.028, (i + Math.floor(t * 4)) % 2 ? '#fff' : '#fff3bf');
  for (let i = 0; i < 4; i++) { const q = (t * 0.4 + i / 4) % 1; c.globalAlpha = Math.sin(q * Math.PI); word(c, i % 2 ? '♪' : '♫', (i - 1.5) * S * 0.45 + Math.sin(t * 2 + i) * S * 0.06, -h * (0.55 + q * 0.6), S, S * 0.24, COL[i]); } c.restore();
}
