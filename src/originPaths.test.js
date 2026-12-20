import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import science from './reader.json';

const pagesHost = 'dmlwjd85.github.io';

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

describe('독립 도메인과 GitHub Pages 공통 경로', () => {
  it('과학 그림은 같은 출처의 픽쳐북 상대 경로를 쓴다', () => {
    expect(science).toHaveLength(2);
    for (const scene of science) {
      expect(scene.images).toHaveLength(4);
      for (const src of scene.images) {
        expect(src.startsWith('/picbook/picbooks/science-6/')).toBe(true);
        expect(src.includes(pagesHost)).toBe(false);
        expect(src.startsWith('http')).toBe(false);
      }
    }
  });

  it('앱 소스와 공개 파일은 GitHub Pages 호스트를 직접 가리키지 않는다', () => {
    const roots = ['src', 'public', 'index.html'];
    const hits = [];
    for (const root of roots) {
      const paths = statSync(root).isDirectory() ? walk(root) : [root];
      for (const file of paths) {
        if (/\.test\.(ts|js)$/.test(file)) continue;
        if (!/\.(ts|js|mjs|json|html|css|webmanifest|svg|txt)$/.test(file)) continue;
        if (readFileSync(file, 'utf8').includes(pagesHost)) hits.push(file);
      }
    }
    expect(hits).toEqual([]);
  });
});
