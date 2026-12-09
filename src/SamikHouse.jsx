// 👵 삼익소월 할머니 · 할아버지 댁 (산본 삼익소월아파트 382동 304호, 48평)
//  382동 앞에 주차 → 공동현관에서 3 · 0 · 4 누르고 호출 (이모가 '누구세요?' → 문 열림) → 엘리베이터 3층 → 304호
//  집에는 할머니 · 할아버지 · 이모. 거실은 할아버지의 오디오(진공관 앰프 · 큰 스피커 · 턴테이블 · 엉킨 줄 · LP 더미)로 어질러져 있다
//  화면은 1000×560 무대를 상자 크기에 맞춰 줄여 그린다 (GrandpaHouse.jsx 와 같은 방식)
import React, { useEffect, useRef, useState } from 'react';
import { Yuna, DadCarSide } from './ToyCenter.jsx';

const JUA = "'Jua', 'Pretendard', sans-serif";
const SW = 1000, SH = 560;
const nowMs = () => performance.now();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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

// ── 사람 (앞모습, 발바닥 y≈206): 할아버지(회색 머리 · 안경 · 갈색 윗옷) · 할머니(회색 파마 · 보라 윗옷) · 이모(긴 머리 · 노란 니트) ──
const PEOPLE = {
  grandpa: { top: '#a9744f', pants: '#495057', hair: '#b9b9b9', glasses: true },
  grandma: { top: '#b197fc', pants: '#868e96', hair: '#c8c8c8' },
  imo: { top: '#ffd43b', pants: '#5b7db1', hair: '#3b2a20' }
};
function Person({ who, size = 110, pose = 'stand', style }) {
  const P = PEOPLE[who], skin = '#f6d2b4';
  // 팔: 어깨 (30,86) · (90,86) → 손
  const hands = pose === 'wave' ? [[8, 48], [112, 48]] : pose === 'peek' ? [[50, 42], [70, 42]] : pose === 'give' ? [[22, 118], [98, 118]] : [[18, 142], [102, 142]];
  const elbow = (sx, hx, hy) => pose === 'peek' ? `M${sx} 86 Q${sx + (hx - sx) * 0.2} 112 ${hx} ${hy}` : `M${sx} 86 L${hx} ${hy}`;
  return (
    <svg width={size} height={size * 1.75} viewBox="0 0 120 210" style={{ position: 'absolute', overflow: 'visible', ...style }}>
      {who === 'imo' && <path d="M32 36 Q30 8 60 8 Q90 8 88 36 L94 96 Q60 104 26 96 Z" fill={P.hair} />}
      <rect x="40" y="140" width="17" height="56" rx="6" fill={P.pants} /><rect x="63" y="140" width="17" height="56" rx="6" fill={P.pants} />
      <ellipse cx="48" cy="200" rx="13" ry="6" fill={who === 'imo' ? '#f8f9fa' : '#3b3b3b'} /><ellipse cx="72" cy="200" rx="13" ry="6" fill={who === 'imo' ? '#f8f9fa' : '#3b3b3b'} />
      <path d="M30 78 Q60 68 90 78 L94 146 L26 146 Z" fill={P.top} />
      {who === 'grandpa' && <><path d="M50 74 L60 88 L70 74 Z" fill="#f8f9fa" />{[96, 110].map(y => <circle key={y} cx="60" cy={y} r="2" fill="#6d4c41" />)}</>}
      {who === 'grandma' && <path d="M38 100 Q60 94 82 100 L84 146 L36 146 Z" fill="#fff0f6" opacity="0.85" />}
      {who === 'imo' && [92, 108, 124].map(y => <path key={y} d={`M30 ${y} Q60 ${y + 6} 90 ${y}`} stroke="#f2c12e" strokeWidth="3" fill="none" />)}
      {[0, 1].map(i => <path key={i} d={elbow(i ? 90 : 30, hands[i][0], hands[i][1])} stroke={P.top} strokeWidth="15" fill="none" strokeLinecap="round" />)}
      <rect x="53" y="62" width="14" height="12" fill={skin} />
      <circle cx="34" cy="42" r="6" fill={skin} /><circle cx="86" cy="42" r="6" fill={skin} />
      <circle cx="60" cy="40" r="26" fill={skin} />
      {who === 'grandpa' && <><path d="M34 40 Q30 12 60 12 Q90 12 86 40 Q84 28 74 24 Q60 28 46 24 Q36 28 34 40 Z" fill={P.hair} /><path d="M42 22 Q54 16 66 18" stroke="#e9ecef" strokeWidth="2.4" fill="none" strokeLinecap="round" /></>}
      {who === 'grandma' && <>{[[38, 26], [46, 16], [57, 12], [68, 13], [78, 18], [84, 28], [34, 36], [86, 38], [52, 20], [66, 21]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill={P.hair} />)}</>}
      {who === 'imo' && <path d="M34 40 Q32 12 60 12 Q88 12 86 40 Q76 24 62 26 Q46 24 34 40 Z" fill={P.hair} />}
      {pose === 'peek' ? null : <>
        <ellipse cx="49" cy="41" rx="3" ry="3.4" fill="#222" /><ellipse cx="71" cy="41" rx="3" ry="3.4" fill="#222" />
        <circle cx="48" cy="39.6" r="1" fill="#fff" /><circle cx="70" cy="39.6" r="1" fill="#fff" />
        {P.glasses && <><circle cx="49" cy="41" r="8" fill="rgba(255,255,255,0.25)" stroke="#495057" strokeWidth="2.4" /><circle cx="71" cy="41" r="8" fill="rgba(255,255,255,0.25)" stroke="#495057" strokeWidth="2.4" /><path d="M57 41 L63 41" stroke="#495057" strokeWidth="2.2" /></>}
      </>}
      <path d={pose === 'boo' ? 'M52 52 Q60 64 68 52 Z' : 'M50 54 Q60 61 70 54'} stroke="#a0524c" strokeWidth="2.8" fill={pose === 'boo' ? '#c0504a' : 'none'} strokeLinecap="round" />
      <circle cx="40" cy="50" r="4" fill="#ffadad" opacity="0.55" /><circle cx="80" cy="50" r="4" fill="#ffadad" opacity="0.55" />
      {hands.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="8" fill={skin} />)}
    </svg>
  );
}

