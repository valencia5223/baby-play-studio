// 🐟 진짜 사진으로 그리는 민물고기 (내 어항 · 유나의 방 어항)
//  - public/aqua/fish/<id>.webp: 옆모습 사진에서 배경을 지운 것(오른쪽을 봄, IMAGE_CREDITS.md). 세로로 잘게 잘라 꼬리 쪽일수록 좌우로 크게 흔들리게 그린다
//    (옆에서 보면 꼬리가 앞뒤로 움직이는 만큼 짧아졌다 길어지고 밝기가 살짝 변한다)
//  - 헤엄 20장면을 크기별로 미리 그려 두고 복사만 한다. 메모리를 정해진 양(MAX_PX)만 쓰고, 어항을 나가면 clearFish() 로 비운다
const FR = 20, TAU = Math.PI * 2, MAX_PX = 9e6, DPR = 1.6;
// [그림 너비, 높이, 몸 가운데 높이(0~1), 몸 길이 L 의 몇 배로 그릴지, 꼬리 흔들기 세기, 물결 수]
const META = {
  neon: [360, 170, 0.546, 1.3, 0.85, 2.6], danio: [360, 85, 0.486, 1.25, 0.9, 2.8], goldfish: [520, 258, 0.458, 1.45, 0.95, 2.4], platy: [360, 146, 0.571, 1.3, 0.85, 2.4],
  cory: [360, 158, 0.507, 1.3, 0.75, 2.4], pleco: [520, 133, 0.426, 1.3, 0.8, 2.6], betta: [420, 332, 0.548, 1.65, 1, 2.8], angel: [420, 558, 0.482, 1.25, 0.6, 1.8], discus: [420, 354, 0.454, 1.2, 0.6, 1.8],
  medaka: [360, 104, 0.506, 1.3, 0.9, 2.8], minnow: [520, 176, 0.406, 1.25, 0.9, 2.6], cherrybarb: [360, 184, 0.557, 1.3, 0.85, 2.4], carp: [520, 173, 0.558, 1.3, 0.85, 2.6], catfish: [520, 103, 0.554, 1.3, 1, 4.2],
  snakehead: [520, 171, 0.39, 1.2, 1, 4], bagrid: [520, 185, 0.592, 1.25, 0.95, 3.2], shiri: [520, 153, 0.583, 1.25, 0.9, 2.8], trout: [520, 150, 0.524, 1.25, 0.9, 2.6], loach: [520, 118, 0.473, 1.15, 1.1, 6], bass: [520, 179, 0.455, 1.25, 0.85, 2.4],
  shrimp: [354, 126, 0.42, 1.5, 0.22, 2], turtle: [474, 178, 0.5, 1.3, 0.14, 1.5], softshell: [478, 141, 0.5, 1.3, 0.14, 1.5],
  frog: [360, 230, 0.5, 1.15, 0.05, 1],
  axolotl: [520, 121, 0.408, 1.3, 0.55, 2.2], salbaby: [420, 98, 0.407, 1.3, 0.6, 2.2], salamander: [520, 205, 0.473, 1.4, 0.3, 1.8], croc: [620, 112, 0.382, 1.15, 0.5, 2.4], crayfish: [520, 337, 0.401, 1.35, 0.06, 1], tadpole: [420, 74, 0.5, 1.3, 1, 3.4],
  guppy_a: [360, 181, 0.24, 1.6, 1, 2.6], guppy_b: [360, 167, 0.332, 1.6, 1, 2.6]
};
const GUPPY = { rainbow: 'b', redcobra: 'a', bluegrass: 'a', tuxedo: 'a', albino: 'a', mosaic: 'b', koi: 'a', neonblue: 'a', black: 'a' };   // 구피 디자인이 쓰는 사진
const BABY = { frog: 'tadpole', salamander: 'salbaby' };   // 다 크기 전에는 다른 사진 (올챙이 · 아가미 달린 아기 도롱뇽)
export const isPhotoFish = (id) => id === 'guppy' || !!META[id];
const imgs = new Map(), skins = new Map(), frames = new Map(), waiting = new Set(); let px = 0;
const free = (c) => { c.width = c.height = 0; };
const load = (f) => {
  let o = imgs.get(f); if (!o) {
    o = { ok: false, im: new Image() }; imgs.set(f, o);
    o.im.onload = () => { o.ok = true; waiting.forEach(fn => fn()); }; o.im.onerror = () => { setTimeout(() => imgs.delete(f), 4000); }; o.im.src = `/aqua/fish/${f}.webp`;
  } return o.ok ? o.im : null;
};
export const onFishPhoto = (fn) => { waiting.add(fn); return () => waiting.delete(fn); };   // 사진을 받을 때마다 부른다 (상점 그림 다시 그리기)
const rgb = (c) => { if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [200, 200, 200]; };
// 구피 디자인·이로치: 사진의 밝고 어두움은 그대로 두고 색만 바꾼 그림을 한 장 만든다
function skinOf(look) {
  const g = look.id === 'guppy', v = look.variant || 'rainbow', f = g ? `guppy_${GUPPY[v] || 'b'}` : look.id, key = `${f}|${g ? v : ''}|${look.shiny ? 1 : 0}`;
  if (skins.has(key)) return skins.get(key); const im = load(f); if (!im) return null;
  const M = META[f], c = document.createElement('canvas'); c.width = M[0]; c.height = M[1]; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, M[0], M[1]);
  const paint = g && v !== 'rainbow';
  if (paint || look.shiny) {
    const D = x.getImageData(0, 0, M[0], M[1]), d = D.data, tail = paint && look.tail.grad.map(rgb), top = paint && rgb(look.top), belly = paint && rgb(look.belly), patch = look.patches && rgb(look.patches);
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      if (!d[i + 3]) continue; const u = (n % M[0]) / M[0], y = (n / M[0] | 0) / M[1]; let l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      if (paint) {
        const t = Math.max(0, Math.min(1, (0.46 - u) / 0.1)), q = Math.min(1.999, l * 2.3), a = tail[q | 0], b = tail[(q | 0) + 1], k = q % 1, yb = Math.max(0, Math.min(1, (y - 0.12) / 0.22)), eye = u > 0.88 ? 1 : 0.28;
        let P = patch && u > 0.8 ? patch : null; const dark = look.tuxedo && u > 0.44 && u < 0.68 ? 0.25 : 1;
        for (let z = 0; z < 3; z++) { const tl = (a[z] * (1 - k) + b[z] * k) * (0.35 + Math.min(1, l * 1.5) * 0.75), bd = (P ? P[z] : top[z] * (1 - yb) + belly[z] * yb) * (0.3 + l * 1.15) * dark; d[i + z] = Math.min(255, d[i + z] * (1 - t) * eye + bd * (1 - t) * (1 - eye) + tl * t); }
      }
      if (look.shiny) { const r = d[i], e = d[i + 1], b = d[i + 2]; l = r * 0.3 + e * 0.59 + b * 0.11; const s = 0.85, R = l + (b - l) * s, G = l + (r - l) * s, B = l + (e - l) * s; d[i] = Math.min(255, R * 0.8 + l * 0.28); d[i + 1] = G * 0.85 + l * 0.2; d[i + 2] = Math.min(255, B * 0.9 + 12); }   // 색을 돌리고 금빛을 조금
    }
    x.putImageData(D, 0, 0);
  }
  const s = { M, key, mips: [c] }; for (let w = M[0], h = M[1], p = c; w > 70;) { w = Math.round(w / 2); h = Math.round(h / 2); const q = document.createElement('canvas'); q.width = w; q.height = h; const z = q.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(p, 0, 0, w, h); s.mips.push(q); p = q; }   // 작게 그릴 때 자글거리지 않게 반씩 줄인 그림
  skins.set(key, s); return s;
}
// 헤엄 한 장면. 코끝에서 꼬리로 가며 세로로 자른 조각을 놓는다
function frame(s, L, fr, belly, mood, dpr) {
  const key = `${s.key}|${L}|${fr}|${belly}|${mood}|${dpr}`; let c = frames.get(key); if (c) { frames.delete(key); frames.set(key, c); return c; }
  const [w0, h0, cy, T, A, W] = s.M, w = L * T, k = w / w0, h = h0 * k, pad = L * 0.06 + 2; c = document.createElement('canvas'); c.width = Math.ceil((w + pad * 2) * dpr); c.height = Math.ceil((h + pad * 2) * dpr * (1 + belly * 0.03)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  let m = s.mips[0]; for (const q of s.mips) if (q.width >= w * dpr * 0.95) m = q; const mk = m.width / w0, ph = fr / FR * TAU, n = Math.max(14, Math.ceil(w * dpr / 3)), sway = (u) => A * Math.pow(u, 1.5) * Math.cos(ph - u * W) + 0.05 * Math.cos(ph + 0.6);
  let p = 0, e0 = Math.round((pad + w) * dpr); const mid = (pad + h * cy) * dpr, shade = x.createLinearGradient((pad + w) * dpr, 0, pad * dpr, 0);
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2, a = sway(um); p += Math.cos(a) / n; const e1 = Math.round((pad + w * (1 - p)) * dpr); if (e1 >= e0) continue;
    const dy = Math.sin(ph - um * 3.2) * um * um * L * 0.018 * dpr, sx = (1 - u1) * m.width, sw = m.width / n, bu = 1 + belly * 0.16 * Math.exp(-Math.pow((um - 0.42) / 0.17, 2)), hy = h0 * cy * mk;
    if (belly) { x.drawImage(m, sx, 0, sw, hy, e1, mid - h * cy * dpr + dy, e0 - e1, h * cy * dpr); x.drawImage(m, sx, hy, sw, m.height - hy, e1, mid + dy - 0.5, e0 - e1, h * (1 - cy) * dpr * bu); } else x.drawImage(m, sx, 0, sw, m.height, e1, mid - h * cy * dpr + dy, e0 - e1, h * dpr);
    e0 = e1;
  }
  for (let i = 0; i <= 8; i++) { const a = Math.sin(sway(i / 8)); shade.addColorStop(i / 8, a > 0 ? `rgba(255,255,255,${(a * 0.14).toFixed(3)})` : `rgba(0,15,20,${(-a * 0.3).toFixed(3)})`); }
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = shade; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = mood === 1 ? 'rgba(70,95,98,0.34)' : mood === 2 ? 'rgba(8,30,48,0.28)' : 'rgba(24,110,92,0.07)'; x.fillRect(0, 0, c.width, c.height);   // 기운 없음 · 잠 · 물빛
  c.ox = (pad + w) / w; c.oy = (pad + h * cy) / w; c.rw = c.width / dpr / w; c.rh = c.height / dpr / w; frames.set(key, c); px += c.width * c.height;
  for (const [q, o] of frames) { if (px <= MAX_PX || o === c) break; frames.delete(q); px -= o.width * o.height; free(o); } return c;
}
// 원점 = 몸 가운데, +x 가 앞. 사진을 아직 못 받았으면 false (그동안은 그림으로)
export function drawPhotoFish(ctx, look, L, o = {}) {
  if (!isPhotoFish(look.id) || !(L > 0)) return false; if (BABY[look.id] && (o.growth ?? 1) < 0.8) look = { ...look, id: BABY[look.id] }; const s = skinOf(look); if (!s) return false;
  let Lq = 8; while (Lq * 1.16 < L) Lq *= 1.16; if (L / Lq > 1.07) Lq *= 1.16; Lq = Math.round(Lq); const dpr = Math.min(DPR, o.dpr || window.devicePixelRatio || 1);   // 크기를 몇 단계로만
  const fr = Math.floor((((o.phase || 0) % TAU) + TAU) % TAU / TAU * FR) % FR, c = frame(s, Lq, fr, Math.round((o.belly || 0) * 3), o.sleep ? 2 : o.sad ? 1 : 0, dpr), w = L * s.M[3], x0 = L * (s.M[3] > 1.5 ? 0.56 : 0.56);
  const a = ctx.globalAlpha; if (o.glowOnly) ctx.globalAlpha = a * (o.glowK || 0.6) * 0.45;
  ctx.drawImage(c, x0 - c.ox * w, -c.oy * w, c.rw * w, c.rh * w); ctx.globalAlpha = a; return true;
}
export const clearFish = () => { frames.forEach(free); frames.clear(); px = 0; skins.forEach(s => s.mips.forEach(free)); skins.clear(); };
export const fishStat = () => ({ frames: frames.size, mp: px / 1e6 });
