// ═════════════════════════════════════════════════════════════════════════════
// 🛒 유나마트: 점원 쪽에서 바라본 마트. 벽 진열대 6칸·가운데 매대 2개·셀프계산대(왼쪽 앞)·유나 계산대(오른쪽 앞)
//    유나 계산대 손님(동시에 둘까지): 스스로 물건을 골라 담고 → 가끔 "그리고 만두 한 개 주세요!"(그 간식을 콕 → 요리해서 바구니에) → 하나씩 "삑!" → 현금(지폐 콕) 또는 카드
//    셀프계산대 손님(c.self, 계산대 수까지): 혼자 찍고(kioskStep) 카드로 내고 간다. 아이는 볼 것만 있고 돈은 저절로 들어온다
//  - 유나 계산대에는 음식(COUNTER_GOODS = 요리 놀이의 모든 메뉴 중 무작위)을 함께 시키는 손님만 오고, 손님이 시키면 요리 놀이(KitchenGame order 모드)가 열려 바로 만들어 준다
//  - 매장 배치·진열대·포장 상품 그림은 martArt.js, 계산대의 유나는 율동(DanceGame drawYunaClerk), 손님은 요리 놀이 GUEST_FN
//  - 가볍게: 매장+물건은 재고가 바뀔 때만, 손님·유나는 1초 10번쯤만 다시 그려 두고 복사(drawSprite)
//  - 실패는 없다: 다른 물건을 누르면 흔들리며 "그건 ○○예요", 가만히 있으면 7초 뒤 찾을 물건이 반짝
//  - 저장: localStorage bps_shop_v1 (shopData.js). 이 돈으로 유나의 방(RoomGame.jsx)에서 집·가구를 산다
//  - 음성은 남성 아나운서 MP3 (VOICE.shop*, npm run voices)
// ═════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useRef, useState } from 'react';
import { qualityOf, keepQuality } from './quality.js';
import { KITCHEN_GUESTS, GUEST_BY_ID } from './kitchenData.js';
import KitchenGame, { GUEST_FN, drawWhole, drawMenuDish } from './KitchenGame.jsx';
import { drawYunaClerk } from './DanceGame.jsx';
import { loadParents, drawParent, drawClerk, drawFriend, FR } from './martPeople.js';
import { sprite, stampAt, refOf, freeCanvas, clearBank } from './spriteBank.js';
import { picsLost } from './dropPics.js';
import { FRIEND_BY_ID } from './friendsData.js';
import { drawThief, drawSanta, pickEvent, EV_FIRST, EV_EVERY, THIEF_HITS, THIEF_WAIT, THIEF_KINDS, THIEF_N, SANTA_WAIT, SANTA_KINDS, SANTA_N } from './martEvents.js';
import LvPic from './LvPic.jsx';
import { drawBooth, drawTaste, drawPromoStand, drawStage, tasteFood } from './promoArt.js';
import { drawMallFront } from './martBig.js';
import { seasonOf } from './season.js';
import { propSprite, drift } from './seasonArt.js';
import OpeningShow from './OpeningShow.jsx';
import { beltGeo, beltSpeed, drawBelt, drawArch, REG } from './checkoutArt.js';
import { MART_FN, martLayout, martCells, drawMart, clearMart, martLost, paintCounter, drawKioskTop } from './martArt.js';
import { GOOD_BY_ID, COOK_IDS, makeVisit, loadShop, saveShop, PRICE, stockMax, menuOf, COUNTER_EVERY, MONEY_GOAL, billsFor, fmtWon, fmtBig, groupsAt, unitsAt, MART_LV, LV_MAX, BIG_RATE, bigRate, COME_RATE, COME_MORE, promosAt, WALK, KSCAN, WAIT_MAX, ASK_WAIT, PROMO_BY_ID, PROMO_REST, promoPrice } from './shopData.js';
import { canPay, pay, RESERVE } from './roomData.js';
import BranchMap from './BranchMap.jsx';
import { VOICE } from './voiceLines.js';

const TAU = Math.PI * 2;
const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - Math.pow(1 - clamp01(k), 3);
const easeIn = (k) => Math.pow(clamp01(k), 2);
function rng(seed) { let s = (seed >>> 0) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const rg = (c, x0, y0, r0, x1, y1, r1, stops) => { const g = c.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.01, r1)); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const shadowOn = (c, blur, oy = 0, col = 'rgba(40,20,5,0.28)') => { c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetX = 0; c.shadowOffsetY = oy; };
const shadowOff = (c) => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };
function speckle(c, seed, n, x0, y0, x1, y1, r0, r1, cols) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { c.fillStyle = cols[Math.floor(r() * cols.length)]; ell(c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r0 + r() * (r1 - r0), (r0 + r() * (r1 - r0)) * (0.6 + r() * 0.5), r() * 3); c.fill(); }
}
function gloss(c, x, y, rx, ry, a = 0.55, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, rx, [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]);
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
function drawHeart(ctx, x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.3, x - s * 0.4, y - s * 0.9, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.4, y - s * 0.9, x + s * 0.9, y - s * 0.3, x, y + s * 0.3); ctx.fill();
}

// ═══════════════ 통째 물건 (요리 놀이에는 썬 모습뿐인 것) ═══════════════
function gdTomato(c, u) {
  const body = () => { c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, rr = u * (0.8 + 0.035 * Math.cos(a * 5 + 0.3)), x = Math.cos(a) * rr * 1.06, y = Math.sin(a) * rr * 0.88 + u * 0.06; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); };
  shadowOn(c, u * 0.14, u * 0.07); body();
  c.fillStyle = rg(c, -u * 0.3, -u * 0.25, u * 0.05, 0, u * 0.06, u * 0.95, [[0, '#ff8a6e'], [0.45, '#ea3a22'], [1, '#a3160a']]); c.fill(); shadowOff(c);
  c.save(); body(); c.clip(); c.strokeStyle = 'rgba(120,10,0,0.16)'; c.lineWidth = u * 0.06;
  [-0.5, 0, 0.5].forEach(q => { c.beginPath(); c.moveTo(q * u * 0.4, -u * 0.62); c.quadraticCurveTo(q * u * 1.7, u * 0.1, q * u * 0.6, u * 0.88); c.stroke(); });
  c.restore();
  gloss(c, -u * 0.38, -u * 0.3, u * 0.26, u * 0.13, 0.75, -0.5);
  gloss(c, u * 0.4, u * 0.35, u * 0.12, u * 0.05, 0.25, -0.8);
  c.save(); c.translate(0, -u * 0.64); c.scale(1, 0.45); c.fillStyle = '#3d8b2c';
  for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU + 0.2); c.beginPath(); c.moveTo(0, -u * 0.06); c.quadraticCurveTo(u * 0.22, -u * 0.12, u * 0.45, 0); c.quadraticCurveTo(u * 0.22, u * 0.12, 0, u * 0.06); c.fill(); c.restore(); }
  c.restore();
  c.fillStyle = lg(c, -u * 0.04, 0, u * 0.04, 0, [[0, '#2f6b20'], [1, '#4f9a35']]); c.beginPath(); c.roundRect(-u * 0.04, -u * 0.86, u * 0.08, u * 0.24, u * 0.03); c.fill();
}
function gdApple(c, u) {
  shadowOn(c, u * 0.14, u * 0.07);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.3, u * 0.05, 0, 0, u * 0.95, [[0, '#ff7676'], [0.45, '#e11d2e'], [1, '#8f0d18']]);
  c.beginPath(); c.moveTo(0, -u * 0.6);
  c.bezierCurveTo(u * 0.45, -u * 0.88, u * 1.0, -u * 0.55, u * 0.86, u * 0.12); c.bezierCurveTo(u * 0.74, u * 0.74, u * 0.26, u * 0.92, 0, u * 0.74);
  c.bezierCurveTo(-u * 0.26, u * 0.92, -u * 0.74, u * 0.74, -u * 0.86, u * 0.12); c.bezierCurveTo(-u * 1.0, -u * 0.55, -u * 0.45, -u * 0.88, 0, -u * 0.6); c.fill(); shadowOff(c);
  c.save(); c.clip();
  speckle(c, 171, 60, -u * 0.9, -u * 0.7, u * 0.9, u * 0.8, u * 0.008, u * 0.02, ['rgba(255,225,160,0.45)']);
  c.strokeStyle = 'rgba(255,190,120,0.18)'; c.lineWidth = u * 0.05; [-0.4, -0.15, 0.15, 0.45].forEach(q => { c.beginPath(); c.moveTo(q * u * 0.4, -u * 0.55); c.quadraticCurveTo(q * u * 1.5, 0, q * u * 0.8, u * 0.75); c.stroke(); });
  c.restore();
  gloss(c, -u * 0.4, -u * 0.3, u * 0.22, u * 0.12, 0.8, -0.5);
  c.fillStyle = 'rgba(90,20,10,0.35)'; ell(c, 0, -u * 0.56, u * 0.12, u * 0.05); c.fill();
  c.strokeStyle = '#5a3a1a'; c.lineWidth = u * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -u * 0.56); c.quadraticCurveTo(u * 0.02, -u * 0.8, u * 0.12, -u * 0.92); c.stroke();
  c.save(); c.translate(u * 0.1, -u * 0.8); c.rotate(-0.45);
  c.fillStyle = lg(c, 0, -u * 0.1, u * 0.45, u * 0.1, [[0, '#7cc243'], [1, '#2f7a1f']]);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(u * 0.22, -u * 0.16, u * 0.48, 0); c.quadraticCurveTo(u * 0.22, u * 0.16, 0, 0); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = u * 0.015; c.beginPath(); c.moveTo(u * 0.03, 0); c.lineTo(u * 0.42, 0); c.stroke();
  c.restore();
}
function gdEgg(c, u) {
  const path = () => { c.beginPath(); c.moveTo(0, -u * 0.9); c.bezierCurveTo(u * 0.48, -u * 0.9, u * 0.7, u * 0.02, u * 0.68, u * 0.3); c.bezierCurveTo(u * 0.66, u * 0.74, u * 0.36, u * 0.9, 0, u * 0.9); c.bezierCurveTo(-u * 0.36, u * 0.9, -u * 0.66, u * 0.74, -u * 0.68, u * 0.3); c.bezierCurveTo(-u * 0.7, u * 0.02, -u * 0.48, -u * 0.9, 0, -u * 0.9); c.closePath(); };
  c.save(); c.rotate(0.12);
  shadowOn(c, u * 0.14, u * 0.07); path();
  c.fillStyle = rg(c, -u * 0.22, -u * 0.32, u * 0.04, 0, u * 0.08, u * 1.0, [[0, '#fdf0e2'], [0.5, '#ecc9a2'], [1, '#b8834f']]); c.fill(); shadowOff(c);
  c.save(); path(); c.clip(); speckle(c, 77, 40, -u * 0.7, -u * 0.9, u * 0.7, u * 0.9, u * 0.01, u * 0.025, ['rgba(140,85,40,0.28)', 'rgba(255,255,255,0.25)']); c.restore();
  gloss(c, -u * 0.25, -u * 0.38, u * 0.18, u * 0.28, 0.7, 0.2);
  c.restore();
}
// 키위: 털 난 통 키위(요리 놀이 그림) + 반으로 자른 초록 단면
function gdKiwi(c, u) {
  drawWhole(c, 'kiwi', -u * 0.22, -u * 0.12, u * 0.78);
  c.save(); c.translate(u * 0.32, u * 0.3); c.rotate(-0.2);
  shadowOn(c, u * 0.12, u * 0.06); c.fillStyle = '#7a5530'; ell(c, 0, 0, u * 0.55, u * 0.47); c.fill(); shadowOff(c);
  c.fillStyle = rg(c, 0, 0, u * 0.05, 0, 0, u * 0.5, [[0, '#f4f8d8'], [0.25, '#b9dc4c'], [0.8, '#6fb52c'], [1, '#5a9a22']]); ell(c, 0, 0, u * 0.5, u * 0.42); c.fill();
  c.fillStyle = '#fbfde9'; ell(c, 0, 0, u * 0.13, u * 0.1); c.fill();
  c.fillStyle = '#1f1a12'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ell(c, Math.cos(a) * u * 0.2, Math.sin(a) * u * 0.165, u * 0.028, u * 0.016, a); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = u * 0.012; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.14, Math.sin(a) * u * 0.11); c.lineTo(Math.cos(a) * u * 0.44, Math.sin(a) * u * 0.37); c.stroke(); }
  gloss(c, -u * 0.18, -u * 0.15, u * 0.15, u * 0.07, 0.5, -0.3);
  c.restore();
}
// ── 카운터 진열장 물건 (만두·군고구마·치킨·핫도그·사탕·아이스크림)
// 만두: 반달 모양, 위쪽 주름
// 간식은 요리 놀이의 완성 그림, 포장 상품은 martArt.js
const dish = (id) => (c, u) => { c.save(); c.scale(u * 2.3 / 150, u * 2.3 / 150); c.translate(-75, -60); drawMenuDish(c, id); c.restore(); };
const OWN_FN = { tomato: gdTomato, apple: gdApple, egg: gdEgg, ...MART_FN, ...Object.fromEntries(COOK_IDS.map(id => [id, dish(menuOf(id))])) };
const slow = { ms: 17, t: 0, cap: [2, 1.6, 1.3][qualityOf('mart', 2)] };   // 한 화면 그리는 데 걸리는 시간(평균)과 지금 화질 (2 → 1.6 → 1.3배)
let martName = '유나마트';   // 봉투에 쓰는 이름 (가게 크기마다 다르다)
function drawGood(ctx, id, x, y, r, rot = 0, alpha = 1) {
  if (!OWN_FN[id]) {
    if (!rot && alpha === 1) { drawWhole(ctx, id, x, y, r); return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha; drawWhole(ctx, id, 0, 0, r); ctx.restore(); return;
  }
  const ref = refOf(r), cv = sprite(`${id}|${ref}`, ref * 2.4, ref * 2.4, (c, v) => { c.translate(v.width / 2, v.height / 2); OWN_FN[id](c, ref); });
  const sc = r / ref;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(cv, -cv.width / 2 * sc, -cv.height / 2 * sc, cv.width * sc, cv.height * sc); ctx.restore();
}

// 주문한 요리 그림 ('만들기' 버튼 안)
function CookPic({ id }) {
  const ref = useRef(null);
  useEffect(() => { const cv = ref.current, d = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.height = 64 * d; const c = cv.getContext('2d'); c.scale(d, d); drawGood(c, id, 32, 32, 27); }, [id]);
  return <canvas ref={ref} />;
}
// 바구니 안 물건 자리 (왼쪽 → 오른쪽 → 가운데 위)
const SCAN_V = 1.6;   // 유나가 물건 하나 찍는 빠르기 배수
const BASKET_SLOT = [[-0.42, -0.36], [0.42, -0.36], [0, -0.55], [-0.5, -0.72], [0.48, -0.74], [0.02, -0.95], [-0.3, -1.12], [0.33, -1.14], [-0.02, -1.35], [0.02, -0.3]];

// 자동문 유리 두 짝 (k = 열린 정도)
function drawDoor(ctx, L, k) {
  const D = L.door, dw = D.x1 - D.x0, y1 = L.wallBot, dh = y1 - D.y0, half = dw / 2, sl = half * 0.92 * k;
  ctx.save(); ctx.beginPath(); ctx.rect(D.x0, D.y0, dw, dh); ctx.clip();
  [[D.x0 - sl, 0], [D.x0 + half + sl, 1]].forEach(([x]) => {
    ctx.fillStyle = 'rgba(214,236,250,0.35)'; ctx.fillRect(x, D.y0, half, dh);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x + half * 0.2, D.y0); ctx.lineTo(x + half * 0.42, D.y0); ctx.lineTo(x + half * 0.05, y1); ctx.lineTo(x - half * 0.17, y1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(3, dw * 0.035); ctx.strokeRect(x + 1, D.y0 + 1, half - 2, dh - 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + half * 0.15, D.y0 + dh * 0.5, half * 0.7, dh * 0.04);
  });
  ctx.restore();
}

// 계절 장식: 셀프계산대와 계산대 사이 앞쪽에 세워 둔다 (누르면 말해 준다)
const propAt = (L) => ({ x: L.W - L.W0 + L.W0 * (L.land ? 0.462 : 0.396), y: L.H * 0.985, h: L.H * (L.land ? 0.21 : L.phone ? 0.13 : 0.15) });
// 벨트 위 물건 하나 (여러 개 산 것은 겹쳐서 + 개수)
function beltGood(ctx, c, id, x, y, r) {
  const n = qtyIn(c, id); ctx.fillStyle = 'rgba(0,0,0,0.28)'; ell(ctx, x, y + r * 0.92, r * 0.75, r * 0.14); ctx.fill();
  if (n > 1) drawGood(ctx, id, x + r * 0.3, y - r * 0.14, r * 0.92, 0.12); drawGood(ctx, id, x, y, r, 0); drawQty(ctx, x + r * 0.9, y + r * 0.5, r * 0.8, n);
}
// 벨트: 손님이 바구니에서 하나씩 올려놓으면 스캐너 앞까지 옮긴다. 앞에 물건이 있으면 뒤에 줄을 선다
function stepBelt(ctx, g, L, B, c, t, dt, flash) {
  const b = g.belt; let run = 0;
  if (b && c) {
    const v = beltSpeed(L) * Math.min(dt, 0.05), n = c.basket.length, last = b.items[b.items.length - 1];
    if (b.n < n && t > b.nextT && (!last || last.x > B.s + B.gap)) { b.items.push({ j: n - 1 - b.n, x: B.s, t0: t, ready: false }); b.n += 1; b.nextT = t + 0.24; }
    b.items.forEach((f, i) => { if (t - f.t0 < 0.3) return; const to = B.stop - i * B.gap, m = Math.min(v, to - f.x); if (m > 0) { f.x += m; run = Math.max(run, m); } f.ready = i === 0 && f.x >= to - 0.5; });
  }
  g.beltOff = (g.beltOff || 0) + run; drawBelt(ctx, L, g.beltOff, t, flash);
}
// ── 계산대 (앞쪽, 손님보다 나중에 그린다) + 바구니 더미
let fgCache = null;
// 다른 메뉴에 가 있는 동안 마트 그림판을 모두 비운다(아이패드 그래픽 메모리). 돌아오면 새로 그린다
const clearPics = (g, cv) => { clearMart(); clearBank(); if (fgCache) { freeCanvas(fgCache.cv); fgCache = null; } g.spr.forEach(s => freeCanvas(s.cv)); g.spr.clear(); freeCanvas(cv); };
function drawCounterFg(ctx, W, H, L) {
  const key = `${W}x${H}|${L.lv}|${document.fonts ? document.fonts.check(`20px 'Paperlogy'`) : 1}`;
  if (!fgCache || fgCache.key !== key) {
    if (fgCache) freeCanvas(fgCache.cv);
    const top = Math.max(0, Math.floor(Math.min(L.ky, L.counterY) - L.S * 1.2)), cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5e6 / (W * (H - top))));   // 빈 위쪽은 그림판에서 뺀다
    cv.width = Math.round(W * dpr); cv.height = Math.round((H - top) * dpr);
    const c = cv.getContext('2d'); c.scale(dpr, dpr); c.translate(0, -top); paintCounter(c, L);
    fgCache = { key, cv, top };
  }
  ctx.drawImage(fgCache.cv, 0, fgCache.top, W, H - fgCache.top);
}
// 빨간 플라스틱 장바구니: 손잡이·안쪽(뒤) → 물건 → 앞면(앞). 윗테두리 y - 0.3r, 바닥 y + 0.55r
const basketBack = (ctx, x, y, r, handle = true) => stampAt(ctx, handle ? 'bkBack' : 'bkBack0', x, y, r, 2.8, (c, u) => paintBasketBack(c, 0, 0, u, handle));
const basketFront = (ctx, x, y, r) => stampAt(ctx, 'bkFront', x, y, r, 2.8, (c, u) => paintBasketFront(c, 0, 0, u));
function paintBasketBack(ctx, x, y, r, handle) {
  ctx.save(); ctx.lineCap = 'round';
  if (handle) {
    ctx.strokeStyle = '#991b1b'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.ellipse(x, y - r * 0.3, r * 0.62, r * 0.85, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.ellipse(x, y - r * 0.3, r * 0.62, r * 0.85, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.roundRect(x - r * 0.22, y - r * 1.2, r * 0.44, r * 0.12, r * 0.06); ctx.fill();
  }
  ctx.fillStyle = lg(ctx, 0, y - r * 0.56, 0, y - r * 0.04, [[0, '#7f1d1d'], [1, '#b91c1c']]); ell(ctx, x, y - r * 0.3, r, r * 0.26); ctx.fill();
  ctx.restore();
}
function paintBasketFront(ctx, x, y, r) {
  const top = y - r * 0.3, bot = y + r * 0.55;
  const shape = () => { ctx.beginPath(); ctx.moveTo(x - r, top); ctx.lineTo(x - r * 0.82, bot - r * 0.06); ctx.quadraticCurveTo(x - r * 0.8, bot, x - r * 0.72, bot); ctx.lineTo(x + r * 0.72, bot); ctx.quadraticCurveTo(x + r * 0.8, bot, x + r * 0.82, bot - r * 0.06); ctx.lineTo(x + r, top); ctx.ellipse(x, top, r, r * 0.26, 0, 0, Math.PI); ctx.closePath(); };
  ctx.save(); shadowOn(ctx, r * 0.15, r * 0.06); shape();
  ctx.fillStyle = lg(ctx, 0, top, 0, bot, [[0, '#f87171'], [0.45, '#ef4444'], [1, '#b91c1c']]); ctx.fill(); shadowOff(ctx);
  shape(); ctx.clip();
  // 구멍 (3줄)
  for (let row = 0; row < 3; row++) {
    const yy = top + r * 0.3 + row * r * 0.19, half = r * (0.9 - row * 0.04);
    for (let k = -3; k <= 3; k++) {
      const hx = x + k * half * 0.27;
      ctx.fillStyle = 'rgba(110,15,15,0.6)'; ctx.beginPath(); ctx.roundRect(hx - r * 0.08, yy, r * 0.16, r * 0.1, r * 0.03); ctx.fill();
      ctx.fillStyle = 'rgba(255,190,190,0.35)'; ctx.fillRect(hx - r * 0.07, yy + r * 0.085, r * 0.14, r * 0.015);
    }
  }
  ctx.fillStyle = 'rgba(127,29,29,0.35)'; ctx.fillRect(x - r, bot - r * 0.1, r * 2, r * 0.1);
  ctx.fillStyle = lg(ctx, x - r, 0, x + r, 0, [[0, 'rgba(90,10,10,0.35)'], [0.3, 'rgba(0,0,0,0)'], [0.75, 'rgba(0,0,0,0)'], [1, 'rgba(90,10,10,0.35)']]); ctx.fillRect(x - r, top, r * 2, bot - top + r * 0.2);
  ctx.restore();
  // 윗테두리
  ctx.save(); ctx.strokeStyle = '#dc2626'; ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.ellipse(x, top, r, r * 0.26, 0, 0, Math.PI); ctx.stroke();
  ctx.strokeStyle = 'rgba(254,202,202,0.8)'; ctx.lineWidth = r * 0.035; ctx.beginPath(); ctx.ellipse(x, top - r * 0.03, r * 0.97, r * 0.24, 0, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}
function drawBasket(ctx, x, y, r, items, hide = -1, qty = {}) {
  basketBack(ctx, x, y, r);
  items.forEach((id, i) => { if (i === hide || !id || !(qty[id] > 1)) return; const [dx, dy] = BASKET_SLOT[i]; drawGood(ctx, id, x + (dx + 0.14) * r, y + (dy - 0.14) * r, r * (items.length > 6 ? 0.32 : 0.38), dx * 0.4 + 0.2); });   // 여러 개 산 것은 겹쳐 담는다
  items.forEach((id, i) => { if (i === hide || !id) return; const [dx, dy] = BASKET_SLOT[i]; drawGood(ctx, id, x + dx * r, y + dy * r, r * (items.length > 6 ? 0.34 : 0.4), dx * 0.4); });
  basketFront(ctx, x, y, r);
}
// 많이 사는 손님의 쇼핑 카트
function drawCart(ctx, x, y, r, items, qty) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  items.forEach((id, i) => { const [dx, dy] = BASKET_SLOT[Math.min(i, 9)]; if (qty[id] > 1) drawGood(ctx, id, x + (dx + 0.16) * r, y + (dy - 0.24) * r, r * 0.36, 0.2); drawGood(ctx, id, x + dx * r, y + (dy - 0.1) * r, r * 0.38, dx * 0.4); });
  ctx.restore(); stampAt(ctx, 'cart', x, y, r, 2.9, (c, u) => paintCart(c, 0, 0, u));
}
function paintCart(ctx, x, y, r) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const top = y - r * 0.42, bot = y + r * 0.36;
  const body = () => { ctx.beginPath(); ctx.moveTo(x - r * 1.12, top); ctx.lineTo(x + r * 1.12, top); ctx.lineTo(x + r * 0.86, bot); ctx.lineTo(x - r * 0.86, bot); ctx.closePath(); };
  body(); ctx.fillStyle = 'rgba(214,226,238,0.72)'; ctx.fill(); ctx.strokeStyle = '#7d8ea3'; ctx.lineWidth = r * 0.045;
  for (let i = 1; i < 7; i++) { const k = i / 7 * 2 - 1; ctx.beginPath(); ctx.moveTo(x + k * r * 1.12, top); ctx.lineTo(x + k * r * 0.86, bot); ctx.stroke(); }
  for (let i = 1; i < 3; i++) { const q = i / 3, w = r * (1.12 - 0.26 * q); ctx.beginPath(); ctx.moveTo(x - w, top + (bot - top) * q); ctx.lineTo(x + w, top + (bot - top) * q); ctx.stroke(); }
  ctx.lineWidth = r * 0.09; body(); ctx.stroke(); ctx.strokeStyle = '#27895a'; ctx.lineWidth = r * 0.16; ctx.beginPath(); ctx.moveTo(x - r * 1.18, top); ctx.lineTo(x + r * 1.18, top); ctx.stroke();
  ctx.strokeStyle = '#7d8ea3'; ctx.lineWidth = r * 0.08; [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(x + k * r * 0.8, bot); ctx.lineTo(x + k * r * 0.72, y + r * 0.58); ctx.stroke(); ctx.fillStyle = '#334155'; ell(ctx, x + k * r * 0.72, y + r * 0.68, r * 0.14, r * 0.14); ctx.fill(); ctx.fillStyle = '#cbd5e1'; ell(ctx, x + k * r * 0.72, y + r * 0.68, r * 0.055, r * 0.055); ctx.fill(); });
  ctx.restore();
}
// 같은 물건을 여러 개 살 때 ×3 딱지
function drawQty(ctx, x, y, s, n) {
  if (!(n > 1)) return; const t = `×${n}`;
  ctx.save(); ctx.font = `${Math.round(s)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(t).width + s * 0.5;
  ctx.fillStyle = '#1e2b4a'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - s * 0.62, w, s * 1.24, s * 0.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + s * 0.06); ctx.restore();
}
const qtyIn = (c, id) => c.qty[id] || 1;                                  // 그 손님이 산 개수
const wonOf = (c, ids) => ids.reduce((a, id) => a + PRICE[id].sell * qtyIn(c, id), 0);
const countOf = (c, ids) => ids.reduce((a, id) => a + qtyIn(c, id), 0);
// 문 옆 장바구니 더미 (n 개 겹쳐 쌓임)
function drawBasketStack(ctx, x, y, r, n) {
  for (let i = 0; i < n; i++) { const yy = y - i * r * 0.32; basketBack(ctx, x, yy, r, i === n - 1); basketFront(ctx, x, yy, r); }
}
// 계산을 마친 손님의 흰 비닐봉투 (산 물건이 위로 살짝 보인다)
function drawBag(ctx, x, y, r, items) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(203,213,225,0.95)'; ctx.lineWidth = r * 0.08;
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.ellipse(x + k * r * 0.3, y - r * 0.45, r * 0.18, r * 0.42, 0, Math.PI, 0); ctx.stroke(); });
  items.slice(0, 3).forEach((id, i) => drawGood(ctx, id, x + (i - (Math.min(items.length, 3) - 1) / 2) * r * 0.42, y - r * 0.42, r * 0.34, (i - 1) * 0.3));
  ctx.restore(); stampAt(ctx, `bag|${martName}|${document.fonts ? document.fonts.check(`20px ${JUA}`) : 1}`, x, y, r, 2, (c, u) => paintBag(c, 0, 0, u));
}
function paintBag(ctx, x, y, r) {
  ctx.save(); ctx.lineCap = 'round';
  const body = () => { ctx.beginPath(); ctx.moveTo(x - r * 0.62, y - r * 0.4); ctx.quadraticCurveTo(x, y - r * 0.28, x + r * 0.62, y - r * 0.4); ctx.lineTo(x + r * 0.72, y + r * 0.5); ctx.quadraticCurveTo(x, y + r * 0.66, x - r * 0.72, y + r * 0.5); ctx.closePath(); };
  shadowOn(ctx, r * 0.12, r * 0.05); body(); ctx.fillStyle = lg(ctx, x - r, 0, x + r, 0, [[0, '#e2e8f0'], [0.4, '#ffffff'], [1, '#dbe1e8']]); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(148,163,184,0.7)'; ctx.lineWidth = r * 0.03; body(); ctx.stroke();
  ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = r * 0.025;
  [[-0.3, 0.1], [0.25, -0.05], [0.05, 0.3]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(x + dx * r, y + dy * r); ctx.quadraticCurveTo(x + (dx + 0.08) * r, y + (dy + 0.12) * r, x + (dx + 0.02) * r, y + (dy + 0.25) * r); ctx.stroke(); });
  ctx.fillStyle = '#16a34a'; ctx.font = `${Math.round(r * 0.3)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(martName, x, y + r * 0.18);
  ctx.restore();
}

// 💵 지폐 (우리나라 돈 색과 배치를 닮게: 천 원 파랑, 오천 원 주황, 만 원 초록, 오만 원 노랑. 인물 대신 동물 얼굴)
const BILL_STYLE = {
  1000: { base: ['#d7e8f5', '#a9cbe8'], ink: '#1f5b8f', word: '천원' },
  5000: { base: ['#fbe3cb', '#f0b98c'], ink: '#a1441b', word: '오천원' },
  10000: { base: ['#ddf0d0', '#aed79a'], ink: '#2f6b2a', word: '만원' },
  50000: { base: ['#f8ebb8', '#ecd078'], ink: '#8a5d06', word: '오만원' }
};
function drawBill(ctx, x, y, w, v, rot = 0, flat = 1, alpha = 1) {
  const st = BILL_STYLE[v] || BILL_STYLE[1000], h = w * 0.48, ink = st.ink;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, flat); if (alpha < 1) ctx.globalAlpha *= alpha;
  const shape = () => { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.025); };
  shadowOn(ctx, w * 0.06, w * 0.03, 'rgba(30,40,30,0.3)');
  ctx.fillStyle = lg(ctx, -w / 2, 0, w / 2, 0, [[0, st.base[0]], [0.55, st.base[1]], [1, st.base[0]]]); shape(); ctx.fill(); shadowOff(ctx);
  ctx.save(); shape(); ctx.clip();
  // 물결 무늬
  ctx.save(); ctx.globalAlpha *= 0.2; ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, w * 0.006);
  for (let k = 0; k < 8; k++) { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const xx = -w / 2 + i / 24 * w, yy = -h * 0.42 + k * h * 0.12 + Math.sin(i * 0.8 + k) * h * 0.035; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
  // 왼쪽 숨은 그림 동그라미
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ell(ctx, -w * 0.3, 0, h * 0.3, h * 0.32); ctx.fill();
  // 은색 띠 (오천 원 이상)
  if (v >= 5000) { ctx.fillStyle = lg(ctx, -w * 0.13, 0, -w * 0.09, 0, [[0, 'rgba(220,225,235,0.9)'], [0.5, 'rgba(255,255,255,0.95)'], [1, 'rgba(190,200,215,0.9)']]); ctx.fillRect(-w * 0.13, -h / 2, w * 0.04, h); }
  // 오른쪽 초상 자리: 동물 얼굴
  const fx = w * 0.27, fy = h * 0.04, fr = h * 0.25;
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ell(ctx, fx, fy, fr * 1.3, fr * 1.5); ctx.fill();
  ctx.save(); ctx.globalAlpha *= 0.8; ctx.fillStyle = ink; ctx.strokeStyle = ink;
  ell(ctx, fx - fr * 0.68, fy - fr * 0.68, fr * 0.32, fr * 0.32); ctx.fill(); ell(ctx, fx + fr * 0.68, fy - fr * 0.68, fr * 0.32, fr * 0.32); ctx.fill();
  ctx.lineWidth = Math.max(0.8, fr * 0.12); ell(ctx, fx, fy, fr, fr * 0.92); ctx.stroke();
  ell(ctx, fx - fr * 0.36, fy - fr * 0.12, fr * 0.1, fr * 0.12); ctx.fill(); ell(ctx, fx + fr * 0.36, fy - fr * 0.12, fr * 0.1, fr * 0.12); ctx.fill();
  ell(ctx, fx, fy + fr * 0.3, fr * 0.36, fr * 0.26); ctx.stroke(); ell(ctx, fx, fy + fr * 0.2, fr * 0.11, fr * 0.08); ctx.fill();
  ctx.restore();
  // 테두리 선
  ctx.save(); ctx.strokeStyle = ink; ctx.globalAlpha *= 0.55; ctx.lineWidth = Math.max(0.8, w * 0.01); ctx.strokeRect(-w / 2 + w * 0.03, -h / 2 + w * 0.03, w - w * 0.06, h - w * 0.06); ctx.restore();
  // 글씨
  ctx.fillStyle = ink; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = `${Math.max(6, Math.round(h * 0.13))}px ${JUA}`; ctx.fillText('유나 은행', -w * 0.44, -h * 0.3);
  ctx.font = `${Math.max(8, Math.round(h * 0.3))}px ${JUA}`; ctx.fillText(String(v), -w * 0.45, h * 0.27);
  ctx.textAlign = 'center'; ctx.font = `${Math.max(7, Math.round(h * 0.22))}px ${JUA}`; ctx.fillText(st.word, -w * 0.3, 0);
  ctx.textAlign = 'right'; ctx.font = `${Math.max(6, Math.round(h * 0.18))}px ${JUA}`; ctx.fillText(String(v), w * 0.45, -h * 0.32);
  ctx.restore();
  ctx.restore();
}

