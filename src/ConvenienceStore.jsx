// 🏪 세븐일레븐 편의점: 유나가 사고 싶은 물건을 바구니에 담고 → 계산대에서 하나씩 삑! 찍고 → 카드를 카드 리더기에 꽂아 계산
// AdventureGame 이 편의점 앞에 도착하면 띄운다(lazy). 화면은 1000×560 무대를 상자 크기에 맞춰 줄여 그린다.
import React, { useEffect, useRef, useState } from 'react';
import { STORE_ITEMS, STORE_BY_ID, STORE_SECTIONS, STORE_BASKET_MAX, won } from './storeData.js';

const JUA = "'Paperlogy', 'Pretendard', sans-serif";
const SW = 1000, SH = 560;
const ORANGE = '#f58220', RED = '#ee1c25', GREEN = '#008061';
const SLOT = { x: 895, y: 318 };   // 카드 리더기 투입구 (무대 좌표)
const CARD0 = { x: 735, y: 482 };  // 카드가 처음 놓인 자리 (가운데)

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

// 간판 띠 (흰 바탕 + 주황 · 빨강 · 초록 줄)
function SignBand({ children }) {
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: SW, height: 70, background: '#fff', boxShadow: '0 4px 10px -6px rgba(0,0,0,0.3)' }}>
      <div style={{ position: 'absolute', left: 22, top: 10, fontFamily: JUA, fontSize: 34, color: GREEN, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ display: 'inline-flex', width: 40, height: 40, borderRadius: 8, background: `linear-gradient(180deg, ${ORANGE} 0 33%, ${RED} 33% 66%, ${GREEN} 66%)`, color: '#fff', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>7</span>
        세븐일레븐
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 15, background: `linear-gradient(180deg, ${ORANGE} 0 5px, ${RED} 5px 10px, ${GREEN} 10px)` }} />
      {children}
    </div>
  );
}

// 점원 (초록 조끼)
function Clerk({ happy }) {
  return (
    <svg width="170" height="250" viewBox="0 0 170 250" style={{ position: 'absolute', left: 415, top: 92 }}>
      <rect x="30" y="140" width="110" height="120" rx="40" fill="#f1f3f5" />
      <path d="M30 175 Q30 140 70 140 L70 250 L30 250 Z M140 175 Q140 140 100 140 L100 250 L140 250 Z" fill={GREEN} />
      <rect x="64" y="176" width="42" height="16" rx="4" fill="#fff" /><text x="85" y="189" fontSize="11" textAnchor="middle" fill={GREEN} fontFamily="Jua">7-ELEVEN</text>
      <circle cx="85" cy="85" r="52" fill="#ffd8b5" />
      <path d="M33 80 Q38 28 85 28 Q132 28 137 80 Q120 52 85 52 Q52 52 33 80 Z" fill="#4a2c1a" />
      <circle cx="66" cy="88" r="6" fill="#2b2b2b" /><circle cx="104" cy="88" r="6" fill="#2b2b2b" />
      <circle cx="56" cy="104" r="8" fill="#ffadad" opacity="0.6" /><circle cx="114" cy="104" r="8" fill="#ffadad" opacity="0.6" />
      <path d={happy ? 'M70 108 Q85 124 100 108' : 'M72 110 Q85 118 98 110'} stroke="#c0504d" strokeWidth="4" fill={happy ? '#fff' : 'none'} strokeLinecap="round" />
    </svg>
  );
}

