// 🛒 유나마트: 파는 물건·손님 주문·저장 (ShopGame.jsx 가 쓰고, 그림은 martArt.js, 안내 문장은 voiceLines.js 의 VOICE.shop*)
// 손님은 요리 놀이의 동물 손님(KITCHEN_GUESTS)이 그대로 온다.

import { KITCHEN_MENUS } from './kitchenData.js';

export const SHOP_GOODS = [
  { id: 'apple', name: '사과', emoji: '🍎' },
  { id: 'banana', name: '바나나', emoji: '🍌' },
  { id: 'strawberry', name: '딸기', emoji: '🍓' },
  { id: 'orange', name: '귤', emoji: '🍊' },
  { id: 'carrot', name: '당근', emoji: '🥕' },
  { id: 'tomato', name: '토마토', emoji: '🍅' },
  { id: 'corn', name: '옥수수', emoji: '🌽' },
  { id: 'egg', name: '달걀', emoji: '🥚' },
  { id: 'milk', name: '우유', emoji: '🥛' },
  { id: 'potato', name: '감자', emoji: '🥔' },
  { id: 'onion', name: '양파', emoji: '🧅' },
  { id: 'cheese', name: '치즈', emoji: '🧀' },
  { id: 'fish', name: '생선', emoji: '🐟' },
  { id: 'honey', name: '꿀', emoji: '🍯' },
  { id: 'lettuce', name: '상추', emoji: '🥬' },
  { id: 'cherry', name: '체리', emoji: '🍒' },
  { id: 'blueberry', name: '블루베리', emoji: '🫐' },
  { id: 'grape', name: '포도', emoji: '🍇' }, { id: 'watermelon', name: '수박', emoji: '🍉' }, { id: 'meat', name: '고기', emoji: '🥩' },
  { id: 'yogurt', name: '요구르트', emoji: '🥛' }, { id: 'butter', name: '버터', emoji: '🧈' }, { id: 'tofu', name: '두부', emoji: '⬜' }, { id: 'ham', name: '햄', emoji: '🥓' }, { id: 'orangejuice', name: '오렌지 주스', emoji: '🧃' },
  { id: 'water', name: '생수', emoji: '💧' }, { id: 'cola', name: '콜라', emoji: '🥤' }, { id: 'cider', name: '사이다', emoji: '🥤' }, { id: 'barley', name: '보리차', emoji: '🍵' }, { id: 'grapejuice', name: '포도 주스', emoji: '🧃' }, { id: 'applejuice', name: '사과 주스', emoji: '🧃' }, { id: 'strawmilk', name: '딸기 우유', emoji: '🥛' }, { id: 'chocomilk', name: '초코 우유', emoji: '🥛' },
  { id: 'potatochip', name: '감자칩', emoji: '🥔' }, { id: 'shrimpsnack', name: '새우 과자', emoji: '🍤' }, { id: 'cookie', name: '쿠키', emoji: '🍪' }, { id: 'chocolate', name: '초콜릿', emoji: '🍫' }, { id: 'popcorn', name: '팝콘', emoji: '🍿' }, { id: 'jelly', name: '젤리', emoji: '🍬' }, { id: 'cracker', name: '크래커', emoji: '🍘' }, { id: 'stick', name: '막대 과자', emoji: '🥢' },
  { id: 'ramen', name: '라면', emoji: '🍜' }, { id: 'cupnoodle', name: '컵라면', emoji: '🍜' }, { id: 'tuna', name: '참치 캔', emoji: '🥫' }, { id: 'jam', name: '딸기잼', emoji: '🍓' }, { id: 'rice', name: '쌀', emoji: '🍚' }, { id: 'cereal', name: '시리얼', emoji: '🥣' }, { id: 'ketchup', name: '케첩', emoji: '🍅' },
  { id: 'tissue', name: '휴지', emoji: '🧻' }, { id: 'wipes', name: '물티슈', emoji: '🧻' }, { id: 'toothbrush', name: '칫솔', emoji: '🪥' }, { id: 'toothpaste', name: '치약', emoji: '🪥' }, { id: 'shampoo', name: '샴푸', emoji: '🧴' }, { id: 'soap', name: '비누', emoji: '🧼' }, { id: 'detergent', name: '세제', emoji: '🧺' }, { id: 'bandage', name: '반창고', emoji: '🩹' },
  { id: 'bear', name: '곰 인형', emoji: '🧸' }, { id: 'soccer', name: '축구공', emoji: '⚽' }, { id: 'toycar', name: '장난감 자동차', emoji: '🚗' }, { id: 'blocks', name: '블록', emoji: '🧱' }, { id: 'crayons', name: '크레용', emoji: '🖍️' }, { id: 'sketchbook', name: '스케치북', emoji: '📒' }, { id: 'bubbles', name: '비눗방울', emoji: '🫧' }, { id: 'balloon', name: '풍선', emoji: '🎈' },
  { id: 'icebar', name: '아이스바' }, { id: 'pizza', name: '피자' }, { id: 'nugget', name: '치킨 너겟' }, { id: 'fdumpling', name: '냉동 만두' },
  { id: 'cutlet', name: '돈가스' }, { id: 'icepack', name: '얼음' }, { id: 'tteokbokki', name: '떡볶이' }, { id: 'icetub', name: '통 아이스크림' },
  { id: 'tshirt', name: '티셔츠' }, { id: 'jeans', name: '청바지' }, { id: 'dressk', name: '원피스' }, { id: 'sneakers', name: '운동화' }, { id: 'cap', name: '모자' }, { id: 'socks', name: '양말' }, { id: 'umbrella', name: '우산' }, { id: 'backpack', name: '책가방' },
  { id: 'lotion', name: '로션' }, { id: 'lipstick', name: '립스틱' }, { id: 'perfume', name: '향수' }, { id: 'handcream', name: '핸드크림' }, { id: 'hairpin', name: '머리핀' }, { id: 'mirror', name: '손거울' }, { id: 'nailpolish', name: '매니큐어' }, { id: 'sunblock', name: '선크림' },
  { id: 'loaf', name: '식빵' }, { id: 'castella', name: '카스텔라' }, { id: 'rollcake', name: '롤케이크' }, { id: 'creambread', name: '크림빵' },
  { id: 'redbread', name: '단팥빵' }, { id: 'muffin', name: '머핀' }, { id: 'pie', name: '사과 파이' }, { id: 'macaron', name: '마카롱' },
  { id: 'dogfood', name: '강아지 밥' }, { id: 'catfood', name: '고양이 밥' }, { id: 'dogsnack', name: '강아지 간식' }, { id: 'catcan', name: '고양이 캔' },
  { id: 'fishfood', name: '물고기 밥' }, { id: 'petball', name: '방울공' }, { id: 'petshampoo', name: '강아지 샴푸' }, { id: 'birdfood', name: '새 모이' },
  { id: 'picturebook', name: '그림책' }, { id: 'colorpaper', name: '색종이' }, { id: 'glue', name: '풀' }, { id: 'pencil', name: '연필' },
  { id: 'paints', name: '물감' }, { id: 'notebook', name: '공책' }, { id: 'stickers', name: '스티커' }, { id: 'puzzlebox', name: '퍼즐' },
  // 비싼 물건 (그림은 martPremium.js)
  { id: 'fan', name: '선풍기' }, { id: 'toaster', name: '토스터' }, { id: 'ricecooker', name: '밥솥' }, { id: 'blender', name: '믹서기' },
  { id: 'dryer', name: '드라이기' }, { id: 'microwave', name: '전자레인지' }, { id: 'vacuum', name: '청소기' }, { id: 'robotvac', name: '로봇 청소기' },
  { id: 'tricycle', name: '세발자전거' }, { id: 'kickboard', name: '킥보드' }, { id: 'dollhouse', name: '인형의 집' }, { id: 'toykitchen', name: '장난감 주방' },
  { id: 'beefset', name: '한우 선물 세트' }, { id: 'fruitbasket', name: '과일 바구니' }, { id: 'wholecake', name: '생일 케이크' }, { id: 'bouquet', name: '꽃다발' }
];
// 카운터 음식: 재고 없이, 손님이 시키면 유나가 요리 놀이(KitchenGame 의 order 모드)로 바로 만들어 준다
// 요리 놀이의 모든 메뉴에서 무작위로 나온다. 매대 물건과 id 가 겹쳐서(피자·쿠키…) 앞에 'k_' 를 붙인다 → menuOf(id) 가 요리 놀이 메뉴 id
export const COUNTER_GOODS = KITCHEN_MENUS.map(m => ({ id: 'k_' + m.id, name: m.name }));
export const menuOf = (id) => id.slice(2);
export const COOK_IDS = COUNTER_GOODS.map(g => g.id);
export const ASK_MAX_N = 1;   // 카운터에서 한 가지를 달라고 할 때 최대 개수
export const GOOD_BY_ID = Object.fromEntries([...SHOP_GOODS, ...COUNTER_GOODS].map(g => [g.id, g]));

