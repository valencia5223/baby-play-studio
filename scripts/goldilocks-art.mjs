// 📖 그림 동화책 「곰 세 마리와 골디락스」 그림 만들기 (브레멘 음악대와 같은 수채화 + 잉크 선 그림체의 SVG)
// 실행: node scripts/goldilocks-art.mjs → public/picturebook/goldilocks/p00.svg ~ p11.svg
// 아이용으로 순하게: 곰 가족은 화내지 않고, 골디락스는 깜짝 놀라 도망간다.
// 좌표: 한 장 1200×800. 인물은 발바닥 가운데가 원점, 오른쪽을 본다(flip 이면 왼쪽).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'picturebook', 'goldilocks');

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


// ── 곰 ── (k=1 이면 키 약 330. 아빠 1.2 · 엄마 1.0 · 아기 0.62)
//  shirt: 옷 색 · apron: 앞치마 · arms: 'down' | 'up'(만세) | 'point'(앞을 가리킴) · mood: normal happy sad wow
function bear({ mood = 'normal', shirt = '#5b8bc4', apron, arms = 'down', mouth, tie } = {}) {
  const B = '#a8764c', BL = '#e3c49c', BD = '#7a5233';
  const leg = (x) => sh(`M${x - 24},-84 C${x - 28},-50 ${x - 26},-22 ${x - 26},-12 L${x + 24},-12 C${x + 24},-22 ${x + 28},-50 ${x + 24},-84Z`, B)
    + sh(ell(x + 2, -8, 32, 14), BD, { lo: 0.5 });
  const arm = (side) => {
    const sx = side * 70, y0 = -228;
    if (arms === 'up') return sh(`M${sx - 14},${y0} C${sx + side * 6},${y0 - 40} ${sx + side * 24},${y0 - 70} ${sx + side * 30},${y0 - 92} L${sx + side * 52},${y0 - 84} C${sx + side * 46},${y0 - 52} ${sx + side * 30},${y0 - 18} ${sx + 14},${y0}Z`, B);
    if (arms === 'point' && side > 0) return sh(`M${sx - 12},${y0} C${sx + 30},${y0 - 10} ${sx + 66},${y0 - 24} ${sx + 96},${y0 - 40} L${sx + 104},${y0 - 18} C${sx + 70},${y0 + 4} ${sx + 30},${y0 + 24} ${sx - 12},${y0 + 24}Z`, B);
    return sh(`M${sx - 14},${y0} C${sx + side * 10},${y0 + 30} ${sx + side * 14},${y0 + 70} ${sx + side * 8},${y0 + 100} L${sx + side * 36},${y0 + 100} C${sx + side * 40},${y0 + 66} ${sx + side * 34},${y0 + 30} ${sx + 14},${y0}Z`, B);
  };
  return [
    leg(-32), leg(32),
    arm(-1),
    sh('M-84,-130 C-96,-200 -60,-250 0,-250 C60,-250 96,-200 84,-130 C80,-90 50,-76 0,-76 C-50,-76 -80,-90 -84,-130Z', B),   // 몸
    sh('M-46,-196 C-50,-150 -30,-100 0,-98 C30,-100 50,-150 46,-196 C30,-214 -30,-214 -46,-196Z', BL, { lo: 0.4 }),               // 배
    shirt ? sh('M-80,-124 C-70,-96 -40,-80 0,-80 C40,-80 70,-96 80,-124 L84,-150 L-84,-150Z', shirt, { lo: 0.6 }) : '',
    apron ? sh('M-44,-96 L-52,-204 L52,-204 L44,-96Z', apron, { w: 1.8 }) + `<circle cx="0" cy="-170" r="6" fill="#fff6d8"/>` : '',
    tie ? sh('M-10,-238 L10,-238 L16,-196 L0,-182 L-16,-196Z', tie, { w: 1.6 }) : '',
    arm(1),
    // 머리
    sh(ell(-44, -330, 22, 22), B) + sh(ell(-44, -330, 11, 11), '#d9a0a0', { line: false }),
    sh(ell(54, -330, 22, 22), B) + sh(ell(54, -330, 11, 11), '#d9a0a0', { line: false }),
    sh('M-62,-286 C-70,-340 -24,-376 12,-374 C56,-372 82,-340 76,-290 C70,-252 36,-236 6,-238 C-28,-240 -58,-252 -62,-286Z', B),
    sh(ell(34, -272, 36, 28), BL, { lo: 0.5 }),                                       // 주둥이
    sh(ell(58, -282, 11, 8), '#3b2a22', { line: false }),                             // 코
    eye(8, -304, 7, mood), eye(50, -306, 7, mood),
    wash(ell(-20, -276, 12, 8), '#e8808a', 0.5),
    mouth === 'open' ? sh('M20,-262 C26,-246 50,-246 56,-262 C46,-258 30,-258 20,-262Z', '#a33b45')
      : line(mood === 'sad' ? 'M22,-258 Q38,-266 54,-258' : mood === 'wow' ? 'M30,-258 Q38,-250 46,-258' : 'M20,-262 Q38,-248 56,-262', { w: 2.4 })
  ].join('');
}
const PAPA = (o = {}) => at(0, 0, 1.2, false, bear({ shirt: '#5b8bc4', tie: '#c0392b', ...o }));
const MAMA = (o = {}) => bear({ shirt: '#d98ca0', apron: '#fff2dc', ...o });
const BABY = (o = {}) => at(0, 0, 0.62, false, bear({ shirt: '#e8b949', ...o }));

