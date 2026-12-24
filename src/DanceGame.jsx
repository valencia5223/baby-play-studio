// 💃 율동: 노래에 맞춰 가사가 나오고 캐릭터가 손유희를 해요 (App.jsx 헤더 '율동' 버튼)
// 지금은 「통통통통 영감님」 한 곡. 줄마다 8박으로 나눠 동작을 정한다 (앞 4박 '통통통통' · 뒤 4박 그 줄의 동작).
// 가사 시작 시각은 CUES (노래 파일을 분석해 짐작한 값). 맞지 않으면 화면의 ⚙ '싱크 맞추기'로 직접 다시 기록할 수 있다.
import React, { useEffect, useRef, useState } from 'react';

const JUA = "'Jua', 'Gowun Dodum', sans-serif";

const LYRICS = [
  { text: '통통통통 털보 영감님', icon: '🧔' },
  { text: '통통통통 혹부리 영감님', icon: '😊' },
  { text: '통통통통 코주부 영감님', icon: '👃' },
  { text: '통통통통 안경 영감님', icon: '👓' },
  { text: '통통통통 손을 위로', icon: '🙌' },
  { text: '팔랑팔랑 팔랑팔랑 손을 무릎에', icon: '🦋' },
  { text: '도도도도 무릎입니다', icon: '🦵' },
  { text: '레레레레 배꼽입니다', icon: '🫶' },
  { text: '미미미미 가슴입니다', icon: '💗' },
  { text: '파파파파 어깨랍니다', icon: '🤗' },
  { text: '솔솔솔솔 머리랍니다', icon: '🧒' },
  { text: '팔랑팔랑 팔랑팔랑 손을 무릎에', icon: '🦋' }
];
// 노래에 나오는 순서 (한 번 쭉)
const PASS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LINE_SEC = 3.692;   // 130 BPM, 한 줄 = 2마디
// 짐작한 시작 시각: 전주 4마디(7.4초) 뒤 한 줄씩. 노래 소리 크기가 30초쯤 작아지는 곳을 '도도도도' 시작으로 봤다
const DEFAULT_CUES = PASS.map((_, i) => +(7.38 + i * LINE_SEC).toFixed(2));
const SYNC_KEY = 'bps_dance_sync_tongtong_v1';
const loadCues = () => { try { const a = JSON.parse(localStorage.getItem(SYNC_KEY)); if (Array.isArray(a) && a.length === PASS.length) return a; } catch { /* 없으면 기본값 */ } return DEFAULT_CUES; };

// ── 팔: 어깨에서 손 위치까지 팔꿈치를 바깥·아래로 굽혀 그린다 ──
const U = 82, F = 76;
function elbowOf(S, T, side) {
  let dx = T[0] - S[0], dy = T[1] - S[1], d = Math.hypot(dx, dy) || 1;
  const max = U + F - 0.5, min = Math.abs(U - F) + 0.5;
  const dd = Math.min(max, Math.max(min, d)); dx = dx / d * dd; dy = dy / d * dd;
  const a = (U * U - F * F + dd * dd) / (2 * dd), h = Math.sqrt(Math.max(0, U * U - a * a));
  const px = S[0] + dx * a / dd, py = S[1] + dy * a / dd;
  const nx = -dy / dd, ny = dx / dd;
  const c1 = [px + nx * h, py + ny * h], c2 = [px - nx * h, py - ny * h];
  const pick = side < 0 ? (c1[0] < c2[0] ? c1 : c2) : (c1[0] > c2[0] ? c1 : c2);   // 바깥쪽 팔꿈치
  return { E: pick, H: [S[0] + dx, S[1] + dy] };
}

