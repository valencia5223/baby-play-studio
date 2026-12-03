// 📖 그림 동화책 「브레멘 음악대」 그림 만들기 (수채화 + 잉크 선 그림체의 SVG)
// 실행: node scripts/bremen-art.mjs  → public/picturebook/bremen/p00.svg ~ p11.svg
// 그림은 <img> 로 보여 주므로(브라우저가 한 번만 그려 둠) 필터가 무거워도 책장 넘길 때 버벅이지 않는다.
// 좌표: 한 장 1200×800. 동물은 발바닥 가운데가 원점, 오른쪽을 본다(flip 이면 왼쪽).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'picturebook', 'bremen');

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

// ── 당나귀 ── (발바닥 가운데 원점, 키 약 460)
function donkey({ mood = 'normal', mouth } = {}) {
  const C = '#a49d95', L = '#e6ded2', D = '#6a625a', H = '#3e342d', P = '#e5b0a3';
  const leg = (x, w, c) => sh(`M${x - w / 2},-150 C${x - w / 2 - 3},-95 ${x - w / 2 + 3},-45 ${x - w / 2 + 3},-16 L${x + w / 2 - 3},-16 C${x + w / 2 - 3},-45 ${x + w / 2 + 3},-95 ${x + w / 2},-150Z`, c) + sh(`M${x - w / 2 + 2},-17 L${x + w / 2 - 2},-17 L${x + w / 2 + 1},0 L${x - w / 2 - 1},0Z`, H);
  return [
    sh('M-112,-215 C-140,-190 -150,-150 -146,-118 C-152,-108 -150,-92 -140,-86 C-132,-96 -128,-108 -134,-120 C-134,-150 -124,-185 -104,-205Z', D),
    leg(-78, 24, '#8f8880'), leg(74, 24, '#8f8880'),
    sh('M-122,-205 C-128,-252 -62,-266 12,-258 C74,-252 116,-242 122,-200 C128,-160 104,-126 62,-122 C10,-116 -62,-116 -98,-126 C-126,-136 -120,-176 -122,-205Z', C),
    wash('M-90,-140 C-40,-122 40,-120 92,-138 C80,-122 30,-112 -20,-114 C-60,-116 -84,-124 -90,-140Z', L, 0.45, 'wc'),
    leg(-102, 26, C), leg(94, 26, C),
    sh('M70,-246 C88,-300 118,-336 150,-348 L188,-312 C162,-292 134,-252 118,-206Z', C),
    ...[0, 1, 2, 3, 4, 5].map(i => { const k = i / 5, x = 96 + k * 64, y = -262 - k * 96; return sh(`M${x - 8},${y + 8} C${x - 16},${y - 10} ${x - 4},${y - 24} ${x + 8},${y - 18} C${x + 10},${y - 6} ${x + 6},${y + 6} ${x + 2},${y + 10}Z`, D, { w: 1.6 }); }),
    sh('M170,-360 C176,-420 196,-452 210,-450 C213,-426 198,-386 188,-354Z', C),
    sh('M134,-362 C166,-388 218,-378 242,-336 C260,-304 252,-278 226,-274 C200,-271 174,-290 150,-300 C128,-310 120,-342 134,-362Z', C),
    sh(ell(232, -296, 25, 22), L),
    sh('M148,-362 C138,-424 150,-458 166,-462 C177,-440 174,-396 170,-358Z', C),
    wash('M154,-380 C150,-420 156,-444 163,-448 C168,-428 166,-400 165,-378Z', P, 0.85),
    eye(196, -338, 6.5, mood),
    `<ellipse cx="246" cy="-302" rx="3.5" ry="5" fill="#3a2e27"/>`,
    mouth === 'open' ? sh('M222,-282 C230,-268 248,-266 252,-280 C246,-276 232,-276 222,-282Z', '#7a2f2a') : line(mood === 'sad' ? 'M222,-276 Q234,-282 248,-277' : 'M222,-281 Q236,-270 250,-280', { w: 2.2 }),
    wash(ell(186, -322, 10, 6), '#f19a8e', 0.5)
  ].join('');
}