// ── 골디락스 ── (키 약 250. 금빛 머리 + 파란 원피스 + 빨간 리본)
function goldi({ mood = 'normal', arms = 'down', mouth, run, sleep } = {}) {
  const S = '#f7d6b4', H = '#f0bf45', HD = '#c9922a';
  const leg = (x, kick) => sh(`M${x - 9},-56 L${x - 8 + kick},-14 L${x + 8 + kick},-14 L${x + 9},-56Z`, '#fff8ea', { w: 1.6 }) + sh(`M${x - 12 + kick},-14 L${x + 14 + kick},-14 L${x + 18 + kick},0 L${x - 12 + kick},0Z`, '#a8553a', { w: 1.6 });
  const arm = (side) => {
    const sx = side * 34, y0 = -138;
    if (arms === 'up') return sh(`M${sx - 7},${y0} C${sx + side * 8},${y0 - 24} ${sx + side * 18},${y0 - 44} ${sx + side * 16},${y0 - 66} L${sx + side * 30},${y0 - 66} C${sx + side * 34},${y0 - 40} ${sx + side * 24},${y0 - 18} ${sx + 7},${y0}Z`, S);
    if (arms === 'carry') return sh(`M${sx - 7},${y0} C${sx + 12},${y0 + 8} ${sx + 40},${y0 + 4} ${sx + 54},${y0 - 4} L${sx + 56},${y0 + 12} C${sx + 36},${y0 + 24} ${sx + 6},${y0 + 24} ${sx - 7},${y0 + 14}Z`, S);
    return sh(`M${sx - 7},${y0} C${sx + side * 4},${y0 + 20} ${sx + side * 6},${y0 + 40} ${sx + side * 4},${y0 + 56} L${sx + side * 18},${y0 + 56} C${sx + side * 22},${y0 + 38} ${sx + side * 16},${y0 + 18} ${sx + 7},${y0}Z`, S);
  };
  return [
    leg(-16, run ? -12 : 0), leg(16, run ? 12 : 0),
    sh('M-40,-62 C-54,-90 -34,-140 -22,-156 L22,-156 C34,-140 54,-90 40,-62 C20,-52 -20,-52 -40,-62Z', '#6aa5d8'),   // 원피스
    sh('M-38,-66 C-20,-56 20,-56 38,-66 L36,-58 C16,-48 -16,-48 -36,-58Z', '#fff8ea', { w: 1.2 }),                 // 치맛단
    sh('M-22,-156 L22,-156 L18,-120 L-18,-120Z', '#fff8ea', { w: 1.4 }),                                            // 앞치마
    arm(-1), arm(1),
    // 머리: 뒷머리 → 얼굴 → 앞머리, 양 갈래
    sh('M-44,-196 C-60,-250 -20,-292 24,-290 C62,-288 80,-250 62,-196 C60,-150 50,-130 36,-120 L-40,-120 C-52,-140 -52,-170 -44,-196Z', H),
    sh('M-70,-176 C-84,-160 -80,-130 -64,-118 C-50,-124 -44,-150 -46,-176Z', H) + sh('M62,-176 C76,-160 72,-130 56,-118 C42,-124 36,-150 38,-176Z', H),
    sh('M-40,-200 C-46,-240 -10,-256 20,-252 C50,-248 62,-224 56,-196 C52,-168 30,-154 8,-156 C-18,-158 -38,-172 -40,-200Z', S),
    sh('M-46,-228 C-44,-268 4,-282 36,-270 C62,-260 66,-242 62,-228 C46,-248 10,-248 -4,-240 C-20,-232 -34,-230 -46,-228Z', H),
    line('M-30,-244 C-18,-236 0,-236 10,-228 M6,-250 C14,-240 28,-238 40,-234', { c: HD, w: 2, op: 0.5 }),
    sh('M-50,-250 L-72,-262 L-60,-236Z M-50,-250 L-30,-266 L-36,-240Z', '#d9534f', { w: 1.4 }) + `<circle cx="-50" cy="-248" r="5" fill="#b8352f"/>`,   // 리본
    sleep ? eye(14, -204, 6, 'sleep') + eye(40, -206, 6, 'sleep') : eye(14, -204, 6, mood) + eye(40, -206, 6, mood),
    wash(ell(-6, -184, 11, 7), '#f08f9a', 0.55),
    mouth === 'open' ? sh('M16,-176 C20,-164 38,-164 42,-176 C34,-172 24,-172 16,-176Z', '#a33b45') : line(mood === 'sad' ? 'M18,-172 Q28,-178 38,-172' : 'M16,-176 Q28,-166 40,-176', { w: 2.2 })
  ].join('');
}

