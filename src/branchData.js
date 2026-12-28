// 🗺️ 유나마트 지점: 시·도마다 지점을 여러 개 열고(지명은 TOWNS 순서대로 저절로) 직원을 두면 알아서 돈을 번다. 화면은 BranchMap.jsx, 지도 그림은 koreaMap.json
// 저장: bps_branch_v1 { version: 2, last: 마지막으로 셈한 시각, stores: { '시도:지명': { staff: [직원 동물 id], lv: 매장 크기 1~4, earned, acc: 아직 천 원이 안 된 돈 } } }
//       (version 1 은 시·도마다 한 곳이라 열쇠가 시도 → 그 시·도의 첫 지명으로 옮긴다)
import { loadShop, saveShop, MART_LV } from './shopData.js';

// pin: 지도에서 간판 자리, at: 실제 위치(간판이 비켜 있을 때 선으로 잇는다), best: 잘 팔리는 물건(가게 그림에 쌓아 둔다)
export const HOME_REGION = 'gyeonggi';   // 본점
export const REGIONS = [
  { id: 'gyeonggi', name: '경기', full: '경기도', price: 5000000, pin: [228, 142], best: 'milk' },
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
// 시·도마다 지점이 생기는 순서와 자리 (지명 북위 동경). 사람이 많이 다니는 실제 번화가·역·관광지 이름
const TOWNS_RAW = {
  seoul: '강남역 37.498 127.028, 홍대입구 37.557 126.924, 명동 37.561 126.985, 잠실 37.513 127.100, 성수 37.545 127.056, 여의도 37.522 126.924, 신림 37.484 126.930, 노원역 37.655 127.061, 연신내 37.619 126.921, 천호 37.542 127.124, 목동 37.526 126.866',
  busan: '서면 35.158 129.059, 해운대 35.163 129.164, 남포동 35.098 129.035, 광안리 35.153 129.118, 동래 35.205 129.079, 덕천 35.210 129.005, 하단 35.106 128.967, 기장 35.245 129.215',
  daegu: '동성로 35.869 128.595, 수성못 35.828 128.616, 상인동 35.819 128.537, 칠곡지구 35.940 128.555, 성서 35.851 128.491, 안심 35.871 128.733',
  incheon: '구월동 37.445 126.702, 송도 37.393 126.639, 부평역 37.490 126.724, 청라 37.534 126.644, 영종도 37.493 126.546, 강화 37.747 126.488',
  gwangju: '충장로 35.149 126.916, 상무지구 35.153 126.850, 수완지구 35.191 126.822, 첨단지구 35.220 126.848, 송정역 35.138 126.791',
  daejeon: '둔산동 36.352 127.385, 은행동 36.328 127.427, 유성온천 36.354 127.341, 관저동 36.300 127.337, 신탄진 36.448 127.430',
  ulsan: '삼산동 35.539 129.338, 성남동 35.556 129.315, 무거동 35.545 129.260, 언양 35.566 129.124, 방어진 35.490 129.425',
  sejong: '나성동 36.486 127.258, 조치원역 36.601 127.296, 아름동 36.513 127.247',
  gyeonggi: '수원역 37.266 127.000, 판교 37.395 127.111, 일산 37.659 126.770, 동탄 37.201 127.073, 부천역 37.484 126.783, 의정부역 37.738 127.046, 평택역 36.991 127.085, 안산중앙역 37.316 126.838, 다산 37.624 127.150, 운정 37.715 126.765, 에버랜드 37.294 127.202, 이천 37.272 127.435, 포천 37.895 127.200, 안성 37.008 127.280, 여주 37.298 127.637, 양평 37.492 127.488, 가평 37.832 127.510',
  gangwon: '춘천명동 37.880 127.727, 경포대 37.795 128.890, 원주단계동 37.345 127.930, 속초해변 38.190 128.590, 묵호 37.550 129.105, 대관령 37.687 128.750, 정선시장 37.380 128.661, 황지 37.172 128.989, 홍천 37.697 127.889, 철원 38.147 127.313, 인제 38.070 128.171, 삼척 37.440 129.165',
  chungbuk: '청주성안길 36.635 127.489, 충주연수동 36.985 127.935, 제천역 37.128 128.206, 진천 36.855 127.436, 음성 36.940 127.691, 단양 36.985 128.366, 옥천 36.306 127.571, 보은 36.489 127.730, 괴산 36.815 127.787, 영동 36.175 127.783',
  chungnam: '천안터미널 36.820 127.156, 온양온천 36.781 127.003, 대천해변 36.310 126.525, 서산 36.785 126.450, 공주산성 36.463 127.125, 당진 36.890 126.646, 내포 36.659 126.673, 논산 36.187 127.099, 부여 36.276 126.910, 태안 36.746 126.298, 금산 36.109 127.488',
  jeonbuk: '전주한옥마을 35.815 127.153, 군산수송동 35.965 126.716, 익산영등동 35.958 126.975, 남원광한루 35.403 127.380, 정읍 35.570 126.856, 무주 36.007 127.661, 김제 35.804 126.881, 부안 35.732 126.734, 고창 35.436 126.702, 순창 35.374 127.138',
  jeonnam: '여수엑스포 34.753 127.740, 순천연향동 34.949 127.519, 목포평화광장 34.797 126.425, 광양중마동 34.941 127.696, 나주혁신도시 35.016 126.790, 담양 35.321 126.988, 해남 34.574 126.599, 고흥 34.611 127.285, 보성 34.771 127.080, 완도 34.311 126.755, 무안 34.990 126.482, 진도 34.487 126.264',
  gyeongbuk: '황리단길 35.838 129.210, 영일대 36.061 129.375, 안동옥동 36.563 128.700, 구미역 36.128 128.331, 울릉도 37.500 130.870, 영남대역 35.836 128.753, 김천 36.140 128.114, 영주 36.806 128.624, 울진 36.993 129.400, 상주 36.411 128.159, 문경새재 36.750 128.080, 영덕 36.415 129.366',
  gyeongnam: '창원상남동 35.222 128.682, 김해내외동 35.234 128.867, 진주중앙시장 35.195 128.084, 거제고현 34.888 128.622, 양산물금 35.309 129.005, 통영중앙시장 34.845 128.426, 밀양 35.504 128.747, 남해 34.838 127.892, 거창 35.687 127.910, 하동 35.067 127.751, 합천 35.567 128.166, 삼천포 34.935 128.070',
  jeju: '제주연동 33.489 126.493, 서귀포 33.254 126.560, 성산일출봉 33.455 126.920, 애월 33.460 126.325, 중문 33.256 126.412, 함덕 33.537 126.669'
};
// 북위·동경 → koreaMap.json 의 자리 (지도를 만들 때와 같은 식)
const spotAt = (lat, lon) => [(lon - 124.6) * 80.9, (38.62 - lat) * 100];
export const TOWNS = Object.fromEntries(Object.entries(TOWNS_RAW).map(([region, list]) => [region, list.split(', ').map(x => { const [name, lat, lon] = x.split(' '); return { id: `${region}:${name}`, region, name, at: spotAt(+lat, +lon) }; })]));
// 백화점은 큰 번화가부터, 지명 수의 절반까지 (id 끝에 #d)
const DEPTS = Object.fromEntries(Object.entries(TOWNS).map(([r, l]) => [r, l.slice(0, Math.ceil(l.length / 2)).map(t => ({ ...t, id: `${t.id}#d`, kind: 'dept', at: [t.at[0] + 2.5, t.at[1] - 2] }))]));
export const TOWN_BY_ID = Object.fromEntries([TOWNS, DEPTS].flatMap(o => Object.values(o).flat()).map(t => [t.id, t]));
export const HOME_TOWN = { id: 'home', region: HOME_REGION, name: '본점', at: spotAt(37.429, 126.988) };
const regionOf = (t) => REGION_BY_ID[t.region];
export const storesIn = (s, region) => [...TOWNS[region], ...DEPTS[region]].filter(t => s.stores[t.id]);
export const nextTown = (s, region, kind) => (kind === 'dept' ? DEPTS : TOWNS)[region].find(t => !s.stores[t.id]);   // 다음에 생길 지점 (모두 열었으면 undefined)
export const STAFF_MAX = 3;
// 가게 종류와 크기: look 생김새(martLook.js) · mul 버는 돈 배수 · cost 여는 값·넓히는 값 (시·도 값의 몇 배). 버는 돈은 한 단계에 1.8배쯤만 늘고 본전 뽑는 시간은 클수록 길다 (돈이 눈덩이처럼 불어나 살 것이 금방 동나지 않게)
export const STORE_LV = {
  mart: [null, ...MART_LV.slice(1).map((l, i) => ({ ...l, look: i + 1, mul: [1.3, 2.4, 4.4, 8][i], cost: [4, 8, 20, 50][i] }))],
  dept: [null, { name: 'YN백화점', type: '백화점', say: '와이엔 백화점', look: 5, mul: 10, cost: 200, mark: 1.5 }, { name: 'YN 팰리스', type: '고급 백화점', say: '와이엔 팰리스', look: 6, mul: 20, cost: 550, mark: 2 }]
};
// 백화점은 같은 물건도 더 비싸게 판다 (mark 배, 버는 돈도 그만큼). DEPT_SHOW = 매장 창에서 마트 값과 견주어 보여 줄 물건
export const DEPT_SHOW = ['sneakers', 'dressk', 'perfume'];
export const deptPrice = (won, lv) => Math.round(won * STORE_LV.dept[lv].mark / 1000) * 1000;
export const levelsOf = (t) => STORE_LV[t.kind || 'mart'];
export const openCost = (t) => regionOf(t).price * levelsOf(t)[1].cost;
export const growCost = (t, lv) => regionOf(t).price * levelsOf(t)[lv + 1].cost;   // lv = 지금 크기
export const hireCost = (t, n) => Math.round(regionOf(t).price * (t.kind === 'dept' ? 10 : 1) * [0.1, 0.15, 0.2][n] / 10000) * 10000;   // n = 지금 있는 직원 수
export const staffRate = (t, lv = 1) => Math.round(regionOf(t).price / 125 * levelsOf(t)[lv].mul * (levelsOf(t)[lv].mark || 1) / 100) * 100;   // 직원 한 명이 1분에 버는 돈
// 앱을 꺼 둔 동안에는 돈을 벌지 않는다: 켜고 나서 처음 셈할 때는 시각만 맞추고, 셈 사이가 OFF_GAP 보다 벌어지면(화면을 끔·다른 앱) 그동안은 건너뛴다. 월세(rentData.js)도 같다
export const OFF_GAP = 90000;
export const awake = (last, now, first) => (first || now < last || now - last > OFF_GAP ? 0 : now - last);

const KEY = 'bps_branch_v1';
export function loadBranches() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  const stores = {};
  if (s && (s.version === 1 || s.version === 2)) Object.entries(s.stores || {}).forEach(([key, v]) => {
    const id = s.version === 1 && TOWNS[key] ? TOWNS[key][0].id : key;
    if (TOWN_BY_ID[id]) stores[id] = { staff: (Array.isArray(v.staff) ? v.staff : []).slice(0, STAFF_MAX), lv: Math.max(1, Math.min(levelsOf(TOWN_BY_ID[id]).length - 1, Math.round(+v.lv) || 1)), earned: +v.earned || 0, acc: +v.acc || 0 };
  });
  return { version: 2, last: (s && +s.last) || Date.now(), stores };
}
const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } };
export const minuteIncome = (s) => Object.entries(s.stores).reduce((a, [id, v]) => a + staffRate(TOWN_BY_ID[id], v.lv) * v.staff.length, 0);
export function openBranch(region, kind) { const s = loadBranches(), t = nextTown(s, region, kind); if (!t) return null; s.stores[t.id] = { staff: [], lv: 1, earned: 0, acc: 0 }; save(s); return t; }   // 다음 지명으로 지점을 연다
export function growBranch(id) { settleBranches(); const s = loadBranches(), v = s.stores[id]; if (v && v.lv < levelsOf(TOWN_BY_ID[id]).length - 1) { v.lv += 1; save(s); } return s; }
export function hireStaff(id, guest) { settleBranches(); const s = loadBranches(), v = s.stores[id]; if (!v || v.staff.length >= STAFF_MAX || v.staff.includes(guest)) return s; v.staff.push(guest); save(s); return s; }

// 마지막 셈 뒤로 번 돈을 천 원 단위로 마트 돈에 넣는다. App 이 몇 초마다 부른다
let first = true;
export function settleBranches(now = Date.now()) {
  const s = loadBranches(), min = awake(s.last, now, first) / 60000, paid = {}; let sum = 0; first = false;
  Object.entries(s.stores).forEach(([id, v]) => {
    v.acc += staffRate(TOWN_BY_ID[id], v.lv) * v.staff.length * min;
    const won = Math.floor(v.acc / 1000) * 1000; if (won > 0) { v.acc -= won; v.earned += won; paid[id] = won; sum += won; }
  });
  s.last = now; save(s);
  if (!sum) return;
  const m = loadShop(); saveShop({ ...m, money: m.money + sum, earned: m.earned + sum });
  window.dispatchEvent(new CustomEvent('bps-branch', { detail: paid }));
}
