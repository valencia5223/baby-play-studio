// 🧸 군포시가족센터 (장난감도서관 · 아이사랑 놀이터): 지하주차장 → 엘리베이터로 2층 → 앞은 아이사랑 놀이터, 오른쪽은 장난감 도서관
//  - 아이사랑 놀이터: 옆으로 긴 넓은 방을 유나가 걸어 다니며 놀이감(방방 · 블록 벽 · 미끄럼틀 · 캠핑 · 볼풀 · 그림 · 피아노 · 인형)을 고른다
//  - 장난감 도서관: 장난감 두 개까지 골라 빌리면 집 거실의 장난감이 바뀐다 (onRent → AdventureGame 이 집에 놓음)
//  화면은 1000×560 무대를 상자 크기에 맞춰 줄여 그린다 (ConvenienceStore.jsx 와 같은 방식)
import React, { useEffect, useRef, useState } from 'react';
import { TOYS, TOY_BY_ID, TOY_RENT_MAX } from './toyData.js';

const JUA = "'Paperlogy', 'Pretendard', sans-serif";
const SW = 1000, SH = 560;
const nowMs = () => performance.now();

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

// 유나 (앞모습: 양갈래 머리 · 노란 원피스)
export function Yuna({ size = 120, style, wave }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 100 140" style={{ position: 'absolute', overflow: 'visible', ...style }}>
      <circle cx="20" cy="34" r="12" fill="#3b2414" /><circle cx="80" cy="34" r="12" fill="#3b2414" />
      <circle cx="50" cy="40" r="30" fill="#3b2414" />
      <circle cx="50" cy="46" r="25" fill="#ffd8b5" />
      <path d="M25 40 Q30 18 50 18 Q70 18 75 40 Q62 28 50 30 Q38 28 25 40 Z" fill="#3b2414" />
      <circle cx="41" cy="47" r="3.4" fill="#222" /><circle cx="59" cy="47" r="3.4" fill="#222" />
      <circle cx="35" cy="55" r="4" fill="#ffadad" opacity="0.7" /><circle cx="65" cy="55" r="4" fill="#ffadad" opacity="0.7" />
      <path d="M43 57 Q50 63 57 57" stroke="#c0504d" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M34 74 L66 74 L76 112 L24 112 Z" fill="#ffd43b" />
      <path d="M34 78 L18 96" stroke="#ffd8b5" strokeWidth="7" strokeLinecap="round" />
      <path d={wave ? 'M66 78 L84 58' : 'M66 78 L82 96'} stroke="#ffd8b5" strokeWidth="7" strokeLinecap="round" />
      <rect x="37" y="112" width="8" height="18" rx="3" fill="#ffd8b5" /><rect x="55" y="112" width="8" height="18" rx="3" fill="#ffd8b5" />
      <ellipse cx="41" cy="132" rx="8" ry="5" fill="#f06595" /><ellipse cx="59" cy="132" rx="8" ry="5" fill="#f06595" />
    </svg>
  );
}

