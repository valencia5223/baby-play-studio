import { SEASONS } from './season.js';
import { FISH_SPECIES, STAGE_NAMES, breedOf } from './aquariumData.js';
import { FARM_SPECIES, FARM_STAGE_NAMES, farmSpeciesAt, farmBreedOf, FARM_BY_ID, CROPS } from './farmData.js';
import { TRAIN_STATIONS, PASSENGERS, CARGO_COLORS } from './trainData.js';
import { KITCHEN_GUESTS, KITCHEN_MENUS, INGREDIENTS } from './kitchenData.js';
import { HOSPITAL_PATIENTS, HOSPITAL_SYMPTOMS, HOSPITAL_TEMPS } from './hospitalData.js';
import { ADV_FLOORS, ADV_DONGS, ADV_HOME_DONG } from './adventureData.js';
import { PROMOS, SHOP_COUNT_MAX, COUNTER_GOODS, ASK_MAX_N, SHOP_GOODS, BILLS, wonText, TOTAL_MAX, MART_LV } from './shopData.js';
import { busSpoken, lineName } from './townWords.js';   // townData.js 는 커서 여기서 부르지 않는다 (목록을 만들 때만 towns 로 받음)
import { RADISH_HELPERS, RADISH_SIZES, FIELD_NORMAL } from './radishData.js';
import { FIND_INFO, FLOWERS, NEIGHBORS } from './adventureWalkData.js';
import { STORE_ITEMS, STORE_BY_ID } from './storeData.js';
import { TOYS, TOY_BY_ID } from './toyData.js';
import { HANGUL } from './hangulData.js';
import { HOMES, ROOM_ITEMS } from './roomData.js';
import { DAYCARE_FRIENDS, ANIMAL_FRIENDS, PETS } from './friendsData.js';
import { REGIONS, TOWN_BY_ID, STORE_LV } from './branchData.js';
import { COUNT_THINGS, COUNT_MAX, NUM_WORDS, NUM_ADJ, LEARN_COLORS } from './learnData.js';
const hasBatchim = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 !== 0; };
const KOR_COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];

// ═════════════════════════════════════════════════════════════════════════════
// 🎙️ 음성 안내 문장 모음
// 앱에서 말하는 모든 문장은 여기서 만든다. scripts/generate-voices.mjs 가 이 파일로
// 전체 문장 목록을 뽑아 남성 아나운서 음성 MP3(public/voice/<key>.mp3)를 미리 생성한다.
// 문장을 바꾸거나 동물/과일을 추가했으면 `npm run voices` 를 다시 실행할 것.
// (MP3가 없는 문장은 브라우저 기본 TTS로 대신 읽는다)
// ═════════════════════════════════════════════════════════════════════════════

// 한글 조사 자동 연결 헬퍼 (은/는, 이/가, 을/를, 과/와)
// '으로/로': 받침이 없거나 ㄹ 받침이면 '로'
const toRo = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00, b = c % 28; return w + (c >= 0 && b > 0 && b !== 8 ? '으로' : '로'); };

export function attachJosa(word, josaType) {
  if (!word) return '';
  const lastChar = word.charCodeAt(word.length - 1);
  const hasBatchim = (lastChar - 0xac00) % 28 > 0;
  if (josaType === '은/는') return word + (hasBatchim ? '은' : '는');
  if (josaType === '이/가') return word + (hasBatchim ? '이' : '가');
  if (josaType === '을/를') return word + (hasBatchim ? '을' : '를');
  if (josaType === '과/와') return word + (hasBatchim ? '과' : '와');
  if (josaType === '이에요/예요') return word + (hasBatchim ? '이에요' : '예요');
  if (josaType === '아/야') return word + (hasBatchim ? '아' : '야');
  return word;
}

