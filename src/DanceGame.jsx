// 💃 율동: 노래에 맞춰 가사가 나오고 유나가 손유희를 해요 (App.jsx 헤더 '율동' 버튼)
// 지금은 「통통통통 영감님」 한 곡. 줄마다 8박으로 나눠 동작을 정한다 (앞 4박 '통통통통' · 뒤 4박 그 줄의 동작).
// 유나 머리는 무 뽑기(RadishGame.jsx)의 drawHead 를 정면으로 빌려 쓰고, 몸통·팔다리(taper: 점점 가늘어지는 살)·손가락은 여기서 그린다 (캔버스 한 장).
// 가사 시작 시각은 DEFAULT_CUES (노래 파일을 분석해 짐작한 값). 맞지 않으면 화면의 ⚙ '싱크 맞추기'로 직접 다시 기록할 수 있다.
import React, { useEffect, useRef, useState } from 'react';
import { LOOKS, drawHead, strokeLimb } from './RadishGame.jsx';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const TAU = Math.PI * 2;

const LYRICS = [
  { text: '통통통통 털보 영감님', icon: 'beard' },
  { text: '통통통통 혹부리 영감님', icon: 'bump' },
  { text: '통통통통 코주부 영감님', icon: 'nose' },
  { text: '통통통통 안경 영감님', icon: 'glasses' },
  { text: '통통통통 손을 위로', icon: 'hands' },
  { text: '팔랑팔랑 팔랑팔랑 손을 무릎에', icon: 'butterfly' },
  { text: '도도도도 무릎입니다', icon: 'do' },
  { text: '레레레레 배꼽입니다', icon: 're' },
  { text: '미미미미 가슴입니다', icon: 'mi' },
  { text: '파파파파 어깨랍니다', icon: 'fa' },
  { text: '솔솔솔솔 머리랍니다', icon: 'sol' },
  { text: '팔랑팔랑 팔랑팔랑 손을 무릎에', icon: 'butterfly' }
];
const PASS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];   // 노래에 나오는 순서 (한 번 쭉)
const LINE_SEC = 3.692;   // 130 BPM, 한 줄 = 2마디
// 짐작한 시작 시각: 전주 4마디(7.4초) 뒤 한 줄씩. 노래 소리 크기가 30초쯤 작아지는 곳을 '도도도도' 시작으로 봤다
const DEFAULT_CUES = PASS.map((_, i) => +(7.38 + i * LINE_SEC).toFixed(2));
const SYNC_KEY = 'bps_dance_sync_tongtong_v1';
const loadCues = () => { try { const a = JSON.parse(localStorage.getItem(SYNC_KEY)); if (Array.isArray(a) && a.length === PASS.length) return a; } catch { /* 없으면 기본값 */ } return DEFAULT_CUES; };

// ───────────── 유나 (정면) ─────────────
const Y = LOOKS.yuna, P = Y.P;
const UA = 0.145, FA = 0.135;   // 율동용 팔 길이 (키 S 기준). 더 길면 서 있을 때 팔이 무릎까지 내려와 어색함
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * clamp01(k);
const lp = (A, B, k) => [lerp(A[0], B[0], k), lerp(A[1], B[1], k)];
const hex3 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const shade = (h, k) => `rgb(${hex3(h).map(v => Math.round(v * (1 - k))).join(',')})`;
const ell = (c, x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };

function ik(ax, ay, bx, by, l1, l2, side) {   // 두 마디 팔: 팔꿈치는 늘 바깥쪽(side 쪽)으로
  let dx = bx - ax, dy = by - ay; const d0 = Math.hypot(dx, dy) || 1e-6, max = (l1 + l2) * 0.999, min = Math.abs(l1 - l2) + 1e-3;
  const d = Math.min(max, Math.max(min, d0)); dx = dx / d0 * d; dy = dy / d0 * d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d;
  const e1 = [ax + ux * a - uy * h, ay + uy * a + ux * h], e2 = [ax + ux * a + uy * h, ay + uy * a - ux * h];
  return { E: (e1[0] - e2[0]) * side > 0 ? e1 : e2, H: [ax + dx, ay + dy] };
}

// 몸의 자리 (발 사이 바닥이 원점, 위가 -). k = 쪼그려 앉은 정도, b = 통통 튀는 높이
function frame(S, k, b, a = 0) {   // a = 엉덩이를 축으로 윗몸이 기우는 각도 (살랑살랑)
  const hipY = -P.leg * S * 0.97 + k * 0.17 * S - b, T = P.torso * S, r = P.headR * S * 0.82;   // 무 뽑기보다 얼굴을 작게
  const shY = hipY - T * 0.88, headY = hipY - T - P.neck * S - r;
  const kneeX = 0.075 * S + k * 0.07 * S, kneeY = (hipY - 0.03 * S) / 2;
  // 왼쪽(화면 왼쪽, x<0) 기준 자리. 오른쪽은 x 를 뒤집어 쓴다
  const at = {
    rest: [-0.155 * S, shY + 0.265 * S], tongIn: [-0.03 * S, shY + 0.08 * S], tongOut: [-0.13 * S, shY + 0.13 * S],
    chin: [-0.12 * r, headY + 0.86 * r], cheek: [-0.64 * r, headY + 0.42 * r], nose: [-0.1 * r, headY + 0.42 * r], eye: [-0.36 * r, headY + 0.2 * r],
    up: [-0.16 * S, headY - 1.3 * r], head: [-0.84 * r, headY - 0.6 * r], flutter: [-0.32 * S, shY + 0.14 * S],
    knee: [-kneeX, kneeY - 0.02 * S], belly: [-0.06 * S, hipY - 0.06 * S], chest: [-0.05 * S, shY + 0.07 * S], shoulder: [-0.1 * S, shY - 0.005 * S],
    hip: [-0.14 * S, hipY - 0.04 * S], wide: [-0.36 * S, shY - 0.01 * S]
  };
  const ca = Math.cos(a), sa = Math.sin(a), rot = (p) => [p[0] * ca - (p[1] - hipY) * sa, hipY + p[0] * sa + (p[1] - hipY) * ca];
  // 손 자리는 기울지 않은 몸으로 정한 뒤 rotHand 로 같이 돌린다 (엉덩이 아래 무릎은 그대로)
  const rotHand = (p) => (p[1] > hipY ? p : rot(p));
  return { hipY, T, r, shY, headY, kneeX, kneeY, at, a, rotHand, sh: rot([-P.shW * S, shY]), shR: rot([P.shW * S, shY]) };
}
const M = (p) => [-p[0], p[1]];

