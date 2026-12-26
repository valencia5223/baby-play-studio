// 🏠 유나의 방: 집·가구·벽지 목록과 저장 (RoomGame.jsx 화면, roomModels.js 3D 모형, 안내 문장은 voiceLines.js 의 VOICE.room*)
// 돈은 유나마트에서 번 돈(shopData.js 의 bps_shop_v1)을 그대로 쓴다
import { loadShop, saveShop, PRICE } from './shopData.js';
import { PET_BY_ID } from './friendsData.js';

// 집: 부동산에서 위에서부터 차례로만 살 수 있다. 비쌀수록 넓고 방이 많다. w·d·h = 크기(m), view = 창밖 사진(public/room/tex/view_*.jpg)
// win: 창문 [벽 'b' 뒤 · 'l' 왼쪽, 가운데 위치, 너비, 바닥에서 높이, 창 높이] · size: 부동산에 보이는 넓이·방 · max: 놓을 수 있는 가구 수
// rooms: 문이 달린 방 [x0, x1, 뒤쪽 벽에서 깊이, 문 가운데 x] (벽은 천장까지, 반투명) · div: 문 없이 나누기만 하는 벽 [x, 뒤쪽 벽에서 나온 길이] · zones: 바닥이 다른 방 [x0, x1, 뒤쪽 벽에서 깊이, 바닥]
// wc: 화장실 너비(뒤쪽 벽 오른쪽 끝, 부엌은 그 왼쪽). 욕실(bath)이 있는 집은 변기도 욕실에 있다
// kitchen: 부엌 너비(뒤쪽 벽 오른쪽 끝) · bath: 욕실 너비(뒤쪽 벽 왼쪽 끝) · fireplace: 벽난로 x · pool: 수영장 [x, z, 너비, 깊이]
// guests: 한 번에 놀러 올 수 있는 친구 수 · pets: 같이 사는 반려동물 수
// see: 처음 화면에서 물러나는 정도 (작은 집은 작게 보이도록 1보다 크게)
export const HOMES = [
  { id: 'studio', name: '원룸', price: 1500000, guests: 2, pets: 1, size: '4평, 방 하나·화장실', desc: '작지만 아늑한 첫 번째 방', w: 4.8, d: 3.2, h: 2.3, see: 1.42, max: 24, floor: 'laminate', wall: 'dot', view: 'urban_street_01', win: [['l', -0.55, 1.05, 0.85, 1.1]], door: ['l', 1.4], rooms: [[1.2, 2.4, 1.55, 1.85]], zones: [[1.2, 2.4, 1.55, 'tile']], wc: 1.2, kitchen: 1.3 },
  { id: 'villa', name: '투룸 빌라', price: 4000000, guests: 3, pets: 2, size: '9평, 침실·거실·부엌·화장실', desc: '침실이 따로 있는 집', w: 7.1, d: 4.4, h: 2.4, see: 1.22, max: 32, floor: 'laminate', wall: 'stripe', view: 'stuttgart_suburbs', win: [['b', -2.3, 1.3, 0.85, 1.2], ['b', -0.2, 1.1, 0.85, 1.2], ['l', -0.3, 1.4, 0.85, 1.2]], door: ['l', 1.7], rooms: [[-3.55, -1.05, 2.1, -1.75], [2.25, 3.55, 1.6, 2.9]], zones: [[-3.55, -1.05, 2.1, 'mat'], [2.25, 3.55, 1.6, 'tile']], wc: 1.3, kitchen: 1.4 },
  { id: 'apt', name: '햇살 아파트', price: 10000000, guests: 4, pets: 3, size: '16평, 침실 둘·거실·부엌·화장실', desc: '커다란 창으로 호수가 보여요', w: 9.8, d: 5.6, h: 2.6, see: 1.1, max: 40, floor: 'laminate', wall: 'cloud', view: 'binnenalster', win: [['b', -3.8, 1.2, 0.85, 1.3], ['b', -1.45, 1.2, 0.85, 1.3], ['b', 0.85, 1.5, 0.12, 2.15], ['l', -0.5, 1.8, 0.85, 1.3]], door: ['l', 1.9], rooms: [[-4.9, -2.6, 2.3, -3.2], [-2.6, -0.3, 2.3, -0.95], [3.5, 4.9, 1.7, 4.2]], zones: [[-4.9, -2.6, 2.3, 'mat'], [-2.6, -0.3, 2.3, 'oak'], [1.7, 4.9, 1.7, 'tile']], wc: 1.4, kitchen: 1.75 },
  { id: 'house', name: '마당 있는 집', price: 22000000, guests: 5, pets: 4, size: '20평, 침실 둘·욕실·넓은 거실', desc: '벽난로와 욕조, 초록 마당이 있어요', w: 10.4, d: 6.6, h: 2.8, see: 1.03, max: 48, floor: 'laminate', wall: 'planks', view: 'studio_garden', win: [['b', -1.55, 1.4, 0.6, 1.7], ['b', 0.95, 1.4, 0.6, 1.7], ['l', -0.2, 2.2, 0.12, 2.3]], door: ['l', 2.1], rooms: [[-5.2, -2.8, 2.5, -3.5], [-2.8, -0.3, 2.5, -1.0], [-0.3, 2.2, 2.5, 0.4]], zones: [[-5.2, -2.8, 2.5, 'tile'], [-2.8, -0.3, 2.5, 'mat'], [-0.3, 2.2, 2.5, 'oak']], bath: 2.3, fireplace: 3.7 },
  { id: 'pent', name: '하늘 펜트하우스', price: 45000000, guests: 6, pets: 5, size: '33평, 방 넷에 수영장까지', desc: '유리 벽과 실내 수영장! 도시가 한눈에', w: 13, d: 8.4, h: 3.1, see: 1, max: 56, floor: 'marble', wall: 'star', view: 'canary_wharf', night: 'shanghai_bund', win: [['b', -2.2, 2.4, 0.06, 2.8], ['b', 0.75, 2.4, 0.06, 2.8], ['b', 3.15, 1.5, 0.06, 2.8], ['l', 0.2, 4.6, 0.06, 2.8]], door: ['l', 2.6], rooms: [[-6.5, -3.7, 2.8, -4.5], [-3.7, -0.7, 2.8, -1.5], [-0.7, 2.2, 2.8, 0.1]], zones: [[-6.5, -3.7, 2.8, 'tile'], [-3.7, -0.7, 2.8, 'mat'], [-0.7, 2.2, 2.8, 'laminate'], [4.1, 6.5, 1.9, 'tile']], bath: 2.6, kitchen: 2.4, pool: [3.9, 2.3, 4.2, 2.6] }
];
export const HOME_BY_ID = Object.fromEntries(HOMES.map(h => [h.id, h]));