// ── 동작: 줄 번호 + 줄 안에서 몇 박째인지(u: 0~8) → 왼손 위치 · 오른손 위치(왼손을 거울처럼 뒤집음) ──
const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
const lp = (A, B, t) => [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
const mir = (p) => [400 - p[0], p[1]];
const REST = [138, 328];
const KNEE = [162, 386];   // 몸을 숙였을 때(crouch 1) 무릎 자리
const BODY = [KNEE, [178, 304], [190, 252], [154, 222], [168, 64]];   // 무릎 · 배꼽 · 가슴 · 어깨 · 머리 (왼손 기준)
const FLUT = [92, 286];   // 팔랑팔랑: 팔을 옆으로 벌리고 흔들기
function choreo(line, u, bf) {
  const pulse = Math.max(0, 1 - bf * 2.6);   // 박 시작에 1, 금세 0
  const sw = Math.sin(u * Math.PI * 2);
  if (line < 0) return { l: REST, r: mir(REST), props: -1, nose: 0 };
  const tong = () => lp([150, 272], [191, 256], pulse);   // 주먹 통통통통
  if (line <= 3) {
    if (u < 4) return { l: tong(), r: mir(tong()), props: -1, nose: 0 };
    const q = (u - 4) / 4;
    if (line === 0) { const l = [190 - 4 * Math.sin(u * 3), 196 + 24 * (0.5 + 0.5 * Math.sin((u - 4) * Math.PI))]; return { l, r: mir(l), props: 0, nose: 0 }; }       // 털보: 턱수염 쓸기
    if (line === 1) return { l: [150, 306], r: [262 - 4 * pulse, 160 + 8 * pulse], props: 1, nose: 0 };                                                               // 혹부리: 볼의 혹 톡톡
    if (line === 2) { const l = [190 - 16 * Math.min(1, q * 1.4), 140 + 2 * Math.sin(u * 5)]; return { l, r: mir(l), props: 2, nose: Math.min(1, q * 1.6) }; }       // 코주부: 코를 쭉
    const l = [170 + 2 * sw, 119 + 2 * Math.cos(u * 6)]; return { l, r: mir(l), props: 3, nose: 0 };                                                                // 안경: 눈 동그라미
  }
  if (line === 4) {
    if (u < 4) return { l: tong(), r: mir(tong()), props: -1, nose: 0 };
    const up = [146 + 10 * Math.sin(u * 4), 36];
    const l = lp([150, 272], up, (u - 4) / 1.2); return { l, r: mir(l), props: -1, nose: 0 };                                                                       // 손을 위로
  }
  if (line === 5 || line === 11) {
    if (u < 5.4) { const f = [FLUT[0] + 10 * Math.sin(u * 13), FLUT[1] + 14 * Math.cos(u * 13)]; const l = u < 0.8 ? lp(line === 5 ? [146, 36] : BODY[4], f, u / 0.8) : f; return { l, r: mir(l), props: -1, nose: 0 }; }   // 팔랑팔랑
    const q = (u - 5.4) / 1.6; return { l: lp(FLUT, KNEE, q), r: mir(lp(FLUT, KNEE, q)), props: -1, nose: 0, crouch: q };                                             // 손을 무릎에 (몸을 숙여요)
  }
  const t = BODY[line - 6];                                                                                                                                          // 도레미파솔: 몸 짚기
  let on = u < 4 ? [t[0], t[1] + 12 * pulse] : [t[0] + 3 * sw, t[1] + 3 * sw];
  if (line === 9 && u >= 4) on = lp(t, [52, 214], Math.min(1, (u - 4) / 1)) ;                                                                                       // 어깨랍니다: 팔을 쭉 벌려요
  const prev = line === 6 ? KNEE : BODY[line - 7];
  const l = u < 0.7 ? lp(prev, t, u / 0.7) : on;
  return { l, r: mir(l), props: line === 8 && u >= 4 ? 4 : -1, nose: 0, crouch: line === 6 ? 1 : line === 7 ? Math.max(0, 1 - u / 0.7) : 0 };
}

const SKIN = '#f7d6b4', DRESS = '#ff8fa3', HAIR = '#5a3a28';

export default function DanceGame({ songs = [], onSongStart, stopVoice }) {
  const [view, setView] = useState('list');   // list | play
  const dance = { id: 'tongtong', title: '통통통통 영감님', icon: '👴', match: '통통통통' };
  const song = songs.find(s => s.title.includes(dance.match));
  const [playing, setPlaying] = useState(false);
  const [cues, setCues] = useState(loadCues);
  const [lineIdx, setLineIdx] = useState(-1);
  const [cueIdx, setCueIdx] = useState(-1);   // -1 전주 · -2 다 부름
  const [wordIdx, setWordIdx] = useState(-1);
  const [props, setProps] = useState(-1);
  const [ended, setEnded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncCount, setSyncCount] = useState(0);
  const audioRef = useRef(null), raf = useRef(0), st = useRef({ lh: [...REST], rh: mir(REST), dy: 0 });
  const cuesRef = useRef(cues), syncRef = useRef([]);
  const refs = useRef({});
  useEffect(() => { cuesRef.current = cues; }, [cues]);

  const stop = () => { cancelAnimationFrame(raf.current); if (audioRef.current) { audioRef.current.onended = null; audioRef.current.pause(); audioRef.current = null; } setPlaying(false); };
  useEffect(() => () => stop(), []);

  const draw = (c, t) => {
    const s = st.current, r = refs.current;
    const k = 1 - Math.exp(-0.016 * 18);
    s.lh = [s.lh[0] + (c.l[0] - s.lh[0]) * k, s.lh[1] + (c.l[1] - s.lh[1]) * k];
    s.rh = [s.rh[0] + (c.r[0] - s.rh[0]) * k, s.rh[1] + (c.r[1] - s.rh[1]) * k];
    s.dy += (c.dy - s.dy) * k; s.cr = (s.cr || 0) + ((c.crouch || 0) - (s.cr || 0)) * k;
    const dy = s.dy + 34 * s.cr, hip = 340 + dy, kx = 18 * s.cr, ky = (hip + 470) / 2;
    const a = elbowOf([160, 216], s.lh, -1), b = elbowOf([240, 216], s.rh, 1);
    if (r.la) { r.la.setAttribute('d', `M160 216 L${a.E[0]} ${a.E[1]}`); r.lf.setAttribute('d', `M${a.E[0]} ${a.E[1]} L${a.H[0]} ${a.H[1]}`); r.lhand.setAttribute('cx', a.H[0]); r.lhand.setAttribute('cy', a.H[1]); }
    if (r.ra) { r.ra.setAttribute('d', `M240 216 L${b.E[0]} ${b.E[1]}`); r.rf.setAttribute('d', `M${b.E[0]} ${b.E[1]} L${b.H[0]} ${b.H[1]}`); r.rhand.setAttribute('cx', b.H[0]); r.rhand.setAttribute('cy', b.H[1]); }
    if (r.body) r.body.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
    if (r.legs) r.legs.setAttribute('d', `M182 ${hip} L${176 - kx} ${ky} L180 470 M218 ${hip} L${224 + kx} ${ky} L220 470`);
    if (r.mouth) r.mouth.setAttribute('ry', (3 + c.mouth).toFixed(1));
    if (r.eyes) r.eyes.setAttribute('transform', ((t * 1000) % 3200 < 130) ? 'translate(0 120) scale(1 0.15) translate(0 -120)' : '');
    if (r.nose) r.nose.setAttribute('r', (11 + 15 * c.nose).toFixed(1));
  };

  const loop = () => {
    const au = audioRef.current; if (!au) return;
    const t = au.currentTime, cs = cuesRef.current;
    let i = -1; for (let k = 0; k < cs.length; k++) if (t >= cs[k]) i = k;
    let line = -1, u = 0;
    if (i >= 0) { const end = i + 1 < cs.length ? cs[i + 1] : cs[i] + LINE_SEC; if (t < end + 0.6) { line = PASS[i]; u = Math.min(7.99, (t - cs[i]) / (end - cs[i]) * 8); } else i = -2; }
    const bf = u - Math.floor(u);
    const c = choreo(line, u, bf);
    c.dy = line < 0 ? 4 * Math.max(0, Math.sin(t * 6)) : 10 * Math.max(0, 1 - bf * 2.6);
    c.mouth = line < 0 ? 0 : 9 * Math.abs(Math.sin(u * Math.PI));
    draw(c, t);
    setLineIdx(p => (p === line ? p : line)); setCueIdx(p => (p === i ? p : i)); setProps(p => (p === c.props ? p : c.props));
    if (line >= 0) { const words = LYRICS[line].text.split(' '); const w = Math.min(words.length - 1, Math.floor(u / 8 * words.length * 1.0)); setWordIdx(p => (p === w ? p : w)); }
    raf.current = requestAnimationFrame(loop);
  };

  const begin = () => {
    if (!song) return;
    stop(); stopVoice?.(); onSongStart?.();
    const au = new Audio(song.url); audioRef.current = au; setEnded(false); setLineIdx(-1);
    if (import.meta.env.DEV) window.__danceAudio = au;   // 개발 화면 확인용
    au.onended = () => { cancelAnimationFrame(raf.current); setPlaying(false); setEnded(true); setLineIdx(-1); setProps(-1); setSyncing(false); };
    au.play().then(() => { setPlaying(true); raf.current = requestAnimationFrame(loop); }).catch(() => setPlaying(false));
  };
  const toggle = () => {
    const au = audioRef.current;
    if (!au || ended) { begin(); return; }
    if (au.paused) { au.play(); setPlaying(true); raf.current = requestAnimationFrame(loop); } else { au.pause(); setPlaying(false); cancelAnimationFrame(raf.current); }
  };
  // 싱크 맞추기: 노래를 처음부터 틀고, 새 줄이 시작될 때마다 '다음 줄' 을 눌러 시각을 기록
  const startSync = () => { syncRef.current = []; setSyncCount(0); setSyncing(true); begin(); };
  const tapSync = () => {
    const au = audioRef.current; if (!au) return;
    syncRef.current.push(+au.currentTime.toFixed(2)); setSyncCount(syncRef.current.length);
    if (syncRef.current.length >= PASS.length) { localStorage.setItem(SYNC_KEY, JSON.stringify(syncRef.current)); setCues(syncRef.current.slice()); setSyncing(false); }
  };
  const resetSync = () => { localStorage.removeItem(SYNC_KEY); setCues(DEFAULT_CUES); };

  const goList = () => { stop(); setView('list'); setLineIdx(-1); setProps(-1); setEnded(false); setSyncing(false); };

  if (view === 'list') {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: 16, background: 'linear-gradient(180deg,#fff1f2,#fef9c3)', borderRadius: 28 }}>
        <div style={{ fontFamily: JUA, fontSize: '1.8rem', color: '#9f1239' }}>💃 어떤 율동을 할까요?</div>
        <button onClick={() => { setView('play'); setEnded(false); }} disabled={!song} style={{ border: 'none', borderRadius: 32, padding: '22px 36px', background: '#fff', boxShadow: '0 14px 28px -14px rgba(159,18,57,0.5)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 18, fontFamily: JUA, fontSize: '2rem', color: '#7a1c3a', touchAction: 'manipulation' }}>
          <span style={{ fontSize: '3.4rem' }}>{dance.icon}</span>{dance.title}
        </button>
        {!song && <div style={{ color: '#9f1239' }}>노래 파일을 찾지 못했어요</div>}
      </div>
    );
  }

  const cur = lineIdx >= 0 ? LYRICS[lineIdx] : null, nextLine = cueIdx >= 0 && cueIdx + 1 < PASS.length ? LYRICS[PASS[cueIdx + 1]] : null;
  const words = cur ? cur.text.split(' ') : [];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, gap: 8, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <button onClick={goList} style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 16px', background: '#ffe4e6', color: '#9f1239', fontFamily: JUA, fontSize: '1.05rem', cursor: 'pointer', touchAction: 'manipulation' }}>← 율동 목록</button>
        <div style={{ fontFamily: JUA, fontSize: '1.4rem', color: '#7a1c3a', flex: 1, textAlign: 'center' }}>{dance.icon} {dance.title}</div>
        <button onClick={syncing ? () => { stop(); setSyncing(false); } : startSync} title="가사 시작 시각 맞추기" style={{ border: 'none', borderRadius: 22, height: 44, padding: '0 14px', background: syncing ? '#fecaca' : '#f1f5f9', color: '#64748b', fontSize: '0.85rem', cursor: 'pointer', touchAction: 'manipulation' }}>⚙ 싱크 맞추기</button>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: 'flex', background: 'linear-gradient(180deg,#fff1f2 0%,#fef9c3 70%,#d9f99d 70%,#bef264 100%)', borderRadius: 28, overflow: 'hidden', position: 'relative' }}>
        <svg viewBox="0 0 400 520" style={{ height: '100%', maxWidth: '45%', flexShrink: 0, margin: '0 auto' }} preserveAspectRatio="xMidYMax meet">
          <ellipse cx="200" cy="492" rx="110" ry="14" fill="rgba(0,0,0,0.12)" />
          <path ref={el => { refs.current.legs = el; }} d="M182 340 L176 405 L180 470 M218 340 L224 405 L220 470" stroke={SKIN} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <ellipse cx="176" cy="480" rx="24" ry="12" fill="#e8505b" /><ellipse cx="224" cy="480" rx="24" ry="12" fill="#e8505b" />
          <g ref={el => { refs.current.body = el; }}>
            {/* 몸 */}
            <path d="M156 214 C156 200 244 200 244 214 L262 352 C262 364 138 364 138 352Z" fill={DRESS} stroke="#d96078" strokeWidth="3" />
            <path d="M162 214 L238 214" stroke="#fff" strokeWidth="6" opacity="0.5" />
            {/* 머리 */}
            <circle cx="140" cy="62" r="26" fill={HAIR} /><circle cx="260" cy="62" r="26" fill={HAIR} />
            <circle cx="200" cy="125" r="74" fill={HAIR} />
            <circle cx="200" cy="132" r="66" fill={SKIN} />
            <path d="M138 108 C150 70 250 70 262 108 C240 92 160 92 138 108Z" fill={HAIR} />
            <circle cx="150" cy="150" r="10" fill="#ff9aa8" opacity="0.6" /><circle cx="250" cy="150" r="10" fill="#ff9aa8" opacity="0.6" />
            <g ref={el => { refs.current.eyes = el; }} style={{ transformOrigin: '200px 120px' }}>
              <ellipse cx="172" cy="120" rx="8" ry="10" fill="#3b2a22" /><ellipse cx="228" cy="120" rx="8" ry="10" fill="#3b2a22" />
              <circle cx="175" cy="116" r="3" fill="#fff" /><circle cx="231" cy="116" r="3" fill="#fff" />
            </g>
            <ellipse ref={el => { refs.current.mouth = el; }} cx="200" cy="165" rx="14" ry="3" fill="#c0392b" />
            {/* 소품: 줄마다 바뀌는 영감님 얼굴 */}
            <g style={{ opacity: props === 0 ? 1 : 0, transition: 'opacity .25s' }}>   {/* 털보 수염 */}
              <path d="M146 160 C150 230 250 230 254 160 C240 190 160 190 146 160Z" fill="#d9d9d9" stroke="#9ca3af" strokeWidth="3" />
              <path d="M150 140 C170 150 230 150 250 140" stroke="#d9d9d9" strokeWidth="9" fill="none" strokeLinecap="round" />
            </g>
            <g style={{ opacity: props === 1 ? 1 : 0, transition: 'opacity .25s' }}>   {/* 혹 */}
              <circle cx="258" cy="158" r="17" fill="#f4a3a8" stroke="#d9777f" strokeWidth="3" /><circle cx="253" cy="152" r="5" fill="#fff" opacity="0.55" />
            </g>
            <g style={{ opacity: props === 2 ? 1 : 0, transition: 'opacity .25s' }}>   {/* 커다란 코 */}
              <circle ref={el => { refs.current.nose = el; }} cx="200" cy="146" r="11" fill="#f08a6a" stroke="#d96a4a" strokeWidth="3" />
            </g>
            <g style={{ opacity: props === 3 ? 1 : 0, transition: 'opacity .25s' }}>   {/* 안경 */}
              <circle cx="172" cy="120" r="26" fill="rgba(191,219,254,0.35)" stroke="#334155" strokeWidth="5" /><circle cx="228" cy="120" r="26" fill="rgba(191,219,254,0.35)" stroke="#334155" strokeWidth="5" />
              <path d="M198 118 L202 118" stroke="#334155" strokeWidth="5" />
            </g>
            {/* 팔 */}
            <path ref={el => { refs.current.la = el; }} d="M160 216 L110 300" stroke={DRESS} strokeWidth="28" strokeLinecap="round" />
            <path ref={el => { refs.current.lf = el; }} d="M110 300 L138 328" stroke={SKIN} strokeWidth="22" strokeLinecap="round" />
            <circle ref={el => { refs.current.lhand = el; }} cx="138" cy="328" r="15" fill={SKIN} stroke="#e0b48a" strokeWidth="2" />
            <path ref={el => { refs.current.ra = el; }} d="M240 216 L290 300" stroke={DRESS} strokeWidth="28" strokeLinecap="round" />
            <path ref={el => { refs.current.rf = el; }} d="M290 300 L262 328" stroke={SKIN} strokeWidth="22" strokeLinecap="round" />
            <circle ref={el => { refs.current.rhand = el; }} cx="262" cy="328" r="15" fill={SKIN} stroke="#e0b48a" strokeWidth="2" />
            <g style={{ opacity: props === 4 ? 1 : 0, transition: 'opacity .25s' }}>   {/* 가슴 하트 */}
              <path d="M200 268 C176 250 176 226 192 226 C198 226 200 232 200 234 C200 232 202 226 208 226 C224 226 224 250 200 268Z" fill="#ff5c8a" stroke="#e11d48" strokeWidth="3" />
            </g>
          </g>
        </svg>
        {/* 가사 */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '0 14px', textAlign: 'center' }}>
          {cur ? <>
            <div style={{ fontSize: 'min(9vh, 6vw)' }}>{cur.icon}</div>
            <div style={{ fontFamily: JUA, fontSize: 'clamp(1.8rem, 5.2vw, 3.4rem)', lineHeight: 1.35, wordBreak: 'keep-all' }}>
              {words.map((w, k) => <span key={k} style={{ color: k <= wordIdx ? '#e11d48' : '#9a8f94', transition: 'color .15s', marginRight: '0.45em', display: 'inline-block', transform: k === wordIdx ? 'scale(1.12)' : 'none' }}>{w}</span>)}
            </div>
            <div style={{ fontFamily: JUA, fontSize: 'clamp(1rem, 2.6vw, 1.5rem)', color: '#b9aeb2' }}>{nextLine?.text}</div>
          </> : <div style={{ fontFamily: JUA, fontSize: 'clamp(1.6rem, 4.4vw, 2.8rem)', color: '#c2185b' }}>{ended ? '🎉 참 잘했어요!' : playing ? (cueIdx === -2 ? '♪ 신나게 춤춰요! ♪' : '♪ 곧 시작해요 ♪') : '▶ 눌러서 시작해요!'}</div>}
        </div>
        {syncing && <button onClick={tapSync} style={{ position: 'absolute', right: 16, bottom: 16, left: '48%', height: 96, border: 'none', borderRadius: 28, background: '#2563eb', color: '#fff', fontFamily: JUA, fontSize: '1.6rem', cursor: 'pointer', touchAction: 'manipulation' }}>다음 줄 시작! ({syncCount + 1}/{PASS.length})<br /><span style={{ fontSize: '1rem' }}>{LYRICS[PASS[Math.min(syncCount, PASS.length - 1)]].text}</span></button>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <button onClick={toggle} style={{ border: 'none', borderRadius: 32, height: 64, padding: '0 40px', background: '#e11d48', color: '#fff', fontFamily: JUA, fontSize: '1.6rem', cursor: 'pointer', boxShadow: '0 10px 20px -10px #e11d48', touchAction: 'manipulation' }}>{playing ? '⏸ 잠깐' : ended ? '🔁 또 해요' : '▶ 시작'}</button>
        {cues !== DEFAULT_CUES && <button onClick={resetSync} style={{ border: 'none', borderRadius: 20, height: 36, padding: '0 12px', background: '#f1f5f9', color: '#64748b', fontSize: '0.8rem', cursor: 'pointer' }}>싱크 처음대로</button>}
      </div>
    </div>
  );
}