// 손님이 자주 사는 물건 (반쯤은 이걸 산다)
const SHOP_FAV = { rabbit: 'carrot', monkey: 'banana', pig: 'apple', chick: 'corn', fox: 'egg', cat: 'fish', penguin: 'fish', mouse: 'cheese', elephant: 'orange', bear: 'honey', hippo: 'watermelon', koala: 'lettuce', panda: 'blueberry', lion: 'potato', dog: 'milk', squirrel: 'cherry' };

// 💵 돈은 원(지폐). 시장(도매)에서 싸게 사 와서 가게에서 비싸게 판다 → 남는 돈(이익)
// 품목별 [시장에서 사는 값, 가게에서 파는 값] (천 원 단위 = 지폐로만 계산)
const PRICE_TABLE = {
  apple: [1000, 3000], banana: [2000, 5000], strawberry: [5000, 10000], orange: [3000, 7000], cherry: [6000, 13000], blueberry: [4000, 9000], grape: [5000, 10000], watermelon: [8000, 15000],
  carrot: [1000, 3000], tomato: [2000, 4000], corn: [1000, 3000], potato: [2000, 5000], onion: [1000, 3000], lettuce: [2000, 4000], fish: [5000, 11000], meat: [8000, 15000],
  milk: [2000, 4000], egg: [4000, 8000], cheese: [3000, 7000], honey: [7000, 14000], yogurt: [1000, 3000], butter: [4000, 8000], tofu: [1000, 3000], ham: [4000, 8000], orangejuice: [2000, 5000],
  water: [1000, 2000], cola: [1000, 3000], cider: [1000, 3000], barley: [1000, 3000], grapejuice: [2000, 4000], applejuice: [2000, 4000], strawmilk: [1000, 3000], chocomilk: [1000, 3000],
  potatochip: [1000, 3000], shrimpsnack: [1000, 3000], cookie: [2000, 5000], chocolate: [2000, 4000], popcorn: [2000, 4000], jelly: [1000, 3000], cracker: [2000, 4000], stick: [1000, 3000],
  ramen: [3000, 6000], cupnoodle: [1000, 3000], tuna: [2000, 5000], jam: [4000, 8000], rice: [8000, 15000], cereal: [4000, 8000], ketchup: [2000, 5000],
  tissue: [6000, 12000], wipes: [2000, 4000], toothbrush: [2000, 4000], toothpaste: [2000, 5000], shampoo: [5000, 10000], soap: [2000, 4000], detergent: [7000, 13000], bandage: [2000, 4000],
  bear: [8000, 15000], soccer: [7000, 14000], toycar: [6000, 12000], blocks: [7000, 14000], crayons: [3000, 7000], sketchbook: [2000, 4000], bubbles: [2000, 4000], balloon: [1000, 3000],
  // 본점을 넓히면 들어오는 물건
  icebar: [1000, 3000], pizza: [6000, 13000], nugget: [4000, 9000], fdumpling: [3000, 7000], cutlet: [5000, 11000], icepack: [1000, 2000], tteokbokki: [2000, 5000], icetub: [5000, 10000],
  loaf: [2000, 5000], castella: [3000, 7000], rollcake: [5000, 11000], creambread: [1000, 3000], redbread: [1000, 3000], muffin: [2000, 4000], pie: [3000, 7000], macaron: [4000, 8000],
  dogfood: [6000, 12000], catfood: [6000, 12000], dogsnack: [2000, 5000], catcan: [1000, 3000], fishfood: [2000, 4000], petball: [2000, 4000], petshampoo: [4000, 9000], birdfood: [2000, 5000],
  picturebook: [5000, 10000], colorpaper: [1000, 3000], glue: [1000, 2000], pencil: [1000, 3000], paints: [4000, 8000], notebook: [1000, 3000], stickers: [1000, 3000], puzzlebox: [6000, 12000],
  tshirt: [8000, 16000], jeans: [15000, 29000], dressk: [18000, 35000], sneakers: [25000, 49000], cap: [8000, 15000], socks: [2000, 4000], umbrella: [7000, 14000], backpack: [20000, 39000],
  lotion: [9000, 18000], lipstick: [10000, 19000], perfume: [25000, 48000], handcream: [4000, 8000], hairpin: [2000, 5000], mirror: [4000, 9000], nailpolish: [4000, 8000], sunblock: [9000, 17000],
  // 비싼 물건 (손님이 셀프계산대에서 하나씩 산다)
  fan: [90000, 149000], toaster: [95000, 159000], ricecooker: [240000, 389000], blender: [115000, 189000], dryer: [150000, 249000], microwave: [135000, 219000], vacuum: [560000, 890000], robotvac: [950000, 1490000],
  tricycle: [180000, 289000], kickboard: [115000, 189000], dollhouse: [220000, 349000], toykitchen: [160000, 259000], beefset: [250000, 390000], fruitbasket: [80000, 129000], wholecake: [35000, 59000], bouquet: [48000, 79000]
};
// 요리 놀이 음식 값 (직접 만들어서 사는 값이 없다). 여기 없는 새 메뉴는 8천 원
const COOK_PRICE = {
  sandwich: 9000, pizza: 18000, skewer: 7000, friedegg: 5000, cake: 20000, kimbap: 8000, icecream: 6000, juice: 6000, cookie: 6000, riceball: 6000, ramen: 8000, donut: 6000,
  omurice: 12000, hotdog: 7000, cupcake: 7000, cotton: 5000, mandu: 9000, tteokbokki: 9000, burger: 14000, spaghetti: 14000, curry: 13000, coffee: 6000, popcorn: 6000, bingsu: 13000,
  bungeo: 5000, goguma: 6000, tteokgalbi: 15000, oikimchi: 8000, donkatsu: 15000, jelly: 5000, pudding: 6000, bibimbap: 13000, kimchijeon: 12000, gyeranmari: 9000, sodapop: 5000
};
COUNTER_GOODS.forEach(g => { PRICE_TABLE[g.id] = [0, COOK_PRICE[menuOf(g.id)] || 8000]; });
export const PRICE = Object.fromEntries(Object.entries(PRICE_TABLE).map(([id, [buy, sell]]) => [id, { buy, sell }]));
export const TOTAL_MAX = 200000;   // 손님 한 명이 낼 수 있는 가장 큰 돈 (음성 '모두 ○원이에요' 만들 범위)
export const STOCK_MAX = 20;      // 매대 칸 하나에 놓을 수 있는 개수
export const STOCK_START = 6;     // 처음 재고 (비싼 물건은 0)
export const PREMIUM_MAX = 5;     // 비싼 물건은 다섯 개까지만 들여놓는다
export const MONEY_START = 10000; // 처음 가진 돈
export const MONEY_GOAL = 100000; // 십만 원 모일 때마다 축하
export const BILLS = [50000, 10000, 5000, 1000];
// 손님이 내는 지폐 (큰 돈부터)
export function billsFor(total) { const out = []; let r = total; BILLS.forEach(v => { while (r >= v) { out.push(v); r -= v; } }); return out; }
export const fmtWon = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
// 큰돈은 억·만으로 (1억 5,000만원). 만 원 아래는 버린다
export const fmtBig = (n) => { const m = Math.floor(n / 1e4), e = Math.floor(m / 1e4), r = m % 1e4; return n < 1e8 ? (n >= 1e7 && n % 1e4 === 0 ? `${m.toLocaleString('ko-KR')}만원` : fmtWon(n)) : `${e.toLocaleString('ko-KR')}억${r ? ` ${r.toLocaleString('ko-KR')}만` : ''}원`; };
// 읽는 말: 7000 → '칠천 원', 12000 → '만 이천 원'
const DIG = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function sino4(x) {
  let s = '';
  [[1000, '천'], [100, '백'], [10, '십'], [1, '']].forEach(([u, w]) => { const d = Math.floor(x / u) % 10; if (d) s += (d === 1 && u > 1 ? '' : DIG[d]) + w; });
  return s;
}
export function wonText(n) {
  const man = Math.floor(n / 10000), rest = n % 10000;
  const parts = [];
  if (man) parts.push((man === 1 ? '' : sino4(man)) + '만');
  if (rest) parts.push(sino4(rest));
  return `${parts.join(' ') || '영'} 원`;
}

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