const STATIONS = [
  { id: 'jump', label: '방방', emoji: '🤸', x: 40, y: 110, w: 280, h: 190, bg: '#d0ebff' },
  { id: 'blocks', label: '블록 벽', emoji: '🧱', x: 360, y: 92, w: 280, h: 190, bg: '#fff3bf' },
  { id: 'camp', label: '캠핑 놀이', emoji: '⛺', x: 680, y: 110, w: 280, h: 190, bg: '#d3f9d8' },
  { id: 'draw', label: '그림 그리기', emoji: '🎨', x: 40, y: 330, w: 280, h: 190, bg: '#ffe3e3' },
  { id: 'piano', label: '전자피아노', emoji: '🎹', x: 360, y: 330, w: 280, h: 190, bg: '#e5dbff' },
  { id: 'dolls', label: '인형 친구', emoji: '🐼', x: 680, y: 330, w: 280, h: 190, bg: '#fff0f6' }
];
// 실내 놀이터: 옆으로 긴 큰 방(PW). 화면(카메라)이 유나를 따라가고, 바닥을 누르면 그리로 걸어간다
//  놀이감: x, y, w, h(그림 자리) · fx, fy(유나가 서는 발 자리) · act('st' = 놀이 화면 열기, 'slide' · 'balls' = 그 자리에서 놀기)
const PW = 3000, FLOOR_Y = 232;
const PLAY_ITEMS = [
  { id: 'jump', act: 'st', label: '방방', x: 230, y: 268, w: 300, h: 150, fx: 380, fy: 450, art: <svg width="300" height="150" viewBox="0 0 300 150">{[40, 110, 190, 260].map(x => <rect key={x} x={x - 5} y="60" width="10" height="86" rx="4" fill="#495057" />)}<ellipse cx="150" cy="60" rx="145" ry="42" fill="#1971c2" /><ellipse cx="150" cy="60" rx="122" ry="30" fill="#212529" /><ellipse cx="150" cy="60" rx="122" ry="30" fill="none" stroke="#ffd43b" strokeWidth="5" strokeDasharray="12 9" /></svg> },
  { id: 'blocks', act: 'st', label: '블록 벽', x: 600, y: 44, w: 270, h: 214, fx: 735, fy: 372, art: <div style={{ position: 'absolute', inset: '0 0 28px', background: '#f8f9fa', border: '9px solid #ced4da', borderRadius: 10, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, padding: 6, boxSizing: 'border-box' }}>{Array.from({ length: 35 }, (_, i) => <div key={i} style={{ borderRadius: 4, background: [0, 3, 8, 9, 10, 16, 17, 24, 30, 33].includes(i) ? ['#ff6b6b', '#ffd43b', '#4dabf7', '#69db7c', '#b197fc'][i % 5] : '#e9ecef' }} />)}</div> },
  { id: 'slide', act: 'slide', label: '미끄럼틀', x: 960, y: 96, w: 340, h: 300, fx: 1000, fy: 420, art: <svg width="340" height="300" viewBox="0 0 340 300"><rect x="30" y="40" width="12" height="256" fill="#f03e3e" /><rect x="88" y="40" width="12" height="256" fill="#f03e3e" />{[80, 120, 160, 200, 240].map(y => <rect key={y} x="36" y={y} width="58" height="9" rx="3" fill="#ffa94d" />)}<rect x="22" y="44" width="110" height="16" rx="6" fill="#1971c2" /><path d="M120 54 Q190 70 230 180 Q260 260 330 270 L330 292 Q250 286 216 196 Q178 92 120 76 Z" fill="#ffd43b" stroke="#f59f00" strokeWidth="4" /><polygon points="30,44 132,44 81,4" fill="#69db7c" /></svg> },
  { id: 'camp', act: 'st', label: '캠핑 놀이', x: 1380, y: 150, w: 300, h: 220, fx: 1520, fy: 410, art: <svg width="300" height="210" viewBox="0 0 300 210"><polygon points="120,8 230,200 10,200" fill="#ff922b" /><polygon points="120,8 152,200 88,200" fill="#fd7e14" /><polygon points="120,90 140,200 100,200" fill="#7c3d12" /><rect x="244" y="138" width="28" height="46" rx="6" fill="#ffec99" stroke="#495057" strokeWidth="4" /><rect x="236" y="186" width="44" height="12" rx="4" fill="#8d5524" /></svg> },
  { id: 'balls', act: 'balls', label: '볼풀', x: 1740, y: 312, w: 360, h: 190, fx: 1920, fy: 530, art: <svg width="360" height="180" viewBox="0 0 360 180"><rect x="6" y="30" width="348" height="146" rx="30" fill="#4dabf7" /><rect x="22" y="44" width="316" height="96" rx="22" fill="#e7f5ff" />{Array.from({ length: 44 }, (_, i) => <circle key={i} cx={34 + (i % 11) * 29 + (Math.floor(i / 11) % 2) * 12} cy={62 + Math.floor(i / 11) * 18} r="13" fill={['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac'][i % 5]} />)}<rect x="6" y="128" width="348" height="48" rx="20" fill="#339af0" /></svg> },
  { id: 'draw', act: 'st', label: '그림 그리기', x: 2160, y: 176, w: 190, h: 230, fx: 2255, fy: 436, art: <svg width="190" height="220" viewBox="0 0 190 220"><line x1="40" y1="20" x2="16" y2="216" stroke="#a0673a" strokeWidth="9" /><line x1="150" y1="20" x2="174" y2="216" stroke="#a0673a" strokeWidth="9" /><rect x="18" y="12" width="154" height="128" rx="6" fill="#fff" stroke="#c08552" strokeWidth="7" /><path d="M36 104 Q72 46 104 92 T160 66" stroke="#e03131" strokeWidth="7" fill="none" /><circle cx="70" cy="52" r="14" fill="#fab005" /><rect x="30" y="140" width="130" height="10" fill="#a0673a" /></svg> },
  { id: 'piano', act: 'st', label: '전자피아노', x: 2410, y: 276, w: 280, h: 150, fx: 2550, fy: 470, art: <svg width="280" height="140" viewBox="0 0 280 140"><rect x="10" y="10" width="260" height="66" rx="9" fill="#212529" />{Array.from({ length: 11 }, (_, i) => <rect key={i} x={20 + i * 22.5} y="30" width="20" height="42" rx="3" fill="#fff" />)}{[0, 1, 3, 4, 5, 7, 8].map(i => <rect key={i} x={34 + i * 22.5} y="30" width="12" height="24" rx="2" fill="#212529" />)}<rect x="40" y="76" width="12" height="60" fill="#495057" /><rect x="228" y="76" width="12" height="60" fill="#495057" /></svg> },
  { id: 'dolls', act: 'st', label: '인형 친구', x: 2730, y: 196, w: 250, h: 200, fx: 2800, fy: 440, art: <div style={{ position: 'absolute', inset: '0 0 26px', background: '#fff0f6', border: '8px solid #fcc2d7', borderRadius: '90px 90px 20px 20px', fontSize: 70, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 8, boxSizing: 'border-box' }}><span>🐼</span><span style={{ fontSize: 80 }}>🦁</span><span style={{ fontSize: 90 }}>🦒</span></div> }
];
// 아빠 차였던 흰색 혼다 파일럿 (옆모습, 지금은 잠깐 숨김: DadCarSide 를 씀)
export function PilotSide({ style }) {
  return (
    <svg width="330" height="150" viewBox="0 0 330 150" style={{ position: 'absolute', ...style }}>
      <ellipse cx="165" cy="142" rx="160" ry="8" fill="rgba(0,0,0,0.25)" />
      <path d="M14 108 L14 76 Q16 66 34 62 L70 58 L104 22 Q110 16 122 16 L262 16 Q276 16 282 24 L306 58 Q318 62 318 76 L318 108 Q318 116 308 116 L24 116 Q14 116 14 108 Z" fill="#f8f9fa" stroke="#ced4da" strokeWidth="3" />
      <path d="M110 26 L84 58 L170 58 L170 26 Z" fill="#343a40" /><path d="M178 26 L178 58 L262 58 L262 26 Z" fill="#343a40" /><path d="M270 26 L294 58 L282 58 L270 40 Z" fill="#343a40" />
      <rect x="170" y="24" width="8" height="36" fill="#212529" />
      <rect x="100" y="14" width="170" height="6" rx="3" fill="#212529" />
      <path d="M14 80 L30 78 L30 96 L14 96 Z" fill="#212529" /><rect x="16" y="68" width="22" height="8" rx="3" fill="#ffe066" />
      <rect x="304" y="66" width="14" height="14" rx="3" fill="#e03131" />
      <path d="M14 102 L318 102" stroke="#868e96" strokeWidth="3" />
      <rect x="140" y="66" width="18" height="4" rx="2" fill="#adb5bd" /><rect x="226" y="66" width="18" height="4" rx="2" fill="#adb5bd" />
      {[74, 256].map(x => <g key={x}><circle cx={x} cy="112" r="30" fill="#212529" /><circle cx={x} cy="112" r="18" fill="#adb5bd" /><circle cx={x} cy="112" r="6" fill="#495057" /></g>)}
      <text x="200" y="96" fontSize="12" fill="#868e96" fontFamily="Arial" fontWeight="bold">PILOT</text>
    </svg>
  );
}
// 아빠 차 (지금): 낡은 흰색 세단 '똥차' 옆모습 — 바랜 흰색 · 회색 짝짝이 뒷문 · 녹 · 범퍼 테이프 · 휠캡 하나 빠짐 (파일럿 PilotSide 는 잠깐 숨김)
export function DadCarSide({ style }) {
  return (
    <svg width="330" height="150" viewBox="0 0 330 150" style={{ position: 'absolute', ...style }}>
      <ellipse cx="165" cy="142" rx="158" ry="8" fill="rgba(0,0,0,0.25)" />
      <path d="M12 112 L12 82 Q14 72 30 70 L66 66 L82 62 L120 30 Q126 26 136 26 L222 26 Q232 26 240 34 L268 64 L302 68 Q318 70 318 84 L318 112 Q318 118 310 118 L20 118 Q12 118 12 112 Z" fill="#efede8" stroke="#c4c1b8" strokeWidth="3" />
      <path d="M126 36 L96 64 L174 64 L174 36 Z" fill="#2a333c" /><path d="M182 36 L182 64 L258 64 L232 38 Q228 36 222 36 Z" fill="#2a333c" />
      <rect x="174" y="32" width="8" height="34" fill="#efede8" />
      <rect x="178" y="68" width="86" height="44" rx="3" fill="#8f959b" />
      <path d="M96 68 L96 114 M178 68 L178 114 M264 68 L264 112" stroke="#a9a69e" strokeWidth="2" />
      <path d="M12 96 L318 96" stroke="#1d2228" strokeWidth="5" />
      <rect x="14" y="76" width="18" height="12" rx="2" fill="#f3dc9c" /><rect x="304" y="74" width="14" height="16" rx="2" fill="#b3262b" />
      <path d="M306 76 L316 88 M316 76 L306 88" stroke="#aeb4ba" strokeWidth="3" />
      <rect x="296" y="104" width="18" height="6" rx="2" fill="#aeb4ba" transform="rotate(-12 305 107)" /><rect x="292" y="108" width="20" height="6" rx="2" fill="#aeb4ba" transform="rotate(10 302 111)" />
      <ellipse cx="62" cy="88" rx="16" ry="7" fill="#d6d3cb" />
      <rect x="110" y="110" width="40" height="6" rx="3" fill="#8a4b25" /><rect x="222" y="104" width="16" height="8" rx="3" fill="#a8612f" />
      <rect x="140" y="74" width="18" height="4" rx="2" fill="#b8bec5" /><rect x="222" y="74" width="18" height="4" rx="2" fill="#b8bec5" />
      <line x1="210" y1="26" x2="240" y2="-6" stroke="#1d2228" strokeWidth="2" />
      {[72, 258].map((x, i) => <g key={x}><circle cx={x} cy="116" r="27" fill="#202326" /><circle cx={x} cy="116" r="16" fill={i ? '#b8bec5' : '#2b2f33'} />{i ? [0, 1, 2].map(k => <line key={k} x1={x - 14} y1="116" x2={x + 14} y2="116" stroke="#8f959b" strokeWidth="3" transform={`rotate(${k * 60} ${x} 116)`} />) : [0, 1, 2, 3, 4].map(k => <circle key={k} cx={x + Math.cos(k * 1.257) * 9} cy={116 + Math.sin(k * 1.257) * 9} r="2.5" fill="#a8612f" />)}</g>)}
    </svg>
  );
}
const SH_X = 75, SH_Y = 76, CUB = 85;   // 장난감 선반: 왼쪽 위 · 한 칸(정사각형) 크기
const PEG_COLS = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];
const CRAYONS = ['#212529', '#e03131', '#f76707', '#fab005', '#2f9e44', '#1c7ed6', '#ae3ec9'];
const KEYS = [['도', 262, '#ff6b6b'], ['레', 294, '#ffa94d'], ['미', 330, '#ffd43b'], ['파', 349, '#69db7c'], ['솔', 392, '#4dabf7'], ['라', 440, '#748ffc'], ['시', 494, '#b197fc'], ['도', 523, '#f783ac']];
const DOLLS = [{ id: 'panda', emoji: '🐼', name: '판다', bg: '#f1f3f5' }, { id: 'lion', emoji: '🦁', name: '사자', bg: '#ffe8cc' }, { id: 'giraffe', emoji: '🦒', name: '기린', bg: '#fff3bf' }];

