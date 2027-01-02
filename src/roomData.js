// 🏠 유나의 방: 집·가구·벽지 목록과 저장 (RoomGame.jsx 화면, roomModels.js 3D 모형, 안내 문장은 voiceLines.js 의 VOICE.room*)
// 돈은 유나마트에서 번 돈(shopData.js 의 bps_shop_v1)을 그대로 쓴다
import { loadShop, saveShop, PRICE } from './shopData.js';
import { PET_BY_ID } from './friendsData.js';
import { tidyCloset } from './closetData.js';

// 값은 2026년 우리나라 시세에 맞춘 것 (집은 deal = 월세 보증금 · 전세 보증금 · 매매, 다달이 내는 월세는 없다)
// 집 이름에는 모두 지역을 붙인다. 아파트는 그 지역에 실제로 있는 단지이고 값도 2026년 실거래가 언저리 (사용자 요청)
// 집: 돈만 있으면 어떤 집이든 바로 살 수 있다(순서 없음). 비쌀수록 넓고 방이 많다. w·d·h = 크기(m), view = 창밖 사진(public/room/tex/view_*.jpg, 'city' 는 높은 층에서 내려다본 도시 그림)
// win: 창문 [벽 'b' 뒤 · 'l' 왼쪽, 가운데 위치, 너비, 바닥에서 높이, 창 높이] · size: 부동산에 보이는 넓이·방 · max: 놓을 수 있는 가구 수
// 바닥은 원점이 가운데(x: 왼→오, z: 뒤→앞). 벽 이름 b 뒤 · l 왼쪽 · f 앞 · r 오른쪽 (처음 화면에서는 b·l 이 뒤에 보인다)
// rooms: 문 달린 방 { r: [x0, z0, x1, z1], doors: [[방의 어느 벽, 문 가운데 위치]], floor: 바닥, out: 지붕 없는 마당·테라스·발코니(바깥벽이 낮은 담장이 됨) }
// div: 문 없이 나누기만 하는 벽 [x0, z0, x1, z1] · zones: 바닥만 다른 곳 [x0, z0, x1, z1, 바닥]
// kitchen: 부엌 [벽, 가운데, 너비] · island: 조리대 섬 [x, z, 너비] · wc: 변기+세면대 [벽, 가운데, 너비] · bath: 욕조+세면대 [벽, 가운데] (너비 2.2) 와 toilet: 변기 [x, z, 돌린 각도°]
// fireplace: 벽난로 [벽, 가운데] · pool: 수영장 [x, z, 너비, 깊이] · trees: 나무 [x, z] · door: 현관문 ['l', z]
// style: 'old' 구축(체리색 몰딩) · 'new' 신축(짙은 창틀·간접조명) · 부엌이 앞벽·오른쪽 벽이면 위 찬장 없이 낮게
// guests: 한 번에 놀러 올 수 있는 친구 수 · pets: 같이 사는 반려동물 수
// glass: 커튼 없는 큰 유리창 · lattice: 한옥 창살과 나무 기둥 · curtain·front·doors: 커튼·현관문·방문 색
// 아래에서 저절로 붙는 것: py 평수(마당은 빼고) · see 집 전체를 볼 때 물러나는 정도(작은 집은 작게, 큰 집은 크게 보이도록)
export const HOMES = [
  // 옥상에 마당이 딸린 단칸방
  { id: 'rooftop', name: '신림 옥탑방', deal: '월세 보증금', price: 3000000, guests: 2, pets: 2, size: '방 하나·옥상 마당', desc: '문을 열면 바로 옥상 마당이에요', w: 5.2, d: 3.4, h: 2.2, max: 22, floor: 'laminate', wall: 'brick', view: 'city', win: [['b', -2.0, 0.7, 0.9, 0.95], ['l', -0.55, 0.9, 0.9, 0.95]], door: ['l', 1.1],
    rooms: [{ r: [-0.2, -1.7, 1.1, -0.15], doors: [['f', 0.45]], floor: 'tile' }, { r: [1.1, -1.7, 2.6, 1.7], doors: [['l', 0.95]], floor: 'grass', out: true }], wc: ['b', 0.45, 1.2], kitchen: ['b', -0.82, 1.1], curtain: '#f7c9a8', front: '#e8967a', doors: ['#9cc9ec', '#ffd98a'] },
  // 현관 옆 부엌, 화장실은 왼쪽 구석
  { id: 'studio', name: '대전 원룸', deal: '월세 보증금', price: 10000000, guests: 2, pets: 2, size: '방 하나·화장실', desc: '들어서면 부엌, 안쪽은 아늑한 방', w: 5.2, d: 4.0, h: 2.3, max: 26, floor: 'laminate', wall: 'dot', view: 'urban_street_01', win: [['b', 0.9, 1.7, 0.85, 1.1]], door: ['l', 1.4],
    rooms: [{ r: [-2.6, -2.0, -1.2, -0.4], doors: [['r', -0.95]], floor: 'tile' }], zones: [[-2.6, -0.4, -1.5, 2.0, 'tile']], wc: ['b', -1.9, 1.25], kitchen: ['l', 0.25, 1.1], curtain: '#ffe08f', front: '#9ed6c6', doors: ['#f9b4c3'] },
  // 큰 창 앞 잠자리를 벽 하나로 나눈 1.5룸
  { id: 'officetel', name: '대구 오피스텔', deal: '전세 보증금', price: 60000000, guests: 2, pets: 3, size: '큰 창·잠자리 칸·화장실', desc: '창가에 잠자리 칸이 따로 있어요', w: 7.0, d: 4.7, h: 2.6, max: 30, floor: 'oak', wall: 'cream', view: 'city', win: [['b', -0.55, 1.1, 0.12, 2.2], ['b', 2.2, 2.0, 0.12, 2.2], ['l', -0.7, 1.4, 0.12, 2.2]], door: ['l', 1.65],
    rooms: [{ r: [-1.9, 0.85, 0.1, 2.35], doors: [['b', -0.9]], floor: 'tile' }], div: [[0.8, -2.35, 0.8, -0.35]], zones: [[0.8, -2.35, 3.5, -0.35, 'mat']], wc: ['f', -0.9, 1.5], kitchen: ['b', -2.55, 1.6], curtain: '#d5e3ee', front: '#7f93b8', doors: ['#ffd98a'] },
  // 방 둘이 대각선으로 마주 보는 집
  { id: 'villa', name: '부천 투룸 빌라', deal: '매매', price: 150000000, guests: 3, pets: 3, size: '방 둘·거실·부엌·화장실', desc: '방 둘이 거실을 사이에 두고 마주 봐요', w: 8.0, d: 5.6, h: 2.4, max: 36, floor: 'laminate', wall: 'stripe', view: 'stuttgart_suburbs', win: [['b', -2.65, 1.3, 0.85, 1.2], ['b', -0.2, 1.1, 0.85, 1.2], ['l', -1.6, 1.1, 0.85, 1.2], ['l', 0.65, 1.1, 0.85, 1.2]], door: ['l', 2.1],
    rooms: [{ r: [-4.0, -2.8, -1.3, -0.4], doors: [['f', -1.95]], floor: 'mat' }, { r: [1.3, 0.2, 4.0, 2.8], doors: [['l', 1.0]], floor: 'oak' }, { r: [2.5, -2.8, 4.0, -1.1], doors: [['f', 3.25]], floor: 'tile' }], wc: ['b', 3.25, 1.4], kitchen: ['b', 1.65, 1.5], curtain: '#f9bfca', front: '#9cc9ec', doors: ['#9ed6c6', '#ffd98a', '#f9b4c3'] },
  // ── 구축 아파트 (style 'old': 체리색 몰딩·나무 문틀·낮은 천장, 거실은 작고 방이 여럿, 앞에 긴 발코니) ──
  // 1996년 준공 전용 59㎡, 2026년 10월 2억 8,300만에 거래. 부엌이 따로 닫힌 방
  { id: 'aptic', name: '부평 부개주공3단지', deal: '매매', price: 280000000, guests: 3, pets: 3, size: '1996년 구축·방 셋·긴 발코니', desc: '부엌이 따로 있고 앞에 긴 발코니가 있어요', style: 'old', w: 10.4, d: 8.9, h: 2.3, max: 42, floor: 'laminate', wall: 'flower', view: 'urban_street_01', win: [['b', -3.7, 1.2, 0.9, 1.1], ['b', 3.8, 1.2, 0.9, 1.1], ['l', -3.0, 1.0, 0.9, 1.1], ['l', 1.7, 1.4, 0.9, 1.1]], door: ['l', -0.65],
    rooms: [{ r: [-5.2, -4.45, -2.2, -1.5], doors: [['f', -3.0]], floor: 'mat' }, { r: [-2.2, -4.45, -0.3, -2.0], doors: [['f', -1.2]], floor: 'tile' }, { r: [-0.3, -4.45, 2.4, -1.5], doors: [['f', 1.0]], floor: 'checker' }, { r: [2.4, -4.45, 5.2, -1.2], doors: [['f', 3.6]], floor: 'hearts' }, { r: [-5.2, 0.2, -1.8, 3.25], doors: [['b', -2.5]], floor: 'laminate' }, { r: [-5.2, 3.25, 5.2, 4.45], doors: [['b', -3.5], ['b', 1.7]], floor: 'tile', out: true }], wc: ['b', -1.25, 1.65], kitchen: ['b', 1.05, 2.4], curtain: '#ffe08f', front: '#7f9a86', doors: ['#d9a06c', '#d9a06c', '#d9a06c', '#d9a06c', '#d9a06c', '#eef3f6'] },
  // 2010년 준공 전용 84㎡, 2억 7천~3억 3천. 거실을 가운데 두고 방 넷이 모서리에
  { id: 'aptcj', name: '청주 사직 푸르지오캐슬', deal: '매매', price: 320000000, guests: 4, pets: 4, size: '2010년 준공·방 넷·발코니', desc: '가운데 거실을 방 넷이 둘러싸요', w: 12.4, d: 9.3, h: 2.45, max: 48, real: true, floor: 'laminate', wall: 'cream', view: 'apt', win: [['b', -4.6, 1.4, 0.85, 1.25], ['b', 4.8, 1.4, 0.85, 1.25], ['l', -2.9, 1.2, 0.85, 1.25], ['l', 2.9, 1.5, 0.85, 1.25]], door: ['l', 0.1],
    rooms: [{ r: [-6.2, -4.65, -3.0, -1.2], doors: [['f', -3.8]], floor: 'mat' }, { r: [-3.0, -4.65, -1.0, -2.2], doors: [['f', -1.9]], floor: 'tile' }, { r: [3.4, -4.65, 6.2, -1.6], doors: [['l', -2.4]], floor: 'hearts' }, { r: [-6.2, 1.3, -2.0, 4.65], doors: [['r', 2.0]], floor: 'oak' }, { r: [2.6, 0.9, 6.2, 4.65], doors: [['l', 1.7]], floor: 'oak' }, { r: [-2.0, 3.45, 2.6, 4.65], doors: [['b', 0.3]], floor: 'walnut', out: true }], wc: ['b', -2.0, 1.7], kitchen: ['b', 1.25, 2.6], curtain: '#f4ead8', front: '#7cb98f', doors: ['#ffd98a', '#9cc9ec', '#f9b4c3', '#9ed6c6', '#c9b8ee', '#ffffff'] },
  // 1995년 준공 전용 84㎡, 2026년 3억 7,000만에 거래. 폭이 좁고 안으로 긴 집
  { id: 'apt', name: '수원 권선 삼익1차', deal: '매매', price: 370000000, guests: 4, pets: 4, size: '1995년 구축·방 셋·긴 복도', desc: '긴 복도를 따라 방이 줄지어 있어요', style: 'old', w: 9.4, d: 12.4, h: 2.35, max: 50, floor: 'laminate', wall: 'stripe', view: 'stuttgart_suburbs', win: [['b', -3.2, 1.3, 0.9, 1.1], ['b', -0.35, 0.9, 0.9, 1.1], ['l', -4.7, 1.2, 0.9, 1.1], ['l', -1.8, 1.2, 0.9, 1.1], ['l', 3.2, 1.7, 0.9, 1.1]], door: ['l', 0.5],
    rooms: [{ r: [-4.7, -6.2, -1.6, -3.2], doors: [['r', -4.0]], floor: 'hearts' }, { r: [-4.7, -3.2, -1.6, -0.4], doors: [['r', -1.2]], floor: 'mat' }, { r: [2.2, -2.6, 4.7, -0.6], doors: [['l', -1.6]], floor: 'tile' }, { r: [-4.7, 1.4, -0.8, 5.0], doors: [['r', 2.2]], floor: 'laminate' }, { r: [-4.7, 5.0, 4.7, 6.2], doors: [['b', -2.6], ['b', 2.0]], floor: 'tile', out: true }], zones: [[0.3, -6.2, 4.7, -2.6, 'checker']], wc: ['r', -1.6, 1.8], kitchen: ['b', 2.4, 2.9], curtain: '#f9bfca', front: '#a5785a', doors: ['#d9a06c', '#d9a06c', '#d9a06c', '#d9a06c', '#eef3f6'] },
  // 1992년 준공 전용 51㎡, 2026년 10월 5억 7,500만에 거래. 복도식이라 현관이 집 뒤쪽
  { id: 'aptgp', name: '산본 한라주공4단지 2차', deal: '매매', price: 375000000, py: 25, guests: 4, pets: 4, size: '1992년 구축·방 둘·발코니', desc: '작지만 전철역과 산이 가까운 군포 집이에요', style: 'old', w: 8.8, d: 9.8, h: 2.3, max: 42, floor: 'laminate', wall: 'cream', view: 'garden', win: [['b', 3.65, 0.9, 0.9, 1.1], ['l', -0.8, 1.2, 0.9, 1.1], ['l', 2.0, 1.5, 0.9, 1.1]], door: ['l', -3.8],
    rooms: [{ r: [-2.2, -4.9, -0.2, -3.0], doors: [['f', -1.2]], floor: 'tile' }, { r: [-4.4, -1.9, -1.4, 0.3], doors: [['r', -0.9]], floor: 'mat' }, { r: [-4.4, 0.3, -0.2, 3.7], doors: [['r', 1.2]], floor: 'laminate' }, { r: [-4.4, 3.7, 4.4, 4.9], doors: [['b', -2.6], ['b', 2.2]], floor: 'tile', out: true }], zones: [[-0.2, -4.9, 4.4, -2.9, 'checker']], wc: ['b', -1.2, 1.7], kitchen: ['b', 1.6, 2.4], curtain: '#cfe6d2', front: '#6f8fae', doors: ['#d9a06c', '#d9a06c', '#d9a06c', '#eef3f6'] },
  // 가운데 마당을 ㄷ자로 둘러싼 한옥
  { id: 'hanok', name: '전주 기와 한옥', deal: '매매', price: 600000000, guests: 4, pets: 4, size: '방 셋·대청마루·안마당', desc: 'ㄷ자 집 가운데에 안마당이 있어요', w: 13.2, d: 9.6, h: 2.7, max: 54, floor: 'walnut', wall: 'cream', view: 'garden', win: [['b', -4.8, 1.6, 0.75, 1.4], ['b', -0.6, 2.8, 0.12, 2.1], ['l', -3.0, 1.6, 0.75, 1.4], ['l', 3.5, 1.5, 0.75, 1.4]], door: ['l', 0.5],
    rooms: [{ r: [-6.6, -4.8, -3.0, -1.2], doors: [['r', -2.0]], floor: 'oak' }, { r: [-6.6, 2.2, -2.2, 4.8], doors: [['b', -3.2]], floor: 'oak' }, { r: [2.6, 1.6, 6.6, 4.8], doors: [['b', 4.3]], floor: 'laminate' }, { r: [4.7, -4.8, 6.6, -2.6], doors: [['f', 5.65]], floor: 'tile' }, { r: [-2.2, 0.8, 2.6, 4.8], doors: [['b', 0.2]], floor: 'grass', out: true }], wc: ['b', 5.65, 1.7], kitchen: ['b', 3.35, 2.4], trees: [[1.7, 3.8]], lattice: true, front: '#7a4a2b', doors: ['#e8c9a0', '#e8c9a0', '#e8c9a0', '#9ed6c6', '#d9a877'] },
  // ㄱ자 집 + 넓은 앞마당
  { id: 'house', name: '양평 마당 있는 집', deal: '매매', price: 800000000, guests: 5, pets: 5, size: '방 둘·욕실·앞마당', desc: '벽난로 거실에서 초록 마당으로 나가요', w: 14.0, d: 10.2, h: 2.8, max: 58, real: true, floor: 'laminate', wall: 'planks', view: 'alps', win: [['b', -5.3, 1.6, 0.6, 1.7], ['b', 2.95, 1.3, 0.6, 1.7], ['l', -3.4, 1.6, 0.6, 1.7], ['l', 3.4, 1.7, 0.6, 1.7]], door: ['l', 0],
    rooms: [{ r: [-7.0, -5.1, -3.6, -1.6], doors: [['f', -4.5]], floor: 'mat' }, { r: [-3.6, -5.1, -0.9, -2.3], doors: [['f', -1.6]], floor: 'tile' }, { r: [-7.0, 1.6, -3.4, 5.1], doors: [['r', 2.4]], floor: 'oak' }, { r: [1.6, 0.9, 7.0, 5.1], doors: [['b', 4.2], ['l', 3.4]], floor: 'grass', out: true }], bath: ['b', -2.25], toilet: [-3.54, -3.25, 90], fireplace: ['b', 0.75], kitchen: ['b', 5.3, 2.6], trees: [[6.0, 4.1]], curtain: '#efe6d6', front: '#8fcbb9', doors: ['#f9b4c3', '#9cc9ec', '#ffd98a', '#ffffff'] },
  // ── 신축 아파트 (style 'new': 짙은 창틀의 통창·간접조명·높은 천장, 발코니 없이 넓힌 거실에 조리대 섬) ──
  // 2017년 준공 전용 84㎡, 2026년 9억 5천~10억 6천. 방·거실·방·방이 모두 창 쪽에 나란한 4베이
  { id: 'aptsd', name: '송도 더샵 퍼스트파크', deal: '매매', price: 1050000000, guests: 5, pets: 5, size: '2017년 신축·방 셋·드레스룸', desc: '방과 거실이 모두 창가에 나란히 있어요', style: 'new', w: 14.4, d: 8.0, h: 2.7, max: 56, floor: 'oak', wall: 'cream', view: 'city', win: [['b', -5.6, 2.2, 0.3, 2.1], ['b', -1.5, 4.5, 0.06, 2.45], ['b', 2.5, 2.1, 0.3, 2.1], ['b', 5.6, 2.3, 0.3, 2.1], ['l', -2.3, 1.8, 0.3, 2.1], ['l', 0.7, 1.4, 0.3, 2.1]], door: ['l', 2.7],
    rooms: [{ r: [-7.2, -4.0, -4.0, -0.6], doors: [['f', -4.7]], floor: 'mat' }, { r: [1.0, -4.0, 4.0, -0.6], doors: [['f', 1.8]], floor: 'hearts' }, { r: [4.0, -4.0, 7.2, -0.2], doors: [['f', 5.1]], floor: 'herring' }, { r: [2.0, 1.5, 4.6, 4.0], doors: [['b', 2.8]], floor: 'laminate' }, { r: [4.6, 1.2, 7.2, 4.0], doors: [['b', 5.6]], floor: 'tile' }], wc: ['r', 2.6, 1.9], kitchen: ['f', -1.5, 3.6], island: [-1.5, 1.75, 2.4], front: '#4d5a73', doors: ['#9cc9ec', '#ffd98a', '#f9b4c3', '#c9b8ee', '#9ed6c6'] },
  // 앞쪽에 방 셋이 나란히, 뒤쪽 구석은 테라스
  { id: 'town', name: '용인 타운하우스', deal: '매매', price: 1100000000, guests: 5, pets: 5, size: '방 셋·욕실·테라스', desc: '방 셋이 나란히, 뒤에는 비밀 테라스', w: 15.0, d: 10.6, h: 2.9, max: 62, real: true, floor: 'herring', wall: 'cream', view: 'maple', look: { H: 4.6, y: 0.75, x: -1.7, u: 0.5, l: 0.3, trees: true }, town: { bench: [2.2, 1.2] }, win: [['b', -1.7, 3.2, 0.12, 2.4], ['l', 0.1, 2.6, 0.12, 2.4]], door: ['l', 3.5],
    rooms: [{ r: [-7.5, -5.3, -4.0, -2.3], doors: [['r', -3.3]], floor: 'deck', out: true }, { r: [-3.7, 1.7, -0.4, 5.3], doors: [['b', -2.05]], floor: 'mat' }, { r: [-0.4, 1.7, 2.7, 5.3], doors: [['b', 1.15]], floor: 'hearts' }, { r: [2.7, 1.7, 7.5, 5.3], doors: [['b', 4.6]], floor: 'oak' }, { r: [4.7, -5.3, 7.5, -2.6], doors: [['f', 5.4]], floor: 'tile' }], bath: ['b', 6.1], toilet: [7.5, -3.6, -90], kitchen: ['b', 2.8, 2.8], island: [2.8, -2.8, 2.0], trees: [[-6.7, -4.5]], curtain: '#f4ead8', front: '#3c5468', doors: ['#ffffff', '#9ed6c6', '#f9b4c3', '#ffd98a', '#9cc9ec'] },
  // 전용 70㎡. 2026년 11월 도쿄 23구 중고 맨션 70㎡ 평균 1억 2,152만 엔(약 11억 5천만 원). 일본식(jp): 겐칸 턱 · 창호지 미닫이문이 달린 다다미방 · 도코노마 · 욕실과 화장실이 따로 · 좁은 베란다
  // jp: toko 도코노마 [x, 너비] · shoji 창호지를 단 창의 x · lamp 종이 등 [x, z] · pole 빨래 봉 [z, x0, x1] · ac 실외기 [x, z] / look: 창밖 사진 자리(높이 H·가운데 y, 창 x 에 사진의 u 가 오게)
  { id: 'tokyo', name: '도쿄 신주쿠 아파트', deal: '매매', price: 1150000000, guests: 4, pets: 4, size: '일본식·다다미방·베란다', desc: '창호지 문을 스르륵! 창밖에 후지산이 보여요', w: 9.2, d: 8.8, h: 2.4, max: 46, real: true, floor: 'laminate', wall: 'cream', view: 'tokyo', win: [['b', -2.25, 1.6, 0.45, 1.6], ['b', 0.25, 2.1, 0.12, 2.05], ['l', -2.5, 1.2, 0.85, 1.2], ['l', 2.1, 1.2, 0.85, 1.2]], door: ['l', 0.1],
    rooms: [{ r: [-4.6, -4.4, -1.2, -1.0], doors: [['r', -2.9, 1], ['r', -2.1, -1]], floor: 'tatami' }, { r: [2.6, -1.6, 4.6, 1.2], doors: [['l', -0.9]], floor: 'tile' }, { r: [2.6, 1.2, 4.6, 3.2], doors: [['l', 2.1]], floor: 'tile' }, { r: [-4.6, 1.0, -1.2, 3.2], doors: [['r', 1.7]], floor: 'oak' }, { r: [-4.6, 3.2, 4.6, 4.4], doors: [['b', 0.5]], floor: 'tile', out: true }], bath: ['r', -0.1], toilet: [4.6, 2.3, -90], kitchen: ['b', 3.1, 2.5], jp: { toko: [-3.95, 0.9], shoji: -2.25, lamp: [-1.45, -1.3], pole: [4.05, 1.7, 4.1], ac: [-3.6, 4.05] }, look: { H: 4.4, y: 0.2, x: 0.25, u: 0.38, l: 0.1 }, curtain: '#e4dccb', front: '#5a4636', doors: ['#e8c9a0', '#ffffff', '#ffffff', '#e8c9a0', '#ffffff'] },
  // 2022년 준공 전용 84㎡, 2026년 11억~13억. 모서리 거실의 두 면이 모두 통창
  { id: 'apthg', name: '군포 힐스테이트 금정역', deal: '매매', price: 1200000000, guests: 5, pets: 5, size: '2022년 신축·방 셋·모서리 통창', desc: '거실 두 면이 모두 유리창! 동네가 내려다보여요', style: 'new', w: 11.2, d: 10.0, h: 2.8, max: 58, floor: 'herring', wall: 'sky', view: 'city', win: [['b', -2.6, 5.0, 0.06, 2.6], ['b', 4.05, 2.2, 0.3, 2.2], ['l', -2.7, 4.0, 0.06, 2.6], ['l', 1.4, 1.5, 0.3, 2.2]], door: ['l', 3.8],
    rooms: [{ r: [2.4, -5.0, 5.6, -1.4], doors: [['l', -2.1]], floor: 'oak' }, { r: [2.4, -1.4, 5.6, 1.6], doors: [['l', -0.3]], floor: 'hearts' }, { r: [-5.6, 0.2, -2.4, 2.6], doors: [['r', 1.2]], floor: 'mat' }, { r: [2.9, 1.6, 5.6, 5.0], doors: [['l', 2.4]], floor: 'tile' }], wc: ['r', 3.5, 1.9], kitchen: ['f', 0.2, 3.4], island: [0.2, 2.5, 2.3], front: '#5c4f73', doors: ['#ffd98a', '#f9b4c3', '#9cc9ec', '#9ed6c6'] },
  // 바다 쪽 나무 데크에 수영장
  { id: 'beach', name: '제주 바닷가 별장', deal: '매매', price: 1800000000, guests: 6, pets: 6, size: '방 셋·욕실·수영장 데크', desc: '창밖은 바다, 데크에는 수영장!', w: 16.6, d: 12.4, h: 3.0, max: 64, real: true, floor: 'laminate', wall: 'planks', view: 'jeju', look: { H: 6.2, y: 0.9, x: -0.6, u: 0.76, l: 0.1, trees: true }, villa: { bench: [-1.3, 1.1], board: 1.5 }, isle: '#6d8a92', win: [['b', -6.4, 2.2, 0.06, 2.7], ['b', -1.0, 5.0, 0.06, 2.7], ['l', -4.4, 2.2, 0.06, 2.7], ['l', 4.2, 2.4, 0.06, 2.7]], door: ['l', 0],
    rooms: [{ r: [-8.3, -6.2, -4.4, -2.4], doors: [['r', -3.3]], floor: 'oak' }, { r: [5.3, -6.2, 8.3, -3.4], doors: [['f', 6.0]], floor: 'tile' }, { r: [4.9, -1.7, 8.3, 2.2], doors: [['l', -0.7]], floor: 'hearts' }, { r: [-8.3, 2.0, -2.8, 6.2], doors: [['b', -4.4]], floor: 'mat' }, { r: [-2.8, 2.2, 8.3, 6.2], doors: [['b', 0.6], ['b', 6.6]], floor: 'walnut', out: true }], bath: ['b', 6.8], toilet: [8.3, -4.5, -90], kitchen: ['b', 3.55, 2.7], island: [3.4, -3.5, 1.9], pool: [3.6, 4.4, 5.6, 2.6], trees: [[-1.9, 5.3]], glass: true, front: '#2f6f78', doors: ['#9cc9ec', '#ffd98a', '#f9b4c3', '#9ed6c6', '#ffffff'] },
  // 2023년 준공 59층 주상복합 전용 103㎡, 2025~2026년 16억~24억. 욕실 딸린 안방이 따로 떨어진 큰 거실 집
  { id: 'aptbw', name: '대구 수성범어W', deal: '매매', price: 2000000000, guests: 6, pets: 6, size: '2023년 신축·방 넷·안방 욕실', desc: '59층 높이! 커다란 거실 창으로 도시가 한눈에', style: 'new', w: 13.8, d: 9.8, h: 3.0, max: 62, floor: 'marble', wall: 'star', view: 'city', win: [['b', -5.0, 2.8, 0.06, 2.75], ['b', 0.2, 5.8, 0.06, 2.75], ['b', 5.2, 2.6, 0.06, 2.75], ['l', -3.0, 2.9, 0.06, 2.75]], door: ['l', 3.3],
    rooms: [{ r: [-6.9, -4.9, -3.0, -1.0], doors: [['r', -1.9]], floor: 'herring' }, { r: [-6.9, -1.0, -3.6, 1.7], doors: [['b', -4.4]], floor: 'tile' }, { r: [3.4, -4.9, 6.9, -1.5], doors: [['l', -2.4]], floor: 'hearts' }, { r: [3.4, -1.5, 6.9, 1.3], doors: [['l', -0.1]], floor: 'mat' }, { r: [3.4, 1.3, 6.9, 4.9], doors: [['l', 2.2]], floor: 'oak' }], bath: ['l', 0.35], toilet: [-3.66, 0.95, -90], kitchen: ['f', -0.6, 3.8], island: [-0.6, 2.2, 2.9], front: '#3f4a63', doors: ['#c9b8ee', '#9cc9ec', '#ffd98a', '#f9b4c3', '#9ed6c6'] },
  // 해운대 백사장 앞 101층 단지의 아파트, 전용 144㎡ 2026년 10월 31억. 바다 쪽이 통째로 유리인 큰 거실
  { id: 'aptlct', name: '해운대 엘시티 더샵', deal: '매매', price: 3100000000, guests: 6, pets: 6, size: '2019년 신축·방 넷·바다 통창', desc: '해운대 바다가 거실 창에 한가득!', style: 'new', w: 17.2, d: 11.2, h: 3.0, max: 64, real: true, floor: 'marble', wall: 'cream', view: 'haeundae', win: [['b', -6.4, 3.4, 0.06, 2.75], ['b', 0.2, 7.6, 0.06, 2.75], ['b', 6.6, 3.0, 0.06, 2.75], ['l', -3.6, 2.9, 0.06, 2.75]], door: ['l', 2.4],
    rooms: [{ r: [-8.6, -5.6, -4.2, -1.6], doors: [['r', -2.4]], floor: 'herring' }, { r: [-8.6, -1.6, -5.2, 1.2], doors: [['b', -6.1]], floor: 'tile' }, { r: [-8.6, 3.6, -4.8, 5.6], doors: [['b', -5.7]], floor: 'oak' }, { r: [4.6, -5.6, 8.6, -2.0], doors: [['l', -2.9]], floor: 'hearts' }, { r: [4.6, -2.0, 8.6, 1.6], doors: [['l', -0.2]], floor: 'mat' }, { r: [4.6, 1.6, 8.6, 5.6], doors: [['l', 2.6]], floor: 'oak' }], bath: ['l', -0.1], toilet: [-5.26, 0.5, -90], kitchen: ['f', 0, 4.0], island: [0, 2.6, 3.0], look: { H: 6.2, y: 1.0, x: 0.2, u: 0.36, l: 0.1 }, front: '#3f4a63', doors: ['#c9b8ee', '#9cc9ec', '#ffd98a', '#f9b4c3', '#9ed6c6', '#ffffff'] },
  // 한쪽을 통째로 두른 하늘 정원 + 실내 수영장
  { id: 'pent', name: '서울 펜트하우스', deal: '매매', price: 5000000000, guests: 6, pets: 6, size: '방 셋·실내 수영장·하늘 정원', desc: '실내 수영장에 하늘 정원까지! 도시가 한눈에', w: 18.0, d: 13.2, h: 3.1, max: 66, floor: 'marble', wall: 'star', view: 'city', glass: true, win: [['b', -6.8, 2.6, 0.06, 2.8], ['b', 4.2, 2.4, 0.06, 2.8], ['l', -4.4, 2.6, 0.06, 2.8], ['l', 4.4, 2.6, 0.06, 2.8]], door: ['l', 0],
    rooms: [{ r: [-9.0, -6.6, -4.6, -2.2], doors: [['f', -5.6]], floor: 'mat' }, { r: [-4.6, -6.6, -1.4, -3.7], doors: [['f', -2.2]], floor: 'tile' }, { r: [-9.0, 2.2, -3.6, 6.6], doors: [['b', -5.0]], floor: 'hearts' }, { r: [2.6, -2.2, 5.7, 1.2], doors: [['l', -0.4]], floor: 'laminate' }, { r: [5.7, -6.6, 9.0, 6.6], doors: [['l', -4.2], ['l', 4.6]], floor: 'grass', out: true }], bath: ['b', -3.0], toilet: [-4.54, -4.7, 90], kitchen: ['b', 1.0, 3.0], island: [1.0, -4.1, 2.2], pool: [1.2, 4.6, 5.2, 2.8], trees: [[8.0, -5.4], [8.0, 0.4], [8.0, 5.4]], front: '#c5b5ee', doors: ['#f9b4c3', '#9cc9ec', '#ffd98a', '#9ed6c6', '#ffffff'] }
];
{ const far = Math.hypot(18, 13.2); HOMES.forEach(h => {
  h.py = h.py || Math.round((h.w * h.d - h.rooms.filter(q => q.out).reduce((a, { r }) => a + (r[2] - r[0]) * (r[3] - r[1]), 0)) / 3.3);
  if (h.py >= 40) h.pets = Infinity;   // 40평부터는 반려동물을 마음껏 (사용자 요청)
  h.size = `${h.py}평, ${h.size}`.replace(/·/g, '·\u200b');   // 가운뎃점 뒤에서 줄이 바뀌게
  h.see = Math.pow(far / Math.hypot(h.w, h.d), 0.45);
}); }
// 집을 넓히기 전(저장에 size 2 가 없음) 크기. 예전에 놓은 가구를 새 크기에 맞춰 옮길 때 쓴다
const OLD = { rooftop: [4.4, 3.0], studio: [4.8, 3.2], officetel: [6.0, 4.0], villa: [7.1, 4.4], aptcj: [8.0, 4.8], aptic: [8.9, 5.2], apt: [9.8, 5.6], hanok: [10.6, 6.0], house: [10.4, 6.6], town: [11.6, 7.2], beach: [12.2, 7.8], pent: [13, 8.4] };
function regrow(id, items) {   // 가까이 모인 가구는 한 덩어리로: 벽에 붙은 덩어리는 그 벽을 따라가고, 나머지는 넓어진 만큼 벌어진다
  if (!OLD[id]) return items;
  const h = HOME_BY_ID[id], [w0, d0] = OLD[id], floor = items.filter(i => !i.side), out = items.map(i => ({ ...i })), set = new Map(out.map((o, k) => [items[k], o])), seen = new Set();
  out.forEach(o => { if (o.side === 'l' || o.side === 'r') o.z *= h.d / d0; else if (o.side) o.x *= h.w / w0; });
  const go = (vs, a0, a1) => { const lo = Math.min(...vs) + a0 / 2, hi = a0 / 2 - Math.max(...vs), mid = vs.reduce((a, b) => a + b, 0) / vs.length; return Math.min(lo, hi) < 1.1 ? (lo < hi ? -1 : 1) * (a1 - a0) / 2 : mid * (a1 / a0 - 1); };
  floor.forEach(i => {
    if (seen.has(i)) return; const g = [i]; seen.add(i);
    for (let k = 0; k < g.length; k++) floor.forEach(j => { if (!seen.has(j) && Math.hypot(j.x - g[k].x, j.z - g[k].z) < 1.0) { seen.add(j); g.push(j); } });
    const dx = go(g.map(q => q.x), w0, h.w), dz = go(g.map(q => q.z), d0, h.d); g.forEach(q => { const o = set.get(q); o.x += dx; o.z += dz; });
  });
  return out;
}
export const HOME_BY_ID = Object.fromEntries(HOMES.map(h => [h.id, h]));

