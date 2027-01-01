// 🧹 3D 화면을 닫을 때 그래픽 메모리를 바로 돌려준다. dispose() 만으로는 사파리(아이패드)가 나중에야 비워서,
// 방 ↔ 마트를 몇 번 오가면 메모리가 바닥나 사람이 새까맣게 나오거나 마트 배경이 지워졌다
export function freeGL(renderer, cv) {
  renderer.dispose();
  setTimeout(() => { if (cv.isConnected) return; renderer.forceContextLoss(); cv.width = cv.height = 1; }, 0);   // 아직 붙어 있으면(개발 모드에서 두 번 켤 때) 그대로 쓴다
}
