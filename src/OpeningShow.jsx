// 🎀 개업식: 새 매장을 열거나 넓혔을 때 빨간 리본을 싹둑 자르면 문이 열리고 풍선이 날아간다. 리본(화면 아무 데나)을 누르면 잘린다
import React, { useEffect, useRef, useState } from 'react';
import { paintFront } from './openingArt.js';
import { GUEST_FN } from './KitchenGame.jsx';
import { KITCHEN_GUESTS } from './kitchenData.js';
import { drawClerk, loadParents } from './martPeople.js';
import { drawYunaClerk } from './DanceGame.jsx';
import { propSprite, drift } from './seasonArt.js';
import { seasonOf } from './season.js';
import { VOICE } from './voiceLines.js';
const COL = ['#ff6b81', '#ffd43b', '#4dabf7', '#69db7c', '#b197fc', '#ff922b'], TAU = Math.PI * 2, cl = (v) => Math.max(0, Math.min(1, v)), eo = (k) => 1 - (1 - cl(k)) ** 3;
const GUESTS = KITCHEN_GUESTS.filter(g => !g.party).map(g => g.id);

// 천: 가운데가 살짝 처진 띠. [x0, y0] → [x1, y1]
function band(c, x0, y0, x1, y1, h, sag) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag, g = c.createLinearGradient(0, Math.min(y0, y1) - h, 0, my + h); g.addColorStop(0, '#ff5a68'); g.addColorStop(0.5, '#e02b3c'); g.addColorStop(1, '#b5162a');
  c.fillStyle = g; c.beginPath(); c.moveTo(x0, y0 - h / 2); c.quadraticCurveTo(mx, my - h / 2, x1, y1 - h / 2); c.lineTo(x1, y1 + h / 2); c.quadraticCurveTo(mx, my + h / 2, x0, y0 + h / 2); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,220,160,0.9)'; c.lineWidth = h * 0.06; [-0.36, 0.36].forEach(k => { c.beginPath(); c.moveTo(x0, y0 + h * k); c.quadraticCurveTo(mx, my + h * k, x1, y1 + h * k); c.stroke(); });
}
function bow(c, x, y, r) {
  c.save(); c.translate(x, y); [-1, 1].forEach(q => { c.fillStyle = '#c81e33'; c.beginPath(); c.moveTo(0, 0); c.lineTo(q * r * 0.75, r * 1.5); c.lineTo(q * r * 0.42, r * 1.38); c.lineTo(q * r * 0.2, r * 1.55); c.closePath(); c.fill(); });
  [-1, 1].forEach(q => { const g = c.createRadialGradient(q * r * 0.8, -r * 0.2, 0, q * r * 0.6, 0, r * 1.2); g.addColorStop(0, '#ff7a86'); g.addColorStop(1, '#d01f35'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(q * r * 0.5, -r * 1.1, q * r * 1.6, -r * 0.8, q * r * 1.35, 0); c.bezierCurveTo(q * r * 1.6, r * 0.75, q * r * 0.5, r * 0.8, 0, 0); c.fill(); c.fillStyle = 'rgba(130,5,25,0.45)'; c.beginPath(); c.ellipse(q * r * 0.75, 0, r * 0.32, r * 0.16, 0, 0, TAU); c.fill(); });
  c.fillStyle = '#f0404f'; c.beginPath(); c.roundRect(-r * 0.27, -r * 0.3, r * 0.54, r * 0.6, r * 0.16); c.fill(); c.restore();
}
function scissors(c, x, y, s, open) {   // 날 끝이 왼쪽 (x, y)
  c.save(); c.translate(x, y); c.rotate(-0.85); c.translate(s * 0.62, 0); [-1, 1].forEach(q => { c.save(); c.rotate(q * open); const g = c.createLinearGradient(0, -s * 0.06, 0, s * 0.06); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#a9b6c4'); c.fillStyle = g; c.beginPath(); c.moveTo(-s * 0.62, 0); c.lineTo(0, -s * 0.06 * q); c.lineTo(s * 0.08, s * 0.06 * q); c.closePath(); c.fill(); c.strokeStyle = '#f2b91f'; c.lineWidth = s * 0.075; c.beginPath(); c.ellipse(s * 0.33, q * s * 0.13, s * 0.17, s * 0.12, q * 0.3, 0, TAU); c.stroke(); c.restore(); }); c.fillStyle = '#6b7787'; c.beginPath(); c.arc(0, 0, s * 0.04, 0, TAU); c.fill(); c.restore();
}

export default function OpeningShow({ lv, tail = '', audio, say, drawGood, onDone }) {
  const ref = useRef(null), cut = useRef(0), [open, setOpen] = useState(false), end = useRef(false), timers = useRef([]);
  const finish = () => { if (end.current) return; end.current = true; timers.current.forEach(clearTimeout); onDone(); };
  const snip = () => {
    if (cut.current) return; cut.current = performance.now(); audio.playNoise(0.12, 0.3, 5200); setTimeout(() => audio.playNoise(0.1, 0.25, 4200), 110);
    timers.current.push(setTimeout(() => { audio.playFanfare(); say(VOICE.openDone()); setOpen(true); }, 420), setTimeout(finish, 9000));
  };
  useEffect(() => { loadParents(); say(VOICE.openCut()); const T = timers.current; return () => T.forEach(clearTimeout); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const cv = ref.current, season = seasonOf(), t0 = performance.now(); let raf = 0, still = null;
    const paint = (now) => {
      raf = requestAnimationFrame(paint); const d = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const c = cv.getContext('2d'), t = (now - t0) / 1000, k = cut.current ? (now - cut.current) / 1000 : -1; c.setTransform(d, 0, 0, d, 0, 0);
      const key = `${cv.width}x${cv.height}|${document.fonts ? document.fonts.check("20px 'Paperlogy'") : 1}`; if (!still || still.key !== key) { const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; const q = s.getContext('2d'); q.scale(d, d); still = { key, D: paintFront(q, W, H, lv, tail, drawGood, season), cv: s }; } c.drawImage(still.cv, 0, 0, W, H);
      const D = still.D, cx = W / 2, dw = D.x1 - D.x0, U = Math.min(H, W * 1.15);
      // 문짝
      const o = eo((k - 0.7) / 0.9); c.save(); c.beginPath(); c.roundRect(D.x0, D.y0, dw, D.y1 - D.y0, lv > 3 ? [dw * 0.27, dw * 0.27, 0, 0] : 2); c.clip(); [0, 1].forEach(q => { const x = D.x0 + (q ? dw / 2 + dw / 2 * o : -dw / 2 * o); c.fillStyle = 'rgba(176,218,240,0.93)'; c.fillRect(x, D.y0, dw / 2, D.y1 - D.y0); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x + dw * 0.08, D.y0, dw * 0.09, D.y1 - D.y0); c.strokeStyle = '#6f7f92'; c.lineWidth = 4; c.strokeRect(x + 2, D.y0 + 2, dw / 2 - 4, D.y1 - D.y0); }); c.restore();
      if (season) { const h = U * 0.24; [cx - dw * 1.02, cx + dw * 1.02].forEach(x => propSprite(c, season, x, D.y1 + H * 0.03, h)); }
      // 손님: 양옆에서 기다리다가 문이 열리면 들어간다
      const gs = Array.from({ length: W < H * 1.1 ? 4 : 6 }, (_, i) => { const s = i % 2 ? 1 : -1, n = i >> 1, go = cl((k - 1.5 - n * 0.55 - (i % 2) * 0.25) / 1.9), sx = cx + s * (W * 0.5 - U * ((W < H * 1.1 ? 0.075 : 0.12) + n * 0.02) - n * Math.min(U * 0.15, W * 0.085)), sy = H * (0.93 + (n % 2) * 0.04); return { id: GUESTS[(i * 5 + lv * 3 + tail.length) % GUESTS.length], x: sx + (cx + s * dw * 0.12 - sx) * eo(go), y: sy + (D.y1 + H * 0.01 - sy) * go, s: U * (W < H * 1.1 ? 0.155 : 0.21) * (1 - go * 0.42), a: 1 - cl((go - 0.88) / 0.12), go, i }; }).sort((a, b) => a.y - b.y);
      const guest = (g) => { if (g.a <= 0) return; const jump = k > 0.4 && g.go <= 0 ? Math.abs(Math.sin(t * 7 + g.i)) * g.s * 0.12 : g.go > 0 ? Math.abs(Math.sin(t * 10 + g.i)) * g.s * 0.05 : 0; c.save(); c.globalAlpha = g.a; c.fillStyle = 'rgba(30,30,40,0.18)'; c.beginPath(); c.ellipse(g.x, g.y, g.s * 0.38, g.s * 0.07, 0, 0, TAU); c.fill(); c.translate(g.x, g.y - jump); GUEST_FN[g.id](c, g.s, t, true, k > 0.4 ? 0.2 : 0); c.restore(); }; gs.forEach(guest);
      // 유나
      const yS = U * 0.27, yx = cx - Math.min(W * 0.25, U * 0.36), yy = H * 0.965, wave = k > 0.4; c.fillStyle = 'rgba(30,30,40,0.2)'; c.beginPath(); c.ellipse(yx, yy, yS * 0.24, yS * 0.05, 0, 0, TAU); c.fill(); if (!drawClerk(c, yx, yy, yS, t, { wave, laugh: false })) { c.save(); c.translate(yx, yy); drawYunaClerk(c, yS, t, { wave }); c.restore(); }
      // 리본: 기둥 둘 + 띠 + 나비매듭
      const rw = Math.min(W * 0.4, U * 0.52), ry = H * 0.79, h = U * 0.055, L = cx - rw / 2, R = cx + rw / 2, f = eo((k - 0.1) / 0.9);
      if (k < 0) { band(c, L, ry, R, ry, h, U * 0.03); bow(c, cx, ry + U * 0.012, U * 0.07 * (1 + Math.sin(t * 4) * 0.05)); }
      else { c.save(); c.globalAlpha = 1 - cl((k - 2.4) / 0.6); if (c.globalAlpha > 0) { band(c, L, ry, L + rw * 0.46 * (1 - f * 0.86), ry + f * H * 0.15, h, U * 0.03 * (1 - f)); band(c, R, ry, R - rw * 0.46 * (1 - f * 0.86), ry + f * H * 0.15, h, U * 0.03 * (1 - f)); bow(c, cx + Math.sin(k * 9) * U * 0.02 * (1 - f), ry + f * H * 0.15, U * 0.07); } c.restore(); }
      [L, R].forEach(x => { const g = c.createLinearGradient(x - 7, 0, x + 7, 0); g.addColorStop(0, '#b08537'); g.addColorStop(0.45, '#fff0b8'); g.addColorStop(1, '#a87d33'); c.fillStyle = g; c.fillRect(x - U * 0.008, ry - h, U * 0.016, H * 0.945 - ry + h); c.beginPath(); c.arc(x, ry - h * 1.1, U * 0.018, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x, H * 0.945, U * 0.035, U * 0.012, 0, 0, TAU); c.fill(); });
      if (k < 0.35) { const a = k < 0 ? 0.3 + Math.sin(t * 5) * 0.16 : Math.max(0.02, 0.4 - k * 2.6); scissors(c, cx + U * (k < 0 ? 0.11 + Math.sin(t * 2.5) * 0.008 : 0.085), ry + U * (k < 0 ? -0.045 + Math.sin(t * 2.5) * 0.008 : 0.02), U * 0.21, a); }
      // 풍선·꽃가루
      if (k > 0.3) { for (let i = 0; i < 18; i++) { const q = (k - 0.3 - (i % 6) * 0.12) / (3.4 + (i % 4) * 0.5); if (q <= 0 || q >= 1) continue; const x = W * ((i * 0.618 + 0.05) % 1) + Math.sin(k * 1.6 + i) * U * 0.03, y = H * (1.1 - q * 1.35), r = U * (0.034 + (i % 3) * 0.006); c.strokeStyle = 'rgba(90,100,115,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x + r * 0.5, y + r * 2, x, y + r * 3.2); c.stroke(); c.fillStyle = COL[i % 6]; c.beginPath(); c.ellipse(x, y, r * 0.88, r * 1.06, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(x - r * 0.3, y - r * 0.4, r * 0.16, r * 0.28, 0.3, 0, TAU); c.fill(); }
        for (let i = 0; i < 46; i++) { const q = (k * (0.2 + (i % 7) * 0.02) + i * 0.618) % 1, a = Math.min(1, k * 2, (7 - k)); if (a <= 0) continue; c.save(); c.globalAlpha = a * (q > 0.85 ? (1 - q) * 6 : 1); c.translate(W * ((i * 0.381) % 1) + Math.sin(k * 2 + i) * 12, q * H); c.rotate(k * 3 + i); c.fillStyle = COL[i % 6]; c.fillRect(-U * 0.009, -U * 0.005, U * 0.018, U * 0.01); c.restore(); } }
      drift(c, season, 0, W, 0, H * 0.75, U * 0.013, t, 14);
    };
    raf = requestAnimationFrame(paint); return () => cancelAnimationFrame(raf);
  }, [lv, tail, drawGood]);
  return (
    <div className="op" role="dialog" aria-label="개업식">
      <canvas ref={ref} onPointerDown={snip} />
      <button className={`op-go${open ? ' is-open' : ''}`} onClick={open ? finish : snip}>{open ? '들어가기' : '리본 자르기'}</button>
    </div>
  );
}