// 가구·소품: 유나 나이에 맞춘 키즈 라인. 모형은 kidsFurniture.js 의 같은 id, model 이 있으면 public/room/models/<이름>.glb (Poly Haven)
// kind: floor(바닥) · rug(깔개, 위에 다른 것을 놓을 수 있음) · top(작은 소품, 탁자·침대 위에도 올라감) · wall(벽)
// surf: 위에 소품을 올릴 수 있는 높이(m, true = 맨 위) · seat: 앉는 높이·앞뒤 위치 · mid: 샀을 때 벽 말고 방 가운데에 놓음
// act: 누르면 일어나는 일 (RoomGame.jsx 의 useItem). power 는 켜고 끄는 가전, emo 는 켜져 있을 때 떠오르는 그림
// [id, 이름, 대표 물건(글자를 못 읽어도 고르게 그림으로 보여 준다)]
export const ROOM_CATS = [['wall-skin', '벽지', 'cloud'], ['floor-skin', '바닥', 'mat'], ['bed', '침대·의자', 'bedCar'], ['table', '책상·수납', 'drawers'], ['elec', '가전', 'fridge'], ['light', '조명', 'lampRabbit'], ['toy', '장난감', 'slide'], ['deco', '소품·러그', 'rugRound'], ['wall', '벽 장식', 'clockWall']];   // '-skin' 칸의 세 번째 값은 SKINS 의 id
export const ROOM_ITEMS = [
  { id: 'bedSingle', name: '구름 침대', price: 80000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.44 },
  { id: 'bedCar', name: '자동차 침대', price: 180000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.46 },
  { id: 'bedHouse', name: '지붕 침대', price: 220000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.42 },
  { id: 'bedBunk', name: '이층 침대', price: 300000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.44 },
  { id: 'bedPrincess', name: '공주님 침대', price: 400000, cat: 'bed', kind: 'floor', act: 'sleep', surf: 0.48 },
  { id: 'sofaCream', name: '솜사탕 소파', price: 180000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.37, 0.1], surf: 0.37 },
  { id: 'sofaBear', name: '곰돌이 소파', price: 160000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.37, 0.1], surf: 0.37 },
  { id: 'beanbag', name: '폭신 빈백', price: 70000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.38, 0.1] },
  { id: 'chairRabbit', name: '토끼 의자', price: 40000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.34, 0.03] },
  { id: 'chairSchool', name: '구름 의자', price: 60000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.38, 0.03] },
  { id: 'stool', name: '버섯 의자', price: 30000, cat: 'bed', kind: 'floor', act: 'sit', seat: [0.33, 0] },

  { id: 'tableRound', name: '땅콩 탁자', price: 60000, cat: 'table', kind: 'floor', surf: true, mid: true },
  { id: 'desk', name: '공부 책상', price: 120000, cat: 'table', kind: 'floor', surf: 0.56 },
  { id: 'sideTable', name: '구름 협탁', price: 40000, cat: 'table', kind: 'floor', surf: true },
  { id: 'shelf', name: '집 모양 책장', price: 130000, cat: 'table', kind: 'floor' },
  { id: 'toyBox', name: '장난감 정리함', price: 90000, cat: 'table', kind: 'floor', surf: 0.725 },
  { id: 'drawers', name: '무지개 서랍장', price: 110000, cat: 'table', kind: 'floor', surf: true },
  { id: 'wardrobe', name: '구름 옷장', price: 180000, cat: 'table', kind: 'floor' },
  { id: 'tvStand', name: '텔레비전장', price: 90000, cat: 'table', kind: 'floor', surf: true },
  { id: 'vanity', name: '유나 화장대', price: 150000, cat: 'table', kind: 'floor', surf: 0.57, act: 'happy' },

  { id: 'fridge', name: '민트 냉장고', price: 350000, cat: 'elec', kind: 'floor', act: 'fridge' },
  { id: 'sink', name: '꼬마 주방', price: 300000, cat: 'elec', kind: 'floor', act: 'cook' },
  { id: 'washer', name: '동글 세탁기', price: 280000, cat: 'elec', kind: 'floor', act: 'wash' },
  { id: 'tv', name: '곰돌이 텔레비전', price: 200000, cat: 'elec', kind: 'top', act: 'tv' },
  { id: 'ac', name: '구름 에어컨', price: 250000, cat: 'elec', kind: 'wall', act: 'power', emo: '❄️' },
  { id: 'robot', name: '로봇 청소기', price: 150000, cat: 'elec', kind: 'floor', act: 'robot', mid: true },
  { id: 'fan', name: '꽃 선풍기', price: 60000, cat: 'elec', kind: 'floor', act: 'power', emo: '🌀' },
  { id: 'airClean', name: '곰돌이 공기청정기', price: 120000, cat: 'elec', kind: 'floor', act: 'power', emo: '🍃' },
  { id: 'microwave', name: '전자레인지', price: 90000, cat: 'elec', kind: 'top', act: 'micro' },
  { id: 'toaster', name: '토스터', price: 50000, cat: 'elec', kind: 'top', act: 'yum', emo: '🍞' },
  { id: 'humid', name: '구름 가습기', price: 50000, cat: 'elec', kind: 'top', act: 'power', emo: '💧' },
  { id: 'boombox', name: '분홍 카세트', price: 60000, cat: 'elec', kind: 'top', act: 'music' },
  { id: 'piano', name: '꼬마 피아노', price: 300000, cat: 'elec', kind: 'floor', act: 'piano', surf: true },

  { id: 'lampFloor', name: '달님 스탠드', price: 70000, cat: 'light', kind: 'floor', act: 'lamp' },
  { id: 'lampTable', name: '버섯 램프', price: 40000, cat: 'light', kind: 'top', act: 'lamp' },
  { id: 'lampRabbit', name: '토끼 무드등', price: 40000, cat: 'light', kind: 'top', act: 'lamp' },
  { id: 'lightStar', name: '별 전구', price: 50000, cat: 'light', kind: 'wall', act: 'lamp' },

  { id: 'slide', name: '미끄럼틀', price: 250000, cat: 'toy', kind: 'floor', act: 'slide', mid: true },
  { id: 'horse', name: '흔들 목마', price: 150000, cat: 'toy', kind: 'floor', act: 'sit', seat: [0.56, -0.03], rock: true, mid: true },
  { id: 'tent', name: '놀이 텐트', price: 120000, cat: 'toy', kind: 'floor', act: 'happy', mid: true },
  { id: 'dollHouse', name: '인형의 집', price: 130000, cat: 'toy', kind: 'floor', act: 'happy' },
  { id: 'bigBear', name: '커다란 곰 인형', price: 150000, cat: 'toy', kind: 'floor', act: 'happy' },
  { id: 'teddy', name: '곰 인형', price: 50000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'bunny', name: '토끼 인형', price: 50000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'blocks', name: '글자 블록', price: 30000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'toyTrain', name: '나무 기차', price: 40000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'toyBall', name: '알록달록 공', price: 10000, cat: 'toy', kind: 'top', act: 'happy' },
  { id: 'duck', name: '노란 오리', price: 10000, cat: 'toy', kind: 'top', model: 'rubber_duck_toy', act: 'duck' },

  { id: 'rugRound', name: '무지개 러그', price: 50000, cat: 'deco', kind: 'rug' },
  { id: 'rugCloud', name: '구름 러그', price: 50000, cat: 'deco', kind: 'rug' },
  { id: 'rugRect', name: '자동차 길 러그', price: 70000, cat: 'deco', kind: 'rug' },
  { id: 'sunflower', name: '꽃 화분', price: 50000, cat: 'deco', kind: 'floor', act: 'happy' },
  { id: 'cactus', name: '아기 선인장', price: 20000, cat: 'deco', kind: 'top' },
  { id: 'pillows', name: '별 하트 쿠션', price: 20000, cat: 'deco', kind: 'top' },
  { id: 'globe', name: '지구본', price: 30000, cat: 'deco', kind: 'top' },
  { id: 'clockAlarm', name: '자명종 시계', price: 20000, cat: 'deco', kind: 'top', model: 'alarm_clock_01', act: 'bell' },
  { id: 'cake', name: '딸기 케이크', price: 20000, cat: 'deco', kind: 'top', act: 'yum' },

  { id: 'painting', name: '무지개 그림', price: 40000, cat: 'wall', kind: 'wall' },
  { id: 'poster', name: '공룡 그림', price: 40000, cat: 'wall', kind: 'wall' },
  { id: 'posterSpace', name: '우주 그림', price: 40000, cat: 'wall', kind: 'wall' },
  { id: 'clockWall', name: '고양이 시계', price: 30000, cat: 'wall', kind: 'wall', act: 'bell' },
  { id: 'mirror', name: '구름 거울', price: 60000, cat: 'wall', kind: 'wall' },
  { id: 'garland', name: '알록달록 깃발', price: 30000, cat: 'wall', kind: 'wall' },
  { id: 'wallHeight', name: '기린 키재기', price: 40000, cat: 'wall', kind: 'wall' }
];
export const ITEM_BY_ID = Object.fromEntries(ROOM_ITEMS.map(i => [i.id, i]));