// 동작: 줄 번호 + 줄 안에서 몇 박째인지(u: 0~8) → 두 손 자리 · 손 모양 · 소품
function choreo(line, u, F) {
  const A = F.at, bf = u - Math.floor(u), pulse = Math.max(0, 1 - bf * 2.6), sw = Math.sin(u * TAU);
  const both = (l, shape, o = {}) => ({ l, r: M(l), ls: shape, rs: shape, ...o });
  if (line < 0) return both(A.rest, 'open', { crouch: 0 });
  const tong = () => both(lp(A.tongOut, A.tongIn, pulse), 'fist');   // 주먹 통통통통
  if (line <= 3) {
    if (u < 4) return tong();
    const q = (u - 4) / 4;
    if (line === 0) { const l = [A.chin[0] - 0.08 * F.r * Math.sin(u * 3), A.chin[1] + 0.25 * F.r * (0.5 + 0.5 * Math.sin((u - 4) * Math.PI))]; return both(l, 'beard', { props: 0 }); }   // 털보: 수염 쓸기
    if (line === 1) return { l: A.hip, r: [A.cheek[0] * -1 + 0.05 * F.r * pulse, A.cheek[1] + 0.06 * F.r * pulse], ls: 'open', rs: 'flat', props: 1 };                         // 혹부리: 볼의 혹 톡톡
    if (line === 2) { const l = [A.nose[0] - 0.5 * F.r * clamp01(q * 1.4), A.nose[1]]; return both(l, 'fist', { props: 2, nose: clamp01(q * 1.6) }); }                      // 코주부: 코를 쭈욱
    return both([A.eye[0] + 0.03 * F.r * sw, A.eye[1]], 'ring', { props: 3 });                                                                                                 // 안경: 손가락 동그라미
  }
  if (line === 4) {
    if (u < 4) return tong();
    const up = [A.up[0] + 0.05 * F.r * Math.sin(u * 5), A.up[1]];
    return both(lp(A.tongOut, up, (u - 4) / 1.2), 'open');                                                                                                                    // 손을 위로
  }
  if (line === 5 || line === 11) {
    if (u < 5.4) {
      const f = [A.flutter[0] + 0.04 * 6 * Math.sin(u * 13) * F.r * 0.3, A.flutter[1] + 0.12 * F.r * Math.cos(u * 13)];
      const from = line === 5 ? A.up : A.head;
      return both(u < 0.8 ? lp(from, f, u / 0.8) : f, 'open', { wig: Math.sin(u * 13) * 0.25 });                                                                            // 팔랑팔랑
    }
    const q = (u - 5.4) / 1.6; return both(lp(A.flutter, A.knee, q), 'flat', { crouch: q });                                                                                   // 손을 무릎에
  }
  const spots = [A.knee, A.belly, A.chest, A.shoulder, A.head], t = spots[line - 6];                                                                                         // 도레미파솔: 몸 짚기
  let on = u < 4 ? [t[0], t[1] + 0.06 * F.r * pulse] : [t[0] + 0.02 * F.r * sw, t[1] + 0.02 * F.r * sw];
  if (line === 9 && u >= 4) on = lp(t, A.wide, (u - 4) / 1);                                                                                                                // 어깨랍니다: 팔을 쭉 벌려요
  const prev = line === 6 ? A.knee : spots[line - 7];
  const crouch = line === 6 ? 1 : line === 7 ? Math.max(0, 1 - u / 0.7) : 0;
  return both(u < 0.7 ? lp(prev, t, u / 0.7) : on, line === 9 && u >= 4 ? 'open' : 'flat', { crouch, props: line === 8 && u >= 4 ? 4 : -1 });
}

// 손: shape = open(쫙) · flat(모은 손) · fist(주먹) · beard(손가락 아래로) · ring(엄지·검지 동그라미). side: -1 화면 왼쪽 손
function drawHand(c, H, E, shape, side, S, F, wig = 0) {
  const hr = 0.043 * S, skin = Y.skin, ol = shade(Y.skinEdge, 0.25);
  let ang = Math.atan2(H[1] - E[1], H[0] - E[0]);
  if (shape === 'beard') ang = Math.PI / 2 + side * 0.25;   // 손가락이 아래로 (수염 쓸기)
  const fw = hr * 0.36, dir = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];
  const finger = (a, len, base = 0.5) => { const [bx, by] = dir(a, hr * base), [tx, ty] = dir(a, hr * base + len); strokeLimb(c, [H[0] + bx, H[1] + by, H[0] + tx, H[1] + ty], fw, skin, ol); };
  if (shape === 'ring') {
    const rr = F.r * 0.2, out = [H[0] - side * 0 + (E[0] - H[0]) / (Math.hypot(E[0] - H[0], E[1] - H[1]) || 1) * (rr + hr * 0.5), H[1] + (E[1] - H[1]) / (Math.hypot(E[0] - H[0], E[1] - H[1]) || 1) * (rr + hr * 0.5)];
    c.lineWidth = fw + 3; c.strokeStyle = ol; ell(c, H[0], H[1], rr, rr * 0.92); c.stroke();
    c.lineWidth = fw; c.strokeStyle = skin; ell(c, H[0], H[1], rr, rr * 0.92); c.stroke();
    ell(c, out[0], out[1], hr * 0.85, hr * 0.8); c.fillStyle = skin; c.fill(); c.lineWidth = Math.max(1.2, S * 0.005); c.strokeStyle = ol; c.stroke();
    return;
  }
  if (shape === 'fist') {
    ell(c, H[0], H[1], hr * 1.05, hr * 0.98); c.fillStyle = skin; c.fill(); c.lineWidth = Math.max(1.2, S * 0.005); c.strokeStyle = ol; c.stroke();
    c.strokeStyle = shade(Y.skinEdge, 0.15); c.lineWidth = Math.max(1, S * 0.004);
    for (let i = -1; i <= 1; i++) { const a = ang + Math.PI / 2 * 0 + i * 0.5, [x, y] = dir(a, hr * 0.62); c.beginPath(); c.arc(H[0] + x, H[1] + y, hr * 0.28, a - 1.3, a + 1.3); c.stroke(); }
    const ta = ang - side * 1.7, [tx, ty] = dir(ta, hr * 0.55);
    ell(c, H[0] + tx, H[1] + ty, hr * 0.42, hr * 0.26, ta); c.fillStyle = skin; c.fill(); c.strokeStyle = ol; c.stroke();
    return;
  }
  const spread = shape === 'open' ? 0.36 : shape === 'beard' ? 0.22 : 0.15;
  const lens = [0.9, 1.05, 1.0, 0.8];
  [-1.5, -0.5, 0.5, 1.5].forEach((k, i) => finger(ang + k * spread + wig * (i % 2 ? 1 : -1) * 0.5, hr * lens[i] * (shape === 'beard' ? 0.9 + 0.1 * Math.sin(i) : 1)));
  finger(ang - side * (shape === 'open' ? 1.25 : 0.9), hr * 0.55, 0.35);   // 엄지
  ell(c, H[0], H[1], hr * 0.95, hr * 0.9, ang); c.fillStyle = skin; c.fill(); c.lineWidth = Math.max(1.2, S * 0.005); c.strokeStyle = ol; c.stroke();
}

