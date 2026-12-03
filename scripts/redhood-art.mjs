// 📖 그림 동화책 「빨간 모자」 그림 만들기 (브레멘 음악대 · 아기 돼지 삼 형제와 같은 수채화 + 잉크 선 그림체의 SVG)
// 실행: node scripts/redhood-art.mjs  → public/picturebook/redhood/p00.svg ~ p11.svg
// 아이용으로 순하게: 할머니는 옷장에 숨고, 나무꾼 아저씨가 오자 늑대는 창문으로 도망간다. 아무도 잡아먹히지 않는다.
// 좌표: 한 장 1200×800. 인물은 발바닥 가운데가 원점, 오른쪽을 본다(flip 이면 왼쪽).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'picturebook', 'redhood');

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
const sfx = (x, y, t, s = 1, c = '#7a4a24') => `<text x="${x}" y="${y}" font-size="${56 * s}" font-family="'Jua', 'Gowun Dodum', sans-serif" fill="${c}" opacity="0.85" transform="rotate(-6 ${x} ${y})">${t}</text>`;
const hearts = (x, y, s = 1) => at(x, y, s, false, [[0, 0], [60, -40], [120, 10]].map(([dx, dy]) => sh(`M${dx},${dy + 14} C${dx - 22},${dy - 4} ${dx - 14},${dy - 24} ${dx},${dy - 10} C${dx + 14},${dy - 24} ${dx + 22},${dy - 4} ${dx},${dy + 14}Z`, '#f06595', { lo: 0.5 })).join(''));