// ── 개 ── (키 약 200)
function dog({ mood = 'normal', mouth, sit } = {}) {
  const C = '#c48d58', L = '#f2dfc4', E = '#7b4f2c', H = '#3a2b22';
  const leg = (x, c) => sh(`M${x - 9},-92 C${x - 10},-60 ${x - 8},-30 ${x - 9},-6 C${x - 9},1 ${x + 12},1 ${x + 11},-6 C${x + 9},-30 ${x + 9},-60 ${x + 9},-92Z`, c);
  const body = sit
    ? sh('M-40,-60 C-58,-110 -10,-160 50,-150 C80,-140 80,-90 70,-50 C60,-10 20,0 -20,-2 C-50,-4 -55,-30 -40,-60Z', C)
    : sh('M-72,-112 C-74,-142 -30,-152 22,-150 C58,-148 76,-132 74,-106 C72,-80 52,-70 22,-70 C-20,-70 -56,-72 -68,-84 C-74,-92 -72,-102 -72,-112Z', C);
  return [
    sh(sit ? 'M-36,-30 C-70,-34 -90,-60 -86,-84 C-78,-70 -62,-52 -34,-46Z' : (mood === 'sad' ? 'M-68,-104 C-92,-96 -104,-72 -110,-50 C-100,-58 -88,-80 -66,-92Z' : 'M-68,-110 C-92,-130 -100,-160 -94,-180 C-84,-166 -78,-140 -62,-120Z'), C),
    sit ? '' : leg(-44, '#a87648') + leg(40, '#a87648'),
    body,
    sit ? wash('M24,-128 C48,-116 54,-76 44,-46 C34,-70 28,-100 24,-128Z', L, 0.9) : wash('M-50,-82 C-10,-72 30,-72 62,-84 C40,-74 0,-70 -50,-82Z', L, 0.9),
    sit ? sh('M-38,-24 C-50,-8 -40,2 -14,0 C2,-2 4,-14 -8,-20Z', C) + sh('M30,-110 C28,-70 30,-30 28,-8 C26,2 52,2 50,-8 C50,-30 52,-70 56,-104Z', C) : leg(-60, C) + leg(56, C),
    at(sit ? -20 : 0, sit ? -30 : 0, 1, false, [
      sh(ell(88, -150, 40, 36), C),
      sh('M104,-150 C120,-152 140,-146 146,-134 C150,-122 140,-112 126,-112 C112,-112 100,-120 98,-132Z', L),
      `<ellipse cx="144" cy="-138" rx="8" ry="6.5" fill="${H}"/>`,
      sh(mood === 'sad' ? 'M64,-176 C46,-166 40,-130 46,-104 C58,-110 70,-136 76,-164Z' : 'M66,-178 C48,-170 42,-140 48,-118 C60,-124 72,-148 78,-168Z', E),
      eye(104, -160, 5.5, mood),
      mouth === 'open' ? sh('M114,-120 C120,-102 140,-102 142,-118 C134,-114 122,-114 114,-120Z', '#7a2f2a') + wash('M122,-112 C126,-104 136,-104 138,-112Z', '#e8798a', 0.9, 'wc')
        : line(mood === 'sad' ? 'M114,-118 Q126,-122 138,-118' : 'M114,-121 Q127,-110 140,-120', { w: 2.2 }),
      wash(ell(96, -136, 9, 6), '#f19a8e', 0.45)
    ].join(''))
  ].join('');
}

