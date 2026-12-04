// 🧸 장난감도서관에서 빌릴 수 있는 장난감 · 빌린 목록 저장 (three 없이: voiceLines.js 도 씀)
// 빌릴 수 있는 장난감 (이름은 음성에도 들어감)
export const TOYS = [
  { id: 'car', name: '붕붕카', emoji: '🚗', color: '#ff6b6b' },
  { id: 'horse', name: '흔들말', emoji: '🐴', color: '#f59f00' },
  { id: 'slide', name: '미끄럼틀', emoji: '🛝', color: '#ffa8a8' },
  { id: 'kitchen', name: '주방놀이', emoji: '🍳', color: '#ffd8a8' },
  { id: 'tent', name: '볼풀 텐트', emoji: '⛺', color: '#74c0fc' },
  { id: 'dino', name: '공룡 인형', emoji: '🦖', color: '#8ce99a' },
  { id: 'xylo', name: '실로폰', emoji: '🎼', color: '#b197fc' },
  { id: 'train', name: '꼬마 기차', emoji: '🚂', color: '#4dabf7' }
];
export const TOY_BY_ID = Object.fromEntries(TOYS.map(t => [t.id, t]));
export const TOY_RENT_MAX = 2;
const KEY = 'bps_toylib_v1';
export function loadRented() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && Array.isArray(s.ids) ? s.ids.filter(id => TOY_BY_ID[id]).slice(0, TOY_RENT_MAX) : []; } catch { return []; } }
export function saveRented(ids) { try { localStorage.setItem(KEY, JSON.stringify({ ids, at: Date.now() })); } catch { /* 저장 공간이 없으면 넘어감 */ } }

