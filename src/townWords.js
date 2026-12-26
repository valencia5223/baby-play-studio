// 🚌 우리 동네 음성 문장에 쓰는 이름 바꾸기. townData.js(버스 노선 약 1.6MB)를 불러오지 않고 voiceLines.js 가 쓰도록 따로 둔다
// 음성용 번호: 11-2 → 11 다시 2, P9801(출근) → P9801
export const busSpoken = (name) => `${String(name).replace(/\(.*?\)/g, '').replace('-', ' 다시 ')}번`;
// 안내 문장용 노선 이름: 4 → 4호선, 서해 → 서해선
const LINE_NAME = { '경인': '1호선', '인천1': '인천 1호선', '공항': '공항철도', '김포': '김포골드라인', '분당': '수인분당선', '신분당': '신분당선' };
export const lineName = (id) => (LINE_NAME[id] ? LINE_NAME[id] : /^\d+$/.test(String(id)) ? `${id}호선` : `${id}선`);   // 경인선은 1호선 갈래