// 벽 진열대 6개 (4단 × 2칸 = 8가지씩). kind: shelf(선반) · fridge(냉장고)
export const SHOP_UNITS = [
  { id: 'dairy', name: '유제품', color: '#2f7fd1', kind: 'fridge', items: ['milk', 'egg', 'cheese', 'yogurt', 'butter', 'tofu', 'ham', 'orangejuice'] },
  { id: 'drink', name: '음료', color: '#1596a8', kind: 'fridge', items: ['water', 'cola', 'cider', 'barley', 'grapejuice', 'applejuice', 'strawmilk', 'chocomilk'] },
  { id: 'cookie', name: '과자', color: '#e0702b', kind: 'shelf', items: ['potatochip', 'shrimpsnack', 'cookie', 'chocolate', 'popcorn', 'jelly', 'cracker', 'stick'] },
  { id: 'grocery', name: '라면·통조림', color: '#cf4436', kind: 'shelf', items: ['ramen', 'cupnoodle', 'tuna', 'jam', 'rice', 'cereal', 'ketchup', 'honey'] },
  { id: 'home', name: '생활용품', color: '#6a5bc9', kind: 'shelf', items: ['tissue', 'wipes', 'toothbrush', 'toothpaste', 'shampoo', 'soap', 'detergent', 'bandage'] },
  { id: 'toy', name: '장난감', color: '#d24a86', kind: 'shelf', items: ['bear', 'soccer', 'toycar', 'blocks', 'crayons', 'sketchbook', 'bubbles', 'balloon'] },
  { id: 'gadget', name: '가전', color: '#3d5a80', kind: 'shelf', premium: true, items: ['fan', 'toaster', 'blender', 'dryer', 'ricecooker', 'microwave', 'vacuum', 'robotvac'] },
  { id: 'gift', name: '선물·큰 장난감', color: '#b5457a', kind: 'shelf', premium: true, items: ['bouquet', 'wholecake', 'fruitbasket', 'kickboard', 'tricycle', 'dollhouse', 'toykitchen', 'beefset'] },
  // lv = 본점을 이 단계까지 넓히면 생기는 진열대 (이 목록은 lv 순서대로 둘 것)
  { id: 'frozen', name: '냉동식품', color: '#3a8fc4', kind: 'fridge', lv: 2, items: ['icebar', 'pizza', 'nugget', 'fdumpling', 'cutlet', 'icepack', 'tteokbokki', 'icetub'] },
  { id: 'bread', name: '빵', color: '#b9772e', kind: 'shelf', lv: 2, items: ['loaf', 'castella', 'rollcake', 'creambread', 'redbread', 'muffin', 'pie', 'macaron'] },
  { id: 'pet', name: '반려동물', color: '#3f9a72', kind: 'shelf', lv: 3, items: ['dogfood', 'catfood', 'dogsnack', 'catcan', 'fishfood', 'petball', 'petshampoo', 'birdfood'] },
  { id: 'book', name: '책·문구', color: '#4a63b8', kind: 'shelf', lv: 3, items: ['picturebook', 'colorpaper', 'glue', 'pencil', 'paints', 'notebook', 'stickers', 'puzzlebox'] },
  { id: 'fashion', name: '옷·신발', color: '#6250b3', kind: 'shelf', lv: 4, items: ['tshirt', 'jeans', 'dressk', 'sneakers', 'cap', 'socks', 'umbrella', 'backpack'] },
  { id: 'beauty', name: '화장품', color: '#c2527f', kind: 'shelf', lv: 4, items: ['lotion', 'lipstick', 'perfume', 'handcream', 'hairpin', 'mirror', 'nailpolish', 'sunblock'] }
];
export const UNITS_PER_SCREEN = 8;   // 화면 하나에 보이는 진열대 수 (1단계 마트 전체). 더 많으면 매장이 왼쪽으로 길어진다
export const PREMIUM_IDS = SHOP_UNITS.filter(u => u.premium).flatMap(u => u.items);
export const isPremium = (id) => PREMIUM_IDS.includes(id);
export const stockMax = (id) => (isPremium(id) ? PREMIUM_MAX : STOCK_MAX);
// 본점 넓히기: 한 단계마다 건물이 옆으로 길어지고 진열대 2칸·셀프계산대가 늘어난다
// 마트 이름은 크기마다 다르다. say = 음성으로 읽을 이름
export const MART_LV = [null, { name: '유나마트', type: '동네마트', say: '유나마트', price: 0 }, { name: 'YN 식자재', type: '식자재마트', say: '와이엔 식자재', price: 10000000 }, { name: 'U-MART', type: '대형마트', say: '유마트', price: 40000000 }, { name: '어스필드', type: '복합쇼핑몰', say: '어스필드', price: 150000000 }];
// 판촉 행사: 돈을 내면 sec 초 동안 손님이 몰려온다
// at = { 가게 크기: 값 } (이 크기에서만 열 수 있다) · rate = 손님이 오는 간격(작을수록 자주) · more = 한꺼번에 더 들어오는 손님 수 · big = 카트로 많이 사는 손님 비율 · buy = 셀프계산대 손님이 물건마다 더 사는 개수
// 값은 실제로 재 본 '행사 때 더 남는 돈'의 절반 아래로 둔다 (행사를 열면 꼭 남게)
export const PROMOS = [
  { id: 'balloon', name: '풍선 잔치', at: { 1: 100000 }, sec: 60, rate: 0.46, more: 2, big: 0.3, buy: 0.4, icon: '🎈', stars: 1 },
  { id: 'onemore', name: '하나 더 잔치', at: { 1: 150000 }, sec: 60, rate: 0.46, more: 2, big: 0.3, buy: 1, icon: '🛍️', stars: 2 },
  { id: 'harvest', name: '산지 직송 장터', at: { 2: 200000 }, sec: 60, rate: 0.44, more: 3, big: 0.4, buy: 0.5, icon: '🥕', stars: 1 },
  { id: 'box', name: '박스째 할인', at: { 2: 450000 }, sec: 60, rate: 0.42, more: 3, big: 0.8, buy: 1, icon: '📦', stars: 2 },
  { id: 'taste', name: '시식 행사', at: { 1: 150000, 2: 250000, 3: 400000, 4: 600000 }, sec: 60, rate: 0.42, more: 3, big: 0.45, buy: 0.5, icon: '🍳', stars: 2 },
  { id: 'gift', name: '경품 대잔치', at: { 3: 550000 }, sec: 70, rate: 0.34, more: 4, big: 0.4, buy: 1, icon: '🎁', stars: 2 },
  { id: 'show', name: '동물 친구 공연', at: { 4: 750000 }, sec: 70, rate: 0.34, more: 4, big: 0.4, buy: 0.7, icon: '🎤', stars: 2 },
  { id: 'fest', name: '할인 대축제', at: { 3: 700000, 4: 1300000 }, sec: 75, rate: 0.28, more: 5, big: 0.4, buy: 1, icon: '🎉', stars: 3 }
];
export const promosAt = (lv) => PROMOS.filter(p => p.at[lv]);
export const WALK = 1.65, KSCAN = 0.5;      // 손님 걷는 빠르기 배수 · 셀프계산대가 물건 하나 찍는 시간(초)
export const WAIT_MAX = 30, ASK_WAIT = 15;     // 이만큼(초) 멈춰 있으면 손님이 음식을 포기하고 셀프계산대로 간다: 계산이 멈춤 · 시킨 음식을 안 만들어 줌
export const PROMO_BY_ID = Object.fromEntries(PROMOS.map(p => [p.id, p]));
export const PROMO_REST = 90;   // 행사가 끝나고 다음 행사까지 쉬는 시간(초)
export const promoPrice = (p, lv) => p.at[lv];
export const LV_MAX = MART_LV.length - 1;
export const unitsAt = (lv) => SHOP_UNITS.filter(u => (u.lv || 1) <= lv);
// 가운데 매대 2개 (앞뒤 2줄 × 4칸)
export const SHOP_ISLANDS = [
  { id: 'fruit', name: '과일', color: '#d6432f', items: ['strawberry', 'cherry', 'blueberry', 'grape', 'apple', 'banana', 'orange', 'watermelon'] },
  { id: 'veg', name: '채소·고기·생선', color: '#2c8a4b', items: ['carrot', 'tomato', 'corn', 'lettuce', 'potato', 'onion', 'meat', 'fish'] }
];
// 시장 진열 묶음 (간식은 직접 만들어서 없다)
export const MARKET_GROUPS = [...SHOP_ISLANDS, ...SHOP_UNITS].map(u => ({ id: u.id, label: u.name, color: u.color, lv: u.lv || 1, premium: !!u.premium, items: u.items }));
export const groupsAt = (lv) => MARKET_GROUPS.filter(g => g.lv <= lv);

