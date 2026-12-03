// 🌳 유나의 모험 · 단지 산책 거리 (AdventureWalk.js 가 그린다)
//  - 계절(실제 날짜): 봄 3~5월 · 여름 6~8월 · 가을 9~11월 · 겨울 12~2월. 계절마다 주울 것 · 꽃이 바뀐다
//  - 날씨(실제 날씨): Open-Meteo (키 없음, 단지 근처 좌표) 를 20분마다. 실패하면 맑음
//  - 시험용: 주소 뒤에 ?season=spring|summer|autumn|winter, ?wx=clear|cloudy|rain|snow|fog, ?snowy=1 (눈 쌓임), ?night=1

const QS = (() => { try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(''); } })();

export function seasonNow(d = new Date()) {
  const q = QS.get('season'); if (['spring', 'summer', 'autumn', 'winter'].includes(q)) return q;
  const m = d.getMonth() + 1;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
export const SEASON_NAME = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };

// 주울 수 있는 것 (주머니). obj = 을/를
export const FIND_INFO = {
  acorn: { name: '도토리', obj: '를', food: true },
  chestnut: { name: '밤', obj: '을', food: true },
  leaf: { name: '빨간 단풍잎', obj: '을' },
  petal: { name: '벚꽃잎', obj: '을' },
  cicada: { name: '매미 허물', obj: '을' },
  pinecone: { name: '솔방울', obj: '을', food: true }
};
export const SEASON_FINDS = { spring: ['petal'], summer: ['cicada'], autumn: ['acorn', 'chestnut', 'leaf'], winter: ['pinecone'] };

// 꽃밭: 계절마다 피는 꽃 (shape 는 AdventureWalk.js makeFlower). 꽃은 꺾지 않고 보기만
export const FLOWERS = {
  forsythia: { name: '개나리', color: '노란', emoji: '🌼', shape: 'shrub', c: '#ffd43b', leaf: '#8bc34a' },
  azalea: { name: '진달래', color: '분홍', emoji: '🌸', shape: 'shrub', c: '#e64980', leaf: '#6a994e' },
  tulip: { name: '튤립', color: '빨간', emoji: '🌷', shape: 'cup', c: '#f03e3e', leaf: '#5c940d' },
  sunflower: { name: '해바라기', color: '노란', emoji: '🌻', shape: 'sun', c: '#fcc419', leaf: '#5c940d' },
  hydrangea: { name: '수국', color: '파란', emoji: '💠', shape: 'ball', c: '#748ffc', leaf: '#2f9e44' },
  morningglory: { name: '나팔꽃', color: '보라', emoji: '🪻', shape: 'vine', c: '#9775fa', leaf: '#37b24d' },
  cosmos: { name: '코스모스', color: '분홍', emoji: '🌸', shape: 'flat', c: '#f783ac', leaf: '#74b816' },
  mum: { name: '국화', color: '노란', emoji: '🌼', shape: 'mound', c: '#fab005', leaf: '#2b8a3e' },
  camellia: { name: '동백꽃', color: '빨간', emoji: '🌺', shape: 'shrub', c: '#e03131', leaf: '#1b5e20' },
  nandina: { name: '남천', color: '빨간', emoji: '🍒', shape: 'berry', c: '#e8590c', leaf: '#a61e4d' }
};
export const SEASON_FLOWERS = {
  spring: ['forsythia', 'azalea', 'tulip'],
  summer: ['sunflower', 'hydrangea', 'morningglory'],
  autumn: ['cosmos', 'mum', 'cosmos'],
  winter: ['camellia', 'nandina', 'nandina']
};

// 이웃: 누르면 유나가 배꼽 인사, 이웃도 인사해 준다
export const NEIGHBORS = {
  guard: { name: '경비 아저씨' },
  granny: { name: '옆 동 할머니' },
  parcel: { name: '택배 아저씨' }
};

