// 📚 배움터 놀이 (28개월 무렵: 말 알아듣기 · 수 세기 1~10 · 색깔)
//  기본: 어디 있지? · 무슨 색? 4개 중에서, 하나 둘 셋 1~10
//  game = 'find'  🔎 어디 있지?  — "강아지 어디 있지?" 듣고 사진 고르기 (틀리면 누른 것의 이름을 알려 줌)
//         'count' 🔢 하나 둘 셋  — 콕콕 눌러 하나씩 세고 "사과가 모두 세 개!"
//         'abc'   🔤 ABC        — 노래(abc-song.mp3 에 맞춰 글자가 나옴) · 글자 카드 · 글자 찾기 (영어 음성 public/voice-en)
//         'color' 🎈 무슨 색?    — "빨간색 풍선 어디 있지?" 풍선 고르면 펑
//  음성은 모두 VOICE.ln* (미리 만든 MP3), 데이터는 learnData.js · App.jsx 의 REAL_* 배열
import React, { useEffect, useRef, useState } from 'react';
import { COUNT_THINGS, COUNT_MAX, LEARN_COLORS } from './learnData.js';
import { ABC_WORDS, ABC_COLORS, ABC_SONG } from './abcData.js';

const JUA = "'Jua', 'Gowun Dodum', sans-serif";
const pickN = (arr, n, not = []) => { const a = arr.filter(x => !not.includes(x)); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };
const shuffle = (arr) => pickN(arr, arr.length);

function useTimers() {
  const ts = useRef([]), alive = useRef(true);
  useEffect(() => { alive.current = true; const t = ts.current; return () => { alive.current = false; t.forEach(clearTimeout); }; }, []);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn(); }, ms); ts.current.push(id); };
  const clear = () => { ts.current.forEach(clearTimeout); ts.current = []; };
  return { later, clear };
}

// 위쪽 줄: 질문 문구 + 🔊 다시 듣기 + 난이도 고르기
function TopBar({ text, onReplay, levels, level, setLevel, color }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', flexShrink: 0 }}>
      <button onClick={onReplay} aria-label="다시 듣기" style={{ width: 56, height: 56, borderRadius: 28, border: 'none', background: color, color: '#fff', fontSize: '1.7rem', cursor: 'pointer', touchAction: 'manipulation', boxShadow: `0 8px 16px -8px ${color}` }}>🔊</button>
      <div style={{ fontFamily: JUA, fontSize: 'clamp(1.4rem, 3.4vw, 2.3rem)', color: '#3f3a52', textAlign: 'center' }}>{text}</div>
      {levels && <div style={{ display: 'flex', gap: 4, background: '#f6efe7', borderRadius: 20, padding: 3, marginLeft: 8 }}>
        {levels.map(([v, l]) => <button key={v} onClick={() => setLevel(v)} style={{ border: 'none', borderRadius: 17, height: 34, padding: '0 12px', background: level === v ? '#fff' : 'transparent', boxShadow: level === v ? '0 2px 6px rgba(120,86,60,0.15)' : 'none', color: '#7c6f66', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}>{l}</button>)}
      </div>}
    </div>
  );
}

function Stars({ show }) {
  if (!show) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ position: 'absolute', left: `${6 + (i * 37) % 88}%`, top: '70%', fontSize: '2.4rem', animation: `lnStar 1.4s ${(i % 5) * 0.08}s ease-out forwards`, opacity: 0 }}>{['⭐', '🌟', '💖', '✨'][i % 4]}</span>)}
    </div>
  );
}

