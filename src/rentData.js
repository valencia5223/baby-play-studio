// 🔑 유나의 방 세주기: 안 사는 집에 세입자를 들이면 한 달(놀이에서는 5분)마다 월세가 들어온다. 화면은 RoomGame.jsx 의 부동산
// 저장: bps_rent_v1 { version: 1, last: 마지막으로 셈한 시각, lets: { 집 id: { who: 친구 id, earned, ms: 이번 달 지난 시간 } } }
import { loadShop, saveShop } from './shopData.js';
import { awake } from './branchData.js';
import { HOME_BY_ID } from './roomData.js';
import { ANIMAL_FRIENDS, FRIEND_BY_ID } from './friendsData.js';

export const MONTH_MS = 5 * 60 * 1000;
export const RENT = { rooftop: 350000, studio: 550000, officetel: 800000, villa: 900000, aptic: 1100000, aptcj: 1200000, apt: 1300000, aptgp: 1350000, hanok: 2000000, house: 2500000, aptsd: 2900000, town: 3300000, tokyo: 3400000, apthg: 3600000, beach: 5000000, aptbw: 5600000, aptlct: 8500000, pent: 12000000 };
let first = true;   // 앱을 꺼 둔 동안은 월세 달력도 멈춘다 (전국 매장과 같게)
const KEY = 'bps_rent_v1';

export function loadRent() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  const lets = {};
  if (s && s.version === 1) Object.entries(s.lets || {}).forEach(([id, v]) => { if (HOME_BY_ID[id] && v && FRIEND_BY_ID[v.who]) lets[id] = { who: v.who, earned: +v.earned || 0, ms: +v.ms || 0 }; });
  return { version: 1, last: (s && +s.last) || Date.now(), lets };
}
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } };
export function letHome(id, who) { settleRent(); const s = loadRent(); s.lets[id] = { who, earned: 0, ms: 0 }; save(s); return s; }
export function endLet(id) { settleRent(); const s = loadRent(); delete s.lets[id]; save(s); return s; }
// 세 들어 살고 싶은 친구 셋 (이미 다른 집에 사는 친구는 빼고, 모두 살고 있으면 누구나)
export function applicants(s) {
  const busy = Object.values(s.lets).map(v => v.who), free = ANIMAL_FRIENDS.filter(f => !busy.includes(f.id)), a = [...(free.length ? free : ANIMAL_FRIENDS)];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, 3);
}
// App 이 몇 초마다 부른다. 한 달이 찬 집의 월세를 마트 돈에 넣는다
export function settleRent(now = Date.now()) {
  const s = loadRent(), gap = awake(s.last, now, first), paid = {}; let sum = 0; first = false;
  Object.entries(s.lets).forEach(([id, v]) => { v.ms += gap; const n = Math.floor(v.ms / MONTH_MS); if (n > 0) { v.ms -= n * MONTH_MS; const won = n * RENT[id]; v.earned += won; paid[id] = won; sum += won; } });
  s.last = now; save(s);
  if (!sum) return;
  const m = loadShop(); saveShop({ ...m, money: m.money + sum, earned: m.earned + sum });
  window.dispatchEvent(new CustomEvent('bps-rent', { detail: { sum, paid } }));
}
