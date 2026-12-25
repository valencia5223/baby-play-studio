// 🧸 어린이집 교실 장난감 놀이: DaycareRoom 에서 장난감을 누르면 그 장난감을 화면 가득 띄워 직접 논다
//  - blocks 블록 쌓기: 아래 상자에서 블록을 끌어(또는 콕) 위에 올린다. 세모 지붕을 올리면 집 완성, 탑을 누르면 와르르
//  - car 자동차 길: 자동차를 손가락으로 끌고 다닌다(부릉 소리). 길을 한 바퀴 돌면 칭찬, 콕 누르면 빵빵
//  - kitchen 소꿉 부엌: 재료를 냄비에 넣고(콕/끌기) 냄비 위를 문질러 저으면 수프 완성
//  - xylo 실로폰: 건반을 치거나 쓸면 소리. '작은 별 따라 치기'는 반짝이는 건반을 차례로
//  - bear 곰 인형: 머리 쓰담·배 간질·손 하이파이브·꾹 누르면 안아 주기, 간식 먹이기·꾸미기
//  - ball 공 차기: 공을 골대 쪽으로 쓱 밀면(또는 콕) 슛. 곰돌이 골키퍼
import React, { useCallback, useEffect, useRef, useState } from 'react';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const wrapA = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const ptOf = (el, e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

const CSS = `
@keyframes dcPopUp { from { transform: translate(-50%, -50%) scale(0.6); opacity: 1; } to { transform: translate(-50%, -190%) scale(1.25); opacity: 0; } }
@keyframes dcDrop { from { transform: translateY(var(--dy)); } to { transform: translateY(0); } }
@keyframes dcFly { 0% { transform: translate(-50%, -50%); } 50% { transform: translate(calc(-50% + var(--fx) * 0.5), calc(-50% + var(--fy) * 0.5 - 90px)) scale(1.15); } 100% { transform: translate(calc(-50% + var(--fx)), calc(-50% + var(--fy))) scale(0.55); } }
@keyframes dcBob { 0%, 100% { transform: translate(-50%, -50%) translateY(0); } 50% { transform: translate(-50%, -50%) translateY(-5px); } }
@keyframes dcBar { 0% { transform: scaleY(1); filter: brightness(1.35); } 40% { transform: scaleY(0.93); } 100% { transform: scaleY(1); filter: brightness(1); } }
@keyframes dcGlow { 0%, 100% { box-shadow: 0 0 0 4px #fff, 0 0 18px 6px rgba(255, 236, 153, 0.9); } 50% { box-shadow: 0 0 0 6px #fff, 0 0 30px 12px rgba(255, 212, 59, 1); } }
@keyframes dcPoint { 0%, 100% { transform: translate(-50%, 0); } 50% { transform: translate(-50%, 10px); } }
@keyframes dcWiggle { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-7deg); } 40% { transform: rotate(6deg); } 60% { transform: rotate(-5deg); } 80% { transform: rotate(4deg); } }
@keyframes dcSquish { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(1.1, 0.9); } 60% { transform: scale(0.95, 1.06); } }
@keyframes dcHop { 0%, 100% { transform: translateY(0); } 40% { transform: translateY(-18px); } }
@keyframes dcNet { 0%, 100% { transform: translateY(0) scaleY(1); } 30% { transform: translateY(-6px) scaleY(1.12); } 60% { transform: translateY(3px) scaleY(0.95); } }
@keyframes dcSteam { 0% { transform: translate(-50%, 0) scale(0.6); opacity: 0.8; } 100% { transform: translate(-50%, -70px) scale(1.4); opacity: 0; } }
`;

// 상자 크기 (ResizeObserver 가 처음 붙을 때도 한 번 부른다)
function useBox(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  return box;
}
// 화면을 닫으면 같이 취소되는 setTimeout
function useLater() {
  const ids = useRef([]);
  useEffect(() => { const list = ids.current; return () => list.forEach(clearTimeout); }, []);
  return useCallback((fn, ms) => { const id = setTimeout(fn, ms); ids.current.push(id); return id; }, []);
}

const bigBtn = { border: 'none', borderRadius: '22px', minHeight: '50px', padding: '0 18px', fontFamily: JUA, fontSize: '1.1rem', cursor: 'pointer', touchAction: 'manipulation', whiteSpace: 'nowrap', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.45)' };

// ───────────────────────── 🧱 블록 쌓기 ─────────────────────────
const PIECES = [
  { k: 'sq', w: 1.3, h: 1.3, c: '#ff6b6b' },
  { k: 'long', w: 2.7, h: 0.85, c: '#339af0' },
  { k: 'sq', w: 1.3, h: 1.3, c: '#fcc419' },
  { k: 'round', w: 1.4, h: 1.3, c: '#51cf66' },
  { k: 'long', w: 2.7, h: 0.85, c: '#cc5de8' },
  { k: 'roof', w: 2.3, h: 1.5, c: '#ff922b' },
];
const pieceStyle = (p, u) => ({
  width: p.w * u, height: p.h * u, background: p.k === 'roof' ? `linear-gradient(180deg, #ffc078, ${p.c})` : p.c,
  borderRadius: p.k === 'round' ? `${p.w * u / 2}px ${p.w * u / 2}px ${u * 0.12}px ${u * 0.12}px` : p.k === 'roof' ? 0 : u * 0.14,
  clipPath: p.k === 'roof' ? 'polygon(50% 0, 100% 100%, 0 100%)' : undefined,
  boxShadow: p.k === 'roof' ? undefined : `inset 0 ${-u * 0.14}px 0 rgba(0,0,0,0.18), inset 0 ${u * 0.1}px 0 rgba(255,255,255,0.35)`,
});
function Blocks({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null); const { w, h } = useBox(ref);
  const [tower, setTower] = useState([]);
  const [drag, setDrag] = useState(null);
  const [fall, setFall] = useState(false);
  const nid = useRef(0), fallRef = useRef(false);
  const u = Math.max(18, Math.min(w / 10, h / 11));
  const trayH = u * 2.2, floorY = h - trayH - u * 0.25, cx = w / 2, TS = 0.55;
  const done = tower.length > 0 && tower[tower.length - 1].p.k === 'roof';
  const stackH = tower.reduce((s, b) => s + b.p.h * u, 0);
  const trayX = (i) => w / 2 + (i - (PIECES.length - 1) / 2) * (w / (PIECES.length + 0.5));
  const topple = () => {
    if (fallRef.current) return; fallRef.current = true; setFall(true);
    audio.playNoise(0.5, 0.35, 600, 0.8); sayK('fall', VOICE.dcToy('blocksFall'), 0);
    setTower(t => t.map(b => ({ ...b, fx: rnd(-3.5, 3.5) * u, fr: rnd(-110, 110) })));
    later(() => { setTower([]); setFall(false); fallRef.current = false; }, 1700);
  };
  const add = (p, dropY, x) => {
    if (fallRef.current) return;
    if (done) { pop('🏠', cx, floorY - stackH - u * 0.5, 54); audio.playFreq(700, 'sine', 0.1, 0.2); return; }
    const prev = tower[tower.length - 1], pdx = prev ? prev.dx : 0;
    const dx = clamp(x == null ? pdx + rnd(-0.12, 0.12) : clamp((x - cx) / u, pdx - 0.4, pdx + 0.4), -0.8, 0.8);
    const top = floorY - stackH - p.h * u;
    const nb = { id: ++nid.current, p, dx, dy: dropY - p.h * u / 2 - top };
    const n = tower.length + 1;
    setTower(t => [...t, nb]);
    audio.playFreq(380 + n * 55, 'triangle', 0.12, 0.35); later(() => audio.playFreq(200, 'sine', 0.06, 0.3), 300);
    later(() => pop(['✨', '⭐', '💫'][n % 3], cx + dx * u, top, 34), 300);
    if (p.k === 'roof') later(() => { audio.playFanfare(); sayK('roof', VOICE.dcPlay('roof'), 0); for (let i = 0; i < 6; i++) later(() => pop(['🎉', '🏠', '⭐'][i % 3], cx + rnd(-2.2, 2.2) * u, top + rnd(-1, 1.5) * u, 46), i * 150); }, 400);
    else if (n === 5) sayK('tall', VOICE.dcPlay('tall'), 0);
    if (p.k !== 'roof' && stackH + p.h * u > floorY - u * 1.6) later(topple, 1000);   // 천장에 닿을 만큼 높으면 저절로 와르르
  };
  const startDrag = (e, p, i) => {
    e.stopPropagation(); const q = ptOf(ref.current, e);
    try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    setDrag({ p, i, x: q.x, y: q.y, sx: q.x, sy: q.y, moved: false }); audio.playFreq(600, 'sine', 0.05, 0.15);
  };
  const onMove = (e) => { if (!drag) return; const q = ptOf(ref.current, e); setDrag(d => d && ({ ...d, x: q.x, y: q.y, moved: d.moved || Math.hypot(q.x - d.sx, q.y - d.sy) > 12 })); };
  const onUp = () => { if (!drag) return; const d = drag; setDrag(null); if (!d.moved) add(d.p, d.y, null); else if (d.y < h - trayH + u * 0.3) add(d.p, d.y, d.x); };
  const onTower = (e) => { e.stopPropagation(); if (tower.length >= 2) topple(); else audio.playFreq(500, 'sine', 0.08, 0.2); };
  let acc = 0;
  return (
    <div ref={ref} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff4e6 0%, #ffe8cc 100%)', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        <div style={{ position: 'absolute', left: cx - u * 3, top: floorY - u * 0.05, width: u * 6, height: u * 0.3, borderRadius: u * 0.15, background: '#ced4da' }} />
        {tower.map(b => {
          const top = floorY - acc - b.p.h * u; acc += b.p.h * u;
          const tf = fall ? `translate(${b.fx}px, ${floorY - b.p.h * u - top}px) rotate(${b.fr}deg)` : undefined;
          return <div key={b.id} onPointerDown={onTower} style={{ position: 'absolute', left: cx + b.dx * u - b.p.w * u / 2, top, ...pieceStyle(b.p, u), transform: tf, transition: fall ? 'transform 1s cubic-bezier(.5,0,.7,1)' : undefined, animation: fall ? undefined : 'dcDrop .38s cubic-bezier(.3,1.3,.6,1)', '--dy': `${b.dy}px`, cursor: 'pointer' }} />;
        })}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: trayH, background: '#e9c891', borderTop: `${Math.round(u * 0.15)}px solid #d4a76a` }} />
        {PIECES.map((p, i) => <div key={i} onPointerDown={(e) => startDrag(e, p, i)} style={{ position: 'absolute', left: trayX(i) - p.w * u * TS / 2, top: h - trayH / 2 - p.h * u * TS / 2 + u * 0.05, ...pieceStyle(p, u * TS), cursor: 'grab', opacity: drag && drag.i === i && drag.moved ? 0.35 : 1, outline: 'none' }} />)}
        {drag && drag.moved && <div style={{ position: 'absolute', left: drag.x - drag.p.w * u / 2, top: drag.y - drag.p.h * u / 2, ...pieceStyle(drag.p, u), pointerEvents: 'none', opacity: 0.9, filter: 'drop-shadow(0 8px 6px rgba(0,0,0,0.25))' }} />}
        {tower.length >= 2 && !fall && <button onClick={topple} style={{ ...bigBtn, position: 'absolute', right: 12, top: floorY - 64, background: '#ffe3e3', color: '#c92a2a' }}>💥 와르르</button>}
      </>}
    </div>
  );
}

