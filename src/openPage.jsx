// 📦 메뉴 화면은 그 메뉴를 열 때만 불러온다 (처음 여는 시간과 메모리를 줄이려고)
//  - 쓰는 법: const FarmGame = openPage(() => import('./FarmGame.jsx'));
//  - 새 버전이 배포되면 예전 파일이 서버에서 사라진다. 앱을 켜 둔 채 새 메뉴를 열면 실패하므로 한 번 새로고침해서 새 버전을 받는다
//  - 인터넷이 끊겨 못 불러오면 화면 전체가 하얘지지 않게 '다시 해 보기' 를 보여 준다
import React from 'react';

const RELOAD_KEY = 'bps_page_reload';
const online = () => fetch('/index.html', { cache: 'no-store' }).then(r => r.ok).catch(() => false);
const load = async (get) => {
  try { return await get(); } catch { await new Promise(r => setTimeout(r, 700)); }
  try { return await get(); } catch (e) {
    console.warn('메뉴를 불러오지 못했어요', e);
    let last = 0; try { last = Number(sessionStorage.getItem(RELOAD_KEY)) || 0; } catch { last = Date.now(); }
    if (Date.now() - last > 60000 && await online()) {
      try { sessionStorage.setItem(RELOAD_KEY, String(Date.now())); window.location.reload(); return await new Promise(() => {}); } catch { /* 저장소를 못 쓰면 새로고침을 되풀이할 수 있어 하지 않는다 */ }
    }
    return { default: Failed };
  }
};

function Failed() {
  const [busy, setBusy] = React.useState(false), [msg, setMsg] = React.useState('화면을 불러오지 못했어요');
  const again = async () => { setBusy(true); if (await online()) window.location.reload(); else { setMsg('인터넷 연결을 확인해 주세요'); setBusy(false); } };
  return <div className="page-wait is-failed"><span>{msg}</span><button onClick={again} disabled={busy}>다시 해 보기</button></div>;
}

export default function openPage(get, wait = '불러오는 중이에요') {
  const Page = React.lazy(() => load(get));
  return function OpenPage(props) { return <React.Suspense fallback={<div className="page-wait">{wait}</div>}><Page {...props} /></React.Suspense>; };
}