// ── 고양이 ── (키 약 130)
function cat({ mood = 'normal', mouth, sit } = {}) {
  const C = '#e7944c', L = '#fbe7cf', S = '#b9632a', P = '#f0a8a0';
  const leg = (x, c) => sh(`M${x - 6},-56 C${x - 7},-36 ${x - 6},-14 ${x - 7},-4 C${x - 7},1 ${x + 8},1 ${x + 8},-4 C${x + 6},-14 ${x + 6},-36 ${x + 6},-56Z`, c);
  const tail = mood === 'sad' ? 'M-52,-56 C-80,-50 -92,-30 -96,-8 C-88,-8 -82,-30 -50,-46Z' : 'M-52,-62 C-86,-70 -96,-110 -80,-134 C-70,-140 -66,-132 -72,-124 C-84,-104 -76,-80 -48,-74Z';
  return [
    sh(tail, C),
    sit ? '' : leg(-34, '#cf7d3a') + leg(30, '#cf7d3a'),
    sit ? sh('M-34,-30 C-46,-80 -12,-118 30,-108 C56,-100 58,-60 50,-30 C44,-6 20,0 -6,0 C-28,0 -34,-14 -34,-30Z', C)
      : sh('M-56,-68 C-58,-88 -26,-94 10,-92 C40,-90 56,-80 56,-62 C56,-46 40,-40 14,-40 C-20,-40 -44,-42 -52,-50 C-56,-56 -56,-62 -56,-68Z', C),
    sit ? line('M-10,-96 Q-2,-84 -12,-70', { c: S, w: 3 }) + line('M8,-100 Q16,-88 6,-74', { c: S, w: 3 })
      : line('M-30,-90 Q-24,-78 -32,-66', { c: S, w: 3 }) + line('M-12,-92 Q-6,-80 -14,-66', { c: S, w: 3 }) + line('M6,-92 Q12,-80 4,-66', { c: S, w: 3 }),
    sit ? wash('M14,-90 C34,-80 36,-40 24,-8 C16,-40 14,-70 14,-90Z', L, 0.95) : wash('M-30,-46 C0,-40 30,-42 48,-50 C30,-42 0,-38 -30,-46Z', L, 0.95),
    sit ? sh('M0,-16 C-2,-8 -2,-2 -4,0 L14,0 C14,-6 12,-10 12,-16Z', C) + sh('M26,-16 C28,-8 28,-2 28,0 L44,0 C42,-6 40,-10 38,-16Z', C) : leg(-44, C) + leg(40, C),
    at(sit ? -22 : 0, sit ? -30 : 0, 1, false, [
      sh('M42,-112 L46,-140 L64,-118Z', C), sh('M74,-116 L90,-140 L94,-108Z', C),
      wash('M47,-118 L49,-132 L58,-120Z', P, 0.9, 'wc'), wash('M78,-117 L88,-132 L89,-113Z', P, 0.9, 'wc'),
      sh(ell(70, -96, 30, 26), C),
      line('M60,-120 Q64,-112 58,-106', { c: S, w: 2.6 }), line('M72,-122 Q74,-114 70,-108', { c: S, w: 2.6 }),
      sh(ell(80, -84, 14, 10), L),
      eye(64, -100, 4.4, mood), eye(86, -100, 4.4, mood),
      `<path d="M78,-90 L84,-90 L81,-86Z" fill="#c9605a"/>`,
      mouth === 'open' ? sh('M74,-82 C76,-72 88,-72 89,-82 C84,-80 78,-80 74,-82Z', '#7a2f2a') : line(mood === 'sad' ? 'M74,-79 Q81,-83 88,-79' : 'M75,-82 Q78,-78 81,-82 Q84,-78 87,-82', { w: 2 }),
      line('M92,-86 L112,-90', { w: 1.4, op: 0.6 }), line('M92,-82 L112,-80', { w: 1.4, op: 0.6 }),
      line('M66,-86 L46,-90', { w: 1.4, op: 0.6 }), line('M66,-82 L46,-80', { w: 1.4, op: 0.6 }),
      wash(ell(60, -88, 7, 4.5), '#f19a8e', 0.5), wash(ell(92, -88, 7, 4.5), '#f19a8e', 0.5)
    ].join(''))
  ].join('');
}

// ── 수탉 ── (키 약 160)
function rooster({ mood = 'normal', mouth } = {}) {
  const B = '#c4552f', N = '#e8a93f', T = '#2f5c4a', T2 = '#263238', Y = '#e8b53c', R = '#d8392b';
  return [
    sh('M-30,-80 C-70,-120 -80,-160 -60,-190 C-56,-160 -40,-130 -20,-104Z', T), sh('M-34,-84 C-84,-100 -100,-140 -92,-170 C-80,-140 -60,-112 -30,-96Z', T2),
    sh('M-36,-78 C-80,-80 -98,-110 -100,-136 C-84,-110 -64,-96 -34,-92Z', T),
    line('M-4,-40 L-8,-6 M-8,-6 L-20,0 M-8,-6 L2,0', { c: '#b07d1e', w: 3.4 }), line('M14,-40 L16,-6 M16,-6 L4,0 M16,-6 L28,0', { c: '#b07d1e', w: 3.4 }),
    sh('M-40,-74 C-46,-104 -10,-118 22,-106 C42,-98 52,-74 40,-54 C28,-36 -4,-34 -24,-42 C-38,-48 -38,-62 -40,-74Z', B),
    sh('M-20,-92 C-6,-104 18,-104 30,-92 C20,-80 0,-76 -20,-92Z', '#9c3f22', { op: 0.85 }),
    sh('M14,-104 C10,-130 18,-150 36,-156 C52,-158 60,-144 56,-126 C52,-110 40,-98 28,-94Z', N),
    sh('M30,-162 C28,-176 38,-182 42,-170 C44,-184 56,-184 54,-170 C60,-180 70,-174 62,-160 C54,-154 38,-154 30,-162Z', R),
    mouth === 'open' ? sh('M56,-148 L76,-150 L60,-142Z', Y) + sh('M57,-140 L74,-134 L58,-136Z', Y) : sh('M56,-148 L76,-142 L56,-136Z', Y),
    sh('M50,-132 C56,-126 56,-112 48,-110 C42,-116 44,-126 50,-132Z', R),
    eye(44, -146, 4, mood)
  ].join('');
}