// ───────────────────────── 🚗 자동차 길 ─────────────────────────
const CAR_KINDS = [
  { c: '#fa5252', len: 1.75, wid: 0.95 },
  { c: '#fcc419', len: 2.4, wid: 1.0, bus: true },
  { c: '#339af0', len: 2.0, wid: 0.95, truck: true },
];
const OV = { cx: 0.5, cy: 0.54, rx: 0.36, ry: 0.29 };
function CarTop({ k }) {
  return (
    <svg viewBox="0 0 100 50" preserveAspectRatio="none" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
      {[[14, -2], [68, -2], [14, 44], [68, 44]].map(([x, y], i) => <rect key={i} x={x} y={y} width="18" height="8" rx="3" fill="#212529" />)}
      {k.truck ? <>
        <rect x="2" y="4" width="62" height="42" rx="5" fill="#f1f3f5" stroke="#adb5bd" strokeWidth="2" />
        <rect x="66" y="5" width="32" height="40" rx="9" fill={k.c} />
        <rect x="84" y="10" width="9" height="30" rx="3" fill="#a5d8ff" />
      </> : <>
        <rect x="2" y="4" width="96" height="42" rx={k.bus ? 8 : 14} fill={k.c} />
        {k.bus ? [10, 28, 46, 64].map(x => <rect key={x} x={x} y="9" width="13" height="32" rx="3" fill="#a5d8ff" />) : <>
          <rect x="60" y="9" width="13" height="32" rx="4" fill="#a5d8ff" />
          <rect x="30" y="10" width="28" height="30" rx="6" fill="rgba(255,255,255,0.3)" />
          <rect x="14" y="11" width="11" height="28" rx="4" fill="#a5d8ff" />
        </>}
        {k.bus && <rect x="82" y="9" width="11" height="32" rx="3" fill="#a5d8ff" />}
      </>}
      <rect x="95" y="8" width="4" height="8" rx="2" fill="#fff3bf" /><rect x="95" y="34" width="4" height="8" rx="2" fill="#fff3bf" />
    </svg>
  );
}
function Cars({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null); const { w, h } = useBox(ref);
  const [cars, setCars] = useState(() => CAR_KINDS.map((k, i) => { const a = i * 2.1 + 0.5; return { fx: OV.cx + OV.rx * Math.cos(a), fy: OV.cy + OV.ry * Math.sin(a), r: Math.atan2(OV.ry * Math.cos(a), -OV.rx * Math.sin(a)) }; }));
  const [laps, setLaps] = useState(0);
  const dragRef = useRef(null);
  const u = Math.max(20, Math.min(w / 9, h / 8));
  const onDown = (e, i) => {
    e.stopPropagation(); const q = ptOf(ref.current, e);
    try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    const c = cars[i];
    dragRef.current = { i, sx: q.x, sy: q.y, lx: q.x, ly: q.y, ox: c.fx * w - q.x, oy: c.fy * h - q.y, r: c.r, moved: false, acc: 0, prevA: null, snd: 0, lt: performance.now() };
  };
  const onMove = (e) => {
    const d = dragRef.current; if (!d) return;
    const q = ptOf(ref.current, e), now = performance.now();
    if (!d.moved && Math.hypot(q.x - d.sx, q.y - d.sy) > 10) d.moved = true;
    if (!d.moved) return;
    const dx = q.x - d.lx, dy = q.y - d.ly, step = Math.hypot(dx, dy);
    if (step > 1.5) d.r += wrapA(Math.atan2(dy, dx) - d.r) * 0.35;
    const sp = step / Math.max(1, now - d.lt) * 1000 / u; d.lx = q.x; d.ly = q.y; d.lt = now;
    if (now - d.snd > 100 && step > 0.5) { d.snd = now; audio.playFreq(75 + Math.min(14, sp) * 14, 'sawtooth', 0.09, 0.045); }
    const x = clamp(q.x + d.ox, u * 0.6, w - u * 0.6), y = clamp(q.y + d.oy, u * 1.6, h - u * 0.6);
    // 길(타원) 위를 돌았는지: 가운데를 도는 각도를 모은다
    const ex = (x - OV.cx * w) / (OV.rx * w), ey = (y - OV.cy * h) / (OV.ry * h), rr = Math.hypot(ex, ey), a = Math.atan2(ey, ex);
    if (rr > 0.65 && rr < 1.35) { if (d.prevA != null) d.acc += wrapA(a - d.prevA); d.prevA = a; } else d.prevA = null;
    if (Math.abs(d.acc) >= Math.PI * 2) {
      d.acc = 0; setLaps(n => n + 1); audio.playFanfare(); sayK('lap', VOICE.dcPlay('lap'), 2000);
      for (let i = 0; i < 4; i++) pop(['🏁', '⭐', '🎉', '👏'][i], x + rnd(-1.5, 1.5) * u, y - rnd(0.5, 1.5) * u, 44);
    }
    const r = d.r, i = d.i;
    setCars(cs => cs.map((c, j) => j === i ? { fx: x / w, fy: y / h, r } : c));
  };
  const onUp = () => {
    const d = dragRef.current; dragRef.current = null; if (!d || d.moved) return;
    audio.playFreq(440, 'square', 0.12, 0.12); later(() => audio.playFreq(440, 'square', 0.16, 0.12), 180);
    const c = cars[d.i]; pop('📣', c.fx * w, c.fy * h - u, 44); sayK('honk', VOICE.dcPlay('honk'), 6000);
  };
  const deco = [['🏠', 0.42, 0.5], ['🌳', 0.55, 0.45], ['🌳', 0.6, 0.6], ['⛲', 0.48, 0.63], ['🌷', 0.08, 0.2], ['🌼', 0.93, 0.9], ['🚦', 0.92, 0.25], ['⛽', 0.07, 0.88], ['🌲', 0.2, 0.12], ['🏪', 0.8, 0.12]];
  return (
    <div ref={ref} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { dragRef.current = null; }} style={{ position: 'absolute', inset: 0, background: '#8ce99a', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        <svg width={w} height={h} style={{ position: 'absolute', inset: 0 }}>
          <ellipse cx={OV.cx * w} cy={OV.cy * h} rx={OV.rx * w} ry={OV.ry * h} fill="none" stroke="#f8f9fa" strokeWidth={u * 1.55} />
          <ellipse cx={OV.cx * w} cy={OV.cy * h} rx={OV.rx * w} ry={OV.ry * h} fill="none" stroke="#495057" strokeWidth={u * 1.35} />
          <ellipse cx={OV.cx * w} cy={OV.cy * h} rx={OV.rx * w} ry={OV.ry * h} fill="none" stroke="#ffd43b" strokeWidth={u * 0.08} strokeDasharray={`${u * 0.45} ${u * 0.35}`} />
        </svg>
        {deco.map(([e, x, y], i) => <div key={i} style={{ position: 'absolute', left: x * w, top: y * h, transform: 'translate(-50%, -50%)', fontSize: u * 0.95, pointerEvents: 'none' }}>{e}</div>)}
        {cars.map((c, i) => { const k = CAR_KINDS[i]; return (
          <div key={i} onPointerDown={(e) => onDown(e, i)} style={{ position: 'absolute', left: c.fx * w - k.len * u / 2, top: c.fy * h - k.wid * u / 2, width: k.len * u, height: k.wid * u, transform: `rotate(${c.r}rad)`, cursor: 'grab', filter: 'drop-shadow(0 4px 3px rgba(0,0,0,0.3))', padding: 0 }}>
            <CarTop k={k} />
          </div>
        ); })}
        {laps > 0 && <div style={{ position: 'absolute', left: 12, top: 70, background: 'rgba(255,255,255,0.92)', borderRadius: 16, padding: '6px 14px', fontFamily: JUA, fontSize: '1.2rem', color: '#2b8a3e' }}>🏁 {laps}바퀴</div>}
      </>}
    </div>
  );
}

