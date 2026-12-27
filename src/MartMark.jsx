// 위쪽 메뉴에 나오는 본점 마크 (2 YN 식자재 · 3 U-MART · 4 어스필드). 1단계는 예전 장바구니 그림을 쓴다. 큰 로고는 martLogo.js
import React from 'react';
export const MART_HUE = [null, 'var(--leaf)', '#1f55a8', '#d93a48', '#4a3a8f'];
export default function MartMark({ lv }) {
  return <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><rect width="44" height="44" fill={MART_HUE[lv]} />
    {lv === 2 && <><path d="M8 8h28v16q-1 9-14 13Q9 33 8 24z" fill="#ffd02e" /><text x="22" y="26" textAnchor="middle" fontFamily="Paperlogy, sans-serif" fontSize="15" fill="#143a75">YN</text></>}
    {lv === 3 && <><path d="M13.500 15v9a8.500 8.500 0 0 0 17 0v-9" fill="none" stroke="#fff" strokeWidth="8" /><path d="M15 13a7 6.500 0 0 1 14 0" fill="none" stroke="#ffc93c" strokeWidth="2.600" strokeLinecap="round" /></>}
    {lv === 4 && <><clipPath id="mm4"><circle cx="22" cy="22" r="13.500" /></clipPath><circle cx="22" cy="22" r="16" fill="none" stroke="#eccb7c" strokeWidth="1.600" /><g clipPath="url(#mm4)" fill="#eccb7c"><path d="M6 26q14-8 32-1v14H6z" opacity="0.5" /><path d="M6 31q18-6 32 0v8H6z" /></g><path d="M25 9l1.600 5.400L32 16l-5.400 1.600L25 23l-1.600-5.400L18 16l5.400-1.600z" fill="#fff0c4" /></>}
  </svg>;
}
