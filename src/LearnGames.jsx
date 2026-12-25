// 📚 배움터 놀이 (28개월 무렵: 말 알아듣기 · 수 세기 1~10 · 색깔)
//  기본: 어디 있지? · 무슨 색? 4개 중에서, 하나 둘 셋 1~10
//  game = 'find'  🔎 어디 있지?  — "강아지 어디 있지?" 듣고 사진 고르기 (틀리면 누른 것의 이름을 알려 줌)
//         'count' 🔢 하나 둘 셋  — 콕콕 눌러 하나씩 세고 "사과가 모두 세 개!"
//         'count' 🔢 에는 🐰 먹이 주기("토끼에게 사과 3개 주세요"), 'abc' 에는 🎈 풍선 팡팡(말한 글자·숫자 풍선 터뜨리기)도 있다
//         'compare' ⚖️ 크다 작다  — 하나 둘 셋 다음 단계: 더 큰/작은 것 · 더 많은/적은 쪽 고르기
//         'memory' 🧠 짝 맞추기  — 카드를 뒤집어 같은 그림 찾기 (4쌍 · 6쌍 · 8쌍)
//         'hangul' 가나다   — 가 나 다 … 하 글자 카드 · 글자 찾기 (hangulData.js)
//         'abc'   🔤 ABC        — 노래(abc-song.mp3 에 맞춰 글자가 나옴) · 글자 카드 · 글자 찾기 · Colors · Numbers (영어 음성 public/voice-en)
//         'color' 🎈 무슨 색?    — "빨간색 풍선 어디 있지?" 풍선 고르면 펑
//  음성은 모두 VOICE.ln* (미리 만든 MP3), 데이터는 learnData.js · App.jsx 의 REAL_* 배열
import React, { useEffect, useRef, useState } from 'react';
import { COUNT_THINGS, COUNT_MAX, LEARN_COLORS } from './learnData.js';
import { HANGUL } from './hangulData.js';
import { ABC_WORDS, ABC_COLORS, ABC_SONG, EN_COLORS, EN_NUMBERS } from './abcData.js';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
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
      <button onClick={onReplay} aria-label="다시 듣기" style={{ width: 56, height: 56, borderRadius: 28, border: 'none', background: color, color: '#fff', fontSize: '1.7rem', cursor: 'pointer', touchAction: 'manipulation' }}>🔊</button>
      <div style={{ fontFamily: JUA, fontSize: 'clamp(1.4rem, 3.4vw, 2.3rem)', color: '#1e2b4a', textAlign: 'center' }}>{text}</div>
      {levels && <div style={{ display: 'flex', gap: 4, background: '#e6edf5', borderRadius: 20, padding: 3, marginLeft: 8 }}>
        {levels.map(([v, l]) => <button key={v} onClick={() => setLevel(v)} style={{ border: 'none', borderRadius: 17, height: 34, padding: '0 12px', background: level === v ? '#fff' : 'transparent', boxShadow: level === v ? '0 2px 6px rgba(30,43,74,0.15)' : 'none', color: '#5a6782', fontWeight: 800, fontSize: '0.8rem', cursor: 'pointer' }}>{l}</button>)}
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
        {FIND_CATS.map(([v, l]) => <button key={v} onClick={() => setCat(v)} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 18px', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', background: cat === v ? 'var(--sky)' : 'var(--quiet)', color: cat === v ? '#fff' : 'var(--ink)', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      <TopBar text={`${round.target.name} 어디 있지?`} onReplay={() => speak(VOICE.lnFind(round.target))} color="var(--sky)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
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
    // (버튼은 transform 으로 가운데 정렬하지 않는다: 전역 button:active scale 이 transform 을 덮어써 누르는 순간 밀려남)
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
      <div style={{ flex: 1, minHeight: 0, position: 'relative', background: '#e6edf5', borderRadius: 32 }}>
        {round.pos.map((p, i) => {
          const order = counted.indexOf(i) + 1;
          return (
            <button key={i} onClick={() => tap(i)} style={{ position: 'absolute', left: `${p.x}%`, top: `${p.y}%`, marginLeft: `calc(${size} / -2)`, marginTop: `calc(${size} / -2)`, width: size, height: size, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', touchAction: 'manipulation' }}>
              <span style={{ display: 'block', transform: `rotate(${p.r}deg)`, fontSize: `calc(${size} * 0.78)`, lineHeight: 1, animation: order ? 'lnBounce .5s' : 'lnWiggle 2.4s ease-in-out infinite', animationDelay: order ? '0s' : `${i * 0.3}s`, filter: order ? 'none' : 'saturate(0.85)' }}>{round.thing.icon}</span>
              {order > 0 && <span style={{ position: 'absolute', right: '-4%', top: '-6%', width: '38%', height: '38%', borderRadius: '50%', background: '#f59e0b', color: '#fff', fontFamily: JUA, fontSize: `calc(${size} * 0.26)`, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff' }}>{order}</span>}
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

// ── ⚖️ 크다 작다 · 많다 적다 (하나 둘 셋 다음 단계) ──
//  두 쪽 중에서 고르기. 묻는 말은 판마다 큰/작은(많은/적은) 중 하나. 쉬워요 = 차이가 크게, 어려워요 = 비슷하게
//  많다 적다는 맞히면 두 쪽에 몇 개인지 숫자가 나온다
function CompareGame({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [mode, setMode] = useState('size');   // size · more
  const [level, setLevel] = useState(1);       // 1 쉬워요 · 2 어려워요
  const [round, setRound] = useState(null);    // { thing, ask, vals: [a, b], ans }
  const [picked, setPicked] = useState({});    // 0/1 → 'ok' | 'no'
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const q = (r) => (mode === 'size' ? VOICE.lnBigQ(r.thing, r.ask) : VOICE.lnMoreQ(r.thing, r.ask));
  const next = () => {
    clear(); setWin(false); setPicked({});
    const thing = pickN(COUNT_THINGS, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = thing;
    const ask = Math.random() < 0.5;
    let lo, hi;
    if (mode === 'size') { lo = level === 1 ? 0.42 : 0.68; hi = 1; }
    else if (level === 1) { lo = 1 + Math.floor(Math.random() * 3); hi = lo + 3 + Math.floor(Math.random() * 3); }   // 1~3 ↔ 4~8
    else { lo = 2 + Math.floor(Math.random() * 6); hi = lo + 1 + Math.floor(Math.random() * 2); }                       // 2~7 ↔ 하나 · 둘 더
    const bigSide = Math.random() < 0.5 ? 0 : 1, vals = bigSide === 0 ? [hi, lo] : [lo, hi];
    const r = { thing, ask, vals, ans: ask ? bigSide : 1 - bigSide, key: Math.random() };
    setRound(r);
    later(() => speak(q(r)), 250);
  };
  useEffect(() => { next(); }, [mode, level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (side) => {
    if (!round || win) return;
    if (side === round.ans) {
      setPicked({ [side]: 'ok' }); setWin(true);
      audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.2, 0.2), 120);
      speak(mode === 'size' ? VOICE.lnBigOk(round.ask) : VOICE.lnMoreOk(round.ask));
      later(next, 3600);
    } else {
      setPicked(p => ({ ...p, [side]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2);
      speak(mode === 'size' ? VOICE.lnBigNo(round.ask) : VOICE.lnMoreNo(round.ask));
      later(() => { setPicked(p => { const o = { ...p }; delete o[side]; return o; }); speak(q(round)); }, 1900);
    }
  };
  if (!round) return null;
  const word = mode === 'size' ? (round.ask ? '큰' : '작은') : (round.ask ? '많은' : '적은');
  const wordColor = round.ask ? '#dc2626' : '#2563eb';
  const text = mode === 'size'
    ? <>더 <span style={{ color: wordColor }}>{word}</span> {round.thing.name} 어디 있지?</>
    : <>더 <span style={{ color: wordColor }}>{word}</span> 쪽은 어디?</>;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', minHeight: 0, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
        {[['size', '🐘 크다 · 작다'], ['more', '🍎 많다 · 적다']].map(([v, l]) => <button key={v} onClick={() => setMode(v)} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 18px', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', background: mode === v ? 'var(--leaf)' : 'var(--quiet)', color: mode === v ? '#fff' : 'var(--ink)', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      <TopBar text={text} onReplay={() => speak(q(round))} color="var(--leaf)" levels={[[1, '쉬워요'], [2, '어려워요']]} level={level} setLevel={setLevel} />
      <div key={round.key} style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '22px' }}>
        {round.vals.map((v, side) => {
          const st = picked[side];
          return (
            <button key={side} onClick={() => tap(side)} style={{
              position: 'relative', height: '100%', minHeight: 0, border: `6px solid ${st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#fff'}`, borderRadius: 32, cursor: 'pointer', touchAction: 'manipulation', overflow: 'hidden',
              background: '#e6edf5', boxShadow: st === 'ok' ? '0 0 0 8px rgba(34,197,94,0.25), 0 18px 30px -18px rgba(0,0,0,0.4)' : '0 18px 30px -18px rgba(0,0,0,0.35)',
              transform: st === 'ok' ? 'scale(1.03)' : win ? 'scale(0.96)' : 'none', opacity: win && st !== 'ok' ? 0.5 : 1, transition: 'transform .3s, opacity .3s', animation: st === 'no' ? 'lnShake .4s' : 'lnPopIn .35s ease-out',
              display: 'flex', alignItems: mode === 'size' ? 'flex-end' : 'center', justifyContent: 'center', padding: mode === 'size' ? '0 0 6%' : '4%'
            }}>
              {mode === 'size'
                ? <span style={{ fontSize: `calc(min(40vh, 26vw) * ${v})`, lineHeight: 1, display: 'block', animation: 'lnWiggle 2.6s ease-in-out infinite', animationDelay: `${side * 0.4}s` }}>{round.thing.icon}</span>
                : <span style={{ display: 'grid', gridTemplateColumns: `repeat(${v <= 4 ? Math.min(v, 2) : 3}, auto)`, gap: '1.2vh 2vw', justifyContent: 'center' }}>
                  {Array.from({ length: v }, (_, i) => <span key={i} style={{ fontSize: 'min(10vh, 6.4vw)', lineHeight: 1, display: 'block', animation: 'lnWiggle 2.4s ease-in-out infinite', animationDelay: `${i * 0.25}s` }}>{round.thing.icon}</span>)}
                </span>}
              {mode === 'more' && win && <span style={{ position: 'absolute', right: 14, top: 14, width: 56, height: 56, borderRadius: 28, background: st === 'ok' ? '#22c55e' : '#8a97ad', color: '#fff', fontFamily: JUA, fontSize: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff', animation: 'lnPopIn .35s ease-out' }}>{v}</span>}
            </button>
          );
        })}
      </div>
      <Stars show={win} />
    </div>
  );
}

// ── 🧠 짝 맞추기 카드 ──
//  카드를 뒤집어 같은 그림 두 장을 찾는다. 4쌍(기본) · 6쌍 · 8쌍. 뒤집을 때 이름을 읽어 주고, 짝이 맞으면 칭찬
function MemoryGame({ audio, speak, VOICE, pools }) {
  const { later, clear } = useTimers();
  const [pairs, setPairs] = useState(4);
  const [deck, setDeck] = useState([]);       // { uid, item }
  const [open, setOpen] = useState([]);       // 지금 뒤집어 둔 카드 uid (최대 2)
  const [done, setDone] = useState([]);       // 짝 맞춘 카드 uid
  const [lock, setLock] = useState(false);
  const pool = [...pools.animal, ...pools.fruit, ...pools.vehicle];
  const next = () => {
    clear(); setOpen([]); setDone([]); setLock(false);
    const items = pickN(pool.filter(it => it.img || it.icon), pairs);
    setDeck(shuffle(items.flatMap((item, i) => [{ uid: i * 2, item }, { uid: i * 2 + 1, item }])));
    later(() => speak(VOICE.lnMemStart()), 300);
  };
  useEffect(() => { next(); }, [pairs]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (c) => {
    if (lock || open.includes(c.uid) || done.includes(c.uid)) return;
    const o = [...open, c.uid]; setOpen(o);
    speak(VOICE.lnMemName(c.item)); audio.playFreq(660, 'triangle', 0.1, 0.15);
    if (o.length < 2) return;
    setLock(true);
    const a = deck.find(d => d.uid === o[0]);
    if (a.item === c.item) {
      later(() => {
        const d = [...done, o[0], o[1]]; setDone(d); setOpen([]); setLock(false);
        audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.2, 0.2), 120);
        if (d.length === deck.length) { speak(VOICE.lnMemDone()); later(next, 5200); } else speak(VOICE.lnFindOk(c.item));
      }, 900);
    } else {
      later(() => { audio.playFreq(330, 'sine', 0.15, 0.2); setOpen([]); setLock(false); }, 1500);
    }
  };
  const all = deck.length > 0 && done.length === deck.length;
  const cols = 4, rows = Math.ceil(deck.length / cols);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px', minHeight: 0, position: 'relative' }}>
      <TopBar text={all ? '🎉 모두 찾았어요!' : '똑같은 그림을 찾아요'} onReplay={() => speak(VOICE.lnMemStart())} color="var(--rose)" levels={[[4, '4쌍'], [6, '6쌍'], [8, '8쌍']]} level={pairs} setLevel={setPairs} />
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`, gap: 'min(2vh, 14px)' }}>
        {deck.map(c => {
          const up = open.includes(c.uid) || done.includes(c.uid), ok = done.includes(c.uid);
          return (
            <button key={c.uid} onClick={() => tap(c)} aria-label="카드" style={{ position: 'relative', minHeight: 0, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', touchAction: 'manipulation', perspective: 900 }}>
              <span style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transition: 'transform .45s', transform: up ? 'rotateY(180deg)' : 'none' }}>
                {/* 뒷면 */}
                <span style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', borderRadius: 24, background: 'radial-gradient(circle, #ffffff 0 34%, var(--rose) 34.5%)', border: '6px solid #fff', boxShadow: '0 12px 22px -14px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: JUA, color: 'var(--rose)', fontSize: 'min(7vh, 6vw)' }}>?</span>
                {/* 앞면 */}
                <span style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', borderRadius: 24, overflow: 'hidden', background: c.item.bg || '#f8fafc', border: `6px solid ${ok ? '#22c55e' : '#fff'}`, boxShadow: ok ? '0 0 0 5px rgba(34,197,94,0.3)' : '0 12px 22px -14px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {c.item.img ? <img src={c.item.img} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: c.item.fitPos || 'center', display: 'block', pointerEvents: 'none' }} /> : <span style={{ fontSize: 'min(12vh, 9vw)' }}>{c.item.icon}</span>}
                  {ok && <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '2px 0', background: 'rgba(34,197,94,0.9)', color: '#fff', fontFamily: JUA, fontSize: 'min(3.4vh, 2.4vw)' }}>{c.item.name}</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <Stars show={all} />
    </div>
  );
}

// ── 🌓 그림자 맞추기 ──
function ShadowChoice({ it, state, onDrop, locked }) {
  const [d, setD] = useState(null);   // 끌고 있는 위치 { x, y }
  const st = useRef(null);
  const down = (e) => { if (locked) return; e.currentTarget.setPointerCapture(e.pointerId); st.current = { x: e.clientX, y: e.clientY, moved: false }; setD({ x: 0, y: 0 }); };
  const move = (e) => {
    const s = st.current; if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) + Math.abs(dy) > 10) s.moved = true;
    setD({ x: dx, y: dy });
  };
  const up = (e) => {
    const s = st.current; if (!s) return; st.current = null; setD(null);
    const zone = document.getElementById('ln-shadow-zone')?.getBoundingClientRect();
    const inZone = zone && e.clientX >= zone.left && e.clientX <= zone.right && e.clientY >= zone.top && e.clientY <= zone.bottom;
    if (!s.moved || inZone) onDrop(it);   // 톡 눌러도 되고 끌어다 놓아도 됨
  };
  return (
    <div role="button" aria-label={it.name} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { st.current = null; setD(null); }}
      style={{ flex: '1 1 0', maxWidth: 220, aspectRatio: '1', minHeight: 0, borderRadius: 28, background: '#fff', border: `6px solid ${state === 'no' ? '#f87171' : '#dfe6ef'}`, boxShadow: '0 14px 24px -14px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'grab', touchAction: 'none',
        fontSize: 'min(13vh, 12vw)', lineHeight: 1, position: 'relative', zIndex: d ? 5 : 1,
        translate: d ? `${d.x}px ${d.y}px` : undefined, scale: d ? '1.12' : undefined, transition: d ? 'none' : 'translate .25s, scale .25s, opacity .3s', opacity: locked && state !== 'ok' ? 0.35 : 1,
        animation: state === 'no' ? 'lnShake .4s' : undefined }}>
      <span style={{ pointerEvents: 'none' }}>{it.icon}</span>
    </div>
  );
}

function ShadowGame({ audio, speak, VOICE, pools }) {
  const { later, clear } = useTimers();
  const [level, setLevel] = useState(3);
  const [round, setRound] = useState(null);   // { target, choices }
  const [bad, setBad] = useState(null);
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const pool = [...pools.animal, ...pools.fruit, ...pools.vehicle].filter(it => it.icon);
  const next = () => {
    clear(); setWin(false); setBad(null);
    const target = pickN(pool, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    const others = pickN(pool.filter(it => it.icon !== target.icon), level - 1, [target]);
    setRound({ target, choices: shuffle([target, ...others]) });
    later(() => speak(VOICE.lnShadow()), 250);
  };
  useEffect(() => { next(); }, [level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const drop = (it) => {
    if (!round || win) return;
    if (it === round.target) {
      setWin(true);
      audio.playFreq(880, 'triangle', 0.12, 0.2); later(() => audio.playFreq(1175, 'triangle', 0.2, 0.2), 120);
      speak(VOICE.lnFindOk(it));
      later(next, 3400);
    } else {
      setBad(it.id); audio.playFreq(330, 'sine', 0.15, 0.2);
      speak(VOICE.lnFindNo(it));
      later(() => { setBad(null); speak(VOICE.lnShadow()); }, 1900);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px', minHeight: 0, position: 'relative' }}>
      <TopBar text={win ? `${round.target.name}! 맞아요!` : '이 그림자는 누구일까?'} onReplay={() => speak(VOICE.lnShadow())} color="var(--plum)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div id="ln-shadow-zone" style={{ height: '100%', maxHeight: 340, aspectRatio: '1', borderRadius: '50%', background: win ? 'radial-gradient(circle, #fef9c3, #fde68a)' : '#e6edf5', border: '6px dashed #a9b6c9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'min(26vh, 30vw)', lineHeight: 1, transition: 'background .5s' }}>
          <span style={{ filter: win ? 'brightness(1)' : 'brightness(0)', opacity: win ? 1 : 0.78, transition: 'filter .7s, opacity .7s', animation: win ? 'lnBounce .6s' : undefined, pointerEvents: 'none' }}>{round.target.icon}</span>
        </div>
      </div>
      <div style={{ flexShrink: 0, height: '30%', minHeight: 110, display: 'flex', gap: 16, justifyContent: 'center', alignItems: 'center' }}>
        {round.choices.map(it => <ShadowChoice key={it.id} it={it} locked={win} state={win && it === round.target ? 'ok' : bad === it.id ? 'no' : ''} onDrop={drop} />)}
      </div>
      <Stars show={win} />
    </div>
  );
}

// ── 🇰🇷 가나다: 🔤 글자 카드 · 🔎 글자 찾기 ──
const hgColor = (i) => ABC_COLORS[i % ABC_COLORS.length];
function HangulCards({ speak, VOICE }) {
  const [i, setI] = useState(0);
  const h = HANGUL[i], n = HANGUL.length;
  const go = (k) => { const x = (k + n) % n; setI(x); speak(VOICE.lnHg(HANGUL[x])); };
  useEffect(() => { const t = setTimeout(() => speak(VOICE.lnHg(HANGUL[0])), 300); return () => clearTimeout(t); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const arrow = (d) => <button onClick={() => go(i + d)} aria-label={d < 0 ? '앞 글자' : '다음 글자'} style={{ width: 'min(11vh, 80px)', height: 'min(11vh, 80px)', borderRadius: '50%', border: 'none', background: '#fff', fontSize: '2.2rem', cursor: 'pointer', boxShadow: '0 8px 18px -10px rgba(0,0,0,0.45)', flexShrink: 0, touchAction: 'manipulation' }}>{d < 0 ? '◀' : '▶'}</button>;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', gap: 16 }}>
        {arrow(-1)}
        <button key={i} onClick={() => speak(VOICE.lnHg(h))} style={{ flex: 1, height: '100%', border: `8px solid ${hgColor(i)}`, borderRadius: 40, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', animation: 'lnPopIn .3s ease-out', touchAction: 'manipulation' }}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ fontFamily: JUA, fontSize: 'min(34vh, 20vw)', lineHeight: 1.05, color: hgColor(i) }}>{h.s}</span>
            <span style={{ fontFamily: JUA, fontSize: 'min(4vh, 2.4vw)', color: '#8a97ad' }}>{h.c} {h.cn}</span>
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 'min(20vh, 13vw)', lineHeight: 1 }}>{h.icon}</span>
            <span style={{ fontFamily: JUA, fontSize: 'min(7vh, 4vw)', color: '#1e2b4a' }}><b style={{ color: hgColor(i), fontWeight: 400 }}>{h.word[0]}</b>{h.word.slice(1)}</span>
          </span>
        </button>
        {arrow(1)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, 1fr)`, gap: 6, flexShrink: 0 }}>
        {HANGUL.map((x, k) => <button key={x.s} onClick={() => go(k)} style={{ height: 'min(6.4vh, 50px)', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(4vh, 2vw)', background: k === i ? hgColor(k) : '#e6edf5', color: k === i ? '#fff' : '#78716c', touchAction: 'manipulation' }}>{x.s}</button>)}
      </div>
    </div>
  );
}
function HangulFind({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(HANGUL, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(HANGUL, level - 1, [target])]) });
    later(() => speak(VOICE.lnHgFind(target)), 300);
  };
  useEffect(() => { next(); }, [level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (h) => {
    if (!round || win) return;
    if (h === round.target) {
      setPicked({ [h.s]: 'ok' }); setWin(true); audio.playFreq(880, 'triangle', 0.12, 0.2);
      speak(VOICE.lnHg(h)); later(next, 4000);
    } else {
      setPicked(p => ({ ...p, [h.s]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2); speak(VOICE.lnHg(h));
      later(() => { setPicked(p => { const q = { ...p }; delete q[h.s]; return q; }); speak(VOICE.lnHgFind(round.target)); }, 2400);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <TopBar text={<><span style={{ color: '#6d28d9' }}>{round.target.s}</span> 어디 있지?</>} onReplay={() => speak(VOICE.lnHgFind(round.target))} color="var(--cobalt)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${round.choices.length}, minmax(0, 1fr))`, gap: 18, alignItems: 'center' }}>
        {round.choices.map(h => {
          const st = picked[h.s], i = HANGUL.indexOf(h);
          return (
            <button key={h.s} onClick={() => tap(h)} style={{ height: '100%', maxHeight: 380, borderRadius: 32, cursor: 'pointer', border: `6px solid ${st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#fff'}`, background: hgColor(i), color: '#fff', fontFamily: JUA, boxShadow: '0 18px 30px -18px rgba(0,0,0,0.4)', transform: st === 'ok' ? 'scale(1.06)' : win ? 'scale(0.92)' : 'none', opacity: win && st !== 'ok' ? 0.45 : 1, transition: 'transform .3s, opacity .3s', animation: st === 'no' ? 'lnShake .4s' : undefined, touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 'min(26vh, 14vw)', lineHeight: 1 }}>{h.s}</span>
              {st && <span style={{ fontSize: 'min(8vh, 5vw)', lineHeight: 1.2 }}>{h.icon} {h.word}</span>}
            </button>
          );
        })}
      </div>
      <Stars show={win} />
    </div>
  );
}
function HangulGame({ audio, speak, VOICE }) {
  const [mode, setMode] = useState('cards');
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0 }}>
        {[['cards', '🔤 가나다 카드'], ['find', '🔎 글자 찾기']].map(([v, l]) => <button key={v} onClick={() => setMode(v)} style={{ border: 'none', borderRadius: 22, height: 46, padding: '0 20px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', background: mode === v ? 'var(--cobalt)' : 'var(--quiet)', color: mode === v ? '#fff' : 'var(--ink)', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      {mode === 'cards' ? <HangulCards speak={speak} VOICE={VOICE} /> : <HangulFind audio={audio} speak={speak} VOICE={VOICE} />}
    </div>
  );
}

// ── 🐰 먹이 주기: "토끼에게 사과 3개 주세요!" — 정한 개수만큼 그릇에 담기 (하나 둘 셋 의 두 번째 놀이) ──
const GIVE_WHO = ['🐰', '🐶', '🐱', '🐻', '🐼', '🦊'];
function GiveGame({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [max, setMax] = useState(5);
  const [round, setRound] = useState(null);   // { thing, n, who, tray }
  const [taken, setTaken] = useState([]);      // 그릇에 담은 칸 index (누른 순서)
  const [done, setDone] = useState(false);
  const lastT = useRef(null);
  const next = () => {
    clear(); setDone(false); setTaken([]);
    const thing = pickN(COUNT_THINGS, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = thing;
    const n = 1 + Math.floor(Math.random() * max);
    setRound({ thing, n, who: GIVE_WHO[Math.floor(Math.random() * GIVE_WHO.length)], tray: Math.min(12, n + 3) });
    later(() => speak(VOICE.lnGive(thing, n)), 300);
  };
  useEffect(() => { next(); }, [max]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (i) => {
    if (!round || done || taken.includes(i)) return;
    const t = [...taken, i], k = t.length;
    setTaken(t); speak(VOICE.lnNum(k)); audio.playFreq(523 * Math.pow(2, (k - 1) * 2 / 12), 'triangle', 0.18, 0.2);
    if (k === round.n) {
      setDone(true);
      later(() => { speak(VOICE.lnCountAll(round.thing, round.n)); audio.playFreq(1046, 'sine', 0.3, 0.2); }, 900);
      later(next, 5200);
    }
  };
  if (!round) return null;
  const { thing, n, who } = round;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <TopBar text={<>{thing.name} <span style={{ color: '#ea580c' }}>{n}{thing.unit}</span> 주세요!</>} onReplay={() => speak(VOICE.lnGive(thing, n))} color="#f59e0b" levels={[[3, '1~3'], [5, '1~5'], [COUNT_MAX, `1~${COUNT_MAX}`]]} level={max} setLevel={setMax} />
      <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 18 }}>
        {/* 쟁반: 눌러서 그릇으로 */}
        <div style={{ flex: 1.1, minWidth: 0, background: '#e6edf5', borderRadius: 32, padding: 14, display: 'grid', gridTemplateColumns: `repeat(${round.tray > 8 ? 4 : 3}, 1fr)`, gridAutoRows: '1fr', gap: 8 }}>
          {Array.from({ length: round.tray }, (_, i) => taken.includes(i)
            ? <span key={i} style={{ borderRadius: 20, border: '3px dashed #fcd34d' }} />
            : <button key={i} onClick={() => tap(i)} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', touchAction: 'manipulation', minHeight: 0 }}>
              <span style={{ display: 'block', fontSize: 'min(11vh, 8vw)', lineHeight: 1, animation: 'lnWiggle 2.4s ease-in-out infinite', animationDelay: `${i * 0.25}s` }}>{thing.icon}</span>
            </button>)}
        </div>
        {/* 친구와 그릇 */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'linear-gradient(180deg, #e0f2fe, #f0f9ff)', borderRadius: 32, position: 'relative' }}>
          <span style={{ fontSize: 'min(24vh, 17vw)', lineHeight: 1, animation: done ? 'lnBounce .6s infinite' : 'lnFloat 3s ease-in-out infinite' }}>{done ? '😋' : who}</span>
          {done && <span style={{ position: 'absolute', top: '10%', fontSize: '2.4rem', animation: 'lnStar 1.6s ease-out forwards' }}>💖</span>}
          <div style={{ width: '82%', minHeight: '26%', borderRadius: '10px 10px 60px 60px', background: '#fde68a', border: '6px solid #f59e0b', padding: '8px 10px', display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: 2, position: 'relative' }}>
            {taken.map(i => <span key={i} style={{ fontSize: 'min(7vh, 5vw)', lineHeight: 1, animation: 'lnPopIn .3s ease-out' }}>{thing.icon}</span>)}
            <span style={{ position: 'absolute', right: -14, top: -22, minWidth: 48, height: 48, padding: '0 6px', borderRadius: 24, background: done ? '#22c55e' : '#f59e0b', color: '#fff', fontFamily: JUA, fontSize: '1.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff' }}>{taken.length}</span>
          </div>
        </div>
      </div>
      <Stars show={done} />
    </div>
  );
}
function CountHub({ audio, speak, VOICE }) {
  const [mode, setMode] = useState('count');
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0 }}>
        {[['count', '🔢 세어 보기'], ['give', '🐰 먹이 주기']].map(([v, l]) => <button key={v} onClick={() => setMode(v)} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 18px', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', background: mode === v ? 'var(--marigold)' : 'var(--quiet)', color: mode === v ? 'var(--ink)' : 'var(--ink)', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      {mode === 'count' ? <CountGame audio={audio} speak={speak} VOICE={VOICE} /> : <GiveGame audio={audio} speak={speak} VOICE={VOICE} />}
    </div>
  );
}

// ── 🎈 풍선 팡팡 (ABC 탭): 둥둥 떠 있는 풍선 중 말한 글자 · 숫자를 콕 눌러 터뜨리기 ──
function PopBalloon({ label, color, idx, state, onTap }) {
  return (
    <button onClick={onTap} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', height: '82%', maxHeight: 420, aspectRatio: '0.62', position: 'relative', touchAction: 'manipulation', alignSelf: idx % 2 ? 'flex-end' : 'flex-start', animation: state === 'ok' ? 'lnPop .35s ease-out forwards' : state === 'no' ? 'lnShake .4s' : `lnFloat ${2.4 + idx * 0.5}s ease-in-out infinite` }}>
      <svg viewBox="0 0 100 160" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
        <path d="M50 98 Q44 120 54 138 Q60 150 50 160" stroke="#94a3b8" strokeWidth="2" fill="none" />
        <path d="M44 100 L56 100 L50 92 Z" fill={color} />
        <ellipse cx="50" cy="50" rx="40" ry="48" fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
        <ellipse cx="35" cy="30" rx="9" ry="15" fill="#fff" opacity="0.45" transform="rotate(-25 35 30)" />
      </svg>
      <span style={{ position: 'absolute', left: 0, right: 0, top: '12%', height: '38%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: JUA, fontSize: 'min(13vh, 8vw)', color: '#fff', textShadow: '0 3px 0 rgba(0,0,0,0.18)', pointerEvents: 'none' }}>{label}</span>
      {state === 'ok' && Array.from({ length: 10 }, (_, k) => <span key={k} style={{ position: 'absolute', left: '50%', top: '32%', fontSize: '1.8rem', pointerEvents: 'none', '--dx': `${Math.round(Math.cos(k * 0.628) * 120)}px`, '--dy': `${Math.round(Math.sin(k * 0.628) * 120)}px`, animation: 'lnBurst .7s ease-out forwards' }}>{['⭐', '✨', '🎉', '💖', '🌟'][k % 5]}</span>)}
    </button>
  );
}
function PopGame({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [kind, setKind] = useState('abc');     // abc 글자 · num 숫자
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);    // { target, choices }
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const [pops, setPops] = useState(0);
  const lastT = useRef(null);
  const pool = kind === 'abc' ? ABC_WORDS.map(w => w.L) : Array.from({ length: 10 }, (_, i) => String(i + 1));
  const say = (lab) => (kind === 'abc' ? enPlay(audio, lab.toLowerCase()) : enPlay(audio, 'n_' + lab));
  const ask = (lab) => { say(lab); later(() => speak(VOICE.lnAbcWhere()), 800); };
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(pool, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(pool, level - 1, [target])]), key: Math.random() });
    later(() => ask(target), 300);
  };
  useEffect(() => { next(); }, [kind, level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (lab) => {
    if (!round || win) return;
    if (lab === round.target) {
      setPicked({ [lab]: 'ok' }); setWin(true); setPops(p => p + 1);
      audio.playNoise(0.12, 0.5, 2500, 0.7); later(() => audio.playFreq(1318, 'triangle', 0.15, 0.2), 150);
      speak(VOICE.lnAbcOk()); later(() => say(lab), 1500); later(next, 3600);
    } else {
      setPicked(p => ({ ...p, [lab]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2); say(lab);
      later(() => speak(VOICE.lnAbcAgain()), 900);
      later(() => { setPicked(p => { const o = { ...p }; delete o[lab]; return o; }); ask(round.target); }, 2600);
    }
  };
  if (!round) return null;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <div style={{ display: 'flex', gap: 4, background: '#e6edf5', borderRadius: 22, padding: 3, alignSelf: 'center', flexShrink: 0 }}>
        {[['abc', '🔤 ABC'], ['num', '🔢 1 2 3']].map(([v, l]) => <button key={v} onClick={() => setKind(v)} style={{ border: 'none', borderRadius: 19, height: 38, padding: '0 18px', background: kind === v ? '#fff' : 'transparent', boxShadow: kind === v ? '0 2px 6px rgba(30,43,74,0.15)' : 'none', color: '#5a6782', fontFamily: JUA, fontSize: '1rem', cursor: 'pointer', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      <TopBar text={<><span style={{ color: '#6d28d9' }}>{kind === 'abc' ? round.target : EN_NUMBERS[Number(round.target)]}</span> 풍선을 터뜨려요!</>} onReplay={() => ask(round.target)} color="var(--cobalt)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
      <div key={round.key} style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'space-evenly', alignItems: 'center', background: 'linear-gradient(180deg, #e0f2fe, #f0f9ff 70%, #dcfce7)', borderRadius: 32, padding: '20px 10px', position: 'relative' }}>
        {round.choices.map((lab, i) => <PopBalloon key={lab} label={lab} color={ABC_COLORS[(i * 3 + 1) % ABC_COLORS.length]} idx={i} state={picked[lab]} onTap={() => tap(lab)} />)}
        <span style={{ position: 'absolute', right: 14, top: 10, fontFamily: JUA, fontSize: '1.3rem', color: '#5a6782', background: 'rgba(255,255,255,0.8)', borderRadius: 18, padding: '2px 14px' }}>🎈 {pops}</span>
      </div>
      <Stars show={win} />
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
const enPlay = (audio, key) => audio.playItemSound({ id: 'en_' + key, soundUrl: `/voice-en/${key}.mp3` });
const enClip = (audio, L, word) => enPlay(audio, L.toLowerCase() + (word ? '_w' : ''));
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
      <div style={{ flex: 1, minHeight: 0, borderRadius: 32, background: '#e6edf5', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4vw', position: 'relative', overflow: 'hidden' }}>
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
          return <button key={w.L} onClick={() => { if (!playing) enClip(audio, w.L); }} style={{ height: 'min(7vh, 54px)', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(4.4vh, 2.2vw)', background: on ? colorOf(i) : '#e6edf5', color: on ? '#fff' : '#8a97ad', transform: now ? 'scale(1.25)' : 'none', transition: 'transform .15s, background .2s', boxShadow: now ? '0 6px 14px -6px rgba(0,0,0,0.5)' : 'none', animation: pos.part === 'end' ? `lnWiggle .8s ${i * 0.03}s ease-in-out infinite` : undefined }}>{w.L}</button>;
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
            <span style={{ fontFamily: JUA, fontSize: 'min(6vh, 3.4vw)', color: '#1e2b4a' }}><b style={{ color: colorOf(i), fontWeight: 400 }}>{w.word[0]}</b>{w.word.slice(1)}</span>
            <span style={{ fontFamily: JUA, fontSize: 'min(3.4vh, 2vw)', color: '#8a97ad' }}>{w.ko}</span>
          </span>
        </button>
        {arrow(1)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: 6, flexShrink: 0 }}>
        {ABC_WORDS.map((x, k) => <button key={x.L} onClick={() => go(k)} style={{ height: 'min(6.4vh, 50px)', borderRadius: 14, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(4vh, 2vw)', background: k === i ? colorOf(k) : '#e6edf5', color: k === i ? '#fff' : '#78716c' }}>{x.L}</button>)}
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
      <TopBar text={<><span style={{ color: '#6d28d9' }}>{round.target.L}</span> 어디 있지?</>} onReplay={() => ask(round.target)} color="var(--cobalt)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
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
// ── 🎨 Colors · 🔢 Numbers: 👀 듣기(누르면 영어로) · 🔎 찾기(영어 듣고 고르기) ──
const EN_COLOR_LIST = EN_COLORS.map(e => ({ ...LEARN_COLORS.find(c => c.id === e.id), ...e }));
function SubSwitch({ sub, setSub }) {
  return (
    <div style={{ display: 'flex', gap: 4, background: '#e6edf5', borderRadius: 22, padding: 3, alignSelf: 'center', flexShrink: 0 }}>
      {[['look', '👀 듣기'], ['find', '🔎 찾기']].map(([v, l]) => <button key={v} onClick={() => setSub(v)} style={{ border: 'none', borderRadius: 19, height: 38, padding: '0 18px', background: sub === v ? '#fff' : 'transparent', boxShadow: sub === v ? '0 2px 6px rgba(30,43,74,0.15)' : 'none', color: '#5a6782', fontFamily: JUA, fontSize: '1rem', cursor: 'pointer', touchAction: 'manipulation' }}>{l}</button>)}
    </div>
  );
}
function EnColors({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [sub, setSub] = useState('look');
  const [cur, setCur] = useState(null);     // 듣기: 마지막으로 누른 색
  const [level, setLevel] = useState(4);
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const ask = (c) => { enPlay(audio, 'c_' + c.id); later(() => speak(VOICE.lnAbcWhere()), 800); };
  const next = () => {
    clear(); setWin(false); setPicked({});
    const target = pickN(EN_COLOR_LIST, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(EN_COLOR_LIST, level - 1, [target])]), key: Math.random() });
    later(() => ask(target), 300);
  };
  useEffect(() => { clear(); if (sub === 'find') next(); }, [sub, level]);   // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const tap = (c) => {
    if (!round || win) return;
    if (c === round.target) {
      setPicked({ [c.id]: 'ok' }); setWin(true);
      later(() => { audio.playNoise(0.12, 0.45, 2500, 0.7); audio.playFreq(1318, 'triangle', 0.15, 0.2); }, 500);
      speak(VOICE.lnAbcOk()); later(() => enPlay(audio, 'c_' + c.id), 1500); later(next, 3800);
    } else {
      setPicked(p => ({ ...p, [c.id]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2); enPlay(audio, 'c_' + c.id);
      later(() => speak(VOICE.lnAbcAgain()), 900);
      later(() => { setPicked(p => { const o = { ...p }; delete o[c.id]; return o; }); ask(round.target); }, 2600);
    }
  };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <SubSwitch sub={sub} setSub={setSub} />
      {sub === 'look' ? (
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gridTemplateRows: '1fr 1fr', gap: 16 }}>
          {EN_COLOR_LIST.map(c => (
            <button key={c.id} onClick={() => { setCur(c.id); enPlay(audio, 'c_' + c.id); }} style={{ border: `6px solid ${cur === c.id ? '#fff' : 'transparent'}`, borderRadius: 32, background: c.hex, cursor: 'pointer', touchAction: 'manipulation', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 0,
              boxShadow: cur === c.id ? `0 0 0 6px ${c.hex}, 0 18px 30px -16px ${c.dark}` : `0 14px 24px -16px ${c.dark}`, transform: cur === c.id ? 'scale(1.04)' : 'none', transition: 'transform .2s' }}>
              <span key={cur === c.id ? 'on' : 'off'} style={{ fontSize: 'min(11vh, 7vw)', lineHeight: 1, animation: cur === c.id ? 'lnBounce .5s' : undefined }}>{c.icon}</span>
              <span style={{ fontFamily: JUA, fontSize: 'min(6vh, 3.6vw)', color: '#fff', textShadow: `0 2px 0 ${c.dark}` }}>{c.en}</span>
              <span style={{ fontFamily: JUA, fontSize: 'min(3vh, 1.7vw)', color: 'rgba(255,255,255,0.9)' }}>{c.name}</span>
            </button>
          ))}
        </div>
      ) : round && <>
        <TopBar text={<><span style={{ color: '#6d28d9' }}>{round.target.en}</span> 어디 있지?</>} onReplay={() => ask(round.target)} color="var(--cobalt)" levels={[[2, '2개'], [3, '3개'], [4, '4개']]} level={level} setLevel={setLevel} />
        <div key={round.key} style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'space-evenly', alignItems: 'center', background: 'linear-gradient(180deg, #e0f2fe, #f0f9ff 70%, #dcfce7)', borderRadius: 32, padding: '20px 10px' }}>
          {round.choices.map((c, i) => <Balloon key={c.id} c={{ ...c, name: c.en }} idx={i} state={picked[c.id]} onTap={() => tap(c)} />)}
        </div>
        <Stars show={win} />
      </>}
    </div>
  );
}
function EnNumbers({ audio, speak, VOICE }) {
  const { later, clear } = useTimers();
  const [sub, setSub] = useState('look');
  const [n, setN] = useState(1);              // 듣기: 보고 있는 수
  const [lit, setLit] = useState(0);          // 듣기: 하나씩 세는 중 (몇 개째 불이 들어왔는지)
  const [max, setMax] = useState(5);
  const [round, setRound] = useState(null);
  const [picked, setPicked] = useState({});
  const [win, setWin] = useState(false);
  const lastT = useRef(null);
  const thing = COUNT_THINGS[0];              // 사과
  // 듣기: 수를 누르면 사과를 하나씩 One, Two, … 세고 마지막에 그 수를 한 번 더
  const show = (k) => {
    clear(); setN(k); setLit(0);
    for (let i = 1; i <= k; i++) later(() => { setLit(i); enPlay(audio, 'n_' + i); }, 200 + (i - 1) * 750);
  };
  const ask = (k) => { enPlay(audio, 'n_' + k); later(() => speak(VOICE.lnAbcWhere()), 800); };
  const next = () => {
    clear(); setWin(false); setPicked({});
    const pool = Array.from({ length: max }, (_, i) => i + 1);
    const target = pickN(pool, 1, lastT.current ? [lastT.current] : [])[0]; lastT.current = target;
    setRound({ target, choices: shuffle([target, ...pickN(pool, 2, [target])]), key: Math.random() });
    later(() => ask(target), 300);
  };
  useEffect(() => { clear(); if (sub === 'find') next(); else show(n); }, [sub, max]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (k) => {
    if (!round || win) return;
    if (k === round.target) {
      setPicked({ [k]: 'ok' }); setWin(true); audio.playFreq(880, 'triangle', 0.12, 0.2);
      speak(VOICE.lnAbcOk()); later(() => enPlay(audio, 'n_' + k), 1500); later(next, 3800);
    } else {
      setPicked(p => ({ ...p, [k]: 'no' })); audio.playFreq(330, 'sine', 0.15, 0.2); enPlay(audio, 'n_' + k);
      later(() => speak(VOICE.lnAbcAgain()), 900);
      later(() => { setPicked(p => { const o = { ...p }; delete o[k]; return o; }); ask(round.target); }, 2600);
    }
  };
  const pile = (k, size, litN = k, pop = -1) => (
    <span style={{ display: 'grid', gridTemplateColumns: `repeat(${k <= 4 ? Math.min(k, 2) : k <= 6 ? 3 : 5}, auto)`, gap: '0.6vh 1vw', justifyContent: 'center' }}>
      {Array.from({ length: k }, (_, i) => <span key={i} style={{ fontSize: size, lineHeight: 1, display: 'block', opacity: i < litN ? 1 : 0.25, transform: i === pop ? 'scale(1.18)' : 'none', transition: 'opacity .2s, transform .2s' }}>{thing.icon}</span>)}
    </span>
  );
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, position: 'relative' }}>
      <SubSwitch sub={sub} setSub={setSub} />
      {sub === 'look' ? <>
        <button onClick={() => show(n)} style={{ flex: 1, minHeight: 0, border: '8px solid #fdba74', borderRadius: 40, background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', touchAction: 'manipulation' }}>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span key={n} style={{ fontFamily: JUA, fontSize: 'min(26vh, 16vw)', lineHeight: 1, color: '#ea580c', animation: 'lnPopIn .3s ease-out' }}>{n}</span>
            <span style={{ fontFamily: JUA, fontSize: 'min(6vh, 3.6vw)', color: '#1e2b4a' }}>{EN_NUMBERS[n]}</span>
          </span>
          {pile(n, n <= 4 ? 'min(12vh, 8vw)' : 'min(8vh, 5.4vw)', lit, lit < n ? lit - 1 : -1)}
        </button>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 8, flexShrink: 0 }}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map(k => <button key={k} onClick={() => show(k)} style={{ height: 'min(9vh, 64px)', borderRadius: 18, border: 'none', cursor: 'pointer', fontFamily: JUA, fontSize: 'min(5vh, 2.6vw)', background: k === n ? '#fb923c' : '#fff1e6', color: k === n ? '#fff' : '#c2410c', touchAction: 'manipulation' }}>{k}</button>)}
        </div>
      </> : round && <>
        <TopBar text={<><span style={{ color: '#6d28d9' }}>{EN_NUMBERS[round.target]}</span> 어디 있지?</>} onReplay={() => ask(round.target)} color="var(--cobalt)" levels={[[5, '1~5'], [10, '1~10']]} level={max} setLevel={setMax} />
        <div key={round.key} style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 18 }}>
          {round.choices.map(k => {
            const st = picked[k];
            return <button key={k} onClick={() => tap(k)} style={{ position: 'relative', height: '100%', minHeight: 0, borderRadius: 32, cursor: 'pointer', border: `6px solid ${st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#fff'}`, background: '#e6edf5', boxShadow: '0 18px 30px -18px rgba(0,0,0,0.4)', transform: st === 'ok' ? 'scale(1.05)' : win ? 'scale(0.94)' : 'none', opacity: win && st !== 'ok' ? 0.45 : 1, transition: 'transform .3s, opacity .3s', animation: st === 'no' ? 'lnShake .4s' : 'lnPopIn .35s ease-out', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'manipulation' }}>
              {pile(k, k <= 4 ? 'min(10vh, 6vw)' : k <= 6 ? 'min(7vh, 4vw)' : 'min(5.4vh, 3vw)')}
              {(st || win) && <span style={{ position: 'absolute', right: 12, top: 12, minWidth: 52, height: 52, padding: '0 8px', borderRadius: 26, background: st === 'ok' ? '#22c55e' : st === 'no' ? '#f87171' : '#8a97ad', color: '#fff', fontFamily: JUA, fontSize: '1.7rem', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '4px solid #fff' }}>{k}</span>}
            </button>;
          })}
        </div>
        <Stars show={win} />
      </>}
    </div>
  );
}

function AbcGame({ audio, speak, VOICE, onSongStart }) {
  const [mode, setMode] = useState('song');
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexShrink: 0 }}>
        {[['song', '🎵 ABC 노래'], ['cards', '🔤 글자 카드'], ['find', '🔎 글자 찾기'], ['colors', '🎨 Colors'], ['numbers', '🔢 Numbers'], ['pop', '🎈 풍선 팡팡']].map(([v, l]) => <button key={v} onClick={() => setMode(v)} style={{ border: 'none', borderRadius: 22, height: 46, padding: '0 16px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', background: mode === v ? 'var(--marigold)' : 'var(--quiet)', color: mode === v ? 'var(--ink)' : 'var(--ink)', touchAction: 'manipulation' }}>{l}</button>)}
      </div>
      {mode === 'song' && <AbcSong audio={audio} onSongStart={onSongStart} />}
      {mode === 'cards' && <AbcCards audio={audio} />}
      {mode === 'find' && <AbcFind audio={audio} speak={speak} VOICE={VOICE} />}
      {mode === 'colors' && <EnColors audio={audio} speak={speak} VOICE={VOICE} />}
      {mode === 'numbers' && <EnNumbers audio={audio} speak={speak} VOICE={VOICE} />}
      {mode === 'pop' && <PopGame audio={audio} speak={speak} VOICE={VOICE} />}
    </div>
  );
}

export default function LearnGames({ game, audio, speak, VOICE, animals, fruits, vehicles, onSongStart }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, userSelect: 'none' }}>
      {game === 'find' && <FindGame audio={audio} speak={speak} VOICE={VOICE} pools={{ animal: animals, fruit: fruits, vehicle: vehicles }} />}
      {game === 'count' && <CountHub audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'compare' && <CompareGame audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'memory' && <MemoryGame audio={audio} speak={speak} VOICE={VOICE} pools={{ animal: animals, fruit: fruits, vehicle: vehicles }} />}
      {game === 'shadow' && <ShadowGame audio={audio} speak={speak} VOICE={VOICE} pools={{ animal: animals, fruit: fruits, vehicle: vehicles }} />}
      {game === 'hangul' && <HangulGame audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'color' && <ColorGame audio={audio} speak={speak} VOICE={VOICE} />}
      {game === 'abc' && <AbcGame audio={audio} speak={speak} VOICE={VOICE} onSongStart={onSongStart} />}
      <style>{`
        @keyframes lnShake { 0%,100% { translate: 0 } 20% { translate: -14px } 40% { translate: 12px } 60% { translate: -8px } 80% { translate: 5px } }
        @keyframes lnStar { 0% { transform: translateY(0) scale(0.5); opacity: 0 } 20% { opacity: 1 } 100% { transform: translateY(-60vh) scale(1.2); opacity: 0 } }
        @keyframes lnBounce { 0% { transform: scale(1) } 40% { transform: scale(1.3) } 100% { transform: scale(1) } }
        @keyframes lnWiggle { 0%,100% { transform: rotate(-4deg) } 50% { transform: rotate(4deg) } }
        @keyframes lnPopIn { 0% { transform: scale(0.4); opacity: 0 } 70% { transform: scale(1.1); opacity: 1 } 100% { transform: scale(1) } }
        @keyframes lnPop { 0% { transform: scale(1) } 35% { transform: scale(1.3) } 100% { transform: scale(1.7); opacity: 0 } }
        @keyframes lnBurst { 0% { transform: translate(-50%, 0) scale(0.4); opacity: 1 } 100% { transform: translate(calc(-50% + var(--dx)), var(--dy)) scale(1.2); opacity: 0 } }
        @keyframes lnFloat { 0%,100% { translate: 0 0 } 50% { translate: 0 -12px } }
      `}</style>
    </div>
  );
}