// ── 오두막 · 방 · 가구 ──
function cottage({ smoke, door = 'closed', glow } = {}) {
  const W = '#d9a86a', WD = '#a8764c';
  let s = sh('M-170,0 L-170,-190 L170,-190 L170,0Z', W);
  for (let y = -170; y < 0; y += 26) s += line(`M-168,${y} L168,${y + 2}`, { c: WD, w: 2, op: 0.5 });
  s += sh('M70,-260 L70,-330 L116,-330 L116,-230Z', '#b98a6a') + sh('M62,-330 L124,-330 L124,-346 L62,-346Z', WD);
  if (smoke) s += [0, 1, 2].map(i => sh(ell(94 + i * 14, -376 - i * 44, 22 + i * 7, 16 + i * 5), '#f1f3f5', { line: false, op: 0.8 })).join('');
  s += sh('M-204,-180 L0,-320 L204,-180Z', '#8e4f3a');
  s += sh('M-40,0 L-40,-120 C-40,-150 40,-150 40,-120 L40,0Z', door === 'open' ? '#3a2a22' : '#6e4426') + (door === 'open' ? '' : `<circle cx="24" cy="-60" r="5" fill="#e9c766"/>`);
  const win = glow ? '#ffd27a' : '#cfe3f0';
  s += sh('M-130,-150 L-82,-150 L-82,-100 L-130,-100Z', win) + line('M-106,-150 L-106,-100 M-130,-125 L-82,-125', { c: '#fff', w: 4 });
  s += sh('M82,-150 L130,-150 L130,-100 L82,-100Z', win) + line('M106,-150 L106,-100 M82,-125 L130,-125', { c: '#fff', w: 4 });
  s += sh('M-146,-88 L-72,-88 L-72,-76 L-146,-76Z', '#8e5a3a', { w: 1.4 });
  return s;
}
// 방 안: 벽 + 바닥 + 창문 + 양탄자
function room(tone = '#f1dcb8') {
  return `<rect width="1200" height="800" fill="${tone}" filter="url(#soft)"/>`
    + sh('M0,540 L1200,540 L1200,800 L0,800Z', '#c4975f', { lo: 0.25 })
    + [0, 1, 2, 3].map(i => line(`M0,${590 + i * 62} L1200,${590 + i * 62}`, { c: '#8f6a3e', w: 2, op: 0.4 })).join('')
    + sh('M880,120 L1090,120 L1090,330 L880,330Z', '#cfe6f2') + line('M985,120 L985,330 M880,225 L1090,225', { c: '#fff', w: 8 })
    + sh('M860,110 L1110,110 L1110,126 L860,126Z', '#a8764c', { w: 1.6 })
    + sh('M90,150 L230,150 L230,250 L90,250Z', '#e8c98f') + line('M100,175 L220,175 M100,205 L220,205', { c: '#b98a6a', w: 3 });
}
function bowl(x, y, s, o = {}) {   // 죽 그릇 (x,y = 바닥 가운데)
  return at(x, y, s, false, sh('M-46,-40 C-46,0 46,0 46,-40Z', o.c || '#e9a24f') + sh(ell(0, -40, 46, 12), o.empty ? '#f4e4c1' : '#f6dca0') + (o.empty ? '' : sh(ell(0, -42, 38, 8), '#f9ebc2', { line: false, op: 0.8 }))
    + (o.steam ? [-16, 8, 30].map((dx, i) => line(`M${dx},-58 q-10,-18 0,-34 q10,-16 0,-32`, { c: '#9aa5ad', w: 3, op: 0.7 - i * 0.1 })).join('') : '')
    + (o.cold ? line('M-12,-84 L-12,-62 M-23,-73 L-1,-73 M-20,-81 L-4,-65 M-4,-81 L-20,-65', { c: '#5c9bd1', w: 3 }) : ''));
}
function table(x, y, s = 1) {   // 바닥 가운데 x,y
  return at(x, y, s, false, sh('M-190,-150 L190,-150 L190,-128 L-190,-128Z', '#b98552') + sh('M-170,-128 L-150,-128 L-150,0 L-170,0Z', '#9a6a3e') + sh('M150,-128 L170,-128 L170,0 L150,0Z', '#9a6a3e')
    + sh('M-190,-150 L190,-150 L220,-176 L-160,-176Z', '#d4a06a', { lo: 0.5 }));
}
function chair(x, y, s = 1, o = {}) {   // 의자: s 크기, o.broken 부서짐, o.hard 딱딱
  if (o.broken) {
    return at(x, y, s, false, sh('M-60,-10 L40,-30 L50,-10 L-50,10Z', '#c98f5a') + sh('M-80,-60 L-60,-14 L-48,-20 L-66,-66Z', '#a8764c') + sh('M30,-40 L90,-8 L100,-22 L40,-56Z', '#a8764c') + sh('M-20,-84 L30,-120 L40,-104 L-10,-70Z', '#b98552'));
  }
  return at(x, y, s, false, sh('M-50,-110 L-40,-250 L-20,-250 L-26,-110Z', '#a8764c') + sh('M50,-110 L40,-250 L20,-250 L26,-110Z', '#a8764c') + sh('M-46,-250 L46,-250 L44,-200 L-44,-200Z', '#c98f5a')
    + sh('M-62,-112 L62,-112 L62,-92 L-62,-92Z', o.soft ? '#e8a0a0' : '#c98f5a') + sh('M-54,-92 L-44,0 L-30,0 L-36,-92Z', '#a8764c') + sh('M54,-92 L44,0 L30,0 L36,-92Z', '#a8764c'));
}
function bed(x, y, s = 1, o = {}) {   // 침대 (옆모습, 머리가 왼쪽)
  return at(x, y, s, false, sh('M-150,0 L-150,-110 L-130,-110 L-130,-30 L130,-30 L130,0Z', '#8e5a3a') + sh('M-150,-150 L-130,-150 L-130,-30 L-150,-30Z', '#8e5a3a')
    + sh('M-140,-100 C-140,-120 140,-120 140,-100 L140,-40 L-140,-40Z', o.soft ? '#f2c4cb' : '#cfe3f0') + sh(ell(-96, -122, 44, 20), '#ffffff')
    + (o.cover ? sh('M-60,-110 C-40,-134 100,-130 140,-108 L140,-46 L-60,-46Z', o.cover, { lo: 0.5 }) : ''));
}
const sfx2 = (x, y, t, s = 1, c = '#7a4a24', r = -6) => `<text x="${x}" y="${y}" font-size="${56 * s}" font-family="'Jua', 'Gowun Dodum', sans-serif" fill="${c}" opacity="0.88" transform="rotate(${r} ${x} ${y})">${t}</text>`;
const zzz = (x, y, s = 1) => `<g opacity="0.8">${sfx2(x, y, 'Z', 1.1 * s, '#5b6fa0', -8)}${sfx2(x + 44 * s, y - 40 * s, 'z', 0.9 * s, '#5b6fa0', -8)}${sfx2(x + 80 * s, y - 70 * s, 'z', 0.7 * s, '#5b6fa0', -8)}</g>`;
const heartsG = (x, y, s = 1) => at(x, y, s, false, [[0, 0], [60, -40], [120, 10]].map(([dx, dy]) => sh(`M${dx},${dy + 14} C${dx - 22},${dy - 4} ${dx - 14},${dy - 24} ${dx},${dy - 10} C${dx + 14},${dy - 24} ${dx + 22},${dy - 4} ${dx},${dy + 14}Z`, '#f06595', { lo: 0.5 })).join(''));
const feast = (cx, a, b, c) => table(cx, 700, 1.5) + bowl(cx - 175, 468, 1.35, a) + bowl(cx, 468, 1.1, b) + bowl(cx + 150, 468, 0.78, c);
const lying = (x, y, k) => `<g transform="translate(${x},${y}) rotate(-90) scale(${k})">${goldi({ sleep: true, mood: 'sleep' })}</g>`;
const forest = (time = 'day') => sky(time) + hills(time, 470) + tree(90, 600, 1.1) + tree(1110, 590, 1.0) + tree(240, 560, 0.7) + tree(980, 560, 0.7);

