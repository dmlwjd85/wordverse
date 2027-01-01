// 별에 도착하거나 별이 돌아 뜻이 바뀌면 보이는 뜻과 음을 읽어 준다.
// 수업에 나오는 뜻은 수업의 녹음을 쓰고, 전체가 열린 우주에만 나오는 사전의 뜻은 public/voyage/readings에서 읽는다.
import { beginReading, prepareReadings } from '../ambience';
import { audioFor } from '../answerReading';
import { audioFile } from '../readings';

// 사전의 뜻은 3천 개가 넘는다. 주소 목록을 첫 화면에 싣지 않고 글에서 바로 주소를 만든다.
// 녹음을 다시 만들면 version을 올려 기기에 남은 옛 소리를 쓰지 않게 한다.
const version = 2;
/** 교실에서 소리 내어 읽기 곤란해 글로만 두는 뜻. */
export const unread = new Set(['몸 파는 여자 창']);
export const readingFor = (text: string) =>
  audioFor(text) ?? (unread.has(text) ? undefined : import.meta.env.BASE_URL + 'voyage/readings/' + encodeURIComponent(audioFile(text)) + '?v=' + version);

let speaker: ReturnType<typeof beginReading>;
export function hush() {
  speaker?.stop();
  speaker = undefined;
}
/** 소리를 꺼 두었거나 녹음이 없으면 조용하다. 앞의 말이 남아 있으면 끊고 새로 읽는다. */
export function read(text: string, done?: () => void) {
  const url = readingFor(text);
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
export const prepare = (texts: string[]) => prepareReadings(texts.flatMap((t) => readingFor(t) ?? []));