// 카드 리더기 (위쪽 투입구에 카드를 꽂는다)
function Reader({ msg, color }) {
  return (
    <svg width="140" height="230" viewBox="0 0 140 230" style={{ position: 'absolute', left: SLOT.x - 70, top: SLOT.y - 18, zIndex: 2 }}>
      <rect x="10" y="10" width="120" height="210" rx="18" fill="#343a40" />
      <rect x="22" y="2" width="96" height="22" rx="8" fill="#495057" />
      <rect x="32" y="12" width="76" height="6" rx="3" fill="#111" />
      <rect x="22" y="38" width="96" height="62" rx="6" fill={color || '#d3f9d8'} />
      <foreignObject x="24" y="40" width="92" height="58"><div style={{ fontFamily: JUA, fontSize: 15, lineHeight: 1.15, color: '#1b4332', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>{msg}</div></foreignObject>
      {[0, 1, 2].map(r => [0, 1, 2].map(c => <rect key={r * 3 + c} x={28 + c * 30} y={114 + r * 30} width="24" height="22" rx="5" fill={r === 2 && c === 2 ? '#2f9e44' : r === 2 && c === 0 ? '#e03131' : '#adb5bd'} />))}
    </svg>
  );
}

export default function ConvenienceStore({ audio, say, VOICE, onLeave }) {
  const boxRef = useRef(null), stageRef = useRef(null);
  const { w, h } = useBox(boxRef);
  const sc = w && h ? Math.min(w / SW, h / SH) : 1;
  const [stage, setStage] = useState('shop');      // shop → counter → card → paying → paid → done
  const [basket, setBasket] = useState([]);       // 담은 물건 [{ key, id }]
  const [flyers, setFlyers] = useState([]);       // 날아가는 물건
  const [scanned, setScanned] = useState([]);     // 찍은 물건 key
  const [scanning, setScanning] = useState(null); // 지금 스캐너 위에 있는 key
  const [card, setCard] = useState({ x: CARD0.x, y: CARD0.y, drag: false, inSlot: false });
  const [receipt, setReceipt] = useState(false);
  const [hint, setHint] = useState('사고 싶은 걸 콕 눌러서 바구니에 담아요');
  const keyRef = useRef(0), timers = useRef([]), basketRef = useRef(null), dragRef = useRef(null), alive = useRef(true);
  const later = (fn, ms) => { const id = setTimeout(() => { if (alive.current) fn(); }, ms); timers.current.push(id); };
  useEffect(() => {
    alive.current = true;
    say(VOICE.storeIn());
    [0, 380].forEach((ms, i) => later(() => audio.playFreq(i ? 659 : 880, 'sine', 0.45, 0.25), ms));   // 딩동
    return () => { alive.current = false; timers.current.forEach(clearTimeout); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const total = basket.reduce((a, b) => a + STORE_BY_ID[b.id].price, 0);
  const scannedTotal = basket.filter(b => scanned.includes(b.key)).reduce((a, b) => a + STORE_BY_ID[b.id].price, 0);
  const toStage = (e) => { const r = stageRef.current.getBoundingClientRect(); return { x: (e.clientX - r.left) / sc, y: (e.clientY - r.top) / sc }; };

  // ── 물건 담기 ──
  const pick = (it, e) => {
    if (stage !== 'shop') return;
    if (basket.length + flyers.length >= STORE_BASKET_MAX) { audio.playFreq(330, 'sine', 0.2, 0.3); say(VOICE.storeFull()); return; }
    const r = stageRef.current.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect();
    const x0 = (b.left + b.width / 2 - r.left) / sc, y0 = (b.top + b.height / 2 - r.top) / sc;
    const key = ++keyRef.current, slot = basket.length + flyers.length;
    const x1 = 120 + slot * 62, y1 = 498;
    setFlyers(f => [...f, { key, id: it.id, x0, y0, x1, y1 }]);
    audio.playPopSound();
    say(VOICE.storePick(it.id));
    later(() => { setFlyers(f => f.filter(q => q.key !== key)); setBasket(bk => [...bk, { key, id: it.id }]); audio.playFreq(1200, 'sine', 0.06, 0.15); }, 520);
  };
  const putBack = (k) => { if (stage !== 'shop') return; setBasket(bk => bk.filter(b => b.key !== k)); audio.playFreq(520, 'sine', 0.1, 0.2); };
  const goCounter = () => {
    if (!basket.length) { audio.playFreq(330, 'sine', 0.2, 0.3); say(VOICE.storeEmpty()); return; }
    setStage('counter'); setHint('물건을 하나씩 콕 눌러서 삑! 찍어요'); say(VOICE.storeCounter());
    audio.playFreq(660, 'sine', 0.1, 0.2);
  };

  // ── 계산대: 하나씩 찍기 ──
  const scan = (k) => {
    if (stage !== 'counter' || scanning || scanned.includes(k)) return;
    setScanning(k);
    later(() => { audio.playFreq(1850, 'square', 0.09, 0.12); }, 380);   // 삑!
    later(() => {
      setScanning(null);
      setScanned(sn => {
        const next = [...sn, k];
        if (next.length === basket.length) later(() => { setStage('card'); setHint('카드를 카드 리더기에 쏙 꽂아요'); say(VOICE.storeCard()); }, 500);
        return next;
      });
    }, 700);
  };

  // ── 카드 꽂기 (끌어서 투입구로, 또는 콕 누르면 저절로) ──
  const insert = () => {
    setCard({ x: SLOT.x, y: SLOT.y - 28, drag: false, inSlot: true });
    audio.playNoise(0.12, 0.25, 900, 0.8);
    setStage('paying'); setHint('결제하고 있어요… 잠깐만 기다려요');
    later(() => { [0, 160].forEach(ms => later(() => audio.playFreq(1500, 'square', 0.08, 0.12), ms)); setStage('paid'); setHint('카드를 빼 주세요'); say(VOICE.storePaid()); }, 1900);
  };
  const cardDown = (e) => {
    if (stage === 'paid') { pullOut(); return; }
    if (stage !== 'card') return;
    const q = toStage(e);
    dragRef.current = { dx: q.x - card.x, dy: q.y - card.y, sx: q.x, sy: q.y, moved: false };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    setCard(c => ({ ...c, drag: true }));
  };
  const cardMove = (e) => {
    const d = dragRef.current; if (!d || stage !== 'card') return;
    const q = toStage(e);
    if (Math.hypot(q.x - d.sx, q.y - d.sy) > 8) d.moved = true;
    const x = q.x - d.dx, y = q.y - d.dy;
    if (Math.hypot(x - SLOT.x, y - (SLOT.y - 30)) < 70) { dragRef.current = null; insert(); return; }   // 투입구 가까이 오면 쏙
    setCard(c => ({ ...c, x, y }));
  };
  const cardUp = () => {
    const d = dragRef.current; dragRef.current = null; if (!d || stage !== 'card') return;
    if (!d.moved) { insert(); return; }   // 콕 누르면 저절로 꽂힘
    setCard({ x: CARD0.x, y: CARD0.y, drag: false, inSlot: false });   // 멀면 제자리로
  };
  const pullOut = () => {
    setCard({ x: CARD0.x, y: CARD0.y, drag: false, inSlot: false });
    audio.playNoise(0.1, 0.2, 1200, 0.8);
    setStage('done'); setReceipt(true); setHint('봉투에 담았어요! 장보기 끝');
    later(() => { audio.playFanfare(); say(VOICE.storeThanks()); }, 500);
  };
  const leave = () => { audio.playFreq(660, 'sine', 0.1, 0.2); onLeave(stage === 'done' ? basket.map(b => b.id) : []); };

  const itemBtn = (it) => (
    <button key={it.id} onClick={(e) => pick(it, e)} style={{ width: 92, height: 128, border: 'none', borderRadius: 18, background: 'rgba(255,255,255,0.92)', boxShadow: '0 4px 8px -5px rgba(0,0,0,0.35)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 0, touchAction: 'manipulation' }}>
      <span style={{ fontSize: 52, lineHeight: 1.05 }}>{it.emoji}</span>
      <span style={{ fontFamily: JUA, fontSize: it.name.length > 4 ? 15 : 19, color: '#343a40', marginTop: 2 }}>{it.name}</span>
      <span style={{ fontFamily: JUA, fontSize: 14, background: '#ffe066', color: '#c92a2a', borderRadius: 8, padding: '0 6px', marginTop: 3 }}>{won(it.price)}</span>
    </button>
  );
  const bigBtn = (bg, color) => ({ border: 'none', borderRadius: 28, background: bg, color, fontFamily: JUA, fontSize: 30, cursor: 'pointer', boxShadow: '0 6px 14px -8px rgba(0,0,0,0.5)', touchAction: 'manipulation' });

  const shop = stage === 'shop';
  const toScan = basket.filter(b => !scanned.includes(b.key));
  const onCounter = basket.filter(b => scanned.includes(b.key));
  const readerMsg = stage === 'counter' ? (scanned.length ? won(scannedTotal) : '어서 오세요') : stage === 'card' ? <>{won(total)}<br />카드를 꽂아요</> : stage === 'paying' ? '결제 중…' : stage === 'paid' ? <>결제 완료!<br />카드를 빼요</> : stage === 'done' ? '감사합니다' : '';

  return (
    <div ref={boxRef} style={{ position: 'absolute', inset: 0, zIndex: 6, background: '#dee2e6', borderRadius: 26, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none', userSelect: 'none' }}>
      <div ref={stageRef} style={{ position: 'relative', width: SW, height: SH, flex: 'none', transform: `scale(${sc})`, transformOrigin: '50% 50%', background: shop ? 'repeating-linear-gradient(90deg, #f1f3f5 0 49px, #e9ecef 49px 50px), #f1f3f5' : 'linear-gradient(180deg, #f8f9fa 0 320px, #c08552 320px 350px, #a0673a 350px)' }}>
        <SignBand>
          <div style={{ position: 'absolute', left: 300, right: 170, top: 14, height: 40, borderRadius: 20, background: '#f1f3f5', fontFamily: JUA, fontSize: 22, color: '#495057', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{shop ? '🛒 ' : '💳 '}{hint}</div>
          <button onClick={leave} style={{ position: 'absolute', right: 14, top: 10, height: 46, padding: '0 18px', border: 'none', borderRadius: 23, background: stage === 'done' ? GREEN : '#f1f3f5', color: stage === 'done' ? '#fff' : '#495057', fontFamily: JUA, fontSize: 21, cursor: 'pointer' }}>🚪 나가기</button>
        </SignBand>

        {shop && <>
          {/* 진열대 세 곳 */}
          {STORE_SECTIONS.map((s, i) => {
            const items = STORE_ITEMS.filter(it => it.sec === s.id), x = [20, 345, 690][i], wd = [310, 330, 290][i];
            return (
              <div key={s.id} style={{ position: 'absolute', left: x, top: 84, width: wd, height: 350, background: s.bg, border: `5px solid ${s.edge}`, borderRadius: 22, boxSizing: 'border-box' }}>
                <div style={{ fontFamily: JUA, fontSize: 24, color: '#495057', textAlign: 'center', marginTop: 6 }}>{s.label}</div>
                {s.id === 'fridge' && <div style={{ position: 'absolute', inset: '44px 8px 8px', borderRadius: 14, background: 'linear-gradient(115deg, rgba(255,255,255,0.0) 40%, rgba(255,255,255,0.55) 48%, rgba(255,255,255,0) 56%)', pointerEvents: 'none', zIndex: 1 }} />}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', padding: '8px 6px' }}>{items.map(itemBtn)}</div>
              </div>
            );
          })}
          {/* 바구니 */}
          <div ref={basketRef} style={{ position: 'absolute', left: 20, top: 448, width: 560, height: 100, background: 'repeating-linear-gradient(90deg, #ff8787 0 14px, #fa5252 14px 28px)', borderRadius: '18px 18px 40px 40px', boxShadow: 'inset 0 10px 0 rgba(0,0,0,0.12)' }}>
            <div style={{ position: 'absolute', left: 8, top: 6, fontSize: 40 }}>🧺</div>
            <div style={{ position: 'absolute', right: 14, top: 8, fontFamily: JUA, fontSize: 20, color: '#fff' }}>{basket.length}/{STORE_BASKET_MAX}</div>
            {basket.map((b, i) => (
              <button key={b.key} onClick={() => putBack(b.key)} title="빼기" style={{ position: 'absolute', left: 72 + i * 62, top: 22, width: 58, height: 58, border: 'none', background: 'transparent', fontSize: 46, padding: 0, cursor: 'pointer', animation: 'csDrop .3s ease-out' }}>{STORE_BY_ID[b.id].emoji}</button>
            ))}
          </div>
          <button onClick={goCounter} style={{ ...bigBtn(basket.length ? GREEN : '#adb5bd', '#fff'), position: 'absolute', left: 600, top: 452, width: 380, height: 92 }}>💳 계산하러 가기{basket.length ? ` · ${won(total)}` : ''}</button>
          {flyers.map(f => (
            <span key={f.key} ref={(el) => { if (el && !el.dataset.go) { el.dataset.go = 1; el.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${(f.x1 - f.x0) / 2}px, ${Math.min(f.y0, f.y1) - f.y0 - 90}px) scale(1.25)`, offset: 0.45 }, { transform: `translate(${f.x1 - f.x0}px, ${f.y1 - f.y0}px) scale(0.85)` }], { duration: 520, easing: 'ease-in-out', fill: 'forwards' }); } }}
              style={{ position: 'absolute', left: f.x0 - 30, top: f.y0 - 30, width: 60, height: 60, fontSize: 52, lineHeight: '60px', textAlign: 'center', pointerEvents: 'none', zIndex: 5 }}>{STORE_BY_ID[f.id].emoji}</span>
          ))}
        </>}

        {!shop && <>
          {/* 뒤 진열장 */}
          <div style={{ position: 'absolute', left: 30, top: 96, width: 330, height: 200, background: 'repeating-linear-gradient(180deg, transparent 0 58px, #ced4da 58px 66px)', fontSize: 34, letterSpacing: 6, lineHeight: '66px', padding: '0 10px', color: '#000', opacity: 0.5 }}>🍫🥤🍜🧃🍬<br />🍙🥪🍞🥛🧀<br />🍪🍭🥫🧂🍯</div>
          <div style={{ position: 'absolute', left: 640, top: 96, width: 140, height: 200, background: 'linear-gradient(180deg, #e7f5ff, #d0ebff)', border: '5px solid #a5d8ff', borderRadius: 12, fontSize: 30, textAlign: 'center', lineHeight: '62px', opacity: 0.75 }}>🧃🥤<br />🥛🧋<br />🍦🍧</div>
          <Clerk happy={stage === 'done' || stage === 'paid'} />
          {/* 계산대 위 */}
          <div style={{ position: 'absolute', left: 30, top: 326, width: 300, height: 18, borderRadius: 9, background: 'rgba(0,0,0,0.12)' }} />
          {toScan.map((b, i) => {
            const it = STORE_BY_ID[b.id], on = scanning === b.key;
            return (
              <button key={b.key} onClick={() => scan(b.key)} style={{ position: 'absolute', left: on ? 372 : 36 + (i % 3) * 96, top: on ? 262 : 252 - Math.floor(i / 3) * 0 + (i >= 3 ? -70 : 0), width: 88, height: 88, border: 'none', borderRadius: 18, background: on ? 'transparent' : 'rgba(255,255,255,0.75)', fontSize: 58, padding: 0, cursor: 'pointer', transition: 'left .35s ease, top .35s ease', zIndex: on ? 4 : 2, boxShadow: on ? 'none' : '0 4px 8px -6px rgba(0,0,0,0.4)' }}>{it.emoji}</button>
            );
          })}
          {/* 스캐너 */}
          <div style={{ position: 'absolute', left: 352, top: 318, width: 130, height: 34, borderRadius: 8, background: '#212529' }}>
            <div style={{ position: 'absolute', left: 10, right: 10, top: 14, height: 5, borderRadius: 3, background: scanning ? '#ff0000' : '#c92a2a', boxShadow: scanning ? '0 0 14px 4px rgba(255,0,0,0.8)' : '0 0 6px rgba(255,0,0,0.5)' }} />
          </div>
          {/* 찍은 물건 → 봉투 */}
          {!receipt && onCounter.map((b, i) => <div key={b.key} style={{ position: 'absolute', left: 500 + (i % 3) * 42, top: 268 - Math.floor(i / 3) * 40, fontSize: 44, animation: 'csDrop .3s ease-out', zIndex: 2 }}>{STORE_BY_ID[b.id].emoji}</div>)}
          {receipt && <div style={{ position: 'absolute', left: 488, top: 196, width: 140, height: 150, animation: 'csDrop .45s ease-out', zIndex: 3 }}>
            <div style={{ fontSize: 120, lineHeight: 1, textAlign: 'center' }}>🛍️</div>
            <div style={{ position: 'absolute', left: 6, right: 6, top: 4, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', fontSize: 26 }}>{basket.slice(0, 4).map(b => <span key={b.key}>{STORE_BY_ID[b.id].emoji}</span>)}</div>
          </div>}
          {/* 계산대 화면 (점원 쪽 POS) */}
          <div style={{ position: 'absolute', left: 650, top: 360, width: 150, height: 70, borderRadius: 10, background: '#1c3d2e', border: '4px solid #495057', color: '#b2f2bb', fontFamily: JUA, fontSize: 18, padding: '6px 10px', boxSizing: 'border-box' }}>
            <div>물건 {scanned.length}개</div><div style={{ fontSize: 22, color: '#fff' }}>{won(scannedTotal)}</div>
          </div>
          <Reader msg={readerMsg} color={stage === 'paid' || stage === 'done' ? '#b2f2bb' : stage === 'paying' ? '#fff3bf' : '#d3f9d8'} />
          {/* 영수증 */}
          {receipt && <div style={{ position: 'absolute', left: SLOT.x - 32, bottom: SH - SLOT.y + 10, width: 64, background: '#fff', boxShadow: '0 2px 6px rgba(0,0,0,0.25)', fontFamily: JUA, color: '#495057', textAlign: 'center', padding: '3px 2px', animation: 'csReceipt 1.2s ease-out forwards', overflow: 'hidden', zIndex: 1, fontSize: 11, lineHeight: 1.5 }}>🧾 영수증<br />세븐일레븐<br />{basket.length}개<br />{won(total)}<br />감사합니다</div>}
          {/* 카드 */}
          {(stage === 'card' || stage === 'paying' || stage === 'paid' || stage === 'counter' || stage === 'done') && (
            <div onPointerDown={cardDown} onPointerMove={cardMove} onPointerUp={cardUp} onPointerCancel={cardUp}
              style={{ position: 'absolute', left: card.x - 50, top: card.y - 32, width: 100, height: 64, borderRadius: 9, background: 'linear-gradient(135deg, #ff8fab, #f06595)', boxShadow: card.drag ? '0 14px 18px -8px rgba(0,0,0,0.5)' : '0 5px 8px -5px rgba(0,0,0,0.45)', transform: card.inSlot ? 'rotate(90deg)' : card.drag ? 'scale(1.08)' : 'none', transition: card.drag ? 'none' : 'left .3s ease, top .3s ease, transform .3s ease', cursor: stage === 'card' || stage === 'paid' ? 'grab' : 'default', zIndex: card.inSlot ? 1 : 6, opacity: stage === 'counter' ? 0.55 : 1, touchAction: 'none', animation: stage === 'card' && !card.drag ? 'csWiggle 1.2s ease-in-out infinite' : stage === 'paid' ? 'csWiggle 0.9s ease-in-out infinite' : undefined }}>
              <div style={{ position: 'absolute', left: 12, top: 18, width: 20, height: 16, borderRadius: 3, background: 'linear-gradient(135deg, #ffe066, #fab005)' }} />
              <div style={{ position: 'absolute', right: 8, bottom: 6, fontFamily: JUA, fontSize: 12, color: '#fff' }}>💳 카드</div>
            </div>
          )}
          {stage === 'card' && <div style={{ position: 'absolute', left: SLOT.x - 16, top: SLOT.y - 82, fontSize: 30, animation: 'csBob 0.8s ease-in-out infinite', pointerEvents: 'none' }}>👇</div>}
          {stage === 'done' && <button onClick={leave} style={{ ...bigBtn(GREEN, '#fff'), position: 'absolute', left: 40, top: 420, width: 400, height: 96 }}>🛍️ 장보기 끝! 나가기</button>}
        </>}
        <style>{`
          @keyframes csDrop { 0% { transform: translateY(-24px) scale(1.2); opacity: 0.4 } 100% { transform: none; opacity: 1 } }
          @keyframes csWiggle { 0%,100% { margin-top: 0 } 50% { margin-top: -8px } }
          @keyframes csBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(10px) } }
          @keyframes csReceipt { 0% { max-height: 0 } 100% { max-height: 110px } }
        `}</style>
      </div>
    </div>
  );
}
