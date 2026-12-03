// 📖 그림 동화책 (움직이는 그림책과 따로, 그림 한 장 + 글로 넘겨 보는 책)
// 그림은 scripts/bremen-art.mjs 가 만든 public/picturebook/<id>/pNN.svg, 글은 그림책 여성 목소리(SunHi)로 읽는다
// 첫 쪽(0)은 표지: 그림 위에 제목을 얹고 title 을 읽는다

export const PICTURE_BOOKS = [
  {
    id: 'bremen',
    title: '브레멘 음악대',
    by: '그림 형제 옛이야기',
    dir: '/picturebook/bremen/',
    color: '#f6e7c8', ink: '#7a4a24',
    pages: [
      { img: 'p00.svg', text: '브레멘 음악대. 그림 형제 옛이야기.' },
      { img: 'p01.svg', text: '옛날 옛날, 방앗간에 늙은 당나귀가 살았어요. 당나귀는 이제 무거운 짐을 나르기가 힘들었어요. "그래! 브레멘에 가서 음악대가 되어야지!"' },
      { img: 'p02.svg', text: '길을 가다 보니 늙은 개가 지쳐서 앉아 있었어요. "개야, 나랑 같이 브레멘에 가자. 너는 북을 둥둥 치렴!" "좋아, 멍멍!"' },
      { img: 'p03.svg', text: '조금 더 가니 고양이가 시무룩하게 앉아 있었어요. "고양이야, 너도 같이 가자. 너는 노래를 잘하잖아!" "좋아, 야옹!"' },
      { img: 'p04.svg', text: '농장 대문 위에서는 수탉이 꼬끼오 울고 있었어요. "수탉아, 우리랑 같이 브레멘 음악대가 되자!" "좋아, 꼬끼오!"' },
      { img: 'p05.svg', text: '당나귀, 개, 고양이, 수탉은 사이좋게 브레멘으로 길을 떠났어요. 랄라 랄라, 콧노래가 절로 나왔어요.' },
      { img: 'p06.svg', text: '해가 지고 깜깜한 숲에 왔어요. "어? 저기 반짝반짝 불빛이 보여요!" 넷은 불빛을 따라 걸어갔어요.' },
      { img: 'p07.svg', text: '창문 안을 들여다보니, 도둑들이 맛있는 음식을 잔뜩 차려 놓고 먹고 있었어요.' },
      { img: 'p08.svg', text: '"우리 음악으로 도둑들을 쫓아내자!" 당나귀 위에 개, 개 위에 고양이, 고양이 위에 수탉이 올라가 다 함께 노래했어요. 히힝! 멍멍! 야옹! 꼬끼오!' },
      { img: 'p09.svg', text: '"으악, 괴물이다!" 깜짝 놀란 도둑들은 숲속으로 멀리멀리 도망갔어요.' },
      { img: 'p10.svg', text: '네 친구는 맛있는 음식을 배불리 먹고, 따뜻한 집에서 쿨쿨 잠이 들었어요.' },
      { img: 'p11.svg', text: '그 뒤로 네 친구는 그 집에서 함께 노래하며 오래오래 행복하게 살았답니다. 끝!' }
    ]
  }
];

export const PICTURE_BOOK_END_LINE = '재미있었어요? 다른 책도 읽어 볼까요?';

export function collectPictureBookLines() {
  const lines = [PICTURE_BOOK_END_LINE];
  PICTURE_BOOKS.forEach(b => b.pages.forEach(p => lines.push(p.text)));
  return lines;
}