// 💳 카드 (w = 가로 길이, flat < 1 이면 카운터에 누운 모습)
const CARD_COLS = [['#60a5fa', '#1d4ed8'], ['#f472b6', '#be185d'], ['#34d399', '#047857'], ['#fbbf24', '#d97706'], ['#a78bfa', '#6d28d9']];
function drawCard(ctx, x, y, w, rot, col, flat = 1, alpha = 1) {
  const h = w * 0.63;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, flat); if (alpha < 1) ctx.globalAlpha *= alpha;
  shadowOn(ctx, w * 0.08, w * 0.04);
  ctx.fillStyle = lg(ctx, -w / 2, -h / 2, w / 2, h / 2, [[0, col[0]], [1, col[1]]]); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.07); ctx.fill(); shadowOff(ctx);
  ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, w * 0.07); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.moveTo(-w / 2, h * 0.1); ctx.bezierCurveTo(-w * 0.1, -h * 0.2, w * 0.15, h * 0.5, w / 2, h * 0.05); ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = lg(ctx, -w * 0.36, -h * 0.2, -w * 0.18, h * 0.08, [[0, '#fff1b8'], [0.5, '#e8b931'], [1, '#b8860b']]); ctx.beginPath(); ctx.roundRect(-w * 0.37, -h * 0.2, w * 0.19, h * 0.27, w * 0.025); ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,0,0.45)'; ctx.lineWidth = Math.max(1, w * 0.008); ctx.beginPath(); ctx.moveTo(-w * 0.37, -h * 0.065); ctx.lineTo(-w * 0.18, -h * 0.065); ctx.moveTo(-w * 0.275, -h * 0.2); ctx.lineTo(-w * 0.275, h * 0.07); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let gI = 0; gI < 4; gI++) for (let k = 0; k < 3; k++) { ell(ctx, -w * 0.38 + gI * w * 0.2 + k * w * 0.045, h * 0.27, w * 0.014, w * 0.014); ctx.fill(); }
  drawHeart(ctx, w * 0.33, -h * 0.2, w * 0.1, 'rgba(255,255,255,0.92)');
  gloss(ctx, -w * 0.15, -h * 0.3, w * 0.3, h * 0.08, 0.35, -0.1);
  ctx.restore();
}
// 카드 단말기 (앞모습, 위에 카드 꽂는 틈) base = 아래 y, T = 폭, st = 'idle'|'proc'|'ok'
const termSlotY = (base, T) => base - T * 1.5;
function drawTerminal(ctx, x, base, T, t, st, k) {
  if (k <= 0.01) return;
  const w = T, h = T * 1.5;
  ctx.save(); ctx.translate(x, base); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(30,20,10,0.22)'; ell(ctx, 0, 0, w * 0.6, w * 0.08); ctx.fill();
  shadowOn(ctx, w * 0.12, w * 0.05);
  ctx.fillStyle = lg(ctx, -w / 2, 0, w / 2, 0, [[0, '#334155'], [0.5, '#475569'], [1, '#1e293b']]); ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, w * 0.14); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#0b1220'; ctx.beginPath(); ctx.roundRect(-w * 0.38, -h - w * 0.01, w * 0.76, w * 0.06, w * 0.03); ctx.fill();
  const sc = st === 'ok' ? ['#dcfce7', '#86efac'] : st === 'proc' ? ['#e0f2fe', '#7dd3fc'] : ['#f1f5f9', '#cbd5e1'];
  ctx.fillStyle = lg(ctx, 0, -h * 0.86, 0, -h * 0.52, [[0, sc[0]], [1, sc[1]]]); ctx.beginPath(); ctx.roundRect(-w * 0.38, -h * 0.86, w * 0.76, h * 0.34, w * 0.06); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (st === 'ok') { ctx.strokeStyle = '#16a34a'; ctx.lineWidth = w * 0.08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-w * 0.14, -h * 0.69); ctx.lineTo(-w * 0.03, -h * 0.6); ctx.lineTo(w * 0.16, -h * 0.78); ctx.stroke(); }
  else if (st === 'proc') { const nd = 1 + Math.floor(t * 4) % 3; for (let i = 0; i < 3; i++) { ctx.fillStyle = i < nd ? '#0369a1' : 'rgba(3,105,161,0.25)'; ell(ctx, (i - 1) * w * 0.17, -h * 0.69, w * 0.055, w * 0.055); ctx.fill(); } }
  else { ctx.fillStyle = '#475569'; ctx.font = `${Math.round(w * 0.26)}px ${JUA}`; ctx.fillText('카드', 0, -h * 0.68); }
  for (let i = 0; i < 9; i++) { const bx = (i % 3 - 1) * w * 0.24, by = -h * 0.4 + Math.floor(i / 3) * h * 0.11; ctx.fillStyle = i === 8 ? '#22c55e' : i === 6 ? '#ef4444' : '#cbd5e1'; ctx.beginPath(); ctx.roundRect(bx - w * 0.09, by - h * 0.035, w * 0.18, h * 0.07, w * 0.03); ctx.fill(); }
  gloss(ctx, -w * 0.2, -h * 0.8, w * 0.15, h * 0.04, 0.4);
  ctx.restore();
}

