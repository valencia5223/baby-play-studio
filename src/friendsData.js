// 🧒🐶 유나의 친구들: 어린이집 반 친구(교실 DaycareRoom · 유나의 방 초대) · 동물 친구 · 반려동물 목록. 모형은 friendModels.js
export const DAYCARE_FRIENDS = [
  { id: 'hyeongeun', name: '현근', boy: true, top: '#4dabf7', bottom: '#343a40', hair: '#2b1d16' },
  { id: 'hyeonbin', name: '현빈', boy: true, top: '#69db7c', bottom: '#1c7ed6', hair: '#3b2a20' },
  { id: 'junwoo', name: '준우', boy: true, top: '#ff922b', bottom: '#495057', hair: '#1f1a17' },
  { id: 'sarang', name: '사랑', top: '#f783ac', style: 'pigtails', hair: '#3b2a20', ribbon: '#ffd43b' },
  { id: 'jiyu', name: '지유', top: '#b197fc', style: 'bob', hair: '#2b1d16', ribbon: '#ff8787' },
  { id: 'soyul', name: '소율', top: '#63e6be', style: 'long', hair: '#4a3426', ribbon: '#ffffff' },
  { id: 'yewon', name: '예원', top: '#ffa8a8', style: 'ponytail', hair: '#2b1d16', ribbon: '#74c0fc' }
];
// 유나의 방에 놀러 오는 동물 친구: skin = 털색, muzzle = 주둥이, ear = 귀 모양
export const ANIMAL_FRIENDS = [
  { id: 'rabbit', name: '토끼', animal: true, skin: '#fbf3ee', muzzle: '#ffffff', nose: '#f28ba1', ear: 'long', top: '#ff9db5' },
  { id: 'bear', name: '곰', animal: true, boy: true, skin: '#bd8653', muzzle: '#efd6b3', nose: '#2b1a10', ear: 'round', top: '#ffd43b', bottom: '#5c7cfa' },
  { id: 'panda', name: '판다', animal: true, boy: true, skin: '#fbfbfb', muzzle: '#ffffff', nose: '#1f1f24', ear: 'round', earC: '#2f2f36', limb: '#2f2f36', top: '#63d0a4', bottom: '#3f9a72' },
  { id: 'pig', name: '돼지', animal: true, skin: '#ffc7d2', nose: '#f5a3b5', ear: 'flap', top: '#74c0fc' },
  { id: 'monkey', name: '원숭이', animal: true, boy: true, skin: '#9a6a43', muzzle: '#f3d3ae', nose: '#4a2c17', ear: 'side', top: '#ff8a5c', bottom: '#4a5568' },
  { id: 'lion', name: '사자', animal: true, boy: true, skin: '#f6c164', muzzle: '#fff0d2', nose: '#7a4320', ear: 'mane', top: '#ef6b6b', bottom: '#8a5a2b' },
  { id: 'elephant', name: '코끼리', animal: true, boy: true, skin: '#a9bccf', nose: '#a9bccf', ear: 'big', top: '#ffd878', bottom: '#5b7fb0' },
  { id: 'fox', name: '여우', animal: true, skin: '#f08a3c', muzzle: '#fff6ea', nose: '#2b1a10', ear: 'point', top: '#9b8cf0' }
];
export const FRIEND_BY_ID = Object.fromEntries([...DAYCARE_FRIENDS, ...ANIMAL_FRIENDS].map(f => [f.id, f]));

// 반려동물: food = 유나마트 물건 id (매대에서 하나 가져오고, 없으면 시장 값으로 산다), snd = public/sounds 의 울음소리
export const PETS = [
  { id: 'chick', name: '병아리', price: 200000, food: 'birdfood', icon: '🌾' },
  { id: 'hamster', name: '햄스터', price: 300000, food: 'corn', icon: '🌽' },
  { id: 'rabbit', name: '아기 토끼', price: 400000, food: 'carrot', icon: '🥕', snd: 'rabbit' },
  { id: 'cat', name: '고양이', price: 700000, food: 'catfood', icon: '🐟', snd: 'cat' },
  { id: 'dog', name: '강아지', price: 700000, food: 'dogfood', icon: '🍖', snd: 'dog' }
];
export const PET_BY_ID = Object.fromEntries(PETS.map(p => [p.id, p]));
export const HUNGRY_MS = 8 * 60000, DIRTY_MS = 15 * 60000;   // 밥 먹고 8분 뒤 배고픔 · 씻고 15분 뒤 꼬질꼬질 (더 나빠지지는 않는다)