const mix = (a, b, k) => { const A = hex3(a), B = hex3(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };

// 팔다리: 관절 2~3개를 지나는 매끈한 곡선에 굵기가 점점 가늘어지는 살 (목각 인형처럼 같은 굵기 관이 아니게)
function taper(c, pts, ws, fill, edge, S, hi = 0.22) {
  const [p0, p1, p2] = pts.length === 3 ? pts : [pts[0], lp(pts[0], pts[1], 0.5), pts[1]];
  const ctrl = [2 * p1[0] - (p0[0] + p2[0]) / 2, 2 * p1[1] - (p0[1] + p2[1]) / 2];   // 가운데 관절을 지나는 2차 곡선
  const w3 = ws.length === 3 ? ws : [ws[0], (ws[0] + ws[1]) / 2, ws[1]];
  const N = 18, L = [], R = [], C = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * ctrl[0] + t * t * p2[0], y = u * u * p0[1] + 2 * u * t * ctrl[1] + t * t * p2[1];
    let dx = 2 * u * (ctrl[0] - p0[0]) + 2 * t * (p2[0] - ctrl[0]), dy = 2 * u * (ctrl[1] - p0[1]) + 2 * t * (p2[1] - ctrl[1]);
    const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const w = (t < 0.5 ? w3[0] + (w3[1] - w3[0]) * t * 2 : w3[1] + (w3[2] - w3[1]) * (t - 0.5) * 2) / 2;
    L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]); C.push([x, y, -dy, dx, w]);
  }
  const body = () => { c.beginPath(); c.moveTo(L[0][0], L[0][1]); L.forEach(p => c.lineTo(p[0], p[1])); for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]); c.closePath(); };
  const caps = [[p0, w3[0] / 2], [p2, w3[2] / 2]];
  c.lineWidth = Math.max(1.2, S * 0.0045); c.strokeStyle = edge; c.lineJoin = 'round';
  body(); c.stroke(); caps.forEach(([p, r]) => { ell(c, p[0], p[1], r, r); c.stroke(); });
  c.fillStyle = fill; body(); c.fill(); caps.forEach(([p, r]) => { ell(c, p[0], p[1], r, r); c.fill(); });
  if (hi > 0) {   // 빛 받는 쪽 (왼쪽 위) 살짝 밝게, 반대쪽은 그늘
    [[1, 'rgba(255,255,255,' + hi + ')'], [-1, 'rgba(120,60,40,0.08)']].forEach(([sd, col]) => {
      c.strokeStyle = col; c.lineCap = 'round'; c.beginPath();
      C.slice(2, -2).forEach(([x, y, nx, ny, w], i) => { const s = (nx + ny * 0.6) < 0 ? sd : -sd, px = x + nx * w * 0.5 * s, py = y + ny * w * 0.5 * s; if (i) c.lineTo(px, py); else c.moveTo(px, py); });
      c.lineWidth = w3[1] * 0.2; c.stroke();
    });
  }
}

function drawArm(c, sh, hand, S, shape, side, F, wig) {
  const { E, H } = ik(sh[0], sh[1], hand[0], hand[1], UA * S, FA * S, side);
  const edge = shade(Y.skinEdge, 0.22);
  taper(c, [sh, E, H], [0.076 * S, 0.062 * S, 0.05 * S], Y.skin, edge, S);   // 통통한 위팔 → 가는 손목
  const s1 = lp(sh, E, 0.36);   // 볼록한 반팔
  taper(c, [[sh[0] - side * 0.006 * S, sh[1] - 0.004 * S], s1], [0.1 * S, 0.094 * S], Y.shirt, shade(Y.shirt, 0.25), S, 0.3);
  c.strokeStyle = shade(Y.shirt, 0.18); c.lineWidth = Math.max(1, S * 0.004);
  const a = Math.atan2(E[1] - sh[1], E[0] - sh[0]), nx = -Math.sin(a), ny = Math.cos(a);
  c.beginPath(); c.moveTo(s1[0] - nx * 0.04 * S, s1[1] - ny * 0.04 * S); c.lineTo(s1[0] + nx * 0.04 * S, s1[1] + ny * 0.04 * S); c.stroke();   // 소매 단
  drawHand(c, H, E, shape, side, S, F, wig);
}

// 다리: 멜빵바지 통 → 접은 밑단 → 양말 신은 발 (정면, 발끝이 살짝 바깥)
function drawLegFront(c, hipX, hipY, kneeX, kneeY, footX, S) {
  const side = footX < 0 ? -1 : 1, ank = [footX, -0.05 * S];
  taper(c, [[hipX, hipY], [kneeX, kneeY], ank], [0.12 * S, 0.1 * S, 0.092 * S], Y.pants, shade(Y.pants, 0.3), S, 0.08);
  // 양말 + 발
  c.fillStyle = '#ffffff'; c.strokeStyle = '#cbd5e1'; c.lineWidth = Math.max(1.2, S * 0.0045);
  c.beginPath(); c.moveTo(ank[0] - 0.03 * S, ank[1]); c.lineTo(ank[0] - 0.032 * S, -0.02 * S); c.lineTo(ank[0] + 0.032 * S, -0.02 * S); c.lineTo(ank[0] + 0.03 * S, ank[1]); c.closePath(); c.fill(); c.stroke();
  ell(c, footX + side * 0.012 * S, -0.014 * S, 0.05 * S, 0.026 * S, side * 0.12); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,143,171,0.35)'; ell(c, footX + side * 0.042 * S, -0.014 * S, 0.014 * S, 0.016 * S); c.fill();   // 발끝 분홍 덧댐
  // 접어 올린 바지 밑단
  const cw = 0.1 * S, ch = 0.024 * S;
  c.fillStyle = mix(Y.pants, '#ffffff', 0.18); c.strokeStyle = shade(Y.pants, 0.3);
  c.beginPath(); c.moveTo(ank[0] - cw / 2, ank[1] - ch * 0.7); c.quadraticCurveTo(ank[0], ank[1] - ch * 0.95, ank[0] + cw / 2, ank[1] - ch * 0.7);
  c.lineTo(ank[0] + cw / 2, ank[1] + ch * 0.3); c.quadraticCurveTo(ank[0], ank[1] + ch * 0.6, ank[0] - cw / 2, ank[1] + ch * 0.3); c.closePath(); c.fill(); c.stroke();
}

