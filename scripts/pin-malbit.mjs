// Pin a published release only. The app checks for a later release on startup.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { palette, valid } from '../src/malbitSchema.ts';

const release = JSON.parse(readFileSync(process.argv[2], 'utf8'));
assert.ok(valid(release) && release.version > 0, '공개 사전의 형식을 확인해 주세요.');
const seen = new Set();
const entries = Object.entries(release.entries).map(([key, { hun, grade, color }]) => {
  assert.equal(palette[grade - 1], color);
  if (grade < 10) {
    const id = key[0] + grade;
    assert.ok(!seen.has(id), '같은 음의 등급이 겹칩니다. ' + key);
    seen.add(id);
  }
  return '    ' + JSON.stringify(key) + ': ' + JSON.stringify([hun, grade]);
});
assert.ok(entries.length);
const output =
  '{\n  "version": ' + release.version + ',\n  "entries": {\n' + entries.join(',\n') + '\n  }\n}\n';
writeFileSync(new URL('../src/malbitInitial.json', import.meta.url), output);
console.log('비춤 확정본 v' + release.version, entries.length + '건');
