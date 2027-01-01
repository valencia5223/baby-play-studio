// 🗺️ 유나마트 전국 지점: 우리나라 지도에서 시·도를 누르면 그곳이 크게 보이고 → 지점을 열 때마다 그 지역 지명으로 하나씩 생기고 → 동물 직원을 뽑으면 알아서 장사한다 (규칙·저장은 branchData.js)
import React, { useEffect, useRef, useState } from 'react';
import MAP from './koreaMap.json';
import { REGIONS, REGION_BY_ID, HOME_REGION, HOME_TOWN, TOWN_BY_ID, TOWNS, storesIn, nextTown, STAFF_MAX, levelsOf, DEPT_SHOW, deptPrice, openCost, growCost, growBranch, hireCost, staffRate, minuteIncome, loadBranches, openBranch, hireStaff } from './branchData.js';
import { KITCHEN_GUESTS, GUEST_BY_ID } from './kitchenData.js';
import { GUEST_FN } from './KitchenGame.jsx';
import { drawYunaClerk } from './DanceGame.jsx';
import { fmtWon, fmtBig, MART_LV, LV_MAX, PRICE } from './shopData.js';
import { canPay, pay, RESERVE, shopMoney } from './roomData.js';
import { VOICE } from './voiceLines.js';
import LvPic, { LvShop } from './LvPic.jsx';
import { paintBranchBig, paintDept, branchFront } from './martBig.js';
import { LOOK, paintShell, hazard, planks } from './martLook.js';
import OpeningShow from './OpeningShow.jsx';
import { seasonOf } from './season.js';
import { garland, propSprite, drift } from './seasonArt.js';
import './branch.css';

const JUA = "'Paperlogy', sans-serif";
const WORKERS = KITCHEN_GUESTS.filter(g => !g.party).map(g => g.id);
// 짧은 돈: 1,500,000 → 150만 원
const manWon = (n) => (n >= 1e8 ? fmtBig(n) : n % 10000 ? fmtWon(n) : `${(n / 10000).toLocaleString('ko-KR')}만 원`);
const box = (c, x, y, w, h, r, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

function Face({ id, size = 64 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, d = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.height = Math.round(size * d);
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, size, size); c.translate(size / 2, size * 0.97); GUEST_FN[id](c, size * 0.8, 0, true, 0);
  }, [id, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} />;
}