// 가구·소품: 유나 나이에 맞춘 키즈 라인. 모형은 kidsFurniture.js 의 같은 id, model 이 있으면 public/room/models/<이름>.glb (Poly Haven)
// kind: floor(바닥) · rug(깔개, 위에 다른 것을 놓을 수 있음) · top(작은 소품, 탁자·침대 위에도 올라감) · wall(벽)
// surf: 위에 소품을 올릴 수 있는 높이(m, true = 맨 위) · seat: 앉는 높이·앞뒤 위치 · mid: 샀을 때 벽 말고 방 가운데에 놓음
// act: 누르면 일어나는 일 (RoomGame.jsx 의 useItem). power 는 켜고 끄는 가전, emo 는 켜져 있을 때 떠오르는 그림
// [id, 이름, 대표 물건(글자를 못 읽어도 고르게 그림으로 보여 준다)]
export const ROOM_CATS = [['wall-skin', '벽지', 'cloud'], ['floor-skin', '바닥', 'mat'], ['bed', '침대·의자', 'bedCar'], ['table', '책상·수납', 'drawers'], ['elec', '가전', 'fridge'], ['light', '조명', 'lampRabbit'], ['toy', '장난감', 'slide'], ['deco', '소품·러그', 'rugRound'], ['wall', '벽 장식', 'clockWall']];   // '-skin' 칸의 세 번째 값은 SKINS 의 id
export const ROOM_ITEMS = [
  { id: 'bedSingle', name: '구름 침대', price: 350000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.44 },
  { id: 'bedCar', name: '자동차 침대', price: 690000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.46 },
  { id: 'bedHouse', name: '지붕 침대', price: 790000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.42 },
  { id: 'bedBunk', name: '이층 침대', price: 1190000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.44 },
  { id: 'bedPrincess', name: '공주님 침대', price: 1490000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.48 },
  { id: 'sofaCream', name: '솜사탕 소파', price: 450000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.37, 0.1], surf: 0.37 },
  { id: 'sofaBear', name: '곰돌이 소파', price: 390000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.37, 0.1], surf: 0.37 },
  { id: 'beanbag', name: '폭신 빈백', price: 120000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.38, 0.1] },
  { id: 'chairRabbit', name: '토끼 의자', price: 60000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.34, 0.03] },
  { id: 'chairSchool', name: '구름 의자', price: 90000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.38, 0.03] },
  { id: 'stool', name: '버섯 의자', price: 40000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.33, 0] },

  { id: 'massage', name: '안마의자', price: 3500000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.4, 0.06] },

  { id: 'dining', name: '식탁 세트', price: 550000, cat: 'table', kind: 'floor', surf: 0.555, mid: true },
  { id: 'tableRound', name: '땅콩 탁자', price: 120000, cat: 'table', kind: 'floor', surf: true, mid: true },
  { id: 'desk', name: '공부 책상', price: 320000, cat: 'table', kind: 'floor', surf: 0.56 },
  { id: 'sideTable', name: '구름 협탁', price: 70000, cat: 'table', kind: 'floor', surf: true },
  { id: 'shelf', name: '집 모양 책장', price: 280000, cat: 'table', kind: 'floor' },
  { id: 'toyBox', name: '장난감 정리함', price: 180000, cat: 'table', kind: 'floor', surf: 0.725 },
  { id: 'drawers', name: '무지개 서랍장', price: 350000, cat: 'table', kind: 'floor', surf: true },
  { id: 'wardrobe', name: '구름 옷장', price: 590000, cat: 'table', kind: 'floor', act: 'dress' },
  { id: 'tvStand', name: '텔레비전장', price: 290000, cat: 'table', kind: 'floor', surf: true },
  { id: 'vanity', name: '유나 화장대', price: 260000, cat: 'table', kind: 'floor', surf: 0.57, act: 'happy' },

  { id: 'fridge', name: '민트 냉장고', price: 1890000, cat: 'elec', kind: 'floor', act: 'fridge' },
  { id: 'sink', name: '꼬마 주방', price: 1500000, cat: 'elec', kind: 'floor', act: 'cook' },
  { id: 'washer', name: '동글 세탁기', price: 1190000, cat: 'elec', kind: 'floor', act: 'wash' },
  { id: 'dryer', name: '구름 건조기', price: 1390000, cat: 'elec', kind: 'floor', act: 'wash' },
  { id: 'styler', name: '옷 관리기', price: 1590000, cat: 'elec', kind: 'floor', act: 'power', emo: '✨' },
  { id: 'dishwasher', name: '식기세척기', price: 990000, cat: 'elec', kind: 'floor', act: 'wash', surf: true },
  { id: 'oven', name: '빵 굽는 오븐', price: 850000, cat: 'elec', kind: 'floor', act: 'micro', surf: true },
  { id: 'bigTv', name: '커다란 벽 텔레비전', price: 2490000, cat: 'elec', kind: 'wall', act: 'tv' },
  { id: 'computer', name: '유나 컴퓨터', price: 1290000, cat: 'elec', kind: 'top', act: 'tv' },
  { id: 'karaoke', name: '노래방 마이크', price: 250000, cat: 'elec', kind: 'floor', act: 'music' },
  { id: 'tv', name: '곰돌이 텔레비전', price: 890000, cat: 'elec', kind: 'top', act: 'tv' },
  { id: 'ac', name: '구름 에어컨', price: 1690000, cat: 'elec', kind: 'wall', act: 'power', emo: '❄️' },
  { id: 'robot', name: '로봇 청소기', price: 790000, cat: 'elec', kind: 'floor', act: 'robot', mid: true },
  { id: 'fan', name: '꽃 선풍기', price: 90000, cat: 'elec', kind: 'floor', act: 'power', emo: '🌀' },
  { id: 'airClean', name: '곰돌이 공기청정기', price: 390000, cat: 'elec', kind: 'floor', act: 'power', emo: '🍃' },
  { id: 'microwave', name: '전자레인지', price: 150000, cat: 'elec', kind: 'top', act: 'micro' },
  { id: 'toaster', name: '토스터', price: 60000, cat: 'elec', kind: 'top', act: 'yum', emo: '🍞' },
  { id: 'humid', name: '구름 가습기', price: 80000, cat: 'elec', kind: 'top', act: 'power', emo: '💧' },
  { id: 'boombox', name: '분홍 카세트', price: 120000, cat: 'elec', kind: 'top', act: 'music' },
  { id: 'piano', name: '꼬마 피아노', price: 1800000, cat: 'elec', kind: 'floor', act: 'piano', surf: true },

  { id: 'lampFloor', name: '달님 스탠드', price: 110000, cat: 'light', kind: 'floor', act: 'lamp' },
  { id: 'lampTable', name: '버섯 램프', price: 50000, cat: 'light', kind: 'top', act: 'lamp' },
  { id: 'lampRabbit', name: '토끼 무드등', price: 40000, cat: 'light', kind: 'top', act: 'lamp' },
  { id: 'lightStar', name: '별 전구', price: 30000, cat: 'light', kind: 'wall', act: 'lamp' },

  { id: 'slide', name: '미끄럼틀', price: 250000, cat: 'toy', kind: 'floor', act: 'slide', mid: true },
  { id: 'horse', name: '흔들 목마', price: 180000, cat: 'toy', kind: 'floor', act: 'sit', seat: [0.56, -0.03], rock: true, mid: true },
  { id: 'toyCar', name: '빨간 전동차', price: 390000, cat: 'toy', kind: 'floor', act: 'sit', seat: [0.33, -0.12], mid: true },
  { id: 'ballpit', name: '볼풀', price: 160000, cat: 'toy', kind: 'floor', act: 'sit', seat: [0.2, 0], mid: true },
  { id: 'trampoline', name: '트램펄린', price: 190000, cat: 'toy', kind: 'floor', act: 'happy', mid: true },
  { id: 'playKitchen', name: '주방 놀이', price: 180000, cat: 'toy', kind: 'floor', act: 'cook' },
  { id: 'tent', name: '놀이 텐트', price: 130000, cat: 'toy', kind: 'floor', act: 'happy', mid: true },
  { id: 'dollHouse', name: '인형의 집', price: 220000, cat: 'toy', kind: 'floor', act: 'happy' },
  { id: 'bigBear', name: '커다란 곰 인형', price: 120000, cat: 'toy', kind: 'floor', act: 'doll' },
  { id: 'teddy', name: '곰 인형', price: 40000, cat: 'toy', kind: 'top', act: 'doll' },
  { id: 'bunny', name: '토끼 인형', price: 40000, cat: 'toy', kind: 'top', act: 'doll' },
  { id: 'blocks', name: '글자 블록', price: 50000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'toyTrain', name: '나무 기차', price: 70000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'toyBall', name: '알록달록 공', price: 10000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'duck', name: '노란 오리', price: 10000, cat: 'toy', kind: 'top', model: 'rubber_duck_toy', act: 'duck' },

  { id: 'rugRound', name: '무지개 러그', price: 90000, cat: 'deco', kind: 'rug' },
  { id: 'rugCloud', name: '구름 러그', price: 90000, cat: 'deco', kind: 'rug' },
  { id: 'rugRect', name: '자동차 길 러그', price: 110000, cat: 'deco', kind: 'rug' },
  { id: 'sunflower', name: '꽃 화분', price: 60000, cat: 'deco', kind: 'floor', act: 'happy' },
  { id: 'aquarium', name: '물고기 어항', price: 320000, cat: 'deco', kind: 'floor', act: 'happy' },
  { id: 'terrarium', name: '파충류 사육장', price: 280000, cat: 'deco', kind: 'floor', act: 'cage' },   // 도마뱀·거북이가 사는 집 (friendsData.js 의 PETS.cage)
  { id: 'hedgeHouse', name: '고슴도치 집', price: 150000, cat: 'deco', kind: 'floor', act: 'cage' },
  { id: 'cactus', name: '아기 선인장', price: 20000, cat: 'deco', kind: 'top' },
  { id: 'pillows', name: '별 하트 쿠션', price: 40000, cat: 'deco', kind: 'top' },
  { id: 'globe', name: '지구본', price: 50000, cat: 'deco', kind: 'top' },
  { id: 'clockAlarm', name: '자명종 시계', price: 30000, cat: 'deco', kind: 'top', model: 'alarm_clock_01', act: 'bell' },
  { id: 'cake', name: '딸기 케이크', price: 40000, cat: 'deco', kind: 'top', act: 'yum' },

  { id: 'painting', name: '무지개 그림', price: 80000, cat: 'wall', kind: 'wall' },
  { id: 'poster', name: '공룡 그림', price: 40000, cat: 'wall', kind: 'wall' },
  { id: 'posterSpace', name: '우주 그림', price: 40000, cat: 'wall', kind: 'wall' },
  { id: 'clockWall', name: '고양이 시계', price: 50000, cat: 'wall', kind: 'wall', act: 'bell' },
  { id: 'mirror', name: '구름 거울', price: 120000, cat: 'wall', kind: 'wall' },
  { id: 'garland', name: '알록달록 깃발', price: 20000, cat: 'wall', kind: 'wall' },
  { id: 'wallHeight', name: '기린 키재기', price: 50000, cat: 'wall', kind: 'wall' }
];
export const ITEM_BY_ID = Object.fromEntries(ROOM_ITEMS.map(i => [i.id, i]));

