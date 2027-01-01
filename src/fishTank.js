// 🌿 민물 어항의 물·바닥·장식을 진짜 사진으로 (내 어항 · 유나의 방 어항). 사진을 못 받았으면 false 를 돌려주어 예전 그림으로 그린다
//  - back: 수초 어항 사진(흐릿하게 해서 물고기가 잘 보이게), floor: 냇돌 자갈, 장식: 3D 로 찍은 그림·모래성 사진 (IMAGE_CREDITS.md)
//  - 배경과 바닥은 화면 크기가 바뀔 때만 그리고, 장식은 크기에 맞게 줄인 그림을 한 장씩 두고 복사한다. 나갈 때 clearTank()
const IDS = ['back', 'floor', 'grass', 'sword', 'rock', 'chest0', 'chest1', 'chest2', 'chest3', 'airstone', 'castle', 'diver'], im = {}, small = new Map(), waiting = new Set();
// 장식 높이(k=1 일 때 px)와 밑동이 그림 아래에서 얼마나 위인지
const SIZE = { grass: [138, 0], sword: [104, 0], rock: [50, 0.06], chest: [92, 0.1], airstone: [22, 0], castle: [128, 0], diver: [98, 0.02] };
const get = (id) => {
  let o = im[id]; if (!o) { o = im[id] = { ok: false, p: new Image() }; o.p.onload = () => { o.ok = true; if (IDS.every(k => im[k] && im[k].ok)) waiting.forEach(f => f()); }; o.p.onerror = () => setTimeout(() => { delete im[id]; }, 4000); o.p.src = `/aqua/tank/${id}.webp`; } return o.ok ? o.p : null;
};
export const tankReady = () => IDS.map(get).every(Boolean);
export const onTank = (fn) => { waiting.add(fn); return () => waiting.delete(fn); };
// 물 + 뒤쪽 수초 숲
export function tankBack(x, W, H, top, floor) {
  const b = get('back'); if (!b) return false; x.fillStyle = '#123f36'; x.fillRect(0, 0, W, H);
  const y0 = top - 6, h = floor + 16 - y0, sh = b.height * 0.985, a = W / h, sw = Math.min(b.width, sh * a), sx = Math.max(0, Math.min(b.width - sw, b.width * 0.5 - sw / 2)); x.imageSmoothingQuality = 'high'; x.drawImage(b, sx, 0, sw, sh, 0, y0, W, h);
  // 물빛: 멀리 있는 것은 물에 살짝 녹아들고, 위는 햇빛·아래는 그늘
  x.fillStyle = 'rgba(30,110,94,0.2)'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, top, 0, floor); g.addColorStop(0, 'rgba(214,255,238,0.12)'); g.addColorStop(0.35, 'rgba(90,180,150,0.05)'); g.addColorStop(1, 'rgba(4,38,34,0.3)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const v = x.createRadialGradient(W / 2, H * 0.4, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.hypot(W, H) * 0.58); v.addColorStop(0, 'rgba(0,26,24,0)'); v.addColorStop(1, 'rgba(0,26,24,0.42)'); x.fillStyle = v; x.fillRect(0, 0, W, H); return true;
}
// 자갈 바닥: 먼 쪽은 잘게, 앞쪽은 크게 (눈높이에서 비스듬히 본 바닥)
export function tankFloor(x, W, H, floor, groundY, k) {
  const t = get('floor'); if (!t) return false; x.save(); x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 6) x.lineTo(i, groundY(i) + Math.sin(i * 0.9) * 0.9 + Math.sin(i * 0.37) * 1.3); x.lineTo(W, H); x.closePath(); x.clip(); x.imageSmoothingQuality = 'high';
  const y0 = floor - 9, D = H - y0; let v = 0; for (let y = 0; y < D;) { const q = y / D, s = (0.2 + q * 0.34) * k, d = Math.max(1, Math.min(3, D / 40)), vs = d / s / (0.34 + q * 0.3); const tw = t.width * s, off = ((W / 2) % tw) - tw; for (let i = off; i < W; i += tw) x.drawImage(t, 0, v % (t.height - vs - 1), t.width, vs, i, y0 + y, tw + 0.6, d + 0.6); v += vs; y += d; }
  let g = x.createLinearGradient(0, y0, 0, H); g.addColorStop(0, 'rgba(20,60,50,0.5)'); g.addColorStop(0.3, 'rgba(70,90,60,0.12)'); g.addColorStop(0.65, 'rgba(255,240,200,0.06)'); g.addColorStop(1, 'rgba(4,20,20,0.42)'); x.fillStyle = g; x.fillRect(0, y0, W, D); x.restore(); return true;
}
const fit = (id, h, dpr) => {   // 크기에 맞게 반씩 줄여 둔 그림
  const p = get(id); if (!p) return null; const H = Math.max(4, Math.round(h * dpr)), key = id + '|' + H; let c = small.get(key); if (c) return c; let s = p, w = p.width, q = p.height; const mk = (a, b) => { const o = document.createElement('canvas'); o.width = a; o.height = b; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, a, b); if (s.getContext) s.width = s.height = 0; s = o; w = a; q = b; };
  while (q > H * 2) mk(Math.round(w / 2), Math.round(q / 2)); mk(Math.max(2, Math.round(w * H / q)), H); if (id !== 'grass' && id !== 'sword') { const x = s.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(20,90,78,0.14)'; x.fillRect(0, 0, w, q); } small.set(key, s); return s;
};
export function tankDecor(ctx, id, x, y, k, t, rt = {}, flow = 0, dpr = Math.min(2, window.devicePixelRatio || 1)) {
  const S = SIZE[id]; if (!S) return false; const h = S[0] * k, n = id === 'chest' ? 'chest' + Math.round(Math.max(0, Math.min(1, rt.open || 0)) * 3) : id, c = fit(n, h, dpr); if (!c) return false; const w = h * c.width / c.height, yb = y + h * S[1];
  if (id === 'grass' || id === 'sword') {   // 수초: 가로로 잘라 위로 갈수록 크게 물결친다
    const N = Math.max(16, Math.ceil(h / 3)), a = (id === 'grass' ? 8 : 4) * k; for (let i = 0; i < N; i++) { const q = 1 - (i + 0.5) / N, sy = Math.round(c.height * i / N), sh = Math.round(c.height * (i + 1) / N) - sy, dx = (Math.sin(t * 1.1 + x * 0.013 - q * 2.4) * a + flow * 20 * k) * q * q; ctx.drawImage(c, 0, sy, c.width, sh, x - w / 2 + dx, yb - h + sy / dpr, w, sh / dpr + 0.5); } return true;
  }
  if (n === 'chest3') { const g = ctx.createRadialGradient(x, yb - h * 0.55, 2, x, yb - h * 0.55, 52 * k); g.addColorStop(0, 'rgba(253,224,110,0.42)'); g.addColorStop(1, 'rgba(253,224,110,0)'); ctx.fillStyle = g; ctx.fillRect(x - 55 * k, yb - h * 0.55 - 55 * k, 110 * k, 110 * k); }
  ctx.drawImage(c, x - w / 2, yb - h, w, h); return true;
}
export const clearTank = () => { small.forEach(c => { c.width = c.height = 0; }); small.clear(); };
