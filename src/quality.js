// 이 기기에서 버벅이지 않았던 화질 단계를 기억한다. 메뉴를 열 때마다 최고 화질에서 다시 시작해 매번 버벅이지 않게.
// 하루가 지나면 잊고 다시 가장 좋은 화질부터 해 본다 (그날만 기기가 바빴을 수 있으므로)
const KEY = 'bps_quality_v1', DAY = 86400000;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
export const qualityOf = (id, max) => { const q = load()[id]; return q && Date.now() - q.at < DAY ? Math.max(0, Math.min(max, Math.round(+q.lv) || 0)) : 0; };
export const keepQuality = (id, lv) => { try { localStorage.setItem(KEY, JSON.stringify({ ...load(), [id]: { lv, at: Date.now() } })); } catch { /* 저장 공간이 없으면 그냥 넘어감 */ } };