// ── 🔎 어디 있지? ──
const FIND_CATS = [['all', '🌈 다'], ['animal', '🦁 동물'], ['fruit', '🍎 과일'], ['vehicle', '🚗 탈것']];
function FindGame({ audio, speak, VOICE, pools }) {
  const { later, clear } = useTimers();
  const [cat, setCat] = useState('animal');
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);   // { target, choices }
  const [picked, setPicked] = useState({});   // id → 'ok' | 'no'
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const pool = cat === 'all' ? [...pools.animal, ...pools.fruit, ...pools.vehicle] : pools[cat];
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(pool, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    const choices = shuffle([target, ...pickN(pool, level - 1, [target])]);
    setRound({ target, choices });
    later(() => speak(VOICE.lnFind(target)), 250);
  };
  useEffect(() => { next(); }, [cat, level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (it) => {
    if (!round || win) return;
    if (it === round.target) {
      setPicked(p => ({ ...p, [it.id]: 'ok' })); setWin(true);
      audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.2, 0.2), 120);
      speak(VOICE.lnFindOk(it));
      if (it.soundUrl) later(() => audio.playItemSound(it), 1700);
      later(next, it.soundUrl ? 4200 : 3000);
    } else {
      setPicked(p => ({ ...p, [it.id]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2);
      speak(VOICE.lnFindNo(it));
      later(() => { setPicked(p => { const q = { ...p }; delete q[it.id]; return q; }); speak(VOICE.lnFind(round.target)); }, 1900);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', minHeight: 0, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
        {FIND_CATS.map(([v, l]) => <button key={v} onClick={() => setCat(v)} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 18px', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', background: cat === v ? '#bfdbfe' : '#eef5ff', color: '#1e4e8c', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      <TopBar text={`${round.target.name} 어디 있지?`} onReplay={() => speak(VOICE.lnFind(round.target))} color="#3b82f6" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${round.choices.length}, minmax(0, 1fr))`, gap: '18px', alignItems: 'center' }}>
        {round.choices.map(it => {
          const st = picked[it.id];
          return (
            <button key={it.id} onClick={() => tap(it)} style={{
              height: '100%', maxHeight: 420, minHeight: 0, border: `6px solid ${st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#fff'}`, borderRadius: 32, padding: 0, overflow: 'hidden', cursor: 'pointer', background: it.bg || '#f8fafc', touchAction: 'manipulation',
              boxShadow: st === 'ok' ? '0 0 0 8px rgba(34,197,94,0.25), 0 18px 30px -18px rgba(0,0,0,0.4)' : '0 18px 30px -18px rgba(0,0,0,0.35)',
              transform: st === 'ok' ? 'scale(1.06)' : win ? 'scale(0.92)' : 'none', opacity: win && st !== 'ok' ? 0.45 : 1, transition: 'transform .3s, opacity .3s',
              animation: st === 'no' ? 'lnShake .4s' : undefined, position: 'relative'
            }}>
              {it.img ? <img src={it.img} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: it.fitPos || 'center', display: 'block', pointerEvents: 'none' }} />
                : <span style={{ fontSize: '7rem' }}>{it.icon}</span>}
              {st && <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '6px 0', background: st === 'ok' ? 'rgba(34,197,94,0.9)' : 'rgba(248,113,113,0.9)', color: '#fff', fontFamily: JUA, fontSize: '1.6rem' }}>{st === 'ok' ? '⭕ ' : ''}{it.name}</span>}
            </button>
          );
        })}
      </div>
      <Stars show={win} />
    </div>
  );
}

