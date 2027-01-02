// 🖤 아이패드는 그래픽 메모리가 모자라면 그래픽과 소리를 맡은 프로그램을 통째로 껐다 켠다: 화면이 깜박이고, 올려 둔 그림이 새까매지고, 소리가 안 난다.
// 하나씩 되살리면 꼭 빠지는 것이 생기므로(반려동물만 검게 남던 문제), 앱을 새로 열고 보던 메뉴로 바로 돌아온다. 진행은 그때그때 저장돼 있다
import { qualityOf, keepQuality } from './quality.js';
const KEY = 'bps_back', GAP = 45000;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch { return null; } };
const first = read(), fresh = first && Date.now() - first.at < 20000 ? first : null;
export const backTab = (page) => (fresh && fresh.page === page ? fresh.tab : null);   // 새로 연 직후라면 보던 메뉴
// 새로 열기로 했으면 true. 방금 새로 열었는데 또 꺼졌으면 되풀이하지 않는다
export function reopen(page, tab) {
  const last = read(); if (last && Date.now() - last.at < GAP) return false;
  if (tab === 'room') keepQuality('room', Math.min(2, qualityOf('room', 2) + 1));   // 다음에는 조금 가볍게
  const go = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ page, tab, at: Date.now() })); } catch { return; } window.location.reload(); };
  if (document.hidden) document.addEventListener('visibilitychange', go, { once: true }); else setTimeout(go, 250);
  return true;
}
