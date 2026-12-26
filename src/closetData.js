// 👗 유나 옷장: 옷·머리 장식 목록 (그림은 public/room/thumb/o_<id>.jpg · h_<id>.jpg, 입히기는 yunaClothes.js)
// 구름 옷장(roomData 의 wardrobe)을 산 집에서만 갈아입을 수 있다. 산 옷은 bps_room_v1 의 closet 에 남는다
export const OUTFITS = [
  { id: 'basic', name: '노란 멜빵바지', price: 0 },
  { id: 'star', name: '별 티셔츠', price: 25000 },
  { id: 'heart', name: '하트 티셔츠', price: 25000 },
  { id: 'car', name: '자동차 티셔츠', price: 25000 },
  { id: 'flower', name: '꽃 티셔츠', price: 25000 },
  { id: 'stripe', name: '줄무늬 멜빵바지', price: 50000 },
  { id: 'pajama', name: '물방울 잠옷', price: 50000 },
  { id: 'dress', name: '꽃 원피스', price: 80000 },
  { id: 'ballet', name: '발레복', price: 100000 },
  { id: 'hanbok', name: '한복', price: 150000 },
  { id: 'princess', name: '공주 드레스', price: 200000 }
];
export const HATS = [
  { id: 'none', name: '분홍 리본', price: 0 },
  { id: 'bunny', name: '토끼 머리띠', price: 20000 },
  { id: 'garland', name: '꽃 화관', price: 30000 },
  { id: 'straw', name: '밀짚모자', price: 30000 },
  { id: 'party', name: '생일 고깔', price: 20000 },
  { id: 'santa', name: '산타 모자', price: 40000 },
  { id: 'crown', name: '반짝 왕관', price: 100000 }
];
const byId = (l) => Object.fromEntries(l.map(o => [o.id, o]));
export const OUTFIT_BY_ID = byId(OUTFITS), HAT_BY_ID = byId(HATS);
// 저장된 옷장 살펴보기: 없는 옷이나 안 산 옷은 처음 옷으로 (own 은 옷·머리 장식 id 를 같이 담는다)
export function tidyCloset(c) {
  const own = [...new Set((c && Array.isArray(c.own) ? c.own : []).filter(id => OUTFIT_BY_ID[id] || HAT_BY_ID[id]))], w = (c && c.wear) || {};
  const ok = (id, map) => !!map[id] && (!map[id].price || own.includes(id));
  return { own, wear: { body: ok(w.body, OUTFIT_BY_ID) ? w.body : 'basic', hat: ok(w.hat, HAT_BY_ID) ? w.hat : 'none' } };
}