// ───────────────────────── 🍲 소꿉 부엌 ─────────────────────────
const FOODS = [{ e: '🥕', c: '#ff922b' }, { e: '🥦', c: '#69db7c' }, { e: '🍅', c: '#ff6b6b' }, { e: '🌽', c: '#ffd43b' }, { e: '🍄', c: '#d8b48c' }, { e: '🥚', c: '#ffe8a3' }];
const STIR_NEED = 26;
function Kitchen({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null); const { w, h } = useBox(ref);
  const [inPot, setInPot] = useState([]);
  const [fly, setFly] = useState([]);
  const [drag, setDrag] = useState(null);
  const [stir, setStir] = useState(0);
  const [spoon, setSpoon] = useState(null);
  const [done, setDone] = useState(false);
  const nid = useRef(0), potN = useRef(0), stirRef = useRef({ last: null, snd: 0, a: 0, v: 0 });
  const [swirl, setSwirl] = useState(0);
  const u = Math.max(20, Math.min(w / 9, h / 8));
  const potX = w / 2, potW = Math.min(w * 0.55, u * 5.2, h * 0.62), potY = h * 0.62, potH = potW * 0.58, rimY = potY - potH / 2;
  const shelfY = Math.max(u * 2.4, h * 0.2), foodX = (i) => w / 2 + (i - 2.5) * Math.min(w / 6.6, u * 1.7);
  const liquid = inPot.length ? inPot[inPot.length - 1].c : '#d0ebff';
  const drop = (f) => {
    if (done) return;
    setInPot(p => p.length >= 6 ? [...p.slice(1), { id: ++nid.current, ...f, ox: rnd(-0.32, 0.32) }] : [...p, { id: ++nid.current, ...f, ox: rnd(-0.32, 0.32) }]);
    audio.playBubble(); pop('💦', potX + rnd(-0.6, 0.6) * u, rimY - u * 0.3, 40);
    potN.current += 1;
    if (potN.current === 1) sayK('cookIn', VOICE.dcPlay('cookIn'), 0);
    else if (potN.current === 2) later(() => sayK('stir', VOICE.dcPlay('stir'), 0), 400);
  };
  const tapFood = (f, i) => {
    if (done) return;
    const id = ++nid.current, x0 = foodX(i), y0 = shelfY;
    setFly(fs => [...fs, { id, e: f.e, x0, y0, fx: potX + rnd(-0.5, 0.5) * u - x0, fy: rimY - y0 }]);
    audio.playFreq(700, 'sine', 0.08, 0.2);
    later(() => { setFly(fs => fs.filter(q => q.id !== id)); drop(f); }, 560);
  };
  const inPotArea = (q) => Math.hypot((q.x - potX) / (potW * 0.7), (q.y - rimY) / (potH * 0.75)) < 1;
  const onDownStage = (e) => {
    const q = ptOf(ref.current, e);
    if (done || !inPotArea(q)) return;
    if (inPot.length < 2) { sayK('need', VOICE.dcPlay('cookNeed'), 5000); pop('🥕', potX, rimY - u * 0.6, 44); return; }
    try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    stirRef.current.last = q; setSpoon(q);
  };
  const onMove = (e) => {
    const q = ptOf(ref.current, e);
    if (drag) { setDrag(d => d && ({ ...d, x: q.x, y: q.y, moved: d.moved || Math.hypot(q.x - d.sx, q.y - d.sy) > 12 })); return; }
    const s = stirRef.current; if (!s.last || done) return;
    const step = Math.hypot(q.x - s.last.x, q.y - s.last.y); s.last = q; setSpoon(q);
    if (!inPotArea(q)) return;
    s.a += step / (potW * 0.3); setSwirl(s.a);
    const now = performance.now(); if (now - s.snd > 260) { s.snd = now; audio.playFreq(300 + Math.random() * 300, 'sine', 0.06, 0.12); }
    const v = s.v; s.v += step / u; setStir(s.v);
    if (s.v >= STIR_NEED && v < STIR_NEED) {
      setDone(true); setSpoon(null); s.last = null; audio.playFanfare(); sayK('soup', VOICE.dcPlay('soup'), 0);
      for (let i = 0; i < 6; i++) later(() => pop(['😋', '🎉', '⭐'][i % 3], potX + rnd(-2, 2) * u, potY + rnd(-1.5, 0.5) * u, 46), i * 150);
    }
  };
  const onUp = () => {
    if (drag) { const d = drag; setDrag(null); if (!d.moved) tapFood(d.f, d.i); else if (inPotArea(d)) drop(d.f); return; }
    stirRef.current.last = null; setSpoon(null);
  };
  const startDrag = (e, f, i) => { e.stopPropagation(); if (done) return; const q = ptOf(ref.current, e); try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ } setDrag({ f, i, x: q.x, y: q.y, sx: q.x, sy: q.y, moved: false }); };
  const again = () => { setInPot([]); setStir(0); setDone(false); setSwirl(0); stirRef.current = { last: null, snd: 0, a: 0, v: 0 }; potN.current = 0; audio.playPopSound(); };
  const cooking = inPot.length > 0 && !done;
  return (
    <div ref={ref} onPointerDown={onDownStage} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { setDrag(null); stirRef.current.last = null; setSpoon(null); }} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #fff0f6 0%, #ffdeeb 55%, #f8f9fa 55%, #e9ecef 100%)', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        {/* 선반 + 재료 */}
        <div style={{ position: 'absolute', left: w * 0.06, right: w * 0.06, top: shelfY + u * 0.55, height: u * 0.25, background: '#e8b878', borderRadius: u * 0.1 }} />
        {FOODS.map((f, i) => <div key={i} onPointerDown={(e) => startDrag(e, f, i)} style={{ position: 'absolute', left: foodX(i), top: shelfY, transform: 'translate(-50%, -50%)', fontSize: u * 1.15, cursor: 'grab', opacity: drag && drag.i === i && drag.moved ? 0.35 : 1, userSelect: 'none', lineHeight: 1 }}>{f.e}</div>)}
        {/* 가스레인지 */}
        <div style={{ position: 'absolute', left: potX - potW * 0.75, top: potY + potH * 0.42, width: potW * 1.5, height: u * 0.9, background: '#495057', borderRadius: u * 0.2 }} />
        {cooking && [-0.25, 0, 0.25].map(k => <div key={k} style={{ position: 'absolute', left: potX + k * potW, top: potY + potH * 0.38, transform: 'translate(-50%, -50%)', fontSize: u * 0.55, pointerEvents: 'none' }}>🔥</div>)}
        {/* 냄비: 손잡이 · 안쪽 국물 · 재료 · 앞면 */}
        {[-1, 1].map(k => <div key={k} style={{ position: 'absolute', left: potX + k * potW * 0.56 - u * 0.35, top: rimY + potH * 0.12, width: u * 0.7, height: u * 0.32, borderRadius: u * 0.16, background: '#1c7ed6' }} />)}
        <div style={{ position: 'absolute', left: potX - potW / 2, top: rimY - potH * 0.14, width: potW, height: potH * 0.28, borderRadius: '50%', background: '#1971c2' }} />
        <div style={{ position: 'absolute', left: potX - potW * 0.45, top: rimY - potH * 0.1, width: potW * 0.9, height: potH * 0.22, borderRadius: '50%', background: done ? '#ffa94d' : liquid, transition: 'background .5s' }} />
        {!done && inPot.map((f, i) => { const a = swirl + i * 1.9; return <div key={f.id} style={{ position: 'absolute', left: potX + Math.cos(a) * potW * (0.15 + Math.abs(f.ox) * 0.6), top: rimY + Math.sin(a) * potH * 0.06, transform: 'translate(-50%, -50%)', fontSize: u * 0.6, animation: 'dcBob 1.4s ease-in-out infinite', animationDelay: `${i * 0.2}s`, pointerEvents: 'none' }}>{f.e}</div>; })}
        <div style={{ position: 'absolute', left: potX - potW / 2, top: rimY, width: potW, height: potH, borderRadius: `0 0 ${potW * 0.22}px ${potW * 0.22}px`, background: 'linear-gradient(90deg, #339af0, #74c0fc 40%, #339af0)', pointerEvents: 'none' }} />
        {(cooking || done) && [0, 1, 2].map(i => <div key={i} style={{ position: 'absolute', left: potX + (i - 1) * potW * 0.22, top: rimY - potH * 0.2, fontSize: u * 0.5, opacity: 0.8, animation: `dcSteam 1.8s ease-out ${i * 0.6}s infinite`, pointerEvents: 'none' }}>☁️</div>)}
        {/* 저은 만큼 */}
        {inPot.length >= 2 && !done && <div style={{ position: 'absolute', left: potX - potW * 0.4, top: potY + potH * 0.42 + u * 1.1, width: potW * 0.8, height: u * 0.32, borderRadius: u * 0.16, background: '#fff', boxShadow: 'inset 0 0 0 2px #ffc9c9', overflow: 'hidden', pointerEvents: 'none' }}>
          <div style={{ width: `${clamp(stir / STIR_NEED, 0, 1) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #ffa8a8, #ff6b6b)' }} />
        </div>}
        {inPot.length >= 2 && !done && !spoon && <div style={{ position: 'absolute', left: potX + potW * 0.3, top: rimY - u * 1.1, animation: 'dcHop 1.2s ease-in-out infinite', pointerEvents: 'none' }}><div style={{ fontSize: u * 1.0, transform: 'rotate(-30deg)' }}>🥄</div></div>}
        {spoon && <div style={{ position: 'absolute', left: spoon.x, top: spoon.y, transform: `translate(-30%, -80%) rotate(${Math.sin(swirl * 2) * 25 - 20}deg)`, fontSize: u * 1.3, pointerEvents: 'none' }}>🥄</div>}
        {fly.map(f => <div key={f.id} style={{ position: 'absolute', left: f.x0, top: f.y0, fontSize: u * 1.1, '--fx': `${f.fx}px`, '--fy': `${f.fy}px`, animation: 'dcFly .56s ease-in forwards', pointerEvents: 'none' }}>{f.e}</div>)}
        {drag && drag.moved && <div style={{ position: 'absolute', left: drag.x, top: drag.y, transform: 'translate(-50%, -50%) scale(1.15)', fontSize: u * 1.15, pointerEvents: 'none' }}>{drag.f.e}</div>}
        {done && <>
          <div onPointerDown={(e) => { e.stopPropagation(); audio.playYum(); pop('😋', potX, potY - potH, 50); }} style={{ position: 'absolute', left: potX - potW * 0.3, top: potY - potW * 0.45, width: potW * 0.6, textAlign: 'center', fontSize: potW * 0.45, lineHeight: 1.2, cursor: 'pointer', animation: 'dcHop 1.4s ease-in-out infinite' }}>🍲</div>
          <button onPointerDown={(e) => e.stopPropagation()} onClick={again} style={{ ...bigBtn, position: 'absolute', left: 0, right: 0, margin: '0 auto', width: 'fit-content', bottom: 16, background: '#d3f9d8', color: '#2b8a3e' }}>🔄 또 만들기</button>
        </>}
      </>}
    </div>
  );
}

// ───────────────────────── 🎹 실로폰 ─────────────────────────
const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
const NAMES = ['도', '레', '미', '파', '솔', '라', '시', '도'];
const BAR_C = ['#ff6b6b', '#ff922b', '#fcc419', '#51cf66', '#22b8cf', '#339af0', '#845ef7', '#f06595'];
const STAR = [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0];
function Xylo({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null); const { w, h } = useBox(ref);
  const [hits, setHits] = useState(() => NOTES.map(() => 0));
  const [song, setSong] = useState(null);
  const downRef = useRef(null);
  const fl = w * 0.06, bw = (w * 0.88) / 8, midY = h * 0.56;
  const barH = (i) => Math.min(h * 0.6, w * 0.62) * (1 - i * 0.05);
  const barAt = (q) => { const i = Math.floor((q.x - fl) / bw); if (i < 0 || i > 7) return -1; return Math.abs(q.y - midY) < barH(i) / 2 + 30 ? i : -1; };
  const strike = (i) => {
    audio.playFreq(NOTES[i], 'triangle', 0.8, 0.35); audio.playFreq(NOTES[i] * 2, 'sine', 0.3, 0.07);
    setHits(hs => hs.map((n, j) => j === i ? n + 1 : n));
    pop(['🎵', '🎶'][i % 2], fl + (i + 0.5) * bw, midY - barH(i) / 2 - 10, 34);
    if (song != null && i === STAR[song]) {
      const nx = song + 1;
      if (nx >= STAR.length) { setSong(null); later(() => { audio.playFanfare(); sayK('song', VOICE.dcPlay('song'), 0); }, 500); for (let k = 0; k < 6; k++) later(() => pop(['⭐', '🎉', '👏'][k % 3], rnd(0.2, 0.8) * w, rnd(0.25, 0.6) * h, 46), 400 + k * 140); }
      else setSong(nx);
    }
  };
  const onDown = (e) => { const q = ptOf(ref.current, e); const i = barAt(q); try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ } downRef.current = i; if (i >= 0) strike(i); };
  const onMove = (e) => { if (downRef.current == null) return; const i = barAt(ptOf(ref.current, e)); if (i >= 0 && i !== downRef.current) strike(i); downRef.current = i; };
  const onUp = () => { downRef.current = null; };
  const toggleSong = () => { if (song != null) { setSong(null); return; } setSong(0); sayK('songGo', VOICE.dcPlay('songGo'), 0); };
  const target = song != null ? STAR[song] : -1;
  return (
    <div ref={ref} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #e7f5ff, #d0ebff)', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        {[-1, 1].map(k => <div key={k} style={{ position: 'absolute', left: fl - 6, width: bw * 8 + 12, top: midY + k * barH(4) * 0.3 - 8, height: 16, borderRadius: 8, background: '#c99a6b' }} />)}
        {NOTES.map((f, i) => {
          const H = barH(i);
          return (
            <div key={`${i}-${hits[i]}`} style={{ position: 'absolute', left: fl + i * bw + bw * 0.08, width: bw * 0.84, top: midY - H / 2, height: H, borderRadius: bw * 0.18, background: `linear-gradient(90deg, ${BAR_C[i]}, ${BAR_C[i]}dd 60%, ${BAR_C[i]})`, boxShadow: 'inset 0 -6px 0 rgba(0,0,0,0.15), 0 6px 10px -6px rgba(0,0,0,0.4)', animation: hits[i] ? 'dcBar .3s ease-out' : undefined, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', pointerEvents: 'none' }}>
              <div style={{ width: bw * 0.18, height: bw * 0.18, borderRadius: '50%', background: '#dee2e6' }} />
              <div style={{ fontFamily: JUA, fontSize: Math.min(bw * 0.42, 34), color: '#fff', textShadow: '0 2px 2px rgba(0,0,0,0.25)' }}>{NAMES[i]}</div>
              <div style={{ width: bw * 0.18, height: bw * 0.18, borderRadius: '50%', background: '#dee2e6' }} />
            </div>
          );
        })}
        {target >= 0 && <>
          <div style={{ position: 'absolute', left: fl + target * bw + bw * 0.08, width: bw * 0.84, top: midY - barH(target) / 2, height: barH(target), borderRadius: bw * 0.18, animation: 'dcGlow .8s ease-in-out infinite', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', left: fl + (target + 0.5) * bw, top: midY - barH(target) / 2 - Math.min(bw, 60) - 6, fontSize: Math.min(bw * 0.9, 56), animation: 'dcPoint .7s ease-in-out infinite', pointerEvents: 'none' }}>👇</div>
          <div style={{ position: 'absolute', left: 12, bottom: 16, background: 'rgba(255,255,255,0.92)', borderRadius: 16, padding: '6px 14px', fontFamily: JUA, fontSize: '1.15rem', color: '#1971c2', pointerEvents: 'none' }}>⭐ {song} / {STAR.length}</div>
        </>}
        <button onPointerDown={(e) => e.stopPropagation()} onClick={toggleSong} style={{ ...bigBtn, position: 'absolute', right: 12, bottom: 12, background: song != null ? '#ffe3e3' : '#fff3bf', color: song != null ? '#c92a2a' : '#e67700' }}>{song != null ? '그만 따라 치기' : '⭐ 작은 별 따라 치기'}</button>
      </>}
    </div>
  );
}

// ───────────────────────── 🧸 곰 인형 ─────────────────────────
const BEAR_ITEMS = [{ e: '🍪', food: true }, { e: '🍼', food: true }, { e: '🍓', food: true }, { e: '👑', wear: 'crown' }, { e: '🎀', wear: 'ribbon' }, { e: '🧣', wear: 'scarf' }];
function Bear({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null); const { w, h } = useBox(ref);
  const [mood, setMood] = useState({ k: null, n: 0 });
  const [wear, setWear] = useState({});
  const [fly, setFly] = useState([]);
  const press = useRef(null), nid = useRef(0), moodT = useRef(0);
  const S = Math.min(w * 0.6, h * 0.6), bx = w / 2, by = h * 0.43;
  const trayY = h - Math.max(54, h * 0.11);
  const itemX = (i) => w / 2 + (i - 2.5) * Math.min(w / 6.5, 90);
  const show = (k, ms = 1400) => { setMood(m => ({ k, n: m.n + 1 })); clearTimeout(moodT.current); moodT.current = later(() => setMood(m => ({ ...m, k: null })), ms); };
  const giggle = () => [0, 1, 2, 3, 4].forEach(i => later(() => audio.playFreq(900 + (i % 2) * 250 + Math.random() * 80, 'sine', 0.07, 0.18), i * 90));
  const head = { x: bx, y: by - S * 0.2 }, mouth = { x: bx, y: head.y + S * 0.11 };
  const tap = (part) => {
    if (part === 'head' || part === 'ear') { show('happy'); audio.playYum(); for (let i = 0; i < 2; i++) later(() => pop('💗', head.x + rnd(-0.15, 0.15) * S, head.y - S * 0.25, 40), i * 150); sayK('pat', VOICE.dcPlay('bearPat'), 4000); }
    else if (part === 'arm') { show('five', 1200); audio.playSnap(); pop('🙌', bx + S * 0.38, by - S * 0.05, 48); sayK('five', VOICE.dcPlay('bearFive'), 3000); }
    else if (part === 'nose') { show('happy', 800); audio.playFreq(1200, 'sine', 0.08, 0.3); later(() => audio.playFreq(800, 'sine', 0.1, 0.3), 90); pop('✨', head.x, head.y, 36); }
    else { show('tickle', 1500); giggle(); pop('😆', bx + rnd(-0.2, 0.2) * S, by + S * 0.05, 42); sayK('tickle', VOICE.dcPlay('bearTickle'), 4000); }
  };
  const onDown = (e) => {
    e.stopPropagation(); const part = e.target.dataset ? e.target.dataset.part || 'body' : 'body';
    const id = later(() => { press.current = null; show('hug', 1800); audio.playYum(); for (let i = 0; i < 5; i++) later(() => pop('💗', bx + rnd(-0.35, 0.35) * S, by - rnd(0, 0.4) * S, 44), i * 130); sayK('hug', VOICE.dcPlay('bearHug'), 3000); }, 600);
    press.current = { id, part };
  };
  const onUp = () => { const p = press.current; press.current = null; if (!p) return; clearTimeout(p.id); tap(p.part); };
  const giveItem = (it, i) => {
    if (it.wear) {
      const on = !wear[it.wear]; setWear(wr => ({ ...wr, [it.wear]: on })); audio.playSnap();
      if (on) { pop('✨', head.x, head.y - S * 0.3, 44); sayK('dress', VOICE.dcPlay('bearDress'), 5000); show('happy'); }
      return;
    }
    const id = ++nid.current, x0 = itemX(i), y0 = trayY;
    setFly(fs => [...fs, { id, e: it.e, x0, y0, fx: mouth.x - x0, fy: mouth.y - y0 }]);
    later(() => { setFly(fs => fs.filter(q => q.id !== id)); show('eat', 1600); audio.playYum(); later(() => audio.playYum(), 400); pop('😋', head.x + S * 0.25, head.y, 44); sayK('eat', VOICE.dcPlay('bearEat'), 4000); }, 560);
  };
  const fur = '#c08457', lt = '#f1d3b3', k = mood.k;
  const P = (part, x, y, ww, hh, bg, extra = {}, key) => <div key={key} data-part={part} style={{ position: 'absolute', left: x - ww / 2, top: y - hh / 2, width: ww, height: hh, borderRadius: '50%', background: bg, ...extra }} />;
  const anim = k === 'tickle' ? 'dcWiggle .5s ease-in-out 3' : k === 'hug' ? 'dcSquish .6s ease-in-out 3' : k === 'happy' || k === 'five' ? 'dcHop .5s ease-out 2' : undefined;
  const bodyY = by + S * 0.2;
  return (
    <div ref={ref} style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 45%, #fff0f6, #ffdeeb 70%)', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        <div style={{ position: 'absolute', left: bx - S * 0.55, top: by + S * 0.4, width: S * 1.1, height: S * 0.2, borderRadius: '50%', background: '#ffc9de' }} />
        <div key={mood.n} onPointerDown={onDown} onPointerUp={onUp} onPointerLeave={() => { if (press.current) { clearTimeout(press.current.id); press.current = null; } }} style={{ position: 'absolute', inset: 0, animation: anim, transformOrigin: `${bx}px ${by + S * 0.45}px`, cursor: 'pointer' }}>
          {/* 귀 */}
          {[-1, 1].map(s => <React.Fragment key={s}>{P('ear', head.x + s * S * 0.19, head.y - S * 0.2, S * 0.17, S * 0.17, fur)}{P('ear', head.x + s * S * 0.19, head.y - S * 0.2, S * 0.09, S * 0.09, lt, { pointerEvents: 'none' })}</React.Fragment>)}
          {/* 발 · 몸 · 배 · 팔 */}
          {[-1, 1].map(s => <React.Fragment key={s}>{P('feet', bx + s * S * 0.17, bodyY + S * 0.24, S * 0.2, S * 0.17, fur)}{P('feet', bx + s * S * 0.17, bodyY + S * 0.25, S * 0.11, S * 0.09, lt, { pointerEvents: 'none' })}</React.Fragment>)}
          {P('belly', bx, bodyY, S * 0.62, S * 0.52, fur)}
          {P('belly', bx, bodyY + S * 0.03, S * 0.38, S * 0.32, lt)}
          {[-1, 1].map(s => <div key={s} data-part="arm" style={{ position: 'absolute', left: bx + s * S * 0.3 - S * 0.08, top: bodyY - S * 0.18, width: S * 0.16, height: S * 0.28, borderRadius: S * 0.08, background: fur, transformOrigin: '50% 15%', transform: `rotate(${s > 0 && k === 'five' ? -150 : k === 'hug' ? s * 60 : s * -25}deg)`, transition: 'transform .2s' }} />)}
          {wear.scarf && <div style={{ position: 'absolute', left: bx - S * 0.25, top: by + S * 0.0, width: S * 0.5, height: S * 0.1, borderRadius: S * 0.05, background: 'repeating-linear-gradient(90deg, #fa5252 0 12px, #fff 12px 20px)', pointerEvents: 'none' }} />}
          {/* 머리 */}
          {P('head', head.x, head.y, S * 0.5, S * 0.46, fur)}
          {P('head', head.x, head.y + S * 0.08, S * 0.22, S * 0.16, lt)}
          {P('nose', head.x, head.y + S * 0.04, S * 0.08, S * 0.055, '#3b2a20')}
          {[-1, 1].map(s => k === 'happy' || k === 'hug' || k === 'tickle' || k === 'five'
            ? <div key={s} style={{ position: 'absolute', left: head.x + s * S * 0.1 - S * 0.04, top: head.y - S * 0.07, width: S * 0.08, height: S * 0.05, borderTop: `${Math.max(3, S * 0.018)}px solid #212529`, borderRadius: '50% 50% 0 0', pointerEvents: 'none' }} />
            : <React.Fragment key={s}>{P('head', head.x + s * S * 0.1, head.y - S * 0.04, S * 0.05, S * 0.055, '#212529', { pointerEvents: 'none' })}</React.Fragment>)}
          {[-1, 1].map(s => P('head', head.x + s * S * 0.16, head.y + S * 0.06, S * 0.07, S * 0.045, 'rgba(250,82,82,0.35)', { pointerEvents: 'none' }, s))}
          {k === 'eat' ? P('head', mouth.x, mouth.y + S * 0.01, S * 0.07, S * 0.06, '#c92a2a', { pointerEvents: 'none', animation: 'dcSquish .3s ease-in-out 5' })
            : <div style={{ position: 'absolute', left: mouth.x - S * 0.04, top: mouth.y - S * 0.015, width: S * 0.08, height: S * 0.04, borderBottom: `${Math.max(2, S * 0.012)}px solid #3b2a20`, borderRadius: '0 0 50% 50%', pointerEvents: 'none' }} />}
          {wear.crown && <div style={{ position: 'absolute', left: head.x, top: head.y - S * 0.3, transform: 'translate(-50%, -50%)', fontSize: S * 0.2, pointerEvents: 'none' }}>👑</div>}
          {wear.ribbon && <div style={{ position: 'absolute', left: head.x + S * 0.2, top: head.y - S * 0.2, transform: 'translate(-50%, -50%) rotate(20deg)', fontSize: S * 0.14, pointerEvents: 'none' }}>🎀</div>}
        </div>
        {/* 간식 · 꾸미기 */}
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h - trayY + Math.max(30, h * 0.06), background: 'rgba(255,255,255,0.75)', borderTop: '4px solid #fcc2d7' }} />
        {BEAR_ITEMS.map((it, i) => <button key={i} onClick={() => giveItem(it, i)} style={{ position: 'absolute', left: itemX(i), top: trayY, transform: 'translate(-50%, -50%)', width: 66, height: 66, borderRadius: 20, border: 'none', background: it.wear && wear[it.wear] ? '#ffdeeb' : '#fff', boxShadow: it.wear && wear[it.wear] ? 'inset 0 0 0 3px #f06595' : '0 4px 10px -6px rgba(0,0,0,0.4)', fontSize: 38, cursor: 'pointer', touchAction: 'manipulation', padding: 0 }}>{it.e}</button>)}
        {fly.map(f => <div key={f.id} style={{ position: 'absolute', left: f.x0, top: f.y0, fontSize: 40, '--fx': `${f.fx}px`, '--fy': `${f.fy}px`, animation: 'dcFly .56s ease-in forwards', pointerEvents: 'none' }}>{f.e}</div>)}
      </>}
    </div>
  );
}