// ── 빨간 모자 ── (키 약 250. 빨간 두건 망토 · 파란 원피스 · 흰 앞치마 · 바구니)
//  arms: 'down' | 'up'(깜짝) | 'pick'(꽃다발) · basket: 바구니 들기 · run: 달리기
function girl({ mood = 'normal', mouth, basket = true, arms = 'down', run } = {}) {
  const SK = '#ffe0c7', R = '#d6453c', DR = '#6f95cf', HAIR = '#6b4630';
  const leg = (x, kick) => sh(`M${x - 7},-62 L${x - 7 + kick},-14 L${x + 7 + kick},-14 L${x + 7},-62Z`, '#fff6ec', { w: 1.6 }) + sh(`M${x - 10 + kick},-16 C${x - 12 + kick},-2 ${x + 20 + kick},-2 ${x + 20 + kick},-9 L${x + 10 + kick},-18Z`, '#5a3a2a');
  const handBack = arms === 'up' ? sh('M-26,-150 C-40,-180 -48,-206 -46,-224 L-32,-226 C-32,-206 -24,-180 -14,-156Z', SK) : sh('M-26,-150 C-34,-126 -36,-104 -32,-88 L-20,-90 C-22,-106 -18,-128 -12,-148Z', SK);
  let front;
  if (arms === 'up') front = sh('M26,-150 C40,-180 50,-206 50,-226 L64,-224 C62,-204 52,-178 38,-148Z', SK);
  else if (arms === 'pick') front = sh('M24,-148 C40,-128 56,-112 72,-104 L68,-92 C50,-98 32,-114 18,-136Z', SK) + bouquet(78, -104);
  else front = sh('M24,-148 C36,-128 46,-112 56,-104 L50,-94 C38,-102 26,-118 16,-136Z', SK);
  const bask = basket && arms !== 'up' ? [
    line('M42,-110 C46,-150 88,-152 92,-110', { c: '#8a6235', w: 4 }),
    sh('M36,-110 L98,-110 L90,-70 L44,-70Z', '#c99a5b'),
    line('M40,-96 L94,-96 M42,-83 L92,-83', { c: '#9a7040', w: 1.6, op: 0.7 }),
    sh('M38,-112 C54,-126 80,-126 96,-112 L94,-104 L40,-104Z', '#f4f1ea', { w: 1.6 }),
    `<path d="M50,-118 l8,0 M66,-121 l8,0 M82,-118 l8,0" stroke="#d6453c" stroke-width="5" opacity="0.8"/>`,
    sh(ell(60, -120, 14, 8), '#d9a35a', { w: 1.6 }), sh('M78,-136 L86,-136 L88,-114 L76,-114Z', '#f8f9fa', { w: 1.6 })   // 빵 · 우유병
  ].join('') : '';
  return [
    sh('M-44,-172 C-70,-122 -74,-80 -66,-56 L58,-56 C62,-92 56,-132 40,-172Z', R),                       // 망토 뒤
    leg(-14, run ? -16 : 0), leg(14, run ? 16 : 0),
    handBack,
    sh('M-28,-152 C-44,-112 -50,-82 -52,-60 L52,-60 C48,-82 42,-112 28,-152Z', DR),                      // 원피스
    sh('M-14,-140 L14,-140 L22,-66 L-22,-66Z', '#fffaf0', { w: 1.6 }),                                    // 앞치마
    sh('M-42,-172 C-52,-142 -56,-112 -52,-92 L-32,-102 C-36,-122 -32,-150 -22,-174Z', R),               // 어깨 망토
    sh(ell(8, -198, 58, 60), R),                                                                        // 두건
    sh(ell(14, -194, 44, 44), SK),                                                                      // 얼굴
    sh('M-28,-206 C-22,-244 42,-248 56,-210 C42,-224 10,-226 -28,-206Z', HAIR),                         // 앞머리
    sh('M-30,-206 C-38,-188 -36,-170 -26,-160 C-24,-176 -22,-190 -18,-204Z', HAIR, { w: 1.6 }),
    line('M-40,-226 C-20,-258 40,-262 66,-222', { c: '#a8322b', w: 3, op: 0.7 }),                         // 두건 테두리
    sh('M4,-150 L16,-160 L28,-150 L16,-142Z', R, { w: 1.6 }),                                           // 리본
    eye(34, -198, 5.5, mood),
    wash(ell(20, -178, 10, 6), '#f08f9a', 0.6),
    mouth === 'open' ? sh('M30,-172 C34,-160 48,-160 52,-172Z', '#a33b45') : line(mood === 'sad' || mood === 'wow' ? 'M32,-168 Q42,-173 50,-168' : 'M31,-172 Q41,-163 51,-172', { w: 2.2 }),
    front, bask
  ].join('');
}
function bouquet(x, y) {
  return [[0, -26, '#f2a0b4'], [-12, -18, '#f3d36b'], [12, -18, '#c9a0e8'], [0, -12, '#ffffff']].map(([dx, dy, c]) => line(`M${x},${y} L${x + dx * 0.6},${y + dy + 8}`, { c: '#5f8a42', w: 2 }) + sh(ell(x + dx, y + dy, 7, 7), c, { w: 1.4 })).join('');
}
// ── 엄마 · 할머니 ── (키 약 380, 긴 치마. gran: 회색 쪽머리 · 안경 · 숄)
function woman({ dress = '#7fa8c9', hair = '#5a3d2b', apron = true, glasses, shawl, mood = 'happy', arms = 'down', mouth } = {}) {
  const SK = '#ffe0c7';
  const back = arms === 'up' ? sh('M-30,-250 C-50,-290 -60,-320 -56,-340 L-42,-342 C-42,-320 -30,-290 -16,-256Z', SK) : sh('M-34,-250 C-46,-210 -50,-180 -46,-150 L-32,-150 C-34,-180 -28,-212 -20,-246Z', dress);
  const front = arms === 'wave' ? sh('M30,-250 C50,-276 62,-300 60,-324 L74,-326 C78,-298 64,-268 42,-240Z', dress) + sh(ell(68, -334, 11, 13), SK)
    : arms === 'up' ? sh('M30,-250 C50,-290 60,-320 58,-340 L72,-338 C72,-316 62,-286 44,-246Z', SK)
    : arms === 'give' ? sh('M30,-250 C50,-230 74,-214 96,-206 L92,-192 C66,-198 44,-212 24,-230Z', dress) + sh(ell(100, -198, 11, 10), SK)
    : sh('M30,-250 C42,-210 46,-180 42,-150 L28,-150 C30,-180 26,-212 18,-246Z', dress) + sh(ell(36, -144, 10, 11), SK);
  return [
    back,
    sh('M-40,-262 C-70,-160 -84,-60 -90,-14 L90,-14 C84,-60 70,-160 40,-262Z', dress),
    sh(ell(-30, -10, 22, 10), '#5a3a2a') + sh(ell(36, -10, 22, 10), '#5a3a2a'),
    apron ? sh('M-28,-206 L28,-206 L46,-44 L-46,-44Z', '#fffaf0', { w: 1.6 }) : '',
    shawl ? sh('M-52,-266 C-62,-222 -42,-192 0,-180 C42,-192 62,-222 52,-266 C30,-250 -30,-250 -52,-266Z', shawl) : '',
    sh('M-10,-262 L-8,-280 L22,-280 L24,-262Z', SK, { w: 1.6 }),
    sh(ell(10, -306, 40, 44), SK),
    sh(ell(-30, -344, 20, 18), hair),                                                                       // 쪽머리
    sh('M-34,-314 C-38,-356 42,-364 52,-318 C30,-334 -8,-334 -34,-314Z', hair),
    eye(30, -308, 5.5, mood),
    glasses ? `<circle cx="30" cy="-308" r="13" fill="none" stroke="#6b5a4a" stroke-width="2.6"/>` + line('M17,-310 L-10,-314', { c: '#6b5a4a', w: 2.2 }) : '',
    wash(ell(20, -288, 11, 7), '#f08f9a', 0.55),
    mouth === 'open' ? sh('M26,-284 C30,-272 44,-272 48,-284Z', '#a33b45') : line('M27,-284 Q37,-276 47,-284', { w: 2.2 }),
    front
  ].join('');
}
const mom = (o = {}) => woman({ dress: '#7fa8c9', ...o });
const gran = (o = {}) => at(0, 0, 0.88, false, woman({ dress: '#9a86c9', hair: '#d4d4d4', apron: false, glasses: true, shawl: '#c7b4f0', ...o }));
// ── 나무꾼 아저씨 ── (키 약 420, 빨간 체크 셔츠 · 수염 · 털모자)
function woodcutter({ mood = 'normal', arms = 'down', run, mouth } = {}) {
  const SK = '#f3cfae', SH = '#c0392b';
  const leg = (x, kick) => sh(`M${x - 18},-150 L${x - 18 + kick},-22 L${x + 18 + kick},-22 L${x + 18},-150Z`, '#4c6ea3') + sh(`M${x - 22 + kick},-24 C${x - 24 + kick},-2 ${x + 34 + kick},-2 ${x + 34 + kick},-12 L${x + 20 + kick},-28Z`, '#5a3a2a');
  const arm = (side) => arms === 'up'
    ? sh(`M${side * 48},-290 C${side * 70},-330 ${side * 78},-360 ${side * 74},-384 L${side * 92},-384 C${side * 98},-354 ${side * 86},-318 ${side * 64},-280Z`, SH) + sh(ell(side * 82, -392, 14, 14), SK)
    : sh(`M${side * 50},-290 C${side * 64},-240 ${side * 66},-200 ${side * 60},-170 L${side * 78},-168 C${side * 86},-202 ${side * 82},-244 ${side * 68},-292Z`, SH) + sh(ell(side * 70, -160, 13, 13), SK);
  return [
    leg(-24, run ? -26 : 0), leg(24, run ? 26 : 0),
    arm(-1),
    sh('M-56,-300 C-66,-240 -62,-180 -54,-148 L54,-148 C62,-180 66,-240 56,-300 C30,-312 -30,-312 -56,-300Z', SH),
    line('M-50,-270 L52,-270 M-54,-230 L56,-230 M-54,-190 L56,-190 M-20,-306 L-22,-150 M22,-306 L22,-150', { c: '#6e1f18', w: 3, op: 0.55 }),
    sh('M-56,-160 L56,-160 L56,-144 L-56,-144Z', '#3b2a20'),
    arm(1),
    sh(ell(10, -344, 42, 44), SK),
    sh('M-28,-338 C-34,-288 46,-280 54,-332 C40,-314 0,-310 -28,-338Z', '#7a4b2a'),                       // 수염
    sh('M-34,-358 C-34,-404 50,-406 56,-358 C30,-368 -10,-368 -34,-358Z', '#3d6b4a'),                     // 털모자
    sh(ell(10, -404, 12, 10), '#e9ecef', { w: 1.6 }),
    eye(32, -350, 6, mood), line('M22,-366 L44,-362', { w: 3 }),
    sh(ell(50, -334, 9, 7), '#e6a98a', { w: 1.6 }),
    mouth === 'open' ? sh('M24,-316 C28,-304 44,-304 48,-316Z', '#7a2f2a') : ''
  ].join('');
}
// 할머니 잠옷 모자 · 안경을 쓴 늑대 (큰 귀가 모자 밖으로)
const wolfGran = (o = {}) => wolf(o) + [
  sh('M-52,-346 C-56,-414 76,-424 86,-344 C44,-360 -12,-360 -52,-346Z', '#fbf3fb'),
  line('M-52,-346 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 10,0', { c: '#e599c0', w: 2.4 }),
  sh('M-30,-344 L-40,-404 L2,-364Z', '#8f969e'), sh('M14,-370 L30,-424 L48,-364Z', '#8f969e'),      // 큰 귀는 모자 위로
  sh('M60,-392 L84,-404 L82,-380Z M60,-392 L40,-406 L42,-380Z', '#f06595', { w: 1.6 }),
  `<circle cx="44" cy="-326" r="16" fill="none" stroke="#6b5a4a" stroke-width="3"/>` + line('M28,-328 L-6,-334', { c: '#6b5a4a', w: 2.4 })
].join('');