// 몸통 (엉덩이 가운데가 원점): 둥근 어깨 · 볼록한 아기 배 · 멜빵바지 (밑위가 다리와 이어짐)
function drawBody(c, S, T, t) {
  const sw = 0.1 * S, bw = 0.118 * S, hw = 0.112 * S, ol = Math.max(1.2, S * 0.0045);
  // 목 + 턱 그림자
  c.fillStyle = Y.skin; c.fillRect(-0.03 * S, -T - 0.045 * S, 0.06 * S, 0.05 * S);
  const shirt = () => {
    c.beginPath(); c.moveTo(-0.042 * S, -T - 0.012 * S);
    c.quadraticCurveTo(-sw * 0.85, -T - 0.006 * S, -sw - 0.012 * S, -T + 0.034 * S);
    c.bezierCurveTo(-sw - 0.02 * S, -T * 0.62, -bw - 0.01 * S, -T * 0.32, -hw, -0.012 * S);
    c.lineTo(hw, -0.012 * S);
    c.bezierCurveTo(bw + 0.01 * S, -T * 0.32, sw + 0.02 * S, -T * 0.62, sw + 0.012 * S, -T + 0.034 * S);
    c.quadraticCurveTo(sw * 0.85, -T - 0.006 * S, 0.042 * S, -T - 0.012 * S);
    c.quadraticCurveTo(0, -T + 0.004 * S, -0.042 * S, -T - 0.012 * S); c.closePath();
  };
  const g = c.createRadialGradient(-0.03 * S, -T * 0.75, 0.01 * S, 0, -T * 0.5, 0.2 * S);
  g.addColorStop(0, mix(Y.shirt, '#ffffff', 0.35)); g.addColorStop(0.6, Y.shirt); g.addColorStop(1, shade(Y.shirt, 0.1));
  shirt(); c.fillStyle = g; c.fill(); c.strokeStyle = shade(Y.shirt, 0.28); c.lineWidth = ol; c.stroke();
  c.save(); shirt(); c.clip();
  c.fillStyle = Y.shirtDot; for (let i = 0; i < 10; i++) { ell(c, -sw + (i % 4) * sw * 0.66 + (Math.floor(i / 4) % 2) * sw * 0.33, -T * 0.9 + Math.floor(i / 4) * T * 0.17, S * 0.01, S * 0.01); c.fill(); }
  c.fillStyle = 'rgba(160,110,20,0.12)'; ell(c, 0, -T - 0.004 * S, 0.06 * S, 0.022 * S); c.fill();   // 턱 아래 그늘
  c.restore();
  // 멜빵바지 아랫부분 (배 ~ 밑위)
  const pg = c.createLinearGradient(-hw, 0, hw, 0);
  pg.addColorStop(0, shade(Y.pants, 0.08)); pg.addColorStop(0.35, mix(Y.pants, '#ffffff', 0.12)); pg.addColorStop(1, shade(Y.pants, 0.1));
  c.beginPath(); c.moveTo(-bw * 0.98, -T * 0.4);
  c.quadraticCurveTo(-bw * 1.08, -T * 0.12, -hw * 1.04, 0.035 * S);
  c.quadraticCurveTo(-0.04 * S, 0.075 * S, 0, 0.055 * S); c.quadraticCurveTo(0.04 * S, 0.075 * S, hw * 1.04, 0.035 * S);
  c.quadraticCurveTo(bw * 1.08, -T * 0.12, bw * 0.98, -T * 0.4);
  c.quadraticCurveTo(0, -T * 0.43, -bw * 0.98, -T * 0.4); c.closePath();
  c.fillStyle = pg; c.fill(); c.strokeStyle = shade(Y.pants, 0.3); c.lineWidth = ol; c.stroke();
  // 가슴받이 + 멜빵
  c.fillStyle = Y.pants;
  c.beginPath(); c.moveTo(-0.066 * S, -T * 0.4); c.lineTo(-0.06 * S, -T * 0.8); c.quadraticCurveTo(0, -T * 0.83, 0.06 * S, -T * 0.8); c.lineTo(0.066 * S, -T * 0.4); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = shade(Y.pants, 0.22); c.lineWidth = Math.max(1, S * 0.004); c.setLineDash([S * 0.01, S * 0.008]);
  c.beginPath(); c.moveTo(-0.05 * S, -T * 0.44); c.lineTo(-0.047 * S, -T * 0.76); c.quadraticCurveTo(0, -T * 0.785, 0.047 * S, -T * 0.76); c.lineTo(0.05 * S, -T * 0.44); c.stroke(); c.setLineDash([]);
  c.strokeStyle = Y.pants; c.lineWidth = S * 0.026; c.lineCap = 'round';
  [-1, 1].forEach(sd => { c.beginPath(); c.moveTo(sd * 0.05 * S, -T * 0.78); c.quadraticCurveTo(sd * 0.075 * S, -T * 0.92, sd * sw * 0.78, -T - 0.004 * S); c.stroke(); });
  c.fillStyle = '#ffd43b'; c.strokeStyle = '#e0a800'; c.lineWidth = Math.max(1, S * 0.003);
  [-1, 1].forEach(sd => { ell(c, sd * 0.048 * S, -T * 0.75, S * 0.012, S * 0.012); c.fill(); c.stroke(); });
  // 주머니와 꽃
  c.fillStyle = shade(Y.pants, 0.08); c.beginPath(); c.moveTo(-0.036 * S, -T * 0.64); c.lineTo(0.036 * S, -T * 0.64); c.lineTo(0.032 * S, -T * 0.49); c.quadraticCurveTo(0, -T * 0.46, -0.032 * S, -T * 0.49); c.closePath(); c.fill();
  const fx = 0.01 * S, fy = -T * 0.65;
  c.fillStyle = '#ff8fab'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + t * 0.2; ell(c, fx + Math.cos(a) * S * 0.011, fy + Math.sin(a) * S * 0.011, S * 0.008, S * 0.008); c.fill(); }
  c.fillStyle = '#ffd43b'; ell(c, fx, fy, S * 0.006, S * 0.006); c.fill();
  // 옷깃
  c.fillStyle = '#ffffff'; c.strokeStyle = shade(Y.shirt, 0.2); c.lineWidth = Math.max(1, S * 0.0035);
  [-1, 1].forEach(sd => { c.beginPath(); c.moveTo(0, -T - 0.002 * S); c.quadraticCurveTo(sd * 0.03 * S, -T - 0.016 * S, sd * 0.05 * S, -T - 0.006 * S); c.quadraticCurveTo(sd * 0.045 * S, -T + 0.016 * S, 0, -T - 0.002 * S); c.fill(); c.stroke(); });
}

// 유나마트 계산대에 서 있는 유나 (같은 몸·얼굴). l·r = 손 자리(키 S 기준, 어깨 높이가 y 0), 원점 = 발 사이 바닥
export function drawYunaClerk(c, S, t, { l = [-0.17, 0.2], r = [0.17, 0.2], wave = false, laugh = false } = {}) {
  const F = frame(S, 0, 0.004 * S * (1 + Math.sin(t * 2)), 0.014 * Math.sin(t * 1.3)), hx = P.hipW * S;
  drawLegFront(c, -hx, F.hipY, -F.kneeX, F.kneeY, -0.07 * S, S); drawLegFront(c, hx, F.hipY, F.kneeX, F.kneeY, 0.07 * S, S);
  c.save(); c.translate(0, F.hipY); c.rotate(F.a); drawBody(c, S, F.T, t); c.translate(0, F.headY - F.hipY); c.rotate(-F.a * 0.7);
  drawHead(c, Y, F.r, laugh ? 'laugh' : 'smile', t, 0.2, true, { bangs: true, brows: true, braid: true, band: true, soft: true }); c.restore();
  const at = (p) => [p[0] * S, F.shY + p[1] * S], w = wave ? Math.sin(t * 9) * 0.25 : 0;
  drawArm(c, F.sh, at(l), S, 'open', -1, F, 0); drawArm(c, F.shR, wave ? [0.24 * S + w * 0.1 * S, F.shY - 0.13 * S] : at(r), S, 'open', 1, F, w);
}

