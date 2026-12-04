// 🏪 세븐일레븐 편의점 장보기 (ConvenienceStore.jsx 가 쓰고, 안내 문장은 voiceLines.js 의 VOICE.store*)
// 값은 실제 편의점 값과 비슷하게 (100원 단위)
export const STORE_ITEMS = [
  { id: 'milk', name: '우유', emoji: '🥛', price: 2500, sec: 'fridge' },
  { id: 'juice', name: '주스', emoji: '🧃', price: 1800, sec: 'fridge' },
  { id: 'cheese', name: '치즈', emoji: '🧀', price: 3200, sec: 'fridge' },
  { id: 'icecream', name: '아이스크림', emoji: '🍦', price: 1500, sec: 'fridge' },
  { id: 'grape', name: '포도', emoji: '🍇', price: 8900, sec: 'fruit' },
  { id: 'watermelon', name: '수박', emoji: '🍉', price: 18000, sec: 'fruit' },
  { id: 'banana', name: '바나나', emoji: '🍌', price: 3900, sec: 'fruit' },
  { id: 'strawberry', name: '딸기', emoji: '🍓', price: 9900, sec: 'fruit' },
  { id: 'apple', name: '사과', emoji: '🍎', price: 4500, sec: 'fruit' },
  { id: 'tangerine', name: '귤', emoji: '🍊', price: 5900, sec: 'fruit' },
  { id: 'egg', name: '계란', emoji: '🥚', price: 6900, sec: 'shelf' },
  { id: 'bread', name: '빵', emoji: '🍞', price: 2800, sec: 'shelf' },
  { id: 'cookie', name: '과자', emoji: '🍪', price: 1700, sec: 'shelf' },
  { id: 'kimbap', name: '삼각김밥', emoji: '🍙', price: 1300, sec: 'shelf' }
];
export const STORE_BY_ID = Object.fromEntries(STORE_ITEMS.map(it => [it.id, it]));
export const STORE_SECTIONS = [
  { id: 'fridge', label: '🧊 냉장고', bg: '#e7f5ff', edge: '#74c0fc' },
  { id: 'fruit', label: '🍎 과일', bg: '#fff4e6', edge: '#d9a066' },
  { id: 'shelf', label: '🍞 먹거리', bg: '#fff9db', edge: '#fcc419' }
];
export const STORE_BASKET_MAX = 6;
export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`;