// ── 집 · 숲 · 방 ──
function cottage({ roof = '#c4473a', door = '#4f7a52', open, smoke } = {}) {   // 바닥 가운데 원점, 폭 약 360
  return [
    smoke ? [0, 1, 2].map(i => sh(ell(110 + i * 14, -330 - i * 46, 22 + i * 8, 16 + i * 6), '#eef0f2', { line: false, op: 0.7 })).join('') : '',
    sh('M92,-230 L92,-310 L132,-310 L132,-200Z', '#a7836a'),
    sh('M-170,0 L-170,-190 L170,-190 L170,0Z', '#f3e6cf'),
    line('M-170,-120 L170,-120 M-60,-190 L-60,0 M60,-190 L60,0', { c: '#a07a52', w: 5, op: 0.7 }),
    sh('M-200,-180 L0,-320 L200,-180Z', roof),
    open ? sh('M-120,0 L-120,-110 C-120,-140 -60,-140 -60,-110 L-60,0Z', '#3a2a22') + sh('M-120,0 L-120,-110 C-120,-130 -100,-138 -92,-136 L-96,4Z', door)
      : sh('M-120,0 L-120,-110 C-120,-140 -60,-140 -60,-110 L-60,0Z', door) + `<circle cx="-72" cy="-56" r="5" fill="#e9c766"/>`,
    sh('M10,-160 L130,-160 L130,-80 L10,-80Z', '#cfe3f0') + line('M70,-160 L70,-80 M10,-120 L130,-120', { c: '#ffffff', w: 4 }),
    sh('M4,-80 L136,-80 L132,-58 L8,-58Z', '#a0704a'),
    ...[24, 50, 76, 102, 124].map((x, i) => sh(ell(x, -86, 9, 8), ['#f2a0b4', '#f3d36b', '#ffffff', '#f2a0b4', '#c9a0e8'][i], { w: 1.4 }))
  ].join('');
}
const butterfly = (x, y, s = 1, c = '#f3a6c8') => at(x, y, s, false, sh('M0,0 C-20,-26 -36,-10 -24,4 C-34,16 -14,26 0,6Z', c, { w: 1.6 }) + sh('M0,0 C20,-26 36,-10 24,4 C34,16 14,26 0,6Z', c, { w: 1.6 }) + line('M0,-8 L0,10', { w: 2.4 }));
const mushroom = (x, y, s = 1) => at(x, y, s, false, sh('M-8,0 L-6,-22 L6,-22 L8,0Z', '#f8f1e4', { w: 1.6 }) + sh('M-24,-20 C-22,-46 22,-46 24,-20Z', '#d6453c') + `<circle cx="-8" cy="-32" r="4" fill="#fff"/><circle cx="8" cy="-28" r="3" fill="#fff"/>`);
const forestBack = () => tree(60, 560, 1.3, '#5f8f45') + tree(250, 520, 1.0, '#6f9a4c') + tree(980, 520, 1.0, '#7ea155') + tree(1150, 570, 1.3, '#5a8a40');
function flowerPatch(x0, x1, y0, n = 30, seed = 4) {
  let k = seed; const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280); let s = ''; const cols = ['#f2a0b4', '#f3d36b', '#ffffff', '#c9a0e8', '#f08a6a'];
  for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * 120; s += line(`M${x.toFixed(0)},${y.toFixed(0)} l0,26`, { c: '#5f8a42', w: 2 }) + sh(ell(x, y, 9, 9), cols[i % 5], { w: 1.4 }) + `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3" fill="#f6c453"/>`; }
  return s;
}
// 할머니 댁 방: 창문(왼쪽) · 침대 · 옷장(오른쪽, ajar 면 할머니가 문틈으로 내다봄)
function room({ bed = true, wardrobe = true, ajar, winOpen } = {}) {
  return [
    `<rect width="1200" height="800" fill="#f1dfc0" filter="url(#soft)"/>`,
    ...[0, 1, 2, 3, 4, 5].map(i => wash(ell(100 + i * 200, 120 + (i % 2) * 120, 6, 6), '#d9a4a8', 0.5, 'wc')),
    sh('M0,560 L1200,560 L1200,800 L0,800Z', '#b0835a', { lo: 0.3 }),
    ...[620, 690, 760].map(y => line(`M0,${y} L1200,${y + 6}`, { c: '#8a6440', w: 2, op: 0.5 })),
    // 창문 (숲이 보임)
    sh('M110,150 L350,150 L350,390 L110,390Z', winOpen ? '#bfe0c8' : '#cfe3f0'),
    wash('M120,330 C160,280 220,300 260,270 C300,300 330,290 340,330 L340,380 L120,380Z', '#6f9a4c', 0.8, 'wc'),
    winOpen ? '' : line('M230,150 L230,390 M110,270 L350,270', { c: '#ffffff', w: 6 }),
    sh('M90,140 L150,140 C140,240 150,330 130,400 L90,400Z', '#f3a6c8') + sh('M370,140 L310,140 C320,240 310,330 330,400 L370,400Z', '#f3a6c8'),
    sh(ell(640, 720, 260, 50), '#c9a0e8', { op: 0.7 }),
    bed ? [
      sh('M420,560 L420,330 C420,290 700,290 700,330 L700,560Z', '#9b6b43'),
      sh('M420,600 L860,600 L860,500 L420,500Z', '#f8f3ea'),
      sh('M520,610 L870,610 L860,470 L520,470Z', '#f3c4d4'),
      ...[0, 1, 2, 3].map(i => sh(`M${540 + i * 80},${484} L${600 + i * 80},${484} L${600 + i * 80},${540} L${540 + i * 80},${540}Z`, ['#f7d9a8', '#cfe3f0', '#d8f0c8', '#f7d9a8'][i], { w: 1.4, op: 0.8 })),
      sh(ell(470, 490, 50, 26), '#ffffff'),
      sh('M430,640 L440,600 L460,600 L452,640Z M840,640 L850,600 L870,600 L862,640Z', '#7a5234')
    ].join('') : '',
    wardrobe ? [
      sh('M920,600 L920,220 L1140,220 L1140,600Z', '#a87547'),
      sh('M908,220 L1152,220 L1152,200 L908,200Z', '#8a5a34'),
      ajar ? sh('M1030,590 L1030,232 L1080,232 L1080,590Z', '#2b1f18')
        + `<clipPath id="gap"><rect x="1030" y="232" width="50" height="358"/></clipPath><g clip-path="url(#gap)">${at(1062, 560, 0.5, true, woman({ dress: '#9a86c9', hair: '#d4d4d4', apron: false, glasses: true, shawl: '#c7b4f0', mood: 'wow' }))}</g>`   // 문틈으로 내다보는 할머니
        + sh('M1080,590 L1080,232 L1150,246 L1150,576Z', '#b98552') : sh('M1030,590 L1030,232 L1132,232 L1132,590Z', '#b98552'),
      sh('M928,590 L928,232 L1030,232 L1030,590Z', '#b98552'),
      `<circle cx="1018" cy="420" r="6" fill="#e9c766"/>`, ajar ? '' : `<circle cx="1042" cy="420" r="6" fill="#e9c766"/>`
    ].join('') : ''
  ].join('');
}
const table = (x, y) => at(x, y, 1, false, sh('M-220,-150 L220,-150 L200,-120 L-200,-120Z', '#8b5e3c') + sh('M-180,-120 L-170,0 L-150,0 L-156,-120Z M180,-120 L170,0 L150,0 L156,-120Z', '#6b4428')
  + sh(ell(-80, -160, 54, 14), '#f3ead8') + sh('M-120,-160 C-120,-196 -40,-196 -40,-160Z', '#d9a35a') + sh('M30,-210 L56,-210 L60,-156 L26,-156Z', '#f8f9fa') + sh('M90,-196 L114,-196 L116,-156 L88,-156Z', '#f8f9fa') + sh(ell(160, -160, 36, 12), '#f3ead8') + sh(ell(150, -170, 12, 12), '#d94b3d') + sh(ell(172, -168, 11, 11), '#f0c040'));

