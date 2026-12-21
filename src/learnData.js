// 📚 배움터 데이터 (LearnGames.jsx · voiceLines.js 가 같이 쓴다)
//  하나 둘 셋(수 세기)에 나오는 것들 · 무슨 색?(색깔 풍선)의 색

// 수 세기: unit = 세는 말 (마리 · 개 · 대)
export const COUNT_THINGS = [
  { id: 'apple', name: '사과', icon: '🍎', unit: '개' },
  { id: 'banana', name: '바나나', icon: '🍌', unit: '개' },
  { id: 'strawberry', name: '딸기', icon: '🍓', unit: '개' },
  { id: 'orange', name: '귤', icon: '🍊', unit: '개' },
  { id: 'balloon', name: '풍선', icon: '🎈', unit: '개' },
  { id: 'ball', name: '공', icon: '⚽', unit: '개' },
  { id: 'dog', name: '강아지', icon: '🐶', unit: '마리' },
  { id: 'cat', name: '고양이', icon: '🐱', unit: '마리' },
  { id: 'duck', name: '오리', icon: '🦆', unit: '마리' },
  { id: 'chick', name: '병아리', icon: '🐥', unit: '마리' },
  { id: 'fish', name: '물고기', icon: '🐟', unit: '마리' },
  { id: 'car', name: '자동차', icon: '🚗', unit: '대' }
];
export const COUNT_MAX = 10;
export const NUM_WORDS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];       // 셀 때
export const NUM_ADJ = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];          // 세는 말 앞 (세 개, 두 마리)

// 색깔 풍선
export const LEARN_COLORS = [
  { id: 'red', name: '빨간색', hex: '#ef4444', dark: '#b91c1c' },
  { id: 'yellow', name: '노란색', hex: '#facc15', dark: '#ca8a04' },
  { id: 'blue', name: '파란색', hex: '#3b82f6', dark: '#1d4ed8' },
  { id: 'green', name: '초록색', hex: '#22c55e', dark: '#15803d' },
  { id: 'pink', name: '분홍색', hex: '#f472b6', dark: '#db2777' },
  { id: 'orange', name: '주황색', hex: '#fb923c', dark: '#ea580c' },
  { id: 'purple', name: '보라색', hex: '#a855f7', dark: '#7e22ce' }
];