// 계산대 (앞모습): 몸통 윗면 왼쪽에 스캐너 유리, 오른쪽에 버튼, 기둥 위 화면, 뒤에서 올라오는 영수증, 앞쪽 돈 서랍
//  base = 카운터에 닿는 아래쪽 y, R = 반폭. o = { flash 0~1, drawer 0~1, receipt 0~1, screen 글자, hop 0~1, coinsIn }
const regScanPos = (x, base, R) => [x - R * 0.45, base - R * 0.72];
const regDrawerPos = (x, base, R, k) => [x, base - R * 0.3 + k * R * 0.1];
function drawRegister(ctx, x, base, R, t, o) {
  const K = REG[o.lv || 1]; ctx.save(); ctx.translate(x, base - (o.hop || 0) * R * 0.12);
  ctx.fillStyle = 'rgba(60,30,10,0.22)'; ell(ctx, 0, R * 0.02, R * 1.05, R * 0.1); ctx.fill();
  // 영수증 (뒤 왼쪽 틈에서 위로)
  if (o.receipt > 0) {
    const rh = o.receipt * R * 0.85, rw = R * 0.34, rx = -R * 0.72;
    ctx.save(); shadowOn(ctx, 4, 1, 'rgba(0,0,0,0.15)'); ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(rx, -R * 0.8); ctx.lineTo(rx, -R * 0.8 - rh);
    for (let i = 0; i <= 6; i++) ctx.lineTo(rx + rw * i / 6, -R * 0.8 - rh + (i % 2 ? R * 0.03 : 0));
    ctx.lineTo(rx + rw, -R * 0.8); ctx.closePath(); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = 'rgba(100,100,110,0.55)';
    for (let i = 0; i < 6; i++) { const ly = -R * 0.8 - rh + R * 0.1 + i * R * 0.11; if (ly > -R * 0.86) break; ctx.fillRect(rx + rw * 0.15, ly, rw * (i % 3 === 2 ? 0.4 : 0.7), R * 0.025); }
    ctx.restore();
  }
  // 화면 기둥 + 화면
  ctx.fillStyle = lg(ctx, R * 0.4, 0, R * 0.52, 0, [[0, '#6b7280'], [1, '#9ca3af']]); ctx.fillRect(R * 0.42, -R * 1.25, R * 0.1, R * 0.5);
  shadowOn(ctx, R * 0.08, R * 0.03);
  ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.roundRect(R * 0.0, -R * 1.66, R * 0.95, R * 0.48, R * 0.08); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = lg(ctx, 0, -R * 1.6, 0, -R * 1.24, [[0, '#d9fbe5'], [1, '#a7f3c5']]); ctx.beginPath(); ctx.roundRect(R * 0.06, -R * 1.6, R * 0.83, R * 0.36, R * 0.05); ctx.fill();
  ctx.fillStyle = '#14532d'; ctx.font = `${Math.round(R * 0.24)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  { const tw = ctx.measureText(o.screen || '').width; if (tw > R * 0.76) ctx.font = `${Math.round(R * 0.24 * R * 0.76 / tw)}px ${JUA}`; }
  ctx.fillText(o.screen || '', R * 0.475, -R * 1.41);
  // 몸통 앞면
  shadowOn(ctx, R * 0.12, R * 0.05);
  ctx.fillStyle = lg(ctx, 0, -R * 0.66, 0, 0, [[0, K[0]], [1, K[1]]]);
  ctx.beginPath(); ctx.moveTo(-R * 0.9, -R * 0.64); ctx.lineTo(R * 0.9, -R * 0.64); ctx.lineTo(R, 0); ctx.lineTo(-R, 0); ctx.closePath(); ctx.fill(); shadowOff(ctx);
  // 윗면
  ctx.fillStyle = lg(ctx, 0, -R * 0.82, 0, -R * 0.64, [[0, K[2]], [1, K[3]]]);
  ctx.beginPath(); ctx.moveTo(-R * 0.82, -R * 0.82); ctx.lineTo(R * 0.82, -R * 0.82); ctx.lineTo(R * 0.9, -R * 0.64); ctx.lineTo(-R * 0.9, -R * 0.64); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4b5563'; ctx.fillRect(-R * 0.74, -R * 0.815, R * 0.38, R * 0.025);   // 영수증 틈
  // 스캐너 유리 + 빨간 빛 (벨트 계산대는 스캐너가 벨트 끝에 있다)
  if (!(o.lv > 1)) {
  ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.moveTo(-R * 0.74, -R * 0.77); ctx.lineTo(-R * 0.1, -R * 0.77); ctx.lineTo(-R * 0.08, -R * 0.67); ctx.lineTo(-R * 0.8, -R * 0.67); ctx.closePath(); ctx.fill();
  const fl = o.flash || 0, pulse = 0.5 + 0.5 * Math.sin(t * 8);
  ctx.strokeStyle = `rgba(255,${Math.round(40 + 120 * fl)},${Math.round(40 + 120 * fl)},${0.55 + 0.25 * pulse + 0.2 * fl})`; ctx.lineWidth = R * (0.025 + 0.03 * fl);
  ctx.beginPath(); ctx.moveTo(-R * 0.74, -R * 0.72); ctx.lineTo(-R * 0.12, -R * 0.72); ctx.stroke();
  if (fl > 0) { ctx.save(); ctx.globalAlpha = fl * 0.6; ctx.fillStyle = rg(ctx, -R * 0.45, -R * 0.75, 0, -R * 0.45, -R * 0.75, R * 0.7, [[0, 'rgba(255,60,60,0.9)'], [1, 'rgba(255,60,60,0)']]); ell(ctx, -R * 0.45, -R * 0.75, R * 0.7, R * 0.45); ctx.fill(); ctx.restore(); }
  }
  // 버튼
  const cols = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#a78bfa', '#f472b6'];
  for (let i = 0; i < 6; i++) { const bx = R * (0.06 + (i % 3) * 0.25), by = -R * (0.795 - Math.floor(i / 3) * 0.075); ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.roundRect(bx, by, R * 0.2, R * 0.055, R * 0.02); ctx.fill(); }
  // 앞면 장식 줄
  ctx.fillStyle = K[4]; ctx.fillRect(-R * 0.91, -R * 0.52, R * 1.82, R * 0.05);
  // 돈 서랍 (열리면 앞으로 나오며 칸과 동전이 보인다)
  const k = o.drawer || 0, dy = k * R * 0.22, ds = 1 + k * 0.08;
  ctx.fillStyle = 'rgba(40,30,20,0.55)'; ctx.fillRect(-R * 0.82, -R * 0.38, R * 1.64, R * 0.32);
  ctx.save(); ctx.translate(0, dy); ctx.scale(ds, ds);
  if (k > 0.05) {
    const th = k * R * 0.26;
    ctx.fillStyle = lg(ctx, 0, -R * 0.36 - th, 0, -R * 0.36, [[0, '#374151'], [1, '#6b7280']]);
    ctx.beginPath(); ctx.moveTo(-R * 0.8, -R * 0.36); ctx.lineTo(-R * 0.74, -R * 0.36 - th); ctx.lineTo(R * 0.74, -R * 0.36 - th); ctx.lineTo(R * 0.8, -R * 0.36); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1f2937'; ctx.lineWidth = R * 0.02;
    for (let i = 1; i < 4; i++) { const xx = -R * 0.8 + i * R * 0.4; ctx.beginPath(); ctx.moveTo(xx, -R * 0.36); ctx.lineTo(xx * 0.93, -R * 0.36 - th); ctx.stroke(); }
    const cnt = [0, 0, 0, 0];   // 칸: 천 원 · 오천 원 · 만 원 · 오만 원
    (o.bills || []).forEach(v => {
      const slot = v >= 50000 ? 3 : v >= 10000 ? 2 : v >= 5000 ? 1 : 0, k2 = cnt[slot]++; if (k2 > 5) return;
      const st = BILL_STYLE[v] || BILL_STYLE[1000], cx = -R * 0.6 + slot * R * 0.4, cy = -R * 0.36 - th * 0.4 - k2 * R * 0.025;
      ctx.fillStyle = st.ink; ctx.fillRect(cx - R * 0.16, cy - R * 0.03, R * 0.32, R * 0.07);
      ctx.fillStyle = st.base[1]; ctx.fillRect(cx - R * 0.16, cy - R * 0.045, R * 0.32, R * 0.07);
    });
  }
  ctx.fillStyle = lg(ctx, 0, -R * 0.36, 0, -R * 0.06, [[0, K[5]], [1, K[6]]]); ctx.beginPath(); ctx.roundRect(-R * 0.8, -R * 0.36, R * 1.6, R * 0.3, R * 0.04); ctx.fill();
  ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.roundRect(-R * 0.18, -R * 0.24, R * 0.36, R * 0.06, R * 0.03); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// 말풍선: 물건 그림(담은 것 ✔) + 글자, 또는 하트
function drawBubble(ctx, L, x, y, icons, label, heart, popK, t) {
  const ir = L.S * (L.land ? 0.12 : 0.13), n = icons.length, cols = n > 3 ? 3 : n, rows = Math.ceil(n / cols) || 1, gap = ir * 2.5, up = (rows - 1) * ir * 2.2;   // 4개부터는 세 개씩 두 줄 (유나를 가리지 않게)
  const bw = heart ? ir * 3.4 : Math.max(cols * gap + ir * 0.8, label.length > 4 ? ir * 5.2 : ir * 3), bh = ir * 3.2;
  let bx = x, flip = false;
  if (bx + bw > L.W - 8) { bx = x - L.S * 0.76 - bw; flip = true; }
  const by = y;
  ctx.save(); ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(popK, popK); ctx.translate(-(bx + bw / 2), -(by + bh / 2));
  shadowOn(ctx, 12, 4, 'rgba(0,0,0,0.18)'); ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.roundRect(bx, by - up, bw, bh + up, bh * 0.35); ctx.fill();
  ctx.beginPath();
  if (flip) { ctx.moveTo(bx + bw - bh * 0.25, by + bh * 0.7); ctx.lineTo(bx + bw + bh * 0.22, by + bh * 1.05); ctx.lineTo(bx + bw - bh * 0.5, by + bh * 0.95); }
  else { ctx.moveTo(bx + bh * 0.25, by + bh * 0.7); ctx.lineTo(bx - bh * 0.22, by + bh * 1.05); ctx.lineTo(bx + bh * 0.5, by + bh * 0.95); }
  ctx.fill(); shadowOff(ctx);
  if (heart) drawHeart(ctx, bx + bw / 2, by + bh * 0.55, ir * 1.1 * (1 + Math.sin(t * 6) * 0.08), '#f472b6');
  else {
    icons.forEach((ic, i) => {
      const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), cx = bx + bw / 2 + (i % cols - (inRow - 1) / 2) * gap, cy = by - up + ir * 1.25 + row * ir * 2.2;
      drawGood(ctx, ic.id, cx, cy, ir, 0, ic.done ? 0.35 : 1);
      if (!ic.done) drawQty(ctx, cx + ir * 0.62, cy + ir * 0.62, ir * 0.72, ic.n);
      if (ic.done) { ctx.fillStyle = '#22c55e'; ell(ctx, cx + ir * 0.55, cy + ir * 0.5, ir * 0.42, ir * 0.42); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = ir * 0.14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + ir * 0.36, cy + ir * 0.52); ctx.lineTo(cx + ir * 0.5, cy + ir * 0.68); ctx.lineTo(cx + ir * 0.76, cy + ir * 0.34); ctx.stroke(); }
    });
    ctx.fillStyle = '#9a3412'; ctx.font = `${Math.round(ir * 0.75)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + bw / 2, by + ir * 2.75);
  }
  ctx.restore();
  return { x0: bx - 10, x1: bx + bw + 10, y0: by - up - 10, y1: by + bh + 10 };
}

// 손님·유나는 작은 그림판에 1초 10번쯤만 새로 그려 두고 복사한다 (손님이 많아도 가볍게). 원점 = 발
function drawSprite(ctx, g, key, x, y, w, h, t, every, paint) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.ceil(w * 1.15 * dpr), ch = Math.ceil(h * 1.12 * dpr); let s = g.spr.get(key);
  if (!s) { s = { cv: document.createElement('canvas'), t: -9, sz: 0 }; g.spr.set(key, s); }
  if (t - s.t >= every || t < s.t || Math.abs(s.sz - w) > w * 0.04) { if (s.cv.width < cw || s.cv.height < ch) { s.cv.width = Math.ceil(cw * 1.15); s.cv.height = Math.ceil(ch * 1.15); } const c = s.cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s.cv.width, s.cv.height); c.setTransform(dpr, 0, 0, dpr, s.cv.width / 2, s.cv.height - h * 0.08 * dpr); paint(c); s.t = t; s.sz = w; }
  const k = w / s.sz / dpr; ctx.drawImage(s.cv, x - s.cv.width * k / 2, y - (s.cv.height - h * 0.08 * dpr) * k, s.cv.width * k, s.cv.height * k);
}
const drawGuest = (ctx, g, c, S, t, happy, mouth) => c.cls ? drawFriend(ctx, c.id, S, t, { walk: c.state === 'walk' ? c.wt : c.state === 'enter' || c.state === 'exit' ? t : null, dir: c.dir, happy }) : drawSprite(ctx, g, c.uid, 0, 0, S * 1.5, S * 1.55, t, mouth || happy ? 0.05 : 0.11, (p) => GUEST_FN[c.id](p, S, t, happy, mouth));
// 셀프계산대 한 대: 화면·바구니·찍는 물건·봉투
function drawKiosk(ctx, g, L, i, t) {
  const at = g.kiosk[i], c = at && at.state === 'kiosk' ? at : null, w = L.kw, x = L.kx[i] * L.W, y = L.ky, r = w * 0.17;
  drawKioskTop(ctx, L, i, { on: !!c, ok: !!c && c.kst === 'ok', a: !c ? '' : c.kst === 'ok' ? '고맙습니다' : c.kst === 'pay' ? '카드 결제 중' : `${countOf(c, c.basket.slice(0, c.kn))}개 담음`, b: !c ? '' : fmtWon(c.kSum) }, t);
  if (!c) return;
  const n = c.basket.length, e = (t - c.kT) / KSCAN, k = e - Math.floor(e), cur = c.kst === 'scan' && e < n ? Math.floor(e) : -1, by = y - r * 0.4;
  drawBasket(ctx, x - w * 0.3, by, r, c.basket.map((id, j) => (cur >= 0 && j > cur ? id : null)), -1, c.qty);
  if (c.kn > 0) drawBag(ctx, x + w * 0.1, by, r, c.basket.slice(0, c.kn));
  if (cur >= 0) { const gx = x - w * 0.3 + w * 0.4 * easeOut(k), gy = by - r * 0.6 - Math.sin(k * Math.PI) * r * 0.9; drawGood(ctx, c.basket[cur], gx, gy, r * 0.5, k * 0.6); drawQty(ctx, gx + r * 0.5, gy + r * 0.3, r * 0.42, qtyIn(c, c.basket[cur])); }
  if (cur >= 0 && k > 0.4 && k < 0.6) { ctx.fillStyle = 'rgba(255,60,50,0.5)'; ctx.fillRect(x - w * 0.14, y + 1, w * 0.18, 2.5); }
}

// ─────────────────────────────── 화면 ───────────────────────────────
//  손님 c.state: enter(문에서 나옴) → walk ↔ pick(매대에서 혼자 고르기) → queue(줄 서기) → counter(계산) → walk(문으로) → exit
//  g.phase (아이가 할 일): none | ask(카운터 물건 건네기) | thanks | scan | pay | card | bye
const fromSave = (s) => ({ lv: s.lv, money: s.money, inv: s.inv, earned: s.earned, spent: s.spent });
const between = ([a, b]) => a + Math.random() * (b - a);
const CLASS_FIRST = [35, 70], CLASS_EVERY = [240, 380], FRIEND_RATE = 0.1;   // 어린이집에서 다 같이 장 보러 오는 간격(초) · 친구 혼자 오는 비율
const makeGame = () => ({ ev: null, evT: between(EV_FIRST), evLast: [], classT: between(CLASS_FIRST), custs: [], uid: 0, lastGuest: null, nextSpawnT: 6,
  kiosk: [], promo: null, promoRest: -99, nextSelfT: 0.8, selfSaid: false, cook: false, tip: null,
  task: null, phase: 'none', phaseT: 0, t: 0, served: 0, fly: [], coinsOut: [], parts: [], ...fromSave(loadShop()), market: false, cam: null, camT: null, panT: -99, edge: '', marketSaid: false, total: 0, payIn: 0, lastSoldSay: -9,
  help: false, helpSaid: false, lastAct: 0, doorT: -9, doorUntil: -9,
  regT: -9, scanned: 0, scanFly: null, beepT: -9, receiptT: null, drawerOpen: false, drawerT: -9, coinsIn: 0, card: null, cardN: 0, termT: -9, payBy: 'cash',
  stackN: 5, bubble: null, L: null, spr: new Map(), cells: [], timers: [] });