const PAGES = [
  // 0 표지: 숲길을 걷는 빨간 모자, 나무 뒤에서 내다보는 늑대
  () => sky('day') + hills('day', 470) + road('day') + at(1070, 700, 0.5, true, wolf({ mood: 'normal' })) + forestBack() + grass(600, 36) + flowerPatch(0, 380, 640, 22, 2) + at(560, 760, 1.2, false, girl({ mood: 'happy' })) + butterfly(760, 300, 1) + butterfly(860, 360, 0.7, '#f6d365') + mushroom(330, 700, 1),
  // 1 엄마가 바구니를 들려 보냄
  () => sky('day') + hills('day', 470) + tree(80, 600, 1.1) + at(860, 680, 1.05, false, cottage({ roof: '#4f7cac', open: true, smoke: true })) + grass(600, 30) + flowerPatch(0, 300, 650, 14, 7) + at(620, 770, 1.0, true, mom({ arms: 'wave' })) + at(380, 770, 1.05, false, girl({ mood: 'happy', mouth: 'open' })) + hearts(440, 240, 0.8),
  // 2 랄라 랄라 숲길
  () => sky('day') + hills('day', 440) + road('day') + forestBack() + tree(560, 470, 0.7, '#6f9a4c') + grass(580, 40) + flowerPatch(0, 1200, 660, 26, 9) + at(560, 760, 1.1, false, girl({ mood: 'happy', mouth: 'open' })) + butterfly(760, 420, 0.9) + butterfly(320, 380, 0.7, '#9ad0f5') + mushroom(980, 720, 0.9) + mushroom(1020, 730, 0.7),
  // 3 늑대를 만남
  () => sky('day') + hills('day', 450) + forestBack() + tree(640, 520, 0.8, '#5f8f45') + grass(600, 36) + flowerPatch(0, 1200, 690, 16, 5) + at(360, 780, 0.88, false, wolf({ mood: 'happy' })) + at(800, 770, 1.1, true, girl({ mood: 'normal' })),
  // 4 꽃을 꺾는 동안 늑대는 몰래 할머니 댁으로
  () => sky('day') + hills('day', 470) + road('day') + at(1100, 560, 0.4, false, cottage({})) + tree(900, 540, 0.8) + at(870, 640, 0.42, false, wolf({ run: true, mood: 'happy' })) + grass(600, 36) + flowerPatch(0, 700, 620, 44, 3) + at(360, 780, 1.15, false, girl({ mood: 'happy', arms: 'pick', basket: false })) + at(170, 780, 1, false, sh('M-30,-40 L32,-40 L26,-6 L-24,-6Z', '#c99a5b') + line('M-26,-40 C-22,-76 22,-78 28,-40', { c: '#8a6235', w: 4 })) + butterfly(620, 380, 0.8),
  // 5 똑똑똑! 할머니 댁 문 앞의 늑대
  () => sky('day') + hills('day', 470) + tree(80, 580, 1.2, '#5f8f45') + tree(1140, 590, 1.2) + at(760, 700, 1.1, false, cottage({ smoke: true })) + grass(620, 30) + flowerPatch(860, 1200, 680, 12, 6) + at(500, 780, 0.9, false, wolf({ arms: 'knock', mood: 'happy' })) + sfx(380, 240, '똑똑똑!', 1.1),
  // 6 할머니는 옷장에 쏙! 늑대는 잠옷 모자를 씀
  () => room({ bed: true, wardrobe: true, ajar: true }) + at(260, 790, 0.78, false, wolfGran({ arms: 'up', mood: 'happy' })) + sfx(560, 200, '쉿!', 1.0, '#6a4fa0'),
  // 7 할머니, 귀가 왜 이렇게 커요?
  () => room({ bed: true, wardrobe: false }) + at(560, 640, 0.62, false, wolfGran({ mood: 'happy' })) + sh('M520,610 L870,610 L860,520 L520,520Z', '#f3c4d4') + at(1000, 780, 1.15, true, girl({ mood: 'normal' })) + sfx(820, 210, '귀가 왜 이렇게 커요?', 0.75, '#a8322b'),
  // 8 어흥! 늑대가 벌떡
  () => room({ bed: true, wardrobe: false }) + at(600, 700, 0.8, false, wolfGran({ arms: 'up', mood: 'wow' })) + at(1020, 780, 1.15, true, girl({ mood: 'wow', arms: 'up' })) + sfx(480, 190, '어흥!', 1.5, '#5d636a'),
  // 9 나무꾼 아저씨가 쿵쾅쿵쾅
  () => room({ bed: true, wardrobe: false }) + at(560, 640, 0.62, false, wolfGran({ arms: 'up', mood: 'wow' })) + sh('M520,610 L870,610 L860,520 L520,520Z', '#f3c4d4') + sh('M960,600 L960,230 L1160,230 L1160,600Z', '#3a2a22') + at(1060, 790, 0.95, true, woodcutter({ arms: 'up', mouth: 'open' })) + at(860, 790, 1.0, true, girl({ mood: 'happy', run: true, basket: false })) + sfx(820, 190, '쿵쾅쿵쾅!', 1.0),
  // 10 늑대는 창문으로 휘익~ 할머니도 무사히
  () => room({ bed: true, wardrobe: true, ajar: false, winOpen: true }) + at(240, 330, 0.42, false, wolf({ run: true, mood: 'wow', arms: 'up' })) + line('M360,260 L430,280 M360,300 L440,320 M360,220 L420,230', { c: '#7a6a5a', w: 3 }) + at(860, 790, 1.0, false, gran({ arms: 'up', mood: 'happy', mouth: 'open' })) + sfx(420, 150, '휘익~', 1.1, '#5d636a'),
  // 11 빵과 우유를 나눠 먹어요
  () => room({ bed: false, wardrobe: true }) + at(260, 790, 1.0, false, gran({ mood: 'happy' })) + at(1000, 790, 0.9, true, woodcutter({ mood: 'happy' })) + table(620, 780) + at(620, 790, 1.05, false, girl({ mood: 'happy', mouth: 'open', arms: 'up', basket: false })) + hearts(560, 200, 1)
];

fs.mkdirSync(outDir, { recursive: true });
PAGES.forEach((inner, i) => fs.writeFileSync(path.join(outDir, `p${String(i).padStart(2, '0')}.svg`), scene(inner)));
console.log(`그림 ${PAGES.length}장 → ${path.relative(root, outDir)}`);
