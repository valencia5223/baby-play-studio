// 🗺️ 유나마트 지점: 전국 시·도에 매장을 열고 직원을 두면 알아서 돈을 번다. 화면은 BranchMap.jsx, 지도 그림은 koreaMap.json
// 저장: bps_branch_v1 { version, last: 마지막으로 셈한 시각, stores: { 시도: { staff: [직원 동물 id], earned, acc: 아직 천 원이 안 된 돈 } } }
import { loadShop, saveShop } from './shopData.js';

// pin: 지도에서 간판 자리, at: 실제 위치(간판이 비켜 있을 때 선으로 잇는다), best: 잘 팔리는 물건(가게 그림에 쌓아 둔다)
export const HOME_REGION = 'gyeonggi';   // 본점
export const REGIONS = [
  { id: 'gyeonggi', name: '경기', full: '경기도', price: 0, pin: [228, 142], best: 'milk' },
  { id: 'sejong', name: '세종', full: '세종', price: 1000000, pin: [212, 196], best: 'strawberry' },
  { id: 'gangwon', name: '강원', full: '강원도', price: 1200000, pin: [300, 88], best: 'potato' },
  { id: 'chungbuk', name: '충북', full: '충청북도', price: 1300000, pin: [270, 186], best: 'apple' },
  { id: 'jeonbuk', name: '전북', full: '전라북도', price: 1500000, pin: [206, 294], best: 'rice' },
  { id: 'chungnam', name: '충남', full: '충청남도', price: 1600000, pin: [156, 214], best: 'tomato' },
  { id: 'jeonnam', name: '전남', full: '전라남도', price: 1800000, pin: [207, 386], best: 'onion' },
  { id: 'gyeongbuk', name: '경북', full: '경상북도', price: 2000000, pin: [338, 216], best: 'grape' },
  { id: 'gyeongnam', name: '경남', full: '경상남도', price: 2300000, pin: [288, 340], best: 'carrot' },
  { id: 'jeju', name: '제주', full: '제주도', price: 2600000, pin: [158, 518], best: 'orange' },
  { id: 'gwangju', name: '광주', full: '광주', price: 3000000, pin: [152, 340], at: [182, 346], best: 'watermelon' },
  { id: 'daejeon', name: '대전', full: '대전', price: 3500000, pin: [232, 243], best: 'cookie' },
  { id: 'ulsan', name: '울산', full: '울산', price: 4000000, pin: [418, 304], at: [376, 307], best: 'meat' },
  { id: 'daegu', name: '대구', full: '대구', price: 4500000, pin: [321, 277], best: 'cupnoodle' },
  { id: 'incheon', name: '인천', full: '인천', price: 5500000, pin: [122, 118], at: [168, 116], best: 'shrimpsnack' },
  { id: 'busan', name: '부산', full: '부산', price: 7000000, pin: [386, 364], at: [360, 344], best: 'fish' },
  { id: 'seoul', name: '서울', full: '서울', price: 10000000, pin: [180, 72], at: [193, 106], best: 'bear' }
];
export const REGION_BY_ID = Object.fromEntries(REGIONS.map(r => [r.id, r]));
export const STAFF_MAX = 3;
export const hireCost = (r, n) => Math.round(r.price * [0.1, 0.15, 0.2][n] / 10000) * 10000;   // n = 지금 있는 직원 수
export const staffRate = (r) => Math.round(r.price / 500 / 100) * 100;                            // 직원 한 명이 1분에 버는 돈
export const AWAY_MAX = 60 * 60 * 1000;   // 앱을 꺼 둔 동안은 1시간어치까지만

const KEY = 'bps_branch_v1';
export function loadBranches() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  const stores = {};
  if (s && s.version === 1) Object.entries(s.stores || {}).forEach(([id, v]) => { if (REGION_BY_ID[id] && id !== HOME_REGION) stores[id] = { staff: (Array.isArray(v.staff) ? v.staff : []).slice(0, STAFF_MAX), earned: +v.earned || 0, acc: +v.acc || 0 }; });
  return { version: 1, last: (s && +s.last) || Date.now(), stores };
}
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } };
export const minuteIncome = (s) => Object.entries(s.stores).reduce((a, [id, v]) => a + staffRate(REGION_BY_ID[id]) * v.staff.length, 0);
export function openBranch(id) { const s = loadBranches(); if (s.stores[id]) return s; s.stores[id] = { staff: [], earned: 0, acc: 0 }; save(s); return s; }
export function hireStaff(id, guest) { settleBranches(); const s = loadBranches(), v = s.stores[id]; if (!v || v.staff.length >= STAFF_MAX || v.staff.includes(guest)) return s; v.staff.push(guest); save(s); return s; }

// 마지막 셈 뒤로 번 돈을 천 원 단위로 마트 돈에 넣는다. App 이 몇 초마다 부르고, 앱을 다시 켜면 그동안 번 돈이 한꺼번에 들어온다
let away = 0;
export const takeAway = () => { const a = away; away = 0; return a; };   // 자리를 비운 동안 번 돈 (한 번만 알려 준다)
export function settleBranches(now = Date.now()) {
  const s = loadBranches(), gap = Math.max(0, now - s.last), min = Math.min(gap, AWAY_MAX) / 60000, paid = {}; let sum = 0;
  Object.entries(s.stores).forEach(([id, v]) => {
    v.acc += staffRate(REGION_BY_ID[id]) * v.staff.length * min;
    const won = Math.floor(v.acc / 1000) * 1000; if (won > 0) { v.acc -= won; v.earned += won; paid[id] = won; sum += won; }
  });
  s.last = now; save(s);
  if (!sum) return;
  if (gap > 90000) away += sum;
  const m = loadShop(); saveShop({ ...m, money: m.money + sum, earned: m.earned + sum });
  window.dispatchEvent(new CustomEvent('bps-branch', { detail: paid }));
}
