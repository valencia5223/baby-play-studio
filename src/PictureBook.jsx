// 📖 그림 동화책 읽기 화면: 종이책처럼 그림 한 장 + 글, 책장을 넘기듯 다음 쪽으로 (pictureBookData.js)
// 글은 그림책 여성 목소리로 읽고, '저절로 넘기기'면 다 읽은 뒤 다음 쪽으로 넘어간다
import React, { useEffect, useRef, useState } from 'react';
import { PICTURE_BOOK_END_LINE } from './pictureBookData.js';

const JUA = "'Paperlogy', 'Gowun Dodum', sans-serif";
const STORY_FONT = "'Gowun Dodum', 'Paperlogy', serif";

const CSS = `
@keyframes pb-turn-next { from { transform: perspective(1600px) rotateY(-70deg); opacity: 0.2; } to { transform: perspective(1600px) rotateY(0); opacity: 1; } }
@keyframes pb-turn-prev { from { transform: perspective(1600px) rotateY(70deg); opacity: 0.2; } to { transform: perspective(1600px) rotateY(0); opacity: 1; } }
.pb-next { animation: pb-turn-next 0.55s cubic-bezier(.2,.7,.3,1) both; transform-origin: left center; }
.pb-prev { animation: pb-turn-prev 0.55s cubic-bezier(.2,.7,.3,1) both; transform-origin: right center; }
@media (prefers-reduced-motion: reduce) { .pb-next, .pb-prev { animation: none; } }
`;

