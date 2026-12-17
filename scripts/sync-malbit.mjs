// node scripts/sync-malbit.mjs <directory with a Bichum manifest and dictionary>
// Keep the review site, unpublished text, statistics and unrelated entries out of the public build.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compounds } from '../src/compounds.ts';
import { malbitKey, treeRoots } from '../src/malbitKeys.ts';
import { palette } from '../src/malbitSchema.ts';
import glossary from '../src/glossary.json' with { type: 'json' };
import reader from '../src/reader.json' with { type: 'json' };

const dir = process.argv[2];
if (!dir) throw Error('비춤 표준 사전 파일이 있는 폴더를 지정해 주세요.');
const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
const bytes = readFileSync(join(dir, 'dictionary.json'));
if (
  manifest.schema !== 1 ||
  createHash('sha256').update(bytes).digest('hex') !== manifest.files['dictionary.json'].sha256
)
  throw Error('비춤 사전 형식이나 체크섬을 확인해 주세요.');
const dict = JSON.parse(bytes);
if (
  manifest.version !== dict.version ||
  dict.palette.length !== palette.length ||
  dict.palette.some(({ grade, dark }, i) => grade !== i + 1 || dark !== palette[i])
)
  throw Error('사전 버전이나 십색 기준이 다릅니다.');

const needed = new Set();
function include(word, roots) {
  const letters = [...word.replaceAll(' ', '')];
  const chars = [...roots.replaceAll(' ', '')];
  if (letters.length !== chars.length) throw Error('음과 한자 수가 다릅니다. ' + word);
  letters.forEach((c, i) => needed.add(malbitKey(c, chars[i])));
}
for (const [id, [roots]] of Object.entries(glossary)) include(id.split('/')[0], roots);
for (const [word, [roots]] of Object.entries(compounds)) include(word, roots);
for (const [word, roots] of Object.entries(treeRoots)) include(word, roots);
for (const scene of reader) for (const mark of scene.marks) include(mark.word, mark.hanja);

const table = new Map();
for (const { reading, hanja, suggestedGrade } of Object.values(dict.entries)) {
  const key = malbitKey(reading, hanja);
  if (!needed.has(key)) continue;
  if (table.has(key) || !Number.isInteger(suggestedGrade) || suggestedGrade < 1 || suggestedGrade > 10)
    throw Error('중복 또는 잘못된 등급 ' + key);
  table.set(key, suggestedGrade);
}
const missing = [...needed].filter((key) => !table.has(key));
if (missing.length) throw Error('사전에서 찾을 수 없는 항목 ' + missing.join(', '));
const grades = Object.fromEntries([...needed].sort().map((key) => [key, table.get(key)]));
const result = { version: dict.version, grades };
writeFileSync(new URL('../src/ranks.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log(dict.version, table.size + '개 음과 한자에 대응하는 추천 등급을 반영했습니다.');
