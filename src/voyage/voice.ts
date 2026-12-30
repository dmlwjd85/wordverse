// 별에 도착하면 보이는 뜻과 음을 읽어 준다. 녹음은 수업에서 쓰는 것과 같다.
import { beginReading, prepareReadings } from '../ambience';
import { audioFor } from '../answerReading';

let speaker: ReturnType<typeof beginReading>;
export function hush() {
  speaker?.stop();
  speaker = undefined;
}
/** 소리를 꺼 두었거나 녹음이 없으면 조용하다. 앞의 말이 남아 있으면 끊고 새로 읽는다. */
export function read(text: string, done?: () => void) {
  const url = audioFor(text);
  if (!url) return false;
  hush();
  const mine = (speaker = beginReading());
  if (!mine) return false;
  void mine.say(url).then((clip) => {
    const end = () => {
      if (speaker === mine) hush();
      done?.();
    };
    if (clip) clip.onended = end;
    else end();
  });
  return true;
}
export const prepare = (texts: string[]) => prepareReadings(texts.flatMap((t) => audioFor(t) ?? []));