export default function PictureBook({ book, audio, playLine, stopLine, onClose }) {
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState('next');
  const [auto, setAuto] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [ended, setEnded] = useState(false);
  const autoRef = useRef(true);
  const timers = useRef([]);
  const swipe = useRef(null);
  const after = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const pg = book.pages[page];

  useEffect(() => () => { clear(); stopLine(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // 다음 그림을 미리 받아 두기
  useEffect(() => { const n = book.pages[page + 1]; if (n) { const im = new Image(); im.src = book.dir + n.img; } }, [book, page]);

  // 쪽을 펼치면 읽어 주고, 다 읽으면(저절로 넘기기면) 다음 쪽
  useEffect(() => {
    if (ended) return undefined;
    clear();
    let done = false;
    const finish = () => {
      if (done) return; done = true; setSpeaking(false);
      if (autoRef.current) after(() => go(1), 1800);
    };
    setSpeaking(true);
    after(() => playLine(pg.text, finish), 650);
    after(finish, 2000 + pg.text.length * 240);   // 소리가 안 나도 넘어가도록
    return () => { done = true; };
  }, [page, ended]);   // eslint-disable-line react-hooks/exhaustive-deps

  const go = (d) => {
    const n = page + d;
    if (n < 0) return;
    clear(); stopLine(); setSpeaking(false);
    audio.playFreq && audio.playFreq(d > 0 ? 620 : 420, 'sine', 0.09, 0.2);
    if (n >= book.pages.length) {
      setEnded(true);
      audio.playFanfare && audio.playFanfare();
      after(() => playLine(PICTURE_BOOK_END_LINE), 1100);
      return;
    }
    setDir(d > 0 ? 'next' : 'prev'); setPage(n);
  };
  const restart = () => { clear(); stopLine(); setEnded(false); setDir('next'); setPage(0); };

  const onDown = (e) => { swipe.current = { x: e.clientX, y: e.clientY, at: Date.now() }; };
  const onUp = (e) => {
    const s = swipe.current; swipe.current = null; if (!s || ended) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - s.at < 900) go(dx < 0 ? 1 : -1);
  };

  const navBtn = (extra) => ({
    position: 'absolute', top: '50%', marginTop: '-34px', width: '68px', height: '68px', borderRadius: '50%', border: 'none', cursor: 'pointer', touchAction: 'manipulation',
    background: 'rgba(255,250,240,0.92)', color: book.ink, fontSize: '1.8rem', boxShadow: '0 8px 18px -8px rgba(60,40,20,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...extra
  });
  const isCover = page === 0;

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.7rem', borderRadius: '28px', padding: '0.8rem', background: 'linear-gradient(180deg, #8a5a36 0%, #6e4527 100%)' }}>
      <style>{CSS}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
        <button onClick={onClose} style={{ border: 'none', borderRadius: '22px', padding: '0 18px', height: '48px', cursor: 'pointer', fontFamily: JUA, fontSize: '1.05rem', background: 'rgba(255,248,235,0.18)', color: '#fff4e0' }}>📚 책장</button>
        <div style={{ flex: 1, fontFamily: JUA, fontSize: '1.3rem', color: '#ffedc8', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>📖 {book.title}</div>
        {!ended && (
          <button onClick={() => { const on = !autoRef.current; autoRef.current = on; setAuto(on); if (on && !speaking) after(() => go(1), 600); }}
            style={{ border: 'none', borderRadius: '22px', padding: '0 16px', height: '48px', cursor: 'pointer', fontWeight: 800, fontSize: '0.9rem', background: auto ? '#f0c27a' : 'rgba(255,248,235,0.18)', color: auto ? '#5a3418' : '#fff4e0' }}>
            {auto ? '▶︎ 저절로 넘기기' : '⏸ 손으로 넘기기'}
          </button>
        )}
      </div>

      {/* 책 한 쪽: 위에 그림, 아래에 글 (종이 바탕) */}
      <div onPointerDown={onDown} onPointerUp={onUp} style={{ flex: 1, minHeight: 0, position: 'relative', borderRadius: '10px 22px 22px 10px', background: '#fbf4e4', boxShadow: 'inset 14px 0 18px -12px rgba(90,60,30,0.45), 0 18px 34px -16px rgba(0,0,0,0.6)', padding: 'clamp(10px, 2vw, 22px)', display: 'flex', flexDirection: 'column', gap: '12px', overflow: 'hidden', touchAction: 'pan-y' }}>
        {ended ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '18px' }}>
            <img src={book.dir + book.pages[book.pages.length - 1].img} alt="" style={{ maxWidth: 'min(70%, 560px)', maxHeight: '55%', borderRadius: '12px', boxShadow: '0 10px 24px -14px rgba(60,40,20,0.6)' }} />
            <div style={{ fontFamily: JUA, fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', color: book.ink }}>끝! 재미있었어요? 👏</div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button onClick={restart} style={{ border: 'none', borderRadius: '24px', padding: '0 22px', height: '56px', cursor: 'pointer', fontFamily: JUA, fontSize: '1.1rem', background: '#fde9c4', color: '#7a4a24' }}>🔁 처음부터 다시</button>
              <button onClick={onClose} style={{ border: 'none', borderRadius: '24px', padding: '0 22px', height: '56px', cursor: 'pointer', fontFamily: JUA, fontSize: '1.1rem', background: '#c9844a', color: '#ffffff' }}>📚 다른 책</button>
            </div>
          </div>
        ) : (
          <div key={page} className={dir === 'next' ? 'pb-next' : 'pb-prev'} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src={book.dir + pg.img} alt="" draggable={false} style={{ maxWidth: '100%', maxHeight: '100%', aspectRatio: '3 / 2', objectFit: 'contain', borderRadius: '6px', boxShadow: '0 6px 16px -10px rgba(60,40,20,0.55)', userSelect: 'none' }} />
              {isCover && (
                <div style={{ position: 'absolute', left: 0, right: 0, top: '6%', display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
                  <div style={{ background: 'rgba(255,249,236,0.9)', border: `3px solid ${book.ink}`, borderRadius: '18px', padding: '8px 28px 10px', textAlign: 'center', boxShadow: '0 8px 20px -10px rgba(60,40,20,0.6)' }}>
                    <div style={{ fontFamily: JUA, fontSize: 'clamp(1.8rem, 5vw, 3.2rem)', color: book.ink, lineHeight: 1.1 }}>{book.title}</div>
                    <div style={{ fontFamily: STORY_FONT, fontSize: 'clamp(0.85rem, 1.8vw, 1.1rem)', color: '#8a6440', marginTop: '4px' }}>{book.by}</div>
                  </div>
                </div>
              )}
            </div>
            {!isCover && (
              <div style={{ flexShrink: 0, fontFamily: STORY_FONT, fontWeight: 700, fontSize: 'clamp(1.15rem, 2.3vw, 1.6rem)', lineHeight: 1.6, color: '#3d2b1c', textAlign: 'center', padding: '0 clamp(40px, 7vw, 84px)', wordBreak: 'keep-all' }}>
                <span style={{ backgroundImage: speaking ? 'linear-gradient(transparent 60%, rgba(240,194,122,0.55) 60%)' : 'none' }}>{pg.text}</span>
              </div>
            )}
            <div style={{ flexShrink: 0, textAlign: 'center', fontFamily: STORY_FONT, fontSize: '0.9rem', color: '#a08060' }}>{isCover ? '' : `- ${page} -`}</div>
          </div>
        )}
        {!ended && (
          <>
            <button aria-label="앞 쪽" onClick={() => go(-1)} disabled={page === 0} style={navBtn({ left: '8px', opacity: page === 0 ? 0.3 : 1 })}>◀</button>
            <button aria-label="다음 쪽" onClick={() => go(1)} style={navBtn({ right: '8px' })}>▶</button>
          </>
        )}
      </div>
    </div>
  );
}