const PAGES = [
  // 0 표지: 오두막 앞에 곰 세 마리, 골디락스는 길에서 빼꼼
  () => forest() + road('day') + grass(600, 30) + flowers(640, 18) + at(900, 640, 1.0, false, cottage({ smoke: true })) + at(300, 780, 0.9, false, PAPA({ mood: 'happy' })) + at(460, 780, 0.9, false, MAMA({ mood: 'happy' })) + at(580, 780, 0.9, false, BABY({ mood: 'happy', arms: 'up' })),
  // 1 숲속 작은 집에 사는 곰 세 마리
  () => forest() + grass(600, 30) + flowers(640, 20, 7) + at(300, 700, 1.0, false, cottage({ smoke: true })) + at(640, 790, 0.95, false, PAPA({ mood: 'happy' })) + at(790, 790, 0.95, false, MAMA({ mood: 'happy' })) + at(900, 790, 0.95, false, BABY({ mood: 'happy', arms: 'up' })) + heartsG(700, 250, 0.9),
  // 2 뜨거운 죽 세 그릇
  () => room() + feast(600, { steam: true }, { steam: true }, { steam: true }) + at(130, 800, 0.78, false, PAPA({ mood: 'happy' })) + at(1010, 800, 0.8, true, MAMA({ mood: 'happy' })) + at(1120, 800, 0.8, true, BABY({ mood: 'happy' })) + sfx2(470, 150, '모락모락', 1.1, '#9a6a3e'),
  // 3 산책 가는 곰 세 마리
  () => forest() + road('day') + grass(600, 30) + at(210, 640, 0.7, false, cottage({ smoke: true })) + at(560, 790, 0.85, false, PAPA({ mood: 'happy', arms: 'up' })) + at(740, 790, 0.85, false, MAMA({ mood: 'happy' })) + at(870, 790, 0.85, false, BABY({ mood: 'happy', arms: 'up' })) + sfx2(120, 190, '산책 가자!', 1.0, '#6a8a3a'),
  // 4 똑똑똑 골디락스가 집을 발견
  () => forest() + road('day') + grass(600, 30) + flowers(640, 18, 4) + at(830, 700, 1.1, false, cottage({ smoke: false })) + at(380, 780, 1.0, false, goldi({ mood: 'wow', arms: 'up' })) + sfx2(180, 300, '똑똑똑!', 1.2, '#7a4a24'),
  // 5 살짝 들어가 보니 죽이 세 그릇
  () => room() + feast(680, {}, {}, {}) + at(230, 800, 1.3, false, goldi({ mood: 'wow', arms: 'carry' })) + sfx2(120, 200, '어머!', 1.2, '#c0392b'),
  // 6 죽 맛보기: 뜨거워 / 차가워 / 딱 맞아
  () => room() + feast(560, { steam: true }, { cold: true }, { empty: true }) + at(1000, 800, 1.4, true, goldi({ mood: 'happy', mouth: 'open' })) + sfx2(190, 250, '앗 뜨거!', 0.9, '#c92a2a') + sfx2(430, 250, '으 차가워!', 0.9, '#3b78b8') + sfx2(520, 340, '냠냠 딱 맞아!', 0.9, '#2f8a3a'),
  // 7 의자: 딱딱 / 푹신 / 딱 맞아 → 우지직
  () => room() + chair(220, 790, 1.25, {}) + chair(470, 790, 1.0, { soft: true }) + chair(700, 790, 0.7, { broken: true }) + at(930, 800, 1.2, true, goldi({ mood: 'wow', arms: 'up' })) + sfx2(60, 330, '너무 딱딱!', 0.8, '#7a4a24') + sfx2(360, 380, '너무 푹신!', 0.8, '#c0698a') + sfx2(560, 440, '우지직! 쿵!', 1.0, '#c92a2a'),
  // 8 침대에서 쿨쿨
  () => room('#e8dcc4') + bed(260, 780, 1.3, { cover: '#5b8bc4' }) + bed(620, 780, 1.0, { soft: true, cover: '#d98ca0' }) + bed(940, 780, 0.7, { cover: '#e8b949' }) + lying(1010, 684, 0.5) + zzz(880, 470, 1.0),
  // 9 곰이 돌아와 누가 내 죽을 먹었지?
  () => room() + feast(600, {}, {}, { empty: true }) + at(140, 800, 0.8, false, PAPA({ mood: 'wow', arms: 'point' })) + at(1000, 800, 0.82, true, MAMA({ mood: 'wow' })) + at(1120, 800, 0.8, true, BABY({ mood: 'sad', mouth: 'open' })) + chair(920, 800, 0.4, { broken: true }) + sfx2(240, 300, '누가 내 죽을 먹었지?', 0.8, '#8a4a24') + sfx2(840, 330, '으앙~', 1.0, '#3b78b8'),
  // 10 곰 침대에서 자는 아이
  () => room('#e8dcc4') + bed(600, 780, 1.1, { cover: '#e8b949' }) + lying(650, 640, 0.55) + at(150, 800, 0.8, false, PAPA({ mood: 'wow', arms: 'point' })) + at(300, 800, 0.8, false, MAMA({ mood: 'wow' })) + at(1010, 800, 0.8, true, BABY({ mood: 'wow', arms: 'up' })) + zzz(780, 500, 0.9) + sfx2(300, 400, '누가 자고 있지?', 0.9, '#8a4a24'),
  // 11 깜짝 놀라 도망, 곰 가족은 손 흔들기
  () => forest() + road('day') + grass(600, 30) + flowers(640, 20, 9) + at(850, 700, 1.0, false, cottage({ smoke: true, door: 'open' })) + at(250, 780, 1.0, true, goldi({ mood: 'wow', run: true, arms: 'up' })) + at(600, 790, 0.8, false, PAPA({ mood: 'happy', arms: 'up' })) + at(740, 790, 0.8, false, MAMA({ mood: 'happy', arms: 'up' })) + at(850, 790, 0.8, false, BABY({ mood: 'happy', arms: 'up' })) + sfx2(120, 210, '죄송해요!', 1.2, '#c0392b')
];

fs.mkdirSync(outDir, { recursive: true });
PAGES.forEach((inner, i) => fs.writeFileSync(path.join(outDir, `p${String(i).padStart(2, '0')}.svg`), scene(inner)));
console.log(`그림 ${PAGES.length}장 → ${path.relative(root, outDir)}`);