// 텍스트를 자연스러운 구어체로 다듬고 기호/이모지/물결표 제거
export function formatSpokenKoreanText(text) {
  if (!text) return '';

  // 1. 이모지, 물결표(~), 특수 기호 제거 (TTS가 기호를 소리내어 읽는 현상 방지)
  let cleanText = text
    .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[~～]/g, ' ')
    .replace(/[*#@^&_+={}\[\]<>"'`]/g, ' ')
    .replace(/["'""'']/g, '');

  // 2. 자연스러운 호흡 구분 및 어미 보정
  cleanText = cleanText
    .replace(/배고파요[!.,·…~～\s]*/g, '배고파요, ')
    .replace(/어디 있을까요\?/g, '어디에 있을까요?')
    .replace(/먹고 싶어요[!.]?/g, '먹고 싶대요!')
    .replace(/참 잘했어요[!.]?/g, '참 잘했어요! 대단해요!')
    .replace(/정말 최고예요[!.]?/g, '정말 최고예요!')
    .replace(/\s+/g, ' ')
    .trim();

  return cleanText;
}

// 문장 → MP3 파일 키 (FNV-1a 32bit). 생성 스크립트와 앱이 같은 함수를 쓴다.
export function voiceKey(text) {
  const s = formatSpokenKoreanText(text);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export const FEED_PRAISE_COUNT = 3;

export const VOICE = {
  // 📚 배움터: 어디 있지? (이름 듣고 사진 고르기)
  lnFind: (item) => `${item.name} 어디 있지? 콕 눌러 봐!`,
  lnFindOk: (item) => `맞아요! ${attachJosa(item.name, '이에요/예요')}!`,
  lnFindNo: (item) => `이건 ${attachJosa(item.name, '이에요/예요')}!`,
  // 🔤 ABC 글자 찾기 (글자 이름은 영어 원어민 음성 public/voice-en, 이 말은 한국어)
  lnAbcWhere: () => '어디 있지? 콕 눌러 봐!',
  lnAbcOk: () => '맞아요! 참 잘했어요!',
  lnAbcAgain: () => '다시 찾아볼까?',
  // 📚 하나 둘 셋 (수 세기)
  lnCountStart: (t) => `${t.name} 몇 ${t.unit}일까? 하나씩 콕콕 눌러서 세어 봐요!`,
  lnNum: (n) => NUM_WORDS[n],
  lnGive: (t, n) => `${t.name} ${NUM_ADJ[n]} ${t.unit} 주세요!`,
  lnCountAll: (t, n) => `${attachJosa(t.name, '이/가')} 모두 ${NUM_ADJ[n]} ${t.unit}! 잘 세었어요!`,
  // 📚 짝 맞추기 카드
  lnShadow: () => '이 그림자는 누구일까? 알맞은 그림을 끌어다 놓아 봐요!',
  lnMemStart: () => '똑같은 그림을 찾아 봐요! 카드를 콕 눌러 보세요!',
  lnMemName: (it) => `${it.name}!`,
  lnMemDone: () => '짝을 모두 찾았어요! 참 잘했어요!',
  // 📚 가나다 (글자 카드 · 글자 찾기)
  lnHg: (h) => `${h.s}! ${h.word}!`,
  lnHgFind: (h) => `${h.s} 어디 있지? 콕 눌러 봐!`,
  // 📚 크다 작다 · 많다 적다 (하나 둘 셋 다음 단계) — big/more = 물어본 쪽 (true 큰·많은, false 작은·적은)
  lnBigQ: (t, big) => `더 ${big ? '큰' : '작은'} ${t.name} 어디 있지?`,
  lnBigOk: (big) => `맞아요! 이게 더 ${big ? '커요' : '작아요'}!`,
  lnBigNo: (big) => `이건 더 ${big ? '작아요' : '커요'}!`,
  lnMoreQ: (t, more) => `${attachJosa(t.name, '이/가')} 더 ${more ? '많은' : '적은'} 쪽은 어디?`,
  lnMoreOk: (more) => `맞아요! 이쪽이 더 ${more ? '많아요' : '적어요'}!`,
  lnMoreNo: (more) => `이쪽은 더 ${more ? '적어요' : '많아요'}!`,
  // 📚 무슨 색? (색깔 풍선)
  lnColorFind: (c) => `${c.name} 풍선 어디 있지?`,
  lnColorOk: (c) => `맞아요! ${attachJosa(c.name, '이에요/예요')}! 펑!`,
  lnColorNo: (c) => `이건 ${attachJosa(c.name, '이에요/예요')}!`,
  // 🧩 퍼즐
  puzzleWrong: () => '여기가 아니에요~ 제자리에 쏙 맞춰보세요!',
  puzzleStart: (theme) => `우리 ${attachJosa(theme.name, '을/를')} 퍼즐을 맞춰볼까요?`,
  puzzleDone: (theme) => `와아! 멋진 ${attachJosa(theme.name, '을/를')} 퍼즐을 완성했어요! 참 잘했어요~ 🌟`,

  // 🐠 내 어항 키우기
  aquaWelcome: () => '우리 어항에 온 걸 환영해요! 아기 물고기들을 잘 키워 주세요!',
  aquaWelcomeBack: () => '다시 왔네요! 물고기들이 기다리고 있었어요!',
  aquaHungry: () => '물고기들이 배고프대요! 밥을 주세요!',
  aquaDirty: () => '물이 더러워졌어요! 깨끗하게 청소해 주세요!',
  aquaFeed: () => '맛있는 밥이에요! 냠냠!',
  aquaWaterChange: () => '새 물로 갈아줬어요! 물고기들이 신나요!',
  aquaClean: () => '반짝반짝 깨끗해졌어요!',
  aquaPearl: () => '반짝반짝 조개를 찾았어요!',
  aquaFull: () => '어항이 꽉 찼어요! 친구를 자연으로 보내 주면 새 친구가 올 수 있어요!',
  aquaNeedMore: () => '조개가 조금 더 필요해요!',
  aquaGrow: (species, stage) => (species.growLines && species.growLines[stage]) || `와아! ${attachJosa(species.name, '이/가')} ${stage === 'juvenile' ? '어린 물고기로' : '다 큰 물고기로'} 자랐어요!`,
  aquaNewFish: (species) => (species.babyName
    ? `새 친구 ${attachJosa(species.babyName, '이/가')} 왔어요! 잘 키우면 ${attachJosa(species.name, '이/가')} 돼요!`
    : `새 친구 ${attachJosa(species.name, '이/가')} 왔어요! ${species.likedBy ? `${species.likedBy}가 좋아해요!` : '잘 키워 주세요!'}`),
  aquaFishInfo: (species, stage) => ((species.infoLines && species.infoLines[stage]) || `${attachJosa(species.name, '이에요/예요')} 지금은 ${attachJosa((species.stageNames || STAGE_NAMES)[stage], '이에요/예요')}`) + (species.likedBy ? ` ${species.likedBy}가 좋아해요!` : ''),
  aquaShiny: (thing) => `와아! 반짝반짝 특별한 색깔의 ${attachJosa(thing.name, '이/가')} 왔어요!`,
  // 직접 지은 이름은 미리 만든 음성이 없어 기기 음성(TTS)으로 읽는다
  aquaHello: (species, name) => `안녕! 나는 ${species.name} ${attachJosa(name, '이에요/예요')}` + (species.likedBy ? ` ${species.likedBy}가 좋아해요!` : ''),
  aquaRelease: (species) => `안녕, ${attachJosa(species.name, '아/야')}! 넓은 자연에서 행복하게 지내!`,
  aquaNight: () => '밤이 됐어요. 물고기들이 코 자고 있어요.',
  paintFxWiggle: () => '살랑살랑! 그림이 춤을 춰요!',
  paintFxBounce: () => '통통통! 그림이 통통 튀어요! 화면을 누르면 폴짝 뛰어요!',
  paintFxRainbow: () => '반짝반짝! 무지개 그림이 됐어요!',
  paintFxReplay: () => '처음부터 다시 그려 볼게요!',
  paintFxEmpty: () => '먼저 그림을 그려 주세요!',
  aquaTankFresh: () => '민물 어항이에요! 냇물과 연못 친구들이 살아요!',
  aquaTankSea: () => '바다 어항이에요! 바다 친구들이 살아요!',
  aquaSleepTap: () => '쉿, 자고 있어요. 유나도 물고기처럼 자야 할 시간이에요.',
  aquaPregnant: (species, type) => `${species.name} 배 속에 ${type === 'live' ? '아기가' : '알이'} 생겼어요! 배가 점점 불러질 거예요!`,
  aquaBirth: (species) => `와아! ${attachJosa(species.name, '이/가')} 아기를 낳았어요!`,
  aquaEggs: (species) => `${attachJosa(species.name, '이/가')} 알을 낳았어요! 곧 아기가 나와요!`,
  aquaHatch: (species) => (species.babyName ? `알에서 ${attachJosa(species.babyName, '이/가')} 태어났어요!` : `알에서 아기 ${attachJosa(species.name, '이/가')} 태어났어요!`),
  aquaHermitMove: () => '소라게가 더 큰 집으로 이사했어요!',
  aquaDolphinJump: () => '와아! 돌고래가 점프했어요!',
  aquaSick: (species) => `${attachJosa(species.name, '이/가')} 아파요! 밴드를 붙여 주세요!`,
  aquaHeal: (species) => `${attachJosa(species.name, '이/가')} 다 나았어요! 고마워요!`,
  aquaNotSick: () => '이 친구는 안 아파요! 아픈 친구를 찾아 주세요!',
  aquaHealMode: () => '아픈 물고기를 눌러서 밴드를 붙여 주세요!',
  aquaSadFish: (species) => `${attachJosa(species.name, '이/가')} 슬퍼요. 밥을 주고 물을 깨끗하게 해 주세요!`,

  // 🐮 내 목장 (문장 수를 줄이려고 종류 이름이 들어가는 문장은 새 친구·성장·인사뿐)
  farmWelcome: () => '우리 목장에 온 걸 환영해요! 아기 동물들을 잘 돌봐 주세요!',
  farmWelcomeBack: () => '다시 왔네요! 동물 친구들이 기다리고 있었어요!',
  farmHungry: () => '동물 친구들이 배고프대요! 밥을 주세요!',
  farmDirty: () => '동물 친구가 지저분해졌어요! 깨끗하게 씻겨 주세요!',
  farmPoop: () => '바닥에 똥이 있어요! 깨끗하게 치워 주세요!',
  farmFeed: () => '맛있는 밥이에요! 많이 먹어요!',
  farmWash: () => '뽀득뽀득! 깨끗해졌어요!',
  farmWashMode: () => '동물 친구를 문질러서 씻겨 주세요! 똥도 치워 주세요!',
  farmGift: () => '와아! 선물을 받았어요!',
  farmNeedMore: () => '별이 조금 더 필요해요!',
  farmSick: () => '동물 친구가 아파요! 밴드를 붙여 주세요!',
  farmHeal: () => '다 나았어요! 고마워요!',
  farmNotSick: () => '이 친구는 안 아파요! 아픈 친구를 찾아 주세요!',
  farmHealMode: () => '아픈 친구를 눌러서 밴드를 붙여 주세요!',
  farmNight: () => '밤이 됐어요. 동물 친구들이 코 자고 있어요.',
  farmSleepTap: () => '쉿, 자고 있어요. 유나도 코 잘 시간이에요.',
  farmRelease: () => '안녕! 넓은 들판에서 행복하게 지내!',
  farmRain: () => '비가 와요! 동물 친구들이 쉼터로 쏙 들어갔어요!',
  farmSnow: () => '하얀 눈이 펑펑 내려요!',
  farmRainbow: () => '비가 그치고 무지개가 떴어요!',
  farmPlant: (crop) => `${attachJosa(crop.name, '을/를')} 심었어요! 물을 주세요!`,
  farmWater: () => '물을 줬어요! 쑥쑥 자라라!',
  farmThirsty: () => '텃밭이 목말라요! 물을 주세요!',
  farmRipe: () => '텃밭 채소가 다 자랐어요! 눌러서 수확해요!',
  gardenHarvest: (crop) => `와아! ${attachJosa(crop.name, '을/를')} 수확했어요! 바구니에 쏙!`,
  gardenWelcome: () => '텃밭에 온 걸 환영해요! 씨앗을 골라서 밭에 심어 볼까요?',
  gardenRain: () => '비가 와요! 텃밭 채소들이 물을 꿀꺽꿀꺽 마셔요!',
  gardenBug: () => '앗! 애벌레가 채소를 먹으러 왔어요! 눌러서 쫓아 주세요!',
  gardenBugGone: () => '훠이훠이! 애벌레를 쫓아냈어요!',
  gardenEnough: () => '물은 충분해요! 쑥쑥 자라는 중이에요!',
  gardenPickSeed: () => '어떤 씨앗을 심을까요? 골라 주세요!',
  farmBasketFeed: () => '텃밭에서 키운 채소를 줬어요! 맛있게 먹어요!',
  farmBasketEmpty: () => '바구니가 비었어요! 텃밭에서 채소를 키워 와요!',
  farmFavorite: () => '제일 좋아하는 음식이에요! 냠냠 신나요!',
  farmMeat: () => '육식동물 친구들은 고기를 먹어요!',
  farmNew: (species) => (species.babyName
    ? `새 친구 ${attachJosa(species.babyName, '이/가')} 왔어요! 잘 키우면 ${attachJosa(species.name, '이/가')} 돼요!`
    : `새 친구 ${attachJosa(species.name, '이/가')} 왔어요! 잘 돌봐 주세요!`),
  farmGrow: (species, stage) => (stage === 'adult'
    ? `와아! ${attachJosa(species.name, '이/가')} 다 컸어요!`
    : `와아! ${attachJosa(species.babyName || species.name, '이/가')} 쑥쑥 자랐어요!`),
  // 누르면 종류와 자란 단계를 불러 준다 (이름을 지었으면 farmHello)
  farmInfo: (species, stage) => `${attachJosa(species.name, '이에요/예요')} 지금은 ${attachJosa(FARM_STAGE_NAMES[stage], '이에요/예요')}`,
  farmPregnant: (species, type) => `${species.name} 배 속에 ${type === 'egg' ? '알이' : '아기가'} 생겼어요! 배가 점점 불러질 거예요!`,
  farmBirth: (species) => `와아! ${attachJosa(species.name, '이/가')} 아기를 낳았어요!`,
  farmEggs: (species) => `${attachJosa(species.name, '이/가')} 둥지에 알을 낳았어요! 곧 아기가 나와요!`,
  farmHatch: (species) => `알에서 ${attachJosa(species.babyName || `아기 ${species.name}`, '이/가')} 태어났어요!`,
  // 직접 지은 이름은 미리 만든 음성이 없어 원격 음성이나 기기 음성으로 읽는다
  farmHello: (species, name) => `안녕! 나는 ${species.name} ${attachJosa(name, '이에요/예요')}`,

  // 🚂 기차 마을
  trainWelcome: () => '칙칙폭폭 기차 마을에 온 걸 환영해요! 출발 버튼을 눌러 봐요!',
  trainGo: () => '칙칙폭폭! 출발!',
  trainStop: () => '끼익! 멈춰요!',
  trainArrive: (st) => `${st.name}에 도착했어요!`,
  trainBoard: (sp, st) => `${attachJosa(sp.name, '이/가')} 탔어요! ${st.name}에 가고 싶대요!`,
  trainAlight: (sp) => `${attachJosa(sp.name, '이/가')} 내렸어요! 고마워요!`,
  trainCount: (n) => `친구가 ${KOR_COUNT[n] || n} 명 탔어요!`,
  trainFull: () => '자리가 꽉 찼어요! 친구를 먼저 내려 줘요!',
  trainWaitTrain: () => '기차가 역에 오면 태워 줄 수 있어요!',
  trainBox: (c) => `${c.name} 상자예요! 같은 색 칸에 실어 줘요!`,
  trainBoxOk: (c) => `${c.name} 상자는 ${c.name} 칸에 쏙!`,
  trainBoxWrong: () => '어? 색깔이 달라요! 같은 색 칸을 찾아 봐요!',
  trainBoxNoCar: (c) => `${c.name} 화물칸이 없어요! 상점에서 사 볼까요?`,
  trainUnload: () => '짐을 내렸어요! 고마워요!',
  trainRed: () => '빨간불이에요! 신호등을 눌러 볼까요?',
  trainGreen: () => '초록불! 출발해요!',
  trainNewStation: () => '와아! 새 역이 생겼어요! 눈꽃역이에요!',
  trainNeedMore: () => '별이 조금 더 필요해요!',
  trainBuy: () => '와아! 멋지게 바뀌었어요!',

  // 🛒 유나마트 (ShopGame.jsx)
  shopCount: (n) => `${['', '열', '스물'][Math.floor(n / 10)] || ''}${['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'][n % 10]}!`,
  shopBig: (g) => `딩동! ${g.name} 손님이 카트를 끌고 왔어요! 많이 살 건가 봐요!`,
  shopThief: () => '앗! 너구리 도둑이에요! 콕콕콕 세 번 눌러서 쫓아내요!',
  shopThiefOk: () => '야호! 도둑을 쫓아냈어요! 물건을 지켰어요!',
  shopThiefGone: () => '이런! 도둑이 물건을 가져갔어요! 시장에서 다시 채워요!',
  shopSanta: () => '호호호! 산타 할아버지가 왔어요! 콕 눌러서 선물을 받아요!',
  shopSantaGift: () => '우와! 산타 할아버지가 물건을 선물로 채워 줬어요!',
  shopSantaMoney: () => '물건이 가득해서 산타 할아버지가 용돈을 줬어요!',
  shopSantaBye: () => '호호호! 다음에 또 만나요!',
  shopClass: () => '어린이집 선생님과 친구들이 장 보러 왔어요!',
  shopFriend: (f) => `어린이집 친구 ${f.name}! 안녕! 반가워요!`,
  shopTeacher: () => '안녕하세요! 어린이집 선생님이에요!',
  shopPromoAsk: () => '무슨 행사를 열어 볼까요?',
  shopPromo: (p) => p.id === 'taste' ? `${p.name} 시작! 엄마 아빠가 맛있게 구워서 나눠 줘요!` : p.id === 'gift' ? `${p.name} 시작! 행운의 돌림판이 빙글빙글 돌아요!` : `${p.name} 시작! 손님들이 많이 올 거예요!`,
  shopGiveUp: () => '음식은 괜찮아요! 셀프계산대에서 계산할게요!',
  shopGiveUpPay: () => '셀프계산대에서 계산할게요!',
  shopPromoEnd: () => '행사가 끝났어요! 손님이 정말 많이 왔어요!',
  shopPromoRest: () => '다음 행사를 준비하고 있어요! 조금만 기다려 주세요!',
  shopWide: () => '마트를 더 넓혀 볼까요?',
  shopWideOk: (l) => `우와! ${attachJosa(l.say, '이/가')} 됐어요! 새로운 물건도 들어왔어요!`,
  roomAsk: () => '이거 살까요?',
  shopFind: (want) => `${attachJosa(want.name, '이/가')} 어디 있을까요? 반짝반짝 빛나는 걸 눌러 보세요!`,
  shopPay: () => '와! 고맙습니다! 여기 돈이요! 지폐를 콕 눌러서 받아 주세요!',
  shopPayShort: () => '고맙습니다! 여기 돈이요!',
  shopBye: () => '안녕히 가세요! 또 오세요!',
  shopScan: () => '계산해 주세요! 물건을 콕 눌러서 삑 찍어 주세요!',
  shopScanShort: () => '계산해 주세요!',
  shopCard: () => '카드로 할게요! 카드를 콕 눌러서 꽂아 주세요!',
  shopCardShort: () => '카드로 할게요!',
  shopCardOk: () => '띵동! 결제가 됐어요! 돈이 들어왔어요! 카드를 돌려주세요!',
  shopWelcome: (g) => `딩동! ${g.name} 손님이 왔어요! 어서 오세요!`,
  shopThanks: () => '와, 고마워요!',
  shopAsk: (item, n) => `그리고 ${item.name} ${KOR_COUNT[n]} 개 주세요!`,
  shopPiggy: () => '와아! 돈이 십만 원 더 모였어요! 최고예요!',
  shopTotal: (n) => `모두 ${wonText(n)}이에요!`,
  shopBill: (v) => `${wonText(v)}!`,
  shopSoldOut: (a) => `앗, ${attachJosa(a.name, '이/가')} 다 팔렸어요! 시장에서 사 와야겠어요!`,
  shopCooked: (a) => `${a.name} 완성! 손님에게 갖다 줄게요!`,
  shopSelf: () => '셀프계산대예요! 손님이 혼자서 삑, 계산해요!',
  shopFill: () => '빈 매대를 채웠어요!',
  shopNothing: () => '어, 살 게 없네요. 다음에 또 올게요!',
  shopMarket: () => '시장이에요! 가게에 놓을 물건을 사 볼까요?',
  shopBuy: (a) => `${attachJosa(a.name, '을/를')} 사 왔어요! 매대에 놓을게요!`,
  shopNoMoney: () => '돈이 모자라요! 손님에게 물건을 팔아서 돈을 모아요!',
  branchMap: () => '우리나라 지도예요! 마트와 백화점을 열어 볼까요?',
  branchHome: () => '여기는 유나가 일하는 본점이에요!',
  branchTap: (r) => `${attachJosa(r.full, '이에요/예요')}!`,
  branchSpot: (t) => `${t.name}점이에요!`,
  branchOpen: (t) => t.kind === 'dept' ? '축하해요! 와이엔 백화점이 생겼어요! 누가 일하면 좋을까요?' : `축하해요! 유나마트 ${t.name}점이 생겼어요! 누가 일하면 좋을까요?`,
  season: (id) => ({ seollal: '설날이에요! 새해 복 많이 받으세요!', chuseok: '추석이에요! 커다란 보름달이 떴어요!', kids: '어린이날이에요! 풍선이 가득해요!', halloween: '귀여운 호박 친구가 놀러 왔어요!', xmas: '크리스마스 트리가 반짝반짝 빛나요!', spring: '봄이에요! 벚꽃이 활짝 피었어요!', summer: '여름이에요! 시원한 물놀이가 생각나요!', autumn: '가을이에요! 단풍잎이 알록달록해요!', winter: '겨울이에요! 눈사람 친구가 놀러 왔어요!' })[id],
  openCut: () => '가위로 빨간 리본을 싹둑 잘라 주세요!',
  openDone: () => '와! 문이 활짝 열렸어요! 모두 축하해요!',
  deptPrice: () => '백화점은 같은 물건도 마트보다 더 비싸게 팔아요!',
  branchGrowAsk: () => '매장을 더 크게 넓혀 볼까요?',
  branchGrow: (l) => `우와! ${attachJosa(l.say, '이/가')} 됐어요! 손님이 더 많이 올 거예요!`,
  branchHire: (g) => `${attachJosa(g.name, '이/가')} 직원이 됐어요! 열심히 일할게요!`,
  roomMoveMode: () => '손으로 끌어서 옮겨 봐요!',
  shopShelfFull: () => '매대가 꽉 찼어요! 다른 물건을 사 볼까요?',
  // 🏠 유나의 방
  roomHello: () => '어서 오세요, 부동산이에요! 어떤 집에서 살고 싶어요?',
  roomBuyHome: (h) => `축하해요! 이제 ${attachJosa(h.name, '이/가')} 유나 집이에요! 예쁘게 꾸며 봐요!`,
  roomHomeThink: () => '집은 아주 비싸요! 잘 생각하고 골라요!',
  roomStamp: () => '정말 살 거예요? 도장을 꾹 눌러 주세요!',
  roomHomeSellAsk: () => '이 집을 정말 팔까요? 잘 생각해 봐요!',
  roomLeaveAsk: () => '방을 빼고 보증금을 돌려받을까요?',
  roomSellStamp: () => '집을 넘겨주려면 도장을 꾹 눌러 주세요!',
  roomHomeSold: () => '집을 팔았어요! 집값을 받았어요!',
  roomLeft: () => '방을 뺐어요! 보증금을 돌려받았어요!',
  roomBigger: () => '우아! 집이 더 넓어졌어요!',
  roomSmaller: () => '작지만 아늑한 집이에요!',
  roomSwapAsk: () => '이 집을 팔고 어느 집으로 이사 갈까요?',
  roomSwapStamp: () => '집을 팔고 새 집으로 이사 가요! 도장을 꾹 눌러 주세요!',
  roomRentAsk: () => '이 집에 누가 살면 좋을까요?',
  roomRentIn: (g) => `${attachJosa(g.name, '이/가')} 이사 왔어요! 다달이 월세를 줄 거예요!`,
  roomRentPaid: () => '월세가 들어왔어요!',
  roomRentOut: (g) => `${attachJosa(g.name, '이/가')} 다른 집으로 이사 갔어요!`,
  roomMove: () => '이사 왔어요! 짐을 풀어 볼까요?',
  roomOrder: (h) => `${attachJosa(h.name, '을/를')} 먼저 사야 해요!`,
  roomNeedMoney: () => '돈이 조금 모자라요! 가게에서 더 벌어 올까요?',
  roomBuy: (i) => `${attachJosa(i.name, '을/를')} 샀어요! 손으로 끌어서 놓아 봐요!`,
  roomSkin: () => '와! 방이 새로워졌어요!',
  roomRefund: () => '취소했어요! 돈을 돌려받았어요!',
  roomStash: () => '보관함에 넣었어요!',
  roomAuto: () => '짜잔! 가구를 예쁘게 놓았어요!',
  roomAutoSome: () => '놓을 수 있는 만큼 놓았어요! 나머지는 보관함에 있어요!',
  roomNight: () => '밤이 됐어요! 스탠드를 콕 눌러서 불을 켜 봐요!',
  roomPotty: () => '쉬이! 변기에 쉬를 해요! 참 잘했어요!',
  roomHands: () => '물을 내리고 손도 뽀득뽀득 씻어요!',
  roomSit: () => '아, 편하다!',
  roomSleep: () => '코 자요. 잘 자요!',
  roomNice: () => '우와, 정말 예쁘다!',
  roomCloset: () => '유나 옷장이에요! 어떤 옷을 입어 볼까요?',
  roomWear: () => '우와, 정말 잘 어울려요!',
  roomInvite: () => '누구를 집에 초대할까요?',
  roomGuest: (f) => `딩동! ${f.animal || attachJosa(f.name, '이/가').endsWith('가') ? attachJosa(f.name, '이/가') : f.name + '이가'} 놀러 왔어요!`,
  roomGuestHi: () => '안녕! 같이 놀자!',
  roomGuestBye: () => '재미있었어! 다음에 또 놀러 올게!',
  roomGuestFull: () => '더 많은 친구를 부르려면 더 큰 집이 필요해요!',
  roomParty: () => '다 같이 춤춰요!',
  roomSnack: () => '냠냠, 맛있다! 고마워!',
  roomPets: () => '반려동물 친구들이에요! 누구랑 같이 살까요?',
  roomPetNew: (p) => `${attachJosa(p.name, '이/가')} 새 가족이 됐어요! 잘 돌봐 줘요!`,
  roomPetFull: () => '이 집에는 더 데려올 수 없어요! 더 큰 집으로 이사 가 볼까요?',
  roomPetFeed: () => '냠냠, 맛있게 먹어요!',
  roomPetWash: () => '뽀득뽀득, 깨끗하게 씻어요!',
  roomPetClean: () => '와, 반짝반짝 깨끗해졌어요!',
  roomPetBall: () => '공놀이 하자! 잡아 와!',
  roomPetHungry: (p) => `${attachJosa(p.name, '이/가')} 배고프대요!`,
  roomPetGrow: (p) => `${attachJosa(p.name, '이/가')} 쑥쑥 자랐어요! 벌써 이만큼 컸네!`,
  roomPetAdult: (p) => `와, ${attachJosa(p.name, '이/가')} 다 컸어요! 잘 키웠어요!`,
  roomPetPat: () => '살살 쓰담쓰담, 귀여워!',
  roomPetMist: () => '칙칙, 시원하게 물을 뿌려 줘요!',
  roomNeedCage: (c) => `먼저 ${attachJosa(c.name, '이/가')} 있어야 해요!`,
  roomCageEmpty: () => '아직 아무도 안 살아요! 반려동물을 데려와 볼까요?',
  roomCageSleep: () => '쉿, 쿨쿨 자고 있어요!',
  roomCageLook: (p) => `${attachJosa(p.name, '이/가')} 유나를 보고 있어요!`,
  roomWhat: () => '와, 이거 뭐야?',
  roomWowToy: () => '우와, 새 장난감이다! 같이 놀자!',
  roomServe: () => '자, 맛있게 먹어! 냠냠, 맛있대요!',
  roomServed: () => '친구가 유나에게 요리를 만들어 줬어요! 냠냠!',
  roomDoll: () => '인형아, 맘마 먹자! 쭉쭉, 맛있지?',
  roomTogether: () => '친구도 같이 하고 싶대요!',
  roomSellMode: () => '당근에 팔 물건을 골라 주세요!',
  roomSellAsk: () => '이거 당근에 팔까요?',
  roomSold: () => '당근에 팔았어요! 돈을 받았어요!',

  // 🍳 요리 놀이 (동물 친구 식당, KitchenGame.jsx)
  kitchenArrive: (g) => (g.ride ? `따르릉 따르릉! 자전거를 탄 ${g.name} 손님이 왔어요! 무엇을 만들어 줄까요?` : `딸랑딸랑! ${g.name} 손님이 왔어요! 무엇을 만들어 줄까요?`),
  kitchenMenu: (m) => ({
    sandwich: '샌드위치를 만들어요! 빵 위에 재료를 콕콕 올려 보세요!',
    pizza: '피자를 만들어요! 빨간 소스를 쓱쓱 발라 보세요!',
    skewer: '과일 꼬치를 만들어요! 과일을 콕 눌러서 썰어 보세요!',
    cake: '케이크를 만들어요! 하얀 생크림을 쓱쓱 발라 보세요!',
    kimbap: '김밥을 만들어요! 김 위에 밥을 쓱쓱 펴 보세요!',
    icecream: '아이스크림을 만들어요! 좋아하는 맛을 콕콕 올려 보세요!',
    juice: '주스를 만들어요! 과일을 콕콕 믹서에 넣어 보세요!',
    cookie: '쿠키를 만들어요! 좋아하는 모양을 콕콕 찍어 보세요!',
    riceball: '주먹밥을 만들어요! 밥 속에 맛있는 재료를 콕콕 넣어 보세요!',
    ramen: '라면을 만들어요! 냄비를 콕 눌러서 물을 부어 보세요!',
    donut: '도넛을 만들어요! 기름을 콕 눌러서 도넛을 튀겨 보세요!',
    omurice: '오므라이스를 만들어요! 볶음밥에 재료를 콕콕 넣어 보세요!',
    hotdog: '핫도그를 만들어요! 소시지를 콕콕 눌러서 데굴데굴 구워 보세요!',
    cupcake: '컵케이크를 만들어요! 컵을 콕 눌러서 반죽을 부어 보세요!',
    cotton: '솜사탕을 만들어요! 좋아하는 색깔 설탕을 콕 넣어 보세요!',
    mandu: '만두를 만들어요! 밀대로 반죽을 쓱쓱 밀어 보세요!',
    tteokbokki: '떡볶이를 만들어요! 팬을 콕 눌러서 빨간 양념을 부어 보세요!',
    burger: '햄버거를 만들어요! 팬을 콕 눌러서 고기를 구워 보세요!',
    spaghetti: '스파게티를 만들어요! 냄비를 콕 눌러서 면을 넣어 보세요!',
    curry: '카레라이스를 만들어요! 채소를 콕콕 눌러서 썰어 보세요!',
    coffee: '커피를 만들어요! 컵을 콕 눌러서 커피 머신에 놓아 보세요!',
    friedegg: '달걀프라이를 만들어요! 달걀을 콕콕 눌러서 톡톡 깨 보세요!',
    popcorn: '팝콘을 만들어요! 옥수수를 콕콕 냄비에 넣어 보세요!',
    bingsu: '팥빙수를 만들어요! 손잡이를 빙글빙글 돌려서 얼음을 갈아 보세요!',
    bungeo: '붕어빵을 만들어요! 틀을 콕 눌러서 반죽을 부어 보세요!',
    goguma: '군고구마를 만들어요! 고구마를 콕콕 눌러서 은박지로 싸 보세요!',
    tteokgalbi: '고구마떡갈비를 만들어요! 고기랑 고구마를 콕콕 그릇에 넣어 보세요!',
    oikimchi: '오이김치를 만들어요! 오이를 콕콕 눌러서 썰어 보세요!',
    donkatsu: '돈가스를 만들어요! 콕콕 눌러서 밀가루, 달걀, 빵가루 옷을 입혀 보세요!',
    jelly: '탱글탱글 젤리를 만들어요! 좋아하는 젤리 물을 콕콕 컵에 부어 보세요!',
    pudding: '푸딩을 만들어요! 컵을 콕 눌러서 달콤한 캐러멜을 부어 보세요!',
    bibimbap: '비빔밥을 만들어요! 밥 위에 나물이랑 맛있는 재료를 콕콕 올려 보세요!',
    kimchijeon: '김치전을 만들어요! 김치랑 채소를 콕콕 반죽에 넣어 보세요!',
    gyeranmari: '계란말이를 만들어요! 달걀물에 맛있는 재료를 콕콕 넣어 보세요!',
    sodapop: '소다팝을 만들어요! 좋아하는 색깔 시럽을 콕콕 컵에 부어 보세요!'
  })[m.id],
  kitchenBibimMix: () => '숟가락으로 쓱싹쓱싹! 빙글빙글 비벼 보세요!',
  kitchenJeonPan: () => '반죽 완성! 팬을 콕 눌러서 반죽을 부어 보세요!',
  kitchenJeonReady: () => '지글지글! 팬을 톡 눌러서 휙 뒤집어 보세요!',
  kitchenJeonFlip: () => '휘익! 하늘 높이 휙!',
  kitchenEggBeat: () => '손가락으로 빙글빙글 달걀을 풀어 보세요!',
  kitchenEggPan: () => '이제 팬을 콕 눌러서 달걀물을 부어 보세요!',
  kitchenEggPour: () => '주르륵! 달걀물을 부어요!',
  kitchenEggRoll: () => '다 익었어요! 콕콕 눌러서 돌돌 말아 보세요!',
  kitchenSodaPour: () => '치익! 뽀글뽀글 소다를 부어요!',
  kitchenSodaTop: () => '뽀글뽀글! 컵을 톡 누르면 톡톡 터져요! 얼음이랑 과일도 올려 보세요!',
  kitchenGogumaFire: () => '숯불 위에 올려서 구워요! 타닥타닥!',
  kitchenGogumaDing: () => '다 구워졌어요! 고구마를 콕 눌러서 호호 까 보세요!',
  kitchenGogumaOpen: () => '호호! 노랗게 잘 익었어요!',
  kitchenKnead: () => '손가락으로 빙글빙글 조물조물 섞어 보세요!',
  kitchenShape: () => '콕콕 눌러서 동글동글 떡갈비를 빚어 보세요!',
  kitchenKimchiAdd: () => '그릇에 담았어요! 빨간 고춧가루랑 채소를 넣어 보세요!',
  kitchenKimchiMix: () => '손가락으로 빙글빙글 조물조물 버무려 보세요!',
  kitchenDip: (i) => ['밀가루 옷!', '달걀 옷!', '빵가루 옷!'][i] || '바삭바삭!',
  kitchenKatsuReady: () => '옷을 다 입었어요! 기름을 콕 눌러서 튀겨 보세요!',
  kitchenKatsuFry: () => '지글지글! 돈가스를 튀겨요!',
  kitchenKatsuSauce: () => '바삭바삭! 손가락으로 쓱쓱 소스를 뿌려 보세요!',
  kitchenFridge: () => '냉장고에 쏙! 차갑게 굳혀요!',
  kitchenChillDing: () => '띵! 탱글탱글 굳었어요! 컵을 톡 눌러서 접시에 뒤집어 보세요!',
  kitchenWobble: () => '톡 누르면 탱글탱글! 맛있는 걸 올려 보세요!',
  kitchenCaramel: () => '주르륵! 달콤한 캐러멜을 부어요!',
  kitchenPuddingNext: () => '이제 컵을 콕 눌러서 푸딩물을 부어 보세요!',
  kitchenEggCover: () => '폭신폭신 달걀 이불을 덮어요!',
  kitchenShake: () => '냄비를 흔들흔들! 팝콘이 펑펑 튀어요!',
  kitchenPopDone: () => '펑펑! 팝콘이 가득 됐어요!',
  kitchenPopFlavor: () => '이제 맛있는 맛을 입혀 보세요!',
  kitchenBingsuTop: () => '사르르 눈꽃 얼음! 팥이랑 맛있는 걸 올려 보세요!',
  kitchenBungeoClose: () => '뚜껑을 덮고 구워요. 지글지글!',
  kitchenBungeoFlip: () => '지글지글! 톡 눌러서 틀을 뒤집어 보세요!',
  kitchenBungeoDing: () => '띵! 붕어빵이 다 구워졌어요!',
  kitchenTwoYolks: () => '우와! 노른자가 두 개예요!',
  kitchenEggDone: () => '노릇노릇! 달걀프라이가 다 익었어요!',
  kitchenDraw: () => '손가락으로 쓱쓱 그림을 그려 보세요!',
  kitchenCupcakeDing: () => '띵! 컵케이크가 다 구워졌어요! 크림으로 쓱쓱 꾸며 보세요!',
  kitchenSpin: () => '손가락으로 빙글빙글 돌려 보세요!',
  kitchenFold: () => '반으로 접어요! 이제 가장자리를 콕콕 눌러 주름을 잡아 보세요!',
  kitchenSteam: () => '모락모락! 찜기에 쪄요!',
  kitchenSaucePour: () => '빨간 양념을 부어요! 맛있는 재료를 넣어 보세요!',
  kitchenStir: () => '숟가락으로 휘휘 저어 보세요!',
  kitchenPattyFlip: () => '지글지글! 톡 눌러서 고기를 뒤집어 보세요!',
  kitchenBun: () => '빵을 덮어요. 햄버거 완성!',
  kitchenPasta: () => '면을 퐁당 넣어요!',
  kitchenPastaSauce: () => '이제 소스랑 재료를 골라 보세요!',
  kitchenTwirl: () => '포크로 돌돌돌 말아 보세요!',
  kitchenCurryPot: () => '냄비에 퐁당! 넣고 싶은 재료를 넣어 보세요!',
  kitchenBeans: () => '원두 통을 콕 눌러서 갈아 보세요!',
  kitchenGrind: () => '드르륵드르륵! 원두를 갈아요!',
  kitchenBrewBtn: () => '이제 커다란 버튼을 콕 눌러 보세요!',
  kitchenBrew: () => '쪼르르! 커피가 나와요!',
  kitchenCoffeeAdd: () => '우유랑 맛있는 걸 넣어 보세요!',
  kitchenBlend: () => '윙윙윙! 믹서로 갈아요!',
  kitchenJuicePour: () => '쪼르륵! 컵에 따라요!',
  kitchenCookieDing: () => '띵! 쿠키가 다 구워졌어요! 예쁘게 꾸며 보세요!',
  kitchenPress: () => '콕콕 눌러서 꾹꾹 뭉쳐 보세요!',
  kitchenWrap: () => '김으로 감싸요. 주먹밥 완성!',
  kitchenWater: () => '쏴아! 물을 부어요!',
  kitchenBoil: () => '보글보글 물이 끓어요! 라면이랑 재료를 넣어 보세요!',
  kitchenFry: () => '지글지글! 도넛을 튀겨요!',
  kitchenGlaze: () => '노릇노릇! 이제 맛있는 옷을 입혀 보세요!',
  kitchenPour: () => '주르륵! 반죽을 부어요!',
  kitchenFlipped: () => '휙! 뒤집었어요!',
  kitchenCandle: () => '초를 꽂아요! 반짝반짝!',
  kitchenBlow: () => '후우! 촛불을 껐어요!',
  kitchenFill: () => '이제 재료를 콕콕 올려 보세요!',
  kitchenRoll: () => '돌돌돌 말아요!',
  kitchenCut: () => '칼로 콕콕 썰어 보세요!',
  kitchenIng: (id) => `${INGREDIENTS[id].name}!`,
  kitchenFav: (g) => `와아! ${INGREDIENTS[g.fav].name}! ${attachJosa(g.name, '이/가')} 제일 좋아하는 거예요!`,
  kitchenFull: () => '와아, 가득 찼어요!',
  kitchenBread: () => '빵을 덮어요. 샌드위치 완성!',
  kitchenTopping: () => '이제 맛있는 재료를 올려 보세요!',
  kitchenBake: () => '오븐에 넣고 구워요. 지글지글!',
  kitchenDing: () => '띵! 피자가 다 구워졌어요!',
  kitchenStick: () => '이제 과일을 꼬치에 끼워 보세요!',
  kitchenServe: () => '다 만들었어요! 손님에게 갖다 주세요!',
  kitchenYum: (g) => `냠냠! 정말 맛있어요! ${attachJosa(g.name, '이/가')} 고맙대요!`,
  kitchenYumFav: (g) => `냠냠! 좋아하는 ${INGREDIENTS[g.fav].name}까지! ${attachJosa(g.name, '이/가')} 엄청 행복하대요!`,
  // 🏥 병원 놀이
  hospArrive: (p, sym) => `똑똑! ${attachJosa(p.name, '이/가')} 병원에 왔어요. ${sym.map(k => ({ fever: '열이 펄펄 나요', nose: '콧물이 줄줄 나요', wound: '넘어져서 아야 했어요' }[k])).join('. 그리고 ')}!`,
  hospTempGo: () => '체온계를 귀에 살짝 대 보세요. 열이 있는지 재 봐요!',
  hospTemp: (temp, fever) => (fever ? `삐빅! ${temp.toFixed(1)}도! 열이 나요. 시원한 열 시트를 이마에 붙여 주세요!` : `삐빅! ${temp.toFixed(1)}도! 열이 없어요. 튼튼해요!`),
  hospSheetDone: () => '이마에 착! 시원해요. 열이 내려가요!',
  hospThroatGo: () => '이번엔 목을 봐요. 손전등을 입에 비춰 보세요!',
  hospAh: () => '아아~',
  hospThroatDone: (fever) => (fever ? '목이 조금 빨개요. 푹 쉬면 금방 나아요!' : '목이 아주 튼튼해요!'),
  hospSteth: () => '먼저 청진기로 콩닥콩닥 심장 소리를 들어 봐요. 가슴에 콕콕 대 보세요!',
  hospStethDone: () => '콩닥콩닥! 심장 소리가 씩씩해요!',
  hospNose: () => '콧물을 빼 줄까요? 콧물 기계의 버튼을 눌러 켜 보세요!',
  hospNoseOn: () => '위잉! 이제 노즐을 잡고 콧구멍에 쏙 넣어 보세요!',
  hospNoseOther: () => '쏙! 이번엔 다른 쪽 콧구멍도 해 볼까요?',
  hospNoseDone: () => '콧물이 다 나왔어요! 코가 뻥 뚫렸어요!',
  hospCream: () => '아야 한 곳에 약을 쓱쓱 발라 주세요!',
  hospCreamDone: () => '약을 다 발랐어요! 이제 밴드를 붙여 주세요!',
  hospBandDone: () => '밴드 짠! 이제 하나도 안 아파요!',
  hospCandy: () => '잘 참았어요! 선물로 달콤한 사탕을 손에 쥐여 주세요!',
  hospCandyDone: () => '와, 사탕이다! 고맙습니다!',
  hospThanks: (p) => `${attachJosa(p.name, '이/가')} 다 나았어요! 의사 선생님, 고맙습니다!`,
  hospWait: () => '반짝반짝 빛나는 도구를 골라 보세요!',
  // 🛁 뽀글뽀글 목욕 놀이
  bathPick: () => '누구랑 목욕할까요? 친구를 골라 주세요!',
  bathHello: (name) => `${name}랑 목욕해요! 비누로 뽀득뽀득 문질러 줘요.`,
  bathRinse: () => '거품이 가득! 이제 샤워기로 쏴아 헹궈요.',
  bathShake: () => '부르르르! 물방울이 튀어요!',
  bathYunaSplash: () => '첨벙첨벙! 유나가 신났어요!',
  bathTowel: () => '수건으로 물기를 닦닦 닦아 줘요.',
  bathDry: () => '드라이어로 위잉 말려 줘요.',
  bathCleanGo: () => '깨끗하게 다 헹궜어요! 그런데 바닥에 물이 많이 튀었어요. 청소 버튼을 눌러요.',
  bathClean: () => '밀대로 바닥 물기를 쓱쓱 밀어 줘요.',
  bathCleanDone: () => '바닥이 반짝반짝! 이제 수건 버튼을 누르면 욕조에서 나와요.',
  bathOut: () => '목욕 끝! 욕조에서 나와요. 몸을 콕 누르면 수건을 둘러 줘요.',
  bathCape: () => '배트맨~ 멋짐~~ 엄마한테 자랑해~',
  bathToRoom: () => '방으로 가서 드라이어로 위잉 말려 줘요.',
  bathDried: () => '보송보송해졌어요! 이제 우유 마시러 가요.',
  bathMilk: () => '우유를 눌러서 쪽쪽 마셔요.',
  bathMilkDone: () => '우유를 다 마셨어요! 이제 이를 닦아요.',
  bathBrush: () => '칫솔로 치카치카 이를 닦아 줘요.',
  bathBrushDone: () => '이가 반짝반짝! 이제 입을 헹궈요.',
  bathGargle: () => '컵을 눌러서 가글가글 입을 헹궈요.',
  bathReady: () => '이제 잘 준비 끝!',
  bathBedGo: () => '입을 깨끗하게 헹궜어요! 이제 코 자러 가요. 버튼을 눌러요.',
  bathBedIn: (who) => `${who === 'mom' ? '엄마' : '아빠'}랑 안방 침대에 올라가요. 영차!`,
  bathBlanket: () => '포근한 이불을 덮어요. 이불을 콕 눌러 줘요.',
  bathLight: () => '이제 불을 꺼요. 침대 위 전등을 눌러요.',
  bathNight: (who) => `${who === 'mom' ? '엄마가' : '아빠가'} 토닥토닥. 잘 자요, 좋은 꿈 꿔요!`,
  bathToy: (id) => ({ babyShark: '아기상어 뚜 루루 뚜루!', momShark: '엄마상어 뚜 루루 뚜루!', dadShark: '아빠상어 뚜 루루 뚜루!', turtle: '거북이가 엉금엉금 헤엄쳐요!', chickY: '노란 병아리 삐약삐약!', chickW: '하얀 병아리 삐약삐약!' })[id] || '',
  // 🏡 유나의 모험 (집 → 복도 → 엘리베이터)
  advStart: () => '유나네 집이에요! 가고 싶은 곳을 콕 눌러 보세요. 밖에 나가려면 현관으로 가요!',
  advShoesNeed: () => '밖에 나가려면 신발을 신어야 해요! 어떤 신발을 신을까요?',
  advShoesPicked: () => '신발을 신었어요! 이제 밖으로 나가요.',
  advShoesOn: () => '신발을 신었어요! 이제 현관문을 열고 나가요.',
  advCorridor: () => '복도에 나왔어요! 엘리베이터 쪽으로 걸어가요.',
  advCallHint: () => '엘리베이터 버튼을 콕 눌러 보세요!',
  advCalled: () => '버튼을 눌렀어요! 엘리베이터가 오고 있어요.',
  advArrive: () => '띵동! 엘리베이터가 왔어요. 안으로 들어가요!',
  advInside: () => '몇 층으로 갈까요? 밖에 나가려면 일 층을 눌러요!',
  advGo: (n) => `${n}층으로 가요!`,
  advHere: (n) => `여기가 ${n}층이에요.`,
  advWrong: (n) => `여기는 ${n}층이에요. 밖에 나가려면 일 층을 눌러요!`,
  advHold: (p) => `${p} 손을 꼭 잡았어요! 같이 가요.`,
  advWaitMom: () => '엄마는 군포시청으로 일하러 갔어요. 엄마 올 때까지 기다리면서 아빠랑 놀기로 해요!',
  advWaitDad: () => '아빠는 일하러 갔어요. 아빠 올 때까지 기다리면서 엄마랑 놀기로 해요!',
  advLobby: () => '일 층에 도착했어요! 왼쪽이나 오른쪽 계단으로 밖에 나가요.',
  advOutside: () => '밖에 나왔어요! 와, 바람이 시원해요. 이제 단지를 돌아다녀 봐요!',
  advBall: () => '통통통! 공이 굴러가요!',
  advTeddy: () => '곰돌이를 꼭 안아 줬어요!',
  advBlocks: () => '우와! 블록을 높이 높이 쌓았어요!',
  advGoHome: () => '우리 집 420동으로 돌아가요!',
  advComplex: () => '와! 우리 아파트 단지예요. 가고 싶은 곳을 콕 눌러 보세요!',
  advBack: () => '유나가 단지에 나와 있어요! 가고 싶은 곳을 콕 눌러 보세요.',
  advDong: (n) => (n === ADV_HOME_DONG ? `여기는 우리 집, ${n}동이에요!` : `여기는 ${n}동이에요!`),
  advPetAsk: () => '누구랑 같이 산책할까요?',
  advPetWith: (k) => (k === 'cat' ? '고양이랑 같이 산책해요!' : '강아지랑 같이 산책해요!'),
  advDadCar: () => '우와, 아빠 차다! 하얀색 아빠 차예요!',
  advDadCarBeep: () => '빵빵! 아빠 차가 인사해요!',
  advPick: (k) => (k === 'cicada' ? '유나가 매미 허물을 찾았어요! 매미가 벗어 놓은 옷이에요. 주머니에 쏙 넣었어요.' : `유나가 ${FIND_INFO[k].name}${FIND_INFO[k].obj} 주웠어요! 주머니에 쏙 넣었어요.`),
  advGarage: () => '여기는 지하주차장 입구예요! 차들이 땅속 주차장으로 들어가요.',
  advEngine: () => '부릉부릉! 아빠 차 시동이 걸렸어요. 다 같이 타러 가요!',
  advJoin: (k) => (k === 'mom' ? '엄마도 왔어요! 다 같이 아빠 차 타요.' : '아빠도 왔어요! 다 같이 아빠 차 타요.'),
  advSeat: () => '아빠가 유나를 카시트에 앉혀 줬어요. 안전벨트 딸깍!',
  advFamilyIn: () => '아빠는 운전석, 엄마는 뒷자리에 탔어요.',
  advDrive: () => '출발! 화살표를 눌러서 아빠 차를 움직여 봐요. 차는 찻길로만 다녀요.',
  advRoadOnly: () => '거기는 찻길이 아니에요! 차는 찻길로만 다녀요.',
  advGateWrong: () => '거기는 들어오는 길이에요. 나가는 길은 상가 쪽이에요!',
  advGateIn: () => '거기는 나가는 길이에요. 들어오는 길은 상가 반대쪽이에요!',
  advGateOpen: () => '차단기가 올라갔어요! 지나가요.',
  advGate: () => '여기는 단지 정문이에요! 상가 쪽 한 줄은 나가는 길, 반대쪽 두 줄은 들어오는 길이에요.',
  advCarOut: () => '아빠 차를 주차했어요. 다 같이 내렸어요!',
  advShop: () => '여기는 상가예요! 세븐일레븐 편의점이랑 여러 가게가 있어요.',
  advDaycare: () => '여기는 한라어린이집이에요! 친구들이 노래하고 놀아요.',
  advOffice: () => '여기는 관리사무소예요! 우리 단지를 돌봐 주는 곳이에요.',
  advAutoDrive: () => '부릉부릉, 그곳으로 출발! 찻길을 따라 가요.',
  advArrived: () => '도착했어요!',
  advGrandGo: () => '할머니 댁으로 출발! 삼익소월 아파트로 가요.',
  advGrandArrive: () => '삼익소월 아파트 382동에 왔어요! 할머니 할아버지가 나와 계세요. 콕 눌러 보세요!',
  advGrandHello: () => '할머니! 할아버지! 우리 같이 가요!',
  advSeat3: () => '유나는 엄마랑 맨 뒷자리로 쏙!',
  advGrandIn: () => '할아버지는 아빠 옆자리, 할머니는 그 뒷자리! 다 같이 출발해요!',
  advHomeGo: () => '우리 집으로 가요! 부릉부릉.',
  advSongAsk: () => '그래, 좋아! 무슨 노래 들을까?',
  advRedLight: () => '빨간불이에요! 멈춰서 기다려요.',
  advGreenGo: () => '초록불이에요! 출발!',
  advSkip: () => '슝~ 빨리 가 볼까요?',
  advSkipGrand: () => '할머니 댁에 거의 다 왔어요!',
  advSkipHome: () => '우리 집에 거의 다 왔어요!',
  advSkipThere: () => '거의 다 왔어요!',
  // 🛝 단지 산책 (AdventureWalk.js)
  advPlayground: () => '와, 놀이터다! 미끄럼틀, 그네, 시소, 모래놀이터가 있어요. 타고 싶은 것을 콕 눌러 보세요!',
  advSlideUp: () => '미끄럼틀 계단을 영차영차 올라가요!',
  advSlideDown: () => '슝! 미끄럼틀을 타고 내려왔어요. 신난다!',
  advSwing: (p) => `그네를 타요! 그네를 콕콕 누르면 ${p}가 더 높이 밀어 줘요.`,
  advSwingHigh: () => '우와, 높이 높이 올라가요! 줄을 꼭 잡아요.',
  advSeesaw: (p) => `${p}랑 시소를 타요! 쿵덕쿵덕, 올라갔다 내려갔다!`,
  advSand: () => '모래놀이를 해요! 모래를 콕콕 눌러서 모래성을 쌓아 봐요.',
  advSandDone: () => '우와! 멋진 모래성을 만들었어요!',
  advSandBoom: () => '와르르! 모래성이 무너졌어요. 다시 쌓아 볼까요?',
  advFlower: (id) => {
    const f = FLOWERS[id];
    if (id === 'nandina') return '빨간 열매가 조롱조롱 달린 남천이에요! 추운 겨울에도 예쁘지요? 열매는 먹으면 안 돼요.';
    return `음, 좋은 냄새! 이건 ${f.color} ${f.name}${hasBatchim(f.name) ? '이에요' : '예요'}. 꽃은 꺾지 않고 눈으로만 봐요.`;
  },
  advHello: (id) => ({
    guard: '유나가 배꼽 인사를 했어요. 경비 아저씨, 안녕하세요! 아저씨도 그래, 유나 안녕! 하고 웃어 주셨어요.',
    granny: '할머니, 안녕하세요! 할머니가 아이고, 인사도 잘하네! 하고 칭찬해 주셨어요.',
    parcel: '택배 아저씨, 안녕하세요! 수고하세요! 아저씨가 고마워, 유나야! 하셨어요.'
  })[id],
  advSquirrelHungry: () => '다람쥐다! 다람쥐가 배고픈가 봐요. 도토리나 밤, 솔방울을 주워서 줘 볼까요?',
  advFeed: (k) => `${FIND_INFO[k].name}${FIND_INFO[k].obj} 땅에 살며시 놓아 줬어요. 다람쥐는 만지지 않고 가만히 지켜봐요. 냠냠, 맛있게 먹어요!`,
  advChalk: () => '놀이터 흙바닥이에요! 손가락으로 흙에 쓱쓱 그림을 그려 봐요.',
  advChalkDone: () => '와, 흙에 멋진 그림을 그렸어요!',
  advChalkWet: () => '비가 와요. 흙 그림이 빗물에 금방 지워질 거예요.',
  advChalkRain: () => '비가 와서 흙 그림이 다 지워졌어요. 비가 그치면 또 그려요!',
  advBird: (kind) => kind === 'magpie' ? '까치가 깡충깡충 뛰어다녀요. 깍깍! 살금살금 봐요.' : '비둘기가 콕콕 모이를 먹고 있어요. 구구구! 살금살금 봐요.',
  advBirdFly: () => '푸드덕! 새들이 하늘로 날아갔어요. 안녕!',
  advCat: () => '야옹! 길고양이가 세수를 해요. 길고양이는 만지지 않고 멀리서 살금살금 지켜봐요.',
  toyGo: () => '장난감도서관에 가요! 가족센터로 출발!',
  toyPark: () => '가족센터에 도착했어요. 지하주차장으로 내려가요!',
  toyElev: () => '주차 끝! 엘리베이터 타고 2층으로 올라가요.',
  toyLobby: () => '2층에 왔어요! 앞에는 아이사랑 놀이터, 오른쪽에는 장난감 도서관이 있어요.',
  toyPlayIn: () => '아이사랑 놀이터예요! 와, 넓다! 방방, 미끄럼틀, 볼풀, 캠핑 놀이도 있어요. 어디로 가 볼까?',
  toySlide: () => '영차영차 올라가서, 쓩! 미끄럼틀 재밌다!',
  toyBalls: () => '볼풀이다! 알록달록 공이 퐁퐁!',
  toyJump: () => '방방! 높이높이 뛰어요!',
  toyJumpMany: () => '우와, 정말 높이 뛰었어요!',
  toyBlock: () => '블록을 벽에 착 붙였어요!',
  toyBlockMany: () => '블록 벽에 멋진 그림이 생겼어요!',
  toyTentIn: () => '텐트 안에 쏙! 캠핑 놀이해요.',
  toyLantern: () => '랜턴을 켰어요. 반짝반짝!',
  toyMarsh: () => '마시멜로를 노릇노릇 구웠어요. 냠냠!',
  toyDraw: () => '쓱쓱 그림을 그려요. 무슨 색으로 그릴까?',
  toyPiano: () => '띵동띵동, 피아노를 쳐요!',
  toyDoll: (k) => ({ panda: '판다 인형을 꼭 안아 줬어요. 폭신폭신!', lion: '사자 인형이에요. 어흥!', giraffe: '기린 인형은 목이 길~어요!' }[k]),
  toyLibIn: () => '장난감 도서관이에요! 빌리고 싶은 장난감을 두 개 골라요.',
  toyLibReturn: () => '지난번에 빌린 장난감은 반납했어요. 새로 두 개 골라요!',
  toyPick: (id) => { const n = TOY_BY_ID[id].name; return `${n}${hasBatchim(n) ? '을' : '를'} 골랐어요!`; },
  toyPickTwo: (id) => { const n = TOY_BY_ID[id].name; return `${n}${hasBatchim(n) ? '을' : '를'} 골랐어요! 두 개를 다 골랐어요. 빌리기를 눌러요.`; },
  toyMax: () => '두 개까지만 빌릴 수 있어요.',
  toyLent: () => '대출 완료! 장난감은 집 거실에 놓아 둘게요. 다 놀면 다시 바꾸러 와요!',
  toyHome: () => '이제 집으로 가요!',
  toyPlay: (id) => TOY_BY_ID[id].play,
  // 👴 용인 할아버지 댁 (하마비마을 동일하이빌 210동 506호, 고양이 흥민 · 스므리)
  ygGo: () => '용인 할아버지 댁에 가요! 흥민이랑 스므리도 보러 가자!',
  ygTrip: () => '고속도로를 타고 슝슝! 용인 할아버지 댁으로 가요.',
  ygArrive: () => '용인에 왔어요! 210동 지하주차장으로 내려가요.',
  ygElev: () => '주차 끝! 엘리베이터를 타요. 할아버지 댁은 5층! 5 버튼을 콕 눌러요.',
  ygFloor: () => '5층에 도착! 506호가 할아버지 댁이에요. 초인종을 눌러 봐요.',
  ygOpen: () => '아이고, 우리 유나 왔구나! 어서 들어와라.',
  ygHouseIn: () => '할아버지 댁은 넓어요! 흥민이랑 스므리가 어디 있나 찾아볼까?',
  ygPet: (k) => (k === 'heungmin' ? '치즈 고양이 흥민이를 쓰담쓰담! 골골골, 기분이 좋대요.' : '고등어 고양이 스므리를 쓰담쓰담! 골골골, 기분이 좋대요.'),
  ygMeow: (k) => (k === 'heungmin' ? '흥민이가 야옹! 하고 인사해요.' : '스므리가 야옹! 하고 인사해요.'),
  ygWand: () => '낚싯대를 흔들흔들! 흥민이랑 스므리가 폴짝폴짝 잡으러 와요!',
  ygSnack: () => '츄르 간식이다! 흥민이랑 스므리가 냠냠 맛있게 먹어요.',
  ygBox: () => '고양이는 상자를 좋아해요. 쏙 들어갔어요!',
  ygTower: () => '캣타워 꼭대기로 폴짝폴짝! 높은 데서 쿨쿨 낮잠 자요.',
  ygGrandpa: () => '할아버지 꼭 안아 드려요. 할아버지 사랑해요!',
  ygFridge: () => '할아버지가 요구르트를 주셨어요. 고맙습니다!',
  ygBye: () => '할아버지 안녕히 계세요! 흥민아, 스므리야, 또 올게!',
  smArrive: () => '삼익소월 아파트 382동에 도착! 할머니 댁으로 올라가요.',
  smElev: () => '엘리베이터 타고 3층으로 가요! 반짝이는 3을 콕!',
  smFloor: () => '3층이에요! 304호가 할머니 할아버지 댁이에요.',
  smHouseIn: () => '할머니, 할아버지, 이모! 유나 왔어요!',
  smMusic: () => '할아버지가 음악을 틀어 주셨어요! 레코드판이 빙글빙글, 둠칫둠칫!',
  smAmp: () => '앰프에 불이 들어와요! 반짝반짝.',
  smSpeaker: () => '쿵쿵! 할아버지 스피커는 정말 커요.',
  smMessy: () => '조심조심! 거실에 줄이 엉켜 있어요. 넘어지지 않게 살금살금.',
  smGrandpa: () => '할아버지 사랑해요! 꼭 안아 드려요.',
  smGrandma: () => '할머니가 맛있는 과일을 주셨어요! 냠냠.',
  smImo: () => '이모랑 까꿍 놀이! 까꿍!',
  smBye: () => '할머니, 할아버지, 이모 안녕히 계세요! 또 올게요!',
  smSeeOff: () => '할머니 할아버지가 배웅 나오셨어요! 같이 가려면 콕 눌러 보세요.',
  storeGo: () => '세븐일레븐 편의점에 장 보러 가요!',
  storeIn: () => '딩동! 어서 오세요, 세븐일레븐이에요. 사고 싶은 걸 콕 눌러서 바구니에 담아요!',
  storePick: (id) => { const n = STORE_BY_ID[id].name; return `${n}${hasBatchim(n) ? '을' : '를'} 바구니에 담았어요!`; },
  storeFull: () => '바구니가 꽉 찼어요! 이제 계산하러 가요.',
  storeEmpty: () => '바구니가 비어 있어요. 먼저 사고 싶은 걸 담아요!',
  storeCounter: () => '계산대에 왔어요. 물건을 하나씩 콕 눌러서 삑! 찍어요.',
  storeCard: () => '다 찍었어요! 카드를 카드 리더기에 쏙 꽂아 주세요.',
  storePaid: () => '결제가 완료되었습니다. 카드를 빼 주세요.',
  storeThanks: () => '감사합니다! 봉투에 담아 드릴게요. 안녕히 가세요!',
  storeBye: () => '장보기 끝! 맛있는 걸 많이 샀어요.',
  storeOut: () => '편의점에서 나왔어요. 다음에 또 와요!',
  advCatNoTouch: () => '쉿! 길고양이는 깜짝 놀랄 수 있어서 만지지 않아요. 여기서 지켜봐요.',
  advCatRoll: () => '고양이가 발라당 누웠어요! 기분이 좋은가 봐요.',
  advCatRun: () => '고양이가 강아지를 보고 깜짝 놀라 도망갔어요!',
  advScootOn: (who = 'dad') => `헬멧 쓰고, 킥보드 출발! ${who === 'mom' ? '엄마가' : '아빠가'} 뒤에서 밀어 줄게요. 가고 싶은 곳을 콕 눌러요!`,
  advSchoolGo: () => '엄마랑 손 잡고 한라어린이집에 가요! 420동 뒷길로 걸어가요.',
  advSchoolDad: () => '아빠는 회사에 가요. 오늘은 엄마랑 손 잡고 한라어린이집에 가요!',
  advSchoolWay: () => '어린이집 가는 길이에요. 친구들이 기다리고 있어요!',
  advSchoolArrive: () => '한라어린이집에 도착했어요! 선생님이 마중 나오셨어요.',
  advDcStairs: () => '대문을 열고, 엄마 손 꼭 잡고 계단을 조심조심 내려가요. 선생님이 아래에서 기다리고 계세요!',
  advTeacherHi: () => '유나야, 안녕! 어서 와. 오늘도 친구들이랑 재미있게 놀자!',
  advSchoolBye: () => '엄마, 다녀오겠습니다! 엄마가 손을 흔들어 줘요.',
  advPickup: () => '엄마가 데리러 왔어요! 친구들아, 내일 또 만나!',
  dcIn: () => '햇살반 교실이에요! 친구들이랑 장난감을 가지고 놀아 봐요.',
  dcToy: (k) => ({ blocks: '블록을 높이높이 쌓아요!', blocksFall: '와르르! 블록이 무너졌어요. 다시 쌓아 볼까요?', car: '부릉부릉! 자동차가 빙글빙글 달려요.', kitchen: '보글보글, 맛있는 요리를 만들어요.', xylo: '도레미파솔라시! 실로폰 소리가 예뻐요.', bear: '곰 인형을 꼭 안아 줘요.', ball: '데굴데굴, 공이 굴러가요!' }[k] || ''),
  dcFriendHi: (name) => `${name}${(name.charCodeAt(name.length - 1) - 0xac00) % 28 ? '아' : '야'}, 안녕! 같이 놀자!`,
  dcBackDoor: () => '뒷문으로 나왔어요! 놀이터랑 텃밭이 있어요. 방울토마토가 자라고 있네요!',
  dcInside: () => '다시 교실로 들어왔어요.',
  dcTomato: () => '방울토마토를 똑! 빨갛게 잘 익었어요.',
  dcTomatoGreen: () => '초록 방울토마토는 아직 덜 익었어요. 조금 더 기다려요.',
  dcTomatoAll: () => '빨간 방울토마토를 다 땄어요! 바구니에 가득해요.',
  dcWater: () => '물을 주면 방울토마토가 쑥쑥 자라요!',
  dcSlide: () => '미끄럼틀 슝!',
  dcSwing: () => '그네를 타요! 앞으로, 뒤로, 슝슝!',
  dcRider: () => '오리 흔들말을 타요! 흔들흔들.',
  dcTeacher: () => '선생님, 안녕하세요! 선생님이 손을 흔들어 주셨어요.',
  dcPlay: (k) => ({ tall: '우와, 블록을 높이높이 쌓았어요!', roof: '지붕을 올렸어요! 멋진 집이 완성됐어요!', honk: '빵빵! 자동차가 인사해요.', lap: '한 바퀴를 돌았어요! 부릉부릉 최고예요!', cookIn: '퐁당! 냄비에 넣었어요.', cookNeed: '냄비에 재료를 먼저 넣어 볼까요?', stir: '이제 숟가락으로 빙글빙글 저어요!', soup: '맛있는 수프 완성! 잘 먹겠습니다!', songGo: '반짝이는 건반을 따라 콕콕 쳐 봐요!', song: '작은 별을 다 쳤어요! 짝짝짝!', bearPat: '곰돌이 머리를 쓰담쓰담! 곰돌이가 좋아해요.', bearTickle: '간질간질! 곰돌이가 깔깔 웃어요.', bearFive: '하이파이브! 짝!', bearHug: '꼬옥! 곰돌이도 유나를 안아 줘요.', bearEat: '냠냠! 곰돌이가 맛있게 먹어요.', bearDress: '와, 곰돌이가 멋쟁이가 됐어요!', goal: '골인! 우와, 멋진 슛이에요!', save: '곰돌이가 막았어요! 다시 차 볼까요?', miss: '아깝다! 다시 한 번 차 볼까요?' }[k] || ''),
  advScootWet: (kind) => kind === 'snow' ? '눈이 와서 길이 미끄러워요. 눈이 오면 킥보드는 위험해서 타면 안 돼요!' : '비가 와서 길이 미끄러워요. 비가 오면 킥보드는 위험해서 타면 안 돼요!',
  advScootOff: () => '킥보드에서 내렸어요. 이제 걸어가요!',
  advPuddle: () => '첨벙첨벙! 물웅덩이에서 신나게 뛰었어요!',
  advSnowStart: () => '눈사람을 만들어요! 콕콕 눌러서 눈을 굴려 봐요.',
  advSnowDone: () => '우와, 눈사람 완성! 눈사람이 웃고 있어요.',
  advSnowHug: () => '눈사람을 꼭 안아 줬어요. 아이 차가워!',
  advWeather: (k) => ({
    clear: '오늘은 해님이 반짝반짝, 맑은 날이에요!',
    partly: '오늘은 하늘에 구름이 둥실둥실 떠 있어요!',
    cloudy: '오늘은 하늘이 흐려요. 구름이 해님을 가렸어요.',
    rain: '비가 주룩주룩 와요! 우산을 쓰고 걸어요. 물웅덩이도 생겼어요!',
    snow: '하얀 눈이 펑펑 와요! 눈 위를 걸으면 발자국이 생겨요.',
    snowy: '밤새 하얀 눈이 쌓였어요! 눈사람을 만들어 볼까요?',
    fog: '안개가 자욱해요. 멀리가 잘 안 보여요.',
    night: '깜깜한 밤이에요. 하늘에 달님이 떴어요!'
  })[k] || '오늘은 해님이 반짝반짝, 맑은 날이에요!',
  advCold: () => '날이 추워요! 털모자를 쓰고 따뜻하게 다녀요.',
  advHot: () => '날이 더워요! 물을 많이 마셔요.',
  advSeason: (s) => ({
    spring: '봄이 왔어요! 벚나무 밑에 떨어진 벚꽃잎을 주워 봐요.',
    summer: '여름이에요! 맴맴, 나무에 붙은 매미 허물을 찾아봐요.',
    autumn: '가을이에요! 나무 밑에서 도토리랑 밤, 빨간 단풍잎을 주워 봐요.',
    winter: '겨울이에요! 나무 밑에서 솔방울을 주워 봐요.'
  })[s],
  advTreasure: () => '유나가 밖에서 주워 온 보물들이에요! 바구니에 예쁘게 모아 두었어요.',
  advTreasureEmpty: () => '보물 바구니가 비어 있어요. 밖에 나가서 보물을 주워 와요!',

  // 📸 동물 · 탈것 · 바다생물 소리 / 🍎 과일
  itemSound: (item) => `${item.name}! ${item.soundText}`,
  tasty: (item) => `맛있는 ${item.name}!`,

  // ❓ 퀴즈
  quiz: (name, isVehicle) => `${attachJosa(name, '은/는')} ${isVehicle ? '어디 있을까요?' : '누구일까요?'}`,

  // 🦁 동물 과일 먹이기
  feedWish: (animal, food) => `배고파요, ${attachJosa(animal.name, '이/가')} 맛있는 ${attachJosa(food.name, '을/를')} 먹고 싶대요!`,
  feedPraise: (food, idx) => [
    `냠냠! ${food.name} 정말 맛있어요! 고마워요!`,
    `와아! ${food.name} 최고예요! 냠냠 맛있어요!`,
    `냠냠 꿀꺽! 달콤한 ${food.name} 맛있어요! 배가 든든해요!`
  ][idx],
  feedWrongFood: (animal, food) => `으응, 이거 말고! ${attachJosa(animal.name, '은/는')} ${attachJosa(food.name, '을/를')} 먹고 싶대요.`,
  feedWrongAnimal: (animal, food) => `나는 아니에요. ${animal.name}에게 ${attachJosa(food.name, '을/를')} 주세요!`,
  // 🚗 우리 동네 (TownGame.jsx)
  townWelcome: () => '우리 동네 군포예요! 가고 싶은 곳을 콕 눌러 봐요!',
  townHow: (s) => `${s.name}에 갈까요? 무엇을 타고 갈까요?`,
  townCarGo: (s) => `아빠 차 출발! 부릉부릉, ${toRo(s.name)} 가요!`,
  townPickup: () => '아빠 차가 데리러 와요! 부릉부릉!',
  townWalkGo: (s) => `${s.name}까지 아장아장 걸어가요!`,
  townBusPick: (s) => `${s.name}에 가는 버스를 찾아봐요!`,
  townBusWrong: (s) => `이 버스는 ${s.name}에 안 가요. 다른 버스를 찾아봐요!`,
  townBusOk: (name) => `${busSpoken(name)} 버스를 타요! 카드를 삑!`,
  townBusNext: (s) => `곧 ${s.name}에 도착해요! 내릴 때는 벨을 눌러요!`,
  townBell: () => '띵동! 다음 정류장에서 내려요!',
  townBusAlight: (s) => `${s.name}에서 내려요! 기사님, 고맙습니다!`,
  townNoBus: (s) => `${s.name}에는 버스가 바로 안 가요. 아빠 차를 타고 가요!`,
  townTransfer: () => '여기서 다른 버스로 갈아타요! 어떤 버스를 탈까요?',
  townBusNextTransfer: () => '곧 갈아탈 정류장이에요! 벨을 눌러요!',
  townMetroGo: (s) => `지하철을 타고 ${toRo(s.name)} 가요! 칙칙폭폭!`,
  townMetroStop: (s) => `이번 역은 ${s.name}입니다.`,
  townArrive: (s) => s.desc,
  townStampAll: () => '우와! 우리 동네 도장을 모두 모았어요! 최고예요!',
  townCrossAsk: (t) => `옆 동네 ${t.name}에 갈까요? 무엇을 타고 갈까요?`,
  townCrossCar: (t) => `아빠 차를 타고 ${toRo(t.name)} 가요! 부릉부릉!`,
  townCrossMetro: (t) => `지하철을 타고 ${toRo(t.name)} 가요! 칙칙폭폭!`,
  townCrossArrive: (t) => `${t.name}에 왔어요! 어디에 가 볼까요?`,
  townNeedStation: () => '지하철은 역에서 탈 수 있어요! 먼저 역으로 가 봐요!',
  townMetroWalk: (st) => `가까운 ${st.name}까지 걸어가서 지하철을 타요!`,
  townMetroTransfer: (st, line) => `${st.name}에서 ${lineName(line)}으로 갈아타요!`,

  // 🌱 무 뽑기 (RadishGame.jsx)
  radishWelcome: () => '무 밭에 왔어요! 뽑고 싶은 무를 콕 눌러 보세요!',
  radishGrab: () => '무 잎을 꽉 잡았어요! 손가락으로 위로 쭉 당겨 보세요!',
  radishGiantGrab: () => '우와, 엄청 커다란 왕무예요! 영차 영차 당겨 봐요!',
  radishHeave: (i) => ['끙차!', '영차!', '으라차차!'][i],
  radishChorus: () => '영차 영차! 다 같이 영차!',
  radishWiggle: () => '좌우로 흔들흔들 하면 더 잘 뽑혀요!',
  radishAlmost: () => '조금만 더! 무가 쑥쑥 올라와요!',
  radishPop: (size) => ({ small: '쏙! 귀여운 꼬마 무가 뽑혔어요!', mid: '쑥! 무가 뽑혔어요!', big: '쑤욱! 큼직한 무가 뽑혔어요!', giant: '쑤우욱! 커다란 왕무가 뽑혔어요! 다 같이 엉덩방아 쿵!' }[size]),
  radishClean: () => '흙이 잔뜩 묻었어요. 쓱쓱 털어 주세요!',
  radishCleanDone: () => '깨끗해졌어요! 하얗고 예쁜 무예요. 콕 눌러서 바구니에 넣어요!',
  radishBasket: (n) => `바구니에 쏙! 무 ${KOR_COUNT[n] || n} 개!`,
  radishStuck: (h) => `꿈쩍도 안 해요! ${attachJosa(h.name, '을/를')} 불러 볼까요?`,
  radishCall: (h) => `${h.call}, 도와주세요!`,
  radishCome: (h) => `${attachJosa(h.name, '이/가')} 도와주러 왔어요! 다 같이 영차 영차 당겨요!`,
  radishGiantDone: () => '다 같이 힘을 모으니까 왕무가 뽑혔어요! 최고예요!',
  radishAllDone: () => '무를 모두 뽑았어요! 유나 최고! 새 밭에서 또 뽑아 볼까요?',
  radishNewField: () => '새 밭에 무가 쑥쑥 자랐어요! 뽑고 싶은 무를 콕 눌러 보세요!'
};

// 앱에서 나올 수 있는 모든 문장 목록 (MP3 생성 스크립트용)
export function collectVoiceLines({ animals, fruits, vehicles, feedAnimals, foods, oceanCreatures, puzzles, towns }) {
  const { TOWN_LIST, TRANSFERS, SPOT_BY_ID } = towns;
  const learn = [];
  [...animals, ...fruits, ...vehicles].forEach(it => learn.push(VOICE.lnFind(it), VOICE.lnFindOk(it), VOICE.lnFindNo(it)));
  COUNT_THINGS.forEach(t => { learn.push(VOICE.lnCountStart(t)); for (let n = 1; n <= COUNT_MAX; n++) learn.push(VOICE.lnCountAll(t, n)); });
  for (let n = 1; n <= COUNT_MAX; n++) learn.push(VOICE.lnNum(n));
  COUNT_THINGS.forEach(t => { for (let n = 1; n <= COUNT_MAX; n++) learn.push(VOICE.lnGive(t, n)); });
  [...animals, ...fruits, ...vehicles].forEach(it => learn.push(VOICE.lnMemName(it)));
  learn.push(VOICE.lnMemStart(), VOICE.lnMemDone(), VOICE.lnShadow());
  HANGUL.forEach(h => learn.push(VOICE.lnHg(h), VOICE.lnHgFind(h)));
  learn.push(VOICE.lnAbcWhere(), VOICE.lnAbcOk(), VOICE.lnAbcAgain());
  COUNT_THINGS.forEach(t => [true, false].forEach(b => learn.push(VOICE.lnBigQ(t, b), VOICE.lnMoreQ(t, b))));
  [true, false].forEach(b => learn.push(VOICE.lnBigOk(b), VOICE.lnBigNo(b), VOICE.lnMoreOk(b), VOICE.lnMoreNo(b)));
  LEARN_COLORS.forEach(c => learn.push(VOICE.lnColorFind(c), VOICE.lnColorOk(c), VOICE.lnColorNo(c)));
  const lines = [...learn, VOICE.puzzleWrong(), VOICE.paintFxWiggle(), VOICE.paintFxBounce(), VOICE.paintFxRainbow(), VOICE.paintFxReplay(), VOICE.paintFxEmpty()];
  puzzles.forEach(t => lines.push(VOICE.puzzleStart(t), VOICE.puzzleDone(t)));
  oceanCreatures.forEach(c => lines.push(VOICE.itemSound(c)));
  lines.push(VOICE.aquaWelcome(), VOICE.aquaWelcomeBack(), VOICE.aquaHungry(), VOICE.aquaDirty(), VOICE.aquaFeed(),
    VOICE.aquaWaterChange(), VOICE.aquaClean(), VOICE.aquaPearl(), VOICE.aquaNeedMore(), VOICE.aquaFull(), VOICE.aquaNotSick(), VOICE.aquaHealMode(), VOICE.aquaNight(), VOICE.aquaTankFresh(), VOICE.aquaTankSea(), VOICE.aquaSleepTap(), VOICE.aquaHermitMove(), VOICE.aquaDolphinJump());
  FISH_SPECIES.forEach(sp => {
    lines.push(VOICE.aquaGrow(sp, 'juvenile'), VOICE.aquaGrow(sp, 'adult'), VOICE.aquaNewFish(sp), VOICE.aquaSadFish(sp), VOICE.aquaRelease(sp), VOICE.aquaShiny(sp), VOICE.aquaSick(sp), VOICE.aquaHeal(sp));
    if (sp.babyName) {
      // 다 크기 전에는 어릴 때 이름(올챙이)으로 부른다
      const baby = { ...sp, name: sp.babyName };
      lines.push(VOICE.aquaSadFish(baby), VOICE.aquaRelease(baby), VOICE.aquaShiny(baby), VOICE.aquaSick(baby), VOICE.aquaHeal(baby));
    }
    const bt = breedOf(sp.id).type;
    if (!sp.noBreed) lines.push(VOICE.aquaPregnant(sp, bt), ...(bt === 'live' ? [VOICE.aquaBirth(sp)] : [VOICE.aquaEggs(sp), VOICE.aquaHatch(sp)]));
    Object.keys(STAGE_NAMES).forEach(stage => lines.push(VOICE.aquaFishInfo(sp, stage)));
  });
  lines.push(VOICE.farmWelcome(), VOICE.farmWelcomeBack(), VOICE.farmHungry(), VOICE.farmDirty(), VOICE.farmPoop(), VOICE.farmFeed(), VOICE.farmWash(), VOICE.farmWashMode(),
    VOICE.farmGift(), VOICE.farmNeedMore(), VOICE.farmSick(), VOICE.farmHeal(), VOICE.farmNotSick(), VOICE.farmHealMode(), VOICE.farmNight(), VOICE.farmSleepTap(), VOICE.farmRelease(),
    VOICE.farmRain(), VOICE.farmSnow(), VOICE.farmRainbow(), VOICE.farmWater(), VOICE.farmThirsty(), VOICE.farmRipe(), VOICE.farmFavorite(), VOICE.farmMeat());
  CROPS.forEach(c => lines.push(VOICE.farmPlant(c), VOICE.gardenHarvest(c)));
  lines.push(VOICE.gardenWelcome(), VOICE.gardenRain(), VOICE.gardenBug(), VOICE.gardenBugGone(), VOICE.gardenEnough(), VOICE.gardenPickSeed(), VOICE.farmBasketFeed(), VOICE.farmBasketEmpty());
  FARM_SPECIES.forEach(sp => {
    lines.push(VOICE.farmNew(sp), VOICE.farmGrow(sp, 'young'), VOICE.farmGrow(sp, 'adult'));
    Object.keys(FARM_STAGE_NAMES).forEach(stage => lines.push(VOICE.farmInfo(farmSpeciesAt(sp.id, stage), stage)));
    const bt = farmBreedOf(sp.id).type;
    lines.push(VOICE.farmPregnant(sp, bt), ...(bt === 'egg' ? [VOICE.farmEggs(sp), VOICE.farmHatch(sp)] : [VOICE.farmBirth(sp)]));
  });
  lines.push(VOICE.trainWelcome(), VOICE.trainGo(), VOICE.trainStop(), VOICE.trainFull(), VOICE.trainWaitTrain(), VOICE.trainBoxWrong(), VOICE.trainUnload(),
    VOICE.trainRed(), VOICE.trainGreen(), VOICE.trainNewStation(), VOICE.trainNeedMore(), VOICE.trainBuy());
  TRAIN_STATIONS.forEach(st => {
    lines.push(VOICE.trainArrive(st));
    PASSENGERS.forEach(id => lines.push(VOICE.trainBoard(FARM_BY_ID[id], st)));
  });
  PASSENGERS.forEach(id => lines.push(VOICE.trainAlight(FARM_BY_ID[id])));
  for (let n = 1; n <= 12; n++) lines.push(VOICE.trainCount(n));
  Object.values(CARGO_COLORS).forEach(c => lines.push(VOICE.trainBox(c), VOICE.trainBoxOk(c), VOICE.trainBoxNoCar(c)));
  for (let n = 1; n <= SHOP_COUNT_MAX; n++) lines.push(VOICE.shopCount(n));
  lines.push(VOICE.shopCard(), VOICE.shopCardShort(), VOICE.shopCardOk(), VOICE.shopScan(), VOICE.shopScanShort(), VOICE.shopPay(), VOICE.shopPayShort(), VOICE.shopBye(), VOICE.shopPiggy(), VOICE.shopThanks(),
    VOICE.shopNothing(), VOICE.shopMarket(), VOICE.shopNoMoney(), VOICE.shopShelfFull());
  for (let n = 1000; n <= TOTAL_MAX; n += 1000) lines.push(VOICE.shopTotal(n));
  BILLS.forEach(v => lines.push(VOICE.shopBill(v)));
  lines.push(VOICE.roomHomeThink(), VOICE.roomStamp(), VOICE.roomHomeSellAsk(), VOICE.roomLeaveAsk(), VOICE.roomSellStamp(), VOICE.roomHomeSold(), VOICE.roomLeft(), VOICE.roomSwapAsk(), VOICE.roomBigger(), VOICE.roomSmaller(), VOICE.roomSwapStamp(), VOICE.roomRentAsk(), VOICE.roomRentPaid());
  ANIMAL_FRIENDS.forEach(f => lines.push(VOICE.roomRentIn(f), VOICE.roomRentOut(f)));
  lines.push(VOICE.roomCloset(), VOICE.roomWear(), VOICE.roomHello(), VOICE.roomMove(), VOICE.roomNeedMoney(), VOICE.roomSkin(), VOICE.roomStash(), VOICE.roomRefund(), VOICE.roomNight(), VOICE.roomSit(), VOICE.roomPotty(), VOICE.roomHands(), VOICE.roomSleep(), VOICE.roomNice());
  lines.push(VOICE.roomInvite(), VOICE.roomGuestHi(), VOICE.roomGuestBye(), VOICE.roomGuestFull(), VOICE.roomParty(), VOICE.roomSnack(), VOICE.roomPets(), VOICE.roomPetFull(), VOICE.roomPetFeed(), VOICE.roomPetWash(), VOICE.roomPetClean(), VOICE.roomPetBall());
  [...DAYCARE_FRIENDS, ...ANIMAL_FRIENDS].forEach(f => lines.push(VOICE.roomGuest(f)));
  PETS.forEach(p => lines.push(VOICE.roomPetNew(p), VOICE.roomPetHungry(p), VOICE.roomPetGrow(p), VOICE.roomPetAdult(p), ...(p.cage ? [VOICE.roomCageLook(p)] : [])));
  ROOM_ITEMS.filter(i => i.act === 'cage').forEach(i => lines.push(VOICE.roomNeedCage(i)));
  lines.push(VOICE.roomPetPat(), VOICE.roomPetMist(), VOICE.roomCageEmpty(), VOICE.roomCageSleep(), VOICE.roomWhat(), VOICE.roomWowToy(), VOICE.roomServe(), VOICE.roomServed(), VOICE.roomDoll(), VOICE.roomTogether(), VOICE.roomSellMode(), VOICE.roomSellAsk(), VOICE.roomSold());
  HOMES.forEach((h, i) => { lines.push(VOICE.roomBuyHome(h)); if (i < HOMES.length - 1) lines.push(VOICE.roomOrder(h)); });
  ROOM_ITEMS.forEach(i => lines.push(VOICE.roomBuy(i)));
  SHOP_GOODS.forEach(a => lines.push(VOICE.shopSoldOut(a), VOICE.shopBuy(a)));
  COUNTER_GOODS.forEach(a => lines.push(VOICE.shopCooked(a)));
  lines.push(VOICE.shopThief(), VOICE.shopThiefOk(), VOICE.shopThiefGone(), VOICE.shopSanta(), VOICE.shopSantaGift(), VOICE.shopSantaMoney(), VOICE.shopSantaBye(), VOICE.shopClass(), VOICE.shopTeacher(), ...DAYCARE_FRIENDS.map(f => VOICE.shopFriend(f)), VOICE.roomAuto(), VOICE.roomAutoSome());
  lines.push(VOICE.shopSelf(), VOICE.shopFill(), VOICE.roomAsk(), VOICE.shopWide(), ...MART_LV.slice(2).map(l => VOICE.shopWideOk(l)), VOICE.shopPromoAsk(), VOICE.shopPromoEnd(), VOICE.shopPromoRest(), VOICE.shopGiveUp(), VOICE.shopGiveUpPay(), ...PROMOS.map(p => VOICE.shopPromo(p)));
  KITCHEN_GUESTS.filter(g => !g.party).forEach(g => lines.push(VOICE.shopBig(g)));
  lines.push(...SEASONS.map(s => VOICE.season(s)), VOICE.openCut(), VOICE.openDone(), VOICE.deptPrice(), VOICE.branchGrowAsk(), ...Object.values(STORE_LV).flatMap(k => k.slice(2)).map(l => VOICE.branchGrow(l)), VOICE.branchMap(), VOICE.branchHome(), VOICE.roomMoveMode());
  REGIONS.forEach(r => lines.push(VOICE.branchTap(r)));
  Object.values(TOWN_BY_ID).forEach(t => lines.push(VOICE.branchSpot(t), VOICE.branchOpen(t)));
  KITCHEN_GUESTS.filter(g => !g.party).forEach(g => lines.push(VOICE.branchHire(g)));
  KITCHEN_GUESTS.forEach(g => lines.push(VOICE.shopWelcome(g)));
  lines.push(VOICE.townWelcome(), VOICE.townPickup(), VOICE.townBell(), VOICE.townTransfer(), VOICE.townBusNextTransfer(), VOICE.townStampAll());
  TOWN_LIST.forEach(tw => {
    lines.push(VOICE.townCrossAsk(tw), VOICE.townCrossCar(tw), VOICE.townCrossMetro(tw), VOICE.townCrossArrive(tw));
    tw.METRO_STATIONS.forEach(id => lines.push(VOICE.townMetroGo(tw.SPOT_BY_ID[id]), VOICE.townMetroStop(tw.SPOT_BY_ID[id])));
    tw.TOWN_SPOTS.forEach(s => lines.push(VOICE.townHow(s), VOICE.townCarGo(s), VOICE.townWalkGo(s), VOICE.townBusPick(s), VOICE.townBusWrong(s), VOICE.townBusNext(s), VOICE.townBusAlight(s), VOICE.townNoBus(s), VOICE.townArrive(s)));
    tw.ALL_ROUTES.forEach(r => lines.push(VOICE.townBusOk(r.name)));
  });
  lines.push(VOICE.townNeedStation());
  TOWN_LIST.forEach(tw => tw.METRO_STATIONS.forEach(id => lines.push(VOICE.townMetroWalk(tw.SPOT_BY_ID[id]))));
  TRANSFERS.forEach(x => lines.push(VOICE.townMetroTransfer(SPOT_BY_ID[x.id], x.line)));   // 갈아타는 역 (금정·사당)
  COUNTER_GOODS.forEach(a => {
    for (let n = 1; n <= ASK_MAX_N; n++) lines.push(VOICE.shopAsk(a, n));
    lines.push(VOICE.shopFind(a));
  });
  KITCHEN_GUESTS.forEach(g => lines.push(VOICE.kitchenArrive(g), VOICE.kitchenFav(g), VOICE.kitchenYum(g), VOICE.kitchenYumFav(g)));
  KITCHEN_MENUS.forEach(m => lines.push(VOICE.kitchenMenu(m)));
  Object.keys(INGREDIENTS).forEach(id => lines.push(VOICE.kitchenIng(id)));
  lines.push(VOICE.kitchenFull(), VOICE.kitchenBread(), VOICE.kitchenTopping(), VOICE.kitchenBake(), VOICE.kitchenDing(), VOICE.kitchenStick(), VOICE.kitchenServe(),
    VOICE.kitchenPour(), VOICE.kitchenFlipped(), VOICE.kitchenCandle(), VOICE.kitchenBlow(), VOICE.kitchenFill(), VOICE.kitchenRoll(), VOICE.kitchenCut(),
    VOICE.kitchenBlend(), VOICE.kitchenJuicePour(), VOICE.kitchenCookieDing(), VOICE.kitchenPress(), VOICE.kitchenWrap(), VOICE.kitchenWater(), VOICE.kitchenBoil(), VOICE.kitchenFry(), VOICE.kitchenGlaze(),
    VOICE.kitchenEggCover(), VOICE.kitchenDraw(), VOICE.kitchenCupcakeDing(), VOICE.kitchenSpin(), VOICE.kitchenFold(), VOICE.kitchenSteam(), VOICE.kitchenSaucePour(), VOICE.kitchenStir(),
    VOICE.kitchenPattyFlip(), VOICE.kitchenBun(), VOICE.kitchenPasta(), VOICE.kitchenPastaSauce(), VOICE.kitchenTwirl(), VOICE.kitchenCurryPot(), VOICE.kitchenBeans(), VOICE.kitchenGrind(), VOICE.kitchenBrewBtn(), VOICE.kitchenBrew(), VOICE.kitchenCoffeeAdd(),
    VOICE.kitchenShake(), VOICE.kitchenPopDone(), VOICE.kitchenPopFlavor(), VOICE.kitchenBingsuTop(), VOICE.kitchenBungeoClose(), VOICE.kitchenBungeoFlip(), VOICE.kitchenBungeoDing(), VOICE.kitchenTwoYolks(), VOICE.kitchenEggDone(),
    VOICE.kitchenGogumaFire(), VOICE.kitchenGogumaDing(), VOICE.kitchenGogumaOpen(), VOICE.kitchenKnead(), VOICE.kitchenShape(), VOICE.kitchenKimchiAdd(), VOICE.kitchenKimchiMix(),
    VOICE.kitchenDip(0), VOICE.kitchenDip(1), VOICE.kitchenDip(2), VOICE.kitchenKatsuReady(), VOICE.kitchenKatsuFry(), VOICE.kitchenKatsuSauce(),
    VOICE.kitchenFridge(), VOICE.kitchenChillDing(), VOICE.kitchenWobble(), VOICE.kitchenCaramel(), VOICE.kitchenPuddingNext(),
    VOICE.kitchenBibimMix(), VOICE.kitchenJeonPan(), VOICE.kitchenJeonReady(), VOICE.kitchenJeonFlip(), VOICE.kitchenEggBeat(), VOICE.kitchenEggPan(), VOICE.kitchenEggPour(), VOICE.kitchenEggRoll(),
    VOICE.kitchenSodaPour(), VOICE.kitchenSodaTop());
  HOSPITAL_PATIENTS.forEach(p => { lines.push(VOICE.hospThanks(p)); HOSPITAL_SYMPTOMS.forEach(sym => lines.push(VOICE.hospArrive(p, sym))); });
  HOSPITAL_TEMPS.fever.forEach(v => lines.push(VOICE.hospTemp(v, true)));
  HOSPITAL_TEMPS.normal.forEach(v => lines.push(VOICE.hospTemp(v, false)));
  lines.push(VOICE.hospTempGo(), VOICE.hospSheetDone(), VOICE.hospThroatGo(), VOICE.hospAh(), VOICE.hospThroatDone(true), VOICE.hospThroatDone(false));
  lines.push(VOICE.hospSteth(), VOICE.hospStethDone(), VOICE.hospNose(), VOICE.hospNoseOn(), VOICE.hospNoseOther(), VOICE.hospNoseDone(), VOICE.hospCream(), VOICE.hospCreamDone(),
    VOICE.hospBandDone(), VOICE.hospCandy(), VOICE.hospCandyDone(), VOICE.hospWait());
  lines.push(VOICE.bathPick(), VOICE.bathRinse(), VOICE.bathShake(), VOICE.bathYunaSplash(), VOICE.bathTowel(), VOICE.bathDry(), VOICE.bathCleanGo(), VOICE.bathClean(), VOICE.bathCleanDone(), VOICE.bathOut(), VOICE.bathCape(), VOICE.bathToRoom(), VOICE.bathDried(), VOICE.bathMilk(), VOICE.bathMilkDone(), VOICE.bathBrush(), VOICE.bathBrushDone(), VOICE.bathGargle(), VOICE.bathReady(), VOICE.bathBedGo(), VOICE.bathBlanket(), VOICE.bathLight(),
    ...['mom', 'dad'].flatMap(w => [VOICE.bathBedIn(w), VOICE.bathNight(w)]),
    ...['멍멍이', '야옹이', '유나', '깡총이', '곰돌이', '판다', '꿀꿀이', '펭펭이'].map(n => VOICE.bathHello(n)),
    ...['babyShark', 'momShark', 'dadShark', 'turtle', 'chickY', 'chickW'].map(id => VOICE.bathToy(id)));
  lines.push(VOICE.advStart(), VOICE.advShoesNeed(), VOICE.advShoesPicked(), VOICE.advShoesOn(), VOICE.advCorridor(), VOICE.advCallHint(), VOICE.advCalled(), VOICE.advArrive(), VOICE.advInside(), VOICE.advLobby(), VOICE.advOutside(), ...['엄마', '아빠'].flatMap(p => [VOICE.advHold(p)]), VOICE.advBall(), VOICE.advTeddy(), VOICE.advBlocks());
  for (let n = 1; n <= ADV_FLOORS; n++) lines.push(VOICE.advGo(n), VOICE.advHere(n), VOICE.advWrong(n));
  lines.push(VOICE.advComplex(), VOICE.advGoHome(), VOICE.advBack(), ...ADV_DONGS.map(n => VOICE.advDong(n)), VOICE.advPetAsk(), VOICE.advPetWith('dog'), VOICE.advPetWith('cat'), VOICE.advDadCar(), VOICE.advDadCarBeep(), VOICE.advGarage(), VOICE.advPick('acorn'), VOICE.advPick('chestnut'),
    VOICE.advEngine(), VOICE.advJoin('mom'), VOICE.advJoin('dad'), VOICE.advSeat(), VOICE.advFamilyIn(), VOICE.advDrive(), VOICE.advRoadOnly(), VOICE.advGateWrong(), VOICE.advGateIn(),
    VOICE.advGateOpen(), VOICE.advGate(), VOICE.advCarOut(), VOICE.advShop(), VOICE.advDaycare(), VOICE.advOffice(), VOICE.advAutoDrive(), VOICE.advArrived(),
    ...Object.keys(FIND_INFO).map(k => VOICE.advPick(k)), ...['acorn', 'chestnut', 'pinecone'].map(k => VOICE.advFeed(k)), ...Object.keys(FLOWERS).map(k => VOICE.advFlower(k)), ...Object.keys(NEIGHBORS).map(k => VOICE.advHello(k)),
    ...['엄마', '아빠'].flatMap(p => [VOICE.advSwing(p), VOICE.advSeesaw(p)]), ...['clear', 'partly', 'cloudy', 'rain', 'snow', 'snowy', 'fog', 'night'].map(k => VOICE.advWeather(k)), ...['spring', 'summer', 'autumn', 'winter'].map(k => VOICE.advSeason(k)),
    VOICE.advPlayground(), VOICE.advSlideUp(), VOICE.advSlideDown(), VOICE.advSwingHigh(), VOICE.advSand(), VOICE.advSandDone(), VOICE.advSandBoom(), VOICE.advSquirrelHungry(), VOICE.advPuddle(), VOICE.advScootOn('dad'), VOICE.advScootOn('mom'), VOICE.advSchoolGo(), VOICE.advSchoolDad(), VOICE.advSchoolWay(), VOICE.advSchoolArrive(), VOICE.advDcStairs(), VOICE.dcBackDoor(), VOICE.dcInside(), VOICE.dcTomato(), VOICE.dcTomatoGreen(), VOICE.dcTomatoAll(), VOICE.dcWater(), VOICE.dcSlide(), VOICE.dcSwing(), VOICE.dcRider(), VOICE.advTeacherHi(), VOICE.advSchoolBye(), VOICE.advPickup(), VOICE.dcIn(), VOICE.dcTeacher(), ...['blocks', 'blocksFall', 'car', 'kitchen', 'xylo', 'bear', 'ball'].map(k => VOICE.dcToy(k)), ...['tall', 'roof', 'honk', 'lap', 'cookIn', 'cookNeed', 'stir', 'soup', 'songGo', 'song', 'bearPat', 'bearTickle', 'bearFive', 'bearHug', 'bearEat', 'bearDress', 'goal', 'save', 'miss'].map(k => VOICE.dcPlay(k)), ...['현근', '현빈', '준우', '사랑', '지유', '소율', '예원'].map(n => VOICE.dcFriendHi(n)), VOICE.advScootWet('rain'), VOICE.advScootWet('snow'), VOICE.advScootOff(), VOICE.advChalk(), VOICE.advChalkDone(), VOICE.advChalkWet(), VOICE.advChalkRain(), VOICE.advBird('pigeon'), VOICE.advBird('magpie'), VOICE.advBirdFly(), VOICE.advCat(), VOICE.advCatNoTouch(), VOICE.storeGo(), VOICE.storeIn(), ...['toyGo', 'toyPark', 'toyElev', 'toyLobby', 'toyPlayIn', 'toySlide', 'toyBalls', 'toyJump', 'toyJumpMany', 'toyBlock', 'toyBlockMany', 'toyTentIn', 'toyLantern', 'toyMarsh', 'toyDraw', 'toyPiano', 'toyLibIn', 'toyLibReturn', 'toyMax', 'toyLent', 'toyHome', 'ygGo', 'ygTrip', 'ygArrive', 'ygElev', 'ygFloor', 'ygOpen', 'ygHouseIn', 'ygWand', 'ygSnack', 'ygBox', 'ygTower', 'ygGrandpa', 'ygFridge', 'ygBye', 'smArrive', 'smElev', 'smFloor', 'smHouseIn', 'smMusic', 'smAmp', 'smSpeaker', 'smMessy', 'smGrandpa', 'smGrandma', 'smImo', 'smBye', 'smSeeOff'].map(k => VOICE[k]()), ...['heungmin', 'smuri'].flatMap(k => [VOICE.ygPet(k), VOICE.ygMeow(k)]), ...['panda', 'lion', 'giraffe'].map(k => VOICE.toyDoll(k)), ...TOYS.flatMap(t => [VOICE.toyPick(t.id), VOICE.toyPickTwo(t.id), VOICE.toyPlay(t.id)]), ...STORE_ITEMS.map(it => VOICE.storePick(it.id)), VOICE.storeFull(), VOICE.storeEmpty(), VOICE.storeCounter(), VOICE.storeCard(), VOICE.storePaid(), VOICE.storeThanks(), VOICE.storeBye(), VOICE.storeOut(), VOICE.advCatRoll(), VOICE.advCatRun(),
    VOICE.advSnowStart(), VOICE.advSnowDone(), VOICE.advSnowHug(), VOICE.advCold(), VOICE.advHot(), VOICE.advTreasure(), VOICE.advTreasureEmpty(),
    VOICE.advGrandGo(), VOICE.advGrandArrive(), VOICE.advGrandHello(), VOICE.advSeat3(), VOICE.advGrandIn(), VOICE.advSongAsk(), VOICE.advHomeGo(), VOICE.advWaitMom(), VOICE.advWaitDad(),
    VOICE.advRedLight(), VOICE.advGreenGo(), VOICE.advSkip(), VOICE.advSkipGrand(), VOICE.advSkipHome(), VOICE.advSkipThere());
  lines.push(VOICE.radishWelcome(), VOICE.radishGrab(), VOICE.radishGiantGrab(), VOICE.radishChorus(), VOICE.radishWiggle(), VOICE.radishAlmost(),
    VOICE.radishClean(), VOICE.radishCleanDone(), VOICE.radishGiantDone(), VOICE.radishAllDone(), VOICE.radishNewField());
  [0, 1, 2].forEach(i => lines.push(VOICE.radishHeave(i)));
  Object.keys(RADISH_SIZES).forEach(k => lines.push(VOICE.radishPop(k)));
  for (let n = 1; n <= FIELD_NORMAL + 1; n++) lines.push(VOICE.radishBasket(n));
  RADISH_HELPERS.forEach(h => lines.push(VOICE.radishStuck(h), VOICE.radishCall(h), VOICE.radishCome(h)));
  [...animals, ...fruits, ...vehicles].forEach(i => lines.push(i.soundText ? VOICE.itemSound(i) : VOICE.tasty(i)));
  fruits.forEach(i => lines.push(VOICE.tasty(i)));
  animals.forEach(i => lines.push(VOICE.quiz(i.name, false)));
  vehicles.forEach(i => lines.push(VOICE.quiz(i.name, true)));
  foods.forEach(f => {
    for (let i = 0; i < FEED_PRAISE_COUNT; i++) lines.push(VOICE.feedPraise(f, i));
    feedAnimals.forEach(a => lines.push(VOICE.feedWish(a, f), VOICE.feedWrongFood(a, f), VOICE.feedWrongAnimal(a, f)));
  });
  return [...new Set(lines)];
}