// 유나 계산대에는 음식을 함께 시키는 손님만 온다. 나머지는 모두 셀프계산대로 간다
export const COUNTER_EVERY = [50, 80];   // 음식 시키는 손님이 오는 간격(초)
// 비싼 물건 고르기: 값에 반비례 (꽃다발·케이크는 자주, 로봇 청소기는 아주 가끔)
const pickPremium = (l, big) => { const w = l.map(id => 1 / PRICE[id].sell ** (big ? 0.5 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((r -= w[i]) <= 0) return l[i]; return l[0]; };
export const PREMIUM_RATE = 0.1, PREMIUM_BIG = 0.3;   // 셀프계산대 손님이 비싼 물건을 하나 사는 비율 (매대에 있을 때만): 보통 손님 · 카트 손님. 비쌀수록 드물지만 카트 손님은 더 비싼 것도 고른다
export const BASKET_MIN = 3, BASKET_MAX = 6;   // 유나 계산대 손님 바구니에 담기는 물건 수 (간식 포함)
export const SELF_N = [null, [5, 10], [5, 9], [4, 9], [3, 6]];   // 셀프계산대 손님이 사는 물건 가짓수 [적게, 많이]. 큰 마트는 손님이 많은 대신 구경하러 온 손님도 많아 조금씩 산다 (매출이 한 단계에 조금씩만 늘게)

export const BIG_RATE = 0.2;     // 카트를 끌고 와서 잔뜩 사는 손님 비율의 기준 (행사 때는 행사 비율 + (bigRate - 기준))
export const bigRate = (lv) => [0, 0.35, 0.38, 0.41, 0.45][lv];   // 큰 마트일수록 카트 손님이 많다
// 마트가 클수록 손님이 자주, 많이 온다: 오는 간격 배수(1분에 11·14·17·22명쯤. 돈이 너무 느리게 벌린다는 사용자 요청으로 늘림. 걷기 WALK·계산 KSCAN 속도와 함께 매출을 정한다) · 셀프계산대 수보다 더 들어오는 손님 수
export const COME_RATE = [0, 0.76, 0.68, 0.55, 0.43], COME_MORE = [0, 2, 3, 4, 8];
export const QTY_MAX = 4;        // 유나 계산대 손님이 같은 물건을 사는 최대 개수
export const SHOP_COUNT_MAX = BASKET_MAX * QTY_MAX;   // 음성 '하나! 둘!' 만들 범위
const pickOf = (a) => a[Math.floor(Math.random() * a.length)];
// 같은 물건을 몇 개 살까: 보통은 1~3개, 많이 사는 손님은 2~4개(셀프계산대는 6개까지)
const qtyOf = (big, self) => (big ? pickOf(self ? [2, 2, 3, 3, 4] : [2, 2, 3, 3, QTY_MAX]) : pickOf([1, 1, 1, 1, 1, 1, 1, 2, 2, 3]));

// 카운터 주문: 간식 한 가지 한 개 → { lines: [{ item, n }], item, n }
export function makeCounterOrder() { const item = shuffle(COOK_IDS)[0]; return { lines: [{ item, n: 1 }], item, n: 1 }; }
// 손님 한 명의 장보기: 매대에서 스스로 고르는 물건 + 유나 계산대 손님은 음식 주문(ask). inv 를 주면 셀프 손님이 매대에 있는 비싼 물건도 가끔 산다
//  → { steps: [{ kind: 'self', item, n }], ask: 주문|null, payBy, big }
export function makeVisit(guestId, self = false, lv = 1, bigRate = BIG_RATE, inv = {}, buy = 0) {
  const big = Math.random() < bigRate;
  const ask = self ? null : makeCounterOrder();
  const [sMin, sMax] = SELF_N[lv], min = big ? (self ? Math.round(sMax * 0.8) : 4) : self ? sMin : BASKET_MIN, max = self ? sMax : BASKET_MAX - (ask ? ask.n : 0);
  const fav = SHOP_FAV[guestId];
  let pool = shuffle(groupsAt(lv).filter(g => !g.premium).flatMap(g => g.items));
  if (fav && Math.random() < 0.5) pool = [fav, ...pool.filter(id => id !== fav)];
  const selfN = min + Math.floor(Math.random() * (max - min + 1));
  const steps = pool.slice(0, selfN).map(item => ({ kind: 'self', item, n: qtyOf(big, self) + (self ? Math.floor(buy + Math.random()) : 0) }));
  if (self) { const l = PREMIUM_IDS.filter(id => inv[id] > 0); if (l.length && Math.random() < (big ? PREMIUM_BIG : PREMIUM_RATE)) steps.splice(Math.floor(Math.random() * steps.length), 1, { kind: 'self', item: pickPremium(l, big), n: 1 }); }
  // 유나 계산대는 모두 더해 TOTAL_MAX 까지만 (읽어 줄 음성이 있는 값)
  if (!self) { const sum = () => steps.reduce((a, s) => a + PRICE[s.item].sell * s.n, ask ? PRICE[ask.item].sell * ask.n : 0); while (sum() > TOTAL_MAX) { const s = steps.filter(x => x.n > 1).sort((a, b) => PRICE[b.item].sell * b.n - PRICE[a.item].sell * a.n)[0]; if (!s) break; s.n -= 1; } }
  return { steps, ask, big, payBy: Math.random() < 0.5 ? 'card' : 'cash' };
}

const KEY = 'bps_shop_v1';
const freshInv = () => Object.fromEntries(Object.keys(PRICE).filter(id => !COOK_IDS.includes(id)).map(id => [id, isPremium(id) ? 0 : STOCK_START]));
// 저장: { version: 2, lv(본점 크기 1~3), money(원), inv: { 물건: 개수 }, earned(판 돈), spent(산 돈) }. v1(동전 수)은 동전 1개 = 천 원으로
export function loadShop() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* 망가진 저장은 새로 */ }
  const base = { version: 2, lv: 1, money: MONEY_START, inv: freshInv(), earned: 0, spent: 0 };
  if (!s || typeof s !== 'object') return base;
  if (s.version === 2) {
    const inv = freshInv();
    Object.keys(inv).forEach(id => { const n = s.inv && s.inv[id]; if (typeof n === 'number') inv[id] = Math.max(0, Math.min(stockMax(id), n)); });
    return { ...base, lv: Math.max(1, Math.min(LV_MAX, Math.round(+s.lv) || 1)), money: Math.max(0, +s.money || 0), inv, earned: +s.earned || 0, spent: +s.spent || 0 };
  }
  if (typeof s.coins === 'number') base.money = MONEY_START + s.coins * 1000;
  return base;
}
// 마트는 다른 탭에 있어도 계속 돌아가므로, 저장할 때마다 'bps-shop' 으로 알려 마트와 유나의 방이 같은 돈을 본다
export function saveShop(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } window.dispatchEvent(new Event('bps-shop')); }
