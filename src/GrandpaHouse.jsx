// 👴 용인 할아버지 댁 (기흥구 언남동 하마비마을 동일하이빌 2차 · 210동 506호, 42평)
//  고속도로 지도로 슝 → 210동 지하주차장으로 내려가기 → 엘리베이터 5층 → 506호 초인종 → 넓은 집 (현관 · 거실 · 주방 · 할아버지 방)
//  집에는 할아버지와 고양이 둘: 흥민(치즈: 흰 바탕에 연한 주황 무늬) · 스므리(고등어: 회색 줄무늬, 흰 주둥이)
//  고양이는 스스로 돌아다니고(캣타워 · 소파 · 상자 · 침대), 유나가 쓰다듬기 · 낚싯대 · 츄르 · 상자 놀이를 한다
//  화면은 1000×560 무대를 상자 크기에 맞춰 줄여 그린다 (ToyCenter.jsx 와 같은 방식)
import React, { useEffect, useId, useRef, useState } from 'react';
import { Yuna, DadCarSide } from './ToyCenter.jsx';

const JUA = "'Jua', 'Pretendard', sans-serif";
const SW = 1000, SH = 560;
const nowMs = () => performance.now();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CAT_SOUND = { id: 'cat', soundUrl: 'https://assets.mixkit.co/active_storage/sfx/93/93-preview.mp3' };

