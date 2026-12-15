// Run only on a trusted machine/branch. The website never receives the API key.
// Use the same course loader and pronunciation rules as the child sees.
import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { resolve } from 'node:path';

const mode = process.argv[2] ?? '--plan';
if (!['--plan', '--day-one', '--all'].includes(mode)) throw Error('Use --plan, --day-one or --all');
const target = resolve('src/reading-audio');
const app = await createServer({
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
const pending = new Map();
let total = 0;
try {
  const { days, loadDay } = await app.ssrLoadModule('/src/expedition.ts');
  const { readingsFor, audioFile } = await app.ssrLoadModule('/src/readings.ts');
  const plan = new Map();
  for (let day = 0; day < (mode === '--day-one' ? 1 : days.length); day++) {
    for (const mission of (await loadDay(day)).missions) {
      for (const { text } of readingsFor(mission)) {
        if (!/^[가-힣 ]+ [가-힣]$/.test(text)) throw Error('Check the pronunciation of ' + text);
        plan.set(audioFile(text), text);
      }
    }
  }
  total = plan.size;
  for (const [file, text] of plan) {
    if (!existsSync(resolve(target, file))) pending.set(file, text);
  }
} finally {
  await app.close();
}
console.log('Unique readings:', total, 'Missing:', pending.size);
if (mode === '--plan' || !pending.size) process.exit(0);
if (!process.env.OPENAI_API_KEY) throw Error('OPENAI_API_KEY is required for recording.');
if (spawnSync('ffmpeg', ['-version']).status !== 0) throw Error('Install FFmpeg before recording.');
mkdirSync(target, { recursive: true });

async function record(text) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini-tts',
        voice: 'marin',
        instructions:
          '한국어로 어린이에게 한자의 뜻과 음을 가르치는 선생님처럼, 따뜻하고 또렷하게 읽어 주세요. 입력한 짧은 구절만 한 번 읽으세요. 뜻과 마지막 한 글자 사이를 살짝 띄어 한 음절 한 음절 정확하게 발음하세요. 인사나 설명은 덧붙이지 마세요.',
        input: text + '.',
        response_format: 'pcm',
      }),
      signal: AbortSignal.timeout(60000),
    });
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    if ((response.status !== 429 && response.status < 500) || attempt >= 3)
      throw Error('OpenAI speech request failed (' + response.status + ')');
    await sleep(
      1000 * Math.max(2 ** (attempt + 1), Number(response.headers.get('retry-after')) || 0),
    );
  }
}

// PCM from the Speech API is signed little-endian mono, 24 kHz. Trim only
// leading/trailing quiet, keep the small pause between gloss and sound.
function encode(pcm) {
  const samples = pcm.length / 2;
  if (!Number.isInteger(samples)) throw Error('Incomplete PCM response');
  let start = 0,
    end = samples;
  while (start < end && Math.abs(pcm.readInt16LE(2 * start)) < 180) start++;
  while (end > start && Math.abs(pcm.readInt16LE(2 * end - 2)) < 180) end--;
  start = Math.max(0, start - 960);
  end = Math.min(samples, end + 1680);
  const length = (end - start) / 24000;
  if (length < 0.28 || length > 2.5) throw Error('Check unexpected speech length: ' + length);
  // Keep 1.5 seconds per reading including the small gap. atempo preserves pitch.
  const speed = Math.max(1, length / 1.26);
  const audio = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      's16le',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-af',
      'atempo=' + speed + ',loudnorm=I=-18:TP=-2:LRA=7',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-b:a',
      '64k',
      '-f',
      'mp3',
      'pipe:1',
    ],
    { input: pcm.subarray(start * 2, end * 2), env: { PATH: process.env.PATH } },
  );
  if (audio.status !== 0 || audio.stdout.length < 2000 || audio.stdout.length > 11500)
    throw Error('Unexpected MP3 output. Check the clip before continuing.');
  return audio.stdout;
}

let completed = 0;
for (const [file, text] of pending) {
  const path = resolve(target, file);
  console.log(++completed + '/' + pending.size, text);
  const audio = encode(await record(text));
  writeFileSync(path + '.part', audio);
  renameSync(path + '.part', path);
}
