import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import { yearIndex, type Letter } from './src/year.ts';
import { type RegionFile } from './src/schedule.ts';
import { skyLayout } from './tools/sky-layout.ts';

// Ship the index and static coordinates, leaving the stories in lazy chunks.
const source = new URL('./src/course/', import.meta.url);
const files = readdirSync(source)
  .filter((f) => f.endsWith('.json'))
  .sort();
const packs = files.map((file, i) => {
  if (file !== String(i + 1).padStart(3, '0') + '.json')
    throw Error('탐험 지역의 이름과 순서를 확인해 주세요. ' + file);
  return JSON.parse(readFileSync(new URL(file, source), 'utf8')) as RegionFile;
});
const letters = Array.from({ length: 12 }, (_, i) => {
  const path = new URL('../letters/' + String(i + 1).padStart(2, '0') + '.json', source);
  return JSON.parse(readFileSync(path, 'utf8')) as Letter;
});
const builtAt = Date.now();
let reader: string;
export default defineConfig({
  base: '/wordverse/',
  plugins: [{
    name: 'bichum-release',
    apply: 'build',
    buildStart() {
      reader = this.emitFile({type:'chunk', id:'./src/planetBook.ts', preserveSignature:'strict'});
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'release.json', source: JSON.stringify({ builtAt, reader:this.getFileName(reader) }) });
    },
  }],
  define: {
    __BICHUM_BUILD__: builtAt,
    __SCHEDULE__: JSON.stringify(yearIndex(packs, letters)),
    __SKY_LAYOUT__: JSON.stringify(skyLayout()),
  },
  test: { environment: 'node', include: ['src/**/*.test.{ts,js}'] },
});