function useBox(ref) {
  const [s, setS] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setS({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setS({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

// ── 고양이 (옆모습, 오른쪽을 봄 · 발바닥 y=96) ──
const CATS = {
  heungmin: { name: '흥민', base: '#ffffff', patch: '#e6b88a', patch2: '#d49a63', eye: '#a8b84a', nose: '#f2a0ab', line: '#d9cfc4' },
  smuri: { name: '스므리', base: '#8b9095', stripe: '#50555b', muzzle: '#f4f4f2', eye: '#b5b04a', nose: '#b07a78', line: '#5f646a' }
};
function Cat({ kind, pose = 'sit', size = 100 }) {
  const C = CATS[kind], uid = useId().replace(/:/g, ''), tabby = kind === 'smuri';
  const tailC = tabby ? C.base : C.patch;
  const walk = pose === 'walk' || pose === 'jump', sleep = pose === 'sleep', sit = pose === 'sit' || pose === 'box';
  const lie = pose === 'loaf' || sleep;
  const headAt = sit ? [70, 30] : lie ? [92, 60] : pose === 'eat' ? [104, 66] : [98, 40];
  const headRot = pose === 'eat' ? 24 : 0;
  // 몸통 모양 (자세별)
  const bodyEl = sit ? <><ellipse cx="58" cy="78" rx="27" ry="18" /><ellipse cx="64" cy="58" rx="19" ry="26" /></>
    : lie ? <ellipse cx="60" cy="76" rx="40" ry="20" />
      : <ellipse cx="57" cy="58" rx="37" ry="19" />;
  const legs = (!sit && !lie) ? [[30, 'a'], [42, 'b'], [76, 'b'], [87, 'a']] : [];
  return (
    <svg width={size} height={size * 0.77} viewBox="0 0 130 100" style={{ overflow: 'visible', display: 'block' }}>
      <defs><clipPath id={'b' + uid}>{bodyEl}</clipPath><clipPath id={'h' + uid}><circle cx="0" cy="0" r="19" /></clipPath></defs>
      {/* 꼬리 */}
      {sit ? <path d="M40 92 Q70 102 98 90" stroke={tailC} strokeWidth="9" fill="none" strokeLinecap="round" />
        : lie ? <path d="M26 84 Q30 100 70 96" stroke={tailC} strokeWidth="9" fill="none" strokeLinecap="round" />
          : <path d="M24 56 Q2 48 10 16" stroke={tailC} strokeWidth="9" fill="none" strokeLinecap="round" className={walk ? 'ygTail' : undefined} />}
      {tabby && !sit && !lie && [[10, 22], [6, 34], [12, 46]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.4" fill={C.stripe} />)}
      {/* 다리 (걸을 때 번갈아 앞뒤로) */}
      {legs.map(([x, ph]) => <g key={x} className={walk ? 'ygLeg' + ph : undefined} style={{ transformOrigin: `${x + 4}px 64px` }}><rect x={x} y="62" width="9" height="34" rx="4.5" fill={C.base} stroke={C.line} strokeWidth="1" /></g>)}
      {sit && <><rect x="66" y="62" width="9" height="34" rx="4.5" fill={tabby ? C.muzzle : C.base} /><rect x="76" y="62" width="9" height="34" rx="4.5" fill={tabby ? C.muzzle : C.base} /></>}
      {/* 몸통 + 무늬 */}
      <g fill={C.base} stroke={C.line} strokeWidth="1.2">{bodyEl}</g>
      <g clipPath={`url(#b${uid})`}>
        {kind === 'heungmin' && <><ellipse cx={sit ? 52 : 50} cy={sit ? 62 : 46} rx={sit ? 26 : 34} ry={sit ? 20 : 15} fill={C.patch} /><ellipse cx={sit ? 44 : 32} cy={sit ? 74 : 52} rx="12" ry="9" fill={C.patch2} opacity="0.55" /></>}
        {tabby && <>{[22, 34, 46, 58, 70, 82, 94].map(x => <path key={x} d={`M${x} 34 Q${x + 5} 52 ${x - 2} 70`} stroke={C.stripe} strokeWidth="5" fill="none" />)}
          {sit && <ellipse cx="74" cy="60" rx="10" ry="18" fill={C.muzzle} />}</>}
      </g>
      {/* 머리 */}
      <g transform={`translate(${headAt[0]} ${headAt[1]}) rotate(${headRot})`}>
        <polygon points="-16,-7 -12,-28 -1,-15" fill={kind === 'heungmin' ? C.patch : C.base} stroke={C.line} strokeWidth="1" />
        <polygon points="3,-16 13,-28 17,-6" fill={kind === 'heungmin' ? C.patch : C.base} stroke={C.line} strokeWidth="1" />
        <polygon points="-12,-11 -11,-22 -5,-15" fill="#f7b6be" /><polygon points="6,-15 12,-22 13,-10" fill="#f7b6be" />
        <circle r="19" fill={C.base} stroke={C.line} strokeWidth="1.2" />
        <g clipPath={`url(#h${uid})`}>
          {kind === 'heungmin' && <><rect x="-20" y="-20" width="40" height="13" fill={C.patch} /><polygon points="1,-8 -4,-20 6,-20" fill={C.base} /><circle cx="-14" cy="-4" r="7" fill={C.patch} /></>}
          {tabby && <>{[-8, 0, 8].map(x => <path key={x} d={`M${x} -19 L${x + 1} -10`} stroke={C.stripe} strokeWidth="3.4" />)}<path d="M-19 2 Q-12 0 -9 4" stroke={C.stripe} strokeWidth="3" fill="none" /><ellipse cx="10" cy="9" rx="11" ry="8" fill={C.muzzle} /></>}
        </g>
        {sleep ? <><path d="M-1 0 Q3 3 7 0" stroke="#333" strokeWidth="2" fill="none" /><path d="M10 0 Q14 3 18 0" stroke="#333" strokeWidth="2" fill="none" /></>
          : <><ellipse cx="3" cy="-1" rx="4.6" ry="5.2" fill={C.eye} /><ellipse cx="14" cy="-1" rx="4.2" ry="5" fill={C.eye} /><ellipse cx="4" cy="-1" rx="1.4" ry="4" fill="#1b1b1b" /><ellipse cx="15" cy="-1" rx="1.3" ry="3.8" fill="#1b1b1b" /><circle cx="2" cy="-3" r="1.2" fill="#fff" /><circle cx="13" cy="-3" r="1.1" fill="#fff" /></>}
        <path d="M17 6 L22 5 L20 9 Z" fill={C.nose} />
        <path d="M20 9 Q19 13 15 13 M20 9 Q22 13 25 12" stroke="#6b5a55" strokeWidth="1.2" fill="none" />
        <path d="M18 9 L34 5 M18 11 L34 12" stroke="#bbb" strokeWidth="0.9" />
      </g>
    </svg>
  );
}

// ── 할아버지 (앞모습, 69세: 숱 많은 희끗희끗한 회색 머리 · 안경 · 갈색 카디건) ──
function Grandpa({ size = 120, wave, style }) {
  return (
    <svg width={size} height={size * 1.75} viewBox="0 0 120 210" style={{ position: 'absolute', overflow: 'visible', ...style }}>
      <path d={wave ? 'M30 86 L8 50' : 'M30 86 L18 140'} stroke="#8d6e63" strokeWidth="15" strokeLinecap="round" />
      <path d={wave ? 'M90 86 L112 50' : 'M90 86 L102 140'} stroke="#8d6e63" strokeWidth="15" strokeLinecap="round" />
      <circle cx={wave ? 8 : 18} cy={wave ? 46 : 144} r="8" fill="#f1c9a5" /><circle cx={wave ? 112 : 102} cy={wave ? 46 : 144} r="8" fill="#f1c9a5" />
      <rect x="40" y="140" width="17" height="56" rx="6" fill="#5f6368" /><rect x="63" y="140" width="17" height="56" rx="6" fill="#5f6368" />
      <ellipse cx="48" cy="200" rx="13" ry="6" fill="#3b3b3b" /><ellipse cx="72" cy="200" rx="13" ry="6" fill="#3b3b3b" />
      <path d="M30 78 Q60 68 90 78 L94 146 L26 146 Z" fill="#8d6e63" />
      <path d="M50 74 L60 98 L70 74 Z" fill="#f8f9fa" /><line x1="60" y1="98" x2="60" y2="146" stroke="#6d4c41" strokeWidth="2" />
      {[108, 122, 136].map(y => <circle key={y} cx="64" cy={y} r="2.2" fill="#5d4037" />)}
      <rect x="53" y="62" width="14" height="12" fill="#f1c9a5" />
      <circle cx="34" cy="42" r="6" fill="#f1c9a5" /><circle cx="86" cy="42" r="6" fill="#f1c9a5" />
      <circle cx="60" cy="40" r="26" fill="#f1c9a5" />
      <path d="M33 42 Q29 10 60 10 Q91 10 87 42 Q84 30 76 24 Q62 30 44 24 Q36 30 33 42 Z" fill="#5f6266" />
      <path d="M40 20 Q52 14 62 16 M64 14 Q76 14 82 24 M38 30 Q40 22 46 20" stroke="#a7abb0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M43 31 L54 30 M66 30 L77 31" stroke="#3d4045" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="49" cy="40" r="8" fill="rgba(255,255,255,0.35)" stroke="#495057" strokeWidth="2.6" /><circle cx="71" cy="40" r="8" fill="rgba(255,255,255,0.35)" stroke="#495057" strokeWidth="2.6" /><path d="M57 40 L63 40" stroke="#495057" strokeWidth="2.4" />
      <circle cx="49" cy="41" r="2.4" fill="#222" /><circle cx="71" cy="41" r="2.4" fill="#222" />
      <path d="M50 54 Q60 61 70 54" stroke="#a0524c" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <circle cx="40" cy="50" r="4" fill="#ffadad" opacity="0.5" /><circle cx="80" cy="50" r="4" fill="#ffadad" opacity="0.5" />
    </svg>
  );
}

// ── 고속도로 지도 (실제 경도 · 위도를 줄여서): 군포 → 의왕 → 수원 → 신갈 → 용인 언남동 ──
const LL = ([lon, lat]) => [50 + (lon - 126.9) * 88.6 * 39, 120 + (37.36 - lat) * 111 * 39];
const TRIP = [[126.9265, 37.3437], [126.95, 37.336], [126.982, 37.322], [127.01, 37.307], [127.045, 37.293], [127.08, 37.285], [127.106, 37.282], [127.118, 37.287], [127.1276, 37.2928]].map(LL);
const PLACES = [['군포 우리 집', [126.9265, 37.3437], '🏠', -60, -34], ['의왕', [126.9683, 37.3447], '', 0, -14], ['수원', [127.01, 37.275], '', 0, 0], ['구성역', [127.1058, 37.2989], '🚉', -10, -40], ['용인 할아버지 댁', [127.1276, 37.2928], 'gp', 0, -46]];
function GpHead({ x, y, r = 20 }) {   // 지도 위 할아버지 얼굴 (Grandpa 와 같은 머리 · 안경)
  return (
    <g transform={`translate(${x} ${y}) scale(${r / 26})`}>
      <circle r="30" fill="#fff" stroke="#2b8a3e" strokeWidth="3" />
      <circle r="22" fill="#f1c9a5" />
      <path d="M-23 4 Q-27 -26 0 -26 Q27 -26 23 4 Q20 -8 12 -14 Q0 -8 -14 -14 Q-20 -8 -23 4 Z" fill="#5f6266" />
      <path d="M-16 -18 Q-4 -22 6 -20" stroke="#a7abb0" strokeWidth="2" fill="none" />
      <circle cx="-8" cy="0" r="6.5" fill="none" stroke="#495057" strokeWidth="2.4" /><circle cx="8" cy="0" r="6.5" fill="none" stroke="#495057" strokeWidth="2.4" />
      <circle cx="-8" cy="1" r="2" fill="#222" /><circle cx="8" cy="1" r="2" fill="#222" />
      <path d="M-8 12 Q0 18 8 12" stroke="#a0524c" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  );
}
function TripMap({ k }) {
  const cum = [0]; for (let i = 1; i < TRIP.length; i++) cum.push(cum[i - 1] + Math.hypot(TRIP[i][0] - TRIP[i - 1][0], TRIP[i][1] - TRIP[i - 1][1]));
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, s = cum[cum.length - 1] * e;
  let m = 0; while (m < cum.length - 2 && cum[m + 1] < s) m++;
  const f = (s - cum[m]) / ((cum[m + 1] - cum[m]) || 1), cx = TRIP[m][0] + (TRIP[m + 1][0] - TRIP[m][0]) * f, cy = TRIP[m][1] + (TRIP[m + 1][1] - TRIP[m][1]) * f;
  const d = TRIP.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ position: 'absolute', inset: 0 }}>
      <rect width={SW} height={SH} fill="#e9f5db" />
      {[[180, 330, 60], [560, 150, 70], [760, 470, 55], [360, 470, 50], [880, 200, 45]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r * 1.6} ry={r} fill="#d3ecc0" />)}
      {[[230, 410], [640, 90], [470, 250], [900, 330], [120, 470]].map(([x, y], i) => <text key={i} x={x} y={y} fontSize="34">⛰️</text>)}
      <path d="M0 250 Q300 200 520 300 T1000 360" stroke="#ced4da" strokeWidth="14" fill="none" />
      <path d={d} stroke="#adb5bd" strokeWidth="22" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke="rgba(255,111,165,0.9)" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14 10" />
      <g transform="translate(560 220)"><rect x="-70" y="-24" width="140" height="44" rx="8" fill="#2b8a3e" stroke="#fff" strokeWidth="3" /><text x="0" y="6" textAnchor="middle" fontFamily={JUA} fontSize="22" fill="#fff">↘ 용인 · 신갈</text></g>
      {PLACES.map(([n, ll, em, dx, dy]) => { const [x, y] = LL(ll); return <g key={n}>{em === 'gp' ? <GpHead x={x + dx} y={y + dy - 12} /> : em ? <text x={x + dx} y={y + dy} fontSize="40" textAnchor="middle">{em}</text> : <circle cx={x} cy={y} r="7" fill="#868e96" />}<text x={x + (em ? dx : 0)} y={y + (em ? dy + 30 : 30)} textAnchor="middle" fontFamily={JUA} fontSize="22" fill="#495057" stroke="#fff" strokeWidth="5" paintOrder="stroke">{n}</text></g>; })}
      <circle cx={cx} cy={cy} r="24" fill="#fff" stroke="#e8590c" strokeWidth="3" /><text x={cx} y={cy + 10} fontSize="28" textAnchor="middle">🚗</text>
      <text x={SW / 2} y="56" textAnchor="middle" fontFamily={JUA} fontSize="34" fill="#e8590c" stroke="#fff" strokeWidth="6" paintOrder="stroke">슝~ 용인 할아버지 댁으로!</text>
    </svg>
  );
}

// ── 집 안 (옆으로 긴 넓은 집, 42평) ──
const PW = 2800, FLOOR_Y = 250;
const ROOMS = [['현관', 0, 320, '#efe6d8'], ['거실', 320, 1560, '#fbf6ee'], ['주방', 1560, 2160, '#f3f5f7'], ['할아버지 방', 2160, PW, '#eef4f8']];
// 고양이가 올라가 쉬는 곳: up = 뛰어올라야 함(base = 아래에서 뛰는 자리), z = 그릴 순서, sc = 크기 기준 y
const SPOTS = {
  tower: { up: true, x: 1130, y: 112, base: [1130, 420], z: 425, sc: 420 },
  sofa: { up: true, x: 905, y: 330, base: [905, 425], z: 397, sc: 405 },
  bed: { up: true, x: 2540, y: 318, base: [2540, 460], z: 431, sc: 440 },
  box: { x: 470, y: 486, z: 491, sc: 486 }
};
const ITEMS = [
  { id: 'grandpa', fx: 760, fy: 440 },
  { id: 'wand', label: '낚싯대', x: 985, y: 372, w: 80, h: 80, fx: 960, fy: 460 },
  { id: 'tower', label: '캣타워', x: 1060, y: 96, w: 140, h: 330, fx: 1190, fy: 455 },
  { id: 'box', label: '상자', x: 400, y: 430, w: 140, h: 62, fx: 380, fy: 520 },
  { id: 'snack', label: '츄르', x: 1730, y: 420, w: 170, h: 70, fx: 1910, fy: 500 },
  { id: 'fridge', label: '냉장고', x: 1585, y: 50, w: 135, h: 300, fx: 1650, fy: 440 },
  { id: 'tv', label: 'TV', x: 1270, y: 82, w: 230, h: 150, fx: 1385, fy: 440 }
];
const ysOf = (y) => 0.62 + (y - 300) / 260 * 0.45;

export default function GrandpaHouse({ audio, say, VOICE, onLeave }) {
  const boxRef = useRef(null), worldRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const sc = w && h ? Math.min(w / SW, h / SH) : 1;
  const [scene, setScene] = useState('trip');     // trip → ramp → park → hall → house
  const [tripK, setTripK] = useState(0);
  const [ramp, setRamp] = useState(0);
  const [elev, setElev] = useState({ walk: 0, open: 0, inside: false, floor: 'B1', panel: false, going: false });
  const [hall, setHall] = useState({ walk: 0, bell: false, open: false });
  const [yu, setYu] = useState({ x: 200, y: 480, dur: 0 });
  const [walking, setWalking] = useState(false);
  const [reach, setReach] = useState(false);
  const [hug, setHug] = useState(false);
  const [wand, setWand] = useState(false);
  const [fridge, setFridge] = useState(false);
  const [tv, setTv] = useState(false);
  const [pops, setPops] = useState([]);
  const [hint, setHint] = useState('');
  const [, setTick] = useState(0);
  const busy = useRef(false), wrongTaps = useRef(0);
  const timers = useRef([]), alive = useRef(true), sayT = useRef({}), popK = useRef(0), walkId = useRef(0);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(id); };
  const sayK = (k, line, gap = 3500) => { const now = nowMs(); if (now - (sayT.current[k] || -1e9) < gap) return; sayT.current[k] = now; say(line); };
  const pop = (emoji, x, y) => { const k = ++popK.current; setPops(p => [...p, { k, emoji, x, y }]); later(() => setPops(p => p.filter(q => q.k !== k)), 1100); };
  const meow = () => { try { audio.playItemSound(CAT_SOUND); } catch { /* 소리 없어도 됨 */ } };
  const purr = () => { for (let i = 0; i < 6; i++) later(() => audio.playNoise(0.16, 0.12, 140, 0.6), i * 230); };

  // ── 고양이 (ref 에 자리 · 자세, 바뀔 때마다 다시 그림) ──
  const cats = useRef({
    heungmin: { x: 300, y: 505, face: 1, pose: 'sit', dur: 0, spot: null, next: 0, lock: 0 },
    smuri: { x: SPOTS.tower.x, y: SPOTS.tower.y, face: -1, pose: 'sleep', dur: 0, spot: 'tower', next: 0, lock: 0 }
  });
  const catT = useRef({ heungmin: [], smuri: [] });
  const cLater = (id, fn, ms) => { const t = setTimeout(() => { if (alive.current) fn(); }, ms); catT.current[id].push(t); };
  const cancelCat = (id) => { catT.current[id].forEach(clearTimeout); catT.current[id] = []; };
  const setCat = (id, patch) => { Object.assign(cats.current[id], patch); setTick(t => t + 1); };
  // 고양이를 (x, y) 또는 spot 으로: 높은 곳에 있으면 먼저 뛰어내리고, 높은 곳으로 가면 아래에서 뛰어오른다
  const goCat = (id, x, y, { spot = null, pose = 'sit', speed = 120, then } = {}) => {
    cancelCat(id); const c = cats.current[id], steps = [];
    if (c.spot && SPOTS[c.spot].up) { const b = SPOTS[c.spot].base; steps.push({ x: b[0], y: b[1], dur: 0.45 }); }
    const sp = spot && SPOTS[spot];
    steps.push({ x: sp ? (sp.up ? sp.base[0] : sp.x) : x, y: sp ? (sp.up ? sp.base[1] : sp.y) : y, walk: true });
    if (sp && sp.up) steps.push({ x: sp.x, y: sp.y, dur: 0.45 });
    let px = c.x, py = c.y, tA = 0;
    steps.forEach((st, i) => {
      const d = Math.hypot(st.x - px, st.y - py), dur = st.walk ? clamp(d / speed, 0.15, 9) : st.dur, last = i === steps.length - 1;
      const face = Math.abs(st.x - px) > 4 ? Math.sign(st.x - px) : null;
      cLater(id, () => setCat(id, { x: st.x, y: st.y, dur, pose: st.walk ? (d > 4 ? 'walk' : 'sit') : 'jump', ...(face ? { face } : {}), spot: last ? spot : (st.walk ? null : cats.current[id].spot) }), tA);
      px = st.x; py = st.y; tA += dur * 1000 + 40;
    });
    cLater(id, () => { setCat(id, { pose, dur: 0 }); if (then) then(); }, tA);
    return tA;
  };
  // 혼자 놀기: 쉬다가 · 돌아다니다가 · 좋아하는 곳으로
  useEffect(() => {
    if (scene !== 'house') return undefined;
    const iv = setInterval(() => {
      const now = nowMs();
      Object.keys(cats.current).forEach(id => {
        const c = cats.current[id]; if (now < c.next || now < c.lock) return;
        const other = cats.current[id === 'heungmin' ? 'smuri' : 'heungmin'], r = Math.random();
        if (r < 0.35) { setCat(id, { pose: Math.random() < 0.5 ? 'loaf' : Math.random() < 0.5 ? 'sleep' : 'sit' }); c.next = now + 5000 + Math.random() * 6000; return; }
        if (r < 0.75) { const t = goCat(id, 300 + Math.random() * 2380, 340 + Math.random() * 200, { pose: Math.random() < 0.6 ? 'sit' : 'loaf' }); c.next = now + t + 2500 + Math.random() * 3000; return; }
        const free = Object.keys(SPOTS).filter(k => other.spot !== k && c.spot !== k), k = free[Math.floor(Math.random() * free.length)];
        const t = goCat(id, 0, 0, { spot: k, pose: k === 'box' ? 'box' : Math.random() < 0.6 ? 'sleep' : 'loaf' }); c.next = now + t + 7000 + Math.random() * 5000;
      });
    }, 600);
    return () => clearInterval(iv);
  }, [scene]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 차례대로: 고속도로 → 지하주차장 → 엘리베이터 ──
  useEffect(() => {
    alive.current = true;
    const tm = timers.current, ct = catT.current;
    say(VOICE.ygTrip());
    const t0 = nowMs(); let raf = 0;
    const step = () => { const k = Math.min(1, (nowMs() - t0) / 5200); setTripK(k); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    later(() => { setScene('ramp'); say(VOICE.ygArrive()); audio.playFreq(330, 'square', 0.15, 0.12); }, 5800);
    later(() => setRamp(1), 6000);
    later(() => setRamp(2), 8400);
    later(() => { setScene('park'); say(VOICE.ygElev()); }, 10900);
    later(() => setElev(e => ({ ...e, walk: 1 })), 11400);
    later(() => { setElev(e => ({ ...e, open: 1 })); audio.playFreq(1046, 'sine', 0.3, 0.2); }, 13500);
    later(() => setElev(e => ({ ...e, inside: true, panel: true })), 14100);
    later(() => setHint('5층 버튼을 콕!'), 14100);
    return () => { alive.current = false; cancelAnimationFrame(raf); tm.forEach(clearTimeout); Object.values(ct).forEach(a => a.forEach(clearTimeout)); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const pressFloor = (n) => {
    if (elev.going) return;
    if (n !== 5 && wrongTaps.current < 2) { wrongTaps.current++; audio.playFreq(330, 'sine', 0.15, 0.2); setHint('할아버지 댁은 5층! 반짝이는 5를 콕!'); return; }
    audio.playFreq(1200, 'sine', 0.08, 0.2); setHint(''); setElev(e => ({ ...e, going: true, panel: false, open: 0 }));
    ['1', '2', '3', '4', '5'].forEach((f, i) => later(() => setElev(e => ({ ...e, floor: f })), 900 + i * 650));
    later(() => { audio.playFreq(1046, 'sine', 0.35, 0.3); later(() => audio.playFreq(784, 'sine', 0.5, 0.3), 220); }, 4300);
    later(() => { setScene('hall'); say(VOICE.ygFloor()); setHint('초인종을 콕!'); }, 5000);
    later(() => setHall(hh => ({ ...hh, walk: 1 })), 5400);
  };
  const ring = () => {
    if (hall.bell) return;
    setHall(hh => ({ ...hh, bell: true })); setHint('');
    audio.playFreq(784, 'sine', 0.6, 0.35); later(() => audio.playFreq(622, 'sine', 0.9, 0.35), 500);
    later(() => { audio.playNoise(0.2, 0.25, 600, 0.8); setHall(hh => ({ ...hh, open: true })); meow(); }, 1600);
    later(() => say(VOICE.ygOpen()), 2000);
    later(() => { setScene('house'); setYu({ x: 200, y: 480, dur: 0 }); setHint('바닥을 누르면 걸어가요 · 고양이를 콕!'); say(VOICE.ygHouseIn()); }, 5600);
  };

  // ── 집 안: 걷기 · 누르기 ──
  const walkYu = (x, y, then) => {
    const wid = ++walkId.current, d = Math.hypot(x - yu.x, y - yu.y), dur = Math.max(0.25, Math.min(3.4, d / 330));
    setYu({ x, y, dur }); setWalking(d > 8); if (d > 8) audio.playFreq(600, 'sine', 0.06, 0.1);
    later(() => { if (walkId.current !== wid) return; setWalking(false); then(); }, dur * 1000 + 80);
  };
  const camX = clamp(yu.x - SW / 2, 0, PW - SW);
  const tapFloor = (e) => {
    if (busy.current || !worldRef.current) return;
    const r = worldRef.current.getBoundingClientRect();
    walkYu(clamp((e.clientX - r.left) / r.width * PW, 60, PW - 60), clamp((e.clientY - r.top) / r.height * SH, 340, 548), () => {});
  };
  const petCat = (id, e) => {
    e.stopPropagation(); if (busy.current) return;
    const c = cats.current[id], fy = c.spot && SPOTS[c.spot].up ? SPOTS[c.spot].base[1] + 20 : clamp(c.y + 6, 340, 548);
    c.lock = nowMs() + 9000; cancelCat(id); setCat(id, { pose: c.pose === 'walk' ? 'sit' : c.pose, dur: 0 });
    const side = c.x > yu.x ? -1 : 1, tx = clamp(c.x + side * 75, 60, PW - 60);
    walkYu(tx, fy, () => {
      const cc = cats.current[id];
      if (cc.spot && SPOTS[cc.spot].up) goCat(id, cc.x, fy - 8, { pose: 'sit' });   // 높은 곳에 있으면 유나 옆으로 내려와서
      setReach(true); meow(); purr(); say(VOICE.ygPet(id)); setCat(id, { face: -side });
      if (!cc.spot || !SPOTS[cc.spot].up) setCat(id, { pose: cc.spot === 'box' ? 'box' : 'sit' });
      for (let k = 0; k < 4; k++) later(() => pop('💗', cc.x - camX + (Math.random() - 0.5) * 50, cc.y - 110), k * 180);
      later(() => setReach(false), 1300);
      cats.current[id].lock = nowMs() + 4000; cats.current[id].next = nowMs() + 4000;
    });
  };
  const allCats = (fn) => Object.keys(cats.current).forEach(fn);
  const goItem = (it, e) => {
    e.stopPropagation(); if (busy.current) return;
    walkYu(it.fx, it.fy, () => {
      if (it.id === 'grandpa') {
        setHug(true); setReach(true); sayK('gp', VOICE.ygGrandpa()); audio.playPopSound();
        for (let k = 0; k < 5; k++) later(() => pop(['💗', '🤗', '💗'][k % 3], 700 - camX + (Math.random() - 0.5) * 90, 230), k * 160);
        later(() => { setHug(false); setReach(false); }, 2200);
      } else if (it.id === 'wand') {   // 낚싯대: 두 고양이가 와서 폴짝폴짝
        busy.current = true; setWand(true); setReach(true); sayK('wand', VOICE.ygWand(), 6000);
        allCats((id, i) => { cats.current[id].lock = nowMs() + 7000; goCat(id, it.fx + (i ? -105 : 110), clamp(it.fy + (i ? -30 : 25), 340, 548), { speed: 260, pose: 'jump' }); });
        for (let k = 0; k < 8; k++) later(() => audio.playFreq(700 + (k % 3) * 150, 'triangle', 0.08, 0.12), 600 + k * 450);
        later(() => { setWand(false); setReach(false); busy.current = false; allCats(id => setCat(id, { pose: 'sit' })); }, 5200);
      } else if (it.id === 'snack') {   // 츄르: 밥그릇 앞으로 와서 냠냠
        busy.current = true; setReach(true); sayK('snack', VOICE.ygSnack(), 6000); audio.playNoise(0.15, 0.2, 1500, 0.7);
        allCats((id, i) => { cats.current[id].lock = nowMs() + 8000; goCat(id, i ? 1772 : 1850, i ? 470 : 500, { speed: 260, pose: 'eat' }); });
        for (let k = 0; k < 6; k++) later(() => { audio.playFreq(300 + (k % 2) * 60, 'sine', 0.06, 0.15); pop('😋', 1810 - camX, 330); }, 2200 + k * 400);
        later(() => { setReach(false); busy.current = false; }, 2000);
      } else if (it.id === 'box') {   // 상자: 가까운 고양이가 쏙
        const b = cats.current.heungmin.spot === 'box' || cats.current.smuri.spot === 'box';
        sayK('box', VOICE.ygBox(), 4000); audio.playNoise(0.2, 0.2, 400, 0.6);
        if (!b) { const id = Math.abs(cats.current.heungmin.x - 470) < Math.abs(cats.current.smuri.x - 470) ? 'heungmin' : 'smuri'; cats.current[id].lock = nowMs() + 9000; goCat(id, 0, 0, { spot: 'box', pose: 'box', speed: 220, then: meow }); }
        else { meow(); pop('📦', 470 - camX, 360); }
      } else if (it.id === 'tower') {   // 캣타워: 한 마리가 꼭대기로 올라가 낮잠
        sayK('tower', VOICE.ygTower(), 5000);
        if (cats.current.smuri.spot !== 'tower' && cats.current.heungmin.spot !== 'tower') { const id = Math.random() < 0.5 ? 'heungmin' : 'smuri'; cats.current[id].lock = nowMs() + 9000; goCat(id, 0, 0, { spot: 'tower', pose: 'sleep', speed: 220 }); }
        else { meow(); pop('💤', 1130 - camX, 60); }
      } else if (it.id === 'fridge') {
        setFridge(true); audio.playNoise(0.2, 0.2, 900, 0.7); sayK('fridge', VOICE.ygFridge());
        later(() => { pop('🥛', 1650 - camX, 240); audio.playPopSound(); setReach(true); }, 500);
        later(() => { setFridge(false); setReach(false); audio.playNoise(0.15, 0.3, 200, 0.8); }, 2600);
      } else if (it.id === 'tv') {
        setTv(v => !v); audio.playFreq(tv ? 400 : 900, 'sine', 0.15, 0.2);
      }
    });
  };
  const leave = () => {
    if (busy.current) return; busy.current = true;
    say(VOICE.ygBye()); setHug(true); audio.playFreq(660, 'sine', 0.1, 0.2);
    for (let k = 0; k < 4; k++) later(() => pop(['👋', '💗'][k % 2], 400 + k * 60, 250), k * 200);
    later(() => { busy.current = false; onLeave(); }, 3600);
  };

  const ys = ysOf(yu.y);
  const catEl = (id) => {
    const c = cats.current[id], sp = c.spot && SPOTS[c.spot], s = ysOf(sp ? sp.sc : c.y), cw = 118 * s;
    return (
      <button key={id} onClick={(e) => petCat(id, e)} style={{ position: 'absolute', left: c.x - cw / 2, top: c.y - cw * 0.74, width: cw, height: cw * 0.77, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', zIndex: sp ? sp.z : Math.round(c.y) + 2, transition: `left ${c.dur}s ${c.pose === 'jump' ? 'ease-out' : 'linear'}, top ${c.dur}s ${c.pose === 'jump' ? 'cubic-bezier(.3,-0.4,.6,1)' : 'linear'}` }}>
        <div style={{ transform: `scaleX(${c.face})`, animation: c.pose === 'jump' && wand ? 'ygHop .45s ease-in-out infinite' : c.pose === 'sleep' ? 'ygBreath 2.4s ease-in-out infinite' : undefined }}><Cat kind={id} pose={c.pose} size={cw} /></div>
        {c.pose === 'sleep' && <span style={{ position: 'absolute', right: -4, top: -18, fontSize: 22, animation: 'ygZz 2s ease-in-out infinite' }}>💤</span>}
        <span style={{ position: 'absolute', left: '50%', bottom: -18, transform: 'translateX(-50%)', whiteSpace: 'nowrap', background: id === 'heungmin' ? 'rgba(255,236,210,0.95)' : 'rgba(233,236,239,0.95)', borderRadius: 10, padding: '0 8px', fontFamily: JUA, fontSize: 15, color: '#495057', pointerEvents: 'none' }}>{CATS[id].name}</span>
      </button>
    );
  };
  const btnS = { position: 'absolute', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' };
  const label = (t) => <div style={{ position: 'absolute', left: 0, right: 0, bottom: -10, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ whiteSpace: 'nowrap', background: 'rgba(255,255,255,0.92)', borderRadius: 12, padding: '1px 10px', fontFamily: JUA, fontSize: 17, color: '#495057' }}>{t}</span></div>;

  return (
    <div ref={boxRef} style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e9ecef', borderRadius: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ position: 'relative', width: SW, height: SH, flex: 'none', transform: `scale(${sc})`, transformOrigin: '50% 50%', overflow: 'hidden' }}>

        {scene === 'trip' && <TripMap k={tripK} />}

        {/* ── 210동 앞: 지하주차장으로 내려가는 길 ── */}
        {scene === 'ramp' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #a5d8ff 0, #e7f5ff 330px, #adb5bd 330px)' }}>
          <div style={{ position: 'absolute', left: 470, top: -60, width: 500, height: 390, background: '#f8f9fa', borderLeft: '8px solid #dee2e6', boxShadow: 'inset -40px 0 0 #e9ecef' }}>
            {Array.from({ length: 9 }, (_, r) => Array.from({ length: 5 }, (_, c) => <div key={r + '-' + c} style={{ position: 'absolute', left: 30 + c * 84, top: 150 + r * 26, width: 60, height: 16, background: (r * 5 + c) % 7 === 2 ? '#ffe8a3' : '#a5c8e4', borderRadius: 2 }} />))}
            <div style={{ position: 'absolute', left: 120, top: 70, fontFamily: JUA, fontSize: 96, color: '#2b8a3e', lineHeight: 1 }}>210</div>
            <div style={{ position: 'absolute', left: 300, top: 90, fontFamily: JUA, fontSize: 24, color: '#2b8a3e' }}>동일하이빌</div>
          </div>
          <div style={{ position: 'absolute', left: 30, top: 200, fontSize: 120, lineHeight: 1 }}>🌳</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 330, height: 14, background: '#ced4da' }} />
          {/* 경사로 · 입구 */}
          <div style={{ position: 'absolute', left: 300, top: 330, width: 460, height: 230, background: '#6c727a', clipPath: 'polygon(0 0, 66% 60%, 100% 60%, 100% 100%, 0 100%)', opacity: 0.0 }} />
          <div style={{ position: 'absolute', left: 300, top: 330, width: 360, height: 160, background: '#495057', clipPath: 'polygon(0 0, 100% 86%, 100% 100%, 0 12%)' }} />
          <div style={{ position: 'absolute', left: 590, top: 360, width: 200, height: 130, background: '#15171a', borderTop: '16px solid transparent', borderImage: 'repeating-linear-gradient(45deg, #ffd43b 0 14px, #212529 14px 28px) 16' }} />
          <div style={{ position: 'absolute', left: 560, top: 292, background: '#1c4f9c', color: '#fff', fontFamily: JUA, fontSize: 24, padding: '4px 14px', borderRadius: 10, whiteSpace: 'nowrap' }}>🅿️ 210동 지하주차장</div>
          <div style={{ position: 'absolute', left: ramp === 0 ? -360 : ramp === 1 ? 70 : 400, top: ramp < 2 ? 236 : 372, transform: `scale(0.72) rotate(${ramp === 2 ? 24 : 0}deg)`, transformOrigin: '50% 60%', opacity: ramp === 2 ? 0.1 : 1, transition: ramp === 1 ? 'left 2.2s ease-out' : 'left 2.2s ease-in, top 2.2s ease-in, transform .5s, opacity 2.2s ease-in', width: 330, height: 150 }}>
            <DadCarSide style={{ left: 0, top: 0 }} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: JUA, fontSize: 28, color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>🚗 용인 할아버지 댁 도착! 지하주차장으로 내려가요</div>
        </div>}

        {/* ── 지하주차장 B1 → 엘리베이터 ── */}
        {scene === 'park' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #868e96 0 62%, #5c636a 62%)' }}>
          {[150, 520].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 0, width: 60, height: 350, background: '#adb5bd', borderBottom: '18px solid #ffd43b' }}><div style={{ marginTop: 50, textAlign: 'center', fontFamily: JUA, fontSize: 22, color: '#2b8a3e', background: '#fff', lineHeight: 1.1 }}>210<br />B1</div></div>)}
          {[0, 1, 2, 3].map(i => <div key={i} style={{ position: 'absolute', left: 40 + i * 120, top: 400, width: 6, height: 140, background: '#f8f9fa', transform: 'skewX(-20deg)' }} />)}
          <DadCarSide style={{ left: 40, top: 360 }} />
          <div style={{ position: 'absolute', left: 120, top: 316, background: 'rgba(255,255,255,0.9)', borderRadius: 14, padding: '2px 14px', fontFamily: JUA, fontSize: 22, color: '#495057' }}>🚗 아빠 차 주차 완료!</div>
          <div style={{ position: 'absolute', left: 30, top: 24, background: '#2b8a3e', color: '#fff', fontFamily: JUA, fontSize: 30, padding: '6px 18px', borderRadius: 12 }}>🅿️ 동일하이빌 210동 B1</div>
          <div style={{ position: 'absolute', left: 700, top: 120, width: 230, height: 300, background: '#ced4da', border: '10px solid #adb5bd', borderBottom: 'none', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: '#fff9db' }} />
            {elev.inside && <Yuna size={70} style={{ left: 80, top: 160 }} />}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(90deg, #dee2e6, #f1f3f5)', borderRight: '2px solid #868e96', transform: `translateX(${-elev.open * 110}px)`, transition: 'transform .6s ease' }} />
            <div style={{ position: 'absolute', right: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(270deg, #dee2e6, #f1f3f5)', borderLeft: '2px solid #868e96', transform: `translateX(${elev.open * 110}px)`, transition: 'transform .6s ease' }} />
          </div>
          <div style={{ position: 'absolute', left: 765, top: 62, width: 100, height: 46, borderRadius: 10, background: '#212529', color: '#ff6b6b', fontFamily: JUA, fontSize: 32, textAlign: 'center', lineHeight: '46px' }}>{elev.floor === 'B1' ? 'B1' : '▲ ' + elev.floor}</div>
          {!elev.inside && <Yuna size={90} style={{ left: elev.walk ? 770 : 250, top: 300, transition: 'left 2s linear' }} />}
          {elev.panel && <div style={{ position: 'absolute', left: 300, top: 70, width: 330, padding: 18, borderRadius: 24, background: 'linear-gradient(180deg, #dee2e6, #adb5bd)', boxShadow: '0 12px 24px -10px rgba(0,0,0,0.6)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, zIndex: 50 }}>
            {[13, 14, 15, 10, 11, 12, 7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => <button key={n} onClick={() => pressFloor(n)} style={{ height: 62, borderRadius: 31, border: n === 5 ? '4px solid #ffd43b' : '4px solid #868e96', background: n === 5 ? '#fff3bf' : '#f8f9fa', fontFamily: JUA, fontSize: 30, color: n === 5 ? '#e8590c' : '#495057', cursor: 'pointer', animation: n === 5 ? 'ygGlow 1s ease-in-out infinite' : undefined }}>{n}</button>)}
          </div>}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: JUA, fontSize: 26, color: '#fff' }}>🛗 엘리베이터 타고 5층으로!</div>
        </div>}

        {/* ── 5층 복도: 505 · 506(할아버지 댁) 두 집뿐 ── */}
        {scene === 'hall' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #f1ede6 0 400px, #cfc8bd 400px)' }}>
          <div style={{ position: 'absolute', left: 40, top: 150, width: 150, height: 250, background: '#ced4da', border: '8px solid #adb5bd', borderBottom: 'none' }}><div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, background: '#868e96' }} /></div>
          <div style={{ position: 'absolute', left: 80, top: 100, width: 70, height: 40, borderRadius: 8, background: '#212529', color: '#ff6b6b', fontFamily: JUA, fontSize: 26, textAlign: 'center', lineHeight: '40px' }}>5</div>
          {[[290, '505'], [560, '506']].map(([x, n]) => <div key={n} style={{ position: 'absolute', left: x, top: 130, width: 170, height: 270 }}>
            <div style={{ position: 'absolute', left: 50, top: -44, width: 70, height: 34, background: '#fff', border: '3px solid #adb5bd', borderRadius: 6, textAlign: 'center', fontFamily: JUA, fontSize: 24, color: n === '506' ? '#e8590c' : '#868e96', lineHeight: '30px' }}>{n}</div>
            {n === '506' && hall.open && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff3d6, #f6e1b8)' }}>
              <Grandpa size={92} wave style={{ left: 38, top: 40 }} />
              <div style={{ position: 'absolute', left: 92, top: 196 }}><Cat kind="heungmin" pose="sit" size={70} /></div>
            </div>}
            <div style={{ position: 'absolute', inset: 0, background: n === '506' ? '#8d5a3b' : '#9c6b4c', border: '6px solid #6d4c3a', transformOrigin: '0 50%', transform: n === '506' && hall.open ? 'perspective(600px) rotateY(-75deg)' : 'none', transition: 'transform 1s ease' }}>
              <div style={{ position: 'absolute', right: 16, top: 120, width: 22, height: 50, borderRadius: 6, background: '#343a40' }} />
            </div>
          </div>)}
          <button onClick={ring} style={{ position: 'absolute', left: 742, top: 210, width: 50, height: 70, borderRadius: 10, border: '4px solid #adb5bd', background: '#f8f9fa', cursor: 'pointer', padding: 0, animation: hall.bell ? undefined : 'ygGlow 1s ease-in-out infinite' }}><div style={{ width: 22, height: 22, margin: '0 auto', borderRadius: 11, background: '#ffd43b', border: '3px solid #e8590c' }} /><div style={{ fontSize: 13, fontFamily: JUA, color: '#495057' }}>딩동</div></button>
          {!hall.open && <Yuna size={100} style={{ left: hall.walk ? 640 : 100, top: 300, transition: 'left 2.2s linear' }} wave={hall.bell} />}
          {hall.open && <Yuna size={100} style={{ left: 640, top: 300 }} wave />}
          <div style={{ position: 'absolute', left: 820, top: 150, width: 120, height: 250, background: '#e6e0d6', border: '6px solid #d3cbbf', boxSizing: 'border-box', fontFamily: JUA, fontSize: 20, color: '#a68a6d', textAlign: 'center', paddingTop: 100 }}>🧯 소화전</div>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: JUA, fontSize: 26, color: '#6d4c3a' }}>🏠 506호가 할아버지 댁이에요</div>
        </div>}

        {/* ── 할아버지 댁 안 ── */}
        {scene === 'house' && <div style={{ position: 'absolute', inset: 0, background: '#fbf6ee' }}>
          <div ref={worldRef} onClick={tapFloor} style={{ position: 'absolute', left: 0, top: 0, width: PW, height: SH, transform: `translateX(${-camX}px)`, transition: `transform ${yu.dur}s linear` }}>
            {ROOMS.map(([n, a, b, col]) => <div key={n} style={{ position: 'absolute', left: a, top: 0, width: b - a, height: FLOOR_Y, background: col, borderLeft: a ? '10px solid #e3d5c0' : 'none', boxSizing: 'border-box' }}><span style={{ position: 'absolute', left: 16, top: 10, fontFamily: JUA, fontSize: 20, color: '#a68a6d' }}>{n}</span></div>)}
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y - 12, width: PW, height: 12, background: '#e3d5c0' }} />
            <div style={{ position: 'absolute', left: 320, top: FLOOR_Y, width: PW - 320, height: SH - FLOOR_Y, background: '#d9b48a', backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 160px)' }} />
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y, width: 320, height: SH - FLOOR_Y, background: '#d6d3cf', backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.5) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
            {/* 현관: 문 · 신발장 */}
            <div style={{ position: 'absolute', left: 30, top: 40, width: 120, height: 210, background: '#8d5a3b', border: '6px solid #6d4c3a', boxSizing: 'border-box' }}><div style={{ position: 'absolute', right: 10, top: 90, width: 16, height: 36, borderRadius: 4, background: '#343a40' }} /></div>
            <div style={{ position: 'absolute', left: 168, top: 100, width: 130, height: 150, background: '#e9d6b9', border: '5px solid #c9a77c', boxSizing: 'border-box', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', justifyItems: 'center', fontSize: 26 }}>{['👞', '🥿', '👟', '🩴'].map((x, i) => <span key={i}>{x}</span>)}</div>
            {/* 거실: 큰 창(베란다) · 소파 · 할아버지 · 러그 */}
            <div style={{ position: 'absolute', left: 420, top: 28, width: 590, height: 205, background: 'linear-gradient(180deg, #a5d8ff 0 60%, #d3f9d8 60%)', border: '10px solid #fff', boxSizing: 'border-box', boxShadow: '0 2px 0 #e3d5c0' }}>
              {[60, 150, 400, 480].map((x, i) => <div key={x} style={{ position: 'absolute', left: x, bottom: 0, width: 50, height: 80 + (i % 2) * 30, background: '#e9ecef', borderTop: '6px solid #ced4da' }} />)}
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 6, background: '#fff' }} />
              <div style={{ position: 'absolute', left: -10, top: -10, width: 60, bottom: -10, background: '#f3d9b1', borderRadius: '0 0 30px 0' }} /><div style={{ position: 'absolute', right: -10, top: -10, width: 60, bottom: -10, background: '#f3d9b1', borderRadius: '0 0 0 30px' }} />
            </div>
            <div style={{ position: 'absolute', left: 520, top: 420, width: 520, height: 110, borderRadius: '50%', background: '#e6c9a8', opacity: 0.7 }} />
            <div style={{ position: 'absolute', left: 600, top: 250, width: 380, height: 90, background: '#6f8fa8', borderRadius: '24px 24px 0 0', zIndex: 300 }} />
            <button onClick={(e) => goItem(ITEMS[0], e)} style={{ ...btnS, left: 640, top: 150, width: 130, height: 240, zIndex: 380 }}>
              <Grandpa size={104} wave={hug} style={{ left: 13, top: 22 }} />
            </button>
            <div style={{ position: 'absolute', left: 590, top: 330, width: 400, height: 64, background: '#5c7c94', borderRadius: 14, zIndex: 392 }} />
            {[590, 960].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 290, width: 34, height: 104, background: '#4f6d83', borderRadius: 14, zIndex: 393 }} />)}
            {[675, 715].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 340, width: 18, height: 76, background: '#5f6368', borderRadius: 6, zIndex: 394 }}><div style={{ position: 'absolute', left: -4, bottom: -6, width: 26, height: 12, borderRadius: 6, background: '#3b3b3b' }} /></div>)}
            {/* 낚싯대 바구니 */}
            <button onClick={(e) => goItem(ITEMS[1], e)} style={{ ...btnS, left: 985, top: 372, width: 80, height: 80, zIndex: 452 }}>
              <div style={{ position: 'absolute', left: 8, bottom: 6, width: 64, height: 40, borderRadius: '6px 6px 16px 16px', background: 'repeating-linear-gradient(90deg, #d0a26b 0 8px, #b9884f 8px 16px)' }} />
              {!wand && <><div style={{ position: 'absolute', left: 30, top: 0, width: 4, height: 60, background: '#c08552', transform: 'rotate(18deg)' }} /><span style={{ position: 'absolute', left: 36, top: -14, fontSize: 24 }}>🪶</span></>}
              {label('낚싯대')}
            </button>
            {/* 캣타워 */}
            <button onClick={(e) => goItem(ITEMS[2], e)} style={{ ...btnS, left: 1060, top: 96, width: 140, height: 330, zIndex: 300 }}>
              <div style={{ position: 'absolute', left: 58, top: 20, width: 24, height: 300, background: 'repeating-linear-gradient(0deg, #d9c3a0 0 6px, #c8ad85 6px 12px)' }} />
              {[[0, 14, 140], [20, 120, 100], [0, 220, 130], [10, 310, 120]].map(([x, y, ww], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: ww, height: 16, borderRadius: 8, background: '#a9927a', boxShadow: 'inset 0 5px 0 #c7b39b' }} />)}
              <div style={{ position: 'absolute', left: 74, top: 150, width: 60, height: 54, borderRadius: '30px 30px 6px 6px', background: '#a9927a' }}><div style={{ position: 'absolute', left: 16, top: 14, width: 28, height: 32, borderRadius: 14, background: '#5b4a3a' }} /></div>
              {label('캣타워')}
            </button>
            {/* TV */}
            <button onClick={(e) => goItem(ITEMS[6], e)} style={{ ...btnS, left: 1270, top: 82, width: 230, height: 150 }}>
              <div style={{ position: 'absolute', inset: '0 0 14px', background: tv ? 'linear-gradient(135deg, #ffd43b, #ff8787, #74c0fc)' : '#212529', border: '8px solid #343a40', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50 }}>{tv ? '🐟🐠' : ''}</div>
            </button>
            <div style={{ position: 'absolute', left: 1250, top: 250, width: 270, height: 70, background: '#a07850', borderRadius: 6, zIndex: 320 }} />
            {/* 상자 (뒤판 · 앞판 사이에 고양이가 들어감) */}
            <div style={{ position: 'absolute', left: 405, top: 418, width: 130, height: 30, background: '#b98a55', zIndex: 470, transform: 'skewX(-20deg)' }} />
            <button onClick={(e) => goItem(ITEMS[3], e)} style={{ ...btnS, left: 400, top: 440, width: 140, height: 52, zIndex: 495 }}>
              <div style={{ position: 'absolute', inset: 0, background: '#d4a46a', border: '3px solid #b98a55', boxSizing: 'border-box' }}><div style={{ position: 'absolute', left: '45%', top: 0, bottom: 0, width: 14, background: 'rgba(200,190,170,0.7)' }} /></div>
              {label('상자')}
            </button>
            {/* 주방: 냉장고 · 싱크대 · 밥그릇 · 식탁 */}
            <button onClick={(e) => goItem(ITEMS[5], e)} style={{ ...btnS, left: 1585, top: 50, width: 135, height: 300, zIndex: 340 }}>
              <div style={{ position: 'absolute', inset: 0, background: '#dee2e6', borderRadius: 10, border: '3px solid #adb5bd', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 8, right: 8, top: 8, bottom: 8, background: '#f8f9fa', display: 'flex', flexDirection: 'column', justifyContent: 'space-around', alignItems: 'center', fontSize: 28 }}><span>🥛🧃</span><span>🍎🥕</span><span>🥚🧀</span></div>
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #e9ecef, #f8f9fa)', transformOrigin: '0 50%', transform: fridge ? 'perspective(500px) rotateY(-70deg)' : 'none', transition: 'transform .5s ease' }}><div style={{ position: 'absolute', right: 12, top: 110, width: 8, height: 70, borderRadius: 4, background: '#adb5bd' }} /><div style={{ position: 'absolute', left: 0, right: 0, top: 96, height: 3, background: '#ced4da' }} /></div>
              </div>
              {label('냉장고')}
            </button>
            <div style={{ position: 'absolute', left: 1740, top: 40, width: 400, height: 80, background: '#e8dccb', border: '3px solid #d3c2a8', boxSizing: 'border-box' }} />
            <div style={{ position: 'absolute', left: 1740, top: 170, width: 400, height: 150, background: '#e8dccb', border: '3px solid #d3c2a8', boxSizing: 'border-box', zIndex: 320 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: -14, height: 14, background: '#f1f3f5' }} />
              <div style={{ position: 'absolute', left: 40, top: -12, width: 110, height: 10, background: '#adb5bd', borderRadius: 4 }} />
              {[250, 320].map(x => <div key={x} style={{ position: 'absolute', left: x, top: -18, width: 50, height: 8, borderRadius: 4, background: '#495057' }} />)}
              {[0, 1, 2, 3].map(i => <div key={i} style={{ position: 'absolute', left: 10 + i * 98, top: 20, width: 90, height: 110, border: '2px solid #d3c2a8' }} />)}
            </div>
            <button onClick={(e) => goItem(ITEMS[4], e)} style={{ ...btnS, left: 1730, top: 420, width: 170, height: 70, zIndex: 465 }}>
              {[10, 90].map(x => <div key={x} style={{ position: 'absolute', left: x, bottom: 6, width: 64, height: 22, borderRadius: '6px 6px 28px 28px', background: x < 50 ? '#ff8787' : '#74c0fc' }} />)}
              <div style={{ position: 'absolute', left: 64, top: 0, fontSize: 30 }}>🍬</div>
              {label('츄르')}
            </button>
            <div style={{ position: 'absolute', left: 1950, top: 300, width: 190, height: 18, background: '#a07850', borderRadius: 6, zIndex: 420 }}><div style={{ position: 'absolute', left: 60, top: -34, fontSize: 30 }}>🍊🍎</div></div>
            {[1965, 2110].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 318, width: 12, height: 110, background: '#8a6542', zIndex: 420 }} />)}
            {/* 할아버지 방: 가족사진 · 창 · 침대 · 옷장 */}
            <div style={{ position: 'absolute', left: 2230, top: 60, width: 120, height: 96, background: '#fff', border: '8px solid #c08552', boxSizing: 'border-box', fontSize: 38, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>👨‍👧</div>
            <div style={{ position: 'absolute', left: 2400, top: 40, width: 180, height: 150, background: 'linear-gradient(180deg, #a5d8ff 0 65%, #b2f2bb 65%)', border: '8px solid #fff', boxSizing: 'border-box' }} />
            <div style={{ position: 'absolute', left: 2380, top: 250, width: 330, height: 100, background: '#c3a17c', borderRadius: '10px 10px 0 0', zIndex: 300 }} />
            <div style={{ position: 'absolute', left: 2380, top: 300, width: 330, height: 120, background: '#b5d3ea', borderRadius: 16, zIndex: 425, boxShadow: 'inset 0 18px 0 #f8f9fa' }} />
            <div style={{ position: 'absolute', left: 2650, top: 300, width: 64, height: 40, background: '#fff', borderRadius: 14, zIndex: 426 }} />
            <div style={{ position: 'absolute', left: 2720, top: 30, width: 70, height: 220, background: '#a07850', border: '4px solid #86613d', boxSizing: 'border-box' }} />
            {Object.keys(CATS).map(catEl)}
            {/* 유나 */}
            <div style={{ position: 'absolute', left: yu.x - 55 * ys, top: yu.y - 154 * ys, width: 110 * ys, height: 154 * ys, transition: `left ${yu.dur}s linear, top ${yu.dur}s linear, width ${yu.dur}s, height ${yu.dur}s`, zIndex: Math.round(yu.y) + 1, pointerEvents: 'none' }}>
              <div style={{ position: 'absolute', inset: 0, animation: walking ? 'ygBob .32s ease-in-out infinite' : undefined }}><Yuna size={110 * ys} style={{ left: 0, top: 0 }} wave={reach} /></div>
              {wand && <div style={{ position: 'absolute', left: 96 * ys, top: -40 * ys, width: 4, height: 90 * ys, background: '#c08552', transformOrigin: '50% 100%', animation: 'ygWand .5s ease-in-out infinite alternate' }}><span style={{ position: 'absolute', left: -14, top: -26, fontSize: 28 }}>🪶</span></div>}
            </div>
          </div>
          {camX > 10 && <div style={{ position: 'absolute', left: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>◀</div>}
          {camX < PW - SW - 10 && <div style={{ position: 'absolute', right: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>▶</div>}
          <button onClick={leave} style={{ position: 'absolute', left: 18, bottom: 16, height: 60, padding: '0 24px', border: 'none', borderRadius: 30, background: '#2b8a3e', color: '#fff', fontFamily: JUA, fontSize: 24, cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.5)', zIndex: 1000 }}>🚗 우리 집에 가기</button>
        </div>}

        {hint && scene !== 'trip' && scene !== 'ramp' && <div style={{ position: 'absolute', left: 200, right: 200, top: 14, height: 46, borderRadius: 23, background: 'rgba(255,255,255,0.93)', fontFamily: JUA, fontSize: 22, color: '#495057', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, pointerEvents: 'none' }}>{hint}</div>}
        {pops.map(p => <span key={p.k} style={{ position: 'absolute', left: p.x - 20, top: p.y, fontSize: 42, pointerEvents: 'none', animation: 'ygPop 1.1s ease-out forwards', zIndex: 1001 }}>{p.emoji}</span>)}
        <style>{`
          @keyframes ygBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-7px) } }
          @keyframes ygPop { 0% { transform: translateY(0) scale(0.6); opacity: 0 } 20% { opacity: 1; transform: translateY(-20px) scale(1.1) } 100% { transform: translateY(-110px) scale(1); opacity: 0 } }
          @keyframes ygGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(255,212,59,0.9) } 50% { box-shadow: 0 0 0 12px rgba(255,212,59,0) } }
          @keyframes ygHop { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-50px) rotate(-12deg) } }
          @keyframes ygBreath { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(1.04) } }
          @keyframes ygZz { 0%,100% { transform: translateY(0); opacity: .9 } 50% { transform: translateY(-8px); opacity: .5 } }
          @keyframes ygWand { from { transform: rotate(-30deg) } to { transform: rotate(35deg) } }
          @keyframes ygLega { 0%,100% { transform: rotate(18deg) } 50% { transform: rotate(-18deg) } }
          @keyframes ygLegb { 0%,100% { transform: rotate(-18deg) } 50% { transform: rotate(18deg) } }
          .ygLega { animation: ygLega .42s linear infinite } .ygLegb { animation: ygLegb .42s linear infinite }
          .ygTail { animation: ygBreath 1s ease-in-out infinite }
        `}</style>
      </div>
    </div>
  );
}
