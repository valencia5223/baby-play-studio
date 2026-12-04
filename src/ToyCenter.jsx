// 🧸 군포시가족센터 (장난감도서관 · 아이사랑 놀이터): 지하주차장 → 엘리베이터로 2층 → 앞은 아이사랑 놀이터, 오른쪽은 장난감 도서관
//  - 아이사랑 놀이터: 방방 · 블록 벽 · 캠핑 놀이 · 그림 그리기 · 전자피아노 · 인형(판다 · 사자 · 기린)
//  - 장난감 도서관: 장난감 두 개까지 골라 빌리면 집 거실의 장난감이 바뀐다 (onRent → AdventureGame 이 집에 놓음)
//  화면은 1000×560 무대를 상자 크기에 맞춰 줄여 그린다 (ConvenienceStore.jsx 와 같은 방식)
import React, { useEffect, useRef, useState } from 'react';
import { TOYS, TOY_BY_ID, TOY_RENT_MAX } from './toyData.js';

const JUA = "'Jua', 'Pretendard', sans-serif";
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
function Yuna({ size = 120, style, wave }) {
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
  const [pick, setPick] = useState([]);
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
  const goPlay = () => walkTo(450, 300, 0.7, () => { setYPos({ x: 450, y: 380, s: 1 }); setScene('play'); setSt(null); setHint('하고 싶은 놀이를 콕 눌러요'); say(VOICE.toyPlayIn()); });
  const goLib = () => walkTo(760, 360, 0.85, () => { setYPos({ x: 450, y: 380, s: 1 }); setScene('lib'); setPick([]); setHint(`빌리고 싶은 장난감을 ${TOY_RENT_MAX}개까지 골라요`); say(rented && rented.length ? VOICE.toyLibReturn() : VOICE.toyLibIn()); });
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
  // ── 장난감 도서관 ──
  const togglePick = (id) => {
    if (pick.includes(id)) { setPick(p => p.filter(q => q !== id)); audio.playFreq(500, 'sine', 0.08, 0.15); return; }
    if (pick.length >= TOY_RENT_MAX) { audio.playFreq(330, 'sine', 0.2, 0.25); sayK('max', VOICE.toyMax()); return; }
    const next = [...pick, id]; setPick(next); audio.playPopSound();
    say(next.length === TOY_RENT_MAX ? VOICE.toyPickTwo(id) : VOICE.toyPick(id));
  };
  const rent = () => {
    if (!pick.length) { audio.playFreq(330, 'sine', 0.2, 0.25); return; }
    setLent(pick); setScene('lend'); setHint('대출 완료! 집 거실에 놓아 둘게요'); onRent(pick);
    later(() => { audio.playNoise(0.12, 0.4, 300, 0.8); audio.playFanfare(); }, 700);
    later(() => say(VOICE.toyLent()), 900);
  };
  const leave = () => { audio.playFreq(660, 'sine', 0.1, 0.2); onLeave(); };

  const backBtn = (onClick, text) => <button onClick={onClick} style={{ position: 'absolute', right: 14, top: 12, height: 50, padding: '0 20px', border: 'none', borderRadius: 25, background: 'rgba(255,255,255,0.95)', color: '#495057', fontFamily: JUA, fontSize: 22, cursor: 'pointer', boxShadow: '0 4px 10px -6px rgba(0,0,0,0.4)', zIndex: 20 }}>{text}</button>;
  const hintBox = hint && scene !== 'park' && <div style={{ position: 'absolute', left: 200, right: 200, top: 14, height: 46, borderRadius: 23, background: 'rgba(255,255,255,0.93)', fontFamily: JUA, fontSize: 22, color: '#495057', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 19, pointerEvents: 'none' }}>{hint}</div>;
  const S = STATIONS.find(s => s.id === st);

  return (
    <div ref={boxRef} style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e9ecef', borderRadius: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none' }}>
      <div ref={stageRef} style={{ position: 'relative', width: SW, height: SH, flex: 'none', transform: `scale(${sc})`, transformOrigin: '50% 50%', overflow: 'hidden' }}>

        {/* ── 지하주차장 → 엘리베이터 ── */}
        {scene === 'park' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #868e96 0 62%, #5c636a 62%)' }}>
          {[150, 520].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 0, width: 60, height: 350, background: '#adb5bd', borderBottom: '18px solid #ffd43b' }}><div style={{ marginTop: 60, textAlign: 'center', fontFamily: JUA, fontSize: 30, color: '#1c4f9c', background: '#fff' }}>B1</div></div>)}
          {[0, 1, 2, 3].map(i => <div key={i} style={{ position: 'absolute', left: 40 + i * 120, top: 400, width: 6, height: 140, background: '#f8f9fa', transform: 'skewX(-20deg)' }} />)}
          <div style={{ position: 'absolute', left: 90, top: 330, fontSize: 150, lineHeight: 1 }}>🚙</div>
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
              <div style={{ fontSize: 52 }}>📚</div><div style={{ fontSize: 26, lineHeight: 1.1 }}>장난감<br />도서관</div><div style={{ fontSize: 34, marginTop: 6 }}>➡️</div>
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
        {scene === 'play' && !st && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff4e6 0 50%, #ffe8cc 50%)' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 70, height: 14, background: 'repeating-linear-gradient(90deg, #ff6b6b 0 60px, #ffd43b 60px 120px, #69db7c 120px 180px, #4dabf7 180px 240px)' }} />
          {STATIONS.map(s => (
            <button key={s.id} onClick={() => openSt(s.id)} style={{ position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h, border: '5px solid #fff', borderRadius: 26, background: s.bg, cursor: 'pointer', boxShadow: '0 8px 16px -10px rgba(0,0,0,0.45)', fontFamily: JUA, padding: 0 }}>
              <div style={{ fontSize: s.id === 'dolls' ? 62 : 86, lineHeight: 1.1, whiteSpace: 'nowrap', margin: s.id === 'dolls' ? '14px 0 10px' : 0 }}>{s.id === 'dolls' ? '🐼🦁🦒' : s.emoji}</div>
              <div style={{ fontSize: 30, color: '#495057' }}>{s.label}</div>
            </button>
          ))}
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

        {/* ── 장난감 도서관 ── */}
        {scene === 'lib' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #e7f5ff 0 70%, #d0bfa5 70%)' }}>
          <div style={{ position: 'absolute', left: 30, top: 80, width: 700, height: 420, background: '#c08552', borderRadius: 14, padding: 14, boxSizing: 'border-box', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: 14 }}>
            {TOYS.map(t => {
              const on = pick.includes(t.id);
              return (
                <button key={t.id} onClick={() => togglePick(t.id)} style={{ position: 'relative', border: on ? '6px solid #1c7ed6' : '6px solid #f1e6d6', borderRadius: 20, background: on ? '#e7f5ff' : '#fffaf2', cursor: 'pointer', fontFamily: JUA, padding: 0, transform: on ? 'scale(1.04)' : 'none', transition: 'transform .15s', boxShadow: '0 6px 10px -8px rgba(0,0,0,0.5)' }}>
                  <div style={{ fontSize: 76, lineHeight: 1.1 }}>{t.emoji}</div>
                  <div style={{ fontSize: 24, color: '#495057' }}>{t.name}</div>
                  {on && <div style={{ position: 'absolute', right: -8, top: -8, width: 40, height: 40, borderRadius: 20, background: '#1c7ed6', color: '#fff', fontSize: 26, lineHeight: '40px' }}>✓</div>}
                </button>
              );
            })}
          </div>
          <div style={{ position: 'absolute', left: 760, top: 90, width: 210, textAlign: 'center' }}>
            <div style={{ fontSize: 110, lineHeight: 1 }}>👩‍🏫</div>
            <div style={{ background: '#1c7ed6', color: '#fff', fontFamily: JUA, fontSize: 24, borderRadius: 12, padding: '6px 0', marginTop: 6 }}>📚 대출 · 반납</div>
            <div style={{ background: '#fff', borderRadius: 14, padding: '8px 4px', marginTop: 10, fontFamily: JUA, fontSize: 20, color: '#495057', minHeight: 70 }}>
              {pick.length ? pick.map(id => TOY_BY_ID[id].emoji).join(' ') : '두 개까지 빌릴 수 있어요'}
              {rented && rented.length > 0 && <div style={{ fontSize: 16, color: '#868e96', marginTop: 4 }}>반납: {rented.map(id => TOY_BY_ID[id].emoji).join(' ')}</div>}
            </div>
            <button onClick={rent} style={{ marginTop: 14, width: 210, height: 80, border: 'none', borderRadius: 26, background: pick.length ? '#1c7ed6' : '#adb5bd', color: '#fff', fontFamily: JUA, fontSize: 28, cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.5)' }}>📚 빌리기 {pick.length}/{TOY_RENT_MAX}</button>
          </div>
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
        {pops.map(p => <span key={p.k} style={{ position: 'absolute', left: p.x - 20, top: p.y, fontSize: 42, pointerEvents: 'none', animation: 'tcPop 1.1s ease-out forwards', zIndex: 25 }}>{p.emoji}</span>)}
        <style>{`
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