// 벽지·바닥: 한 번 사면 모든 집에서 쓸 수 있다. 집을 살 때 딸려 온 것은 그 집에서 언제나 공짜
export const SKINS = [
  { id: 'cream', name: '크림색 벽', price: 150000, part: 'wall', color: '#f1ebe0' },
  { id: 'mint', name: '민트색 벽', price: 150000, part: 'wall', color: '#bcd8ca' },
  { id: 'pink', name: '분홍색 벽', price: 150000, part: 'wall', color: '#ecc9c6' },
  { id: 'sky', name: '하늘색 벽', price: 150000, part: 'wall', color: '#b7cfe2' },
  { id: 'dot', name: '물방울 벽지', price: 200000, part: 'wall', art: 'dot', size: 0.8 },
  { id: 'cloud', name: '구름 벽지', price: 200000, part: 'wall', art: 'cloud', size: 1.1 },
  { id: 'star', name: '별 벽지', price: 200000, part: 'wall', art: 'star', size: 1.0 },
  { id: 'stripe', name: '줄무늬 벽지', price: 200000, part: 'wall', art: 'stripe', size: 0.9 },
  { id: 'heart', name: '하트 벽지', price: 200000, part: 'wall', art: 'heart', size: 0.9 },
  { id: 'flower', name: '꽃밭 벽지', price: 230000, part: 'wall', art: 'flower', size: 1.0 },
  { id: 'rainbow', name: '무지개 벽지', price: 250000, part: 'wall', art: 'rainbow', size: 1.2 },
  { id: 'balloon', name: '풍선 벽지', price: 250000, part: 'wall', art: 'balloon', size: 1.2 },
  { id: 'forest', name: '숲속 벽지', price: 300000, part: 'wall', art: 'forest', size: 1.25 },
  { id: 'sea', name: '바다 벽지', price: 300000, part: 'wall', art: 'sea', size: 1.25 },
  { id: 'gingham', name: '체크 벽지', price: 200000, part: 'wall', art: 'gingham', size: 0.6 },
  { id: 'planks', name: '하얀 나무 벽', price: 600000, part: 'wall', tex: 'white_planks_clean', size: 2, color: '#fffaf2', bright: 1.35 },
  { id: 'brick', name: '벽돌 벽', price: 900000, part: 'wall', tex: 'brick_wall_003', size: 2, color: '#ffffff', bright: 1.15 },
  { id: 'laminate', name: '밝은 마루', price: 800000, part: 'floor', tex: 'laminate_floor_02', size: 2, bright: 1.45 },
  { id: 'mat', name: '알록달록 매트', price: 300000, part: 'floor', art: 'mat', size: 1.2 },
  { id: 'pinkwood', name: '분홍 마루', price: 900000, part: 'floor', tex: 'white_planks_clean', size: 2, color: '#ffc2d4', bright: 1.5 },
  { id: 'grass', name: '잔디 바닥', price: 400000, part: 'floor', art: 'grass', size: 1.1 },
  { id: 'checker', name: '초코우유 타일', price: 700000, part: 'floor', art: 'checker', size: 1.0 },
  { id: 'hearts', name: '하트 매트', price: 300000, part: 'floor', art: 'hearts', size: 1.2 },
  { id: 'road', name: '자동차 길 매트', price: 350000, part: 'floor', art: 'road', size: 2.4 },
  { id: 'oak', name: '조각 마루', price: 1500000, part: 'floor', tex: 'wooden_floor_02', size: 2 },
  { id: 'walnut', name: '진한 마루', price: 1500000, part: 'floor', tex: 'wood_floor', size: 2 },
  { id: 'herring', name: '갈매기 무늬 마루', price: 2000000, part: 'floor', tex: 'herringbone_parquet', size: 1.6 },
  { id: 'tile', name: '하늘 타일', price: 800000, part: 'floor', art: 'tile', size: 0.9 },
  { id: 'marble', name: '대리석 바닥', price: 3000000, part: 'floor', tex: 'marble_01', size: 2.4 }
];
export const SKIN_BY_ID = Object.fromEntries(SKINS.map(s => [s.id, s]));

