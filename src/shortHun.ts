import rows from './shortHun.json';
import { malbitKey } from './malbitKeys';

const changes: Record<string, string[]> = rows;
// Apply only to the wording reviewed here. A new dictionary edit always wins.
export function shortHun(key: string, original: string, origin?: string) {
  const row = changes[key] ?? changes[malbitKey(key[0], key.slice(1))];
  if (!row || row[0] !== original) return original;
  if (origin) {
    if (key === '공公' && /公共|公園|公立|公用|公衆|公安|公有|公益|公費|公道/.test(origin)) return '공공';
    if (key === '시市' && /都市|市民|市內|市廳|市長|市街|城市/.test(origin)) return '도시';
    if (key === '리利' && /銳利|利刃|鋒利/.test(origin)) return '날카로울';
    if (key === '전電' && /雷電|電光/.test(origin)) return '번개';
    if (key === '장章' && /勳章|徽章/.test(origin)) return '표시';
  }
  return row[1];
}
