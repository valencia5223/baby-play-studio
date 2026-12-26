// 🗺️ 유나마트 전국 지점: 우리나라 지도에서 동네를 누르고 → 매장을 열고 → 동물 직원을 뽑으면 알아서 장사한다 (규칙·저장은 branchData.js)
import React, { useEffect, useRef, useState } from 'react';
import MAP from './koreaMap.json';
import { REGIONS, REGION_BY_ID, HOME_REGION, STAFF_MAX, hireCost, staffRate, minuteIncome, loadBranches, openBranch, hireStaff } from './branchData.js';
import { KITCHEN_GUESTS, GUEST_BY_ID } from './kitchenData.js';
import { GUEST_FN } from './KitchenGame.jsx';
import { drawYunaClerk } from './DanceGame.jsx';
import { fmtWon, fmtBig, MART_LV, LV_MAX } from './shopData.js';
import { canPay, pay, RESERVE, shopMoney } from './roomData.js';
import { VOICE } from './voiceLines.js';
import './branch.css';

const JUA = "'Paperlogy', sans-serif";
const WORKERS = KITCHEN_GUESTS.filter(g => !g.party).map(g => g.id);
// 짧은 돈: 1,500,000 → 150만 원
const manWon = (n) => (n % 10000 ? fmtWon(n) : `${(n / 10000).toLocaleString('ko-KR')}만 원`);
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

function Face({ id, size = 64 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, d = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.height = Math.round(size * d);
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, size, size); c.translate(size / 2, size * 0.97); GUEST_FN[id](c, size * 0.8, 0, true, 0);
  }, [id, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} />;
}