export const GIFT_ITEM = 'bedSingle';   // 첫 집을 사면 주는 이사 선물
// 가게 물건을 다시 사 올 돈은 남겨 둔다 (다 써 버리면 가게가 멈춰서 돈을 더 못 번다)
export const RESERVE = 50000;

export const shopMoney = () => loadShop().money;
export const canPay = (price, money = shopMoney()) => money - price >= RESERVE;
export function pay(price) {
  const s = loadShop(); if (!canPay(price, s.money)) return false;
  saveShop({ ...s, money: s.money - price, spent: s.spent + price }); return true;
}

// 보관함 물건을 당근에 팔면 산 값의 절반 (천 원 단위)
export const usedPrice = (it) => Math.max(1000, Math.floor(it.price / 2 / 1000) * 1000);
// 집 팔기: 보증금은 그대로 돌려받고, 산 집은 산 값에서 중개 수수료(0.5%)를 뺀다
export const isDeposit = (h) => h.deal !== '매매';
export const homeFee = (h) => (isDeposit(h) ? 0 : Math.round(h.price * 0.005 / 1e4) * 1e4);
export const homeBack = (h) => h.price - homeFee(h);
export function refund(price) { const s = loadShop(); saveShop({ ...s, money: s.money + price, spent: Math.max(0, s.spent - price) }); }