// ── 도둑 ── (키 약 300, 동글동글 우스운 모습)
function robber({ shirt = '#5b7fa6', hat = '#3b3b45', mood = 'normal', arms = 'down', run } = {}) {
  const S = '#f2c9a4';
  const armL = arms === 'up' ? 'M-46,-200 C-70,-230 -80,-262 -76,-290 L-60,-288 C-60,-260 -50,-232 -30,-210Z' : arms === 'eat' ? 'M40,-190 C70,-190 86,-170 96,-150 L84,-140 C74,-158 60,-172 36,-170Z' : 'M-46,-200 C-60,-170 -62,-140 -58,-118 L-44,-120 C-46,-142 -40,-168 -30,-190Z';
  const armR = arms === 'up' ? 'M46,-200 C70,-230 80,-262 76,-290 L60,-288 C60,-260 50,-232 30,-210Z' : 'M46,-200 C60,-170 62,-140 58,-118 L44,-120 C46,-142 40,-168 30,-190Z';
  const legs = run ? 'M-20,-90 C-30,-60 -50,-30 -66,-14 L-50,-2 C-30,-24 -10,-56 0,-84Z M14,-90 C24,-60 40,-30 60,-24 L58,-8 C30,-12 10,-50 2,-84Z' : 'M-30,-90 L-30,-8 L-6,-8 L-6,-90Z M6,-90 L6,-8 L30,-8 L30,-90Z';
  return [
    sh(legs, '#4a4f5c'),
    run ? sh('M-74,-16 L-46,-2 L-50,6 L-80,-6Z', '#2b2622') + sh('M54,-28 L84,-22 L84,-10 L54,-10Z', '#2b2622') : sh('M-36,-10 L-2,-10 L-2,2 L-40,2Z M2,-10 L36,-10 L40,2 L2,2Z', '#2b2622'),
    sh('M-56,-150 C-62,-210 -36,-230 0,-230 C36,-230 62,-210 56,-150 C52,-100 30,-86 0,-86 C-30,-86 -52,-100 -56,-150Z', shirt),
    line('M-54,-170 L54,-170 M-56,-140 L56,-140 M-50,-110 L50,-110', { c: '#ffffff', w: 6, op: 0.55 }),
    sh(armL, shirt), sh(armR, shirt),
    sh(arms === 'up' ? ell(-70, -296, 11, 11) + ell(70, -296, 11, 11) : arms === 'eat' ? ell(92, -146, 11, 11) + ell(54, -116, 11, 11) : ell(-52, -114, 11, 11) + ell(52, -114, 11, 11), S),
    sh(ell(0, -268, 40, 42), S),
    sh('M-46,-286 C-46,-326 46,-326 46,-286 C30,-296 -30,-296 -46,-286Z', hat), sh('M-58,-288 C-30,-298 30,-298 58,-288 C40,-280 -40,-280 -58,-288Z', hat),
    sh('M-30,-268 C-38,-250 -20,-244 0,-252 C20,-244 38,-250 30,-268 C20,-258 -20,-258 -30,-268Z', '#5a3a26'),
    sh(ell(0, -262, 9, 8), '#e8a48a'),
    eye(-15, -280, 4.6, mood), eye(15, -280, 4.6, mood),
    mood === 'wow' ? sh(ell(0, -240, 9, 11), '#6e2a26') : line('M-12,-242 Q0,-234 12,-242', { w: 2.2 }),
    wash(ell(-26, -258, 8, 5), '#f08a80', 0.5), wash(ell(26, -258, 8, 5), '#f08a80', 0.5)
  ].join('');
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
function notes(x, y, s = 1) {
  return at(x, y, s, false, [[0, 0, -12], [70, -40, 10], [140, 10, -6], [40, 70, 14]].map(([dx, dy, r]) =>
    `<g transform="translate(${dx},${dy}) rotate(${r})">${sh(ell(0, 0, 13, 10), '#6a4fa0', { lo: 0.6 })}${line('M12,-2 L12,-48 Q30,-40 32,-26', { c: '#6a4fa0', w: 3.2 })}</g>`).join(''));
}
function mill() {
  return at(170, 560, 1, false, sh('M-70,0 L-50,-220 L50,-220 L70,0Z', '#e9dcc6') + sh('M-60,-220 L0,-290 L60,-220Z', '#a8574a')
    + sh('M-16,0 L-16,-60 C-16,-76 16,-76 16,-60 L16,0Z', '#7a5a3e') + sh(ell(0, -130, 16, 20), '#9cc0d0')
    + `<g transform="translate(0,-230)">${[0, 90, 180, 270].map(r => `<g transform="rotate(${r + 20})">${sh('M-8,0 L-8,-150 L24,-150 L24,-30Z', '#f4ecdc')}</g>`).join('')}${sh(ell(0, 0, 10, 10), '#6a4a34')}</g>`);
}
function fence(y, x0 = 0, x1 = 1200, col = '#b18a5e') {
  let s = sh(`M${x0},${y - 46} L${x1},${y - 52} L${x1},${y - 40} L${x0},${y - 34}Z`, col) + sh(`M${x0},${y - 20} L${x1},${y - 24} L${x1},${y - 12} L${x0},${y - 8}Z`, col);
  for (let x = x0 + 20; x < x1; x += 70) s += sh(`M${x - 8},${y} L${x - 8},${y - 70} L${x},${y - 80} L${x + 8},${y - 70} L${x + 8},${y}Z`, col);
  return s;
}
function houseExt(x, y, s, { lit = true, big } = {}) {
  const wall = '#b69a7c', roof = '#6d3f35', glow = lit ? '#ffd27a' : '#6b6560';
  return at(x, y, s, false, [
    lit ? wash(ell(big ? 120 : 0, -140, 200, 160), '#ffd98a', 0.22) : '',
    sh('M-180,0 L-180,-230 L180,-230 L180,0Z', wall),
    sh('M-210,-220 L0,-380 L210,-220Z', roof),
    sh('M110,-300 L110,-360 L150,-360 L150,-268Z', '#8a5a48'),
    sh('M-140,0 L-140,-130 C-140,-160 -80,-160 -80,-130 L-80,0Z', '#6e4b33'),
    sh('M10,-190 L150,-190 L150,-70 L10,-70Z', glow),
    line('M80,-190 L80,-70 M10,-130 L150,-130', { c: '#5a3a26', w: 5 }),
    sh('M-60,-190 L-20,-190 L-20,-140 L-60,-140Z', glow)
  ].join(''));
}
// 창문 안: 도둑들이 식탁에 둘러앉아 먹는 모습
function interior({ robbers = true, sleepers } = {}) {
  return [
    `<rect width="1200" height="800" fill="#e7c99a" filter="url(#soft)"/>`,
    wash('M0,0 L1200,0 L1200,520 L0,520Z', '#d9b27c', 0.5),
    line('M0,520 L1200,520', { c: '#8a6440', w: 4 }),
    sh('M0,520 L1200,520 L1200,800 L0,800Z', '#a87a4e', { lo: 0.3 }),
    ...[600, 680, 760].map(y => line(`M0,${y} L1200,${y + 6}`, { c: '#86603c', w: 2, op: 0.5 })),
    // 벽난로
    sh('M900,520 L900,250 L1120,250 L1120,520Z', '#b08a6a'), sh('M940,520 L940,360 C940,320 1080,320 1080,360 L1080,520Z', '#3a2a22'),
    sh('M970,520 C960,480 990,440 1010,420 C1020,450 1040,430 1050,410 C1070,450 1070,490 1050,520Z', '#f2a240', { lo: 0.3 }),
    wash('M985,520 C985,490 1005,470 1012,455 C1022,475 1040,480 1036,520Z', '#ffe08a', 0.9, 'wc'),
    sh('M880,250 L1140,250 L1140,226 L880,226Z', '#8a6446'),
    // 창문 (밤)
    sh('M120,140 L360,140 L360,380 L120,380Z', '#2e3f66'), line('M240,140 L240,380 M120,260 L360,260', { c: '#6e4b33', w: 7 }),
    `<circle cx="300" cy="190" r="16" fill="#fbf1c7" opacity="0.9"/>`,
    robbers ? [
      at(300, 640, 0.95, false, robber({ shirt: '#5b7fa6', arms: 'eat', mood: 'happy' })),
      at(720, 640, 0.95, true, robber({ shirt: '#9a5a5a', hat: '#4a3b30', arms: 'eat', mood: 'happy' })),
      at(510, 610, 0.85, false, robber({ shirt: '#5e8a62', hat: '#2f3a3a', arms: 'eat' }))
    ].join('') : '',
    // 식탁과 음식
    sh('M280,560 L760,560 L740,590 L300,590Z', '#8b5e3c'), sh('M320,590 L330,720 L346,720 L340,590Z M700,590 L694,720 L710,720 L720,590Z', '#6b4428'),
    sh(ell(380, 548, 50, 14), '#f3ead8'), sh('M340,548 C340,510 420,510 420,548Z', '#d68a3c'),
    sh(ell(540, 546, 60, 16), '#f3ead8'), sh('M500,546 C500,500 580,500 580,546Z', '#e4b25a'), sh(ell(540, 512, 14, 10), '#c8442f'),
    sh('M640,560 L650,500 L680,500 L690,560Z', '#9cc3d8', { op: 0.8 }),
    sh(ell(690, 548, 36, 12), '#f3ead8'), sh(ell(682, 538, 12, 12), '#d94b3d'), sh(ell(704, 540, 11, 11), '#f0c040'),
    sleepers || ''
  ].join('');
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

// 네 친구 탑 (당나귀 위에 개, 개 위에 고양이, 고양이 위에 수탉)
const tower = (x, y, s, sing) => at(x, y, s, false,
  donkey({ mood: sing ? 'sing' : 'happy', mouth: sing ? 'open' : null })
  + at(-6, -246, 0.86, false, dog({ mood: sing ? 'sing' : 'happy', mouth: sing ? 'open' : null }))
  + at(-14, -370, 0.9, false, cat({ mood: sing ? 'sing' : 'happy', mouth: sing ? 'open' : null }))
  + at(6, -452, 0.82, false, rooster({ mood: 'happy', mouth: sing ? 'open' : null })));

const PAGES = [
  // 0 표지: 네 친구 탑
  () => sky('day') + hills('day') + road('day') + tree(120, 560, 1.1) + tree(1080, 540, 0.9, '#7ea155') + grass(560, 40) + flowers(580, 22) + tower(560, 760, 0.9, false) + notes(820, 220, 0.9),
  // 1 늙은 당나귀와 방앗간
  () => sky('day') + hills('day') + mill() + fence(640, 280, 1200) + grass(600, 30) + at(640, 740, 1, false, donkey({ mood: 'sad' })) + wash('M560,760 C640,745 760,745 880,760', '#3d4a2a', 0.25),
  // 2 길을 나선 당나귀, 지친 개를 만남
  () => sky('day') + hills('day', 430) + road('day') + tree(1040, 520, 0.9) + grass(560, 30) + at(380, 720, 0.95, false, donkey({ mood: 'normal' })) + at(820, 690, 1.05, true, dog({ mood: 'sad', sit: true })),
  // 3 슬픈 고양이 (울타리 앞)
  () => sky('day') + hills('day', 440) + fence(690, 600, 1200, '#a98256') + tree(1100, 600, 0.8) + grass(600, 30) + flowers(640, 12, 9) + at(300, 740, 0.9, false, donkey({ mood: 'normal' })) + at(520, 750, 0.95, false, dog({ mood: 'happy' })) + at(880, 720, 1.1, true, cat({ mood: 'sad', sit: true })),
  // 4 대문 위의 수탉
  () => sky('day') + hills('day', 450) + sh('M800,720 L800,420 L840,420 L840,720Z M1080,720 L1080,420 L1120,420 L1120,720Z', '#a07a52') + sh('M840,470 L1080,470 L1080,500 L840,500Z M840,600 L1080,600 L1080,630 L840,630Z', '#b88f62') + grass(620, 30) + at(960, 470, 1.15, true, rooster({ mood: 'sad', mouth: 'open' })) + at(260, 760, 0.85, false, donkey({ mood: 'normal' })) + at(470, 760, 0.85, false, dog({ mood: 'normal' })) + at(610, 760, 0.95, false, cat({ mood: 'normal' })),
  // 5 넷이 함께 브레멘으로 (노을)
  () => sky('dusk') + hills('dusk', 470) + road('dusk') + tree(1080, 540, 0.9, '#7c8a4a') + grass(600, 26, '#6d7a3a') + at(400, 740, 0.85, false, donkey({ mood: 'happy' })) + at(610, 740, 0.85, false, dog({ mood: 'happy' })) + at(400, 494, 0.85, false, rooster({ mood: 'happy' })) + at(760, 740, 0.95, false, cat({ mood: 'happy' })) + notes(860, 360, 0.7),
  // 6 깜깜한 숲, 멀리 불빛
  () => sky('night') + hills('night', 500) + tree(110, 640, 1.3, null, true) + tree(330, 600, 1.0, null, true) + tree(1100, 650, 1.35, null, true) + houseExt(860, 520, 0.45, { lit: true }) + at(500, 760, 0.8, false, donkey({ mood: 'wow' })) + at(700, 760, 0.8, false, dog({ mood: 'wow' })) + at(510, 552, 0.8, false, cat({ mood: 'wow' })) + at(440, 552, 0.8, false, rooster({ mood: 'wow' })),
  // 7 창문 안 도둑들
  () => interior({ robbers: true }),
  // 8 창문 앞에서 다 함께 음악!
  () => sky('night') + hills('night', 560) + houseExt(1000, 780, 1.25, { lit: true, big: true }) + tower(470, 790, 0.92, true) + notes(150, 200, 1),
  // 9 도둑들이 깜짝 놀라 도망
  () => sky('night') + hills('night', 520) + tree(1160, 640, 1.1, null, true) + houseExt(230, 620, 0.7, { lit: true }) + at(640, 760, 0.9, false, robber({ shirt: '#5b7fa6', arms: 'up', mood: 'wow', run: true })) + at(860, 740, 0.82, false, robber({ shirt: '#9a5a5a', hat: '#4a3b30', arms: 'up', mood: 'wow', run: true })) + at(1040, 730, 0.75, false, robber({ shirt: '#5e8a62', hat: '#2f3a3a', arms: 'up', mood: 'wow', run: true })),
  // 10 맛있게 먹고 코 자요
  () => interior({ robbers: false, sleepers: at(1000, 690, 0.8, false, cat({ mood: 'sleep', sit: true })) + at(700, 760, 0.9, true, dog({ mood: 'sleep', sit: true })) + at(190, 760, 0.8, false, donkey({ mood: 'sleep' })) + at(1010, 228, 0.6, false, rooster({ mood: 'sleep' })) + `<text x="760" y="560" font-size="44" fill="#6a4fa0" opacity="0.8" font-family="serif">z z</text>` }),
  // 11 행복한 브레멘 음악대
  () => sky('day') + hills('day', 480) + houseExt(880, 640, 0.9, { lit: false }) + grass(620, 40) + flowers(640, 26, 3) + at(240, 760, 0.85, false, donkey({ mood: 'sing', mouth: 'open' })) + at(470, 760, 0.85, false, dog({ mood: 'sing', mouth: 'open' })) + at(620, 770, 0.95, false, cat({ mood: 'sing', mouth: 'open' })) + at(1060, 400, 0.9, true, rooster({ mood: 'happy', mouth: 'open' })) + notes(420, 260, 1)
];

fs.mkdirSync(outDir, { recursive: true });
PAGES.forEach((inner, i) => fs.writeFileSync(path.join(outDir, `p${String(i).padStart(2, '0')}.svg`), scene(inner)));
console.log(`그림 ${PAGES.length}장 → ${path.relative(root, outDir)}`);
