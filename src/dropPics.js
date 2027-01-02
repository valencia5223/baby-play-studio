// 🧹 미리 그려 둔 그림 비우기: 메뉴마다 쌓아 둔 그림판은 그 메뉴를 떠나도 남아, 아이패드에서는 3D 화면(유나의 방 등)이 쓸 그래픽 메모리를 잡아먹는다
//  - 그림을 쌓아 두는 파일은 onDrop(비우는 함수) 로 등록하고, 3D 화면은 열릴 때 dropPics() 를 부른다. 비운 그림은 다시 쓸 때 새로 그려져야 한다
const list = new Set();
export const onDrop = (fn) => { list.add(fn); };
export const dropPics = () => list.forEach(fn => fn());
