// 🧹 미리 그려 둔 그림 비우기: 메뉴마다 쌓아 둔 그림판은 그 메뉴를 떠나도 남아, 아이패드에서는 3D 화면(유나의 방 등)이 쓸 그래픽 메모리를 잡아먹는다
//  - 그림을 쌓아 두는 파일은 onDrop(비우는 함수) 로 등록하고, 3D 화면은 열릴 때 dropPics() 를 부른다. 비운 그림은 다시 쓸 때 새로 그려져야 한다
const list = new Set();
export const onDrop = (fn) => { list.add(fn); };
export const dropPics = () => list.forEach(fn => fn());

// 🕳 아이패드는 메모리가 모자라면 미리 그려 둔 그림판의 내용을 말없이 지운다(크기는 그대로, 속은 투명). 그러면 배경이 안 덮여 손님 잔상이 쌓이고
// 매대를 채워도 옛 '품절' 딱지가 비쳐 보였다. 꽉 칠해 둔 그림판에서 점 몇 개를 떠 보고, 투명해졌으면 지워진 것
let eye = null;
export function isBlank(cv) {
  if (!cv || !cv.width) return false; if (!eye) { eye = document.createElement('canvas'); eye.width = 3; eye.height = 1; }
  const c = eye.getContext('2d', { willReadFrequently: true }); if (!c) return false; c.clearRect(0, 0, 3, 1);
  [0.2, 0.5, 0.8].forEach((k, i) => c.drawImage(cv, Math.floor(cv.width * k), Math.floor(cv.height * k), 1, 1, i, 0, 1, 1)); const d = c.getImageData(0, 0, 3, 1).data; return d[3] < 128 && d[7] < 128 && d[11] < 128;
}
// 1초마다 파수꾼 그림판을 본다. 지워졌으면 쌓아 둔 그림을 모두 버리고 'bps-pics-lost' 로 알려 새로 그리게 한다. 지워졌으면 true
let guard = null; const paint = () => { const c = guard.getContext('2d'); if (c) { c.fillStyle = '#39a'; c.fillRect(0, 0, guard.width, guard.height); } };
export const picsLost = () => { dropPics(); window.dispatchEvent(new Event('bps-pics-lost')); };
export function checkPics() {
  if (document.hidden) return false; if (!guard) { guard = document.createElement('canvas'); guard.width = guard.height = 320; paint(); return false; }   // 너무 작으면 그래픽 메모리에 안 올라가 파수꾼이 못 된다
  if (!isBlank(guard)) return false; paint(); picsLost(); return true;
}