// ───────────────────────── ⚽ 공 차기 ─────────────────────────
function Ball({ audio, sayK, VOICE, pop, later }) {
  const ref = useRef(null), ballRef = useRef(null), keepRef = useRef(null); const { w, h } = useBox(ref);
  const [goals, setGoals] = useState(0);
  const [net, setNet] = useState(0);
  const st = useRef({ phase: 'ready', t0: 0, x0: 0, y0: 0, x1: 0, y1: 0, kx: 0, kv: 1, last: 0, start: null });
  const u = Math.max(20, Math.min(w / 9, h / 8));
  const goalY = Math.max(u * 2.4, h * 0.2), goalW = Math.min(w * 0.6, u * 7.5), gL = w / 2 - goalW / 2, gR = w / 2 + goalW / 2, goalH = u * 1.9;
  const home = { x: w / 2, y: h * 0.8 }, kw = u * 1.5, bs = u * 1.4;
  useEffect(() => {
    if (!w) return undefined;
    let raf = 0;
    const s = st.current;
    // 골키퍼 곰돌이는 골대 왼쪽 끝 ↔ 오른쪽 끝을 같은 빠르기로 계속 왔다 갔다 (공을 잡은 동안만 멈춤)
    const kMin = gL + kw * 0.5, kMax = gR - kw * 0.5, kSpd = goalW / 2.1;
    if (!s.kx || s.kx < kMin || s.kx > kMax) s.kx = w / 2;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, s.last ? (now - s.last) / 1000 : 0); s.last = now;
      if (s.phase !== 'caught') {
        s.kx += s.kv * kSpd * dt;
        if (s.kx > kMax) { s.kx = kMax; s.kv = -1; } else if (s.kx < kMin) { s.kx = kMin; s.kv = 1; }
      }
      if (keepRef.current) keepRef.current.style.transform = `translate(${s.kx - kw / 2}px, ${goalY - kw * 0.75}px)`;
      let x = home.x, y = home.y, sc = 1, rot = 0;
      if (s.phase === 'fly') {
        const k = clamp((now - s.t0) / 700, 0, 1);
        x = s.x0 + (s.x1 - s.x0) * k; y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * u * 0.9; sc = 1 - 0.45 * k; rot = k * 720;
        if (k >= 1) resolve(s.x1, s.y1);
      } else if (s.phase === 'net') { x = s.x1; y = goalY - goalH * 0.35; sc = 0.55; }
      else if (s.phase === 'caught') { x = s.kx; y = goalY - kw * 0.2; sc = 0.5; }
      else if (s.phase === 'out') { const k = clamp((now - s.t0) / 600, 0, 1); x = s.x1 + (s.x1 > w / 2 ? 1 : -1) * k * u * 2; y = s.y1 - k * u * 0.6; sc = 0.55 - k * 0.15; rot = 720 + k * 300; }
      if (ballRef.current) ballRef.current.style.transform = `translate(${x - bs / 2}px, ${y - bs / 2}px) scale(${sc}) rotate(${rot}deg)`;
    };
    const reset = (ms) => later(() => { s.phase = 'ready'; }, ms);
    const resolve = (bx, by) => {
      if (bx > gL + u * 0.35 && bx < gR - u * 0.35) {
        if (Math.abs(bx - s.kx) < kw * 0.55) {   // 공이 닿는 순간 곰돌이가 그 자리에 있으면 막고, 비켜 있으면 골인
          s.phase = 'caught'; audio.playFreq(260, 'sine', 0.15, 0.4); sayK('save', VOICE.dcPlay('save'), 4000); pop('🧤', s.kx, goalY - kw, 44); reset(1400);
        } else {
          s.phase = 'net'; setNet(n => n + 1); setGoals(n => n + 1); audio.playNoise(0.25, 0.3, 1800, 0.6); audio.playFanfare(); sayK('goal', VOICE.dcPlay('goal'), 1500);
          for (let i = 0; i < 5; i++) later(() => pop(['🎉', '⚽', '⭐', '👏'][i % 4], bx + rnd(-1.5, 1.5) * u, by - rnd(0.5, 2) * u, 46), i * 130);
          reset(1500);
        }
      } else { s.phase = 'out'; s.t0 = performance.now(); audio.playFreq(220, 'triangle', 0.2, 0.3); sayK('miss', VOICE.dcPlay('miss'), 5000); reset(1100); }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [w, h]);   // eslint-disable-line react-hooks/exhaustive-deps
  const onDown = (e) => { const s = st.current; if (s.phase !== 'ready') return; const q = ptOf(ref.current, e); try { ref.current.setPointerCapture(e.pointerId); } catch { /* 무시 */ } s.start = q; };
  const onUp = (e) => {
    const s = st.current; if (s.phase !== 'ready' || !s.start) return;
    const q = ptOf(ref.current, e), dx = q.x - s.start.x, dy = q.y - s.start.y; s.start = null;
    let tx;
    if (Math.hypot(dx, dy) < 18 || dy > -10) tx = w / 2 + rnd(-0.3, 0.3) * goalW;   // 콕 누르면 골대 쪽으로
    else tx = home.x + dx * ((goalY - home.y) / dy);
    tx = clamp(tx * 0.75 + (w / 2) * 0.25, -w * 0.1, w * 1.1);   // 아기 손이라 가운데 쪽으로 조금 도와준다
    Object.assign(s, { phase: 'fly', t0: performance.now(), x0: home.x, y0: home.y, x1: tx, y1: goalY - goalH * 0.2 });
    audio.playNoise(0.08, 0.5, 900, 0.8); audio.playFreq(170, 'sine', 0.12, 0.45);
  };
  return (
    <div ref={ref} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { st.current.start = null; }} style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(180deg, #69db7c 0 60px, #8ce99a 60px 120px)', touchAction: 'none', overflow: 'hidden' }}>
      {w > 0 && <>
        <div style={{ position: 'absolute', left: gL - u * 0.8, top: goalY - u * 0.05, width: goalW + u * 1.6, height: 4, background: '#fff', opacity: 0.85 }} />
        <div style={{ position: 'absolute', left: w / 2 - u * 1.6, top: home.y - u * 1.6, width: u * 3.2, height: u * 3.2, borderRadius: '50%', border: '4px solid rgba(255,255,255,0.8)' }} />
        {/* 골대 */}
        <div key={net} style={{ position: 'absolute', left: gL, top: goalY - goalH, width: goalW, height: goalH, background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.55) 0 2px, transparent 2px 16px), repeating-linear-gradient(0deg, rgba(255,255,255,0.55) 0 2px, transparent 2px 16px), rgba(233,236,239,0.35)', border: `${Math.max(5, u * 0.18)}px solid #fff`, borderBottom: 'none', borderRadius: '6px 6px 0 0', transformOrigin: '50% 100%', animation: net ? 'dcNet .5s ease-out 2' : undefined }} />
        <div ref={keepRef} style={{ position: 'absolute', left: 0, top: 0, width: kw, height: kw, fontSize: kw * 0.9, lineHeight: 1, textAlign: 'center', pointerEvents: 'none' }}>🧸</div>
        <div ref={ballRef} style={{ position: 'absolute', left: 0, top: 0, width: bs, height: bs, fontSize: bs * 0.92, lineHeight: 1, textAlign: 'center', pointerEvents: 'none', filter: 'drop-shadow(0 6px 4px rgba(0,0,0,0.3))', transform: `translate(${home.x - bs / 2}px, ${home.y - bs / 2}px)` }}>⚽</div>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, textAlign: 'center', fontFamily: JUA, fontSize: '1.05rem', color: '#2b8a3e', pointerEvents: 'none' }}>곰돌이가 없는 쪽으로 공을 쓱~ 밀어요</div>
        {goals > 0 && <div style={{ position: 'absolute', left: 12, top: 70, background: 'rgba(255,255,255,0.92)', borderRadius: 16, padding: '6px 14px', fontFamily: JUA, fontSize: '1.2rem', color: '#2b8a3e', pointerEvents: 'none' }}>⚽ 골인 {goals}</div>}
      </>}
    </div>
  );
}

