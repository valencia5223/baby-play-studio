// 👩‍🍳 유나마트의 사람들(계산대의 유나 · 시식을 돕는 엄마·아빠): 실제 사람 3D 모델(Microsoft Rocketbox, MIT)에 자세를 잡아 미리 찍어 둔 그림(public/mart/*.webp)
//  - 한 장에 20칸(5×4): 0~7 걷기 · 8~13 쟁반 들고 서기(13 = 눈 감음) · 14~19 오른손으로 건네기. 1칸 = 가로 1.5m × 세로 1.96m, 오른쪽을 본다
//  - AT[사람][칸] = [쟁반 x, y, 건네는 손 x, y] (칸 안 비율)
const FW = 360, FH = 470, FOOT = [0.423, 0.951], M_W = 1.5, M_H = FH / 240;
const AT = {"mom":[[0.643,0.511,0.578,0.522],[0.643,0.506,0.579,0.518],[0.644,0.5,0.578,0.51],[0.643,0.51,0.577,0.519],[0.643,0.511,0.578,0.522],[0.643,0.506,0.579,0.518],[0.644,0.5,0.578,0.51],[0.643,0.51,0.577,0.519],[0.594,0.494,0.488,0.488],[0.594,0.493,0.488,0.488],[0.594,0.493,0.488,0.488],[0.594,0.494,0.488,0.488],[0.594,0.496,0.487,0.489],[0.594,0.496,0.487,0.489],[0.594,0.494,0.475,0.485],[0.594,0.494,0.492,0.465],[0.594,0.494,0.507,0.446],[0.594,0.494,0.521,0.426],[0.594,0.494,0.53,0.411],[0.594,0.494,0.538,0.397]],"dad":[[0.659,0.477,0.61,0.505],[0.659,0.472,0.61,0.5],[0.659,0.466,0.61,0.494],[0.659,0.476,0.61,0.504],[0.659,0.477,0.61,0.505],[0.659,0.472,0.61,0.5],[0.659,0.466,0.61,0.494],[0.659,0.476,0.61,0.504],[0.605,0.46,0.517,0.478],[0.605,0.459,0.517,0.477],[0.605,0.459,0.517,0.477],[0.605,0.46,0.517,0.478],[0.605,0.461,0.516,0.479],[0.605,0.461,0.516,0.479],[0.605,0.46,0.5,0.474],[0.605,0.46,0.524,0.453],[0.605,0.46,0.541,0.43],[0.605,0.46,0.557,0.406],[0.605,0.46,0.567,0.387],[0.605,0.46,0.575,0.37]]};
import { frameOf } from './spriteBank.js';
const img = {};
export function loadParents() { ['mom', 'dad', 'yuna'].forEach(k => { if (img[k]) return; const i = new Image(); i.src = `/mart/${k}.webp`; i.onload = () => { i.ok = true; }; i.onerror = () => { delete img[k]; }; img[k] = i; }); }
// 발끝이 (x, y), m = 1미터가 몇 px. food(그리기 함수, x, y, 크기)로 쟁반 위와 손에 먹을 것을 얹는다
export function drawParent(ctx, who, frame, x, y, m, dir, onPlate, inHand) {
  const i = img[who]; if (!i) { loadParents(); return; } if (!i.ok) return;
  const w = M_W * m, h = M_H * m, a = AT[who][frame]; ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(30,30,40,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, m * 0.32, m * 0.055, 0, 0, 7); ctx.fill();
  ctx.scale(dir, 1); ctx.translate(-FOOT[0] * w, -FOOT[1] * h); ctx.drawImage(frameOf(`${who}${frame}`, i, frame % 5 * FW, (frame / 5 | 0) * FH, FW, FH, h), 0, 0, w, h);
  if (onPlate) onPlate(a[0] * w, a[1] * h); if (inHand) inHand(a[2] * w, a[3] * h); ctx.restore();
}
// 계산대의 유나 (28개월 비율). yuna.webp 20칸: 0~4 가만히 · 5 눈 감음 · 6~11 바구니로 손 뻗기 · 12~17 손 흔들기 · 18·19 활짝. 원점 = 발 사이 바닥, S = 유나 키
// 그림을 아직 못 불러왔으면 false → 예전 그림(drawYunaClerk)을 쓴다
export function drawClerk(ctx, x, y, S, t, { reach = 0, wave = false, laugh = false } = {}) {
  const i = img.yuna; if (!i) { loadParents(); return false; } if (!i.ok) return false;
  const k = t % 3.7, f = reach > 0.02 ? 6 + Math.round(reach * 5) : wave ? 12 + Math.floor(t * 9) % 6 : laugh ? 18 + Math.floor(t * 2.5) % 2 : k > 3.55 ? 5 : [0, 1, 2, 1, 0, 3, 4, 3][Math.floor(t * 3) % 8];
  const m = S * 1.2, w = m * 400 / 480, h = m * 420 / 480; ctx.drawImage(frameOf(`yuna${f}`, i, f % 5 * 400, (f / 5 | 0) * 420, 400, 420, h), x - w / 2, y - 0.05 * m - h, w, h); return true;
}
// 어린이집 친구·선생님 손님. friends.webp = 한 줄에 한 사람(FR 순서), 12칸: 0~7 걷기(오른쪽) · 8 서기 · 9 눈 감음 · 10 만세 · 11 손 흔들기
export const FR = ['hyeongeun', 'hyeonbin', 'junwoo', 'sarang', 'jiyu', 'soyul', 'yewon', 'teacher'];
export function drawFriend(ctx, id, S, t, { walk = null, dir = 1, happy = false } = {}) {
  if (!img.friends) { const i = new Image(); i.onload = () => { i.ok = true; }; i.onerror = () => { delete img.friends; }; i.src = '/mart/friends.webp'; img.friends = i; }
  const i = img.friends; if (!i || !i.ok) return;
  const h = S * (id === 'teacher' ? 1.78 : 1.6), w = h * 200 / 260, k = (t + FR.indexOf(id)) % 3.9, f = walk != null ? Math.floor(walk * 9) % 8 : happy ? 10 + Math.floor(t * 4) % 2 : k > 3.75 ? 9 : 8;
  ctx.save(); if (walk != null) ctx.scale(dir, 1); ctx.drawImage(frameOf(`${id}${f}`, i, f * 200, FR.indexOf(id) * 260, 200, 260, h), -w / 2, -h * 0.962, w, h); ctx.restore();
}
