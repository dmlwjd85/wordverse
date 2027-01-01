// 전체가 열린 우주에서 글자별 하나가 차례로 보여 주는 뜻과 들려줄 말. 화면과 녹음 시험이 같은 규칙을 쓴다.
import { entriesFor } from '../allMeanings';
import { meaningsFor } from '../lexicon';
import { spokenGloss } from '../lesson';

/** all: 마스터는 사전의 모든 뜻을, 365일을 마친 아이는 앞의 여덟 뜻을 본다. */
export const skyMeanings = (char: string, all: boolean) =>
  (all ? entriesFor(char) : entriesFor(char).slice(0, 8)).map((e) => {
    const senses = meaningsFor(char);
    const sense = senses.find((s) => s.root === e.root) ?? (all ? undefined : senses.find((s) => s.rank === e.grade - 1));
    return { ...e, sense, spoken: (sense ? spokenGloss(sense) : e.hun) + ' ' + char };
  });