export default function ToyCenter({ audio, say, VOICE, rented, onRent, onLeave }) {
  const boxRef = useRef(null), stageRef = useRef(null), canvasRef = useRef(null), drawRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const sc = w && h ? Math.min(w / SW, h / SH) : 1;
  const [scene, setScene] = useState('park');       // park → lobby → play / st / lib / lend
  const [st, setSt] = useState(null);               // 놀이터 안 고른 놀이
  const [elev, setElev] = useState({ walk: 0, open: 0, inside: false, floor: 'B1' });
  const [yPos, setYPos] = useState({ x: 450, y: 380, s: 1 });   // 복도에서 유나 자리
  const [pops, setPops] = useState([]);
  const [jump, setJump] = useState({ n: 0, key: 0, high: 1 });
  const [pegs, setPegs] = useState({});
  const [peg, setPeg] = useState(0);
  const [camp, setCamp] = useState({ tent: false, night: false, marsh: 0 });
  const [crayon, setCrayon] = useState(0);
  const [keyOn, setKeyOn] = useState(-1);
  const [doll, setDoll] = useState({ id: null, key: 0 });
  const [pick, setPickS] = useState([]);
  const pickRef = useRef([]);
  const setPick = (v) => { const n = typeof v === 'function' ? v(pickRef.current) : v; pickRef.current = n; setPickS(n); };
  const [yu, setYu] = useState({ x: 500, y: 540, dur: 0 });   // 놀이터 · 도서관에서 유나 발 위치
  const [walking, setWalking] = useState(false);
  const [reach, setReach] = useState(false);
  const [flyer, setFlyer] = useState(null);
  const busy = useRef(false);
  const [lent, setLent] = useState([]);
  const [hint, setHint] = useState('');
  const timers = useRef([]), alive = useRef(true), sayT = useRef({}), popK = useRef(0), jumpT = useRef(0);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(id); };
  const sayK = (k, line, gap = 3500) => { const now = nowMs(); if (now - (sayT.current[k] || -1e9) < gap) return; sayT.current[k] = now; say(line); };
  const pop = (emoji, x, y) => { const k = ++popK.current; setPops(p => [...p, { k, emoji, x, y }]); later(() => setPops(p => p.filter(q => q.k !== k)), 1100); };

  // 지하주차장 → 엘리베이터 → 2층
  useEffect(() => {
    alive.current = true;
    const tm = timers.current;
    say(VOICE.toyElev());
    later(() => setElev(e => ({ ...e, walk: 1 })), 500);
    later(() => { setElev(e => ({ ...e, open: 1 })); audio.playFreq(1046, 'sine', 0.3, 0.2); }, 2700);
    later(() => setElev(e => ({ ...e, inside: true })), 3300);
    later(() => setElev(e => ({ ...e, open: 0 })), 3900);
    later(() => setElev(e => ({ ...e, floor: '1' })), 4600);
    later(() => setElev(e => ({ ...e, floor: '2' })), 5400);
    later(() => { audio.playFreq(1046, 'sine', 0.35, 0.3); later(() => audio.playFreq(784, 'sine', 0.5, 0.3), 220); }, 5800);
    later(() => { setScene('lobby'); setHint('앞은 아이사랑 놀이터, 오른쪽은 장난감 도서관이에요'); say(VOICE.toyLobby()); }, 6500);
    return () => { alive.current = false; tm.forEach(clearTimeout); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const walkTo = (x, y, s, then) => { setYPos({ x, y, s }); audio.playFreq(600, 'sine', 0.06, 0.12); later(then, 900); };
  const goPlay = () => walkTo(450, 300, 0.7, () => { setYPos({ x: 450, y: 380, s: 1 }); setScene('play'); setSt(null); setYu({ x: 150, y: 480, dur: 0 }); setHint('바닥을 누르면 걸어가요 · 놀이감을 콕!'); say(VOICE.toyPlayIn()); });
  const goLib = () => walkTo(760, 360, 0.85, () => { setYPos({ x: 450, y: 380, s: 1 }); setScene('lib'); setPick([]); setYu({ x: 120, y: 530, dur: 0 }); setHint(`빌리고 싶은 장난감을 ${TOY_RENT_MAX}개까지 골라요`); say(rented && rented.length ? VOICE.toyLibReturn() : VOICE.toyLibIn()); });
  const backLobby = () => { setScene('lobby'); setSt(null); setHint(lent.length ? '빌린 장난감은 집 거실에 있어요' : '앞은 아이사랑 놀이터, 오른쪽은 장난감 도서관이에요'); audio.playFreq(520, 'sine', 0.08, 0.15); };
  const openSt = (id) => {
    setSt(id); audio.playPopSound();
    const S = STATIONS.find(s => s.id === id);
    setHint({ jump: '방방 위를 콕콕 눌러 뛰어요', blocks: '색을 고르고 벽을 콕 눌러 붙여요', camp: '텐트 · 랜턴 · 모닥불을 눌러 봐요', draw: '손가락으로 쓱쓱 그려요', piano: '건반을 눌러 연주해요', dolls: '인형을 콕 눌러 안아 줘요' }[id] || S.label);
    if (id === 'draw') sayK('draw', VOICE.toyDraw());
    if (id === 'piano') sayK('piano', VOICE.toyPiano());
  };

  // ── 방방 ──
  const doJump = () => {
    const now = nowMs(), combo = now - jumpT.current < 900 ? Math.min(3, jump.high + 0.5) : 1; jumpT.current = now;
    setJump(j => ({ n: j.n + 1, key: j.key + 1, high: combo }));
    audio.playFreq(220 + combo * 80, 'sine', 0.25, 0.3); later(() => audio.playFreq(330 + combo * 90, 'sine', 0.15, 0.2), 120);
    const n = jump.n + 1;
    if (n === 1) sayK('jump', VOICE.toyJump()); else if (n % 10 === 0) { sayK('jumpMany', VOICE.toyJumpMany(), 1000); pop('⭐', 500, 120); }
  };
  // ── 블록 벽 ──
  const tapPeg = (k) => {
    setPegs(p => { const n = { ...p }; if (n[k] != null) delete n[k]; else n[k] = peg; return n; });
    const had = pegs[k] != null; audio.playFreq(had ? 400 : 700 + peg * 60, 'triangle', 0.1, 0.25);
    if (!had) { const cnt = Object.keys(pegs).length + 1; if (cnt === 1) sayK('block', VOICE.toyBlock()); else if (cnt === 15) { sayK('blockMany', VOICE.toyBlockMany(), 1000); pop('🌟', 500, 100); } }
  };
  // ── 캠핑 ──
  const tapTent = () => { setCamp(c => ({ ...c, tent: !c.tent })); audio.playNoise(0.15, 0.2, 900, 0.8); if (!camp.tent) sayK('tent', VOICE.toyTentIn()); };
  const tapLantern = () => { setCamp(c => ({ ...c, night: !c.night })); audio.playFreq(camp.night ? 500 : 900, 'sine', 0.15, 0.2); if (!camp.night) sayK('lantern', VOICE.toyLantern()); };
  const tapFire = () => {
    const m = camp.marsh + 1;
    if (m >= 4) { setCamp(c => ({ ...c, marsh: 0 })); sayK('marsh', VOICE.toyMarsh(), 1000); pop('😋', 700, 260); audio.playPopSound(); return; }
    setCamp(c => ({ ...c, marsh: m })); audio.playNoise(0.2, 0.15, 500, 0.6);
  };
  // ── 그림 그리기 ──
  const cvPt = (e) => { const r = canvasRef.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 640, y: (e.clientY - r.top) / r.height * 380 }; };
  const drawDown = (e) => { const c = canvasRef.current; if (!c) return; try { c.setPointerCapture(e.pointerId); } catch { /* 무시 */ } drawRef.current = cvPt(e); const ctx = c.getContext('2d'); const p = drawRef.current; ctx.fillStyle = crayon < 0 ? '#ffffff' : CRAYONS[crayon]; ctx.beginPath(); ctx.arc(p.x, p.y, crayon < 0 ? 16 : 6, 0, Math.PI * 2); ctx.fill(); };
  const drawMove = (e) => { const a = drawRef.current, c = canvasRef.current; if (!a || !c) return; const b = cvPt(e), ctx = c.getContext('2d'); ctx.strokeStyle = crayon < 0 ? '#ffffff' : CRAYONS[crayon]; ctx.lineWidth = crayon < 0 ? 32 : 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); drawRef.current = b; };
  const drawUp = () => { drawRef.current = null; };
  const clearDraw = () => { const c = canvasRef.current; if (c) { const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 380); } audio.playNoise(0.2, 0.2, 1500, 0.6); };
  useEffect(() => { if (st === 'draw' && canvasRef.current) { const ctx = canvasRef.current.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 380); } }, [st]);
  // ── 피아노 ──
  const playKey = (i, f) => { setKeyOn(i); audio.playFreq(f, 'triangle', 0.6, 0.35); later(() => setKeyOn(k => (k === i ? -1 : k)), 220); };
  // ── 인형 ──
  const tapDoll = (d) => {
    setDoll(o => ({ id: d.id, key: o.key + 1 }));
    if (d.id === 'lion') { audio.playFreq(120, 'sawtooth', 0.6, 0.25); audio.playNoise(0.5, 0.15, 300, 0.5); }
    else if (d.id === 'giraffe') { [0, 1, 2].forEach(i => later(() => audio.playFreq(520 + i * 160, 'sine', 0.15, 0.2), i * 110)); }
    else audio.playPopSound();
    sayK('doll' + d.id, VOICE.toyDoll(d.id), 2500);
    const i = DOLLS.indexOf(d); for (let k = 0; k < 3; k++) later(() => pop('💗', 220 + i * 280 + (Math.random() - 0.5) * 80, 200), k * 140);
  };
  // ── 걸어 다니기 (놀이터 · 도서관): 발 위치(x, y), 멀수록 오래 ──
  const walkId = useRef(0);
  const walkYu = (x, y, then) => {   // 걷는 중에 다른 곳을 누르면 새 자리로 바꿔 걷는다
    const wid = ++walkId.current;
    const d = Math.hypot(x - yu.x, y - yu.y), dur = Math.max(0.25, Math.min(3.2, d / 330));
    setYu({ x, y, dur }); setWalking(d > 8);
    if (d > 8) audio.playFreq(600, 'sine', 0.06, 0.1);
    later(() => { if (walkId.current !== wid) return; setWalking(false); then(); }, dur * 1000 + 80);
  };
  // 놀이터: 바닥 누르기 · 놀이감 누르기
  const worldRef = useRef(null);
  const tapFloor = (e) => {
    if (busy.current || !worldRef.current) return;
    const r = worldRef.current.getBoundingClientRect();
    const x = Math.max(60, Math.min(PW - 60, (e.clientX - r.left) / r.width * PW)), y = Math.max(330, Math.min(548, (e.clientY - r.top) / r.height * SH));
    walkYu(x, y, () => {});
  };
  const goItem = (it, e) => {
    e.stopPropagation();
    if (busy.current) return;
    if (it.act === 'st') { walkYu(it.fx, it.fy, () => openSt(it.id)); return; }
    if (it.act === 'slide') {   // 사다리 아래 → 꼭대기 → 쓩 내려오기
      walkYu(it.fx, it.fy, () => {
        busy.current = true; sayK('slide', VOICE.toySlide(), 5000);
        setYu({ x: it.x + 76, y: it.y + 52, dur: 1.1 }); setWalking(true); audio.playFreq(500, 'sine', 0.1, 0.15);
        later(() => { setWalking(false); setReach(true); setYu({ x: it.x + 330, y: it.y + 286, dur: 0.75 }); audio.playFreq(900, 'sine', 0.7, 0.2); }, 1300);
        later(() => { setReach(false); setYu({ x: it.x + 360, y: it.y + 330, dur: 0.3 }); pop('✨', it.x + 360 - camX, it.y + 200); busy.current = false; }, 2150);
      });
      return;
    }
    if (it.act === 'balls') {   // 볼풀 앞에서 공을 퐁퐁
      walkYu(it.fx, it.fy, () => {
        sayK('balls', VOICE.toyBalls(), 5000); setReach(true);
        ['🔴', '🟡', '🟢', '🔵', '🩷'].forEach((b, k) => later(() => { pop(b, it.x + 60 + k * 60 - camX, it.y + 10 + (k % 2) * 30); audio.playFreq(500 + k * 90, 'sine', 0.12, 0.2); }, k * 150));
        later(() => setReach(false), 900);
      });
    }
  };
  // ── 장난감 도서관 ──
  const goCubby = (i) => {
    const t = TOYS[i], c = i % 10, r = Math.floor(i / 10), cx = SH_X + c * CUB + CUB / 2, cy = SH_Y + r * CUB + CUB / 2;
    if (busy.current) return;
    walkYu(Math.min(790, Math.max(70, cx)), 530, () => {
      const cur = pickRef.current;
      if (cur.includes(t.id)) { setPick(p => p.filter(q => q !== t.id)); audio.playFreq(500, 'sine', 0.08, 0.15); pop('↩️', cx, cy - 30); return; }   // 다시 누르면 선반에 돌려놓기
      if (cur.length >= TOY_RENT_MAX) { audio.playFreq(330, 'sine', 0.2, 0.25); sayK('max', VOICE.toyMax()); return; }
      busy.current = true;   // 장난감이 바구니로 날아가는 동안은 다른 칸을 못 누름
      setReach(true); setFlyer({ id: t.id, x: cx, y: cy, dx: Math.min(790, Math.max(70, cx)) - cx, dy: 480 - cy }); audio.playPopSound();
      const next = [...cur, t.id];
      later(() => { busy.current = false; setFlyer(null); setReach(false); setPick(next); say(next.length === TOY_RENT_MAX ? VOICE.toyPickTwo(t.id) : VOICE.toyPick(t.id)); }, 560);
    });
  };
  const rent = () => {
    if (!pickRef.current.length) { audio.playFreq(330, 'sine', 0.2, 0.25); sayK('libIn', VOICE.toyLibIn()); return; }
    if (busy.current) return;
    walkYu(800, 530, () => doRent());
  };
  const doRent = () => {
    const ids = pickRef.current;
    setLent(ids); setScene('lend'); setHint('대출 완료! 집 거실에 놓아 둘게요'); onRent(ids);
    later(() => { audio.playNoise(0.12, 0.4, 300, 0.8); audio.playFanfare(); }, 700);
    later(() => say(VOICE.toyLent()), 900);
  };
  const leave = () => { audio.playFreq(660, 'sine', 0.1, 0.2); onLeave(); };

  const backBtn = (onClick, text) => <button onClick={onClick} style={{ position: 'absolute', right: 14, top: 12, height: 50, padding: '0 20px', border: 'none', borderRadius: 25, background: 'rgba(255,255,255,0.95)', color: '#495057', fontFamily: JUA, fontSize: 22, cursor: 'pointer', boxShadow: '0 4px 10px -6px rgba(0,0,0,0.4)', zIndex: 1000 }}>{text}</button>;
  const hintBox = hint && scene !== 'park' && <div style={{ position: 'absolute', left: 200, right: 200, top: 14, height: 46, borderRadius: 23, background: 'rgba(255,255,255,0.93)', fontFamily: JUA, fontSize: 22, color: '#495057', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, pointerEvents: 'none' }}>{hint}</div>;
  const S = STATIONS.find(s => s.id === st);
  const flying = flyer && flyer.id;
  const camX = Math.max(0, Math.min(PW - SW, yu.x - SW / 2));   // 놀이터 카메라
  const ys = 0.62 + (yu.y - 300) / 260 * 0.45;   // 멀리(위) 있으면 작게
  const yunaWalker = (
    <div style={{ position: 'absolute', left: yu.x - 55 * ys, top: yu.y - 154 * ys, width: 110 * ys, height: 154 * ys, transition: `left ${yu.dur}s linear, top ${yu.dur}s linear, width ${yu.dur}s, height ${yu.dur}s`, zIndex: Math.round(yu.y) + 1, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, animation: walking ? 'tcBob .32s ease-in-out infinite' : undefined }}><Yuna size={110 * ys} style={{ left: 0, top: 0 }} wave={reach} /></div>
    </div>
  );

  return (
    <div ref={boxRef} style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e9ecef', borderRadius: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none' }}>
      <div ref={stageRef} style={{ position: 'relative', width: SW, height: SH, flex: 'none', transform: `scale(${sc})`, transformOrigin: '50% 50%', overflow: 'hidden' }}>

        {/* ── 지하주차장 → 엘리베이터 ── */}
        {scene === 'park' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #868e96 0 62%, #5c636a 62%)' }}>
          {[150, 520].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 0, width: 60, height: 350, background: '#adb5bd', borderBottom: '18px solid #ffd43b' }}><div style={{ marginTop: 60, textAlign: 'center', fontFamily: JUA, fontSize: 30, color: '#1c4f9c', background: '#fff' }}>B1</div></div>)}
          {[0, 1, 2, 3].map(i => <div key={i} style={{ position: 'absolute', left: 40 + i * 120, top: 400, width: 6, height: 140, background: '#f8f9fa', transform: 'skewX(-20deg)' }} />)}
          <DadCarSide style={{ left: 40, top: 360 }} />
          <div style={{ position: 'absolute', left: 120, top: 316, background: 'rgba(255,255,255,0.9)', borderRadius: 14, padding: '2px 14px', fontFamily: JUA, fontSize: 22, color: '#495057' }}>🚙 아빠 차 주차 완료!</div>
          <div style={{ position: 'absolute', left: 30, top: 24, background: '#1c4f9c', color: '#fff', fontFamily: JUA, fontSize: 30, padding: '6px 18px', borderRadius: 12 }}>🅿️ 가족센터 지하주차장 B1</div>
          {/* 엘리베이터 */}
          <div style={{ position: 'absolute', left: 700, top: 120, width: 230, height: 300, background: '#ced4da', border: '10px solid #adb5bd', borderBottom: 'none', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: '#fff9db' }} />
            {elev.inside && <Yuna size={70} style={{ left: 80, top: 160 }} />}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(90deg, #dee2e6, #f1f3f5)', borderRight: '2px solid #868e96', transform: `translateX(${-elev.open * 110}px)`, transition: 'transform .6s ease' }} />
            <div style={{ position: 'absolute', right: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(270deg, #dee2e6, #f1f3f5)', borderLeft: '2px solid #868e96', transform: `translateX(${elev.open * 110}px)`, transition: 'transform .6s ease' }} />
          </div>
          <div style={{ position: 'absolute', left: 765, top: 62, width: 100, height: 46, borderRadius: 10, background: '#212529', color: '#ff6b6b', fontFamily: JUA, fontSize: 32, textAlign: 'center', lineHeight: '46px' }}>{elev.floor === '2' ? '▲ 2' : elev.floor === '1' ? '▲ 1' : 'B1'}</div>
          {!elev.inside && <Yuna size={90} style={{ left: elev.walk ? 770 : 250, top: 300, transition: 'left 2s linear' }} />}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: JUA, fontSize: 26, color: '#fff' }}>🛗 엘리베이터 타고 2층으로!</div>
        </div>}

        {/* ── 2층 복도: 앞 = 아이사랑 놀이터, 오른쪽 = 장난감 도서관 ── */}
        {scene === 'lobby' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff9ef 0 64%, #e3c9a0 64%)' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 356, height: 8, background: '#c9a77c' }} />
          {/* 오른쪽 벽 (비스듬히) */}
          <div style={{ position: 'absolute', right: 0, top: 0, width: 230, height: 560, background: '#f1e6d6', clipPath: 'polygon(0 18%, 100% 0, 100% 100%, 0 70%)' }} />
          <button onClick={goLib} style={{ position: 'absolute', right: 40, top: 110, width: 150, height: 260, border: 'none', padding: 0, cursor: 'pointer', background: 'transparent' }}>
            <div style={{ position: 'absolute', inset: 0, background: '#4dabf7', clipPath: 'polygon(0 10%, 100% 0, 100% 100%, 0 88%)' }} />
            <div style={{ position: 'absolute', left: 14, top: 40, right: 8, bottom: 40, background: 'rgba(255,255,255,0.75)', clipPath: 'polygon(0 6%, 100% 0, 100% 100%, 0 92%)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: JUA, color: '#1c4f9c' }}>
              <div style={{ fontSize: 52 }}>🧸</div><div style={{ fontSize: 26, lineHeight: 1.1 }}>장난감<br />도서관</div><div style={{ fontSize: 34, marginTop: 6 }}>➡️</div>
            </div>
          </button>
          {/* 앞: 아이사랑 놀이터 */}
          <button onClick={goPlay} style={{ position: 'absolute', left: 290, top: 70, width: 400, height: 290, border: 'none', padding: 0, cursor: 'pointer', background: 'transparent' }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: '200px 200px 0 0', background: 'conic-gradient(from 270deg at 50% 100%, #ff6b6b, #ffa94d, #ffd43b, #69db7c, #4dabf7, #9775fa, #ff6b6b 50%, transparent 50%)' }} />
            <div style={{ position: 'absolute', left: 34, right: 34, top: 34, bottom: 0, borderRadius: '170px 170px 0 0', background: 'linear-gradient(180deg, #e7f5ff, #c5f6fa)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: JUA }}>
              <div style={{ fontSize: 30, color: '#e8590c' }}>🌈 아이사랑 놀이터</div>
              <div style={{ fontSize: 46, marginTop: 6 }}>🤸🧱⛺🎨🎹🐼</div>
              <div style={{ fontSize: 20, color: '#495057', marginTop: 6 }}>콕 눌러 들어가요</div>
            </div>
          </button>
          <div style={{ position: 'absolute', left: 40, top: 80, width: 170, height: 150, background: '#a5d8ff', border: '10px solid #fff', borderRadius: 8, boxShadow: 'inset 0 -40px 0 #b2f2bb' }} />
          <div style={{ position: 'absolute', left: 60, top: 250, fontFamily: JUA, fontSize: 40, color: '#adb5bd' }}>2F</div>
          <div style={{ position: 'absolute', left: 160, top: 268, fontSize: 70 }}>🪴</div>
          <Yuna size={110 * yPos.s} style={{ left: yPos.x - 55 * yPos.s, top: yPos.y, transition: 'left .9s ease, top .9s ease, width .9s, height .9s' }} />
          {lent.length > 0 && <div style={{ position: 'absolute', left: 300, top: 380, background: 'rgba(255,255,255,0.92)', borderRadius: 18, padding: '6px 16px', fontFamily: JUA, fontSize: 22, color: '#1c7ed6' }}>🧸 빌린 장난감 {lent.map(id => TOY_BY_ID[id].emoji).join(' ')}</div>}
          <button onClick={leave} style={{ position: 'absolute', left: 24, bottom: 22, height: 64, padding: '0 26px', border: 'none', borderRadius: 32, background: '#1c4f9c', color: '#fff', fontFamily: JUA, fontSize: 26, cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.5)' }}>🛗 집에 가기</button>
        </div>}

        {/* ── 아이사랑 놀이터 ── */}
        {scene === 'play' && !st && <div style={{ position: 'absolute', inset: 0, background: '#fff4e6' }}>
          <div ref={worldRef} onClick={tapFloor} style={{ position: 'absolute', left: 0, top: 0, width: PW, height: SH, transform: `translateX(${-camX}px)`, transition: `transform ${yu.dur}s linear` }}>
            {/* 벽 · 창문 · 무지개 띠 · 바닥 매트 */}
            <div style={{ position: 'absolute', left: 0, top: 0, width: PW, height: FLOOR_Y, background: 'linear-gradient(180deg, #fff9ef, #ffeccc)' }} />
            {Array.from({ length: 8 }, (_, i) => 260 + i * 360).filter(x => Math.abs(x - 735) > 230).map(x => <div key={x} style={{ position: 'absolute', left: x, top: 40, width: 150, height: 120, background: 'linear-gradient(180deg, #a5d8ff 0 70%, #b2f2bb 70%)', border: '8px solid #fff', borderRadius: 10, boxShadow: '0 2px 0 #e9d8b8' }} />)}
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y - 18, width: PW, height: 18, background: 'repeating-linear-gradient(90deg, #ff6b6b 0 60px, #ffd43b 60px 120px, #69db7c 120px 180px, #4dabf7 180px 240px, #b197fc 240px 300px)' }} />
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y, width: PW, height: SH - FLOOR_Y, background: '#ffd8a8', backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,0.35) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.35) 75%), linear-gradient(45deg, rgba(255,255,255,0.35) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.35) 75%)', backgroundSize: '90px 90px', backgroundPosition: '0 0, 45px 45px' }} />
            {/* 들어오는 곳: 신발장 */}
            <div style={{ position: 'absolute', left: 16, top: 110, width: 150, height: 130, background: '#e9c995', border: '6px solid #c08552', borderRadius: 8, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', alignItems: 'center', justifyItems: 'center', fontSize: 28 }}>{['👟', '🥿', '👟', '🩴', '👟', '🥾'].map((x, i) => <span key={i}>{x}</span>)}</div>
            <div style={{ position: 'absolute', left: 16, top: 70, fontFamily: JUA, fontSize: 24, color: '#e8590c', whiteSpace: 'nowrap' }}>🌈 아이사랑 놀이터</div>
            {PLAY_ITEMS.map(it => (
              <button key={it.id} onClick={(e) => goItem(it, e)} style={{ position: 'absolute', left: it.x, top: it.y, width: it.w, height: it.h, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', zIndex: Math.round(it.fy) - 1 }}>
                {it.art}
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: -8, display: 'flex', justifyContent: 'center' }}><span style={{ whiteSpace: 'nowrap', background: 'rgba(255,255,255,0.92)', borderRadius: 12, padding: '2px 12px', fontFamily: JUA, fontSize: 20, color: '#495057' }}>{it.label}</span></div>
              </button>
            ))}
            {yunaWalker}
          </div>
          {camX > 10 && <div style={{ position: 'absolute', left: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>◀</div>}
          {camX < PW - SW - 10 && <div style={{ position: 'absolute', right: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>▶</div>}
          {backBtn(backLobby, '⬅ 2층 복도')}
        </div>}

        {scene === 'play' && st && <div style={{ position: 'absolute', inset: 0, background: S.bg }}>
          {st === 'jump' && <div onPointerDown={doJump} style={{ position: 'absolute', inset: 0, cursor: 'pointer' }}>
            <svg width="560" height="200" viewBox="0 0 560 200" style={{ position: 'absolute', left: 220, top: 340 }}>
              {[60, 160, 280, 400, 500].map(x => <rect key={x} x={x - 6} y="80" width="12" height="110" rx="4" fill="#495057" />)}
              <ellipse cx="280" cy="80" rx="270" ry="60" fill="#1971c2" /><ellipse cx="280" cy="80" rx="230" ry="44" fill="#212529" />
              <ellipse cx="280" cy="80" rx="230" ry="44" fill="none" stroke="#ffd43b" strokeWidth="6" strokeDasharray="14 10" />
            </svg>
            <div key={jump.key} style={{ position: 'absolute', left: 440, top: 230, width: 120, height: 170, animation: jump.key ? `tcJump${Math.round(jump.high * 2)} .75s cubic-bezier(.3,.6,.4,1)` : undefined }}><Yuna size={120} style={{ left: 0, top: 0 }} wave={jump.high > 1.5} /></div>
            <div style={{ position: 'absolute', left: 30, top: 90, background: '#fff', borderRadius: 18, padding: '8px 18px', fontFamily: JUA, fontSize: 30, color: '#1971c2' }}>🤸 {jump.n}번 뛰었어요</div>
          </div>}

          {st === 'blocks' && <>
            <div style={{ position: 'absolute', left: 150, top: 80, width: 700, height: 380, background: '#f8f9fa', border: '10px solid #ced4da', borderRadius: 14, display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gridTemplateRows: 'repeat(6, 1fr)', padding: 6, gap: 4, boxSizing: 'border-box', backgroundImage: 'radial-gradient(#ced4da 3px, transparent 3.5px)', backgroundSize: '68px 60px' }}>
              {Array.from({ length: 60 }, (_, k) => <button key={k} onClick={() => tapPeg(k)} style={{ border: 'none', borderRadius: 8, padding: 0, cursor: 'pointer', background: pegs[k] != null ? PEG_COLS[pegs[k]] : 'transparent', boxShadow: pegs[k] != null ? 'inset 0 -6px 0 rgba(0,0,0,0.18), 0 3px 4px rgba(0,0,0,0.2)' : 'none', animation: pegs[k] != null ? 'tcStick .2s ease-out' : undefined }} />)}
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 478, display: 'flex', justifyContent: 'center', gap: 14 }}>
              {PEG_COLS.map((c, i) => <button key={c} onClick={() => { setPeg(i); audio.playFreq(600 + i * 70, 'sine', 0.06, 0.15); }} style={{ width: 66, height: 66, borderRadius: 14, border: peg === i ? '6px solid #212529' : '6px solid #fff', background: c, cursor: 'pointer', boxShadow: 'inset 0 -8px 0 rgba(0,0,0,0.18)' }} />)}
              <button onClick={() => { setPegs({}); audio.playNoise(0.3, 0.3, 700, 0.8); }} style={{ height: 66, padding: '0 18px', borderRadius: 18, border: 'none', background: '#fff', fontFamily: JUA, fontSize: 22, color: '#495057', cursor: 'pointer' }}>모두 떼기</button>
            </div>
          </>}

          {st === 'camp' && <>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 380, bottom: 0, background: '#8ce99a' }} />
            <button onClick={tapTent} style={{ position: 'absolute', left: 90, top: 120, width: 380, height: 300, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
              <svg width="380" height="300" viewBox="0 0 380 300">
                <polygon points="190,10 370,290 10,290" fill="#ff922b" /><polygon points="190,10 250,290 130,290" fill={camp.tent ? '#5c3d1e' : '#fd7e14'} />
                {!camp.tent && <line x1="190" y1="10" x2="190" y2="290" stroke="#e8590c" strokeWidth="4" />}
              </svg>
              {camp.tent && <Yuna size={70} style={{ left: 155, top: 190 }} wave />}
            </button>
            <button onClick={tapLantern} style={{ position: 'absolute', left: 540, top: 250, width: 90, height: 140, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
              <svg width="90" height="140" viewBox="0 0 90 140"><rect x="30" y="0" width="30" height="14" rx="5" fill="#495057" /><rect x="15" y="14" width="60" height="96" rx="12" fill={camp.night ? '#ffec99' : '#e9ecef'} stroke="#495057" strokeWidth="6" /><rect x="10" y="108" width="70" height="20" rx="6" fill="#495057" /></svg>
            </button>
            <button onClick={tapFire} style={{ position: 'absolute', left: 680, top: 270, width: 230, height: 160, border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}>
              <svg width="230" height="160" viewBox="0 0 230 160">
                <rect x="30" y="120" width="170" height="22" rx="10" fill="#a0673a" transform="rotate(-10 115 130)" /><rect x="30" y="120" width="170" height="22" rx="10" fill="#8b5a2b" transform="rotate(10 115 130)" />
                <path d="M115 40 Q140 80 130 110 Q115 125 100 110 Q90 80 115 40 Z" fill="#ff6b6b" /><path d="M115 70 Q128 92 122 108 Q115 115 108 108 Q102 92 115 70 Z" fill="#ffd43b" />
                <line x1="200" y1="20" x2="130" y2="70" stroke="#c08552" strokeWidth="6" strokeLinecap="round" />
                <rect x="118" y="60" width="26" height="22" rx="8" fill={['#ffffff', '#fff3bf', '#ffd8a8', '#e8a868'][camp.marsh]} transform="rotate(-35 131 71)" />
              </svg>
            </button>
            <div style={{ position: 'absolute', left: 120, top: 440, fontFamily: JUA, fontSize: 24, color: '#2b8a3e' }}>⛺ 텐트 · 🏮 랜턴 · 🔥 모닥불(장난감)을 눌러요 {camp.marsh > 0 ? `· 마시멜로 굽는 중 ${'🔸'.repeat(camp.marsh)}` : ''}</div>
            {camp.night && <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 585px 310px, rgba(255,236,153,0.15) 0 90px, rgba(10,20,50,0.6) 260px)', pointerEvents: 'none' }}>{[80, 230, 400, 820, 900].map((x, i) => <span key={x} style={{ position: 'absolute', left: x, top: 90 + (i % 3) * 30, fontSize: 26 }}>⭐</span>)}</div>}
          </>}

          {st === 'draw' && <>
            <div style={{ position: 'absolute', left: 170, top: 76, width: 660, height: 400, background: '#c08552', borderRadius: 12, padding: 10, boxSizing: 'border-box' }}>
              <canvas ref={canvasRef} width={640} height={380} onPointerDown={drawDown} onPointerMove={drawMove} onPointerUp={drawUp} onPointerCancel={drawUp} style={{ width: 640, height: 380, background: '#fff', borderRadius: 6, touchAction: 'none', cursor: 'crosshair', display: 'block' }} />
            </div>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 488, display: 'flex', justifyContent: 'center', gap: 12 }}>
              {CRAYONS.map((c, i) => <button key={c} onClick={() => setCrayon(i)} style={{ width: 56, height: 56, borderRadius: 28, border: crayon === i ? '6px solid #fff' : '6px solid transparent', outline: crayon === i ? '3px solid #212529' : 'none', background: c, cursor: 'pointer' }} />)}
              <button onClick={() => setCrayon(-1)} style={{ height: 56, padding: '0 14px', borderRadius: 20, border: crayon < 0 ? '4px solid #212529' : '4px solid transparent', background: '#fff', fontFamily: JUA, fontSize: 20, cursor: 'pointer' }}>🧽 지우개</button>
              <button onClick={clearDraw} style={{ height: 56, padding: '0 14px', borderRadius: 20, border: 'none', background: '#fff', fontFamily: JUA, fontSize: 20, cursor: 'pointer' }}>🗑 새 종이</button>
            </div>
          </>}

          {st === 'piano' && <div style={{ position: 'absolute', left: 120, top: 120, width: 760, height: 360, background: '#212529', borderRadius: 24, padding: '50px 20px 20px', boxSizing: 'border-box' }}>
            <div style={{ position: 'absolute', left: 30, top: 12, fontFamily: JUA, fontSize: 22, color: '#ced4da' }}>🎹 전자피아노</div>
            <div style={{ position: 'relative', display: 'flex', gap: 4, height: '100%' }}>
              {KEYS.map(([n, f, c], i) => <button key={i} onPointerDown={() => playKey(i, f)} style={{ flex: 1, border: 'none', borderRadius: '0 0 12px 12px', background: keyOn === i ? c : '#fff', cursor: 'pointer', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 14, fontFamily: JUA, fontSize: 26, color: c, transform: keyOn === i ? 'translateY(4px)' : 'none', transition: 'transform .05s', boxShadow: `inset 0 -14px 0 ${c}55` }}><span style={{ color: keyOn === i ? '#fff' : c }}>{n}</span></button>)}
              {[0, 1, 3, 4, 5].map(i => <div key={i} style={{ position: 'absolute', left: `${(i + 1) * 12.5 - 3}%`, top: 0, width: '6%', height: '55%', background: '#343a40', borderRadius: '0 0 6px 6px', pointerEvents: 'none' }} />)}
            </div>
          </div>}

          {st === 'dolls' && <>
            {DOLLS.map((d, i) => (
              <button key={d.id} onClick={() => tapDoll(d)} style={{ position: 'absolute', left: 90 + i * 280, top: 150, width: 260, height: 300, border: 'none', borderRadius: '50% 50% 30px 30px', background: d.bg, cursor: 'pointer', padding: 0, boxShadow: '0 10px 16px -10px rgba(0,0,0,0.4)' }}>
                <div key={doll.id === d.id ? doll.key : 0} style={{ fontSize: 170, lineHeight: 1, animation: doll.id === d.id ? 'tcSquish .6s ease-out' : undefined }}>{d.emoji}</div>
                <div style={{ fontFamily: JUA, fontSize: 30, color: '#495057' }}>{d.name} 인형</div>
              </button>
            ))}
          </>}
          {backBtn(() => { setSt(null); setHint('하고 싶은 놀이를 콕 눌러요'); audio.playFreq(520, 'sine', 0.08, 0.15); }, '⬅ 놀이터')}
        </div>}

        {/* ── 장난감 도서관: 10칸 × 3줄 정사각형 선반, 유나가 걸어가서 고른다 ── */}
        {scene === 'lib' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #e7f5ff 0 345px, #e3c9a0 345px)' }}>
          <div style={{ position: 'absolute', left: SH_X - 12, top: SH_Y - 12, width: CUB * 10 + 24, height: CUB * 3 + 24, background: '#b07a45', borderRadius: 10, boxShadow: '0 10px 16px -10px rgba(0,0,0,0.5)' }} />
          {TOYS.slice(0, 30).map((t, i) => {
            const c = i % 10, r = Math.floor(i / 10), taken = pick.includes(t.id) || flying === t.id;
            return (
              <button key={t.id} onClick={() => goCubby(i)} style={{ position: 'absolute', left: SH_X + c * CUB + 3, top: SH_Y + r * CUB + 3, width: CUB - 6, height: CUB - 6, border: 'none', borderRadius: 6, background: ['#fff9db', '#e7f5ff', '#fff0f6'][(c + r) % 3], boxShadow: 'inset 0 6px 8px -4px rgba(0,0,0,0.25)', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 46, lineHeight: 1, opacity: taken ? 0.15 : 1, filter: taken ? 'grayscale(1)' : 'none' }}>{t.emoji}</span>
              </button>
            );
          })}
          <div style={{ position: 'absolute', left: SH_X, top: SH_Y + CUB * 3 + 16, fontFamily: JUA, fontSize: 18, color: '#7c4a1e' }}>🧸 장난감 선반 · 칸을 누르면 유나가 가서 꺼내요</div>
          {/* 대출 · 반납 책상 */}
          <div style={{ position: 'absolute', left: 820, top: 400, width: 170, height: 150, background: '#c08552', borderRadius: '16px 16px 0 0', textAlign: 'center', fontFamily: JUA, color: '#fff' }}>
            <div style={{ fontSize: 50, lineHeight: 1, marginTop: -40 }}>👩‍🏫</div>
            <div style={{ fontSize: 20, marginTop: 2 }}>🧸 대출 · 반납</div>
            {rented && rented.length > 0 && <div style={{ fontSize: 14, opacity: 0.9 }}>반납 {rented.map(id => TOY_BY_ID[id].emoji).join(' ')}</div>}
            <button onClick={rent} style={{ marginTop: 6, width: 150, height: 54, border: 'none', borderRadius: 20, background: pick.length ? '#1c7ed6' : '#adb5bd', color: '#fff', fontFamily: JUA, fontSize: 22, cursor: 'pointer' }}>빌리기 {pick.length}/{TOY_RENT_MAX}</button>
          </div>
          {yunaWalker}
          {/* 유나 바구니 */}
          <div style={{ position: 'absolute', left: yu.x - 34, top: yu.y - 70, width: 68, height: 40, borderRadius: '6px 6px 18px 18px', background: 'repeating-linear-gradient(90deg, #ffa94d 0 8px, #ff922b 8px 16px)', transition: `left ${yu.dur}s linear, top ${yu.dur}s linear`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, zIndex: 30, pointerEvents: 'none' }}>{pick.map(id => <span key={id}>{TOY_BY_ID[id].emoji}</span>)}</div>
          {flyer && <span ref={(el) => { if (el && !el.dataset.go) { el.dataset.go = 1; el.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${flyer.dx}px, ${flyer.dy}px) scale(0.6)` }], { duration: 550, easing: 'ease-in', fill: 'forwards' }); } }} style={{ position: 'absolute', left: flyer.x - 25, top: flyer.y - 25, fontSize: 46, lineHeight: '50px', pointerEvents: 'none', zIndex: 31 }}>{TOY_BY_ID[flyer.id].emoji}</span>}
          {backBtn(backLobby, '⬅ 2층 복도')}
        </div>}

        {scene === 'lend' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #e7f5ff 0 64%, #c08552 64%)' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 100, display: 'flex', justifyContent: 'center', gap: 40 }}>
            {lent.map(id => <div key={id} style={{ width: 220, height: 220, borderRadius: 30, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: JUA, boxShadow: '0 10px 18px -10px rgba(0,0,0,0.4)', animation: 'tcStick .4s ease-out' }}><div style={{ fontSize: 110, lineHeight: 1.1 }}>{TOY_BY_ID[id].emoji}</div><div style={{ fontSize: 28, color: '#495057' }}>{TOY_BY_ID[id].name}</div></div>)}
          </div>
          <div style={{ position: 'absolute', left: 390, top: 250, width: 220, height: 90, border: '8px solid #e03131', borderRadius: 16, color: '#e03131', fontFamily: JUA, fontSize: 40, textAlign: 'center', lineHeight: '74px', transform: 'rotate(-12deg)', animation: 'tcStamp .5s .6s ease-out both', background: 'rgba(255,255,255,0.6)' }}>대출 완료</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 380, textAlign: 'center', fontFamily: JUA, fontSize: 28, color: '#fff' }}>🏠 집에 가면 거실에 있어요!</div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 440, display: 'flex', justifyContent: 'center', gap: 20 }}>
            <button onClick={backLobby} style={{ height: 70, padding: '0 26px', border: 'none', borderRadius: 35, background: '#fff', color: '#495057', fontFamily: JUA, fontSize: 26, cursor: 'pointer' }}>⬅ 2층 복도</button>
            <button onClick={leave} style={{ height: 70, padding: '0 30px', border: 'none', borderRadius: 35, background: '#1c4f9c', color: '#fff', fontFamily: JUA, fontSize: 26, cursor: 'pointer' }}>🛗 집에 가기</button>
          </div>
        </div>}

        {hintBox}
        {pops.map(p => <span key={p.k} style={{ position: 'absolute', left: p.x - 20, top: p.y, fontSize: 42, pointerEvents: 'none', animation: 'tcPop 1.1s ease-out forwards', zIndex: 1001 }}>{p.emoji}</span>)}
        <style>{`
          @keyframes tcBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-7px) } }
          @keyframes tcPop { 0% { transform: translateY(0) scale(0.6); opacity: 0 } 20% { opacity: 1; transform: translateY(-20px) scale(1.1) } 100% { transform: translateY(-110px) scale(1); opacity: 0 } }
          @keyframes tcStick { 0% { transform: scale(1.4); opacity: 0.4 } 100% { transform: none; opacity: 1 } }
          @keyframes tcSquish { 0% { transform: scale(1) } 30% { transform: scale(1.18, 0.85) } 60% { transform: scale(0.92, 1.1) } 100% { transform: none } }
          @keyframes tcStamp { 0% { transform: rotate(-12deg) scale(2.4); opacity: 0 } 100% { transform: rotate(-12deg) scale(1); opacity: 1 } }
          ${[2, 3, 4, 5, 6].map(n => `@keyframes tcJump${n} { 0% { transform: translateY(0) scaleY(0.88) } 45% { transform: translateY(-${n * 55}px) scaleY(1.05) } 100% { transform: translateY(0) } }`).join('\n')}
        `}</style>
      </div>
    </div>
  );
}