// 반려동물 밥: 유나마트 매대에 있으면 하나 가져오고, 없으면 시장 값으로 산다. 'shelf' | 'buy' | null(돈 없음)
export function takeFood(id) {
  const s = loadShop(); if ((s.inv[id] || 0) > 0) { saveShop({ ...s, inv: { ...s.inv, [id]: s.inv[id] - 1 } }); return 'shelf'; }
  return pay(PRICE[id].buy) ? 'buy' : null;
}

// 저장: { version, pets: [{ id, fed(밥 먹은 때), bath(씻은 때), grow(자란 정도 0~1, 성장이 생기기 전에 데려온 동물은 0.5) }], cur: 지금 사는 집, homes: [산 집], had: [한 번이라도 산 집 (팔아도 다음 집을 살 수 있게)], skins: [산 벽지·바닥], stash: [보관함 가구 id], layouts: { 집: { wall, floor, items: [{ uid, id, x, z, r, y, on, side }] } } }
const KEY = 'bps_room_v1';
export const freshLayout = (homeId) => ({ wall: HOME_BY_ID[homeId].wall, floor: HOME_BY_ID[homeId].floor, items: [] });
export function loadRoom() {
  const base = { version: 1, wc: 1, cur: null, homes: [], had: [], size: 2, skins: [], stash: [], layouts: {}, pets: [], closet: tidyCloset() };
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  if (!s || s.version !== 1) return base;
  const homes = (s.homes || []).filter(id => HOME_BY_ID[id]), layouts = {};
  homes.forEach(id => {
    const l = (s.layouts || {})[id] || freshLayout(id);
    layouts[id] = { wall: SKIN_BY_ID[l.wall] ? l.wall : HOME_BY_ID[id].wall, floor: SKIN_BY_ID[l.floor] ? l.floor : HOME_BY_ID[id].floor, items: (l.items || []).filter(i => ITEM_BY_ID[i.id] && isFinite(i.x) && isFinite(i.z)) };
    if (s.size !== 2) layouts[id].items = regrow(id, layouts[id].items);
  });
  const had = [...new Set([...(Array.isArray(s.had) ? s.had : []).filter(id => HOME_BY_ID[id]), ...homes])];
  return { version: 1, wc: 1, size: 2, homes, had, layouts, closet: tidyCloset(s.closet), pets: (Array.isArray(s.pets) ? s.pets : []).filter(p => p && PET_BY_ID[p.id]).map(p => ({ id: p.id, fed: +p.fed || 0, bath: +p.bath || 0, grow: p.grow == null ? 0.5 : Math.min(1, Math.max(0, +p.grow || 0)) })), cur: homes.includes(s.cur) ? s.cur : homes[homes.length - 1] || null, skins: (s.skins || []).filter(id => SKIN_BY_ID[id]), stash: (s.stash || []).filter(id => ITEM_BY_ID[id]) };
}
export function saveRoom(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } }
