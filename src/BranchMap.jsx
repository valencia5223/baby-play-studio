// 🗺️ 유나마트 전국 지점: 우리나라 지도에서 시·도를 누르면 그곳이 크게 보이고 → 지점을 열 때마다 그 지역 지명으로 하나씩 생기고 → 동물 직원을 뽑으면 알아서 장사한다 (규칙·저장은 branchData.js)
import React, { useEffect, useRef, useState } from 'react';
import MAP from './koreaMap.json';
import { REGIONS, REGION_BY_ID, HOME_REGION, HOME_TOWN, TOWN_BY_ID, TOWNS, storesIn, nextTown, STAFF_MAX, hireCost, staffRate, minuteIncome, loadBranches, openBranch, hireStaff } from './branchData.js';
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
function StoreScene({ region, name, home, staff, open, drawGood }) {
  const ref = useRef(null), sig = staff.join(',');
  useEffect(() => {
    const cv = ref.current; let raf = 0, last = 0, W = 0, H = 0;
    const paint = (now) => {
      raf = requestAnimationFrame(paint); if (now - last < 80) return; last = now;
      const d = Math.min(window.devicePixelRatio || 1, 2), t = now / 1000; W = cv.clientWidth; H = cv.clientHeight; if (!W) return;
      if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      box(c, 0, 0, W, H, 0, open ? '#eef3f7' : '#dfe5ec'); box(c, 0, H * 0.72, W, H * 0.28, 0, open ? '#d9e0e7' : '#cbd3dc');
      box(c, 0, 0, W, H * 0.17, 0, open ? '#1f7f52' : '#8a96a8'); c.fillStyle = '#fff'; c.font = `${H * 0.105}px ${JUA}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`유나마트 ${name}`, W / 2, H * 0.09);
      if (!open) {   // 아직 닫힌 가게: 셔터
        box(c, W * 0.1, H * 0.23, W * 0.8, H * 0.66, 6, '#b7c1ce'); c.strokeStyle = '#a2adbc'; c.lineWidth = 2; for (let y = H * 0.29; y < H * 0.87; y += H * 0.06) { c.beginPath(); c.moveTo(W * 0.1, y); c.lineTo(W * 0.9, y); c.stroke(); }
        box(c, W * 0.29, H * 0.44, W * 0.42, H * 0.2, 10, '#fff'); c.fillStyle = '#1e2b4a'; c.font = `${H * 0.1}px ${JUA}`; c.fillText('준비 중', W / 2, H * 0.545); return;
      }
      for (let i = 0; i < 2; i++) { const y = H * (0.25 + i * 0.21); box(c, W * 0.05, y, W * 0.9, H * 0.19, 4, '#fff'); box(c, W * 0.05, y + H * 0.165, W * 0.9, H * 0.025, 2, i ? '#e0702b' : '#2f7fd1'); for (let k = 0; k < 9; k++) drawGood(c, k % 3 === 1 || i ? region.best : ['milk', 'ramen', 'apple'][k % 3], W * (0.1 + k * 0.1), y + H * 0.098, H * 0.062); }
      if (staff.length || home) for (let i = 0; i < 2; i++) {   // 손님
        const T = 9 + i * 2.5, k = ((t + i * 5.3) % T) / T, x = W * (-0.12 + k * 1.24), id = WORKERS[(Math.floor((t + i * 5.3) / T) * 7 + i * 5 + name.charCodeAt(0)) % WORKERS.length];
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
  }, [region, name, sig, open]);   // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="br-scene" />;
}

// 시·도를 크게 볼 때의 지도 범위 (이름표가 잘리지 않게 넉넉히)
const FULL = [84, 0, 520, 556];
const VIEW = Object.fromEntries(REGIONS.map(q => {
  const p = [...MAP[q.id].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => [+m[1], +m[2]]).filter(a => q.id !== 'incheon' || a[0] > 120).concat(TOWNS[q.id].map(t => t.at)).filter(a => a[0] < 520);
  const xs = p.map(a => a[0]), ys = p.map(a => a[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, m = Math.max(w, h) * 0.1;
  return [q.id, [x - m, y - m, w + m * 2, h + m * 2]];
}));
// 가까운 지점끼리 겹치면 조금씩 밀어서 비켜 놓는다 (화면 px 기준, 진짜 자리는 점과 선으로 잇는다)
function spread(list, px, k) {
  const b = list.map(t => ({ id: t.id, x: t.at[0] * px, y: t.at[1] * px, w: Math.max(42, (t.name.length + 1) * 15 + 6) * k, h: 64 * k })), o = b.map(q => [q.x, q.y]);
  for (let n = 0; n < 160; n++) {
    let hit = false;
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const p = b[i], q = b[j], dx = q.x - p.x, dy = q.y - p.y, ox = (p.w + q.w) / 2 - Math.abs(dx), oy = (p.h + q.h) / 2 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
      hit = true; if (ox < oy) { const m = (ox / 2 + 0.5) * (dx < 0 ? -1 : 1); p.x -= m; q.x += m; } else { const m = (oy / 2 + 0.5) * (dy < 0 ? -1 : 1); p.y -= m; q.y += m; }
    }
    if (!hit) break;
  }
  return Object.fromEntries(b.map((q, i) => [q.id, [q.x - o[i][0], q.y - o[i][1]]]));
}
const ease = (k) => 1 - (1 - k) ** 3;

export default function BranchMap({ audio, say, money, onClose, drawGood, lv, onWide }) {
  const [st, setSt] = useState(loadBranches);
  const [sel, setSel] = useState(HOME_REGION);
  const [spot, setSpot] = useState(HOME_TOWN.id);   // 보고 있는 지점 (null = 아직 하나도 없는 시·도)
  const [zoom, setZoom] = useState(false);          // 고른 시·도를 크게 보는 중
  const [picking, setPicking] = useState(false);
  const [paid, setPaid] = useState({ n: 0, by: {} });
  const [note, setNote] = useState(null);
  const [size, setSize] = useState([800, 800]);
  const noteT = useRef(0), svg = useRef(null), sideRef = useRef(null), vb = useRef(FULL);
  useEffect(() => {
    const on = (e) => { setSt(loadBranches()); setPaid(p => ({ n: p.n + 1, by: e.detail })); };
    window.addEventListener('bps-branch', on); return () => { window.removeEventListener('bps-branch', on); clearTimeout(noteT.current); };
  }, []);
  useEffect(() => { const o = new ResizeObserver(([e]) => { const { width, height } = e.contentRect; if (width && height) setSize([width, height]); }); o.observe(svg.current); return () => o.disconnect(); }, []);
  const view = zoom ? VIEW[sel] : FULL, px = Math.min(size[0] / view[2], size[1] / view[3]), u = 1 / px;   // u = 화면 1px 의 지도 길이
  useEffect(() => {   // 지도를 부드럽게 당기고 민다
    const from = vb.current, t0 = performance.now(), T = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 450; let raf = 0;
    const step = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / T)); vb.current = from.map((v, i) => v + (view[i] - v) * ease(k)); svg.current?.setAttribute('viewBox', vb.current.join(' ')); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [view]);
  const r = REGION_BY_ID[sel], home = spot === HOME_TOWN.id, town = home ? HOME_TOWN : TOWN_BY_ID[spot], store = st.stores[spot], staff = store ? store.staff : [], cost = store && staff.length < STAFF_MAX ? hireCost(r, staff.length) : 0;
  const mine = storesIn(st, sel), next = nextTown(st, sel), list = sel === HOME_REGION ? [HOME_TOWN, ...mine] : mine;
  const label = (t) => (t.id === HOME_TOWN.id ? '본점' : `${t.name}점`);
  const tell = (x) => { clearTimeout(noteT.current); setNote(x); noteT.current = setTimeout(() => setNote(null), 3500); };
  const poor = (p) => { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); tell(`${fmtWon(p + RESERVE - shopMoney())} 더 모으면 돼요 (시장 볼 돈 ${manWon(RESERVE)}은 남겨 둬요)`); };
  const goSpot = (id) => { setSpot(id); setPicking(false); setNote(null); sideRef.current?.scrollTo({ top: 0 }); };
  const pickRegion = (id) => {
    if (zoom && id === sel) return;
    audio.playPopSound(); setSel(id); setZoom(true); goSpot(id === HOME_REGION ? HOME_TOWN.id : (storesIn(st, id)[0] || { id: null }).id); say(VOICE.branchTap(REGION_BY_ID[id]));
  };
  const pickSpot = (t) => { audio.playPopSound(); setSel(t.region); setZoom(true); goSpot(t.id); say(t.id === HOME_TOWN.id ? VOICE.branchHome() : VOICE.branchSpot(t)); };
  const wholeMap = () => { audio.playPopSound(); setZoom(false); };
  const doOpen = () => {
    if (!next) return; if (!canPay(r.price)) { poor(r.price); return; } if (!pay(r.price)) return;
    const t = openBranch(sel); setSt(loadBranches()); setZoom(true); goSpot(t.id); audio.playFanfare(); say(VOICE.branchOpen(t)); setPicking(true);
  };
  const startPick = () => { if (!canPay(cost)) { poor(cost); return; } audio.playPopSound(); setPicking(true); };
  const doHire = (id) => { if (!store || staff.length >= STAFF_MAX || staff.includes(id)) return; if (!canPay(cost)) { poor(cost); return; } if (!pay(cost)) return; setSt(hireStaff(spot, id)); audio.playYum(); say(VOICE.branchHire(GUEST_BY_ID[id])); setPicking(false); };
  const opened = Object.keys(st.stores), income = minuteIncome(st);
  const isOpen = (id) => id === HOME_REGION || storesIn(st, id).length > 0;
  const key = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const pays = {}; Object.entries(paid.by).forEach(([id, w]) => { const q = TOWN_BY_ID[id].region; pays[q] = (pays[q] || 0) + w; });   // 전국 지도에서는 시·도마다 합쳐서
  const pins = [HOME_TOWN, ...opened.map(id => TOWN_BY_ID[id])].filter(t => !zoom || t.region === sel).sort((a, b) => (a.id === spot) - (b.id === spot) || a.at[1] - b.at[1]);
  const k = pins.length > 9 ? 0.82 : 1, off = zoom ? spread(next ? [...pins, next] : pins, px, k) : {};
  return (
    <div className="br">
      <div className="br-head">
        <h3>전국 유나마트</h3>
        <p>매장 {opened.length + 1}곳{income ? <>, 1분에 <b>{fmtWon(income)}</b>씩 벌어요</> : ''}</p>
        <span className="br-money"><img src="/room/thumb/ui_money.png" alt="가진 돈" />{fmtBig(money)}</span>
        <button onClick={onClose}>마트로 돌아가기</button>
      </div>
      <div className="br-body">
        <div className="br-mapbox">
          {zoom && <button className="br-whole" onClick={wholeMap}>전국 지도 보기</button>}
          <svg ref={svg} className="br-map" role="group" aria-label="우리나라 지도">
            {REGIONS.map(q => <path key={q.id} d={MAP[q.id]} className={`br-land${isOpen(q.id) ? ' is-open' : ''}${q.id === sel ? ' is-sel' : ''}${zoom && q.id !== sel ? ' is-far' : ''}`} onClick={() => pickRegion(q.id)} />)}
            <path d={MAP[sel]} className="br-edge" />
            <text x="513" y="134" className="br-isle">울릉도</text><circle cx="586" cy="138" r="2.6" className="br-dot" /><circle cx="590.5" cy="139.5" r="2" className="br-dot" /><text x="586" y="159" className="br-isle">독도</text>
            {!zoom && pins.map(t => <circle key={t.id} cx={t.at[0]} cy={t.at[1]} r={t.id === HOME_TOWN.id ? 4.6 : 3.4} className={`br-spot${t.id === HOME_TOWN.id ? ' is-home' : st.stores[t.id].staff.length ? '' : ' is-idle'}`} />)}
            {zoom && pins.map(t => <g key={t.id} className="br-true"><line x1={t.at[0]} y1={t.at[1]} x2={t.at[0] + off[t.id][0] * u} y2={t.at[1] + off[t.id][1] * u} /><circle cx={t.at[0]} cy={t.at[1]} r={4 * u} /></g>)}
            {!zoom && REGIONS.filter(q => q.at).map(q => <line key={q.id} x1={q.pin[0]} y1={q.pin[1]} x2={q.at[0]} y2={q.at[1]} className="br-line" />)}
            {!zoom && REGIONS.map(q => {
              const n = storesIn(st, q.id).length + (q.id === HOME_REGION ? 1 : 0);
              return <g key={q.id} transform={`translate(${q.pin[0]} ${q.pin[1]})`} className={`br-sign${n ? ' is-open' : ''}${q.id === sel ? ' is-sel' : ''}`} role="button" tabIndex={0} aria-label={`${q.full} 매장 ${n}곳`} onClick={() => pickRegion(q.id)} onKeyDown={key(() => pickRegion(q.id))}>
                <rect x="-26" y="-18" width="52" height="36" fill="transparent" />
                <rect x={n ? -25 : -18} y="-11" width={n ? 50 : 36} height="22" rx="11" className="br-plate" />
                <text x={n ? -7 : 0} y="5" className="br-name">{q.name}</text>
                {n > 0 && <><circle cx="14" r="8.5" className="br-num" /><text x="14" y="4.4" className="br-n">{n}</text></>}
                {pays[q.id] && <text key={paid.n} y="-15" className="br-paid">+{pays[q.id].toLocaleString('ko-KR')}</text>}
              </g>;
            })}
            {zoom && next && <g key={next.id} transform={`translate(${next.at[0] + off[next.id][0] * u} ${next.at[1] + off[next.id][1] * u}) scale(${u * k})`} className="br-next" role="button" tabIndex={0} aria-label={`${next.name}점 열기`} onClick={doOpen} onKeyDown={key(doOpen)}>
              <circle r="30" fill="transparent" /><circle r="19" className="br-ring" /><path d="M-8 0h16M0 -8v16" /><text y="37">{next.name}</text>
            </g>}
            {zoom && pins.map(t => {
              const v = st.stores[t.id], won = paid.by[t.id], main = t.id === HOME_TOWN.id;
              return <g key={t.id} transform={`translate(${t.at[0] + off[t.id][0] * u} ${t.at[1] + off[t.id][1] * u}) scale(${u * k})`} className={`br-pin${main ? ' is-home' : ''}${v && !v.staff.length ? ' is-idle' : ''}${t.id === spot ? ' is-sel' : ''}`} role="button" tabIndex={0} aria-label={`유나마트 ${label(t)}`} onClick={() => pickSpot(t)} onKeyDown={key(() => pickSpot(t))}>
                <g className="br-pop">
                  <rect x="-30" y="-46" width="60" height="70" fill="transparent" />
                  <path d="M-7 -11L0 0L7 -11z" className="br-tip" /><rect x="-17" y="-32" width="34" height="22" rx="4" className="br-wall" />
                  <path d="M-17 -41h34l4 11h-42z" className="br-awn" />{[-12, 0, 12].map(x => <path key={x} d={`M${x - 3} -41h6l1 11h-8z`} fill="#fff" />)}
                  {v ? [0, 1, 2].map(i => <circle key={i} cx={-10 + i * 10} cy="-20" r="3.6" className={i < v.staff.length ? 'br-st is-on' : 'br-st'} />) : <path d="M0 -27l2 4.2 4.6 .6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6z" className="br-star" />}
                  <text y="16" className="br-town">{label(t)}</text>
                </g>
                {won && <text key={paid.n} y="-46" className="br-paid">+{won.toLocaleString('ko-KR')}</text>}
              </g>;
            })}
          </svg>
        </div>
        <div className="br-side" ref={sideRef}>
          <StoreScene region={r} name={town ? label(town) : `${next.name}점`} home={home} staff={staff} open={!!town} drawGood={drawGood} />
          <h4>{r.full} {town ? label(town) : ''}</h4>
          {home ? <><p>유나가 일하는 첫 번째 마트예요. 지금 크기는 {MART_LV[lv].name}예요.</p>{lv < LV_MAX && <button className="br-go" onClick={onWide}>본점 넓히기 {manWon(MART_LV[lv + 1].price)}</button>}</>
            : !store ? <p>아직 매장이 없어요. 첫 매장은 {next.name}에 생겨요. 직원 한 명이 1분에 {fmtWon(staffRate(r))}씩 벌어요.</p>
              : <>
                <p>{staff.length ? `1분에 ${fmtWon(staffRate(r) * staff.length)}씩 벌어요. 지금까지 ${fmtWon(store.earned)} 벌었어요.` : '직원이 있어야 문을 열 수 있어요. 직원을 뽑아 주세요.'}</p>
                {staff.length < STAFF_MAX && !picking && <button className="br-go" onClick={startPick}>직원 뽑기 {manWon(cost)}</button>}
                {picking && staff.length < STAFF_MAX && <><h5>누구를 뽑을까요? ({manWon(cost)})</h5><div className="br-pick">{WORKERS.filter(id => !staff.includes(id)).map(id => <button key={id} onClick={() => doHire(id)}><Face id={id} /><span>{GUEST_BY_ID[id].name}</span></button>)}</div></>}
                {staff.length >= STAFF_MAX && <p className="br-full">직원이 모두 모였어요. 매장이 알아서 돌아가요.</p>}
              </>}
          {!picking && (next ? <button className={`br-go${store || home ? ' is-more' : ''}`} onClick={doOpen}>{next.name}점 열기 {manWon(r.price)}</button> : <p className="br-full">{r.full}에는 지점을 모두 열었어요.</p>)}
          {list.length > 1 && <><h5>{r.full} 매장 {list.length}곳</h5><div className="br-list">{list.map(t => { const v = st.stores[t.id]; return <button key={t.id} className={t.id === spot ? 'is-sel' : ''} aria-pressed={t.id === spot} onClick={() => pickSpot(t)}><span>{label(t)}</span>{v && <i aria-label={`직원 ${v.staff.length}명`}>{[0, 1, 2].map(i => <b key={i} className={i < v.staff.length ? 'is-on' : ''} />)}</i>}</button>; })}</div></>}
          {note && <div className="br-note" role="status">{note}</div>}
        </div>
      </div>
    </div>
  );
}
