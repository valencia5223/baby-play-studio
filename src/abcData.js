// 🔤 배움터 ABC (LearnGames.jsx 의 AbcGame · scripts/generate-abc-voices.mjs 가 같이 쓴다)
//  글자마다 아기가 아는 쉬운 단어 + 그림(이모지, X 는 실로폰 그림을 따로 그림) + 한국말 뜻
export const ABC_WORDS = [
  { L: 'A', word: 'Apple', icon: '🍎', ko: '사과' },
  { L: 'B', word: 'Bear', icon: '🐻', ko: '곰' },
  { L: 'C', word: 'Cat', icon: '🐱', ko: '고양이' },
  { L: 'D', word: 'Dog', icon: '🐶', ko: '강아지' },
  { L: 'E', word: 'Elephant', icon: '🐘', ko: '코끼리' },
  { L: 'F', word: 'Fish', icon: '🐟', ko: '물고기' },
  { L: 'G', word: 'Giraffe', icon: '🦒', ko: '기린' },
  { L: 'H', word: 'House', icon: '🏠', ko: '집' },
  { L: 'I', word: 'Ice cream', icon: '🍦', ko: '아이스크림' },
  { L: 'J', word: 'Juice', icon: '🧃', ko: '주스' },
  { L: 'K', word: 'Kite', icon: '🪁', ko: '연' },
  { L: 'L', word: 'Lion', icon: '🦁', ko: '사자' },
  { L: 'M', word: 'Monkey', icon: '🐵', ko: '원숭이' },
  { L: 'N', word: 'Nose', icon: '👃', ko: '코' },
  { L: 'O', word: 'Orange', icon: '🍊', ko: '오렌지' },
  { L: 'P', word: 'Pig', icon: '🐷', ko: '돼지' },
  { L: 'Q', word: 'Queen', icon: '👸', ko: '여왕' },
  { L: 'R', word: 'Rabbit', icon: '🐰', ko: '토끼' },
  { L: 'S', word: 'Sun', icon: '☀️', ko: '해' },
  { L: 'T', word: 'Tiger', icon: '🐯', ko: '호랑이' },
  { L: 'U', word: 'Umbrella', icon: '☂️', ko: '우산' },
  { L: 'V', word: 'Violin', icon: '🎻', ko: '바이올린' },
  { L: 'W', word: 'Whale', icon: '🐳', ko: '고래' },
  { L: 'X', word: 'Xylophone', icon: 'xylo', ko: '실로폰' },
  { L: 'Y', word: 'Yo-yo', icon: '🪀', ko: '요요' },
  { L: 'Z', word: 'Zebra', icon: '🦓', ko: '얼룩말' }
];
export const ABC_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];

// 🎵 ABC 노래 (public/learn/abc-song.mp3, 72초): 박자 0.5454초(110BPM), 첫 박 0.32초
//  전주 8박 → 1절 ABC(32박) + 마무리 소절(16박) → 간주(16박) → 2절(72박부터 같은 순서) → 후주
//  글자 박자는 '반짝반짝 작은 별' 선율: A B C D E F G- / H I J K LMNO(반 박씩) P- / Q R S- T U V- / W(더블유 3박) X Y and Z-
//  (노래를 분석해서 맞춘 값. 어긋나면 BEAT · PHASE 나 LETTER_BEATS 를 고친다)
export const ABC_SONG = {
  src: '/learn/abc-song.mp3',
  BEAT: 0.5454, PHASE: 0.32,
  VERSES: [8, 72],                 // 절마다 A 가 나오는 박
  LETTER_BEATS: [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 12.5, 13, 13.5, 14, 16, 17, 18, 20, 21, 22, 24, 27, 28, 30],
  ABC_LEN: 32, END_LEN: 16         // ABC 부분 박 수 · 마무리 소절 박 수
};

// 🎨 Colors · 🔢 Numbers (ABC 넓히기): 색 이름 · 1~10 을 영어로 → public/voice-en/c_<id>.mp3 ("Red!") · n_<수>.mp3 ("One!")
//  색 id 는 learnData.js 의 LEARN_COLORS 와 같다 (색 값은 거기서 가져옴), icon = 그 색인 것
export const EN_COLORS = [
  { id: 'red', en: 'Red', icon: '🍎' },
  { id: 'yellow', en: 'Yellow', icon: '🍌' },
  { id: 'blue', en: 'Blue', icon: '🐳' },
  { id: 'green', en: 'Green', icon: '🐸' },
  { id: 'pink', en: 'Pink', icon: '🐷' },
  { id: 'orange', en: 'Orange', icon: '🍊' },
  { id: 'purple', en: 'Purple', icon: '🍇' }
];
export const EN_NUMBERS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