// ── 🚚 도매 시장: 물건 그림은 가게와 같은 그림
function GoodPic({ id, size }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(size * dpr); cv.height = Math.round(size * dpr);
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, size, size); drawGood(c, id, size / 2, size / 2, size * 0.36);
  }, [id, size]);
  return <canvas ref={ref} style={{ width: size, height: size, display: 'block' }} />;
}
function MarketPanel({ ui, flash, onBuy, onFill, onClose }) {
  const [tab, setTab] = useState('fruit'), groups = groupsAt(ui.lv);
  const grp = groups.find(x => x.id === tab);
  const need = groups.filter(x => !x.premium).flatMap(x => x.items).reduce((a, id) => a + Math.max(0, stockMax(id) - (ui.inv[id] || 0)) * PRICE[id].buy, 0);
  const pill = (bg, color) => ({ fontFamily: JUA, fontSize: '1.05rem', background: bg, color, borderRadius: '16px', padding: '6px 12px', whiteSpace: 'nowrap' });
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'var(--canvas)', display: 'flex', flexDirection: 'column', padding: '12px', gap: '10px', overflowY: 'auto' }}>
      <style>{'@keyframes mkpopA{0%{transform:scale(1)}40%{transform:scale(1.08)}100%{transform:scale(1)}}@keyframes mkpopB{0%{transform:scale(1)}40%{transform:scale(1.08)}100%{transform:scale(1)}}'}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ fontFamily: JUA, fontSize: '1.6rem', color: 'var(--ink)', flex: 1, minWidth: '140px' }}>🚚 도매 시장</div>
        <div style={pill('#dcfce7', '#166534')}>💵 가진 돈 {fmtBig(ui.money)}</div>
        {need > 0 && <button onClick={onFill} style={{ border: 'none', borderRadius: '22px', minHeight: '50px', padding: '0 18px', background: '#2a74cc', color: '#fff', fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation' }}>빈자리 모두 채우기 {fmtWon(need)}</button>}
        <button onClick={onClose} style={{ border: 'none', borderRadius: '22px', minHeight: '50px', padding: '0 18px', background: '#16a34a', color: '#fff', fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation' }}>마트로 돌아가기</button>
      </div>
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        {groups.map(gp => {
          const empty = gp.premium ? 0 : gp.items.filter(id => (ui.inv[id] || 0) <= 0).length;
          return <button key={gp.id} onClick={() => setTab(gp.id)} style={{ border: 'none', borderRadius: '18px', minHeight: '46px', padding: '0 16px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', touchAction: 'manipulation', background: tab === gp.id ? gp.color : '#ffffff', color: tab === gp.id ? '#ffffff' : '#57534e', boxShadow: '0 4px 10px -8px rgba(0,0,0,0.5)' }}>{gp.label}{empty ? ` 🔴${empty}` : ''}</button>;
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
        {grp.items.map(id => {
          const g = GOOD_BY_ID[id], p = PRICE[id], n = ui.inv[id] || 0, full = n >= stockMax(id), poor = ui.money < p.buy;
          const anim = flash && flash.id === id ? `${flash.n % 2 ? 'mkpopA' : 'mkpopB'} 0.35s` : 'none';
          return (
            <button key={id} onClick={() => onBuy(id)} style={{ border: n <= 0 && !grp.premium ? '3px solid #f87171' : '3px solid transparent', borderRadius: '20px', background: '#ffffff', padding: '8px 6px 10px', cursor: 'pointer', touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', fontFamily: JUA, boxShadow: '0 8px 16px -12px rgba(120,60,20,0.6)', opacity: full || poor ? 0.6 : 1, animation: anim }}>
              <GoodPic id={id} size={72} />
              <div style={{ fontSize: '1.2rem', color: '#44403c' }}>{g.name}</div>
              <div style={{ width: '84%', height: '10px', borderRadius: '5px', background: '#e7e5e4', overflow: 'hidden' }}><div style={{ width: `${n / stockMax(id) * 100}%`, height: '100%', background: n <= 3 && !grp.premium ? '#f59e0b' : '#22c55e' }} /></div>
              <div style={{ fontSize: '0.95rem', color: n <= 0 && !grp.premium ? '#dc2626' : '#78716c' }}>{n <= 0 ? (grp.premium ? '아직 없어요' : '매대가 비었어요!') : `매대에 ${n}개`}</div>
              <div style={{ fontSize: '1.35rem', color: '#1d4ed8' }}>{fmtWon(p.buy)}</div>
              <div style={{ marginTop: '4px', background: full ? '#a8a29e' : poor ? '#fca5a5' : '#2563eb', color: '#fff', borderRadius: '14px', padding: '6px 12px', fontSize: '1.05rem' }}>{full ? '꽉 찼어요' : poor ? '돈이 모자라요' : '💵 사기'}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// 🎈 판촉 행사 고르기: 손님이 얼마나 많이 오는지 그림(동물 얼굴 수)으로 보여 준다
function PromoPanel({ lv, money, onOk, onClose }) {
  return (
    <div className="mx" onClick={onClose}>
      <div role="dialog" aria-label="판촉 행사" className="is-promo" onClick={(e) => e.stopPropagation()}>
        <h3>무슨 행사를 열까요?</h3>
        <div className="mx-promos">{promosAt(lv).map(p => { const won = promoPrice(p, lv), ok = canPay(won, money); return <button key={p.id} className={`is-${p.id}`} onClick={() => onOk(p)}>
          <em>{p.icon}</em><strong>{p.name}</strong><span aria-label={`손님 ${p.stars}단계`}>{['🐰', '🐻', '🐼', '🦁', '🐵'].slice(0, p.stars * 2 - 1).join('')}</span><small className={ok ? '' : 'is-poor'}>{fmtWon(won)}</small></button>; })}</div>
        <p>행사를 하는 1분 동안 손님이 많이 와요. 진열대를 먼저 채워 두면 좋아요.</p>
        <div className="mx-btns"><button onClick={onClose}>나중에</button></div>
      </div>
    </div>
  );
}
// 행사 장식: 뒤쪽(풍선 다발 · 시식 직원) → 손님 → 맨 위(깃발 · 할인표 · 꽃가루)
const PARTY = ['#ff6b81', '#ffd43b', '#4dabf7', '#69db7c', '#b197fc', '#ff922b'];
function drawBalloon(ctx, x, y, r, col, x0, y0) {
  ctx.strokeStyle = 'rgba(90,100,120,0.55)'; ctx.lineWidth = Math.max(1, r * 0.05); ctx.beginPath(); ctx.moveTo(x, y + r * 1.15); ctx.quadraticCurveTo(x + r * 0.3, (y + y0) / 2, x0, y0); ctx.stroke();
  ctx.fillStyle = col; ell(ctx, x, y, r * 0.88, r * 1.05); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - r * 0.12, y + r * 1.2); ctx.lineTo(x + r * 0.12, y + r * 1.2); ctx.lineTo(x, y + r); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ell(ctx, x - r * 0.32, y - r * 0.42, r * 0.17, r * 0.28); ctx.fill();
}
function drawPromoBack(ctx, g, L, t) {
  const id = g.promo.id, S = L.S, pop = easeOut((t - g.promo.t0) / 0.6), y0 = L.isl.y0 + 4;
  const spots = L.islX.flatMap(([a, b]) => [a * L.W + S * 0.1, b * L.W - S * 0.1]);
  if (['balloon', 'onemore', 'fest'].includes(id)) spots.forEach((x, k) => [0, 1, 2, 3].forEach(i => drawBalloon(ctx, x + (i - 1.5) * S * 0.16 + Math.sin(t * 1.3 + i + k) * S * 0.03, y0 - S * (0.62 + (i % 2) * 0.2) * pop + Math.sin(t * 1.7 + i * 2) * S * 0.02, S * 0.105, PARTY[(i + k * 2) % 6], x, y0)));
  if (['box', 'harvest', 'gift'].includes(id)) spots.forEach((x, i) => { ctx.save(); ctx.translate(x, y0); ctx.scale(pop, pop); drawPromoStand(ctx, id, 0, 0, S * 0.95, t, i, drawGood); ctx.restore(); });
  if (id === 'show') { tasters(L).forEach((x, k) => { ctx.save(); ctx.translate(x, L.backY - S * 0.04); ctx.scale(pop, pop); drawStage(ctx, 0, 0, S, t, k, (c, z, tt, i) => GUEST_FN[['rabbit', 'bear', 'penguin', 'fox'][i]](c, z, tt, true, 0.2)); ctx.restore(); }); return; }
  if (id !== 'taste') return;
  // 시식: 엄마·아빠가 입구에서 걸어 들어와 조리대 뒤에서 굽고, 지나가던 손님이 앞에 멈추면 하나씩 건넨다 (건네는 때는 moveCusts 의 g.promo.give)
  tasters(L).forEach((x1, k) => {
    const who = k ? 'dad' : 'mom', m = S * 0.98, s = m * (k ? 1.8 : 1.66), x0 = L.W * 0.05, el = t - g.promo.t0, dur = 1.2 + (x1 - x0) / (S * PARENT_V), on = clamp01(el / dur), walk = on < 1;
    const x = x0 + (x1 - x0) * on, y = L.backY - S * 0.1, food = tasteFood(g.lv, k), gv = g.promo.give && g.promo.give[k], q = gv ? (t - gv.t) / 1.2 : 2, giving = !walk && q < 1, ext = giving ? Math.min(1, Math.sin(q * Math.PI) * 1.3) : 0, dir = walk ? 1 : giving ? gv.dir : k ? -1 : 1;
    const fr = walk ? Math.floor((x - x0) / (m * 1.08) * 8) % 8 : giving ? 14 + Math.round(ext * 5) : (t + k * 1.7) % 3.6 < 0.14 ? 13 : 8 + Math.floor((t + k) * 1.4) % 5, r = m * 0.058;
    drawParent(ctx, who, fr, x, y, m, dir, (px, py) => [0, 1, 2].forEach(i => drawTaste(ctx, food, px + (i - 0.8) * r * 1.5, py - r * 0.6, r * 0.8, true)), giving ? (hx, hy) => drawTaste(ctx, food, hx, hy - r * 0.8, r, true) : null);
    drawBooth(ctx, x1, L.backY - S * 0.04, S, t, { lv: g.lv, k, pop: easeOut((el - 0.2) / 0.6), on: !walk });
  });
}
const PARENT_V = 1.25;   // 걷는 빠르기 (손님 키 배수/초)
const tasters = (L) => L.islX.map(([a, b]) => (a + b) / 2 * L.W);
function drawPromoTop(ctx, g, L, t) {
  const S = L.S, fest = g.promo.id === 'fest', more = g.promo.id === 'onemore', pop = easeOut((t - g.promo.t0) / 0.6);
  const n = Math.round(L.W / (S * 0.2)), w = L.W / n, y = L.ceil, signs = L.lv === 2 ? [L.W - L.W0 / 2] : L.W > L.W0 ? [L.W0 / 2, L.W - L.W0 / 2] : [L.W / 2]; for (let i = 0; i < n; i++) { if (signs.some(q => Math.abs((i + 0.5) * w - q) < (L.fasc - L.ceil) * 2.1)) continue; const sag = Math.sin((i % 6 + 0.5) / 6 * Math.PI) * S * 0.03, h = S * 0.12 * pop; ctx.fillStyle = PARTY[i % 6]; ctx.beginPath(); ctx.moveTo(i * w, y + sag); ctx.lineTo((i + 1) * w, y + sag); ctx.lineTo((i + 0.5) * w + Math.sin(t * 2 + i) * 2, y + sag + h); ctx.fill(); }   // 깃발 줄
  if (fest || more) L.islX.forEach(([a, b]) => [0.2, 0.8].forEach((q, i) => {   // 할인표
    const x = (a + (b - a) * q) * L.W, cy = (L.isl.y1 + L.isl.y2) / 2, r = S * 0.13 * (1 + Math.sin(t * 5 + i) * 0.06); ctx.save(); ctx.translate(x, cy); ctx.rotate(-0.15); ctx.fillStyle = more ? '#e8590c' : '#e03131'; ctx.beginPath(); for (let k = 0; k < 24; k++) { const an = k / 24 * TAU, rr = k % 2 ? r : r * 1.2; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `${r * 0.8}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(more ? '+1' : '할인', 0, r * 0.05); ctx.restore(); }));
  const m = fest ? 46 : 22, x0 = g.cam || 0; for (let i = 0; i < m; i++) { const sp = 0.09 + (i * 37 % 10) * 0.008, k = (t * sp + i * 0.618) % 1, x = x0 + ((i * 0.381) % 1) * L.W0 + Math.sin(t * 1.5 + i) * S * 0.08; ctx.save(); ctx.globalAlpha = k > 0.8 ? (1 - k) * 5 : 0.9; ctx.translate(x, L.fasc + k * L.H * 0.62); ctx.rotate(t * 2 + i); ctx.fillStyle = PARTY[i % 6]; ctx.fillRect(-S * 0.018, -S * 0.01, S * 0.036, S * 0.02); ctx.restore(); }   // 꽃가루
}

// 🏗️ 본점 넓히기: 지금과 다음 크기, 새로 들어올 물건
function WidePanel({ lv, money, onOk, onClose }) {
  const nx = MART_LV[lv + 1], add = unitsAt(lv + 1).slice(unitsAt(lv).length), ok = canPay(nx.price, money);
  const Plan = ({ k }) => <div className="mx-plan"><div style={{ width: `${[0, 45, 62, 80, 96][k]}%` }}>{unitsAt(k).map(u => <i key={u.id} style={{ background: u.color }} />)}</div><LvPic lv={k} /><b>{MART_LV[k].name}</b></div>;
  return (
    <div className="mx" onClick={onClose}>
      <div role="dialog" aria-label="마트 넓히기" onClick={(e) => e.stopPropagation()}>
        <h3>마트 넓히기</h3>
        <Plan k={lv} /><svg className="mx-down" viewBox="0 0 24 24"><path d="M4 9l8 8 8-8" /></svg><Plan k={lv + 1} />
        <p>진열대 2칸과 셀프계산대가 늘어나고, 손님이 더 많이 와요.</p>
        {add.map(u => <div key={u.id} className="mx-new"><b style={{ background: u.color }}>{u.name}</b>{u.items.slice(0, 6).map(id => <GoodPic key={id} id={id} size={46} />)}</div>)}
        <div className="mx-btns"><button onClick={onClose}>나중에</button><button className={ok ? 'is-buy' : ''} onClick={onOk}>{ok ? `넓히기 ${nx.price >= 1e8 ? fmtBig(nx.price) : `${(nx.price / 10000).toLocaleString('ko-KR')}만 원`}` : `${fmtWon(nx.price + RESERVE - money)} 더 모아요`}</button></div>
      </div>
    </div>
  );
}

// active=false: 다른 탭에 있는 동안. 소리·그림 없이 손님만 계속 움직인다 (셀프계산대는 돈을 벌고, 카운터 손님은 유나를 기다린다)
export default function ShopGame({ audio: engine, speak, active = true }) {
  const act = useRef(active); act.current = active;
  const audio = useRef(null);
  if (!audio.current) audio.current = new Proxy(engine, { get: (o, k) => { const v = o[k]; return typeof v === 'function' ? (...a) => (act.current ? v.apply(o, a) : undefined) : v; } });
  return <Mart audio={audio.current} speak={speak} active={active} act={act} />;
}
function Mart({ audio, speak, active, act }) {
  const canvasRef = useRef(null);
  const G = useRef(null);
  const [ui, setUi] = useState({ phase: 'none', guest: null, lines: '', cardSt: null, money: 0, inv: {}, earned: 0, spent: 0, market: false, lv: 1, edge: '', empty: 0, land: true, nc: 0 });
  const [flash, setFlash] = useState(null);
  const [back, setBack] = useState(0);   // 요리하고 돌아온 횟수 (화면이 부드럽게 이어지게)
  const [cook, setCook] = useState(null);   // 만들고 있는 주문 { menu, guest }
  const sync = () => {
    const g = G.current, c = g.task && g.task.c;
    setUi({ phase: g.phase, guest: c ? c.id : null, lines: g.phase === 'ask' && c ? c.want.lines.map(l => `${l.item}:${l.n}`).join(',') : '', cardSt: g.card ? g.card.state : null, money: g.money, inv: { ...g.inv }, earned: g.earned, spent: g.spent, market: g.market, lv: g.lv, edge: g.edge, ev: g.ev && g.ev.st !== 'out' ? g.ev.kind : null, promo: g.promo && g.promo.id, rest: g.t < g.promoRest, empty: groupsAt(g.lv).filter(x => !x.premium).flatMap(x => x.items).filter(id => g.inv[id] <= 0).length, land: g.L ? g.L.land : true, nc: g.custs.length });
  };
  const engineLost = () => { if (audio.graphicsLost) audio.graphicsLost(); };   // 그림이 지워질 때 소리 장치도 같이 죽는 일이 많다
  const persist = () => { const g = G.current; saveShop({ version: 2, lv: g.lv, money: g.money, inv: g.inv, earned: g.earned, spent: g.spent }); };
  const later = (fn, ms) => { const g = G.current; const id = setTimeout(() => { g.timers = g.timers.filter(x => x !== id); fn(); }, ms); g.timers.push(id); };
  const say = (text) => { if (speak && text && act.current && !G.current.cook) speak(text); };
  const talk = (c, sec) => { if (c) c.mouthUntil = G.current.t + sec; };
  const sparkle = (x, y, n) => { const g = G.current; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 120; g.parts.push({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, born: g.t, life: 0.6 }); } };
  const hearts = (x, y, n) => { const g = G.current; for (let i = 0; i < n; i++) g.parts.push({ kind: 'heart', x: x + (Math.random() - 0.5) * 80, y, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 60, born: g.t + i * 0.1, life: 2.2 }); };

  // ── 손님 들어오기 ──
  const openDoor = () => { const g = G.current; if (g.t > g.doorUntil + 0.4) g.doorT = g.t; g.doorUntil = g.t + 1.5; };
  // self = 셀프계산대로 가는 손님
  const promoOf = () => { const p = G.current.promo; return p ? PROMO_BY_ID[p.id] : null; };
  const limitOf = (self) => { const p = promoOf(), n = G.current.L.kx.length; return self ? n + COME_MORE[G.current.lv] + (p ? p.more : 0) : p ? 2 : 1; };
  const spawn = (self = false, who = null) => {   // who = 어린이집 친구·선생님 (셀프계산대로 간다)
    const g = G.current, L = g.L; if (!L || (!who && g.custs.filter(c => c.self === self).length >= limitOf(self))) return;
    if (!who && self && Math.random() < FRIEND_RATE) who = FR[Math.floor(Math.random() * 7)]; if (who && g.custs.some(c => c.id === who)) return;
    const ids = KITCHEN_GUESTS.filter(k => !k.party).map(k => k.id).filter(id => id !== g.lastGuest && (g.custs.length > 11 || !g.custs.some(c => c.id === id)));
    if (!ids.length) return;
    const pr = promoOf(), fast = pr ? pr.rate : 1, id = who || ids[Math.floor(Math.random() * ids.length)]; g.lastGuest = id;
    const v = makeVisit(id, self, g.lv, pr ? pr.big + bigRate(g.lv) - BIG_RATE : bigRate(g.lv), g.inv, pr ? pr.buy : 0); if (who) { v.big = false; v.steps = v.steps.slice(0, who === 'teacher' ? 4 : 2); }
    const c = { uid: ++g.uid, id, cls: !!who, self, way: [], steps: v.steps, step: 0, payBy: v.payBy, big: v.big, basket: [], qty: {}, askGot: [], want: v.ask, hasBk: false, bag: false, xf: L.doorX / L.W, txf: 0, yk: 0, tyk: 0, dep: Math.random(), dir: 1,
      state: 'enter', t0: g.t, wt: 0, goal: null, happyUntil: 0, mouthUntil: 0, bkOn: false, bkBack: false, bkT: -9, sadItem: null, sadT: 0, sadUntil: 0, px: L.doorX, py: L.laneY, sc: 1 };
    g.custs.push(c); openDoor();
    if (self) { g.nextSelfT = g.t + (4.5 + Math.random() * 4) * COME_RATE[g.lv] * fast; sync(); return; }
    audio.playXylophone(1318.5, 0.5); setTimeout(() => audio.playXylophone(1046.5, 0.6), 230);   // 딩동
    if (!g.task) { say(c.big ? VOICE.shopBig(GUEST_BY_ID[id]) : VOICE.shopWelcome(GUEST_BY_ID[id])); talk(c, 2.2); }
    g.nextSpawnT = g.t + (COUNTER_EVERY[0] + Math.random() * (COUNTER_EVERY[1] - COUNTER_EVERY[0])) * fast;
    sync();
  };
  const walkTo = (c, x, goal, yk = 1) => { 
    // 진열대 앞(뒤쪽 길)과 계산대 앞(앞쪽 길) 사이는 매대를 피해 빈 길(gaps)로 다닌다
    const L = G.current.L, tx = x / L.W, pts = [], up = c.yk < -0.3, to2 = yk < -0.3;
    if (up !== to2 && L.esc) {   // 어스필드: 에스컬레이터로 다른 층에 간다
      const E = up ? L.esc.dn : L.esc.up, A = E[0] / L.W, B = E[1] / L.W; if (up) pts.push([B, L.yk2], [A, 0.02]); else { if (c.yk > 0.45) { const gx = L.gaps.reduce((a, b) => (Math.abs(b - c.xf) < Math.abs(a - c.xf) ? b : a)); pts.push([gx, Math.min(c.yk, 1)], [gx, 0.05]); } pts.push([A, 0.02], [B, L.yk2]); }
      if (up && yk > 0.45) { const gx = L.gaps.reduce((a, b) => (Math.abs(b - A) + Math.abs(b - tx) < Math.abs(a - A) + Math.abs(a - tx) ? b : a)); pts.push([gx, 0.05], [gx, Math.min(yk, 1)]); }
      pts.push([tx, yk]); c.way = pts; c.state = 'walk'; [c.txf, c.tyk] = c.way.shift(); c.goal = goal; return;
    }
    const back = c.yk < 0.45;
    if (back !== yk < 0.45) { const gx = L.gaps.reduce((a, b) => (Math.abs(b - c.xf) + Math.abs(b - tx) < Math.abs(a - c.xf) + Math.abs(a - tx) ? b : a)); pts.push([gx, back ? 0.05 : Math.min(c.yk, 1)], [gx, back ? Math.min(yk, 1) : 0.05]); }
    pts.push([tx, yk]); c.way = pts; c.state = 'walk'; [c.txf, c.tyk] = c.way.shift(); c.goal = goal;
  };
  // 다 팔린 물건: 손님이 시무룩 + 말풍선 '다 팔렸어요'
  const soldOut = (c, id) => {
    const g = G.current;
    c.sadItem = id; c.sadT = g.t; c.sadUntil = g.t + 2.4; c.happyUntil = 0;
    audio.playFreq(330, 'triangle', 0.18, 0.3); setTimeout(() => audio.playFreq(247, 'triangle', 0.22, 0.3), 180);
    const free = g.phase === 'none' || (g.task && g.task.c === c);
    if (free && !c.self && g.t - g.lastSoldSay > 3) { g.lastSoldSay = g.t; say(VOICE.shopSoldOut(GOOD_BY_ID[id])); talk(c, 2.2); }
  };
  const leaveEmpty = (c) => {
    const g = G.current; c.sadUntil = Math.max(c.sadUntil, g.t + 1.5);
    if (g.phase === 'none' && !c.self) { say(VOICE.shopNothing()); talk(c, 1.8); }
    walkTo(c, g.L.stackX - g.L.S * 0.6 * 0.55, 'drop', 0.1);
  };
  const advance = (c) => {
    const g = G.current, L = g.L, s = c.steps[c.step];
    if (!c.hasBk) { walkTo(c, L.stackX - L.S * 0.6 * 0.55, 'grab', 0.1); return; }
    if (s) { const cell = g.cells.find(k => k.id === s.item); walkTo(c, cell ? cell.x + (Math.random() - 0.5) * cell.w * 0.2 : L.queueX, 'self', cell && cell.f2 ? L.yk2 : 0); return; }
    if (!c.basket.length && !c.want) { leaveEmpty(c); return; }
    if (c.self) { toKiosk(c); return; }
    if (!g.task) { g.task = { kind: 'counter', c }; walkTo(c, L.gx, 'counter'); } else walkTo(c, L.queueX - g.custs.filter(o => o !== c && (o.state === 'queue' || o.goal === 'queue')).length * L.S * 0.5, 'queue');
  };
  // ── 셀프계산대: 빈 자리로 가서 혼자 찍고, 카드로 내고, 봉투에 담아 간다 ──
  const toKiosk = (c) => {
    const g = G.current, L = g.L, i = L.kx.findIndex((_, k) => !g.kiosk[k]);
    if (i < 0) { if (c.state !== 'selfq') walkTo(c, L.W * L.selfQ - g.custs.filter(o => o !== c && (o.state === 'selfq' || o.goal === 'selfq')).length * L.S * 0.42, 'selfq', 0.95); return; }
    g.kiosk[i] = c; c.k = i; walkTo(c, L.kx[i] * L.W, 'kiosk', L.kyk);
  };
  const kioskStep = (c) => {
    const g = G.current, e = g.t - c.kT, n = c.basket.length;
    if (c.kst === 'scan') {
      const k = Math.min(n, Math.floor(e / KSCAN)); if (k > c.kn) { c.kn = k; c.kSum = wonOf(c, c.basket.slice(0, k)); audio.playFreq(1500, 'sine', 0.05, 0.08); }
      if (e > n * KSCAN + 0.2) { c.kst = 'pay'; c.kT = g.t; }
    } else if (c.kst === 'pay' && e > 0.8) {
      const was = g.money; c.kst = 'ok'; c.kT = g.t; c.happyUntil = g.t + 1.4; g.money += c.kSum; g.earned += c.kSum; persist();
      audio.playXylophone(1567.98, 0.25); g.parts.push({ kind: 'won', text: `+${fmtWon(c.kSum)}`, x: c.px, y: c.py - g.L.S * 1.25, vx: 0, vy: -26, born: g.t, life: 1.9 });
      if (g.phase === 'none' && Math.floor(g.money / MONEY_GOAL) > Math.floor(was / MONEY_GOAL)) cheer(300);
      sync();
    } else if (c.kst === 'ok' && e > 0.8) { c.kst = null; g.kiosk[c.k] = null; c.hasBk = false; c.bag = true; g.stackN = Math.min(8, g.stackN + 1); walkTo(c, g.L.doorX, 'door', 0); }
  };
  const arrived = (c) => {
    const g = G.current;
    if (c.goal === 'selfq') { c.state = 'selfq'; return; }
    if (c.goal === 'kiosk') {
      c.state = 'kiosk'; c.kst = 'scan'; c.kT = g.t; c.kn = 0; c.kSum = 0; c.dir = 1;
      if (!g.selfSaid && g.phase === 'none') { g.selfSaid = true; say(VOICE.shopSelf()); } return;
    }
    if (c.goal === 'self') {
      const s = c.steps[c.step];
      if (s && (g.inv[s.item] || 0) <= 0) { c.state = 'look'; c.t0 = g.t; soldOut(c, s.item); later(() => { c.step += 1; advance(c); }, 1100); return; }
      c.state = 'pick'; c.t0 = g.t; c.happyUntil = g.t + 1.0; later(() => selfPick(c), 180);
    }
    else if (c.goal === 'queue') c.state = 'queue';
    else if (c.goal === 'counter') startCounter(c);
    else if (c.goal === 'door') { c.state = 'exit'; c.t0 = g.t; openDoor(); }
    else if (c.goal === 'grab') {   // 문 옆 더미에서 빨간 장바구니 하나 집기
      c.state = 'grab'; c.t0 = g.t; c.happyUntil = g.t + 0.7;
      later(() => { c.hasBk = true; g.stackN = Math.max(0, g.stackN - 1); audio.playPopSound(); later(() => advance(c), 150); }, 220);
    } else if (c.goal === 'drop') {   // 장바구니는 더미에 돌려놓고, 산 물건은 봉투에
      c.state = 'grab'; c.t0 = g.t;
      later(() => { c.hasBk = false; c.bag = c.basket.length > 0; g.stackN = Math.min(8, g.stackN + 1); audio.playFreq(500, 'triangle', 0.08, 0.3); audio.playNoise(0.15, 0.15, 2500); later(() => walkTo(c, g.L.doorX, 'door', 0), 150); }, 220);
    }
  };
  const flyTo = (c, cell, ask) => {
    const g = G.current;
    const slot = c.basket.length + g.fly.filter(f => f.c === c).length;
    g.fly.push({ id: cell.id, n: ask ? 1 : qtyIn(c, cell.id), c, ask, slot, x0: cell.x, y0: cell.base - cell.h * 0.6, t0: g.t, dur: ask ? 0.65 : 0.42 });
  };
  // 손님이 혼자 고르기
  const selfPick = (c) => {
    const g = G.current, s = c.steps[c.step], cell = s && g.cells.find(k => k.id === s.item);
    if (!cell) { c.step += 1; advance(c); return; }
    if ((g.inv[cell.id] || 0) <= 0) { c.state = 'look'; soldOut(c, cell.id); later(() => { c.step += 1; advance(c); }, 1100); return; }
    const n = Math.min(s.n || 1, g.inv[cell.id]); c.qty[cell.id] = n;   // 모자라면 있는 만큼만
    g.inv[cell.id] -= n; persist(); sync();
    audio.playPopSound(); flyTo(c, cell, false);
  };
  const landItem = (f) => {
    const c = f.c;
    c.basket.push(f.id);
    const bk = basketPos(c);
    if (!f.ask) {
      audio.playXylophone(783.99 + c.basket.length * 120, 0.4); sparkle(bk.x, bk.y - bk.r * 0.4, 5);
      later(() => { c.step += 1; advance(c); }, 200);
      return;
    }
    c.askGot.push(f.id);
    const k = c.askGot.length;
    audio.playXylophone([523.25, 659.25, 783.99][k - 1] || 1046.5, 0.6);
    say(VOICE.shopCount(k)); sparkle(bk.x, bk.y - bk.r * 0.4, 8);
    if (k >= c.want.n) later(() => finishAsk(c), 750);
    sync();
  };

  // ── 계산대에서 부탁: "그리고 만두 한 개 주세요!" → 카운터 진열장에서 콕 → 계산대 위 바구니로 ──
  const asker = () => { const g = G.current; return g.task && g.task.kind === 'counter' && g.phase === 'ask' ? g.task.c : null; };
  const haveOf = (id) => { const g = G.current, c = asker(); if (!c) return 0; return c.askGot.filter(x => x === id).length + g.fly.filter(f => f.c === c && f.ask && f.id === id).length; };
  const nextWant = () => { const c = asker(), l = c.want.lines.find(x => haveOf(x.item) < x.n); return (l || c.want.lines[0]).item; };
  const sayAsk = (c) => {
    const w = c.want;
    say(VOICE.shopAsk(GOOD_BY_ID[w.item], w.n)); talk(c, 1.8);
  };
  const pick = () => {   // 말풍선·손님·'만들기' 버튼을 누르면 주문한 요리를 바로 만든다
    const g = G.current, c = asker(); if (!c) return;
    g.lastAct = g.t; if (c.askGot.length + g.fly.filter(f => f.c === c && f.ask).length >= c.want.n) return;
    audio.playPopSound(); startCook(nextWant(), c);
  };
  const finishAsk = (c) => {
    const g = G.current; if (g.phase !== 'ask') return;
    g.phase = 'thanks'; g.help = false;
    talk(c, 1.2); audio.playYum();   // 고맙다는 말은 요리를 건넬 때 했다
    c.happyUntil = g.t + 1.6; hearts(c.px, c.py - g.L.S * 1.1, 5);
    sync();
    later(() => startScan(c), 700);
  };

  // ── 계산대: 바구니를 올려놓음 → 하나씩 콕 삑 → 영수증 → 현금(서랍·동전) / 카드 ──
  const startCounter = (c) => {
    const g = G.current;
    g.task = { kind: 'counter', c }; c.state = 'counter'; c.bkOn = true; c.bkBack = false; c.bkT = g.t;
    g.belt = null; g.scanned = 0; g.scanFly = null; g.receiptT = null; g.card = null; g.coinsOut = []; g.coinsIn = 0; g.payIn = 0; g.total = 0; g.payBy = c.payBy;
    g.help = false; g.lastAct = g.t;
    if (g.drawerOpen) { g.drawerOpen = false; g.drawerT = g.t; }
    audio.playNoise(0.08, 0.2, 600);
    const wait = 500;
    if (c.want) {   // 카운터 물건도 달라고 한다
      g.phase = 'ask'; g.phaseT = g.t + wait / 1000; c.askGot = []; g.helpSaid = false;
      later(() => { if (g.phase === 'ask') { audio.playFreq(880, 'sine', 0.08, 0.3); g.lastAct = g.t; sayAsk(c); } }, wait);
      sync();
    } else startScan(c);
  };
  const startScan = (c) => {
    const g = G.current;
    if (!c.basket.length) {   // 살 게 하나도 없었다
      g.task = null; g.phase = 'none'; c.bkOn = false; c.bkBack = true; c.bkT = g.t; c.sadUntil = g.t + 1.8;
      say(VOICE.shopNothing()); talk(c, 1.8);
      later(() => walkTo(c, g.L.stackX - g.L.S * 0.6 * 0.55, 'drop', 0.1), 900); sync(); return;
    }
    g.belt = beltGeo(g.L) ? { n: 0, items: [], nextT: g.t + 0.5, want: false } : null;
    g.phase = 'scan'; g.phaseT = g.t; g.scanned = 0; g.lastAct = g.t; g.help = false;
    say(g.served < 3 ? VOICE.shopScan() : VOICE.shopScanShort()); talk(c, g.served < 3 ? 2.6 : 1.2);
    sync();
  };
  // 기다리다 지친 손님: 음식은 포기하고, 고른 물건만 셀프계산대에서 계산한다
  const giveUp = (c) => {
    const g = G.current, mine = g.task && g.task.c === c, hadFood = c.askGot.length > 0; c.want = null; c.self = true;
    if (mine) { g.belt = null; g.task = null; g.phase = 'none'; g.help = false; g.scanned = 0; c.bkOn = false; c.bkBack = true; c.bkT = g.t; g.nextSpawnT = Math.max(g.nextSpawnT, g.t + 12); }
    if (mine || g.phase === 'none') { say(hadFood ? VOICE.shopGiveUpPay() : VOICE.shopGiveUp()); talk(c, 2.6); }
    audio.playFreq(392, 'triangle', 0.16, 0.25);
    if (c.basket.length) toKiosk(c); else leaveEmpty(c); sync();
  };
  const counterCust = () => { const g = G.current; return g.task && g.task.kind === 'counter' && g.task.c.state === 'counter' ? g.task.c : null; };
  const scanOne = () => {
    const g = G.current, c = counterCust();
    if (!c || g.phase !== 'scan' || g.scanFly || g.scanned >= c.basket.length || g.t - c.bkT < 0.45) return;
    g.lastAct = g.t;
    const b = g.belt, f = b && b.items[0]; if (b && !(f && f.ready)) { b.want = true; return; }   // 벨트: 물건이 아직 오는 중이면 도착하자마자 찍는다
    if (b) { b.items.shift(); b.want = false; }
    g.scanFly = { idx: c.basket.length - 1 - g.scanned, t0: g.t, beeped: false, x: f && f.x };
    audio.playPopSound();
  };
  const beep = () => {
    const g = G.current, L = g.L;
    g.scanned += 1; g.beepT = g.t;
    audio.playFreq(1760, 'square', 0.11, 0.18);
    { const c = counterCust(); say(VOICE.shopCount(c ? countOf(c, c.basket.slice(c.basket.length - g.scanned)) : g.scanned)); }   // 여러 개 산 물건은 한꺼번에 센다
    const B = beltGeo(L), [sx, sy] = B ? [B.gx, B.y - B.r] : regScanPos(L.px, L.counterY + L.d * 0.55, L.pr); sparkle(sx, sy, 5);
    sync();
  };
  const checkout = () => {
    const g = G.current, c = counterCust(); if (g.phase !== 'scan' || !c) return;
    g.total = wonOf(c, c.basket);
    say(VOICE.shopTotal(g.total)); talk(c, 1.6);
    if (g.payBy === 'card') { later(startCard, 1300); return; }
    g.receiptT = g.t;
    audio.playNoise(0.8, 0.12, 3500, 2);
    later(() => {
      g.drawerOpen = true; g.drawerT = g.t;
      audio.playXylophone(2093, 0.6); setTimeout(() => audio.playXylophone(2637, 0.5), 90);
      audio.playNoise(0.12, 0.25, 900);
      later(startPay, 300);
    }, 1000);
  };
  const startPay = () => {
    const g = G.current, c = counterCust(); if (g.phase !== 'scan' || !c) return;
    g.phase = 'pay'; g.phaseT = g.t; c.happyUntil = g.t + 1.6; g.help = false;
    audio.playYum(); hearts(g.L.gx, g.L.laneY - g.L.S * 1.1, 5);
    say(g.served < 3 ? VOICE.shopPay() : VOICE.shopPayShort()); talk(c, g.served < 3 ? 3.2 : 1.6);
    g.payIn = 0; g.coinsOut = billsFor(g.total).map((v, i) => ({ i, v, state: 'drop', t0: g.t + 0.6 + i * 0.3 }));
    sync();
  };
  const startCard = () => {
    const g = G.current, c = counterCust(); if (g.phase !== 'scan' || !c) return;
    g.phase = 'card'; g.phaseT = g.t; g.termT = g.t; c.happyUntil = g.t + 1.4; g.help = false;
    g.card = { state: 'drop', t0: g.t + 0.6, col: CARD_COLS[c.uid % CARD_COLS.length] };
    audio.playYum(); audio.playPopSound();
    say(g.cardN < 2 ? VOICE.shopCard() : VOICE.shopCardShort()); talk(c, g.cardN < 2 ? 2.8 : 1.2);
    g.cardN += 1;
    sync();
  };
  const tapCard = () => {
    const g = G.current, cd = g.card; g.lastAct = g.t;
    if (cd.state === 'wait') { cd.state = 'insert'; cd.t1 = g.t; audio.playFreq(900, 'sine', 0.06, 0.3); sync(); }
    else if (cd.state === 'ready') { cd.state = 'return'; cd.t1 = g.t; audio.playPopSound(); sync(); }
  };
  const cardIn = () => {
    const g = G.current, cd = g.card, c = counterCust();
    cd.state = 'proc'; cd.t1 = g.t;
    audio.playNoise(0.06, 0.3, 1500);
    [220, 440, 660].forEach(ms => later(() => audio.playFreq(1300, 'sine', 0.05, 0.25), ms));
    later(() => {
      cd.state = 'ok'; cd.t1 = g.t; g.regT = g.t; g.receiptT = g.t;
      g.money += g.total; g.earned += g.total; g.payIn = g.total; persist();   // 카드 결제도 가게 돈으로
      audio.playXylophone(1567.98, 0.6); setTimeout(() => audio.playXylophone(2093, 0.6), 160);
      audio.playNoise(0.8, 0.12, 3500, 2);
      say(VOICE.shopCardOk()); talk(c, 1.2);
      const L = g.L; sparkle(L.bx + L.br * 0.3, L.counterY - L.br * 0.2, 10);
      sync();
      later(() => { cd.state = 'ready'; cd.t1 = g.t; audio.playFreq(700, 'triangle', 0.08, 0.3); sync(); }, 900);
    }, 900);
    sync();
  };
  const cardBack = () => {
    const g = G.current, c = counterCust(); g.card.state = 'gone';
    if (!c) return;
    c.happyUntil = g.t + 2; audio.playYum(); hearts(g.L.gx, g.L.laneY - g.L.S * 1.1, 6);
    g.served += 1;
    const full = goalHit();
    if (full) cheer(300);
    endCounter(c, full ? 3300 : 450);
    sync();
  };
  const takeCoin = (coin) => {
    const g = G.current; g.lastAct = g.t;
    coin.state = 'fly'; coin.t1 = g.t;
    audio.playFreq(1400, 'sine', 0.06, 0.3);
  };
  const coinIn = (coin) => {
    const g = G.current, L = g.L;
    coin.state = 'done';
    g.money += coin.v; g.earned += coin.v; g.payIn += coin.v; persist();
    g.regT = g.t; g.coinsIn += 1;
    audio.playXylophone(1567.98, 0.55); setTimeout(() => audio.playXylophone(2093, 0.45), 70);
    const got = g.coinsOut.filter(c => c.state === 'done').length;
    say(VOICE.shopBill(coin.v));
    { const [dx, dy] = regDrawerPos(L.px, L.counterY + L.d * 0.55, L.pr, 1); sparkle(dx, dy, 6); }
    sync();
    if (got >= g.coinsOut.length) finishOrder();
  };
  const goalHit = () => { const g = G.current; return Math.floor(g.money / MONEY_GOAL) > Math.floor((g.money - g.total) / MONEY_GOAL); };
  const cheer = (ms) => later(() => { const g = G.current, L = g.L; audio.playFanfare(); say(VOICE.shopPiggy()); g.regT = g.t; hearts(L.px, L.counterY - L.pr, 10); sparkle(L.px, L.counterY - L.pr, 16); }, ms);
  const finishOrder = () => {
    const g = G.current, c = counterCust(); g.served += 1;
    const full = goalHit();
    later(() => { g.drawerOpen = false; g.drawerT = g.t; audio.playFreq(330, 'triangle', 0.1, 0.4); audio.playNoise(0.1, 0.25, 700); }, 450);
    if (full) cheer(900);
    if (c) endCounter(c, full ? 3800 : 650);
  };
  // 계산 끝: 바구니를 다시 들고 인사 → 문으로
  const endCounter = (c, wait) => {
    const g = G.current;
    later(() => {
      if (g.belt) { c.hasBk = false; c.bag = true; g.stackN = Math.min(8, g.stackN + 1); g.belt = null; }   // 벨트 계산대: 봉투에 담아 준 것을 들고 바로 나간다
      g.phase = 'bye'; g.phaseT = g.t; c.happyUntil = g.t + 2; c.bkOn = false; c.bkBack = true; c.bkT = g.t;
      say(VOICE.shopBye()); talk(c, 1.5); sync();
      later(() => { g.task = null; g.phase = 'none'; g.card = null; g.coinsOut = []; if (c.bag) walkTo(c, g.L.doorX, 'door', 0); else walkTo(c, g.L.stackX - g.L.S * 0.6 * 0.55, 'drop', 0.1); sync(); }, 900);
    }, wait);
  };

  // ── 🏫 어린이집에서 다 같이 장 보러 오기 · 🦝 도둑 · 🎅 산타 (martEvents.js) ──
  const classVisit = () => {
    const g = G.current, kids = FR.slice(0, 7).sort(() => Math.random() - 0.5).slice(0, 3); g.classT = between(CLASS_EVERY);
    audio.playXylophone(1046.5, 0.5); setTimeout(() => audio.playXylophone(1318.5, 0.5), 160); setTimeout(() => audio.playXylophone(1567.98, 0.5), 320); if (g.phase === 'none') say(VOICE.shopClass());
    ['teacher', ...kids].forEach((id, i) => later(() => spawn(true, id), i * 1100));
  };
  const evSay = (text) => { if (G.current.phase === 'none') say(text); };
  const startEvent = () => {
    const g = G.current, L = g.L, kind = g.evKind || pickEvent(g.evLast); g.evKind = null; g.evT = between(EV_EVERY); g.evLast = [kind, ...g.evLast].slice(0, 2);
    const at = g.cells.filter(k => !k.f2 && (g.inv[k.id] || 0) > 0 && !groupsAt(g.lv).some(x => x.premium && x.items.includes(k.id))); if (kind === 'thief' && !at.length) return;
    const x = kind === 'thief' ? at[Math.floor(Math.random() * at.length)].x : g.cam + L.W0 * 0.5;
    g.ev = { kind, st: 'in', xf: L.doorX / L.W, to: Math.max(L.S * 0.7, Math.min(L.W - L.S * 0.7, x)) / L.W, el: 0, w: 0, wt: 0, dir: 1, hit: 0, hits: 0, loot: [], gifts: [] }; g.ev.v = Math.max(L.S * 1.1, Math.abs(g.ev.to - g.ev.xf) * L.W / 3.6);
    openDoor(); if (kind === 'thief') [220, 262, 220, 175].forEach((f, i) => setTimeout(() => audio.playFreq(f, 'triangle', 0.16, 0.3), i * 190)); else [0, 150, 300, 600, 750, 900].forEach(ms => setTimeout(() => audio.playXylophone(2093, 0.45), ms));
    say(kind === 'thief' ? VOICE.shopThief() : VOICE.shopSanta()); sync();
  };
  const evLeave = (e, fast) => { const L = G.current.L; e.st = 'out'; e.to = L.doorX / L.W; e.v = Math.max(L.S * (fast ? 2.2 : 1.2), Math.abs(e.to - e.xf) * L.W / (fast ? 2.8 : 4)); sync(); };
  const stepEvent = (g, L, dt, hold) => {   // 이벤트의 시계는 매장을 보고 있을 때만 간다
    if (hold || !act.current) return;
    if ((g.classT -= dt) <= 0 && g.phase === 'none' && !g.ev) classVisit();
    const e = g.ev; if (!e) { if ((g.evT -= dt) <= 0 && g.phase === 'none' && !g.promo) startEvent(); return; }
    e.el += dt; e.hit = Math.max(0, e.hit - dt * 2.2);
    e.gifts = e.gifts.filter(f => { if (e.el - f.t0 < 0.9) return true; g.inv[f.id] = Math.min(stockMax(f.id), (g.inv[f.id] || 0) + f.n); persist(); audio.playXylophone(1046.5 + f.k * 130, 0.4); sparkle(f.x, f.y, 6); sync(); return false; });
    const px = e.xf * L.W; if (e.st !== 'work' && e.hit < 0.35) {
      const d = e.to * L.W - px, v = e.v * dt; if (Math.abs(d) > 1) e.dir = Math.sign(d); e.wt += dt;
      if (Math.abs(d) <= v) {
        e.xf = e.to; if (e.st === 'in') { e.st = 'work'; e.dir = 1; } else {
          if (e.loot.length) { let n = 0; e.loot.forEach(l => { const k = Math.min(l.n, g.inv[l.id] || 0); g.inv[l.id] = (g.inv[l.id] || 0) - k; n += k; }); persist(); if (n) g.parts.push({ kind: 'won', text: `물건 ${n}개를 잃었어요`, col: '#c0362c', x: Math.max(L.S * 1.2, Math.min(L.W - L.S * 1.2, px)), y: L.backY - L.S * 1.2, vx: 0, vy: -18, born: g.t, life: 2.6 }); evSay(VOICE.shopThiefGone()); }
          if (g.phase === 'none' && L.W > L.W0) g.camT = L.W - L.W0; openDoor(); g.ev = null; sync(); return;
        }
      } else e.xf += Math.sign(d) * v / L.W;
    }
    if (e.st === 'work') {
      e.w += dt;
      if (e.kind === 'thief') {
        if (e.w > THIEF_WAIT) {   // 시간이 다 됐다: 가까운 물건부터 자루에 담아 달아난다. 문을 나가기 전에 쫓아내면 되찾는다
          e.loot = g.cells.filter(k => !k.f2 && (g.inv[k.id] || 0) > 0 && !groupsAt(g.lv).some(x => x.premium && x.items.includes(k.id))).sort((a, b) => Math.abs(a.x - px) - Math.abs(b.x - px)).slice(0, THIEF_KINDS).map(k => ({ id: k.id, n: Math.min(THIEF_N, g.inv[k.id]) }));
          audio.playNoise(0.3, 0.3, 1200); evLeave(e, true);
        } else if (Math.floor(e.w / 1.2) !== e.tick) { e.tick = Math.floor(e.w / 1.2); audio.playFreq(e.w > THIEF_WAIT * 0.6 ? 392 : 294, 'triangle', 0.07, 0.18); }
      } else if (e.given ? e.w > e.given + 2.6 : e.w > SANTA_WAIT) { evSay(VOICE.shopSantaBye()); evLeave(e, false); }
    }
    if (g.phase === 'none' && L.W > L.W0 && !(drag.current && drag.current.on)) { const x = e.xf * L.W; if (x < g.cam + L.S || x > g.cam + L.W0 - L.S) g.camT = Math.max(0, Math.min(L.W - L.W0, x - L.W0 / 2)); }
  };
  const tapEvent = (x, y) => {
    const g = G.current, L = g.L, e = g.ev; if (!e || Math.abs(x - e.xf * L.W) > L.S * 0.62 || y < L.backY - L.S * 1.75 || y > L.backY + L.S * 0.2) return false;
    if (e.kind === 'thief') {
      if (e.beat) return false;
      e.hits += 1; e.hit = 1; audio.playPopSound(); audio.playFreq(700 + e.hits * 180, 'square', 0.09, 0.2); sparkle(e.xf * L.W, L.backY - L.S * 0.85, 9);
      if (e.hits >= THIEF_HITS) { e.beat = true; e.loot = []; audio.playFanfare(); evSay(VOICE.shopThiefOk()); g.custs.forEach(c => { c.happyUntil = g.t + 2.4; hearts(c.px, c.py - L.S * c.sc * 1.1, 2); }); evLeave(e, true); }
      return true;
    }
    if (e.st === 'out' || e.given) { hearts(e.xf * L.W, L.backY - L.S * 1.5, 3); audio.playPopSound(); return true; }
    e.st = 'work'; e.given = Math.max(0.01, e.w); e.happy = true; audio.playFanfare();
    const ids = groupsAt(g.lv).filter(q => !q.premium).flatMap(q => q.items).filter(id => (g.inv[id] || 0) < stockMax(id)).sort((a, b) => (g.inv[a] || 0) - (g.inv[b] || 0)).slice(0, SANTA_KINDS), sx = e.xf * L.W;
    e.gifts = ids.map((id, k) => { const cell = g.cells.find(q => q.id === id); return { id, k, n: SANTA_N, t0: e.el + 0.25 + k * 0.16, x0: sx - L.S * 0.42, y0: L.backY - L.S * 0.6, x: cell ? cell.x : sx, y: cell ? cell.base - cell.h * 0.5 : L.backY - L.S * 2.4 }; });
    if (!ids.length) { g.money += 30000; g.earned += 30000; persist(); g.parts.push({ kind: 'won', text: `+${fmtWon(30000)}`, x: sx, y: L.backY - L.S * 1.7, vx: 0, vy: -26, born: g.t, life: 2.2 }); }
    hearts(sx, L.backY - L.S * 1.5, 6); evSay(ids.length ? VOICE.shopSantaGift() : VOICE.shopSantaMoney()); sync(); return true;
  };
  const drawEvent = (ctx, g, L, t) => {
    const e = g.ev; if (!e) return; const S = L.S * 0.92, x = e.xf * L.W, y = L.backY + L.S * 0.05, th = e.kind === 'thief', walk = e.st === 'work' ? null : e.wt * (e.st === 'out' && th ? 16 : 8);
    ctx.fillStyle = 'rgba(30,30,40,0.2)'; ell(ctx, x, y, S * 0.4, S * 0.07); ctx.fill(); ctx.save(); ctx.translate(x, y); ctx.scale(e.dir || 1, 1);
    if (th) drawThief(ctx, S * 1.08, t, { walk, hit: e.hit, full: e.beat ? 0 : e.loot.length ? 1 : e.st === 'work' ? 0.25 + 0.6 * clamp01(e.w / THIEF_WAIT) : 0.2, run: e.st === 'out' }); else drawSanta(ctx, S, t, { walk, wave: e.st === 'work', happy: !!e.given && e.st === 'work', full: e.given ? 0.25 : 1 });
    ctx.restore();
  };
  const drawEventTop = (ctx, g, L, t) => {   // 남은 시간 · 손가락 · 날아가는 선물 (맨 위에)
    const e = g.ev; if (!e) return; const S = L.S, x = e.xf * L.W, top = L.backY - S * (e.kind === 'thief' ? 1.42 : 1.62), th = e.kind === 'thief';
    if ((th && !e.beat) || (!th && !e.given && e.st !== 'out')) {
      const r = S * 0.17, q = e.st === 'work' ? clamp01(e.w / (th ? THIEF_WAIT : SANTA_WAIT)) : e.st === 'out' ? 1 : 0; ctx.fillStyle = '#fff'; ell(ctx, x, top, r * 1.25, r * 1.25); ctx.fill(); ctx.strokeStyle = th ? '#c0362c' : '#2f8f57'; ctx.lineWidth = r * 0.16; ctx.stroke();
      if (th) { ctx.fillStyle = q > 0.6 ? '#e5484d' : '#f5a90f'; ctx.beginPath(); ctx.moveTo(x, top); ctx.arc(x, top, r, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - q)); ctx.fill(); for (let i = 0; i < THIEF_HITS; i++) { ctx.fillStyle = i < e.hits ? '#e5484d' : '#ffffff'; ell(ctx, x + (i - (THIEF_HITS - 1) / 2) * r * 0.95, top - r * 1.75, r * 0.34, r * 0.34); ctx.fill(); ctx.strokeStyle = '#5a2430'; ctx.lineWidth = r * 0.1; ctx.stroke(); } }
      else { ctx.font = `${Math.round(r * 1.5)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎁', x, top + r * 0.08); }
      ctx.font = `${Math.round(S * 0.36)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', x + S * 0.22, L.backY - S * 0.28 + Math.sin(t * 7) * S * 0.06);
    }
    e.gifts.forEach(f => { const k = (e.el - f.t0) / 0.9; if (k < 0) return; const kk = easeOut(k); drawGood(ctx, f.id, f.x0 + (f.x - f.x0) * kk, f.y0 + (f.y - f.y0) * kk - Math.sin(clamp01(k) * Math.PI) * S * 0.9, S * 0.17, k * 5); });
  };

  // 바구니 위치: 손에 든 모습 ↔ 계산대 위 (옮기는 중엔 사이)
  const handBk = (c) => { const L = G.current.L, S = L.S * c.sc; return { x: c.px + c.dir * S * (c.cls ? 0.36 : 0.4), y: c.py - S * (c.id === 'teacher' ? 0.46 : 0.24), r: S * (c.cls ? 0.22 : 0.26) }; };
  const counterBk = (c) => { const L = G.current.L, B = beltGeo(L); if (B) return c.bag ? { x: B.bag, y: L.counterY + L.d * 0.3, r: L.br * 0.72 } : { x: B.bk, y: L.counterY + L.d * 0.45 - L.br * 0.47, r: L.br * 0.86 }; return { x: L.bx, y: L.counterY + L.d * 0.45 - L.br * 0.55, r: L.br }; };
  const basketPos = (c) => {
    const g = G.current, k = easeOut((g.t - c.bkT) / 0.45);
    if (!c.bkOn && !c.bkBack) return handBk(c);
    const a = c.bkOn ? handBk(c) : counterBk(c), b = c.bkOn ? counterBk(c) : handBk(c);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * a.r * 0.8, r: a.r + (b.r - a.r) * k };
  };

  const openMarket = () => { const g = G.current; if (!g) return; g.market = true; audio.playPopSound(); if (!g.marketSaid) { g.marketSaid = true; say(VOICE.shopMarket()); } sync(); };
  const openMap = () => { const g = G.current; if (!g || g.cook) return; g.market = 'map'; audio.playPopSound(); say(VOICE.branchMap()); sync(); };
  const closeMarket = () => { const g = G.current; if (!g) return; g.market = false; audio.playPopSound(); sync(); };
  const buyGood = (id) => {
    const g = G.current; if (!g) return; const p = PRICE[id];
    if ((g.inv[id] || 0) >= stockMax(id)) { audio.playFreq(260, 'triangle', 0.14, 0.35); say(VOICE.shopShelfFull()); return; }
    if (g.money < p.buy) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); return; }
    g.money -= p.buy; g.spent += p.buy; g.inv[id] = (g.inv[id] || 0) + 1; persist();
    audio.playXylophone(1046.5, 0.4); setTimeout(() => audio.playXylophone(1318.5, 0.4), 90);
    say(VOICE.shopBuy(GOOD_BY_ID[id]));
    setFlash(f => ({ id, n: (f ? f.n : 0) + 1 })); sync();
  };
  // 빈자리를 있는 돈만큼 한 번에 채운다 (적게 남은 물건부터). 비싼 물건은 직접 골라서 산다
  const fillAll = () => {
    const g = G.current; if (!g) return; let n = 0; const ids = groupsAt(g.lv).filter(x => !x.premium).flatMap(x => x.items);
    for (;;) { const id = ids.filter(i => (g.inv[i] || 0) < stockMax(i) && PRICE[i].buy <= g.money).sort((a, b) => (g.inv[a] || 0) - (g.inv[b] || 0) || PRICE[a].buy - PRICE[b].buy)[0]; if (!id) break; g.money -= PRICE[id].buy; g.spent += PRICE[id].buy; g.inv[id] = (g.inv[id] || 0) + 1; n += 1; }
    if (!n) { audio.playFreq(220, 'triangle', 0.18, 0.35); const full = ids.every(i => (g.inv[i] || 0) >= stockMax(i)); say(full ? VOICE.shopShelfFull() : VOICE.shopNoMoney()); return; }
    persist(); audio.playYum(); say(VOICE.shopFill()); sync();
  };
  // 👩‍🍳 주문한 간식 만들기 → 요리 놀이 → 다 되면 계산대 바구니로
  const startCook = (id, c) => { const g = G.current; g.cook = true; g.market = true; g.cookAt = performance.now(); setCook({ menu: menuOf(id), guest: c.id }); };
  const endCook = (ok) => {
    const g = G.current; if (!g) return; g.cook = false; g.market = false; g.lastAct = Infinity; later(() => { g.lastAct = g.t; }, 400);   // 요리하는 동안 멈췄던 시계가 다시 갈 때까지 기다린다
    if (g.promo) g.promo.until += (performance.now() - g.cookAt) / 1000; setCook(null); setBack(b => b + 1);
    const c = asker();
    if (ok && c) { later(() => { c.happyUntil = g.t + 2.4; audio.playPopSound(); flyTo(c, { id: nextWant(), x: c.px, base: c.py - g.L.S * c.sc * 0.35, h: 0 }, true); }, 450); }   // 방금 받은 요리를 손님이 바구니에 넣는다
     else audio.playPopSound();
    sync();
  };
  // 본점 넓히기
  const openWide = () => { const g = G.current; if (!g || g.cook || g.lv >= LV_MAX) return; g.market = 'wide'; audio.playPopSound(); say(VOICE.shopWide()); sync(); };
  const doWide = () => {
    const g = G.current; if (!g || g.lv >= LV_MAX) return; const p = MART_LV[g.lv + 1].price;
    if (!canPay(p, g.money) || !pay(p)) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); return; }
    saveShop({ ...loadShop(), lv: g.lv + 1 }); resetAll();   // 배치가 바뀌므로 손님은 새로 받는다
    G.current.market = 'open'; sync();   // 개업식이 끝나면 다시 연다
  };
  const endShow = () => { const g = G.current; if (!g) return; g.market = false; g.lastAct = g.t; g.nextSelfT = g.t + 0.3; sync(); say(VOICE.shopWideOk(MART_LV[g.lv])); };
  // 판촉 행사
  const openPromo = () => {
    const g = G.current; if (!g || g.cook || g.promo) return;
    if (g.t < g.promoRest) { audio.playFreq(330, 'triangle', 0.14, 0.3); say(VOICE.shopPromoRest()); return; }
    g.market = 'promo'; loadParents(); audio.playPopSound(); say(VOICE.shopPromoAsk()); sync();
  };
  const doPromo = (p) => {
    const g = G.current, won = promoPrice(p, g.lv); if (!g || g.promo) return;
    if (!canPay(won, g.money) || !pay(won)) { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); return; }
    g.market = false; g.promo = { id: p.id, t0: g.t, until: g.t + p.sec }; g.nextSelfT = g.t + 0.8; g.nextSpawnT = Math.min(g.nextSpawnT, g.t + 2.5);
    audio.playFanfare(); say(VOICE.shopPromo(p)); sync();
  };
  const endPromo = () => { const g = G.current; g.promo = null; g.promoRest = g.t + PROMO_REST; if (g.phase === 'none') say(VOICE.shopPromoEnd()); audio.playFanfare(); sync(); later(sync, PROMO_REST * 1000 + 200); };
  // 넓은 매장 둘러보기
  const pan = (dir) => { const g = G.current; if (!g || !g.L) return; const max = g.L.W - g.L.W0; g.camT = Math.max(0, Math.min(max, (g.camT == null ? g.cam : g.camT) + dir * g.L.W0 * 0.6)); g.panT = g.t; audio.playPopSound(); };
  const promoBar = useRef(null);
  const drag = useRef(null);
  const onMove = (e) => {
    const g = G.current, d = drag.current; if (!g || !g.L || !d || d.id !== e.pointerId || g.L.W <= g.L.W0) return;
    if (!d.on && Math.abs(e.clientX - d.x) < 10) return;
    d.on = true; g.camT = null; g.panT = g.t; g.cam = Math.max(0, Math.min(g.L.W - g.L.W0, d.cam - (e.clientX - d.x)));
  };
  const onUp = () => { drag.current = null; };
  const resetAll = () => {
    const g = G.current; if (!g) return;
    g.timers.forEach(clearTimeout); g.timers = [];
    const fresh = makeGame(); fresh.L = g.L; fresh.t = g.t; fresh.promo = g.promo; fresh.promoRest = g.promoRest; fresh.nextSpawnT = g.t + 6; fresh.nextSelfT = g.t + 0.3; fresh.cardN = g.cardN; fresh.served = g.served; fresh.evT = Math.max(20, g.evT); fresh.evLast = g.evLast; fresh.classT = Math.max(15, g.classT);
    G.current = fresh; sync();
  };
  useEffect(() => { G.current = makeGame(); return () => { G.current.timers.forEach(clearTimeout); G.current.timers = []; }; }, []);
  // 유나의 방에서 쓴 돈을 바로 반영한다 (안 하면 다음 저장 때 쓴 돈이 되살아난다)
  useEffect(() => {
    const on = () => { const g = G.current, s = loadShop(); if (!g || (g.money === s.money && g.spent === s.spent && Object.keys(s.inv).every(k => s.inv[k] === g.inv[k]))) return; g.inv = s.inv; g.money = s.money; g.spent = s.spent; g.earned = s.earned; sync(); };
    window.addEventListener('bps-shop', on); return () => window.removeEventListener('bps-shop', on);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // 마트로 돌아오면 기다리던 손님이 다시 부탁한다
  const wasAway = useRef(false);
  useEffect(() => {
    if (!active) { wasAway.current = true; return undefined; }
    if (!wasAway.current) return undefined;
    wasAway.current = false; const g = G.current; g.lastAct = g.t; g.help = false; sync();
    const id = setTimeout(replay, 700); return () => clearTimeout(id);
  }, [active]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 터치 ──
  const custAt = (x, y) => {
    const g = G.current, L = g.L;
    return [...g.custs].sort((a, b) => b.py - a.py).find(c => c.state !== 'exit' && Math.abs(x - c.px) < L.S * c.sc * 0.42 && y > c.py - L.S * c.sc * 1.2 && y < c.py + 4);
  };
  const onDown = (e) => {
    const g = G.current; if (!g || !g.L) return;
    const rect = canvasRef.current.getBoundingClientRect(), x = e.clientX - rect.left + (g.cam || 0), y = e.clientY - rect.top, L = g.L;
    drag.current = { id: e.pointerId, x: e.clientX, cam: g.cam || 0, on: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    if (tapEvent(x, y)) return;
    if (g.phase === 'scan') {
      const c = counterCust(), bk = c && basketPos(c), rb = L.counterY + L.d * 0.55;
      const inBasket = bk && Math.abs(x - bk.x) < L.br * 1.25 && y > bk.y - L.br * 1.5 && y < bk.y + L.br * 0.8;
      if (g.belt) { const B = beltGeo(L); if (x > L.counterX && y > B.y - L.br * 1.7 && y < L.counterY + L.d * 1.3) { scanOne(); return; } }
      const inReg = x > L.yx - L.yS * 0.2 && y > rb - L.yS * 0.9 && y < rb + L.pr * 0.2;
      if (inBasket || inReg) { scanOne(); return; }
    } else if (g.phase === 'card') {
      const cd = g.card;
      if (cd && (cd.state === 'wait' || cd.state === 'ready') && cd.x != null && Math.hypot(x - cd.x, y - cd.y) < Math.max(L.br * 0.75, 50)) { tapCard(); return; }
    } else if (g.phase === 'pay') {
      let best = null, bd = 1e9;
      g.coinsOut.forEach(c => { if (c.state === 'wait' && Math.abs(x - c.x) < c.bw * 0.5 + 8 && Math.abs(y - c.y) < c.bh * 0.5 + 10) best = c; });
      if (!best) g.coinsOut.forEach(c => { if (c.state !== 'wait') return; const dd = Math.hypot(x - c.x, y - c.y); if (dd < Math.max(c.bw * 0.7, 46) && dd < bd) { bd = dd; best = c; } });
      if (best) { takeCoin(best); return; }
    }
    { const p = propAt(L); if (Math.abs(x - p.x) < p.h * 0.36 && y > p.y - p.h) { g.propT = g.t; audio.playXylophone(1318.5, 0.4); setTimeout(() => audio.playXylophone(1567.98, 0.4), 120); if (g.phase === 'none') say(VOICE.season(seasonOf())); return; } }
    const cust = custAt(x, y), cell = !cust && g.cells.find(k => Math.abs(x - k.x) < k.w / 2 && y > k.base - k.h && y < k.base + k.h * 0.28);
    if (cell) { g.tip = { cell, t0: g.t }; audio.playFreq(520 + cell.i * 25, 'sine', 0.08, 0.25); return; }
    const b = g.bubble;
    if (g.phase === 'ask' && b && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) { pick(); return; }
    const c = cust;
    if (c) {
      if (g.phase === 'ask' && asker() === c) { pick(); return; }
      c.happyUntil = g.t + (c.cls ? 2.2 : 1.2); audio.playPopSound(); hearts(c.px, c.py - L.S * c.sc * (c.id === 'teacher' ? 1.5 : 1.1), 3);
      if (c.cls && g.phase === 'none') say(c.id === 'teacher' ? VOICE.shopTeacher() : VOICE.shopFriend(FRIEND_BY_ID[c.id]));
    }
  };

  // ── 그림 루프 ──
  useEffect(() => {
    let raf = 0, away = 0, shown = null, cleared = false, wake = 0, seen = 0, lost = false; const onLost = () => { lost = true; }; window.addEventListener('bps-pics-lost', onLost);
    let last = performance.now(); const t0 = last;
    // 손님 움직이기. hold = 시장 보는 동안은 가게가 잠깐 멈춤
    const moveCusts = (g, L, t, dt, hold) => {
      if (hold) { g.nextSpawnT = Math.max(g.nextSpawnT, t + 2); g.nextSelfT = Math.max(g.nextSelfT, t + 1); g.custs.forEach(c => { if (c.state === 'kiosk') c.kT += dt; }); }
      if (t > g.nextSpawnT && g.custs.filter(c => !c.self).length < limitOf(false)) spawn();
      if (t > g.nextSelfT) spawn(true);
      if (g.promo) { if (hold) g.promo.until += dt; if (t > g.promo.until) endPromo(); }
      if (g.promo && g.promo.id === 'taste' && act.current) tasters(L).forEach((x, k) => {   // 엄마·아빠 옆을 지나는 손님이 한 입 맛본다
        const pr = g.promo, gv = (pr.give = pr.give || [])[k]; if (t - pr.t0 < 1.2 + (x - L.W * 0.05) / (L.S * PARENT_V) || (gv && t - gv.t < 2.5)) return;
        const c = g.custs.find(o => !o.tasted && o.yk < 0.35 && o.yk > -0.05 && o.state === 'walk' && Math.abs(o.px - x) < L.S * 0.42 && Math.abs(o.px - x) > L.S * 0.12); if (!c) return;
        c.tasted = true; c.state = 'taste'; c.tT = t; c.food = tasteFood(g.lv, k); pr.give[k] = { t, dir: Math.sign(c.px - x) || 1, n: gv ? gv.n + 1 : 0 }; later(() => { c.mouthUntil = G.current.t + 1; c.happyUntil = G.current.t + 1.4; hearts(c.px, c.py - L.S * c.sc * 1.1, 3); }, 550);
      });
      g.custs.forEach(c => {
        if (c.state === 'enter' && t - c.t0 >= 0.5) advance(c);
        else if (c.state === 'walk') {
          const depth = L.laneY - L.backY, dx = (c.txf - c.xf) * L.W, dy = (c.tyk - c.yk) * depth, dist = Math.hypot(dx, dy);
          const v = L.speed * WALK * L.W * (hold ? 0 : dt) * (0.7 + 0.3 * Math.max(0, c.yk));   // 멀리(매대 쪽) 갈수록 천천히 보이게
          if (dist <= v) { c.xf = c.txf; c.yk = c.tyk; if (c.way.length) [c.txf, c.tyk] = c.way.shift(); else arrived(c); }
          else { c.xf += dx / dist * v / L.W; c.yk += dy / dist * v / depth; if (Math.abs(dx) > 1) c.dir = Math.sign(dx); c.wt += dt * 1.35; }
        } else if (c.state === 'taste') { if (t - c.tT > 2.2) c.state = 'walk'; }
        else if (c.state === 'kiosk') kioskStep(c);
        else if (c.state === 'selfq') { if (L.kx.some((_, k) => !g.kiosk[k])) toKiosk(c); }
        else if (c.state === 'queue' && g.task) { if (!hold) { c.wq = (c.wq || 0) + dt; if (c.wq > WAIT_MAX * 1.2) giveUp(c); } }
        else if (c.state === 'counter' && g.task && g.task.c === c && (g.phase === 'ask' || g.phase === 'scan')) {   // 계산이 멈춰 있으면 기다리다 간다
          if (c.la !== g.lastAct) { c.la = g.lastAct; c.wq = 0; } else if (!hold) c.wq += dt;
          if (c.wq > (g.phase === 'ask' ? ASK_WAIT : WAIT_MAX) && !g.scanFly && !g.fly.some(f => f.c === c) && !(g.phase === 'scan' && g.scanned >= c.basket.length)) giveUp(c);
        }
        else if (c.state === 'queue' && !g.task) { g.task = { kind: 'counter', c }; walkTo(c, L.gx, 'counter'); }
      });
      const nBefore = g.custs.length;
      g.custs = g.custs.filter(c => !(c.state === 'exit' && t - c.t0 >= 0.7));
      if (g.custs.length !== nBefore) sync();
    };
    // 그리다가 오류가 나도 가게가 멈추지 않게: 날아가던 물건은 바로 담고 다음 화면부터 다시 그린다
    const loop = (now) => {
      try { frame(now); } catch (err) {
        console.error(err); const g = G.current, cv = canvasRef.current; if (cv) cv.width = 0;
        if (g) { const fl = g.fly; g.fly = []; fl.forEach(f => { try { landItem(f); } catch { /* 무시 */ } }); }
        if (act.current) raf = requestAnimationFrame(loop); else away = setTimeout(() => loop(performance.now()), 250);
      }
    };
    const frame = (now) => {
      const g = G.current, cv = canvasRef.current;
      if (g && !act.current) {   // 다른 탭: 1초에 네 번, 그림 없이
        if (!cleared) { cleared = true; clearPics(g, shown || cv); }
        const dt = Math.min(0.3, (now - last) / 1000); last = now; g.t = (now - t0) / 1000;
        if (g.L && !g.cook) {
          moveCusts(g, g.L, g.t, dt, false);
          g.fly = g.fly.filter(f => { if (g.t - f.t0 < f.dur) return true; landItem(f); return false; });
          g.parts = g.parts.filter(p => g.t - p.born < p.life);
        }
        away = setTimeout(() => loop(performance.now()), 250); return;
      }
      if (!g || !cv) { raf = requestAnimationFrame(loop); return; }
      if (cleared) { cleared = false; wake = now + 220; }   // 방금 떠나온 3D 화면이 메모리를 돌려줄 틈을 준 뒤 그린다
      if (now < wake) { last = now; raf = requestAnimationFrame(loop); return; }
      if (now - seen > 500) { seen = now; if (martLost()) { picsLost(); engineLost(); } }
      if (lost) { lost = false; clearPics(g, null); }   // 그림이 지워졌으면 모두 버리고 새로 그린다
      if (shown !== cv) { freeCanvas(shown); shown = cv; } cv.__g = g;   // 요리하고 돌아오면 화면이 새로 생긴다: 예전 것은 비운다
      const gap = now - last, dt = Math.min(0.05, gap / 1000); last = now; g.t = (now - t0) / 1000; const t = g.t;
      if (gap < 250 && gap > 0) { slow.ms += (gap - slow.ms) * 0.03; if (slow.ms < 27) slow.t = now; else if (now - slow.t > 2500 && slow.cap > 1.3) { slow.cap = slow.cap > 1.6 ? 1.6 : 1.3; keepQuality('mart', slow.cap > 1.3 ? 1 : 2); slow.t = now; slow.ms = 17; } }   // 계속 버벅이면 화질을 한 단계 낮춘다
      const dpr = Math.min(window.devicePixelRatio || 1, slow.cap), W0 = cv.clientWidth, H = cv.clientHeight;
      if (W0 > 0 && H > 0 && !g.cook) {
        if (cv.width !== Math.round(W0 * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W0 * dpr); cv.height = Math.round(H * dpr); }
        const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // 배경 그림이 비어도 잔상이 쌓이지 않게
        martName = MART_LV[g.lv].name; const L = martLayout(W0, H, g.lv), W = L.W; const wasLand = g.L && g.L.land; g.L = L;
        {   // 화면 위치: 유나가 할 일이 생기면 계산대로 돌아온다
          const max = W - W0, busy = g.phase !== 'none'; if (g.cam == null || g.camW !== W0) { g.cam = max; g.camW = W0; g.camT = null; }
          if (busy && (!g.wasBusy || t - g.panT > 7) && !(drag.current && drag.current.on)) g.camT = max; g.wasBusy = busy;
          if (g.camT != null) { g.cam += (g.camT - g.cam) * Math.min(1, dt * 6); if (Math.abs(g.camT - g.cam) < 0.5) { g.cam = g.camT; g.camT = null; } }
          g.cam = Math.max(0, Math.min(max, g.cam)); ctx.translate(-g.cam, 0);
          const edge = (g.cam > 8 ? 'l' : '') + (g.cam < max - 8 ? 'r' : ''); if (edge !== g.edge) { g.edge = edge; setUi(u => ({ ...u, edge })); }
        }
        if (wasLand !== L.land) sync();
        g.cells = martCells(L, g.inv);

        // ── 손님 움직이기 ──
        moveCusts(g, L, t, dt, g.market); stepEvent(g, L, dt, g.market);
        // 화면 위치
        g.custs.forEach(c => {
          const ly = L.laneY + (c.yk < 0 ? 0 : c.dep * L.laneD);
          let y = L.backY + (ly - L.backY) * c.yk;
          if (c.state === 'enter') y -= (1 - easeOut((t - c.t0) / 0.7)) * L.S * 0.12;   // 문에서 한 발 나온다
          if (c.state === 'exit') y -= easeIn((t - c.t0) / 0.7) * L.S * 0.12;
          c.px = c.xf * W; c.py = y; c.sc = (0.6 + 0.4 * Math.max(0, c.yk)) * (0.97 + c.dep * 0.06 * c.yk);
        });

        if (g.spr.size > g.custs.length + 1) g.spr.forEach((s, k) => { if (k !== 'yuna' && !g.custs.some(c => c.uid === k)) { freeCanvas(s.cv); g.spr.delete(k); } });   // 나간 손님의 그림판은 비운다
        drawMart(ctx, L, g.cells, drawGood);
        const dk = t < g.doorUntil ? easeOut((t - g.doorT) / 0.35) : 1 - easeOut((t - g.doorUntil) / 0.45);
        drawDoor(ctx, L, clamp01(dk));

        // 가만히 있으면 찾을 물건이 반짝
        if (g.phase === 'ask' && !g.help && t - g.lastAct > 7) {
          g.help = true;
          if (!g.helpSaid) { g.helpSaid = true; say(VOICE.shopFind(GOOD_BY_ID[nextWant()])); talk(asker(), 2.5); }
        }

        { const sr = L.S * 0.6 * 0.3; ctx.fillStyle = 'rgba(30,30,40,0.15)'; ell(ctx, L.stackX, L.backY + sr * 0.55, sr * 1.1, sr * 0.2); ctx.fill(); drawBasketStack(ctx, L.stackX, L.backY, sr, g.stackN); }

        if (g.promo && !L.esc) drawPromoBack(ctx, g, L, t);
        // 손님 (가까운 쪽이 앞)
        let front = !L.esc; const mall = () => { front = true; drawMallFront(ctx, L, t); if (g.promo) drawPromoBack(ctx, g, L, t); };
        let evDone = false; const evDraw = () => { if (!evDone) { evDone = true; drawEvent(ctx, g, L, t); } };
        [...g.custs].sort((a, b) => (L.esc ? (a.yk >= 0) - (b.yk >= 0) : 0) || a.py - b.py).forEach(c => {
          if (!front && c.yk >= 0) mall(); if (c.yk > 0.12) evDraw();
          const ride = c.yk < -0.03 && c.yk > (L.yk2 || -9) + 0.03, S = L.S * c.sc, walking = !ride && (c.state === 'walk' || c.state === 'enter' || c.state === 'exit');
          const ph = walking ? (c.state === 'walk' ? c.wt : t) * 9 : 0;
          const hop = walking && !c.cls ? Math.abs(Math.sin(ph)) * S * 0.06 : 0, rot = walking && !c.cls ? Math.sin(ph) * 0.07 : 0;
          const happy = t < c.happyUntil, mouth = t < c.mouthUntil ? 0.15 + 0.2 * Math.abs(Math.sin(t * 13)) : 0;
          const reach = c.state === 'pick' ? Math.sin(clamp01((t - c.t0) / 0.6) * Math.PI) * S * 0.12 : 0;
          const jump = (happy ? Math.abs(Math.sin(t * 6)) * S * 0.05 : 0) + reach;
          ctx.save(); ctx.globalAlpha = c.state === 'enter' ? clamp01((t - c.t0) / 0.35) : c.state === 'exit' ? clamp01((0.7 - (t - c.t0)) / 0.35) : 1;
          ctx.fillStyle = 'rgba(30,30,40,0.18)'; ell(ctx, c.px, c.py, S * 0.4, S * 0.07); ctx.fill();
          ctx.translate(c.px, c.py - hop - jump); ctx.rotate(rot);
          drawGuest(ctx, g, c, S, t, happy, mouth);
          ctx.restore();
          if (!c.bkOn && !c.bkBack && c.state !== 'kiosk' && (c.hasBk || c.bag)) {
            const bk = handBk(c);
            ctx.save(); if (c.state === 'enter' || c.state === 'exit') ctx.globalAlpha = c.state === 'enter' ? clamp01((t - c.t0) / 0.35) : clamp01((0.7 - (t - c.t0)) / 0.35);
            if (c.hasBk && c.big) drawCart(ctx, bk.x, c.py - bk.r * 0.95, bk.r * 1.25, c.basket, c.qty); else if (c.hasBk) drawBasket(ctx, bk.x, bk.y - hop - jump, bk.r, c.basket, -1, c.qty); else drawBag(ctx, bk.x, bk.y - hop - jump, bk.r, c.basket);
            ctx.restore();
          }
        });

        if (!front) mall(); evDraw();
        // 진열대 → 손님 바구니로 날아가는 물건
        g.fly = g.fly.filter(f => {
          const k = (t - f.t0) / f.dur; if (k < 0) return true;
          const bk = f.ask ? counterBk(f.c) : handBk(f.c), [dx, dy] = BASKET_SLOT[Math.min(f.slot, 9)], tx = bk.x + dx * bk.r, ty = bk.y + dy * bk.r;
          const kk = easeOut(k), x = f.x0 + (tx - f.x0) * kk, y = f.y0 + (ty - f.y0) * kk - Math.sin(clamp01(k) * Math.PI) * L.S * 0.35;
          drawGood(ctx, f.id, x, y, Math.max(bk.r * 0.4, L.S * 0.12), k * 2); drawQty(ctx, x + L.S * 0.12, y + L.S * 0.08, L.S * 0.11, f.n);
          if (k >= 1) { landItem(f); return false; }
          return true;
        });

        // ── 계산대 ──
        {   // 계산대의 유나 (율동의 유나): 찍을 땐 바구니로 손을 뻗고, 인사할 땐 손을 흔든다
          const sf = g.scanFly, e = sf ? (t - sf.t0) * SCAN_V : 9, reach = e < 1.05 ? Math.sin(clamp01(e / 1.05) * Math.PI) : 0, wave = g.phase === 'bye' || g.phase === 'thanks', S = L.yS;
          if (!drawClerk(ctx, L.yx, L.yy - S * 0.03, S * 0.88, t, { reach, wave, laugh: g.phase === 'pay' })) drawSprite(ctx, g, 'yuna', L.yx, L.yy, S * 1.0, S * 1.12, t, reach > 0 || wave ? 0.034 : 0.07, (c) => drawYunaClerk(c, S, t, { l: [-0.17 - reach * 0.12, 0.2 - reach * 0.07], r: [0.17 - reach * 0.1, 0.2 - reach * 0.05], wave, laugh: wave || g.phase === 'pay' }));
        }
        drawCounterFg(ctx, W, H, L); if (g.promo) { drawPromoTop(ctx, g, L, t); const b = promoBar.current; if (b) b.style.width = `${clamp01((g.promo.until - t) / PROMO_BY_ID[g.promo.id].sec) * 100}%`; }
        L.kx.forEach((_, i) => drawKiosk(ctx, g, L, i, t));
        { const s = seasonOf(), p = propAt(L), k = t - (g.propT || -9); propSprite(ctx, s, p.x, p.y, p.h, k < 1 ? Math.sin(k * 18) * 0.12 * (1 - k) : 0); if (!g.promo) drift(ctx, s, g.cam || 0, L.W0, L.fasc, H * 0.5, L.S * 0.05, t, 14); }
        const cc = g.task && g.task.kind === 'counter' ? g.task.c : null, atC = cc && (cc.state === 'counter') ? cc : null;
        const pBase = L.counterY + L.d * 0.55;
        const pk = (t - g.regT) / 0.45, phop = pk > 0 && pk < 1 ? Math.sin(pk * Math.PI) : 0;
        const drk = clamp01((t - g.drawerT) / 0.3), drawerK = g.drawerOpen ? easeOut(drk) : 1 - easeOut(drk);
        const cst = g.card ? g.card.state : null;
        const scannedSum = atC ? wonOf(atC, atC.basket.slice(atC.basket.length - g.scanned)) : 0;   // 찍을 때마다 값이 더해진다
        const screen = g.phase === 'scan' ? (g.scanned ? fmtWon(scannedSum) : '삑!') : g.phase === 'pay' ? fmtWon(g.payIn) : g.phase === 'card' ? (cst === 'proc' ? '결제 중' : cst === 'ok' || cst === 'ready' || cst === 'return' || cst === 'gone' ? fmtWon(g.total) : '💳 카드') : fmtWon(g.money);
        drawRegister(ctx, L.px, pBase, L.pr, t, { lv: L.lv, flash: clamp01(1 - (t - g.beepT) / 0.35), drawer: drawerK, receipt: g.receiptT == null || !atC ? 0 : easeOut((t - g.receiptT) / 0.9), screen, hop: phop, bills: g.coinsOut.filter(b => b.state === 'done').map(b => b.v) });

        const BG = beltGeo(L), flashK = clamp01(1 - (t - g.beepT) / 0.35);
        if (BG) stepBelt(ctx, g, L, BG, atC, t, dt, flashK);
        // 계산대 위 바구니 (올려놓는 중·돌려받는 중 포함)
        g.custs.forEach(c => {
          if (!c.bkOn && !c.bkBack) return;
          const bk = basketPos(c), sf = c === atC ? g.scanFly : null;
          if (c.bag) drawBag(ctx, bk.x, bk.y, bk.r, c.basket);
          else if (BG && c === atC && g.belt) { const n = c.basket.length; drawBasket(ctx, bk.x, bk.y, bk.r, c.basket.map((id, j) => (j >= n - g.belt.n ? null : id)), -1, c.qty); }
          else drawBasket(ctx, bk.x, bk.y, bk.r, c.basket, sf ? sf.idx : -1, c.qty);
          if (c.bkBack && t - c.bkT >= 0.45) c.bkBack = false;
          if (c !== atC || BG) return;
          if (sf) {
            const e = (t - sf.t0) * SCAN_V, [dx, dy] = BASKET_SLOT[sf.idx], hx = bk.x + dx * bk.r, hy = bk.y + dy * bk.r;
            const [sx, sy] = regScanPos(L.px, pBase, L.pr), tx = sx, ty = sy - L.br * 0.35;
            let x, y;
            if (e < 0.4) { const k = easeOut(e / 0.4); x = hx + (tx - hx) * k; y = hy + (ty - hy) * k - Math.sin(k * Math.PI) * L.br * 0.6; }
            else if (e < 0.65) { x = tx + Math.sin((e - 0.4) * 40) * L.br * 0.03; y = ty; }
            else { const k = easeOut((e - 0.65) / 0.4); x = tx + (hx - tx) * k; y = ty + (hy - ty) * k - Math.sin(k * Math.PI) * L.br * 0.6; }
            if (e >= 0.42 && !sf.beeped) { sf.beeped = true; beep(); }
            drawGood(ctx, c.basket[sf.idx], x, y, L.br * 0.45, dx * 0.4); drawQty(ctx, x + L.br * 0.45, y + L.br * 0.3, L.br * 0.36, qtyIn(c, c.basket[sf.idx]));
            if (e >= 1.05) { g.scanFly = null; if (g.scanned >= c.basket.length) later(checkout, 150); }
          } else if (g.phase === 'scan' && g.scanned < c.basket.length && t - c.bkT > 0.45) {
            ctx.save(); ctx.font = `${Math.round(L.br * 0.55)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('👆', bk.x + L.br * 0.35, bk.y - L.br * 0.95 + Math.sin(t * 6) * L.br * 0.08); ctx.restore();
          }
        });

        if (BG && atC && g.belt) {
          const c = atC, sf = g.scanFly, n = c.basket.length, side = { x: BG.bag, y: L.counterY + L.d * 0.3, r: L.br * 0.72 }; if (g.scanned || sf) drawBag(ctx, side.x, side.y, side.r, c.basket.slice(n - g.scanned + (sf && sf.beeped ? 1 : 0)));
          g.belt.items.forEach(f => { const k = clamp01((t - f.t0) / 0.3), id = c.basket[f.j], x = f.x, y = BG.y - BG.r * 0.9, X = k < 1 ? BG.bk + (x - BG.bk) * easeOut(k) : x, Y = k < 1 ? y - Math.sin(k * Math.PI) * L.br * 1.1 : y; beltGood(ctx, c, id, X, Y, BG.r); });
          if (sf) {
            const e = (t - sf.t0) * SCAN_V, id = c.basket[sf.idx], y = BG.y - BG.r * 0.9; if (e >= 0.32 && !sf.beeped) { sf.beeped = true; beep(); }
            const k = clamp01((e - 0.45) / 0.4), x = e < 0.45 ? sf.x + (BG.gx - sf.x) * easeOut(e / 0.32) : BG.gx + (side.x - BG.gx) * easeOut(k); ctx.save(); ctx.globalAlpha = 1 - clamp01((k - 0.8) / 0.2); beltGood(ctx, c, id, x, y - Math.sin(k * Math.PI) * L.br * 0.9 - k * side.r * 0.3, BG.r); ctx.restore();
            if (e >= 0.88) { g.scanFly = null; if (g.scanned >= n) later(checkout, 150); }
          } else if (g.phase === 'scan' && g.belt.items[0] && g.belt.items[0].ready) {
            if (g.belt.want) scanOne();
            else { ctx.save(); ctx.font = `${Math.round(L.br * 0.55)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', BG.stop + L.br * 0.3, BG.y + L.br * 0.18 + Math.sin(t * 6) * L.br * 0.08); ctx.restore(); }
          }
        }
        drawArch(ctx, L, t, BG ? flashK : 0);

        // 💵 지폐 (손님이 카운터에 내려놓음 → 콕 → 서랍으로)
        const bw = L.br * 1.7, bh = bw * 0.48, bfl = 0.66, nb = g.coinsOut.length, per = nb > 8 ? 6 : 4;   // 한 줄에 4장, 많으면 6장
        g.coinsOut.forEach(c => {
          const row = Math.floor(c.i / per), inRow = Math.min(per, nb - row * per), col = c.i % per;
          const tx = L.bx - L.br * 0.95 + (col - (inRow - 1) / 2) * bw * (per > 4 ? 0.5 : 0.8), ty = L.counterY + L.d * (nb > per ? 0.1 : 0.35) + row * bh * bfl * 0.98;
          const rot = ((c.i * 37) % 7 - 3) * 0.025;
          c.bw = bw; c.bh = bh * bfl;
          if (c.state === 'drop') {
            const k = (t - c.t0) / 0.45; if (k < 0) return;
            const hx = L.gx + L.S * 0.2, hy = L.counterY - L.S * 0.3, kk = easeOut(k);
            c.x = hx + (tx - hx) * kk; c.y = hy + (ty - hy) * k * k - Math.sin(clamp01(k) * Math.PI) * L.S * 0.15;
            drawBill(ctx, c.x, c.y, bw, c.v, rot + (1 - clamp01(k)) * 0.5, bfl + (1 - clamp01(k)) * 0.38);
            if (k >= 1) { c.state = 'wait'; c.x = tx; c.y = ty; audio.playNoise(0.06, 0.12, 3000); }
          } else if (c.state === 'wait') {
            c.x = tx; c.y = ty;
            const bob = Math.sin(t * 5 + c.i) * 0.5 + 0.5;
            ctx.save(); ctx.globalAlpha = 0.3 + bob * 0.3; ctx.fillStyle = '#fde047'; ell(ctx, tx, ty, bw * 0.62, bh * bfl * 0.9); ctx.fill(); ctx.restore();
            drawBill(ctx, tx, ty, bw, c.v, rot, bfl);
          } else if (c.state === 'fly') {
            const k = (t - c.t1) / 0.55, [ex, ey] = regDrawerPos(L.px, pBase, L.pr, drawerK), kk = easeOut(k);
            drawBill(ctx, c.x + (ex - c.x) * kk, c.y + (ey - c.y) * kk - Math.sin(clamp01(k) * Math.PI) * L.pr * 0.9, bw * (1 - 0.55 * kk), c.v, rot * (1 - kk), bfl + 0.38 * Math.sin(clamp01(k) * Math.PI));
            if (k >= 1) coinIn(c);
          }
        });
        if (g.phase === 'pay' && !g.coinsOut.some(c => c.state === 'fly')) {
          const w = [...g.coinsOut].reverse().find(c => c.state === 'wait');
          if (w) { ctx.save(); ctx.font = `${Math.round(bh * 0.9)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', w.x + bw * 0.22, w.y + bh * 0.75 + Math.sin(t * 6) * bh * 0.1); ctx.restore(); }
        }

        // 💳 카드 단말기 + 카드
        {
          const T = L.br * 0.8, tX = L.bx + L.br * (BG ? -0.3 : 0.36), tBase = L.counterY + L.d * 0.8, slotY = termSlotY(tBase, T), cw = L.br * 1.0;
          const termK = g.phase === 'card' ? easeOut((t - g.termT) / 0.35) : g.phase === 'bye' && g.payBy === 'card' ? 1 - easeOut((t - g.phaseT) / 0.3) : 0;
          const cd = g.card, restX = L.bx - L.br * (BG ? 1.35 : 0.65), restY = L.counterY + L.d * 0.55;
          const hx = L.gx + L.S * 0.2, hy = L.counterY - L.S * 0.3;
          const inPos = (vis) => [tX, slotY - vis * cw + cw / 2];
          let front = null, behind = null;
          if (cd && g.phase === 'card') {
            if (cd.state === 'drop') {
              const k = (t - cd.t0) / 0.45;
              if (k >= 0) { const kk = easeOut(k); front = [hx + (restX - hx) * kk, hy + (restY - hy) * k * k - Math.sin(clamp01(k) * Math.PI) * L.S * 0.12, 0.25 * (1 - clamp01(k)), 1 - 0.3 * clamp01(k)]; }
              if (k >= 1) { cd.state = 'wait'; audio.playFreq(1000, 'sine', 0.05, 0.2); sync(); }
            } else if (cd.state === 'wait') {
              front = [restX, restY, 0, 0.7];
            } else if (cd.state === 'insert') {
              const k = (t - cd.t1) / 0.85;
              if (k < 0.55) { const kk = easeOut(k / 0.55), [ex, ey] = inPos(1.08); behind = [restX + (ex - restX) * kk, restY + (ey - restY) * kk - Math.sin(kk * Math.PI) * L.br * 0.5, -Math.PI / 2 * kk, 0.7 + 0.3 * kk]; }
              else { const kk = easeOut((k - 0.55) / 0.45), [ex, ey] = inPos(1.08 - 0.68 * kk); behind = [ex, ey, -Math.PI / 2, 1]; }
              if (k >= 1) cardIn();
            } else if (cd.state === 'proc' || cd.state === 'ok') {
              const [ex, ey] = inPos(0.4); behind = [ex, ey, -Math.PI / 2, 1];
            } else if (cd.state === 'ready') {
              const k = easeOut((t - cd.t1) / 0.3), [ex, ey] = inPos(0.4 + 0.25 * k); behind = [ex, ey + Math.sin(t * 5) * cw * 0.03, -Math.PI / 2, 1];
            } else if (cd.state === 'return') {
              const k = (t - cd.t1) / 0.6, kk = easeOut(k), [sx, sy] = inPos(0.65);
              front = [sx + (hx - sx) * kk, sy + (hy - sy) * kk - Math.sin(clamp01(k) * Math.PI) * L.br * 0.6, -Math.PI / 2 * (1 - kk), 1 - 0.3 * kk, 1 - clamp01((k - 0.75) / 0.25)];
              if (k >= 1) cardBack();
            }
          }
          if (behind) { drawCard(ctx, behind[0], behind[1], cw, behind[2], cd.col, behind[3]); cd.x = behind[0]; cd.y = behind[1]; }
          drawTerminal(ctx, tX, tBase, T, t, cd && cd.state === 'proc' ? 'proc' : cd && (cd.state === 'ok' || cd.state === 'ready' || cd.state === 'return' || cd.state === 'gone') ? 'ok' : 'idle', termK);
          if (front) { drawCard(ctx, front[0], front[1], cw, front[2], cd.col, front[3], front[4] == null ? 1 : front[4]); cd.x = front[0]; cd.y = front[1]; }
          if (cd && g.phase === 'card' && (cd.state === 'wait' || cd.state === 'ready') && cd.x != null) {
            ctx.save(); ctx.font = `${Math.round(L.br * 0.5)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('👆', cd.x + cw * 0.35, cd.y + cw * (cd.state === 'wait' ? 0.45 : 0.55) + Math.sin(t * 6) * cw * 0.08); ctx.restore();
          }
        }

        // 물건을 콕 누르면 이름·값
        if (g.tip && t - g.tip.t0 < 1.8) { const { cell } = g.tip, k = easeOut((t - g.tip.t0) / 0.2), r = L.S * 0.2, x = Math.max(r * 2, Math.min(W - r * 2, cell.x)), y = Math.max(r * 3.2, cell.base - cell.h * 0.5), txt = GOOD_BY_ID[cell.id].name; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); shadowOn(ctx, 12, 4); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-r * 1.8, -r * 1.7, r * 3.6, r * 3.4, r * 0.4); ctx.fill(); shadowOff(ctx); drawGood(ctx, cell.id, 0, -r * 0.6, r * 0.85); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1e2b4a'; ctx.font = `${r * Math.min(0.56, 3.2 / txt.length)}px ${JUA}`; ctx.fillText(txt, 0, r * 0.72); ctx.fillStyle = '#1f7f52'; ctx.font = `${r * 0.5}px ${JUA}`; ctx.fillText(fmtWon(PRICE[cell.id].sell), 0, r * 1.28); ctx.restore(); }

        // 말풍선: 부탁하는 손님(필요한 물건, 건넨 만큼 ✔) / 계산하는 손님(찍은 만큼 ✔ → 하트)
        g.bubble = null;
        const ac = asker();
        if (ac && g.phase === 'ask') {
          const S = L.S * ac.sc, icons = ac.want.lines.flatMap(l => Array.from({ length: l.n }, (_, j) => ({ id: l.item, done: j < ac.askGot.filter(x => x === l.item).length })));
          const label = ac.want.lines.length > 1 ? ac.want.lines.map(l => `${GOOD_BY_ID[l.item].name} ${l.n}`).join(' · ') : `${ac.want.n}개`;
          g.bubble = drawBubble(ctx, L, ac.px + S * 0.38, ac.py - S * 1.25, icons, label, false, easeOut((t - g.phaseT) / 0.35), t);
        } else if (atC && (g.phase === 'scan' || g.phase === 'pay' || g.phase === 'card')) {
          const S = L.S * atC.sc, icons = atC.basket.map((id, i) => ({ id, n: qtyIn(atC, id), done: i >= atC.basket.length - g.scanned }));
          drawBubble(ctx, L, atC.px + S * 0.38, atC.py - S * 1.3, g.phase === 'scan' ? icons : icons.slice(0, 1), `${countOf(atC, atC.basket)}개`, g.phase !== 'scan', 1, t);
        }

        g.custs.forEach(c => {
          const S = L.S * c.sc;
          if (c.state === 'taste') { const e = t - c.tT; if (e > 0.6 && e < 1.7) drawTaste(ctx, c.food, c.px + S * 0.2 * (1 - clamp01((e - 0.6) / 0.4)), c.py - S * (0.5 + 0.12 * (1 - clamp01((e - 0.6) / 0.4))), S * 0.1 * (1 - clamp01((e - 1.1) / 0.6)), true); }
          const k = c.state === 'counter' && c === atC && (g.phase === 'ask' || g.phase === 'scan') ? (c.wq || 0) / (g.phase === 'ask' ? ASK_WAIT : WAIT_MAX) : 0; if (k < 0.4) return;   // 얼마나 더 기다려 줄지
          const r = S * 0.15, x = c.px - S * 0.42, y = c.py - S * 1.02, q = (k - 0.4) / 0.6; ctx.fillStyle = '#fff'; ell(ctx, x, y, r * 1.2, r * 1.2); ctx.fill(); ctx.strokeStyle = '#5a6782'; ctx.lineWidth = r * 0.14; ctx.stroke(); ctx.fillStyle = q > 0.6 ? '#e5484d' : '#f5a90f'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.95, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - clamp01(q))); ctx.fill();
        });
        // 다 팔려서 시무룩한 손님
        g.custs.forEach(c => {
          if (!c.sadItem || t > c.sadUntil) return;
          const S = L.S * c.sc, r = drawBubble(ctx, L, c.px + S * 0.38, c.py - S * 1.25, [{ id: c.sadItem, done: false }], '다 팔렸어요', false, easeOut((t - c.sadT) / 0.3), t);
          const ir = L.S * (L.land ? 0.12 : 0.13), cx = (r.x0 + r.x1) / 2, cy = r.y0 + 10 + ir * 1.25;
          ctx.save(); ctx.strokeStyle = 'rgba(239,68,68,0.9)'; ctx.lineWidth = ir * 0.22; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(cx - ir * 0.8, cy - ir * 0.8); ctx.lineTo(cx + ir * 0.8, cy + ir * 0.8); ctx.moveTo(cx + ir * 0.8, cy - ir * 0.8); ctx.lineTo(cx - ir * 0.8, cy + ir * 0.8); ctx.stroke(); ctx.restore();
        });

        drawEventTop(ctx, g, L, t);
        // 효과
        g.parts = g.parts.filter(p => {
          const e = t - p.born; if (e < 0) return true; if (e > p.life) return false;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const a = 1 - e / p.life;
          if (p.kind === 'star') { ctx.globalAlpha = a; ctx.fillStyle = '#fde047'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(e * 5); ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 3 : 8; ctx.lineTo(Math.cos(i / 10 * TAU) * rr, Math.sin(i / 10 * TAU) * rr); } ctx.fill(); ctx.restore(); }
          else if (p.kind === 'won') { ctx.globalAlpha = Math.min(1, a * 2.5); ctx.font = `${Math.round(g.L.S * 0.2)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = g.L.S * 0.05; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.col || '#1f7f52'; ctx.fillText(p.text, p.x, p.y); }
          else if (p.kind === 'heart') { ctx.globalAlpha = a; drawHeart(ctx, p.x + Math.sin(e * 4) * 10, p.y, 16, '#f472b6'); }
          ctx.globalAlpha = 1;
          return true;
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); clearTimeout(away); window.removeEventListener('bps-pics-lost', onLost); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 화면 (캔버스 + 버튼) ──
  const gu = ui.guest ? GUEST_BY_ID[ui.guest] : null, lines = ui.lines ? ui.lines.split(',').map(s => s.split(':')) : [];
  const btn = (bg, color = '#ffffff') => ({ border: 'none', borderRadius: '24px', minHeight: '52px', padding: '0 20px', background: bg, color, fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation', boxShadow: '0 8px 18px -10px rgba(120,60,20,0.6)', whiteSpace: 'nowrap' });
  const hint = ui.ev === 'thief' ? '🦝 도둑이다! 콕콕콕 눌러 쫓아내요!' : ui.ev === 'santa' ? '🎅 산타 할아버지를 콕! 선물을 받아요' : ui.phase === 'ask' && lines.length ? `👩‍🍳 ${GOOD_BY_ID[lines[0][0]].name} 주문! 콕 눌러 만들어 줘요`
    : ui.phase === 'thanks' ? '😊 고마워요!'
    : ui.phase === 'scan' ? (ui.lv > 1 ? '🧺 스캐너 앞에 온 물건을 콕! 삑~' : '🧺 바구니를 콕! 계산대에서 삑~ 찍어요')
    : ui.phase === 'pay' ? '💵 지폐를 콕! 계산대 서랍에 넣어요'
    : ui.phase === 'card' ? (ui.cardSt === 'insert' || ui.cardSt === 'proc' ? '💳 결제하고 있어요...' : ui.cardSt === 'ok' ? '✅ 결제 완료!' : ui.cardSt === 'ready' || ui.cardSt === 'return' || ui.cardSt === 'gone' ? '💳 카드를 콕! 손님에게 돌려줘요' : '💳 카드를 콕! 단말기에 꽂아요')
    : ui.phase === 'bye' ? '👋 안녕히 가세요~'
    : ui.empty ? '🚚 다 팔린 물건이 있어요! 시장에서 사 와요'
    : ui.nc > 0 ? '🛒 손님들이 장을 보고 있어요' : '🚪 손님을 기다리고 있어요';
  const replay = () => { const g = G.current; if (!g) return; if (g.phase === 'ask') sayAsk(asker()); else if (g.phase === 'scan') say(VOICE.shopScanShort()); };

  if (cook) return <KitchenGame audio={audio} speak={speak} order={cook} onDone={() => endCook(true)} onCancel={() => endCook(false)} />;
  return (
    <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      {back > 0 && <div key={back} className="mart-veil" />}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
        <div style={{ flex: 1, textAlign: 'center', fontFamily: JUA, fontSize: '1.2rem', color: '#1e2b4a', minWidth: '200px' }}>{hint}</div>
        <button className="mx-event" onClick={openPromo} disabled={!!ui.promo} style={ui.promo ? btn('#f3b6cb', '#5c0f2c') : ui.rest ? btn('#eff3f8', '#5b6785') : btn('#d6336c')}>{ui.promo && <u ref={promoBar} />}<span>{ui.promo ? `${PROMO_BY_ID[ui.promo].icon} ${PROMO_BY_ID[ui.promo].name}` : ui.rest ? '🎉 행사 준비 중' : '🎉 판촉 행사'}</span></button>
        {ui.lv < LV_MAX && <button onClick={openWide} style={btn('#f5a90f', '#1e2b4a')}>마트 넓히기</button>}
        <button onClick={openMap} style={btn('#27895a')}>🗺️ 전국 매장</button>
        <button onClick={openMarket} style={btn(ui.empty ? '#f97316' : '#2a74cc')}>🚚 시장{ui.empty ? ` (품절 ${ui.empty})` : ''}</button>
        <div style={{ fontFamily: JUA, fontSize: '1.3rem', color: '#166534', background: '#dcfce7', borderRadius: '20px', padding: '8px 16px', boxShadow: '0 6px 14px -10px rgba(20,90,40,0.6)' }}>💵 {fmtBig(ui.money)}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative', borderRadius: '26px', overflow: 'hidden', boxShadow: '0 16px 30px -18px rgba(21,128,61,0.5)' }}>
        <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
        {ui.market === true && <MarketPanel ui={ui} flash={flash} onBuy={buyGood} onFill={fillAll} onClose={closeMarket} />}
        {!ui.market && ui.phase === 'ask' && lines.length > 0 && <button className="mx-cook" onClick={pick}><CookPic id={lines[0][0]} /><span>{GOOD_BY_ID[lines[0][0]].name} 만들기</span></button>}
        {!ui.market && ui.edge.includes('l') && <button className="mx-arrow is-l" aria-label="왼쪽 매장 보기" onClick={() => pan(-1)}><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" /></svg></button>}
        {!ui.market && ui.edge.includes('r') && <button className="mx-arrow is-r" aria-label="오른쪽 매장 보기" onClick={() => pan(1)}><svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" /></svg></button>}
        {ui.market === 'promo' && <PromoPanel lv={ui.lv} money={ui.money} onOk={doPromo} onClose={closeMarket} />}
        {ui.market === 'wide' && ui.lv < LV_MAX && <WidePanel lv={ui.lv} money={ui.money} onOk={doWide} onClose={closeMarket} />}
        {ui.market === 'open' && <OpeningShow lv={ui.lv} audio={audio} say={say} drawGood={drawGood} onDone={endShow} />}
        {ui.market === 'map' && <BranchMap audio={audio} say={say} money={ui.money} onClose={closeMarket} drawGood={drawGood} lv={ui.lv} onWide={openWide} />}
      </div>
    </div>
  );
}