// ── 🔢 하나 둘 셋 ──
function CountGame({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [max, setMax] = useState(COUNT_MAX);
  const [round, setRound] = useState(null);   // { thing, n, pos }
  const [counted, setCounted] = useState([]);  // 누른 순서대로 index
  const [done, setDone] = useState(false);
  const lastT = useRef(null);
  const next = () => {
    clear(); setDone(false); setCounted([]);
    const thing = pickN(COUNT_THINGS, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = thing;
    const n = 1 + Math.floor(Math.random() * max);
    // 겹치지 않게 흩어 놓기: 5개까지는 한 줄, 6개부터는 두 줄 (약간 들쭉날쭉)
    const rows = n > 5 ? 2 : 1, cols = Math.ceil(n / rows);
    const pos = Array.from({ length: n }, (_, i) => { const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols; return { x: (c + 0.5) / inRow * 100 + (Math.random() - 0.5) * (30 / cols), y: (rows === 1 ? 50 : 27 + r * 46) + (Math.random() - 0.5) * (rows === 1 ? 30 : 10), r: (Math.random() - 0.5) * 20 }; });
    setRound({ thing, n, pos });
    later(() => speak(VOICE.lnCountStart(thing)), 250);
  };
  useEffect(() => { next(); }, [max]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (i) => {
    if (!round || done || counted.includes(i)) return;
    const c = [...counted, i], k = c.length;
    setCounted(c); speak(VOICE.lnNum(k)); audio.playFreq(523 * Math.pow(2, (k - 1) * 2 / 12), 'triangle', 0.18, 0.2);
    if (k === round.n) {
      setDone(true);
      later(() => { speak(VOICE.lnCountAll(round.thing, round.n)); audio.playFreq(1046, 'sine', 0.3, 0.2); }, 900);
      later(next, 4600);
    }
  };
  if (!round) return null;
  const size = round.n <= 2 ? 'min(24vw, 34vh)' : round.n === 3 ? 'min(20vw, 30vh)' : round.n <= 5 ? 'min(15vw, 26vh)' : 'min(13vw, 21vh)';
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', minHeight: 0, position: 'relative' }}>
      <TopBar text={done ? `${round.thing.name} 모두 ${round.n}${round.thing.unit}!` : `${round.thing.name} 몇 ${round.thing.unit}일까?`} onReplay={() => speak(VOICE.lnCountStart(round.thing))} color="#f59e0b" levels={[[3, '1~3'], [5, '1~5'], [COUNT_MAX, `1~${COUNT_MAX}`]]} level={max} setLevel={setMax} />
      <div style={{ flex: 1, minHeight: 0, position: 'relative', background: 'linear-gradient(180deg, #fffaf0, #fff3d6)', borderRadius: 32 }}>
        {round.pos.map((p, i) => {
          const order = counted.indexOf(i) + 1;
          return (
            <button key={i} onClick={() => tap(i)} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, transform: `translate(-50%, -50%) rotate(${p.r}deg)`, width: size, height: size, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', touchAction: 'manipulation' }}>
              <span style={{ display: 'block', fontSize: `calc(${size} * 0.78)`, lineHeight: 1, animation: order ? 'lnBounce .5s' : 'lnWiggle 2.4s ease-in-out infinite', animationDelay: order ? '0s' : `${i * 0.3}s`, filter: order ? 'none' : 'saturate(0.85)' }}>{round.thing.icon}</span>
              {order > 0 && <span style={{ position: 'absolute', right: '-4%', top: '-6%', width: '38%', height: '38%', borderRadius: '50%', background: '#f59e0b', color: '#fff', fontFamily: JUA, fontSize: `calc(${size} * 0.26)`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff', transform: `rotate(${-p.r}deg)` }}>{order}</span>}
            </button>
          );
        })}
      </div>
      {/* 센 만큼 손가락 동그라미 */}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0, minHeight: 46 }}>
        {Array.from({ length: round.n }, (_, i) => <span key={i} style={{ width: 42, height: 42, borderRadius: 21, border: '4px solid #f59e0b', background: i < counted.length ? '#f59e0b' : '#fff', color: '#fff', fontFamily: JUA, fontSize: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background .2s' }}>{i < counted.length ? i + 1 : ''}</span>)}
      </div>
      <Stars show={done} />
    </div>
  );
}

// ── 🎈 무슨 색? ──
function Balloon({ c, state, onTap, idx }) {
  return (
    <button onClick={onTap} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', height: '100%', maxHeight: 400, aspectRatio: '0.62', position: 'relative', touchAction: 'manipulation',
      transform: state === 'ok' ? 'translateY(-120%) scale(1.1)' : 'none', opacity: state === 'ok' ? 0 : 1, transition: state === 'ok' ? 'transform 1.2s ease-in .5s, opacity .4s ease-in 1.3s' : 'none',
      animation: state === 'no' ? 'lnShake .4s' : `lnFloat ${2.6 + idx * 0.4}s ease-in-out infinite` }}>
      <svg viewBox="0 0 100 160" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <path d="M50 98 Q44 120 54 138 Q60 150 50 160" stroke="#94a3b8" strokeWidth="2" fill="none" />
        <path d="M44 100 L56 100 L50 92 Z" fill={c.dark} />
        <ellipse cx="50" cy="50" rx="40" ry="48" fill={c.hex} stroke={c.dark} strokeWidth="2" />
        <ellipse cx="35" cy="30" rx="9" ry="15" fill="#fff" opacity="0.45" transform="rotate(-25 35 30)" />
      </svg>
      {state === 'no' && <span style={{ position: 'absolute', left: 0, right: 0, top: '28%', textAlign: 'center', fontFamily: JUA, fontSize: '1.4rem', color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>{c.name}</span>}
    </button>
  );
}
function ColorGame({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(LEARN_COLORS, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(LEARN_COLORS, level - 1, [target])]), key: Math.random() });
    later(() => speak(VOICE.lnColorFind(target)), 250);
  };
  useEffect(() => { next(); }, [level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (c) => {
    if (!round || win) return;
    if (c === round.target) {
      setPicked({ [c.id]: 'ok' }); setWin(true);
      later(() => { audio.playNoise(0.12, 0.45, 2500, 0.7); audio.playFreq(1318, 'triangle', 0.15, 0.2); }, 500);
      speak(VOICE.lnColorOk(c));
      later(next, 3400);
    } else {
      setPicked(p => ({ ...p, [c.id]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2);
      speak(VOICE.lnColorNo(c));
      later(() => { setPicked(p => { const q = { ...p }; delete q[c.id]; return q; }); speak(VOICE.lnColorFind(round.target)); }, 1900);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', minHeight: 0, position: 'relative' }}>
      <TopBar text={<><span style={{ color: round.target.dark }}>{round.target.name}</span> 풍선 어디 있지?</>} onReplay={() => speak(VOICE.lnColorFind(round.target))} color={round.target.hex} levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div key={round.key} style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'space-evenly', alignItems: 'center', background: 'linear-gradient(180deg, #e0f2fe, #f0f9ff 70%, #dcfce7)', borderRadius: 32, padding: '20px 10px' }}>
        {round.choices.map((c, i) => <Balloon key={c.id} c={c} idx={i} state={picked[c.id]} onTap={() => tap(c)} />)}
      </div>
      <Stars show={win} />
    </div>
  );
}


// ── 🔤 ABC: 🎵 노래 · 🔤 카드 · 🔎 찾기 ──
const enClip = (audio, L, word) => audio.playItemSound({ id: 'en_' + L.toLowerCase() + (word ? '_w' : ''), soundUrl: `/voice-en/${L.toLowerCase()}${word ? '_w' : ''}.mp3` });
const colorOf = (i) => ABC_COLORS[i % ABC_COLORS.length];
function AbcPic({ w, size }) {
  if (w.icon !== 'xylo') return <span style={{ fontSize: size, lineHeight: 1 }}>{w.icon}</span>;
  return (   // 실로폰 (이모지가 없어서 그림)
    <svg width={size * 1.2} height={size} viewBox="0 0 120 100">
      {['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'].map((c, i) => <rect key={c} x={8 + i * 18} y={14 + i * 5} width="14" height={76 - i * 10} rx="4" fill={c} />)}
      <line x1="70" y1="10" x2="112" y2="-12" stroke="#a16207" strokeWidth="5" strokeLinecap="round" /><circle cx="70" cy="10" r="7" fill="#fde68a" />
    </svg>
  );
}
function AbcSong({ audio, onSongStart }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState({ idx: -1, part: 'ready' });   // part: ready · intro · abc · end · break · outro
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const el = ref.current;
      if (el) {
        const b = (el.currentTime - ABC_SONG.PHASE) / ABC_SONG.BEAT + 0.15;   // 글자가 노래보다 아주 조금 먼저
        let part = el.currentTime < 0.05 && el.paused ? 'ready' : 'outro', idx = -1;
        if (b < ABC_SONG.VERSES[0]) part = 'intro';
        ABC_SONG.VERSES.forEach((v, vi) => {
          const r = b - v;
          if (r >= 0 && r < ABC_SONG.ABC_LEN) { part = 'abc'; ABC_SONG.LETTER_BEATS.forEach((lb, i) => { if (r >= lb) idx = i; }); }
          else if (r >= ABC_SONG.ABC_LEN && r < ABC_SONG.ABC_LEN + ABC_SONG.END_LEN) { part = 'end'; idx = 25; }
          else if (vi === 0 && r >= ABC_SONG.ABC_LEN + ABC_SONG.END_LEN && b < ABC_SONG.VERSES[1]) part = 'break';
        });
        setPos(p => (p.idx === idx && p.part === part ? p : { idx, part }));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const el = ref.current;
    return () => { cancelAnimationFrame(raf); if (el) el.pause(); };
  }, []);
  const toggle = () => {
    const el = ref.current; if (!el) return;
    if (el.paused) { if (onSongStart) onSongStart(); el.muted = !!audio.muted; el.play().catch(() => {}); setPlaying(true); }
    else { el.pause(); setPlaying(false); }
  };
  const restart = () => { const el = ref.current; if (!el) return; el.currentTime = 0; if (el.paused) toggle(); };
  const cur = pos.idx >= 0 && pos.part === 'abc' ? ABC_WORDS[pos.idx] : null;
  const msg = { ready: '▶ 누르면 ABC 노래가 나와요', intro: '🎵 곧 시작해요~', end: '🎉 ABC 다 불렀어요!', break: '👏 한 번 더 불러요!', outro: '🌟 참 잘했어요!' }[pos.part];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <audio ref={ref} src={ABC_SONG.src} preload="auto" onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} />
      <div style={{ flex: 1, minHeight: 0, borderRadius: 32, background: 'linear-gradient(180deg, #fef9c3, #fff7ed)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4vw', position: 'relative', overflow: 'hidden' }}>
        {cur ? <>
          <div key={'L' + pos.idx} style={{ fontFamily: JUA, fontSize: 'min(30vh, 22vw)', lineHeight: 1, color: colorOf(pos.idx), textShadow: '0 8px 0 rgba(0,0,0,0.08)', animation: 'lnPopIn .35s ease-out' }}>{cur.L}<span style={{ fontSize: '0.5em', marginLeft: '0.08em' }}>{cur.L.toLowerCase()}</span></div>
          <div key={'P' + pos.idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', animation: 'lnPopIn .35s ease-out' }}><AbcPic w={cur} size="min(16vh, 12vw)" /><span style={{ fontFamily: JUA, fontSize: 'min(5vh, 3vw)', color: '#57534e' }}>{cur.word}</span></div>
        </> : <div style={{ fontFamily: JUA, fontSize: 'min(7vh, 4.4vw)', color: '#a16207', textAlign: 'center', animation: pos.part === 'end' ? 'lnBounce 1s infinite' : undefined }}>{msg}</div>}
        <div style={{ position: 'absolute', right: 16, top: 16, display: 'flex', gap: 10 }}>
          <button onClick={restart} aria-label="처음부터" style={{ width: 56, height: 56, borderRadius: 28, border: 'none', background: '#fff', fontSize: '1.6rem', cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.4)' }}>⏮</button>
        </div>
        <button onClick={toggle} aria-label={playing ? '멈춤' : '재생'} style={{ position: 'absolute', left: 16, top: 16, width: 76, height: 76, borderRadius: 38, border: 'none', background: playing ? '#ef4444' : '#22c55e', color: '#fff', fontSize: '2.2rem', cursor: 'pointer', boxShadow: '0 8px 18px -8px rgba(0,0,0,0.5)', animation: playing ? undefined : 'lnBounce 1.4s infinite' }}>{playing ? '⏸' : '▶'}</button>
      </div>
      {/* 26 글자: 부른 글자는 색이 들고, 지금 글자는 크게 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: 6, flexShrink: 0 }}>
        {ABC_WORDS.map((w, i) => {
          const on = pos.part === 'end' || pos.part === 'outro' || (pos.part === 'abc' && i <= pos.idx), now = pos.part === 'abc' && i === pos.idx;
          return <button key={w.L} onClick={() => { if (!playing) enClip(audio, w.L); }} style={{ height: 'min(7vh, 54px)', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(4.4vh, 2.2vw)', background: on ? colorOf(i) : '#f5f5f4', color: on ? '#fff' : '#a8a29e', transform: now ? 'scale(1.25)' : 'none', transition: 'transform .15s, background .2s', boxShadow: now ? '0 6px 14px -6px rgba(0,0,0,0.5)' : 'none', animation: pos.part === 'end' ? `lnWiggle .8s ${i * 0.03}s ease-in-out infinite` : undefined }}>{w.L}</button>;
        })}
      </div>
    </div>
  );
}
function AbcCards({ audio }) {
  const [i, setI] = useState(0);
  const w = ABC_WORDS[i];
  const go = (n) => { const k = (n + 26) % 26; setI(k); enClip(audio, ABC_WORDS[k].L, true); };
  useEffect(() => { const t = setTimeout(() => enClip(audio, ABC_WORDS[0].L, true), 300); return () => clearTimeout(t); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const arrow = (d) => <button onClick={() => go(i + d)} aria-label={d < 0 ? '앞 글자' : '다음 글자'} style={{ width: 'min(11vh, 80px)', height: 'min(11vh, 80px)', borderRadius: '50%', border: 'none', background: '#fff', fontSize: '2.2rem', cursor: 'pointer', boxShadow: '0 8px 18px -10px rgba(0,0,0,0.45)', flexShrink: 0, touchAction: 'manipulation' }}>{d < 0 ? '◀' : '▶'}</button>;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 16 }}>
        {arrow(-1)}
        <button key={i} onClick={() => enClip(audio, w.L, true)} style={{ flex: 1, height: '100%', border: `8px solid ${colorOf(i)}`, borderRadius: 40, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', animation: 'lnPopIn .3s ease-out', touchAction: 'manipulation' }}>
          <span style={{ fontFamily: JUA, fontSize: 'min(30vh, 18vw)', lineHeight: 1, color: colorOf(i) }}>{w.L}<span style={{ fontSize: '0.55em' }}>{w.L.toLowerCase()}</span></span>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <AbcPic w={w} size="min(20vh, 13vw)" />
            <span style={{ fontFamily: JUA, fontSize: 'min(6vh, 3.4vw)', color: '#44403c' }}><b style={{ color: colorOf(i), fontWeight: 400 }}>{w.word[0]}</b>{w.word.slice(1)}</span>
            <span style={{ fontFamily: JUA, fontSize: 'min(3.4vh, 2vw)', color: '#a8a29e' }}>{w.ko}</span>
          </span>
        </button>
        {arrow(1)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: 6, flexShrink: 0 }}>
        {ABC_WORDS.map((x, k) => <button key={x.L} onClick={() => go(k)} style={{ height: 'min(6.4vh, 50px)', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(4vh, 2vw)', background: k === i ? colorOf(k) : '#f5f5f4', color: k === i ? '#fff' : '#78716c' }}>{x.L}</button>)}
      </div>
    </div>
  );
}
function AbcFind({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const ask = (w) => { enClip(audio, w.L); later(() => speak(VOICE.lnAbcWhere()), 800); };
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(ABC_WORDS, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(ABC_WORDS, level - 1, [target])]) });
    later(() => ask(target), 300);
  };
  useEffect(() => { next(); }, [level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (w) => {
    if (!round || win) return;
    if (w === round.target) {
      setPicked({ [w.L]: 'ok' }); setWin(true); audio.playFreq(880, 'triangle', 0.12, 0.2);
      speak(VOICE.lnAbcOk()); later(() => enClip(audio, w.L, true), 1500); later(next, 4000);
    } else {
      setPicked(p => ({ ...p, [w.L]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2); enClip(audio, w.L);
      later(() => speak(VOICE.lnAbcAgain()), 900);
      later(() => { setPicked(p => { const q = { ...p }; delete q[w.L]; return q; }); ask(round.target); }, 2600);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <TopBar text={<><span style={{ color: '#6d28d9' }}>{round.target.L}</span> 어디 있지?</>} onReplay={() => ask(round.target)} color="#8b5cf6" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${round.choices.length}, minmax(0, 1fr))`, gap: 18, alignItems: 'center' }}>
        {round.choices.map(w => {
          const st = picked[w.L], i = ABC_WORDS.indexOf(w);
          return <button key={w.L} onClick={() => tap(w)} style={{ height: '100%', maxHeight: 380, borderRadius: 32, cursor: 'pointer', border: `6px solid ${st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#fff'}`, background: colorOf(i), color: '#fff', fontFamily: JUA, fontSize: 'min(26vh, 14vw)', lineHeight: 1, boxShadow: '0 18px 30px -18px rgba(0,0,0,0.4)', transform: st === 'ok' ? 'scale(1.06)' : win ? 'scale(0.92)' : 'none', opacity: win && st !== 'ok' ? 0.45 : 1, transition: 'transform .3s, opacity .3s', animation: st === 'no' ? 'lnShake .4s' : undefined, touchAction: 'manipulation' }}>{w.L}</button>;
        })}
      </div>
      <Stars show={win} />
    </div>
  );
}
function AbcGame({ audio, speak, VOICE, onSongStart }) {
  const [mode, setMode] = useState('song');
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0 }}>
        {[['song', '🎵 ABC 노래'], ['cards', '🔤 글자 카드'], ['find', '🔎 글자 찾기']].map(([v, l]) => <button key={v} onClick={() => setMode(v)} style={{ border: 'none', borderRadius: 22, height: 46, padding: '0 20px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', background: mode === v ? '#fde68a' : '#fef9e7', color: '#854d0e', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      {mode === 'song' && <AbcSong audio={audio} onSongStart={onSongStart} />}
      {mode === 'cards' && <AbcCards audio={audio} />}
      {mode === 'find' && <AbcFind audio={audio} speak={speak} VOICE={VOICE} />}
    </div>
  );
}

export default function LearnGames({ game, audio, speak, VOICE, animals, fruits, vehicles, onSongStart }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, userSelect: 'none' }}>
      {game === 'find' && <FindGame audio={audio} speak={speak} VOICE={VOICE} pools={{ animal: animals, fruit: fruits, vehicle: vehicles }} />}
      {game === 'count' && <CountGame audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'color' && <ColorGame audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'abc' && <AbcGame audio={audio} speak={speak} VOICE={VOICE} onSongStart={onSongStart} />}
      <style>{`
        @keyframes lnShake { 0%,100% { translate: 0 } 20% { translate: -14px } 40% { translate: 12px } 60% { translate: -8px } 80% { translate: 5px } }
        @keyframes lnStar { 0% { transform: translateY(0) scale(0.5); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(-60vh) scale(1.2); opacity: 0 } }
        @keyframes lnBounce { 0% { transform: scale(1) } 40% { transform: scale(1.3) } 100% { transform: scale(1) } }
        @keyframes lnWiggle { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(4deg) } }
        @keyframes lnPopIn { 0% { transform: scale(0.4); opacity: 0 } 70% { transform: scale(1.1); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes lnFloat { 0%,100% { translate: 0 0 } 50% { translate: 0 -12px } }
      `}</style>
    </div>
  );
}
