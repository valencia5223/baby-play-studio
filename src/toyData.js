// 🧸 장난감도서관에서 빌릴 수 있는 장난감 · 빌린 목록 저장 (three 없이: voiceLines.js 도 씀)
// 빌릴 수 있는 장난감 (이름은 음성에도 들어감)
// 선반(10칸 × 3줄)에 한 칸에 하나씩. 앞의 8개는 집에 놓을 때 입체 모형이 따로 있고(AdventureToy.js makeHomeToy), 나머지는 그림 팻말로 놓인다
// play = 집에서 눌렀을 때 하는 말
export const TOYS = [
  { id: 'car', name: '붕붕카', emoji: '🚗', play: '붕붕카 빵빵! 출발!' },
  { id: 'horse', name: '흔들말', emoji: '🐴', play: '흔들말 타고 이랴 이랴!' },
  { id: 'slide', name: '미끄럼틀', emoji: '🛝', play: '미끄럼틀 위에서 공이 슝!' },
  { id: 'kitchen', name: '주방놀이', emoji: '🍳', play: '보글보글 요리 놀이!' },
  { id: 'tent', name: '볼풀 텐트', emoji: '⛺', play: '볼풀 공이 데굴데굴!' },
  { id: 'dino', name: '공룡 인형', emoji: '🦖', play: '공룡이 크앙!' },
  { id: 'xylo', name: '실로폰', emoji: '🎼', play: '실로폰 도레미파솔라시!' },
  { id: 'train', name: '꼬마 기차', emoji: '🚂', play: '칙칙폭폭 기차가 달려요!' },
  { id: 'puzzle', name: '퍼즐', emoji: '🧩', play: '퍼즐 조각을 딱 맞췄어요!' },
  { id: 'robot', name: '로봇', emoji: '🤖', play: '로봇이 삐리삐리 걸어요!' },
  { id: 'plane', name: '비행기', emoji: '🛩️', play: '비행기가 슝 날아가요!' },
  { id: 'heli', name: '헬리콥터', emoji: '🚁', play: '헬리콥터 프로펠러가 빙글빙글!' },
  { id: 'firetruck', name: '소방차', emoji: '🚒', play: '소방차 삐뽀삐뽀! 불을 꺼요!' },
  { id: 'police', name: '경찰차', emoji: '🚓', play: '경찰차 출동!' },
  { id: 'bus', name: '버스', emoji: '🚌', play: '버스가 부릉부릉 출발해요!' },
  { id: 'tractor', name: '트랙터', emoji: '🚜', play: '트랙터가 털털털 밭을 갈아요!' },
  { id: 'teddy', name: '곰 인형', emoji: '🧸', play: '곰 인형을 꼭 안아 줬어요!' },
  { id: 'bunny', name: '토끼 인형', emoji: '🐰', play: '토끼 인형이 깡충깡충!' },
  { id: 'duck', name: '오리 인형', emoji: '🦆', play: '오리 인형이 꽥꽥!' },
  { id: 'unicorn', name: '유니콘', emoji: '🦄', play: '반짝반짝 유니콘이에요!' },
  { id: 'drum', name: '북', emoji: '🥁', play: '둥둥둥 북을 쳐요!' },
  { id: 'guitar', name: '기타', emoji: '🎸', play: '띵띵 기타를 쳐요!' },
  { id: 'trumpet', name: '나팔', emoji: '🎺', play: '빰빠라밤 나팔을 불어요!' },
  { id: 'sand', name: '모래 놀이', emoji: '🪣', play: '모래를 퍼서 담아요!' },
  { id: 'cart', name: '마트 카트', emoji: '🛒', play: '카트 밀고 장 보러 가요!' },
  { id: 'doctor', name: '병원 놀이', emoji: '🩺', play: '청진기로 콩닥콩닥 들어 봐요!' },
  { id: 'tools', name: '공구 놀이', emoji: '🔧', play: '뚝딱뚝딱 고쳐요!' },
  { id: 'bowling', name: '볼링', emoji: '🎳', play: '데굴데굴 볼링, 와르르!' },
  { id: 'rocket', name: '우주선', emoji: '🚀', play: '우주선 발사! 삼, 이, 일, 슝!' },
  { id: 'boat', name: '배', emoji: '⛵', play: '배가 둥실둥실 떠가요!' }
];
export const TOY_BY_ID = Object.fromEntries(TOYS.map(t => [t.id, t]));
export const TOY_RENT_MAX = 2;
const KEY = 'bps_toylib_v1';
export function loadRented() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && Array.isArray(s.ids) ? s.ids.filter(id => TOY_BY_ID[id]).slice(0, TOY_RENT_MAX) : []; } catch { return []; } }
export function saveRented(ids) { try { localStorage.setItem(KEY, JSON.stringify({ ids, at: Date.now() })); } catch { /* 저장 공간이 없으면 넘어감 */ } }