// 벽지·바닥: 한 번 사면 모든 집에서 쓸 수 있다. 집을 살 때 딸려 온 것은 그 집에서 언제나 공짜
export const SKINS = [
  { id: 'cream', name: '크림색 벽', price: 30000, part: 'wall', color: '#f1ebe0' },
  { id: 'mint', name: '민트색 벽', price: 50000, part: 'wall', color: '#bcd8ca' },
  { id: 'pink', name: '분홍색 벽', price: 50000, part: 'wall', color: '#ecc9c6' },
  { id: 'sky', name: '하늘색 벽', price: 50000, part: 'wall', color: '#b7cfe2' },
  { id: 'dot', name: '물방울 벽지', price: 60000, part: 'wall', art: 'dot', size: 0.8 },
  { id: 'cloud', name: '구름 벽지', price: 60000, part: 'wall', art: 'cloud', size: 1.1 },
  { id: 'star', name: '별 벽지', price: 60000, part: 'wall', art: 'star', size: 1.0 },
  { id: 'stripe', name: '줄무늬 벽지', price: 60000, part: 'wall', art: 'stripe', size: 0.9 },
  { id: 'heart', name: '하트 벽지', price: 60000, part: 'wall', art: 'heart', size: 0.9 },
  { id: 'flower', name: '꽃밭 벽지', price: 70000, part: 'wall', art: 'flower', size: 1.0 },
  { id: 'rainbow', name: '무지개 벽지', price: 80000, part: 'wall', art: 'rainbow', size: 1.2 },
  { id: 'balloon', name: '풍선 벽지', price: 80000, part: 'wall', art: 'balloon', size: 1.2 },
  { id: 'forest', name: '숲속 벽지', price: 90000, part: 'wall', art: 'forest', size: 1.25 },
  { id: 'sea', name: '바다 벽지', price: 90000, part: 'wall', art: 'sea', size: 1.25 },
  { id: 'gingham', name: '체크 벽지', price: 60000, part: 'wall', art: 'gingham', size: 0.6 },
  { id: 'planks', name: '하얀 나무 벽', price: 100000, part: 'wall', tex: 'white_planks_clean', size: 2, color: '#fffaf2', bright: 1.35 },
  { id: 'brick', name: '벽돌 벽', price: 120000, part: 'wall', tex: 'brick_wall_003', size: 2, color: '#ffffff', bright: 1.15 },
  { id: 'laminate', name: '밝은 마루', price: 50000, part: 'floor', tex: 'laminate_floor_02', size: 2, bright: 1.45 },
  { id: 'mat', name: '알록달록 매트', price: 60000, part: 'floor', art: 'mat', size: 1.2 },
  { id: 'pinkwood', name: '분홍 마루', price: 70000, part: 'floor', tex: 'white_planks_clean', size: 2, color: '#ffc2d4', bright: 1.5 },
  { id: 'grass', name: '잔디 바닥', price: 70000, part: 'floor', art: 'grass', size: 1.1 },
  { id: 'checker', name: '초코우유 타일', price: 70000, part: 'floor', art: 'checker', size: 1.0 },
  { id: 'hearts', name: '하트 매트', price: 80000, part: 'floor', art: 'hearts', size: 1.2 },
  { id: 'road', name: '자동차 길 매트', price: 100000, part: 'floor', art: 'road', size: 2.4 },
  { id: 'oak', name: '조각 마루', price: 80000, part: 'floor', tex: 'wooden_floor_02', size: 2 },
  { id: 'walnut', name: '진한 마루', price: 80000, part: 'floor', tex: 'wood_floor', size: 2 },
  { id: 'herring', name: '갈매기 무늬 마루', price: 120000, part: 'floor', tex: 'herringbone_parquet', size: 1.6 },
  { id: 'tile', name: '하늘 타일', price: 60000, part: 'floor', art: 'tile', size: 0.9 },
  { id: 'marble', name: '대리석 바닥', price: 150000, part: 'floor', tex: 'marble_01', size: 2.4 }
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

export function refund(price) { const s = loadShop(); saveShop({ ...s, money: s.money + price, spent: Math.max(0, s.spent - price) }); }

// 반려동물 밥: 유나마트 매대에 있으면 하나 가져오고, 없으면 시장 값으로 산다. 'shelf' | 'buy' | null(돈 없음)
export function takeFood(id) {
  const s = loadShop(); if ((s.inv[id] || 0) > 0) { saveShop({ ...s, inv: { ...s.inv, [id]: s.inv[id] - 1 } }); return 'shelf'; }
  return pay(PRICE[id].buy) ? 'buy' : null;
}

// 저장: { version, pets: [{ id, fed(밥 먹은 때), bath(씻은 때) }], cur: 지금 사는 집, homes: [산 집], skins: [산 벽지·바닥], stash: [보관함 가구 id], layouts: { 집: { wall, floor, items: [{ uid, id, x, z, r, y, on, side }] } } }
const KEY = 'bps_room_v1';
export const freshLayout = (homeId) => ({ wall: HOME_BY_ID[homeId].wall, floor: HOME_BY_ID[homeId].floor, items: [] });
export function loadRoom() {
  const base = { version: 1, wc: 1, cur: null, homes: [], skins: [], stash: [], layouts: {}, pets: [] };
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  if (!s || s.version !== 1) return base;
  const homes = (s.homes || []).filter(id => HOME_BY_ID[id]), layouts = {};
  homes.forEach(id => {
    const l = (s.layouts || {})[id] || freshLayout(id);
    // 화장실이 생기기 전 저장: 집이 오른쪽으로 넓어졌으니 가구를 왼쪽 벽 기준 그대로 두려면 절반만큼 왼쪽으로
    if (!s.wc && HOME_BY_ID[id].wc) l.items = (l.items || []).map(i => (i.side === 'l' ? i : { ...i, x: i.x - HOME_BY_ID[id].wc / 2, ...(i.side === 'b' ? { z: i.z - HOME_BY_ID[id].wc / 2 } : {}) }));
    layouts[id] = { wall: SKIN_BY_ID[l.wall] ? l.wall : HOME_BY_ID[id].wall, floor: SKIN_BY_ID[l.floor] ? l.floor : HOME_BY_ID[id].floor, items: (l.items || []).filter(i => ITEM_BY_ID[i.id] && isFinite(i.x) && isFinite(i.z)) };
  });
  return { version: 1, wc: 1, homes, layouts, pets: (Array.isArray(s.pets) ? s.pets : []).filter(p => p && PET_BY_ID[p.id]).map(p => ({ id: p.id, fed: +p.fed || 0, bath: +p.bath || 0 })), cur: homes.includes(s.cur) ? s.cur : homes[homes.length - 1] || null, skins: (s.skins || []).filter(id => SKIN_BY_ID[id]), stash: (s.stash || []).filter(id => ITEM_BY_ID[id]) };
}
export function saveRoom(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } }
