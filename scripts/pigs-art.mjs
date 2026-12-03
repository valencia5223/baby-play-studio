// 📖 그림 동화책 「아기 돼지 삼 형제」 그림 만들기 (브레멘 음악대와 같은 수채화 + 잉크 선 그림체의 SVG)
// 실행: node scripts/pigs-art.mjs  → public/picturebook/pigs/p00.svg ~ p11.svg
// 아이용으로 순하게: 늑대는 엉덩이가 뜨거워 멀리 도망가고, 아무도 잡아먹히지 않는다.
// 좌표: 한 장 1200×800. 인물은 발바닥 가운데가 원점, 오른쪽을 본다(flip 이면 왼쪽).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'picturebook', 'pigs');

const INK = '#4a3527';
// 색마다 위는 밝고 아래는 어두운 물감 그라데이션 (덩어리감)
const GRADS = new Set();
const mix = (hex, t) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return '#' + c.map(v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)).toString(16).padStart(2, '0')).join(''); };
const G = (c) => { if (!/^#[0-9a-f]{6}$/i.test(c)) return c; GRADS.add(c); return `url(#g${c.slice(1)})`; };
const gradDefs = () => [...GRADS].map(c => `<linearGradient id="g${c.slice(1)}" x1="0.3" y1="0" x2="0.5" y2="1"><stop offset="0" stop-color="${mix(c, 0.16)}"/><stop offset="0.55" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, -0.18)}"/></linearGradient>`).join('');
// 물감 칠 + 살짝 어긋난 잉크 선 (손으로 그린 느낌)
const sh = (d, fill, o = {}) =>
  `<path d="${d}" fill="${o.flat ? fill : G(fill)}" filter="url(#${o.f || 'wc'})"${o.op != null ? ` fill-opacity="${o.op}"` : ''}/>` +
  (o.line === false ? '' : `<path d="${d}" fill="none" stroke="${o.ink || INK}" stroke-width="${o.w || 2.2}" stroke-linejoin="round" stroke-linecap="round" filter="url(#ink)" opacity="${o.lo ?? 0.8}" vector-effect="non-scaling-stroke"/>`);
const line = (d, o = {}) => `<path d="${d}" fill="none" stroke="${o.c || INK}" stroke-width="${o.w || 2.2}" stroke-linecap="round" stroke-linejoin="round" filter="url(#ink)" opacity="${o.op ?? 0.85}" vector-effect="non-scaling-stroke"/>`;
const wash = (d, fill, op = 0.3, f = 'soft') => `<path d="${d}" fill="${fill}" fill-opacity="${op}" filter="url(#${f})"/>`;
const ell = (cx, cy, rx, ry) => `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0Z`;
const at = (x, y, s, flip, inner) => `<g transform="translate(${x},${y}) scale(${flip ? -s : s},${s})">${inner}</g>`;

// 눈: normal 동그란 눈 · happy 웃는 눈 · sad 처진 눈 · sleep 감은 눈 · wow 놀란 눈
function eye(x, y, r, mood) {
  if (mood === 'happy' || mood === 'sing') return line(`M${x - r * 1.3},${y + r * 0.3} Q${x},${y - r * 1.4} ${x + r * 1.3},${y + r * 0.3}`, { w: 2.6 });
  if (mood === 'sleep') return line(`M${x - r * 1.3},${y - r * 0.2} Q${x},${y + r * 1.2} ${x + r * 1.3},${y - r * 0.2}`, { w: 2.6 });
  const big = mood === 'wow' ? 1.35 : 1;
  let s = `<circle cx="${x}" cy="${y}" r="${r * big}" fill="#2b211b"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.33}" fill="#fff"/>`;
  if (mood === 'sad') s += `<path d="M${x},${y + r * 1.6} q${-r * 0.9},${r * 1.4} 0,${r * 2.1} q${r * 0.9},${-r * 0.7} 0,${-r * 2.1}Z" fill="#8ec5e8" stroke="#5b8fb3" stroke-width="1" opacity="0.9"/>`;   // 눈물 한 방울
  return s;
}

// ── 배경 ──
const SKY = {
  day: ['#bfdde8', '#e9f1e6', '#f8f0dc'],
  dusk: ['#e9a77f', '#f3c99e', '#f8e3c0'],
  night: ['#22325a', '#384c7a', '#5b6c93']
};
function sky(time) {
  const [a, b, c] = SKY[time];
  let s = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="0.6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="1200" height="800" fill="url(#sky)" filter="url(#soft)"/>`;
  if (time === 'day') s += [[220, 130, 70], [880, 90, 56], [1060, 170, 44]].map(([x, y, r]) => wash(`M${x - r * 1.6},${y} C${x - r * 1.6},${y - r} ${x - r * 0.4},${y - r * 1.3} ${x},${y - r * 0.6} C${x + r * 0.5},${y - r * 1.4} ${x + r * 1.7},${y - r * 0.8} ${x + r * 1.6},${y} C${x + r},${y + r * 0.4} ${x - r},${y + r * 0.4} ${x - r * 1.6},${y}Z`, '#ffffff', 0.75)).join('');
  if (time === 'night') {
    s += wash(ell(980, 130, 95, 95), '#fff6cf', 0.18) + sh(ell(980, 130, 46, 46), '#fbf1c7', { lo: 0.4 });
    let k = 7; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 46; i++) { const x = rnd() * 1200, y = rnd() * 380, r = 1.2 + rnd() * 2.2; s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff8dc" opacity="${(0.5 + rnd() * 0.5).toFixed(2)}"/>`; }
  }
  if (time === 'dusk') s += wash(ell(250, 420, 120, 120), '#ffe2a8', 0.5) + sh(ell(250, 430, 55, 55), '#f6b26b', { line: false, op: 0.9 });
  return s;
}
function hills(time, y0 = 470) {
  const n = time === 'night';
  const c = n ? ['#3d5266', '#33475a', '#2a3b4c'] : time === 'dusk' ? ['#a8b27a', '#8fa266', '#7a9058'] : ['#b6cf8e', '#9cbf74', '#86ad5f'];
  return sh(`M0,${y0} C160,${y0 - 70} 320,${y0 - 60} 470,${y0 - 10} C620,${y0 + 30} 760,${y0 - 80} 930,${y0 - 70} C1060,${y0 - 60} 1140,${y0 - 30} 1200,${y0 - 40} L1200,800 L0,800Z`, c[0], { lo: 0.35 })
    + sh(`M0,${y0 + 70} C200,${y0 + 20} 380,${y0 + 40} 560,${y0 + 70} C760,${y0 + 100} 980,${y0 + 30} 1200,${y0 + 50} L1200,800 L0,800Z`, c[1], { lo: 0.35 })
    + sh(`M0,${y0 + 170} C300,${y0 + 130} 700,${y0 + 150} 1200,${y0 + 140} L1200,800 L0,800Z`, c[2], { lo: 0.3 });
}
function road(time) {
  const c = time === 'night' ? '#6f6a64' : '#e4cfa4';
  return sh('M420,800 C470,700 560,640 640,600 C720,560 800,540 900,520 C960,510 1040,505 1200,500 L1200,540 C1060,548 980,556 920,570 C820,594 740,630 690,680 C640,730 620,770 610,800Z', c, { lo: 0.4 })
    + wash('M520,780 C560,700 620,660 700,620', '#ffffff', 0.15);
}
function tree(x, y, s, col = '#6f9a4c', night) {
  const leaf = night ? '#2c4a43' : col, trunk = night ? '#3b302a' : '#80603f';
  return at(x, y, s, false, sh('M-12,0 C-10,-50 -14,-90 -8,-120 L8,-120 C12,-90 10,-50 14,0Z', trunk)
    + sh('M-80,-150 C-100,-200 -60,-250 -20,-250 C0,-290 60,-290 74,-246 C110,-236 120,-190 96,-160 C110,-120 60,-96 20,-110 C-10,-90 -70,-100 -80,-150Z', leaf, { lo: 0.5 })
    + wash('M-50,-200 C-30,-240 10,-250 40,-230 C10,-226 -20,-212 -50,-200Z', '#ffffff', night ? 0.06 : 0.22));
}
function grass(y, n = 30, col = '#5f8a42', seed = 3) {
  let k = seed; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  let s = '';
  for (let i = 0; i < n; i++) { const x = rnd() * 1200, yy = y + rnd() * (800 - y), h = 10 + rnd() * 14; s += line(`M${x.toFixed(0)},${yy.toFixed(0)} q-3,${(-h / 2).toFixed(0)} -6,${(-h).toFixed(0)} M${x.toFixed(0)},${yy.toFixed(0)} q3,${(-h / 2).toFixed(0)} 7,${(-h * 0.9).toFixed(0)}`, { c: col, w: 1.8, op: 0.6 }); }
  return s;
}
function flowers(y, n = 16, seed = 5) {
  let k = seed; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
  let s = ''; const cols = ['#f3d36b', '#f2a0b4', '#ffffff', '#c9a0e8'];
  for (let i = 0; i < n; i++) { const x = rnd() * 1200, yy = y + rnd() * (800 - y); s += `<circle cx="${x.toFixed(0)}" cy="${yy.toFixed(0)}" r="${(4 + rnd() * 3).toFixed(1)}" fill="${cols[i % 4]}" filter="url(#wc)" opacity="0.9"/>`; }
  return s;
}

const scene = (inner) => { GRADS.clear(); const body = inner(); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
<defs>
<filter id="wc" x="-8%" y="-8%" width="116%" height="116%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="3" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="9" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 0.32 0 0 0 0 0.22 0 0 0 0 0.14 0.9 0 0 0 -0.38" result="ga"/>
  <feComposite in="ga" in2="d" operator="in" result="speck"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="21" result="b"/>
  <feColorMatrix in="b" type="matrix" values="0 0 0 0 1 0 0 0 0 0.98 0 0 0 0 0.92 0.5 0 0 0 -0.22" result="ba"/>
  <feComposite in="ba" in2="d" operator="in" result="bloom"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="bloom"/><feMergeNode in="speck"/></feMerge>
</filter>
<filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="18" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="3"/>
</filter>
<filter id="ink" x="-8%" y="-8%" width="116%" height="116%">
  <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="11" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="paper" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="2" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45 0 0 0 0 0.36 0 0 0 0 0.25 0 0 0 0.22 0"/>
</filter>
${gradDefs()}
<radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.65" stop-color="#5a4128" stop-opacity="0"/><stop offset="1" stop-color="#5a4128" stop-opacity="0.28"/></radialGradient>
</defs>
<rect width="1200" height="800" fill="#f7efdf"/>
${body}
<rect width="1200" height="800" filter="url(#paper)" style="mix-blend-mode:multiply"/>
<rect width="1200" height="800" fill="url(#vig)"/>
</svg>`; };

// ── 아기 돼지 ── (키 약 210, 멜빵바지 색으로 형제 구분)
//  shirt: 멜빵바지 색 · hat: 모자 색(없으면 없음) · arms: 'down' | 'up'(만세) | 'carry'(앞으로 듦) · run: 달리기
function pig({ mood = 'normal', mouth, shirt = '#e9b949', hat, arms = 'down', run, big } = {}) {
  const P = '#f3b5b9', PL = '#f9d3d4', PD = '#d9868d', H = '#a8636b';
  const k = big ? 1.25 : 1;
  const leg = (x, kick) => sh(`M${x - 13},-48 C${x - 14 + kick},-30 ${x - 12 + kick},-14 ${x - 12 + kick},-8 L${x + 12 + kick},-8 C${x + 12 + kick},-14 ${x + 14},-30 ${x + 13},-48Z`, P) + sh(`M${x - 13 + kick},-10 L${x + 13 + kick},-10 L${x + 14 + kick},0 L${x - 14 + kick},0Z`, H);
  const arm = (side) => {
    const sx = side < 0 ? -40 : 38, y0 = -112;
    if (arms === 'up') return sh(`M${sx - 9},${y0} C${sx - 14 + side * 14},${y0 - 40} ${sx - 6 + side * 22},${y0 - 66} ${sx + side * 22},${y0 - 74} L${sx + side * 34},${y0 - 64} C${sx + side * 26},${y0 - 44} ${sx + 12},${y0 - 22} ${sx + 9},${y0}Z`, P);
    if (arms === 'carry') return sh(`M${sx - 9},${y0} C${sx + 10},${y0 + 10} ${sx + 40},${y0 + 4} ${sx + 62},${y0 - 6} L${sx + 64},${y0 + 12} C${sx + 40},${y0 + 24} ${sx + 6},${y0 + 30} ${sx - 9},${y0 + 18}Z`, P);
    return sh(`M${sx - 9},${y0} C${sx - 12 + side * 6},${y0 + 24} ${sx - 8 + side * 10},${y0 + 46} ${sx + side * 10},${y0 + 56} L${sx + 12 + side * 8},${y0 + 52} C${sx + 8 + side * 4},${y0 + 40} ${sx + 10},${y0 + 20} ${sx + 9},${y0}Z`, P);
  };
  return `<g transform="scale(${k})">` + [
    line('M-50,-84 c-18,-4 -22,-22 -8,-24 c12,-2 10,14 -2,12', { c: PD, w: 3 }),   // 꼬불 꼬리
    leg(-20, run ? -14 : 0), leg(20, run ? 14 : 0),
    arm(-1),
    sh('M-50,-96 C-56,-140 -30,-160 0,-160 C30,-160 56,-140 50,-96 C48,-62 26,-46 0,-46 C-26,-46 -48,-62 -50,-96Z', P),   // 몸
    sh('M-46,-92 C-40,-60 -20,-48 0,-48 C20,-48 40,-60 46,-92 L46,-102 L-46,-102Z', shirt),                                  // 멜빵바지
    sh('M-30,-102 L-22,-140 L-12,-140 L-20,-102Z M30,-102 L22,-140 L12,-140 L20,-102Z', shirt, { w: 1.6 }),
    `<circle cx="-16" cy="-102" r="4" fill="#fff6d8"/><circle cx="16" cy="-102" r="4" fill="#fff6d8"/>`,
    arm(1),
    sh('M-44,-196 C-54,-240 -6,-262 22,-256 C60,-250 74,-220 66,-190 C60,-160 30,-150 6,-152 C-24,-154 -40,-170 -44,-196Z', P),   // 머리
    sh('M-30,-246 L-40,-286 L-6,-258Z', P), wash('M-28,-252 L-34,-276 L-14,-258Z', PD, 0.6),                                    // 귀
    sh('M22,-254 L30,-292 L48,-250Z', P), wash('M28,-254 L32,-280 L42,-252Z', PD, 0.6),
    hat ? sh('M-40,-246 C-36,-282 40,-288 54,-250 C30,-258 -10,-258 -40,-246Z', hat) + sh('M-52,-246 C-20,-256 40,-258 70,-246 C40,-240 -20,-238 -52,-246Z', hat) : '',
    sh(ell(60, -196, 20, 17), PL),                                                                                               // 코
    `<ellipse cx="54" cy="-196" rx="3.5" ry="5" fill="${H}"/><ellipse cx="66" cy="-196" rx="3.5" ry="5" fill="${H}"/>`,
    eye(28, -216, 6, mood),
    wash(ell(10, -186, 12, 7), '#f08f9a', 0.6),
    mouth === 'open' ? sh('M30,-172 C36,-158 54,-158 58,-170 C50,-166 38,-166 30,-172Z', '#a33b45') : line(mood === 'sad' || mood === 'wow' ? 'M30,-168 Q42,-174 54,-168' : 'M28,-172 Q42,-160 56,-172', { w: 2.2 })
  ].join('') + '</g>';
}
// ── 엄마 돼지 ── (앞치마)
const momPig = (o = {}) => pig({ ...o, shirt: '#ffffff', big: true }) + at(0, 0, 1.25, false, sh('M-26,-48 L-30,-96 L30,-96 L26,-48Z', '#f6c6d6', { w: 1.6 }) + `<circle cx="0" cy="-74" r="5" fill="#e86f9a"/>`);

// ── 늑대 ── (키 약 340, 동글동글 우스운 모습. puff: 볼을 부풀려 후~ 부는 중)
function wolf({ mood = 'normal', puff, arms = 'down', run, hot } = {}) {
  const C = '#8f969e', L = '#e2e4e6', D = '#5d636a', N = '#2b2d30';
  const leg = (x, kick) => sh(`M${x - 18},-110 C${x - 20 + kick},-70 ${x - 16 + kick},-30 ${x - 16 + kick},-12 L${x + 16 + kick},-12 C${x + 16 + kick},-30 ${x + 20},-70 ${x + 18},-110Z`, '#6b4f3a') + sh(`M${x - 20 + kick},-14 C${x - 22 + kick},-2 ${x + 30 + kick},-2 ${x + 32 + kick},-10 L${x + 18 + kick},-18Z`, D);
  const arm = (side) => arms === 'up'
    ? sh(`M${side * 50},-210 C${side * 70},-250 ${side * 76},-280 ${side * 70},-300 L${side * 88},-302 C${side * 96},-270 ${side * 84},-240 ${side * 64},-196Z`, C)
    : arms === 'knock' && side > 0 ? sh('M50,-206 C80,-214 106,-226 124,-246 L136,-232 C118,-208 88,-192 56,-186Z', C) + sh(ell(132, -244, 14, 14), C)
    : sh(`M${side * 50},-210 C${side * 64},-170 ${side * 66},-140 ${side * 60},-112 L${side * 76},-108 C${side * 84},-140 ${side * 80},-176 ${side * 66},-212Z`, C);
  return [
    sh('M-56,-120 C-100,-120 -130,-150 -126,-190 C-110,-170 -90,-160 -60,-160Z', C), wash('M-120,-180 C-110,-166 -96,-158 -76,-156', L, 0.7),   // 꼬리
    leg(-26, run ? -22 : 0), leg(26, run ? 22 : 0),
    arm(-1),
    sh('M-60,-170 C-66,-230 -40,-260 0,-260 C40,-260 66,-230 60,-170 C58,-120 36,-100 0,-100 C-36,-100 -58,-120 -60,-170Z', C),   // 몸
    wash('M-30,-220 C-30,-150 -10,-112 0,-110 C10,-112 30,-150 30,-220 C20,-236 -20,-236 -30,-220Z', L, 0.8, 'wc'),
    sh('M-60,-128 C-40,-100 40,-100 60,-128 L60,-112 C40,-90 -40,-90 -60,-112Z', '#6b4f3a'),                                     // 바지 허리
    arm(1),
    // 머리: 동그란 얼굴 + 앞으로 나온 주둥이
    sh('M-46,-300 C-56,-350 -10,-380 30,-372 C60,-366 76,-344 80,-320 L128,-308 C146,-304 148,-282 132,-276 L80,-266 C60,-250 20,-246 -6,-254 C-34,-262 -44,-280 -46,-300Z', C),
    wash('M84,-300 L128,-292 C138,-290 138,-282 130,-280 L84,-274Z', L, 0.8, 'wc'),
    sh(ell(136, -296, 11, 9), N),
    sh('M-30,-344 L-40,-404 L2,-364Z', C), wash('M-28,-352 L-34,-390 L-10,-364Z', '#d9a4a8', 0.6),   // 귀
    sh('M14,-370 L30,-424 L48,-364Z', C), wash('M20,-370 L30,-406 L40,-366Z', '#d9a4a8', 0.6),
    eye(44, -326, 7, mood), line('M30,-346 L58,-340', { w: 3 }),
    puff ? sh(ell(66, -282, 26, 24), C) + sh(ell(124, -274, 9, 9), '#3a2a2a') : sh(mood === 'wow' || hot ? 'M90,-270 C100,-250 128,-252 134,-272Z' : 'M88,-272 C100,-262 122,-262 132,-274Z', '#9b3b3b'),
    puff ? '' : `<path d="M98,-271 l4,8 l4,-8 M114,-272 l4,8 l4,-8" fill="#fff" stroke="none"/>`,
    hot ? [0, 1, 2].map(i => line(`M${-70 + i * 18},-150 q-10,-20 0,-36 q10,-16 0,-32`, { c: '#e8590c', w: 3.4 })).join('') : ''
  ].join('');
}
// 후~ 바람 (x,y 에서 dir 쪽으로)
const wind = (x, y, s = 1, dir = 1) => at(x, y, s, dir < 0, [0, 1, 2].map(i => line(`M0,${-30 + i * 30} C60,${-50 + i * 30} 120,${-10 + i * 30} 180,${-30 + i * 30} c30,-10 30,-40 6,-40`, { c: '#7fa6c4', w: 4, op: 0.75 })).join('') + wash('M0,-60 C80,-90 200,-60 240,0 C200,60 80,90 0,60Z', '#cfe3f0', 0.35));

// ── 집 세 채 ── (바닥 가운데 원점, 폭 약 300)
function strawHouse({ blown } = {}) {
  const Y = '#e9c766', YD = '#c99a3c';
  if (blown) {   // 지푸라기가 날아감
    let s = '', k = 3; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 46; i++) { const x = -150 + rnd() * 520, y = -20 - rnd() * 300, a = rnd() * 180; s += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) rotate(${a.toFixed(0)})">${sh('M-18,-2.5 L18,-2.5 L18,2.5 L-18,2.5Z', i % 2 ? Y : YD, { w: 1, lo: 0.5 })}</g>`; }
    return sh('M-150,0 L150,0 L140,-24 L-140,-24Z', Y) + s;
  }
  let s = sh('M-130,0 L-130,-150 L130,-150 L130,0Z', Y);
  for (let x = -120; x <= 120; x += 14) s += line(`M${x},-4 L${x + 3},-146`, { c: YD, w: 1.6, op: 0.6 });
  s += sh('M-160,-140 C-120,-250 120,-250 160,-140 C100,-130 -100,-130 -160,-140Z', '#dcb04c');
  for (let x = -140; x <= 140; x += 18) s += line(`M${x},-138 L${x * 0.5},-220`, { c: YD, w: 1.6, op: 0.55 });
  s += sh('M-30,0 L-30,-90 C-30,-110 30,-110 30,-90 L30,0Z', '#a77b3f') + sh('M60,-110 L110,-110 L110,-64 L60,-64Z', '#8a6a3a');
  return s;
}
function woodHouse({ blown } = {}) {
  const W = '#b98552', WD = '#8a5a34';
  if (blown) {   // 나무판이 와르르
    let s = '', k = 11; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 16; i++) { const x = -150 + rnd() * 460, y = -10 - rnd() * 240, a = rnd() * 180; s += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) rotate(${a.toFixed(0)})">${sh('M-40,-7 L40,-7 L40,7 L-40,7Z', i % 3 ? W : WD, { w: 1.6 })}</g>`; }
    return sh('M-150,0 L150,0 L130,-30 L-140,-22Z', WD) + s;
  }
  let s = sh('M-140,0 L-140,-170 L140,-170 L140,0Z', W);
  for (let y = -150; y < 0; y += 22) s += line(`M-138,${y} L138,${y + 2}`, { c: WD, w: 2, op: 0.6 });
  s += sh('M-170,-160 L0,-290 L170,-160Z', '#8e5531');
  s += sh('M-34,0 L-34,-100 L34,-100 L34,0Z', '#6e4426') + `<circle cx="22" cy="-50" r="5" fill="#e9c766"/>`;
  s += sh('M64,-130 L116,-130 L116,-80 L64,-80Z', '#cfe3f0') + line('M90,-130 L90,-80 M64,-105 L116,-105', { c: WD, w: 4 });
  return s;
}
function brickHouse({ glow, smoke, steam } = {}) {
  const B = '#c45c45', BD = '#8f3d2e';
  let s = sh('M-160,0 L-160,-200 L160,-200 L160,0Z', B);
  for (let r = 0, y = -18; y > -200; y -= 22, r++) { s += line(`M-158,${y} L158,${y}`, { c: BD, w: 1.6, op: 0.55 }); for (let x = -160 + (r % 2) * 22; x < 160; x += 44) s += line(`M${x},${y} L${x},${y + 22}`, { c: BD, w: 1.4, op: 0.5 }); }
  s += sh('M80,-270 L80,-350 L124,-350 L124,-236Z', B) + sh('M72,-350 L132,-350 L132,-366 L72,-366Z', BD);   // 굴뚝
  if (smoke) s += wash('M100,-370 C80,-410 120,-430 100,-470 C90,-500 130,-520 120,-560', '#e9ecef', 0.8, 'wc') + [0, 1, 2].map(i => sh(ell(104 + i * 14, -400 - i * 50, 22 + i * 8, 16 + i * 6), '#eef0f2', { line: false, op: 0.7 })).join('');
  if (steam) s += [0, 1, 2, 3].map(i => sh(ell(90 + (i % 2) * 30, -390 - i * 40, 26, 20), '#f8f9fa', { line: false, op: 0.85 })).join('');
  s += sh('M-190,-190 L0,-320 L190,-190Z', '#6d3f35');
  s += sh('M-36,0 L-36,-110 C-36,-140 36,-140 36,-110 L36,0Z', '#5c3b25') + `<circle cx="22" cy="-56" r="5" fill="#e9c766"/>`;
  const win = glow ? '#ffd27a' : '#cfe3f0';
  [[-110, -150], [70, -150]].forEach(([x, y]) => { s += sh(`M${x},${y} L${x + 52},${y} L${x + 52},${y + 52} L${x},${y + 52}Z`, win) + line(`M${x + 26},${y} L${x + 26},${y + 52} M${x},${y + 26} L${x + 52},${y + 26}`, { c: '#ffffff', w: 4 }); });
  return s;
}
const bricks = (x, y, s = 1) => at(x, y, s, false, [[0, 0], [46, 0], [92, 0], [23, -22], [69, -22], [46, -44]].map(([bx, by]) => sh(`M${bx - 22},${by} L${bx + 22},${by} L${bx + 22},${by - 20} L${bx - 22},${by - 20}Z`, '#c45c45', { w: 1.6 })).join(''));
// 창문 안에서 내다보기: 창(약 55×55) 밖으로 나온 몸은 잘라 냄. x, y = 창 아래 가운데
const peek = (x, y, who, id) => `<clipPath id="${id}"><rect x="${x - 27}" y="${y - 55}" width="54" height="55"/></clipPath><g clip-path="url(#${id})">${at(x - 14, y + 78, 0.5, false, who)}</g>`;
const sfx = (x, y, t, s = 1, c = '#7a4a24') => `<text x="${x}" y="${y}" font-size="${56 * s}" font-family="'Jua', 'Gowun Dodum', sans-serif" fill="${c}" opacity="0.85" transform="rotate(-6 ${x} ${y})">${t}</text>`;
const hearts = (x, y, s = 1) => at(x, y, s, false, [[0, 0], [60, -40], [120, 10]].map(([dx, dy]) => sh(`M${dx},${dy + 14} C${dx - 22},${dy - 4} ${dx - 14},${dy - 24} ${dx},${dy - 10} C${dx + 14},${dy - 24} ${dx + 22},${dy - 4} ${dx},${dy + 14}Z`, '#f06595', { lo: 0.5 })).join(''));
// 세 형제: 첫째 노랑 멜빵 + 밀짚모자 · 둘째 초록 멜빵 · 셋째 파랑 멜빵
const P1 = (o = {}) => pig({ shirt: '#e9b949', hat: '#e2c35d', ...o });
const P2 = (o = {}) => pig({ shirt: '#6fa86a', ...o });
const P3 = (o = {}) => pig({ shirt: '#5b8bc4', ...o });

const PAGES = [
  // 0 표지: 벽돌집 앞에 세 형제
  () => sky('day') + hills('day', 470) + tree(110, 600, 1.0) + at(820, 640, 1.0, false, brickHouse({ smoke: true })) + grass(600, 36) + flowers(620, 20) + at(330, 760, 1.0, false, P1({ mood: 'happy', arms: 'up' })) + at(500, 770, 1.05, false, P2({ mood: 'happy' })) + at(660, 770, 1.1, true, P3({ mood: 'happy' })),
  // 1 엄마 돼지와 세 아기 돼지
  () => sky('day') + hills('day', 470) + tree(1060, 600, 1.1) + grass(600, 30) + flowers(640, 14, 7) + at(330, 760, 1.0, false, momPig({ mood: 'happy' })) + at(620, 760, 0.95, true, P1({ mood: 'happy' })) + at(790, 770, 0.95, true, P2({ mood: 'happy' })) + at(960, 770, 0.95, true, P3({ mood: 'normal' })) + hearts(440, 250, 0.9),
  // 2 첫째: 지푸라기 집 뚝딱
  () => sky('day') + hills('day', 480) + grass(600, 30) + at(720, 700, 1.15, false, strawHouse()) + at(330, 760, 1.05, false, P1({ mood: 'happy', arms: 'up' })) + sfx(220, 260, '뚝딱 뚝딱!'),
  // 3 둘째: 나무 집
  () => sky('day') + hills('day', 480) + tree(1100, 600, 0.9) + grass(600, 30) + at(720, 700, 1.1, false, woodHouse()) + at(320, 760, 1.05, false, P2({ mood: 'happy', arms: 'carry' })) + at(392, 650, 1, false, sh('M-50,-8 L60,-8 L60,8 L-50,8Z', '#b98552', { w: 1.6 })) + sfx(200, 250, '쾅 쾅 쾅!'),
  // 4 셋째: 벽돌 하나하나
  () => sky('day') + hills('day', 480) + grass(600, 30) + at(760, 720, 1.0, false, sh('M-160,0 L-160,-110 L160,-110 L160,0Z', '#c45c45') + [0, 1, 2, 3, 4].map(r => line(`M-158,${-22 * (r + 1)} L158,${-22 * (r + 1)}`, { c: '#8f3d2e', w: 1.6, op: 0.55 })).join('')) + bricks(1000, 740, 1.2) + at(380, 770, 1.1, false, P3({ mood: 'normal', arms: 'carry' })) + at(450, 680, 1, false, sh('M-22,0 L22,0 L22,-20 L-22,-20Z', '#c45c45', { w: 1.6 })) + sfx(170, 240, '영차, 영차!'),
  // 5 늑대가 지푸라기 집을 후~
  () => sky('day') + hills('day', 480) + grass(600, 30) + at(330, 770, 1.0, false, wolf({ puff: true })) + wind(480, 480, 1.0) + at(820, 720, 1.0, false, strawHouse({ blown: true })) + at(1000, 770, 0.9, false, P1({ mood: 'wow', run: true })) + sfx(140, 180, '후우~!', 1.3, '#4a6f8f'),
  // 6 나무 집도 후우~ 와르르
  () => sky('day') + hills('day', 480) + tree(80, 620, 0.9) + grass(600, 30) + at(320, 770, 1.0, false, wolf({ puff: true })) + wind(470, 470, 1.0) + at(800, 720, 1.0, false, woodHouse({ blown: true })) + at(960, 770, 0.9, false, P1({ mood: 'wow', run: true })) + at(1100, 770, 0.9, false, P2({ mood: 'wow', run: true })) + sfx(140, 180, '후우우~!', 1.3, '#4a6f8f') + sfx(700, 330, '와르르!', 1.0),
  // 7 벽돌집은 끄떡없어요
  () => sky('day') + hills('day', 480) + grass(600, 30) + at(300, 770, 1.0, false, wolf({ puff: true, mood: 'sad' })) + wind(450, 470, 0.9) + at(830, 700, 1.05, false, brickHouse({})) + peek(830 - 84 * 1.05, 700 - 98 * 1.05, P1({ mood: 'happy' }), 'w1') + peek(830 + 96 * 1.05, 700 - 98 * 1.05, P3({ mood: 'happy' }), 'w2') + sfx(120, 180, '후~ 후~ 후~', 1.1, '#4a6f8f') + sfx(860, 260, '끄떡없어요!', 0.9, '#2f5f3a'),
  // 8 늑대가 지붕 위 굴뚝으로 살금살금
  () => sky('dusk') + hills('dusk', 500) + grass(620, 26, '#6d7a3a') + at(600, 760, 1.25, false, brickHouse({ glow: true })) + at(640, 380, 0.62, false, wolf({ mood: 'normal', arms: 'up' })) + sfx(180, 200, '살금살금…', 0.9),
  // 9 앗 뜨거! 굴뚝 아래 냄비 (집 안)
  () => `<rect width="1200" height="800" fill="#e7c99a" filter="url(#soft)"/>` + sh('M0,560 L1200,560 L1200,800 L0,800Z', '#a87a4e', { lo: 0.3 })
    + sh('M380,560 L380,180 L820,180 L820,560Z', '#b08a6a') + sh('M440,560 L440,330 C440,280 760,280 760,330 L760,560Z', '#3a2a22')
    + sh('M500,560 C490,520 520,490 540,470 C550,500 570,480 580,460 C600,500 610,520 600,560Z', '#f2a240', { lo: 0.3 }) + sh('M600,560 C600,520 630,500 650,480 C660,510 690,520 680,560Z', '#f2a240', { lo: 0.3 })
    + sh('M480,500 C480,440 720,440 720,500 C720,540 480,540 480,500Z', '#4b5056') + sh(ell(600, 452, 122, 22), '#9cc3d8')
    + [0, 1, 2].map(i => sh(ell(540 + i * 60, 400 - i * 20, 30, 22), '#f8f9fa', { line: false, op: 0.85 })).join('')
    + at(600, 470, 0.56, false, wolf({ hot: true, mood: 'wow', arms: 'up' })) + line('M520,330 L540,300 M680,330 L660,300 M600,250 L600,215', { c: '#c92a2a', w: 4 })
    + at(220, 770, 1.0, false, P3({ mood: 'happy' })) + at(960, 770, 0.95, true, P1({ mood: 'wow' })) + at(1100, 770, 0.95, true, P2({ mood: 'wow' })) + sfx(780, 150, '앗, 뜨거!', 1.3, '#c92a2a'),
  // 10 늑대는 멀리멀리 도망
  () => sky('day') + hills('day', 480) + tree(1120, 600, 1.0) + grass(600, 30) + at(300, 700, 0.9, false, brickHouse({ steam: true })) + at(860, 700, 0.8, false, wolf({ hot: true, mood: 'wow', run: true })) + at(560, 770, 0.8, false, P1({ mood: 'happy', arms: 'up' })) + at(670, 780, 0.8, false, P2({ mood: 'happy', arms: 'up' })) + sfx(820, 260, '걸음아 나 살려라~', 0.9),
  // 11 행복한 세 형제
  () => sky('day') + hills('day', 480) + at(800, 660, 1.0, false, brickHouse({ smoke: true })) + grass(620, 40) + flowers(640, 26, 3) + at(300, 770, 1.0, false, P1({ mood: 'happy', arms: 'up', mouth: 'open' })) + at(460, 780, 1.0, false, P2({ mood: 'happy', arms: 'up', mouth: 'open' })) + at(620, 780, 1.05, false, P3({ mood: 'happy', arms: 'up', mouth: 'open' })) + hearts(380, 260, 1)
];

fs.mkdirSync(outDir, { recursive: true });
PAGES.forEach((inner, i) => fs.writeFileSync(path.join(outDir, `p${String(i).padStart(2, '0')}.svg`), scene(inner)));
console.log(`그림 ${PAGES.length}장 → ${path.relative(root, outDir)}`);