function Good({ id, drawGood }) {
  const ref = useRef(null);
  useEffect(() => { const cv = ref.current, d = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.height = 56 * d; const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); drawGood(c, id, 28, 28, 23); }, [id, drawGood]);
  return <canvas ref={ref} aria-hidden="true" />;
}
// 매장 안 그림: 진열대·계산대, 직원과 장 보는 손님. lv = 매장 크기
// 매장 안 (안 움직이는 것): 크기마다 다른 가게
function paintInside(c, W, H, lv, name, best, drawGood) {
  paintShell(c, { W, H, ceil: H * 0.045, fasc: H * 0.19, fy: H * 0.72, unit: W, mids: [W / 2], tail: name, tw: W * 0.9, logoH: H * 0.135, logoY: H * 0.08 }, lv);
  const MIX = lv > 2 ? ['milk', 'ramen', 'apple', 'cookie', 'bear', 'tissue'] : ['milk', 'ramen', 'apple'], pick = (k) => (k % 3 === 1 ? best : MIX[k % MIX.length]);
  const row = (x0, w, y, h, n, g, back, lip) => { box(c, x0, y, w, h, 3, back); c.fillStyle = lip; c.fillRect(x0, y + h * 0.86, w, h * 0.14); for (let k = 0; k < n; k++) drawGood(c, g(k), x0 + w * (k + 0.5) / n, y + h * 0.5, Math.min(h * 0.34, w / n * 0.42)); };
  if (lv === 1) {   // 나무 진열대와 창문
    box(c, W * 0.04, H * 0.24, W * 0.62, H * 0.46, 4, '#94602f'); [0, 1].forEach(i => row(W * 0.055, W * 0.59, H * (0.26 + i * 0.215), H * 0.2, 6, (k) => (i ? best : pick(k)), '#fbf0d9', '#c08a52'));
    box(c, W * 0.71, H * 0.25, W * 0.25, H * 0.32, 5, '#94602f'); box(c, W * 0.725, H * 0.27, W * 0.22, H * 0.28, 3, '#a9dcf7'); c.save(); c.beginPath(); c.rect(W * 0.725, H * 0.27, W * 0.22, H * 0.28); c.clip(); c.fillStyle = '#7cc47f'; [[0.75, 0.56, 0.08], [0.9, 0.57, 0.1]].forEach(([x, y, r]) => { c.beginPath(); c.arc(W * x, H * y, H * r, 0, 7); c.fill(); }); c.fillStyle = '#ffd766'; c.beginPath(); c.arc(W * 0.9, H * 0.34, H * 0.04, 0, 7); c.fill(); c.restore(); c.fillStyle = '#94602f'; c.fillRect(W * 0.83, H * 0.27, W * 0.01, H * 0.28); planks(c, W * 0.7, H * 0.59, W * 0.27, H * 0.13, 8); [0.74, 0.81, 0.88, 0.94].forEach(x => drawGood(c, best, W * x, H * 0.575, H * 0.045));
  } else if (lv === 2) {   // 창고 선반: 상자·포대가 천장까지
    [0, 1, 2].forEach(b => { const x0 = W * (0.03 + b * 0.32), w = W * 0.3; [0, 1, 2].forEach(r => { const y = H * (0.36 + r * 0.17), h = H * 0.14; c.fillStyle = 'rgba(40,55,75,0.16)'; c.fillRect(x0, y - h, w, h);
      if ((b + r) % 3 === 1) for (let k = 0; k < 4; k++) drawGood(c, r % 2 ? 'rice' : best, x0 + w * (k + 0.5) / 4, y - h * 0.4, h * 0.38); else [[0, 0.32, 0.8], [0.34, 0.3, 0.62], [0.67, 0.31, 0.86]].forEach(([x, bw, bh], q) => { const X = x0 + w * (x + 0.01); box(c, X, y - h * bh, w * bw, h * bh, 2, ['#c89a63', '#d8ae78', '#b98146'][(q + r) % 3]); c.fillStyle = 'rgba(255,240,205,0.75)'; c.fillRect(X + w * bw * 0.4, y - h * bh, w * bw * 0.2, h * bh); });
      c.fillStyle = '#ee7a1f'; c.fillRect(x0, y, w, H * 0.022); }); c.fillStyle = '#1f55a8'; [x0 - W * 0.007, x0 + w - W * 0.007].forEach(x => c.fillRect(x, H * 0.21, W * 0.014, H * 0.53)); });
  } else if (lv < 5) paintBranchBig(c, W, H, lv, pick, drawGood); else paintDept(c, W, H, lv, LOOK[lv], drawGood);
}
// 식자재마트 지게차 (f = 보는 쪽)
function forklift(c, x, y, s, f) {
  c.save(); c.translate(x, y); c.scale(s * f, s); box(c, -0.75, -0.62, 0.95, 0.5, 0.1, '#ffb81f'); c.strokeStyle = '#2a3038'; c.lineWidth = 0.07; c.beginPath(); c.moveTo(-0.6, -0.6); c.lineTo(-0.5, -1.25); c.lineTo(0.02, -1.25); c.lineTo(0.16, -0.6); c.stroke(); c.save(); c.translate(-0.24, -0.52); c.scale(1 / s, 1 / s); GUEST_FN.bear(c, s * 0.62, 0, false, 0); c.restore(); box(c, 0.28, -1.3, 0.08, 1.25, 0.02, '#4b5665'); box(c, 0.34, -0.2, 0.7, 0.07, 0.02, '#4b5665'); box(c, 0.42, -0.72, 0.56, 0.52, 0.04, '#c89a63'); c.fillStyle = '#e8cfa2'; c.fillRect(0.64, -0.72, 0.12, 0.52); [-0.5, 0.05].forEach(k => { c.fillStyle = '#2a3038'; c.beginPath(); c.arc(k, -0.08, 0.17, 0, 7); c.fill(); c.fillStyle = '#d5dbe2'; c.beginPath(); c.arc(k, -0.08, 0.07, 0, 7); c.fill(); }); c.restore();
}
// 직원 계산대 (lv 0 = 빈자리)
function deskOf(c, x, y, w, h, lv) {
  if (!lv) { box(c, x, y, w, h + 6, 6, '#aeb8c6'); return; }
  if (lv === 1) { planks(c, x, y, w, h, 5); box(c, x - 2, y, w + 4, h * 0.24, 3, '#8a5a30'); return; }
  box(c, x, y, w, h + 6, 5, LOOK[lv].brand); if (lv === 2) hazard(c, x, y + h * 0.2, w, h * 0.26); else { c.fillStyle = LOOK[lv].sun; c.fillRect(x, y + h * 0.24, w, h * (lv > 3 ? 0.1 : 0.2)); }
}
function StoreScene({ region, title, name, home, lv, staff, open, drawGood }) {
  const ref = useRef(null), sig = staff.join(',');
  useEffect(() => {
    const cv = ref.current; let raf = 0, last = 0, W = 0, H = 0, still = null;
    const paint = (now) => {
      raf = requestAnimationFrame(paint); if (now - last < 80) return; last = now;
      const d = Math.min(window.devicePixelRatio || 1, 2), t = now / 1000; W = cv.clientWidth; H = cv.clientHeight; if (!W) return;
      if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      if (open) {   // 안 움직이는 것은 한 번 그려 두고 복사한다
        const key = `${W}x${H}x${d}|${document.fonts ? document.fonts.check("20px 'Paperlogy'") : 1}`;
        if (!still || still.key !== key) { const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; const k = s.getContext('2d'); k.scale(d, d); paintInside(k, W, H, lv, name, region.best, drawGood); garland(k, seasonOf(), 0, W, H * 0.012, H * 0.017, [[W / 2, W * 0.27]]); still = { key, cv: s }; }
        c.drawImage(still.cv, 0, 0, W, H);
      } else { box(c, 0, 0, W, H, 0, '#dfe5ec'); box(c, 0, H * 0.72, W, H * 0.28, 0, '#cbd3dc'); box(c, 0, 0, W, H * 0.17, 0, '#8a96a8'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `${H * 0.105}px ${JUA}`; c.fillText(`유나마트 ${name}`, W / 2, H * 0.09); }
      if (!open) {   // 아직 닫힌 가게: 셔터
        box(c, W * 0.1, H * 0.23, W * 0.8, H * 0.66, 6, '#b7c1ce'); c.strokeStyle = '#a2adbc'; c.lineWidth = 2; for (let y = H * 0.29; y < H * 0.87; y += H * 0.06) { c.beginPath(); c.moveTo(W * 0.1, y); c.lineTo(W * 0.9, y); c.stroke(); }
        box(c, W * 0.29, H * 0.44, W * 0.42, H * 0.2, 10, '#fff'); c.fillStyle = '#1e2b4a'; c.font = `${H * 0.1}px ${JUA}`; c.fillText('준비 중', W / 2, H * 0.545); return;
      }
      const walker = (i, y, S, T, a = 0, b = 1) => { const p = t * 1.6 + i * 5.3, k = (p % T) / T, back = i % 2 && lv > 2, x = W * (a - 0.12 + (back ? 1 - k : k) * (b - a + 0.24)), id = WORKERS[(Math.floor(p / T) * 7 + i * 5 + name.charCodeAt(0)) % WORKERS.length]; c.save(); c.translate(x, y - Math.abs(Math.sin(t * 7 + i)) * S * 0.06); GUEST_FN[id](c, S, t, true, 0); c.restore(); };
      const busy = staff.length || home;
      if (lv === 2) { const T = 16, k = (t % T) / T, back = k > 0.5, x = back ? 1.15 - (k - 0.5) * 2.6 : -0.15 + k * 2.6; if (busy) forklift(c, W * x, H * 0.8, H * 0.2, back ? -1 : 1); }
      if (lv > 3) branchFront(c, W, H, lv, t, busy ? walker : () => {}, LOOK[lv]);
      if (busy) for (let i = 0; i < [0, 1, 3, 5, 6, 3, 4][lv]; i++) walker(i, H * ((lv > 4 ? 0.82 : 0.8) + (i > 1 ? 0.03 : 0)), H * (lv > 4 ? 0.165 : lv > 3 ? 0.2 : lv > 2 ? 0.25 : 0.3), 9 + i * 2.5);
      const n = home ? 1 : STAFF_MAX, big = [0, 1, 0.8, 0.66, 0.6, 0.5, 0.5][lv];   // 매장이 클수록 직원이 작아 보인다
      for (let i = 0; i < n; i++) {
        const x = W * (home ? 0.5 : 0.2 + i * 0.3), id = staff[i];
        c.save(); c.translate(x, H * 0.97);
        if (home) drawYunaClerk(c, H * 0.6 * (0.5 + big / 2), t, { wave: t % 5 < 1.6 });
        else if (id) { const w = Math.sin(t * 3 + i * 2); c.translate(0, -Math.abs(w) * H * 0.012); GUEST_FN[id](c, H * 0.44 * big, t, Math.sin(t * 0.8 + i * 2) > 0.5, 0); }
        else { c.setLineDash([5, 5]); c.strokeStyle = '#7f8ca3'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -H * 0.24, H * 0.095, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#5a6782'; c.font = `${H * 0.13}px ${JUA}`; c.fillText('+', 0, -H * 0.235); }
        c.restore();
        const cw = W * 0.26 * (home ? 1 : big), ct = H * (0.97 - 0.11 * (home ? 1 : big)); deskOf(c, x - cw / 2, ct, cw, H - ct, id || home ? lv : 0);
      }
      const se = seasonOf(); propSprite(c, se, W * 0.05, H * 0.995, H * 0.26); drift(c, se, 0, W, H * 0.19, H * 0.5, H * 0.013, t, 9);
    };
    raf = requestAnimationFrame(paint); return () => cancelAnimationFrame(raf);
  }, [region, title, name, lv, sig, open]);   // eslint-disable-line react-hooks/exhaustive-deps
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
  const b = list.map(t => ({ id: t.id, x: t.at[0] * px, y: t.at[1] * px, w: Math.max(62, (t.name.length + 1) * 15 + 6) * k, h: 84 * k })), o = b.map(q => [q.x, q.y]);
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
  const [show, setShow] = useState(null);           // 개업식 { lv, tail, then }
  const growRef = useRef(null);
  const [grow, setGrow] = useState(false);          // 매장을 넓힐지 묻는 중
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
  const r = REGION_BY_ID[sel], home = spot === HOME_TOWN.id, town = home ? HOME_TOWN : TOWN_BY_ID[spot], store = st.stores[spot], staff = store ? store.staff : [], slv = store ? store.lv : 1, cost = store && staff.length < STAFF_MAX ? hireCost(town, staff.length) : 0;
  const mine = storesIn(st, sel), next = nextTown(st, sel), nextD = nextTown(st, sel, 'dept'), list = sel === HOME_REGION ? [HOME_TOWN, ...mine] : mine;
  const label = (t) => (t.id === HOME_TOWN.id ? '본점' : `${t.name}점`);
  const lvOf = (t) => (t.id === HOME_TOWN.id ? lv : (st.stores[t.id] || { lv: 1 }).lv), brand = (t) => levelsOf(t)[lvOf(t)].name, lookOf = (t) => levelsOf(t)[lvOf(t)].look;
  const levels = town ? levelsOf(town) : null, big = levels ? levels[slv + 1] : null;   // big = 다음 크기 (다 컸으면 undefined)
  const tell = (x) => { clearTimeout(noteT.current); setNote(x); noteT.current = setTimeout(() => setNote(null), 3500); };
  const poor = (p) => { audio.playFreq(220, 'triangle', 0.18, 0.35); say(VOICE.shopNoMoney()); tell(`${fmtWon(p + RESERVE - shopMoney())} 더 모으면 돼요 (시장 볼 돈 ${manWon(RESERVE)}은 남겨 둬요)`); };
  const goSpot = (id) => { setSpot(id); setPicking(false); setGrow(false); setNote(null); sideRef.current?.scrollTo({ top: 0 }); };
  const pickRegion = (id) => {
    if (zoom && id === sel) return;
    audio.playPopSound(); setSel(id); setZoom(true); goSpot(id === HOME_REGION ? HOME_TOWN.id : (storesIn(st, id)[0] || { id: null }).id); say(VOICE.branchTap(REGION_BY_ID[id]));
  };
  const pickSpot = (t) => { audio.playPopSound(); setSel(t.region); setZoom(true); goSpot(t.id); say(t.id === HOME_TOWN.id ? VOICE.branchHome() : VOICE.branchSpot(t)); };
  const wholeMap = () => { audio.playPopSound(); setZoom(false); };
  const doOpen = (t0) => {
    const p = openCost(t0); if (!canPay(p)) { poor(p); return; } if (!pay(p)) return;
    const t = openBranch(sel, t0.kind); setSt(loadBranches()); setZoom(true); goSpot(t.id); setPicking(true); setShow({ lv: levelsOf(t)[1].look, tail: `${t.name}점`, then: () => say(VOICE.branchOpen(t)) });
  };
  useEffect(() => { if (grow && growRef.current) growRef.current.scrollIntoView({ block: 'nearest' }); }, [grow]);   // 버튼까지 보이게
  const askGrow = () => { const p = growCost(town, slv); if (!canPay(p)) { poor(p); return; } audio.playPopSound(); say(VOICE.branchGrowAsk()); setPicking(false); setGrow(true); };
  const doGrow = () => { if (!store || !big) return; const p = growCost(town, slv); if (!canPay(p)) { poor(p); return; } if (!pay(p)) return; setSt(growBranch(spot)); setGrow(false); if (growRef.current) growRef.current.closest('.br-side').scrollTo({ top: 0, behavior: 'smooth' });   // 새로 커진 매장을 보여 준다
    setShow({ lv: big.look, tail: label(town), then: () => say(VOICE.branchGrow(big)) }); };
  const startPick = () => { if (!canPay(cost)) { poor(cost); return; } audio.playPopSound(); setPicking(true); };
  const doHire = (id) => { if (!store || staff.length >= STAFF_MAX || staff.includes(id)) return; if (!canPay(cost)) { poor(cost); return; } if (!pay(cost)) return; setSt(hireStaff(spot, id)); audio.playYum(); say(VOICE.branchHire(GUEST_BY_ID[id])); setPicking(false); };
  const opened = Object.keys(st.stores), income = minuteIncome(st);
  const isOpen = (id) => id === HOME_REGION || storesIn(st, id).length > 0;
  const key = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const pays = {}; Object.entries(paid.by).forEach(([id, w]) => { const q = TOWN_BY_ID[id].region; pays[q] = (pays[q] || 0) + w; });   // 전국 지도에서는 시·도마다 합쳐서
  const pins = [HOME_TOWN, ...opened.map(id => TOWN_BY_ID[id])].filter(t => !zoom || t.region === sel).sort((a, b) => (a.id === spot) - (b.id === spot) || a.at[1] - b.at[1]);
  const k = pins.length > 9 ? 0.82 : 1, adds = zoom ? [next, nextD].filter(Boolean) : [], off = zoom ? spread([...pins, ...adds], px, k) : {}, depts = opened.filter(id => TOWN_BY_ID[id].kind).length;
  return (
    <div className="br">
      {show && <OpeningShow key={`${show.tail}${show.lv}`} lv={show.lv} tail={show.tail} audio={audio} say={say} drawGood={drawGood} onDone={() => { const f = show.then; setShow(null); f(); }} />}
      <div className="br-head">
        <h3>전국 매장</h3>
        <p>마트 {opened.length - depts + 1}곳{depts ? `, 백화점 ${depts}곳` : ''}{income ? <>, 1분에 <b>{fmtBig(income)}</b>씩 벌어요</> : ''}</p>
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
            {!zoom && pins.map(t => <circle key={t.id} cx={t.at[0]} cy={t.at[1]} r={t.id === HOME_TOWN.id ? 4.6 : 3.4} className={`br-spot${t.kind ? ' is-dept' : ''}${t.id === HOME_TOWN.id ? ' is-home' : st.stores[t.id].staff.length ? '' : ' is-idle'}`} />)}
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
            {adds.map(a => <g key={a.id} transform={`translate(${a.at[0] + off[a.id][0] * u} ${a.at[1] + off[a.id][1] * u}) scale(${u * k})`} className={`br-next${a.kind ? ' is-dept' : ''}`} role="button" tabIndex={0} aria-label={`${a.kind ? '백화점 ' : ''}${a.name}점 열기`} onClick={() => doOpen(a)} onKeyDown={key(() => doOpen(a))}>
              <circle r="30" fill="transparent" /><circle r="19" className="br-ring" /><path d="M-8 0h16M0 -8v16" /><text y="37">{a.kind ? '백화점' : a.name}</text>
            </g>)}
            {zoom && pins.map(t => {
              const v = st.stores[t.id], won = paid.by[t.id], main = t.id === HOME_TOWN.id;
              return <g key={t.id} transform={`translate(${t.at[0] + off[t.id][0] * u} ${t.at[1] + off[t.id][1] * u}) scale(${u * k})`} className={`br-pin${main ? ' is-home' : ''}${t.kind ? ' is-dept' : ''}${v && !v.staff.length ? ' is-idle' : ''}${t.id === spot ? ' is-sel' : ''}`} role="button" tabIndex={0} aria-label={`${brand(t)} ${label(t)}`} onClick={() => pickSpot(t)} onKeyDown={key(() => pickSpot(t))}>
                <g className="br-pop">
                  <rect x="-32" y="-68" width="64" height="92" fill="transparent" />
                  <path d="M-7 -11L0 0L7 -11z" className="br-tip" /><g transform="translate(-32 -66)"><LvShop lv={lookOf(t)} /></g><rect x="-18" y="-20" width="36" height="12" rx="6" className="br-crew" />
                  {v ? [0, 1, 2].map(i => <circle key={i} cx={-10 + i * 10} cy="-14" r="3.800" className={i < v.staff.length ? 'br-st is-on' : 'br-st'} />) : <path transform="translate(0 6)" d="M0 -27l2 4.2 4.600 .6-3.400 3.200.9 4.600-4.100-2.300-4.100 2.300.9-4.600-3.400-3.200 4.600-.6z" className="br-star" />}
                  <text y="16" className="br-town">{label(t)}</text>
                </g>
                {won && <text key={paid.n} y="-71" className="br-paid">+{won.toLocaleString('ko-KR')}</text>}
              </g>;
            })}
          </svg>
        </div>
        <div className="br-side" ref={sideRef}>
          <StoreScene region={r} title={town ? `${brand(town)} ${label(town)}` : ''} name={town ? label(town) : `${next.name}점`} home={home} lv={town ? lookOf(town) : 1} staff={staff} open={!!town} drawGood={drawGood} />
          <h4>{town ? `${brand(town)} ${label(town)}` : r.full}</h4>
          {town && <ol className={`br-steps is-${levels.length - 1}`} aria-label="가게 크기">{levels.slice(1).map((l, i) => { const now = lvOf(town); return <li key={l.name} className={i + 1 === now ? 'is-now' : i + 1 < now ? 'is-done' : ''} aria-current={i + 1 === now ? 'step' : undefined}><LvPic lv={l.look} /><span>{l.name}</span><small>{l.type}</small></li>; })}</ol>}
          {home ? <><p>유나가 일하는 첫 번째 마트예요.</p>{lv < LV_MAX && <button className="br-go" onClick={onWide}>{MART_LV[lv + 1].name}로 넓히기 {manWon(MART_LV[lv + 1].price)}</button>}</>
            : !store ? <p>아직 매장이 없어요. 첫 매장은 {next.name}에 생겨요. 직원 한 명이 1분에 {fmtBig(staffRate(next))}씩 벌어요.</p>
              : <>
                <p>{staff.length ? `1분에 ${fmtBig(staffRate(town, slv) * staff.length)}씩 벌어요. 지금까지 ${fmtBig(store.earned)} 벌었어요.` : '직원이 있어야 문을 열 수 있어요. 직원을 뽑아 주세요.'}</p>
                {town.kind && !picking && !grow && <button className="br-prices" onClick={() => { audio.playPopSound(); say(VOICE.deptPrice()); }}><h5>같은 물건도 백화점이 더 비싸요</h5><span>{DEPT_SHOW.map(id => <i key={id}><Good id={id} drawGood={drawGood} /><em>마트 {PRICE[id].sell.toLocaleString('ko-KR')}</em><b>{deptPrice(PRICE[id].sell, slv).toLocaleString('ko-KR')}원</b></i>)}</span></button>}
                {staff.length < STAFF_MAX && !picking && !grow && <button className="br-go" onClick={startPick}>직원 뽑기 {manWon(cost)}</button>}
                {picking && staff.length < STAFF_MAX && <><h5>누구를 뽑을까요? ({manWon(cost)})</h5><div className="br-pick">{WORKERS.filter(id => !staff.includes(id)).map(id => <button key={id} onClick={() => doHire(id)}><Face id={id} /><span>{GUEST_BY_ID[id].name}</span></button>)}</div></>}
                {staff.length >= STAFF_MAX && !big && <p className="br-full">직원이 모두 모였어요. 매장이 알아서 돌아가요.</p>}
                {big && !picking && !grow && <button className="br-go is-grow" onClick={askGrow}>{big.name}로 넓히기 {manWon(growCost(town, slv))}</button>}
                {grow && big && <div className="br-grow" ref={growRef}><h5>{big.name}로 넓힐까요?</h5><div className="br-from"><LvPic lv={levels[slv].look} /><i aria-hidden="true" /><LvPic lv={big.look} /></div>
                  <p>직원 한 명이 1분에 버는 돈<br />{fmtBig(staffRate(town, slv))}에서 <b>{fmtBig(staffRate(town, slv + 1))}</b></p>
                  <div><button onClick={() => { audio.playPopSound(); setGrow(false); }}>나중에</button><button className="is-ok" onClick={doGrow}>넓히기 {manWon(growCost(town, slv))}</button></div></div>}
              </>}
          {!picking && !grow && <div className="br-new">{[next, nextD].map((a, i) => (a ? <button key={a.id} className={i ? 'is-dept' : ''} onClick={() => doOpen(a)}><LvPic lv={levelsOf(a)[1].look} /><span>{i ? '백화점' : '마트'} 열기</span><b>{a.name}점</b><em>{manWon(openCost(a))}</em></button> : <p key={i} className="br-full">{i ? '백화점' : '마트'}를 모두 열었어요.</p>))}</div>}
          {list.length > 1 && [['마트', list.filter(t => !t.kind)], ['백화점', list.filter(t => t.kind)]].map(([n, l]) => l.length > 0 && <React.Fragment key={n}><h5>{r.full} {n} {l.length}곳</h5><div className="br-list">{l.map(t => { const v = st.stores[t.id]; return <button key={t.id} className={t.id === spot ? 'is-sel' : ''} aria-pressed={t.id === spot} onClick={() => pickSpot(t)}><span>{label(t)}</span>{v && <i aria-label={`직원 ${v.staff.length}명`}>{[0, 1, 2].map(i => <b key={i} className={i < v.staff.length ? 'is-on' : ''} />)}</i>}</button>; })}</div></React.Fragment>)}
          {note && <div className="br-note" role="status">{note}</div>}
        </div>
      </div>
    </div>
  );
}
