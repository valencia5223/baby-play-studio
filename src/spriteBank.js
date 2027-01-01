// 🗂 마트 그림 창고: 자주 쓰는 그림을 작은 그림판에 한 번만 그려 두고 복사한다.
// 아이패드 사파리는 그림판 메모리가 모자라면 버벅이거나 그림이 깨지므로, 정해진 양을 넘으면 오래 안 쓴 것부터 메모리까지 비운다(width = 0)
const MAX_PX = 12e6, bank = new Map(); let px = 0;
const STEPS = [16, 24, 36, 52, 76, 110, 160, 240];
export const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
export const freeCanvas = (cv) => { if (cv) { cv.width = 0; cv.height = 0; } };
// 크기를 몇 단계로만 나눈다 (손님이 걸어오며 조금씩 커질 때마다 새로 그리지 않게)
export const refOf = (r) => { const v = r * dprOf(); return STEPS.find(s => s >= v * 0.94) || STEPS[STEPS.length - 1]; };
export function sprite(key, w, h, paint) {
  let cv = bank.get(key);
  if (cv) { bank.delete(key); bank.set(key, cv); return cv; }   // 방금 쓴 것을 맨 뒤로
  cv = document.createElement('canvas'); cv.width = Math.ceil(w); cv.height = Math.ceil(h); paint(cv.getContext('2d'), cv); bank.set(key, cv); px += cv.width * cv.height;
  for (const [k, o] of bank) { if (px <= MAX_PX || o === cv) break; bank.delete(k); px -= o.width * o.height; freeCanvas(o); }
  return cv;
}
// 가운데가 원점인 그림: paint(c, r), 그림판은 r 의 box 배
export function stampAt(ctx, key, x, y, r, box, paint) {
  const ref = refOf(r), cv = sprite(`${key}|${ref}`, ref * box, ref * box, (c, v) => { c.translate(v.width / 2, v.height / 2); paint(c, ref); }), k = r / ref;
  ctx.drawImage(cv, x - cv.width / 2 * k, y - cv.height / 2 * k, cv.width * k, cv.height * k);
}
// 큰 그림판(사진 모음)에서 한 칸만 필요한 크기로 떠서 쓴다. 큰 사진을 매번 줄여 그리면 아이패드가 느려진다
export function frameOf(key, img, sx, sy, sw, sh, h) {
  const want = h * dprOf(); let k = 1; while (k > 0.3 && sh * k * 0.8 >= want) k *= 0.8;
  return sprite(`${key}|${k.toFixed(2)}`, sw * k, sh * k, (c, v) => { c.imageSmoothingQuality = 'high'; c.drawImage(img, sx, sy, sw, sh, 0, 0, v.width, v.height); });
}
export const bankStat = () => ({ n: bank.size, mp: px / 1e6 });

export const clearBank = () => { bank.forEach(freeCanvas); bank.clear(); px = 0; };   // 마트를 떠나 있는 동안 비운다
