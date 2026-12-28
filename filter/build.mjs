// 비춤 필터 설치 파일 묶기.
//   node filter/build.mjs                  → 큰 파일을 1.7.1 배포본에서 받아 묶는다
//   node filter/build.mjs 배포본.zip        → 가지고 있는 1.7.1·1.7.2 배포본에서 꺼내 묶는다
// 큰 파일(사전 엔진, 글자 인식, PDF 도구)은 저장소에 두지 않고 vendor.json의 체크섬으로 확인한다.
// 사전 엔진은 그대로 넣지 않고 context/의 문맥 엔진과 함께 네 파일로 다시 만든다.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateRawSync, gunzipSync, inflateRawSync } from 'node:zlib';
import { bundle, engine, lite, notice, wrap } from './context/pack.mjs';

const here = new URL('./', import.meta.url);
const base = 'https://github.com/dmlwjd85/wordverse/releases/download/bichum-filter-v1.7.1/Bichum-Filter-1.7.1.zip';
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

function unzip(zip) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw Error('zip 파일이 아닙니다.');
  const files = new Map();
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    if (zip.readUInt32LE(at) !== 0x02014b50) throw Error('zip 목록을 읽지 못했습니다.');
    const method = zip.readUInt16LE(at + 10), size = zip.readUInt32LE(at + 20);
    const name = zip.readUInt16LE(at + 28), extra = zip.readUInt16LE(at + 30), note = zip.readUInt16LE(at + 32);
    const head = zip.readUInt32LE(at + 42), path = zip.toString('utf8', at + 46, at + 46 + name);
    const start = head + 30 + zip.readUInt16LE(head + 26) + zip.readUInt16LE(head + 28);
    const body = zip.subarray(start, start + size);
    if (!path.endsWith('/')) files.set(path, method === 8 ? inflateRawSync(body) : body);
    at += 46 + name + extra + note;
  }
  return files;
}

// 같은 내용이면 늘 같은 파일이 나오도록 이름순으로, 고정된 날짜로 묶는다.
function zip(files) {
  const parts = [], index = [];
  let offset = 0;
  for (const [path, data] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const name = Buffer.from(path), body = deflateRawSync(data, { level: 9 });
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6);
    head.writeUInt16LE(8, 8);
    head.writeUInt16LE(0x5c21, 12);
    head.writeUInt32LE(crc32(data), 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    head.copy(entry, 6, 4, 30);
    entry.writeUInt32LE(offset, 42);
    parts.push(head, name, body);
    index.push(entry, name);
    offset += head.length + name.length + body.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.size, 8);
  end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, list, end]);
}

async function release() {
  if (process.argv[2]) return readFileSync(process.argv[2]);
  const response = await fetch(base);
  if (!response.ok) throw Error('배포본을 받지 못했습니다. ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

const source = new URL('src/', here);
const files = new Map();
for (const entry of readdirSync(source, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').split('/filter/src/').pop().replace(/^\/+/, '');
  files.set(path, readFileSync(new URL(path, source)));
}
const old = unzip(await release());
for (const [path, sum] of Object.entries(JSON.parse(readFileSync(new URL('vendor.json', here), 'utf8')))) {
  const data = old.get(path);
  if (!data || sha256(data) !== sum) throw Error('배포본의 파일이 vendor.json과 다릅니다. ' + path);
  if (files.has(path)) throw Error('소스와 큰 파일의 이름이 겹칩니다. ' + path);
  files.set(path, data);
}
// 사전 엔진(배포본) + 문맥 엔진(context/) → engine.js · engine-lite.js · context.js · context-data.js
const mind = new URL('context/', here);
const { pairs, ...learned } = JSON.parse(gunzipSync(readFileSync(new URL('data.json.gz', mind))));
const words = engine(files.get('engine.js').toString('utf8'), pairs);
for (const [path, text] of Object.entries({
  'engine.js': words,
  'engine-lite.js': lite(words),
  'context.js': bundle(mind),
  'context-data.js': wrap(JSON.stringify(learned)),
  'notice.html': notice(readFileSync(new URL('NOTICE.txt', mind), 'utf8')),
})) {
  if (path !== 'engine.js' && files.has(path)) throw Error('만들 파일이 src에 이미 있습니다. ' + path);
  files.set(path, Buffer.from(text));
}
const { version } = JSON.parse(files.get('manifest.json'));
const out = new URL(`dist/Bichum-Filter-${version}.zip`, here);
mkdirSync(new URL('dist/', here), { recursive: true });
const result = zip(files);
writeFileSync(out, result);
console.log(`Bichum-Filter-${version}.zip · 파일 ${files.size}개 · ${(result.length / 1e6).toFixed(1)}MB\nsha256 ${sha256(result)}`);
