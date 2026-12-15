// Use the same course loader and pronunciation rules as the child sees.
import { createServer } from 'vite';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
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
  const { readingScript, audioFile } = await app.ssrLoadModule('/src/readings.ts');
  const plan = new Map();
  for (let day = 0; day < (mode === '--day-one' ? 1 : days.length); day++) {
    for (const mission of (await loadDay(day)).missions) {
      for (const text of readingScript(mission)) {
        if (!/^(?:[가-힣 ]+ [가-힣]|[가-힣]{2,})$/.test(text))
          throw Error('Check the pronunciation of ' + text);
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

if (spawnSync('ffmpeg', ['-version']).status !== 0) throw Error('Install FFmpeg before recording.');
mkdirSync(target, { recursive: true });
const job = spawnSync('python3', ['scripts/synthesize-readings.py', target], {
  input: JSON.stringify([...pending]),
  stdio: ['pipe', 'inherit', 'inherit'],
});
if (job.error) throw job.error;
process.exitCode = job.status ?? 1;
