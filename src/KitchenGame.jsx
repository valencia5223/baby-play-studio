// ═════════════════════════════════════════════════════════════════════════════
// 🍳 요리 놀이 "동물 친구 식당": 동물 손님이 오면 메뉴(샌드위치·피자·과일 꼬치·팬케이크·케이크·김밥·아이스크림·주스·쿠키·주먹밥·라면·도넛)를 골라 만들고, 접시를 손님에게 갖다 주면 냠냠 먹는다
//  - 캔버스 한 장 (왼쪽/위: 식당 카운터와 손님, 오른쪽/아래: 위에서 내려다본 주방 탁자 + 재료 칸)
//  - 음식은 실사 느낌으로 그라데이션·광택·질감을 넣어 그리고, 재료 그림은 처음 한 번만 그려 저장해 두고 복사한다(spriteCache)
//  - 손님 그림은 생일 파티의 앞을 보고 앉은 동물(판다·사자·고양이)을 빌려 쓰고, 토끼·곰은 여기서 같은 방식으로 그린다
//    아기상어는 어항 그림(drawFish), 유나는 병원 놀이 어린이 그림(drawKid 'yuna')을 빌려 쓴다
//  - 생일 파티는 여기로 합쳤다: 케이크(촛불)를 주면 생일 노래 MP3 를 2절까지 틀고 아래에 노래방 가사를 보여 준 뒤 촛불을 끈다
//  - 실패는 없다: 재료를 누르거나 끌어다 놓으면 무조건 들어간다. 손님이 좋아하는 재료(fav)를 넣으면 더 기뻐한다
//  - 음성은 남성 아나운서 MP3 (VOICE.kitchen*, npm run voices)
// ═════════════════════════════════════════════════════════════════════════════
import { onDrop } from './dropPics.js';
import React, { useEffect, useRef, useState } from 'react';
import { KITCHEN_GUESTS, GUEST_BY_ID, INGREDIENTS, KITCHEN_MENUS, MENU_BY_ID, SANDWICH_MAX, SKEWER_SLOTS, PIZZA_MAX, ICE_FLAVORS, ICE_MAX, KIMBAP_MAX, KIMBAP_SLICES, DECO_MAX, JUICE_MAX, COOKIE_CUTTERS, COOKIE_MAX, RB_MAX, RB_PRESS, DONUT_GLAZES,
  OMU_SAUCES, COTTON_MAX, MANDU_MAX, MANDU_PLEATS, HOTDOG_ROLLS, BURGER_MAX, TG_TOP, JELLY_TOP, JELLY_MAX, PATTY_N, KATSU_CUTS,
  JEON_TOP, SODA_TOP, SODA_MAX, ROLL_N, GM_CUTS } from './kitchenData.js';
import { drawPanda, drawLion, drawCat, sitBody, friendlyEyes, smileMouth } from './BirthdayParty.jsx';
import { BDAY_MP3, BDAY_MP3_LINES, bdayMp3Lyrics } from './birthdayData.js';
import { drawFish } from './AquariumGame.jsx';
import { FISH_BY_ID } from './aquariumData.js';
import { drawKid } from './HospitalGame.jsx';
// 생일 노래 MP3 에서 트는 구간 (1절 한국어 + 2절 영어 끝까지, 앞 반주 조금 포함. 파일 길이 37.2초)
const SONG_FROM = 5.0, SONG_TO = 37.2;
import { VOICE } from './voiceLines.js';

const TAU = Math.PI * 2;
const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOut = (k) => 1 - Math.pow(1 - clamp01(k), 3);
function rng(seed) { let s = (seed >>> 0) % 2147483647 || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// ─────────────────────────────── 그리기 도우미 ───────────────────────────────
const lg = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const rg = (c, x0, y0, r0, x1, y1, r1, stops) => { const g = c.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(0.01, r1)); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const shadowOn = (c, blur, oy = 0, col = 'rgba(40,20,5,0.28)') => { c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetX = 0; c.shadowOffsetY = oy; };
const shadowOff = (c) => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };
// 점 질감 (빵 기공·고기 결·씨앗 등): 지금 클립 안에 흩뿌린다
function speckle(c, seed, n, x0, y0, x1, y1, r0, r1, cols) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[Math.floor(r() * cols.length)];
    ell(c, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r0 + r() * (r1 - r0), (r0 + r() * (r1 - r0)) * (0.6 + r() * 0.5), r() * 3);
    c.fill();
  }
}
// 윗면 광택
function gloss(c, x, y, rx, ry, a = 0.55, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, ry / rx);
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, rx, [[0, `rgba(255,255,255,${a})`], [1, 'rgba(255,255,255,0)']]);
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}

// 재료 그림 저장소: key 마다 ref 크기로 한 번 그려 두고 크기만 바꿔 복사
const spriteCache = new Map(); onDrop(() => { spriteCache.forEach(cv => { cv.width = cv.height = 0; }); spriteCache.clear(); });
function stamp(ctx, key, ref, box, fn, x, y, size, rot = 0, alpha = 1) {
  let cv = spriteCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(ref * box);
    const c = cv.getContext('2d'); c.translate(cv.width / 2, cv.height / 2);
    fn(c, ref);
    spriteCache.set(key, cv);
  }
  const sc = size / ref;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(cv, -cv.width / 2 * sc, -cv.height / 2 * sc, cv.width * sc, cv.height * sc);
  ctx.restore();
}

// ═══════════════ 샌드위치 층 (옆에서 본 모습, 폭 u, 가운데 0) ═══════════════
// th = 쌓을 때 차지하는 높이 (u 배)
const LAYER_TH = { breadBottom: 0.13, cheese: 0.035, ham: 0.045, lettuce: 0.045, tomato: 0.055, egg: 0.06, carrot: 0.045, honey: 0.025, bamboo: 0.045, meat: 0.09, fish: 0.085, acorn: 0.06, apple: 0.05, pepperoni: 0.04, pepper: 0.05, mushroom: 0.05, corn: 0.05, olive: 0.045, strawberry: 0.06, banana: 0.055, kiwi: 0.055, orange: 0.055 };
function lyBreadBottom(c, u) {
  const w = 0.5 * u, h = 0.13 * u;
  shadowOn(c, u * 0.04, u * 0.02);
  c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, [[0, '#cf9250'], [0.5, '#b8763b'], [1, '#8a5124']]);
  c.beginPath(); c.roundRect(-w, -h / 2, 2 * w, h, u * 0.045); c.fill(); shadowOff(c);
  c.save();
  c.beginPath(); c.roundRect(-w + u * 0.022, -h / 2 + u * 0.02, 2 * w - u * 0.044, h - u * 0.045, u * 0.03); c.clip();
  c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, [[0, '#fcebc8'], [1, '#e8cb92']]); c.fillRect(-w, -h, 2 * w, 2 * h);
  speckle(c, 11, 220, -w, -h / 2, w, h / 2, u * 0.002, u * 0.007, ['rgba(185,140,80,0.45)', 'rgba(205,165,105,0.4)', 'rgba(255,255,255,0.55)']);
  c.restore();
}
function lyBreadTop(c, u) {
  const w = 0.52 * u;
  shadowOn(c, u * 0.04, u * 0.02);
  c.fillStyle = lg(c, 0, -u * 0.17, 0, u * 0.07, [[0, '#e9b56b'], [0.45, '#c9843f'], [1, '#93551f']]);
  c.beginPath(); c.moveTo(-w, u * 0.07);
  c.bezierCurveTo(-w - u * 0.03, -u * 0.08, -w * 0.7, -u * 0.17, 0, -u * 0.17);
  c.bezierCurveTo(w * 0.7, -u * 0.17, w + u * 0.03, -u * 0.08, w, u * 0.07);
  c.closePath(); c.fill(); shadowOff(c);
  // 아래 단면 (속살)
  c.fillStyle = lg(c, 0, u * 0.03, 0, u * 0.07, [[0, '#fbe8c2'], [1, '#e9cc95']]);
  c.beginPath(); c.roundRect(-w + u * 0.025, u * 0.03, 2 * w - u * 0.05, u * 0.035, u * 0.015); c.fill();
  c.save(); c.beginPath(); c.roundRect(-w + u * 0.025, u * 0.03, 2 * w - u * 0.05, u * 0.035, u * 0.015); c.clip();
  speckle(c, 21, 90, -w, u * 0.03, w, u * 0.07, u * 0.002, u * 0.006, ['rgba(185,140,80,0.5)', 'rgba(255,255,255,0.6)']);
  c.restore();
  // 노릇한 얼룩·광택
  c.save(); c.beginPath(); c.moveTo(-w, u * 0.03); c.bezierCurveTo(-w - u * 0.03, -u * 0.08, -w * 0.7, -u * 0.17, 0, -u * 0.17); c.bezierCurveTo(w * 0.7, -u * 0.17, w + u * 0.03, -u * 0.08, w, u * 0.03); c.closePath(); c.clip();
  speckle(c, 23, 70, -w, -u * 0.17, w, u * 0.03, u * 0.004, u * 0.012, ['rgba(120,60,20,0.18)', 'rgba(255,230,180,0.25)']);
  c.restore();
  gloss(c, -w * 0.3, -u * 0.12, w * 0.45, u * 0.035, 0.5, -0.08);
}
function lyCheese(c, u) {
  const w = 0.54 * u, h = 0.018 * u;
  c.fillStyle = lg(c, 0, -h, 0, h + u * 0.07, [[0, '#ffe57a'], [0.5, '#fcc838'], [1, '#e9a512']]);
  c.beginPath(); c.moveTo(-w, -h); c.lineTo(w, -h); c.lineTo(w, h);
  c.quadraticCurveTo(w * 1.02, h + u * 0.06, w * 0.93, h + u * 0.068); c.quadraticCurveTo(w * 0.88, h + u * 0.02, w * 0.78, h);
  c.lineTo(-w * 0.72, h); c.quadraticCurveTo(-w * 0.84, h + u * 0.05, -w * 0.94, h + u * 0.055); c.quadraticCurveTo(-w * 1.03, h + u * 0.03, -w, h);
  c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = u * 0.006; c.beginPath(); c.moveTo(-w * 0.95, -h + u * 0.004); c.lineTo(w * 0.95, -h + u * 0.004); c.stroke();
  c.fillStyle = 'rgba(214,145,10,0.55)'; [[-0.3, 0.012], [0.15, 0.022], [0.62, 0.01], [-0.8, 0.03]].forEach(([q, r]) => { ell(c, w * q, 0, u * r, u * 0.008); c.fill(); });
}
function lyHam(c, u) {
  const w = 0.56 * u;
  const path = () => {
    c.beginPath(); c.moveTo(-w, -u * 0.01);
    for (let x = -w; x <= w; x += u * 0.02) c.lineTo(x, -u * 0.022 + Math.sin(x / u * 26) * u * 0.006);
    c.quadraticCurveTo(w + u * 0.03, 0, w, u * 0.03);
    for (let x = w; x >= -w; x -= u * 0.02) c.lineTo(x, u * 0.024 + Math.sin(x / u * 20 + 1) * u * 0.009);
    c.quadraticCurveTo(-w - u * 0.03, 0, -w, -u * 0.01); c.closePath();
  };
  path(); c.fillStyle = lg(c, 0, -u * 0.03, 0, u * 0.035, [[0, '#f8b4bc'], [0.5, '#ec8f9c'], [1, '#c9636f']]); c.fill();
  c.strokeStyle = '#b9505e'; c.lineWidth = u * 0.006; c.stroke();
  c.save(); path(); c.clip();
  c.strokeStyle = 'rgba(255,232,236,0.6)'; c.lineWidth = u * 0.006;
  [-0.6, -0.1, 0.4].forEach(q => { c.beginPath(); c.moveTo(w * q, -u * 0.01); c.quadraticCurveTo(w * (q + 0.12), u * 0.005, w * (q + 0.25), -u * 0.004); c.stroke(); });
  c.restore();
}
function lyLettuce(c, u) {
  const w = 0.6 * u;
  const path = () => {
    c.beginPath(); c.moveTo(-w, 0);
    for (let x = -w; x <= w; x += u * 0.01) c.lineTo(x, -u * 0.016 + Math.sin(x / u * 40) * u * 0.008);
    for (let x = w; x >= -w; x -= u * 0.01) c.lineTo(x, u * 0.016 + Math.abs(Math.sin(x / u * 13)) * u * 0.035 + Math.sin(x / u * 61) * u * 0.004);
    c.closePath();
  };
  path(); c.fillStyle = lg(c, 0, -u * 0.025, 0, u * 0.05, [[0, '#c9f59a'], [0.35, '#86d057'], [1, '#3f8a24']]); c.fill();
  c.save(); path(); c.clip();
  c.strokeStyle = 'rgba(235,255,210,0.55)'; c.lineWidth = u * 0.004;
  for (let i = 0; i < 9; i++) { const x = -w + (i + 0.5) * (2 * w / 9); c.beginPath(); c.moveTo(x, -u * 0.01); c.quadraticCurveTo(x + u * 0.03, u * 0.02, x + u * 0.01, u * 0.05); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = u * 0.004; c.beginPath();
  for (let x = -w; x <= w; x += u * 0.01) { const y = -u * 0.016 + Math.sin(x / u * 40) * u * 0.008; if (x === -w) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
}
function lyTomato(c, u) {
  [-0.33, 0, 0.33].forEach((q, i) => {
    const x = q * u;
    c.fillStyle = lg(c, 0, -u * 0.03, 0, u * 0.03, [[0, '#ff6b57'], [0.5, '#e02d1b'], [1, '#a3150b']]);
    ell(c, x, 0, u * 0.19, u * 0.03); c.fill();
    c.fillStyle = rg(c, x, -u * 0.006, 0, x, -u * 0.006, u * 0.17, [[0, '#ff9c8a'], [0.6, '#f0533f'], [1, 'rgba(220,40,25,0)']]);
    ell(c, x, -u * 0.006, u * 0.16, u * 0.018); c.fill();
    c.fillStyle = 'rgba(255,230,140,0.85)'; [-0.08, -0.03, 0.04, 0.09].forEach((d, k) => { ell(c, x + d * u, -u * 0.006 + (k % 2 ? 1 : -1) * u * 0.004, u * 0.008, u * 0.004); c.fill(); });
    gloss(c, x - u * 0.06, -u * 0.016, u * 0.06, u * 0.008, 0.7 - i * 0.05);
  });
}
function lyEgg(c, u) {
  [-0.32, 0, 0.32].forEach(q => {
    const x = q * u;
    c.fillStyle = lg(c, 0, -u * 0.035, 0, u * 0.035, [[0, '#ffffff'], [1, '#e4ded2']]);
    ell(c, x, 0, u * 0.17, u * 0.034); c.fill();
    c.strokeStyle = 'rgba(180,170,150,0.5)'; c.lineWidth = u * 0.003; c.stroke();
    c.fillStyle = rg(c, x - u * 0.02, -u * 0.006, 0, x, 0, u * 0.08, [[0, '#ffd96a'], [0.6, '#fbbf24'], [1, '#e8930a']]);
    ell(c, x, -u * 0.002, u * 0.075, u * 0.018); c.fill();
    gloss(c, x - u * 0.06, -u * 0.016, u * 0.05, u * 0.007, 0.8);
  });
}
function lyCarrot(c, u) {
  const r = rng(31); c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = -0.56 * u + r() * 1.12 * u, y = -u * 0.018 + r() * u * 0.04, l = u * (0.05 + r() * 0.07), a = (r() - 0.5) * 0.9;
    c.strokeStyle = ['#fb8a2c', '#f97316', '#fdae5b', '#ea6a0c'][i % 4]; c.lineWidth = u * (0.007 + r() * 0.005);
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5 - u * 0.006, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
}
function lyHoney(c, u) {
  const w = 0.52 * u;
  c.fillStyle = lg(c, 0, -u * 0.012, 0, u * 0.08, [[0, 'rgba(255,196,60,0.95)'], [1, 'rgba(214,128,8,0.95)']]);
  c.beginPath(); c.roundRect(-w, -u * 0.012, 2 * w, u * 0.022, u * 0.01); c.fill();
  [[-0.7, 0.05], [-0.2, 0.075], [0.3, 0.045], [0.75, 0.065]].forEach(([q, l]) => {
    const x = w * q; c.beginPath(); c.moveTo(x - u * 0.018, u * 0.006); c.quadraticCurveTo(x - u * 0.012, u * l, x, u * (l + 0.012)); c.quadraticCurveTo(x + u * 0.012, u * l, x + u * 0.018, u * 0.006); c.fill();
    gloss(c, x - u * 0.004, u * l * 0.7, u * 0.006, u * 0.012, 0.7);
  });
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = u * 0.004; c.beginPath(); c.moveTo(-w * 0.9, -u * 0.006); c.lineTo(w * 0.9, -u * 0.006); c.stroke();
}
function lyBamboo(c, u) {
  [[-1, -0.06, 0.15], [1, 0.02, -0.1], [-1, 0.03, -0.2], [1, -0.03, 0.22]].forEach(([k, y, a]) => {
    c.save(); c.translate(k * u * 0.18, y * u); c.rotate(a + (k > 0 ? 0 : Math.PI)); leafShape(c, u * 0.48, u * 0.06); c.restore();
  });
}
function leafShape(c, L, wd) {
  c.fillStyle = lg(c, 0, -wd, 0, wd, [[0, '#7fd46f'], [0.5, '#3f9a37'], [1, '#22661f']]);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.45, -wd * 1.1, L, 0); c.quadraticCurveTo(L * 0.45, wd * 1.1, 0, 0); c.fill();
  c.strokeStyle = 'rgba(220,255,200,0.6)'; c.lineWidth = wd * 0.12; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.95, 0); c.stroke();
}
function lyMeat(c, u) {
  const w = 0.5 * u, h = 0.085 * u;
  shadowOn(c, u * 0.02, u * 0.01);
  c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, [[0, '#8f4c22'], [0.5, '#6b3416'], [1, '#3e1b08']]);
  c.beginPath(); c.roundRect(-w, -h / 2, 2 * w, h, u * 0.04); c.fill(); shadowOff(c);
  c.save(); c.beginPath(); c.roundRect(-w, -h / 2, 2 * w, h, u * 0.04); c.clip();
  speckle(c, 41, 160, -w, -h / 2, w, h / 2, u * 0.002, u * 0.007, ['rgba(30,10,2,0.45)', 'rgba(180,100,50,0.35)', 'rgba(255,200,150,0.2)']);
  c.strokeStyle = 'rgba(25,8,0,0.55)'; c.lineWidth = u * 0.012;
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * u * 0.12 - u * 0.03, -h / 2); c.lineTo(i * u * 0.12 + u * 0.03, h / 2); c.stroke(); }
  c.restore();
  gloss(c, -w * 0.3, -h * 0.3, w * 0.4, u * 0.012, 0.35);
}
// 구운 생선 (옆모습, 길이 L)
function fishShape(c, L) {
  const h = L * 0.2;
  c.save();
  shadowOn(c, L * 0.03, L * 0.015);
  c.fillStyle = lg(c, 0, -h, 0, h, [[0, '#6b7785'], [0.45, '#b8c2cc'], [0.75, '#e6ebef'], [1, '#c9cfd4']]);
  c.beginPath(); c.moveTo(-L * 0.5, 0);
  c.bezierCurveTo(-L * 0.42, -h * 1.05, L * 0.15, -h * 1.15, L * 0.33, -h * 0.25);
  c.lineTo(L * 0.5, -h * 0.85); c.quadraticCurveTo(L * 0.44, 0, L * 0.5, h * 0.85); c.lineTo(L * 0.33, h * 0.25);
  c.bezierCurveTo(L * 0.15, h * 1.1, -L * 0.42, h * 1.0, -L * 0.5, 0);
  c.fill(); shadowOff(c);
  // 구운 자국·노릇함
  c.save(); c.clip();
  c.fillStyle = 'rgba(190,120,40,0.22)'; c.fillRect(-L * 0.5, -h, L, h * 2);
  c.strokeStyle = 'rgba(60,30,10,0.55)'; c.lineWidth = L * 0.018;
  [-0.25, -0.08, 0.09].forEach(q => { c.beginPath(); c.moveTo(L * q, -h); c.lineTo(L * (q + 0.07), h); c.stroke(); });
  c.restore();
  c.strokeStyle = 'rgba(70,80,90,0.5)'; c.lineWidth = L * 0.008; c.beginPath(); c.moveTo(-L * 0.3, -h * 0.75); c.quadraticCurveTo(-L * 0.25, 0, -L * 0.32, h * 0.7); c.stroke();
  c.fillStyle = '#f5f5f4'; ell(c, -L * 0.38, -h * 0.2, L * 0.035, L * 0.035); c.fill();
  c.fillStyle = '#1f2937'; ell(c, -L * 0.38, -h * 0.2, L * 0.018, L * 0.018); c.fill();
  gloss(c, -L * 0.05, -h * 0.55, L * 0.25, h * 0.15, 0.55);
  c.restore();
}
function lyFish(c, u) { fishShape(c, u * 0.95); }
const LAYER_FN = { breadBottom: lyBreadBottom, breadTop: lyBreadTop, cheese: lyCheese, ham: lyHam, lettuce: lyLettuce, tomato: lyTomato, egg: lyEgg, carrot: lyCarrot, honey: lyHoney, bamboo: lyBamboo, meat: lyMeat, fish: lyFish };
// 샌드위치에 피자·과일 재료가 들어오면 조각을 한 줄로 늘어놓는다
function layerFn(id) {
  if (LAYER_FN[id]) return LAYER_FN[id];
  return (c, u) => { [-0.36, -0.12, 0.12, 0.36].forEach((q, i) => { c.save(); c.translate(q * u, 0); c.scale(1, 0.45); (PIECE_FN[id] || TOP_FN[id])(c, u * 0.13, i); c.restore(); }); };
}
const drawLayer = (ctx, id, x, y, w, rot = 0) => stamp(ctx, `ly:${id}`, 420, 1.5, layerFn(id), x, y, w, rot);

// ═══════════════ 피자 토핑 (위에서 본 모습, 반지름 u) ═══════════════
function tpCheese(c, u, v = 0) {
  const r = rng(51 + v);
  for (let i = 0; i < 7; i++) {
    c.save(); c.translate((r() - 0.5) * u * 1.3, (r() - 0.5) * u * 1.3); c.rotate(r() * 3);
    c.fillStyle = lg(c, 0, -u * 0.1, 0, u * 0.1, [[0, '#fff6c2'], [1, '#f2c246']]);
    c.beginPath(); c.roundRect(-u * 0.45, -u * 0.08, u * 0.9, u * 0.16, u * 0.08); c.fill();
    c.restore();
  }
}
function tpCheeseBaked(c, u, v = 0) {
  const r = rng(61 + v);
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 1.2, [[0, '#fff1a6'], [0.7, '#fbd157'], [1, '#eab33a']]);
  c.beginPath();
  for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, rr = u * (0.85 + r() * 0.35); if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill();
  for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(190,110,30,${0.25 + r() * 0.25})`; ell(c, (r() - 0.5) * u, (r() - 0.5) * u, u * (0.1 + r() * 0.12), u * (0.08 + r() * 0.08)); c.fill(); }
  gloss(c, -u * 0.25, -u * 0.25, u * 0.4, u * 0.25, 0.6);
}
function tpPepperoni(c, u, v = 0, baked = false) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.82, [[0, baked ? '#b8321f' : '#d24a33'], [0.8, baked ? '#8c1f10' : '#b02c1c'], [1, baked ? '#5a1207' : '#8a1d10']]);
  ell(c, 0, 0, u * 0.8, u * 0.8); c.fill();
  c.save(); ell(c, 0, 0, u * 0.78, u * 0.78); c.clip();
  speckle(c, 71 + v, 26, -u, -u, u, u, u * 0.02, u * 0.06, ['rgba(255,215,195,0.6)', 'rgba(255,190,170,0.45)', 'rgba(110,20,10,0.4)']);
  c.restore();
  gloss(c, -u * 0.25, -u * 0.3, u * 0.35, u * 0.15, baked ? 0.6 : 0.35);
}
function tpPepper(c, u, v = 0) {
  const ring = (rad, k) => { c.moveTo(rad * (1 + 0.08 * Math.sin(0)), 0); for (let i = 1; i <= 48; i++) { const a = i / 48 * TAU * k, rr = rad * (1 + 0.09 * Math.sin(4 * Math.abs(a) + v)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); };
  c.beginPath(); ring(u * 0.78, 1); ring(u * 0.56, -1);
  c.fillStyle = rg(c, 0, 0, u * 0.5, 0, 0, u * 0.8, [[0, '#9be27c'], [0.4, '#2fae45'], [1, '#127526']]); c.fill('evenodd');
  c.strokeStyle = 'rgba(230,255,220,0.6)'; c.lineWidth = u * 0.05; c.beginPath(); c.arc(0, 0, u * 0.6, -2.4, -1.2); c.stroke();
}
function tpMushroom(c, u) {
  c.fillStyle = lg(c, 0, -u * 0.7, 0, u * 0.7, [[0, '#f6ecdb'], [1, '#dfcbaa']]);
  c.beginPath(); c.moveTo(-u * 0.75, 0); c.bezierCurveTo(-u * 0.75, -u * 0.75, u * 0.75, -u * 0.75, u * 0.75, 0);
  c.quadraticCurveTo(u * 0.5, u * 0.12, u * 0.25, u * 0.08); c.lineTo(u * 0.25, u * 0.65); c.quadraticCurveTo(0, u * 0.78, -u * 0.25, u * 0.65); c.lineTo(-u * 0.25, u * 0.08); c.quadraticCurveTo(-u * 0.5, u * 0.12, -u * 0.75, 0); c.closePath();
  c.fill(); c.strokeStyle = '#8b6844'; c.lineWidth = u * 0.07; c.stroke();
  c.strokeStyle = 'rgba(140,105,70,0.45)'; c.lineWidth = u * 0.03;
  [-0.45, -0.2, 0.2, 0.45].forEach(q => { c.beginPath(); c.moveTo(q * u, -u * 0.05); c.lineTo(q * u * 0.6, -u * 0.35); c.stroke(); });
}
function tpCorn(c, u, v = 0) {
  const r = rng(81 + v);
  for (let i = 0; i < 3; i++) {
    const x = (r() - 0.5) * u * 0.9, y = (r() - 0.5) * u * 0.9;
    c.save(); c.translate(x, y); c.rotate(r() * 3);
    c.fillStyle = rg(c, -u * 0.08, -u * 0.08, 0, 0, 0, u * 0.32, [[0, '#fff3a0'], [0.6, '#fcd226'], [1, '#e1a406']]);
    c.beginPath(); c.roundRect(-u * 0.27, -u * 0.22, u * 0.54, u * 0.44, u * 0.16); c.fill();
    gloss(c, -u * 0.08, -u * 0.08, u * 0.12, u * 0.07, 0.75);
    c.restore();
  }
}
function tpOlive(c, u) {
  c.beginPath(); c.arc(0, 0, u * 0.55, 0, TAU); c.arc(0, 0, u * 0.22, 0, TAU, true);
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.6, [[0, '#5b4d66'], [0.6, '#2a2330'], [1, '#141016']]); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = u * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, u * 0.4, -2.6, -1.7); c.stroke();
}
function tpCarrot(c, u) {
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 0.7, [[0, '#ffc173'], [0.45, '#fb9a3c'], [0.8, '#f47c16'], [1, '#d9620b']]);
  ell(c, 0, 0, u * 0.68, u * 0.68); c.fill();
  c.strokeStyle = 'rgba(255,220,170,0.6)'; c.lineWidth = u * 0.04; ell(c, 0, 0, u * 0.36, u * 0.36); c.stroke();
  c.strokeStyle = 'rgba(200,90,10,0.35)'; c.lineWidth = u * 0.025;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.38, Math.sin(a) * u * 0.38); c.lineTo(Math.cos(a) * u * 0.62, Math.sin(a) * u * 0.62); c.stroke(); }
  gloss(c, -u * 0.25, -u * 0.25, u * 0.25, u * 0.15, 0.5);
}
function tpHoney(c, u) {
  c.fillStyle = 'rgba(240,160,20,0.85)';
  c.beginPath(); c.moveTo(-u * 0.8, -u * 0.1);
  c.bezierCurveTo(-u * 0.5, -u * 0.6, -u * 0.2, u * 0.5, u * 0.1, -u * 0.1); c.bezierCurveTo(u * 0.35, -u * 0.6, u * 0.6, u * 0.4, u * 0.85, 0);
  c.lineTo(u * 0.85, u * 0.16); c.bezierCurveTo(u * 0.6, u * 0.56, u * 0.35, -u * 0.44, u * 0.1, u * 0.06); c.bezierCurveTo(-u * 0.2, u * 0.66, -u * 0.5, -u * 0.44, -u * 0.8, u * 0.06); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,245,200,0.75)'; c.lineWidth = u * 0.05; c.beginPath(); c.moveTo(-u * 0.6, -u * 0.18); c.quadraticCurveTo(-u * 0.45, -u * 0.32, -u * 0.32, -u * 0.12); c.stroke();
}
function tpBamboo(c, u) { c.save(); c.translate(-u * 0.8, 0); c.rotate(-0.2); leafShape(c, u * 1.6, u * 0.28); c.restore(); }
function tpMeat(c, u, v = 0) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.25, 0, 0, 0, u * 0.7, [[0, '#a2592b'], [0.6, '#6e3414'], [1, '#3a1806']]);
  ell(c, 0, 0, u * 0.68, u * 0.66); c.fill();
  c.save(); ell(c, 0, 0, u * 0.68, u * 0.66); c.clip();
  speckle(c, 91 + v, 40, -u, -u, u, u, u * 0.02, u * 0.06, ['rgba(30,10,0,0.5)', 'rgba(200,120,60,0.35)', 'rgba(80,140,40,0.35)']);
  c.restore();
  gloss(c, -u * 0.22, -u * 0.25, u * 0.3, u * 0.18, 0.55);
}
function tpFish(c, u) { fishShape(c, u * 1.7); }
// 도토리 한 알 (옆모습)
function acornShape(c, u) {
  c.fillStyle = rg(c, -u * 0.2, u * 0.05, 0, 0, u * 0.15, u * 0.6, [[0, '#d9a066'], [0.5, '#b0702f'], [1, '#7a4416']]);
  c.beginPath(); c.moveTo(-u * 0.42, -u * 0.1); c.bezierCurveTo(-u * 0.45, u * 0.45, -u * 0.1, u * 0.72, 0, u * 0.78); c.bezierCurveTo(u * 0.1, u * 0.72, u * 0.45, u * 0.45, u * 0.42, -u * 0.1); c.closePath(); c.fill();
  gloss(c, -u * 0.18, u * 0.15, u * 0.1, u * 0.2, 0.55);
  c.fillStyle = lg(c, 0, -u * 0.45, 0, 0, [[0, '#9a7a4e'], [1, '#6b5030']]);
  ell(c, 0, -u * 0.15, u * 0.5, u * 0.26); c.fill();
  c.save(); ell(c, 0, -u * 0.15, u * 0.5, u * 0.26); c.clip();
  c.strokeStyle = 'rgba(60,40,20,0.45)'; c.lineWidth = u * 0.03;
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * u * 0.1 - u * 0.15, -u * 0.45); c.lineTo(i * u * 0.1 + u * 0.15, 0); c.stroke(); c.beginPath(); c.moveTo(i * u * 0.1 + u * 0.15, -u * 0.45); c.lineTo(i * u * 0.1 - u * 0.15, 0); c.stroke(); }
  c.restore();
  c.strokeStyle = '#5a3c1e'; c.lineWidth = u * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -u * 0.38); c.quadraticCurveTo(u * 0.04, -u * 0.5, u * 0.12, -u * 0.55); c.stroke();
}
function tpAcorn(c, u, v = 0) { c.rotate((v - 1) * 0.5); acornShape(c, u * 0.85); }
// 사과 한 조각 (반달 모양, 빨간 껍질 + 하얀 속 + 씨)
function appleWedge(c, u) {
  c.fillStyle = lg(c, 0, -u * 0.5, 0, u * 0.3, [[0, '#e0283a'], [1, '#a5101f']]);
  c.beginPath(); c.moveTo(-u * 0.8, 0); c.quadraticCurveTo(0, -u * 0.95, u * 0.8, 0); c.closePath(); c.fill();
  c.fillStyle = lg(c, 0, -u * 0.4, 0, u * 0.1, [[0, '#fff7dc'], [1, '#f1e1aa']]);
  c.beginPath(); c.moveTo(-u * 0.72, u * 0.02); c.quadraticCurveTo(0, -u * 0.78, u * 0.72, u * 0.02); c.lineTo(u * 0.72, u * 0.1); c.lineTo(-u * 0.72, u * 0.1); c.closePath(); c.fill();
  c.fillStyle = 'rgba(200,170,90,0.35)'; ell(c, 0, -u * 0.05, u * 0.3, u * 0.1); c.fill();
  c.fillStyle = '#4a2a10'; [-1, 1].forEach(k => { ell(c, k * u * 0.1, -u * 0.06, u * 0.05, u * 0.08, k * 0.4); c.fill(); });
  gloss(c, -u * 0.3, -u * 0.35, u * 0.2, u * 0.06, 0.6, -0.4);
}
function tpApple(c, u, v = 0) { c.rotate(v * 1.3); appleWedge(c, u); }
const TOP_FN = { cheese: tpCheese, pepperoni: tpPepperoni, pepper: tpPepper, mushroom: tpMushroom, corn: tpCorn, olive: tpOlive, carrot: tpCarrot, honey: tpHoney, bamboo: tpBamboo, meat: tpMeat, fish: tpFish, acorn: tpAcorn, apple: tpApple };

// ═══════════════ 과일 조각 (꼬치·피자용, 반지름 u) ═══════════════
function pcStrawberry(c, u) {
  const path = () => { c.beginPath(); c.moveTo(0, u * 0.85); c.bezierCurveTo(-u * 0.95, u * 0.2, -u * 0.8, -u * 0.8, 0, -u * 0.7); c.bezierCurveTo(u * 0.8, -u * 0.8, u * 0.95, u * 0.2, 0, u * 0.85); c.closePath(); };
  path(); c.fillStyle = '#c8102e'; c.fill();
  c.save(); path(); c.clip();
  c.fillStyle = rg(c, 0, -u * 0.05, 0, 0, 0, u * 0.85, [[0, '#fff5f5'], [0.35, '#ffc2c8'], [0.7, '#f2465a'], [0.92, '#d3122e']]);
  ell(c, 0, 0, u * 0.78, u * 0.82); c.fill();
  c.strokeStyle = 'rgba(255,240,240,0.65)'; c.lineWidth = u * 0.035;
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.35; c.beginPath(); c.moveTo(0, -u * 0.05); c.lineTo(Math.cos(a + Math.PI) * -u * 0.6, Math.sin(a + Math.PI) * -u * 0.6 + u * 0.1); c.stroke(); }
  c.restore();
  gloss(c, -u * 0.3, -u * 0.35, u * 0.22, u * 0.12, 0.5);
}
function pcBanana(c, u) {
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 0.85, [[0, '#fffbe6'], [0.6, '#fbf0c4'], [0.88, '#f2df99'], [1, '#e2c770']]);
  ell(c, 0, 0, u * 0.82, u * 0.8); c.fill();
  c.strokeStyle = 'rgba(200,170,90,0.35)'; c.lineWidth = u * 0.02;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.2, Math.sin(a) * u * 0.2); c.lineTo(Math.cos(a) * u * 0.7, Math.sin(a) * u * 0.7); c.stroke(); }
  c.fillStyle = 'rgba(110,80,30,0.55)'; [0, 2.1, 4.2].forEach(a => { ell(c, Math.cos(a) * u * 0.1, Math.sin(a) * u * 0.1, u * 0.04, u * 0.025, a); c.fill(); });
  gloss(c, -u * 0.3, -u * 0.3, u * 0.25, u * 0.15, 0.6);
}
function pcKiwi(c, u) {
  c.fillStyle = '#7a5631'; ell(c, 0, 0, u * 0.9, u * 0.84); c.fill();
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 0.85, [[0, '#f6f8dc'], [0.22, '#d6ea86'], [0.5, '#8fcc33'], [0.92, '#5e9e1c'], [1, '#4e8a15']]);
  ell(c, 0, 0, u * 0.84, u * 0.78); c.fill();
  c.strokeStyle = 'rgba(235,250,190,0.5)'; c.lineWidth = u * 0.02;
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * u * 0.25, Math.sin(a) * u * 0.23); c.lineTo(Math.cos(a) * u * 0.78, Math.sin(a) * u * 0.72); c.stroke(); }
  c.fillStyle = '#1a1410';
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + (i % 2) * 0.08, rr = u * (0.36 + (i % 3) * 0.04); ell(c, Math.cos(a) * rr, Math.sin(a) * rr * 0.93, u * 0.045, u * 0.025, a); c.fill(); }
  c.fillStyle = '#fbfbea'; ell(c, 0, 0, u * 0.2, u * 0.12); c.fill();
  gloss(c, -u * 0.3, -u * 0.35, u * 0.3, u * 0.15, 0.55);
}
function pcOrange(c, u) {
  // 귤 단면: 껍질 → 흰 속껍질 → 반투명 과육 10쪽
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.86, [[0, '#ffb04a'], [1, '#e8730c']]); ell(c, 0, 0, u * 0.85, u * 0.85); c.fill();
  c.fillStyle = '#fff3dc'; ell(c, 0, 0, u * 0.76, u * 0.76); c.fill();
  for (let i = 0; i < 10; i++) {
    const a0 = i / 10 * TAU + 0.04, a1 = (i + 1) / 10 * TAU - 0.04;
    c.fillStyle = rg(c, 0, 0, u * 0.05, 0, 0, u * 0.7, [[0, '#ffd27a'], [0.6, '#ffa82e'], [1, '#f7900f']]);
    c.beginPath(); c.moveTo(Math.cos((a0 + a1) / 2) * u * 0.08, Math.sin((a0 + a1) / 2) * u * 0.08); c.arc(0, 0, u * 0.7, a0, a1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,240,200,0.55)'; c.lineWidth = u * 0.015;
    const am = (a0 + a1) / 2; c.beginPath(); c.moveTo(Math.cos(am) * u * 0.2, Math.sin(am) * u * 0.2); c.lineTo(Math.cos(am) * u * 0.6, Math.sin(am) * u * 0.6); c.stroke();
  }
  c.fillStyle = '#fff3dc'; ell(c, 0, 0, u * 0.08, u * 0.08); c.fill();
  gloss(c, -u * 0.3, -u * 0.35, u * 0.3, u * 0.15, 0.55);
}
const PIECE_FN = { strawberry: pcStrawberry, banana: pcBanana, kiwi: pcKiwi, orange: pcOrange };

// ═══════════════ 통째 모습 (재료 칸 그림·도마 위 과일, 반지름 u) ═══════════════
function whStrawberry(c, u) {
  const path = () => { c.beginPath(); c.moveTo(0, u * 0.9); c.bezierCurveTo(-u * 0.9, u * 0.35, -u * 0.85, -u * 0.6, 0, -u * 0.55); c.bezierCurveTo(u * 0.85, -u * 0.6, u * 0.9, u * 0.35, 0, u * 0.9); c.closePath(); };
  shadowOn(c, u * 0.15, u * 0.06); path(); c.fillStyle = '#d0122d'; c.fill(); shadowOff(c);
  c.save(); path(); c.clip();
  c.fillStyle = rg(c, -u * 0.25, -u * 0.25, 0, 0, 0, u * 1.0, [[0, '#ff6a6a'], [0.5, '#e01b33'], [1, '#8f0a1b']]); c.fillRect(-u, -u, 2 * u, 2 * u);
  for (let row = 0; row < 7; row++) for (let k = 0; k < 7; k++) {
    const x = (k - 3 + (row % 2) * 0.5) * u * 0.24, y = -u * 0.38 + row * u * 0.19;
    c.fillStyle = 'rgba(120,0,15,0.35)'; ell(c, x, y, u * 0.05, u * 0.04); c.fill();
    c.fillStyle = '#f7d65a'; ell(c, x, y - u * 0.005, u * 0.025, u * 0.035); c.fill();
  }
  c.restore();
  gloss(c, -u * 0.3, -u * 0.2, u * 0.25, u * 0.16, 0.55, -0.4);
  c.fillStyle = '#2f8a2c';
  for (let i = 0; i < 6; i++) { c.save(); c.translate(0, -u * 0.55); c.rotate(-Math.PI / 2 + (i - 2.5) * 0.5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(u * 0.2, -u * 0.09, u * 0.38, 0); c.quadraticCurveTo(u * 0.2, u * 0.09, 0, 0); c.fill(); c.restore(); }
  c.fillStyle = '#4a7a2a'; c.beginPath(); c.roundRect(-u * 0.03, -u * 0.85, u * 0.06, u * 0.28, u * 0.03); c.fill();
}
function whBanana(c, u) {
  c.save(); c.rotate(-0.2);
  const path = () => { c.beginPath(); c.moveTo(-u * 1.0, -u * 0.32); c.bezierCurveTo(-u * 0.6, u * 0.6, u * 0.6, u * 0.6, u * 1.0, -u * 0.36); c.quadraticCurveTo(u * 0.96, -u * 0.12, u * 0.8, -u * 0.08); c.bezierCurveTo(u * 0.4, u * 0.18, -u * 0.4, u * 0.16, -u * 0.86, -u * 0.42); c.closePath(); };
  shadowOn(c, u * 0.12, u * 0.06); path(); c.fillStyle = '#f5d33a'; c.fill(); shadowOff(c);
  c.save(); path(); c.clip();
  c.fillStyle = lg(c, 0, -u * 0.1, 0, u * 0.45, [[0, '#fff59a'], [0.45, '#f9d531'], [1, '#cf980f']]); c.fillRect(-u * 1.2, -u, u * 2.4, u * 2);
  c.strokeStyle = 'rgba(170,120,10,0.45)'; c.lineWidth = u * 0.025; c.beginPath(); c.moveTo(-u * 0.92, -u * 0.36); c.bezierCurveTo(-u * 0.5, u * 0.42, u * 0.5, u * 0.42, u * 0.92, -u * 0.24); c.stroke();
  speckle(c, 101, 22, -u * 0.6, 0, u * 0.6, u * 0.4, u * 0.01, u * 0.025, ['rgba(110,70,10,0.35)']);
  c.restore();
  c.fillStyle = '#4a3418'; ell(c, -u * 0.95, -u * 0.38, u * 0.07, u * 0.06); c.fill();
  c.fillStyle = '#7a6a2a'; c.beginPath(); c.moveTo(u * 0.84, -u * 0.12); c.lineTo(u * 1.1, -u * 0.5); c.lineTo(u * 1.0, -u * 0.55); c.lineTo(u * 0.88, -u * 0.32); c.fill();
  gloss(c, -u * 0.2, u * 0.1, u * 0.4, u * 0.06, 0.6, 0.2);
  c.restore();
}
function whKiwi(c, u) {
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.3, 0, 0, 0, u * 0.95, [[0, '#a98058'], [0.7, '#80592f'], [1, '#5c3d1c']]);
  ell(c, 0, 0, u * 0.9, u * 0.72); c.fill(); shadowOff(c);
  c.save(); ell(c, 0, 0, u * 0.9, u * 0.72); c.clip();
  const r = rng(111); c.lineWidth = u * 0.012;
  for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 1.8 * u, y = (r() - 0.5) * 1.5 * u, a = r() * TAU; c.strokeStyle = r() > 0.5 ? 'rgba(210,175,130,0.5)' : 'rgba(60,35,15,0.4)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * u * 0.06, y + Math.sin(a) * u * 0.06); c.stroke(); }
  c.restore();
  c.fillStyle = '#4a3218'; ell(c, -u * 0.88, 0, u * 0.05, u * 0.06); c.fill();
}
function whOrange(c, u) {
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.35, 0, 0, 0, u * 0.9, [[0, '#ffc266'], [0.55, '#fb8b1a'], [1, '#d9620a']]);
  ell(c, 0, 0, u * 0.85, u * 0.78); c.fill(); shadowOff(c);
  c.save(); ell(c, 0, 0, u * 0.85, u * 0.78); c.clip();
  speckle(c, 121, 200, -u, -u, u, u, u * 0.008, u * 0.018, ['rgba(180,70,0,0.25)', 'rgba(255,220,160,0.3)']);
  c.restore();
  gloss(c, -u * 0.3, -u * 0.3, u * 0.3, u * 0.2, 0.6, -0.5);
  c.fillStyle = '#5b7a2a'; ell(c, 0, -u * 0.74, u * 0.08, u * 0.05); c.fill();
  c.save(); c.translate(u * 0.02, -u * 0.76); c.rotate(-0.5); leafShape(c, u * 0.5, u * 0.14); c.restore();
}
function whCarrot(c, u) {
  c.save(); c.rotate(0.6);
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u * 0.2, 0, u * 0.2, 0, [[0, '#ffb15c'], [0.45, '#fb7f1a'], [1, '#d55b06']]);
  c.beginPath(); c.moveTo(-u * 0.2, -u * 0.5); c.quadraticCurveTo(0, -u * 0.6, u * 0.2, -u * 0.5); c.lineTo(u * 0.03, u * 0.95); c.quadraticCurveTo(0, u * 1.0, -u * 0.03, u * 0.95); c.closePath(); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(160,60,0,0.4)'; c.lineWidth = u * 0.025;
  [-0.25, 0, 0.25, 0.5].forEach((q, i) => { c.beginPath(); c.moveTo(-u * 0.13 + i * 0.01 * u, q * u); c.lineTo(u * (i % 2 ? 0.02 : -0.04), q * u + u * 0.04); c.stroke(); });
  gloss(c, -u * 0.08, -u * 0.1, u * 0.05, u * 0.3, 0.45);
  [-0.4, 0, 0.4].forEach(a => { c.save(); c.translate(0, -u * 0.52); c.rotate(-Math.PI / 2 + a); leafShape(c, u * 0.5, u * 0.1); c.restore(); });
  c.restore();
}
function whHoney(c, u) {
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.roundRect(-u * 0.6, -u * 0.5, u * 1.2, u * 1.3, u * 0.25); c.fill(); shadowOff(c);
  c.fillStyle = lg(c, -u * 0.6, 0, u * 0.6, 0, [[0, '#c0700a'], [0.35, '#f5b324'], [0.7, '#e89512'], [1, '#a65c06']]);
  c.beginPath(); c.roundRect(-u * 0.56, -u * 0.3, u * 1.12, u * 1.06, u * 0.22); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.roundRect(-u * 0.45, -u * 0.2, u * 0.12, u * 0.8, u * 0.06); c.fill();
  c.fillStyle = lg(c, 0, -u * 0.8, 0, -u * 0.45, [[0, '#d9a35c'], [1, '#9a6326']]);
  c.beginPath(); c.roundRect(-u * 0.55, -u * 0.78, u * 1.1, u * 0.32, u * 0.08); c.fill();
  c.strokeStyle = '#7a4a18'; c.lineWidth = u * 0.03; c.setLineDash([u * 0.06, u * 0.05]); c.beginPath(); c.moveTo(-u * 0.5, -u * 0.5); c.lineTo(u * 0.5, -u * 0.5); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(245,170,30,0.95)'; c.beginPath(); c.moveTo(u * 0.25, -u * 0.46); c.quadraticCurveTo(u * 0.3, -u * 0.15, u * 0.22, -u * 0.05); c.quadraticCurveTo(u * 0.18, -u * 0.2, u * 0.15, -u * 0.46); c.fill();
}
function whBamboo(c, u) {
  c.save(); c.rotate(0.35);
  c.fillStyle = lg(c, -u * 0.1, 0, u * 0.1, 0, [[0, '#6fa83c'], [0.5, '#a6d16a'], [1, '#4f7f25']]);
  c.beginPath(); c.roundRect(-u * 0.09, -u * 0.95, u * 0.18, u * 1.9, u * 0.06); c.fill();
  c.fillStyle = '#4a7a22'; [-0.4, 0.3].forEach(q => { c.beginPath(); c.roundRect(-u * 0.11, q * u, u * 0.22, u * 0.05, u * 0.02); c.fill(); });
  c.restore();
  [[-0.1, -0.3, -2.4], [0.05, 0.1, -0.5], [0.1, -0.5, -0.9]].forEach(([x, y, a]) => { c.save(); c.translate(x * u, y * u); c.rotate(a); leafShape(c, u * 0.85, u * 0.17); c.restore(); });
}
function whMeat(c, u) {
  c.save(); c.rotate(-0.5);
  c.fillStyle = '#f4efe6'; c.beginPath(); c.roundRect(u * 0.25, -u * 0.09, u * 0.6, u * 0.18, u * 0.08); c.fill();
  [-1, 1].forEach(k => { ell(c, u * 0.85, k * u * 0.11, u * 0.12, u * 0.11); c.fill(); });
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.2, 0, -u * 0.15, 0, u * 0.75, [[0, '#c27a3c'], [0.6, '#8a4318'], [1, '#55250a']]);
  c.beginPath(); c.moveTo(u * 0.3, -u * 0.13); c.bezierCurveTo(u * 0.1, -u * 0.62, -u * 0.95, -u * 0.6, -u * 0.85, 0); c.bezierCurveTo(-u * 0.95, u * 0.6, u * 0.1, u * 0.62, u * 0.3, u * 0.13); c.closePath(); c.fill(); shadowOff(c);
  c.save(); c.clip(); speckle(c, 131, 50, -u, -u * 0.6, u * 0.3, u * 0.6, u * 0.02, u * 0.05, ['rgba(40,15,0,0.4)', 'rgba(230,160,90,0.3)']); c.restore();
  gloss(c, -u * 0.4, -u * 0.22, u * 0.3, u * 0.12, 0.55);
  c.restore();
}
function whFish(c, u) { fishShape(c, u * 1.9); }
function whCheese(c, u) {
  c.save(); c.rotate(-0.12);
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = '#e3a313'; c.beginPath(); c.roundRect(-u * 0.72, -u * 0.62, u * 1.44, u * 1.32, u * 0.06); c.fill(); shadowOff(c);
  c.fillStyle = lg(c, -u, -u, u, u, [[0, '#ffe98a'], [0.5, '#fdd040'], [1, '#f0b21c']]);
  c.beginPath(); c.roundRect(-u * 0.72, -u * 0.7, u * 1.44, u * 1.32, u * 0.06); c.fill();
  [[-0.35, -0.3, 0.13], [0.3, 0.1, 0.17], [-0.15, 0.35, 0.09], [0.45, -0.42, 0.08]].forEach(([x, y, r]) => { c.fillStyle = rg(c, x * u, y * u, 0, x * u, y * u, r * u, [[0, '#e8a516'], [1, '#f7c63a']]); ell(c, x * u, y * u, r * u, r * u * 0.85); c.fill(); });
  gloss(c, -u * 0.3, -u * 0.45, u * 0.4, u * 0.12, 0.55);
  c.restore();
}
function whHam(c, u) {
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = '#d06a78'; ell(c, 0, 0, u * 0.86, u * 0.8); c.fill(); shadowOff(c);
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.82, [[0, '#ffd0d6'], [0.6, '#f59aa7'], [1, '#e07c8b']]);
  ell(c, 0, 0, u * 0.78, u * 0.72); c.fill();
  c.strokeStyle = 'rgba(255,240,242,0.7)'; c.lineWidth = u * 0.04; c.beginPath(); c.arc(0, 0, u * 0.82, 0.3, 2.2); c.stroke();
  c.strokeStyle = 'rgba(255,225,230,0.5)'; c.lineWidth = u * 0.025;
  [[-0.4, -0.2], [0.1, 0.3], [0.2, -0.35]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x * u, y * u); c.quadraticCurveTo((x + 0.15) * u, (y + 0.1) * u, (x + 0.3) * u, y * u); c.stroke(); });
  gloss(c, -u * 0.3, -u * 0.35, u * 0.3, u * 0.12, 0.45);
}
function whLettuce(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, 0, -u, 0, u, [[0, '#c7f39a'], [0.6, '#79c64b'], [1, '#3f8a24']]);
  c.beginPath();
  for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, rr = u * (0.78 + 0.1 * Math.sin(a * 9) + 0.05 * Math.sin(a * 23)); const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.9; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.closePath(); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(240,255,220,0.8)'; c.lineWidth = u * 0.06; c.beginPath(); c.moveTo(0, u * 0.75); c.lineTo(0, -u * 0.55); c.stroke();
  c.lineWidth = u * 0.025;
  [-0.4, -0.1, 0.2, 0.45].forEach(y => [-1, 1].forEach(k => { c.beginPath(); c.moveTo(0, y * u); c.quadraticCurveTo(k * u * 0.3, (y - 0.1) * u, k * u * 0.6, (y - 0.25) * u); c.stroke(); }));
}
function whTomato(c, u) {
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = '#c81e10'; ell(c, 0, 0, u * 0.85, u * 0.82); c.fill(); shadowOff(c);
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 0.8, [[0, '#ff8f7a'], [0.5, '#f1452e'], [1, '#d42a17']]); ell(c, 0, 0, u * 0.78, u * 0.75); c.fill();
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + 0.5;
    c.fillStyle = 'rgba(255,170,140,0.85)'; ell(c, Math.cos(a) * u * 0.38, Math.sin(a) * u * 0.36, u * 0.22, u * 0.15, a); c.fill();
    c.fillStyle = '#f8d76b';
    for (let k = 0; k < 4; k++) { ell(c, Math.cos(a) * u * (0.28 + k * 0.06), Math.sin(a) * u * (0.27 + k * 0.05) + (k % 2 ? 1 : -1) * u * 0.04, u * 0.035, u * 0.022, a); c.fill(); }
  }
  c.fillStyle = '#ffd0c4'; ell(c, 0, 0, u * 0.12, u * 0.12); c.fill();
  gloss(c, -u * 0.35, -u * 0.35, u * 0.3, u * 0.14, 0.6, -0.6);
}
function whEgg(c, u) {
  [[-0.38, 0.1, 0.25], [0.38, -0.08, -0.25]].forEach(([x, y, rot]) => {
    c.save(); c.translate(x * u, y * u); c.rotate(rot);
    shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, 0, -u * 0.6, 0, u * 0.6, [[0, '#ffffff'], [1, '#e7e0d2']]); ell(c, 0, 0, u * 0.42, u * 0.6); c.fill(); shadowOff(c);
    c.fillStyle = rg(c, -u * 0.05, -u * 0.05, 0, 0, 0, u * 0.25, [[0, '#ffe07a'], [0.6, '#fbbd23'], [1, '#e8920b']]); ell(c, 0, u * 0.03, u * 0.24, u * 0.27); c.fill();
    gloss(c, -u * 0.06, -u * 0.06, u * 0.08, u * 0.06, 0.8);
    c.restore();
  });
}
const whKiwiCut = (c, u) => { c.save(); c.translate(-u * 0.28, -u * 0.2); whKiwi(c, u * 0.75); c.restore(); c.save(); c.translate(u * 0.32, u * 0.28); shadowOn(c, u * 0.1, u * 0.05); pcKiwi(c, u * 0.62); shadowOff(c); c.restore(); };
function whAcorn(c, u) {
  [[-0.38, 0.22, -0.35], [0.38, 0.25, 0.3], [0, -0.3, 0]].forEach(([x, y, a]) => { c.save(); c.translate(x * u, y * u); c.rotate(a); shadowOn(c, u * 0.08, u * 0.04); acornShape(c, u * 0.68); shadowOff(c); c.restore(); });
}
// 소시지: 통 소시지 하나 + 동그랗게 썬 조각 둘
function whPepperoni(c, u) {
  c.save(); c.rotate(-0.45); c.translate(-u * 0.1, -u * 0.15);
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = lg(c, 0, -u * 0.2, 0, u * 0.2, [[0, '#d9543c'], [0.45, '#b4301e'], [1, '#6e160b']]);
  c.beginPath(); c.roundRect(-u * 0.75, -u * 0.19, u * 1.5, u * 0.38, u * 0.19); c.fill(); shadowOff(c);
  c.save(); c.clip(); speckle(c, 181, 40, -u * 0.75, -u * 0.19, u * 0.75, u * 0.19, u * 0.01, u * 0.025, ['rgba(255,210,190,0.45)', 'rgba(90,15,5,0.35)']); c.restore();
  gloss(c, -u * 0.1, -u * 0.09, u * 0.5, u * 0.05, 0.6);
  c.strokeStyle = '#7a4a26'; c.lineWidth = u * 0.04; c.lineCap = 'round';
  [-1, 1].forEach(k => { c.beginPath(); c.moveTo(k * u * 0.75, 0); c.lineTo(k * u * 0.86, k * u * 0.03); c.stroke(); });
  c.restore();
  [[0.35, 0.45, 0], [-0.1, 0.55, 1]].forEach(([x, y, v]) => { c.save(); c.translate(x * u, y * u); shadowOn(c, u * 0.06, u * 0.03); tpPepperoni(c, u * 0.3, v); shadowOff(c); c.restore(); });
}
function whApple(c, u) {
  c.save(); c.translate(-u * 0.15, -u * 0.08);
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.25, -u * 0.25, u * 0.05, 0, 0, u * 0.75, [[0, '#ff6b6b'], [0.45, '#e11d2e'], [1, '#8f0d18']]);
  c.beginPath(); c.moveTo(0, -u * 0.5);
  c.bezierCurveTo(u * 0.35, -u * 0.72, u * 0.82, -u * 0.45, u * 0.7, u * 0.1); c.bezierCurveTo(u * 0.6, u * 0.6, u * 0.2, u * 0.75, 0, u * 0.6);
  c.bezierCurveTo(-u * 0.2, u * 0.75, -u * 0.6, u * 0.6, -u * 0.7, u * 0.1); c.bezierCurveTo(-u * 0.82, -u * 0.45, -u * 0.35, -u * 0.72, 0, -u * 0.5); c.fill(); shadowOff(c);
  c.save(); c.clip(); speckle(c, 171, 40, -u * 0.7, -u * 0.6, u * 0.7, u * 0.7, u * 0.008, u * 0.018, ['rgba(255,220,160,0.45)']); c.restore();
  gloss(c, -u * 0.32, -u * 0.25, u * 0.18, u * 0.1, 0.75, -0.5);
  c.strokeStyle = '#5a3a1a'; c.lineWidth = u * 0.06; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -u * 0.48); c.quadraticCurveTo(u * 0.02, -u * 0.68, u * 0.1, -u * 0.78); c.stroke();
  c.save(); c.translate(u * 0.1, -u * 0.66); c.rotate(-0.5); leafShape(c, u * 0.4, u * 0.11); c.restore();
  c.restore();
  c.save(); c.translate(u * 0.45, u * 0.5); c.rotate(-0.3); shadowOn(c, u * 0.08, u * 0.04); appleWedge(c, u * 0.42); shadowOff(c); c.restore();
}
// 옥수수: 껍질이 벌어진 옥수수 한 자루
function whCorn(c, u) {
  c.save(); c.rotate(0.5);
  shadowOn(c, u * 0.12, u * 0.06);
  [[-1, 0.35], [1, -0.3]].forEach(([k, a]) => { c.save(); c.translate(0, u * 0.55); c.rotate(Math.PI + k * 0.35 + a * 0.2); leafShape(c, u * 0.95, u * 0.2); c.restore(); });
  c.fillStyle = '#e8a908'; c.beginPath(); c.roundRect(-u * 0.27, -u * 0.8, u * 0.54, u * 1.45, u * 0.27); c.fill(); shadowOff(c);
  c.save(); c.beginPath(); c.roundRect(-u * 0.27, -u * 0.8, u * 0.54, u * 1.45, u * 0.27); c.clip();
  for (let row = 0; row < 13; row++) for (let col = -2; col <= 2; col++) {
    const x = col * u * 0.105 + (row % 2) * u * 0.05, y = -u * 0.74 + row * u * 0.11, sh = 1 - Math.abs(col) * 0.18;
    c.fillStyle = rg(c, x - u * 0.02, y - u * 0.02, 0, x, y, u * 0.07, [[0, '#fff3a0'], [0.6, '#fcd226'], [1, '#d99a05']]);
    ell(c, x, y, u * 0.048 * sh, u * 0.05); c.fill();
  }
  c.restore();
  gloss(c, -u * 0.1, -u * 0.3, u * 0.06, u * 0.35, 0.5);
  [[-1, -0.25], [1, 0.3]].forEach(([k, a]) => { c.save(); c.translate(k * u * 0.05, u * 0.62); c.rotate(-Math.PI / 2 + k * 0.5 + a); leafShape(c, u * 0.7, u * 0.17); c.restore(); });
  c.restore();
}
const WHOLE_FN = { corn: whCorn, acorn: whAcorn, apple: whApple, pepperoni: whPepperoni, strawberry: whStrawberry, banana: whBanana, kiwi: whKiwiCut, orange: whOrange, carrot: whCarrot, honey: whHoney, bamboo: whBamboo, meat: whMeat, fish: whFish, cheese: whCheese, ham: whHam, lettuce: whLettuce, tomato: whTomato, egg: whEgg };
// 재료 칸 그림: 통째 그림이 있으면 그것, 없으면 토핑 그림 몇 개
function iconFn(id) {
  if (WHOLE_FN[id]) return WHOLE_FN[id];
  return (c, u) => { [[-0.35, -0.3], [0.35, -0.2], [0, 0.35]].forEach(([x, y], i) => { c.save(); c.translate(x * u, y * u); shadowOn(c, u * 0.08, u * 0.04); TOP_FN[id](c, u * 0.45, i); shadowOff(c); c.restore(); }); };
}
const drawIcon = (ctx, id, x, y, r, rot = 0, alpha = 1) => stamp(ctx, `ic:${id}`, 110, 2.4, iconFn(id), x, y, r, rot, alpha);
// 도마 위 통과일 (키위는 칸 그림과 달리 자르기 전 통째로)
export const drawWhole = (ctx, id, x, y, r) => stamp(ctx, `wh:${id}`, 110, 2.4, id === 'kiwi' ? whKiwi : WHOLE_FN[id], x, y, r);
const drawTop = (ctx, id, x, y, r, rot, v, baked) => {
  if (id === 'cheese') return stamp(ctx, `tp:${baked ? 'cb' : 'c'}:${v}`, 70, 3, (c, u) => (baked ? tpCheeseBaked : tpCheese)(c, u, v), x, y, r, rot);
  if (PIECE_FN[id]) return stamp(ctx, `pc:${id}`, 90, 2.4, PIECE_FN[id], x, y, r * 0.95, rot);
  const k = id === 'pepperoni' && baked ? 'pb' : '';
  return stamp(ctx, `tp:${id}${k}:${v % 3}`, 70, 3.6, (c, u) => { shadowOn(c, u * 0.1, u * 0.05); TOP_FN[id](c, u, v % 3, !!k); shadowOff(c); }, x, y, r, rot);
};
const drawPiece = (ctx, id, x, y, r, rot = 0) => {
  if (PIECE_FN[id]) return stamp(ctx, `pc:${id}`, 90, 2.4, PIECE_FN[id], x, y, r, rot);
  return stamp(ctx, `tp:${id}:0`, 70, 3.6, (c, u) => { shadowOn(c, u * 0.1, u * 0.05); TOP_FN[id](c, u, 0); shadowOff(c); }, x, y, r * 0.95, rot);
};

// ═══════════════ 그릇·도구 ═══════════════
function drawPlate(ctx, x, y, rx) {
  const ry = rx * 0.32;
  ctx.save();
  shadowOn(ctx, rx * 0.12, rx * 0.05, 'rgba(60,40,20,0.3)');
  ctx.fillStyle = lg(ctx, 0, y - ry, 0, y + ry, [[0, '#ffffff'], [1, '#dcd7cf']]); ell(ctx, x, y, rx, ry); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = lg(ctx, 0, y - ry, 0, y + ry, [[0, '#ece8e1'], [1, '#ffffff']]); ell(ctx, x, y, rx * 0.72, ry * 0.68); ctx.fill();
  ctx.strokeStyle = 'rgba(160,150,135,0.35)'; ctx.lineWidth = Math.max(1, rx * 0.012); ell(ctx, x, y, rx * 0.72, ry * 0.68); ctx.stroke();
  ctx.restore();
}
function drawBoard(ctx, x, y, w, h) {
  ctx.save();
  shadowOn(ctx, w * 0.05, w * 0.02, 'rgba(60,30,10,0.35)');
  ctx.fillStyle = lg(ctx, x - w / 2, y - h / 2, x + w / 2, y + h / 2, [[0, '#e9c48f'], [0.5, '#d9a965'], [1, '#c48d4a']]);
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.12); ctx.fill(); shadowOff(ctx);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.12); ctx.clip();
  const r = rng(7); ctx.lineWidth = Math.max(1, h * 0.008);
  for (let i = 0; i < 22; i++) { const yy = y - h / 2 + r() * h; ctx.strokeStyle = `rgba(150,95,40,${0.12 + r() * 0.15})`; ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.bezierCurveTo(x - w / 6, yy + (r() - 0.5) * h * 0.08, x + w / 6, yy + (r() - 0.5) * h * 0.08, x + w / 2, yy + (r() - 0.5) * h * 0.04); ctx.stroke(); }
  ctx.restore();
  // 손잡이 구멍
  ctx.fillStyle = 'rgba(110,70,30,0.55)'; ell(ctx, x + w / 2 - h * 0.14, y - h * 0.3, h * 0.05, h * 0.05); ctx.fill();
  ctx.restore();
}
function drawPizzaBoard(ctx, x, y, R) {
  ctx.save();
  shadowOn(ctx, R * 0.1, R * 0.04, 'rgba(60,30,10,0.35)');
  ctx.fillStyle = lg(ctx, x - R, y - R, x + R, y + R, [[0, '#d6a464'], [1, '#b98243']]);
  ctx.beginPath(); ctx.roundRect(x + R * 0.9, y - R * 0.16, R * 0.5, R * 0.32, R * 0.12); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, R * 1.12, 0, TAU); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(120,75,30,0.25)'; ctx.lineWidth = Math.max(1, R * 0.01);
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(x - R * 1.1, y + i * R * 0.2); ctx.lineTo(x + R * 1.1, y + i * R * 0.2 + R * 0.03); ctx.stroke(); }
  ctx.restore();
}
function drawKnife(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = lg(ctx, 0, -s * 0.12, 0, s * 0.1, [[0, '#f8fafc'], [0.5, '#cbd5e1'], [1, '#94a3b8']]);
  ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.08); ctx.lineTo(s * 0.75, -s * 0.06); ctx.quadraticCurveTo(s * 0.85, s * 0.02, s * 0.72, s * 0.09); ctx.lineTo(-s * 0.05, s * 0.09); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lg(ctx, 0, -s * 0.08, 0, s * 0.08, [[0, '#5b3a1e'], [1, '#2e1a0b']]);
  ctx.beginPath(); ctx.roundRect(-s * 0.5, -s * 0.07, s * 0.47, s * 0.15, s * 0.05); ctx.fill();
  ctx.fillStyle = '#d1d5db'; [-0.4, -0.25, -0.1].forEach(q => { ell(ctx, s * q, 0, s * 0.015, s * 0.015); ctx.fill(); });
  ctx.restore();
}
function drawOven(ctx, x, y, s, glow) {
  ctx.save();
  shadowOn(ctx, s * 0.12, s * 0.05, 'rgba(40,30,20,0.35)');
  ctx.fillStyle = lg(ctx, x - s, y - s, x + s, y + s, [[0, '#f1f5f9'], [0.5, '#cbd5e1'], [1, '#94a3b8']]);
  ctx.beginPath(); ctx.roundRect(x - s, y - s * 0.95, s * 2, s * 1.9, s * 0.16); ctx.fill(); shadowOff(ctx);
  // 조절 손잡이
  ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(x - s * 0.9, y - s * 0.86, s * 1.8, s * 0.32, s * 0.08); ctx.fill();
  [-0.55, 0, 0.55].forEach((q, i) => {
    ctx.fillStyle = lg(ctx, 0, y - s * 0.8, 0, y - s * 0.6, [[0, '#e2e8f0'], [1, '#64748b']]); ell(ctx, x + q * s, y - s * 0.7, s * 0.1, s * 0.1); ctx.fill();
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = s * 0.025; ctx.beginPath(); const a = -Math.PI / 2 + (i === 1 ? glow * 4 : 0.6); ctx.moveTo(x + q * s, y - s * 0.7); ctx.lineTo(x + q * s + Math.cos(a) * s * 0.08, y - s * 0.7 + Math.sin(a) * s * 0.08); ctx.stroke();
  });
  ctx.fillStyle = glow > 0 ? '#ef4444' : '#475569'; ell(ctx, x + s * 0.82, y - s * 0.7, s * 0.04, s * 0.04); ctx.fill();
  // 창
  const wy = y - s * 0.42, wh = s * 1.15;
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(x - s * 0.82, wy, s * 1.64, wh, s * 0.1); ctx.fill();
  if (glow > 0) { ctx.fillStyle = rg(ctx, x, wy + wh * 0.6, 0, x, wy + wh * 0.6, s * 0.9, [[0, `rgba(255,170,60,${0.85 * glow})`], [1, `rgba(255,90,20,${0.25 * glow})`]]); ctx.beginPath(); ctx.roundRect(x - s * 0.82, wy, s * 1.64, wh, s * 0.1); ctx.fill(); }
  ctx.restore();
  return { wx: x, wy: wy + wh * 0.55, wr: s * 0.62 };
}
function drawOvenGlass(ctx, x, y, s, glow) {
  const wy = y - s * 0.42, wh = s * 1.15;
  ctx.save();
  ctx.fillStyle = 'rgba(200,220,255,0.12)'; ctx.beginPath(); ctx.roundRect(x - s * 0.82, wy, s * 1.64, wh, s * 0.1); ctx.fill();
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = s * 0.06; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(x - s * 0.6, wy + wh * 0.15); ctx.lineTo(x - s * 0.2, wy + wh * 0.15); ctx.stroke();
  // 손잡이
  ctx.fillStyle = lg(ctx, 0, wy + wh + s * 0.05, 0, wy + wh + s * 0.15, [[0, '#e2e8f0'], [1, '#64748b']]);
  ctx.beginPath(); ctx.roundRect(x - s * 0.6, wy + wh + s * 0.06, s * 1.2, s * 0.1, s * 0.05); ctx.fill();
  if (glow > 0.2) {
    ctx.strokeStyle = `rgba(255,${120 + Math.floor(glow * 80)},40,0.8)`; ctx.lineWidth = s * 0.05;
    for (let i = 0; i < 3; i++) { const yy = wy + wh * 0.92; ctx.beginPath(); ctx.moveTo(x - s * 0.6 + i * s * 0.6, yy); ctx.lineTo(x - s * 0.3 + i * s * 0.6, yy); ctx.stroke(); }
  }
  ctx.restore();
}

// ═══════════════ 완성 음식 그리기 ═══════════════
// 샌드위치: 접시 위로 층층이 (x,y = 가운데, R = 크기 기준). 돌려주는 값: 다음 층이 놓일 윗면 y
function sandwichGeom(x, y, R) { return { w: R * 1.7, base: y + R * 0.62, plateY: y + R * 0.68 }; }
// 비스듬히 위에서 본 각도: 층마다 옆면(띠) + 그 위 윗면(눌린 위에서 본 그림). 다음 층이 덮고 가장자리만 삐져나온다
const SW_K = 0.32;   // 윗면을 세로로 누르는 비율 (작을수록 옆에서 보는 쪽)
function breadSliceTop(c, u, toast) {
  const path = (k) => {
    const s = u * k;
    c.beginPath(); c.moveTo(-s * 0.95, s * 0.95); c.lineTo(-s * 0.95, -s * 0.55);
    c.bezierCurveTo(-s * 1.08, -s * 1.02, -s * 0.5, -s * 1.1, 0, -s * 0.92);
    c.bezierCurveTo(s * 0.5, -s * 1.1, s * 1.08, -s * 1.02, s * 0.95, -s * 0.55);
    c.lineTo(s * 0.95, s * 0.95); c.quadraticCurveTo(s * 0.95, s * 1.0, s * 0.88, s * 1.0); c.lineTo(-s * 0.88, s * 1.0); c.quadraticCurveTo(-s * 0.95, s * 1.0, -s * 0.95, s * 0.95); c.closePath();
  };
  path(1); c.fillStyle = lg(c, -u, -u, u, u, [[0, '#d99a55'], [0.5, '#c27d3a'], [1, '#9c5c22']]); c.fill();
  path(0.9); c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 1.2, toast ? [[0, '#f6dba6'], [0.7, '#eec98a'], [1, '#e2b26a']] : [[0, '#fff6dc'], [0.7, '#f8e6bb'], [1, '#efd49a']]); c.fill();
  c.save(); path(0.9); c.clip();
  speckle(c, toast ? 341 : 331, 260, -u, -u, u, u, u * 0.006, u * 0.022, ['rgba(190,145,85,0.45)', 'rgba(215,175,115,0.4)', 'rgba(255,255,255,0.6)']);
  c.restore();
}
function friedEgg(c, u) {
  c.fillStyle = '#fffdf7'; c.beginPath();
  for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, rr = u * (0.82 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  c.closePath(); c.fill(); c.strokeStyle = 'rgba(210,190,150,0.6)'; c.lineWidth = u * 0.02; c.stroke();
  c.fillStyle = rg(c, -u * 0.08, -u * 0.08, 0, u * 0.05, 0, u * 0.32, [[0, '#ffe08a'], [0.6, '#fbbf24'], [1, '#e8930a']]); ell(c, u * 0.05, 0, u * 0.3, u * 0.3); c.fill();
  gloss(c, -u * 0.05, -u * 0.1, u * 0.12, u * 0.08, 0.85);
}
function topFaceFn(id) {
  if (id === 'breadBottom') return (c, u) => breadSliceTop(c, u, false);
  if (id === 'breadTop') return (c, u) => breadSliceTop(c, u, true);
  if (id === 'cheese') return (c, u) => { c.save(); c.rotate(0.22); shadowOn(c, u * 0.05, u * 0.02); c.fillStyle = lg(c, -u, -u, u, u, [[0, '#ffe98a'], [0.5, '#fdd040'], [1, '#f0b21c']]); c.beginPath(); c.roundRect(-u * 0.92, -u * 0.92, u * 1.84, u * 1.84, u * 0.05); c.fill(); shadowOff(c); gloss(c, -u * 0.3, -u * 0.4, u * 0.5, u * 0.15, 0.5); c.restore(); };
  if (id === 'ham') return (c, u) => { shadowOn(c, u * 0.05, u * 0.02); whHam(c, u * 1.12); shadowOff(c); };
  if (id === 'lettuce') return (c, u) => [[-0.35, -0.2, 0.95, 0], [0.4, -0.1, 0.9, 1], [0, 0.3, 1.0, 2]].forEach(([x, y, k, i]) => {
    c.save(); c.translate(x * u, y * u); const r = u * k;
    c.fillStyle = rg(c, -r * 0.2, -r * 0.2, 0, 0, 0, r, [[0, '#d9f7a8'], [0.5, '#9ad76a'], [1, '#4f9a2e']]);
    c.beginPath(); for (let j = 0; j <= 72; j++) { const a = j / 72 * TAU, rr = r * (0.8 + 0.09 * Math.sin(a * 11 + i) + 0.05 * Math.sin(a * 27 + i * 2)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.85); } c.closePath();
    shadowOn(c, u * 0.06, u * 0.03); c.fill(); shadowOff(c);
    c.strokeStyle = 'rgba(245,255,225,0.35)'; c.lineWidth = r * 0.025;
    for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + i; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(a + 0.3) * r * 0.4, Math.sin(a + 0.3) * r * 0.35, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.65); c.stroke(); }
    c.restore();
  });
  if (id === 'tomato') return (c, u) => [[-0.48, -0.45], [0.48, -0.45], [-0.48, 0.45], [0.48, 0.45]].forEach(([x, y]) => { c.save(); c.translate(x * u, y * u); whTomato(c, u * 0.56); c.restore(); });
  if (id === 'egg') return (c, u) => { shadowOn(c, u * 0.05, u * 0.02); friedEgg(c, u); shadowOff(c); };
  return (c, u) => {
    const pts = [[0, 0], [-0.55, -0.45], [0.55, -0.45], [-0.6, 0.45], [0.6, 0.45], [0, -0.7], [0, 0.7]];
    pts.forEach(([x, y], i) => { c.save(); c.translate(x * u, y * u); c.rotate(i * 1.3); shadowOn(c, u * 0.05, u * 0.02); (PIECE_FN[id] || TOP_FN[id])(c, u * 0.3, i % 3); shadowOff(c); c.restore(); });
  };
}
function drawTopFace(ctx, id, x, y, w, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, SW_K);
  stamp(ctx, `tv:${id}`, 160, 3, topFaceFn(id), 0, 0, w / 2);
  ctx.restore();
}
function drawSandwich(ctx, st, x, y, R, t, opts = {}) {
  const { w, base, plateY } = sandwichGeom(x, y, R);
  if (!opts.noPlate) drawPlate(ctx, x, plateY, R * 1.15);
  let top = base;
  const sway = Math.min(1, st.layers.length / 9) * Math.sin(t * 2.4) * 0.012;
  const fw = w;   // 윗면 폭 (빵 폭)
  const put = (id, dx, rot, k, faceId = id, sideId = id) => {
    const th = (LAYER_TH[id] || 0.05) * w;
    const lean = sway * k, cx = x + dx * w + lean * w * 2;
    drawLayer(ctx, sideId, cx, top - th / 2, w, rot * 0.3 + lean);
    drawTopFace(ctx, faceId, cx, top - th - fw / 2 * SW_K * 0.92, fw, rot);
    top -= th * 0.9;
  };
  put('breadBottom', 0, 0, 0);
  st.layers.forEach((l, i) => put(l.id, l.dx, l.rot * 4, i + 1));
  if (st.topBread != null) {
    const fall = easeOut(st.topBread), k = st.layers.length + 1, lean = sway * k;
    const th = LAYER_TH.breadBottom * w, off = (1 - fall) * R * 1.4;
    drawLayer(ctx, 'breadBottom', x + lean * w * 2, top - th / 2 - off, w, lean);
    drawTopFace(ctx, 'breadTop', x + lean * w * 2, top - th - fw / 2 * SW_K * 0.92 - off, fw, 0);
    top -= th;
  }
  return top;
}
// 피자 (위에서 본 동그라미)
function drawPizza(ctx, st, x, y, R, opts = {}) {
  const bk = clamp01(st.bake || 0);
  if (!opts.noBoard) drawPizzaBoard(ctx, x, y, R);
  ctx.save();
  // 반죽·테두리
  shadowOn(ctx, R * 0.06, R * 0.03, 'rgba(80,40,10,0.35)');
  const crustA = ['#f3dcae', '#e9c486'], crustB = ['#e7a453', '#b8692a'];
  const mix = (a, b) => { const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * bk)).join(',')})`; };
  ctx.fillStyle = rg(ctx, x - R * 0.2, y - R * 0.2, R * 0.6, x, y, R, [[0, mix(crustA[0], crustB[0])], [1, mix(crustA[1], crustB[1])]]);
  ell(ctx, x, y, R, R); ctx.fill(); shadowOff(ctx);
  ctx.save(); ell(ctx, x, y, R, R); ctx.clip();
  speckle(ctx, 141, 90, x - R, y - R, x + R, y + R, R * 0.006, R * 0.02, bk > 0.5 ? ['rgba(120,55,15,0.35)', 'rgba(255,230,180,0.3)'] : ['rgba(255,255,255,0.5)', 'rgba(200,160,100,0.3)']);
  ctx.restore();
  ctx.strokeStyle = `rgba(255,240,210,${0.5 - bk * 0.3})`; ctx.lineWidth = R * 0.03; ell(ctx, x, y, R * 0.9, R * 0.9); ctx.stroke();
  // 소스
  const sR = R * 0.86;
  ctx.save(); ell(ctx, x, y, sR, sR); ctx.clip();
  if (st.sauceFull >= 1 || opts.fullSauce) { ctx.fillStyle = rg(ctx, x, y, 0, x, y, sR, [[0, bk > 0.5 ? '#b52a17' : '#cf3520'], [1, bk > 0.5 ? '#8f1f0f' : '#b02a17']]); ctx.fillRect(x - sR, y - sR, sR * 2, sR * 2); }
  else {
    if (st.sauceCv) ctx.drawImage(st.sauceCv, x - R, y - R, R * 2, R * 2);
    if (st.sauceFull > 0) { ctx.globalAlpha = st.sauceFull; ctx.fillStyle = '#c3301c'; ctx.fillRect(x - sR, y - sR, sR * 2, sR * 2); ctx.globalAlpha = 1; }
  }
  if (st.sauceFull > 0 || opts.fullSauce) {
    speckle(ctx, 151, 50, x - sR, y - sR, x + sR, y + sR, R * 0.006, R * 0.016, ['rgba(90,10,0,0.35)', 'rgba(255,140,100,0.3)']);
    ctx.fillStyle = 'rgba(40,110,30,0.75)'; const r = rng(161); for (let i = 0; i < 26; i++) { ell(ctx, x + (r() - 0.5) * sR * 1.6, y + (r() - 0.5) * sR * 1.6, R * 0.012, R * 0.006, r() * 3); ctx.fill(); }
  }
  ctx.restore();
  // 녹은 치즈 바닥 (구우면)
  if (bk > 0.3 && st.toppings.some(p => p.id === 'cheese')) {
    ctx.save(); ctx.globalAlpha = Math.min(1, (bk - 0.3) * 1.6) * 0.55;
    ctx.fillStyle = '#fcd96b'; ell(ctx, x, y, sR * 0.85, sR * 0.85); ctx.fill(); ctx.restore();
  }
  st.toppings.forEach(p => drawTop(ctx, p.id, x + p.x * R, y + p.y * R, R * (p.id === 'cheese' ? 0.2 : 0.13), p.rot, p.v, bk > 0.6));
  if (bk > 0.6) gloss(ctx, x - R * 0.3, y - R * 0.35, R * 0.5, R * 0.25, 0.25 * bk);
  ctx.restore();
}
// 과일 꼬치
function skewerGeom(x, y, R) { return { x0: x - R * 1.3, x1: x + R * 1.3, y, gap: (R * 1.9) / (SKEWER_SLOTS - 1), first: x - R * 0.95 }; }
function drawSkewer(ctx, st, x, y, R, opts = {}) {
  const g = skewerGeom(x, y, R);
  if (!opts.noPlate) drawPlate(ctx, x, y + R * 0.42, R * 1.45);
  ctx.save();
  shadowOn(ctx, R * 0.04, R * 0.03);
  ctx.fillStyle = lg(ctx, 0, y - R * 0.03, 0, y + R * 0.03, [[0, '#f0d6a6'], [0.5, '#d9b47a'], [1, '#b08650']]);
  ctx.beginPath(); ctx.moveTo(g.x0, y - R * 0.025); ctx.lineTo(g.x1 - R * 0.1, y - R * 0.025); ctx.lineTo(g.x1, y); ctx.lineTo(g.x1 - R * 0.1, y + R * 0.025); ctx.lineTo(g.x0, y + R * 0.025); ctx.closePath(); ctx.fill(); shadowOff(ctx);
  st.skewer.forEach((p, i) => drawPiece(ctx, p.id, g.first + i * g.gap, y, R * 0.3, p.rot));
  ctx.restore();
}
function drawFood(ctx, menu, st, x, y, R, t, opts) {
  if (menu === 'sandwich') drawSandwich(ctx, st, x, y, R, t, opts);
  else if (menu === 'pizza') drawPizza(ctx, st, x, y, R, opts);
  else if (menu === 'skewer') drawSkewer(ctx, st, x, y, R, opts);
  else if (menu === 'cake') drawCake(ctx, st, x, y, R, t, opts);
  else if (menu === 'kimbap') drawKimbapPlate(ctx, st, x, y, R, opts);
  else if (menu === 'icecream') drawIceCream(ctx, st, x, y, R, t, opts);
  else if (menu === 'juice') drawJuice(ctx, st, x, y, R, t, opts);
  else if (menu === 'cookie') drawCookiePlate(ctx, st, x, y, R, opts);
  else if (menu === 'riceball') drawRiceball(ctx, { ...st, shapeK: 1, nori: 1, press: RB_PRESS }, x, y, R, t, opts);
  else if (menu === 'ramen') drawRamenBowl(ctx, st, x, y, R, t, opts);
  else if (menu === 'donut') drawDonuts(ctx, st, x, y, R, t, opts);
  else if (menu === 'omurice') drawOmurice(ctx, st, x, y, R, t, opts);
  else if (menu === 'hotdog') drawHotdog(ctx, st, x, y, R, t, opts);
  else if (menu === 'cupcake') drawCupcakes(ctx, st, x, y, R, t, opts);
  else if (menu === 'cotton') drawCottonCandy(ctx, st, x, y, R, t, opts);
  else if (menu === 'mandu') drawManduPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'tteokbokki') drawTteokbokki(ctx, st, x, y, R, t, opts);
  else if (menu === 'burger') drawBurger(ctx, st, x, y, R, t, opts);
  else if (menu === 'spaghetti') drawSpaghetti(ctx, st, x, y, R, t, { ...opts, fork: true });
  else if (menu === 'curry') drawCurryPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'coffee') drawCoffeeCup(ctx, st, x, y + R * 0.6, R * 1.15, t);
  else if (menu === 'popcorn') drawPopcornBucket(ctx, st, x, y, R, t, opts);
  else if (menu === 'bingsu') drawBingsu(ctx, st, x, y, R, t, opts);
  else if (menu === 'bungeo') drawBungeoPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'friedegg') drawFriedEggPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'goguma') drawGogumaPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'tteokgalbi') drawTgPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'oikimchi') drawKimchiBowl(ctx, st, x, y, R, t, { ...opts, red: st.chili ? 1 : 0.15 });
  else if (menu === 'donkatsu') drawKatsuPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'jelly' || menu === 'pudding') drawDome(ctx, menu, st, x, y, R, t, opts);
  else if (menu === 'bibimbap') drawBibimbap(ctx, st, x, y, R, t, opts);
  else if (menu === 'kimchijeon') drawJeonPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'gyeranmari') drawGmPlate(ctx, st, x, y, R, t, opts);
  else if (menu === 'sodapop') drawSoda(ctx, st, x, y, R, t, opts);
}
// 먹을 때 남겨 두는 그릇
function drawDish(ctx, menu, x, y, R) {
  if (menu === 'sandwich') drawPlate(ctx, x, sandwichGeom(x, y, R).plateY, R * 1.15);
  else if (menu === 'skewer') drawPlate(ctx, x, y + R * 0.42, R * 1.45);
  else if (menu === 'pizza') drawPizzaBoard(ctx, x, y, R);
  else if (menu === 'cake') drawPlate(ctx, x, cakeGeom(x, y, R).plateY, R * 1.3);
  else if (menu === 'kimbap') drawPlate(ctx, x, y + R * 0.12, R * 1.35);
  else if (menu === 'icecream') drawIceSleeve(ctx, x, y, R);
  else if (menu === 'juice') drawCoaster(ctx, x, glassGeom(x, y, R).bot, R);
  else if (menu === 'cookie') drawRoundPlate(ctx, x, y, R * 1.1);
  else if (menu === 'riceball') drawPlate(ctx, x, rbBase(y, R) + R * 0.04, R * 1.2);
  else if (menu === 'ramen') drawBowlShell(ctx, x, y, R, true);
  else if (menu === 'donut') drawRoundPlate(ctx, x, y, R * 1.12);
  else if (menu === 'omurice' || menu === 'curry') drawOvalPlate(ctx, x, y, R * 1.3, R * 0.95);
  else if (menu === 'hotdog') drawOvalPlate(ctx, x, y, R * 1.35, R * 0.75);
  else if (menu === 'cupcake') drawPlate(ctx, x, y + R * 0.48, R * 1.35);
  else if (menu === 'mandu') drawSteamer(ctx, x, y, R * 1.1);
  else if (menu === 'tteokbokki') drawRoundPlate(ctx, x, y, R * 1.1);
  else if (menu === 'burger') drawPlate(ctx, x, burgerGeom(x, y, R).plateY, R * 1.1);
  else if (menu === 'spaghetti') drawRoundPlate(ctx, x, y, R * 1.12);
  else if (menu === 'popcorn') { drawPopBucketBody(ctx, x, y, R); drawPopBucketRim(ctx, x, y, R); }
  else if (menu === 'bingsu') { drawBingsuBowl(ctx, x, y, R, false); drawBingsuBowl(ctx, x, y, R, true); }
  else if (menu === 'bungeo') drawOvalPlate(ctx, x, y, R * 1.25, R * 0.85);
  else if (menu === 'friedegg') drawRoundPlate(ctx, x, y, R * 1.05);
  else if (menu === 'goguma') drawOvalPlate(ctx, x, y, R * 1.3, R * 0.9);
  else if (menu === 'tteokgalbi') drawRoundPlate(ctx, x, y, R * 1.1);
  else if (menu === 'oikimchi') drawKimchiBowl(ctx, { toppings: [], chili: 0 }, x, y, R, 0, { empty: true });
  else if (menu === 'donkatsu') drawOvalPlate(ctx, x, y, R * 1.35, R * 0.92);
  else if (menu === 'jelly' || menu === 'pudding') drawPlate(ctx, x, domeGeom(x, y, R).base + R * 0.04, R * 1.2);
  else if (menu === 'bibimbap') drawDolsot(ctx, x, y, R);
  else if (menu === 'kimchijeon') drawJeonDish(ctx, x, y, R);
  else if (menu === 'gyeranmari') drawOvalPlate(ctx, x, y, R * 1.35, R * 0.85);
  else if (menu === 'sodapop') drawCoaster(ctx, x, sodaGeom(x, y, R).bot, R);
}

// ═══════════════ 새 재료 (팬케이크·케이크·김밥·아이스크림) ═══════════════
function berry(c, x, y, r) {
  c.fillStyle = rg(c, x - r * 0.35, y - r * 0.4, 0, x, y, r, [[0, '#8fa3e8'], [0.35, '#4152a8'], [1, '#1b2150']]);
  ell(c, x, y, r, r); c.fill();
  c.fillStyle = 'rgba(205,215,250,0.22)'; ell(c, x - r * 0.15, y - r * 0.2, r * 0.6, r * 0.45); c.fill();
  c.fillStyle = '#211c3d'; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = i % 2 ? r * 0.1 : r * 0.24; c.lineTo(x + r * 0.15 + Math.cos(a) * rr, y - r * 0.25 + Math.sin(a) * rr); }
  c.closePath(); c.fill();
  gloss(c, x - r * 0.4, y - r * 0.35, r * 0.25, r * 0.15, 0.6, -0.5);
}
function tpBlueberry(c, u) { berry(c, 0, 0, u * 0.6); }
function whBlueberry(c, u) { [[0.55, -0.25], [0, -0.3], [-0.4, 0.15], [0.35, 0.3], [-0.05, 0.55]].forEach(([x, y]) => { shadowOn(c, u * 0.08, u * 0.04); berry(c, x * u, y * u, u * 0.33); shadowOff(c); }); }
function butterBlock(c, w, h, d) {
  c.fillStyle = lg(c, 0, 0, 0, h, [[0, '#ffe78f'], [1, '#efc548']]); c.beginPath(); c.roundRect(-w / 2, 0, w, h, w * 0.04); c.fill();
  c.fillStyle = '#e2b337'; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2 + d * 0.6, -d); c.lineTo(w / 2 + d * 0.6, h - d); c.lineTo(w / 2, h); c.closePath(); c.fill();
  c.fillStyle = lg(c, 0, -d, 0, 0, [[0, '#fff8cc'], [1, '#ffeb9c']]); c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2 + d * 0.6, -d); c.lineTo(w / 2 + d * 0.6, -d); c.lineTo(w / 2, 0); c.closePath(); c.fill();
  gloss(c, 0, -d * 0.5, w * 0.3, d * 0.2, 0.7);
}
function tpButter(c, u) {
  c.fillStyle = 'rgba(255,214,90,0.55)'; ell(c, u * 0.05, u * 0.15, u * 0.75, u * 0.45); c.fill();
  c.save(); c.translate(-u * 0.12, 0); butterBlock(c, u * 0.7, u * 0.22, u * 0.3); c.restore();
}
function whButter(c, u) {
  shadowOn(c, u * 0.1, u * 0.05); c.fillStyle = lg(c, 0, 0, 0, u * 0.6, [[0, '#ffffff'], [1, '#dcd7cf']]); ell(c, 0, u * 0.3, u * 0.9, u * 0.36); c.fill(); shadowOff(c);
  c.save(); c.translate(-u * 0.15, -u * 0.05); butterBlock(c, u * 0.95, u * 0.38, u * 0.35); c.restore();
}
function chocoPiece(c, s) {
  c.fillStyle = '#2e1709'; c.beginPath(); c.roundRect(-s / 2, -s / 2 + s * 0.12, s, s, s * 0.1); c.fill();
  c.fillStyle = lg(c, -s / 2, -s / 2, s / 2, s / 2, [[0, '#8f5636'], [0.5, '#6a3a1e'], [1, '#4a2510']]); c.beginPath(); c.roundRect(-s / 2, -s / 2, s, s, s * 0.1); c.fill();
  c.strokeStyle = 'rgba(30,10,0,0.4)'; c.lineWidth = s * 0.05; c.beginPath(); c.roundRect(-s * 0.32, -s * 0.32, s * 0.64, s * 0.64, s * 0.06); c.stroke();
  gloss(c, -s * 0.15, -s * 0.22, s * 0.25, s * 0.07, 0.45);
}
function tpChoco(c, u, v = 0) { c.rotate(v * 0.4 - 0.4); chocoPiece(c, u * 0.95); }
function whChoco(c, u) {
  c.save(); c.rotate(-0.25); shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = '#3a1d0b'; c.beginPath(); c.roundRect(-u * 0.82, -u * 0.55, u * 1.64, u * 1.1, u * 0.08); c.fill(); shadowOff(c);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { c.save(); c.translate((i - 1) * u * 0.52, (j - 0.5) * u * 0.52); chocoPiece(c, u * 0.46); c.restore(); }
  c.restore();
}
const SPR_COLS = ['#f43f5e', '#facc15', '#22c55e', '#3b82f6', '#a855f7', '#fb923c', '#ffffff'];
function sprinkleBits(c, seed, n, rad, len) {
  const r = rng(seed); c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * rad, x = Math.cos(a) * d, y = Math.sin(a) * d, an = r() * Math.PI;
    c.strokeStyle = SPR_COLS[i % SPR_COLS.length]; c.lineWidth = len * 0.42;
    c.beginPath(); c.moveTo(x - Math.cos(an) * len / 2, y - Math.sin(an) * len / 2); c.lineTo(x + Math.cos(an) * len / 2, y + Math.sin(an) * len / 2); c.stroke();
  }
}
function tpSprinkles(c, u, v = 0) { sprinkleBits(c, 201 + v, 12, u * 0.75, u * 0.24); }
function whSprinkles(c, u) {
  c.save(); c.translate(0, -u * 0.2); c.scale(1, 0.6); sprinkleBits(c, 211, 90, u * 0.72, u * 0.2); c.restore();
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u, 0, u, 0, [[0, 'rgba(200,220,245,0.85)'], [0.4, 'rgba(240,248,255,0.75)'], [1, 'rgba(180,200,230,0.85)']]);
  c.beginPath(); c.moveTo(-u * 0.82, -u * 0.12); c.quadraticCurveTo(-u * 0.78, u * 0.75, 0, u * 0.75); c.quadraticCurveTo(u * 0.78, u * 0.75, u * 0.82, -u * 0.12); c.closePath(); c.fill(); shadowOff(c);
  c.save(); c.beginPath(); c.moveTo(-u * 0.82, -u * 0.12); c.quadraticCurveTo(-u * 0.78, u * 0.75, 0, u * 0.75); c.quadraticCurveTo(u * 0.78, u * 0.75, u * 0.82, -u * 0.12); c.closePath(); c.clip();
  c.globalAlpha = 0.55; c.translate(0, u * 0.2); sprinkleBits(c, 213, 60, u * 0.6, u * 0.18); c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = u * 0.05; ell(c, 0, -u * 0.12, u * 0.82, u * 0.16); c.stroke();
  gloss(c, -u * 0.5, u * 0.2, u * 0.08, u * 0.25, 0.7);
}
function cherryShape(c, x, y, r, sx = 0.5) {
  c.strokeStyle = '#4d7a2a'; c.lineWidth = r * 0.16; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y - r * 0.75); c.quadraticCurveTo(x + r * 0.1, y - r * 1.6, x + r * sx, y - r * 2.1); c.stroke();
  c.fillStyle = rg(c, x - r * 0.35, y - r * 0.35, 0, x, y, r, [[0, '#ff5a6e'], [0.45, '#c8102e'], [1, '#5c0412']]);
  c.beginPath(); c.moveTo(x, y - r * 0.7); c.bezierCurveTo(x + r * 1.15, y - r * 1.05, x + r * 1.1, y + r * 0.95, x, y + r * 0.95); c.bezierCurveTo(x - r * 1.1, y + r * 0.95, x - r * 1.15, y - r * 1.05, x, y - r * 0.7); c.fill();
  gloss(c, x - r * 0.4, y - r * 0.25, r * 0.22, r * 0.14, 0.75, -0.6);
}
function tpCherry(c, u) { cherryShape(c, 0, u * 0.35, u * 0.5, 0.2); }
function whCherry(c, u) {
  shadowOn(c, u * 0.1, u * 0.05); cherryShape(c, -u * 0.35, u * 0.4, u * 0.38, 0.95); cherryShape(c, u * 0.35, u * 0.45, u * 0.38, -0.85); shadowOff(c);
  c.save(); c.translate(u * 0.03, -u * 0.42); c.rotate(-0.4); leafShape(c, u * 0.5, u * 0.13); c.restore();
}
function whDanmuji(c, u) {
  [[-0.25, -0.1], [0.2, 0.15]].forEach(([x, y]) => {
    c.save(); c.translate(x * u, y * u); c.rotate(-0.5); shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, 0, -u * 0.13, 0, u * 0.13, [[0, '#fff59d'], [0.5, '#fcd34d'], [1, '#eab308']]); c.beginPath(); c.roundRect(-u * 0.85, -u * 0.13, u * 1.7, u * 0.26, u * 0.04); c.fill(); shadowOff(c);
    gloss(c, 0, -u * 0.06, u * 0.6, u * 0.03, 0.6); c.restore();
  });
}
function darkLeaf(c, L, wd, k = 0) {
  c.fillStyle = lg(c, 0, -wd, 0, wd, [[0, k ? '#4f9a3c' : '#3f8a32'], [0.5, '#2a6b23'], [1, '#174a14']]);
  c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * 0.3, -wd * 1.3, L * 0.85, -wd * 0.9, L, 0); c.bezierCurveTo(L * 0.85, wd * 0.9, L * 0.3, wd * 1.3, 0, 0); c.fill();
  c.strokeStyle = 'rgba(200,240,180,0.45)'; c.lineWidth = wd * 0.1; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.9, 0); c.stroke();
}
function whSpinach(c, u) {
  c.save(); c.translate(0, u * 0.7);
  [-0.55, -0.25, 0.05, 0.35, 0.6].forEach((a, i) => {
    c.save(); c.rotate(-Math.PI / 2 + a);
    c.strokeStyle = '#d98aa0'; c.lineWidth = u * 0.06; c.beginPath(); c.moveTo(0, 0); c.lineTo(u * 0.5, 0); c.stroke();
    c.translate(u * 0.45, 0); darkLeaf(c, u * 0.95, u * 0.3, i % 2); c.restore();
  });
  c.restore();
}
// 아이스크림 한 덩이 (반지름 u)
const ICE = { vanilla: ['#fffdf0', '#f8ebc2', '#e3cd93'], icStrawberry: ['#ffe0e8', '#f9a8bf', '#df6f8f'], icChoco: ['#a7714f', '#7a4a2e', '#4e2b16'], icMelon: ['#e6fbb8', '#a6e07c', '#6bb84a'] };
// stacked = 아래 덩이 위에 얹힌 덩이: 따로 뜬 그림자 대신 아래 덩이로 녹아 흘러내린 방울
function scoopShape(c, u, id, stacked = false) {
  const [a, b, d] = ICE[id] || ICE.vanilla, base = u * 0.18, w = u * 0.92;
  // 아래 가장자리는 아래 덩이(콘)를 덮어 앞쪽이 둥글게 처진다
  const by = (x) => base + u * 0.16 * (1 - (x / w) ** 2);
  const path = () => {
    c.beginPath(); c.moveTo(-w, by(-w));
    c.bezierCurveTo(-u * 1.02, -u * 0.92, u * 1.02, -u * 0.92, w, by(w));
    const n = 7;
    for (let i = 1; i <= n; i++) { const x0 = w - (i - 1) * (2 * w / n), x1 = w - i * (2 * w / n), drop = i % 2 ? 0.2 : 0.12; c.bezierCurveTo(x0 - u * 0.02, by(x0) + u * drop, x1 + u * 0.02, by(x1) + u * drop, x1, by(x1)); }
    c.closePath();
  };
  // 흘러내린 방울: [x, 길이, 굵기] (u 배)
  const drips = stacked ? [[-0.48, 0.27, 0.08], [0.28, 0.38, 0.09]] : [];
  const dripPath = ([x, len, r]) => {
    // 위는 넓게 퍼져 덩이에 붙고, 가늘어졌다가 끝이 동그랗게 맺힌다
    const X = x * u, top = by(X) - u * 0.02, R = u * r, end = top + u * len - R;
    c.beginPath(); c.moveTo(X - R * 2.2, top);
    c.quadraticCurveTo(X - R * 0.7, top + u * 0.02, X - R * 0.7, top + (end - top) * 0.55);
    c.quadraticCurveTo(X - R * 0.75, end - R * 0.3, X - R, end);
    c.arc(X, end, R, Math.PI, 0, true);
    c.quadraticCurveTo(X + R * 0.75, end - R * 0.3, X + R * 0.7, top + (end - top) * 0.55);
    c.quadraticCurveTo(X + R * 0.7, top + u * 0.02, X + R * 2.2, top); c.closePath();
  };
  if (!stacked) shadowOn(c, u * 0.1, u * 0.06);
  path(); c.fillStyle = rg(c, -u * 0.3, -u * 0.4, u * 0.05, 0, 0, u * 1.05, [[0, a], [0.55, b], [1, d]]); c.fill(); shadowOff(c);
  drips.forEach(dp => {
    const X = dp[0] * u, R = dp[2] * u;
    dripPath(dp); c.fillStyle = lg(c, X - R, 0, X + R, 0, [[0, d], [0.4, b], [1, d]]); c.fill();
    gloss(c, X - R * 0.3, by(X) + u * dp[1] * 0.7, R * 0.4, R * 0.3, 0.7);
  });
  c.save(); path(); c.clip();
  const tex = { vanilla: ['rgba(60,40,20,0.55)'], icStrawberry: ['rgba(200,20,60,0.55)', 'rgba(255,240,245,0.6)'], icChoco: ['rgba(40,15,5,0.6)', 'rgba(200,150,110,0.35)'], icMelon: ['rgba(255,255,230,0.55)', 'rgba(70,140,40,0.35)'] }[id] || [];
  speckle(c, 231 + id.length, id === 'vanilla' ? 26 : 36, -u, -u * 0.8, u, u * 0.5, u * 0.012, id === 'icStrawberry' ? u * 0.06 : u * 0.03, tex);
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = u * 0.04;
  [[-0.5, -0.1], [0.1, -0.35], [0.45, 0.0]].forEach(([x, y]) => { c.beginPath(); c.arc(x * u, y * u, u * 0.25, 3.6, 5.6); c.stroke(); });
  // 스쿱으로 뜬 아래쪽 울퉁불퉁한 테두리
  c.strokeStyle = 'rgba(0,0,0,0.1)'; c.lineWidth = u * 0.05; c.beginPath();
  for (let i = 0; i <= 16; i++) { const x = -w + i * (2 * w / 16), y = by(x) - u * 0.1 + Math.sin(i * 1.9) * u * 0.03; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.stroke();
  // 아랫부분을 살짝 어둡게 해서 둥근 덩이처럼
  c.fillStyle = lg(c, 0, -u * 0.1, 0, u * 0.45, [[0, 'rgba(60,30,10,0)'], [1, 'rgba(60,30,10,0.18)']]); c.fillRect(-u * 1.1, -u * 0.1, u * 2.2, u * 0.6);
  c.restore();
  gloss(c, -u * 0.35, -u * 0.42, u * 0.3, u * 0.14, 0.65, -0.4);
}
function whIce(id) {
  return (c, u) => {
    shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, -u * 0.6, 0, u * 0.6, 0, [[0, '#f1f5f9'], [0.5, '#ffffff'], [1, '#cbd5e1']]);
    c.beginPath(); c.moveTo(-u * 0.6, u * 0.15); c.lineTo(u * 0.6, u * 0.15); c.lineTo(u * 0.42, u * 0.85); c.lineTo(-u * 0.42, u * 0.85); c.closePath(); c.fill(); shadowOff(c);
    c.strokeStyle = 'rgba(244,114,182,0.6)'; c.lineWidth = u * 0.06; [0.35, 0.6].forEach(y => { c.beginPath(); c.moveTo(-u * 0.55 + y * 0.2 * u, y * u); c.lineTo(u * 0.55 - y * 0.2 * u, y * u); c.stroke(); });
    c.save(); c.translate(0, -u * 0.15); scoopShape(c, u * 0.68, id); c.restore();
  };
}
Object.assign(TOP_FN, { butter: tpButter, blueberry: tpBlueberry, choco: tpChoco, sprinkles: tpSprinkles, cherry: tpCherry });
Object.assign(WHOLE_FN, { butter: whButter, blueberry: whBlueberry, choco: whChoco, sprinkles: whSprinkles, cherry: whCherry, danmuji: whDanmuji, spinach: whSpinach, vanilla: whIce('vanilla'), icStrawberry: whIce('icStrawberry'), icChoco: whIce('icChoco'), icMelon: whIce('icMelon') });
Object.assign(LAYER_TH, { butter: 0.04, blueberry: 0.05, choco: 0.04, sprinkles: 0.025, cherry: 0.06 });
// 위에 얹는 장식 그림 (케이크·팬케이크·아이스크림): 딸기는 통째로, 나머지는 토핑·조각 그림
const drawDeco = (ctx, id, x, y, r, rot, v) => {
  if (id === 'strawberry') return stamp(ctx, 'wh:strawberry', 110, 2.4, whStrawberry, x, y - r * 0.3, r * 1.1, rot * 0.2);
  if (id === 'honey') return stamp(ctx, 'tp:honey:0', 70, 3.6, tpHoney, x, y, r, rot);
  if (TOP_FN[id] || PIECE_FN[id]) return drawTop(ctx, id, x, y, r, rot, v || 0, false);
  return drawIcon(ctx, id, x, y, r);
};

// 프라이팬 (위에서 본 모습)
function drawPan(ctx, x, y, r, hot) {
  ctx.save();
  if (hot) { ctx.fillStyle = rg(ctx, x, y, r, x, y, r * 1.25, [[0, 'rgba(255,120,40,0.45)'], [1, 'rgba(255,120,40,0)']]); ell(ctx, x, y, r * 1.25, r * 1.25); ctx.fill(); }
  shadowOn(ctx, r * 0.12, r * 0.05, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, 0, y - r * 0.08, 0, y + r * 0.08, [[0, '#4b4f57'], [1, '#1f2227']]);
  ctx.beginPath(); ctx.roundRect(x - r * 2.0, y - r * 0.09, r * 1.1, r * 0.18, r * 0.09); ctx.fill();
  ctx.fillStyle = lg(ctx, x - r, y - r, x + r, y + r, [[0, '#6b7280'], [0.5, '#374151'], [1, '#1f2937']]); ell(ctx, x, y, r, r); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.3, 0, x, y, r * 0.9, [[0, '#4a4f58'], [0.7, '#2b2f36'], [1, '#202329']]); ell(ctx, x, y, r * 0.88, r * 0.88); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.arc(x, y, r * 0.94, 3.6, 5.2); ctx.stroke();
  ctx.restore();
}

// ── 케이크 (조금 위에서 본 원통) ──
function cakeGeom(x, y, R) { const rx = R * 0.92, ry = rx * 0.36, h = R * 0.5, topY = y - h * 0.55; return { rx, ry, h, topY, botY: topY + h, plateY: topY + h + R * 0.08 }; }
function cakeBox(x, y, R) { const g = cakeGeom(x, y, R); return { x0: x - g.rx, y0: g.topY - g.ry, w: g.rx * 2, h: g.h + g.ry * 2 }; }
function cakePath(ctx, x, g) { ctx.beginPath(); ctx.ellipse(x, g.topY, g.rx, g.ry, 0, Math.PI, 0); ctx.lineTo(x + g.rx, g.botY); ctx.ellipse(x, g.botY, g.rx, g.ry, 0, 0, Math.PI); ctx.closePath(); }
function creamDot(ctx, x, y, r) {
  ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.4, 0, x, y, r, [[0, '#ffffff'], [0.7, '#fbf6ec'], [1, '#e2d8c8']]);
  ell(ctx, x, y, r, r * 0.85); ctx.fill();
  ctx.strokeStyle = 'rgba(205,190,170,0.6)'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.beginPath(); ctx.arc(x, y - r * 0.05, r * 0.5, 0.3, 4.2); ctx.stroke();
}
function drawCake(ctx, st, x, y, R, t, opts = {}) {
  const g = cakeGeom(x, y, R);
  if (!opts.noPlate) drawPlate(ctx, x, g.plateY, R * 1.3);
  ctx.save();
  // 스펀지 (생크림 바르기 전)
  shadowOn(ctx, R * 0.06, R * 0.03);
  cakePath(ctx, x, g); ctx.fillStyle = lg(ctx, x - g.rx, 0, x + g.rx, 0, [[0, '#cf9550'], [0.3, '#f2cd88'], [0.7, '#eec27a'], [1, '#c48a44']]); ctx.fill(); shadowOff(ctx);
  ctx.save(); cakePath(ctx, x, g); ctx.clip();
  speckle(ctx, 271, 140, x - g.rx, g.topY, x + g.rx, g.botY + g.ry, R * 0.004, R * 0.012, ['rgba(160,100,40,0.35)', 'rgba(255,240,200,0.4)']);
  [0.36, 0.68].forEach(q => { const yy = g.topY + g.h * q; ctx.fillStyle = 'rgba(255,250,240,0.95)'; ctx.beginPath(); ctx.ellipse(x, yy, g.rx, g.ry, 0, 0, Math.PI); ctx.ellipse(x, yy + g.h * 0.06, g.rx, g.ry, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); });
  ctx.restore();
  ctx.fillStyle = rg(ctx, x - g.rx * 0.2, g.topY - g.ry * 0.3, 0, x, g.topY, g.rx, [[0, '#f8dc9e'], [1, '#e6b86e']]); ell(ctx, x, g.topY, g.rx, g.ry); ctx.fill();
  ctx.save(); ell(ctx, x, g.topY, g.rx, g.ry); ctx.clip(); speckle(ctx, 281, 60, x - g.rx, g.topY - g.ry, x + g.rx, g.topY + g.ry, R * 0.005, R * 0.014, ['rgba(170,110,50,0.35)']); ctx.restore();
  // 생크림
  const full = st.rub && st.rub.full >= 1 || opts.fullCream;
  if (full) {
    cakePath(ctx, x, g); ctx.fillStyle = lg(ctx, x - g.rx, 0, x + g.rx, 0, [[0, '#e3dacb'], [0.25, '#fffdf8'], [0.7, '#f9f4ea'], [1, '#d9cfbf']]); ctx.fill();
    ctx.fillStyle = rg(ctx, x - g.rx * 0.25, g.topY - g.ry * 0.3, 0, x, g.topY, g.rx, [[0, '#ffffff'], [1, '#f3ece0']]); ell(ctx, x, g.topY, g.rx, g.ry); ctx.fill();
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; creamDot(ctx, x + Math.cos(a) * g.rx * 0.97, g.botY + Math.sin(a) * g.ry * 0.97, R * 0.07); }
  } else if (st.rub && st.rub.cv) {
    ctx.save(); cakePath(ctx, x, g); ctx.clip(); const b = cakeBox(x, y, R); ctx.drawImage(st.rub.cv, b.x0, b.y0, b.w, b.h);
    if (st.rub.full > 0) { ctx.globalAlpha = st.rub.full; ctx.fillStyle = '#fffaf1'; ctx.fillRect(b.x0, b.y0, b.w, b.h); }
    ctx.restore();
  }
  // 윗면 장식 + 초 (뒤에서 앞으로)
  const items = [...(st.toppings || []).map(p => ({ ...p, kind: 'top' })), ...(st.candles || []).map((c, i) => ({ ...c, kind: 'candle', i }))].sort((a, b) => a.y - b.y);
  items.forEach(p => {
    const px = x + p.x * g.rx * 0.78, py = g.topY + p.y * g.ry * 0.78;
    if (p.kind === 'top') { drawDeco(ctx, p.id, px, py, R * 0.17, p.rot, p.v); return; }
    if (p.t0 != null && t != null && t < p.t0) return;
    const drop = p.t0 != null && t != null ? 1 - easeOut(clamp01((t - p.t0) / 0.35)) : 0;
    const ch = R * 0.32, cw = R * 0.055, cy = py - drop * R * 0.6;
    ctx.fillStyle = ['#f9a8d4', '#93c5fd', '#fde68a'][p.i % 3]; ctx.beginPath(); ctx.roundRect(px - cw / 2, cy - ch, cw, ch, cw * 0.3); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(px - cw / 2, cy - ch, cw, ch, cw * 0.3); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = cw * 0.35; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(px - cw, cy - ch + k * cw * 1.4); ctx.lineTo(px + cw, cy - ch + k * cw * 1.4 - cw * 1.1); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = '#3f3f46'; ctx.lineWidth = Math.max(1, cw * 0.18); ctx.beginPath(); ctx.moveTo(px, cy - ch); ctx.lineTo(px, cy - ch - cw * 0.6); ctx.stroke();
    if (p.lit && drop < 0.05) {
      const fl = 1 + Math.sin((t || 0) * 23 + p.i * 2) * 0.12, fy = cy - ch - cw * 0.6;
      ctx.fillStyle = rg(ctx, px, fy - cw * 0.8, 0, px, fy - cw * 0.8, cw * 3.5, [[0, 'rgba(255,220,120,0.55)'], [1, 'rgba(255,200,80,0)']]); ell(ctx, px, fy - cw * 0.8, cw * 3.5, cw * 3.5); ctx.fill();
      ctx.fillStyle = rg(ctx, px, fy - cw * 0.5, 0, px, fy - cw * 0.9, cw * 1.6 * fl, [[0, '#ffffff'], [0.35, '#fff3a0'], [0.75, '#fb923c'], [1, 'rgba(239,68,68,0.6)']]);
      ctx.beginPath(); ctx.moveTo(px, fy - cw * 2.4 * fl); ctx.bezierCurveTo(px + cw * 1.0, fy - cw * 0.9, px + cw * 0.6, fy + cw * 0.1, px, fy + cw * 0.1); ctx.bezierCurveTo(px - cw * 0.6, fy + cw * 0.1, px - cw * 1.0, fy - cw * 0.9, px, fy - cw * 2.4 * fl); ctx.fill();
    }
  });
  ctx.restore();
}

// ── 김밥 ──
function kimbapGeom(x, y, R) { const w = R * 2.3, h = R * 1.5; return { mx: x, my: y, mw: w, mh: h, lx0: x - w * 0.43, ly0: y - h * 0.4, lw: w * 0.86, lh: h * 0.8 }; }
function kimbapBox(x, y, R) { const g = kimbapGeom(x, y, R); return { x0: g.lx0, y0: g.ly0, w: g.lw, h: g.lh }; }
const KB_COL = { danmuji: ['#fde047', '#eab308'], spinach: ['#2f7a2a', '#1b4d18'], ham: ['#f6a3b0', '#d9677a'], egg: ['#fde68a', '#f5c33b'], carrot: ['#fb923c', '#ea580c'], cheese: ['#fde047', '#f2b21c'], meat: ['#8a4a22', '#4e250c'], fish: ['#e7e5e4', '#a8a29e'], pepperoni: ['#d24a33', '#8a1d10'], banana: ['#fbf0c4', '#e2c770'], honey: ['#f5a524', '#c46f06'], bamboo: ['#5cbf4f', '#2a7a22'], acorn: ['#b07a40', '#6b4420'], apple: ['#f8ecc4', '#d62839'], corn: ['#fcd226', '#d99a05'] };
const kbCol = (id) => KB_COL[id] || ['#d4d4d8', '#a1a1aa'];
let riceStampCv = null;
function riceStamp() {
  if (riceStampCv) return riceStampCv;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); const r = rng(291);
  for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 28; const x = 32 + Math.cos(a) * d, y = 32 + Math.sin(a) * d; c.fillStyle = r() > 0.25 ? '#ffffff' : '#ece8de'; ell(c, x, y, 3.4, 2.1, r() * 3); c.fill(); c.strokeStyle = 'rgba(170,165,150,0.5)'; c.lineWidth = 0.6; c.stroke(); }
  riceStampCv = cv; return cv;
}
function drawMat(ctx, g) {
  ctx.save(); shadowOn(ctx, g.mw * 0.03, g.mw * 0.01, 'rgba(60,40,10,0.3)');
  ctx.fillStyle = '#c9b77a'; ctx.beginPath(); ctx.roundRect(g.mx - g.mw / 2, g.my - g.mh / 2, g.mw, g.mh, g.mh * 0.03); ctx.fill(); shadowOff(ctx);
  const n = 22, sh = g.mh / n;
  for (let i = 0; i < n; i++) { const yy = g.my - g.mh / 2 + i * sh; ctx.fillStyle = lg(ctx, 0, yy, 0, yy + sh, [[0, '#efe2b0'], [0.5, '#d8c48a'], [1, '#b39d5e']]); ctx.beginPath(); ctx.roundRect(g.mx - g.mw / 2, yy + sh * 0.06, g.mw, sh * 0.88, sh * 0.4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(120,90,40,0.6)'; ctx.lineWidth = Math.max(1, g.mw * 0.004);
  [-0.38, -0.13, 0.13, 0.38].forEach(q => { ctx.beginPath(); ctx.moveTo(g.mx + q * g.mw, g.my - g.mh / 2); ctx.lineTo(g.mx + q * g.mw, g.my + g.mh / 2); ctx.stroke(); });
  ctx.restore();
}
function drawLaver(ctx, x0, y0, w, h) {
  ctx.save(); ctx.fillStyle = lg(ctx, x0, y0, x0 + w, y0 + h, [[0, '#2b3a2a'], [0.5, '#1a241a'], [1, '#243324']]); ctx.fillRect(x0, y0, w, h);
  ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  const r = rng(301); ctx.lineWidth = 1;
  for (let i = 0; i < 70; i++) { const yy = y0 + r() * h; ctx.strokeStyle = `rgba(${r() > 0.5 ? '90,120,80' : '10,15,10'},${0.2 + r() * 0.25})`; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.bezierCurveTo(x0 + w * 0.3, yy + (r() - 0.5) * 12, x0 + w * 0.7, yy + (r() - 0.5) * 12, x0 + w, yy + (r() - 0.5) * 6); ctx.stroke(); }
  ctx.restore();
}
// 밥 위에 가로로 놓은 재료 한 줄 (위에서 본 모습)
function drawStrip(ctx, id, x0, x1, y, th, seed) {
  const [a, b] = kbCol(id), w = x1 - x0;
  ctx.save(); shadowOn(ctx, th * 0.3, th * 0.12);
  if (id === 'spinach') {
    for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(x0 + (i + 0.3) * w / 9, y + Math.sin(i * 1.7 + seed) * th * 0.15); ctx.rotate((i % 2 ? 0.25 : -0.2)); darkLeaf(ctx, w / 7, th * 0.55, i % 2); ctx.restore(); }
  } else if (id === 'carrot') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const yy = y + (i - 3) * th * 0.13; ctx.strokeStyle = i % 2 ? a : b; ctx.lineWidth = th * 0.16; ctx.beginPath(); ctx.moveTo(x0 + (i % 3) * th * 0.3, yy); ctx.lineTo(x1 - (i % 2) * th * 0.4, yy + th * 0.03); ctx.stroke(); }
  } else if (KB_COL[id] && !['fish', 'meat', 'acorn', 'apple', 'corn', 'bamboo', 'banana', 'honey'].includes(id)) {
    ctx.fillStyle = lg(ctx, 0, y - th / 2, 0, y + th / 2, [[0, a], [1, b]]); ctx.beginPath(); ctx.roundRect(x0, y - th / 2, w, th, th * 0.2); ctx.fill(); shadowOff(ctx);
    gloss(ctx, x0 + w * 0.4, y - th * 0.2, w * 0.35, th * 0.12, 0.55);
    if (id === 'egg') { ctx.fillStyle = 'rgba(200,130,30,0.25)'; speckle(ctx, 311, 18, x0, y - th / 2, x1, y + th / 2, th * 0.04, th * 0.1, ['rgba(200,130,30,0.3)']); }
  } else {
    shadowOff(ctx); const n = Math.max(4, Math.round(w / (th * 1.1)));
    for (let i = 0; i < n; i++) drawTop(ctx, id, x0 + (i + 0.5) * w / n, y, th * 0.7, (i * 1.3 + seed) % TAU, i % 3, false);
  }
  ctx.restore();
}
// 김밥 단면 (지름 1 기준 그림을 저장해 두고 크기만 바꿔 복사)
function kbFaceFn(fills) {
  return (c, u) => {
    c.fillStyle = '#18221a'; ell(c, 0, 0, u, u); c.fill();
    c.strokeStyle = 'rgba(120,150,110,0.35)'; c.lineWidth = u * 0.03; c.beginPath(); c.arc(0, 0, u * 0.97, 3.5, 5.4); c.stroke();
    c.fillStyle = '#fbfaf5'; ell(c, 0, 0, u * 0.88, u * 0.88); c.fill();
    c.save(); ell(c, 0, 0, u * 0.88, u * 0.88); c.clip();
    const r = rng(321); for (let i = 0; i < 90; i++) { const a = r() * TAU, d = Math.sqrt(r()) * u * 0.88; c.strokeStyle = 'rgba(180,175,160,0.55)'; c.lineWidth = u * 0.012; ell(c, Math.cos(a) * d, Math.sin(a) * d, u * 0.07, u * 0.04, r() * 3); c.stroke(); }
    c.restore();
    const n = fills.length;
    fills.forEach((id, i) => {
      const [a, b] = kbCol(id), an = i / Math.max(1, n) * TAU + 0.6, d = n > 1 ? u * (n > 4 ? 0.3 : 0.24) : 0, s = u * (n > 4 ? 0.17 : 0.21);
      const fx = Math.cos(an) * d, fy = Math.sin(an) * d;
      c.fillStyle = rg(c, fx - s * 0.3, fy - s * 0.3, 0, fx, fy, s * 1.2, [[0, a], [1, b]]);
      if (id === 'spinach' || id === 'carrot') { for (let k = 0; k < 4; k++) { ell(c, fx + Math.cos(k * 1.6) * s * 0.45, fy + Math.sin(k * 1.6) * s * 0.45, s * 0.45, s * 0.35, k); c.fill(); } }
      else { c.beginPath(); c.roundRect(fx - s, fy - s, s * 2, s * 2, s * 0.35); c.fill(); }
      gloss(c, fx - s * 0.3, fy - s * 0.4, s * 0.4, s * 0.15, 0.45);
    });
  };
}
const drawKbFace = (ctx, fills, x, y, rx, ry) => { ctx.save(); ctx.translate(x, y); ctx.scale(rx / ry, 1); stamp(ctx, `kb:${fills.join(',')}`, 80, 2.1, kbFaceFn(fills), 0, 0, ry); ctx.restore(); };
const kbFills = (st) => { const f = (st.layers || []).map(l => l.id); return f.length ? f.slice(0, 6) : ['danmuji']; };
// 김밥 한 줄을 눕혀 놓은 모습 (cut 조각만큼 오른쪽부터 썰려 벌어진다)
function drawKimbapRoll(ctx, st, x, y, len, rr, cut) {
  const n = 8, segW = len / n, fills = kbFills(st);
  ctx.save();
  for (let j = 0; j < n; j++) {
    const fromRight = n - 1 - j, isCut = fromRight < cut, gap = isCut ? (cut - fromRight) * rr * 0.1 + rr * 0.5 : 0;
    const sx = x - len / 2 + j * segW + (isCut ? gap : 0), w = isCut ? segW * 0.92 : segW + 1;
    shadowOn(ctx, rr * 0.25, rr * 0.12);
    ctx.fillStyle = lg(ctx, 0, y - rr, 0, y + rr, [[0, '#3a4a38'], [0.35, '#1d281d'], [1, '#0d140d']]);
    ctx.beginPath(); ctx.roundRect(sx, y - rr, w, rr * 2, (j === 0 || isCut) ? rr * 0.25 : 0); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(160,190,150,0.25)'; ctx.lineWidth = rr * 0.08; ctx.beginPath(); ctx.moveTo(sx + 2, y - rr * 0.55); ctx.lineTo(sx + w - 2, y - rr * 0.55); ctx.stroke();
    if (isCut || fromRight === cut) drawKbFace(ctx, fills, sx + w, y, rr * 0.38, rr);
  }
  ctx.restore();
}
function drawKimbapPlate(ctx, st, x, y, R, opts = {}) {
  if (!opts.noPlate) drawPlate(ctx, x, y + R * 0.12, R * 1.35);
  const r = R * 0.24, fills = kbFills(st);
  const spots = [];
  for (let i = 0; i < 4; i++) spots.push([x + (i - 1.5) * r * 1.9 + r * 0.5, y - r * 0.55]);
  for (let i = 0; i < 4; i++) spots.push([x + (i - 1.5) * r * 1.9 - r * 0.3, y + r * 0.45]);
  spots.forEach(([sx, sy], i) => {
    ctx.save(); shadowOn(ctx, r * 0.3, r * 0.15);
    ctx.fillStyle = lg(ctx, 0, sy, 0, sy + r * 0.45, [[0, '#2a3a28'], [1, '#0d140d']]); ctx.beginPath(); ctx.ellipse(sx, sy + r * 0.35, r, r * 0.78, 0, 0, Math.PI); ctx.lineTo(sx - r, sy); ctx.ellipse(sx, sy, r, r * 0.78, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill(); shadowOff(ctx);
    drawKbFace(ctx, fills, sx, sy, r, r * 0.78 * (1 + (i % 2) * 0.02));
    ctx.restore();
  });
}

// ── 아이스크림 콘 ──
function iceGeom(x, y, R) { const sr = R * 0.36, y0 = y + R * 0.32; return { sr, y0, cw: R * 0.32, tip: y0 + R * 0.95, sc: (i) => y0 - sr * 0.3 - i * sr * 0.74, sz: (i) => sr * (1 - i * 0.035) }; }
// 콘 아래 그림자 (먹을 때도 남김)
function drawIceSleeve(ctx, x, y, R) {
  const g = iceGeom(x, y, R);
  ctx.save(); ctx.fillStyle = 'rgba(70,40,10,0.22)'; ell(ctx, x, g.tip + R * 0.04, R * 0.3, R * 0.07); ctx.fill(); ctx.restore();
}
function drawCone(ctx, x, g, R) {
  ctx.save();
  const path = () => { ctx.beginPath(); ctx.moveTo(x - g.cw, g.y0); ctx.lineTo(x + g.cw, g.y0); ctx.lineTo(x + R * 0.03, g.tip); ctx.quadraticCurveTo(x, g.tip + R * 0.03, x - R * 0.03, g.tip); ctx.closePath(); };
  shadowOn(ctx, R * 0.06, R * 0.03); path(); ctx.fillStyle = lg(ctx, x - g.cw, 0, x + g.cw, 0, [[0, '#c9853a'], [0.4, '#eab56a'], [1, '#b9722b']]); ctx.fill(); shadowOff(ctx);
  ctx.save(); path(); ctx.clip();
  ctx.strokeStyle = 'rgba(140,80,25,0.65)'; ctx.lineWidth = R * 0.018;
  for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * R * 0.09, g.y0 - R * 0.1); ctx.lineTo(x + i * R * 0.09 + R * 0.7, g.tip + R * 0.1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + i * R * 0.09, g.y0 - R * 0.1); ctx.lineTo(x + i * R * 0.09 - R * 0.7, g.tip + R * 0.1); ctx.stroke(); }
  // 종이 띠
  ctx.fillStyle = lg(ctx, x - g.cw, 0, x + g.cw, 0, [[0, '#f472b6'], [0.45, '#fbcfe8'], [1, '#db2777']]);
  const sy = g.y0 + (g.tip - g.y0) * 0.45; ctx.fillRect(x - g.cw, sy, g.cw * 2, g.tip - sy + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = -3; i <= 3; i++) { ell(ctx, x + i * g.cw * 0.3, sy + R * 0.12, R * 0.025, R * 0.025); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = lg(ctx, 0, g.y0 - R * 0.05, 0, g.y0 + R * 0.05, [[0, '#f0c27a'], [1, '#b9722b']]); ctx.beginPath(); ctx.roundRect(x - g.cw - R * 0.02, g.y0 - R * 0.04, g.cw * 2 + R * 0.04, R * 0.08, R * 0.04); ctx.fill();
  ctx.restore();
}
function drawIceCream(ctx, st, x, y, R, t, opts = {}) {
  const g = iceGeom(x, y, R), sc = st.scoops || [];
  if (!opts.noPlate) drawIceSleeve(ctx, x, y, R);
  drawCone(ctx, x, g, R);
  const sway = Math.min(1, sc.length / 4) * Math.sin((t || 0) * 2.4) * R * 0.02;
  const tops = st.toppings || [];
  const drawTops = (si, sx, sy) => tops.filter(p => p.si === si).forEach(p => drawDeco(ctx, p.id, sx + p.x * g.sr, sy + p.y * g.sr, p.id === 'cherry' ? g.sr * 0.42 : g.sr * 0.36, p.rot, p.v));
  drawTops(-1, x, g.y0);
  sc.forEach((id, i) => {
    const sx = x + sway * i + Math.sin(i * 2.1) * R * 0.02, sy = g.sc(i), sr = g.sz(i), stacked = i > 0;
    if (stacked) {
      // 위 덩이가 아래 덩이에 폭 눌려 앉은 자리 그림자
      const csr = g.sz(i - 1);
      ctx.save(); ctx.translate(sx, sy + sr * 0.3); ctx.scale(1, 0.32);
      ctx.fillStyle = rg(ctx, 0, 0, 0, 0, 0, csr * 0.95, [[0, 'rgba(70,35,10,0.32)'], [0.6, 'rgba(70,35,10,0.16)'], [1, 'rgba(70,35,10,0)']]);
      ctx.beginPath(); ctx.arc(0, 0, csr * 0.95, 0, TAU); ctx.fill(); ctx.restore();
    }
    stamp(ctx, `ice:${id}:${stacked ? 1 : 0}`, 100, 2.6, (c, u) => scoopShape(c, u, id, stacked), sx, sy, sr);
    drawTops(i, sx, sy);
  });
}

// ═══════════════ 새 요리 (주스·쿠키·주먹밥·라면·도넛) ═══════════════
const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbStr = ([r, g, b], a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
const shade = (c, k) => c.map(v => (k > 0 ? v + (255 - v) * k : v * (1 + k)));
const mixHex = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return rgbStr(A.map((v, i) => v + (B[i] - v) * k)); };
// 위에서 본 둥근 접시 (쿠키·도넛)
function drawRoundPlate(ctx, x, y, r) {
  ctx.save(); shadowOn(ctx, r * 0.1, r * 0.04, 'rgba(60,40,20,0.3)');
  ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.3, 0, x, y, r, [[0, '#ffffff'], [0.8, '#f1ede6'], [1, '#d9d3c9']]); ell(ctx, x, y, r, r); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(160,150,135,0.35)'; ctx.lineWidth = Math.max(1, r * 0.015); ell(ctx, x, y, r * 0.74, r * 0.74); ctx.stroke();
  ctx.strokeStyle = 'rgba(96,165,250,0.45)'; ctx.lineWidth = r * 0.025; ell(ctx, x, y, r * 0.91, r * 0.91); ctx.stroke();
  ctx.restore();
}
// 새 요리의 건더기·장식에 쓰는 토핑 그림
function tpEggHalf(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u, [[0, '#ffffff'], [1, '#e7e2d6']]); ell(c, 0, 0, u * 0.82, u * 0.64); c.fill(); shadowOff(c);
  c.fillStyle = rg(c, -u * 0.1, -u * 0.1, 0, 0, 0, u * 0.4, [[0, '#ffb347'], [0.7, '#f08a00'], [1, '#d96a00']]); ell(c, 0, u * 0.02, u * 0.36, u * 0.33); c.fill();
  gloss(c, -u * 0.12, -u * 0.1, u * 0.12, u * 0.06, 0.7);
}
function tpGreenOnion(c, u, v = 0) {
  const r = rng(531 + v);
  for (let i = 0; i < 4; i++) {
    const x = (r() - 0.5) * u * 1.1, y = (r() - 0.5) * u * 1.1, rr = u * (0.18 + r() * 0.08);
    c.strokeStyle = i % 2 ? '#3f9a3a' : '#7cc95c'; c.lineWidth = u * 0.1; ell(c, x, y, rr, rr * 0.85, r() * 3); c.stroke();
    c.fillStyle = 'rgba(232,245,208,0.85)'; ell(c, x, y, rr * 0.55, rr * 0.45, 0); c.fill();
  }
}
function tpHamSlice(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.8, [[0, '#fcd0d7'], [1, '#e8899a']]); ell(c, 0, 0, u * 0.75, u * 0.75); c.fill(); shadowOff(c);
  c.strokeStyle = '#d9677a'; c.lineWidth = u * 0.06; ell(c, 0, 0, u * 0.72, u * 0.72); c.stroke();
  c.save(); ell(c, 0, 0, u * 0.7, u * 0.7); c.clip(); speckle(c, 541, 10, -u * 0.6, -u * 0.6, u * 0.6, u * 0.6, u * 0.03, u * 0.07, ['rgba(255,240,240,0.7)']); c.restore();
  gloss(c, -u * 0.25, -u * 0.3, u * 0.25, u * 0.1, 0.5);
}
function tpLettuce(c, u, v = 0) {
  c.rotate(v * 1.4);
  shadowOn(c, u * 0.08, u * 0.04);
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u, [[0, '#d9f99d'], [0.6, '#86d057'], [1, '#4d9a2a']]);
  c.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, rr = u * (0.62 + 0.1 * Math.sin(a * 9)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.8); } c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(240,255,220,0.8)'; c.lineWidth = u * 0.06; c.beginPath(); c.moveTo(-u * 0.5, 0); c.lineTo(u * 0.5, 0); c.stroke();
}
Object.assign(TOP_FN, { egg: tpEggHalf, greenOnion: tpGreenOnion, ham: tpHamSlice, lettuce: tpLettuce });

// ── 주스 ──
const JUICE_COL = { strawberry: '#e8344e', banana: '#f6e27a', kiwi: '#8cc63f', orange: '#ffa223', blueberry: '#5b4bb0', apple: '#f1e3a6', carrot: '#ff8a2a', honey: '#f5a524', bamboo: '#7bc96a', meat: '#a0522d', fish: '#d6d3d1', pepperoni: '#c0392b', cheese: '#fcd34d', acorn: '#a47148', corn: '#f9d342', egg: '#fde68a', lettuce: '#9ad46a' };
function juiceMix(st) {
  const ids = (st.layers || []).map(l => l.id); if (!ids.length) return [250, 180, 80];
  const s = [0, 0, 0]; ids.forEach(id => { const c = hexRgb(JUICE_COL[id] || kbCol(id)[0]); s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; });
  return shade(s.map(v => v / ids.length), 0.22);   // 우유를 조금 넣은 듯 살짝 밝게
}
const juiceLevel = (st) => Math.min(0.8, 0.3 + 0.06 * (st.layers || []).length);
function blenderGeom(x, y, R) { return { top: y - R * 0.85, bot: y + R * 0.3, hw1: R * 0.46, hw0: R * 0.33, baseB: y + R * 0.72 }; }
function juiceSlot(g, x, R, i) { const row = Math.floor(i / 3), col = i % 3; return [x + (col - 1) * R * 0.2 + (row % 2) * R * 0.06, g.bot - R * 0.15 - row * R * 0.2]; }
// 믹서 (o.blend 갈린 정도 0~1, o.level 주스 높이 0~1, o.shake 흔들림, o.noLid 뚜껑 없음)
function drawBlender(ctx, st, x, y, R, t, o = {}) {
  const g = blenderGeom(x, y, R), bl = o.blend || 0;
  ctx.save(); ctx.translate(o.shake || 0, 0);
  // 받침(모터)
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(60,30,10,0.35)');
  ctx.fillStyle = lg(ctx, x - R * 0.5, 0, x + R * 0.5, 0, [[0, '#f9a8d4'], [0.45, '#fde4f1'], [1, '#db2777']]);
  ctx.beginPath(); ctx.moveTo(x - R * 0.4, g.bot); ctx.lineTo(x + R * 0.4, g.bot); ctx.lineTo(x + R * 0.52, g.baseB); ctx.lineTo(x - R * 0.52, g.baseB); ctx.closePath(); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = bl > 0 && bl < 1 ? '#22c55e' : '#f8fafc'; ell(ctx, x, g.bot + R * 0.22, R * 0.09, R * 0.09); ctx.fill();
  ctx.strokeStyle = 'rgba(120,30,70,0.4)'; ctx.lineWidth = R * 0.02; ctx.stroke();
  // 컵
  const jar = () => { ctx.beginPath(); ctx.moveTo(x - g.hw1, g.top); ctx.lineTo(x + g.hw1, g.top); ctx.lineTo(x + g.hw0, g.bot); ctx.lineTo(x - g.hw0, g.bot); ctx.closePath(); };
  // 손잡이
  ctx.strokeStyle = 'rgba(170,200,220,0.95)'; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + g.hw1 - R * 0.03, g.top + R * 0.2); ctx.quadraticCurveTo(x + g.hw1 + R * 0.32, g.top + R * 0.4, x + g.hw0 + R * 0.02, g.bot - R * 0.25); ctx.stroke();
  jar(); ctx.fillStyle = 'rgba(225,242,255,0.45)'; ctx.fill();
  ctx.save(); jar(); ctx.clip();
  // 칼날
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = R * 0.03;
  [-1, 1].forEach(k => { const a = t * 40 * (bl > 0 && bl < 1 ? 1 : 0); ctx.beginPath(); ctx.moveTo(x, g.bot - R * 0.05); ctx.lineTo(x + k * R * 0.14 * Math.cos(a), g.bot - R * 0.08 - k * R * 0.03 * Math.sin(a)); ctx.stroke(); });
  // 과일 (갈리면 빙글빙글 돌며 작아진다)
  (st.layers || []).forEach((l, i) => {
    let [px, py] = juiceSlot(g, x, R, i);
    if (bl > 0) { const a = t * 14 + i * 2.1; px = x + Math.cos(a) * R * 0.18 * (1 - bl * 0.5); py += (g.bot - R * 0.3 - py) * bl + Math.sin(a) * R * 0.08; }
    const sz = R * 0.17 * (1 - bl);
    if (sz > 1) drawDeco(ctx, l.id, px, py, sz, (l.rot || 0) + bl * t * 6, 0);
  });
  // 주스
  const lev = o.level || 0;
  if (lev > 0.01) {
    const c = juiceMix(st), ly = g.bot - (g.bot - g.top) * lev + (bl > 0 && bl < 1 ? Math.sin(t * 25) * R * 0.015 : 0);
    ctx.fillStyle = lg(ctx, 0, ly, 0, g.bot, [[0, rgbStr(shade(c, 0.25), 0.93)], [1, rgbStr(shade(c, -0.2), 0.97)]]);
    ctx.fillRect(x - R, ly, R * 2, g.bot - ly + 2);
    if (bl > 0) { const r = rng(71); ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 9; i++) { ell(ctx, x - g.hw1 + r() * g.hw1 * 2, ly + r() * R * 0.04, R * (0.02 + r() * 0.03), R * 0.02); ctx.fill(); } }
  }
  ctx.restore();
  jar(); ctx.strokeStyle = 'rgba(150,180,200,0.85)'; ctx.lineWidth = R * 0.025; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.moveTo(x - g.hw1 + R * 0.08, g.top + R * 0.1); ctx.lineTo(x - g.hw1 + R * 0.16, g.top + R * 0.1); ctx.lineTo(x - g.hw0 + R * 0.11, g.bot - R * 0.1); ctx.lineTo(x - g.hw0 + R * 0.05, g.bot - R * 0.1); ctx.closePath(); ctx.fill();
  if (!o.noLid) {
    ctx.fillStyle = lg(ctx, 0, g.top - R * 0.1, 0, g.top + R * 0.02, [[0, '#f472b6'], [1, '#be185d']]); ctx.beginPath(); ctx.roundRect(x - g.hw1 - R * 0.03, g.top - R * 0.1, (g.hw1 + R * 0.03) * 2, R * 0.12, R * 0.04); ctx.fill();
    ctx.fillStyle = '#be185d'; ctx.beginPath(); ctx.roundRect(x - R * 0.08, g.top - R * 0.17, R * 0.16, R * 0.08, R * 0.03); ctx.fill();
  }
  ctx.restore();
}
function glassGeom(x, y, R) { return { top: y - R * 0.72, bot: y + R * 0.58, hw1: R * 0.42, hw0: R * 0.33 }; }
const juiceSurface = (g, R, fk) => { const inner = g.bot - R * 0.08, full = g.top + R * 0.12; return inner - (inner - full) * fk; };
// 주스 한 잔 (st.fillK = 채운 정도, 없으면 가득)
function drawJuice(ctx, st, x, y, R, t, opts = {}) {
  const g = glassGeom(x, y, R), fk = st.fillK == null ? 1 : st.fillK, c = juiceMix(st);
  const at = (yy) => g.hw0 + (g.hw1 - g.hw0) * (g.bot - yy) / (g.bot - g.top);
  if (!opts.noPlate) drawCoaster(ctx, x, g.bot, R);
  ctx.save();
  const glass = () => { ctx.beginPath(); ctx.moveTo(x - g.hw1, g.top); ctx.lineTo(x - g.hw0, g.bot - R * 0.06); ctx.quadraticCurveTo(x - g.hw0, g.bot, x - g.hw0 + R * 0.06, g.bot); ctx.lineTo(x + g.hw0 - R * 0.06, g.bot); ctx.quadraticCurveTo(x + g.hw0, g.bot, x + g.hw0, g.bot - R * 0.06); ctx.lineTo(x + g.hw1, g.top); ctx.closePath(); };
  shadowOn(ctx, R * 0.1, R * 0.05, 'rgba(60,30,10,0.25)'); glass(); ctx.fillStyle = 'rgba(235,245,255,0.5)'; ctx.fill(); shadowOff(ctx);
  // 빨대 (주스에 잠긴 부분은 주스 너머로 비친다)
  if (fk > 0.3) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const straw = () => { ctx.beginPath(); ctx.moveTo(x - R * 0.06, g.bot - R * 0.14); ctx.lineTo(x + R * 0.2, g.top - R * 0.08); ctx.lineTo(x + R * 0.46, g.top - R * 0.38); };
    straw(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = R * 0.075; ctx.stroke();
    ctx.setLineDash([R * 0.07, R * 0.07]); straw(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = R * 0.075; ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.save(); glass(); ctx.clip();
  if (fk > 0.01) {
    const inner = g.bot - R * 0.08, ly = juiceSurface(g, R, fk);
    ctx.fillStyle = lg(ctx, 0, ly, 0, inner, [[0, rgbStr(shade(c, 0.2), 0.92)], [1, rgbStr(shade(c, -0.18), 0.96)]]);
    ctx.fillRect(x - R, ly, R * 2, inner - ly + R * 0.1);
    ctx.fillStyle = rgbStr(shade(c, 0.4), 0.95); ell(ctx, x, ly, at(ly) * 0.98, R * 0.05); ctx.fill();
    const r = rng(77); ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 10; i++) { const by = ly + R * 0.05 + r() * (inner - ly), bx = x + (r() - 0.5) * at(by) * 1.6, br = R * (0.01 + r() * 0.015); ell(ctx, bx, by, br, br); ctx.fill(); }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(170,200,220,0.9)'; ctx.lineWidth = R * 0.022; glass(); ctx.stroke();
  ell(ctx, x, g.top, g.hw1, R * 0.05); ctx.strokeStyle = 'rgba(210,230,245,0.95)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(x - g.hw1 + R * 0.07, g.top + R * 0.1); ctx.lineTo(x - g.hw1 + R * 0.14, g.top + R * 0.1); ctx.lineTo(x - g.hw0 + R * 0.1, g.bot - R * 0.12); ctx.lineTo(x - g.hw0 + R * 0.05, g.bot - R * 0.12); ctx.closePath(); ctx.fill();
  // 컵 가장자리에 꽂은 과일 한 조각
  if (fk > 0.3) { const gid = ((st.layers || []).find(l => PIECE_FN[l.id]) || { id: 'orange' }).id; drawPiece(ctx, gid, x - g.hw1 + R * 0.04, g.top + R * 0.02, R * 0.2, -0.5); }
  ctx.restore();
}
function drawCoaster(ctx, x, yb, R) {
  ctx.save(); shadowOn(ctx, R * 0.06, R * 0.02, 'rgba(60,30,10,0.25)');
  ctx.fillStyle = lg(ctx, x - R * 0.55, 0, x + R * 0.55, 0, [[0, '#d6a464'], [0.5, '#ecc58c'], [1, '#b98243']]); ell(ctx, x, yb + R * 0.02, R * 0.56, R * 0.13); ctx.fill(); shadowOff(ctx);
  ctx.restore();
}

// ── 쿠키 ──
const COOKIE_SHAPES = { cutStar: 'star', cutHeart: 'heart', cutFlower: 'flower', cutBear: 'bear' };
function cookiePath(c, shape, u) {
  c.beginPath();
  if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? u * 0.52 : u; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + u * 0.08); } c.closePath(); }
  else if (shape === 'heart') { c.moveTo(0, u * 0.85); c.bezierCurveTo(-u * 1.25, u * 0.05, -u * 0.75, -u * 0.95, 0, -u * 0.42); c.bezierCurveTo(u * 0.75, -u * 0.95, u * 1.25, u * 0.05, 0, u * 0.85); c.closePath(); }
  else if (shape === 'flower') { for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, rr = u * (0.76 + 0.2 * Math.cos(a * 5)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }
  else {
    c.arc(0, u * 0.12, u * 0.76, 0, TAU);
    [-1, 1].forEach(k => { c.moveTo(k * u * 0.55 + u * 0.3, -u * 0.52); c.arc(k * u * 0.55, -u * 0.52, u * 0.3, 0, TAU); });
  }
}
function cookieFn(shape, k) {
  return (c, u) => {
    c.save(); c.translate(0, u * 0.12); cookiePath(c, shape, u); c.fillStyle = mixHex('#d9b98a', '#9a5a22', k); shadowOn(c, u * 0.12, u * 0.06); c.fill(); shadowOff(c); c.restore();
    cookiePath(c, shape, u);
    c.fillStyle = rg(c, -u * 0.3, -u * 0.3, 0, 0, 0, u * 1.1, [[0, mixHex('#fbecc8', '#f2c27c', k)], [0.7, mixHex('#f3dcb0', '#dc9c52', k)], [1, mixHex('#e9c890', '#b8702e', k)]]); c.fill();
    c.save(); cookiePath(c, shape, u); c.clip();
    speckle(c, 401 + shape.length, 34, -u, -u, u, u, u * 0.015, u * 0.04, [`rgba(255,250,235,${0.5 - k * 0.2})`, `rgba(120,60,15,${0.1 + k * 0.3})`]);
    c.strokeStyle = `rgba(150,80,20,${k * 0.35})`; c.lineWidth = u * 0.14; cookiePath(c, shape, u); c.stroke();
    c.restore();
    if (shape === 'bear') {
      c.fillStyle = mixHex('#c7a06a', '#7a3f12', k); [-1, 1].forEach(q => { ell(c, q * u * 0.55, -u * 0.52, u * 0.13, u * 0.13); c.fill(); });
      c.fillStyle = '#3b1d0b'; [-1, 1].forEach(q => { ell(c, q * u * 0.25, u * 0.02, u * 0.07, u * 0.08); c.fill(); });
      ell(c, 0, u * 0.3, u * 0.1, u * 0.07); c.fill();
    }
    gloss(c, -u * 0.3, -u * 0.35, u * 0.3, u * 0.12, 0.3);
  };
}
const drawCookie = (ctx, shape, k, x, y, r, rot = 0) => { const kk = Math.round(clamp01(k) * 10) / 10; stamp(ctx, `ck:${shape}:${kk}`, 90, 2.8, cookieFn(shape, kk), x, y, r, rot); };
function cookieSlot(x, y, R, i) { const c = i % 3, r = Math.floor(i / 3); return [x + (c - 1) * R * 0.74, y + (r - 0.5) * R * 0.74]; }
function cookiePlateSlot(x, y, R, i, n) { if (n <= 1) return [x, y]; const a = -Math.PI / 2 + i / n * TAU, d = R * (n > 4 ? 0.58 : 0.45); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }
function drawCookieDeco(ctx, st, slot, cr) {
  (st.toppings || []).forEach(p => { const [cx, cy] = slot(p.ci); drawDeco(ctx, p.id, cx + p.x * cr, cy + p.y * cr, cr * (p.id === 'sprinkles' ? 0.6 : 0.32), p.rot, p.v); });
}
function drawCookieTray(ctx, st, x, y, R) {
  const w = R * 2.5, h = R * 1.65;
  ctx.save(); shadowOn(ctx, R * 0.1, R * 0.04, 'rgba(40,30,20,0.35)');
  ctx.fillStyle = lg(ctx, x - w / 2, y - h / 2, x + w / 2, y + h / 2, [[0, '#e2e8f0'], [0.5, '#a8b2c0'], [1, '#7c8796']]); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, R * 0.1); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#f7f0e1'; ctx.beginPath(); ctx.roundRect(x - w / 2 + R * 0.1, y - h / 2 + R * 0.1, w - R * 0.2, h - R * 0.2, R * 0.05); ctx.fill();
  ctx.strokeStyle = 'rgba(200,185,150,0.4)'; ctx.lineWidth = Math.max(1, R * 0.008);
  const r = rng(411); for (let i = 0; i < 8; i++) { const yy = y - h / 2 + R * 0.15 + r() * (h - R * 0.3); ctx.beginPath(); ctx.moveTo(x - w / 2 + R * 0.12, yy); ctx.lineTo(x + w / 2 - R * 0.12, yy + (r() - 0.5) * R * 0.1); ctx.stroke(); }
  ctx.restore();
  (st.layers || []).forEach((l, i) => { const [cx, cy] = cookieSlot(x, y, R, i); drawCookie(ctx, COOKIE_SHAPES[l.id] || 'star', st.bake || 0, cx, cy, R * 0.29, l.rot || 0); });
  drawCookieDeco(ctx, st, (i) => cookieSlot(x, y, R, i), R * 0.29);
}
function drawCookiePlate(ctx, st, x, y, R, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.1);
  const n = (st.layers || []).length, slot = (i) => cookiePlateSlot(x, y, R, i, n);
  (st.layers || []).forEach((l, i) => { const [cx, cy] = slot(i); drawCookie(ctx, COOKIE_SHAPES[l.id] || 'star', st.bake == null ? 1 : st.bake, cx, cy, R * 0.29, l.rot || 0); });
  drawCookieDeco(ctx, st, slot, R * 0.29);
}
function whCutter(shape) {
  return (c, u) => {
    c.save(); c.translate(-u * 0.12, u * 0.1); cookieFn(shape, 0)(c, u * 0.62); c.restore();
    c.save(); c.translate(u * 0.18, -u * 0.12); shadowOn(c, u * 0.08, u * 0.04);
    c.strokeStyle = '#94a3b8'; c.lineWidth = u * 0.13; c.lineJoin = 'round'; cookiePath(c, shape, u * 0.62); c.stroke(); shadowOff(c);
    c.strokeStyle = '#e2e8f0'; c.lineWidth = u * 0.05; cookiePath(c, shape, u * 0.62); c.stroke();
    c.restore();
  };
}

// ── 주먹밥 (밥 더미 → 세모) ──
function riceballPts(R, k) {
  const pts = [], N1 = 48, N2 = 16, lerp = (a, b, q) => a + (b - a) * q;
  const L = [-0.82 * R, 0], T = [0, -1.15 * R], Rt = [0.82 * R, 0];
  for (let i = 0; i <= N1; i++) {
    const u = i / N1, th = Math.PI * (1 - u);
    const dx = Math.cos(th) * R * 0.95, dy = -Math.pow(Math.sin(th), 0.8) * R * 0.62;
    const pl = u < 0.5 ? [lerp(L[0], T[0], u * 2), lerp(L[1], T[1], u * 2)] : [lerp(T[0], Rt[0], (u - 0.5) * 2), lerp(T[1], Rt[1], (u - 0.5) * 2)];
    const bz = [(1 - u) * (1 - u) * L[0] + 2 * u * (1 - u) * T[0] + u * u * Rt[0], (1 - u) * (1 - u) * L[1] + 2 * u * (1 - u) * T[1] + u * u * Rt[1]];
    const tx = pl[0] * 0.45 + bz[0] * 0.55, ty = pl[1] * 0.45 + bz[1] * 0.55;
    pts.push([lerp(dx, tx, k), lerp(dy, ty, k)]);
  }
  for (let i = 1; i < N2; i++) {
    const v = i / N2;
    pts.push([lerp(R * 0.95 * (1 - 2 * v), R * 0.82 * (1 - 2 * v), k), lerp(Math.sin(v * Math.PI) * R * 0.06, Math.sin(v * Math.PI) * R * 0.08, k)]);
  }
  return pts;
}
const RB_SPOTS = [[0, 0], [-0.14, 0.03], [0.14, 0.02], [-0.07, -0.06], [0.08, -0.07]];
const rbBase = (y, R) => y + R * 0.45;
function drawRiceball(ctx, st, x, y, R, t, opts = {}) {
  const base = rbBase(y, R), k = st.shapeK || 0, sq = opts.squish || 0;
  if (!opts.noPlate) drawPlate(ctx, x, base + R * 0.04, R * 1.2);
  ctx.save(); ctx.translate(x, base); ctx.scale(1 + sq * 0.14, 1 - sq * 0.16);
  const pts = riceballPts(R, k);
  const path = () => { ctx.beginPath(); pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); };
  const fill = rg(ctx, -R * 0.3, -R * 0.75, R * 0.05, 0, -R * 0.35, R * 1.15, [[0, '#ffffff'], [0.7, '#f8f6ef'], [1, '#e2ddd0']]);
  shadowOn(ctx, R * 0.1, R * 0.04);
  path(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = fill; ctx.lineWidth = R * 0.14; ctx.lineJoin = 'round'; ctx.stroke(); shadowOff(ctx);
  ctx.save(); path(); ctx.lineWidth = R * 0.14; ctx.clip();
  const rs = riceStamp(), cell = R * 0.34, r = rng(551);
  ctx.globalAlpha = 0.55;
  for (let gx = -R * 1.2; gx < R * 1.2; gx += cell * 0.75) for (let gy = -R * 1.35; gy < R * 0.2; gy += cell * 0.75) ctx.drawImage(rs, gx + (r() - 0.5) * cell * 0.3, gy + (r() - 0.5) * cell * 0.3, cell, cell);
  ctx.globalAlpha = 1;
  ctx.fillStyle = lg(ctx, 0, -R * 0.35, 0, R * 0.1, [[0, 'rgba(120,110,90,0)'], [1, 'rgba(120,110,90,0.2)']]); ctx.fillRect(-R * 1.2, -R * 0.35, R * 2.4, R * 0.5);
  // 김
  const nori = st.nori || 0;
  if (nori > 0) {
    const top = R * 0.12 - R * 0.6 * nori, nw = R * 0.36;
    ctx.fillStyle = lg(ctx, -nw, 0, nw, 0, [[0, '#0d140d'], [0.4, '#2b3a2a'], [1, '#121a12']]); ctx.fillRect(-nw, top, nw * 2, R * 0.3 + R * 0.6 * nori);
    ctx.strokeStyle = 'rgba(110,140,100,0.3)'; ctx.lineWidth = Math.max(1, R * 0.01);
    for (let i = 0; i < 6; i++) { const yy = top + R * 0.05 + i * R * 0.1; ctx.beginPath(); ctx.moveTo(-nw, yy); ctx.lineTo(nw, yy + R * 0.02); ctx.stroke(); }
    gloss(ctx, -nw * 0.4, top + R * 0.15, nw * 0.2, R * 0.12, 0.25);
  }
  ctx.restore();
  // 넣은 재료: 뭉치기 전에는 밥 위 오목한 곳에, 다 만들면 꼭대기에 고명처럼 하나
  const fills = st.layers || [], fa = clamp01(1 - (st.press || 0) / 1.5);
  if (fills.length && fa > 0) {
    ctx.fillStyle = `rgba(150,140,115,${0.25 * fa})`; ell(ctx, 0, -R * 0.5, R * 0.32, R * 0.1); ctx.fill();
    ctx.globalAlpha = fa;
    fills.forEach((l, i) => { const [ox, oy] = RB_SPOTS[i % RB_SPOTS.length]; drawDeco(ctx, l.id, ox * R * 1.3, -R * 0.52 + oy * R, R * 0.21, i * 0.7, i % 3); });
    ctx.globalAlpha = 1;
  }
  if (fills.length && nori > 0.5) { ctx.globalAlpha = clamp01((nori - 0.5) * 2); drawDeco(ctx, fills[0].id, 0, -R * 0.9, R * 0.13, 0, 0); ctx.globalAlpha = 1; }
  ctx.restore();
}

// ── 라면 (위에서 본 냄비·그릇) ──
function noodleFn(c, u) {
  const r = rng(521); c.lineCap = 'round';
  for (let i = 0; i < 28; i++) {
    const a0 = r() * TAU, rad = u * (0.2 + r() * 0.72), len = 1.2 + r() * 1.6, amp = u * 0.05, fr = 8 + r() * 6;
    c.beginPath();
    for (let s = 0; s <= 30; s++) { const a = a0 + s / 30 * len, w = Math.sin(s / 30 * fr * Math.PI) * amp; const px = Math.cos(a) * (rad + w), py = Math.sin(a) * (rad + w); if (s) c.lineTo(px, py); else c.moveTo(px, py); }
    c.strokeStyle = 'rgba(150,100,30,0.45)'; c.lineWidth = u * 0.075; c.stroke();
    c.strokeStyle = i % 3 ? '#f6dc8f' : '#fbe7a8'; c.lineWidth = u * 0.05; c.stroke();
  }
}
function noodleBlockFn(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u, -u, u, u, [[0, '#f8d98a'], [1, '#d9a443']]); c.beginPath(); c.roundRect(-u * 0.82, -u * 0.82, u * 1.64, u * 1.64, u * 0.18); c.fill(); shadowOff(c);
  c.save(); c.beginPath(); c.roundRect(-u * 0.82, -u * 0.82, u * 1.64, u * 1.64, u * 0.18); c.clip();
  c.lineWidth = u * 0.06;
  for (let row = 0; row < 11; row++) {
    const y0 = -u * 0.85 + row * u * 0.16; c.strokeStyle = row % 2 ? 'rgba(170,110,30,0.55)' : 'rgba(255,240,190,0.7)';
    c.beginPath(); for (let s = 0; s <= 24; s++) { const px = -u + s / 24 * u * 2, py = y0 + Math.sin(s * 1.3 + row) * u * 0.05; if (s) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
  }
  c.restore();
}
function drawNoodles(ctx, x, y, r, k) {
  if (k < 1) stamp(ctx, 'rm:block', 100, 2.4, noodleBlockFn, x, y, r * 0.62 * (1 - k * 0.3), 0.3, 1 - k);
  if (k > 0) stamp(ctx, 'rm:noodle', 120, 2.4, noodleFn, x, y, r * (0.7 + 0.3 * k), 0, k);
}
// 냄비 안 국물 (o.water 물 양 0~1, o.boil 끓는 정도 0~1)
function drawRamenSoup(ctx, st, x, y, r, t, o = {}) {
  const water = o.water == null ? 1 : o.water;
  if (water <= 0.01) return;
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip();
  const soupK = st.noodleT == null ? 0 : clamp01((t - st.noodleT) / 1.0), wr = r * (0.3 + 0.7 * easeOut(water));
  ctx.fillStyle = rg(ctx, x - r * 0.2, y - r * 0.2, 0, x, y, wr, [[0, mixHex('#e6f4fa', '#f39a4a', soupK)], [1, mixHex('#a9cfe0', '#c0441c', soupK)]]); ell(ctx, x, y, wr, wr); ctx.fill();
  if (soupK > 0) {
    const rr = rng(501); ctx.globalAlpha = soupK;
    for (let i = 0; i < 18; i++) { const a = rr() * TAU + t * 0.05, d = Math.sqrt(rr()) * r * 0.85, br = r * (0.02 + rr() * 0.04); ctx.fillStyle = 'rgba(255,200,120,0.5)'; ell(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, br, br); ctx.fill(); ctx.strokeStyle = 'rgba(255,230,180,0.6)'; ctx.lineWidth = Math.max(0.5, br * 0.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (st.noodleT != null) drawNoodles(ctx, x, y, r * 0.72, clamp01((t - st.noodleT) / 1.0));
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * r * 0.72, y + p.y * r * 0.72, r * 0.2, p.rot, p.v));
  const boil = o.boil || 0;
  for (let i = 0; i < Math.round(boil * 14); i++) {
    const ph = (t * 1.3 + i * 0.37) % 1, rr = rng(600 + i * 31 + Math.floor(t * 1.3 + i * 0.37)), a = rr() * TAU, d = Math.sqrt(rr()) * wr * 0.85, br = r * (0.025 + 0.05 * ph);
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - ph)})`; ctx.lineWidth = Math.max(1, r * 0.012); ell(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, br, br); ctx.stroke();
  }
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.1, 0.25, -0.5);
  ctx.restore();
}
function drawRamenPot(ctx, st, x, y, R, t, o = {}) {
  const pr = R * 0.95;
  ctx.save();
  // 불꽃 (냄비 가장자리로 삐져나온 파란 불)
  if (o.fire) {
    for (let i = 0; i < 22; i++) {
      const a = i / 22 * TAU, f = 1 + Math.sin(t * 17 + i * 2.3) * 0.25, r0 = pr * 0.98, r1 = pr * (1.08 + 0.05 * f);
      ctx.fillStyle = i % 2 ? 'rgba(96,165,250,0.85)' : 'rgba(59,130,246,0.75)';
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.08) * r0, y + Math.sin(a - 0.08) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a + 0.08) * r0, y + Math.sin(a + 0.08) * r0); ctx.closePath(); ctx.fill();
    }
  }
  // 손잡이
  ctx.fillStyle = lg(ctx, 0, y - pr * 0.1, 0, y + pr * 0.1, [[0, '#52525b'], [1, '#18181b']]);
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(x + (k > 0 ? pr * 0.92 : -pr * 1.3), y - pr * 0.1, pr * 0.38, pr * 0.2, pr * 0.08); ctx.fill(); });
  shadowOn(ctx, pr * 0.1, pr * 0.04, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, x - pr, y - pr, x + pr, y + pr, [[0, '#f1f5f9'], [0.5, '#a1a9b5'], [1, '#64748b']]); ell(ctx, x, y, pr, pr); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = rg(ctx, x + pr * 0.2, y + pr * 0.2, 0, x, y, pr * 0.9, [[0, '#d6dbe1'], [1, '#8f98a4']]); ell(ctx, x, y, pr * 0.9, pr * 0.9); ctx.fill();
  ctx.restore();
  drawRamenSoup(ctx, st, x, y, pr * 0.86, t, o);
}
function drawBowlShell(ctx, x, y, R, empty) {
  const br = R * 1.02;
  ctx.save(); shadowOn(ctx, br * 0.1, br * 0.04, 'rgba(60,40,20,0.3)');
  ctx.fillStyle = rg(ctx, x - br * 0.3, y - br * 0.3, 0, x, y, br, [[0, '#ffffff'], [0.85, '#f3efe8'], [1, '#d6cfc4']]); ell(ctx, x, y, br, br); ctx.fill(); shadowOff(ctx);
  // 빨간 테두리 무늬
  ctx.strokeStyle = '#dc2626'; ctx.lineWidth = br * 0.045; ell(ctx, x, y, br * 0.93, br * 0.93); ctx.stroke();
  ctx.strokeStyle = 'rgba(220,38,38,0.6)'; ctx.lineWidth = br * 0.02;
  ctx.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU, rr = br * (0.88 + (i % 2 ? 0.02 : -0.02)); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.stroke();
  if (empty) { ctx.fillStyle = rg(ctx, x + br * 0.2, y + br * 0.2, 0, x, y, br * 0.84, [[0, '#f7f3ec'], [1, '#ddd5c8']]); ell(ctx, x, y, br * 0.84, br * 0.84); ctx.fill(); }
  ctx.restore();
}
function drawRamenBowl(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawBowlShell(ctx, x, y, R, true);
  drawRamenSoup(ctx, st, x, y, R * 0.84, t, { water: 1 });
}

// ── 도넛 (위에서 본 모습) ──
const GLAZE = { glChoco: ['#9a5f3c', '#5a2e15', '#3a1a08'], glStrawberry: ['#ffd6e4', '#f78fb3', '#d6588a'], glVanilla: ['#ffffff', '#f7f2e6', '#ddd2bc'] };
const DONUT_POS = [[-0.42, -0.24], [0.42, -0.24], [0, 0.38]];
function donutFn(k, glaze) {
  return (c, u) => {
    const ring = () => { c.beginPath(); c.arc(0, 0, u, 0, TAU); c.moveTo(u * 0.34, 0); c.arc(0, 0, u * 0.34, 0, TAU, true); };
    shadowOn(c, u * 0.12, u * 0.06); ring();
    c.fillStyle = rg(c, 0, 0, u * 0.34, 0, 0, u, [[0, mixHex('#e8d4ab', '#a85e24', k)], [0.3, mixHex('#f6e6c4', '#e3a457', k)], [0.65, mixHex('#f3dfb5', '#d4893a', k)], [1, mixHex('#e2c591', '#8e4c1a', k)]]); c.fill(); shadowOff(c);
    c.save(); ring(); c.clip(); speckle(c, 561, 40, -u, -u, u, u, u * 0.01, u * 0.03, ['rgba(255,240,210,0.4)', `rgba(110,55,15,${0.1 + k * 0.2})`]); c.restore();
    if (glaze && GLAZE[glaze]) {
      const [a, b, d] = GLAZE[glaze];
      c.beginPath();
      for (let i = 0; i <= 72; i++) { const an = i / 72 * TAU, rr = u * (0.8 + 0.04 * Math.sin(an * 7) + 0.08 * Math.pow(Math.max(0, Math.sin(an * 3 + 1)), 6)); c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      c.closePath();
      for (let i = 72; i >= 0; i--) { const an = i / 72 * TAU, rr = u * (0.42 + 0.02 * Math.sin(an * 5)); if (i === 72) c.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); else c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
      c.closePath();
      c.fillStyle = rg(c, -u * 0.25, -u * 0.25, u * 0.1, 0, 0, u * 0.9, [[0, a], [0.6, b], [1, d]]); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = u * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, u * 0.62, 3.5, 4.5); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = u * 0.04; c.beginPath(); c.arc(0, 0, u * 0.5, 0.4, 1.0); c.stroke();
    } else gloss(c, -u * 0.45, -u * 0.45, u * 0.25, u * 0.1, 0.3, -0.7);
  };
}
const drawDonut = (ctx, k, glaze, x, y, r, alpha = 1) => { const kk = Math.round(clamp01(k) * 10) / 10; stamp(ctx, `dn:${kk}:${glaze || ''}`, 100, 2.6, donutFn(kk, glaze), x, y, r, 0, alpha); };
function donutAt(x, y, R, i) { const [dx, dy] = DONUT_POS[i]; return [x + dx * R, y + dy * R]; }
function drawDonuts(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.12);
  const k = st.fryK == null ? 1 : st.fryK, r = R * 0.36, gl = st.glaze || [], gt = st.glazeT || [];
  DONUT_POS.forEach((_, i) => {
    const [dx, dy] = donutAt(x, y, R, i);
    drawDonut(ctx, k, null, dx, dy, r);
    if (gl[i]) drawDonut(ctx, k, gl[i], dx, dy, r, gt[i] == null ? 1 : clamp01((t - gt[i]) / 0.35));
  });
  (st.toppings || []).forEach(p => { const [dx, dy] = donutAt(x, y, R, p.di); drawDeco(ctx, p.id, dx + p.x * r, dy + p.y * r, r * (p.id === 'sprinkles' ? 0.45 : 0.22), p.rot, p.v); });
}
function drawFryPot(ctx, x, y, R, t) {
  const pr = R * 1.12;
  ctx.save();
  ctx.fillStyle = lg(ctx, 0, y - pr * 0.1, 0, y + pr * 0.1, [[0, '#52525b'], [1, '#18181b']]);
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(x + (k > 0 ? pr * 0.92 : -pr * 1.3), y - pr * 0.1, pr * 0.38, pr * 0.2, pr * 0.08); ctx.fill(); });
  shadowOn(ctx, pr * 0.1, pr * 0.04, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, x - pr, y - pr, x + pr, y + pr, [[0, '#6b7280'], [0.5, '#374151'], [1, '#111827']]); ell(ctx, x, y, pr, pr); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = rg(ctx, x - pr * 0.2, y - pr * 0.2, 0, x, y, pr * 0.88, [[0, '#ffd46b'], [0.6, '#f2a93b'], [1, '#b8681a']]); ell(ctx, x, y, pr * 0.88, pr * 0.88); ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,220,0.35)'; ctx.lineWidth = pr * 0.02;
  for (let i = 0; i < 3; i++) { const a = t * 0.6 + i * 2.1; ctx.beginPath(); ctx.arc(x, y, pr * (0.45 + i * 0.13), a, a + 0.8); ctx.stroke(); }
  ctx.restore();
}
function whGlaze(id) {
  return (c, u) => {
    const [a, b, d] = GLAZE[id];
    shadowOn(c, u * 0.1, u * 0.05); c.fillStyle = lg(c, 0, -u * 0.5, 0, u * 0.7, [[0, '#ffffff'], [1, '#d6d3d1']]); ell(c, 0, u * 0.1, u * 0.9, u * 0.66); c.fill(); shadowOff(c);
    c.fillStyle = rg(c, -u * 0.2, -u * 0.1, 0, 0, u * 0.05, u * 0.75, [[0, a], [0.6, b], [1, d]]); ell(c, 0, u * 0.05, u * 0.72, u * 0.5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = u * 0.05; c.beginPath(); c.ellipse(0, u * 0.05, u * 0.4, u * 0.25, 0, 3.6, 5.6); c.stroke();
    gloss(c, -u * 0.3, -u * 0.12, u * 0.18, u * 0.07, 0.7);
  };
}
function whGreenOnion(c, u) {
  c.save(); c.rotate(-0.6); shadowOn(c, u * 0.08, u * 0.04);
  c.fillStyle = lg(c, 0, -u * 0.14, 0, u * 0.14, [[0, '#ffffff'], [1, '#d9f0c4']]); c.beginPath(); c.roundRect(-u * 0.9, -u * 0.13, u * 0.75, u * 0.26, u * 0.1); c.fill();
  c.fillStyle = lg(c, 0, -u * 0.14, 0, u * 0.14, [[0, '#86d966'], [1, '#2f8a2a']]); c.beginPath(); c.roundRect(-u * 0.2, -u * 0.12, u * 1.1, u * 0.24, u * 0.1); c.fill(); shadowOff(c);
  c.strokeStyle = '#e5e7c8'; c.lineWidth = u * 0.025; [-0.06, 0, 0.06].forEach(q => { c.beginPath(); c.moveTo(-u * 0.9, q * u); c.lineTo(-u * 1.0, q * u * 2); c.stroke(); });
  c.restore();
  c.save(); c.translate(u * 0.45, u * 0.45); tpGreenOnion(c, u * 0.5); c.restore();
}
Object.assign(WHOLE_FN, {
  cutStar: whCutter('star'), cutHeart: whCutter('heart'), cutFlower: whCutter('flower'), cutBear: whCutter('bear'),
  noodle: (c, u) => noodleBlockFn(c, u * 0.9), greenOnion: whGreenOnion,
  glChoco: whGlaze('glChoco'), glStrawberry: whGlaze('glStrawberry'), glVanilla: whGlaze('glVanilla')
});

// ═══════════════ 새 요리 2 (오므라이스·핫도그·컵케이크·솜사탕·만두·떡볶이·햄버거·스파게티·카레라이스·커피) ═══════════════
const hexA = (h, a) => rgbStr(hexRgb(h), a);
const shadeHex = (h, k) => rgbStr(shade(hexRgb(h), k));
function drawOvalPlate(ctx, x, y, rx, ry) {
  ctx.save(); shadowOn(ctx, rx * 0.08, rx * 0.03, 'rgba(60,40,20,0.3)');
  ctx.fillStyle = rg(ctx, x - rx * 0.3, y - ry * 0.3, 0, x, y, rx, [[0, '#ffffff'], [0.8, '#f1ede6'], [1, '#d9d3c9']]); ell(ctx, x, y, rx, ry); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(160,150,135,0.35)'; ctx.lineWidth = Math.max(1, rx * 0.012); ell(ctx, x, y, rx * 0.78, ry * 0.78); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,114,182,0.4)'; ctx.lineWidth = rx * 0.02; ell(ctx, x, y, rx * 0.92, ry * 0.92); ctx.stroke();
  ctx.restore();
}

// ── 짜서 그리기 (케첩·머스터드·마요네즈·크림): 손가락이 지나간 길을 그대로 소스로 ──
const SAUCE = { ketchup: ['#b5121b', '#e8343e', 0.055], mustard: ['#d39a00', '#ffd84a', 0.05], mayo: ['#e2d9b8', '#fffdf3', 0.05], creamWhite: ['#e6dccb', '#ffffff', 0.15], creamPink: ['#ee7fa6', '#ffd1e1', 0.15], creamChoco: ['#4e2812', '#8e5634', 0.15] };
const SAUCE_IDS = Object.keys(SAUCE), CREAM_IDS = ['creamWhite', 'creamPink', 'creamChoco'];
function drawStrokes(ctx, strokes, x, y, R) {
  (strokes || []).forEach(s => {
    const [dark, light, w] = SAUCE[s.id] || SAUCE.ketchup, pts = s.pts; if (!pts || !pts.length) return;
    const path = () => { ctx.beginPath(); pts.forEach(([ux, uy], i) => (i ? ctx.lineTo(x + ux * R, y + uy * R) : ctx.moveTo(x + ux * R, y + uy * R))); if (pts.length === 1) ctx.lineTo(x + pts[0][0] * R + 0.5, y + pts[0][1] * R); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    shadowOn(ctx, R * 0.03, R * 0.015, 'rgba(60,20,10,0.3)'); path(); ctx.strokeStyle = dark; ctx.lineWidth = R * w; ctx.stroke(); shadowOff(ctx);
    path(); ctx.strokeStyle = light; ctx.lineWidth = R * w * 0.62; ctx.stroke();
    if (CREAM_IDS.includes(s.id)) { ctx.setLineDash([R * w * 0.22, R * w * 0.3]); path(); ctx.strokeStyle = hexA(dark, 0.45); ctx.lineWidth = R * w * 0.85; ctx.stroke(); ctx.setLineDash([]); }
    ctx.translate(-R * w * 0.12, -R * w * 0.16); path(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = R * w * 0.16; ctx.stroke();
    ctx.restore();
  });
}
// 짜는 병 (케첩·머스터드·마요네즈)
function whBottle(col, cap) {
  return (c, u) => {
    c.save(); c.rotate(0.25); shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, -u * 0.38, 0, u * 0.38, 0, [[0, shadeHex(col, -0.25)], [0.45, col], [1, shadeHex(col, -0.35)]]);
    c.beginPath(); c.roundRect(-u * 0.36, -u * 0.45, u * 0.72, u * 1.3, u * 0.2); c.fill(); shadowOff(c);
    c.fillStyle = cap; c.beginPath(); c.moveTo(-u * 0.3, -u * 0.43); c.lineTo(u * 0.3, -u * 0.43); c.lineTo(u * 0.1, -u * 0.72); c.lineTo(-u * 0.1, -u * 0.72); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-u * 0.05, -u * 0.72); c.lineTo(u * 0.05, -u * 0.72); c.lineTo(u * 0.02, -u * 0.92); c.lineTo(-u * 0.02, -u * 0.92); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.roundRect(-u * 0.27, -u * 0.05, u * 0.54, u * 0.4, u * 0.06); c.fill();
    c.fillStyle = col; ell(c, 0, u * 0.15, u * 0.12, u * 0.12); c.fill();
    gloss(c, -u * 0.2, -u * 0.2, u * 0.06, u * 0.25, 0.6);
    c.restore();
  };
}
// 짤주머니 (크림)
function whPipingBag(col) {
  return (c, u) => {
    c.save(); c.rotate(0.5); shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, -u * 0.5, 0, u * 0.5, 0, [[0, 'rgba(225,235,245,0.95)'], [0.5, 'rgba(255,255,255,0.95)'], [1, 'rgba(200,215,230,0.95)']]);
    c.beginPath(); c.moveTo(-u * 0.5, -u * 0.75); c.quadraticCurveTo(0, -u * 0.95, u * 0.5, -u * 0.75); c.lineTo(u * 0.08, u * 0.6); c.lineTo(-u * 0.08, u * 0.6); c.closePath(); c.fill(); shadowOff(c);
    c.save(); c.clip(); c.fillStyle = col; c.beginPath(); c.moveTo(-u * 0.42, -u * 0.35); c.lineTo(u * 0.42, -u * 0.35); c.lineTo(u * 0.08, u * 0.6); c.lineTo(-u * 0.08, u * 0.6); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#cbd5e1'; c.beginPath(); c.moveTo(-u * 0.1, u * 0.55); c.lineTo(u * 0.1, u * 0.55); c.lineTo(u * 0.04, u * 0.82); c.lineTo(-u * 0.04, u * 0.82); c.closePath(); c.fill();
    gloss(c, -u * 0.25, -u * 0.5, u * 0.08, u * 0.3, 0.6);
    c.restore();
  };
}

// ── 오므라이스 (위에서) ──
function drawOmurice(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.3, R * 0.95);
  const rx = R * 0.92, ry = R * 0.6;
  ctx.save(); shadowOn(ctx, R * 0.06, R * 0.03);
  ctx.fillStyle = rg(ctx, x - rx * 0.3, y - ry * 0.4, 0, x, y, rx, [[0, '#f6a35c'], [0.7, '#e0763a'], [1, '#c4582a']]); ell(ctx, x, y, rx, ry); ctx.fill(); shadowOff(ctx);
  ctx.save(); ell(ctx, x, y, rx, ry); ctx.clip();
  speckle(ctx, 611, 140, x - rx, y - ry, x + rx, y + ry, R * 0.012, R * 0.03, ['rgba(255,240,210,0.75)', 'rgba(150,60,20,0.35)', 'rgba(255,200,140,0.6)']);
  const r = rng(613);
  (st.layers || []).forEach((l, i) => { for (let k = 0; k < 3; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.8; drawDeco(ctx, l.id, x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, R * 0.1, r() * TAU, (i + k) % 3); } });
  ctx.restore(); ctx.restore();
  const eg = st.egg || 0;
  if (eg > 0) {
    const erx = R * 0.98, ery = R * 0.64;
    ctx.save(); ctx.beginPath(); ctx.rect(x - erx - 4, y - ery - 4, (erx * 2 + 8) * easeOut(eg), ery * 2 + 8); ctx.clip();
    shadowOn(ctx, R * 0.08, R * 0.04);
    ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, w = 1 + 0.03 * Math.sin(a * 5 + 1); ctx.lineTo(x + Math.cos(a) * erx * w, y + Math.sin(a) * ery * w); } ctx.closePath();
    ctx.fillStyle = rg(ctx, x - erx * 0.3, y - ery * 0.5, 0, x, y, erx * 1.05, [[0, '#fff3a8'], [0.55, '#ffd84d'], [0.9, '#f2b632'], [1, '#d99a1e']]); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(210,150,30,0.35)'; ctx.lineWidth = R * 0.02;
    [[-0.5, 0.1], [0, -0.25], [0.45, 0.2]].forEach(([qx, qy]) => { ctx.beginPath(); ctx.arc(x + qx * erx, y + qy * ery, R * 0.25, 0.3, 1.6); ctx.stroke(); });
    gloss(ctx, x - erx * 0.35, y - ery * 0.45, erx * 0.35, ery * 0.12, 0.6, -0.15);
    ctx.restore();
  }
  drawStrokes(ctx, st.strokes, x, y, R);
}

// ── 핫도그 (위에서) ──
function drawSausage(ctx, x, y, hl, hr, k, marks, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); shadowOn(ctx, hr * 0.4, hr * 0.2);
  ctx.fillStyle = lg(ctx, 0, -hr, 0, hr, [[0, mixHex('#f7b3a8', '#d97a46', k)], [0.5, mixHex('#e88a80', '#b04a20', k)], [1, mixHex('#c96a62', '#6e2a0e', k)]]);
  ctx.beginPath(); ctx.roundRect(-hl, -hr, hl * 2, hr * 2, hr); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = `rgba(60,20,5,${0.55 * k})`; ctx.lineWidth = hr * 0.22; ctx.lineCap = 'round';
  for (let i = 0; i < Math.min(marks, 3) * 2; i++) { const xx = -hl * 0.7 + i * hl * 1.4 / 5; ctx.beginPath(); ctx.moveTo(xx - hr * 0.3, -hr * 0.6); ctx.lineTo(xx + hr * 0.3, hr * 0.6); ctx.stroke(); }
  gloss(ctx, -hl * 0.2, -hr * 0.45, hl * 0.6, hr * 0.18, 0.55);
  ctx.restore();
}
function drawGrillPan(ctx, x, y, w, h, hot) {
  ctx.save();
  if (hot) { ctx.fillStyle = rg(ctx, x, y, 0, x, y, w * 0.7, [[0, 'rgba(255,120,40,0.35)'], [1, 'rgba(255,120,40,0)']]); ell(ctx, x, y, w * 0.7, h * 0.9); ctx.fill(); }
  shadowOn(ctx, w * 0.06, w * 0.03, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, x - w / 2, y - h / 2, x + w / 2, y + h / 2, [[0, '#4b5563'], [1, '#111827']]); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h * 0.12); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.roundRect(x + w / 2 - 2, y - h * 0.08, w * 0.3, h * 0.16, h * 0.08); ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,145,0.6)'; ctx.lineWidth = h * 0.04;
  for (let i = 1; i < 8; i++) { const xx = x - w / 2 + i * w / 8; ctx.beginPath(); ctx.moveTo(xx, y - h / 2 + h * 0.08); ctx.lineTo(xx, y + h / 2 - h * 0.08); ctx.stroke(); }
  ctx.restore();
}
function drawHotdog(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.35, R * 0.75);
  const bw = R * 1.05, bh = R * 0.42;
  ctx.save(); shadowOn(ctx, R * 0.06, R * 0.03);
  ctx.fillStyle = lg(ctx, 0, y - bh, 0, y + bh, [[0, '#eeb064'], [0.5, '#d08a3c'], [1, '#a8622a']]);
  ctx.beginPath(); ctx.roundRect(x - bw, y - bh, bw * 2, bh * 2, bh); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = lg(ctx, 0, y - bh * 0.55, 0, y + bh * 0.55, [[0, '#fbe6bd'], [1, '#ecc98c']]); ctx.beginPath(); ctx.roundRect(x - bw * 0.9, y - bh * 0.55, bw * 1.8, bh * 1.1, bh * 0.5); ctx.fill();
  gloss(ctx, x - bw * 0.3, y - bh * 0.8, bw * 0.45, bh * 0.08, 0.5);
  ctx.restore();
  drawSausage(ctx, x, y, R * 0.98, R * 0.17, 1, 3);
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * R, y + p.y * R, R * 0.13, p.rot, p.v));
  drawStrokes(ctx, st.strokes, x, y, R);
}

// ── 컵케이크 (옆에서, 세 개) ──
const LINER = ['#f9a8d4', '#93c5fd', '#fde047'];
const cupcakePos = (x, y, R, i) => [x + (i - 1) * R * 0.78, y + R * 0.42];
function drawCupcakes(ctx, st, x, y, R, t, opts = {}) {
  if (opts.tin) {
    ctx.save(); shadowOn(ctx, R * 0.08, R * 0.03, 'rgba(40,30,20,0.35)');
    ctx.fillStyle = lg(ctx, 0, y + R * 0.1, 0, y + R * 0.55, [[0, '#cbd5e1'], [1, '#64748b']]); ctx.beginPath(); ctx.roundRect(x - R * 1.3, y + R * 0.12, R * 2.6, R * 0.42, R * 0.06); ctx.fill(); shadowOff(ctx);
    ctx.restore();
  } else if (!opts.noPlate) drawPlate(ctx, x, y + R * 0.48, R * 1.35);
  const rise = st.bake == null ? 1 : st.bake, fill = st.batter == null ? 1 : st.batter;
  for (let i = 0; i < 3; i++) {
    const [cx, b] = cupcakePos(x, y, R, i), hw0 = R * 0.2, hw1 = R * 0.29, h = R * 0.4, top = b - h;
    if (fill > 0) {
      const domeH = (R * 0.02 + R * 0.2 * rise) * fill;
      ctx.fillStyle = rg(ctx, cx - R * 0.1, top - domeH, 0, cx, top, R * 0.35, [[0, mixHex('#fbe3b0', '#f2c27c', rise)], [1, mixHex('#e9c890', '#b8702e', rise)]]);
      ctx.beginPath(); ctx.ellipse(cx, top + R * 0.03, hw1 * 1.04, domeH + R * 0.04, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, top + R * 0.03, hw1 * 1.04, domeH + R * 0.04, 0, Math.PI, 0); ctx.closePath(); ctx.clip();
      speckle(ctx, 621 + i, 20, cx - hw1, top - domeH - R * 0.05, cx + hw1, top + R * 0.03, R * 0.006, R * 0.016, [`rgba(120,60,15,${0.1 + rise * 0.2})`, 'rgba(255,240,210,0.4)']); ctx.restore();
    }
    ctx.save(); shadowOn(ctx, R * 0.05, R * 0.02);
    ctx.fillStyle = lg(ctx, cx - hw1, 0, cx + hw1, 0, [[0, shadeHex(LINER[i], -0.2)], [0.5, LINER[i]], [1, shadeHex(LINER[i], -0.25)]]);
    ctx.beginPath(); ctx.moveTo(cx - hw1, top); ctx.lineTo(cx + hw1, top); ctx.lineTo(cx + hw0, b); ctx.lineTo(cx - hw0, b); ctx.closePath(); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1, R * 0.012);
    for (let k = 1; k < 7; k++) { const q = k / 7; ctx.beginPath(); ctx.moveTo(cx - hw1 + q * hw1 * 2, top); ctx.lineTo(cx - hw0 + q * hw0 * 2, b); ctx.stroke(); }
    ctx.restore();
  }
  drawStrokes(ctx, st.strokes, x, y, R);
  (st.toppings || []).forEach(p => { const [cx, b] = cupcakePos(x, y, R, p.ci); drawDeco(ctx, p.id, cx + p.x * R * 0.26, b - R * 0.62 + p.y * R * 0.12, R * (p.id === 'sprinkles' ? 0.16 : 0.11), p.rot, p.v); });
}

// ── 솜사탕 ──
const SUGAR = { sugarPink: '#f9a8d4', sugarBlue: '#93c5fd', sugarYellow: '#fde68a', sugarPurple: '#c4b5fd' };
function cottonFn(cols) {
  return (c, u) => {
    const r = rng(631);
    for (let i = 0; i < 48; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * u * 0.62, br = u * (0.22 + r() * 0.18), col = cols[i % cols.length], px = Math.cos(a) * d, py = Math.sin(a) * d * 0.9;
      c.fillStyle = rg(c, px - br * 0.3, py - br * 0.3, 0, px, py, br, [[0, 'rgba(255,255,255,0.85)'], [0.5, hexA(col, 0.9)], [1, hexA(col, 0)]]); ell(c, px, py, br, br); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = u * 0.012;
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = r() * u * 0.7; c.beginPath(); c.arc(Math.cos(a) * d * 0.4, Math.sin(a) * d * 0.4, d, a, a + 0.6 + r()); c.stroke(); }
  };
}
const cottonCols = (st) => { const c = (st.layers || []).map(l => SUGAR[l.id] || kbCol(l.id)[0]); return c.length ? c : ['#f9a8d4']; };
function drawCottonCandy(ctx, st, x, y, R, t, opts = {}) {
  const size = 0.12 + 0.88 * clamp01(st.cotton == null ? 1 : st.cotton), cy = y - R * 0.38, cols = cottonCols(st);
  if (opts.machine) {
    const ty = y + R * 0.5;
    ctx.save();
    ctx.fillStyle = '#9aa3af'; ell(ctx, x, ty, R * 1.0, R * 0.26); ctx.fill();
    ctx.fillStyle = rg(ctx, x, ty, 0, x, ty, R, [[0, '#e5e7eb'], [1, '#6b7280']]); ell(ctx, x, ty, R * 0.92, R * 0.22); ctx.fill();
    if (opts.spinning) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = R * 0.01; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + t * 12; ctx.beginPath(); ctx.ellipse(x, ty, R * 0.5, R * 0.12, 0, a, a + 0.5); ctx.stroke(); } }
    ctx.fillStyle = '#d1d5db'; ell(ctx, x, ty, R * 0.14, R * 0.05); ctx.fill();
    ctx.restore();
  }
  // 막대
  const sb = opts.machine ? y + R * 0.5 : y + R * 0.75;
  ctx.save(); ctx.strokeStyle = '#f5e6c8'; ctx.lineWidth = R * 0.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, sb); ctx.lineTo(x, cy); ctx.stroke(); ctx.restore();
  if (!opts.machine && !opts.noPlate) {
    ctx.save(); shadowOn(ctx, R * 0.06, R * 0.02);
    ctx.fillStyle = lg(ctx, x - R * 0.2, 0, x + R * 0.2, 0, [[0, '#f472b6'], [0.5, '#fbcfe8'], [1, '#db2777']]);
    ctx.beginPath(); ctx.moveTo(x - R * 0.22, y + R * 0.55); ctx.lineTo(x + R * 0.22, y + R * 0.55); ctx.lineTo(x + R * 0.16, y + R * 0.85); ctx.lineTo(x - R * 0.16, y + R * 0.85); ctx.closePath(); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = -2; i <= 2; i++) { ell(ctx, x + i * R * 0.08, y + R * 0.7, R * 0.02, R * 0.02); ctx.fill(); }
    ctx.restore();
  }
  stamp(ctx, `cc:${cols.join(',')}`, 120, 2.6, cottonFn(cols), x, cy, R * 0.9 * size, opts.ang || 0);
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * R * 0.7 * size, cy + p.y * R * 0.7 * size, R * 0.13, p.rot, p.v));
  if (opts.spinning) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = R * 0.008; for (let i = 0; i < 6; i++) { const a = t * 9 + i; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.6, y + R * 0.48); ctx.quadraticCurveTo(x + Math.cos(a) * R * 0.5, y, x + Math.cos(a + 1) * R * 0.5 * size, cy + R * 0.3 * size); ctx.stroke(); } ctx.restore(); }
}

// ── 만두 ──
function drawDough(ctx, x, y, r, flat) {
  ctx.save(); shadowOn(ctx, r * (0.2 - flat * 0.12), r * (0.1 - flat * 0.06));
  ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.3, 0, x, y, r, [[0, '#fffdf6'], [0.7, '#f6efe0'], [1, flat < 0.5 ? '#ddd0b6' : '#ebe0cb']]);
  ell(ctx, x, y, r, r * (0.92 + 0.08 * flat)); ctx.fill(); shadowOff(ctx);
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip(); speckle(ctx, 651, 30, x - r, y - r, x + r, y + r, r * 0.01, r * 0.03, ['rgba(255,255,255,0.9)', 'rgba(200,185,160,0.3)']); ctx.restore();
  if (flat < 0.6) gloss(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.15, 0.5 - flat * 0.5);
  ctx.restore();
}
function drawRollingPin(ctx, x, y, R) {
  ctx.save(); ctx.translate(x, y); shadowOn(ctx, R * 0.08, R * 0.04);
  ctx.fillStyle = lg(ctx, 0, -R * 0.1, 0, R * 0.1, [[0, '#f0c98a'], [0.5, '#d9a35c'], [1, '#a8723a']]); ctx.beginPath(); ctx.roundRect(-R * 0.6, -R * 0.1, R * 1.2, R * 0.2, R * 0.1); ctx.fill();
  ctx.fillStyle = '#8a5a2b'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(k > 0 ? R * 0.6 : -R * 0.9, -R * 0.05, R * 0.3, R * 0.1, R * 0.05); ctx.fill(); });
  shadowOff(ctx); ctx.restore();
}
// 반달 만두 (위에서, 접힌 곧은 쪽이 위, 둥근 쪽에 주름)
function drawManduShape(ctx, x, y, r, pleats, shine = 0) {
  ctx.save(); shadowOn(ctx, r * 0.12, r * 0.06);
  const ry = r * 0.78;
  ctx.beginPath(); ctx.moveTo(x - r, y);
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, w = 1 + (pleats ? 0.035 * Math.abs(Math.sin(a * 6.5)) : 0); ctx.lineTo(x - Math.cos(a) * r * w, y + Math.sin(a) * ry * w); }
  ctx.quadraticCurveTo(x, y - r * 0.12, x - r, y); ctx.closePath();
  ctx.fillStyle = rg(ctx, x - r * 0.2, y + ry * 0.2, 0, x, y + ry * 0.3, r, [[0, mixHex('#fffaf0', '#fffdf8', shine)], [0.75, '#efe5d0'], [1, '#d8c9ab']]); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = 'rgba(170,140,100,0.16)'; ell(ctx, x, y + ry * 0.35, r * 0.55, ry * 0.3); ctx.fill();
  ctx.strokeStyle = 'rgba(160,135,100,0.55)'; ctx.lineWidth = r * 0.04; ctx.lineCap = 'round';
  for (let k = 0; k < (pleats || 0); k++) { const a = (k + 1) / 6.5 * Math.PI, ex = x - Math.cos(a) * r * 0.98, ey = y + Math.sin(a) * ry * 0.98; ctx.beginPath(); ctx.moveTo(ex, ey); ctx.quadraticCurveTo(x - Math.cos(a + 0.15) * r * 0.8, y + Math.sin(a + 0.15) * ry * 0.8, x - Math.cos(a) * r * 0.66, y + Math.sin(a) * ry * 0.66); ctx.stroke(); }
  gloss(ctx, x - r * 0.25, y + ry * 0.2, r * 0.3, ry * 0.1, 0.35 + shine * 0.4);
  ctx.restore();
}
function drawSteamer(ctx, x, y, r) {
  ctx.save(); shadowOn(ctx, r * 0.1, r * 0.04, 'rgba(60,40,20,0.35)');
  ctx.fillStyle = lg(ctx, x - r, y - r, x + r, y + r, [[0, '#d9b47a'], [1, '#a57a3e']]); ell(ctx, x, y, r, r); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#e9cf9c'; ell(ctx, x, y, r * 0.88, r * 0.88); ctx.fill();
  ctx.save(); ell(ctx, x, y, r * 0.88, r * 0.88); ctx.clip(); ctx.strokeStyle = 'rgba(150,110,50,0.35)'; ctx.lineWidth = Math.max(1, r * 0.012);
  for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * 0.1, y - r); ctx.lineTo(x + i * r * 0.1, y + r); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, y + i * r * 0.1); ctx.lineTo(x + r, y + i * r * 0.1); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ell(ctx, x, y, r * 0.78, r * 0.78); ctx.fill();
  ctx.restore();
}
function drawManduPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawSteamer(ctx, x, y, R * 1.1);
  [[-0.38, -0.32], [0.4, -0.25], [0, 0.32]].forEach(([dx, dy]) => drawManduShape(ctx, x + dx * R, y + dy * R, R * 0.36, 5, 1));
}

// ── 떡볶이 ──
function tpTteok(c, u, v = 0) {
  c.rotate((v - 1) * 0.6); shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, 0, -u * 0.25, 0, u * 0.25, [[0, '#fff0ea'], [0.45, '#ffb4a2'], [1, '#d9503a']]); c.beginPath(); c.roundRect(-u * 0.75, -u * 0.24, u * 1.5, u * 0.48, u * 0.24); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(150,30,15,0.55)'; c.lineWidth = u * 0.05; c.stroke();
  c.fillStyle = 'rgba(250,215,200,0.8)'; ell(c, u * 0.66, 0, u * 0.08, u * 0.2); c.fill();
  gloss(c, -u * 0.1, -u * 0.1, u * 0.45, u * 0.06, 0.6);
}
function tpEomuk(c, u, v = 0) {
  c.rotate(v * 1.1); shadowOn(c, u * 0.1, u * 0.05);
  c.beginPath(); for (let i = 0; i <= 20; i++) { const q = i / 20; c.lineTo(-u * 0.7 + q * u * 1.4, -u * 0.32 + Math.sin(q * 9) * u * 0.06); } for (let i = 20; i >= 0; i--) { const q = i / 20; c.lineTo(-u * 0.7 + q * u * 1.4, u * 0.32 + Math.sin(q * 9 + 1) * u * 0.06); } c.closePath();
  c.fillStyle = lg(c, 0, -u * 0.35, 0, u * 0.35, [[0, '#f0b26a'], [1, '#c0702e']]); c.fill(); shadowOff(c);
  c.fillStyle = 'rgba(200,40,20,0.45)'; c.fill();
  gloss(c, -u * 0.2, -u * 0.12, u * 0.35, u * 0.06, 0.5);
}
function whTteok(c, u) {
  [[-0.3, -0.1], [0.05, 0.12], [0.35, -0.15]].forEach(([x, y], i) => {
    c.save(); c.translate(x * u, y * u); c.rotate(-0.4 + i * 0.2); shadowOn(c, u * 0.08, u * 0.04);
    c.fillStyle = lg(c, 0, -u * 0.13, 0, u * 0.13, [[0, '#ffffff'], [1, '#e7e1d4']]); c.beginPath(); c.roundRect(-u * 0.6, -u * 0.12, u * 1.2, u * 0.24, u * 0.12); c.fill(); shadowOff(c);
    gloss(c, 0, -u * 0.05, u * 0.4, u * 0.03, 0.7); c.restore();
  });
}
function whEomuk(c, u) {
  [[-0.15, -0.15, -0.2], [0.15, 0.15, 0.2]].forEach(([x, y, a]) => {
    c.save(); c.translate(x * u, y * u); c.rotate(a); shadowOn(c, u * 0.08, u * 0.04);
    c.fillStyle = lg(c, 0, -u * 0.4, 0, u * 0.4, [[0, '#f5c27e'], [1, '#c9803a']]); c.beginPath(); c.roundRect(-u * 0.6, -u * 0.38, u * 1.2, u * 0.76, u * 0.08); c.fill(); shadowOff(c);
    speckle(c, 661, 14, -u * 0.55, -u * 0.35, u * 0.55, u * 0.35, u * 0.02, u * 0.04, ['rgba(140,80,30,0.35)']); c.restore();
  });
}
function drawTteokSauce(ctx, st, x, y, r, t, o = {}) {
  const k = st.sauceK == null ? 1 : st.sauceK;
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip();
  const wr = r * (0.3 + 0.7 * easeOut(Math.min(1, (o.water == null ? 1 : o.water))));
  ctx.fillStyle = rg(ctx, x - r * 0.2, y - r * 0.2, 0, x, y, wr, [[0, mixHex('#e2eef3', '#f05a3c', k)], [1, mixHex('#b9d4de', '#a8221a', k)]]); ell(ctx, x, y, wr, wr); ctx.fill();
  const ang = o.ang || 0;
  (st.toppings || []).forEach(p => { const a = Math.atan2(p.y, p.x) + ang, d = Math.hypot(p.x, p.y); drawDeco(ctx, p.id, x + Math.cos(a) * d * r * 0.75, y + Math.sin(a) * d * r * 0.75, r * 0.27, p.rot + ang, p.v); });
  const n = Math.round((o.boil || 0) * 12);
  for (let i = 0; i < n; i++) { const ph = (t * 1.5 + i * 0.37) % 1, rr = rng(700 + i * 31 + Math.floor(t * 1.5 + i * 0.37)), a = rr() * TAU, d = Math.sqrt(rr()) * r * 0.8, br = r * (0.03 + 0.05 * ph); ctx.strokeStyle = `rgba(255,190,170,${0.8 * (1 - ph)})`; ctx.lineWidth = Math.max(1, r * 0.012); ell(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, br, br); ctx.stroke(); }
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.1, 0.3, -0.5);
  ctx.restore();
}
function drawTteokbokki(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.1);
  drawTteokSauce(ctx, { ...st, sauceK: 1 }, x, y, R * 0.82, t, {});
}

// ── 햄버거 (옆에서) ──
function lyBunBottom(c, u) {
  const w = 0.5 * u, h = 0.13 * u;
  shadowOn(c, u * 0.04, u * 0.02);
  c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, [[0, '#f3d29a'], [0.3, '#d99a4e'], [1, '#a8622a']]);
  c.beginPath(); c.moveTo(-w, -h / 2); c.lineTo(w, -h / 2); c.lineTo(w, 0); c.quadraticCurveTo(w, h / 2, w - h * 0.7, h / 2); c.lineTo(-w + h * 0.7, h / 2); c.quadraticCurveTo(-w, h / 2, -w, 0); c.closePath(); c.fill(); shadowOff(c);
  c.fillStyle = lg(c, 0, -h / 2, 0, -h * 0.15, [[0, '#fdebc6'], [1, '#efd39c']]); c.fillRect(-w + u * 0.01, -h / 2, 2 * w - u * 0.02, h * 0.32);
}
function lyPatty(c, u) {
  const w = 0.53 * u, h = 0.11 * u, r = rng(671);
  shadowOn(c, u * 0.04, u * 0.02);
  c.beginPath(); c.moveTo(-w, 0);
  for (let i = 0; i <= 30; i++) { const q = i / 30; c.lineTo(-w + q * 2 * w, -h / 2 + (r() - 0.5) * h * 0.2); }
  c.quadraticCurveTo(w + h * 0.3, 0, w, h / 2); for (let i = 30; i >= 0; i--) { const q = i / 30; c.lineTo(-w + q * 2 * w, h / 2 + (r() - 0.5) * h * 0.15); }
  c.quadraticCurveTo(-w - h * 0.3, 0, -w, -h / 2); c.closePath();
  c.fillStyle = lg(c, 0, -h / 2, 0, h / 2, [[0, '#8a4a22'], [0.5, '#5a2a10'], [1, '#2e1405']]); c.fill(); shadowOff(c);
  speckle(c, 673, 50, -w, -h / 2, w, h / 2, u * 0.003, u * 0.008, ['rgba(160,90,40,0.6)', 'rgba(30,10,0,0.5)']);
  gloss(c, -w * 0.2, -h * 0.25, w * 0.5, h * 0.08, 0.35);
}
function lyBunTop(c, u) {
  const w = 0.52 * u, r = rng(675);
  shadowOn(c, u * 0.04, u * 0.02);
  c.fillStyle = lg(c, 0, -u * 0.2, 0, u * 0.06, [[0, '#f6c27a'], [0.45, '#d98a3c'], [1, '#a8581f']]);
  c.beginPath(); c.moveTo(-w, u * 0.06); c.bezierCurveTo(-w - u * 0.02, -u * 0.1, -w * 0.6, -u * 0.21, 0, -u * 0.21); c.bezierCurveTo(w * 0.6, -u * 0.21, w + u * 0.02, -u * 0.1, w, u * 0.06); c.closePath(); c.fill(); shadowOff(c);
  c.fillStyle = '#fbe6bd'; c.fillRect(-w + u * 0.015, u * 0.03, 2 * w - u * 0.03, u * 0.03);
  for (let i = 0; i < 26; i++) { const a = Math.PI + r() * Math.PI, d = r(); const sx = Math.cos(a) * w * 0.85 * d, sy = -u * 0.03 - Math.abs(Math.sin(a)) * u * 0.16 * Math.sqrt(1 - d * d * 0.6); c.fillStyle = '#fff6dc'; ell(c, sx, sy, u * 0.012, u * 0.006, r() * 3); c.fill(); }
  gloss(c, -w * 0.3, -u * 0.15, w * 0.35, u * 0.03, 0.55, -0.1);
}
Object.assign(LAYER_FN, { bunBottom: lyBunBottom, patty: lyPatty, bunTop: lyBunTop });
Object.assign(LAYER_TH, { bunBottom: 0.13, patty: 0.11 });
function burgerGeom(x, y, R) { return { w: R * 1.45, base: y + R * 0.55, plateY: y + R * 0.62 }; }
function drawBurger(ctx, st, x, y, R, t, opts = {}) {
  const { w, base, plateY } = burgerGeom(x, y, R);
  if (!opts.noPlate) drawPlate(ctx, x, plateY, R * 1.1);
  let top = base;
  const put = (id, dx = 0, rot = 0) => { const th = (LAYER_TH[id] || 0.05) * w; drawLayer(ctx, id, x + dx * w, top - th / 2, w, rot); top -= th * 0.9; };
  put('bunBottom');
  if (st.patty) put('patty');
  (st.layers || []).forEach(l => put(l.id, l.dx || 0, l.rot || 0));
  if (st.topBread != null) { const off = (1 - easeOut(st.topBread)) * R * 1.4; drawLayer(ctx, 'bunTop', x, top - w * 0.05 - off, w, 0); }
  return top;
}
function pattyTop(ctx, x, y, r, k) {
  ctx.save(); shadowOn(ctx, r * 0.1, r * 0.05);
  ctx.beginPath(); for (let i = 0; i <= 36; i++) { const a = i / 36 * TAU, w = 1 + 0.04 * Math.sin(a * 7) + 0.02 * Math.sin(a * 13); ctx.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * w); } ctx.closePath();
  ctx.fillStyle = rg(ctx, x - r * 0.2, y - r * 0.2, 0, x, y, r, [[0, mixHex('#f2a0a0', '#7a3f1c', k)], [0.7, mixHex('#e07a7a', '#5a2a10', k)], [1, mixHex('#c45a5a', '#3a1a08', k)]]); ctx.fill(); shadowOff(ctx);
  ctx.save(); ctx.clip(); speckle(ctx, 677, 50, x - r, y - r, x + r, y + r, r * 0.02, r * 0.05, [mixHex('#fff0f0', '#a0582c', k), mixHex('#c04848', '#2e1405', k)]); ctx.restore();
  if (k > 0.5) { ctx.strokeStyle = `rgba(30,10,0,${(k - 0.5) * 1.2})`; ctx.lineWidth = r * 0.1; ctx.lineCap = 'round'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + i * r * 0.4 - r * 0.2); ctx.lineTo(x + r * 0.6, y + i * r * 0.4 + r * 0.2); ctx.stroke(); } }
  gloss(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.12, 0.4);
  ctx.restore();
}

// ── 스파게티 ──
function pastaFn(c, u) {
  const r = rng(641); c.lineCap = 'round';
  for (let i = 0; i < 36; i++) {
    const a0 = r() * TAU, rad = u * (0.15 + r() * 0.72), len = 2 + r() * 2.5;
    c.beginPath(); for (let s = 0; s <= 40; s++) { const a = a0 + s / 40 * len, rr = rad * (1 - s / 40 * 0.25) + Math.sin(s * 0.5 + i) * u * 0.03; if (s) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.strokeStyle = 'rgba(170,120,40,0.5)'; c.lineWidth = u * 0.06; c.stroke();
    c.strokeStyle = i % 3 ? '#f5dc98' : '#fbe9b8'; c.lineWidth = u * 0.04; c.stroke();
  }
}
function meatball(ctx, x, y, r) {
  ctx.save(); shadowOn(ctx, r * 0.3, r * 0.15);
  ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.3, 0, x, y, r, [[0, '#b0683a'], [0.6, '#7a3f1c'], [1, '#4a230c']]); ell(ctx, x, y, r, r); ctx.fill(); shadowOff(ctx);
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip(); speckle(ctx, 681, 12, x - r, y - r, x + r, y + r, r * 0.06, r * 0.14, ['rgba(40,15,5,0.4)', 'rgba(200,130,80,0.3)']); ctx.restore();
  gloss(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.15, 0.5); ctx.restore();
}
const SPA_SAUCES = ['sauceTomato', 'sauceCream'];
function drawSpaghetti(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.12);
  stamp(ctx, 'sp:pasta', 120, 2.4, pastaFn, x, y, R * 0.8, st.twirl || 0);
  if (st.sauce) {
    const k = clamp01((t - (st.sauceT == null ? -99 : st.sauceT)) / 0.6), sr = R * 0.52 * easeOut(k), tom = st.sauce === 'sauceTomato';
    ctx.save(); ctx.translate(x, y); ctx.rotate(st.twirl || 0);
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, w = 1 + 0.12 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 11); ctx.lineTo(Math.cos(a) * sr * w, Math.sin(a) * sr * w); } ctx.closePath();
    ctx.fillStyle = tom ? rg(ctx, -sr * 0.2, -sr * 0.2, 0, 0, 0, sr * 1.1, [[0, 'rgba(240,90,60,0.95)'], [1, 'rgba(170,30,20,0.92)']]) : rg(ctx, -sr * 0.2, -sr * 0.2, 0, 0, 0, sr * 1.1, [[0, 'rgba(255,252,240,0.96)'], [1, 'rgba(232,214,176,0.93)']]); ctx.fill();
    ctx.save(); ctx.clip(); speckle(ctx, 683, 24, -sr, -sr, sr, sr, R * 0.01, R * (tom ? 0.04 : 0.012), tom ? ['rgba(255,150,110,0.6)', 'rgba(120,20,10,0.4)'] : ['rgba(60,60,40,0.6)', 'rgba(60,140,40,0.5)']); ctx.restore();
    gloss(ctx, -sr * 0.3, -sr * 0.35, sr * 0.35, sr * 0.12, 0.5);
    ctx.restore();
  }
  (st.toppings || []).forEach(p => { const a = Math.atan2(p.y, p.x) + (st.twirl || 0), d = Math.hypot(p.x, p.y), px = x + Math.cos(a) * d * R * 0.6, py = y + Math.sin(a) * d * R * 0.6; if (p.id === 'meat') meatball(ctx, px, py, R * 0.13); else drawDeco(ctx, p.id, px, py, R * 0.14, p.rot, p.v); });
  if (opts.fork) drawFork(ctx, x, y, R, st.twirl || 0);
}
function drawFork(ctx, x, y, R, ang) {
  ctx.save();
  stamp(ctx, 'sp:pasta', 120, 2.4, pastaFn, x, y, R * 0.28, ang * 3);
  shadowOn(ctx, R * 0.05, R * 0.03);
  ctx.strokeStyle = lg(ctx, x, y, x + R * 0.9, y + R * 0.6, [[0, '#f1f5f9'], [1, '#94a3b8']]); ctx.lineWidth = R * 0.06; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + R * 0.12, y + R * 0.08); ctx.lineTo(x + R * 0.95, y + R * 0.62); ctx.stroke(); shadowOff(ctx);
  ctx.restore();
}
// 냄비 (위에서): 라면·스파게티·카레가 같이 쓴다
function drawPotShell(ctx, x, y, R, t, fire) {
  const pr = R * 0.95;
  ctx.save();
  if (fire) for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU, f = 1 + Math.sin(t * 17 + i * 2.3) * 0.25, r0 = pr * 0.98, r1 = pr * (1.08 + 0.05 * f);
    ctx.fillStyle = i % 2 ? 'rgba(96,165,250,0.85)' : 'rgba(59,130,246,0.75)';
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a - 0.08) * r0, y + Math.sin(a - 0.08) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.lineTo(x + Math.cos(a + 0.08) * r0, y + Math.sin(a + 0.08) * r0); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = lg(ctx, 0, y - pr * 0.1, 0, y + pr * 0.1, [[0, '#52525b'], [1, '#18181b']]);
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(x + (k > 0 ? pr * 0.92 : -pr * 1.3), y - pr * 0.1, pr * 0.38, pr * 0.2, pr * 0.08); ctx.fill(); });
  shadowOn(ctx, pr * 0.1, pr * 0.04, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, x - pr, y - pr, x + pr, y + pr, [[0, '#f1f5f9'], [0.5, '#a1a9b5'], [1, '#64748b']]); ell(ctx, x, y, pr, pr); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = rg(ctx, x + pr * 0.2, y + pr * 0.2, 0, x, y, pr * 0.9, [[0, '#d6dbe1'], [1, '#8f98a4']]); ell(ctx, x, y, pr * 0.9, pr * 0.9); ctx.fill();
  ctx.restore();
  return pr * 0.86;
}
// 끓는 물 + 마른 면 (스파게티 삶기)
function drawPastaPot(ctx, st, x, y, R, t, k) {
  const r = drawPotShell(ctx, x, y, R, t, true);
  drawRamenSoup(ctx, { toppings: [] }, x, y, r, t, { water: 1, boil: 0.8 });
  if (st.noodleT == null) return;
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip();
  if (k < 1) { ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#f0d58a'; ctx.lineWidth = R * 0.025; ctx.lineCap = 'round'; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1); ctx.lineTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2); ctx.stroke(); } ctx.globalAlpha = 1; }
  if (k > 0) stamp(ctx, 'sp:pasta', 120, 2.4, pastaFn, x, y, r * 0.85, t * 0.3, k);
  ctx.restore();
}

// ── 카레라이스 ──
const CURRY_VEG = ['potato', 'carrot', 'onion'];
const VEG_COL = { potato: ['#fbe7a8', '#e2b85a'], carrot: ['#ffa24a', '#e0601a'], onion: ['#fffaf0', '#e8d6bd'] };
function whPotato(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.3, 0, 0, 0, u * 0.9, [[0, '#ecd09c'], [0.7, '#c9a065'], [1, '#9c7440']]); ell(c, 0, 0, u * 0.85, u * 0.62, 0.2); c.fill(); shadowOff(c);
  c.fillStyle = 'rgba(110,75,35,0.6)'; [[-0.4, -0.1], [0.2, -0.25], [0.35, 0.2], [-0.1, 0.3]].forEach(([x, y]) => { ell(c, x * u, y * u, u * 0.05, u * 0.035); c.fill(); });
  gloss(c, -u * 0.3, -u * 0.3, u * 0.3, u * 0.1, 0.3);
}
function whOnion(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.beginPath(); c.moveTo(0, -u * 0.9); c.bezierCurveTo(u * 0.25, -u * 0.5, u * 0.85, -u * 0.35, u * 0.75, u * 0.25); c.bezierCurveTo(u * 0.65, u * 0.75, -u * 0.65, u * 0.75, -u * 0.75, u * 0.25); c.bezierCurveTo(-u * 0.85, -u * 0.35, -u * 0.25, -u * 0.5, 0, -u * 0.9); c.closePath();
  c.fillStyle = rg(c, -u * 0.2, -u * 0.1, 0, 0, u * 0.1, u * 0.9, [[0, '#fff3e6'], [0.6, '#f2d3b3'], [1, '#c99a66']]); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(170,120,70,0.45)'; c.lineWidth = u * 0.03; [-0.4, 0, 0.4].forEach(q => { c.beginPath(); c.moveTo(0, -u * 0.8); c.quadraticCurveTo(q * u * 1.4, -u * 0.1, q * u * 0.6, u * 0.6); c.stroke(); });
  c.strokeStyle = '#a3825a'; c.lineWidth = u * 0.025; [-0.1, 0, 0.1].forEach(q => { c.beginPath(); c.moveTo(q * u, u * 0.62); c.lineTo(q * u * 1.6, u * 0.8); c.stroke(); });
}
function vegCube(ctx, id, x, y, s, rot) {
  const [a, b] = VEG_COL[id] || kbCol(id);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); shadowOn(ctx, s * 0.3, s * 0.15);
  ctx.fillStyle = b; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2 + s * 0.15, s, s, s * 0.25); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = a; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s * 0.9, s * 0.25); ctx.fill();
  gloss(ctx, -s * 0.15, -s * 0.2, s * 0.25, s * 0.08, 0.5); ctx.restore();
}
const cubeSpots = (n, seed) => { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const a = r() * TAU, d = 0.2 + Math.sqrt(r()) * 0.6; out.push([Math.cos(a) * d, Math.sin(a) * d, r() * TAU]); } return out; };
function drawCurryIn(ctx, st, x, y, r, t, o = {}) {
  const k = clamp01(st.stir || 0), ang = o.ang || 0;
  ctx.save(); ell(ctx, x, y, r, r); ctx.clip();
  ctx.fillStyle = rg(ctx, x - r * 0.2, y - r * 0.2, 0, x, y, r, [[0, mixHex('#f0c060', '#d9922c', k)], [1, mixHex('#c88a2a', '#8a4a10', k)]]); ell(ctx, x, y, r, r); ctx.fill();
  const veg = st.veg || [];
  cubeSpots(veg.length * 3, 691).forEach(([px, py, rot], i) => { const a = Math.atan2(py, px) + ang, d = Math.hypot(px, py); vegCube(ctx, veg[i % veg.length], x + Math.cos(a) * d * r * 0.8, y + Math.sin(a) * d * r * 0.8, r * 0.13, rot + ang); });
  (st.toppings || []).forEach(p => { const a = Math.atan2(p.y, p.x) + ang, d = Math.hypot(p.x, p.y); drawDeco(ctx, p.id, x + Math.cos(a) * d * r * 0.7, y + Math.sin(a) * d * r * 0.7, r * 0.18, p.rot + ang, p.v); });
  ctx.fillStyle = `rgba(160,90,20,${0.25 * k})`; ell(ctx, x, y, r, r); ctx.fill();
  const n = Math.round((o.boil || 0) * 10);
  for (let i = 0; i < n; i++) { const ph = (t * 1.2 + i * 0.37) % 1, rr = rng(720 + i * 31 + Math.floor(t * 1.2 + i * 0.37)), a = rr() * TAU, d = Math.sqrt(rr()) * r * 0.8, br = r * (0.03 + 0.05 * ph); ctx.strokeStyle = `rgba(255,220,150,${0.8 * (1 - ph)})`; ctx.lineWidth = Math.max(1, r * 0.012); ell(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, br, br); ctx.stroke(); }
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.1, 0.35, -0.5);
  ctx.restore();
}
function drawCurryPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.3, R * 0.95);
  // 밥
  const rx = x - R * 0.45;
  ctx.save(); shadowOn(ctx, R * 0.06, R * 0.03); ctx.fillStyle = rg(ctx, rx - R * 0.15, y - R * 0.2, 0, rx, y, R * 0.6, [[0, '#ffffff'], [1, '#e9e4d8']]); ell(ctx, rx, y, R * 0.55, R * 0.5); ctx.fill(); shadowOff(ctx);
  ctx.save(); ell(ctx, rx, y, R * 0.55, R * 0.5); ctx.clip(); ctx.globalAlpha = 0.6; const rs = riceStamp(), cell = R * 0.3; for (let gx = -R * 0.6; gx < R * 0.6; gx += cell * 0.7) for (let gy = -R * 0.55; gy < R * 0.55; gy += cell * 0.7) ctx.drawImage(rs, rx + gx - cell / 2, y + gy - cell / 2, cell, cell); ctx.restore();
  ctx.restore();
  // 카레
  ctx.save(); ctx.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, w = 1 + 0.05 * Math.sin(a * 4); ctx.lineTo(x + R * 0.28 + Math.cos(a) * R * 0.72 * w, y + R * 0.02 + Math.sin(a) * R * 0.6 * w); } ctx.closePath(); ctx.clip();
  drawCurryIn(ctx, { ...st, stir: 1 }, x + R * 0.28, y + R * 0.02, R * 0.8, t, {});
  ctx.restore();
}

// ── 커피 머신 (옆에서) ──
function coffeeGeom(x, y, R) { const mx = x - R * 0.15; return { mx, top: y - R * 0.9, bot: y + R * 0.82, hw: R * 0.72, hopX: mx + R * 0.38, hopY: y - R * 0.9, btnX: mx + R * 0.42, btnY: y - R * 0.3, spX: mx - R * 0.18, spY: y - R * 0.12, cupX: mx - R * 0.18, cupY: y + R * 0.72, sideX: x + R * 1.05 }; }
function drawCoffeeMachine(ctx, st, x, y, R, t, o = {}) {
  const g = coffeeGeom(x, y, R);
  ctx.save();
  // 몸통
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(40,30,20,0.35)');
  ctx.fillStyle = lg(ctx, g.mx - g.hw, 0, g.mx + g.hw, 0, [[0, '#9ca3af'], [0.35, '#f3f4f6'], [0.7, '#d1d5db'], [1, '#6b7280']]);
  ctx.beginPath(); ctx.roundRect(g.mx - g.hw, g.top, g.hw * 2, R * 0.62, R * 0.1); ctx.fill();
  ctx.beginPath(); ctx.roundRect(g.mx + g.hw * 0.35, g.top, g.hw * 0.65, g.bot - g.top, R * 0.1); ctx.fill();
  ctx.fillStyle = lg(ctx, g.mx - g.hw, 0, g.mx + g.hw, 0, [[0, '#7f1d1d'], [0.5, '#dc2626'], [1, '#7f1d1d']]); ctx.beginPath(); ctx.roundRect(g.mx - g.hw, g.bot - R * 0.12, g.hw * 2, R * 0.14, R * 0.05); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#dc2626'; ctx.fillRect(g.mx - g.hw, g.top + R * 0.5, g.hw * 2, R * 0.05);
  // 받침 망
  ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.roundRect(g.mx - g.hw * 0.9, g.bot - R * 0.16, g.hw * 1.25, R * 0.05, R * 0.02); ctx.fill();
  ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = Math.max(1, R * 0.01); for (let i = 0; i < 9; i++) { const xx = g.mx - g.hw * 0.85 + i * g.hw * 0.14; ctx.beginPath(); ctx.moveTo(xx, g.bot - R * 0.16); ctx.lineTo(xx, g.bot - R * 0.11); ctx.stroke(); }
  // 원두 통
  const hb = g.hopY, ht = g.hopY - R * 0.42, beans = st.beans == null ? 1 : st.beans, shake = o.grinding ? Math.sin(t * 50) * R * 0.01 : 0;
  ctx.save(); ctx.translate(shake, 0);
  const hop = () => { ctx.beginPath(); ctx.moveTo(g.hopX - R * 0.26, ht); ctx.lineTo(g.hopX + R * 0.26, ht); ctx.lineTo(g.hopX + R * 0.1, hb); ctx.lineTo(g.hopX - R * 0.1, hb); ctx.closePath(); };
  hop(); ctx.fillStyle = 'rgba(220,235,245,0.5)'; ctx.fill();
  ctx.save(); hop(); ctx.clip(); const lvl = hb - (hb - ht) * 0.85 * beans, r = rng(731);
  for (let i = 0; i < 60; i++) { const bx = g.hopX + (r() - 0.5) * R * 0.5, by = lvl + r() * (hb - lvl) + (o.grinding ? Math.sin(t * 30 + i) * R * 0.01 : 0); ctx.fillStyle = r() > 0.5 ? '#5a3018' : '#3b1d0b'; ell(ctx, bx, by, R * 0.03, R * 0.022, r() * 3); ctx.fill(); }
  ctx.restore();
  hop(); ctx.strokeStyle = 'rgba(150,170,190,0.9)'; ctx.lineWidth = R * 0.015; ctx.stroke();
  ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.roundRect(g.hopX - R * 0.28, ht - R * 0.06, R * 0.56, R * 0.07, R * 0.03); ctx.fill();
  ctx.restore();
  // 압력계
  const gx = g.mx - R * 0.35, gy = g.top + R * 0.25;
  ctx.fillStyle = '#e5e7eb'; ell(ctx, gx, gy, R * 0.13, R * 0.13); ctx.fill(); ctx.strokeStyle = '#4b5563'; ctx.lineWidth = R * 0.025; ctx.stroke();
  const na = -2.3 + (o.pressure || 0) * 2.6 + (o.pressure ? Math.sin(t * 20) * 0.05 : 0);
  ctx.strokeStyle = '#dc2626'; ctx.lineWidth = R * 0.015; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * R * 0.1, gy + Math.sin(na) * R * 0.1); ctx.stroke();
  // 추출 버튼
  const ready = o.btnReady, pulse = ready ? 1 + Math.sin(t * 6) * 0.08 : 1;
  if (ready) { ctx.fillStyle = 'rgba(34,197,94,0.3)'; ell(ctx, g.btnX, g.btnY, R * 0.2 * pulse, R * 0.2 * pulse); ctx.fill(); }
  ctx.fillStyle = rg(ctx, g.btnX - R * 0.04, g.btnY - R * 0.04, 0, g.btnX, g.btnY, R * 0.13, [[0, ready ? '#86efac' : '#d1d5db'], [1, ready ? '#16a34a' : '#6b7280']]); ell(ctx, g.btnX, g.btnY, R * 0.13, R * 0.13); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `${Math.round(R * 0.12)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('☕', g.btnX, g.btnY + 1);
  // 추출구 + 포터필터
  ctx.fillStyle = lg(ctx, 0, g.spY - R * 0.22, 0, g.spY, [[0, '#4b5563'], [1, '#1f2937']]); ctx.beginPath(); ctx.roundRect(g.spX - R * 0.2, g.spY - R * 0.3, R * 0.4, R * 0.16, R * 0.04); ctx.fill();
  ctx.fillStyle = lg(ctx, 0, g.spY - R * 0.15, 0, g.spY, [[0, '#e5e7eb'], [1, '#6b7280']]); ctx.beginPath(); ctx.roundRect(g.spX - R * 0.17, g.spY - R * 0.15, R * 0.34, R * 0.1, R * 0.03); ctx.fill();
  ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.roundRect(g.spX - R * 0.62, g.spY - R * 0.13, R * 0.46, R * 0.07, R * 0.035); ctx.fill();
  ctx.fillStyle = '#9ca3af'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(g.spX + k * R * 0.05 - R * 0.015, g.spY - R * 0.05, R * 0.03, R * 0.05, R * 0.01); ctx.fill(); });
  ctx.restore();
  return g;
}
// 유리 머그 (옆에서): yb = 바닥, s = 크기
function drawCoffeeCup(ctx, st, x, yb, s, t) {
  const hw = s * 0.34, h = s * 0.78, top = yb - h, fk = st.fillK == null ? 1 : st.fillK, mk = st.milk == null ? 0 : clamp01((t - st.milk) / 0.8);
  ctx.save();
  ctx.save(); shadowOn(ctx, s * 0.06, s * 0.02, 'rgba(60,40,20,0.3)'); ctx.fillStyle = lg(ctx, 0, yb - s * 0.02, 0, yb + s * 0.08, [[0, '#ffffff'], [1, '#d6d3d1']]); ell(ctx, x, yb + s * 0.03, s * 0.6, s * 0.09); ctx.fill(); ctx.restore();
  ctx.strokeStyle = 'rgba(200,220,235,0.9)'; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.arc(x + hw + s * 0.02, top + h * 0.45, s * 0.17, -1.2, 1.2); ctx.stroke();
  const cup = () => { ctx.beginPath(); ctx.moveTo(x - hw, top); ctx.lineTo(x - hw * 0.94, yb - s * 0.06); ctx.quadraticCurveTo(x - hw * 0.92, yb, x - hw * 0.8, yb); ctx.lineTo(x + hw * 0.8, yb); ctx.quadraticCurveTo(x + hw * 0.92, yb, x + hw * 0.94, yb - s * 0.06); ctx.lineTo(x + hw, top); ctx.closePath(); };
  cup(); ctx.fillStyle = 'rgba(235,245,252,0.45)'; ctx.fill();
  ctx.save(); cup(); ctx.clip();
  const dk = st.drinkK == null ? 1 : st.drinkK, inner = yb - s * 0.05, eh = h * 0.32 * fk * dk, mh = h * 0.45 * mk * dk, ly = inner - eh - mh;
  if (eh > 0.5) {
    ctx.fillStyle = lg(ctx, 0, inner - eh - mh, 0, inner, mk > 0 ? [[0, '#f3e5cc'], [0.35, '#d9b48a'], [0.65, '#8a5530'], [1, '#3b1f0e']] : [[0, '#7a4423'], [1, '#2e1608']]);
    ctx.fillRect(x - hw, ly, hw * 2, inner - ly + s * 0.1);
    const nIce = Math.min(3, st.ice || 0);
    for (let i = 0; i < nIce; i++) { const ix = x + (i - 1) * hw * 0.55, iy = ly + s * 0.08 + (i % 2) * s * 0.12; ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = s * 0.01; ctx.beginPath(); ctx.roundRect(ix - s * 0.08, iy - s * 0.08, s * 0.16, s * 0.15, s * 0.03); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = mk > 0 ? '#f6ead6' : '#c4844a'; ell(ctx, x, ly, hw * 0.98, s * 0.05); ctx.fill();
    if (mk > 0.5) { ctx.globalAlpha = (mk - 0.5) * 2; drawHeart(ctx, x, ly + s * 0.005, s * 0.07, '#9a6034'); ctx.globalAlpha = 1; }
    else if (!mk) { ctx.strokeStyle = 'rgba(230,180,120,0.6)'; ctx.lineWidth = s * 0.01; ctx.beginPath(); ctx.ellipse(x, ly, hw * 0.5, s * 0.02, 0, 0, TAU); ctx.stroke(); }
  }
  ctx.restore();
  cup(); ctx.strokeStyle = 'rgba(180,205,225,0.9)'; ctx.lineWidth = s * 0.02; ctx.stroke();
  ell(ctx, x, top, hw, s * 0.045); ctx.strokeStyle = 'rgba(210,230,245,0.95)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.roundRect(x - hw + s * 0.05, top + s * 0.08, s * 0.05, h * 0.7, s * 0.025); ctx.fill();
  // 휘핑크림·시럽·장식
  let ty = ly;
  if (st.whip && dk > 0.6) {
    ty = Math.min(ty, top + s * 0.02);
    ctx.save(); shadowOn(ctx, s * 0.04, s * 0.02);
    [[0, 1], [-0.02, 0.8], [0.02, 0.6], [0, 0.4]].forEach(([dx, k], i) => { ctx.fillStyle = rg(ctx, x - hw * 0.3, ty - s * 0.1 * i, 0, x, ty - s * 0.1 * i, hw * k, [[0, '#ffffff'], [1, '#ece6da']]); ell(ctx, x + dx * s, ty - s * 0.08 * i - s * 0.02, hw * 1.02 * k, s * 0.08); ctx.fill(); });
    ctx.restore(); ty -= s * 0.28;
  }
  if (st.syrup) { ctx.save(); ctx.strokeStyle = '#c2700a'; ctx.lineWidth = s * 0.025; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i <= 8; i++) { const xx = x - hw * 0.7 + i * hw * 1.4 / 8, yy = (st.whip ? ty + s * 0.18 : ty) + (i % 2 ? s * 0.04 : -s * 0.02); if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore(); }
  (st.toppings || []).forEach((p, i) => drawDeco(ctx, p.id, x + p.x * hw * 0.6, (st.whip ? ty + s * 0.12 : ty - s * 0.03) - (i % 2) * s * 0.03, s * 0.09, p.rot, p.v));
  ctx.restore();
}
// 재료 칸 그림 (커피·카레·떡볶이·솜사탕 등)
function whMilk(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u * 0.45, 0, u * 0.45, 0, [[0, '#e2e8f0'], [0.5, '#ffffff'], [1, '#cbd5e1']]); c.beginPath(); c.moveTo(-u * 0.42, -u * 0.35); c.lineTo(0, -u * 0.75); c.lineTo(u * 0.42, -u * 0.35); c.lineTo(u * 0.42, u * 0.85); c.lineTo(-u * 0.42, u * 0.85); c.closePath(); c.fill(); shadowOff(c);
  c.fillStyle = '#3b82f6'; c.fillRect(-u * 0.42, u * 0.05, u * 0.84, u * 0.35); c.fillStyle = '#fff'; c.font = `bold ${Math.round(u * 0.26)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('우유', 0, u * 0.23);
}
function whIceCubes(c, u) { [[-0.3, 0.15], [0.3, 0.2], [0, -0.25]].forEach(([x, y], i) => { c.save(); c.translate(x * u, y * u); c.rotate(i * 0.4 - 0.3); shadowOn(c, u * 0.08, u * 0.04); c.fillStyle = lg(c, -u * 0.3, -u * 0.3, u * 0.3, u * 0.3, [[0, 'rgba(224,242,254,0.95)'], [1, 'rgba(147,197,253,0.85)']]); c.beginPath(); c.roundRect(-u * 0.3, -u * 0.3, u * 0.6, u * 0.6, u * 0.1); c.fill(); shadowOff(c); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = u * 0.04; c.beginPath(); c.moveTo(-u * 0.2, -u * 0.15); c.lineTo(-u * 0.2, u * 0.15); c.stroke(); c.restore(); }); }
function whWhip(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  [[0, 0.45, 0.6], [0, 0.15, 0.48], [0, -0.12, 0.36], [0, -0.36, 0.22]].forEach(([x, y, r]) => { c.fillStyle = rg(c, -u * 0.15, y * u - u * 0.1, 0, 0, y * u, r * u, [[0, '#ffffff'], [1, '#e7e1d4']]); ell(c, x, y * u, r * u, r * u * 0.6); c.fill(); });
  shadowOff(c); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-u * 0.08, -u * 0.45); c.quadraticCurveTo(0, -u * 0.75, u * 0.12, -u * 0.6); c.quadraticCurveTo(u * 0.02, -u * 0.5, u * 0.08, -u * 0.42); c.closePath(); c.fill();
}
function whSyrup(c, u) {
  c.save(); c.rotate(0.2); shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u * 0.35, 0, u * 0.35, 0, [[0, '#9a4a08'], [0.5, '#e08a1a'], [1, '#7a3a06']]); c.beginPath(); c.roundRect(-u * 0.32, -u * 0.35, u * 0.64, u * 1.2, u * 0.12); c.fill(); shadowOff(c);
  c.fillStyle = '#111827'; c.beginPath(); c.roundRect(-u * 0.12, -u * 0.6, u * 0.24, u * 0.28, u * 0.05); c.fill(); c.beginPath(); c.moveTo(u * 0.05, -u * 0.6); c.lineTo(u * 0.3, -u * 0.75); c.lineTo(u * 0.3, -u * 0.68); c.lineTo(u * 0.08, -u * 0.52); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.roundRect(-u * 0.25, 0, u * 0.5, u * 0.35, u * 0.05); c.fill();
  gloss(c, -u * 0.18, -u * 0.15, u * 0.05, u * 0.2, 0.6); c.restore();
}
function whSugar(col) { return (c, u) => { shadowOn(c, u * 0.1, u * 0.05); c.fillStyle = lg(c, -u * 0.6, 0, u * 0.6, 0, [[0, '#e5e7eb'], [0.5, '#ffffff'], [1, '#cbd5e1']]); ell(c, 0, u * 0.15, u * 0.85, u * 0.6); c.fill(); shadowOff(c); c.fillStyle = col; ell(c, 0, u * 0.05, u * 0.65, u * 0.38); c.fill(); c.save(); ell(c, 0, u * 0.05, u * 0.65, u * 0.38); c.clip(); speckle(c, 741, 60, -u * 0.7, -u * 0.4, u * 0.7, u * 0.45, u * 0.02, u * 0.04, ['rgba(255,255,255,0.8)', 'rgba(0,0,0,0.08)']); c.restore(); }; }
function whSauceBowl(col, hi) { return (c, u) => { shadowOn(c, u * 0.1, u * 0.05); c.fillStyle = lg(c, 0, -u * 0.4, 0, u * 0.7, [[0, '#ffffff'], [1, '#d6d3d1']]); ell(c, 0, u * 0.1, u * 0.9, u * 0.66); c.fill(); shadowOff(c); c.fillStyle = rg(c, -u * 0.2, -u * 0.1, 0, 0, u * 0.05, u * 0.75, [[0, hi], [1, col]]); ell(c, 0, u * 0.05, u * 0.72, u * 0.5); c.fill(); gloss(c, -u * 0.3, -u * 0.12, u * 0.18, u * 0.07, 0.7); }; }
Object.assign(TOP_FN, { tteok: tpTteok, eomuk: tpEomuk });
Object.assign(WHOLE_FN, {
  ketchup: whBottle('#d01c24', '#f8fafc'), mustard: whBottle('#f2b705', '#dc2626'), mayo: whBottle('#fffbe6', '#3b82f6'),
  creamWhite: whPipingBag('#ffffff'), creamPink: whPipingBag('#f9a8c8'), creamChoco: whPipingBag('#7a4426'),
  sugarPink: whSugar(SUGAR.sugarPink), sugarBlue: whSugar(SUGAR.sugarBlue), sugarYellow: whSugar(SUGAR.sugarYellow), sugarPurple: whSugar(SUGAR.sugarPurple),
  tteok: whTteok, eomuk: whEomuk, potato: whPotato, onion: whOnion,
  sauceTomato: whSauceBowl('#b5231a', '#f05a3c'), sauceCream: whSauceBowl('#e8d6b0', '#fffcf0'),
  milk: whMilk, ice: whIceCubes, whip: whWhip, syrup: whSyrup
});

// ═══════════════ 새 요리 3 (팝콘·팥빙수·붕어빵·달걀프라이) ═══════════════
// ── 새 재료: 팥·연유·슈크림 ──
function smallBowl(c, u) {
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u * 0.9, 0, u * 0.9, 0, [[0, '#e7e1d6'], [0.45, '#ffffff'], [1, '#d6cfc2']]);
  c.beginPath(); c.ellipse(0, u * 0.1, u * 0.9, u * 0.62, 0, 0, Math.PI); c.closePath(); c.fill(); shadowOff(c);
  c.fillStyle = '#f3eee6'; ell(c, 0, u * 0.1, u * 0.9, u * 0.22); c.fill();
}
function bean(c, x, y, r, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = rg(c, -r * 0.3, -r * 0.3, 0, 0, 0, r * 1.2, [[0, '#a8473d'], [1, '#561313']]); ell(c, 0, 0, r, r * 0.7); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)'; ell(c, -r * 0.3, -r * 0.25, r * 0.25, r * 0.12); c.fill();
  c.restore();
}
function beanHeap(c, u) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.8, [[0, '#8a2f2a'], [1, '#4a1010']]); ell(c, 0, 0, u * 0.75, u * 0.5); c.fill();
  const r = rng(1201);
  for (let i = 0; i < 12; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.55; bean(c, Math.cos(a) * d * u, Math.sin(a) * d * u * 0.62 - u * 0.04, u * 0.14, r() * TAU); }
}
function tpRedBean(c, u) { shadowOn(c, u * 0.1, u * 0.05); beanHeap(c, u * 0.8); shadowOff(c); }
function whRedBean(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.02); beanHeap(c, u * 0.78); c.restore(); }
function custardBlob(c, u) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.25, 0, 0, 0, u * 0.8, [[0, '#fff5bf'], [0.6, '#fcd34d'], [1, '#e2a40c']]);
  c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, w = 1 + 0.08 * Math.sin(a * 5); c.lineTo(Math.cos(a) * u * 0.7 * w, Math.sin(a) * u * 0.62 * w); } c.fill();
  c.strokeStyle = 'rgba(214,150,20,0.45)'; c.lineWidth = u * 0.06; c.beginPath(); c.arc(0, 0, u * 0.32, 0.4, 4.2); c.stroke();
  gloss(c, -u * 0.22, -u * 0.22, u * 0.25, u * 0.12, 0.8, -0.4);
}
function tpCustard(c, u) { shadowOn(c, u * 0.1, u * 0.05); custardBlob(c, u * 0.75); shadowOff(c); }
function whCustard(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.02); c.scale(1, 0.75); custardBlob(c, u * 0.8); c.restore(); }
function whCondensed(c, u) {
  c.save(); c.rotate(-0.3); shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, -u * 0.4, 0, u * 0.4, 0, [[0, '#dbeafe'], [0.5, '#ffffff'], [1, '#bfdbfe']]);
  c.beginPath(); c.moveTo(-u * 0.42, u * 0.85); c.lineTo(u * 0.42, u * 0.85); c.lineTo(u * 0.32, -u * 0.45); c.lineTo(-u * 0.32, -u * 0.45); c.closePath(); c.fill(); shadowOff(c);
  c.fillStyle = '#2563eb'; c.fillRect(-u * 0.42, u * 0.72, u * 0.84, u * 0.13);
  c.beginPath(); c.roundRect(-u * 0.14, -u * 0.72, u * 0.28, u * 0.3, u * 0.06); c.fill();
  c.fillStyle = '#1d4ed8'; c.font = `bold ${Math.round(u * 0.26)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('연유', 0, u * 0.2);
  c.restore();
}
Object.assign(TOP_FN, { redBean: tpRedBean, custard: tpCustard });
Object.assign(WHOLE_FN, { redBean: whRedBean, condensed: whCondensed, custard: whCustard });

// ── 팝콘 ──
// 맛 색 (plain = 그냥 팝콘)
const POP_COL = { plain: ['#fffaf0', '#eadcbc'], butter: ['#fff3b0', '#f0cc55'], syrup: ['#f2bd6e', '#c47a2a'], choco: ['#a76d45', '#6b3a1e'] };
function popcornFn(flavor, v) {
  return (c, u) => {
    const [hi, lo] = POP_COL[flavor] || POP_COL.plain, r = rng(901 + v * 17);
    shadowOn(c, u * 0.12, u * 0.06, 'rgba(90,60,20,0.25)');
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + r() * 0.8, d = u * (0.22 + r() * 0.12), br = u * (0.32 + r() * 0.12), bx = Math.cos(a) * d, by = Math.sin(a) * d;
      c.fillStyle = rg(c, bx - br * 0.3, by - br * 0.3, 0, bx, by, br, [[0, hi], [1, lo]]); ell(c, bx, by, br, br * 0.9); c.fill();
      if (i === 0) shadowOff(c);
    }
    shadowOff(c);
    c.fillStyle = '#e3a33a'; ell(c, u * 0.05, u * 0.12, u * 0.12, u * 0.08, 0.4); c.fill();   // 껍질
    gloss(c, -u * 0.2, -u * 0.25, u * 0.18, u * 0.1, 0.6);
  };
}
const drawPopcorn = (ctx, flavor, v, x, y, r, rot = 0) => stamp(ctx, `pop:${flavor}:${v % 4}`, 40, 2.6, popcornFn(flavor, v % 4), x, y, r, rot);
function kernel(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = rg(ctx, -r * 0.3, -r * 0.3, 0, 0, 0, r, [[0, '#ffe07a'], [1, '#e49a0c']]);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r, -r * 0.2, r * 0.6, r * 0.7); ctx.quadraticCurveTo(0, r * 1.05, -r * 0.6, r * 0.7); ctx.quadraticCurveTo(-r, -r * 0.2, 0, -r); ctx.fill();
  ctx.restore();
}
const popTotal = (st) => 10 + Math.min(3, (st.layers || []).length) * 10;   // 다 튀기면 나오는 팝콘 수
// 냄비 (위에서): 옥수수 알 → 흔들수록 팝콘으로
function drawPopPot(ctx, st, x, y, R, t, o = {}) {
  const ir = drawPotShell(ctx, x, y, R, t, o.fire);
  ctx.save(); ell(ctx, x, y, ir, ir); ctx.clip();
  ctx.fillStyle = 'rgba(250,215,110,0.3)'; ell(ctx, x, y, ir, ir); ctx.fill();   // 기름
  const total = popTotal(st), popped = Math.min(total, st.popN || 0), nk = (st.layers || []).length * 9, left = Math.round(nk * (1 - popped / total));
  const r = rng(931);
  for (let i = 0; i < nk; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * ir * 0.8, rot = r() * TAU; if (i >= left) continue;
    const j = o.fire ? Math.sin(t * 30 + i) * ir * 0.015 : 0;
    kernel(ctx, x + Math.cos(a) * d + j, y + Math.sin(a) * d, ir * 0.06, rot);
  }
  const r2 = rng(947);
  for (let i = 0; i < popped; i++) { const a = r2() * TAU, d = Math.sqrt(r2()) * ir * 0.78; drawPopcorn(ctx, 'plain', i, x + Math.cos(a) * d, y + Math.sin(a) * d, ir * 0.2, r2() * TAU); }
  ctx.restore();
  return ir;
}
// 줄무늬 팝콘 통 (옆에서)
function popGeom(x, y, R) { const w = R * 0.62; return { w, bw: w * 0.72, top: y - R * 0.05, bot: y + R * 0.85, mh: R * 0.55 }; }
function drawPopBucketBody(ctx, x, y, R) {
  const g = popGeom(x, y, R);
  const path = () => { ctx.beginPath(); ctx.moveTo(x - g.w, g.top); ctx.lineTo(x + g.w, g.top); ctx.lineTo(x + g.bw, g.bot); ctx.lineTo(x - g.bw, g.bot); ctx.closePath(); };
  ctx.save(); shadowOn(ctx, R * 0.1, R * 0.05);
  path(); ctx.fillStyle = '#ffffff'; ctx.fill(); shadowOff(ctx);
  path(); ctx.clip();
  for (let i = 0; i < 7; i += 2) {
    const f0 = -1 + i * 2 / 7, f1 = f0 + 2 / 7;
    ctx.beginPath(); ctx.moveTo(x + f0 * g.w, g.top); ctx.lineTo(x + f1 * g.w, g.top); ctx.lineTo(x + f1 * g.bw, g.bot); ctx.lineTo(x + f0 * g.bw, g.bot); ctx.closePath(); ctx.fillStyle = '#e11d48'; ctx.fill();
  }
  ctx.fillStyle = lg(ctx, x - g.w, 0, x + g.w, 0, [[0, 'rgba(0,0,0,0.18)'], [0.3, 'rgba(255,255,255,0.18)'], [1, 'rgba(0,0,0,0.2)']]); ctx.fillRect(x - g.w, g.top, g.w * 2, g.bot - g.top);
  ctx.restore();
  // 가운데 별 딱지
  ctx.save(); ctx.translate(x, (g.top + g.bot) / 2 + R * 0.05); shadowOn(ctx, R * 0.04, R * 0.02);
  ctx.fillStyle = '#fde047'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? R * 0.09 : R * 0.2, a = -Math.PI / 2 + i / 10 * TAU; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); shadowOff(ctx);
  ctx.restore();
}
function drawPopBucketRim(ctx, x, y, R) {
  const g = popGeom(x, y, R);
  ctx.save(); shadowOn(ctx, R * 0.04, R * 0.02);
  ctx.fillStyle = lg(ctx, 0, g.top - R * 0.04, 0, g.top + R * 0.05, [[0, '#fff7c2'], [1, '#f2c21b']]);
  ctx.beginPath(); ctx.roundRect(x - g.w * 1.05, g.top - R * 0.04, g.w * 2.1, R * 0.09, R * 0.045); ctx.fill(); shadowOff(ctx);
  ctx.restore();
}
function drawPopcornBucket(ctx, st, x, y, R, t, opts = {}) {
  const g = popGeom(x, y, R), pal = ['plain', ...(st.coats || [])], k = opts.fill == null ? 1 : opts.fill;
  if (!opts.noPlate) drawPopBucketBody(ctx, x, y, R);
  const r = rng(977), pts = [];
  for (let i = 0; i < 38; i++) { const fx = r() * 2 - 1, h = Math.pow(r(), 0.7); pts.push([x + fx * g.w * 0.92, g.top + R * 0.03 - g.mh * Math.sqrt(1 - fx * fx) * h * k, i, r() * TAU]); }
  pts.sort((a, b) => a[1] - b[1]).forEach(([px, py, i, rot]) => drawPopcorn(ctx, pal[i % pal.length], i, px, py, R * 0.15, rot));
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * g.w * 0.8, g.top - g.mh * Math.sqrt(Math.max(0, 1 - p.x * p.x)) * p.h * k, R * 0.13, p.rot, p.v));
  if (!opts.noPlate) drawPopBucketRim(ctx, x, y, R);
}

// ── 팥빙수 (옆에서 본 유리 그릇 + 눈꽃 얼음 산) ──
function bingsuGeom(x, y, R) { const rx = R * 0.85; return { rx, rimY: y + R * 0.15, mh: R * 0.75 }; }
function drawBingsuBowl(ctx, x, y, R, front) {
  const g = bingsuGeom(x, y, R), rx = g.rx;
  ctx.save();
  if (!front) {
    shadowOn(ctx, R * 0.1, R * 0.05);
    ctx.fillStyle = lg(ctx, 0, g.rimY + rx * 0.5, 0, g.rimY + rx * 0.72, [[0, '#93c5fd'], [1, '#60a5fa']]);
    ctx.beginPath(); ctx.roundRect(x - R * 0.32, g.rimY + rx * 0.55, R * 0.64, R * 0.12, R * 0.05); ctx.fill();   // 받침
    ctx.fillStyle = lg(ctx, x - rx, 0, x + rx, 0, [[0, 'rgba(147,197,253,0.95)'], [0.4, 'rgba(240,249,255,0.97)'], [1, 'rgba(125,180,245,0.95)']]);
    ctx.beginPath(); ctx.ellipse(x, g.rimY, rx, rx * 0.62, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); shadowOff(ctx);
    ctx.fillStyle = 'rgba(214,236,252,0.95)'; ell(ctx, x, g.rimY, rx, rx * 0.18); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = R * 0.03; ctx.beginPath(); ctx.ellipse(x, g.rimY, rx, rx * 0.18, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    gloss(ctx, x - rx * 0.55, g.rimY + rx * 0.28, R * 0.14, R * 0.05, 0.7, 0.5);
  }
  ctx.restore();
}
function drawSnow(ctx, x, rimY, rx, h) {
  if (h < 1) return;
  ctx.save();
  const shape = () => { ctx.beginPath(); ctx.ellipse(x, rimY, rx * 0.97, h, 0, Math.PI, 0); ctx.ellipse(x, rimY, rx * 0.97, rx * 0.17, 0, 0, Math.PI); ctx.closePath(); };
  shape(); ctx.fillStyle = rg(ctx, x - rx * 0.3, rimY - h * 0.7, 0, x, rimY - h * 0.3, rx * 1.1, [[0, '#ffffff'], [0.7, '#f1f6fb'], [1, '#d6e4f0']]); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 1; i < 14; i++) { const a = Math.PI + i / 14 * Math.PI; ell(ctx, x + Math.cos(a) * rx * 0.94, rimY + Math.sin(a) * h * 0.97, rx * 0.075, rx * 0.06); ctx.fill(); }
  shape(); ctx.clip(); speckle(ctx, 1301, 50, x - rx, rimY - h, x + rx, rimY + rx * 0.17, rx * 0.01, rx * 0.025, ['rgba(255,255,255,0.95)', 'rgba(170,200,225,0.45)']);
  ctx.restore();
}
function drawBingsu(ctx, st, x, y, R, t, opts = {}) {
  const g = bingsuGeom(x, y, R), sk = opts.snow == null ? (st.snow == null ? 1 : st.snow) : opts.snow, h = g.mh * easeOut(sk), peak = g.rimY - h;
  if (!opts.noPlate) drawBingsuBowl(ctx, x, y, R, false);
  drawSnow(ctx, x, g.rimY, g.rx, h);
  if (st.bean) { ctx.save(); shadowOn(ctx, R * 0.05, R * 0.03); ctx.translate(x, peak + h * 0.12); beanHeap(ctx, R * (0.32 + st.bean * 0.07)); shadowOff(ctx); ctx.restore(); }
  for (let d = 0; d < (st.drizzle || 0); d++) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; shadowOn(ctx, R * 0.02, R * 0.01, 'rgba(120,100,60,0.3)');
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) { const fx = -0.72 + i / 24 * 1.44, yy = g.rimY - h * Math.sqrt(1 - fx * fx) * (0.62 - d * 0.12) + Math.sin(fx * 9 + d * 2) * h * 0.06; i ? ctx.lineTo(x + fx * g.rx, yy) : ctx.moveTo(x + fx * g.rx, yy); }
    ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = R * 0.045; ctx.stroke(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = R * 0.015; ctx.stroke();
    ctx.restore();
  }
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * g.rx, g.rimY - h * Math.sqrt(Math.max(0, 1 - p.x * p.x)) * p.h, R * 0.15, p.rot, p.v));
  if (!opts.noPlate) drawBingsuBowl(ctx, x, y, R, true);
}
// 빙수기: 받침·기둥 (그릇보다 뒤) / 머리·손잡이 (그릇보다 앞)
function drawShaverBase(ctx, x, y, R) {
  ctx.save(); shadowOn(ctx, R * 0.08, R * 0.04);
  ctx.fillStyle = lg(ctx, 0, y + R * 0.86, 0, y + R * 1.02, [[0, '#7dd3fc'], [1, '#0ea5e9']]); ctx.beginPath(); ctx.roundRect(x - R * 0.98, y + R * 0.86, R * 1.96, R * 0.16, R * 0.08); ctx.fill();
  ctx.fillStyle = lg(ctx, x - R * 0.9, 0, x - R * 0.78, 0, [[0, '#bae6fd'], [1, '#38bdf8']]);
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(x + k * R * 0.86 - R * 0.06, y - R * 0.85, R * 0.12, R * 1.75, R * 0.06); ctx.fill(); });
  shadowOff(ctx); ctx.restore();
}
function drawShaverTop(ctx, x, y, R, ang, t, spinning) {
  ctx.save();
  // 얼음이 나오는 곳
  ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(x - R * 0.18, y - R * 0.74); ctx.lineTo(x + R * 0.18, y - R * 0.74); ctx.lineTo(x + R * 0.1, y - R * 0.6); ctx.lineTo(x - R * 0.1, y - R * 0.6); ctx.closePath(); ctx.fill();
  // 머리 (펭귄 얼굴)
  shadowOn(ctx, R * 0.1, R * 0.05);
  ctx.fillStyle = lg(ctx, 0, y - R * 1.18, 0, y - R * 0.72, [[0, '#7dd3fc'], [1, '#0284c7']]); ctx.beginPath(); ctx.roundRect(x - R * 0.98, y - R * 1.18, R * 1.96, R * 0.46, R * 0.2); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - R * 0.5, y - R * 1.12, R * 1.0, R * 0.34, R * 0.16); ctx.fill();
  const blink = Math.sin(t * 1.3) > 0.97;
  ctx.fillStyle = '#1e293b'; [-1, 1].forEach(k => { ell(ctx, x + k * R * 0.2, y - R * 0.98, R * 0.045, blink ? R * 0.008 : R * 0.05); ctx.fill(); });
  ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.moveTo(x - R * 0.07, y - R * 0.9); ctx.lineTo(x + R * 0.07, y - R * 0.9); ctx.lineTo(x, y - R * 0.82); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(244,114,182,0.45)'; [-1, 1].forEach(k => { ell(ctx, x + k * R * 0.36, y - R * 0.88, R * 0.06, R * 0.035); ctx.fill(); });
  // 손잡이 (옆에서 빙글빙글)
  const ax = x + R * 0.98, ay = y - R * 0.95, ex = ax + Math.cos(ang) * R * 0.3, ey = ay + Math.sin(ang) * R * 0.3;
  ctx.fillStyle = '#475569'; ell(ctx, ax, ay, R * 0.07, R * 0.07); ctx.fill();
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = R * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
  shadowOn(ctx, R * 0.05, R * 0.02); ctx.fillStyle = rg(ctx, ex - R * 0.03, ey - R * 0.03, 0, ex, ey, R * 0.1, [[0, '#fca5a5'], [1, '#dc2626']]); ell(ctx, ex, ey, R * 0.1, R * 0.1); ctx.fill(); shadowOff(ctx);
  if (spinning) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = R * 0.02; ctx.beginPath(); ctx.arc(ax, ay, R * 0.38, ang - 1.2, ang - 0.2); ctx.stroke(); }
  ctx.restore();
}

// ── 붕어빵 ──
function bungeoPath(c, w) {
  c.beginPath(); c.moveTo(-0.5 * w, 0.02 * w);
  c.bezierCurveTo(-0.48 * w, -0.24 * w, -0.08 * w, -0.3 * w, 0.24 * w, -0.09 * w);
  c.lineTo(0.5 * w, -0.25 * w); c.quadraticCurveTo(0.41 * w, 0, 0.5 * w, 0.25 * w);
  c.lineTo(0.24 * w, 0.09 * w);
  c.bezierCurveTo(-0.08 * w, 0.3 * w, -0.48 * w, 0.26 * w, -0.5 * w, 0.02 * w); c.closePath();
}
// k = 익은 정도 (0 = 반죽, 1 = 노릇노릇)
function bungeoFn(k) {
  return (c, u) => {
    const w = u * 2;
    shadowOn(c, u * 0.1, u * 0.05, 'rgba(70,30,5,0.35)');
    bungeoPath(c, w); c.fillStyle = rg(c, -w * 0.1, -w * 0.12, 0, 0, 0, w * 0.55, [[0, mixHex('#fbecc4', '#f4b85e', k)], [1, mixHex('#efd28f', '#b5611c', k)]]); c.fill(); shadowOff(c);
    const a = clamp01((k - 0.25) / 0.5); if (a <= 0) return;
    c.save(); c.globalAlpha = a; bungeoPath(c, w); c.clip();
    c.strokeStyle = 'rgba(120,55,10,0.5)'; c.lineWidth = w * 0.018; c.lineCap = 'round';
    for (let row = -2; row <= 2; row++) for (let col = 0; col < 4; col++) { const sx = -0.14 * w + col * 0.09 * w + (row % 2 ? 0.045 * w : 0), sy = row * 0.06 * w; c.beginPath(); c.arc(sx, sy, w * 0.04, -Math.PI / 2, Math.PI / 2); c.stroke(); }   // 비늘
    c.beginPath(); c.arc(-0.42 * w, 0.01 * w, w * 0.16, -1.0, 1.0); c.stroke();   // 아가미
    [-0.12, 0, 0.12].forEach(q => { c.beginPath(); c.moveTo(0.3 * w, q * w * 0.5); c.lineTo(0.46 * w, q * w * 1.6); c.stroke(); });   // 꼬리 줄
    c.restore();
    c.save(); c.globalAlpha = a;
    c.fillStyle = '#4a2208'; ell(c, -0.38 * w, -0.06 * w, w * 0.028, w * 0.028); c.fill();
    gloss(c, -0.15 * w, -0.13 * w, w * 0.18, w * 0.04, 0.45);
    c.restore();
  };
}
const drawBungeo = (ctx, k, x, y, hw, rot = 0) => { const kk = Math.round(clamp01(k) * 10) / 10; stamp(ctx, `bg:${kk}`, 100, 2.4, bungeoFn(kk), x, y, hw, rot); };
const bungeoAt = (x, y, R, i) => [x, y + (i ? 1 : -1) * R * 0.36];
// 붕어빵 틀 (위에서): 손잡이 + 물고기 모양 홈 두 개
function drawBungeoMold(ctx, x, y, R, hot) {
  ctx.save();
  if (hot) { ctx.fillStyle = rg(ctx, x, y, R * 0.6, x, y, R * 1.35, [[0, 'rgba(255,120,40,0.4)'], [1, 'rgba(255,120,40,0)']]); ell(ctx, x, y, R * 1.35, R * 1.1); ctx.fill(); }
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, 0, y - R * 0.08, 0, y + R * 0.08, [[0, '#4b4f57'], [1, '#1f2227']]); ctx.beginPath(); ctx.roundRect(x - R * 1.6, y - R * 0.08, R * 0.6, R * 0.16, R * 0.08); ctx.fill();
  ctx.fillStyle = lg(ctx, x - R, y - R, x + R, y + R, [[0, '#6b7280'], [0.5, '#374151'], [1, '#1f2937']]); ctx.beginPath(); ctx.roundRect(x - R * 1.02, y - R * 0.8, R * 2.04, R * 1.6, R * 0.26); ctx.fill(); shadowOff(ctx);
  [0, 1].forEach(i => { const [fx, fy] = bungeoAt(x, y, R, i); ctx.save(); ctx.translate(fx, fy); bungeoPath(ctx, R * 1.62); ctx.fillStyle = '#15171b'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = R * 0.02; ctx.stroke(); ctx.restore(); });
  ctx.restore();
}
function drawBungeoLid(ctx, x, y, R, k) {
  ctx.save(); ctx.globalAlpha *= clamp01(k * 1.5); ctx.translate(0, -(1 - k) * R * 0.9);
  shadowOn(ctx, R * 0.14, R * 0.07, 'rgba(30,20,10,0.45)');
  ctx.fillStyle = lg(ctx, 0, y - R * 0.08, 0, y + R * 0.08, [[0, '#585d66'], [1, '#2a2d33']]); ctx.beginPath(); ctx.roundRect(x - R * 1.6, y - R * 0.08, R * 0.6, R * 0.16, R * 0.08); ctx.fill();
  ctx.fillStyle = lg(ctx, x - R, y - R, x + R, y + R, [[0, '#7b818c'], [0.5, '#474d58'], [1, '#2b3039']]); ctx.beginPath(); ctx.roundRect(x - R * 1.02, y - R * 0.8, R * 2.04, R * 1.6, R * 0.26); ctx.fill(); shadowOff(ctx);
  [0, 1].forEach(i => { const [fx, fy] = bungeoAt(x, y, R, i); ctx.save(); ctx.translate(fx, fy); bungeoPath(ctx, R * 1.5); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = R * 0.035; ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ell(ctx, -R * 0.57, -R * 0.09, R * 0.05, R * 0.05); ctx.fill(); ctx.restore(); });
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = R * 0.03; ctx.beginPath(); ctx.roundRect(x - R * 0.94, y - R * 0.72, R * 1.88, R * 1.44, R * 0.2); ctx.stroke();
  ctx.restore();
}
function drawBungeoPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.25, R * 0.85);
  drawBungeo(ctx, 1, x - R * 0.06, y - R * 0.2, R * 0.72, -0.12);
  drawBungeo(ctx, 1, x + R * 0.08, y + R * 0.24, R * 0.72, 0.1);
}

// ── 달걀프라이 ──
function eggWhitePath(ctx, x, y, r, seed) {
  const rr = rng(seed), pts = []; for (let i = 0; i < 9; i++) pts.push(0.84 + rr() * 0.28);
  ctx.beginPath();
  for (let i = 0; i <= 54; i++) { const a = i / 54 * TAU, f = i / 54 * 9, j = Math.floor(f) % 9, q = f - Math.floor(f), w = pts[j] + (pts[(j + 1) % 9] - pts[j]) * (0.5 - Math.cos(q * Math.PI) / 2); ctx.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * w * 0.92); }
  ctx.closePath();
}
// k = 익은 정도 (0 = 투명한 날달걀), spread = 퍼진 정도, yolks = 노른자 수
function drawFriedEgg(ctx, x, y, r, k, yolks = 1, spread = 1) {
  const rr = r * (0.35 + 0.65 * easeOut(spread));
  ctx.save();
  if (k > 0.5) { eggWhitePath(ctx, x, y, rr * 1.05, 977); ctx.fillStyle = `rgba(214,150,60,${Math.min(0.85, (k - 0.5) * 1.6)})`; ctx.fill(); }   // 바삭한 가장자리
  eggWhitePath(ctx, x, y, rr, 977);
  ctx.fillStyle = rg(ctx, x - rr * 0.3, y - rr * 0.3, 0, x, y, rr, [[0, `rgba(255,255,255,${0.45 + k * 0.55})`], [1, `rgba(${Math.round(250 - k * 6)},${Math.round(248 - k * 10)},${Math.round(236 - k * 18)},${0.4 + k * 0.6})`]]);
  ctx.fill();
  const ys = yolks === 2 ? [[-0.22, -0.06], [0.24, 0.08]] : [[0.02, -0.03]], yr = r * (yolks === 2 ? 0.25 : 0.32) * (0.7 + 0.3 * easeOut(spread));
  ys.forEach(([dx, dy]) => {
    const yx = x + dx * rr, yy = y + dy * rr;
    shadowOn(ctx, yr * 0.3, yr * 0.12, 'rgba(180,90,0,0.35)');
    ctx.fillStyle = rg(ctx, yx - yr * 0.3, yy - yr * 0.35, 0, yx, yy, yr, [[0, '#ffd34d'], [0.6, '#fba90f'], [1, '#e57f00']]); ell(ctx, yx, yy, yr, yr * 0.95); ctx.fill(); shadowOff(ctx);
    gloss(ctx, yx - yr * 0.35, yy - yr * 0.35, yr * 0.35, yr * 0.2, 0.85, -0.5);
  });
  ctx.restore();
}
function eggShell(ctx, r) { ctx.fillStyle = rg(ctx, -r * 0.3, -r * 0.4, 0, 0, 0, r * 1.1, [[0, '#fffaf0'], [0.7, '#f3e3c8'], [1, '#d9bf96']]); ell(ctx, 0, 0, r * 0.78, r); ctx.fill(); }
const CRACK = [[0.02, -0.9], [-0.08, -0.62], [0.07, -0.38], [-0.07, -0.12], [0.08, 0.12], [-0.06, 0.38], [0.07, 0.62], [-0.02, 0.9]];
function drawWholeEgg(ctx, x, y, r, crack, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  shadowOn(ctx, r * 0.2, r * 0.1); eggShell(ctx, r); shadowOff(ctx);
  gloss(ctx, -r * 0.3, -r * 0.45, r * 0.25, r * 0.15, 0.8, -0.4);
  if (crack > 0) {
    const n = Math.min(CRACK.length, 2 + crack * 2), from = Math.floor((CRACK.length - n) / 2);
    ctx.strokeStyle = '#8a6a3c'; ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); for (let i = from; i < from + n; i++) { const [cx, cy] = CRACK[i]; if (i === from) ctx.moveTo(cx * r, cy * r); else ctx.lineTo(cx * r, cy * r); } ctx.stroke();
  }
  ctx.restore();
}
// 톡 깨진 껍데기 반쪽 두 개가 양옆으로 벌어진다
function drawEggHalves(ctx, x, y, r, k) {
  [-1, 1].forEach(sd => {
    ctx.save(); ctx.globalAlpha *= 1 - k; ctx.translate(x + sd * k * r * 1.1, y - k * r * 0.5); ctx.rotate(sd * k * 0.9);
    ctx.beginPath(); ctx.rect(sd < 0 ? -r : 0, -r * 1.1, r, r * 2.2); ctx.clip();
    eggShell(ctx, r); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ell(ctx, 0, 0, r * 0.6, r * 0.82); ctx.fill();
    ctx.restore();
  });
}
function drawFriedEggPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.05);
  drawFriedEgg(ctx, x, y, R * 0.62, 1, st.yolks || 1);
  (st.toppings || []).forEach(p => drawDeco(ctx, p.id, x + p.x * R * 0.85, y + p.y * R * 0.85, R * 0.17, p.rot, p.v));
  drawStrokes(ctx, st.strokes, x, y, R);
}

// ═══════════════ 손님 ═══════════════
function drawRabbit(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  ctx.fillStyle = '#ffffff'; ell(ctx, S * 0.33, -S * 0.12, S * 0.09, S * 0.08); ctx.fill();
  sitBody(ctx, S, t, happy, { body: '#ffffff', dark: '#e8e2da', belly: '#fffaf5', paw: '#fde4e8', line: '#d6cec5' });
  const hy = -S * 0.78, wig = Math.sin(t * 1.7) * 0.06;
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.1, hy - S * 0.17); ctx.rotate(k * 0.16 + (k > 0 ? wig : 0));
    ctx.fillStyle = lg(ctx, -S * 0.07, 0, S * 0.07, 0, [[0, '#ffffff'], [1, '#ebe5dd']]); ell(ctx, 0, -S * 0.2, S * 0.075, S * 0.23); ctx.fill();
    ctx.strokeStyle = '#d6cec5'; ctx.lineWidth = Math.max(1, S * 0.008); ctx.stroke();
    ctx.fillStyle = '#f8bfcb'; ell(ctx, 0, -S * 0.19, S * 0.038, S * 0.17); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.08, S * 0.03, 0, hy, S * 0.3, [[0, '#ffffff'], [1, '#ece6de']]);
  ell(ctx, 0, hy, S * 0.27, S * 0.24); ctx.fill(); ctx.strokeStyle = '#d6cec5'; ctx.lineWidth = Math.max(1.5, S * 0.01); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.015, t, 0.1);
  ctx.fillStyle = '#f28ba1'; ctx.beginPath(); ctx.moveTo(-S * 0.03, hy + S * 0.05); ctx.lineTo(S * 0.03, hy + S * 0.05); ctx.lineTo(0, hy + S * 0.08); ctx.closePath(); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.11, '#a26b6b', mouth);
  if (mouth < 0.05) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#d6cec5'; ctx.lineWidth = Math.max(1, S * 0.005); ctx.beginPath(); ctx.roundRect(-S * 0.022, hy + S * 0.125, S * 0.044, S * 0.035, S * 0.008); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(120,100,90,0.45)'; ctx.lineWidth = Math.max(1, S * 0.005);
  [-1, 1].forEach(k => [-0.01, 0.02].forEach(q => { ctx.beginPath(); ctx.moveTo(k * S * 0.08, hy + S * (0.08 + q)); ctx.lineTo(k * S * 0.27, hy + S * (0.06 + q * 2)); ctx.stroke(); }));
  ctx.fillStyle = 'rgba(244,114,182,0.35)'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.17, hy + S * 0.07, S * 0.045, S * 0.028); ctx.fill(); });
  ctx.restore();
}
function drawBear(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#b98352', dark: '#8a5730', belly: '#e9cba0', paw: '#e9cba0', line: '#74461f', arm: '#a8733f' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.fillStyle = '#a06a3a'; ell(ctx, k * S * 0.21, hy - S * 0.19, S * 0.09, S * 0.09); ctx.fill();
    ctx.fillStyle = '#e3b98a'; ell(ctx, k * S * 0.21, hy - S * 0.185, S * 0.05, S * 0.05); ctx.fill();
  });
  ctx.fillStyle = rg(ctx, -S * 0.08, hy - S * 0.1, S * 0.03, 0, hy, S * 0.33, [[0, '#cf9a69'], [1, '#97603a']]);
  ell(ctx, 0, hy, S * 0.3, S * 0.265); ctx.fill(); ctx.strokeStyle = '#74461f'; ctx.lineWidth = Math.max(1.5, S * 0.01); ctx.stroke();
  ctx.fillStyle = '#efd6b3'; ell(ctx, 0, hy + S * 0.1, S * 0.13, S * 0.095); ctx.fill();
  friendlyEyes(ctx, S, hy - S * 0.02, t, 0.11);
  ctx.fillStyle = '#2b1a10'; ell(ctx, 0, hy + S * 0.06, S * 0.045, S * 0.032); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ell(ctx, -S * 0.012, hy + S * 0.05, S * 0.012, S * 0.008); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.13, '#2b1a10', mouth);
  ctx.fillStyle = 'rgba(244,114,182,0.3)'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.2, hy + S * 0.08, S * 0.045, S * 0.028); ctx.fill(); });
  ctx.restore();
}
const lw = (S, k = 0.01) => Math.max(1.5, S * k);
const blush = (ctx, S, hy, dx = 0.18, a = 0.32) => { ctx.fillStyle = `rgba(244,114,182,${a})`; [-1, 1].forEach(k => { ell(ctx, k * S * dx, hy + S * 0.075, S * 0.045, S * 0.028); ctx.fill(); }); };
// 강아지: 늘어진 갈색 귀 + 흰 주둥이 + 흔드는 꼬리
function drawDog(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const wag = Math.sin(t * (happy ? 14 : 5)) * 0.35;
  ctx.save(); ctx.translate(S * 0.26, -S * 0.14); ctx.rotate(-0.9 + wag);
  ctx.fillStyle = '#c98b4c'; ell(ctx, 0, -S * 0.13, S * 0.045, S * 0.14); ctx.fill(); ctx.restore();
  sitBody(ctx, S, t, happy, { body: '#e6b47c', dark: '#c98b4c', belly: '#fff6e8', paw: '#fff6e8', line: '#b07a40' });
  const hy = -S * 0.78;
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#f2c792'], [1, '#d99c5b']]);
  ell(ctx, 0, hy, S * 0.27, S * 0.25); ctx.fill(); ctx.strokeStyle = '#b07a40'; ctx.lineWidth = lw(S); ctx.stroke();
  // 한쪽 눈 얼룩
  ctx.fillStyle = 'rgba(140,85,40,0.55)'; ell(ctx, S * 0.1, hy - S * 0.04, S * 0.08, S * 0.07, 0.3); ctx.fill();
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.22, hy - S * 0.13); ctx.rotate(k * (0.25 + Math.sin(t * 2 + k) * 0.05));
    ctx.fillStyle = lg(ctx, 0, 0, 0, S * 0.3, [[0, '#8a5328'], [1, '#6b3d1a']]); ell(ctx, 0, S * 0.13, S * 0.085, S * 0.17); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = '#fff6e8'; ell(ctx, 0, hy + S * 0.1, S * 0.13, S * 0.095); ctx.fill();
  friendlyEyes(ctx, S, hy - S * 0.02, t, 0.1);
  ctx.fillStyle = '#2b1a10'; ell(ctx, 0, hy + S * 0.055, S * 0.05, S * 0.035); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ell(ctx, -S * 0.015, hy + S * 0.045, S * 0.014, S * 0.009); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.125, '#2b1a10', mouth);
  if (happy && mouth < 0.05) { ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.roundRect(-S * 0.022, hy + S * 0.13, S * 0.044, S * 0.05, S * 0.02); ctx.fill(); }
  blush(ctx, S, hy, 0.19, 0.28);
  ctx.restore();
}
// 원숭이: 동그란 귀 + 하트 모양 얼굴 + 말린 꼬리
function drawMonkey(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const sw = Math.sin(t * 2) * S * 0.03;
  ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = S * 0.045; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(S * 0.25, -S * 0.1); ctx.bezierCurveTo(S * 0.6, -S * 0.1, S * 0.62, -S * 0.5, S * 0.45 + sw, -S * 0.52); ctx.arc(S * 0.45 + sw, -S * 0.46, S * 0.06, -Math.PI / 2, Math.PI * 0.9, true); ctx.stroke();
  sitBody(ctx, S, t, happy, { body: '#94603a', dark: '#6e4224', belly: '#f0d2ad', paw: '#e8c39b', line: '#5a3418' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.fillStyle = '#7a4a26'; ell(ctx, k * S * 0.29, hy, S * 0.1, S * 0.1); ctx.fill();
    ctx.fillStyle = '#f0c9a0'; ell(ctx, k * S * 0.29, hy, S * 0.058, S * 0.058); ctx.fill();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#a8724a'], [1, '#6e4224']]);
  ell(ctx, 0, hy, S * 0.27, S * 0.26); ctx.fill(); ctx.strokeStyle = '#5a3418'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#f3d3b0';
  [-1, 1].forEach(k => { ell(ctx, k * S * 0.085, hy - S * 0.03, S * 0.1, S * 0.1); ctx.fill(); });
  ell(ctx, 0, hy + S * 0.09, S * 0.17, S * 0.12); ctx.fill();
  friendlyEyes(ctx, S, hy - S * 0.03, t, 0.085);
  ctx.fillStyle = '#5a3418'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.018, hy + S * 0.055, S * 0.011, S * 0.008); ctx.fill(); });
  smileMouth(ctx, S, hy + S * 0.12, '#5a3418', mouth);
  blush(ctx, S, hy, 0.16, 0.3);
  ctx.restore();
}
// 생쥐: 커다란 둥근 분홍 귀 + 가는 꼬리 + 수염
function drawMouse(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  ctx.strokeStyle = '#f2a6b4'; ctx.lineWidth = S * 0.02; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(S * 0.25, -S * 0.08); ctx.bezierCurveTo(S * 0.55, -S * 0.02, S * 0.62, -S * 0.3, S * 0.5 + Math.sin(t * 2.4) * S * 0.04, -S * 0.42); ctx.stroke();
  sitBody(ctx, S, t, happy, { body: '#c9ced6', dark: '#9aa1ac', belly: '#f4f5f7', paw: '#f8c6d0', line: '#858c97' });
  const hy = -S * 0.76;
  [-1, 1].forEach(k => {
    ctx.fillStyle = '#b3b9c3'; ell(ctx, k * S * 0.23, hy - S * 0.18, S * 0.16, S * 0.15); ctx.fill();
    ctx.strokeStyle = '#858c97'; ctx.lineWidth = lw(S, 0.008); ctx.stroke();
    ctx.fillStyle = rg(ctx, k * S * 0.23, hy - S * 0.18, 0, k * S * 0.23, hy - S * 0.18, S * 0.11, [[0, '#fbd0d9'], [1, '#f2a6b4']]); ell(ctx, k * S * 0.23, hy - S * 0.175, S * 0.105, S * 0.1); ctx.fill();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.3, [[0, '#dde1e7'], [1, '#a3aab5']]);
  ell(ctx, 0, hy, S * 0.25, S * 0.23); ctx.fill(); ctx.strokeStyle = '#858c97'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#f4f5f7'; ell(ctx, 0, hy + S * 0.1, S * 0.11, S * 0.08); ctx.fill();
  friendlyEyes(ctx, S, hy - S * 0.01, t, 0.09);
  ctx.fillStyle = '#f47c96'; ell(ctx, 0, hy + S * 0.06, S * 0.03, S * 0.024); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.115, '#6b5560', mouth);
  ctx.strokeStyle = 'rgba(90,90,100,0.5)'; ctx.lineWidth = Math.max(1, S * 0.005);
  [-1, 1].forEach(k => [-0.015, 0.015].forEach(q => { ctx.beginPath(); ctx.moveTo(k * S * 0.08, hy + S * (0.08 + q)); ctx.lineTo(k * S * 0.28, hy + S * (0.06 + q * 2.5)); ctx.stroke(); }));
  blush(ctx, S, hy, 0.16, 0.38);
  ctx.restore();
}
// 다람쥐: 등 뒤로 크게 말린 복슬 꼬리 + 뾰족 귀 + 크림색 배
function drawSquirrel(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const sw = Math.sin(t * 1.8) * 0.05;
  // 꼬리: 등 뒤로 S자로 올라가는 복슬복슬한 털 뭉치 (원을 겹쳐 그림)
  ctx.save(); ctx.translate(S * 0.2, -S * 0.12); ctx.rotate(sw);
  const tailPt = (k) => { const a = k * 3.6; return [S * (0.22 + Math.sin(a) * 0.16 + k * 0.08), -S * (k * 0.78 + Math.sin(k * 3) * 0.04), S * (0.1 + k * 0.1)]; };
  [['#9a4f18', 1.12], ['#cf7a34', 1], ['#e9a05a', 0.62]].forEach(([col, m], li) => {
    ctx.fillStyle = col;
    for (let i = 0; i <= 18; i++) { const [x, y, r] = tailPt(i / 18); ell(ctx, x - (li === 2 ? r * 0.25 : 0), y - (li === 2 ? r * 0.2 : 0), r * m, r * m); ctx.fill(); }
  });
  ctx.strokeStyle = 'rgba(255,230,190,0.55)'; ctx.lineWidth = S * 0.012; ctx.lineCap = 'round';
  for (let i = 2; i <= 17; i += 3) { const [x, y, r] = tailPt(i / 18); ctx.beginPath(); ctx.moveTo(x - r * 0.4, y); ctx.quadraticCurveTo(x, y - r * 0.5, x + r * 0.3, y - r * 0.2); ctx.stroke(); }
  ctx.restore();
  sitBody(ctx, S, t, happy, { body: '#d98a46', dark: '#a9601f', belly: '#fbe7c8', paw: '#f6d7aa', line: '#8f4f1a' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.fillStyle = '#c4732e'; ctx.beginPath(); ctx.moveTo(k * S * 0.08, hy - S * 0.18); ctx.lineTo(k * S * 0.2, hy - S * 0.36); ctx.lineTo(k * S * 0.25, hy - S * 0.12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a3e12'; ctx.beginPath(); ctx.moveTo(k * S * 0.18, hy - S * 0.33); ctx.lineTo(k * S * 0.2, hy - S * 0.41); ctx.lineTo(k * S * 0.23, hy - S * 0.31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f6c2a4'; ctx.beginPath(); ctx.moveTo(k * S * 0.12, hy - S * 0.18); ctx.lineTo(k * S * 0.195, hy - S * 0.3); ctx.lineTo(k * S * 0.22, hy - S * 0.15); ctx.closePath(); ctx.fill();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.3, [[0, '#eba465'], [1, '#b8692a']]);
  ell(ctx, 0, hy, S * 0.25, S * 0.23); ctx.fill(); ctx.strokeStyle = '#8f4f1a'; ctx.lineWidth = lw(S); ctx.stroke();
  // 볼주머니
  ctx.fillStyle = '#fbe7c8'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.08, hy + S * 0.1, S * 0.09, S * 0.075); ctx.fill(); });
  friendlyEyes(ctx, S, hy - S * 0.02, t, 0.095);
  ctx.fillStyle = '#4a2410'; ell(ctx, 0, hy + S * 0.055, S * 0.026, S * 0.02); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.11, '#4a2410', mouth);
  if (mouth < 0.05) { ctx.fillStyle = '#fff'; ctx.fillRect(-S * 0.015, hy + S * 0.12, S * 0.03, S * 0.025); }
  blush(ctx, S, hy, 0.17, 0.3);
  ctx.restore();
}
// 돼지: 분홍 몸 + 접힌 세모 귀 + 커다란 코 + 꼬불 꼬리
function drawPig(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  ctx.strokeStyle = '#f39aae'; ctx.lineWidth = S * 0.025; ctx.lineCap = 'round';
  ctx.beginPath(); const tx = S * 0.36, ty = -S * 0.2; ctx.moveTo(S * 0.3, -S * 0.15);
  for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU * 1.5 + t * 2; ctx.lineTo(tx + i * S * 0.004 + Math.cos(a) * S * 0.04, ty + Math.sin(a) * S * 0.04); }
  ctx.stroke();
  sitBody(ctx, S, t, happy, { body: '#ffc7d2', dark: '#f39aae', belly: '#ffe1e7', paw: '#e88aa0', line: '#d97c92' });
  const hy = -S * 0.78;
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.33, [[0, '#ffd8e0'], [1, '#f5a3b5']]);
  ell(ctx, 0, hy, S * 0.29, S * 0.26); ctx.fill(); ctx.strokeStyle = '#d97c92'; ctx.lineWidth = lw(S); ctx.stroke();
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.17, hy - S * 0.2); ctx.rotate(k * 0.35);
    ctx.fillStyle = '#f5a3b5'; ctx.beginPath(); ctx.moveTo(-S * 0.08, S * 0.04); ctx.lineTo(k * S * 0.03, -S * 0.12); ctx.lineTo(S * 0.08, S * 0.04); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#d97c92'; ctx.lineWidth = lw(S, 0.008); ctx.stroke();
    ctx.restore();
  });
  friendlyEyes(ctx, S, hy - S * 0.05, t, 0.11);
  ctx.fillStyle = rg(ctx, -S * 0.02, hy + S * 0.04, 0, 0, hy + S * 0.06, S * 0.11, [[0, '#ffc2cf'], [1, '#ef8fa6']]);
  ell(ctx, 0, hy + S * 0.06, S * 0.1, S * 0.07); ctx.fill(); ctx.strokeStyle = '#d97c92'; ctx.lineWidth = lw(S, 0.008); ctx.stroke();
  ctx.fillStyle = '#b5546d'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.035, hy + S * 0.06, S * 0.018, S * 0.026); ctx.fill(); });
  smileMouth(ctx, S, hy + S * 0.16, '#a04460', mouth);
  blush(ctx, S, hy, 0.19, 0.4);
  ctx.restore();
}
// 병아리: 노란 솜털 + 작은 주황 부리 + 머리 위 깃털 한 가닥
function drawChick(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#ffe066', dark: '#f5c518', belly: '#fff3b0', paw: '#f59e0b', line: '#d9a406', arm: '#fcd34d' });
  const hy = -S * 0.78;
  ctx.strokeStyle = '#f5c518'; ctx.lineWidth = S * 0.025; ctx.lineCap = 'round';
  [-0.4, 0, 0.4].forEach(a => { ctx.beginPath(); ctx.moveTo(0, hy - S * 0.22); ctx.quadraticCurveTo(a * S * 0.15, hy - S * 0.35, a * S * 0.25 + S * 0.02, hy - S * 0.33); ctx.stroke(); });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.3, [[0, '#fff1a0'], [1, '#f7c92a']]);
  ell(ctx, 0, hy, S * 0.26, S * 0.24); ctx.fill(); ctx.strokeStyle = '#d9a406'; ctx.lineWidth = lw(S); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.03, t, 0.1);
  // 부리 (먹을 때 위아래로 벌어진다)
  const op = mouth > 0.05 ? mouth * S * 0.05 : 0, by = hy + S * 0.06;
  ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#c2700a'; ctx.lineWidth = Math.max(1, S * 0.006);
  ctx.beginPath(); ctx.moveTo(-S * 0.055, by); ctx.lineTo(S * 0.055, by); ctx.lineTo(0, by - S * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (op) { ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(-S * 0.045, by); ctx.lineTo(S * 0.045, by); ctx.lineTo(0, by + op); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(-S * 0.045, by + op); ctx.lineTo(S * 0.045, by + op); ctx.lineTo(0, by + op + S * 0.04); ctx.closePath(); ctx.fill(); ctx.stroke();
  blush(ctx, S, hy, 0.16, 0.35);
  ctx.restore();
}
// 여우: 뾰족한 주황 귀(끝은 검정) + 흰 볼 + 끝이 하얀 복슬 꼬리
function drawFox(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const wag = Math.sin(t * (happy ? 9 : 3)) * 0.2;
  ctx.save(); ctx.translate(S * 0.24, -S * 0.12); ctx.rotate(-0.7 + wag);
  ctx.fillStyle = lg(ctx, 0, 0, 0, -S * 0.42, [[0, '#e8762c'], [0.7, '#f59e4a'], [1, '#ffffff']]);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(S * 0.16, -S * 0.1, S * 0.14, -S * 0.36, 0, -S * 0.44); ctx.bezierCurveTo(-S * 0.14, -S * 0.36, -S * 0.12, -S * 0.1, 0, 0); ctx.fill();
  ctx.restore();
  sitBody(ctx, S, t, happy, { body: '#f59e4a', dark: '#d9661e', belly: '#fff7ed', paw: '#3b2414', line: '#b5541a' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.17, hy - S * 0.16); ctx.rotate(k * (0.3 + Math.sin(t * 2 + k) * 0.04));
    ctx.fillStyle = '#e8762c'; ctx.beginPath(); ctx.moveTo(-S * 0.085, S * 0.06); ctx.lineTo(0, -S * 0.2); ctx.lineTo(S * 0.085, S * 0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3b2414'; ctx.beginPath(); ctx.moveTo(-S * 0.035, -S * 0.11); ctx.lineTo(0, -S * 0.2); ctx.lineTo(S * 0.035, -S * 0.11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe4cc'; ctx.beginPath(); ctx.moveTo(-S * 0.045, S * 0.04); ctx.lineTo(0, -S * 0.1); ctx.lineTo(S * 0.045, S * 0.04); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#ffb26b'], [1, '#e8762c']]);
  ctx.beginPath(); ctx.moveTo(-S * 0.28, hy - S * 0.04); ctx.quadraticCurveTo(-S * 0.26, hy - S * 0.24, 0, hy - S * 0.24); ctx.quadraticCurveTo(S * 0.26, hy - S * 0.24, S * 0.28, hy - S * 0.04);
  ctx.quadraticCurveTo(S * 0.2, hy + S * 0.2, 0, hy + S * 0.21); ctx.quadraticCurveTo(-S * 0.2, hy + S * 0.2, -S * 0.28, hy - S * 0.04); ctx.fill();
  ctx.strokeStyle = '#b5541a'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#fff7ed';
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(k * S * 0.27, hy - S * 0.02); ctx.quadraticCurveTo(k * S * 0.12, hy + S * 0.02, 0, hy + S * 0.04); ctx.quadraticCurveTo(k * S * 0.02, hy + S * 0.2, k * S * 0.12, hy + S * 0.15); ctx.closePath(); ctx.fill(); });
  friendlyEyes(ctx, S, hy - S * 0.05, t, 0.1);
  ctx.fillStyle = '#2b1a10'; ell(ctx, 0, hy + S * 0.06, S * 0.04, S * 0.03); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.12, '#7c3a12', mouth);
  blush(ctx, S, hy, 0.17, 0.3);
  ctx.restore();
}
// 펭귄: 검은 몸 + 흰 배 + 주황 부리·발 + 짧은 날개
function drawPenguin(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const flap = happy ? Math.sin(t * 12) * 0.35 : Math.sin(t * 1.5) * 0.08;
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.32, -S * 0.42); ctx.rotate(k * (0.35 + flap));
    ctx.fillStyle = lg(ctx, 0, 0, 0, S * 0.3, [[0, '#334155'], [1, '#0f172a']]); ell(ctx, 0, S * 0.13, S * 0.07, S * 0.17); ctx.fill(); ctx.restore();
  });
  sitBody(ctx, S, t, happy, { body: '#334155', dark: '#111827', belly: '#ffffff', paw: '#f59e0b', line: '#0b1220', arm: '#1f2937' });
  const hy = -S * 0.78;
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#475569'], [1, '#111827']]);
  ell(ctx, 0, hy, S * 0.27, S * 0.25); ctx.fill(); ctx.strokeStyle = '#0b1220'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  [-1, 1].forEach(k => { ell(ctx, k * S * 0.1, hy + S * 0.02, S * 0.12, S * 0.15, k * -0.2); ctx.fill(); });
  ell(ctx, 0, hy + S * 0.12, S * 0.16, S * 0.09); ctx.fill();
  friendlyEyes(ctx, S, hy - S * 0.01, t, 0.1);
  const op = mouth > 0.05 ? mouth * S * 0.045 : 0, by = hy + S * 0.08;
  ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#c2700a'; ctx.lineWidth = Math.max(1, S * 0.006);
  ctx.beginPath(); ctx.moveTo(-S * 0.06, by); ctx.lineTo(S * 0.06, by); ctx.lineTo(0, by - S * 0.045); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (op) { ctx.fillStyle = '#7f1d1d'; ctx.beginPath(); ctx.moveTo(-S * 0.05, by); ctx.lineTo(S * 0.05, by); ctx.lineTo(0, by + op); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(-S * 0.05, by + op); ctx.lineTo(S * 0.05, by + op); ctx.lineTo(0, by + op + S * 0.035); ctx.closePath(); ctx.fill(); ctx.stroke();
  blush(ctx, S, hy, 0.17, 0.4);
  ctx.restore();
}
// 코끼리: 큰 부채 귀 + 아래로 늘어진 코 (먹을 때 코를 들어 입을 보인다)
function drawElephant(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#b7c0cc', dark: '#8a95a5', belly: '#cfd6df', paw: '#e5e9ef', line: '#6b7686' });
  const hy = -S * 0.78, flap = Math.sin(t * (happy ? 8 : 2)) * 0.08;
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.22, hy); ctx.rotate(k * flap);
    ctx.fillStyle = lg(ctx, 0, -S * 0.2, 0, S * 0.2, [[0, '#a3adbb'], [1, '#7d889a']]); ell(ctx, k * S * 0.13, 0, S * 0.2, S * 0.23); ctx.fill();
    ctx.strokeStyle = '#6b7686'; ctx.lineWidth = lw(S); ctx.stroke();
    ctx.fillStyle = '#f2c4cf'; ell(ctx, k * S * 0.14, S * 0.01, S * 0.12, S * 0.15); ctx.fill();
    ctx.restore();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#d3d9e1'], [1, '#9aa4b2']]);
  ell(ctx, 0, hy, S * 0.25, S * 0.24); ctx.fill(); ctx.strokeStyle = '#6b7686'; ctx.lineWidth = lw(S); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.05, t, 0.11);
  blush(ctx, S, hy - S * 0.03, 0.17, 0.35);
  if (mouth > 0.05) smileMouth(ctx, S, hy + S * 0.15, '#4b5563', mouth);
  // 코: 먹을 때는 옆으로 들어 올린다
  const lift = clamp01(mouth * 2.5), sway = Math.sin(t * 1.8) * 0.12;
  ctx.strokeStyle = '#a3adbb'; ctx.lineCap = 'round'; ctx.lineWidth = S * 0.1;
  ctx.beginPath(); ctx.moveTo(0, hy + S * 0.04);
  const ex = S * (0.04 + sway * 0.3 + lift * 0.22), ey = hy + S * (0.3 - lift * 0.3);
  ctx.quadraticCurveTo(S * (0.02 + lift * 0.18), hy + S * (0.2 - lift * 0.05), ex, ey); ctx.stroke();
  ctx.strokeStyle = '#6b7686'; ctx.lineWidth = S * 0.012; ctx.beginPath();
  for (let i = 1; i <= 3; i++) { const q = i / 4, px = S * (0.02 + lift * 0.18) * 2 * q * (1 - q) + ex * q * q, py = (hy + S * 0.04) * (1 - q) * (1 - q) + (hy + S * (0.2 - lift * 0.05)) * 2 * q * (1 - q) + ey * q * q; ctx.moveTo(px - S * 0.035, py); ctx.lineTo(px + S * 0.035, py); }
  ctx.stroke();
  ctx.restore();
}
// 코알라: 큰 털 귀 + 크고 까만 코
function drawKoala(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#a8a29e', dark: '#78716c', belly: '#f5f5f4', paw: '#57534e', line: '#57534e' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.fillStyle = '#9c958f'; ell(ctx, k * S * 0.25, hy - S * 0.13, S * 0.14, S * 0.13); ctx.fill();
    ctx.strokeStyle = '#57534e'; ctx.lineWidth = lw(S); ctx.stroke();
    ctx.fillStyle = '#f5f5f4'; ell(ctx, k * S * 0.25, hy - S * 0.12, S * 0.085, S * 0.08); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = S * 0.01;
    for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + k * (0.6 + i * 0.4); ctx.beginPath(); ctx.moveTo(k * S * 0.25 + Math.cos(a) * S * 0.12, hy - S * 0.13 + Math.sin(a) * S * 0.12); ctx.lineTo(k * S * 0.25 + Math.cos(a) * S * 0.16, hy - S * 0.13 + Math.sin(a) * S * 0.16); ctx.stroke(); }
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.32, [[0, '#c4bfba'], [1, '#8f8883']]);
  ell(ctx, 0, hy, S * 0.27, S * 0.24); ctx.fill(); ctx.strokeStyle = '#57534e'; ctx.lineWidth = lw(S); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.05, t, 0.13);
  ctx.fillStyle = lg(ctx, 0, hy - S * 0.03, 0, hy + S * 0.12, [[0, '#44403c'], [1, '#1c1917']]);
  ctx.beginPath(); ctx.roundRect(-S * 0.065, hy - S * 0.03, S * 0.13, S * 0.14, S * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ell(ctx, -S * 0.02, hy, S * 0.018, S * 0.03); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.16, '#44403c', mouth);
  blush(ctx, S, hy, 0.19, 0.3);
  ctx.restore();
}
// 하마: 넓적한 주둥이 + 콧구멍 + 작은 귀
function drawHippo(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#b9a5c9', dark: '#8f78a3', belly: '#e4d6ee', paw: '#7d6690', line: '#6f5a82' });
  const hy = -S * 0.78;
  [-1, 1].forEach(k => {
    ctx.save(); ctx.translate(k * S * 0.17, hy - S * 0.2); ctx.rotate(k * (0.4 + Math.sin(t * 3 + k) * 0.1));
    ctx.fillStyle = '#9c86b0'; ell(ctx, 0, 0, S * 0.05, S * 0.065); ctx.fill(); ctx.fillStyle = '#f2b8c6'; ell(ctx, 0, S * 0.01, S * 0.025, S * 0.035); ctx.fill(); ctx.restore();
  });
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.12, S * 0.03, 0, hy - S * 0.05, S * 0.3, [[0, '#d2c3de'], [1, '#a18bb4']]);
  ell(ctx, 0, hy - S * 0.05, S * 0.23, S * 0.19); ctx.fill(); ctx.strokeStyle = '#6f5a82'; ctx.lineWidth = lw(S); ctx.stroke();
  // 주둥이
  ctx.fillStyle = rg(ctx, -S * 0.05, hy + S * 0.05, S * 0.02, 0, hy + S * 0.1, S * 0.3, [[0, '#dccde7'], [1, '#ad97bf']]);
  ell(ctx, 0, hy + S * 0.1, S * 0.27, S * 0.15); ctx.fill(); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.1, t, 0.1);
  ctx.fillStyle = '#6f5a82'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.08, hy + S * 0.05, S * 0.025, S * 0.018, k * 0.4); ctx.fill(); });
  smileMouth(ctx, S, hy + S * 0.16, '#5b4570', mouth);
  if (mouth < 0.05) { ctx.fillStyle = '#ffffff'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(k * S * 0.1 - S * 0.015, hy + S * 0.15, S * 0.03, S * 0.035, S * 0.008); ctx.fill(); }); }
  blush(ctx, S, hy + S * 0.04, 0.2, 0.35);
  ctx.restore();
}
// 아기상어: 카운터 위에 둥실 떠 있다 (옆모습)
function drawSharkGuest(ctx, S, t, happy) {
  const sp = FISH_BY_ID.shark; if (!sp) return;
  ctx.save(); ctx.translate(-S * 0.05, -S * 0.62 + Math.sin(t * 1.6) * S * 0.04);
  drawFish(ctx, sp, S * 1.1, { phase: t * (happy ? 7 : 4), growth: 1, happy: true, detail: true, gloss: true, lit: 0.6 });
  ctx.restore();
}
const drawYunaGuest = (ctx, S, t, happy, mouth) => drawKid(ctx, S, t, happy, mouth, 'yuna');
export const GUEST_FN = { shark: drawSharkGuest, yuna: drawYunaGuest, rabbit: drawRabbit, bear: drawBear, panda: drawPanda, lion: drawLion, cat: drawCat, dog: drawDog, monkey: drawMonkey, mouse: drawMouse, squirrel: drawSquirrel, pig: drawPig, chick: drawChick, fox: drawFox, penguin: drawPenguin, elephant: drawElephant, koala: drawKoala, hippo: drawHippo };

// ═══════════════ 배경 ═══════════════
function layout(W, H) {
  const land = W >= H * 1.1;
  if (land) {
    const R = Math.min(W * 0.15, H * 0.25);
    return { land, split: W * 0.33, gx: W * 0.165, gy: H * 0.66, S: Math.min(W * 0.16, H * 0.36), counterY: H * 0.6, serveX: W * 0.165, serveY: H * 0.7,
      cx: W * 0.6, cy: H * 0.4, R, ovenX: W * 0.89, ovenY: H * 0.3, ovenS: Math.min(W * 0.08, H * 0.15),
      trayX0: W * 0.35, trayX1: W * 0.985, trayY: H * 0.86, tileMax: H * 0.19 };
  }
  const R = Math.min(W * 0.27, H * 0.15);
  return { land, split: H * 0.36, gx: W * 0.3, gy: H * 0.33, S: Math.min(W * 0.25, H * 0.19), counterY: H * 0.29, serveX: W * 0.3, serveY: H * 0.32,
    cx: W * 0.5, cy: H * 0.6, R, ovenX: W * 0.8, ovenY: H * 0.18, ovenS: Math.min(W * 0.12, H * 0.08),
    trayX0: W * 0.02, trayX1: W * 0.98, trayY: H * 0.885, tileMax: Math.min(W * 0.16, H * 0.12) };
}
let bgCache = null;
function drawBackground(ctx, W, H, L) {
  const key = `${W}x${H}`;
  if (!bgCache || bgCache.key !== key) {
    const cv = document.createElement('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const gW = L.land ? L.split : W, gH = L.land ? H : L.split;
    // 식당 벽 + 타일
    c.fillStyle = lg(c, 0, 0, 0, gH, [[0, '#fff6e8'], [1, '#f7e4c8']]); c.fillRect(0, 0, gW, gH);
    c.strokeStyle = 'rgba(200,170,130,0.25)'; c.lineWidth = 1;
    const tH = 22, tW = 44;
    for (let y = 0, row = 0; y < L.counterY; y += tH, row++) { c.beginPath(); c.moveTo(0, y); c.lineTo(gW, y); c.stroke(); for (let x = (row % 2) * tW / 2; x < gW; x += tW) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + tH); c.stroke(); } }
    // 창문
    const wx = L.land ? gW * 0.18 : gW * 0.55, wy = L.land ? H * 0.06 : gH * 0.08, ww = L.land ? gW * 0.64 : gW * 0.28, wh = L.land ? H * 0.2 : gH * 0.36;
    c.fillStyle = lg(c, 0, wy, 0, wy + wh, [[0, '#bfe3ff'], [1, '#e6f6ff']]); c.fillRect(wx, wy, ww, wh);
    c.fillStyle = 'rgba(255,255,255,0.85)'; [[0.3, 0.35], [0.7, 0.6]].forEach(([a, b]) => { ell(c, wx + ww * a, wy + wh * b, ww * 0.12, wh * 0.08); c.fill(); ell(c, wx + ww * a + ww * 0.07, wy + wh * b - wh * 0.04, ww * 0.08, wh * 0.08); c.fill(); });
    c.strokeStyle = '#c99a62'; c.lineWidth = 6; c.strokeRect(wx, wy, ww, wh); c.lineWidth = 3; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.stroke();
    // 카운터 (손님 앞)
    const cy0 = L.counterY;
    c.fillStyle = lg(c, 0, cy0, 0, cy0 + 14, [[0, '#a0643a'], [1, '#7b4524']]); c.fillRect(0, cy0, gW, 14);
    c.fillStyle = lg(c, 0, cy0 + 14, 0, gH, [[0, '#c8874f'], [1, '#93582f']]); c.fillRect(0, cy0 + 14, gW, gH - cy0 - 14);
    const r = rng(3); c.lineWidth = 1.2;
    for (let i = 0; i < 30; i++) { const y = cy0 + 18 + r() * (gH - cy0 - 18); c.strokeStyle = `rgba(90,50,20,${0.1 + r() * 0.15})`; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(gW * 0.3, y + (r() - 0.5) * 8, gW * 0.6, y + (r() - 0.5) * 8, gW, y); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(0, cy0 + 1, gW, 3);
    // 주방 탁자 (위에서 본 나무판)
    const tx = L.land ? L.split : 0, ty = L.land ? 0 : L.split;
    c.fillStyle = lg(c, tx, ty, W, H, [[0, '#e8c896'], [0.5, '#dcb47c'], [1, '#c99a5e']]); c.fillRect(tx, ty, W - tx, H - ty);
    const plankH = 64;
    for (let y = ty; y < H; y += plankH) {
      c.strokeStyle = 'rgba(120,75,30,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, y); c.lineTo(W, y); c.stroke();
      for (let i = 0; i < 6; i++) { const yy = y + 6 + r() * (plankH - 12); c.strokeStyle = `rgba(140,90,40,${0.08 + r() * 0.12})`; c.lineWidth = 1; c.beginPath(); c.moveTo(tx, yy); c.bezierCurveTo(tx + (W - tx) * 0.3, yy + (r() - 0.5) * 10, tx + (W - tx) * 0.7, yy + (r() - 0.5) * 10, W, yy + (r() - 0.5) * 6); c.stroke(); }
    }
    // 경계 그림자
    if (L.land) { c.fillStyle = lg(c, tx, 0, tx + 18, 0, [[0, 'rgba(60,30,10,0.3)'], [1, 'rgba(60,30,10,0)']]); c.fillRect(tx, 0, 18, H); }
    else { c.fillStyle = lg(c, 0, ty, 0, ty + 18, [[0, 'rgba(60,30,10,0.3)'], [1, 'rgba(60,30,10,0)']]); c.fillRect(0, ty, W, 18); }
    bgCache = { key, cv };
  }
  ctx.drawImage(bgCache.cv, 0, 0, W, H);
}
// 재료 칸 위치
function trayTiles(L, ids) {
  const n = ids.length; if (!n) return [];
  const span = L.trayX1 - L.trayX0, s = Math.min(L.tileMax, span / n * 0.9), gap = (span - s * n) / (n + 1);
  return ids.map((id, i) => ({ id, x: L.trayX0 + gap + s / 2 + i * (s + gap), y: L.trayY - s * 0.05, s }));
}
function drawTile(ctx, tile, fav, t, pressed, selected) {
  const { x, y, s } = tile;
  ctx.save();
  const bob = pressed ? 0.94 : selected ? 1.06 : 1;
  ctx.translate(x, y); ctx.scale(bob, bob);
  shadowOn(ctx, s * 0.1, s * 0.05, 'rgba(70,40,10,0.3)');
  ctx.fillStyle = selected ? '#fff3c4' : '#fffdf8'; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.22); ctx.fill(); shadowOff(ctx);
  if (selected) { ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = s * 0.06; ctx.stroke(); }
  else if (fav) { ctx.strokeStyle = '#f472b6'; ctx.lineWidth = s * 0.04; ctx.stroke(); }
  drawIcon(ctx, tile.id, 0, -s * 0.08, s * 0.3);
  ctx.fillStyle = '#6b4a2b'; ctx.font = `${Math.round(s * 0.17)}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(INGREDIENTS[tile.id].name, 0, s * 0.36);
  if (fav) { ctx.font = `${Math.round(s * 0.22)}px sans-serif`; ctx.fillText('💗', s * 0.38, -s * 0.38 + Math.sin(t * 4) * s * 0.03); }
  ctx.restore();
}
function drawHeart(ctx, x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.3, x - s * 0.4, y - s * 0.9, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.4, y - s * 0.9, x + s * 0.9, y - s * 0.3, x, y + s * 0.3); ctx.fill();
}

// 피자 토핑 3개 자리 (놓은 곳 근처, 누르기만 했으면 아무 곳)
function scatterToppings(id, ux, uy, dropped) {
  if (!dropped || Math.hypot(ux, uy) > 0.8) { const a = Math.random() * TAU, d = 0.15 + Math.sqrt(Math.random()) * 0.55; ux = Math.cos(a) * d; uy = Math.sin(a) * d; }
  return [0, 1, 2].map(k => {
    let px = ux + (k ? (Math.random() - 0.5) * 0.7 : 0), py = uy + (k ? (Math.random() - 0.5) * 0.7 : 0);
    const d = Math.hypot(px, py); if (d > 0.72) { px *= 0.72 / d; py *= 0.72 / d; }
    return { id, x: px, y: py, rot: Math.random() * TAU, v: Math.floor(Math.random() * 3) };
  });
}

// 케이크·팬케이크 윗면 장식 자리 (놓은 곳 근처, 누르기만 했으면 아무 곳)
function decoSpot(id, ux, uy, dropped) {
  if (!dropped || Math.hypot(ux, uy) > 1.1) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 0.9; ux = Math.cos(a) * d; uy = Math.sin(a) * d; }
  const dd = Math.hypot(ux, uy); if (dd > 0.95) { ux *= 0.95 / dd; uy *= 0.95 / dd; }
  return { id, x: ux, y: uy, rot: (Math.random() - 0.5) * 1.2, v: Math.floor(Math.random() * 3) };
}

// ═══════════════ 새 요리 4 (군고구마·고구마떡갈비·오이김치·돈가스·탱글 젤리·푸딩) + 새 손님(개구리·거북이·기린) ═══════════════
const shadeA = (h, k, a = 1) => rgbStr(shade(hexRgb(h), k), a);
const mixA = (a, b, k, al = 1) => { const A = hexRgb(a), B = hexRgb(b); return rgbStr(A.map((v, i) => v + (B[i] - v) * k), al); };
// ── 새 과일 (손님이 좋아하는 것: 모든 메뉴에 나오므로 키위처럼 조각 그림 PIECE_FN 과 통 그림 WHOLE_FN 을 둘 다 둔다) ──
function grapeBall(c, x, y, r) {
  c.fillStyle = rg(c, x - r * 0.35, y - r * 0.4, 0, x, y, r, [[0, '#f2ffc4'], [0.45, '#b5e05a'], [1, '#6a9e1f']]);
  ell(c, x, y, r, r * 1.05); c.fill();
  gloss(c, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.16, 0.8, -0.5);
}
function pcGrape(c, u) { shadowOn(c, u * 0.1, u * 0.05); grapeBall(c, 0, 0, u * 0.7); shadowOff(c); c.fillStyle = '#6b4a1f'; ell(c, 0, -u * 0.7, u * 0.07, u * 0.05); c.fill(); }
function whGrape(c, u) {
  c.strokeStyle = '#7a5a2a'; c.lineWidth = u * 0.07; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -u * 0.55); c.quadraticCurveTo(u * 0.05, -u * 0.8, u * 0.2, -u * 0.9); c.stroke();
  c.save(); c.translate(u * 0.25, -u * 0.72); c.rotate(-0.3); leafShape(c, u * 0.5, u * 0.15); c.restore();
  shadowOn(c, u * 0.1, u * 0.05);
  [[-0.38, -0.4], [0, -0.42], [0.38, -0.38], [-0.2, -0.05], [0.2, -0.05], [-0.42, -0.08], [0.42, -0.05], [0, 0.28], [-0.22, 0.32], [0.22, 0.3], [0, 0.6]]
    .forEach(([x, y]) => grapeBall(c, x * u, y * u, u * 0.24));
  shadowOff(c);
}
function wmWedge(c, u) {
  c.fillStyle = '#2f7d32'; c.beginPath(); c.moveTo(-u * 0.82, -u * 0.2); c.quadraticCurveTo(0, u * 0.95, u * 0.82, -u * 0.2); c.closePath(); c.fill();
  c.fillStyle = '#f4f7d9'; c.beginPath(); c.moveTo(-u * 0.74, -u * 0.22); c.quadraticCurveTo(0, u * 0.8, u * 0.74, -u * 0.22); c.closePath(); c.fill();
  c.fillStyle = rg(c, 0, -u * 0.3, 0, 0, -u * 0.2, u * 0.9, [[0, '#ff7a85'], [0.7, '#f0414f'], [1, '#d62839']]);
  c.beginPath(); c.moveTo(-u * 0.68, -u * 0.24); c.quadraticCurveTo(0, u * 0.68, u * 0.68, -u * 0.24); c.lineTo(0, -u * 0.62); c.closePath(); c.fill();
  c.fillStyle = '#1f1410'; [[-0.3, -0.05], [0, 0.12], [0.3, -0.05], [-0.12, -0.3], [0.14, -0.28]].forEach(([x, y]) => { ell(c, x * u, y * u, u * 0.04, u * 0.065, x * 1.5); c.fill(); });
  gloss(c, -u * 0.2, -u * 0.25, u * 0.2, u * 0.08, 0.45);
}
function pcWatermelon(c, u) { shadowOn(c, u * 0.1, u * 0.05); wmWedge(c, u * 0.95); shadowOff(c); }
function whWatermelon(c, u) {
  c.save(); c.translate(-u * 0.12, -u * 0.05);
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.3, 0, 0, 0, u * 0.8, [[0, '#4caf50'], [1, '#1b5e20']]); ell(c, 0, 0, u * 0.72, u * 0.72); c.fill(); shadowOff(c);
  c.save(); ell(c, 0, 0, u * 0.72, u * 0.72); c.clip(); c.strokeStyle = '#174d1a'; c.lineWidth = u * 0.08;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * u * 0.22, -u * 0.8); for (let y = -0.8; y <= 0.8; y += 0.1) c.lineTo(i * u * 0.22 + Math.sin(y * 9 + i) * u * 0.04, y * u); c.stroke(); }
  c.restore(); gloss(c, -u * 0.3, -u * 0.32, u * 0.22, u * 0.12, 0.5, -0.5);
  c.restore();
  c.save(); c.translate(u * 0.42, u * 0.42); c.rotate(0.3); shadowOn(c, u * 0.08, u * 0.04); wmWedge(c, u * 0.55); shadowOff(c); c.restore();
}
function peachShape(c, r) {
  c.beginPath(); c.moveTo(0, -r * 0.82);
  c.bezierCurveTo(r * 0.75, -r * 1.0, r * 1.05, -r * 0.1, r * 0.75, r * 0.55); c.bezierCurveTo(r * 0.45, r * 0.98, -r * 0.45, r * 0.98, -r * 0.75, r * 0.55);
  c.bezierCurveTo(-r * 1.05, -r * 0.1, -r * 0.75, -r * 1.0, 0, -r * 0.82); c.closePath();
}
function pcPeach(c, u) {
  // 복숭아 한 조각 (반달 모양): 분홍 껍질 + 노란 과육
  shadowOn(c, u * 0.1, u * 0.05);
  c.fillStyle = lg(c, 0, -u * 0.5, 0, u * 0.5, [[0, '#ff9a8b'], [1, '#f06a6a']]); c.beginPath(); c.arc(0, u * 0.35, u * 0.85, Math.PI * 1.08, Math.PI * 1.92); c.quadraticCurveTo(0, -u * 0.05, -u * 0.8, u * 0.07); c.fill(); shadowOff(c);
  c.fillStyle = rg(c, 0, -u * 0.2, 0, 0, -u * 0.1, u * 0.8, [[0, '#ffe6a8'], [0.7, '#ffc66b'], [1, '#f7a64a']]);
  c.beginPath(); c.arc(0, u * 0.35, u * 0.74, Math.PI * 1.1, Math.PI * 1.9); c.quadraticCurveTo(0, -u * 0.02, -u * 0.7, u * 0.06); c.fill();
  gloss(c, -u * 0.15, -u * 0.25, u * 0.22, u * 0.07, 0.55);
}
function whPeach(c, u) {
  c.save(); c.translate(-u * 0.05, -u * 0.05);
  shadowOn(c, u * 0.12, u * 0.06);
  c.fillStyle = rg(c, -u * 0.3, -u * 0.35, 0, u * 0.05, 0, u * 0.85, [[0, '#fff0c8'], [0.45, '#ffb38a'], [0.8, '#f2707a'], [1, '#d94f5c']]); peachShape(c, u * 0.75); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(200,70,80,0.45)'; c.lineWidth = u * 0.035; c.beginPath(); c.moveTo(0, -u * 0.6); c.quadraticCurveTo(u * 0.18, 0, u * 0.05, u * 0.62); c.stroke();
  gloss(c, -u * 0.3, -u * 0.3, u * 0.2, u * 0.12, 0.55, -0.5);
  c.save(); c.translate(u * 0.02, -u * 0.62); c.rotate(-0.4); leafShape(c, u * 0.45, u * 0.13); c.restore();
  c.restore();
}
Object.assign(PIECE_FN, { grape: pcGrape, watermelon: pcWatermelon, peach: pcPeach });
Object.assign(LAYER_TH, { grape: 0.06, watermelon: 0.055, peach: 0.055 });
Object.assign(JUICE_COL, { grape: '#a6d34e', watermelon: '#ff4d5e', peach: '#ffb08a' });
Object.assign(KB_COL, { grape: ['#b5e05a', '#6a9e1f'], watermelon: ['#f0414f', '#b51f2e'], peach: ['#ffc66b', '#f2707a'] });

// ── 새 재료: 고구마·오이·고춧가루·깨·돈가스 소스·양배추·젤리 ──
function sweetPotatoPath(c, L) {
  const h = L * 0.24;
  c.beginPath(); c.moveTo(-L * 0.5, 0);
  c.bezierCurveTo(-L * 0.4, -h * 1.1, L * 0.2, -h * 1.3, L * 0.5, -h * 0.1);
  c.bezierCurveTo(L * 0.52, h * 0.5, L * 0.1, h * 1.2, -L * 0.25, h * 0.9);
  c.bezierCurveTo(-L * 0.42, h * 0.75, -L * 0.52, h * 0.3, -L * 0.5, 0); c.closePath();
}
// 고구마 한 개 (옆모습, 길이 L): 보라 껍질 + 잔뿌리
function sweetPotato(c, L, seed = 1) {
  c.save(); shadowOn(c, L * 0.05, L * 0.025);
  c.fillStyle = lg(c, 0, -L * 0.3, 0, L * 0.3, [[0, '#c0517f'], [0.5, '#8c2c5c'], [1, '#55163a']]); sweetPotatoPath(c, L); c.fill(); shadowOff(c);
  c.save(); sweetPotatoPath(c, L); c.clip(); speckle(c, 900 + seed, 40, -L * 0.5, -L * 0.3, L * 0.5, L * 0.3, L * 0.006, L * 0.014, ['rgba(60,10,30,0.4)', 'rgba(255,190,220,0.25)']); c.restore();
  c.strokeStyle = 'rgba(80,20,45,0.6)'; c.lineWidth = L * 0.012; c.lineCap = 'round';
  [[-0.5, 0, -0.62, 0.05], [0.5, -0.03, 0.6, -0.08], [0.1, 0.25, 0.14, 0.33]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a * L, b * L); c.lineTo(d * L, e * L); c.stroke(); });
  gloss(c, -L * 0.05, -L * 0.17, L * 0.22, L * 0.04, 0.45, -0.05);
  c.restore();
}
function whSweetPotato(c, u) { c.save(); c.rotate(-0.35); sweetPotato(c, u * 1.75); c.restore(); }
function tpSweetPotato(c, u, v = 0) {
  // 노란 고구마 깍둑 (속살)
  c.rotate(v * 0.7); c.fillStyle = '#c27b2c'; c.beginPath(); c.roundRect(-u * 0.5, -u * 0.38, u, u * 0.84, u * 0.2); c.fill();
  c.fillStyle = lg(c, 0, -u * 0.45, 0, u * 0.4, [[0, '#ffe29a'], [1, '#f6b444']]); c.beginPath(); c.roundRect(-u * 0.5, -u * 0.45, u, u * 0.78, u * 0.2); c.fill();
  c.fillStyle = '#8c2c5c'; c.fillRect(-u * 0.5, -u * 0.45, u * 0.12, u * 0.78);
  gloss(c, -u * 0.1, -u * 0.25, u * 0.25, u * 0.08, 0.5);
}
function cucumberPath(c, L) { c.beginPath(); c.roundRect(-L * 0.5, -L * 0.1, L, L * 0.2, L * 0.1); }
function cucumber(c, L) {
  c.save(); shadowOn(c, L * 0.05, L * 0.025);
  c.fillStyle = lg(c, 0, -L * 0.1, 0, L * 0.1, [[0, '#6ab04c'], [0.45, '#2e7d32'], [1, '#1b4d1c']]); cucumberPath(c, L); c.fill(); shadowOff(c);
  c.save(); cucumberPath(c, L); c.clip();
  c.strokeStyle = 'rgba(190,230,150,0.35)'; c.lineWidth = L * 0.012; [-0.05, 0.02].forEach(y => { c.beginPath(); c.moveTo(-L * 0.45, y * L); c.lineTo(L * 0.45, y * L); c.stroke(); });
  c.fillStyle = 'rgba(230,250,200,0.8)'; const r = rng(77); for (let i = 0; i < 18; i++) { ell(c, (r() - 0.5) * L * 0.9, (r() - 0.5) * L * 0.16, L * 0.008, L * 0.008); c.fill(); }
  c.restore();
  c.fillStyle = '#e8d28a'; ell(c, L * 0.5, 0, L * 0.02, L * 0.035); c.fill();
  gloss(c, -L * 0.1, -L * 0.055, L * 0.3, L * 0.015, 0.5);
  c.restore();
}
function whCucumber(c, u) { c.save(); c.rotate(-0.55); cucumber(c, u * 1.8); c.restore(); }
// 오이 동글 조각 (위에서 본 단면): 초록 껍질 + 연두 속 + 씨, red = 양념 묻은 정도
function cukeSlice(c, r, red = 0) {
  c.fillStyle = '#2e7d32'; ell(c, 0, 0, r, r * 0.92); c.fill();
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, r * 0.88, [[0, '#e9f7cf'], [0.6, '#c9e89a'], [1, '#8fc95a']]); ell(c, 0, 0, r * 0.86, r * 0.78); c.fill();
  c.fillStyle = 'rgba(250,255,235,0.9)'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(c, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.27, r * 0.07, r * 0.12, a); c.fill(); }
  if (red > 0) {
    c.fillStyle = rg(c, 0, 0, 0, 0, 0, r * 0.88, [[0, `rgba(255,120,80,${0.55 * red})`], [1, `rgba(235,60,35,${0.85 * red})`]]); ell(c, 0, 0, r * 0.86, r * 0.78); c.fill();
    c.fillStyle = `rgba(225,45,25,${0.55 * red})`; ell(c, 0, 0, r * 1.03, r * 0.95); c.lineWidth = r * 0.12; c.strokeStyle = c.fillStyle; c.stroke();
    const q = rng(Math.round(r * 13)); for (let i = 0; i < 12; i++) { c.fillStyle = i % 3 ? `rgba(170,20,10,${0.8 * red})` : `rgba(255,200,150,${0.8 * red})`; ell(c, (q() - 0.5) * r * 1.4, (q() - 0.5) * r * 1.2, r * 0.06, r * 0.045, q() * 3); c.fill(); }
  }
  gloss(c, -r * 0.3, -r * 0.35, r * 0.35, r * 0.12, 0.45);
}
function tpCucumber(c, u) { cukeSlice(c, u * 0.75); }
function chiliHeap(c, u) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.2, 0, 0, 0, u * 0.8, [[0, '#ff5a3a'], [0.7, '#d62a14'], [1, '#9e1a0a']]); ell(c, 0, 0, u * 0.75, u * 0.48); c.fill();
  c.save(); ell(c, 0, 0, u * 0.75, u * 0.48); c.clip(); speckle(c, 1301, 70, -u * 0.8, -u * 0.5, u * 0.8, u * 0.5, u * 0.012, u * 0.03, ['rgba(255,190,120,0.6)', 'rgba(100,10,0,0.5)']); c.restore();
}
function whGochugaru(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.02); chiliHeap(c, u * 0.78); c.restore(); }
function tpGochugaru(c, u) { c.fillStyle = 'rgba(200,40,20,0.85)'; const r = rng(1311); for (let i = 0; i < 26; i++) { ell(c, (r() - 0.5) * u * 1.6, (r() - 0.5) * u * 1.6, u * 0.06, u * 0.05); c.fill(); } }
function sesameSeeds(c, u, n = 14, seed = 1401) { const r = rng(seed); for (let i = 0; i < n; i++) { c.fillStyle = i % 4 ? '#f8f0d8' : '#3a2a1a'; ell(c, (r() - 0.5) * u * 1.4, (r() - 0.5) * u * 1.4, u * 0.08, u * 0.045, r() * 3); c.fill(); } }
function tpSesame(c, u, v = 0) { sesameSeeds(c, u, 12, 1401 + v); }
function whSesame(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.02); c.fillStyle = '#e8d9b0'; ell(c, 0, 0, u * 0.7, u * 0.44); c.fill(); c.save(); ell(c, 0, 0, u * 0.7, u * 0.44); c.clip(); sesameSeeds(c, u * 0.95, 40, 1411); c.restore(); c.restore(); }
function cabbageHeap(c, u, seed = 1501) {
  const r = rng(seed); c.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * u * 0.6, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.7, an = r() * Math.PI, l = u * (0.18 + r() * 0.2);
    c.strokeStyle = ['#e9f5c9', '#d4ec9e', '#f6fbe6', '#bfe08a'][i % 4]; c.lineWidth = u * 0.045;
    c.beginPath(); c.moveTo(x - Math.cos(an) * l / 2, y - Math.sin(an) * l / 2); c.quadraticCurveTo(x, y - u * 0.04, x + Math.cos(an) * l / 2, y + Math.sin(an) * l / 2); c.stroke();
  }
}
function tpCabbage(c, u, v = 0) { cabbageHeap(c, u * 0.9, 1501 + v); }
function whCabbage(c, u) {
  shadowOn(c, u * 0.1, u * 0.05); c.fillStyle = rg(c, -u * 0.25, -u * 0.25, 0, 0, 0, u * 0.85, [[0, '#f3fbe0'], [0.6, '#c9e79a'], [1, '#8cc05a']]); ell(c, 0, 0, u * 0.8, u * 0.75); c.fill(); shadowOff(c);
  c.strokeStyle = 'rgba(120,170,70,0.6)'; c.lineWidth = u * 0.04; [[-0.3, 1.2], [0.25, 1.9], [0, 0.6]].forEach(([x, a]) => { c.beginPath(); c.arc(x * u, 0, u * 0.55, a, a + 1.6); c.stroke(); });
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = u * 0.03; c.beginPath(); c.moveTo(0, u * 0.6); c.quadraticCurveTo(-u * 0.05, 0, u * 0.1, -u * 0.6); c.stroke();
}
const JELLY_COL = { jlStrawberry: '#ff4f74', jlOrange: '#ffa21f', jlGrape: '#9b4de0', jlSoda: '#38bdf8' };
function whJelly(id) {
  return (c, u) => {
    smallBowl(c, u);
    const col = JELLY_COL[id];
    c.fillStyle = hexA(col, 0.85); c.beginPath(); c.roundRect(-u * 0.42, -u * 0.55, u * 0.84, u * 0.62, u * 0.16); c.fill();
    c.fillStyle = shadeA(col, 0.35, 0.9); c.beginPath(); c.roundRect(-u * 0.42, -u * 0.55, u * 0.84, u * 0.16, u * 0.08); c.fill();
    gloss(c, -u * 0.18, -u * 0.35, u * 0.12, u * 0.18, 0.75);
  };
}
Object.assign(TOP_FN, { sweetPotato: tpSweetPotato, cucumber: tpCucumber, gochugaru: tpGochugaru, sesame: tpSesame, cabbage: tpCabbage });
Object.assign(WHOLE_FN, { grape: whGrape, watermelon: whWatermelon, peach: whPeach, sweetPotato: whSweetPotato, cucumber: whCucumber, gochugaru: whGochugaru, sesame: whSesame, cabbage: whCabbage,
  katsuSauce: whBottle('#6b3214', '#fbbf24'), jlStrawberry: whJelly('jlStrawberry'), jlOrange: whJelly('jlOrange'), jlGrape: whJelly('jlGrape'), jlSoda: whJelly('jlSoda') });
SAUCE.katsuSauce = ['#3b1606', '#7a3a14', 0.07];
SAUCE_IDS.push('katsuSauce');

// ── 군고구마 ──
const GOGUMA_POS = [[-0.66, 0.24, -0.35], [0, -0.26, 0.12], [0.66, 0.22, 0.3]];
const GOGUMA_L = 0.7;   // 고구마 길이 (R 배)
const gogumaAt = (x, y, R, i, k = 1) => { const [a, b, r] = GOGUMA_POS[i]; return [x + a * R * k, y + b * R * k, r]; };
function foilWrap(ctx, L, k, roast, seed) {
  const h = L * 0.3;
  ctx.save(); ctx.globalAlpha *= k;
  ctx.fillStyle = lg(ctx, 0, -h, 0, h, [[0, mixHex('#f5f7fa', '#b9a99a', roast)], [0.4, mixHex('#c9ced6', '#8f8274', roast)], [0.7, mixHex('#eef1f5', '#a89a8c', roast)], [1, mixHex('#9aa1ab', '#6e6258', roast)]]);
  ctx.beginPath(); ctx.roundRect(-L * 0.56, -h, L * 1.12, h * 2, h * 0.9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = L * 0.012; const r = rng(seed);
  for (let i = 0; i < 8; i++) { const x = (r() - 0.5) * L; ctx.beginPath(); ctx.moveTo(x, -h * 0.8); ctx.lineTo(x + (r() - 0.5) * L * 0.15, 0); ctx.lineTo(x + (r() - 0.5) * L * 0.1, h * 0.8); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(90,95,105,0.35)'; for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * L; ctx.beginPath(); ctx.moveTo(x, -h * 0.6); ctx.lineTo(x + (r() - 0.5) * L * 0.2, h * 0.6); ctx.stroke(); }
  // 양 끝 비튼 꼭지
  ctx.fillStyle = mixHex('#d9dde3', '#9a8c7e', roast); [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * L * 0.5, -h * 0.35); ctx.lineTo(s * L * 0.68, -h * 0.55); ctx.lineTo(s * L * 0.66, h * 0.5); ctx.lineTo(s * L * 0.5, h * 0.35); ctx.closePath(); ctx.fill(); });
  ctx.restore();
}
// 반 갈라 연 군고구마 (위에서 본 모습): 은박지 배 + 보라 껍질 테두리 + 노란 속
function gogumaOpen(ctx, L, k, seed) {
  const w = L * 0.5, h = L * (0.2 + 0.08 * k);
  ctx.save();
  ctx.fillStyle = lg(ctx, 0, -h * 1.3, 0, h * 1.3, [[0, '#eef1f5'], [0.5, '#b8bec8'], [1, '#8a929c']]);
  ctx.beginPath(); ctx.moveTo(-w * 1.25, 0); ctx.quadraticCurveTo(-w * 1.1, -h * 1.6, 0, -h * 1.45); ctx.quadraticCurveTo(w * 1.1, -h * 1.6, w * 1.25, 0); ctx.quadraticCurveTo(w * 1.1, h * 1.6, 0, h * 1.45); ctx.quadraticCurveTo(-w * 1.1, h * 1.6, -w * 1.25, 0); ctx.fill();
  ctx.fillStyle = '#6e1f47'; ell(ctx, 0, 0, w * 1.02, h * 1.08); ctx.fill();
  ctx.fillStyle = rg(ctx, -w * 0.2, -h * 0.3, 0, 0, 0, w, [[0, '#ffe9a8'], [0.55, '#fcc84a'], [1, '#e8932a']]); ell(ctx, 0, 0, w * 0.92, h * 0.92); ctx.fill();
  ctx.save(); ell(ctx, 0, 0, w * 0.92, h * 0.92); ctx.clip();
  speckle(ctx, seed, 40, -w, -h, w, h, L * 0.008, L * 0.02, ['rgba(255,250,220,0.7)', 'rgba(220,130,30,0.35)']);
  ctx.strokeStyle = `rgba(200,110,20,${0.5 * k})`; ctx.lineWidth = L * 0.02; ctx.beginPath(); ctx.moveTo(-w * 0.8, 0); ctx.quadraticCurveTo(0, h * 0.25, w * 0.8, 0); ctx.stroke();
  ctx.restore();
  gloss(ctx, -w * 0.3, -h * 0.4, w * 0.3, h * 0.15, 0.5);
  ctx.restore();
}
function drawCoals(ctx, x, y, R, t, glow) {
  ctx.save();
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, x - R * 1.3, 0, x + R * 1.3, 0, [[0, '#3f3f46'], [0.5, '#71717a'], [1, '#27272a']]); ell(ctx, x, y, R * 1.32, R * 0.82); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#18181b'; ell(ctx, x, y, R * 1.2, R * 0.72); ctx.fill();
  const r = rng(1601);
  for (let i = 0; i < 26; i++) {
    const a = r() * TAU, d = Math.sqrt(r()), cx = x + Math.cos(a) * d * R * 1.05, cy = y + Math.sin(a) * d * R * 0.6, s = R * (0.1 + r() * 0.06), fl = glow * (0.55 + 0.45 * Math.sin(t * (2 + r() * 3) + i));
    ctx.fillStyle = '#2b2b2e'; ell(ctx, cx, cy, s, s * 0.8, r() * 3); ctx.fill();
    if (fl > 0) { ctx.fillStyle = rg(ctx, cx, cy, 0, cx, cy, s, [[0, `rgba(255,190,80,${0.9 * fl})`], [0.6, `rgba(240,90,20,${0.7 * fl})`], [1, 'rgba(200,40,10,0)']]); ell(ctx, cx, cy, s, s * 0.8); ctx.fill(); }
  }
  // 석쇠
  ctx.strokeStyle = 'rgba(160,160,170,0.8)'; ctx.lineWidth = Math.max(1, R * 0.025);
  for (let i = -5; i <= 5; i++) { const xx = x + i * R * 0.22, yy = R * 0.72 * Math.sqrt(Math.max(0, 1 - (i * 0.22 / 1.2) ** 2)); ctx.beginPath(); ctx.moveTo(xx, y - yy); ctx.lineTo(xx, y + yy); ctx.stroke(); }
  ctx.restore();
}
function drawGogumaPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.3, R * 0.9);
  [0, 1, 2].forEach(i => { const [gx, gy, rot] = gogumaAt(x, y, R, i, 0.95); ctx.save(); ctx.translate(gx, gy); ctx.rotate(rot); gogumaOpen(ctx, R * GOGUMA_L, 1, 1700 + i); ctx.restore(); });
  st.toppings.forEach(p => { const [gx, gy] = gogumaAt(x, y, R, p.pi || 0, 0.95); drawDeco(ctx, p.id, gx + p.x * R * 0.22, gy + p.y * R * 0.1, R * 0.21, p.rot, p.v); });
}

// ── 고구마떡갈비 ──
const TG_POS = [[-0.5, -0.22], [0.5, -0.22], [0, 0.32]];
// 떡갈비 한 덩이 (위에서 본 모습): k 0 날것 → 1 노릇, marks = 석쇠 자국
function patty(ctx, x, y, r, k, seed, marks = true) {
  ctx.save(); ctx.translate(x, y);
  shadowOn(ctx, r * 0.18, r * 0.08);
  ctx.fillStyle = rg(ctx, -r * 0.3, -r * 0.3, 0, 0, 0, r * 1.05, [[0, mixHex('#e6a98a', '#a0582a', k)], [0.7, mixHex('#c98267', '#6e3412', k)], [1, mixHex('#a8664e', '#4a1f08', k)]]);
  ctx.beginPath(); const q = rng(seed); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, rr = r * (0.94 + q() * 0.1); if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); } ctx.closePath(); ctx.fill(); shadowOff(ctx);
  ctx.save(); ctx.clip();
  speckle(ctx, seed + 7, 24, -r, -r, r, r, r * 0.04, r * 0.09, ['rgba(255,200,80,0.85)', 'rgba(240,160,40,0.8)', 'rgba(255,255,255,0.25)']);   // 고구마 알갱이
  if (marks && k > 0.5) { ctx.strokeStyle = `rgba(40,15,3,${(k - 0.5) * 1.2})`; ctx.lineWidth = r * 0.12; [-0.45, 0, 0.45].forEach(o => { ctx.beginPath(); ctx.moveTo(-r, o * r - r * 0.4); ctx.lineTo(r, o * r + r * 0.4); ctx.stroke(); }); }
  if (k > 0.7) { ctx.fillStyle = `rgba(120,50,10,${(k - 0.7) * 1.2})`; ctx.fillRect(-r, -r, r * 2, r * 2); }   // 달콤한 양념 윤기
  ctx.restore();
  gloss(ctx, -r * 0.3, -r * 0.35, r * 0.4, r * 0.14, 0.35 + k * 0.3, -0.3);
  ctx.restore();
}
function drawMixBowl(ctx, x, y, R) {
  ctx.save(); shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(60,40,20,0.35)');
  ctx.fillStyle = lg(ctx, x - R, y - R, x + R, y + R, [[0, '#f8fafc'], [0.5, '#cbd5e1'], [1, '#94a3b8']]); ell(ctx, x, y, R, R * 0.88); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = rg(ctx, x, y - R * 0.1, 0, x, y, R * 0.85, [[0, '#e2e8f0'], [1, '#a0aec0']]); ell(ctx, x, y, R * 0.86, R * 0.75); ctx.fill();
  ctx.restore();
}
function drawTgPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawRoundPlate(ctx, x, y, R * 1.1);
  // 상추 깔고 떡갈비 세 덩이
  stamp(ctx, 'tg:lettuce', 110, 2.4, whLettuce, x - R * 0.55, y + R * 0.3, R * 0.5, 0.4);
  TG_POS.forEach(([a, b], i) => patty(ctx, x + a * R * 0.9, y + b * R * 0.9, R * 0.36, 1, 1800 + i));
  st.toppings.forEach(p => { const [a, b] = TG_POS[p.pi || 0]; drawDeco(ctx, p.id, x + a * R * 0.9 + p.x * R * 0.18, y + b * R * 0.9 + p.y * R * 0.15, R * 0.2, p.rot, p.v); });
}

// ── 오이김치 ──
const CUKE_SPOTS = cubeSpots(13, 1903);
function drawKimchiBowl(ctx, st, x, y, R, t, opts = {}) {
  const red = opts.red != null ? opts.red : 1, ang = opts.ang || 0, r = R * 0.95;
  if (!opts.noPlate) {
    ctx.save(); shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(60,40,20,0.35)');
    ctx.fillStyle = lg(ctx, x - r, y - r, x + r, y + r, [[0, '#ffffff'], [0.6, '#e9e4da'], [1, '#c9c1b3']]); ell(ctx, x, y, r, r * 0.9); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = '#3b6ea8'; ctx.lineWidth = r * 0.035; ell(ctx, x, y, r * 0.93, r * 0.83); ctx.stroke();
    ctx.fillStyle = '#f5f1ea'; ell(ctx, x, y, r * 0.82, r * 0.72); ctx.fill();
    ctx.restore();
  }
  if (opts.empty) return;
  const ca = Math.cos(ang * 0.4), sa = Math.sin(ang * 0.4);
  CUKE_SPOTS.forEach(([a, b, rot]) => { const px = (a * ca - b * sa) * 1.08, py = (a * sa + b * ca) * 1.08; stamp(ctx, `ck:${Math.round(red * 5)}`, 80, 2.4, (c, u) => { shadowOn(c, u * 0.1, u * 0.05); cukeSlice(c, u, red); shadowOff(c); }, x + px * r * 0.78, y + py * r * 0.68, R * 0.22, rot + ang * 0.4); });
  if (st.chili > 0 && red < 0.9) { ctx.save(); ctx.globalAlpha = 1 - red; stamp(ctx, 'ck:chili', 90, 2.4, chiliHeap, x, y, R * 0.42 * (0.7 + 0.15 * Math.min(3, st.chili))); ctx.restore(); }
  st.toppings.forEach(p => { const px = (p.x * ca - p.y * sa), py = (p.x * sa + p.y * ca); drawDeco(ctx, p.id, x + px * r * 0.6, y + py * r * 0.52, R * 0.14, p.rot + ang * 0.4, p.v); });
}

// ── 돈가스 ──
function katsuPath(c, w, h) {
  c.beginPath(); c.moveTo(-w * 0.5, -h * 0.1);
  c.bezierCurveTo(-w * 0.48, -h * 0.55, -w * 0.1, -h * 0.5, w * 0.12, -h * 0.48); c.bezierCurveTo(w * 0.45, -h * 0.45, w * 0.52, -h * 0.15, w * 0.5, h * 0.1);
  c.bezierCurveTo(w * 0.48, h * 0.5, w * 0.1, h * 0.52, -w * 0.15, h * 0.48); c.bezierCurveTo(-w * 0.45, h * 0.44, -w * 0.52, h * 0.25, -w * 0.5, -h * 0.1); c.closePath();
}
// coat: 0 날고기 1 밀가루 2 달걀 3 빵가루, fry: 0~1 노릇노릇
function katsu(ctx, w, h, coat, fry, seed = 2001) {
  ctx.save(); shadowOn(ctx, h * 0.12, h * 0.06);
  let base;
  if (coat >= 3) base = [mixHex('#f2d9a0', '#d98a2b', fry), mixHex('#e3c182', '#b8641a', fry), mixHex('#cfa868', '#8a4510', fry)];
  else if (coat === 2) base = ['#ffe9a3', '#f6cc5a', '#e0a93a'];
  else if (coat === 1) base = ['#fbf7f0', '#efe6da', '#dccfbe'];
  else base = ['#ffc9c0', '#f4a39a', '#d9807a'];
  ctx.fillStyle = rg(ctx, -w * 0.15, -h * 0.2, 0, 0, 0, w * 0.6, [[0, base[0]], [0.65, base[1]], [1, base[2]]]); katsuPath(ctx, w, h); ctx.fill(); shadowOff(ctx);
  ctx.save(); katsuPath(ctx, w, h); ctx.clip();
  if (coat >= 3) speckle(ctx, seed, 160, -w / 2, -h / 2, w / 2, h / 2, h * 0.015, h * 0.045, [mixA('#fff1c8', '#f0b04a', fry, 0.9), mixA('#d9b070', '#7a3a08', fry, 0.7), 'rgba(255,255,255,0.35)']);
  else if (coat === 1) speckle(ctx, seed, 60, -w / 2, -h / 2, w / 2, h / 2, h * 0.01, h * 0.03, ['rgba(255,255,255,0.9)']);
  else if (coat === 0) { ctx.strokeStyle = 'rgba(255,240,235,0.7)'; ctx.lineWidth = h * 0.05; [-0.2, 0.15].forEach(q => { ctx.beginPath(); ctx.moveTo(-w * 0.4, q * h); ctx.quadraticCurveTo(0, q * h - h * 0.15, w * 0.4, q * h + h * 0.05); ctx.stroke(); }); }
  ctx.restore();
  gloss(ctx, -w * 0.15, -h * 0.22, w * 0.25, h * 0.08, coat === 2 ? 0.8 : 0.35);
  ctx.restore();
}
// 썬 돈가스: 조각 사이를 벌려 단면(하얀 고기)을 보여 준다
function katsuSliced(ctx, x, y, w, h, n, gap, fry = 1) {
  const sw = w / (n + 1);
  for (let i = 0; i <= n; i++) {
    const x0 = -w / 2 + i * sw, off = (i - n / 2) * gap;
    ctx.save(); ctx.translate(x + off, y);
    ctx.beginPath(); ctx.rect(x0 - 1, -h, sw + 2, h * 2); ctx.clip();
    katsu(ctx, w, h, 3, fry);
    if (n > 0 && i > 0) { ctx.fillStyle = '#f6efe6'; ctx.fillRect(x0, -h * 0.38, Math.max(1.5, w * 0.012), h * 0.76); }
    ctx.restore();
  }
}
const KATSU_BOWLS = ['flour', 'egg', 'crumb'];
function dipBowl(ctx, x, y, r, kind) {
  ctx.save(); shadowOn(ctx, r * 0.15, r * 0.06, 'rgba(60,40,20,0.3)');
  ctx.fillStyle = lg(ctx, x - r, y - r, x + r, y + r, [[0, '#ffffff'], [1, '#d6d0c6']]); ell(ctx, x, y, r, r * 0.85); ctx.fill(); shadowOff(ctx);
  const ir = r * 0.8;
  if (kind === 'flour') { ctx.fillStyle = rg(ctx, x, y, 0, x, y, ir, [[0, '#ffffff'], [1, '#ece6dc']]); ell(ctx, x, y, ir, ir * 0.82); ctx.fill(); ctx.save(); ell(ctx, x, y, ir, ir * 0.82); ctx.clip(); speckle(ctx, 2101, 40, x - ir, y - ir, x + ir, y + ir, r * 0.02, r * 0.05, ['rgba(210,200,185,0.6)']); ctx.restore(); }
  else if (kind === 'egg') { ctx.fillStyle = rg(ctx, x - ir * 0.2, y - ir * 0.2, 0, x, y, ir, [[0, '#fff3b0'], [0.6, '#fcd34d'], [1, '#f2b41f']]); ell(ctx, x, y, ir, ir * 0.82); ctx.fill(); gloss(ctx, x - ir * 0.3, y - ir * 0.3, ir * 0.3, ir * 0.1, 0.7); }
  else { ctx.fillStyle = '#e7c98c'; ell(ctx, x, y, ir, ir * 0.82); ctx.fill(); ctx.save(); ell(ctx, x, y, ir, ir * 0.82); ctx.clip(); speckle(ctx, 2111, 120, x - ir, y - ir, x + ir, y + ir, r * 0.02, r * 0.06, ['#fff1c8', '#d6a860', '#f6dca0']); ctx.restore(); }
  ctx.restore();
}
function drawKatsuPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.35, R * 0.92);
  const cab = 1 + Math.min(3, st.cabbage || 0) * 0.18;
  stamp(ctx, 'ks:cab', 110, 2.4, (c, u) => { shadowOn(c, u * 0.08, u * 0.04); cabbageHeap(c, u, 1521); shadowOff(c); }, x - R * 0.72, y - R * 0.12, R * 0.62 * cab);
  stamp(ctx, 'ks:tomato', 90, 2.4, (c, u) => { shadowOn(c, u * 0.1, u * 0.05); pcTomatoWedge(c, u); shadowOff(c); }, x - R * 0.78, y + R * 0.42, R * 0.22, -0.3);
  ctx.save(); ctx.translate(x + R * 0.28, y); ctx.rotate(-0.12); katsuSliced(ctx, 0, 0, R * 1.35, R * 0.78, KATSU_CUTS, R * 0.035); ctx.restore();
  drawStrokes(ctx, st.strokes, x, y, R);
  st.toppings.forEach(p => drawDeco(ctx, p.id, x + p.x * R * 0.9, y + p.y * R * 0.6, R * 0.15, p.rot, p.v));
}
function pcTomatoWedge(c, u) {
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u, [[0, '#ff8a75'], [0.6, '#e8402c'], [1, '#b51f10']]); c.beginPath(); c.arc(0, 0, u * 0.8, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,230,140,0.9)'; [-0.35, 0, 0.35].forEach(q => { ell(c, q * u, -u * 0.3, u * 0.06, u * 0.04); c.fill(); });
}

// ── 탱글 젤리·푸딩: 유리컵에 붓기 → 냉장고 → 접시에 뒤집기 → 탱글탱글 ──
const cupGeom = (x, y, R) => ({ top: y - R * 0.5, bot: y + R * 0.55, tw: R * 0.62, bw: R * 0.44 });
const domeGeom = (x, y, R) => ({ base: y + R * 0.3, top: y - R * 0.5, bw: R * 0.66, tw: R * 0.46 });
// 탱글탱글: 누른 시각(st.wob)부터 출렁이다 멈춘다
const wobbleK = (st, t) => { if (st.wob == null) return 0; const e = t - st.wob; return e < 0 || e > 2.2 ? 0 : Math.sin(e * 17) * Math.exp(-e * 2.6); };
function cupPath(ctx, g, x) { ctx.beginPath(); ctx.moveTo(x - g.tw, g.top); ctx.lineTo(x - g.bw, g.bot - g.bw * 0.15); ctx.quadraticCurveTo(x - g.bw, g.bot, x - g.bw * 0.8, g.bot); ctx.lineTo(x + g.bw * 0.8, g.bot); ctx.quadraticCurveTo(x + g.bw, g.bot, x + g.bw, g.bot - g.bw * 0.15); ctx.lineTo(x + g.tw, g.top); }
// 컵 안 내용물 (아래부터 층): bands = [[색, 높이(0~1)], ...]
function drawCupFill(ctx, x, y, R, bands, chill = 0) {
  const g = cupGeom(x, y, R), H = g.bot - g.top;
  ctx.save(); cupPath(ctx, g, x); ctx.closePath(); ctx.clip();
  let yb = g.bot;
  bands.forEach(([col, h, a = 0.88]) => {
    const yt = yb - H * h;
    ctx.fillStyle = lg(ctx, x - g.tw, 0, x + g.tw, 0, [[0, shadeA(col, -0.2, a)], [0.4, hexA(col, a)], [1, shadeA(col, -0.3, a)]]); ctx.fillRect(x - g.tw, yt, g.tw * 2, yb - yt + 1);
    ctx.fillStyle = shadeA(col, 0.3, 0.8); ctx.fillRect(x - g.tw, yt, g.tw * 2, Math.max(1, H * 0.02));
    yb = yt;
  });
  if (chill > 0) { ctx.fillStyle = `rgba(200,230,255,${0.25 * chill})`; ctx.fillRect(x - g.tw, g.top, g.tw * 2, H); }
  ctx.restore();
}
function drawCupGlass(ctx, x, y, R) {
  const g = cupGeom(x, y, R);
  ctx.save();
  cupPath(ctx, g, x); ctx.strokeStyle = 'rgba(150,170,190,0.9)'; ctx.lineWidth = Math.max(1.5, R * 0.03); ctx.stroke();
  ctx.fillStyle = 'rgba(220,235,250,0.18)'; cupPath(ctx, g, x); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = R * 0.04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - g.tw * 0.78, g.top + R * 0.12); ctx.lineTo(x - g.bw * 0.78, g.bot - R * 0.15); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,170,190,0.9)'; ctx.lineWidth = Math.max(1.5, R * 0.03); ell(ctx, x, g.top, g.tw, R * 0.06); ctx.stroke();
  ctx.restore();
}
const jellyBands = (st) => st.layers.map(l => [JELLY_COL[l.id] || '#ff4f74', 0.2, 0.82]);
const puddingBands = (st) => [...(st.caramel ? [['#7a3a0e', 0.15 * st.caramel, 0.95]] : []), ...(st.custard ? [['#f8d26a', 0.68 * st.custard, 0.97]] : [])];
// 접시 위 젤리·푸딩 (컵을 뒤집어서 나온 모습: 아래가 넓다)
function domePath(ctx, g, x) { ctx.beginPath(); ctx.moveTo(x - g.bw, g.base); ctx.lineTo(x - g.tw, g.top + g.tw * 0.2); ctx.quadraticCurveTo(x - g.tw, g.top, x - g.tw * 0.75, g.top); ctx.lineTo(x + g.tw * 0.75, g.top); ctx.quadraticCurveTo(x + g.tw, g.top, x + g.tw, g.top + g.tw * 0.2); ctx.lineTo(x + g.bw, g.base); ctx.closePath(); }
function drawDome(ctx, menu, st, x, y, R, t, opts = {}) {
  const g0 = domeGeom(x, y, R);
  if (!opts.noPlate) drawPlate(ctx, x, g0.base + R * 0.04, R * 1.2);
  const w = wobbleK(st, t), sx = 1 + w * 0.12, sy = 1 - w * 0.1;
  ctx.save(); ctx.translate(x, g0.base); ctx.scale(sx, sy); ctx.translate(-x, -g0.base);
  ctx.transform(1, 0, w * 0.1, 1, -w * 0.1 * g0.base, 0);   // 위쪽이 옆으로 살짝 흔들린다
  const g = g0, H = g.base - g.top;
  ctx.save(); shadowOn(ctx, R * 0.08, R * 0.04, 'rgba(60,30,10,0.25)'); domePath(ctx, g, x); ctx.fillStyle = 'rgba(0,0,0,0.01)'; ctx.fill(); shadowOff(ctx); ctx.restore();
  ctx.save(); domePath(ctx, g, x); ctx.clip();
  if (menu === 'jelly') {
    // 컵 맨 아래 층이 뒤집혀 맨 위로
    const L = st.layers.length ? st.layers : [{ id: 'jlStrawberry' }], h = H / L.length;
    L.forEach((l, i) => { const col = JELLY_COL[l.id], yt = g.top + i * h; ctx.fillStyle = lg(ctx, x - g.bw, 0, x + g.bw, 0, [[0, shadeA(col, -0.25, 0.85)], [0.35, shadeA(col, 0.15, 0.85)], [1, shadeA(col, -0.35, 0.85)]]); ctx.fillRect(x - g.bw, yt, g.bw * 2, h + 1); ctx.fillStyle = shadeA(col, 0.45, 0.7); ctx.fillRect(x - g.bw, yt + h - Math.max(1, H * 0.015), g.bw * 2, Math.max(1, H * 0.015)); });
  } else {
    ctx.fillStyle = lg(ctx, x - g.bw, 0, x + g.bw, 0, [[0, '#e9b543'], [0.35, '#ffe08a'], [1, '#d99a2a']]); ctx.fillRect(x - g.bw, g.top, g.bw * 2, H);
    // 위 캐러멜 + 흘러내림
    ctx.fillStyle = lg(ctx, 0, g.top, 0, g.top + H * 0.3, [[0, '#5a2606'], [1, '#9a4a12']]); ctx.beginPath(); ctx.moveTo(x - g.bw, g.top);
    for (let i = 0; i <= 12; i++) { const q = i / 12, xx = x - g.bw + q * g.bw * 2, drip = H * (0.16 + 0.1 * Math.max(0, Math.sin(q * 19 + 1)) ** 3); ctx.lineTo(xx, g.top + drip); }
    ctx.lineTo(x + g.bw, g.top); ctx.closePath(); ctx.fill();
  }
  // 반짝 윤기
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.roundRect(x - g.tw * 0.72, g.top + H * 0.15, R * 0.06, H * 0.65, R * 0.03); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.roundRect(x - g.tw * 0.5, g.top + H * 0.15, R * 0.03, H * 0.4, R * 0.015); ctx.fill();
  ctx.restore();
  ctx.fillStyle = menu === 'jelly' ? shadeA(JELLY_COL[(st.layers[0] || { id: 'jlStrawberry' }).id], 0.35, 0.9) : '#6a2c08'; ell(ctx, x, g.top + R * 0.005, g.tw * 0.8, R * 0.05); ctx.fill();
  st.toppings.forEach(p => drawDeco(ctx, p.id, x + p.x * g.tw * 0.75, g.top - R * 0.06 + Math.abs(p.x) * R * 0.03, R * 0.22, p.rot * 0.4, p.v));
  ctx.restore();
}
function drawFridge(ctx, x, y, s, k = 0) {
  ctx.save(); shadowOn(ctx, s * 0.12, s * 0.05, 'rgba(40,30,20,0.35)');
  ctx.fillStyle = lg(ctx, x - s * 0.8, 0, x + s * 0.8, 0, [[0, '#e5edf5'], [0.5, '#ffffff'], [1, '#cfd9e4']]); ctx.beginPath(); ctx.roundRect(x - s * 0.85, y - s * 0.8, s * 1.7, s * 1.95, s * 0.16); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = '#b7c4d2'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.beginPath(); ctx.moveTo(x - s * 0.85, y - s * 0.38); ctx.lineTo(x + s * 0.85, y - s * 0.38); ctx.stroke();
  ctx.fillStyle = '#94a3b8'; [[-0.62, -0.72], [-0.62, -0.25]].forEach(([a, b], i) => { ctx.beginPath(); ctx.roundRect(x + a * s, y + b * s, s * 0.08, s * (i ? 0.55 : 0.28), s * 0.04); ctx.fill(); });
  // 아래 칸 유리창 (안이 보인다)
  ctx.fillStyle = `rgba(190,225,250,${0.85 - k * 0.3})`; ctx.beginPath(); ctx.roundRect(x - s * 0.45, y - s * 0.28, s * 1.18, s * 1.25, s * 0.1); ctx.fill();
  ctx.fillStyle = '#7dd3fc'; ell(ctx, x + s * 0.55, y - s * 0.6, s * 0.08, s * 0.08); ctx.fill();
  ctx.restore();
  return { wx: x + s * 0.14, wy: y + s * 0.35, wr: s * 0.55 };
}
function drawFridgeFrost(ctx, x, y, s, t, k) {
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(235,248,255,0.35)'; ctx.beginPath(); ctx.roundRect(x - s * 0.45, y - s * 0.28, s * 1.18, s * 1.25, s * 0.1); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, s * 0.02);
  for (let i = 0; i < 5; i++) { const cx = x - s * 0.3 + (i * 0.27) * s, cy = y - s * 0.1 + ((i * 37) % 9) * s * 0.11, rr = s * 0.07; for (let j = 0; j < 3; j++) { const a = j / 3 * Math.PI + t * 0.3; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * rr, cy - Math.sin(a) * rr); ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); ctx.stroke(); } }
  ctx.restore();
}

// ── 새 손님: 개구리·거북이·기린 ──
function drawFrog(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#86d65a', dark: '#4fa23a', belly: '#f4f8c8', paw: '#5fbf3f', line: '#2e7d32' });
  const hy = -S * 0.74;
  // 넓적한 얼굴 + 위로 솟은 두 눈
  ctx.fillStyle = rg(ctx, -S * 0.08, hy - S * 0.08, S * 0.03, 0, hy, S * 0.36, [[0, '#a6e57e'], [1, '#5fb246']]);
  ell(ctx, 0, hy, S * 0.33, S * 0.21); ctx.fill(); ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = lw(S); ctx.stroke();
  const blink = t % 3.9 < 0.12;
  [-1, 1].forEach(k => {
    const ex = k * S * 0.16, ey = hy - S * 0.18;
    ctx.fillStyle = '#7ccf55'; ell(ctx, ex, ey, S * 0.11, S * 0.1); ctx.fill(); ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = lw(S); ctx.stroke();
    if (blink) { ctx.strokeStyle = '#1f3d14'; ctx.lineWidth = S * 0.016; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, ey, S * 0.045, 0.2, Math.PI - 0.2); ctx.stroke(); return; }
    ctx.fillStyle = '#ffffff'; ell(ctx, ex, ey, S * 0.07, S * 0.068); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ell(ctx, ex + k * S * 0.008, ey + S * 0.005, S * 0.038, S * 0.045); ctx.fill();
    ctx.fillStyle = '#ffffff'; ell(ctx, ex - S * 0.012, ey - S * 0.018, S * 0.014, S * 0.014); ctx.fill();
  });
  ctx.fillStyle = '#2e7d32'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.04, hy - S * 0.03, S * 0.012, S * 0.009); ctx.fill(); });
  if (mouth > 0.05) {
    ctx.fillStyle = '#8a1c2c'; ell(ctx, 0, hy + S * 0.07, S * 0.15, S * 0.03 + S * 0.07 * mouth); ctx.fill();
    ctx.fillStyle = '#f27a92'; ell(ctx, 0, hy + S * 0.08 + S * 0.04 * mouth, S * 0.08, S * 0.02 + S * 0.025 * mouth); ctx.fill();
  } else {
    // 가로로 긴 웃는 입 (기쁘면 혀를 쏙)
    ctx.strokeStyle = '#1f5a1c'; ctx.lineWidth = Math.max(1.5, S * 0.013); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-S * 0.19, hy + S * 0.03); ctx.quadraticCurveTo(0, hy + S * 0.13, S * 0.19, hy + S * 0.03); ctx.stroke();
    if (happy && Math.sin(t * 3) > 0.6) { ctx.fillStyle = '#f27a92'; ctx.beginPath(); ctx.roundRect(-S * 0.025, hy + S * 0.07, S * 0.05, S * 0.08, S * 0.025); ctx.fill(); }
  }
  blush(ctx, S, hy - S * 0.02, 0.22, 0.4);
  ctx.restore();
}
function drawTurtle(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  // 등 껍데기 (몸 뒤로 둥글게 보인다)
  ctx.fillStyle = rg(ctx, -S * 0.15, -S * 0.5, S * 0.05, 0, -S * 0.35, S * 0.55, [[0, '#8bbf4a'], [0.7, '#5e8d2c'], [1, '#3f6619']]);
  ell(ctx, 0, -S * 0.36, S * 0.47, S * 0.42); ctx.fill(); ctx.strokeStyle = '#2f4d12'; ctx.lineWidth = lw(S, 0.014); ctx.stroke();
  ctx.strokeStyle = 'rgba(230,240,170,0.7)'; ctx.lineWidth = lw(S, 0.012);
  [[-0.32, -0.55], [0.32, -0.55], [-0.4, -0.25], [0.4, -0.25]].forEach(([a, b]) => { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const q = i / 6 * TAU; const px = a * S + Math.cos(q) * S * 0.09, py = b * S + Math.sin(q) * S * 0.08; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); });
  ctx.strokeStyle = '#e7d98a'; ctx.lineWidth = lw(S, 0.02); ell(ctx, 0, -S * 0.36, S * 0.47, S * 0.42); ctx.stroke();
  sitBody(ctx, S, t, happy, { body: '#b5dc7a', dark: '#86b54e', belly: '#f1e3a0', paw: '#9ccc65', line: '#5e8d2c', stripes: 'rgba(200,170,80,0.5)' });
  const hy = -S * 0.76, nod = Math.sin(t * 1.3) * S * 0.01;
  ctx.fillStyle = rg(ctx, -S * 0.07, hy - S * 0.1, S * 0.03, 0, hy, S * 0.3, [[0, '#c9e897'], [1, '#86b54e']]);
  ell(ctx, 0, hy + nod, S * 0.24, S * 0.22); ctx.fill(); ctx.strokeStyle = '#5e8d2c'; ctx.lineWidth = lw(S); ctx.stroke();
  friendlyEyes(ctx, S, hy - S * 0.03 + nod, t, 0.1);
  ctx.fillStyle = '#5e8d2c'; [-1, 1].forEach(k => { ell(ctx, k * S * 0.025, hy + S * 0.05 + nod, S * 0.009, S * 0.007); ctx.fill(); });
  smileMouth(ctx, S, hy + S * 0.11 + nod, '#3f6619', mouth);
  blush(ctx, S, hy + nod, 0.16, 0.35);
  ctx.restore();
}
function drawGiraffe(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  sitBody(ctx, S, t, happy, { body: '#f7c955', dark: '#dca23a', belly: '#fff1c9', paw: '#8a5a2b', line: '#b7832b' });
  const sp = (x, y, r) => { ctx.fillStyle = '#c47a2c'; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU + x; const rr = r * (0.85 + 0.15 * Math.sin(a * 3 + y)); if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85); else ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85); } ctx.closePath(); ctx.fill(); };
  [[-0.27, -0.25], [0.27, -0.3], [-0.24, -0.48]].forEach(([a, b]) => sp(a * S, b * S, S * 0.05));
  const sway = Math.sin(t * 1.2) * S * 0.015, hx = -S * 0.04 + sway, hy = -S * 1.1;
  // 긴 목 + 갈기
  ctx.fillStyle = lg(ctx, -S * 0.08, 0, S * 0.08, 0, [[0, '#e8b543'], [0.5, '#f9d36a'], [1, '#dca23a']]);
  ctx.beginPath(); ctx.moveTo(-S * 0.08, -S * 0.58); ctx.lineTo(hx - S * 0.075, hy + S * 0.05); ctx.lineTo(hx + S * 0.075, hy + S * 0.05); ctx.lineTo(S * 0.08, -S * 0.58); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#b7832b'; ctx.lineWidth = lw(S); ctx.stroke();
  [[0.02, -0.68], [-0.02, -0.82], [0.03, -0.95]].forEach(([a, b]) => sp(a * S + sway * (b + 0.6) / -0.5, b * S, S * 0.032));
  ctx.strokeStyle = '#a0652a'; ctx.lineWidth = S * 0.035; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(S * 0.075, -S * 0.6); ctx.lineTo(hx + S * 0.08, hy + S * 0.08); ctx.stroke();
  // 뿔 두 개 + 귀
  [-1, 1].forEach(k => {
    ctx.strokeStyle = '#c47a2c'; ctx.lineWidth = S * 0.03; ctx.beginPath(); ctx.moveTo(hx + k * S * 0.06, hy - S * 0.12); ctx.lineTo(hx + k * S * 0.075, hy - S * 0.24); ctx.stroke();
    ctx.fillStyle = '#7a4a1e'; ell(ctx, hx + k * S * 0.075, hy - S * 0.25, S * 0.03, S * 0.03); ctx.fill();
    ctx.save(); ctx.translate(hx + k * S * 0.17, hy - S * 0.06); ctx.rotate(k * (0.9 + Math.sin(t * 2.5 + k) * 0.12));
    ctx.fillStyle = '#f7c955'; ell(ctx, 0, 0, S * 0.04, S * 0.08); ctx.fill(); ctx.strokeStyle = '#b7832b'; ctx.lineWidth = lw(S, 0.007); ctx.stroke();
    ctx.fillStyle = '#f2b8a0'; ell(ctx, 0, 0, S * 0.02, S * 0.05); ctx.fill(); ctx.restore();
  });
  // 얼굴
  ctx.fillStyle = rg(ctx, hx - S * 0.06, hy - S * 0.08, S * 0.02, hx, hy, S * 0.24, [[0, '#ffe08a'], [1, '#e8b543']]);
  ell(ctx, hx, hy, S * 0.17, S * 0.16); ctx.fill(); ctx.strokeStyle = '#b7832b'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#f5dfb0'; ell(ctx, hx, hy + S * 0.1, S * 0.12, S * 0.085); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(hx, 0); friendlyEyes(ctx, S, hy - S * 0.03, t, 0.075); ctx.restore();
  ctx.fillStyle = '#8a5a2b'; [-1, 1].forEach(k => { ell(ctx, hx + k * S * 0.035, hy + S * 0.08, S * 0.012, S * 0.009); ctx.fill(); });
  ctx.save(); ctx.translate(hx, 0); smileMouth(ctx, S, hy + S * 0.13, '#8a5a2b', mouth); ctx.restore();
  ctx.fillStyle = 'rgba(244,114,182,0.32)'; [-1, 1].forEach(k => { ell(ctx, hx + k * S * 0.12, hy + S * 0.04, S * 0.035, S * 0.022); ctx.fill(); });
  ctx.restore();
}
Object.assign(GUEST_FN, { frog: drawFrog, turtle: drawTurtle, giraffe: drawGiraffe });

// ═══════════════ 새 요리 5 (비빔밥·김치전·계란말이·소다팝) + 새 손님(고슴도치·문어·양) ═══════════════
// ── 새 재료: 새우(문어가 좋아함: 모든 메뉴에 나오므로 토핑·통 그림 둘 다)·콩나물·고추장·김치·색깔 시럽 ──
function shrimpShape(c, u) {
  const a0 = -0.5, a1 = 3.5, rr = u * 0.4;
  const pt = (k) => { const a = a0 + (a1 - a0) * k; return [Math.cos(a) * rr, Math.sin(a) * rr * 0.92 + u * 0.06, a]; };
  // 꼬리 부채
  const [tx, ty, ta] = pt(1);
  c.save(); c.translate(tx, ty); c.rotate(ta + Math.PI / 2);
  c.fillStyle = lg(c, 0, 0, u * 0.32, 0, [[0, '#ff7a3a'], [1, '#d9441a']]);
  c.beginPath(); c.moveTo(-u * 0.02, 0); c.quadraticCurveTo(u * 0.16, -u * 0.22, u * 0.3, -u * 0.16); c.lineTo(u * 0.24, 0); c.lineTo(u * 0.3, u * 0.16); c.quadraticCurveTo(u * 0.16, u * 0.22, -u * 0.02, 0); c.fill();
  c.restore();
  // 몸통 마디 (꼬리 쪽부터 그려서 머리가 위로)
  const n = 7;
  for (let i = n - 1; i >= 0; i--) {
    const k = i / (n - 1), [x, y, a] = pt(k), s = u * (0.2 + 0.09 * (1 - k));
    c.fillStyle = rg(c, x - s * 0.3, y - s * 0.3, 0, x, y, s, [[0, '#ffd9bd'], [0.55, '#ff9a5c'], [1, '#e8602a']]);
    ell(c, x, y, s, s * 0.78, a); c.fill();
    c.strokeStyle = 'rgba(190,70,20,0.35)'; c.lineWidth = u * 0.02; c.stroke();
    c.fillStyle = 'rgba(255,240,228,0.55)'; ell(c, x, y, s * 0.6, s * 0.22, a); c.fill();
  }
  // 머리: 눈 + 더듬이
  const [hx, hy, ha] = pt(0), dx = Math.sin(ha), dy = -Math.cos(ha);
  c.fillStyle = '#1b1b1b'; ell(c, hx + dx * u * 0.06 + Math.cos(ha) * u * 0.07, hy + dy * u * 0.06 + Math.sin(ha) * u * 0.07, u * 0.045, u * 0.045); c.fill();
  c.strokeStyle = '#e8602a'; c.lineWidth = u * 0.03; c.lineCap = 'round';
  [0, 0.14].forEach(o => { c.beginPath(); c.moveTo(hx + dx * u * 0.2, hy + dy * u * 0.2); c.quadraticCurveTo(hx + dx * u * 0.6, hy + dy * u * 0.6, hx + dx * u * 0.4 + u * (0.3 + o), hy + dy * u * 0.85); c.stroke(); });
  gloss(c, -u * 0.18, u * 0.28, u * 0.18, u * 0.06, 0.45);
}
function tpShrimp(c, u, v = 0) { c.rotate(v * 0.9 - 0.6); shrimpShape(c, u * 0.95); }
function whShrimp(c, u) { shadowOn(c, u * 0.1, u * 0.05); c.save(); c.translate(u * 0.05, u * 0.05); shrimpShape(c, u * 1.25); c.restore(); shadowOff(c); }
// 콩나물 한 가닥: 노란 머리 + 하얀 줄기
function sprout(c, u, rot) {
  c.save(); c.rotate(rot);
  c.strokeStyle = '#f6f2df'; c.lineWidth = u * 0.1; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -u * 0.4); c.quadraticCurveTo(u * 0.16, 0, -u * 0.02, u * 0.55); c.stroke();
  c.strokeStyle = 'rgba(190,180,140,0.5)'; c.lineWidth = u * 0.025; c.beginPath(); c.moveTo(u * 0.03, -u * 0.35); c.quadraticCurveTo(u * 0.17, 0, u * 0.01, u * 0.5); c.stroke();
  c.fillStyle = rg(c, -u * 0.04, -u * 0.52, 0, 0, -u * 0.46, u * 0.16, [[0, '#fff7b8'], [1, '#f0c92e']]); ell(c, 0, -u * 0.47, u * 0.11, u * 0.14, 0.3); c.fill();
  c.restore();
}
function tpBeanSprout(c, u, v = 0) { [-0.28, 0, 0.28].forEach((q, i) => { c.save(); c.translate(q * u, 0); sprout(c, u * 0.9, (i - 1) * 0.5 + v * 0.3); c.restore(); }); }
function whBeanSprout(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.15); for (let i = 0; i < 7; i++) { c.save(); c.translate((i - 3) * u * 0.12, (i % 2 ? 0.06 : -0.04) * u); sprout(c, u * 0.75, (i - 3) * 0.22); c.restore(); } c.restore(); }
// 고추장 한 숟갈
function gochuDollop(c, u) {
  c.fillStyle = rg(c, -u * 0.2, -u * 0.25, 0, 0, 0, u * 0.75, [[0, '#ff6a4a'], [0.6, '#c8281a'], [1, '#8a140a']]);
  c.beginPath(); c.moveTo(-u * 0.6, u * 0.25); c.quadraticCurveTo(-u * 0.55, -u * 0.2, -u * 0.15, -u * 0.25); c.quadraticCurveTo(0, -u * 0.62, u * 0.15, -u * 0.3);
  c.quadraticCurveTo(u * 0.6, -u * 0.15, u * 0.6, u * 0.25); c.quadraticCurveTo(0, u * 0.45, -u * 0.6, u * 0.25); c.fill();
  gloss(c, -u * 0.15, -u * 0.18, u * 0.18, u * 0.07, 0.6);
}
function tpGochujang(c, u) { gochuDollop(c, u * 0.8); }
function whGochujang(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.05); gochuDollop(c, u * 0.72); c.restore(); }
// 김치 한 조각: 빨간 양념 잎 + 하얀 줄기
function kimchiPiece(c, u) {
  c.fillStyle = rg(c, 0, 0, 0, 0, 0, u * 0.8, [[0, '#ff7a55'], [1, '#c8301c']]);
  c.beginPath(); c.moveTo(-u * 0.6, -u * 0.1); c.quadraticCurveTo(-u * 0.3, -u * 0.7, u * 0.3, -u * 0.5); c.quadraticCurveTo(u * 0.75, -u * 0.2, u * 0.55, u * 0.3); c.quadraticCurveTo(u * 0.1, u * 0.6, -u * 0.4, u * 0.35); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,236,218,0.88)'; c.beginPath(); c.moveTo(-u * 0.45, u * 0.2); c.quadraticCurveTo(0, -u * 0.05, u * 0.45, -u * 0.25); c.lineTo(u * 0.5, -u * 0.1); c.quadraticCurveTo(0, u * 0.12, -u * 0.4, u * 0.32); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,20,10,0.7)'; const r = rng(2301); for (let i = 0; i < 10; i++) { ell(c, (r() - 0.5) * u * 0.9, (r() - 0.5) * u * 0.6, u * 0.035, u * 0.03); c.fill(); }
  gloss(c, -u * 0.1, -u * 0.3, u * 0.2, u * 0.06, 0.5);
}
function tpKimchi(c, u, v = 0) { c.rotate(v * 0.9 - 0.9); kimchiPiece(c, u * 0.9); }
function whKimchi(c, u) { smallBowl(c, u); c.save(); c.translate(0, -u * 0.08); [[-0.25, 0, -0.3], [0.22, -0.05, 0.4], [0, -0.2, 1.2]].forEach(([x, y, r]) => { c.save(); c.translate(x * u, y * u); c.rotate(r); kimchiPiece(c, u * 0.5); c.restore(); }); c.restore(); }
const SYRUP_COL = { spStrawberry: '#ff3d6e', spMelon: '#4fcf55', spBlue: '#2fa8ff', spLemon: '#ffd21f' };
function whSyrupBottle(id) {
  return (c, u) => {
    const col = SYRUP_COL[id];
    shadowOn(c, u * 0.1, u * 0.05);
    c.fillStyle = lg(c, -u * 0.42, 0, u * 0.42, 0, [[0, shadeA(col, -0.25)], [0.4, shadeA(col, 0.2)], [1, shadeA(col, -0.35)]]);
    c.beginPath(); c.moveTo(-u * 0.14, -u * 0.72); c.lineTo(u * 0.14, -u * 0.72); c.lineTo(u * 0.14, -u * 0.45); c.quadraticCurveTo(u * 0.42, -u * 0.35, u * 0.42, -u * 0.05); c.lineTo(u * 0.42, u * 0.72);
    c.quadraticCurveTo(u * 0.42, u * 0.85, u * 0.3, u * 0.85); c.lineTo(-u * 0.3, u * 0.85); c.quadraticCurveTo(-u * 0.42, u * 0.85, -u * 0.42, u * 0.72); c.lineTo(-u * 0.42, -u * 0.05); c.quadraticCurveTo(-u * 0.42, -u * 0.35, -u * 0.14, -u * 0.45); c.closePath(); c.fill(); shadowOff(c);
    c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-u * 0.32, u * 0.06, u * 0.64, u * 0.42, u * 0.08); c.fill();
    c.fillStyle = col; ell(c, 0, u * 0.27, u * 0.13, u * 0.13); c.fill();
    c.fillStyle = '#f1f5f9'; c.beginPath(); c.roundRect(-u * 0.18, -u * 0.9, u * 0.36, u * 0.2, u * 0.05); c.fill();
    gloss(c, -u * 0.26, -u * 0.12, u * 0.07, u * 0.3, 0.6);
  };
}
function tpOnion(c, u, v = 0) {
  c.rotate(v * 1.1); c.lineCap = 'round';
  [[0, 0, 0.55, 0.3, 2.6], [0.12, 0.1, 0.42, 0.9, 2.4]].forEach(([x, y, r, a0, len]) => {
    c.strokeStyle = '#f3e6f0'; c.lineWidth = u * 0.2; c.beginPath(); c.arc(x * u, y * u, r * u, a0, a0 + len); c.stroke();
    c.strokeStyle = 'rgba(170,110,170,0.55)'; c.lineWidth = u * 0.05; c.beginPath(); c.arc(x * u, y * u, r * u + u * 0.08, a0, a0 + len); c.stroke();
  });
}
Object.assign(TOP_FN, { onion: tpOnion, shrimp: tpShrimp, beanSprout: tpBeanSprout, gochujang: tpGochujang, kimchi: tpKimchi });
Object.assign(WHOLE_FN, { shrimp: whShrimp, beanSprout: whBeanSprout, gochujang: whGochujang, kimchi: whKimchi,
  spStrawberry: whSyrupBottle('spStrawberry'), spMelon: whSyrupBottle('spMelon'), spBlue: whSyrupBottle('spBlue'), spLemon: whSyrupBottle('spLemon') });
Object.assign(KB_COL, { shrimp: ['#ff9a66', '#e8602a'], kimchi: ['#e8452c', '#a8200e'], beanSprout: ['#f6f2df', '#f0c92e'] });
Object.assign(JUICE_COL, { shrimp: '#ff9a66' });

// ── 비빔밥: 돌솥 밥 위에 나물을 칸칸이 → 숟가락으로 빙글빙글 비비기 ──
const BIBIM_SEC = 6;   // 나물 자리 수
function drawDolsot(ctx, x, y, R) {
  ctx.save();
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(60,40,20,0.35)');
  ctx.fillStyle = lg(ctx, x - R * 1.2, 0, x + R * 1.2, 0, [[0, '#a0662e'], [0.5, '#c98a4a'], [1, '#8a5524']]); ell(ctx, x, y + R * 0.12, R * 1.22, R * 0.95); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = lg(ctx, x - R, y - R, x + R, y + R, [[0, '#5b5f66'], [0.5, '#2f3238'], [1, '#1b1d21']]); ell(ctx, x, y, R * 1.02, R * 0.84); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = R * 0.03; ctx.beginPath(); ctx.ellipse(x, y, R * 0.96, R * 0.78, 0, 3.5, 5.3); ctx.stroke();
  ctx.restore();
}
function bibimRice(ctx, x, y, R, mixK, chili, cols) {
  const rx = R * 0.86, ry = R * 0.68, amt = chili > 0 ? Math.min(1, mixK * (0.55 + 0.15 * chili)) : mixK * 0.4;
  ctx.save(); ell(ctx, x, y, rx, ry); ctx.clip();
  ctx.fillStyle = rg(ctx, x - rx * 0.2, y - ry * 0.3, 0, x, y, rx, [[0, mixHex('#fbf8f0', chili > 0 ? '#e65a34' : '#f0d8a8', amt)], [1, mixHex('#e2d9c8', chili > 0 ? '#b83a1e' : '#d8bf8a', amt)]]);
  ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  speckle(ctx, 2401, 90, x - rx, y - ry, x + rx, y + ry, R * 0.012, R * 0.03, ['rgba(255,255,255,0.75)', 'rgba(200,190,170,0.35)']);   // 밥알
  if (mixK > 0) { const q = rng(2411); for (let i = 0; i < 80 * mixK; i++) { const a = q() * TAU, d = Math.sqrt(q()); ctx.fillStyle = cols[i % cols.length]; ell(ctx, x + Math.cos(a) * d * rx * 0.92, y + Math.sin(a) * d * ry * 0.92, R * 0.04, R * 0.024, q() * 3); ctx.fill(); } }
  ctx.restore();
}
function bibimSecPos(x, y, R, i, ang = 0) { const a = -Math.PI / 2 + i / BIBIM_SEC * TAU + ang; return [x + Math.cos(a) * R * 0.52, y + Math.sin(a) * R * 0.4]; }
function drawBibimbap(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawDolsot(ctx, x, y, R);
  const mixK = opts.mix != null ? opts.mix : (st.stir || 0), ang = opts.ang || 0;
  const cols = st.layers.map(l => kbCol(l.id)[0]).concat(st.egg ? ['#fbbf24', '#fffdf7'] : []);
  bibimRice(ctx, x, y, R, mixK, st.chili || 0, cols.length ? cols : ['#f0e6d0']);
  if (mixK < 1) {
    ctx.save(); ctx.globalAlpha *= 1 - mixK;
    st.layers.forEach(l => {
      const [sx, sy] = bibimSecPos(x, y, R, l.si, ang), n = Math.min(6, 3 + (l.n || 0));
      for (let k = 0; k < n; k++) { const a = k * 2.4 + l.si, d = k ? 0.09 + (k % 2) * 0.06 : 0; drawDeco(ctx, l.id, sx + Math.cos(a) * d * R, sy + Math.sin(a) * d * R * 0.8, R * 0.21, a, k); }
    });
    if (st.egg) stamp(ctx, 'bb:egg', 110, 2.4, (c, u) => { shadowOn(c, u * 0.06, u * 0.03); friedEgg(c, u); shadowOff(c); }, x, y, R * 0.3, ang * 0.5);
    if (st.chili) stamp(ctx, 'bb:gochu', 90, 2.4, gochuDollop, x + R * 0.05, y - R * (st.egg ? 0.1 : 0), R * 0.12 * (1 + 0.25 * Math.min(3, st.chili)));
    ctx.restore();
  }
  const ca = Math.cos(ang), sa = Math.sin(ang);
  st.toppings.forEach(p => drawDeco(ctx, p.id, x + (p.x * ca - p.y * sa) * R * 0.75, y + (p.x * sa + p.y * ca) * R * 0.6, R * 0.13, p.rot + ang, p.v));
}

// ── 김치전: 반죽에 재료 → 섞기 → 팬에 붓기 → 지글지글 → 팬째 휙 뒤집기 → 접시 ──
const jeonIds = (st) => [...new Set(st.layers.map(l => l.id))].slice(0, 6);
// 전 한 장 (위에서): k 0 날반죽 → 1 노릇노릇
function jeonCake(ctx, x, y, r, k, ids) {
  ctx.save(); ctx.translate(x, y);
  const path = () => { const q = rng(2501); ctx.beginPath(); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, rr = r * (0.92 + q() * 0.1); if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.86); } ctx.closePath(); };
  const hasK = ids.includes('kimchi');
  const c0 = hasK ? mixHex('#ffc29a', '#f0753a', k) : mixHex('#fbe6b5', '#f2b45a', k), c1 = hasK ? mixHex('#f59a6e', '#c4501c', k) : mixHex('#efcf8f', '#c98a2c', k), c2 = mixHex(hasK ? '#e08a5e' : '#e0bd7f', '#7a2e08', k * 0.7);
  shadowOn(ctx, r * 0.1, r * 0.05);
  ctx.fillStyle = rg(ctx, -r * 0.2, -r * 0.2, 0, 0, 0, r, [[0, c0], [0.75, c1], [1, c2]]); path(); ctx.fill(); shadowOff(ctx);
  ctx.save(); path(); ctx.clip();
  const q2 = rng(2511); ids.forEach(id => { for (let i = 0; i < 4; i++) { const a = q2() * TAU, d = Math.sqrt(q2()) * 0.68; drawDeco(ctx, id, Math.cos(a) * d * r, Math.sin(a) * d * r * 0.86, r * 0.2, q2() * TAU, i); } });
  ctx.globalAlpha = 0.3; ctx.fillStyle = c0; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.globalAlpha = 1;   // 재료가 반죽 속에 들어간 느낌
  if (k > 0.3) speckle(ctx, 2521, 34, -r, -r, r, r, r * 0.03, r * 0.08, [`rgba(150,60,10,${(k - 0.3) * 0.6})`, `rgba(255,225,160,${(k - 0.3) * 0.5})`]);
  ctx.restore();
  gloss(ctx, -r * 0.3, -r * 0.35, r * 0.35, r * 0.1, 0.25 + k * 0.25, -0.3);
  ctx.restore();
}
function drawJeonBowl(ctx, st, x, y, R, k, ang) {
  drawMixBowl(ctx, x, y, R);
  const hasK = st.layers.some(l => l.id === 'kimchi');
  ctx.save(); ctx.fillStyle = rg(ctx, x - R * 0.2, y - R * 0.2, 0, x, y, R * 0.8, [[0, mixHex('#fff3cf', hasK ? '#ffab80' : '#ffe2a0', k)], [1, mixHex('#f3dca6', hasK ? '#f0703c' : '#f2c46a', k)]]); ell(ctx, x, y, R * 0.78, R * 0.66); ctx.fill(); ctx.restore();
  const ca = Math.cos(ang * 0.3), sa = Math.sin(ang * 0.3);
  ctx.save(); ctx.globalAlpha = 1 - k * 0.45;
  st.layers.forEach(l => drawDeco(ctx, l.id, x + (l.x * ca - l.y * sa) * R, y + (l.x * sa + l.y * ca) * R, R * 0.24 * (1 - k * 0.3), l.rot + ang * 0.3, l.v));
  ctx.restore();
}
function drawJeonDish(ctx, x, y, R) {
  drawRoundPlate(ctx, x, y, R * 1.1);
  stamp(ctx, 'kj:soy', 100, 2.4, whSauceBowl('#2a1408', '#6b3a1e'), x + R * 0.82, y + R * 0.62, R * 0.24);   // 간장 종지
}
function drawJeonPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawJeonDish(ctx, x, y, R);
  jeonCake(ctx, x - R * 0.08, y, R * 0.8, st.bake == null ? 1 : st.bake, jeonIds(st));
  st.toppings.forEach(p => drawDeco(ctx, p.id, x - R * 0.08 + p.x * R * 0.55, y + p.y * R * 0.45, R * 0.15, p.rot, p.v));
}

// ── 계란말이: 달걀물에 재료 → 휘휘 풀기 → 네모 팬에 붓기 → 콕콕 돌돌 말기 → 썰기 → 케첩 그림 ──
function drawEggBowl(ctx, st, x, y, R, k, ang) {
  drawMixBowl(ctx, x, y, R);
  ctx.save(); ell(ctx, x, y, R * 0.78, R * 0.66); ctx.clip();
  ctx.fillStyle = rg(ctx, x - R * 0.2, y - R * 0.2, 0, x, y, R * 0.8, [[0, mixHex('#fff6d6', '#fff1a0', k)], [1, mixHex('#f6e7b8', '#f6c22a', k)]]); ctx.fillRect(x - R, y - R, R * 2, R * 2);
  if (k < 1) {   // 풀기 전: 동그란 노른자 세 개
    ctx.globalAlpha = 1 - k; const ca = Math.cos(ang * 0.3), sa = Math.sin(ang * 0.3);
    [[-0.28, -0.12], [0.24, -0.05], [0, 0.26]].forEach(([a, b]) => { const px = x + (a * ca - b * sa) * R, py = y + (a * sa + b * ca) * R; ctx.fillStyle = rg(ctx, px - R * 0.05, py - R * 0.05, 0, px, py, R * 0.17, [[0, '#ffe08a'], [0.6, '#fbbf24'], [1, '#e8930a']]); ell(ctx, px, py, R * 0.16, R * 0.15); ctx.fill(); gloss(ctx, px - R * 0.05, py - R * 0.05, R * 0.05, R * 0.03, 0.8); });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  const ca = Math.cos(ang * 0.3), sa = Math.sin(ang * 0.3);
  st.layers.forEach(l => drawDeco(ctx, l.id, x + (l.x * ca - l.y * sa) * R, y + (l.x * sa + l.y * ca) * R, R * 0.2, l.rot + ang * 0.3, l.v));
}
function drawSquarePan(ctx, x, y, R, hot) {
  const w = R * 1.9, h = R * 1.35;
  ctx.save();
  if (hot) { ctx.fillStyle = rg(ctx, x, y, R * 0.6, x, y, R * 1.4, [[0, 'rgba(255,120,40,0.4)'], [1, 'rgba(255,120,40,0)']]); ell(ctx, x, y, R * 1.4, R * 1.15); ctx.fill(); }
  shadowOn(ctx, R * 0.12, R * 0.05, 'rgba(30,20,10,0.4)');
  ctx.fillStyle = lg(ctx, 0, y - R * 0.08, 0, y + R * 0.08, [[0, '#4b4f57'], [1, '#1f2227']]); ctx.beginPath(); ctx.roundRect(x - w / 2 - R * 0.85, y - R * 0.08, R * 0.95, R * 0.16, R * 0.08); ctx.fill();
  ctx.fillStyle = lg(ctx, x - w / 2, y - h / 2, x + w / 2, y + h / 2, [[0, '#6b7280'], [0.5, '#374151'], [1, '#1f2937']]); ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, R * 0.12); ctx.fill(); shadowOff(ctx);
  const p = { x0: x - w / 2 + R * 0.08, y0: y - h / 2 + R * 0.08, w: w - R * 0.16, h: h - R * 0.16 };
  ctx.fillStyle = rg(ctx, x - R * 0.3, y - R * 0.3, 0, x, y, R, [[0, '#4a4f58'], [0.7, '#2b2f36'], [1, '#202329']]); ctx.beginPath(); ctx.roundRect(p.x0, p.y0, p.w, p.h, R * 0.07); ctx.fill();
  ctx.restore();
  return p;
}
// 팬 위 달걀 지단 (위에서): 왼쪽부터 너비 w 만큼 (W = 다 폈을 때 너비, 재료 자리를 고정하려고)
function eggSheet(ctx, x0, y0, w, h, cook, ids, W) {
  if (w <= 1) return;
  ctx.save();
  ctx.fillStyle = lg(ctx, 0, y0, 0, y0 + h, [[0, mixHex('#fff0a0', '#ffe066', cook)], [1, mixHex('#ffd23a', '#f5b81c', cook)]]);
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, Math.min(w, h) * 0.12); ctx.fill();
  ctx.save(); ctx.clip();
  const q = rng(2601); ids.forEach(id => { for (let i = 0; i < 5; i++) { const px = x0 + q() * W, py = y0 + h * 0.1 + q() * h * 0.8, rot = q() * TAU; if (px < x0 + w) drawDeco(ctx, id, px, py, h * 0.08, rot, i); } });
  if (cook > 0.4) speckle(ctx, 2611, 24, x0, y0, x0 + W, y0 + h, h * 0.01, h * 0.03, [`rgba(220,140,30,${(cook - 0.4) * 0.6})`]);
  if (cook < 0.6) gloss(ctx, x0 + w * 0.3, y0 + h * 0.3, w * 0.25, h * 0.06, 0.5 * (1 - cook));
  ctx.restore(); ctx.restore();
}
// 돌돌 만 계란말이 (위에서): 세로로 긴 둥근 막대
function eggRollTop(ctx, x, y, rw, h, layers) {
  ctx.save(); shadowOn(ctx, rw * 0.2, rw * 0.08);
  ctx.fillStyle = lg(ctx, x - rw / 2, 0, x + rw / 2, 0, [[0, '#f2b81c'], [0.4, '#ffe066'], [1, '#e8a512']]);
  ctx.beginPath(); ctx.roundRect(x - rw / 2, y - h / 2, rw, h, rw * 0.4); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(200,130,20,0.45)'; ctx.lineWidth = Math.max(1, rw * 0.04);
  for (let i = 1; i <= layers; i++) { const xx = x - rw / 2 + rw * i / (layers + 1); ctx.beginPath(); ctx.moveTo(xx, y - h / 2 + rw * 0.2); ctx.lineTo(xx, y + h / 2 - rw * 0.2); ctx.stroke(); }
  gloss(ctx, x - rw * 0.15, y - h * 0.2, rw * 0.1, h * 0.2, 0.5);
  ctx.restore();
}
// 도마 위 계란말이 (옆으로 눕힘): n 번 썰면 조각 사이가 벌어진다
function eggLog(ctx, x, y, w, h, n, gap) {
  const sw = w / (n + 1);
  for (let i = 0; i <= n; i++) {
    const x0 = -w / 2 + i * sw, off = (i - n / 2) * gap;
    ctx.save(); ctx.translate(x + off, y); ctx.beginPath(); ctx.rect(x0 - 1, -h, sw + 2, h * 2); ctx.clip();
    shadowOn(ctx, h * 0.15, h * 0.06);
    ctx.fillStyle = lg(ctx, 0, -h / 2, 0, h / 2, [[0, '#ffe680'], [0.5, '#ffd23a'], [1, '#e8a512']]); ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.42); ctx.fill(); shadowOff(ctx);
    ctx.strokeStyle = 'rgba(200,130,20,0.35)'; ctx.lineWidth = Math.max(1, h * 0.03); [-0.18, 0.14].forEach(q => { ctx.beginPath(); ctx.moveTo(-w / 2 + h * 0.3, q * h); ctx.lineTo(w / 2 - h * 0.3, q * h + h * 0.02); ctx.stroke(); });
    gloss(ctx, -w * 0.1, -h * 0.25, w * 0.3, h * 0.06, 0.5);
    ctx.restore();
    if (n > 0 && i > 0) { ctx.save(); ctx.translate(x + off, y); ctx.fillStyle = '#fff6c0'; ctx.fillRect(x0, -h * 0.4, Math.max(1.5, w * 0.012), h * 0.8); ctx.restore(); }
  }
}
// 썬 계란말이 단면: 노란 네모 + 돌돌 무늬 + 콕콕 재료
function eggSlice(ctx, x, y, s, ids, seed) {
  ctx.save(); ctx.translate(x, y); shadowOn(ctx, s * 0.15, s * 0.06);
  ctx.fillStyle = rg(ctx, -s * 0.2, -s * 0.2, 0, 0, 0, s * 0.8, [[0, '#fff3a8'], [0.7, '#ffd84a'], [1, '#f0b21c']]);
  ctx.beginPath(); ctx.roundRect(-s * 0.55, -s * 0.42, s * 1.1, s * 0.84, s * 0.32); ctx.fill(); shadowOff(ctx);
  ctx.strokeStyle = 'rgba(214,140,20,0.7)'; ctx.lineWidth = Math.max(1, s * 0.04); ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.3, rr = s * 0.04 + i / 40 * s * 0.34; const px = Math.cos(a) * rr * 1.3, py = Math.sin(a) * rr; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.stroke();
  const q = rng(seed); ids.slice(0, 3).forEach(id => { ctx.fillStyle = kbCol(id)[0]; for (let i = 0; i < 3; i++) { ell(ctx, (q() - 0.5) * s * 0.8, (q() - 0.5) * s * 0.55, s * 0.055, s * 0.04, q() * 3); ctx.fill(); } });
  ctx.restore();
}
function drawGmPlate(ctx, st, x, y, R, t, opts = {}) {
  if (!opts.noPlate) drawOvalPlate(ctx, x, y, R * 1.35, R * 0.85);
  const ids = jeonIds(st);
  stamp(ctx, 'gm:lettuce', 110, 2.4, whLettuce, x - R * 1.02, y - R * 0.18, R * 0.38, -0.4);
  for (let i = 0; i <= GM_CUTS; i++) eggSlice(ctx, x + (i - GM_CUTS / 2) * R * 0.45 + R * 0.08, y + Math.sin(i * 1.3) * R * 0.05, R * 0.56, ids, 2701 + i);
  drawStrokes(ctx, st.strokes, x, y, R);
  st.toppings.forEach(p => drawDeco(ctx, p.id, x + p.x * R * 0.9, y + p.y * R * 0.6, R * 0.15, p.rot, p.v));
}

// ── 소다팝: 색깔 시럽 → 치익 소다 붓기 → 톡 누르면 뽀글뽀글 + 얼음·과일 ──
const sodaGeom = (x, y, R) => ({ top: y - R * 0.85, bot: y + R * 0.62, tw: R * 0.46, bw: R * 0.36 });
function sodaPath(ctx, g, x) { ctx.beginPath(); ctx.moveTo(x - g.tw, g.top); ctx.lineTo(x - g.bw, g.bot); ctx.lineTo(x + g.bw, g.bot); ctx.lineTo(x + g.tw, g.top); ctx.closePath(); }
const sodaLevel = (st) => { const n = st.layers.length, f = st.fillK || 0; return (0.1 * n * (1 - f) + 0.86 * f) * (st.drinkK == null ? 1 : st.drinkK); };
function iceCube(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = 'rgba(235,248,255,0.72)'; ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, s * 0.2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(1, s * 0.07); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.18, s * 0.35);
  ctx.restore();
}
function sodaBottle(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); shadowOn(ctx, s * 0.1, s * 0.04);
  ctx.fillStyle = lg(ctx, -s * 0.3, 0, s * 0.3, 0, [[0, 'rgba(110,190,225,0.95)'], [0.5, 'rgba(205,242,255,0.95)'], [1, 'rgba(85,165,205,0.95)']]);
  ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.9); ctx.lineTo(s * 0.1, -s * 0.9); ctx.lineTo(s * 0.1, -s * 0.55); ctx.quadraticCurveTo(s * 0.3, -s * 0.45, s * 0.3, -s * 0.2); ctx.lineTo(s * 0.3, s * 0.6);
  ctx.quadraticCurveTo(s * 0.3, s * 0.7, s * 0.2, s * 0.7); ctx.lineTo(-s * 0.2, s * 0.7); ctx.quadraticCurveTo(-s * 0.3, s * 0.7, -s * 0.3, s * 0.6); ctx.lineTo(-s * 0.3, -s * 0.2); ctx.quadraticCurveTo(-s * 0.3, -s * 0.45, -s * 0.1, -s * 0.55); ctx.closePath(); ctx.fill(); shadowOff(ctx);
  ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.roundRect(-s * 0.3, 0, s * 0.6, s * 0.3, s * 0.04); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = `${Math.max(8, Math.round(s * 0.17))}px ${JUA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('소다', 0, s * 0.16);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.15); ctx.lineTo(-s * 0.2, s * 0.5); ctx.stroke();
  ctx.restore();
}
function drawSoda(ctx, st, x, y, R, t, opts = {}) {
  const g = sodaGeom(x, y, R), H = g.bot - g.top;
  if (!opts.noPlate) drawCoaster(ctx, x, g.bot, R);
  const cols = st.layers.map(l => SYRUP_COL[l.id] || '#ff3d6e'), fill = st.fillK || 0, lvl = sodaLevel(st), yTop = g.bot - H * lvl;
  ctx.save(); sodaPath(ctx, g, x); ctx.clip();
  if (cols.length && lvl > 0.005) {
    if (fill <= 0) cols.forEach((c, i) => { const yb = g.bot - H * 0.1 * i; ctx.fillStyle = lg(ctx, x - g.tw, 0, x + g.tw, 0, [[0, shadeA(c, -0.2, 0.92)], [0.4, hexA(c, 0.92)], [1, shadeA(c, -0.3, 0.92)]]); ctx.fillRect(x - g.tw, yb - H * 0.1, g.tw * 2, H * 0.1 + 1); });
    else {
      const gr = ctx.createLinearGradient(0, g.bot, 0, yTop);
      cols.forEach((c, i) => { const p = cols.length === 1 ? 0 : i / (cols.length - 1); gr.addColorStop(p * 0.8, shadeA(c, 0.2 * p * fill, 0.92 - 0.12 * p * fill)); });
      gr.addColorStop(1, shadeA(cols[cols.length - 1], 0.4 * fill, 0.8));
      ctx.fillStyle = gr; ctx.fillRect(x - g.tw, yTop, g.tw * 2, g.bot - yTop + 1);
      ctx.lineWidth = Math.max(1, R * 0.01);
      for (let i = 0; i < 24; i++) {   // 기포가 보글보글 올라간다
        const ph = (t * 0.45 + i * 0.137) % 1, bx = x + (((i * 53) % 17) / 17 - 0.5) * g.bw * 1.7 + Math.sin(t * 3 + i) * R * 0.012, by = g.bot - R * 0.03 - (g.bot - R * 0.03 - yTop) * ph, br = R * (0.012 + (i % 3) * 0.007);
        ctx.strokeStyle = `rgba(255,255,255,${0.85 * fill})`; ell(ctx, bx, by, br, br); ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,255,255,${0.7 * fill})`; ctx.fillRect(x - g.tw, yTop - H * 0.012, g.tw * 2, H * 0.025);   // 거품 띠
    }
  }
  for (let i = 0; i < (st.ice || 0); i++) iceCube(ctx, x + (i - 1) * R * 0.22, Math.max(yTop, g.top + R * 0.05) + R * 0.1 + (i % 2) * R * 0.05, R * 0.2, i * 0.5 - 0.3);
  ctx.restore();
  // 톡 누르면 뽀글뽀글 터지는 거품
  if (st.wob != null && t - st.wob < 1 && fill > 0 && lvl > 0.05) {
    const ph = clamp01(t - st.wob); ctx.save(); ctx.lineWidth = Math.max(1, R * 0.012);
    for (let i = 0; i < 12; i++) { const q = clamp01(ph * (1.2 + (i % 4) * 0.25)), bx = x + (((i * 37) % 11) / 11 - 0.5) * g.tw * 1.6 + Math.sin(i * 2 + ph * 6) * R * 0.03, by = yTop - q * R * (0.25 + (i % 3) * 0.12), br = R * (0.02 + (i % 3) * 0.01); ctx.strokeStyle = `rgba(255,255,255,${0.95 * (1 - q)})`; ell(ctx, bx, by, br, br); ctx.stroke(); }
    ctx.restore();
  }
  // 빨대
  if (opts.straw !== false && fill >= 1) {
    const sx0 = x + R * 0.05, sy0 = g.bot - R * 0.25, sx1 = x + R * 0.42, sy1 = g.top - R * 0.5;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = R * 0.075; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke();
    ctx.setLineDash([R * 0.07, R * 0.07]); ctx.lineCap = 'butt'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = R * 0.06; ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  }
  // 유리컵
  ctx.save();
  ctx.fillStyle = 'rgba(220,240,255,0.16)'; sodaPath(ctx, g, x); ctx.fill();
  ctx.strokeStyle = 'rgba(150,175,200,0.9)'; ctx.lineWidth = Math.max(1.5, R * 0.03); sodaPath(ctx, g, x); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = R * 0.045; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - g.tw * 0.75, g.top + R * 0.12); ctx.lineTo(x - g.bw * 0.75, g.bot - R * 0.12); ctx.stroke();
  ctx.strokeStyle = 'rgba(150,175,200,0.9)'; ctx.lineWidth = Math.max(1.5, R * 0.03); ell(ctx, x, g.top, g.tw, R * 0.06); ctx.stroke();
  ctx.restore();
  const ty = g.top - R * 0.05;
  if (st.whip) { ctx.save(); shadowOn(ctx, R * 0.06, R * 0.02); [[-0.22, 0, 0.16], [0.22, 0, 0.16], [0, -0.04, 0.2], [0, -0.17, 0.14], [0.05, -0.27, 0.08]].forEach(([a, b, r]) => { ctx.fillStyle = rg(ctx, x + a * R - r * R * 0.3, ty + b * R - r * R * 0.3, 0, x + a * R, ty + b * R, r * R, [[0, '#ffffff'], [1, '#efe8dc']]); ell(ctx, x + a * R, ty + b * R, r * R, r * R * 0.8); ctx.fill(); }); shadowOff(ctx); ctx.restore(); }
  st.toppings.forEach(p => drawDeco(ctx, p.id, x + p.x * g.tw * 0.8, ty - (st.whip ? R * 0.14 : 0), R * 0.2, p.rot * 0.4, p.v));
}

// ── 새 손님: 고슴도치·문어·양 ──
// 부채꼴로 삐죽삐죽 가시 (cx,cy 가운데, a0→a1 각도, len 가시 길이)
function spikeFan(ctx, cx, cy, rx, ry, n, a0, a1, len, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy);
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n, am = a + (a1 - a0) / n / 2;
    ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    if (i < n) ctx.lineTo(cx + Math.cos(am) * (rx + len), cy + Math.sin(am) * (ry + len));
  }
  ctx.closePath(); ctx.fill();
}
function drawHedgehog(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const wig = Math.sin(t * 2) * 0.03 + (happy ? Math.sin(t * 9) * 0.03 : 0);
  spikeFan(ctx, 0, -S * 0.48, S * 0.38, S * 0.42, 18, Math.PI * 0.88 + wig, Math.PI * 2.12 + wig, S * 0.15, '#5e3f26');
  spikeFan(ctx, 0, -S * 0.48, S * 0.33, S * 0.37, 18, Math.PI * 0.92 - wig, Math.PI * 2.08 - wig, S * 0.1, '#8a6240');
  sitBody(ctx, S, t, happy, { body: '#ecd0a8', dark: '#cfa77a', belly: '#fbeedd', paw: '#f2c6b0', line: '#a07850' });
  const hy = -S * 0.74;
  ctx.fillStyle = rg(ctx, -S * 0.06, hy - S * 0.08, S * 0.03, 0, hy, S * 0.3, [[0, '#fbe6c6'], [1, '#e0b688']]);
  ell(ctx, 0, hy, S * 0.26, S * 0.23); ctx.fill(); ctx.strokeStyle = '#a07850'; ctx.lineWidth = lw(S); ctx.stroke();
  [-1, 1].forEach(k => { ctx.fillStyle = '#e0b688'; ell(ctx, k * S * 0.2, hy - S * 0.15, S * 0.06, S * 0.055); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#f5b5a8'; ell(ctx, k * S * 0.2, hy - S * 0.15, S * 0.032, S * 0.03); ctx.fill(); });
  spikeFan(ctx, 0, hy - S * 0.05, S * 0.18, S * 0.14, 9, Math.PI * 1.12, Math.PI * 1.88, S * 0.09, '#7a5434');   // 앞머리 가시
  ctx.fillStyle = '#fbeedd'; ell(ctx, 0, hy + S * 0.09, S * 0.1, S * 0.075); ctx.fill();
  friendlyEyes(ctx, S, hy, t, 0.095);
  ctx.fillStyle = '#2a1a10'; ell(ctx, 0, hy + S * 0.055, S * 0.035, S * 0.028); ctx.fill();
  ctx.fillStyle = '#ffffff'; ell(ctx, -S * 0.01, hy + S * 0.047, S * 0.01, S * 0.007); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.125, '#7a5434', mouth);
  blush(ctx, S, hy, 0.17, 0.38);
  ctx.restore();
}
function drawOctopus(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const col = '#f27a8a', dark = '#d9566a', light = '#ffb3bd';
  // 다리 (뒤쪽 셋 먼저, 앞쪽 셋 나중에): 끝이 돌돌 말리고 빨판
  [1, 3, 5, 0, 2, 4].forEach(i => {
    const k = (i - 2.5) / 2.5, x0 = k * S * 0.2, wave = Math.sin(t * 2.4 + i * 1.1) * S * 0.035 * (happy ? 2 : 1);
    const x1 = k * S * 0.44 + wave, y1 = -S * 0.06, cxp = k * S * 0.18 - wave, back = i % 2 === 1;
    ctx.strokeStyle = back ? dark : col; ctx.lineWidth = S * (back ? 0.1 : 0.115); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, -S * 0.5); ctx.quadraticCurveTo(cxp, -S * 0.15, x1, y1); ctx.stroke();
    const sgn = k < 0 ? -1 : 1; ctx.lineWidth = S * 0.05; ctx.beginPath(); ctx.arc(x1 + sgn * S * 0.045, y1 - S * 0.02, S * 0.045, Math.PI * 0.5 - sgn * 0.3, Math.PI * 0.5 + sgn * (Math.PI + 0.6), sgn < 0); ctx.stroke();
    if (!back) { ctx.fillStyle = light; for (let j = 1; j <= 3; j++) { const q = j / 4, px = (1 - q) * (1 - q) * x0 + 2 * (1 - q) * q * cxp + q * q * x1, py = (1 - q) * (1 - q) * (-S * 0.5) + 2 * (1 - q) * q * (-S * 0.15) + q * q * y1; ell(ctx, px - sgn * S * 0.025, py, S * 0.018, S * 0.014); ctx.fill(); } }
  });
  // 동그란 머리
  ctx.fillStyle = rg(ctx, -S * 0.1, -S * 0.98, S * 0.05, 0, -S * 0.8, S * 0.45, [[0, light], [0.6, col], [1, dark]]);
  ctx.beginPath(); ctx.ellipse(0, -S * 0.8, S * 0.36, S * 0.4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c0485c'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = 'rgba(255,222,228,0.6)'; [[-0.18, -1.0, 0.05], [0.15, -1.05, 0.04], [0.23, -0.9, 0.03], [-0.25, -0.86, 0.03]].forEach(([a, b, r]) => { ell(ctx, a * S, b * S, r * S, r * S * 0.9); ctx.fill(); });
  gloss(ctx, -S * 0.13, -S * 1.02, S * 0.1, S * 0.05, 0.5, -0.5);
  friendlyEyes(ctx, S, -S * 0.74, t, 0.11);
  // 쪽 내민 동그란 입
  if (mouth > 0.05) smileMouth(ctx, S, -S * 0.6, '#9b2c40', mouth);
  else { const pk = happy ? 1 + Math.sin(t * 8) * 0.12 : 1; ctx.fillStyle = dark; ell(ctx, 0, -S * 0.6, S * 0.05 * pk, S * 0.04 * pk); ctx.fill(); ctx.fillStyle = '#9b2c40'; ell(ctx, 0, -S * 0.6, S * 0.025 * pk, S * 0.02 * pk); ctx.fill(); }
  blush(ctx, S, -S * 0.74, 0.2, 0.4);
  ctx.restore();
}
function drawSheep(ctx, S, t, happy, mouth = 0) {
  ctx.save();
  const puff = (x, y, r) => { ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.3, 0, x, y, r, [[0, '#ffffff'], [1, '#ebe5da']]); ell(ctx, x, y, r, r); ctx.fill(); ctx.strokeStyle = '#d8cfc2'; ctx.lineWidth = lw(S, 0.006); ctx.stroke(); };
  // 몸 둘레 몽글몽글 털 (몸 뒤로 삐져나옴)
  for (let i = 0; i < 12; i++) { const a = Math.PI * (0.85 + i / 11 * 1.3); puff(Math.cos(a) * S * 0.35, -S * 0.32 + Math.sin(a) * S * 0.33, S * 0.1); }
  sitBody(ctx, S, t, happy, { body: '#ffffff', dark: '#ece6dc', belly: '#fbf8f3', paw: '#5b4a42', line: '#d3c9bc', arm: '#f6f2ec' });
  const hy = -S * 0.76;
  [-1, 1].forEach(k => { ctx.save(); ctx.translate(k * S * 0.17, hy - S * 0.02); ctx.rotate(k * (0.35 + Math.sin(t * 2 + k) * 0.08)); ctx.fillStyle = '#6b5a50'; ell(ctx, k * S * 0.07, 0, S * 0.09, S * 0.045); ctx.fill(); ctx.fillStyle = '#f2b8b0'; ell(ctx, k * S * 0.07, 0, S * 0.055, S * 0.022); ctx.fill(); ctx.restore(); });
  ctx.fillStyle = rg(ctx, -S * 0.05, hy - S * 0.06, S * 0.02, 0, hy, S * 0.24, [[0, '#8a7468'], [1, '#5b4a42']]); ell(ctx, 0, hy + S * 0.02, S * 0.17, S * 0.2); ctx.fill();
  [[-0.13, -0.16, 0.08], [0, -0.21, 0.09], [0.13, -0.16, 0.08], [-0.06, -0.12, 0.07], [0.06, -0.12, 0.07]].forEach(([a, b, r]) => puff(a * S, hy + b * S, r * S));   // 머리 위 털뭉치
  const blink = t % 4.1 < 0.12;
  [-1, 1].forEach(k => {
    const ex = k * S * 0.07, ey = hy + S * 0.01;
    if (blink) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = S * 0.014; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, ey, S * 0.03, 0.2, Math.PI - 0.2); ctx.stroke(); return; }
    ctx.fillStyle = '#ffffff'; ell(ctx, ex, ey, S * 0.04, S * 0.043); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ell(ctx, ex + k * S * 0.006, ey + S * 0.006, S * 0.025, S * 0.03); ctx.fill();
    ctx.fillStyle = '#ffffff'; ell(ctx, ex - S * 0.008, ey - S * 0.008, S * 0.009, S * 0.009); ctx.fill();
  });
  ctx.fillStyle = '#3b2c26'; ell(ctx, 0, hy + S * 0.1, S * 0.032, S * 0.02); ctx.fill();
  smileMouth(ctx, S, hy + S * 0.15, '#f3e9e0', mouth);
  blush(ctx, S, hy + S * 0.03, 0.12, 0.45);
  ctx.restore();
}
Object.assign(GUEST_FN, { hedgehog: drawHedgehog, octopus: drawOctopus, sheep: drawSheep });

// ── 새 손님: 자전거 타는 펠리컨 (자전거는 옆에서 본 모습, 펠리컨은 앞을 보고 안장에 앉아 손잡이를 잡음) ──
// move: 0~1 (들어오는 중이면 바퀴·페달이 돈다). 바퀴 아래쪽 절반은 식당에서는 카운터에 가려진다
function drawPelican(ctx, S, t, happy, mouth = 0, move = 0) {
  ctx.save();
  const spin = (move > 0.01 ? t * 14 : happy ? t * 5 : 0), frame = '#2bb3a3', frameD = '#1b8679', R = S * 0.2;
  const wheel = (x) => {
    ctx.strokeStyle = '#2d3142'; ctx.lineWidth = S * 0.045; ctx.beginPath(); ctx.arc(x, -R, R, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#c9ced8'; ctx.lineWidth = Math.max(1, S * 0.008); for (let i = 0; i < 6; i++) { const a = spin + i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(x, -R); ctx.lineTo(x + Math.cos(a) * R * 0.88, -R + Math.sin(a) * R * 0.88); ctx.stroke(); }
    ctx.fillStyle = '#8a92a6'; ell(ctx, x, -R, S * 0.025, S * 0.025); ctx.fill();
  };
  wheel(-S * 0.36); wheel(S * 0.36);
  const P = (x, y) => [x * S, y * S], line = (pts, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S))); ctx.stroke(); };
  line([[-0.36, -0.2], [0, -0.17], [-0.1, -0.44], [0.25, -0.46], [0, -0.17]], S * 0.04, frame); line([[-0.36, -0.2], [-0.1, -0.44]], S * 0.034, frameD); line([[0.36, -0.2], [0.27, -0.56]], S * 0.04, frame);   // 뼈대 · 앞 포크
  line([[0.22, -0.6], [0.3, -0.58], [0.36, -0.62]], S * 0.032, '#3b4256');   // 손잡이
  ctx.fillStyle = '#3b4256'; ell(ctx, -S * 0.1, -S * 0.46, S * 0.09, S * 0.03); ctx.fill();   // 안장
  // 몸 (하얀 깃털, 안장 위)
  const breathe = 1 + Math.sin(t * 2) * 0.012, by = -S * 0.66;
  ctx.fillStyle = rg(ctx, -S * 0.08, by - S * 0.1, S * 0.04, 0, by, S * 0.32, [[0, '#ffffff'], [1, '#dfe3ea']]); ell(ctx, 0, by, S * 0.27 * breathe, S * 0.26); ctx.fill(); ctx.strokeStyle = '#b8bfcc'; ctx.lineWidth = lw(S); ctx.stroke();
  // 다리 → 페달 (페달은 크랭크를 따라 돈다)
  [0, Math.PI].forEach((o, k) => {
    const a = spin + o, px = Math.cos(a) * S * 0.07, py = -S * 0.17 + Math.sin(a) * S * 0.07, hx = (px >= 0 ? 0.1 : -0.1) * S, hy = by + S * 0.2; void k;
    line([[0, -0.17], [px / S, py / S]], S * 0.022, '#8a92a6');
    ctx.strokeStyle = '#f39a2b'; ctx.lineWidth = S * 0.03; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + px) / 2 + Math.sign(hx) * S * 0.07, (hy + py) / 2, px, py); ctx.stroke();
    ctx.fillStyle = '#f39a2b'; ctx.beginPath(); ctx.moveTo(px - S * 0.03, py + S * 0.012); ctx.lineTo(px + S * 0.05, py - S * 0.012); ctx.lineTo(px + S * 0.05, py + S * 0.03); ctx.closePath(); ctx.fill();
  });
  // 날개: 오른쪽 날개는 손잡이를, 왼쪽 날개는 기쁠 때 흔든다
  const wing = (k, ang, len) => { ctx.save(); ctx.translate(k * S * 0.22, by - S * 0.08); ctx.rotate(ang); ctx.fillStyle = lg(ctx, 0, 0, 0, len, [[0, '#f3f5f8'], [0.75, '#d5dae3'], [1, '#3b4256']]); ell(ctx, 0, len * 0.5, S * 0.075, len * 0.55); ctx.fill(); ctx.strokeStyle = '#b8bfcc'; ctx.lineWidth = Math.max(1, S * 0.008); ctx.stroke(); ctx.restore(); };
  wing(1, -1.05, S * 0.26); wing(-1, happy ? 2.5 + Math.sin(t * 10) * 0.35 : 0.45, S * 0.24);
  // 앞 바구니 + 물고기
  ctx.save(); ctx.translate(...P(0.46, -0.5));
  const fy = Math.sin(t * 3) * S * 0.012; ctx.save(); ctx.translate(0, -S * 0.08 + fy); ctx.rotate(-0.7);   // 바구니에서 삐죽 나온 물고기
  ctx.fillStyle = '#4fa8e0'; ctx.beginPath(); ctx.moveTo(S * 0.08, 0); ctx.lineTo(S * 0.15, -S * 0.05); ctx.lineTo(S * 0.15, S * 0.05); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lg(ctx, 0, -S * 0.05, 0, S * 0.05, [[0, '#7ec8f0'], [1, '#dff2fc']]); ell(ctx, 0, 0, S * 0.1, S * 0.05); ctx.fill(); ctx.strokeStyle = '#3a8cc4'; ctx.lineWidth = Math.max(1, S * 0.007); ctx.stroke();
  ctx.fillStyle = '#ffffff'; ell(ctx, -S * 0.055, -S * 0.01, S * 0.017, S * 0.017); ctx.fill(); ctx.fillStyle = '#1b1b1b'; ell(ctx, -S * 0.058, -S * 0.01, S * 0.009, S * 0.009); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#d99a52'; ctx.beginPath(); ctx.roundRect(-S * 0.1, -S * 0.06, S * 0.2, S * 0.12, S * 0.025); ctx.fill(); ctx.strokeStyle = '#a8692c'; ctx.lineWidth = Math.max(1, S * 0.008); ctx.stroke();
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-S * 0.1 + i * S * 0.05, -S * 0.06); ctx.lineTo(-S * 0.1 + i * S * 0.05, S * 0.06); ctx.stroke(); }
  ctx.restore();
  // 머리 + 헬멧
  const hy = -S * 0.98 + Math.sin(t * 1.6) * S * 0.008;
  ctx.fillStyle = '#ffffff'; ell(ctx, 0, hy + S * 0.13, S * 0.08, S * 0.1); ctx.fill();   // 목
  ctx.fillStyle = rg(ctx, -S * 0.05, hy - S * 0.06, S * 0.02, 0, hy, S * 0.2, [[0, '#ffffff'], [1, '#e7eaf0']]); ell(ctx, 0, hy, S * 0.19, S * 0.17); ctx.fill(); ctx.strokeStyle = '#b8bfcc'; ctx.lineWidth = lw(S); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, hy - S * 0.03, S * 0.195, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e0a93a'; ctx.stroke();
  ctx.fillStyle = '#ff8fa3'; [-0.08, 0, 0.08].forEach(x => { ctx.beginPath(); ctx.roundRect(x * S - S * 0.018, hy - S * 0.21, S * 0.036, S * 0.07, S * 0.018); ctx.fill(); });   // 헬멧 줄무늬
  friendlyEyes(ctx, S, hy + S * 0.02, t, 0.075);
  // 커다란 부리와 목주머니 (앞에서 보면 가슴 위로 길게 늘어짐). 입을 벌리면 위 부리가 들린다
  const op = mouth > 0.05 ? mouth * S * 0.06 : 0, bt = hy + S * 0.06;
  ctx.fillStyle = '#ffb27a'; ctx.beginPath(); ctx.moveTo(-S * 0.06, bt + op * 0.3); ctx.quadraticCurveTo(-S * 0.1, bt + S * 0.24, 0, bt + S * 0.34 + op); ctx.quadraticCurveTo(S * 0.1, bt + S * 0.24, S * 0.06, bt + op * 0.3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e07a3e'; ctx.lineWidth = Math.max(1, S * 0.008); ctx.stroke();   // 목주머니
  if (op) { ctx.fillStyle = '#9b2c40'; ell(ctx, 0, bt + S * 0.06 + op * 0.5, S * 0.035, op * 0.6); ctx.fill(); }
  ctx.fillStyle = '#ffc94d'; ctx.beginPath(); ctx.moveTo(-S * 0.045, bt - S * 0.02); ctx.quadraticCurveTo(-S * 0.05, bt + S * 0.2 - op, 0, bt + S * 0.29 - op); ctx.quadraticCurveTo(S * 0.05, bt + S * 0.2 - op, S * 0.045, bt - S * 0.02); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#d99a1e'; ctx.stroke();   // 위 부리
  ctx.fillStyle = '#f08a24'; ell(ctx, 0, bt + S * 0.29 - op, S * 0.02, S * 0.016); ctx.fill();   // 부리 끝
  blush(ctx, S, hy + S * 0.02, 0.13, 0.4);
  ctx.restore();
}
Object.assign(GUEST_FN, { pelican: drawPelican });

// ─────────────────────────────── 화면 ───────────────────────────────
const makeGame = () => ({ order: shuffle(KITCHEN_GUESTS.map(g => g.id)), gi: 0, phase: 'arrive', menu: null, step: null, phaseT: 0, t: 0, st: newCook(), fly: [], parts: [], drag: null, paint: false, knife: null, happyUntil: 0, bites: [], tiles: [], L: null, lastRub: 0, timers: [] });
const newCook = () => ({ layers: [], topBread: null, toppings: [], sauceCv: null, sauceFull: 0, cov: new Set(), bake: 0, skewer: [], fruits: [], hasFav: false, favSaid: false,
  syrup: 0, rub: null, candles: [], scoops: [], cut: 0,
  fillK: null, press: 0, shapeK: 0, nori: 0, noodleT: null, fryK: 0, glaze: [null, null, null], glazeT: [], glazeN: 0,
  strokes: [], stir: 0, egg: 0, grill: 0, batter: null, cotton: 0, pleat: 0, sauceK: 0, sauce: null, sauceT: null, patty: false, twirl: 0, veg: [], cutVeg: [], beans: 1, milk: null, ice: 0, whip: 0, drinkK: null,
  coats: [], popN: 0, snow: 0, bean: 0, drizzle: 0, crack: 0, yolks: 1,
  wrap: [], patties: 0, coat: 0, chili: 0, cabbage: 0, wob: null, caramel: 0, custard: 0, cuke: [] });
// 손님 앞 음식 크기·높이, 먹을 때 부스러기 색, 먹는 방향
const SERVE_SC = { sandwich: 0.3, pizza: 0.27, skewer: 0.4, cake: 0.28, kimbap: 0.3, icecream: 0.17, juice: 0.24, cookie: 0.27, riceball: 0.3, ramen: 0.27, donut: 0.27,
  omurice: 0.25, hotdog: 0.27, cupcake: 0.28, cotton: 0.2, mandu: 0.27, tteokbokki: 0.27, burger: 0.3, spaghetti: 0.26, curry: 0.25, coffee: 0.3, popcorn: 0.24, bingsu: 0.25, bungeo: 0.27, friedegg: 0.27,
  goguma: 0.25, tteokgalbi: 0.26, oikimchi: 0.27, donkatsu: 0.24, jelly: 0.3, pudding: 0.3,
  bibimbap: 0.25, kimchijeon: 0.27, gyeranmari: 0.25, sodapop: 0.24 };
const SERVE_DY = { sandwich: 0.5, skewer: 0.25, pizza: -0.2, cake: 0.55, kimbap: 0.2, icecream: 1.25, juice: 0.62, cookie: -0.2, riceball: 0.5, ramen: -0.2, donut: -0.2,
  omurice: -0.2, hotdog: -0.1, cupcake: 0.5, cotton: 0.85, mandu: -0.2, tteokbokki: -0.2, burger: 0.6, spaghetti: -0.2, curry: -0.2, coffee: 0.65, popcorn: 0.85, bingsu: 0.8, bungeo: -0.2, friedegg: -0.2,
  goguma: -0.2, tteokgalbi: -0.2, oikimchi: -0.2, donkatsu: -0.2, jelly: 0.45, pudding: 0.45,
  bibimbap: -0.2, kimchijeon: -0.2, gyeranmari: -0.2, sodapop: 0.62 };
const CRUMBS = { pizza: ['#e9b46a', '#d33a22', '#fcd34d'], skewer: ['#e11d48', '#84cc16', '#fbbf24'], cake: ['#ffffff', '#f2cd88', '#e11d48'], kimbap: ['#ffffff', '#1d281d', '#fde047'], icecream: ['#fffdf0', '#f9a8bf', '#d9a066'],
  cookie: ['#e3a35a', '#b8702e', '#5a3010'], riceball: ['#ffffff', '#1d281d', '#f6a3b0'], ramen: ['#f3d68a', '#e8742a', '#4caf50'], donut: ['#c9772f', '#f9a8d4', '#6b3a1e'],
  omurice: ['#ffd84d', '#c8102e', '#e0763a'], hotdog: ['#d08a3c', '#b04a20', '#e8343e'], cupcake: ['#ffffff', '#f2c27c', '#f9a8d4'], cotton: ['#f9a8d4', '#93c5fd', '#ffffff'], mandu: ['#fffaf0', '#efe5d0', '#8a4a22'],
  tteokbokki: ['#e0402e', '#ffffff', '#f0b26a'], burger: ['#d99a4e', '#5a2a10', '#86d057'], spaghetti: ['#f5dc98', '#e8452c', '#ffffff'], curry: ['#d9922c', '#ffffff', '#ffa24a'],
  popcorn: ['#fffaf0', '#fde68a', '#e3a33a'], bingsu: ['#ffffff', '#7a1f1f', '#e11d48'], bungeo: ['#e9a447', '#b8641e', '#5a1414'], friedegg: ['#ffffff', '#fbbf24', '#f59e0b'],
  goguma: ['#fcc84a', '#8c2c5c', '#ffe9a8'], tteokgalbi: ['#6e3412', '#f6b444', '#a0582a'], oikimchi: ['#c9e89a', '#d6301e', '#2e7d32'],
  donkatsu: ['#e3a44a', '#f6efe6', '#7a3a14'], jelly: ['#ff4f74', '#ffa21f', '#38bdf8'], pudding: ['#f8d26a', '#7a3a0e', '#ffffff'],
  bibimbap: ['#ffffff', '#e0502e', '#4caf50'], kimchijeon: ['#f0753a', '#c4501c', '#4caf50'], gyeranmari: ['#ffd84a', '#fff3a8', '#e8a512'], sodapop: ['#ffffff', '#38bdf8', '#ff4f74'] };
const BITE_FROM_TOP = { pizza: true, icecream: true, cookie: true, ramen: true, donut: true, omurice: true, hotdog: true, cotton: true, mandu: true, tteokbokki: true, spaghetti: true, curry: true, popcorn: true, bingsu: true, friedegg: true, goguma: true, tteokgalbi: true, oikimchi: true, donkatsu: true, bibimbap: true, kimchijeon: true, gyeranmari: true };
const DISH_NEW = ['juice', 'cookie', 'riceball', 'ramen', 'donut'];
const DISH_NEW3 = ['goguma', 'tteokgalbi', 'oikimchi', 'donkatsu', 'jelly', 'pudding', 'bibimbap', 'kimchijeon', 'gyeranmari', 'sodapop'];
const DISH_NEW2 = ['omurice', 'hotdog', 'cupcake', 'cotton', 'mandu', 'tteokbokki', 'burger', 'spaghetti', 'curry', 'coffee', 'popcorn', 'bingsu', 'bungeo', 'friedegg'];
// 손가락으로 그리는 단계, 빙글빙글 문지르는 단계 (값 = 다 채우려면 문질러야 하는 길이, R 배)
const DRAW_STEPS = { 'omurice:draw': true, 'hotdog:draw': true, 'cupcake:cream': true, 'friedegg:top': true, 'donkatsu:draw': true, 'gyeranmari:draw': true };
const STIR_STEPS = { 'cotton:spin': 18, 'mandu:roll': 6, 'tteokbokki:stir': 12, 'spaghetti:twirl': 10, 'curry:stir': 12, 'popcorn:shake': 16, 'bingsu:grind': 14, 'tteokgalbi:knead': 9, 'oikimchi:mix': 11, 'bibimbap:mix': 11, 'kimchijeon:knead': 9, 'gyeranmari:beat': 8 };
const EGG_TAPS = 3;   // 달걀을 몇 번 톡톡 쳐야 깨지나
const STROKE_MAX = 2500;   // 그림 점 최대 수
const tteokPanAt = (x, y, R) => ({ x: x + R * 0.25, y, r: R * 0.85, ir: R * 0.85 * 0.86 });
const tteokPan = (L) => tteokPanAt(L.cx, L.cy, L.R);

// 완성된 요리 그림 (유나마트 간식). 150×120 칸 가운데에 그린다
export const drawMenuDish = (ctx, menu) => { const [yk, size] = ICON_POS[menu]; drawFood(ctx, menu, SAMPLE[menu](), 75, 120 * yk, size, 0); };
// order { menu, guest } 가 있으면 유나마트 주문: 그 손님이 시킨 요리만 하고 다 되면 onDone
export default function KitchenGame({ audio, speak, order = null, onDone, onCancel }) {
  const canvasRef = useRef(null);
  // 게임 상태는 매 화면 바뀌므로 React 상태가 아닌 ref 에 두고(처음 effect 에서 만듦), 버튼에 필요한 것만 ui 로 옮긴다(sync)
  const G = useRef(null);
  const [ui, setUi] = useState({ phase: 'arrive', menu: null, step: null, n: 0, land: true, guest: KITCHEN_GUESTS[0].id });
  const sync = () => { const g = G.current, st = g.st; setUi({ phase: g.phase, menu: g.menu, step: g.step, n: st.layers.length + st.toppings.length + st.skewer.length + st.scoops.length + st.syrup + (st.noodleT != null ? 1 : 0) + st.glaze.filter(Boolean).length + st.strokes.length + (st.sauce ? 1 : 0) + st.ice + st.whip + (st.milk != null ? 1 : 0) + (st.chili || 0), land: g.L ? g.L.land : true, guest: g.order[g.gi], lyricK: g.lyricK ?? null }); };
  const later = (fn, ms) => { const g = G.current; const id = setTimeout(() => { g.timers = g.timers.filter(x => x !== id); fn(); }, ms); g.timers.push(id); };
  const say = (text) => { if (speak && text) speak(text); };
  const [leaving, setLeaving] = useState(false);   // 마트로 돌아가는 중
  const guest = () => GUEST_BY_ID[G.current.order[G.current.gi]];

  // ── 흐름 ──
  const arrive = () => {
    const g = G.current;
    g.phase = 'arrive'; g.phaseT = g.t; g.menu = null; g.step = null; g.st = newCook(); g.fly = []; g.bites = []; g.happyUntil = 0;
    if (guest().ride) [0, 80, 160, 420, 500, 580].forEach(ms => setTimeout(() => audio.playFreq(2350, 'sine', 0.07, 0.2), ms));   // 따르릉 따르릉
    else { audio.playXylophone(1318.5, 0.5); setTimeout(() => audio.playXylophone(1046.5, 0.5), 160); }
    say(VOICE.kitchenArrive(guest()));
    later(() => { if (g.phase === 'arrive') { g.phase = 'menu'; sync(); } }, 1000);
    sync();
  };
  useEffect(() => { G.current = makeGame(); if (order) { G.current.order = [order.guest]; chooseMenu(order.menu); } else arrive(); return () => { G.current.timers.forEach(clearTimeout); G.current.timers = []; }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const chooseMenu = (id) => {
    const g = G.current;
    g.menu = id; g.phase = 'cook'; g.st = newCook(); g.fly = []; g.phaseT = g.t;
    if (id === 'sandwich') g.step = 'stack';
    if (id === 'pizza') { g.step = 'sauce'; const cv = document.createElement('canvas'); cv.width = cv.height = 256; g.st.sauceCv = cv; }
    if (id === 'skewer') { g.step = 'cut'; g.st.fruits = MENU_BY_ID.skewer.items.map((f, i) => ({ id: f, i, cutT: null })); }
    if (id === 'cake') { g.step = 'cream'; g.st.rub = { cv: null, cov: new Set(), full: 0 }; }
    if (id === 'kimbap') { g.step = 'rice'; g.st.rub = { cv: null, cov: new Set(), full: 0 }; }
    if (id === 'icecream') g.step = 'scoop';
    if (id === 'juice') g.step = 'fill';
    if (id === 'cookie') g.step = 'cut';
    if (id === 'riceball') g.step = 'fill';
    if (id === 'ramen') g.step = 'water';
    if (id === 'donut') g.step = 'fry';
    if (id === 'omurice') g.step = 'fill';
    if (id === 'hotdog') g.step = 'grill';
    if (id === 'cupcake') { g.step = 'batter'; g.st.batter = 0; }
    if (id === 'cotton') g.step = 'sugar';
    if (id === 'mandu') g.step = 'roll';
    if (id === 'tteokbokki') g.step = 'sauce';
    if (id === 'burger') g.step = 'grill';
    if (id === 'spaghetti') g.step = 'boil';
    if (id === 'curry') { g.step = 'cut'; g.st.cutVeg = CURRY_VEG.map((v, i) => ({ id: v, i, cutT: null })); }
    if (id === 'coffee') { g.step = 'cup'; g.st.fillK = 0; }
    if (id === 'popcorn') g.step = 'fill';
    if (id === 'bingsu') g.step = 'grind';
    if (id === 'bungeo') g.step = 'batter';
    if (id === 'friedegg') { g.step = 'crack'; g.st.yolks = Math.random() < 0.25 ? 2 : 1; }   // 가끔 노른자가 두 개!
    if (id === 'goguma') { g.step = 'wrap'; g.st.wrap = [null, null, null]; }
    if (id === 'tteokgalbi') g.step = 'mix';
    if (id === 'oikimchi') { g.step = 'cut'; g.st.cuke = [null, null, null]; }
    if (id === 'donkatsu') g.step = 'dip';
    if (id === 'jelly') g.step = 'pour';
    if (id === 'pudding') g.step = 'caramel';
    if (id === 'bibimbap') g.step = 'add';
    if (id === 'kimchijeon') g.step = 'mix';
    if (id === 'gyeranmari') g.step = 'fill';
    if (id === 'sodapop') g.step = 'syrup';
    g.shakeOff = 0;
    g.sauce = null; g.stirP = null; g.drawing = false; g.stirAng = 0;
    audio.playPopSound();
    say(VOICE.kitchenMenu(MENU_BY_ID[id]));
    sync();
  };
  const trayIds = () => {
    const g = G.current, fav = guest().fav;
    if (g.phase !== 'cook') return [];
    if (`${g.menu}:${g.step}` === 'cookie:cut') return COOKIE_CUTTERS;
    if (`${g.menu}:${g.step}` === 'omurice:draw') return OMU_SAUCES;
    if (`${g.menu}:${g.step}` === 'popcorn:fill') return ['corn'];
    const k4 = `${g.menu}:${g.step}`;
    if (k4 === 'tteokgalbi:mix' || k4 === 'jelly:pour') return MENU_BY_ID[g.menu].items;
    if (k4 === 'tteokgalbi:top') return [...new Set([...TG_TOP, fav])];
    if (k4 === 'jelly:top') return [...new Set([...JELLY_TOP, fav])];
    if (['bibimbap:add', 'kimchijeon:mix', 'gyeranmari:fill'].includes(k4)) return [...new Set([...MENU_BY_ID[g.menu].items, fav])];
    if (k4 === 'sodapop:syrup') return MENU_BY_ID.sodapop.items;
    if (k4 === 'kimchijeon:top') return [...new Set([...JEON_TOP, fav])];
    if (k4 === 'sodapop:top') return [...new Set([...SODA_TOP, fav])];
    if (k4 === 'gyeranmari:draw') return [...new Set([...OMU_SAUCES, fav])];
    if (['goguma:top', 'oikimchi:add', 'donkatsu:draw', 'pudding:top'].includes(k4)) return [...new Set([...MENU_BY_ID[g.menu].items, fav])];
    if (`${g.menu}:${g.step}` === 'popcorn:flavor') return [...new Set([...MENU_BY_ID.popcorn.items.filter(i => i !== 'corn'), fav])];
    if (['sandwich:stack', 'pizza:top', 'skewer:stick', 'cake:deco', 'kimbap:fill', 'icecream:scoop', 'juice:fill', 'cookie:deco', 'riceball:fill', 'ramen:add', 'donut:glaze',
      'omurice:fill', 'hotdog:draw', 'cupcake:cream', 'cotton:sugar', 'mandu:fill', 'tteokbokki:add', 'burger:stack', 'spaghetti:top', 'curry:pot', 'coffee:add', 'bingsu:top', 'bungeo:fill', 'friedegg:top'].includes(`${g.menu}:${g.step}`)) return [...new Set([...MENU_BY_ID[g.menu].items, fav])];   // 좋아하는 재료가 이미 메뉴에 있으면(치즈·바나나 등) 한 칸만
    return [];
  };

  // 재료 넣기 (누르거나 끌어다 놓은 곳에서 날아간다)
  const addIngredient = (id, fx, fy, dropped) => {
    const g = G.current, L = g.L, st = g.st, gu = guest();
    if (!L) return;
    const land = (fn) => (k) => { fn(k); audio.playSnap(); sparkle(k.tx, k.ty, 6); sync(); };
    const pending = g.fly.length;
    // 그리는 단계에서 소스·크림을 누르면 그 색으로 바꿔 든다 (넣지 않음)
    if (SAUCE_IDS.includes(id) && DRAW_STEPS[`${g.menu}:${g.step}`]) { g.sauce = id; audio.playFreq(700, 'sine', 0.08, 0.3); say(VOICE.kitchenIng(id)); sync(); return; }
    if (g.menu === 'sandwich') {
      if (st.layers.length + pending >= SANDWICH_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      const geo = sandwichGeom(L.cx, L.cy, L.R);
      let top = geo.base - LAYER_TH.breadBottom * geo.w * 0.9;
      st.layers.forEach(l => { top -= (LAYER_TH[l.id] || 0.05) * geo.w * 0.9; });
      const tx = L.cx, ty = top - (LAYER_TH[id] || 0.05) * geo.w - geo.w * 0.15 - pending * 0.05 * geo.w;
      g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur: 0.42, done: land(() => st.layers.push({ id, dx: (Math.random() - 0.5) * 0.05, rot: (Math.random() - 0.5) * 0.04 })) });
    } else if (g.menu === 'pizza') {
      if (st.toppings.length >= PIZZA_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      scatterToppings(id, (fx - L.cx) / L.R, (fy - L.cy) / L.R, dropped).forEach((p, k) => {
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx + p.x * L.R, ty: L.cy + p.y * L.R, t0: g.t + k * 0.07, dur: 0.38, done: land(() => st.toppings.push(p)) });
      });
    } else if (g.menu === 'skewer') {
      const idx = st.skewer.length + pending;
      if (idx >= SKEWER_SLOTS) return;
      const geo = skewerGeom(L.cx, L.cy, L.R);
      g.fly.push({ id, kind: 'piece', x0: fx, y0: fy, tx: geo.first + idx * geo.gap, ty: geo.y, t0: g.t, dur: 0.4, done: land(() => { st.skewer.push({ id, rot: (Math.random() - 0.5) * 0.5 }); if (st.skewer.length >= SKEWER_SLOTS) later(finishCooking, 700); }) });
    } else if (g.menu === 'cake') {
      if (st.toppings.length + pending >= DECO_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      // 윗면(타원) 안 자리: 끌어다 놓았으면 그 근처
      const geo = cakeGeom(L.cx, L.cy, L.R);
      const cx0 = L.cx, cy0 = geo.topY, rx = geo.rx * 0.78, ry = geo.ry * 0.78;
      const p = decoSpot(id, (fx - cx0) / rx, (fy - cy0) / ry, dropped);
      g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: cx0 + p.x * rx, ty: cy0 + p.y * ry, t0: g.t, dur: 0.4, done: land(() => st.toppings.push(p)) });
    } else if (g.menu === 'kimbap') {
      if (st.layers.length + pending >= KIMBAP_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      const kg = kimbapGeom(L.cx, L.cy, L.R), i = st.layers.length + pending;
      g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx, ty: kg.ly0 + kg.lh * (0.86 - i * 0.1), t0: g.t, dur: 0.42, done: land(() => st.layers.push({ id, seed: Math.random() * 10 })) });
    } else if (g.menu === 'icecream') {
      const ig = iceGeom(L.cx, L.cy, L.R);
      if (ICE_FLAVORS.includes(id)) {
        const i = st.scoops.length + pending;
        if (i >= ICE_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx, ty: ig.sc(i), t0: g.t, dur: 0.42, done: land(() => { st.scoops.push(id); audio.playFreq(180, 'sine', 0.12, 0.4); }) });
      } else {
        if (st.toppings.length + pending >= DECO_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        const si = st.scoops.length - 1, sy = si < 0 ? ig.y0 : ig.sc(si);
        const list = id === 'sprinkles' ? [0, 1, 2] : [0];
        list.forEach(k => {
          const p = id === 'cherry' ? { x: (Math.random() - 0.5) * 0.3, y: si < 0 ? -0.3 : -0.78 } : { x: (Math.random() - 0.5) * 1.1, y: si < 0 ? -0.15 : -0.25 - Math.random() * 0.45 };
          Object.assign(p, { id, si, rot: (Math.random() - 0.5) * 1.2, v: Math.floor(Math.random() * 3) });
          g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx + p.x * ig.sr, ty: sy + p.y * ig.sr, t0: g.t + k * 0.06, dur: 0.4, done: land(() => st.toppings.push(p)) });
        });
      }
    } else if (g.menu === 'juice') {
      const i = st.layers.length + pending;
      if (i >= JUICE_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      const [tx, ty] = juiceSlot(blenderGeom(L.cx, L.cy, L.R), L.cx, L.R, i);
      g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur: 0.42, done: land(() => { st.layers.push({ id, rot: (Math.random() - 0.5) * 1.5 }); audio.playFreq(200, 'sine', 0.1, 0.4); }) });
    } else if (g.menu === 'cookie') {
      if (g.step === 'cut') {
        const i = st.layers.length + pending;
        if (i >= COOKIE_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        const [tx, ty] = cookieSlot(L.cx, L.cy, L.R, i);
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur: 0.42, done: land(() => { st.layers.push({ id, rot: (Math.random() - 0.5) * 0.4 }); audio.playFreq(260, 'triangle', 0.1, 0.4); }) });
      } else {
        if (st.toppings.length + pending >= DECO_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        const ci = Math.floor(Math.random() * st.layers.length), a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 0.45;
        const p = { id, ci, x: Math.cos(a) * d, y: Math.sin(a) * d, rot: (Math.random() - 0.5) * 1.2, v: Math.floor(Math.random() * 3) };
        const [cx, cy] = cookieSlot(L.cx, L.cy, L.R, ci);
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: cx + p.x * L.R * 0.29, ty: cy + p.y * L.R * 0.29, t0: g.t, dur: 0.4, done: land(() => st.toppings.push(p)) });
      }
    } else if (g.menu === 'riceball') {
      const i = st.layers.length + pending;
      if (i >= RB_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
      const [ox, oy] = RB_SPOTS[i % RB_SPOTS.length];
      g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx + ox * L.R, ty: rbBase(L.cy, L.R) - L.R * 0.52 + oy * L.R, t0: g.t, dur: 0.42, done: land(() => st.layers.push({ id })) });
    } else if (g.menu === 'ramen') {
      const rr = L.R * 0.95 * 0.86 * 0.72;
      if (id === 'noodle') {
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx, ty: L.cy, t0: g.t, dur: 0.42, done: land(() => { if (st.noodleT == null) { st.noodleT = g.t; audio.playNoise(0.6, 0.3, 600, 0.6); } }) });
      } else {
        if (st.toppings.length + pending >= DECO_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        const p = decoSpot(id, (fx - L.cx) / rr, (fy - L.cy) / rr, dropped);
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: L.cx + p.x * rr, ty: L.cy + p.y * rr, t0: g.t, dur: 0.4, done: land(() => { st.toppings.push(p); audio.playNoise(0.15, 0.2, 900, 0.6); }) });
      }
    } else if (g.menu === 'donut') {
      if (DONUT_GLAZES.includes(id)) {
        const di = st.glazeN % 3; st.glazeN++;
        const [tx, ty] = donutAt(L.cx, L.cy, L.R, di);
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur: 0.42, done: land(() => { st.glaze[di] = id; st.glazeT[di] = g.t; audio.playNoise(0.35, 0.25, 600, 0.6); }) });
      } else {
        if (st.toppings.length + pending >= DECO_MAX) { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); return; }
        const di = Math.floor(Math.random() * 3), a = Math.random() * TAU, d = 0.62 + (Math.random() - 0.5) * 0.3;
        const p = { id, di, x: Math.cos(a) * d, y: Math.sin(a) * d, rot: (Math.random() - 0.5) * 1.2, v: Math.floor(Math.random() * 3) };
        const [dx, dy] = donutAt(L.cx, L.cy, L.R, di);
        g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx: dx + p.x * L.R * 0.36, ty: dy + p.y * L.R * 0.36, t0: g.t, dur: 0.4, done: land(() => st.toppings.push(p)) });
      }
    } else if (DISH_NEW3.includes(g.menu)) {
      const full = () => { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); };
      const fly = (tx, ty, fn, dur = 0.42) => g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur, done: land(fn) });
      const rnd = (k = 1) => (Math.random() - 0.5) * k;
      const deco = (extra = {}) => ({ id, x: 0, y: 0, rot: rnd(1.2), v: Math.floor(Math.random() * 3), ...extra });
      if (st.toppings.length + st.layers.length + pending >= DECO_MAX) { full(); return; }
      if (g.menu === 'goguma') {
        const p = deco({ pi: Math.floor(Math.random() * 3), x: rnd(1.2), y: rnd(1) }), [gx, gy] = gogumaAt(L.cx, L.cy, L.R, p.pi, 0.95);
        fly(gx + p.x * L.R * 0.28, gy + p.y * L.R * 0.14, () => st.toppings.push(p));
      } else if (g.menu === 'tteokgalbi') {
        if (g.step === 'mix') {
          if (st.layers.length + pending >= 10) { full(); return; }
          const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 0.5, l = { id, x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85, rot: rnd(2), v: Math.floor(Math.random() * 3) };
          fly(L.cx + l.x * L.R, L.cy + l.y * L.R, () => { st.layers.push(l); audio.playNoise(0.15, 0.2, 800, 0.6); });
        } else {
          const p = deco({ pi: Math.floor(Math.random() * PATTY_N), x: rnd(1.4), y: rnd(1.2) }), [a, b] = TG_POS[p.pi];
          fly(L.cx + a * L.R * 0.9 + p.x * L.R * 0.18, L.cy + b * L.R * 0.9 + p.y * L.R * 0.15, () => st.toppings.push(p));
        }
      } else if (g.menu === 'oikimchi') {
        if (id === 'gochugaru') fly(L.cx, L.cy, () => { st.chili = Math.min(3, st.chili + 1); audio.playNoise(0.4, 0.2, 2500, 0.5); });
        else { const a = Math.random() * TAU, d = 0.2 + Math.random() * 0.6, p = deco({ x: Math.cos(a) * d, y: Math.sin(a) * d }); fly(L.cx + p.x * L.R * 0.57, L.cy + p.y * L.R * 0.5, () => st.toppings.push(p)); }
      } else if (g.menu === 'donkatsu') {
        if (id === 'cabbage') fly(L.cx - L.R * 0.72, L.cy - L.R * 0.12, () => { st.cabbage = Math.min(3, st.cabbage + 1); });
        else { const p = deco({ x: 0.1 + Math.random() * 0.6, y: rnd(1.1) }); fly(L.cx + p.x * L.R * 0.9, L.cy + p.y * L.R * 0.6, () => st.toppings.push(p)); }
      } else if (g.menu === 'bibimbap') {
        if (id === 'egg') fly(L.cx, L.cy, () => { st.egg = 1; audio.playNoise(0.3, 0.25, 4000, 0.6); });
        else if (id === 'gochujang') fly(L.cx, L.cy, () => { st.chili = Math.min(3, st.chili + 1); audio.playNoise(0.2, 0.25, 600, 0.6); });
        else if (id === 'sesame') { const a = Math.random() * TAU, d = Math.random() * 0.7, p = deco({ x: Math.cos(a) * d, y: Math.sin(a) * d }); fly(L.cx + p.x * L.R * 0.75, L.cy + p.y * L.R * 0.6, () => st.toppings.push(p)); }
        else {
          st.sec = st.sec || {};
          let si = st.sec[id];
          if (si == null) { si = Object.keys(st.sec).length; if (si >= BIBIM_SEC) si = Math.floor(Math.random() * BIBIM_SEC); else st.sec[id] = si; }
          const [sx, sy] = bibimSecPos(L.cx, L.cy, L.R, si);
          fly(sx, sy, () => { const l = st.layers.find(q => q.id === id); if (l) l.n = Math.min(3, l.n + 1); else st.layers.push({ id, si, n: 0 }); });
        }
      } else if ((g.menu === 'kimchijeon' && g.step === 'mix') || (g.menu === 'gyeranmari' && g.step === 'fill')) {
        if (st.layers.length + pending >= 10) { full(); return; }
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 0.5, l = { id, x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85, rot: rnd(2), v: Math.floor(Math.random() * 3) };
        fly(L.cx + l.x * L.R, L.cy + l.y * L.R, () => { st.layers.push(l); audio.playNoise(0.15, 0.2, 800, 0.6); });
      } else if (g.menu === 'kimchijeon') {
        const p = deco({ x: rnd(1.3), y: rnd(1.2) }); fly(L.cx - L.R * 0.08 + p.x * L.R * 0.55, L.cy + p.y * L.R * 0.45, () => st.toppings.push(p));
      } else if (g.menu === 'gyeranmari') {
        const p = deco({ x: rnd(1.6), y: rnd(0.6) }); fly(L.cx + p.x * L.R * 0.9, L.cy + p.y * L.R * 0.6, () => st.toppings.push(p));
      } else if (g.menu === 'sodapop') {
        const sg = sodaGeom(L.cx, L.cy, L.R);
        if (g.step === 'syrup') {
          if (st.layers.length + pending >= SODA_MAX) { full(); return; }
          fly(L.cx, sg.bot - (sg.bot - sg.top) * 0.1 * (st.layers.length + pending + 0.5), () => { st.layers.push({ id }); audio.playNoise(0.6, 0.2, 900, 0.5); });
        } else if (id === 'ice') fly(L.cx + rnd(0.6) * L.R, sg.top + L.R * 0.2, () => { st.ice = Math.min(3, st.ice + 1); st.wob = g.t; audio.playFreq(1800, 'sine', 0.06, 0.3); });
        else if (id === 'whip') fly(L.cx, sg.top - L.R * 0.05, () => { st.whip = 1; audio.playNoise(0.5, 0.25, 2500, 0.5); });
        else { const p = deco({ x: rnd(1.4) }); fly(L.cx + p.x * sg.tw * 0.8, sg.top - L.R * 0.05 - (st.whip ? L.R * 0.14 : 0), () => st.toppings.push(p)); }
      } else if (g.menu === 'jelly' && g.step === 'pour') {
        if (st.layers.length + pending >= JELLY_MAX) { full(); return; }
        const cg = cupGeom(L.cx, L.cy, L.R);
        fly(L.cx, cg.bot - (cg.bot - cg.top) * 0.2 * (st.layers.length + pending + 0.5), () => { st.layers.push({ id }); audio.playNoise(0.6, 0.2, 900, 0.5); });
      } else {   // 젤리·푸딩 위에 올리기
        const dg = domeGeom(L.cx, L.cy, L.R), p = deco({ x: rnd(1.6) });
        fly(L.cx + p.x * dg.tw * 0.75, dg.top - L.R * 0.04, () => { st.toppings.push(p); st.wob = g.t; });
      }
    } else if (DISH_NEW2.includes(g.menu)) {
      const full = () => { audio.playFreq(220, 'sine', 0.15, 0.3); say(VOICE.kitchenFull()); };
      const fly = (tx, ty, fn, dur = 0.42) => g.fly.push({ id, kind: 'icon', x0: fx, y0: fy, tx, ty, t0: g.t, dur, done: land(fn) });
      const rnd = (k = 1) => (Math.random() - 0.5) * k;
      const deco = (extra = {}) => ({ id, x: 0, y: 0, rot: rnd(1.2), v: Math.floor(Math.random() * 3), ...extra });
      if (st.toppings.length + pending >= DECO_MAX) { full(); return; }
      if (g.menu === 'omurice') {
        if (st.layers.length + pending >= 8) { full(); return; }
        fly(L.cx + rnd(1.2) * L.R, L.cy + rnd(0.7) * L.R, () => st.layers.push({ id }));
      } else if (g.menu === 'hotdog') {
        const p = deco({ x: rnd(1.4), y: rnd(0.3) }); fly(L.cx + p.x * L.R, L.cy + p.y * L.R, () => st.toppings.push(p));
      } else if (g.menu === 'cupcake') {
        const p = deco({ ci: Math.floor(Math.random() * 3), x: rnd(1), y: rnd(1) }), [cx, b] = cupcakePos(L.cx, L.cy, L.R, p.ci);
        fly(cx + p.x * L.R * 0.26, b - L.R * 0.62 + p.y * L.R * 0.12, () => st.toppings.push(p));
      } else if (g.menu === 'cotton') {
        if (SUGAR[id]) {
          if (st.layers.length + pending >= COTTON_MAX) { full(); return; }
          fly(L.cx, L.cy + L.R * 0.5, () => { st.layers.push({ id }); audio.playNoise(0.4, 0.2, 3000, 0.5); });
        } else { const a = Math.random() * TAU, p = deco({ x: Math.cos(a) * 0.5, y: Math.sin(a) * 0.5 }); fly(L.cx + p.x * L.R * 0.6, L.cy - L.R * 0.38 + p.y * L.R * 0.6, () => st.toppings.push(p)); }
      } else if (g.menu === 'mandu') {
        const i = st.layers.length + pending; if (i >= MANDU_MAX) { full(); return; }
        const [ox, oy] = RB_SPOTS[i % RB_SPOTS.length]; fly(L.cx + ox * L.R * 0.9, L.cy + oy * L.R * 0.9, () => st.layers.push({ id }));
      } else if (g.menu === 'tteokbokki') {
        const g2 = tteokPan(L), p = decoSpot(id, (fx - g2.x) / g2.ir, (fy - g2.y) / g2.ir, dropped);
        fly(g2.x + p.x * g2.ir * 0.75, g2.y + p.y * g2.ir * 0.75, () => { st.toppings.push(p); audio.playNoise(0.2, 0.25, 700, 0.6); });
      } else if (g.menu === 'burger') {
        const n = st.layers.length + pending; if (n >= BURGER_MAX) { full(); return; }
        const bg = burgerGeom(L.cx, L.cy, L.R);
        fly(L.cx, bg.base - bg.w * (0.25 + n * 0.05), () => st.layers.push({ id, dx: rnd(0.04), rot: rnd(0.03) }));
      } else if (g.menu === 'spaghetti') {
        if (SPA_SAUCES.includes(id)) fly(L.cx, L.cy, () => { st.sauce = id; st.sauceT = g.t; audio.playNoise(0.6, 0.25, 500, 0.6); });
        else { const p = decoSpot(id, (fx - L.cx) / (L.R * 0.6), (fy - L.cy) / (L.R * 0.6), dropped); fly(L.cx + p.x * L.R * 0.6, L.cy + p.y * L.R * 0.6, () => st.toppings.push(p)); }
      } else if (g.menu === 'curry') {
        const r = L.R * 0.95 * 0.86, p = decoSpot(id, (fx - L.cx) / r, (fy - L.cy) / r, dropped);
        fly(L.cx + p.x * r * 0.7, L.cy + p.y * r * 0.7, () => { st.toppings.push(p); audio.playNoise(0.2, 0.25, 700, 0.6); });
      } else if (g.menu === 'coffee') {
        const cg = coffeeGeom(L.cx, L.cy, L.R), tx = cg.cupX, ty = cg.cupY - L.R * 0.5;
        if (id === 'milk') fly(tx, ty, () => { if (st.milk == null) st.milk = g.t; audio.playNoise(0.8, 0.2, 1500, 0.5); });
        else if (id === 'ice') fly(tx, ty, () => { st.ice = Math.min(3, st.ice + 1); audio.playFreq(1800, 'sine', 0.06, 0.3); });
        else if (id === 'whip') fly(tx, ty, () => { st.whip = 1; audio.playNoise(0.5, 0.25, 2500, 0.5); });
        else if (id === 'syrup') fly(tx, ty, () => { st.syrup = 1; });
        else { const p = deco({ x: rnd(1.2) }); fly(tx + p.x * L.R * 0.15, ty, () => st.toppings.push(p)); }
      } else if (g.menu === 'popcorn') {
        const pg = popGeom(L.cx, L.cy, L.R);
        if (g.step === 'fill') {
          if (st.layers.length + pending >= 3) { full(); return; }
          fly(L.cx + rnd(0.6) * L.R, L.cy + rnd(0.6) * L.R, () => { st.layers.push({ id }); audio.playNoise(0.3, 0.25, 4000, 0.7); });
        } else if (POP_COL[id]) fly(L.cx, pg.top - pg.mh * 0.6, () => { if (!st.coats.includes(id)) st.coats.push(id); audio.playNoise(0.4, 0.2, 900, 0.6); });
        else { const p = deco({ x: rnd(1.5), h: 0.4 + Math.random() * 0.55 }); fly(L.cx + p.x * pg.w * 0.8, pg.top - pg.mh * Math.sqrt(1 - p.x * p.x) * p.h, () => st.toppings.push(p)); }
      } else if (g.menu === 'bingsu') {
        const bg = bingsuGeom(L.cx, L.cy, L.R), peak = bg.rimY - bg.mh;
        if (id === 'redBean') fly(L.cx, peak + bg.mh * 0.12, () => { st.bean = Math.min(3, st.bean + 1); audio.playNoise(0.3, 0.25, 600, 0.6); });
        else if (id === 'condensed') fly(L.cx, peak + bg.mh * 0.3, () => { st.drizzle = Math.min(3, st.drizzle + 1); audio.playNoise(0.5, 0.2, 1200, 0.5); });
        else { const p = deco({ x: rnd(1.4), h: 0.35 + Math.random() * 0.5 }); fly(L.cx + p.x * bg.rx, bg.rimY - bg.mh * Math.sqrt(Math.max(0, 1 - p.x * p.x)) * p.h, () => st.toppings.push(p)); }
      } else if (g.menu === 'bungeo') {
        const i = st.layers.length + pending; if (i >= 6) { full(); return; }
        const fi = i % 2, k = Math.floor(i / 2), [bx, by] = bungeoAt(L.cx, L.cy, L.R, fi);
        fly(bx + (k - 1) * L.R * 0.24 - L.R * 0.06, by, () => st.layers.push({ id, fi, k }));
      } else if (g.menu === 'friedegg') {
        const p = decoSpot(id, (fx - L.cx) / (L.R * 0.85), (fy - L.cy) / (L.R * 0.85), dropped);
        fly(L.cx + p.x * L.R * 0.85, L.cy + p.y * L.R * 0.85, () => st.toppings.push(p));
      }
    }
    if (id === gu.fav) { st.hasFav = true; if (!st.favSaid) { st.favSaid = true; g.happyUntil = g.t + 2.6; say(VOICE.kitchenFav(gu)); return; } }
    say(VOICE.kitchenIng(id));
  };
  const sparkle = (x, y, n) => { const g = G.current; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 120; g.parts.push({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, born: g.t, life: 0.6 }); } };
  const crumbs = (x, y, n, cols) => { const g = G.current; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 80 + Math.random() * 160; g.parts.push({ kind: 'crumb', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, born: g.t, life: 1.1, col: cols[i % cols.length], r: 2 + Math.random() * 3 }); } };

  // 단계 넘기기
  const coverSandwich = () => {
    const g = G.current; if (g.menu !== 'sandwich' || g.step !== 'stack' || !g.st.layers.length) return;
    g.step = 'cover'; g.st.topBread = 0; g.coverT = g.t;
    say(VOICE.kitchenBread());
    later(() => audio.playFreq(160, 'sine', 0.15, 0.5), 450);
    later(finishCooking, 1700);
    sync();
  };
  const startBake = () => {
    const g = G.current; if (g.menu !== 'pizza' || g.step !== 'top' || !g.st.toppings.length) return;
    g.step = 'toOven'; g.stepT = g.t;
    audio.playFreq(330, 'square', 0.08, 0.2);
    say(VOICE.kitchenBake());
    sync();
  };
  const finishSkewer = () => { const g = G.current; if (g.menu === 'skewer' && g.step === 'stick' && g.st.skewer.length >= 2) finishCooking(); };
  const finishSimple = () => {
    const g = G.current, k = `${g.menu}:${g.step}`;
    if ((k === 'icecream:scoop' && g.st.scoops.length) || k === 'cookie:deco' || k === 'ramen:add' || k === 'donut:glaze'
      || k === 'omurice:draw' || k === 'hotdog:draw' || k === 'cupcake:cream' || k === 'coffee:add' || k === 'popcorn:flavor' || k === 'bingsu:top' || k === 'friedegg:top'
      || k === 'goguma:top' || k === 'tteokgalbi:top' || k === 'donkatsu:draw' || k === 'jelly:top' || k === 'pudding:top'
      || k === 'kimchijeon:top' || k === 'gyeranmari:draw' || k === 'sodapop:top') finishCooking();
  };
  // ── 주스·쿠키·주먹밥·라면·도넛: 단계 시작 (시간이 지나면 넘어가는 것은 그림 루프의 dishTick) ──
  const startStep = (menu, from, to, voice) => {
    const g = G.current; if (g.menu !== menu || g.step !== from || g.fly.length) return false;
    g.step = to; g.stepT = g.t; g.sizzleN = -1; if (voice) say(voice); sync(); return true;
  };
  const startBlend = () => {
    if (!G.current.st.layers.length || !startStep('juice', 'fill', 'blend', VOICE.kitchenBlend())) return;
    for (let i = 0; i < 8; i++) later(() => audio.playNoise(0.3, 0.22, 260 + i * 30, 0.9), i * 260);
  };
  const startCookieBake = () => { if (G.current.st.layers.length && startStep('cookie', 'cut', 'toOven', VOICE.kitchenBake())) audio.playFreq(330, 'square', 0.08, 0.2); };
  const startPress = () => startStep('riceball', 'fill', 'press', VOICE.kitchenPress());
  const pressRice = () => {
    const g = G.current, st = g.st; if (g.menu !== 'riceball' || g.step !== 'press' || g.t - (g.squishT || 0) < 0.22) return;
    g.squishT = g.t; st.press++;
    audio.playFreq(140 + st.press * 25, 'sine', 0.14, 0.5); audio.playNoise(0.12, 0.25, 700, 0.6);
    sparkle(g.L.cx, rbBase(g.L.cy, g.L.R) - g.L.R * 0.5, 4);
    if (st.press >= RB_PRESS) { g.step = 'wrap'; g.stepT = g.t + 0.35; later(() => say(VOICE.kitchenWrap()), 300); sync(); }
  };
  const pourWater = () => { if (startStep('ramen', 'water', 'pour', VOICE.kitchenWater())) audio.playNoise(1.0, 0.2, 1800, 0.4); };
  const startFry = () => { if (startStep('donut', 'fry', 'frying', VOICE.kitchenFry())) audio.playNoise(0.5, 0.25, 4000, 0.6); };
  // ── 오므라이스·핫도그·컵케이크·솜사탕·만두·떡볶이·햄버거·스파게티·카레라이스·커피 ──
  const toDraw = (sauce) => { const g = G.current; g.sauce = sauce; say(VOICE.kitchenDraw()); sync(); };
  const coverEgg = () => { if (startStep('omurice', 'fill', 'egg', VOICE.kitchenEggCover())) audio.playNoise(0.6, 0.2, 900, 0.5); };
  const rollSausage = () => {
    const g = G.current, st = g.st; if (g.menu !== 'hotdog' || g.step !== 'grill' || g.t - (g.tapT || 0) < 0.3) return;
    g.tapT = g.t; st.grill++; audio.playNoise(0.4, 0.2, 5000, 0.6); audio.playFreq(200, 'sine', 0.1, 0.3);
    if (st.grill >= HOTDOG_ROLLS) { g.step = 'grilled'; g.stepT = g.t; later(() => { if (g.menu === 'hotdog' && g.step === 'grilled') { g.step = 'draw'; sparkle(g.L.cx, g.L.cy, 12); audio.playSnap(); toDraw('ketchup'); } }, 900); sync(); }
  };
  const pourBatter = () => { if (startStep('cupcake', 'batter', 'pourBatter', VOICE.kitchenPour())) audio.playNoise(0.9, 0.18, 700, 0.5); };
  const startCupcakeBake = () => { if (startStep('cupcake', 'filled', 'toOven', VOICE.kitchenBake())) audio.playFreq(330, 'square', 0.08, 0.2); };
  const startSpin = () => { if (G.current.st.layers.length) startStep('cotton', 'sugar', 'spin', VOICE.kitchenSpin()); };
  const foldMandu = () => { if (startStep('mandu', 'fill', 'fold', null)) audio.playFreq(300, 'sine', 0.12, 0.4); };
  const pleatMandu = () => {
    const g = G.current, st = g.st; if (g.menu !== 'mandu' || g.step !== 'pleat' || g.t - (g.tapT || 0) < 0.22) return;
    g.tapT = g.t; st.pleat++; audio.playFreq(500 + st.pleat * 60, 'sine', 0.08, 0.4); audio.playNoise(0.08, 0.2, 1500, 0.6);
    sparkle(g.L.cx - Math.cos((st.pleat) / 6.5 * Math.PI) * g.L.R * 0.75, g.L.cy + Math.sin(st.pleat / 6.5 * Math.PI) * g.L.R * 0.58, 4);
    if (st.pleat >= MANDU_PLEATS) { g.step = 'steam'; g.stepT = g.t + 0.3; later(() => say(VOICE.kitchenSteam()), 300); sync(); }
  };
  const pourTteokSauce = () => { if (startStep('tteokbokki', 'sauce', 'pourSauce', null)) audio.playNoise(1.0, 0.2, 600, 0.5); };
  const startStir = () => { const g = G.current; if ((g.menu === 'tteokbokki' && g.step === 'add') || (g.menu === 'curry' && g.step === 'pot')) startStep(g.menu, g.step, 'stir', VOICE.kitchenStir()); };
  const tapPatty = () => {
    const g = G.current; if (g.menu !== 'burger') return;
    if (g.step === 'grill') { if (startStep('burger', 'grill', 'sizzle', null)) audio.playNoise(0.5, 0.25, 5000, 0.6); }
    else if (g.step === 'ready') { startStep('burger', 'ready', 'flip', VOICE.kitchenFlipped()); audio.playFreq(500, 'sine', 0.15, 0.3); later(() => audio.playFreq(800, 'sine', 0.12, 0.3), 120); }
  };
  const coverBun = () => { const g = G.current; if (startStep('burger', 'stack', 'cover', VOICE.kitchenBun())) { g.st.topBread = 0; later(() => audio.playFreq(160, 'sine', 0.15, 0.5), 450); later(finishCooking, 1600); } };
  const dropPasta = () => { const g = G.current; if (startStep('spaghetti', 'boil', 'cookPasta', VOICE.kitchenPasta())) { g.st.noodleT = g.t; audio.playNoise(0.4, 0.3, 900, 0.6); } };
  const startTwirl = () => startStep('spaghetti', 'top', 'twirl', VOICE.kitchenTwirl());
  const cutVeg = (v) => {
    const g = G.current, L = g.L; if (v.cutT != null) return;
    v.cutT = g.t; g.knife = { x: L.cx + (v.i - 1) * L.R * 0.75, y: L.cy, t0: g.t };
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(120, 'triangle', 0.08, 0.5); }, 140);
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(110, 'triangle', 0.08, 0.5); }, 380);
    say(VOICE.kitchenIng(v.id));
    if (g.st.cutVeg.every(q => q.cutT != null)) later(() => { if (g.menu === 'curry' && g.step === 'cut') { g.st.veg = CURRY_VEG.slice(); g.step = 'toPot'; g.stepT = g.t; audio.playNoise(0.5, 0.3, 800, 0.6); sync(); } }, 1300);
  };
  const tapCoffee = (x, y) => {
    const g = G.current, L = g.L, cg = coffeeGeom(L.cx, L.cy, L.R);
    if (g.step === 'cup' && Math.hypot(x - cg.sideX, y - (cg.cupY - L.R * 0.3)) < L.R * 0.5) { if (startStep('coffee', 'cup', 'cupIn', null)) audio.playFreq(600, 'sine', 0.08, 0.3); }
    else if (g.step === 'beans' && Math.abs(x - cg.hopX) < L.R * 0.35 && y > cg.hopY - L.R * 0.55 && y < cg.hopY + L.R * 0.1) { if (startStep('coffee', 'beans', 'grind', VOICE.kitchenGrind())) for (let i = 0; i < 6; i++) later(() => audio.playNoise(0.25, 0.25, 1800 + i * 100, 0.9), i * 250); }
    else if (g.step === 'brewReady' && Math.hypot(x - cg.btnX, y - cg.btnY) < L.R * 0.3) { if (startStep('coffee', 'brewReady', 'brew', VOICE.kitchenBrew())) { audio.playFreq(900, 'sine', 0.1, 0.3); later(() => audio.playNoise(2.4, 0.15, 1200, 0.4), 300); } }
  };
  // ── 팝콘·팥빙수·붕어빵·달걀프라이 ──
  const startShake = () => { if (G.current.st.layers.length && startStep('popcorn', 'fill', 'shake', VOICE.kitchenShake())) audio.playNoise(0.4, 0.2, 3000, 0.5); };
  const pourBungeo = () => { if (startStep('bungeo', 'batter', 'pourB', VOICE.kitchenPour())) audio.playNoise(0.9, 0.18, 700, 0.5); };
  const closeBungeo = () => { if (startStep('bungeo', 'fill', 'close', VOICE.kitchenBungeoClose())) later(() => audio.playFreq(160, 'sine', 0.15, 0.5), 450); };
  const flipBungeo = () => { if (startStep('bungeo', 'ready', 'flip', VOICE.kitchenFlipped())) { audio.playFreq(500, 'sine', 0.15, 0.3); later(() => audio.playFreq(800, 'sine', 0.12, 0.3), 120); } };
  const crackEgg = () => {
    const g = G.current, st = g.st; if (g.menu !== 'friedegg' || g.step !== 'crack' || g.t - (g.tapT || 0) < 0.3) return;
    g.tapT = g.t; st.crack++; audio.playFreq(900 + st.crack * 150, 'triangle', 0.05, 0.5); audio.playNoise(0.06, 0.6, 3000, 1.2);
    if (st.crack >= EGG_TAPS) {
      g.step = 'drop'; g.stepT = g.t; g.sizzleN = -1;
      later(() => audio.playNoise(0.6, 0.3, 5000, 0.6), 400);
      if (st.yolks === 2) later(() => say(VOICE.kitchenTwoYolks()), 700);
      sync();
    }
  };
  // ── 군고구마·고구마떡갈비·오이김치·돈가스·젤리·푸딩 ──
  const wrapGoguma = (i) => {
    const g = G.current, st = g.st; if (g.menu !== 'goguma' || g.step !== 'wrap' || st.wrap[i] != null) return;
    st.wrap[i] = g.t; audio.playNoise(0.35, 0.25, 3500, 0.6); audio.playFreq(700 + i * 120, 'sine', 0.08, 0.3);
    if (st.wrap.every(w => w != null)) later(() => { if (g.menu === 'goguma' && g.step === 'wrap') { g.step = 'toFire'; g.stepT = g.t; say(VOICE.kitchenGogumaFire()); sync(); } }, 700);
  };
  const shapePatty = () => {
    const g = G.current, st = g.st; if (g.menu !== 'tteokgalbi' || g.step !== 'shape' || g.t - (g.tapT || 0) < 0.3 || st.patties >= PATTY_N) return;
    g.tapT = g.t; st.patties++; audio.playFreq(160 + st.patties * 40, 'sine', 0.14, 0.5); audio.playNoise(0.12, 0.25, 600, 0.6);
    const [a, b] = TG_POS[st.patties - 1]; sparkle(g.L.cx + a * g.L.R * 0.9, g.L.cy + b * g.L.R * 0.9, 5);
    if (st.patties >= PATTY_N) { g.step = 'toPan'; g.stepT = g.t + 0.4; sync(); }
  };
  const cutCuke = (i) => {
    const g = G.current, L = g.L, st = g.st; if (st.cuke[i] != null) return;
    st.cuke[i] = g.t; g.knife = { x: L.cx + (i - 1) * L.R * 0.75, y: L.cy, t0: g.t };
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(120, 'triangle', 0.08, 0.5); }, 140);
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(110, 'triangle', 0.08, 0.5); }, 380);
    say(VOICE.kitchenIng('cucumber'));
    if (st.cuke.every(q => q != null)) later(() => { if (g.menu === 'oikimchi' && g.step === 'cut') { g.step = 'toBowl'; g.stepT = g.t; audio.playNoise(0.5, 0.3, 800, 0.6); sync(); } }, 1200);
  };
  const dipKatsu = () => {
    const g = G.current, st = g.st; if (g.menu !== 'donkatsu' || g.step !== 'dip' || st.coat >= 3 || (g.dipT != null && g.t - g.dipT < 0.75)) return;
    g.dipT = g.t; g.dipTo = st.coat;
    later(() => { st.coat = Math.min(3, st.coat + 1); audio.playNoise(0.3, 0.25, [3000, 900, 2200][st.coat - 1] || 1500, 0.6); sparkle(g.L.cx, g.L.cy, 5);
      if (st.coat >= 3) later(() => { if (g.menu === 'donkatsu' && g.step === 'dip') { g.step = 'fry'; g.stepT = g.t; say(VOICE.kitchenKatsuReady()); sync(); } }, 500); }, 380);
    say(VOICE.kitchenDip(st.coat));
  };
  const cutKatsu = () => {
    const g = G.current, st = g.st, L = g.L; if (g.menu !== 'donkatsu' || g.step !== 'cut' || st.cut >= KATSU_CUTS || (g.knife && g.t - g.knife.t0 < 0.45)) return;
    const w = L.R * 1.5; g.knife = { x: L.cx - w / 2 + (st.cut + 1) * w / (KATSU_CUTS + 1), y: L.cy, t0: g.t };
    later(() => { st.cut = Math.min(KATSU_CUTS, st.cut + 1); audio.playNoise(0.08, 0.8, 2200, 1.2); audio.playNoise(0.05, 0.4, 5000, 1.5);
      if (st.cut >= KATSU_CUTS) later(() => { if (g.menu === 'donkatsu' && g.step === 'cut') { g.step = 'plate'; g.stepT = g.t; audio.playSnap(); sync(); } }, 700); }, 160);
  };
  const tapDome = () => { const g = G.current; g.st.wob = g.t; audio.playFreq(260, 'sine', 0.18, 0.4); later(() => audio.playFreq(390, 'sine', 0.14, 0.3), 90); };
  const startKnead = () => { if (G.current.st.layers.length) startStep('tteokgalbi', 'mix', 'knead', VOICE.kitchenKnead()); };
  const startKimchiMix = () => startStep('oikimchi', 'add', 'mix', VOICE.kitchenKimchiMix());
  const startBibim = () => startStep('bibimbap', 'add', 'mix', VOICE.kitchenBibimMix());
  const startJeonMix = () => { if (G.current.st.layers.length) startStep('kimchijeon', 'mix', 'knead', VOICE.kitchenKnead()); };
  const startEggBeat = () => startStep('gyeranmari', 'fill', 'beat', VOICE.kitchenEggBeat());
  const startSodaPour = () => { if (G.current.st.layers.length && startStep('sodapop', 'syrup', 'pour', VOICE.kitchenSodaPour())) { audio.playNoise(0.3, 0.3, 7000, 0.4); later(() => audio.playNoise(1.4, 0.16, 6000, 0.5), 250); } };
  const rollEgg = () => {
    const g = G.current, st = g.st; if (g.menu !== 'gyeranmari' || g.step !== 'roll' || g.t - (g.tapT || 0) < 0.55 || st.press >= ROLL_N) return;
    g.tapT = g.t; st.press++; audio.playFreq(300 + st.press * 80, 'sine', 0.12, 0.4); audio.playNoise(0.15, 0.2, 900, 0.6);
    if (st.press >= ROLL_N) later(() => { if (g.menu === 'gyeranmari' && g.step === 'roll') { g.step = 'toBoard'; g.stepT = g.t; audio.playSnap(); sync(); } }, 700);
  };
  const cutEggRoll = () => {
    const g = G.current, st = g.st, L = g.L; if (g.menu !== 'gyeranmari' || g.step !== 'cut' || st.cut >= GM_CUTS || (g.knife && g.t - g.knife.t0 < 0.45)) return;
    const w = L.R * 1.7; g.knife = { x: L.cx - w / 2 + (st.cut + 1) * w / (GM_CUTS + 1), y: L.cy, t0: g.t };
    later(() => { st.cut = Math.min(GM_CUTS, st.cut + 1); audio.playNoise(0.08, 0.8, 2600, 1.2); audio.playFreq(120, 'triangle', 0.08, 0.5);
      if (st.cut >= GM_CUTS) later(() => { if (g.menu === 'gyeranmari' && g.step === 'cut') { g.step = 'plate'; g.stepT = g.t; audio.playSnap(); sync(); } }, 700); }, 160);
  };
  const fizz = () => { const g = G.current; g.st.wob = g.t; audio.playNoise(0.5, 0.15, 7000, 0.4); for (let i = 0; i < 4; i++) later(() => audio.playFreq(1300 + Math.random() * 900, 'sine', 0.04, 0.2), i * 90); };
  const startChill = () => { if (G.current.st.layers.length && startStep('jelly', 'pour', 'toFridge', VOICE.kitchenFridge())) audio.playFreq(520, 'sine', 0.1, 0.3); };
  const dishTick3 = () => {
    const g = G.current, st = g.st, t = g.t, e = t - (g.stepT || 0);
    if (g.phase !== 'cook') return;
    const sizzle = (fn, gap = 0.35) => { if (Math.floor(e / gap) !== g.sizzleN) { g.sizzleN = Math.floor(e / gap); fn(); } };
    const go = (step, voice) => { g.step = step; g.stepT = t; g.sizzleN = -1; if (voice) say(voice); sync(); };
    const ding = () => { audio.playXylophone(1760, 0.7); later(() => audio.playXylophone(2093, 0.6), 150); };
    const m = g.menu, s = g.step, stirLen = STIR_STEPS[`${m}:${s}`];
    if (stirLen && st.stir >= 1) {
      g.stirP = null; sparkle(g.L.cx, g.L.cy, 12); audio.playSnap();
      if (m === 'tteokgalbi') { st.stir = 1; go('shape', VOICE.kitchenShape()); }
      else if (m === 'kimchijeon') { st.stir = 1; go('pan', VOICE.kitchenJeonPan()); }
      else if (m === 'gyeranmari') { st.stir = 1; go('pan', VOICE.kitchenEggPan()); }
      else { st.stir = 1; finishCooking(); }
      return;
    }
    if (m === 'goguma') {
      if (s === 'toFire' && e > 0.9) go('roast');
      else if (s === 'roast') { st.bake = clamp01(e / 2.8); sizzle(() => audio.playNoise(0.12, 0.25, 3500 + Math.random() * 2000, 1.4), 0.28); if (e > 2.8) { go('ready', VOICE.kitchenGogumaDing()); ding(); } }
      else if (s === 'open' && e > 1.0) go('top', VOICE.kitchenTopping());
    } else if (m === 'tteokgalbi') {
      if (s === 'toPan' && e > 0.8) { go('sizzle'); audio.playNoise(0.5, 0.25, 5000, 0.6); }
      else if (s === 'sizzle') { st.bake = clamp01(e / 1.8) * 0.5; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.8) { go('ready', VOICE.kitchenPattyFlip()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'flip' && e > 0.6) go('sizzle2');
      else if (s === 'sizzle2') { st.bake = 0.5 + clamp01(e / 1.2) * 0.5; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.2) { st.bake = 1; go('toPlate'); ding(); } }
      else if (s === 'toPlate' && e > 0.7) go('top', VOICE.kitchenTopping());
    } else if (m === 'oikimchi') {
      if (s === 'toBowl' && e > 0.9) go('add', VOICE.kitchenKimchiAdd());
    } else if (m === 'donkatsu') {
      if (s === 'frying') { st.fryK = clamp01(e / 2.6); sizzle(() => audio.playNoise(0.3, 0.15, 5200, 0.6), 0.3); if (e > 2.6) { st.fryK = 1; go('toBoard'); audio.playSnap(); } }
      else if (s === 'toBoard' && e > 0.8) go('cut', VOICE.kitchenCut());
      else if (s === 'plate' && e > 0.8) { go('draw', VOICE.kitchenKatsuSauce()); g.sauce = 'katsuSauce'; sync(); }
    } else if (m === 'kimchijeon') {
      if (s === 'pourJ' && e > 0.9) go('sizzle');
      else if (s === 'sizzle') { st.bake = 0.1 + clamp01(e / 2.0) * 0.2; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 2.0) { go('ready', VOICE.kitchenJeonReady()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'flip') { if (e > 0.5) st.bake = Math.max(st.bake, 0.8); if (e > 1.1) { go('sizzle2'); audio.playNoise(0.5, 0.25, 5000, 0.6); } }
      else if (s === 'sizzle2') { st.bake = 0.8 + clamp01(e / 1.4) * 0.2; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.4) { st.bake = 1; go('toPlate'); ding(); } }
      else if (s === 'toPlate' && e > 0.8) go('top', VOICE.kitchenTopping());
    } else if (m === 'gyeranmari') {
      if (s === 'pourE' && e > 0.9) go('cook');
      else if (s === 'cook') { st.bake = clamp01(e / 1.6); sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.6) { go('roll', VOICE.kitchenEggRoll()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'toBoard' && e > 0.8) go('cut', VOICE.kitchenCut());
      else if (s === 'plate' && e > 0.8) { g.sauce = 'ketchup'; go('draw', VOICE.kitchenDraw()); }
    } else if (m === 'sodapop') {
      if (s === 'pour') { st.fillK = clamp01(e / 1.6); if (e > 1.8) { st.fillK = 1; st.wob = t; go('top', VOICE.kitchenSodaTop()); } }
    } else if (m === 'jelly' || m === 'pudding') {
      if (m === 'pudding' && s === 'pourC') { st.caramel = clamp01(e / 0.9); if (e > 1.0) { st.caramel = 1; go('custard', VOICE.kitchenPuddingNext()); } }
      else if (m === 'pudding' && s === 'pourK') { st.custard = clamp01(e / 1.1); if (e > 1.2) { st.custard = 1; go('toFridge', VOICE.kitchenFridge()); } }
      else if (s === 'toFridge' && e > 0.8) go('chill');
      else if (s === 'chill') { if (Math.random() < 0.25) g.parts.push({ kind: 'snow', x: g.L.ovenX + (Math.random() - 0.5) * g.L.ovenS * 1.2, y: g.L.ovenY - g.L.ovenS * 0.2, vx: (Math.random() - 0.5) * 20, vy: 40, born: t, life: 0.9, r: g.L.ovenS * 0.03 }); if (e > 2.6) { go('fromFridge', VOICE.kitchenChillDing()); ding(); } }
      else if (s === 'fromFridge' && e > 0.8) go('flip');
      else if (s === 'flipping' && e > 0.95) { st.wob = t; audio.playFreq(260, 'sine', 0.18, 0.4); go('top', VOICE.kitchenWobble()); }
    }
  };
  // 빙글빙글 문지르기 (솜사탕·밀대·젓기·포크): 문지른 길이만큼 st.stir 가 차고, 가운데를 도는 각도는 g.stirAng
  const stirMove = (x, y) => {
    const g = G.current, L = g.L, st = g.st, p = g.stirP, len = STIR_STEPS[`${g.menu}:${g.step}`]; if (!p || !len) return;
    const d = Math.hypot(x - p.x, y - p.y); if (d < 1) return;
    const a0 = Math.atan2(p.y - L.cy, p.x - L.cx), a1 = Math.atan2(y - L.cy, x - L.cx); let da = a1 - a0; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    g.stirAng += da; st.stir = Math.min(1, st.stir + d / (L.R * len)); g.stirP = { x, y, t: g.t };
    if (g.menu === 'cotton') st.cotton = st.stir;
    if (g.menu === 'spaghetti') st.twirl = g.stirAng;
    if (g.t - g.lastRub > 0.14) { g.lastRub = g.t; audio.playNoise(0.14, 0.18, g.menu === 'cotton' ? 3000 : g.menu === 'mandu' ? 400 : g.menu === 'popcorn' ? 2200 : g.menu === 'bingsu' ? 2800 : 900, 0.7); }
  };
  // 손가락으로 그리기 (케첩·크림)
  const drawMove = (x, y) => {
    const g = G.current, L = g.L, st = g.st, s = st.strokes[st.strokes.length - 1]; if (!g.drawing || !s) return;
    const ux = (x - L.cx) / L.R, uy = (y - L.cy) / L.R, q = s.pts[s.pts.length - 1];
    if (Math.hypot(ux - q[0], uy - q[1]) < 0.02 || st.strokes.reduce((n, k) => n + k.pts.length, 0) > STROKE_MAX) return;
    s.pts.push([ux, uy]);
    if (g.t - g.lastRub > 0.12) { g.lastRub = g.t; audio.playNoise(0.12, 0.15, CREAM_IDS.includes(s.id) ? 700 : 1600, 0.6); }
  };
  const dishTick2 = () => {
    const g = G.current, st = g.st, t = g.t, e = t - (g.stepT || 0);
    if (g.phase !== 'cook') return;
    const sizzle = (f, gap = 0.35) => { if (Math.floor(e / gap) !== g.sizzleN) { g.sizzleN = Math.floor(e / gap); f(); } };
    const go = (step, voice) => { g.step = step; g.stepT = t; g.sizzleN = -1; if (voice) say(voice); sync(); };
    const m = g.menu, s = g.step, stirLen = STIR_STEPS[`${m}:${s}`];
    if (stirLen && st.stir >= 1) {
      g.stirP = null;
      if (m === 'mandu') { st.stir = 0; sparkle(g.L.cx, g.L.cy, 12); audio.playSnap(); go('fill', VOICE.kitchenFill()); }
      else if (m === 'popcorn') { st.stir = 1; st.popN = popTotal(st); sparkle(g.L.cx, g.L.cy, 12); audio.playSnap(); go('bucket', VOICE.kitchenPopDone()); }
      else if (m === 'bingsu') { st.stir = 1; st.snow = 1; sparkle(g.L.cx, g.L.cy, 12); audio.playSnap(); go('toTop', null); }
      else { st.stir = 1; finishCooking(); }
      return;
    }
    if (m === 'omurice') { if (s === 'egg') { st.egg = clamp01(e / 0.9); if (e > 1.1) { st.egg = 1; go('draw'); toDraw('ketchup'); } } }
    else if (m === 'cupcake') {
      if (s === 'pourBatter') { st.batter = clamp01(e / 1.0); if (e > 1.1) { st.batter = 1; go('filled'); } }
      else if (s === 'toOven' && e > 0.8) go('bake');
      else if (s === 'bake') { st.bake = clamp01(e / 2.8); if (e > 2.8) { go('fromOven', VOICE.kitchenCupcakeDing()); audio.playXylophone(1760, 0.7); later(() => audio.playXylophone(2093, 0.6), 150); } else sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); }
      else if (s === 'fromOven' && e > 0.8) { go('cream'); g.sauce = 'creamWhite'; sync(); }
    } else if (m === 'mandu') {
      if (s === 'fold' && e > 0.9) { go('pleat', VOICE.kitchenFold()); audio.playSnap(); }
      else if (s === 'steam' && e > 2.0) { g.step = 'steamed'; finishCooking(); }
    } else if (m === 'tteokbokki') {
      if (s === 'pourSauce') { st.sauceK = clamp01(e / 1.0); if (e > 1.1) { st.sauceK = 1; go('add', VOICE.kitchenSaucePour()); } }
    } else if (m === 'burger') {
      if (s === 'sizzle') { sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.8) { go('ready', VOICE.kitchenPattyFlip()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'flip' && e > 0.6) go('sizzle2');
      else if (s === 'sizzle2') { sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.1) go('toBun'); }
      else if (s === 'toBun' && e > 0.6) { st.patty = true; audio.playSnap(); go('stack', VOICE.kitchenTopping()); }
    } else if (m === 'spaghetti') {
      if (s === 'cookPasta' && e > 1.8) go('plate');
      else if (s === 'plate' && e > 0.6) go('top', VOICE.kitchenPastaSauce());
    } else if (m === 'curry') {
      if (s === 'toPot' && e > 0.9) go('pot', VOICE.kitchenCurryPot());
    } else if (m === 'coffee') {
      if (s === 'cupIn' && e > 0.6) go('beans', VOICE.kitchenBeans());
      else if (s === 'grind') { st.beans = 1 - clamp01(e / 1.6) * 0.5; if (e > 1.6) go('brewReady', VOICE.kitchenBrewBtn()); }
      else if (s === 'brew') { st.fillK = clamp01((e - 0.3) / 2.2); if (e > 2.7) { st.fillK = 1; go('add', VOICE.kitchenCoffeeAdd()); } }
    } else if (m === 'popcorn') {
      if (s === 'shake') {
        // 흔든 만큼 펑펑 터진다
        const want = Math.floor(st.stir * popTotal(st)), L = g.L;
        while (st.popN < want) {
          st.popN++;
          audio.playFreq(500 + Math.random() * 500, 'triangle', 0.04, 0.35); audio.playNoise(0.04, 0.45, 4000, 1.5);
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 220 + Math.random() * 160;
          g.parts.push({ kind: 'puff', x: L.cx + (g.shakeOff || 0) + (Math.random() - 0.5) * L.R * 0.8, y: L.cy + (Math.random() - 0.5) * L.R * 0.6, vx: Math.cos(a) * v * 0.5, vy: Math.sin(a) * v, born: t, life: 0.75, r: L.R * 0.13, v: st.popN });
        }
      } else if (s === 'bucket' && e > 0.9) go('flavor', VOICE.kitchenPopFlavor());
    } else if (m === 'bingsu') {
      if (s === 'toTop' && e > 0.8) go('top', VOICE.kitchenBingsuTop());
    } else if (m === 'bungeo') {
      if (s === 'pourB' && e > 1.1) go('fill', VOICE.kitchenFill());
      else if (s === 'close' && e > 0.6) go('bake');
      else if (s === 'bake') { st.bake = clamp01(e / 1.6) * 0.5; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.6) { go('ready', VOICE.kitchenBungeoFlip()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'flip' && e > 0.7) go('bake2');
      else if (s === 'bake2') { st.bake = 0.5 + clamp01(e / 1.3) * 0.5; sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6)); if (e > 1.3) { st.bake = 1; go('open', VOICE.kitchenBungeoDing()); audio.playXylophone(1760, 0.7); later(() => audio.playXylophone(2093, 0.6), 150); } }
      else if (s === 'open' && e > 1.0) { g.step = 'opened'; finishCooking(); }
    } else if (m === 'friedegg') {
      if (s === 'drop' && e > 0.8) go('fry');
      else if (s === 'fry') { st.fryK = clamp01(e / 2.2); sizzle(() => audio.playNoise(0.3, 0.15, 5200, 0.6), 0.3); if (e > 2.2) { st.fryK = 1; go('plate', VOICE.kitchenEggDone()); audio.playXylophone(1318.5, 0.4); } }
      else if (s === 'plate' && e > 0.7) { g.sauce = null; go('top'); }
    }
  };
  // 시간이 지나면 다음 단계로 (그림 루프에서 매 프레임)
  const dishTick = () => {
    const g = G.current, st = g.st, t = g.t, e = t - (g.stepT || 0);
    if (g.phase !== 'cook') return;
    const sizzle = (f, gap = 0.35) => { if (Math.floor(e / gap) !== g.sizzleN) { g.sizzleN = Math.floor(e / gap); f(); } };
    if (g.menu === 'juice') {
      if (g.step === 'blend' && e > 2.2) { g.step = 'pour'; g.stepT = t; say(VOICE.kitchenJuicePour()); later(() => audio.playNoise(1.2, 0.18, 900, 0.4), 300); sync(); }
      else if (g.step === 'pour' && e > 1.7) { g.step = 'poured'; st.fillK = 1; later(finishCooking, 400); sync(); }
    } else if (g.menu === 'cookie') {
      if (g.step === 'toOven' && e > 0.8) { g.step = 'bake'; g.stepT = t; g.sizzleN = -1; sync(); }
      else if (g.step === 'bake') {
        st.bake = clamp01(e / 2.8);
        if (e > 2.8) { g.step = 'fromOven'; g.stepT = t; audio.playXylophone(1760, 0.7); later(() => audio.playXylophone(2093, 0.6), 150); say(VOICE.kitchenCookieDing()); sync(); }
        else sizzle(() => audio.playNoise(0.3, 0.12, 5200, 0.6));
      } else if (g.step === 'fromOven' && e > 0.8) { g.step = 'deco'; sync(); }
    } else if (g.menu === 'riceball') {
      const target = Math.min(1, st.press / RB_PRESS); st.shapeK += (target - st.shapeK) * 0.15;
      if (g.step === 'wrap') { st.nori = clamp01(e / 0.8); if (e > 1.3) { g.step = 'wrapped'; st.shapeK = 1; st.nori = 1; finishCooking(); } }
    } else if (g.menu === 'ramen') {
      if (g.step === 'pour' && e > 1.0) { g.step = 'boil'; g.stepT = t; g.sizzleN = -1; sync(); }
      else if (g.step === 'boil') { sizzle(() => audio.playNoise(0.25, 0.08, 2500, 0.5), 0.3); if (e > 1.8) { g.step = 'add'; say(VOICE.kitchenBoil()); sync(); } }
    } else if (g.menu === 'donut') {
      if (g.step === 'frying') { st.fryK = clamp01(e / 2.6); sizzle(() => audio.playNoise(0.3, 0.15, 5200, 0.6), 0.3); if (e > 2.6) { g.step = 'toPlate'; g.stepT = t; audio.playSnap(); sync(); } }
      else if (g.step === 'toPlate' && e > 0.7) { g.step = 'glaze'; say(VOICE.kitchenGlaze()); sync(); }
    }
  };
  // 케이크: 초 세 개를 하나씩 꽂고 불을 켠 뒤 완성
  const placeCandles = () => {
    const g = G.current; if (g.menu !== 'cake' || g.step !== 'deco') return;
    g.step = 'candle';
    g.st.candles = [[-0.5, -0.35], [0, -0.55], [0.5, -0.35]].map(([x, y], i) => ({ x, y, t0: g.t + i * 0.3, lit: false }));
    g.st.candles.forEach((c, i) => {
      later(() => audio.playFreq(300, 'triangle', 0.08, 0.4), i * 300 + 330);
      later(() => { c.lit = true; audio.playXylophone([1046.5, 1318.5, 1568][i], 0.5); }, 900 + i * 250);
    });
    say(VOICE.kitchenCandle());
    later(finishCooking, 2300);
    sync();
  };
  // 김밥: 돌돌 말고 콕콕 썰기
  const rollKimbap = () => {
    const g = G.current; if (g.menu !== 'kimbap' || g.step !== 'fill' || !g.st.layers.length) return;
    g.step = 'roll'; g.rollT = g.t;
    say(VOICE.kitchenRoll());
    [0, 350, 700, 1050].forEach(ms => later(() => audio.playNoise(0.3, 0.2, 400, 0.7), ms));
    sync();
  };
  const cutKimbap = () => {
    const g = G.current, st = g.st, L = g.L; if (st.cut >= KIMBAP_SLICES || (g.knife && g.t - g.knife.t0 < 0.5)) return;
    const len = L.R * 2.2;
    g.knife = { x: L.cx + len / 2 - (st.cut + 1) * len / 8, y: L.cy, t0: g.t };
    later(() => { st.cut = Math.min(KIMBAP_SLICES, st.cut + 1); audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(120, 'triangle', 0.08, 0.5); }, 140);
    later(() => { st.cut = Math.min(KIMBAP_SLICES, st.cut + 1); audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(110, 'triangle', 0.08, 0.5); if (st.cut >= KIMBAP_SLICES) later(finishCooking, 900); }, 380);
  };
  // 쓱쓱 바르기 (케이크 생크림·김밥 밥): 화면 칸을 얼마나 덮었는지 세어 60% 넘으면 다 덮는다
  const rubShape = () => {
    const g = G.current, L = g.L;
    if (g.menu === 'cake') {
      const b = cakeBox(L.cx, L.cy, L.R), cg = cakeGeom(L.cx, L.cy, L.R);
      const inside = (px, py) => { const dx = (px - L.cx) / cg.rx; if (py < cg.topY) return dx * dx + ((py - cg.topY) / cg.ry) ** 2 <= 1; if (py <= cg.botY) return Math.abs(dx) <= 1; return dx * dx + ((py - cg.botY) / cg.ry) ** 2 <= 1; };
      return { b, inside };
    }
    const b = kimbapBox(L.cx, L.cy, L.R);
    return { b, inside: (px, py) => px >= b.x0 && px <= b.x0 + b.w && py >= b.y0 + b.h * 0.18 && py <= b.y0 + b.h };
  };
  const paintRub = (x, y) => {
    const g = G.current, rub = g.st.rub; if (!rub || rub.full > 0) return;
    const { b, inside } = rubShape();
    if (x < b.x0 - b.w * 0.08 || x > b.x0 + b.w * 1.08 || y < b.y0 - b.h * 0.1 || y > b.y0 + b.h * 1.1) return;
    if (!rub.cv) { rub.cv = document.createElement('canvas'); rub.cv.width = 300; rub.cv.height = Math.round(300 * b.h / b.w); }
    const c = rub.cv.getContext('2d'), k = rub.cv.width / b.w, px = (x - b.x0) * k, py = (y - b.y0) * k, brS = b.w * 0.13, br = brS * k;
    const dab = (qx, qy) => {
      if (g.menu === 'cake') {
        const gr = c.createRadialGradient(qx, qy, 0, qx, qy, br); gr.addColorStop(0, 'rgba(255,253,247,1)'); gr.addColorStop(0.75, 'rgba(252,248,238,0.95)'); gr.addColorStop(1, 'rgba(250,245,235,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(qx, qy, br, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(215,205,190,0.5)'; c.lineWidth = br * 0.06; c.beginPath(); c.arc(qx + br * 0.1, qy, br * 0.55, 0.5, 2.6); c.stroke();
      } else {
        c.fillStyle = '#f7f5ee'; c.beginPath(); c.arc(qx, qy, br * 0.85, 0, TAU); c.fill();
        c.drawImage(riceStamp(), qx - br, qy - br, br * 2, br * 2);
      }
    };
    dab(px, py);
    const GX = 16, GY = Math.max(6, Math.round(16 * b.h / b.w));
    let total = 0;
    for (let i = 0; i < GX; i++) for (let j = 0; j < GY; j++) {
      const cx = b.x0 + (i + 0.5) * b.w / GX, cy = b.y0 + (j + 0.5) * b.h / GY;
      if (!inside(cx, cy)) continue; total++;
      if (Math.hypot(cx - x, cy - y) < brS * 0.95) rub.cov.add(i * 100 + j);
    }
    if (g.t - g.lastRub > 0.12) { g.lastRub = g.t; audio.playNoise(0.14, 0.22, g.menu === 'cake' ? 900 : 1500, 0.7); }
    if (rub.cov.size / total >= 0.6) {
      g.paint = false;
      // 남은 곳도 다 채운다
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) dab((i / 12) * rub.cv.width, (j / 12) * rub.cv.height);
      if (g.menu === 'cake') { rub.full = 0.001; rub.fullT = g.t; } else rub.full = 1;
      audio.playSnap(); sparkle(b.x0 + b.w / 2, b.y0 + b.h / 2, 14);
      later(() => {
        if (g.menu === 'cake' && g.step === 'cream') { g.step = 'deco'; say(VOICE.kitchenTopping()); sync(); }
        if (g.menu === 'kimbap' && g.step === 'rice') { g.step = 'fill'; say(VOICE.kitchenFill()); sync(); }
      }, 900);
    }
  };
  const finishCooking = () => {
    const g = G.current; if (g.phase !== 'cook') return;
    g.phase = 'serve'; g.phaseT = g.t;
    audio.playXylophone(1568, 0.5);
    sparkle(g.L.cx, g.L.cy, 18);
    if (order) { say(VOICE.shopCooked(MENU_BY_ID[order.menu])); const ask = () => { if (G.current.phase === 'serve' && !G.current.drag) say(VOICE.kitchenServe()); }; later(ask, 2600); later(ask, 10000); } else say(VOICE.kitchenServe());
    sync();
  };
  const serve = (fx, fy) => {
    const g = G.current; if (g.phase !== 'serve') return;
    g.phase = 'carry'; g.carry = { x0: fx, y0: fy, t0: g.t }; g.phaseT = g.t;
    audio.playPopSound();
    sync();
  };
  // 마트 주문: 손님이 받아 들고 기뻐한 뒤, 화면이 부드럽게 밝아지며 마트 계산대로 이어진다
  const handOver = () => {
    const g = G.current; g.phase = 'given'; g.phaseT = g.t; g.happyUntil = g.t + 99;
    for (let i = 0; i < 9; i++) g.parts.push({ kind: 'heart', x: g.L.gx + (Math.random() - 0.5) * g.L.S, y: g.L.gy - g.L.S * 0.8, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 60, born: g.t + i * 0.1, life: 2 });
    audio.playYum(); say(VOICE.shopThanks()); sync();
    later(() => setLeaving(true), 1300); later(onDone, 1700);
  };
  const startEat = () => {
    if (order) { handOver(); return; }
    const g = G.current; g.phase = 'eat'; g.phaseT = g.t; g.bites = []; g.blowAt = null; g.song = null; g.biteAt = [];
    // 케이크(촛불 켜짐): 생일 축하 노래 1절 → 끝나면 촛불을 후 불고 → 냠냠
    if (g.menu === 'cake' && g.st.candles.some(c => c.lit)) { g.song = { t0: g.t + 0.3, done: false }; later(() => { if (G.current.phase === 'eat') playSong(); }, 300); }
    else scheduleBites(0);
    sync();
  };
  // delay 초 뒤부터 세 입 먹고 끝
  const scheduleBites = (delay) => {
    const g = G.current, now = g.t - g.phaseT;
    g.biteAt = [0.7, 1.7, 2.7].map(x => now + delay + x);
    [0.7, 1.7, 2.7].forEach((x, k) => later(() => {
      if (G.current.phase !== 'eat') return;
      g.bites.push(k); audio.playNoise(0.09, 0.5, 1800, 0.9); audio.playYum();
      const L = g.L, sc = L.S * 0.35 / L.R;
      const cols = g.menu === 'juice' ? [rgbStr(juiceMix(g.st)), '#ffffff'] : CRUMBS[g.menu] || ['#e9c48f', '#86d057', '#fcd34d'];
      crumbs(L.serveX + L.R * sc * (0.5 - k * 0.5), L.serveY - L.R * sc * 0.4, 10, cols);
    }, (delay + x) * 1000));
    later(() => {
      if (G.current.phase !== 'eat') return;
      g.phase = 'end'; g.happyUntil = g.t + 999; g.phaseT = g.t;
      for (let i = 0; i < 12; i++) g.parts.push({ kind: 'heart', x: g.L.gx + (Math.random() - 0.5) * g.L.S, y: g.L.gy - g.L.S * 0.8, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 60, born: g.t + i * 0.12, life: 2.4 });
      audio.playFanfare();
      say(g.st.hasFav ? VOICE.kitchenYumFav(guest()) : VOICE.kitchenYum(guest()));
      sync();
    }, (delay + 3.5) * 1000);
  };
  // 노래가 끝나면: 촛불 후~ (그림 루프가 blowAt 에 불을 끄고 연기를 낸다) → 먹기
  const afterSong = () => {
    const g = G.current; if (!g.song || g.song.done) return;
    g.song.done = true; g.lyricK = null;
    const a = songRef.current; if (a) { try { a.pause(); } catch { /* 무시 */ } }
    g.blowAt = g.t - g.phaseT + 0.9;
    later(() => { if (G.current.phase === 'eat') { audio.playNoise(0.7, 0.35, 900, 0.5); say(VOICE.kitchenBlow()); } }, 400);
    scheduleBites(1.2);
    sync();
  };
  // 생일 노래: 넣어 둔 MP3(public/birthday) 2절까지. 소리를 껐거나 못 틀면 가사만 같은 시간 동안 보여 준다
  const songRef = useRef(null);
  const lyricRef = useRef(null);   // 아래 가사 칸 (색칠 진행을 직접 바꾼다)
  const stopSong = () => { const a = songRef.current; if (a) { try { a.pause(); } catch { /* 무시 */ } } const g = G.current; if (g && g.lyricK != null) { g.lyricK = null; sync(); } };
  const playSong = () => {
    if (!songRef.current) songRef.current = new Audio();
    audio.track(songRef.current);
    const a = songRef.current;
    a.onloadedmetadata = () => { if (a.currentTime < SONG_FROM - 0.5) a.currentTime = SONG_FROM; };
    a.src = `${BDAY_MP3}#t=${SONG_FROM}`; a.volume = 0;
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  };
  useEffect(() => () => { const a = songRef.current; if (a) { try { a.pause(); } catch { /* 무시 */ } } }, []);
  const again = () => { stopSong(); const g = G.current; g.phase = 'menu'; g.menu = null; g.step = null; g.st = newCook(); g.bites = []; g.happyUntil = 0; g.fly = []; sync(); };
  const nextGuest = () => { stopSong(); const g = G.current; g.timers.forEach(clearTimeout); g.timers = []; g.gi = (g.gi + 1) % g.order.length; if (g.gi === 0) g.order = shuffle(g.order); arrive(); };
  const backToMenu = () => { stopSong(); const g = G.current; g.timers.forEach(clearTimeout); g.timers = []; again(); };

  // 소스 바르기
  const paintSauce = (x, y) => {
    const g = G.current, L = g.L, st = g.st;
    const ux = (x - L.cx) / L.R, uy = (y - L.cy) / L.R;
    if (Math.hypot(ux, uy) > 1.05 || !st.sauceCv || st.sauceFull > 0) return;
    const c = st.sauceCv.getContext('2d'), px = (ux + 1) * 128, py = (uy + 1) * 128, br = 0.28 * 128;
    const gr = c.createRadialGradient(px, py, 0, px, py, br);
    gr.addColorStop(0, 'rgba(205,48,28,0.95)'); gr.addColorStop(0.7, 'rgba(196,44,24,0.85)'); gr.addColorStop(1, 'rgba(190,40,20,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(px, py, br, 0, TAU); c.fill();
    for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
      const cx = -0.8 + (i + 0.5) * (1.6 / 14), cy = -0.8 + (j + 0.5) * (1.6 / 14);
      if (Math.hypot(cx, cy) < 0.82 && Math.hypot(cx - ux, cy - uy) < 0.24) st.cov.add(i * 14 + j);
    }
    if (g.t - g.lastRub > 0.12) { g.lastRub = g.t; audio.playNoise(0.14, 0.22, 650, 0.7); }
    let total = 0; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { const cx = -0.8 + (i + 0.5) * (1.6 / 14), cy = -0.8 + (j + 0.5) * (1.6 / 14); if (Math.hypot(cx, cy) < 0.82) total++; }
    if (st.cov.size / total >= 0.55) {
      st.sauceFull = 0.001; g.sauceT = g.t; g.paint = false;
      audio.playSnap(); sparkle(L.cx, L.cy, 12);
      later(() => { if (g.menu === 'pizza' && g.step === 'sauce') { g.step = 'top'; say(VOICE.kitchenTopping()); sync(); } }, 900);
    }
  };
  // 과일 썰기
  const cutFruit = (f) => {
    const g = G.current, L = g.L;
    if (f.cutT != null) return;
    f.cutT = g.t;
    const fx = L.cx + (f.i - 1.5) * L.R * 0.55, fy = L.cy;
    g.knife = { x: fx, y: fy, t0: g.t };
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(120, 'triangle', 0.08, 0.5); }, 140);
    later(() => { audio.playNoise(0.07, 0.8, 2600, 1.2); audio.playFreq(110, 'triangle', 0.08, 0.5); }, 380);
    say(VOICE.kitchenIng(f.id));
    if (g.st.fruits.every(x => x.cutT != null)) later(() => { if (g.menu === 'skewer' && g.step === 'cut') { g.step = 'stick'; say(VOICE.kitchenStick()); sync(); } }, 1500);
  };

  // ── 터치 ──
  const pos = (e) => { const r = canvasRef.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onDown = (e) => {
    const g = G.current; if (!g || !g.L) return; const L = g.L;
    const [x, y] = pos(e);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    if (g.phase === 'cook') {
      const tile = g.tiles.find(t => Math.abs(x - t.x) < t.s / 2 && Math.abs(y - t.y) < t.s / 2);
      if (tile) { g.drag = { id: tile.id, x, y, sx: x, sy: y, tile }; audio.playFreq(660, 'sine', 0.06, 0.25); return; }
      if (g.menu === 'pizza' && g.step === 'sauce') { g.paint = true; paintSauce(x, y); return; }
      if ((g.menu === 'cake' && g.step === 'cream') || (g.menu === 'kimbap' && g.step === 'rice')) { g.paint = true; paintRub(x, y); return; }
      if (g.menu === 'kimbap' && g.step === 'cut' && Math.abs(x - L.cx) < L.R * 1.4 && Math.abs(y - L.cy) < L.R * 0.6) { cutKimbap(); return; }
      if (g.menu === 'pizza' && g.step === 'top' && Math.abs(x - L.ovenX) < L.ovenS && Math.abs(y - L.ovenY) < L.ovenS) { startBake(); return; }
      if (g.menu === 'cookie' && g.step === 'cut' && Math.abs(x - L.ovenX) < L.ovenS && Math.abs(y - L.ovenY) < L.ovenS) { startCookieBake(); return; }
      if (g.menu === 'juice' && g.step === 'fill' && Math.abs(x - L.cx) < L.R * 0.6 && Math.abs(y - L.cy) < L.R) { startBlend(); return; }
      if (g.menu === 'riceball' && g.step === 'press') { pressRice(); return; }
      if (g.menu === 'ramen' && g.step === 'water' && Math.hypot(x - L.cx, y - L.cy) < L.R * 1.3) { pourWater(); return; }
      if (g.menu === 'donut' && g.step === 'fry' && Math.hypot(x - L.cx, y - L.cy) < L.R * 1.3) { startFry(); return; }
      const key = `${g.menu}:${g.step}`, near = (k) => Math.abs(x - L.cx) < L.R * k && Math.abs(y - L.cy) < L.R * k;
      if (DRAW_STEPS[key] && g.sauce && near(1.5)) { g.drawing = true; g.st.strokes.push({ id: g.sauce, pts: [[(x - L.cx) / L.R, (y - L.cy) / L.R]] }); audio.playNoise(0.1, 0.2, 1500, 0.6); sync(); return; }
      if (STIR_STEPS[key]) { g.stirP = { x, y, t: g.t }; return; }
      if (key === 'hotdog:grill' && near(1.3)) { rollSausage(); return; }
      if (key === 'cupcake:batter' && near(1.4)) { pourBatter(); return; }
      if (key === 'cupcake:filled' && Math.abs(x - L.ovenX) < L.ovenS && Math.abs(y - L.ovenY) < L.ovenS) { startCupcakeBake(); return; }
      if (key === 'mandu:pleat') { pleatMandu(); return; }
      if (key === 'tteokbokki:sauce' && near(1.3)) { pourTteokSauce(); return; }
      if ((key === 'burger:grill' || key === 'burger:ready') && near(1.3)) { tapPatty(); return; }
      if (key === 'spaghetti:boil' && near(1.3)) { dropPasta(); return; }
      if (key === 'curry:cut') { const v = g.st.cutVeg.filter(q => q.cutT == null).find(q => Math.hypot(x - (L.cx + (q.i - 1) * L.R * 0.75), y - L.cy) < L.R * 0.38); if (v) cutVeg(v); return; }
      if (g.menu === 'coffee') { tapCoffee(x, y); return; }
      if (key === 'friedegg:crack' && near(1.6)) { crackEgg(); return; }
      if (key === 'bungeo:batter' && near(1.6)) { pourBungeo(); return; }
      if (key === 'bungeo:ready' && near(1.6)) { flipBungeo(); return; }
      if (key === 'goguma:wrap') { const i = [0, 1, 2].filter(j => g.st.wrap[j] == null).sort((a, b) => { const [ax, ay] = gogumaAt(L.cx, L.cy, L.R, a), [bx, by] = gogumaAt(L.cx, L.cy, L.R, b); return Math.hypot(x - ax, y - ay) - Math.hypot(x - bx, y - by); })[0]; if (i != null && near(1.7)) wrapGoguma(i); return; }
      if (key === 'goguma:ready' && near(1.7)) { if (startStep('goguma', 'ready', 'open', VOICE.kitchenGogumaOpen())) { audio.playNoise(0.4, 0.25, 3000, 0.6); for (let i = 0; i < 3; i++) { const [gx, gy] = gogumaAt(L.cx, L.cy, L.R, i); sparkle(gx, gy, 4); } } return; }
      if (key === 'tteokgalbi:shape' && near(1.6)) { shapePatty(); return; }
      if (key === 'tteokgalbi:ready' && near(1.4)) { startStep('tteokgalbi', 'ready', 'flip', VOICE.kitchenFlipped()); audio.playFreq(500, 'sine', 0.15, 0.3); later(() => audio.playFreq(800, 'sine', 0.12, 0.3), 120); return; }
      if (key === 'oikimchi:cut') { const i = [0, 1, 2].find(j => g.st.cuke[j] == null && Math.abs(x - (L.cx + (j - 1) * L.R * 0.75)) < L.R * 0.38 && Math.abs(y - L.cy) < L.R * 0.75); if (i != null) cutCuke(i); return; }
      if (key === 'donkatsu:dip' && near(1.7)) { dipKatsu(); return; }
      if (key === 'donkatsu:fry' && near(1.5)) { if (startStep('donkatsu', 'fry', 'frying', VOICE.kitchenKatsuFry())) audio.playNoise(0.5, 0.25, 4000, 0.6); return; }
      if (key === 'donkatsu:cut' && near(1.5)) { cutKatsu(); return; }
      if (key === 'pudding:caramel' && near(1.4)) { if (startStep('pudding', 'caramel', 'pourC', VOICE.kitchenCaramel())) audio.playNoise(0.9, 0.18, 700, 0.5); return; }
      if (key === 'pudding:custard' && near(1.4)) { if (startStep('pudding', 'custard', 'pourK', null)) audio.playNoise(1.1, 0.18, 900, 0.5); return; }
      if ((key === 'jelly:flip' || key === 'pudding:flip') && near(1.5)) { if (startStep(g.menu, 'flip', 'flipping', VOICE.kitchenFlipped())) { audio.playFreq(500, 'sine', 0.15, 0.3); later(() => audio.playFreq(300, 'sine', 0.2, 0.4), 450); } return; }
      if ((key === 'jelly:top' || key === 'pudding:top') && near(1.2)) { tapDome(); return; }
      if (key === 'kimchijeon:pan' && near(1.4)) { if (startStep('kimchijeon', 'pan', 'pourJ', VOICE.kitchenPour())) audio.playNoise(0.9, 0.18, 700, 0.5); return; }
      if (key === 'kimchijeon:ready' && near(1.4)) { if (startStep('kimchijeon', 'ready', 'flip', VOICE.kitchenJeonFlip())) { audio.playFreq(400, 'sine', 0.15, 0.3); later(() => audio.playFreq(800, 'sine', 0.15, 0.3), 250); later(() => audio.playNoise(0.3, 0.3, 3000, 0.6), 1000); } return; }
      if (key === 'gyeranmari:pan' && near(1.4)) { if (startStep('gyeranmari', 'pan', 'pourE', VOICE.kitchenEggPour())) audio.playNoise(0.9, 0.18, 900, 0.5); return; }
      if (key === 'gyeranmari:roll' && near(1.5)) { rollEgg(); return; }
      if (key === 'gyeranmari:cut' && near(1.5)) { cutEggRoll(); return; }
      if (key === 'sodapop:top' && near(1.2)) { fizz(); return; }
      if (g.menu === 'skewer' && g.step === 'cut') {
        const f = g.st.fruits.filter(q => q.cutT == null).find(q => Math.hypot(x - (L.cx + (q.i - 1.5) * L.R * 0.55), y - L.cy) < L.R * 0.3);
        if (f) cutFruit(f);
      }
      return;
    }
    if (g.phase === 'serve') {
      if (Math.hypot(x - L.cx, y - L.cy) < L.R * 1.5) { g.drag = { plate: true, x, y, sx: x, sy: y }; return; }
      if (Math.hypot(x - L.gx, y - (L.gy - L.S * 0.5)) < L.S) serve(L.cx, L.cy);
    }
  };
  const onMove = (e) => {
    const g = G.current; if (!g) return; const [x, y] = pos(e);
    if (g.drag) { g.drag.x = x; g.drag.y = y; return; }
    if (g.paint) { if (g.menu === 'pizza') paintSauce(x, y); else paintRub(x, y); }
    if (g.drawing) drawMove(x, y);
    if (g.stirP) stirMove(x, y);
  };
  const onUp = () => {
    const g = G.current; if (!g) return; const d = g.drag; g.paint = false;
    if (g.drawing) { g.drawing = false; sync(); }
    g.stirP = null;
    if (!d) return;
    g.drag = null;
    const moved = Math.hypot(d.x - d.sx, d.y - d.sy) > 14;
    if (d.plate) { serve(moved ? d.x : g.L.cx, moved ? d.y : g.L.cy); return; }
    addIngredient(d.id, moved ? d.x : d.tile.x, moved ? d.y : d.tile.y, moved);
  };

  // ── 그림 루프 ──
  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return undefined;
    let raf = 0, last = performance.now(); const t0 = last;
    let eatCv = null; const lastCv = canvasRef.current;
    if (import.meta.env.DEV) { cv.__k = true; window.__k = { get g() { return G.current; }, finish: () => finishCooking() }; }
    const loop = (now) => {
      const g = G.current;
      if (!g) { raf = requestAnimationFrame(loop); return; }
      const dt = Math.min(0.05, (now - last) / 1000); last = now; g.t = (now - t0) / 1000; const t = g.t;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
      if (W > 0 && H > 0) {
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const L = layout(W, H); const wasLand = g.L && g.L.land; g.L = L;
        if (wasLand !== L.land) sync();
        const st = g.st, gu = guest();
        drawBackground(ctx, W, H, L);

        // 손님
        const arriveK = g.phase === 'arrive' ? easeOut((t - g.phaseT) / 0.9) : 1;
        const gxNow = -L.S + (L.gx + L.S) * arriveK;
        const hopY = g.phase === 'arrive' && !gu.ride ? -Math.abs(Math.sin((t - g.phaseT) * 9)) * L.S * 0.08 * (1 - arriveK) : 0;
        let mouth = 0;
        if (g.phase === 'eat') {
          const e = t - g.phaseT;
          if (g.blowAt != null && e > g.blowAt - 0.6 && e < g.blowAt + 0.3) mouth = 0.35;
          if (g.song && !g.song.done && t >= g.song.t0) {
            const a = songRef.current, live = !!(a && a.src && !a.paused && a.currentTime >= SONG_FROM - 0.5);
            const sec = live ? a.currentTime : SONG_FROM + (t - g.song.t0);
            if (live) a.volume = clamp01(Math.min((sec - SONG_FROM) / 0.5, (SONG_TO - sec) / 0.7));
            // 가사: 지금 줄(사이 반주 때는 다음 줄을 흐리게), 진행만큼 색칠 (React 를 매 화면 다시 그리지 않게 CSS 변수로)
            const k = BDAY_MP3_LINES.findIndex(([s0, s1]) => sec >= s0 && sec < s1);
            let show = BDAY_MP3_LINES.findIndex(([, s1]) => sec < s1); if (show < 0) show = BDAY_MP3_LINES.length - 1;
            if (show !== g.lyricK) { g.lyricK = show; sync(); }
            const lb = lyricRef.current;
            if (lb) { const [s0, s1] = BDAY_MP3_LINES[show]; lb.style.setProperty('--p', `${Math.round(clamp01((sec - s0) / (s1 - s0)) * 100)}%`); lb.style.opacity = k >= 0 ? '1' : '0.6'; }
            g.happyUntil = t + 0.2;
            if (k >= 0) mouth = Math.max(mouth, 0.22 * Math.abs(Math.sin(sec * 4)));
            if (Math.random() < 0.04) g.parts.push({ kind: 'note', x: L.gx + (Math.random() - 0.5) * L.S * 1.2, y: L.gy - L.S * 1.0, vx: (Math.random() - 0.5) * 20, vy: -45, born: t, life: 2, col: ['#f472b6', '#8b5cf6', '#f59e0b', '#22c55e'][Math.floor(Math.random() * 4)], ch: Math.random() < 0.5 ? '♪' : '♫' });
            if (sec >= SONG_TO || (a && a.ended)) afterSong();
          }
          g.biteAt.forEach(at => { const k = (e - (at - 0.4)) / 0.5; if (k > 0 && k < 1) mouth = Math.max(mouth, Math.sin(k * Math.PI)); const ch = e - at; if (ch > 0.1 && ch < 0.7) mouth = Math.max(mouth, 0.25 * Math.abs(Math.sin(ch * 18))); });
        }
        const happy = t < g.happyUntil;
        const oy = L.gy + hopY + (happy ? -Math.abs(Math.sin(t * 6)) * L.S * 0.05 : 0);
        ctx.save(); ctx.translate(gxNow, oy);
        ctx.beginPath(); ctx.rect(-L.S * 2, -L.S * 3, L.S * 4, L.counterY - oy + L.S * 3 + 2); ctx.clip();   // 카운터 아래는 가림
        GUEST_FN[gu.id](ctx, L.S, t, happy, mouth, 1 - arriveK);
        ctx.restore();
        // 말풍선
        if (g.phase !== 'arrive') {
          const bx = gxNow + L.S * (L.land ? 0.42 : 0.62), by = L.gy - L.S * (L.land ? 1.42 : 1.15), br = L.S * 0.26;
          ctx.save(); shadowOn(ctx, 10, 3, 'rgba(0,0,0,0.15)');
          ctx.fillStyle = '#ffffff'; ell(ctx, bx, by, br * 1.25, br); ctx.fill();
          ctx.beginPath(); ctx.moveTo(bx - br * 0.6, by + br * 0.6); ctx.lineTo(bx - br * 1.05, by + br * 1.25); ctx.lineTo(bx - br * 0.15, by + br * 0.85); ctx.fill(); shadowOff(ctx);
          if (g.phase === 'end' || g.phase === 'given') { drawHeart(ctx, bx, by + br * 0.2, br * 0.9 * (1 + Math.sin(t * 6) * 0.08), '#f43f5e'); }
          else { drawIcon(ctx, gu.fav, bx - br * 0.18, by, br * 0.62); drawHeart(ctx, bx + br * 0.75, by - br * 0.35, br * 0.32 * (1 + Math.sin(t * 5) * 0.12), '#f472b6'); }
          ctx.restore();
        }
        // 손님 앞 음식 (나르기·먹기·끝)
        if (g.phase === 'carry' || g.phase === 'eat' || g.phase === 'end' || g.phase === 'given') {
          const sc = L.S * (SERVE_SC[g.menu] || 0.3) / L.R;   // 손님 얼굴(입)을 가리지 않는 크기
          let Rs = L.R * sc, fx = L.serveX, fy = L.counterY - Rs * (SERVE_DY[g.menu] || 0);
          if (g.phase === 'carry') {
            const k = easeOut((t - g.carry.t0) / 0.7);
            fx = g.carry.x0 + (fx - g.carry.x0) * k; fy = g.carry.y0 + (fy - g.carry.y0) * k - Math.sin(k * Math.PI) * L.S * 0.5;
            Rs = L.R + (Rs - L.R) * k;
            if (k >= 1) startEat();
          }
          // 촛불 끄기: 연기
          if (g.phase === 'eat' && g.blowAt != null && t - g.phaseT > g.blowAt && st.candles.some(c => c.lit)) {
            const cg = cakeGeom(fx, fy, Rs);
            st.candles.forEach(c => { c.lit = false; const cx = fx + c.x * cg.rx * 0.78, cy = cg.topY + c.y * cg.ry * 0.78 - Rs * 0.38; for (let i = 0; i < 4; i++) g.parts.push({ kind: 'smoke', x: cx, y: cy, vx: (Math.random() - 0.5) * 14, vy: -30 - Math.random() * 20, born: t + i * 0.1, life: 1.5, r: Rs * 0.05 }); });
          }
          const eaten = g.phase === 'end' ? 3 : g.bites.length;
          if (g.menu === 'juice') drawFood(ctx, 'juice', { ...st, fillK: 1 - eaten / 3 }, fx, fy, Rs, t);   // 주스는 베어 먹지 않고 쭉쭉 마셔서 줄어든다
          else if (g.menu === 'coffee') drawFood(ctx, 'coffee', { ...st, drinkK: 1 - eaten / 3 }, fx, fy, Rs, t);
          else if (g.menu === 'sodapop') drawFood(ctx, 'sodapop', { ...st, drinkK: 1 - eaten / 3 }, fx, fy, Rs, t);
          else if (eaten === 0) drawFood(ctx, g.menu, st, fx, fy, Rs, t);
          else {
            // 먹은 만큼 오른쪽부터 베어 문 자국
            const pad = Rs * 1.8, size = Math.ceil(pad * 2 * dpr);
            if (!eatCv || eatCv.width !== size) { eatCv = document.createElement('canvas'); eatCv.width = eatCv.height = size; }
            const ec = eatCv.getContext('2d'); ec.setTransform(1, 0, 0, 1, 0, 0); ec.clearRect(0, 0, size, size); ec.setTransform(dpr, 0, 0, dpr, 0, 0);
            // 그릇은 남기고 음식만 베어 먹는다
            drawDish(ctx, g.menu, fx, fy, Rs);
            if (eaten < 3) {
              drawFood(ec, g.menu, st, pad, pad, Rs, t, { noPlate: true, noBoard: true });
              ec.globalCompositeOperation = 'destination-out';
              const r = rng(5);
              for (let k = 0; k < eaten; k++) for (let i = 0; i < 7; i++) {
                // 피자는 손님 입이 있는 위쪽부터, 나머지는 오른쪽부터
                const top = BITE_FROM_TOP[g.menu], ice = g.menu === 'icecream';
                const along = Rs * (ice ? 1.3 - k * 0.85 : 1.05 - k * 0.7) + (r() - 0.5) * Rs * 0.2, across = (i - 3) * Rs * 0.45;
                const ex = pad + (top ? across : along), ey = pad + (top ? -along : across);
                ec.beginPath(); ec.arc(ex, ey, Rs * 0.5, 0, TAU); ec.fill();
              }
              ec.globalCompositeOperation = 'source-over';
              ctx.drawImage(eatCv, fx - pad, fy - pad, pad * 2, pad * 2);
            }
          }
        }

        // 주방 탁자 위
        if (g.phase === 'cook' || (g.phase === 'serve' && !(g.drag && g.drag.plate))) {
          const m = g.menu;
          if (m === 'pizza') {
            let glow = 0;
            if (g.step === 'bake') { const e = t - g.stepT; st.bake = clamp01(e / 3.2); glow = 0.6 + Math.sin(t * 8) * 0.1; if (e > 3.2) { g.step = 'fromOven'; g.stepT = t; audio.playXylophone(1760, 0.7); setTimeout(() => audio.playXylophone(2093, 0.6), 150); say(VOICE.kitchenDing()); sync(); } else if (Math.floor(e / 0.35) !== g.sizzleN) { g.sizzleN = Math.floor(e / 0.35); audio.playNoise(0.3, 0.12, 5200, 0.6); } }
            const ov = drawOven(ctx, L.ovenX, L.ovenY, L.ovenS, glow);
            // 피자 위치 (오븐 안팎)
            let px = L.cx, py = L.cy, pr = L.R, inOven = false;
            if (g.step === 'toOven') { const k = easeOut((t - g.stepT) / 0.8); px = L.cx + (ov.wx - L.cx) * k; py = L.cy + (ov.wy - L.cy) * k; pr = L.R + (ov.wr - L.R) * k; if (k >= 1) { g.step = 'bake'; g.stepT = t; g.sizzleN = -1; sync(); } }
            else if (g.step === 'bake') { px = ov.wx; py = ov.wy; pr = ov.wr; inOven = true; }
            else if (g.step === 'fromOven') { const k = easeOut((t - g.stepT) / 0.8); px = ov.wx + (L.cx - ov.wx) * k; py = ov.wy + (L.cy - ov.wy) * k; pr = ov.wr + (L.R - ov.wr) * k; if (k >= 1 && g.phase === 'cook') { g.step = 'baked'; later(finishCooking, 900); } }
            if (st.sauceFull > 0 && st.sauceFull < 1) st.sauceFull = clamp01((t - g.sauceT) / 0.6);
            if (inOven) { ctx.save(); ctx.beginPath(); ctx.roundRect(L.ovenX - L.ovenS * 0.82, L.ovenY - L.ovenS * 0.42, L.ovenS * 1.64, L.ovenS * 1.15, L.ovenS * 0.1); ctx.clip(); drawPizza(ctx, st, px, py, pr, { noBoard: true }); ctx.restore(); drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, glow); }
            else { drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, 0); drawPizza(ctx, st, px, py, pr, { noBoard: g.step === 'toOven' || g.step === 'fromOven' }); }
            if ((g.step === 'fromOven' || g.step === 'baked' || g.phase === 'serve') && Math.random() < 0.15) g.parts.push({ kind: 'steam', x: px + (Math.random() - 0.5) * pr * 1.2, y: py - pr * 0.2, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 20, born: t, life: 1.4, r: pr * 0.05 });
            if (g.step === 'top' && st.toppings.length) { ctx.save(); ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; ctx.font = `${Math.round(L.ovenS * 0.5)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('👆', L.ovenX, L.ovenY + L.ovenS * 1.35); ctx.restore(); }
          } else if (m === 'sandwich') {
            if (st.topBread != null) st.topBread = clamp01((t - g.coverT) / 0.5);
            drawSandwich(ctx, st, L.cx, L.cy, L.R, t);
          } else if (m === 'skewer') {
            if (g.step === 'cut') {
              drawBoard(ctx, L.cx, L.cy, L.R * 2.6, L.R * 1.25);
              st.fruits.forEach(f => {
                const fx = L.cx + (f.i - 1.5) * L.R * 0.55, fy = L.cy;
                if (f.cutT == null) drawWhole(ctx, f.id, fx, fy + Math.sin(t * 2 + f.i) * 2, L.R * 0.22);
                else {
                  const e = t - f.cutT;
                  if (e < 0.4) drawWhole(ctx, f.id, fx, fy, L.R * 0.22);
                  else [-1, 0, 1].forEach(k => drawPiece(ctx, f.id, fx + k * L.R * 0.13 * Math.min(1, (e - 0.4) * 4), fy + Math.abs(k) * L.R * 0.06, L.R * 0.12, k * 0.3));
                }
              });
              if (g.knife) { const e = t - g.knife.t0; if (e < 0.6) { const down = Math.abs(Math.sin(e / 0.6 * Math.PI * 2)); drawKnife(ctx, g.knife.x + L.R * 0.05, g.knife.y - L.R * 0.45 + down * L.R * 0.3, L.R * 0.75, -0.35); } }
            } else drawSkewer(ctx, st, L.cx, L.cy, L.R);
          } else if (m === 'cake') {
            if (st.rub && st.rub.full > 0 && st.rub.full < 1) st.rub.full = clamp01((t - st.rub.fullT) / 0.6);
            drawCake(ctx, st, L.cx, L.cy, L.R, t);
          } else if (m === 'kimbap') {
            const kg = kimbapGeom(L.cx, L.cy, L.R);
            if (g.step === 'cut' || g.phase === 'serve') {
              if (g.phase === 'serve') drawKimbapPlate(ctx, st, L.cx, L.cy, L.R);
              else {
                drawBoard(ctx, L.cx, L.cy, L.R * 2.7, L.R * 0.95);
                drawKimbapRoll(ctx, st, L.cx, L.cy, L.R * 2.2, L.R * 0.2, st.cut);
                if (g.knife) { const e = t - g.knife.t0; if (e < 0.6) { const down = Math.abs(Math.sin(e / 0.6 * Math.PI * 2)); drawKnife(ctx, g.knife.x + L.R * 0.05, g.knife.y - L.R * 0.45 + down * L.R * 0.3, L.R * 0.75, -0.35); } }
                else if (st.cut === 0) { ctx.save(); ctx.font = `${Math.round(L.R * 0.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; ctx.fillText('👆', L.cx + L.R * 0.8, L.cy + L.R * 0.6); ctx.restore(); }
              }
            } else {
              const rollK = g.step === 'roll' ? clamp01((t - g.rollT) / 1.4) : 0;
              if (rollK >= 1 && g.step === 'roll') { g.step = 'cut'; say(VOICE.kitchenCut()); sync(); }
              drawMat(ctx, kg);
              const edge = kg.ly0 + kg.lh * (1 - easeOut(rollK) * 0.92);
              ctx.save(); ctx.beginPath(); ctx.rect(kg.lx0 - 2, kg.ly0 - 2, kg.lw + 4, edge - kg.ly0 + 2); ctx.clip();
              drawLaver(ctx, kg.lx0, kg.ly0, kg.lw, kg.lh);
              if (st.rub && st.rub.cv) { ctx.save(); ctx.beginPath(); ctx.rect(kg.lx0, kg.ly0 + kg.lh * 0.18, kg.lw, kg.lh * 0.82); ctx.clip(); ctx.drawImage(st.rub.cv, kg.lx0, kg.ly0, kg.lw, kg.lh); ctx.restore(); }
              st.layers.forEach((l, i) => drawStrip(ctx, l.id, kg.lx0 + kg.lw * 0.04, kg.lx0 + kg.lw * 0.96, kg.ly0 + kg.lh * (0.86 - i * 0.1), kg.lh * 0.075, l.seed || i));
              ctx.restore();
              if (rollK > 0) {
                const rr = kg.lh * (0.07 + rollK * 0.09);
                ctx.save(); shadowOn(ctx, rr * 0.4, rr * 0.2);
                ctx.fillStyle = lg(ctx, 0, edge - rr, 0, edge + rr, [[0, '#3a4a38'], [0.35, '#1d281d'], [1, '#0d140d']]);
                ctx.beginPath(); ctx.roundRect(kg.lx0, edge - rr, kg.lw, rr * 2, rr); ctx.fill(); shadowOff(ctx);
                ctx.strokeStyle = 'rgba(160,190,150,0.3)'; ctx.lineWidth = rr * 0.12; ctx.beginPath(); ctx.moveTo(kg.lx0 + rr, edge - rr * 0.5); ctx.lineTo(kg.lx0 + kg.lw - rr, edge - rr * 0.5); ctx.stroke();
                ctx.restore();
              }
            }
          } else if (m === 'icecream') {
            drawIceCream(ctx, st, L.cx, L.cy, L.R, t);
          } else if (DISH_NEW.includes(m)) {
            dishTick();
            const e = t - (g.stepT || 0), serving = g.phase === 'serve';
            const finger = (fx, fy) => { ctx.save(); ctx.font = `${Math.round(L.R * 0.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; ctx.fillText('👆', fx, fy + Math.sin(t * 6) * L.R * 0.04); ctx.restore(); };
            if (m === 'juice') {
              if (serving || g.step === 'poured') drawJuice(ctx, st, L.cx, L.cy, L.R, t);
              else if (g.step === 'pour') {
                // 믹서를 기울여 컵에 따른다
                const fk = easeOut(clamp01((e - 0.35) / 1.2)), tilt = easeOut(clamp01(e / 0.4)) * 1.0;
                drawJuice(ctx, { ...st, fillK: fk }, L.cx, L.cy, L.R, t);
                const bx = L.cx - L.R * 0.95, by = L.cy - L.R * 0.95, s = L.R * 0.7, bg = blenderGeom(0, 0, s);
                const sx = bx + Math.cos(tilt) * bg.hw1 - Math.sin(tilt) * bg.top, sy = by + Math.sin(tilt) * bg.hw1 + Math.cos(tilt) * bg.top;
                if (e > 0.3 && e < 1.55) {
                  const ly = juiceSurface(glassGeom(L.cx, L.cy, L.R), L.R, fk);
                  ctx.save(); ctx.strokeStyle = rgbStr(juiceMix(st), 0.95); ctx.lineWidth = L.R * 0.06; ctx.lineCap = 'round';
                  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + L.R * 0.06, sy + L.R * 0.08, sx + L.R * 0.08 + Math.sin(t * 20) * L.R * 0.005, ly); ctx.stroke(); ctx.restore();
                }
                ctx.save(); ctx.translate(bx, by); ctx.rotate(tilt); drawBlender(ctx, st, 0, 0, s, t, { blend: 1, level: juiceLevel(st) * (1 - fk), noLid: true }); ctx.restore();
              } else {
                const bl = g.step === 'blend' ? clamp01(e / 2.2) : 0;
                drawBlender(ctx, st, L.cx, L.cy, L.R, t, { blend: bl, level: juiceLevel(st) * easeOut(clamp01((bl - 0.15) / 0.7)), shake: bl > 0 && bl < 1 ? Math.sin(t * 60) * L.R * 0.012 : 0 });
                if (g.step === 'fill' && st.layers.length && !g.fly.length) finger(L.cx + L.R * 0.55, L.cy + L.R * 0.6);
              }
            } else if (m === 'cookie') {
              if (serving) drawCookiePlate(ctx, st, L.cx, L.cy, L.R);
              else if (g.step === 'deco') drawCookieTray(ctx, st, L.cx, L.cy, L.R);
              else {
                const glow = g.step === 'bake' ? 0.6 + Math.sin(t * 8) * 0.1 : 0;
                const ov = drawOven(ctx, L.ovenX, L.ovenY, L.ovenS, glow), wr = ov.wr * 0.9;
                let px = L.cx, py = L.cy, pr = L.R;
                if (g.step === 'toOven') { const k = easeOut(e / 0.8); px = L.cx + (ov.wx - L.cx) * k; py = L.cy + (ov.wy - L.cy) * k; pr = L.R + (wr - L.R) * k; }
                else if (g.step === 'fromOven') { const k = easeOut(e / 0.8); px = ov.wx + (L.cx - ov.wx) * k; py = ov.wy + (L.cy - ov.wy) * k; pr = wr + (L.R - wr) * k; }
                if (g.step === 'bake') { ctx.save(); ctx.beginPath(); ctx.roundRect(L.ovenX - L.ovenS * 0.82, L.ovenY - L.ovenS * 0.42, L.ovenS * 1.64, L.ovenS * 1.15, L.ovenS * 0.1); ctx.clip(); drawCookieTray(ctx, st, ov.wx, ov.wy, wr); ctx.restore(); drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, glow); }
                else { drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, 0); drawCookieTray(ctx, st, px, py, pr); }
                if (g.step === 'cut' && st.layers.length && !g.fly.length) finger(L.ovenX, L.ovenY + L.ovenS * 1.35);
                if (g.step === 'fromOven' && Math.random() < 0.15) g.parts.push({ kind: 'steam', x: px + (Math.random() - 0.5) * pr * 1.5, y: py - pr * 0.3, vx: 0, vy: -40, born: t, life: 1.2, r: pr * 0.06 });
              }
            } else if (m === 'riceball') {
              const sq = g.step === 'press' && g.squishT && t - g.squishT < 0.3 ? Math.sin((t - g.squishT) / 0.3 * Math.PI) : 0;
              drawRiceball(ctx, st, L.cx, L.cy, L.R, t, { squish: sq });
              if (g.step === 'press' && t - (g.squishT || g.stepT || 0) > 1.0) finger(L.cx + L.R * 0.5, L.cy + L.R * 0.2);
            } else if (m === 'ramen') {
              if (serving) drawRamenBowl(ctx, st, L.cx, L.cy, L.R, t);
              else {
                const water = g.step === 'water' ? 0 : g.step === 'pour' ? clamp01(e / 1.0) : 1;
                const boil = g.step === 'boil' ? clamp01(e / 1.2) : g.step === 'add' ? 0.5 : 0;
                drawRamenPot(ctx, st, L.cx, L.cy, L.R, t, { water, boil, fire: water > 0 });
                if (g.step === 'pour') {
                  // 주전자에서 물 줄기
                  ctx.save(); ctx.strokeStyle = 'rgba(190,225,245,0.9)'; ctx.lineWidth = L.R * 0.07; ctx.lineCap = 'round';
                  ctx.beginPath(); ctx.moveTo(L.cx + L.R * 0.95, L.cy - L.R * 1.3); ctx.quadraticCurveTo(L.cx + L.R * 0.35, L.cy - L.R * 1.1, L.cx + L.R * 0.15 + Math.sin(t * 25) * 2, L.cy); ctx.stroke();
                  ctx.translate(L.cx + L.R * 1.1, L.cy - L.R * 1.35); ctx.rotate(-0.6); shadowOn(ctx, L.R * 0.08, L.R * 0.03);
                  ctx.fillStyle = lg(ctx, -L.R * 0.3, 0, L.R * 0.3, 0, [[0, '#93c5fd'], [0.5, '#dbeafe'], [1, '#60a5fa']]); ctx.beginPath(); ctx.roundRect(-L.R * 0.28, -L.R * 0.22, L.R * 0.56, L.R * 0.44, L.R * 0.12); ctx.fill(); shadowOff(ctx);
                  ctx.restore();
                }
                if (g.step === 'water') finger(L.cx + L.R * 0.3, L.cy + L.R * 0.35);
              }
              if ((serving || g.step === 'boil' || g.step === 'add') && Math.random() < 0.15) g.parts.push({ kind: 'steam', x: L.cx + (Math.random() - 0.5) * L.R * 1.2, y: L.cy - L.R * 0.2, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 20, born: t, life: 1.4, r: L.R * 0.06 });
            } else if (m === 'donut') {
              if (serving || g.step === 'glaze') drawDonuts(ctx, st, L.cx, L.cy, L.R, t);
              else {
                const pk = g.step === 'toPlate' ? easeOut(clamp01(e / 0.7)) : 0, frying = g.step === 'frying';
                if (pk < 1) { ctx.save(); ctx.globalAlpha = 1 - pk; drawFryPot(ctx, L.cx, L.cy, L.R, t); ctx.restore(); }
                if (pk > 0) { ctx.save(); ctx.globalAlpha = pk; drawRoundPlate(ctx, L.cx, L.cy, L.R * 1.12); ctx.restore(); }
                DONUT_POS.forEach((_, i) => {
                  const [dx, dy] = donutAt(L.cx, L.cy, L.R, i), r = L.R * 0.36, bob = frying ? Math.sin(t * 6 + i * 2) * L.R * 0.01 : 0;
                  if (frying) {
                    ctx.save(); ctx.lineWidth = Math.max(1, r * 0.03);
                    for (let j = 0; j < 14; j++) { const ph = (t * 2 + j * 0.31) % 1, a = j / 14 * TAU + i, d = r * (1.02 + ph * 0.15), br = r * 0.06 * (1 - ph) + 1; ctx.strokeStyle = `rgba(255,250,220,${0.9 * (1 - ph)})`; ell(ctx, dx + Math.cos(a) * d, dy + Math.sin(a) * d, br, br); ctx.stroke(); }
                    ctx.restore();
                  }
                  drawDonut(ctx, st.fryK || 0, null, dx, dy + bob, r);
                });
                if (g.step === 'fry') finger(L.cx + L.R * 0.75, L.cy + L.R * 0.75);
              }
            }
          } else if (DISH_NEW3.includes(m)) {
            dishTick3();
            const s = g.step, e = t - (g.stepT || 0), serving = g.phase === 'serve', R = L.R, cx = L.cx, cy = L.cy;
            const finger = (fx, fy) => { ctx.save(); ctx.font = `${Math.round(R * 0.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; ctx.fillText('👆', fx, fy + Math.sin(t * 6) * R * 0.04); ctx.restore(); };
            const circleHint = (r) => { if (!g.stirP) finger(cx + Math.cos(t * 3) * R * r, cy + Math.sin(t * 3) * R * r * 0.7 + R * 0.15); };
            const steam = (x0, y0, w, n = 0.15) => { if (Math.random() < n) g.parts.push({ kind: 'steam', x: x0 + (Math.random() - 0.5) * w, y: y0, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 20, born: t, life: 1.4, r: R * 0.06 }); };
            const knifeAnim = () => { if (g.knife) { const ek = t - g.knife.t0; if (ek < 0.6) { const down = Math.abs(Math.sin(ek / 0.6 * Math.PI * 2)); drawKnife(ctx, g.knife.x + R * 0.05, g.knife.y - R * 0.45 + down * R * 0.3, R * 0.75, -0.35); } } };
            const bubbles = (x0, y0, rr, n = 16) => { ctx.save(); ctx.lineWidth = Math.max(1, R * 0.01); for (let j = 0; j < n; j++) { const ph = (t * 2 + j * 0.29) % 1, a = j / n * TAU, d = rr * (0.95 + ph * 0.15), br = R * 0.02 * (1 - ph) + 1; ctx.strokeStyle = `rgba(255,250,220,${0.8 * (1 - ph)})`; ell(ctx, x0 + Math.cos(a) * d, y0 + Math.sin(a) * d * 0.7, br, br); ctx.stroke(); } ctx.restore(); };
            if (serving) {
              drawFood(ctx, m, st, cx, cy, R, t);
              if (['goguma', 'tteokgalbi', 'donkatsu', 'bibimbap', 'kimchijeon', 'gyeranmari'].includes(m)) steam(cx, cy - R * 0.2, R * 1.2, 0.12);
            } else if (m === 'goguma') {
              if (s === 'top') { drawGogumaPlate(ctx, st, cx, cy, R, t); steam(cx, cy - R * 0.2, R * 1.4, 0.15); }
              else if (s === 'open') {
                const k = easeOut(clamp01(e / 0.9));
                ctx.save(); ctx.globalAlpha = 1 - k; drawCoals(ctx, cx, cy, R, t, 0.5); ctx.restore();
                ctx.save(); ctx.globalAlpha = k; drawOvalPlate(ctx, cx, cy, R * 1.3, R * 0.9); ctx.restore();
                [0, 1, 2].forEach(i => { const [gx, gy, rot] = gogumaAt(cx, cy, R, i, 1 - 0.05 * k); ctx.save(); ctx.translate(gx, gy); ctx.rotate(rot); if (k < 0.5) foilWrap(ctx, R * GOGUMA_L, 1, 1, 1650 + i); else gogumaOpen(ctx, R * GOGUMA_L, (k - 0.5) * 2, 1700 + i); ctx.restore(); });
                steam(cx, cy - R * 0.2, R * 1.4, 0.25);
              } else {
                const fireK = s === 'wrap' ? 0 : s === 'toFire' ? easeOut(clamp01(e / 0.9)) : 1;
                if (fireK < 1) { ctx.save(); ctx.globalAlpha = 1 - fireK; drawBoard(ctx, cx, cy, R * 2.6, R * 1.3); ctx.restore(); }
                if (fireK > 0) { ctx.save(); ctx.globalAlpha = fireK; drawCoals(ctx, cx, cy, R, t, s === 'roast' || s === 'ready' ? 1 : fireK * 0.6); ctx.restore(); }
                [0, 1, 2].forEach(i => {
                  const [gx, gy, rot] = gogumaAt(cx, cy, R, i), wt = st.wrap[i], wk = wt == null ? 0 : easeOut(clamp01((t - wt) / 0.5)), jig = s === 'roast' ? Math.sin(t * 20 + i) * R * 0.004 : 0;
                  ctx.save(); ctx.translate(gx + jig, gy); ctx.rotate(rot); if (wk < 1) sweetPotato(ctx, R * GOGUMA_L, i); if (wk > 0) foilWrap(ctx, R * GOGUMA_L, wk, (st.bake || 0) * 0.6, 1650 + i); ctx.restore();
                });
                if (s === 'roast' || s === 'ready') steam(cx, cy - R * 0.3, R * 2, 0.2);
                if (s === 'wrap') { const i = st.wrap.findIndex(w => w == null); if (i >= 0) { const [gx, gy] = gogumaAt(cx, cy, R, i); finger(gx + R * 0.12, gy + R * 0.32); } }
                if (s === 'ready') finger(cx + R * 0.3, cy + R * 0.45);
              }
            } else if (m === 'tteokgalbi') {
              if (s === 'mix' || s === 'knead') {
                drawMixBowl(ctx, cx, cy, R);
                const k = s === 'knead' ? clamp01(st.stir) : 0, ca = Math.cos(g.stirAng * 0.3), sa = Math.sin(g.stirAng * 0.3);
                if (k < 1) { ctx.save(); ctx.globalAlpha = 1 - k * 0.9; st.layers.forEach(l => drawDeco(ctx, l.id, cx + (l.x * ca - l.y * sa) * R, cy + (l.x * sa + l.y * ca) * R, R * 0.27, l.rot + g.stirAng * 0.3, l.v)); ctx.restore(); }
                if (k > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.6); patty(ctx, cx, cy, R * 0.55 * (0.6 + 0.4 * k), 0, 1990, false); ctx.restore(); }
                if (s === 'knead') circleHint(0.4);
              } else if (s === 'shape') {
                drawBoard(ctx, cx, cy, R * 2.6, R * 1.5);
                const left = 1 - st.patties / PATTY_N;
                if (left > 0) patty(ctx, cx + R * 0.95, cy + R * 0.4, R * 0.32 * Math.sqrt(left) + R * 0.06, 0, 1990, false);
                for (let i = 0; i < st.patties; i++) {
                  const [a, b] = TG_POS[i], sq = i === st.patties - 1 && t - (g.tapT || 0) < 0.3 ? 1 + Math.sin((t - g.tapT) / 0.3 * Math.PI) * 0.15 : 1;
                  ctx.save(); ctx.translate(cx + a * R * 0.9, cy + b * R * 0.9); ctx.scale(sq, 2 - sq); patty(ctx, 0, 0, R * 0.34, 0, 1800 + i, false); ctx.restore();
                }
                if (st.patties < PATTY_N && t - (g.tapT || 0) > 1) finger(cx + R * 0.3, cy + R * 0.55);
              } else {
                const pk = s === 'toPlate' ? easeOut(clamp01(e / 0.7)) : s === 'top' ? 1 : 0;
                if (pk < 1) { ctx.save(); ctx.globalAlpha = 1 - pk; drawPan(ctx, cx, cy, R * 1.05, s !== 'toPan'); ctx.restore(); }
                if (s === 'top') drawTgPlate(ctx, st, cx, cy, R, t);
                else {
                  if (pk > 0) { ctx.save(); ctx.globalAlpha = pk; drawRoundPlate(ctx, cx, cy, R * 1.1); ctx.restore(); }
                  let fsc = 1, lift = 0;
                  if (s === 'flip') { const q = clamp01(e / 0.6); fsc = Math.max(0.08, Math.abs(Math.cos(q * Math.PI))); lift = Math.sin(q * Math.PI) * R * 0.2; }
                  const inK = s === 'toPan' ? easeOut(clamp01(e / 0.8)) : 1, marked = s === 'sizzle2' || s === 'toPlate' || (s === 'flip' && e > 0.3);
                  TG_POS.forEach(([a, b], i) => {
                    ctx.save(); ctx.globalAlpha = inK; ctx.translate(cx + a * R * 0.85, cy + b * R * 0.85 - lift); ctx.scale(1, fsc);
                    patty(ctx, 0, 0, R * 0.34, st.bake || 0, 1800 + i, marked); ctx.restore();
                  });
                  if (s === 'sizzle' || s === 'sizzle2') { TG_POS.forEach(([a, b]) => bubbles(cx + a * R * 0.85, cy + b * R * 0.85, R * 0.36, 10)); steam(cx, cy - R * 0.2, R * 1.4, 0.15); }
                  if (s === 'ready') finger(cx + R * 0.3, cy + R * 0.45);
                }
              }
            } else if (m === 'oikimchi') {
              const board = () => drawBoard(ctx, cx, cy, R * 2.6, R * 1.6);
              if (s === 'cut') {
                board();
                [0, 1, 2].forEach(i => {
                  const x0 = cx + (i - 1) * R * 0.75, ct = st.cuke[i];
                  if (ct == null || t - ct < 0.4) { ctx.save(); ctx.translate(x0, cy + (ct == null ? Math.sin(t * 2 + i) * 2 : 0)); ctx.rotate(Math.PI / 2); cucumber(ctx, R * 1.2); ctx.restore(); }
                  else { const k = clamp01((t - ct - 0.4) * 4); [-1.5, -0.5, 0.5, 1.5].forEach((q, j) => stamp(ctx, 'ck:0', 80, 2.4, (c, u) => { shadowOn(c, u * 0.1, u * 0.05); cukeSlice(c, u, 0); shadowOff(c); }, x0 + (j % 2 ? 1 : -1) * R * 0.08 * k, cy + q * R * 0.24 * (1 + 0.2 * k), R * 0.16, j)); }
                });
                knifeAnim();
                if (!g.knife || t - g.knife.t0 > 0.6) { const i = st.cuke.findIndex(q => q == null); if (i >= 0) finger(cx + (i - 1) * R * 0.75 + R * 0.18, cy + R * 0.55); }
              } else if (s === 'toBowl') {
                const k = easeOut(clamp01(e / 0.9));
                ctx.save(); ctx.globalAlpha = 1 - k; board(); ctx.restore();
                ctx.save(); ctx.globalAlpha = k; drawKimchiBowl(ctx, st, cx, cy, R, t, { red: 0 }); ctx.restore();
              } else {
                const red = s === 'mix' ? clamp01(st.stir) * (st.chili ? 1 : 0.15) : 0;
                drawKimchiBowl(ctx, st, cx, cy, R, t, { red, ang: s === 'mix' ? g.stirAng : 0 });
                if (s === 'mix') circleHint(0.35);
              }
            } else if (m === 'donkatsu') {
              if (s === 'dip') {
                const by = cy - R * 0.5, hy0 = cy + R * 0.5;
                KATSU_BOWLS.forEach((k, i) => {
                  const bx = cx + (i - 1) * R * 0.85;
                  if (i === st.coat && (g.dipT == null || t - g.dipT > 0.75)) { ctx.save(); ctx.strokeStyle = `rgba(250,204,21,${0.55 + Math.sin(t * 6) * 0.35})`; ctx.lineWidth = R * 0.05; ell(ctx, bx, by, R * 0.46, R * 0.4); ctx.stroke(); ctx.restore(); }
                  dipBowl(ctx, bx, by, R * 0.38, k);
                });
                let kx = cx, ky = hy0, ks = 1;
                if (g.dipT != null && t - g.dipT < 0.75) { const q = (t - g.dipT) / 0.75, k2 = Math.sin(q * Math.PI), bx = cx + (g.dipTo - 1) * R * 0.85; kx = cx + (bx - cx) * k2; ky = hy0 + (by - hy0) * k2; ks = 1 - 0.45 * k2; }
                ctx.save(); ctx.translate(kx, ky); ctx.scale(ks, ks); katsu(ctx, R * 1.2, R * 0.66, st.coat, 0); ctx.restore();
                if (st.coat < 3 && (g.dipT == null || t - g.dipT > 0.9)) finger(cx + R * 0.35, cy + R * 0.8);
              } else if (s === 'fry' || s === 'frying' || s === 'toBoard') {
                const bk = s === 'toBoard' ? easeOut(clamp01(e / 0.8)) : 0;
                if (bk < 1) { ctx.save(); ctx.globalAlpha = 1 - bk; drawFryPot(ctx, cx, cy, R, t); ctx.restore(); }
                if (bk > 0) { ctx.save(); ctx.globalAlpha = bk; drawBoard(ctx, cx, cy, R * 2.4, R * 1.3); ctx.restore(); }
                if (s === 'frying') bubbles(cx, cy, R * 0.72, 22);
                ctx.save(); ctx.translate(cx, cy + (s === 'frying' ? Math.sin(t * 6) * R * 0.01 : 0)); katsu(ctx, R * 1.3, R * 0.72, 3, st.fryK || 0); ctx.restore();
                if (s === 'fry') finger(cx + R * 0.65, cy + R * 0.65);
                if (s === 'frying') steam(cx, cy - R * 0.2, R * 1.2, 0.15);
              } else if (s === 'cut') {
                drawBoard(ctx, cx, cy, R * 2.4, R * 1.3);
                katsuSliced(ctx, cx, cy, R * 1.5, R * 0.82, st.cut, R * 0.025);
                knifeAnim();
                if (st.cut === 0 && !g.knife) finger(cx + R * 0.6, cy + R * 0.55);
              } else {
                const pk = s === 'plate' ? easeOut(clamp01(e / 0.8)) : 1;
                ctx.save(); ctx.globalAlpha = pk; drawKatsuPlate(ctx, st, cx, cy, R, t); ctx.restore();
                if (s === 'draw' && !st.strokes.length) finger(cx + R * 0.3 + Math.cos(t * 2) * R * 0.4, cy + Math.sin(t * 4) * R * 0.2);
              }
            } else if (m === 'bibimbap') {
              const mix = s === 'mix' ? clamp01(st.stir) : 0;
              drawBibimbap(ctx, st, cx, cy, R, t, { mix, ang: s === 'mix' ? g.stirAng * 0.4 : 0 });
              steam(cx, cy - R * 0.3, R * 1.4, 0.1);
              if (s === 'mix') circleHint(0.4);
            } else if (m === 'kimchijeon') {
              const ids = jeonIds(st);
              if (s === 'mix' || s === 'knead') { drawJeonBowl(ctx, st, cx, cy, R, s === 'knead' ? clamp01(st.stir) : 0, g.stirAng); if (s === 'knead') circleHint(0.4); }
              else if (s === 'top') { drawJeonPlate(ctx, st, cx, cy, R, t); steam(cx, cy - R * 0.2, R * 1.4, 0.12); }
              else {
                const pk = s === 'toPlate' ? easeOut(clamp01(e / 0.8)) : 0, pdy = s === 'flip' ? -Math.sin(clamp01(e / 0.25) * Math.PI) * R * 0.1 : 0;
                if (pk < 1) { ctx.save(); ctx.globalAlpha = 1 - pk; drawPan(ctx, cx, cy + pdy, R * 1.05, s !== 'pan'); ctx.restore(); }
                if (pk > 0) { ctx.save(); ctx.globalAlpha = pk; drawJeonDish(ctx, cx, cy, R); ctx.restore(); }
                if (s === 'pan') finger(cx + R * 0.3, cy + R * 0.45);
                else {
                  ctx.save();
                  if (s === 'flip') { const q = clamp01(e / 1.0); ctx.translate(cx, cy + pdy - Math.sin(q * Math.PI) * R * 1.1); ctx.rotate(Math.sin(q * Math.PI) * 0.5); ctx.scale(1, Math.max(0.06, Math.abs(Math.cos(q * Math.PI)))); }
                  else { const sc = s === 'pourJ' ? easeOut(clamp01(e / 0.9)) : 1; ctx.translate(cx - R * 0.08 * pk, cy); ctx.scale(sc, sc); }
                  jeonCake(ctx, 0, 0, R * 0.8, st.bake || 0.1, ids); ctx.restore();
                  if (s === 'sizzle' || s === 'sizzle2') { bubbles(cx, cy, R * 0.8, 20); steam(cx, cy - R * 0.2, R * 1.4, 0.15); }
                  if (s === 'ready') finger(cx + R * 0.3, cy + R * 0.45);
                }
              }
            } else if (m === 'gyeranmari') {
              const ids = jeonIds(st);
              if (s === 'fill' || s === 'beat') { drawEggBowl(ctx, st, cx, cy, R, s === 'beat' ? clamp01(st.stir) : 0, g.stirAng); if (s === 'beat') circleHint(0.4); }
              else if (s === 'pan' || s === 'pourE' || s === 'cook' || s === 'roll') {
                const pan = drawSquarePan(ctx, cx, cy, R, s !== 'pan');
                if (s === 'pan') finger(cx + R * 0.3, cy + R * 0.4);
                else {
                  const spread = s === 'pourE' ? easeOut(clamp01(e / 0.9)) : 1;
                  const rk = s === 'roll' && st.press > 0 ? (st.press - 1 + easeOut(clamp01((t - (g.tapT || 0)) / 0.5))) / ROLL_N : 0;
                  const sw = pan.w * (1 - 0.8 * rk) * spread, rw = R * (0.14 + 0.36 * rk);
                  eggSheet(ctx, pan.x0, pan.y0, sw, pan.h, s === 'pourE' ? 0 : (st.bake || 0), ids, pan.w);
                  if (rk > 0) eggRollTop(ctx, pan.x0 + sw + rw * 0.3, pan.y0 + pan.h / 2, rw, pan.h * 0.96, Math.max(1, Math.round(rk * 4)));
                  if (s === 'cook') { bubbles(cx, cy, R * 0.7, 14); steam(cx, cy - R * 0.2, R * 1.4, 0.12); }
                  if (s === 'roll' && st.press < ROLL_N && t - (g.tapT || 0) > 0.6) finger(pan.x0 + sw, cy + R * 0.35);
                }
              } else if (s === 'toBoard' || s === 'cut') {
                const bk = s === 'toBoard' ? easeOut(clamp01(e / 0.8)) : 1;
                ctx.save(); ctx.globalAlpha = bk; drawBoard(ctx, cx, cy, R * 2.4, R * 1.2); ctx.restore();
                eggLog(ctx, cx, cy, R * 1.7, R * 0.55, s === 'cut' ? st.cut : 0, R * 0.04);
                if (s === 'cut') { knifeAnim(); if (st.cut < GM_CUTS && (!g.knife || t - g.knife.t0 > 1.2)) finger(cx + R * 0.6, cy + R * 0.5); }
              } else {
                const pk = s === 'plate' ? easeOut(clamp01(e / 0.8)) : 1;
                ctx.save(); ctx.globalAlpha = pk; drawGmPlate(ctx, st, cx, cy, R, t); ctx.restore();
                if (s === 'draw' && !st.strokes.length) finger(cx + Math.cos(t * 2) * R * 0.5, cy + Math.sin(t * 4) * R * 0.2);
              }
            } else if (m === 'sodapop') {
              const sg = sodaGeom(cx, cy, R), pouring = s === 'pour' && e < 1.65;
              if (pouring) {
                const mx = cx + R * 0.78 - R * 0.37, my = sg.top - R * 0.55 + R * 0.33, lv = sg.bot - (sg.bot - sg.top) * sodaLevel(st);
                ctx.save(); ctx.strokeStyle = 'rgba(205,238,255,0.9)'; ctx.lineWidth = R * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo(cx + R * 0.1, my, cx + Math.sin(t * 25) * 2, lv); ctx.stroke(); ctx.restore();
              }
              drawSoda(ctx, st, cx, cy, R, t, { straw: s === 'top' });
              if (pouring) sodaBottle(ctx, cx + R * 0.78, sg.top - R * 0.55, R * 0.55, -2.3);
              else if (s === 'syrup') sodaBottle(ctx, cx + R * 1.0, cy + R * 0.22, R * 0.5, 0);
              if (s === 'top' && (st.wob == null || t - st.wob > 3)) finger(cx + R * 0.25, cy + R * 0.1);
            } else if (m === 'jelly' || m === 'pudding') {
              const bands = m === 'jelly' ? jellyBands(st) : puddingBands(st);
              if (s === 'top') { drawDome(ctx, m, st, cx, cy, R, t); if (st.wob == null || t - st.wob > 3) finger(cx + R * 0.25, cy + R * 0.05); }
              else if (s === 'flipping') {
                const q = clamp01(e / 0.95), dg = domeGeom(cx, cy, R);
                if (q < 0.45) {
                  const k = q / 0.45;
                  ctx.save(); ctx.globalAlpha = k; drawPlate(ctx, cx, dg.base + R * 0.04, R * 1.2); ctx.restore();
                  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, Math.cos(k * Math.PI)); ctx.translate(-cx, -cy); drawCupFill(ctx, cx, cy, R, bands, 1); drawCupGlass(ctx, cx, cy, R); ctx.restore();
                } else {
                  const k2 = easeOut((q - 0.45) / 0.55);
                  drawDome(ctx, m, st, cx, cy, R, t);
                  ctx.save(); ctx.globalAlpha = 1 - k2; ctx.translate(cx, cy - k2 * R * 0.9); ctx.scale(1, -1); ctx.translate(-cx, -cy); drawCupGlass(ctx, cx, cy, R); ctx.restore();
                }
              } else if (s === 'toFridge' || s === 'chill' || s === 'fromFridge') {
                const k = s === 'toFridge' ? easeOut(clamp01(e / 0.8)) : s === 'fromFridge' ? 1 - easeOut(clamp01(e / 0.8)) : 1;
                const fr = drawFridge(ctx, L.ovenX, L.ovenY, L.ovenS, s === 'chill' ? 1 : 0);
                const px = cx + (fr.wx - cx) * k, py = cy + (fr.wy - cy) * k, pr = R + (fr.wr - R) * k, chill = s === 'chill' ? clamp01(e / 2.6) : s === 'fromFridge' ? 1 : 0;
                const cup = () => { drawCupFill(ctx, px, py, pr, bands, chill); drawCupGlass(ctx, px, py, pr); };
                if (s === 'chill') { ctx.save(); ctx.beginPath(); ctx.roundRect(L.ovenX - L.ovenS * 0.45, L.ovenY - L.ovenS * 0.28, L.ovenS * 1.18, L.ovenS * 1.25, L.ovenS * 0.1); ctx.clip(); cup(); ctx.restore(); drawFridgeFrost(ctx, L.ovenX, L.ovenY, L.ovenS, t, clamp01(e / 1.2)); }
                else cup();
              } else {
                drawFridge(ctx, L.ovenX, L.ovenY, L.ovenS, 0);   // 굳힐 냉장고를 미리 보여 준다
                drawCupFill(ctx, cx, cy, R, bands, s === 'flip' ? 1 : 0); drawCupGlass(ctx, cx, cy, R);
                if (s === 'pourC' || s === 'pourK') {
                  const cg = cupGeom(cx, cy, R), col = s === 'pourC' ? '#8a4512' : '#f8d26a', lvl = cg.bot - (cg.bot - cg.top) * (s === 'pourC' ? 0.15 * st.caramel : 0.15 + 0.68 * st.custard);
                  if (e < 0.95) { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = R * 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx + R * 0.62, cg.top - R * 0.55); ctx.quadraticCurveTo(cx + R * 0.2, cg.top - R * 0.45, cx + Math.sin(t * 25) * 2, lvl); ctx.stroke(); ctx.restore(); }
                  ctx.save(); ctx.translate(cx + R * 0.78, cg.top - R * 0.62); ctx.rotate(-0.7); shadowOn(ctx, R * 0.08, R * 0.03);
                  ctx.fillStyle = lg(ctx, -R * 0.25, 0, R * 0.25, 0, [[0, '#e2e8f0'], [0.5, '#ffffff'], [1, '#cbd5e1']]); ctx.beginPath(); ctx.roundRect(-R * 0.22, -R * 0.2, R * 0.44, R * 0.4, R * 0.1); ctx.fill(); shadowOff(ctx); ctx.restore();
                }
                if (s === 'caramel' || s === 'custard' || s === 'flip') finger(cx + R * 0.35, cy + R * 0.45);
              }
            }
          } else if (DISH_NEW2.includes(m)) {
            dishTick2();
            const s = g.step, e = t - (g.stepT || 0), serving = g.phase === 'serve', R = L.R, cx = L.cx, cy = L.cy;
            const finger = (fx, fy) => { ctx.save(); ctx.font = `${Math.round(R * 0.3)}px sans-serif`; ctx.textAlign = 'center'; ctx.globalAlpha = 0.6 + Math.sin(t * 5) * 0.4; ctx.fillText('👆', fx, fy + Math.sin(t * 6) * R * 0.04); ctx.restore(); };
            const circleHint = (r) => { if (!g.stirP) finger(cx + Math.cos(t * 3) * R * r, cy + Math.sin(t * 3) * R * r * 0.7 + R * 0.15); };
            const spoon = (wood = true) => {
              const p = g.stirP || { x: cx + Math.cos(t * 0.8) * R * 0.3, y: cy + Math.sin(t * 0.8) * R * 0.3 };
              ctx.save(); shadowOn(ctx, R * 0.06, R * 0.03); ctx.lineCap = 'round';
              ctx.strokeStyle = wood ? '#c99a5e' : '#cbd5e1'; ctx.lineWidth = R * 0.07; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + R * 0.7, p.y - R * 0.55); ctx.stroke();
              ctx.fillStyle = wood ? '#d9ae74' : '#e2e8f0'; ell(ctx, p.x, p.y, R * 0.14, R * 0.1, -0.67); ctx.fill(); shadowOff(ctx); ctx.restore();
            };
            const steam = (x0, y0, w, n = 0.15) => { if (Math.random() < n) g.parts.push({ kind: 'steam', x: x0 + (Math.random() - 0.5) * w, y: y0, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 20, born: t, life: 1.4, r: R * 0.06 }); };
            // 오븐을 거쳐 가는 단계 (컵케이크)
            const ovenScene = (drawAt) => {
              const glow = s === 'bake' ? 0.6 + Math.sin(t * 8) * 0.1 : 0, ov = drawOven(ctx, L.ovenX, L.ovenY, L.ovenS, glow), wr = ov.wr * 0.75;
              let px = cx, py = cy, pr = R;
              if (s === 'toOven') { const k = easeOut(e / 0.8); px = cx + (ov.wx - cx) * k; py = cy + (ov.wy - cy) * k; pr = R + (wr - R) * k; }
              else if (s === 'fromOven') { const k = easeOut(e / 0.8); px = ov.wx + (cx - ov.wx) * k; py = ov.wy + (cy - ov.wy) * k; pr = wr + (R - wr) * k; }
              if (s === 'bake') { ctx.save(); ctx.beginPath(); ctx.roundRect(L.ovenX - L.ovenS * 0.82, L.ovenY - L.ovenS * 0.42, L.ovenS * 1.64, L.ovenS * 1.15, L.ovenS * 0.1); ctx.clip(); drawAt(ov.wx, ov.wy - wr * 0.2, wr); ctx.restore(); drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, glow); }
              else { drawOvenGlass(ctx, L.ovenX, L.ovenY, L.ovenS, 0); drawAt(px, py, pr); }
              if (s === 'filled') finger(L.ovenX, L.ovenY + L.ovenS * 1.35);
            };
            if (serving) {
              drawFood(ctx, m, st, cx, cy, R, t);
              if (['tteokbokki', 'curry', 'mandu', 'spaghetti', 'coffee', 'bungeo', 'friedegg'].includes(m)) steam(cx, cy - R * 0.2, R * 1.2, 0.12);
            } else if (m === 'omurice') {
              drawOmurice(ctx, st, cx, cy, R, t);
              if (s === 'draw' && !st.strokes.length) finger(cx + Math.cos(t * 2) * R * 0.5, cy + Math.sin(t * 4) * R * 0.25);
            } else if (m === 'hotdog') {
              if (s === 'grill' || s === 'grilled') {
                drawGrillPan(ctx, cx, cy, R * 2.4, R * 1.0, true);
                const rl = t - (g.tapT || -9) < 0.35 ? Math.sin((t - g.tapT) / 0.35 * Math.PI) : 0;
                drawSausage(ctx, cx, cy - rl * R * 0.08, R * 0.9, R * 0.2, Math.min(1, st.grill / HOTDOG_ROLLS), st.grill, 0);
                steam(cx, cy - R * 0.1, R * 1.4, 0.12);
                if (s === 'grill' && t - (g.tapT || g.stepT || 0) > 1.0) finger(cx + R * 0.4, cy + R * 0.25);
              } else { drawHotdog(ctx, st, cx, cy, R, t); if (s === 'draw' && !st.strokes.length) finger(cx + Math.cos(t * 2) * R * 0.6, cy + R * 0.1); }
            } else if (m === 'cupcake') {
              if (['filled', 'toOven', 'bake', 'fromOven'].includes(s)) ovenScene((x0, y0, r0) => drawCupcakes(ctx, st, x0, y0, r0, t, { tin: true }));
              else {
                drawCupcakes(ctx, st, cx, cy, R, t, { tin: s === 'batter' || s === 'pourBatter' });
                if (s === 'pourBatter') { ctx.save(); ctx.strokeStyle = '#f3d9a3'; ctx.lineWidth = R * 0.05; ctx.lineCap = 'round'; const i = Math.min(2, Math.floor(e / 0.34)), [bx] = cupcakePos(cx, cy, R, i); ctx.beginPath(); ctx.moveTo(bx + R * 0.15, cy - R * 0.6); ctx.lineTo(bx, cy); ctx.stroke(); ctx.restore(); }
                if (s === 'batter') finger(cx + R * 0.3, cy + R * 0.35);
                if (s === 'cream' && !st.strokes.length) finger(cx + Math.cos(t * 2) * R * 0.7, cy - R * 0.1);
              }
            } else if (m === 'cotton') {
              const spinning = !!(g.stirP && t - g.stirP.t < 0.25);
              drawCottonCandy(ctx, st, cx, cy, R, t, { machine: true, spinning, ang: g.stirAng * 0.3 });
              if (s === 'spin') circleHint(0.6);
            } else if (m === 'mandu') {
              drawBoard(ctx, cx, cy, R * 2.6, R * 1.75);
              if (s === 'roll') {
                drawDough(ctx, cx, cy, R * (0.3 + 0.45 * st.stir), st.stir);
                const p = g.stirP || { x: cx + Math.sin(t * 2) * R * 0.2, y: cy + R * 0.05 };
                drawRollingPin(ctx, p.x, p.y, R);
                if (!g.stirP) finger(cx + Math.sin(t * 2) * R * 0.5, cy + R * 0.45);
              } else if (s === 'fill') {
                drawDough(ctx, cx, cy, R * 0.75, 1);
                st.layers.forEach((l, i) => { const [ox, oy] = RB_SPOTS[i % RB_SPOTS.length]; drawDeco(ctx, l.id, cx + ox * R * 0.9, cy + oy * R * 0.9, R * 0.17, i * 0.7, i % 3); });
              } else if (s === 'fold') {
                const k = easeOut(clamp01(e / 0.8)), sy = 1 - 2 * k, r = R * 0.75;
                ctx.save(); ctx.beginPath(); ctx.rect(cx - r * 1.2, cy, r * 2.4, r * 1.2); ctx.clip(); drawDough(ctx, cx, cy, r, 1); ctx.restore();
                ctx.save(); ctx.translate(cx, cy); ctx.scale(1, Math.abs(sy) < 0.02 ? 0.02 : sy); ctx.beginPath(); ctx.rect(-r * 1.2, -r * 1.2, r * 2.4, r * 1.2); ctx.clip(); drawDough(ctx, 0, 0, r, 1);
                if (sy > 0) st.layers.forEach((l, i) => { const [ox, oy] = RB_SPOTS[i % RB_SPOTS.length]; if (oy <= 0) drawDeco(ctx, l.id, ox * R * 0.9, oy * R * 0.9, R * 0.17, i * 0.7, i % 3); });
                ctx.restore();
              } else {
                drawManduShape(ctx, cx, cy, R * 0.75, st.pleat, s === 'steam' ? clamp01(e / 2) : 0);
                if (s === 'pleat' && t - (g.tapT || g.stepT || 0) > 1.0) { const a = (st.pleat + 1) / 6.5 * Math.PI; finger(cx - Math.cos(a) * R * 0.75, cy + Math.sin(a) * R * 0.58 + R * 0.15); }
                if (s === 'steam') steam(cx, cy, R * 1.2, 0.35);
              }
            } else if (m === 'tteokbokki') {
              const pan = tteokPan(L);
              drawPan(ctx, pan.x, pan.y, pan.r, true);
              drawTteokSauce(ctx, st, pan.x, pan.y, pan.ir, t, { boil: s === 'stir' ? 0.8 : s === 'add' ? 0.4 : 0, ang: g.stirAng * 0.4 });
              if (s === 'pourSauce' && e < 0.95) { ctx.save(); ctx.strokeStyle = '#c8301e'; ctx.lineWidth = R * 0.08; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pan.x + R * 0.9, pan.y - R * 1.3); ctx.quadraticCurveTo(pan.x + R * 0.4, pan.y - R * 1.0, pan.x + R * 0.1 + Math.sin(t * 25) * 2, pan.y); ctx.stroke(); ctx.restore(); }
              if (s === 'sauce') finger(pan.x + R * 0.3, pan.y + R * 0.35);
              if (s === 'stir') { spoon(); circleHint(0.45); steam(pan.x, pan.y - R * 0.2, R, 0.15); }
            } else if (m === 'burger') {
              const px = cx + R * 0.3, pr = R * 0.75;
              if (['grill', 'sizzle', 'ready', 'flip', 'sizzle2'].includes(s)) {
                drawPan(ctx, px, cy, pr, s !== 'grill');
                let k = 0.15, sc = 1;
                if (s === 'sizzle') k = 0.15 + clamp01(e / 1.8) * 0.1;
                if (s === 'ready') sc = 1 + Math.sin(t * 9) * 0.02;
                if (s === 'flip') { const q = clamp01(e / 0.6); sc = Math.max(0.05, Math.abs(Math.cos(q * Math.PI))); k = q < 0.5 ? 0.25 : 0.9; }
                if (s === 'sizzle2') k = 0.9;
                ctx.save(); ctx.translate(px, cy - (s === 'flip' ? Math.sin(clamp01(e / 0.6) * Math.PI) * R * 0.5 : 0)); ctx.scale(1, sc); pattyTop(ctx, 0, 0, pr * 0.62, k); ctx.restore();
                if (s !== 'grill') steam(px, cy - R * 0.1, pr, 0.12);
                if (s === 'grill' || s === 'ready') finger(px + R * 0.15, cy + R * 0.3);
              } else {
                const bg = burgerGeom(cx, cy, R);
                if (s === 'cover') st.topBread = clamp01(e / 0.5);
                drawBurger(ctx, st, cx, cy, R, t);
                if (s === 'toBun') { const k = easeOut(clamp01(e / 0.6)); ctx.save(); ctx.translate(px + (cx - px) * k, cy + (bg.base - bg.w * 0.12 - cy) * k - Math.sin(k * Math.PI) * R * 0.5); ctx.scale(1 + k * 0.1, 1 - k * 0.6); pattyTop(ctx, 0, 0, pr * 0.62, 0.9); ctx.restore(); }
              }
            } else if (m === 'spaghetti') {
              if (s === 'boil' || s === 'cookPasta') { drawPastaPot(ctx, st, cx, cy, R, t, s === 'cookPasta' ? clamp01(e / 1.6) : 0); steam(cx, cy - R * 0.2, R, 0.12); if (s === 'boil') finger(cx + R * 0.3, cy + R * 0.35); }
              else { drawSpaghetti(ctx, st, cx, cy, R, t, { fork: s === 'twirl' }); if (s === 'twirl') circleHint(0.5); }
            } else if (m === 'curry') {
              if (s === 'cut') {
                drawBoard(ctx, cx, cy, R * 2.6, R * 1.25);
                st.cutVeg.forEach(v => {
                  const vx = cx + (v.i - 1) * R * 0.75, ce = v.cutT == null ? -1 : t - v.cutT;
                  if (ce < 0.4) drawWhole(ctx, v.id, vx, cy + (ce < 0 ? Math.sin(t * 2 + v.i) * 2 : 0), R * 0.28);
                  else { const sp = Math.min(1, (ce - 0.4) * 4); cubeSpots(6, 811 + v.i).forEach(([dx, dy, rot]) => vegCube(ctx, v.id, vx + dx * R * 0.3 * (0.4 + sp * 0.6), cy + dy * R * 0.3 * (0.4 + sp * 0.6), R * 0.11, rot)); }
                });
                if (g.knife) { const ke = t - g.knife.t0; if (ke < 0.6) { const down = Math.abs(Math.sin(ke / 0.6 * Math.PI * 2)); drawKnife(ctx, g.knife.x + R * 0.05, g.knife.y - R * 0.45 + down * R * 0.3, R * 0.75, -0.35); } }
                else { const v = st.cutVeg.find(q => q.cutT == null); if (v) finger(cx + (v.i - 1) * R * 0.75 + R * 0.1, cy + R * 0.35); }
              } else {
                const r = drawPotShell(ctx, cx, cy, R, t, true);
                drawCurryIn(ctx, st, cx, cy, r, t, { boil: s === 'stir' ? 0.8 : 0.5, ang: g.stirAng * 0.4 });
                steam(cx, cy - R * 0.2, R, 0.15);
                if (s === 'stir') { spoon(); circleHint(0.45); }
              }
            } else if (m === 'coffee') {
              const cg = drawCoffeeMachine(ctx, st, cx, cy, R, t, { grinding: s === 'grind', pressure: s === 'brew' ? 1 : 0, btnReady: s === 'brewReady' });
              const yb = cg.bot - R * 0.16, cs = R * 0.62;
              let cupX = cg.cupX; if (s === 'cup') cupX = cg.sideX; else if (s === 'cupIn') cupX = cg.sideX + (cg.cupX - cg.sideX) * easeOut(clamp01(e / 0.6));
              if (s === 'brew' && e > 0.3 && e < 2.5) {
                const fk = st.fillK, ly = yb - cs * 0.05 - cs * 0.78 * 0.32 * fk;
                ctx.save(); ctx.strokeStyle = '#4a2410'; ctx.lineWidth = Math.max(1.5, R * 0.018); ctx.lineCap = 'round';
                [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(cg.spX + k * R * 0.05, cg.spY); ctx.lineTo(cg.spX + k * R * 0.02 + Math.sin(t * 30 + k) * 1, ly); ctx.stroke(); });
                ctx.restore();
              }
              if (s === 'grind') { const r = rng(Math.floor(t * 20)); ctx.fillStyle = '#4a2410'; for (let i = 0; i < 6; i++) { ell(ctx, cg.hopX + (r() - 0.5) * R * 0.1, cg.hopY + r() * R * 0.4, R * 0.012, R * 0.012); ctx.fill(); } }
              drawCoffeeCup(ctx, st, cupX, yb, cs, t);
              if (s === 'add' || s === 'brew') steam(cupX, yb - cs * 0.8, cs * 0.5, 0.1);
              if (s === 'cup') finger(cg.sideX + R * 0.1, yb + R * 0.05);
              if (s === 'beans') finger(cg.hopX + R * 0.1, cg.hopY + R * 0.05);
              if (s === 'brewReady') finger(cg.btnX + R * 0.1, cg.btnY + R * 0.3);
            } else if (m === 'popcorn') {
              if (s === 'fill' || s === 'shake') {
                // 손가락을 따라 냄비가 흔들흔들
                const want = s === 'shake' && g.stirP ? Math.max(-R * 0.22, Math.min(R * 0.22, (g.stirP.x - cx) * 0.5)) : 0;
                g.shakeOff = (g.shakeOff || 0) + (want - (g.shakeOff || 0)) * 0.35;
                drawPopPot(ctx, st, cx + g.shakeOff, cy, R, t, { fire: s === 'shake' });
                if (s === 'shake' && !g.stirP) finger(cx + Math.sin(t * 5) * R * 0.45, cy + R * 0.45);
              } else if (s === 'bucket') {
                const k = easeOut(clamp01(e / 0.8));
                ctx.save(); ctx.globalAlpha = 1 - k; drawPopPot(ctx, st, cx, cy, R, t, {}); ctx.restore();
                ctx.save(); ctx.globalAlpha = k; drawPopcornBucket(ctx, st, cx, cy, R, t, { fill: k }); ctx.restore();
              } else drawPopcornBucket(ctx, st, cx, cy, R, t);
            } else if (m === 'bingsu') {
              if (s === 'grind' || s === 'toTop') {
                const k = s === 'toTop' ? easeOut(clamp01(e / 0.8)) : 0, spinning = !!(g.stirP && t - g.stirP.t < 0.25);
                ctx.save(); ctx.globalAlpha = 1 - k; drawShaverBase(ctx, cx, cy, R); ctx.restore();
                drawBingsu(ctx, st, cx, cy + R * 0.28 * (1 - k), R * (0.75 + 0.25 * k), t, { snow: st.stir });
                ctx.save(); ctx.globalAlpha = 1 - k; drawShaverTop(ctx, cx, cy, R, g.stirAng, t, spinning); ctx.restore();
                if (spinning && Math.random() < 0.7) g.parts.push({ kind: 'snow', x: cx + (Math.random() - 0.5) * R * 0.2, y: cy - R * 0.6, vx: (Math.random() - 0.5) * 30, vy: 150, born: t, life: 0.5, r: R * 0.025 });
                if (s === 'grind') circleHint(0.55);
              } else drawBingsu(ctx, st, cx, cy, R, t);
            } else if (m === 'bungeo') {
              const closedK = s === 'close' ? easeOut(clamp01(e / 0.6)) : ['bake', 'ready', 'flip', 'bake2'].includes(s) ? 1 : s === 'open' ? 1 - easeOut(clamp01(e / 0.7)) : 0;
              let sc = 1, lift = 0;
              if (s === 'flip') { const q = clamp01(e / 0.7); sc = Math.max(0.05, Math.abs(Math.cos(q * Math.PI))); lift = Math.sin(q * Math.PI) * R * 0.25; }
              ctx.save(); ctx.translate(cx, cy - lift); ctx.scale(1, sc); ctx.translate(-cx, -cy);
              drawBungeoMold(ctx, cx, cy, R, closedK > 0 || s === 'open');
              if (s !== 'batter') [0, 1].forEach(i => {
                const [bx, by] = bungeoAt(cx, cy, R, i), bk = s === 'pourB' ? clamp01((e - i * 0.4) / 0.6) : 1;
                if (bk > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, bk * 1.5); drawBungeo(ctx, st.bake || 0, bx, by, R * 0.75 * (0.7 + 0.3 * bk)); ctx.restore(); }
              });
              if (s === 'fill') st.layers.forEach(l => { const [bx, by] = bungeoAt(cx, cy, R, l.fi); drawDeco(ctx, l.id, bx + (l.k - 1) * R * 0.24 - R * 0.06, by, R * 0.15, l.k * 0.6, l.k % 3); });
              if (closedK > 0) drawBungeoLid(ctx, cx, cy, R, closedK);
              ctx.restore();
              if (s === 'pourB' && e < 1.0) {
                const i = e < 0.5 ? 0 : 1, [bx, by] = bungeoAt(cx, cy, R, i);
                ctx.save(); ctx.strokeStyle = '#f3d9a3'; ctx.lineWidth = R * 0.06; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + R * 0.7, by - R * 0.9); ctx.quadraticCurveTo(bx + R * 0.3, by - R * 0.6, bx + Math.sin(t * 25) * 2, by); ctx.stroke(); ctx.restore();
              }
              if (s === 'batter') finger(cx + R * 0.3, cy + R * 0.3);
              if (s === 'ready') finger(cx + R * 0.3, cy + R * 0.35);
              if (closedK > 0.9 || s === 'open') steam(cx, cy - R * 0.3, R * 1.4, 0.15);
            } else if (m === 'friedegg') {
              const py = cy + R * 0.08, pr = R * 0.85;
              if (s === 'top') drawFriedEggPlate(ctx, st, cx, cy, R, t);
              else {
                const pk = s === 'plate' ? easeOut(clamp01(e / 0.7)) : 0;
                if (pk < 1) { ctx.save(); ctx.globalAlpha = 1 - pk; drawPan(ctx, cx, py, pr, s !== 'crack'); ctx.restore(); }
                if (pk > 0) { ctx.save(); ctx.globalAlpha = pk; drawRoundPlate(ctx, cx, cy, R * 1.05); ctx.restore(); }
                if (s !== 'crack') {
                  const spread = s === 'drop' ? clamp01((e - 0.25) / 0.5) : 1, k = s === 'drop' ? 0 : st.fryK || 0;
                  drawFriedEgg(ctx, cx, py + (cy - py) * pk, R * (0.5 + 0.12 * pk), k, st.yolks, spread);
                  if (s === 'fry') {
                    ctx.save(); ctx.lineWidth = Math.max(1, R * 0.01);
                    for (let j = 0; j < 16; j++) { const ph = (t * 2 + j * 0.29) % 1, a = j / 16 * TAU, d = R * 0.5 * (0.95 + ph * 0.15), br = R * 0.02 * (1 - ph) + 1; ctx.strokeStyle = `rgba(255,250,220,${0.8 * (1 - ph)})`; ell(ctx, cx + Math.cos(a) * d, py + Math.sin(a) * d * 0.92, br, br); ctx.stroke(); }
                    ctx.restore();
                    steam(cx, py - R * 0.1, R, 0.15);
                  }
                }
                if (s === 'crack') {
                  const wob = t - (g.tapT || -9) < 0.25 ? Math.sin((t - g.tapT) / 0.25 * Math.PI * 3) * 0.15 : 0;
                  drawWholeEgg(ctx, cx, py - R * 0.1, R * 0.36, st.crack, wob);
                  if (t - Math.max(g.tapT || 0, g.phaseT || 0) > 1) finger(cx + R * 0.3, py + R * 0.25);
                }
                if (s === 'drop' && e < 0.7) drawEggHalves(ctx, cx, py - R * 0.1, R * 0.36, easeOut(clamp01(e / 0.6)));
              }
            }
          }
          // 서빙 안내 화살표
          if (g.phase === 'serve' && !g.drag) {
            ctx.save(); ctx.font = `${Math.round(L.R * 0.45)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const wob = Math.sin(t * 6) * L.R * 0.08;
            if (L.land) ctx.fillText('👈', L.cx - L.R * 1.55 + wob, L.cy); else ctx.fillText('👆', L.cx - L.R * 0.9, L.cy - L.R * 1.25 + wob);
            ctx.restore();
          }
        }
        // 접시 끌기 중
        if (g.drag && g.drag.plate) { ctx.save(); ctx.globalAlpha = 0.95; drawFood(ctx, g.menu, st, g.drag.x, g.drag.y, L.R * 0.8, t); ctx.restore(); }

        // 재료 칸
        const ids = trayIds();
        g.tiles = trayTiles(L, ids);
        g.tiles.forEach(tile => drawTile(ctx, tile, tile.id === gu.fav, t, g.drag && g.drag.id === tile.id, tile.id === g.sauce && !!DRAW_STEPS[`${g.menu}:${g.step}`]));
        // 날아가는 재료
        g.fly = g.fly.filter(f => {
          const k = (t - f.t0) / f.dur; if (k < 0) return true;
          const kk = easeOut(k), x = f.x0 + (f.tx - f.x0) * kk, y = f.y0 + (f.ty - f.y0) * kk - Math.sin(clamp01(k) * Math.PI) * L.R * 0.5;
          if (f.kind === 'piece') drawPiece(ctx, f.id, x, y, L.R * 0.3); else drawIcon(ctx, f.id, x, y, L.R * (0.3 - 0.1 * kk));
          if (k >= 1) { f.done(f); return false; }
          return true;
        });
        // 끌고 있는 재료
        if (g.drag && !g.drag.plate && Math.hypot(g.drag.x - g.drag.sx, g.drag.y - g.drag.sy) > 14) drawIcon(ctx, g.drag.id, g.drag.x, g.drag.y - 10, L.R * 0.3);
        // 효과
        g.parts = g.parts.filter(p => {
          const e = t - p.born; if (e < 0) return true; if (e > p.life) return false;
          p.x += p.vx * dt; p.y += p.vy * dt;
          const a = 1 - e / p.life;
          if (p.kind === 'crumb') { p.vy += 500 * dt; ctx.fillStyle = p.col; ctx.globalAlpha = a; ell(ctx, p.x, p.y, p.r, p.r * 0.8); ctx.fill(); }
          else if (p.kind === 'star') { ctx.globalAlpha = a; ctx.fillStyle = '#fde047'; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(e * 5); ctx.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? 3 : 8; ctx.lineTo(Math.cos(i / 10 * TAU) * rr, Math.sin(i / 10 * TAU) * rr); } ctx.fill(); ctx.restore(); }
          else if (p.kind === 'heart') { ctx.globalAlpha = a; drawHeart(ctx, p.x + Math.sin(e * 4) * 10, p.y, 16, '#f472b6'); }
          else if (p.kind === 'note') { ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.font = `bold ${Math.round(L.S * 0.16)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(p.ch, p.x + Math.sin(e * 4) * 8, p.y); }
          else if (p.kind === 'smoke') { ctx.globalAlpha = a * 0.45; ctx.fillStyle = '#9ca3af'; ell(ctx, p.x + Math.sin(e * 5) * 4, p.y, p.r * (1 + e * 1.5), p.r * (1 + e * 1.5)); ctx.fill(); }
          else if (p.kind === 'puff') { p.vy += 600 * dt; ctx.globalAlpha = Math.min(1, a * 2); drawPopcorn(ctx, 'plain', p.v, p.x, p.y, p.r, e * 6); }
          else if (p.kind === 'snow') { ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ell(ctx, p.x + Math.sin(e * 12 + p.x) * 3, p.y, p.r, p.r); ctx.fill(); }
          else if (p.kind === 'steam') { ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#ffffff'; ell(ctx, p.x, p.y, p.r * (1 + e), p.r * (1 + e)); ctx.fill(); }
          ctx.globalAlpha = 1;
          return true;
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); [canvasRef.current || lastCv, eatCv, bgCache && bgCache.cv].forEach(o => { if (o) o.width = o.height = 0; }); bgCache = null; };   // 아이패드는 떠난 화면의 그림 메모리를 늦게 돌려줘서 바로 비운다
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 화면 (캔버스 + 버튼) ──
  const gu = GUEST_BY_ID[ui.guest];
  const btn = (bg, color = '#ffffff') => ({ border: 'none', borderRadius: '24px', minHeight: '52px', padding: '0 20px', background: bg, color, fontFamily: JUA, fontSize: '1.15rem', cursor: 'pointer', touchAction: 'manipulation', boxShadow: '0 8px 18px -10px rgba(120,60,20,0.6)', whiteSpace: 'nowrap' });
  let action = null;
  if (ui.phase === 'cook') {
    if (ui.menu === 'sandwich' && ui.step === 'stack' && ui.n > 0) action = <button onClick={coverSandwich} style={btn('#f59e0b')}>🍞 빵 덮어서 완성!</button>;
    if (ui.menu === 'pizza' && ui.step === 'top' && ui.n > 0) action = <button onClick={startBake} style={btn('#ef4444')}>🔥 오븐에 굽기</button>;
    if (ui.menu === 'skewer' && ui.step === 'stick' && ui.n >= 2) action = <button onClick={finishSkewer} style={btn('#22c55e')}>✨ 꼬치 완성!</button>;
    if (ui.menu === 'cake' && ui.step === 'deco') action = <button onClick={placeCandles} style={btn('#ec4899')}>🕯️ 초 꽂고 완성!</button>;
    if (ui.menu === 'kimbap' && ui.step === 'fill' && ui.n > 0) action = <button onClick={rollKimbap} style={btn('#16a34a')}>🌀 돌돌 말기</button>;
    if (ui.menu === 'icecream' && ui.step === 'scoop' && ui.n > 0) action = <button onClick={finishSimple} style={btn('#8b5cf6')}>🍦 아이스크림 완성!</button>;
    if (ui.menu === 'juice' && ui.step === 'fill' && ui.n > 0) action = <button onClick={startBlend} style={btn('#ec4899')}>🌀 윙~ 갈기</button>;
    if (ui.menu === 'cookie' && ui.step === 'cut' && ui.n > 0) action = <button onClick={startCookieBake} style={btn('#ef4444')}>🔥 오븐에 굽기</button>;
    if (ui.menu === 'cookie' && ui.step === 'deco') action = <button onClick={finishSimple} style={btn('#f59e0b')}>✨ 쿠키 완성!</button>;
    if (ui.menu === 'riceball' && ui.step === 'fill') action = <button onClick={startPress} style={btn('#16a34a')}>✊ 꾹꾹 뭉치기</button>;
    if (ui.menu === 'ramen' && ui.step === 'add' && ui.n > 0) action = <button onClick={finishSimple} style={btn('#ef4444')}>🍜 라면 완성!</button>;
    if (ui.menu === 'donut' && ui.step === 'glaze' && ui.n > 0) action = <button onClick={finishSimple} style={btn('#ec4899')}>🍩 도넛 완성!</button>;
    const k = `${ui.menu}:${ui.step}`;
    if (k === 'omurice:fill') action = <button onClick={coverEgg} style={btn('#f59e0b')}>🥚 달걀 덮기</button>;
    if (k === 'omurice:draw' || k === 'hotdog:draw') action = <button onClick={finishSimple} style={btn('#ef4444')}>✨ 완성!</button>;
    if (k === 'cupcake:filled') action = <button onClick={startCupcakeBake} style={btn('#ef4444')}>🔥 오븐에 굽기</button>;
    if (k === 'cupcake:cream') action = <button onClick={finishSimple} style={btn('#ec4899')}>🧁 컵케이크 완성!</button>;
    if (k === 'cotton:sugar' && ui.n > 0) action = <button onClick={startSpin} style={btn('#ec4899')}>🌀 빙글빙글 돌리기</button>;
    if (k === 'mandu:fill') action = <button onClick={foldMandu} style={btn('#16a34a')}>🥟 반으로 접기</button>;
    if ((k === 'tteokbokki:add' || k === 'curry:pot') && ui.n > 0) action = <button onClick={startStir} style={btn('#ef4444')}>🥄 휘휘 젓기</button>;
    if (k === 'burger:stack') action = <button onClick={coverBun} style={btn('#f59e0b')}>🍔 빵 덮어서 완성!</button>;
    if (k === 'spaghetti:top') action = <button onClick={startTwirl} style={btn('#ef4444')}>🍴 돌돌 말기</button>;
    if (k === 'coffee:add') action = <button onClick={finishSimple} style={btn('#92400e')}>☕ 커피 완성!</button>;
    if (k === 'popcorn:fill' && ui.n > 0) action = <button onClick={startShake} style={btn('#ef4444')}>🔥 흔들흔들 튀기기</button>;
    if (k === 'popcorn:flavor') action = <button onClick={finishSimple} style={btn('#e11d48')}>🍿 팝콘 완성!</button>;
    if (k === 'bingsu:top') action = <button onClick={finishSimple} style={btn('#0ea5e9')}>🍧 팥빙수 완성!</button>;
    if (k === 'bungeo:fill') action = <button onClick={closeBungeo} style={btn('#b45309')}>🐟 뚜껑 덮고 굽기</button>;
    if (k === 'friedegg:top') action = <button onClick={finishSimple} style={btn('#f59e0b')}>🍳 달걀프라이 완성!</button>;
    if (k === 'goguma:top') action = <button onClick={finishSimple} style={btn('#9d174d')}>🍠 군고구마 완성!</button>;
    if (k === 'tteokgalbi:mix' && ui.n > 0) action = <button onClick={startKnead} style={btn('#b45309')}>🥄 조물조물 섞기</button>;
    if (k === 'tteokgalbi:top') action = <button onClick={finishSimple} style={btn('#b45309')}>✨ 떡갈비 완성!</button>;
    if (k === 'oikimchi:add' && ui.n > 0) action = <button onClick={startKimchiMix} style={btn('#dc2626')}>🙌 조물조물 버무리기</button>;
    if (k === 'donkatsu:draw') action = <button onClick={finishSimple} style={btn('#c2410c')}>🍽️ 돈가스 완성!</button>;
    if (k === 'jelly:pour' && ui.n > 0) action = <button onClick={startChill} style={btn('#0ea5e9')}>❄️ 냉장고에 넣기</button>;
    if (k === 'jelly:top') action = <button onClick={finishSimple} style={btn('#ec4899')}>✨ 젤리 완성!</button>;
    if (k === 'pudding:top') action = <button onClick={finishSimple} style={btn('#d97706')}>🍮 푸딩 완성!</button>;
    if (k === 'bibimbap:add') action = <button onClick={startBibim} style={btn('#dc2626')}>🥄 쓱싹쓱싹 비비기</button>;
    if (k === 'kimchijeon:mix' && ui.n > 0) action = <button onClick={startJeonMix} style={btn('#ea580c')}>🥄 반죽 섞기</button>;
    if (k === 'kimchijeon:top') action = <button onClick={finishSimple} style={btn('#c2410c')}>✨ 김치전 완성!</button>;
    if (k === 'gyeranmari:fill') action = <button onClick={startEggBeat} style={btn('#f59e0b')}>🥄 휘휘 풀기</button>;
    if (k === 'gyeranmari:draw') action = <button onClick={finishSimple} style={btn('#f59e0b')}>🥚 계란말이 완성!</button>;
    if (k === 'sodapop:syrup' && ui.n > 0) action = <button onClick={startSodaPour} style={btn('#0ea5e9')}>🥤 소다 붓기</button>;
    if (k === 'sodapop:top') action = <button onClick={finishSimple} style={btn('#0ea5e9')}>✨ 소다팝 완성!</button>;
  }
  const HINT = {
    'sandwich:stack': '🥪 재료를 콕! 눌러서 빵 위에 올려요', 'sandwich:cover': '🍞 빵을 덮어요',
    'pizza:sauce': '🍅 손가락으로 쓱쓱 소스를 발라요', 'pizza:top': '🧀 재료를 콕! 눌러서 뿌려요', 'pizza:toOven': '🔥 오븐에 쏙!', 'pizza:bake': '🔥 지글지글 굽는 중...', 'pizza:fromOven': '✨ 다 구워졌어요!', 'pizza:baked': '✨ 다 구워졌어요!',
    'skewer:cut': '🔪 과일을 콕! 눌러서 썰어요', 'skewer:stick': '🍓 과일 조각을 콕! 꼬치에 끼워요',
    'cake:cream': '🍰 손가락으로 쓱쓱 생크림을 발라요', 'cake:deco': '🍓 재료를 콕! 눌러서 꾸며요', 'cake:candle': '🕯️ 초를 꽂아요',
    'kimbap:rice': '🍚 손가락으로 쓱쓱 밥을 펴요', 'kimbap:fill': '🥕 재료를 콕! 눌러서 올려요', 'kimbap:roll': '🌀 돌돌돌 말아요', 'kimbap:cut': '🔪 김밥을 콕! 눌러서 썰어요',
    'icecream:scoop': '🍦 좋아하는 맛을 콕! 눌러서 쌓아요',
    'juice:fill': '🍓 과일을 콕! 눌러서 믹서에 넣어요', 'juice:blend': '🌀 윙윙윙~ 갈아요!', 'juice:pour': '🥤 쪼르륵~ 컵에 따라요', 'juice:poured': '✨ 주스 완성!',
    'cookie:cut': '⭐ 모양을 콕! 눌러서 쿠키를 찍어요', 'cookie:toOven': '🔥 오븐에 쏙!', 'cookie:bake': '🔥 노릇노릇 굽는 중...', 'cookie:fromOven': '✨ 다 구워졌어요!', 'cookie:deco': '🍫 재료를 콕! 눌러서 꾸며요',
    'riceball:fill': '🐟 재료를 콕! 눌러서 밥 속에 넣어요', 'riceball:press': '✊ 주먹밥을 콕콕 눌러서 꾹꾹 뭉쳐요', 'riceball:wrap': '🍙 김으로 감싸요', 'riceball:wrapped': '🍙 김으로 감싸요',
    'ramen:water': '👆 냄비를 콕! 눌러서 물을 부어요', 'ramen:pour': '💧 쏴아~', 'ramen:boil': '🔥 보글보글 끓는 중...', 'ramen:add': '🍜 라면이랑 재료를 콕! 넣어요',
    'donut:fry': '👆 기름을 콕! 눌러서 도넛을 튀겨요', 'donut:frying': '🔥 지글지글 튀기는 중...', 'donut:toPlate': '✨ 노릇노릇!', 'donut:glaze': '🍩 초코·딸기를 콕! 눌러서 옷을 입혀요',
    'omurice:fill': '🥕 재료를 콕! 눌러서 볶음밥에 넣어요', 'omurice:egg': '🥚 달걀 이불을 덮어요', 'omurice:draw': '❤️ 손가락으로 쓱쓱 케첩 그림을 그려요',
    'hotdog:grill': '🌭 소시지를 콕콕 눌러서 데굴데굴 구워요', 'hotdog:grilled': '✨ 다 구워졌어요!', 'hotdog:draw': '🌭 손가락으로 쓱쓱 소스를 뿌려요',
    'cupcake:batter': '🥣 컵을 콕! 눌러서 반죽을 부어요', 'cupcake:pourBatter': '🥣 주르륵~', 'cupcake:filled': '🔥 오븐을 콕! 눌러서 구워요', 'cupcake:toOven': '🔥 오븐에 쏙!', 'cupcake:bake': '🔥 부풀어 오르는 중...', 'cupcake:fromOven': '✨ 다 구워졌어요!', 'cupcake:cream': '🧁 손가락으로 쓱쓱 크림을 짜요',
    'cotton:sugar': '🍬 색깔 설탕을 콕! 넣어요', 'cotton:spin': '🌀 손가락으로 빙글빙글 돌려요',
    'mandu:roll': '🥟 손가락으로 쓱쓱 반죽을 밀어요', 'mandu:fill': '🥕 재료를 콕! 눌러서 올려요', 'mandu:fold': '🥟 반으로 접어요', 'mandu:pleat': '👆 가장자리를 콕콕 눌러서 주름을 잡아요', 'mandu:steam': '♨️ 모락모락 찌는 중...', 'mandu:steamed': '♨️ 모락모락 찌는 중...',
    'tteokbokki:sauce': '👆 팬을 콕! 눌러서 양념을 부어요', 'tteokbokki:pourSauce': '🌶️ 주르륵~', 'tteokbokki:add': '🍢 떡이랑 어묵을 콕! 넣어요', 'tteokbokki:stir': '🥄 손가락으로 빙글빙글 저어요',
    'burger:grill': '👆 팬을 콕! 눌러서 고기를 구워요', 'burger:sizzle': '🔥 지글지글...', 'burger:ready': '👆 고기를 톡! 눌러서 뒤집어요', 'burger:flip': '✨ 휙!', 'burger:sizzle2': '🔥 지글지글...', 'burger:toBun': '✨ 빵 위에 쏙!', 'burger:stack': '🧀 재료를 콕! 눌러서 쌓아요', 'burger:cover': '🍔 빵을 덮어요',
    'spaghetti:boil': '👆 냄비를 콕! 눌러서 면을 넣어요', 'spaghetti:cookPasta': '♨️ 보글보글 삶는 중...', 'spaghetti:plate': '✨ 접시에 담아요', 'spaghetti:top': '🍅 소스랑 재료를 콕! 올려요', 'spaghetti:twirl': '🍴 손가락으로 빙글빙글 돌돌 말아요',
    'curry:cut': '🔪 채소를 콕! 눌러서 썰어요', 'curry:toPot': '✨ 냄비에 퐁당!', 'curry:pot': '🍖 재료를 콕! 넣어요', 'curry:stir': '🥄 손가락으로 빙글빙글 저어요',
    'coffee:cup': '👆 컵을 콕! 눌러서 머신에 놓아요', 'coffee:cupIn': '☕ 쏙!', 'coffee:beans': '👆 원두 통을 콕! 눌러서 갈아요', 'coffee:grind': '⚙️ 드르륵 드르륵...', 'coffee:brewReady': '👆 커다란 버튼을 콕!', 'coffee:brew': '☕ 쪼르르~ 커피가 나와요', 'coffee:add': '🥛 우유랑 맛있는 걸 넣어요',
    'popcorn:fill': '🌽 옥수수를 콕! 냄비에 넣어요', 'popcorn:shake': '🍿 손가락으로 흔들흔들! 냄비를 흔들어요', 'popcorn:bucket': '✨ 통에 가득!', 'popcorn:flavor': '🧈 버터·캐러멜·초코를 콕! 맛을 입혀요',
    'bingsu:grind': '🌀 손가락으로 빙글빙글 손잡이를 돌려요', 'bingsu:toTop': '❄️ 눈처럼 사르르!', 'bingsu:top': '🍧 팥이랑 연유랑 과일을 콕! 올려요',
    'bungeo:batter': '👆 틀을 콕! 눌러서 반죽을 부어요', 'bungeo:pourB': '🥣 주르륵~', 'bungeo:fill': '🐟 팥이랑 슈크림을 콕! 넣어요', 'bungeo:close': '🐟 뚜껑을 덮어요', 'bungeo:bake': '🔥 지글지글 굽는 중...',
    'bungeo:ready': '👆 틀을 톡! 눌러서 뒤집어요', 'bungeo:flip': '✨ 휙!', 'bungeo:bake2': '🔥 노릇노릇 굽는 중...', 'bungeo:open': '✨ 다 구워졌어요!', 'bungeo:opened': '✨ 다 구워졌어요!',
    'goguma:wrap': '🍠 고구마를 콕! 눌러서 은박지로 싸요', 'goguma:toFire': '🔥 숯불 위에 올려요', 'goguma:roast': '🔥 타닥타닥 굽는 중...', 'goguma:ready': '👆 고구마를 콕! 눌러서 호호 까요', 'goguma:open': '✨ 노랗게 잘 익었어요!', 'goguma:top': '🧈 버터·치즈·꿀을 콕! 올려요',
    'tteokgalbi:mix': '🥩 재료를 콕! 눌러서 그릇에 넣어요', 'tteokgalbi:knead': '🥄 손가락으로 빙글빙글 섞어요', 'tteokgalbi:shape': '👆 콕콕 눌러서 동글동글 빚어요', 'tteokgalbi:toPan': '🍳 팬에 쏙!', 'tteokgalbi:sizzle': '🔥 지글지글...', 'tteokgalbi:ready': '👆 팬을 톡! 눌러서 뒤집어요', 'tteokgalbi:flip': '✨ 휙!', 'tteokgalbi:sizzle2': '🔥 지글지글...', 'tteokgalbi:toPlate': '✨ 접시에 담아요', 'tteokgalbi:top': '🌿 파·깨·치즈를 콕! 올려요',
    'oikimchi:cut': '🔪 오이를 콕! 눌러서 썰어요', 'oikimchi:toBowl': '✨ 그릇에 퐁당!', 'oikimchi:add': '🌶️ 고춧가루랑 채소를 콕! 넣어요', 'oikimchi:mix': '🙌 손가락으로 빙글빙글 버무려요',
    'donkatsu:dip': '👆 콕! 눌러서 밀가루 → 달걀 → 빵가루 옷을 입혀요', 'donkatsu:fry': '👆 기름을 콕! 눌러서 튀겨요', 'donkatsu:frying': '🔥 지글지글 튀기는 중...', 'donkatsu:toBoard': '✨ 바삭바삭!', 'donkatsu:cut': '🔪 돈가스를 콕콕 눌러서 썰어요', 'donkatsu:plate': '✨ 접시에 담아요', 'donkatsu:draw': '🥫 손가락으로 쓱쓱 소스를 뿌려요',
    'jelly:pour': '🍓 젤리 물을 콕! 눌러서 컵에 부어요', 'jelly:toFridge': '❄️ 냉장고에 쏙!', 'jelly:chill': '❄️ 차갑게 굳는 중...', 'jelly:fromFridge': '✨ 탱글탱글 굳었어요!', 'jelly:flip': '👆 컵을 톡! 눌러서 접시에 뒤집어요', 'jelly:flipping': '✨ 쏙!', 'jelly:top': '👆 젤리를 톡! 탱글탱글~ 과일도 올려요',
    'pudding:caramel': '👆 컵을 콕! 눌러서 캐러멜을 부어요', 'pudding:pourC': '🍯 주르륵~', 'pudding:custard': '👆 컵을 콕! 눌러서 푸딩물을 부어요', 'pudding:pourK': '🥛 주르륵~', 'pudding:toFridge': '❄️ 냉장고에 쏙!', 'pudding:chill': '❄️ 차갑게 굳는 중...', 'pudding:fromFridge': '✨ 탱글탱글 굳었어요!', 'pudding:flip': '👆 컵을 톡! 눌러서 접시에 뒤집어요', 'pudding:flipping': '✨ 쏙!', 'pudding:top': '👆 푸딩을 톡! 탱글탱글~ 맛있는 걸 올려요',
    'bibimbap:add': '🥕 나물이랑 달걀을 콕! 밥 위에 올려요', 'bibimbap:mix': '🥄 손가락으로 빙글빙글 비벼요',
    'kimchijeon:mix': '🥬 김치랑 채소를 콕! 반죽에 넣어요', 'kimchijeon:knead': '🥄 손가락으로 빙글빙글 섞어요', 'kimchijeon:pan': '👆 팬을 콕! 눌러서 반죽을 부어요', 'kimchijeon:pourJ': '🥣 주르륵~', 'kimchijeon:sizzle': '🔥 지글지글...',
    'kimchijeon:ready': '👆 팬을 톡! 눌러서 휙 뒤집어요', 'kimchijeon:flip': '✨ 휘익~ 휙!', 'kimchijeon:sizzle2': '🔥 지글지글...', 'kimchijeon:toPlate': '✨ 접시에 담아요', 'kimchijeon:top': '🧀 치즈·깨를 콕! 올려요',
    'gyeranmari:fill': '🥕 재료를 콕! 달걀물에 넣어요', 'gyeranmari:beat': '🥄 손가락으로 빙글빙글 풀어요', 'gyeranmari:pan': '👆 팬을 콕! 눌러서 달걀물을 부어요', 'gyeranmari:pourE': '🥚 주르륵~', 'gyeranmari:cook': '🔥 지글지글 익는 중...',
    'gyeranmari:roll': '👆 달걀을 콕콕 눌러서 돌돌 말아요', 'gyeranmari:toBoard': '✨ 도마 위에 쏙!', 'gyeranmari:cut': '🔪 계란말이를 콕콕 눌러서 썰어요', 'gyeranmari:plate': '✨ 접시에 담아요', 'gyeranmari:draw': '🍅 손가락으로 쓱쓱 케첩 그림을 그려요',
    'sodapop:syrup': '🍓 색깔 시럽을 콕! 컵에 부어요', 'sodapop:pour': '🥤 치익~ 뽀글뽀글!', 'sodapop:top': '👆 컵을 톡! 뽀글뽀글~ 얼음이랑 과일도 올려요',
    'friedegg:crack': '🥚 달걀을 콕콕 눌러서 톡톡 깨요', 'friedegg:drop': '🍳 톡! 퐁!', 'friedegg:fry': '🔥 지글지글 익는 중...', 'friedegg:plate': '✨ 접시에 담아요', 'friedegg:top': '🍅 케첩을 콕! 골라서 그림을 그리고, 재료도 올려요'
  };
  const hint = ui.phase === 'cook' ? HINT[`${ui.menu}:${ui.step}`] : ui.phase === 'given' || (order && ui.phase === 'carry') ? '😊 고마워요!' : ui.phase === 'serve' ? (ui.land ? '👈 접시를 손님에게 갖다 주세요!' : '👆 접시를 손님에게 갖다 주세요!') : ui.phase === 'eat' || ui.phase === 'carry' ? (ui.lyricK != null ? '🎂 다 같이 생일 노래를 불러요!' : '😋 냠냠 먹는 중...') : null;
  const workArea = ui.land ? { left: '34%', right: '1.5%', top: '6%', bottom: '6%' } : { left: '3%', right: '3%', top: '39%', bottom: '3%' };

  return (
    <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      {order && <div className={`mart-veil${leaving ? ' is-in' : ''}`} />}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
        {order ? <button onClick={onCancel} style={btn('#eff3f8', '#1e2b4a')}>🛒 마트로 돌아가기</button> : <button onClick={nextGuest} style={btn('#eff3f8', '#1e2b4a')}>🙋 다른 손님</button>}
        {!order && (ui.phase === 'cook') && <button onClick={backToMenu} style={btn('#ffffff', '#9a3412')}>📋 다른 요리</button>}
        <div style={{ flex: 1, textAlign: 'center', fontFamily: JUA, fontSize: '1.4rem', color: '#9a3412', minWidth: '160px' }}>{order ? `👩‍🍳 ${gu.name} 손님이 시킨 ${MENU_BY_ID[order.menu].name} 만들기` : `🍽️ ${gu.name} 손님의 식당`}</div>
        {action}
      </div>
      <div style={{ flex: 1, minHeight: 0, position: 'relative', borderRadius: '26px', overflow: 'hidden', boxShadow: '0 16px 30px -18px rgba(154,52,18,0.55)' }}>
        <canvas ref={canvasRef} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
        {hint && <div style={{ position: 'absolute', left: workArea.left, right: workArea.right, top: ui.land ? '12px' : workArea.top, textAlign: 'center', pointerEvents: 'none' }}>
          <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.88)', borderRadius: '18px', padding: '6px 16px', fontFamily: JUA, fontSize: '1.25rem', color: '#7c2d12', boxShadow: '0 4px 12px -6px rgba(0,0,0,0.3)' }}>{hint}</span>
        </div>}
        {ui.lyricK != null && <Karaoke line={bdayMp3Lyrics(gu)[ui.lyricK]} boxRef={lyricRef} />}
        {ui.phase === 'menu' && (
          <div style={{ position: 'absolute', ...workArea, display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', padding: '4px 2px' }}>
            <div style={{ marginTop: 'auto', textAlign: 'center', fontFamily: JUA, fontSize: '1.5rem', color: '#7c2d12', textShadow: '0 2px 0 #fff' }}>무엇을 만들어 줄까요?</div>
            <div style={{ marginBottom: 'auto', display: 'grid', gridTemplateColumns: `repeat(${ui.land ? 7 : 5}, 1fr)`, gap: '8px' }}>
              {KITCHEN_MENUS.map(m => (
                <button key={m.id} onClick={() => chooseMenu(m.id)} style={{ border: 'none', borderRadius: '20px', padding: '4px 2px 6px', background: 'rgba(255,253,248,0.95)', cursor: 'pointer', touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', minWidth: 0, boxShadow: '0 14px 26px -16px rgba(120,60,20,0.7)' }}>
                  <MenuIcon menu={m.id} />
                  <span style={{ fontFamily: JUA, fontSize: ui.land ? '1.05rem' : `min(1.05rem, ${14 / m.name.length}vw)`, color: '#7c2d12', whiteSpace: 'nowrap' }}>{m.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {ui.phase === 'end' && (
          <div style={{ position: 'absolute', ...workArea, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '16px' }}>
            <div style={{ fontFamily: JUA, fontSize: '2rem', color: '#db2777', textShadow: '0 3px 0 #fff' }}>😋 맛있게 먹었어요!</div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button onClick={again} style={btn('#f97316')}>🍳 하나 더 만들어 주기</button>
              <button onClick={nextGuest} style={btn('#8b5cf6')}>🙋 다음 손님</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 생일 노래 가사 (화면 아래 가운데, 노래방처럼 왼쪽부터 색칠, 손님 이름은 노란색). 진행은 boxRef 의 --p 로 그림 루프가 바꾼다
function Karaoke({ line, boxRef }) {
  if (!line) return null;
  const parts = line.name ? line.text.split(line.name) : [line.text];
  const paint = (a, b) => ({ backgroundImage: `linear-gradient(90deg, ${a} var(--p, 0%), ${b} var(--p, 0%))`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: '14px', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div ref={boxRef} style={{ background: 'rgba(255,255,255,0.94)', borderRadius: '22px', padding: '8px 24px', boxShadow: '0 8px 20px -12px rgba(157,23,77,0.6)', fontFamily: JUA, fontSize: 'clamp(1.5rem, 3.4vw, 2.3rem)', lineHeight: 1.25, maxWidth: '94%', textAlign: 'center' }}>
        <span style={paint('#db2777', '#d4c4cc')}>🎵 {parts[0]}</span>
        {line.name && <span style={{ ...paint('#f59e0b', '#fcd34d'), padding: '0 2px' }}>{line.name}</span>}
        <span style={paint('#db2777', '#d4c4cc')}>{parts[1] || ''} 🎵</span>
      </div>
    </div>
  );
}

// 메뉴 고르기 카드의 완성 음식 그림
const SAMPLE = {
  sandwich: () => ({ ...newCook(), layers: ['lettuce', 'tomato', 'cheese', 'ham', 'egg'].map(id => ({ id, dx: 0, rot: 0 })), topBread: 1 }),
  pizza: () => {
    const r = rng(9), ids = ['cheese', 'pepperoni', 'pepper', 'mushroom', 'olive', 'corn'], tp = [];
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.7; tp.push({ id: ids[i % ids.length], x: Math.cos(a) * d, y: Math.sin(a) * d, rot: r() * TAU, v: i % 3 }); }
    return { ...newCook(), toppings: tp, sauceFull: 1, bake: 1 };
  },
  skewer: () => ({ ...newCook(), skewer: ['strawberry', 'banana', 'kiwi', 'orange', 'strawberry', 'kiwi'].map(id => ({ id, rot: 0 })) }),
  cake: () => ({ ...newCook(), rub: { full: 1 }, toppings: [[-0.5, 0.25], [0.5, 0.25], [0, 0.55]].map(([x, y]) => ({ id: 'strawberry', x, y, rot: 0, v: 0 })), candles: [[-0.5, -0.35], [0, -0.55], [0.5, -0.35]].map(([x, y], i) => ({ x, y, lit: true, i })) }),
  kimbap: () => ({ ...newCook(), layers: ['danmuji', 'spinach', 'ham', 'egg', 'carrot'].map(id => ({ id })) }),
  icecream: () => ({ ...newCook(), scoops: ['icMelon', 'icStrawberry', 'vanilla'], toppings: [{ id: 'cherry', si: 2, x: 0, y: -0.78, rot: 0, v: 0 }, { id: 'sprinkles', si: 2, x: -0.3, y: -0.4, rot: 0, v: 0 }] }),
  juice: () => ({ ...newCook(), layers: ['strawberry', 'banana', 'strawberry'].map(id => ({ id })), fillK: 1 }),
  cookie: () => ({ ...newCook(), layers: ['cutStar', 'cutHeart', 'cutBear', 'cutFlower'].map(id => ({ id, rot: 0 })), bake: 1, toppings: [{ id: 'choco', ci: 1, x: 0, y: 0, rot: 0, v: 0 }, { id: 'sprinkles', ci: 3, x: 0, y: 0, rot: 0, v: 1 }] }),
  riceball: () => ({ ...newCook(), layers: [{ id: 'fish' }], shapeK: 1, nori: 1, press: 4 }),
  ramen: () => ({ ...newCook(), noodleT: -99, toppings: [{ id: 'egg', x: 0.35, y: -0.3, rot: 0, v: 0 }, { id: 'greenOnion', x: -0.4, y: -0.2, rot: 0, v: 0 }, { id: 'ham', x: -0.1, y: 0.45, rot: 0, v: 0 }, { id: 'mushroom', x: 0.45, y: 0.3, rot: 0, v: 0 }] }),
  donut: () => ({ ...newCook(), fryK: 1, glaze: ['glChoco', 'glStrawberry', 'glVanilla'], toppings: [{ id: 'sprinkles', di: 1, x: 0.6, y: 0, rot: 0, v: 0 }, { id: 'sprinkles', di: 2, x: -0.5, y: 0.3, rot: 0, v: 2 }] })
};
const SAMPLE_STROKE = (pts) => pts.map(([x, y]) => [x, y]);
Object.assign(SAMPLE, {
  omurice: () => ({ ...newCook(), layers: [{ id: 'ham' }, { id: 'carrot' }], egg: 1, strokes: [{ id: 'ketchup', pts: SAMPLE_STROKE(Array.from({ length: 30 }, (_, i) => { const a = i / 29 * TAU; return [16 * Math.sin(a) ** 3 / 40, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 40]; })) }] }),
  hotdog: () => ({ ...newCook(), strokes: [{ id: 'ketchup', pts: Array.from({ length: 12 }, (_, i) => [-0.8 + i * 0.145, i % 2 ? 0.12 : -0.12]) }, { id: 'mustard', pts: Array.from({ length: 12 }, (_, i) => [-0.75 + i * 0.145, i % 2 ? -0.1 : 0.1]) }] }),
  cupcake: () => ({ ...newCook(), bake: 1, strokes: [0, 1, 2].map(i => ({ id: CREAM_IDS[i], pts: Array.from({ length: 16 }, (_, k) => { const a = k * 0.9; return [(i - 1) * 0.78 + Math.cos(a) * 0.2 * (1 - k / 20), -0.15 - k * 0.012 + Math.sin(a) * 0.05]; }) })), toppings: [{ id: 'cherry', ci: 1, x: 0, y: -1, rot: 0, v: 0 }] }),
  cotton: () => ({ ...newCook(), layers: [{ id: 'sugarPink' }, { id: 'sugarBlue' }], cotton: 1 }),
  mandu: () => newCook(),
  tteokbokki: () => ({ ...newCook(), toppings: [[-0.4, -0.2, 'tteok'], [0.3, -0.35, 'tteok'], [0.1, 0.35, 'tteok'], [-0.3, 0.4, 'eomuk'], [0.45, 0.15, 'egg'], [-0.05, -0.05, 'greenOnion']].map(([x, y, id], i) => ({ id, x, y, rot: i, v: i % 3 })) }),
  burger: () => ({ ...newCook(), patty: true, layers: [{ id: 'cheese' }, { id: 'lettuce' }, { id: 'tomato' }], topBread: 1 }),
  spaghetti: () => ({ ...newCook(), sauce: 'sauceTomato', toppings: [{ id: 'meat', x: 0.3, y: -0.2, rot: 0, v: 0 }, { id: 'meat', x: -0.35, y: 0.2, rot: 0, v: 0 }] }),
  curry: () => ({ ...newCook(), veg: CURRY_VEG.slice() }),
  coffee: () => ({ ...newCook(), milk: -99, whip: 1, syrup: 1 }),
  popcorn: () => ({ ...newCook(), coats: ['butter', 'syrup'] }),
  bingsu: () => ({ ...newCook(), snow: 1, bean: 1, drizzle: 1, toppings: [{ id: 'strawberry', x: -0.45, h: 0.5, rot: 0, v: 0 }, { id: 'tteok', x: 0.42, h: 0.45, rot: 0.3, v: 1 }] }),
  bungeo: () => newCook(),
  friedegg: () => ({ ...newCook(), toppings: [{ id: 'ham', x: 0.62, y: 0.42, rot: 0.4, v: 0 }] }),
  goguma: () => ({ ...newCook(), toppings: [{ id: 'butter', pi: 1, x: 0, y: 0, rot: 0, v: 0 }] }),
  tteokgalbi: () => ({ ...newCook(), toppings: [0, 1, 2].map(pi => ({ id: 'sesame', pi, x: 0, y: 0, rot: 0, v: pi })) }),
  oikimchi: () => ({ ...newCook(), chili: 1, toppings: [{ id: 'greenOnion', x: -0.3, y: -0.3, rot: 0, v: 0 }, { id: 'sesame', x: 0.3, y: 0.2, rot: 0, v: 1 }] }),
  donkatsu: () => ({ ...newCook(), strokes: [{ id: 'katsuSauce', pts: Array.from({ length: 14 }, (_, i) => [-0.25 + i * 0.075, (i % 2 ? 0.16 : -0.16)]) }] }),
  jelly: () => ({ ...newCook(), layers: [{ id: 'jlStrawberry' }, { id: 'jlOrange' }, { id: 'jlSoda' }], toppings: [{ id: 'cherry', x: 0, rot: 0, v: 0 }] }),
  pudding: () => ({ ...newCook(), caramel: 1, custard: 1, toppings: [{ id: 'whip', x: -0.2, rot: 0, v: 0 }, { id: 'cherry', x: 0.2, rot: 0, v: 0 }] }),
  bibimbap: () => ({ ...newCook(), egg: 1, chili: 1, layers: ['spinach', 'beanSprout', 'carrot', 'meat', 'mushroom', 'lettuce'].map((id, si) => ({ id, si, n: 1 })) }),
  kimchijeon: () => ({ ...newCook(), layers: [{ id: 'kimchi' }, { id: 'greenOnion' }], bake: 1, toppings: [{ id: 'sesame', x: 0, y: 0, rot: 0, v: 0 }] }),
  gyeranmari: () => ({ ...newCook(), layers: [{ id: 'carrot' }, { id: 'greenOnion' }], strokes: [{ id: 'ketchup', pts: Array.from({ length: 14 }, (_, i) => [-0.7 + i * 0.11, (i % 2 ? 0.1 : -0.1)]) }] }),
  sodapop: () => ({ ...newCook(), layers: [{ id: 'spBlue' }, { id: 'spLemon' }], fillK: 1, ice: 2, toppings: [{ id: 'cherry', x: 0.3, rot: 0, v: 0 }] })
});
const ICON_POS = { bibimbap: [0.5, 44], kimchijeon: [0.5, 46], gyeranmari: [0.5, 42], sodapop: [0.56, 40], goguma: [0.5, 44], tteokgalbi: [0.5, 44], oikimchi: [0.5, 44], donkatsu: [0.5, 40], jelly: [0.42, 50], pudding: [0.42, 50], popcorn: [0.45, 46], bingsu: [0.46, 44], bungeo: [0.5, 50], friedegg: [0.5, 48], omurice: [0.5, 40], hotdog: [0.5, 44], cupcake: [0.48, 46], cotton: [0.45, 40], mandu: [0.5, 44], tteokbokki: [0.5, 42], burger: [0.48, 48], spaghetti: [0.5, 42], curry: [0.5, 40], coffee: [0.5, 50], sandwich: [0.52, 48], pizza: [0.5, 44], skewer: [0.45, 46], cake: [0.56, 50], kimbap: [0.5, 54], icecream: [0.5, 38], juice: [0.48, 42], cookie: [0.5, 44], riceball: [0.45, 48], ramen: [0.5, 46], donut: [0.5, 44] };
function MenuIcon({ menu }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = 150, H = 120;
    c.width = W * dpr; c.height = H * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const st = SAMPLE[menu]();
    const [yk, size] = ICON_POS[menu];
    drawFood(ctx, menu, st, W / 2, H * yk, size, 0);
    return () => { c.width = c.height = 0; };   // 떠난 메뉴판 그림은 바로 비운다
  }, [menu]);
  return <canvas ref={ref} style={{ width: 150, maxWidth: '100%', aspectRatio: '150 / 120', display: 'block' }} />;
}
