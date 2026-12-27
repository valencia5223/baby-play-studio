// 🎄 오늘이 어느 계절·명절인가 (마트와 지점 꾸미기). 그림은 seasonArt.js, 음성은 VOICE.season(id)
// 설날·추석은 음력이라 해마다 날짜를 넣어 둔다 (2030년까지). 앞 9일 ~ 뒤 2일 동안 꾸민다
const SEOLLAL = ['2026-02-17', '2027-02-07', '2028-01-27', '2029-02-13', '2030-02-03'], CHUSEOK = ['2026-09-25', '2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12'];
const near = (list, d) => list.some(s => { const [y, m, a] = s.split('-').map(Number), k = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(y, m - 1, a)) / 864e5); return k >= -9 && k <= 2; });
export const SEASONS = ['seollal', 'chuseok', 'kids', 'halloween', 'xmas', 'spring', 'summer', 'autumn', 'winter'];
export function seasonOf(d = new Date()) {
  const m = d.getMonth() + 1, a = d.getDate();
  if (near(SEOLLAL, d)) return 'seollal'; if (near(CHUSEOK, d)) return 'chuseok';
  if (m === 5 && a <= 7) return 'kids'; if (m === 10 && a >= 20) return 'halloween'; if (m === 12 && a >= 10) return 'xmas';
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