const GAMES = { blocks: Blocks, car: Cars, kitchen: Kitchen, xylo: Xylo, bear: Bear, ball: Ball };
const TITLES = { blocks: '🧱 블록 쌓기 · 끌어서 올려요', car: '🚗 자동차 길 · 끌고 달려요', kitchen: '🍲 소꿉 부엌 · 넣고 저어요', xylo: '🎹 실로폰 · 콕콕 쳐요', bear: '🧸 곰 인형 · 만지고 놀아요', ball: '⚽ 공 차기 · 골대로 슛!' };

export default function DaycareToys({ kind, audio, say, VOICE, onClose }) {
  const later = useLater();
  const [pops, setPops] = useState([]);
  const pid = useRef(0), lastSay = useRef({});
  const pop = useCallback((txt, x, y, size = 40) => { const id = ++pid.current; setPops(p => [...p, { id, txt, x, y, size }]); later(() => setPops(p => p.filter(q => q.id !== id)), 1200); }, [later]);
  const sayK = useCallback((key, line, gap = 4000) => { const now = performance.now(); if (now - (lastSay.current[key] ?? -1e9) < gap) return; lastSay.current[key] = now; say(line); }, [say]);
  const G = GAMES[kind]; if (!G) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 8, overflow: 'hidden', userSelect: 'none', WebkitUserSelect: 'none' }}>
      <style>{CSS}</style>
      <G audio={audio} sayK={sayK} VOICE={VOICE} pop={pop} later={later} />
      {pops.map(p => <div key={p.id} style={{ position: 'absolute', left: p.x, top: p.y, fontSize: p.size, animation: 'dcPopUp 1.2s ease-out forwards', pointerEvents: 'none', zIndex: 2 }}>{p.txt}</div>)}
      <div style={{ position: 'absolute', left: 12, right: 150, top: 12, pointerEvents: 'none', zIndex: 3 }}>
        <span style={{ display: 'inline-block', background: 'rgba(255,255,255,0.94)', borderRadius: '18px', padding: '7px 16px', fontFamily: JUA, fontSize: '1.2rem', color: '#e8590c', boxShadow: '0 4px 12px -6px rgba(0,0,0,0.3)' }}>{TITLES[kind]}</span>
      </div>
      <button onClick={onClose} style={{ ...bigBtn, position: 'absolute', right: 12, top: 10, zIndex: 3, background: '#ffffff', color: '#495057' }}>✖ 다 놀았어요</button>
    </div>
  );
}