// ── 집 안 (옆으로 긴 넓은 집, 48평) ──
const PW = 2800, FLOOR_Y = 250;
const ROOMS = [['현관', 0, 320, '#efe6d8'], ['거실', 320, 1700, '#f7f1e6'], ['주방', 1700, 2250, '#f3f5f7'], ['이모 방', 2250, PW, '#fff4f6']];
const ITEMS = {
  grandpa: { fx: 1010, fy: 470 },
  turntable: { fx: 760, fy: 455 },
  amp: { fx: 820, fy: 465 },
  spkL: { fx: 530, fy: 460 },
  spkR: { fx: 1430, fy: 460 },
  cable: { fx: 1180, fy: 500 },
  grandma: { fx: 1960, fy: 480 },
  imo: { fx: 2480, fy: 480 }
};
const ysOf = (y) => 0.62 + (y - 300) / 260 * 0.45;
const MELODY = [523, 523, 784, 784, 880, 880, 784, 0, 698, 698, 659, 659, 587, 587, 523];

export default function SamikHouse({ audio, say, VOICE, onLeave }) {
  const boxRef = useRef(null), worldRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const sc = w && h ? Math.min(w / SW, h / SH) : 1;
  const [scene, setScene] = useState('front');     // front → elev → hall → house
  const [front, setFront] = useState({ walk: 0, pad: false, code: '', calling: false, open: false });
  const [elev, setElev] = useState({ open: 0, inside: false, floor: '1', panel: false, going: false });
  const [hall, setHall] = useState({ walk: 0, open: false });
  const [yu, setYu] = useState({ x: 200, y: 480, dur: 0 });
  const [walking, setWalking] = useState(false);
  const [reach, setReach] = useState(false);
  const [music, setMusic] = useState(false);
  const [amp, setAmp] = useState(false);
  const [thump, setThump] = useState('');
  const [poses, setPoses] = useState({ grandpa: 'stand', grandma: 'stand', imo: 'stand' });
  const [pops, setPops] = useState([]);
  const [hint, setHint] = useState('');
  const busy = useRef(false), leaving = useRef(false), wrong = useRef(0);
  const timers = useRef([]), alive = useRef(true), sayT = useRef({}), popK = useRef(0), walkId = useRef(0);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(id); };
  const sayK = (k, line, gap = 3500) => { const now = nowMs(); if (now - (sayT.current[k] || -1e9) < gap) return; sayT.current[k] = now; say(line); };
  const pop = (emoji, x, y) => { const k = ++popK.current; setPops(p => [...p, { k, emoji, x, y }]); later(() => setPops(p => p.filter(q => q.k !== k)), 1100); };
  const pose = (who, p, ms) => { setPoses(o => ({ ...o, [who]: p })); if (ms) later(() => setPoses(o => ({ ...o, [who]: 'stand' })), ms); };

  // ── 382동 앞: 공동현관까지 걸어가서 호출판 열기 ──
  useEffect(() => {
    alive.current = true;
    const tm = timers.current;
    say(VOICE.smArrive());
    later(() => setFront(f => ({ ...f, walk: 1 })), 600);
    later(() => { setFront(f => ({ ...f, pad: true })); setHint('3 · 0 · 4 누르고 🔔 호출!'); }, 3000);
    return () => { alive.current = false; tm.forEach(clearTimeout); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const CODE = '304';
  const pressKey = (k) => {
    if (front.calling) return;
    const want = front.code.length < 3 ? CODE[front.code.length] : 'call';
    if (k !== want && wrong.current < 2) { wrong.current++; audio.playFreq(330, 'sine', 0.15, 0.2); setHint(want === 'call' ? '🔔 호출 버튼을 콕!' : `반짝이는 ${want} 를 콕!`); return; }
    wrong.current = 0;
    if (want !== 'call') { audio.playFreq(900 + front.code.length * 120, 'square', 0.07, 0.12); const code = front.code + want; setFront(f => ({ ...f, code })); setHint(code.length < 3 ? `반짝이는 ${CODE[code.length]} 를 콕!` : '🔔 호출 버튼을 콕!'); return; }
    // 호출: 딩동 → 이모 '누구세요?' → 유나 '유나 왔어요!' → 문 열림
    setFront(f => ({ ...f, calling: true })); setHint('');
    [0, 700, 1400].forEach(t => later(() => { audio.playFreq(784, 'sine', 0.35, 0.25); later(() => audio.playFreq(622, 'sine', 0.45, 0.25), 300); }, t));
    later(() => say(VOICE.smWho()), 2300);
    later(() => say(VOICE.smYuna()), 3700);
    later(() => say(VOICE.smOpenDoor()), 5300);
    later(() => { audio.playFreq(1318, 'square', 0.12, 0.15); later(() => audio.playFreq(1568, 'square', 0.2, 0.15), 140); setFront(f => ({ ...f, open: true, pad: false })); }, 7600);
    later(() => { setScene('elev'); say(VOICE.smElev()); }, 9600);
    later(() => setElev(e => ({ ...e, open: 1 })), 10200);
    later(() => { setElev(e => ({ ...e, inside: true, panel: true })); setHint('3층 버튼을 콕!'); }, 11200);
  };
  const pressFloor = (n) => {
    if (elev.going) return;
    if (n !== 3 && wrong.current < 2) { wrong.current++; audio.playFreq(330, 'sine', 0.15, 0.2); setHint('할머니 댁은 3층! 반짝이는 3을 콕!'); return; }
    audio.playFreq(1200, 'sine', 0.08, 0.2); setHint(''); setElev(e => ({ ...e, going: true, panel: false, open: 0 }));
    ['2', '3'].forEach((f, i) => later(() => setElev(e => ({ ...e, floor: f })), 1000 + i * 800));
    later(() => { audio.playFreq(1046, 'sine', 0.35, 0.3); later(() => audio.playFreq(784, 'sine', 0.5, 0.3), 220); }, 2800);
    later(() => { setScene('hall'); say(VOICE.smFloor()); }, 3500);
    later(() => setHall(hh => ({ ...hh, walk: 1 })), 3900);
    later(() => { audio.playNoise(0.2, 0.25, 600, 0.8); setHall(hh => ({ ...hh, open: true })); }, 5600);
    later(() => { setScene('house'); setYu({ x: 200, y: 480, dur: 0 }); setHint('바닥을 누르면 걸어가요 · 할머니 · 할아버지 · 이모를 콕!'); say(VOICE.smHouseIn()); }, 8600);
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
    walkYu(clamp((e.clientX - r.left) / r.width * PW, 60, PW - 60), clamp((e.clientY - r.top) / r.height * SH, 400, 548), () => {});
  };
  const playMusic = () => {
    if (music) return; setMusic(true); setAmp(true); sayK('music', VOICE.smMusic(), 8000);
    MELODY.forEach((f, i) => later(() => { if (f) { audio.playFreq(f, 'triangle', 0.36, 0.2); audio.playFreq(f / 4, 'sine', 0.2, 0.25); } pop(['🎵', '🎶'][i % 2], (i % 2 ? 1490 : 440) - camX + Math.random() * 40, 120); }, 1400 + i * 420));
    later(() => { pose('grandpa', 'wave'); }, 1400);
    later(() => { setMusic(false); pose('grandpa', 'stand'); }, 1400 + MELODY.length * 420 + 400);
  };
  const tap = (id, e) => {
    e.stopPropagation(); if (busy.current) return;
    const it = ITEMS[id];
    walkYu(it.fx, it.fy, () => {
      if (id === 'grandpa') {
        setReach(true); pose('grandpa', 'wave', 2200); sayK('gp', VOICE.smGrandpa()); audio.playPopSound();
        for (let k = 0; k < 5; k++) later(() => pop(['💗', '🤗'][k % 2], 1040 - camX + (Math.random() - 0.5) * 90, 230), k * 160);
        later(() => setReach(false), 2200);
      } else if (id === 'turntable') playMusic();
      else if (id === 'amp') {
        setAmp(a => !a); audio.playFreq(amp ? 300 : 1200, 'square', 0.05, 0.12); later(() => audio.playNoise(0.3, 0.06, 3000, 0.5), 80);
        sayK('amp', VOICE.smAmp(), 6000); if (!amp) for (let k = 0; k < 3; k++) later(() => pop('✨', 760 - camX + k * 50, 200), k * 150);
      } else if (id === 'spkL' || id === 'spkR') {
        setThump(id); sayK('spk', VOICE.smSpeaker(), 5000);
        for (let k = 0; k < 3; k++) later(() => { audio.playFreq(58, 'sine', 0.28, 0.6); audio.playNoise(0.08, 0.2, 180, 0.9); }, k * 360);
        later(() => setThump(''), 1200);
      } else if (id === 'cable') {
        sayK('cable', VOICE.smMessy(), 5000); audio.playFreq(500, 'sine', 0.12, 0.15); later(() => audio.playFreq(420, 'sine', 0.15, 0.15), 140);
        pop('⚠️', 1180 - camX, 380); pop('🔌', 1240 - camX, 400);
      } else if (id === 'grandma') {
        setReach(true); pose('grandma', 'give', 2600); sayK('gm', VOICE.smGrandma(), 5000); audio.playPopSound();
        ['🍎', '🍓', '🍊', '😋'].forEach((f, k) => later(() => { pop(f, 1960 - camX + (k - 1.5) * 40, 300); audio.playFreq(500 + k * 90, 'sine', 0.06, 0.15); }, 500 + k * 300));
        later(() => setReach(false), 2600);
      } else if (id === 'imo') {   // 까꿍 놀이 두 번
        busy.current = true; sayK('imo', VOICE.smImo(), 5000);
        [0, 1].forEach(r => {
          later(() => pose('imo', 'peek'), r * 1600);
          later(() => { pose('imo', 'boo'); setReach(true); audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.18, 0.2), 110); pop('😆', 2560 - camX, 250); }, r * 1600 + 900);
        });
        later(() => { pose('imo', 'stand'); setReach(false); busy.current = false; }, 3600);
      }
    });
  };
  const leave = () => {
    if (leaving.current) return; leaving.current = busy.current = true;
    say(VOICE.smBye()); setPoses({ grandpa: 'wave', grandma: 'wave', imo: 'wave' }); setReach(true); audio.playFreq(660, 'sine', 0.1, 0.2);
    for (let k = 0; k < 4; k++) later(() => pop(['👋', '💗'][k % 2], 400 + k * 60, 250), k * 200);
    later(() => onLeave(), 3800);
  };

  const ys = ysOf(yu.y);
  const btnS = { position: 'absolute', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' };
  const label = (t) => <div style={{ position: 'absolute', left: 0, right: 0, bottom: -10, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}><span style={{ whiteSpace: 'nowrap', background: 'rgba(255,255,255,0.92)', borderRadius: 12, padding: '1px 10px', fontFamily: JUA, fontSize: 17, color: '#495057' }}>{t}</span></div>;
  const speaker = (id, left) => (
    <button onClick={(e) => tap(id, e)} style={{ ...btnS, left, top: 96, width: 120, height: 318, zIndex: 412 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #3b2a20, #5a4030 40%, #3b2a20)', borderRadius: 8, boxShadow: 'inset 0 0 0 4px #2a1d16' }}>
        {[[60, 52, 22], [60, 140, 40], [60, 246, 46]].map(([cx, cy, r], i) => <div key={i} style={{ position: 'absolute', left: cx - r, top: cy - r, width: r * 2, height: r * 2, borderRadius: '50%', background: 'radial-gradient(circle, #6c757d 0 18%, #212529 20% 60%, #343a40 62%)', border: '4px solid #adb5bd', boxSizing: 'border-box', animation: (thump === id || music) && i ? `smThump ${music ? 0.42 : 0.36}s ease-in-out infinite` : undefined }} />)}
      </div>
      {label('스피커')}
    </button>
  );

  return (
    <div ref={boxRef} style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#e9ecef', borderRadius: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none' }}>
      <div style={{ position: 'relative', width: SW, height: SH, flex: 'none', transform: `scale(${sc})`, transformOrigin: '50% 50%', overflow: 'hidden' }}>

        {/* ── 382동 앞: 주차 → 공동현관 호출 ── */}
        {scene === 'front' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #a5d8ff 0, #e7f5ff 120px, #adb5bd 400px)' }}>
          <div style={{ position: 'absolute', left: 240, top: -40, width: 720, height: 440, background: '#f1ece2', borderLeft: '8px solid #ddd5c6', boxShadow: 'inset -50px 0 0 #e6dfd2' }}>
            {Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => <div key={r + '-' + c} style={{ position: 'absolute', left: 30 + c * 110, top: 170 + r * 34, width: 80, height: 22, background: (r * 6 + c) % 5 === 1 ? '#ffe8a3' : '#9fbfd6', borderRadius: 2, borderBottom: '4px solid #cfc6b6' }} />))}
            <div style={{ position: 'absolute', left: 560, top: 96, fontFamily: JUA, fontSize: 64, color: '#c2410c', lineHeight: 1 }}>382</div>
            <div style={{ position: 'absolute', left: 560, top: 160, fontFamily: JUA, fontSize: 26, color: '#c2410c' }}>삼익소월</div>
            {/* 공동현관 */}
            <div style={{ position: 'absolute', left: 300, top: 300, width: 200, height: 140, background: front.open ? '#fff3d6' : '#a8c5da', border: '8px solid #868e96', boxSizing: 'border-box' }}>
              <div style={{ position: 'absolute', left: 0, top: 0, width: '50%', height: '100%', borderRight: '3px solid #868e96', background: 'rgba(200,225,240,0.8)', transform: front.open ? 'translateX(-90%)' : 'none', transition: 'transform .8s ease' }} />
              <div style={{ position: 'absolute', right: 0, top: 0, width: '50%', height: '100%', borderLeft: '3px solid #868e96', background: 'rgba(200,225,240,0.8)', transform: front.open ? 'translateX(90%)' : 'none', transition: 'transform .8s ease' }} />
            </div>
            <div style={{ position: 'absolute', left: 520, top: 340, width: 34, height: 52, background: '#343a40', borderRadius: 6, border: '3px solid #adb5bd' }} />
          </div>
          {[30, 140].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 210, fontSize: 110, lineHeight: 1 }}>🌳</div>)}
          {[0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: -20 + i * 170, top: 440, width: 6, height: 120, background: '#f8f9fa', transform: 'skewX(-20deg)' }} />)}
          <DadCarSide style={{ left: 0, top: 400, transform: 'scale(0.9)', transformOrigin: '0 0' }} />
          <Yuna size={front.walk ? 80 : 90} style={{ left: front.walk ? 740 : 300, top: front.walk ? 290 : 380, transition: 'left 2.2s linear, top 2.2s linear, width 2.2s, height 2.2s' }} wave={front.calling} />
          {front.pad && <div style={{ position: 'absolute', left: 24, top: 70, width: 360, padding: 16, borderRadius: 24, background: 'linear-gradient(180deg, #495057, #343a40)', boxShadow: '0 12px 24px -10px rgba(0,0,0,0.6)', zIndex: 50 }}>
            <div style={{ height: 56, borderRadius: 12, background: '#c3fae8', fontFamily: JUA, fontSize: 38, color: '#087f5b', textAlign: 'center', lineHeight: '56px', letterSpacing: 8, marginBottom: 12 }}>{front.code ? front.code + '호' : '호수 입력'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'call'].map((k, i) => {
                if (!k) return <div key={i} />;
                const want = front.code.length < 3 ? CODE[front.code.length] : 'call', on = k === want;
                return <button key={i} onClick={() => pressKey(k)} style={{ height: 54, borderRadius: 14, border: on ? '4px solid #ffd43b' : '3px solid #868e96', background: k === 'call' ? '#2b8a3e' : on ? '#fff3bf' : '#f8f9fa', fontFamily: JUA, fontSize: k === 'call' ? 22 : 30, color: k === 'call' ? '#fff' : on ? '#e8590c' : '#495057', cursor: 'pointer', animation: on ? 'smGlow 1s ease-in-out infinite' : undefined }}>{k === 'call' ? '🔔 호출' : k}</button>;
              })}
            </div>
          </div>}
          {front.calling && !front.open && <div style={{ position: 'absolute', left: 620, top: 120, background: '#fff', borderRadius: 20, padding: '8px 18px', fontFamily: JUA, fontSize: 26, color: '#495057', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>📞 딩동~ 304호</div>}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: JUA, fontSize: 28, color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>🚗 삼익소월 382동 도착! 공동현관에서 304호를 불러요</div>
        </div>}

        {/* ── 1층 엘리베이터 → 3층 ── */}
        {scene === 'elev' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #ece6da 0 70%, #c9c0b0 70%)' }}>
          <div style={{ position: 'absolute', left: 30, top: 24, background: '#c2410c', color: '#fff', fontFamily: JUA, fontSize: 30, padding: '6px 18px', borderRadius: 12 }}>🏢 382동 1층</div>
          <div style={{ position: 'absolute', left: 660, top: 120, width: 230, height: 280, background: '#ced4da', border: '10px solid #adb5bd', borderBottom: 'none', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: '#fff9db' }} />
            {elev.inside && <Yuna size={70} style={{ left: 80, top: 150 }} />}
            <div style={{ position: 'absolute', left: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(90deg, #dee2e6, #f1f3f5)', borderRight: '2px solid #868e96', transform: `translateX(${-elev.open * 110}px)`, transition: 'transform .6s ease' }} />
            <div style={{ position: 'absolute', right: 0, top: 0, width: 115, height: '100%', background: 'linear-gradient(270deg, #dee2e6, #f1f3f5)', borderLeft: '2px solid #868e96', transform: `translateX(${elev.open * 110}px)`, transition: 'transform .6s ease' }} />
          </div>
          <div style={{ position: 'absolute', left: 725, top: 62, width: 100, height: 46, borderRadius: 10, background: '#212529', color: '#ff6b6b', fontFamily: JUA, fontSize: 32, textAlign: 'center', lineHeight: '46px' }}>{elev.going ? '▲ ' + elev.floor : elev.floor}</div>
          {!elev.inside && <Yuna size={90} style={{ left: 730, top: 300 }} />}
          {elev.panel && <div style={{ position: 'absolute', left: 260, top: 70, width: 330, padding: 18, borderRadius: 24, background: 'linear-gradient(180deg, #dee2e6, #adb5bd)', boxShadow: '0 12px 24px -10px rgba(0,0,0,0.6)', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, zIndex: 50 }}>
            {[13, 14, 15, 10, 11, 12, 7, 8, 9, 4, 5, 6, 1, 2, 3].map(n => <button key={n} onClick={() => pressFloor(n)} style={{ height: 62, borderRadius: 31, border: n === 3 ? '4px solid #ffd43b' : '4px solid #868e96', background: n === 3 ? '#fff3bf' : '#f8f9fa', fontFamily: JUA, fontSize: 30, color: n === 3 ? '#e8590c' : '#495057', cursor: 'pointer', animation: n === 3 ? 'smGlow 1s ease-in-out infinite' : undefined }}>{n}</button>)}
          </div>}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 18, textAlign: 'center', fontFamily: JUA, fontSize: 26, color: '#6d4c3a' }}>🛗 엘리베이터 타고 3층으로!</div>
        </div>}

        {/* ── 3층 복도: 303 · 304(할머니 댁) ── */}
        {scene === 'hall' && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #f1ede6 0 400px, #cfc8bd 400px)' }}>
          <div style={{ position: 'absolute', left: 40, top: 150, width: 150, height: 250, background: '#ced4da', border: '8px solid #adb5bd', borderBottom: 'none' }}><div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, background: '#868e96' }} /></div>
          <div style={{ position: 'absolute', left: 80, top: 100, width: 70, height: 40, borderRadius: 8, background: '#212529', color: '#ff6b6b', fontFamily: JUA, fontSize: 26, textAlign: 'center', lineHeight: '40px' }}>3</div>
          {[[290, '303'], [600, '304']].map(([x, n]) => <div key={n} style={{ position: 'absolute', left: x, top: 130, width: 170, height: 270 }}>
            <div style={{ position: 'absolute', left: 50, top: -44, width: 70, height: 34, background: '#fff', border: '3px solid #adb5bd', borderRadius: 6, textAlign: 'center', fontFamily: JUA, fontSize: 24, color: n === '304' ? '#e8590c' : '#868e96', lineHeight: '30px' }}>{n}</div>
            {n === '304' && hall.open && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff3d6, #f6e1b8)', overflow: 'hidden' }}>
              <Person who="grandma" size={80} pose="wave" style={{ left: 4, top: 60 }} />
              <Person who="imo" size={80} pose="wave" style={{ left: 80, top: 50 }} />
            </div>}
            <div style={{ position: 'absolute', inset: 0, background: n === '304' ? '#7b8d93' : '#8b9ca1', border: '6px solid #5c6b70', transformOrigin: '0 50%', transform: n === '304' && hall.open ? 'perspective(600px) rotateY(-75deg)' : 'none', transition: 'transform 1s ease' }}>
              <div style={{ position: 'absolute', right: 16, top: 120, width: 22, height: 50, borderRadius: 6, background: '#343a40' }} />
            </div>
          </div>)}
          <Yuna size={100} style={{ left: hall.walk ? 800 : 100, top: 300, transition: 'left 1.6s linear' }} wave={hall.open} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: JUA, fontSize: 26, color: '#6d4c3a' }}>🏠 304호가 할머니 · 할아버지 댁이에요</div>
        </div>}

        {/* ── 할머니 댁 안 ── */}
        {scene === 'house' && <div style={{ position: 'absolute', inset: 0, background: '#f7f1e6' }}>
          <div ref={worldRef} onClick={tapFloor} style={{ position: 'absolute', left: 0, top: 0, width: PW, height: SH, transform: `translateX(${-camX}px)`, transition: `transform ${yu.dur}s linear` }}>
            {ROOMS.map(([n, a, b, col]) => <div key={n} style={{ position: 'absolute', left: a, top: 0, width: b - a, height: FLOOR_Y, background: col, borderLeft: a ? '10px solid #e3d5c0' : 'none', boxSizing: 'border-box' }}><span style={{ position: 'absolute', left: 16, top: 10, fontFamily: JUA, fontSize: 20, color: '#a68a6d' }}>{n}</span></div>)}
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y - 12, width: PW, height: 12, background: '#e3d5c0' }} />
            <div style={{ position: 'absolute', left: 320, top: FLOOR_Y, width: PW - 320, height: SH - FLOOR_Y, background: '#c99e72', backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0 2px, transparent 2px 160px)' }} />
            <div style={{ position: 'absolute', left: 0, top: FLOOR_Y, width: 320, height: SH - FLOOR_Y, background: '#d6d3cf', backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.5) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
            {/* 현관 */}
            <div style={{ position: 'absolute', left: 30, top: 40, width: 120, height: 210, background: '#7b8d93', border: '6px solid #5c6b70', boxSizing: 'border-box' }}><div style={{ position: 'absolute', right: 10, top: 90, width: 16, height: 36, borderRadius: 4, background: '#343a40' }} /></div>
            <div style={{ position: 'absolute', left: 168, top: 100, width: 130, height: 150, background: '#e9d6b9', border: '5px solid #c9a77c', boxSizing: 'border-box', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', justifyItems: 'center', fontSize: 26 }}>{['👞', '👡', '👟', '🥿'].map((x, i) => <span key={i}>{x}</span>)}</div>
            {/* 거실: 베란다 창 · 오디오 (어질러져 있음) */}
            <div style={{ position: 'absolute', left: 560, top: 24, width: 820, height: 200, background: 'linear-gradient(180deg, #a5d8ff 0 60%, #d3f9d8 60%)', border: '10px solid #fff', boxSizing: 'border-box' }}>
              {[40, 140, 560, 680].map((x, i) => <div key={x} style={{ position: 'absolute', left: x, bottom: 0, width: 60, height: 70 + (i % 2) * 30, background: '#f1ece2', borderTop: '6px solid #ddd5c6' }} />)}
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 6, background: '#fff' }} />
            </div>
            {/* 벽 쪽 CD 장 · 상자 더미 */}
            <div style={{ position: 'absolute', left: 1250, top: 150, width: 150, height: 250, background: '#8a6542', border: '4px solid #6d4c33', boxSizing: 'border-box', display: 'grid', gridTemplateRows: 'repeat(6, 1fr)', padding: 4, gap: 4, zIndex: 400 }}>
              {Array.from({ length: 6 }, (_, r) => <div key={r} style={{ background: `repeating-linear-gradient(90deg, ${['#e03131', '#1971c2', '#f08c00', '#2f9e44', '#862e9c', '#495057'][r]} 0 5px, #f8f9fa 5px 7px, #343a40 7px 11px)` }} />)}
            </div>
            {[[960, 380, 90, 44, '#d4a46a'], [975, 344, 70, 38, '#c4935a'], [1580, 370, 100, 50, '#d4a46a']].map(([x, y, ww, hh, c], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: ww, height: hh, background: c, border: '3px solid #a9804f', boxSizing: 'border-box', zIndex: 405, fontFamily: JUA, fontSize: 13, color: '#7a5a34', textAlign: 'center', paddingTop: 6 }}>{i === 2 ? 'AUDIO' : ''}</div>)}
            {speaker('spkL', 420)}
            {speaker('spkR', 1440)}
            {/* 오디오 장: 턴테이블(위) + 진공관 앰프 · 앰프 (안) */}
            <div style={{ position: 'absolute', left: 640, top: 200, width: 280, height: 214, background: '#6d4c33', border: '5px solid #553a26', boxSizing: 'border-box', zIndex: 410 }} />
            <button onClick={(e) => tap('amp', e)} style={{ ...btnS, left: 650, top: 210, width: 260, height: 196, zIndex: 411 }}>
              {[0, 1].map(r => <div key={r} style={{ position: 'absolute', left: 6, right: 6, top: 6 + r * 96, height: 84, background: r ? '#c0c4c8' : '#2b2b2b', borderRadius: 4, boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.25)' }}>
                {r === 0 ? <>
                  {[30, 70, 110, 150, 190].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 6, width: 18, height: 40, borderRadius: '9px 9px 3px 3px', background: amp ? 'radial-gradient(circle at 50% 70%, #ffd8a8, #ff922b 40%, rgba(255,146,43,0.3))' : 'rgba(220,220,220,0.45)', boxShadow: amp ? '0 0 14px 4px rgba(255,146,43,0.7)' : 'none', transition: 'all .4s' }} />)}
                  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: '#4a4a4a' }}>{[30, 120, 200].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 4, width: 18, height: 18, borderRadius: '50%', background: '#c9a227' }} />)}</div>
                </> : <>
                  {[20, 120].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 10, width: 86, height: 42, background: amp ? '#ffe8a3' : '#e9ecef', border: '3px solid #495057', borderRadius: '4px 4px 0 0', overflow: 'hidden', boxShadow: amp ? '0 0 10px rgba(255,212,59,0.8)' : 'none' }}>
                    <div style={{ position: 'absolute', left: 41, bottom: -2, width: 3, height: 38, background: '#c92a2a', transformOrigin: '50% 100%', transform: `rotate(${amp ? -10 : -45}deg)`, animation: amp && music ? 'smNeedle .4s ease-in-out infinite alternate' : undefined }} />
                  </div>)}
                  {[30, 80, 140, 190].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 58, width: 18, height: 18, borderRadius: '50%', background: '#343a40', border: '2px solid #868e96' }} />)}
                </>}
              </div>)}
              {label('앰프')}
            </button>
            <button onClick={(e) => tap('turntable', e)} style={{ ...btnS, left: 660, top: 120, width: 240, height: 84, zIndex: 412 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 34, background: '#a0785a', borderRadius: 6, boxShadow: 'inset 0 -6px 0 #7a5a40' }} />
              <div style={{ position: 'absolute', left: 40, bottom: -28, width: 130, height: 130, transform: 'scaleY(0.25)' }}>
                <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'repeating-radial-gradient(circle, #111 0 3px, #2b2b2b 3px 5px)', animation: music ? 'smSpin .8s linear infinite' : undefined }}><div style={{ position: 'absolute', left: 45, top: 45, width: 40, height: 40, borderRadius: '50%', background: '#e03131' }}><div style={{ position: 'absolute', left: 4, top: 14, width: 12, height: 12, borderRadius: '50%', background: '#fff' }} /></div></div>
              </div>
              <div style={{ position: 'absolute', left: 180, bottom: 30, width: 6, height: 46, background: '#ced4da', transformOrigin: '50% 0', transform: `rotate(${music ? 38 : 12}deg)`, transition: 'transform .6s' }} />
              {label('레코드')}
            </button>
            {/* 엉킨 줄 · LP 더미 (바닥) */}
            <button onClick={(e) => tap('cable', e)} style={{ ...btnS, left: 520, top: 410, width: 960, height: 120, zIndex: 402 }}>
              <svg width="960" height="120" viewBox="0 0 960 120" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                {[['M40 4 Q160 120 300 60 T560 70 Q700 110 780 40 T940 10', '#212529'], ['M180 6 Q220 90 380 40 Q520 0 560 90 Q600 120 700 80', '#c92a2a'], ['M920 6 Q860 110 700 100 Q560 90 520 50 Q470 10 420 80', '#f8f9fa'], ['M600 20 Q640 70 620 100 Q580 120 560 100 Q540 70 600 60 Q660 60 680 90', '#1971c2']].map(([d, c], i) => <path key={i} d={d} stroke={c} strokeWidth="6" fill="none" strokeLinecap="round" />)}
                {[[260, 60], [640, 95]].map(([x, y], i) => <rect key={i} x={x} y={y} width="36" height="16" rx="4" fill="#495057" />)}
              </svg>
              <div style={{ position: 'absolute', left: 820, top: 30, fontSize: 40, transform: 'rotate(-12deg)' }}>💿</div>
              <div style={{ position: 'absolute', left: 840, top: 50, width: 70, height: 50, background: 'repeating-linear-gradient(0deg, #212529 0 6px, #e03131 6px 8px, #212529 8px 14px)', borderRadius: 4, transform: 'skewX(-12deg)' }} />
              <div style={{ position: 'absolute', left: 120, top: 70, fontSize: 30, transform: 'rotate(20deg)' }}>🎧</div>
              {label('엉킨 줄')}
            </button>
            {/* 소파 (위에도 물건) · 할아버지 */}
            <div style={{ position: 'absolute', left: 1030, top: 300, width: 200, height: 100, background: '#6f5f8f', borderRadius: '24px 24px 10px 10px', zIndex: 404 }}><div style={{ position: 'absolute', left: 30, top: 6, fontSize: 30 }}>📦</div><div style={{ position: 'absolute', left: 110, top: 14, fontSize: 26 }}>🔧</div></div>
            <button onClick={(e) => tap('grandpa', e)} style={{ ...btnS, left: 960, top: 232, width: 120, height: 210, zIndex: 440 }}>
              <Person who="grandpa" size={106} pose={poses.grandpa} style={{ left: 7, top: 0 }} />
              {label('할아버지')}
            </button>
            {/* 주방: 냉장고 · 싱크대 · 식탁 · 할머니 */}
            <div style={{ position: 'absolute', left: 1730, top: 50, width: 130, height: 300, background: '#e9ecef', borderRadius: 10, border: '3px solid #adb5bd', boxSizing: 'border-box', zIndex: 340 }}><div style={{ position: 'absolute', left: 0, right: 0, top: 96, height: 3, background: '#ced4da' }} /><div style={{ position: 'absolute', right: 12, top: 110, width: 8, height: 70, borderRadius: 4, background: '#adb5bd' }} /></div>
            <div style={{ position: 'absolute', left: 1880, top: 40, width: 350, height: 80, background: '#e8dccb', border: '3px solid #d3c2a8', boxSizing: 'border-box' }} />
            <div style={{ position: 'absolute', left: 1880, top: 170, width: 350, height: 150, background: '#e8dccb', border: '3px solid #d3c2a8', boxSizing: 'border-box', zIndex: 320 }}>
              <div style={{ position: 'absolute', left: 0, right: 0, top: -14, height: 14, background: '#f1f3f5' }} />
              {[230, 290].map(x => <div key={x} style={{ position: 'absolute', left: x, top: -18, width: 46, height: 8, borderRadius: 4, background: '#495057' }} />)}
              <div style={{ position: 'absolute', left: 240, top: -52, fontSize: 36 }}>🍲</div>
            </div>
            <button onClick={(e) => tap('grandma', e)} style={{ ...btnS, left: 1900, top: 236, width: 120, height: 210, zIndex: 450 }}>
              <Person who="grandma" size={100} pose={poses.grandma} style={{ left: 10, top: 10 }} />
              {label('할머니')}
            </button>
            <div style={{ position: 'absolute', left: 2040, top: 380, width: 190, height: 18, background: '#a07850', borderRadius: 6, zIndex: 470 }}><div style={{ position: 'absolute', left: 40, top: -34, fontSize: 30 }}>🍎🍓🍊</div></div>
            {[2055, 2200].map(x => <div key={x} style={{ position: 'absolute', left: x, top: 398, width: 12, height: 90, background: '#8a6542', zIndex: 470 }} />)}
            {/* 이모 방: 침대 · 책상 · 이모 */}
            <div style={{ position: 'absolute', left: 2300, top: 60, width: 170, height: 140, background: 'linear-gradient(180deg, #a5d8ff 0 65%, #b2f2bb 65%)', border: '8px solid #fff', boxSizing: 'border-box' }} />
            <div style={{ position: 'absolute', left: 2600, top: 250, width: 190, height: 110, background: '#f8c8d4', borderRadius: '10px 10px 0 0', zIndex: 300 }} />
            <div style={{ position: 'absolute', left: 2580, top: 300, width: 210, height: 120, background: '#ffdeeb', borderRadius: 16, zIndex: 425, boxShadow: 'inset 0 18px 0 #fff' }}><div style={{ position: 'absolute', left: 130, top: -30, fontSize: 40 }}>🧸</div></div>
            <div style={{ position: 'absolute', left: 2300, top: 260, width: 180, height: 16, background: '#d9c3a0', zIndex: 330 }}><div style={{ position: 'absolute', left: 30, top: -46, fontSize: 40 }}>💻</div><div style={{ position: 'absolute', left: 110, top: -36, fontSize: 28 }}>🪴</div></div>
            <button onClick={(e) => tap('imo', e)} style={{ ...btnS, left: 2500, top: 236, width: 120, height: 210, zIndex: 450 }}>
              <Person who="imo" size={100} pose={poses.imo} style={{ left: 10, top: 10 }} />
              {poses.imo === 'boo' && <span style={{ position: 'absolute', left: 70, top: -20, fontFamily: JUA, fontSize: 30, color: '#e8590c', whiteSpace: 'nowrap' }}>까꿍!</span>}
              {label('이모')}
            </button>
            {/* 유나 */}
            <div style={{ position: 'absolute', left: yu.x - 55 * ys, top: yu.y - 154 * ys, width: 110 * ys, height: 154 * ys, transition: `left ${yu.dur}s linear, top ${yu.dur}s linear, width ${yu.dur}s, height ${yu.dur}s`, zIndex: Math.round(yu.y) + 1, pointerEvents: 'none' }}>
              <div style={{ position: 'absolute', inset: 0, animation: walking ? 'smBob .32s ease-in-out infinite' : music ? 'smBob .42s ease-in-out infinite' : undefined }}><Yuna size={110 * ys} style={{ left: 0, top: 0 }} wave={reach || music} /></div>
            </div>
          </div>
          {camX > 10 && <div style={{ position: 'absolute', left: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>◀</div>}
          {camX < PW - SW - 10 && <div style={{ position: 'absolute', right: 8, top: 280, fontSize: 40, color: 'rgba(0,0,0,0.25)', pointerEvents: 'none', zIndex: 900 }}>▶</div>}
          <button onClick={leave} style={{ position: 'absolute', left: 18, bottom: 16, height: 60, padding: '0 24px', border: 'none', borderRadius: 30, background: '#d6336c', color: '#fff', fontFamily: JUA, fontSize: 24, cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.5)', zIndex: 1000 }}>👋 안녕히 계세요</button>
        </div>}

        {hint && <div style={{ position: 'absolute', left: 200, right: 200, top: 14, height: 46, borderRadius: 23, background: 'rgba(255,255,255,0.93)', fontFamily: JUA, fontSize: 22, color: '#495057', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, pointerEvents: 'none' }}>{hint}</div>}
        {pops.map(p => <span key={p.k} style={{ position: 'absolute', left: p.x - 20, top: p.y, fontSize: 42, pointerEvents: 'none', animation: 'smPop 1.1s ease-out forwards', zIndex: 1001 }}>{p.emoji}</span>)}
        <style>{`
          @keyframes smBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-7px) } }
          @keyframes smPop { 0% { transform: translateY(0) scale(0.6); opacity: 0 } 20% { opacity: 1; transform: translateY(-20px) scale(1.1) } 100% { transform: translateY(-110px) scale(1); opacity: 0 } }
          @keyframes smGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(255,212,59,0.9) } 50% { box-shadow: 0 0 0 12px rgba(255,212,59,0) } }
          @keyframes smThump { 0%,100% { transform: scale(1) } 50% { transform: scale(1.12) } }
          @keyframes smSpin { from { transform: rotate(0) } to { transform: rotate(360deg) } }
          @keyframes smNeedle { from { transform: rotate(-30deg) } to { transform: rotate(30deg) } }
        `}</style>
      </div>
    </div>
  );
}