// 놀이터 (우리 단지 지도에 놀이터가 없어서 420동 가까운 빈 잔디밭에 둠): 가운데 · 크기(m)
export const PLAYGROUND = { cx: 43, cz: 23, w: 16, d: 12 };
export const playgroundRect = (pad = 0) => [PLAYGROUND.cx - PLAYGROUND.w / 2 - pad, PLAYGROUND.cz - PLAYGROUND.d / 2 - pad, PLAYGROUND.cx + PLAYGROUND.w / 2 + pad, PLAYGROUND.cz + PLAYGROUND.d / 2 + pad];

// ─────────────── 날씨 ───────────────
export const WX_LATLON = [37.344, 126.927];   // 산본 (단지 근처, 소수 셋째 자리까지만)
const WX_KEY = 'bps_adv_wx_v1';
// WMO 날씨 코드 → 종류
export function wxKind(code) {
  if (code == null) return 'clear';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (code === 3) return 'cloudy';
  if (code === 2) return 'partly';
  return 'clear';
}
export const WX_LABEL = { clear: ['☀️', '맑음'], partly: ['⛅', '구름 조금'], cloudy: ['☁️', '흐림'], rain: ['🌧️', '비'], snow: ['🌨️', '눈'], fog: ['🌫️', '안개'] };

// 지금 날씨 { kind, temp, isDay, snowy(눈이 쌓였는지), wind, at }
export async function fetchWeather() {
  const forced = QS.get('wx');
  const forceNight = QS.get('night') === '1';
  if (forced) return { kind: forced, temp: forced === 'snow' ? -2 : forced === 'rain' ? 12 : 8, isDay: !forceNight, snowy: forced === 'snow' || QS.get('snowy') === '1', wind: 3, at: Date.now(), test: true };
  try {
    const c = JSON.parse(localStorage.getItem(WX_KEY) || 'null');
    if (c && Date.now() - c.at < 20 * 60 * 1000) return { ...c, isDay: forceNight ? false : c.isDay };
  } catch { /* 새로 받기 */ }
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${WX_LATLON[0]}&longitude=${WX_LATLON[1]}&current=temperature_2m,weather_code,is_day,snow_depth,wind_speed_10m,cloud_cover&timezone=Asia%2FSeoul`;
  const r = await fetch(url, { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined });
  if (!r.ok) throw new Error('weather ' + r.status);
  const j = await r.json(), cur = j.current || {};
  const kind = wxKind(cur.weather_code);
  const w = { kind, temp: Math.round(cur.temperature_2m ?? 15), isDay: cur.is_day !== 0, snowy: kind === 'snow' || (cur.snow_depth || 0) > 0.005, wind: cur.wind_speed_10m || 0, cloud: cur.cloud_cover ?? 0, at: Date.now() };
  try { localStorage.setItem(WX_KEY, JSON.stringify(w)); } catch { /* 무시 */ }
  return { ...w, isDay: forceNight ? false : w.isDay };
}

// 해 뜨고 지는 때 (대략, 실제 시계): 0 = 낮, 1 = 밤. 저녁·새벽은 그 사이
export function nightAmount(d = new Date(), isDay = true) {
  if (QS.get('night') === '1') return 1;
  const m = d.getMonth(), h = d.getHours() + d.getMinutes() / 60;
  const rise = [7.6, 7.2, 6.6, 6.0, 5.4, 5.2, 5.4, 5.8, 6.2, 6.6, 7.0, 7.5][m], set = [17.6, 18.1, 18.6, 19.1, 19.5, 19.9, 19.9, 19.4, 18.8, 18.1, 17.5, 17.3][m];
  const k = h < rise - 0.6 || h > set + 0.6 ? 1 : h < rise + 0.4 ? (rise + 0.4 - h) : h > set - 0.4 ? (h - set + 0.4) : 0;
  return Math.max(isDay ? 0 : 0.7, Math.min(1, k));
}