// ───────────── 배경: 유나네 거실 (TV 를 등지고 춤춰요) ─────────────
// 유나네 모험(AdventureGame.jsx) 의 거실과 같게: 크림색 벽 · 반쯤 묻힌 77인치 TV(베이지 벽 홈) · 흰 템바보드 TV장(서랍 4개)
// · 왼편 브론즈 원통 공기청정기 · 오른편 흰 스탠드 에어컨 · 나무 마루 · 분홍 러그
// m = 벽에서 1m 가 몇 px, yB = 벽과 바닥이 만나는 높이, cx = TV 가운데 (유나 뒤)
function roomLayout(W, H, cx, S) {
  const yB = H * 0.66;
  const m = Math.min(S / 0.9 * 0.55, (yB - 12) / 1.8);
  return { W, H, cx, yB, m, tv: { x: cx - 0.835 * m, y: yB - 1.71 * m, w: 1.67 * m, h: 0.96 * m } };
}
function drawRoom(c, R) {
  const { W, H, cx, yB, m } = R;
  // 벽
  const wg = c.createLinearGradient(0, 0, 0, yB); wg.addColorStop(0, '#f6efe3'); wg.addColorStop(1, '#fbf6ee');
  c.fillStyle = wg; c.fillRect(0, 0, W, yB);
  // 마루: 멀수록 촘촘한 가로 널 + 엇갈린 이음매
  const fg = c.createLinearGradient(0, yB, 0, H); fg.addColorStop(0, '#d9a56a'); fg.addColorStop(1, '#e6ba84');
  c.fillStyle = fg; c.fillRect(0, yB, W, H - yB);
  c.strokeStyle = 'rgba(120,70,30,0.22)'; c.lineWidth = 1;
  let y = yB, gap = (H - yB) * 0.07, row = 0;
  while (y < H) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    const len = gap * 9, off = (row % 2) * len * 0.5;
    for (let x = -off; x < W; x += len) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + gap); c.stroke(); }
    y += gap; gap *= 1.28; row++;
  }
  // 걸레받이
  c.fillStyle = '#ffffff'; c.fillRect(0, yB - 0.07 * m, W, 0.07 * m); c.fillStyle = 'rgba(0,0,0,0.06)'; c.fillRect(0, yB - 1, W, 2);
  // 분홍 러그 (유나가 서 있는 곳)
  const rug = (k, col) => { const t = yB + (H - yB) * (0.14 + k * 0.05), wT = (1.1 - k * 0.08) * m, wB = (1.75 - k * 0.12) * m;
    c.beginPath(); c.moveTo(cx - wT, t); c.lineTo(cx + wT, t); c.lineTo(cx + wB, H + 2); c.lineTo(cx - wB, H + 2); c.closePath(); c.fillStyle = col; c.fill(); };
  rug(0, '#ffd6e7'); rug(1, '#ffe9f2');
  // TV 벽 홈 + TV
  c.fillStyle = '#d6d0c4'; c.fillRect(cx - 0.9 * m, yB - 1.78 * m, 1.8 * m, 1.1 * m);
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(cx - 0.9 * m, yB - 1.78 * m, 1.8 * m, 0.03 * m);
  c.fillStyle = '#1f2937'; c.fillRect(cx - 0.855 * m, yB - 1.74 * m, 1.71 * m, 1.02 * m);
  // TV장: 흰 템바보드
  const sx = cx - 1.1 * m, sw = 2.2 * m, sy = yB - 0.44 * m, sh = 0.44 * m;
  c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(sx + 4, yB - 3, sw, 6);
  c.fillStyle = '#eceef0'; c.fillRect(sx, sy, sw, sh);
  c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, 0.016 * m);
  for (let x = sx + 0.03 * m; x < sx + sw; x += 0.036 * m) { c.beginPath(); c.moveTo(x, sy + 0.04 * m); c.lineTo(x, yB - 0.02 * m); c.stroke(); }
  c.strokeStyle = '#c9ccd1'; c.lineWidth = Math.max(1, 0.012 * m);
  [0.25, 0.5, 0.75].forEach(k => { c.beginPath(); c.moveTo(sx + sw * k, sy + 0.04 * m); c.lineTo(sx + sw * k, yB - 0.02 * m); c.stroke(); });
  c.fillStyle = '#f8f9fa'; c.fillRect(sx - 0.01 * m, sy - 0.02 * m, sw + 0.02 * m, 0.04 * m);
  c.strokeStyle = '#d1d5db'; c.lineWidth = 1; c.strokeRect(sx, sy, sw, sh);
  // 공기청정기 (브론즈 원통, TV장 왼편)
  const px = cx - 1.42 * m, pr = 0.165 * m, py = yB + 0.03 * m;
  const pg = c.createLinearGradient(px - pr, 0, px + pr, 0); pg.addColorStop(0, '#8a5f3a'); pg.addColorStop(0.4, '#c49a6c'); pg.addColorStop(1, '#7a5233');
  c.fillStyle = pg; c.fillRect(px - pr, py - 0.62 * m, pr * 2, 0.62 * m);
  c.fillStyle = '#d9c3a5'; c.fillRect(px - pr, py - 0.67 * m, pr * 2, 0.05 * m);
  c.fillStyle = pg; c.fillRect(px - pr, py - 1.03 * m, pr * 2, 0.36 * m);
  c.fillStyle = '#5c4632'; ell(c, px, py - 1.04 * m, pr * 0.9, 0.035 * m); c.fill();
  c.strokeStyle = 'rgba(90,55,30,0.45)'; c.lineWidth = 1;
  for (let i = 0; i < 6; i++) { const yy = py - (0.08 + i * 0.09) * m; c.beginPath(); c.moveTo(px - pr, yy); c.lineTo(px + pr, yy); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,0.1)'; ell(c, px, py, pr * 1.1, 0.03 * m); c.fill();
  // 스탠드 에어컨 (흰색, 대각선으로 서 있어 옆면이 보임)
  const ax = cx + 1.42 * m, aw = 0.3 * m, ad = 0.14 * m, ah = 1.82 * m, ay = yB + 0.04 * m;
  c.fillStyle = 'rgba(0,0,0,0.1)'; ell(c, ax, ay, aw * 0.9, 0.03 * m); c.fill();
  c.fillStyle = '#dfe3e8'; c.fillRect(ax + aw / 2, ay - ah, ad, ah);
  const ag = c.createLinearGradient(ax - aw / 2, 0, ax + aw / 2, 0); ag.addColorStop(0, '#ffffff'); ag.addColorStop(1, '#eef1f4');
  c.fillStyle = ag; c.fillRect(ax - aw / 2, ay - ah, aw, ah);
  c.strokeStyle = '#d1d5db'; c.lineWidth = 1; c.strokeRect(ax - aw / 2, ay - ah, aw + ad, ah);
  [1.5, 1.1].forEach(h => { ell(c, ax, ay - h * m, 0.12 * m, 0.12 * m); c.fillStyle = '#dee2e6'; c.fill(); ell(c, ax, ay - h * m, 0.08 * m, 0.08 * m); c.fillStyle = '#adb5bd'; c.fill(); });
  c.fillStyle = '#4dabf7'; c.fillRect(ax - 0.05 * m, ay - 0.82 * m, 0.1 * m, 0.04 * m);
}
// TV 화면: 노래가 나오면 파스텔 빛이 돌고 음표가 흘러가요, 멈추면 꺼진 화면
function drawTvScreen(c, R, t, on) {
  const { x, y, w, h } = R.tv;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  if (on) {
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, `hsl(${(t * 30) % 360},80%,82%)`); g.addColorStop(1, `hsl(${(t * 30 + 90) % 360},80%,80%)`);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = `${Math.round(h * 0.22)}px ${JUA}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = 0; i < 6; i++) { const k = ((t * 0.12 + i / 6) % 1); c.fillText(i % 2 ? '♪' : '♫', x + w * k, y + h * (0.5 + 0.28 * Math.sin(t * 1.5 + i * 2))); }
  } else {
    c.fillStyle = '#111827'; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); c.moveTo(x + w * 0.55, y); c.lineTo(x + w * 0.8, y); c.lineTo(x + w * 0.45, y + h); c.lineTo(x + w * 0.2, y + h); c.closePath(); c.fill();
  }
  c.restore();
}

// 영감님 소품 (머리 가운데가 원점, r = 머리 반지름)
function drawProps(c, which, r, nose) {
  if (which === 0) {   // 털보: 하얀 수염
    c.fillStyle = '#ffffff'; c.strokeStyle = '#cbd5e1'; c.lineWidth = Math.max(1.2, r * 0.03);
    [[-0.42, 0.78, 0.2], [0.42, 0.78, 0.2], [-0.26, 0.98, 0.24], [0.26, 0.98, 0.24], [0, 1.1, 0.28], [-0.12, 1.28, 0.18], [0.14, 1.3, 0.18]].forEach(([x, y, k]) => { ell(c, x * r, y * r, k * r, k * r); c.fill(); c.stroke(); });
    [[-1, 0.46], [1, 0.46]].forEach(([sd, y]) => { ell(c, sd * 0.17 * r, y * r, 0.19 * r, 0.07 * r, sd * -0.25); c.fill(); c.stroke(); });   // 콧수염
  } else if (which === 1) {   // 혹부리: 볼에 혹
    const x = 0.66 * r, y = 0.44 * r, k = 0.2 * r;
    const g = c.createRadialGradient(x - k * 0.3, y - k * 0.3, k * 0.1, x, y, k); g.addColorStop(0, '#ffd1d8'); g.addColorStop(1, '#f28b9c');
    ell(c, x, y, k, k * 0.95); c.fillStyle = g; c.fill(); c.strokeStyle = '#d9667a'; c.lineWidth = Math.max(1.2, r * 0.03); c.stroke();
    ell(c, x - k * 0.35, y - k * 0.35, k * 0.25, k * 0.18); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
  } else if (which === 2) {   // 코주부: 커다란 빨간 코
    const k = (0.09 + 0.16 * nose) * r, y = 0.4 * r;
    const g = c.createRadialGradient(-k * 0.3, y - k * 0.3, k * 0.1, 0, y, k); g.addColorStop(0, '#ffb4a2'); g.addColorStop(1, '#ef5b46');
    ell(c, 0, y, k, k * 0.9); c.fillStyle = g; c.fill(); c.strokeStyle = '#c2412d'; c.lineWidth = Math.max(1.2, r * 0.03); c.stroke();
    ell(c, -k * 0.35, y - k * 0.35, k * 0.25, k * 0.18); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
  } else if (which === 3) {   // 안경
    c.lineWidth = Math.max(2, r * 0.06); c.strokeStyle = '#3f3a52';
    [-1, 1].forEach(sd => { ell(c, sd * 0.36 * r, 0.2 * r, 0.25 * r, 0.23 * r); c.fillStyle = 'rgba(191,219,254,0.3)'; c.fill(); c.stroke(); });
    c.beginPath(); c.moveTo(-0.12 * r, 0.16 * r); c.quadraticCurveTo(0, 0.1 * r, 0.12 * r, 0.16 * r); c.stroke();
  }
}
function drawHeart(c, x, y, k) {
  c.beginPath(); c.moveTo(x, y + k * 0.9);
  c.bezierCurveTo(x - k * 1.4, y, x - k * 0.9, y - k * 1.1, x, y - k * 0.4);
  c.bezierCurveTo(x + k * 0.9, y - k * 1.1, x + k * 1.4, y, x, y + k * 0.9); c.closePath();
  const g = c.createLinearGradient(0, y - k, 0, y + k); g.addColorStop(0, '#ff8fb1'); g.addColorStop(1, '#f0386b');
  c.fillStyle = g; c.fill(); c.strokeStyle = '#d6336c'; c.lineWidth = Math.max(1.5, k * 0.08); c.stroke();
  ell(c, x - k * 0.45, y - k * 0.35, k * 0.22, k * 0.14, -0.5); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill();
}

// ───────────── 가사 위 그림 (줄마다) ─────────────
const NOTE_COL = { do: '#ff6b6b', re: '#ffa94d', mi: '#fcc419', fa: '#51cf66', sol: '#4dabf7' };
const NOTE_TXT = { do: '도', re: '레', mi: '미', fa: '파', sol: '솔' };
function LineIcon({ kind }) {
  if (NOTE_COL[kind]) {
    const col = NOTE_COL[kind];
    return (
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <circle cx="60" cy="62" r="50" fill={col} />
        <circle cx="60" cy="58" r="50" fill={col} stroke="#fff" strokeWidth="6" />
        <ellipse cx="42" cy="34" rx="16" ry="9" fill="#fff" opacity="0.45" transform="rotate(-25 42 34)" />
        <text x="60" y="76" textAnchor="middle" fontFamily={JUA} fontSize="50" fill="#fff">{NOTE_TXT[kind]}</text>
        <g transform="translate(88 14)" fill="#fff" stroke={col} strokeWidth="3"><ellipse cx="6" cy="22" rx="9" ry="7" /><path d="M14 22 L14 0 L26 6" fill="none" strokeWidth="4" stroke="#fff" /></g>
      </svg>
    );
  }
  if (kind === 'hands') {
    const hand = (x, flip) => (
      <g transform={`translate(${x} 70) scale(${flip ? -1 : 1} 1)`}>
        {[-18, -6, 6, 18].map((dx, i) => <rect key={i} x={dx - 6} y={-48 + Math.abs(dx) * 0.6} width="12" height="34" rx="6" fill="#ffe1c8" stroke="#e8a980" strokeWidth="2.5" />)}
        <rect x="18" y="-14" width="11" height="24" rx="5.5" fill="#ffe1c8" stroke="#e8a980" strokeWidth="2.5" transform="rotate(40 24 0)" />
        <ellipse cx="0" cy="0" rx="24" ry="22" fill="#ffe1c8" stroke="#e8a980" strokeWidth="2.5" />
        <circle cx="-8" cy="4" r="5" fill="#ffb3c1" opacity="0.7" />
      </g>
    );
    return (
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        {hand(36, false)}{hand(84, true)}
        <path d="M14 30 L6 22 M18 18 L14 8 M106 30 L114 22 M102 18 L106 8" stroke="#ffa94d" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'butterfly') {
    return (
      <svg viewBox="0 0 120 120" width="100%" height="100%">
        <g>
          <path d="M58 58 C30 18 4 30 12 54 C18 70 40 70 58 62Z" fill="#c4b5fd" stroke="#8b5cf6" strokeWidth="3" />
          <path d="M62 58 C90 18 116 30 108 54 C102 70 80 70 62 62Z" fill="#fbcfe8" stroke="#ec4899" strokeWidth="3" />
          <path d="M58 64 C38 70 26 92 40 100 C52 104 58 86 58 70Z" fill="#a5d8ff" stroke="#4dabf7" strokeWidth="3" />
          <path d="M62 64 C82 70 94 92 80 100 C68 104 62 86 62 70Z" fill="#ffd8a8" stroke="#ff922b" strokeWidth="3" />
          <circle cx="30" cy="48" r="6" fill="#fff" opacity="0.8" /><circle cx="90" cy="48" r="6" fill="#fff" opacity="0.8" />
          <rect x="55" y="40" width="10" height="56" rx="5" fill="#5f3dc4" />
          <path d="M58 42 C54 30 48 24 42 22 M62 42 C66 30 72 24 78 22" stroke="#5f3dc4" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="42" cy="22" r="4" fill="#5f3dc4" /><circle cx="78" cy="22" r="4" fill="#5f3dc4" />
        </g>
      </svg>
    );
  }
  // 영감님 얼굴 (털보 · 혹부리 · 코주부 · 안경)
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%">
      <circle cx="60" cy="62" r="44" fill="#ffe1c8" stroke="#e8a980" strokeWidth="3" />
      <ellipse cx="17" cy="64" rx="8" ry="11" fill="#ffe1c8" stroke="#e8a980" strokeWidth="3" /><ellipse cx="103" cy="64" rx="8" ry="11" fill="#ffe1c8" stroke="#e8a980" strokeWidth="3" />
      <path d="M20 50 C18 34 30 30 34 38 M100 50 C102 34 90 30 86 38" fill="#f1f3f5" stroke="#ced4da" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="46" cy="32" rx="13" ry="5" fill="#fff" opacity="0.6" />
      <path d="M36 50 Q44 44 52 50 M68 50 Q76 44 84 50" stroke="#adb5bd" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M38 62 Q45 56 52 62 M68 62 Q75 56 82 62" stroke="#3b2a20" strokeWidth="4" fill="none" strokeLinecap="round" />
      <ellipse cx="34" cy="76" rx="9" ry="6" fill="#ffa8b8" opacity="0.7" /><ellipse cx="86" cy="76" rx="9" ry="6" fill="#ffa8b8" opacity="0.7" />
      {kind === 'beard' && <g fill="#fff" stroke="#ced4da" strokeWidth="2.5">
        <circle cx="38" cy="92" r="14" /><circle cx="82" cy="92" r="14" /><circle cx="50" cy="104" r="14" /><circle cx="70" cy="104" r="14" /><circle cx="60" cy="96" r="15" />
        <path d="M44 80 Q52 74 60 80 Q68 74 76 80 Q68 86 60 82 Q52 86 44 80Z" />
      </g>}
      {kind !== 'beard' && <path d="M50 86 Q60 94 70 86" stroke="#c2255c" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {kind === 'bump' && <g><circle cx="88" cy="80" r="12" fill="#f8a5b5" stroke="#e0667c" strokeWidth="3" /><ellipse cx="84" cy="75" rx="4" ry="3" fill="#fff" opacity="0.8" /></g>}
      {kind === 'nose' ? <g><circle cx="60" cy="72" r="13" fill="#f76b55" stroke="#c2412d" strokeWidth="3" /><ellipse cx="55" cy="67" rx="4" ry="3" fill="#fff" opacity="0.8" /></g>
        : <ellipse cx="60" cy="72" rx="5" ry="4" fill="#f0b38f" />}
      {kind === 'glasses' && <g fill="rgba(191,219,254,0.35)" stroke="#3f3a52" strokeWidth="4"><circle cx="45" cy="61" r="13" /><circle cx="75" cy="61" r="13" /><path d="M58 60 Q60 57 62 60" fill="none" /></g>}
    </svg>
  );
}

export default function DanceGame({ audio, songs = [], onSongStart, stopVoice }) {
  const [view, setView] = useState('list');   // list | play
  const dance = { id: 'tongtong', title: '통통통통 영감님', match: '통통통통' };
  const song = songs.find(s => s.title.includes(dance.match));
  const [playing, setPlaying] = useState(false);
  const [cues, setCues] = useState(loadCues);
  const [lineIdx, setLineIdx] = useState(-1);
  const [cueIdx, setCueIdx] = useState(-1);   // -1 전주 · -2 다 부름
  const [wordIdx, setWordIdx] = useState(-1);
  const [ended, setEnded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncCount, setSyncCount] = useState(0);
  const audioRef = useRef(null), raf = useRef(0), cvRef = useRef(null), boxRef = useRef(null), bgRef = useRef(null), stageRef = useRef(null);
  const st = useRef(null), cuesRef = useRef(cues), syncRef = useRef([]), t0 = useRef(0);
  useEffect(() => { cuesRef.current = cues; }, [cues]);

  const stopAudio = () => { if (audioRef.current) { audioRef.current.onended = null; audioRef.current.pause(); audioRef.current = null; } setPlaying(false); };
  useEffect(() => () => stopAudio(), []);

  // 그리기: 화면을 보는 동안 계속 (노래가 멈춰 있으면 살랑살랑 쉬기)
  useEffect(() => {
    if (view !== 'play') return undefined;
    const cv = cvRef.current, box = boxRef.current, bg = bgRef.current, stage = stageRef.current; if (!cv || !box || !bg || !stage) return undefined;
    const c = cv.getContext('2d'), bc = bg.getContext('2d');
    let W = 0, H = 0, dpr = 1, last = performance.now(), room = null;
    const fit = () => {
      const rc = box.getBoundingClientRect(), sr = stage.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = rc.width; H = rc.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      bg.width = Math.round(sr.width * dpr); bg.height = Math.round(sr.height * dpr); bg.style.width = sr.width + 'px'; bg.style.height = sr.height + 'px';
      room = roomLayout(sr.width, sr.height, rc.left - sr.left + W / 2, Math.min(H * 0.9, W * 1.05));   // TV 는 유나 바로 뒤
      bc.setTransform(dpr, 0, 0, dpr, 0, 0); drawRoom(bc, room);
    };
    fit(); const ro = new ResizeObserver(fit); ro.observe(box); ro.observe(stage);
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const au = audioRef.current, cs = cuesRef.current, tm = au ? au.currentTime : 0, wall = (now - t0.current) / 1000;
      let i = -1; if (au) for (let k = 0; k < cs.length; k++) if (tm >= cs[k]) i = k;
      let line = -1, u = 0;
      if (i >= 0) { const end = i + 1 < cs.length ? cs[i + 1] : cs[i] + LINE_SEC; if (tm < end + 0.6) { line = PASS[i]; u = Math.min(7.99, (tm - cs[i]) / (end - cs[i]) * 8); } else i = -2; }
      const S = Math.min(H * 0.9, W * 1.05), F0 = frame(S, 0, 0);
      const bf = u - Math.floor(u);
      const bounce = line < 0 ? (au && !au.paused ? 0.012 * S * Math.abs(Math.sin(tm * Math.PI / 0.4615)) : 0.006 * S * (0.5 + 0.5 * Math.sin(wall * 2))) : 0.02 * S * Math.max(0, 1 - bf * 2.6);
      const pose = choreo(line, u, F0);
      // 부드럽게 따라가기
      const s = st.current || (st.current = { l: [...pose.l], r: [...pose.r], cr: 0, b: 0 });
      const k = 1 - Math.exp(-dt * 18);
      s.cr += ((pose.crouch || 0) - s.cr) * k; s.b += (bounce - s.b) * Math.min(1, k * 1.5);
      // 살랑살랑: 노래하는 동안 4박에 한 번 왼쪽·오른쪽으로, 쉴 때는 천천히
      const sway = line >= 0 ? 0.045 * Math.sin(u * Math.PI / 2) : au && !au.paused ? 0.03 * Math.sin(tm * Math.PI / 0.923) : 0.018 * Math.sin(wall * 1.3);
      s.a = (s.a || 0) + (sway - (s.a || 0)) * k;
      const F = frame(S, s.cr, s.b, s.a);
      const target = choreo(line, u, F);
      target.l = F.rotHand(target.l); target.r = F.rotHand(target.r);
      s.l = [s.l[0] + (target.l[0] - s.l[0]) * k, s.l[1] + (target.l[1] - s.l[1]) * k];
      s.r = [s.r[0] + (target.r[0] - s.r[0]) * k, s.r[1] + (target.r[1] - s.r[1]) * k];

      if (room) drawTvScreen(bc, room, wall, !!(au && !au.paused));
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      c.save(); c.translate(W / 2, H * 0.96);
      ell(c, 0, 0, S * 0.2, S * 0.03); c.fillStyle = 'rgba(120,60,80,0.15)'; c.fill();
      const hipX = P.hipW * S;
      drawLegFront(c, -hipX, F.hipY, -F.kneeX, F.kneeY, -0.07 * S, S);
      drawLegFront(c, hipX, F.hipY, F.kneeX, F.kneeY, 0.07 * S, S);
      const singing = line >= 0 && Math.floor(u * 2) % 2 === 0;
      c.save(); c.translate(0, F.hipY); c.rotate(F.a); drawBody(c, S, F.T, wall);
      if (target.props === 4) drawHeart(c, 0, F.shY - F.hipY + 0.04 * S, 0.06 * S * (1 + 0.08 * Math.sin(wall * 8)));
      c.translate(0, F.headY - F.hipY); c.rotate(-F.a * 0.7 + Math.sin(u * Math.PI) * 0.04 * (line >= 0 ? 1 : 0));   // 머리는 몸과 반대로 살짝 갸웃
      drawHead(c, Y, F.r, line >= 0 && singing && Math.floor(wall / 1.85) % 3 === 2 ? 'laugh' : 'smile', wall, 0.2, true, { bangs: true, brows: true, braid: true, band: true, soft: true });
      if (target.props >= 0 && target.props <= 3) drawProps(c, target.props, F.r, target.nose || 0);
      c.restore();
      drawArm(c, F.sh, s.l, S, target.ls, -1, F, target.wig || 0);
      drawArm(c, F.shR, s.r, S, target.rs, 1, F, -(target.wig || 0));
      c.restore();

      setLineIdx(p => (p === line ? p : line)); setCueIdx(p => (p === i ? p : i));
      if (line >= 0) { const n = LYRICS[line].text.split(' ').length; const w = Math.min(n - 1, Math.floor(u / 8 * n)); setWordIdx(p => (p === w ? p : w)); }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf.current); ro.disconnect(); };
  }, [view]);

  const begin = () => {
    if (!song) return;
    stopAudio(); stopVoice?.(); onSongStart?.();
    const au = audio.track(new Audio(song.url)); audioRef.current = au; setEnded(false);
    if (import.meta.env.DEV) window.__danceAudio = au;   // 개발 화면 확인용
    au.onended = () => { audioRef.current = null; setPlaying(false); setEnded(true); setSyncing(false); };
    au.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };
  const toggle = () => {
    const au = audioRef.current;
    if (!au || ended) { begin(); return; }
    if (au.paused) { au.play(); setPlaying(true); } else { au.pause(); setPlaying(false); }
  };
  // 싱크 맞추기: 노래를 처음부터 틀고, 새 줄이 시작될 때마다 '다음 줄' 을 눌러 시각을 기록
  const startSync = () => { syncRef.current = []; setSyncCount(0); setSyncing(true); begin(); };
  const tapSync = () => {
    const au = audioRef.current; if (!au) return;
    syncRef.current.push(+au.currentTime.toFixed(2)); setSyncCount(syncRef.current.length);
    if (syncRef.current.length >= PASS.length) { localStorage.setItem(SYNC_KEY, JSON.stringify(syncRef.current)); setCues(syncRef.current.slice()); setSyncing(false); }
  };
  const resetSync = () => { localStorage.removeItem(SYNC_KEY); setCues(DEFAULT_CUES); };
  const goList = () => { stopAudio(); setView('list'); setLineIdx(-1); setEnded(false); setSyncing(false); };

  if (view === 'list') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: 16, background: '#e6edf5', borderRadius: 28 }}>
        <div style={{ fontFamily: JUA, fontSize: '1.8rem', color: '#1e2b4a' }}>어떤 율동을 할까요?</div>
        <button onClick={() => { setView('play'); setEnded(false); }} disabled={!song} style={{ border: 'none', borderRadius: 32, padding: '18px 34px 18px 18px', background: '#fff', boxShadow: '0 14px 28px -14px rgba(159,18,57,0.5)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, fontFamily: JUA, fontSize: '2rem', color: '#7a1c3a', touchAction: 'manipulation' }}>
          <span style={{ width: 96, height: 96, display: 'block' }}><LineIcon kind="beard" /></span>{dance.title}
        </button>
        {!song && <div style={{ color: '#9f1239' }}>노래 파일을 찾지 못했어요</div>}
      </div>
    );
  }

  const cur = lineIdx >= 0 ? LYRICS[lineIdx] : null, nextLine = cueIdx >= 0 && cueIdx + 1 < PASS.length ? LYRICS[PASS[cueIdx + 1]] : null;
  const words = cur ? cur.text.split(' ') : [];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, gap: 8, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <button onClick={goList} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 16px', background: '#ffe4e6', color: '#9f1239', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', touchAction: 'manipulation' }}>← 율동 목록</button>
        <div style={{ fontFamily: JUA, fontSize: '1.4rem', color: '#7a1c3a', flex: 1, textAlign: 'center' }}>{dance.title}</div>
        <button onClick={syncing ? () => { stopAudio(); setSyncing(false); } : startSync} title="가사 시작 시각 맞추기" style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 14px', background: syncing ? '#fecaca' : '#f1f5f9', color: '#64748b', fontSize: '0.85rem', cursor: 'pointer', touchAction: 'manipulation' }}>⚙ 싱크 맞추기</button>
      </div>
      <div ref={stageRef} style={{ flex: 1, minHeight: 0, display: 'flex', background: '#fbf6ee', borderRadius: 28, overflow: 'hidden', position: 'relative' }}>
        <canvas ref={bgRef} style={{ position: 'absolute', left: 0, top: 0 }} />
        <div ref={boxRef} style={{ width: '44%', flexShrink: 0, position: 'relative' }}><canvas ref={cvRef} style={{ position: 'absolute', inset: 0 }} /></div>
        {/* 가사 */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '0 14px', textAlign: 'center', position: 'relative' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '18px 22px', borderRadius: 28, background: 'rgba(255,255,255,0.82)', boxShadow: '0 6px 24px rgba(120,80,40,0.12)', maxWidth: '100%' }}>   {/* 거실 배경 위에서도 잘 읽히게 */}
          {cur ? <>
            <div key={cueIdx} style={{ width: 'min(20vh, 15vw)', height: 'min(20vh, 15vw)', animation: 'dnPop .45s ease-out' }}><LineIcon kind={cur.icon} /></div>
            <div style={{ fontFamily: JUA, fontSize: 'clamp(1.8rem, 5vw, 3.3rem)', lineHeight: 1.35, wordBreak: 'keep-all' }}>
              {words.map((w, k) => <span key={k} style={{ color: k <= wordIdx ? '#e11d48' : '#9a8f94', transition: 'color .15s', margin: '0 0.22em', display: 'inline-block', transform: k === wordIdx ? 'scale(1.1)' : 'none' }}>{w}</span>)}
            </div>
            <div style={{ fontFamily: JUA, fontSize: 'clamp(1rem, 2.5vw, 1.45rem)', color: '#b9aeb2', minHeight: '1.5em' }}>{nextLine?.text}</div>
          </> : <div style={{ fontFamily: JUA, fontSize: 'clamp(1.6rem, 4.4vw, 2.8rem)', color: '#c2185b' }}>{ended ? '참 잘했어요!' : playing ? (cueIdx === -2 ? '신나게 춤춰요!' : '♪ 곧 시작해요 ♪') : '▶ 눌러서 시작해요!'}</div>}
          </div>
        </div>
        {syncing && <button onClick={tapSync} style={{ position: 'absolute', right: 16, bottom: 16, left: '48%', height: 96, border: 'none', borderRadius: 28, background: '#2563eb', color: '#fff', fontFamily: JUA, fontSize: '1.6rem', cursor: 'pointer', touchAction: 'manipulation' }}>다음 줄 시작! ({syncCount + 1}/{PASS.length})<br /><span style={{ fontSize: '1rem' }}>{LYRICS[PASS[Math.min(syncCount, PASS.length - 1)]].text}</span></button>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <button onClick={toggle} style={{ border: 'none', borderRadius: 32, height: 64, padding: '0 40px', background: '#e11d48', color: '#fff', fontFamily: JUA, fontSize: '1.6rem', cursor: 'pointer', boxShadow: '0 10px 20px -10px #e11d48', touchAction: 'manipulation' }}>{playing ? '⏸ 잠깐' : ended ? '🔁 또 해요' : '▶ 시작'}</button>
        {cues !== DEFAULT_CUES && <button onClick={resetSync} style={{ border: 'none', borderRadius: 20, height: 36, padding: '0 12px', background: '#f1f5f9', color: '#64748b', fontSize: '0.8rem', cursor: 'pointer' }}>싱크 처음대로</button>}
      </div>
      <style>{'@keyframes dnPop { 0% { transform: scale(0.5) rotate(-10deg); opacity: 0 } 70% { transform: scale(1.1) rotate(3deg); opacity: 1 } 100% { transform: scale(1) } }'}</style>
    </div>
  );
}