// 매장 안 그림: 진열대·계산대, 직원과 장 보는 손님
function StoreScene({ region, staff, open, drawGood }) {
  const ref = useRef(null), sig = staff.join(',');
  useEffect(() => {
    const cv = ref.current; let raf = 0, last = 0, W = 0, H = 0;
    const paint = (now) => {
      raf = requestAnimationFrame(paint); if (now - last < 80) return; last = now;
      const d = Math.min(window.devicePixelRatio || 1, 2), t = now / 1000; W = cv.clientWidth; H = cv.clientHeight; if (!W) return;
      if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const c = cv.getContext('2d'), home = region.id === HOME_REGION; c.setTransform(d, 0, 0, d, 0, 0);
      box(c, 0, 0, W, H, 0, open ? '#eef3f7' : '#dfe5ec'); box(c, 0, H * 0.72, W, H * 0.28, 0, open ? '#d9e0e7' : '#cbd3dc');
      box(c, 0, 0, W, H * 0.17, 0, open ? '#1f7f52' : '#8a96a8'); c.fillStyle = '#fff'; c.font = `${H * 0.105}px ${JUA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`유나마트 ${home ? '본점' : `${region.name}점`}`, W / 2, H * 0.09);
      if (!open) {   // 아직 닫힌 가게: 셔터
        box(c, W * 0.1, H * 0.23, W * 0.8, H * 0.66, 6, '#b7c1ce'); c.strokeStyle = '#a2adbc'; c.lineWidth = 2; for (let y = H * 0.29; y < H * 0.87; y += H * 0.06) { c.beginPath(); c.moveTo(W * 0.1, y); c.lineTo(W * 0.9, y); c.stroke(); }
        box(c, W * 0.29, H * 0.44, W * 0.42, H * 0.2, 10, '#fff'); c.fillStyle = '#1e2b4a'; c.font = `${H * 0.1}px ${JUA}`; c.fillText('준비 중', W / 2, H * 0.545); return;
      }
      for (let i = 0; i < 2; i++) { const y = H * (0.25 + i * 0.21); box(c, W * 0.05, y, W * 0.9, H * 0.19, 4, '#fff'); box(c, W * 0.05, y + H * 0.165, W * 0.9, H * 0.025, 2, i ? '#e0702b' : '#2f7fd1'); for (let k = 0; k < 9; k++) drawGood(c, k % 3 === 1 || i ? region.best : ['milk', 'ramen', 'apple'][k % 3], W * (0.1 + k * 0.1), y + H * 0.098, H * 0.062); }
      if (staff.length || home) for (let i = 0; i < 2; i++) {   // 손님
        const T = 9 + i * 2.5, k = ((t + i * 5.3) % T) / T, x = W * (-0.12 + k * 1.24), id = WORKERS[(Math.floor((t + i * 5.3) / T) * 7 + i * 5 + region.name.charCodeAt(0)) % WORKERS.length];
        c.save(); c.translate(x, H * 0.8 - Math.abs(Math.sin(t * 7 + i)) * H * 0.02); GUEST_FN[id](c, H * 0.3, t, true, 0); c.restore();
      }
      const n = home ? 1 : STAFF_MAX;
      for (let i = 0; i < n; i++) {
        const x = W * (home ? 0.5 : 0.2 + i * 0.3), id = staff[i];
        c.save(); c.translate(x, H * 0.97);
        if (home) drawYunaClerk(c, H * 0.6, t, { wave: t % 5 < 1.6 });
        else if (id) { const w = Math.sin(t * 3 + i * 2); c.translate(0, -Math.abs(w) * H * 0.012); GUEST_FN[id](c, H * 0.44, t, Math.sin(t * 0.8 + i * 2) > 0.5, 0); }
        else { c.setLineDash([5, 5]); c.strokeStyle = '#7f8ca3'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -H * 0.24, H * 0.095, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#5a6782'; c.font = `${H * 0.13}px ${JUA}`; c.fillText('+', 0, -H * 0.235); }
        c.restore();
        box(c, x - W * 0.13, H * 0.86, W * 0.26, H * 0.16, 6, id || home ? '#27895a' : '#aeb8c6');
      }
    };
    raf = requestAnimationFrame(paint); return () => cancelAnimationFrame(raf);
  }, [region, sig, open]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="br-scene" />;
}

export default function BranchMap({ audio, say, money, onClose, drawGood, lv, onWide }) {
  const [st, setSt] = useState(loadBranches);
  const [sel, setSel] = useState(() => (REGIONS.find(r => r.id !== HOME_REGION && !loadBranches().stores[r.id]) || REGIONS[0]).id);
  const [picking, setPicking] = useState(false);
  const [paid, setPaid] = useState({ n: 0, by: {} });
  const [note, setNote] = useState(null);
  const noteT = useRef(0);
  useEffect(() => {
    const on = (e) => { setSt(loadBranches()); setPaid(p => ({ n: p.n + 1, by: e.detail })); };
    window.addEventListener('bps-branch', on); return () => { window.removeEventListener('bps-branch', on); clearTimeout(noteT.current); };
  }, []);
  const r = REGION_BY_ID[sel], home = sel === HOME_REGION, store = st.stores[sel], staff = store ? store.staff : [], cost = store && staff.length < STAFF_MAX ? hireCost(r, staff.length) : 0;
  const tell = (x) => { clearTimeout(noteT.current); setNote(x); noteT.current = setTimeout(() => setNote(null), 3500); };
  const poor = (p) => { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); tell(`${fmtWon(p + RESERVE - shopMoney())} 더 모으면 돼요 (시장 볼 돈 ${manWon(RESERVE)}은 남겨 둬요)`); };
  const pickRegion = (id) => { audio.playPopSound(); setSel(id); setPicking(false); setNote(null); say(id === HOME_REGION ? VOICE.branchHome() : VOICE.branchTap(REGION_BY_ID[id])); };
  const doOpen = () => { if (store || home) return; if (!canPay(r.price)) { poor(r.price); return; } if (!pay(r.price)) return; setSt(openBranch(sel)); audio.playFanfare(); say(VOICE.branchOpen(r)); setPicking(true); };
  const startPick = () => { if (!canPay(cost)) { poor(cost); return; } audio.playPopSound(); setPicking(true); };
  const doHire = (id) => { if (!store || staff.length >= STAFF_MAX || staff.includes(id)) return; if (!canPay(cost)) { poor(cost); return; } if (!pay(cost)) return; setSt(hireStaff(sel, id)); audio.playYum(); say(VOICE.branchHire(GUEST_BY_ID[id])); setPicking(false); };
  const opened = Object.keys(st.stores).length, income = minuteIncome(st);
  const isOpen = (id) => id === HOME_REGION || !!st.stores[id];
  return (
    <div className="br">
      <div className="br-head">
        <h3>전국 유나마트</h3>
        <p>매장 {opened + 1}곳{income ? <>, 1분에 <b>{fmtWon(income)}</b>씩 벌어요</> : ''}</p>
        <span className="br-money"><img src="/room/thumb/ui_money.png" alt="가진 돈" />{fmtBig(money)}</span>
        <button onClick={onClose}>마트로 돌아가기</button>
      </div>
      <div className="br-body">
        <svg className="br-map" viewBox="84 0 520 556" role="group" aria-label="우리나라 지도">
          {REGIONS.map(q => <path key={q.id} d={MAP[q.id]} className={`br-land${isOpen(q.id) ? ' is-open' : ''}${q.id === sel ? ' is-sel' : ''}`} onClick={() => pickRegion(q.id)} />)}
          <path d={MAP[sel]} className="br-edge" />
          <text x="513" y="134" className="br-isle">울릉도</text><circle cx="586" cy="138" r="2.6" className="br-dot" /><circle cx="590.5" cy="139.5" r="2" className="br-dot" /><text x="586" y="159" className="br-isle">독도</text>
          {REGIONS.filter(q => q.at).map(q => <line key={q.id} x1={q.pin[0]} y1={q.pin[1]} x2={q.at[0]} y2={q.at[1]} className="br-line" />)}
          {REGIONS.map(q => {
            const on = isOpen(q.id), k = st.stores[q.id];
            return <g key={q.id} transform={`translate(${q.pin[0]} ${q.pin[1]})`} className={`br-pin${on ? ' is-open' : ''}${q.id === sel ? ' is-sel' : ''}`} role="button" tabIndex={0} aria-label={`${q.full} 매장`} onClick={() => pickRegion(q.id)} onKeyDown={(e) => { if (e.key === 'Enter') pickRegion(q.id); }}>
              <rect x="-24" y="-23" width="48" height="44" fill="transparent" />
              <rect x="-20" y="-11" width="40" height="28" rx="5" className="br-wall" />
              <path d="M-20 -20h40l3 9h-46z" className="br-awn" />{[-14, 0, 14].map(x => <path key={x} d={`M${x - 3.5} -20h7l1 9h-9z`} fill="#fff" opacity={on ? 1 : 0.55} />)}
              <text y="7.5" className="br-name">{q.name}</text>
              {k && [0, 1, 2].map(i => <circle key={i} cx={-9 + i * 9} cy="19" r="3.6" className={i < k.staff.length ? 'br-st is-on' : 'br-st'} />)}
              {paid.by[q.id] && <text key={paid.n} y="-26" className="br-paid">+{paid.by[q.id].toLocaleString('ko-KR')}</text>}
            </g>;
          })}
        </svg>
        <div className="br-side">
          <StoreScene region={r} staff={staff} open={home || !!store} drawGood={drawGood} />
          <h4>{r.full}{home ? ' 본점' : ''}</h4>
          {home ? <><p>유나가 일하는 첫 번째 마트예요. 지금 크기는 {MART_LV[lv].name}예요.</p>{lv < LV_MAX && <button className="br-go" onClick={onWide}>본점 넓히기 {manWon(MART_LV[lv + 1].price)}</button>}</>
            : !store ? <><p>직원 한 명이 1분에 {fmtWon(staffRate(r))}씩 벌어요.</p><button className="br-go" onClick={doOpen}>매장 열기 {manWon(r.price)}</button></>
              : <>
                <p>{staff.length ? `1분에 ${fmtWon(staffRate(r) * staff.length)}씩 벌어요. 지금까지 ${fmtWon(store.earned)} 벌었어요.` : '직원이 있어야 문을 열 수 있어요. 직원을 뽑아 주세요.'}</p>
                {staff.length < STAFF_MAX && !picking && <button className="br-go" onClick={startPick}>직원 뽑기 {manWon(cost)}</button>}
                {picking && staff.length < STAFF_MAX && <><h5>누구를 뽑을까요? ({manWon(cost)})</h5><div className="br-pick">{WORKERS.filter(id => !staff.includes(id)).map(id => <button key={id} onClick={() => doHire(id)}><Face id={id} /><span>{GUEST_BY_ID[id].name}</span></button>)}</div></>}
                {staff.length >= STAFF_MAX && <p className="br-full">직원이 모두 모였어요. 매장이 알아서 돌아가요.</p>}
              </>}
          {note && <div className="br-note" role="status">{note}</div>}
        </div>
      </div>
    </div>
  );
}
