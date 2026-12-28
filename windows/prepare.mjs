// 묶기 전에 할 일: 크롬 필터와 같은 사전·문맥 엔진을 app/engine 에 넣고, 출처 쪽 app/notice.html 을 만든다.
//   node prepare.mjs              → 1.7.1 배포본을 받아 filter/build.mjs 로 필터를 묶고 거기에서 꺼낸다
//   node prepare.mjs 배포본.zip     → 가지고 있는 1.7.1·1.7.2 배포본을 쓴다
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateRawSync} from 'node:zlib';

const at=p=>new URL(p,import.meta.url),read=p=>readFileSync(at(p),'utf8');
execFileSync(process.execPath,[fileURLToPath(at('../filter/build.mjs')),...process.argv.slice(2).map(p=>resolve(p))],{stdio:'inherit'});
const {version}=JSON.parse(read('../filter/src/manifest.json')),zip=readFileSync(at(`../filter/dist/Bichum-Filter-${version}.zip`));

/** filter/build.mjs 가 만든 zip 에서 파일 하나를 꺼낸다 */
function take(want){
  let p=zip.readUInt32LE(zip.length-6);
  while(zip.readUInt32LE(p)===0x02014b50){
    const name=zip.readUInt16LE(p+28),path=zip.toString('utf8',p+46,p+46+name),head=zip.readUInt32LE(p+42);
    if(path===want){const from=head+30+zip.readUInt16LE(head+26)+zip.readUInt16LE(head+28);return inflateRawSync(zip.subarray(from,from+zip.readUInt32LE(p+20))).toString('utf8')}
    p+=46+name+zip.readUInt16LE(p+30)+zip.readUInt16LE(p+32);
  }
  throw Error('필터에 없는 파일입니다. '+want);
}
mkdirSync(at('app/engine/'),{recursive:true});
const engine=take('engine.js');
for(const f of ['engine.js','engine-lite.js','context.js','context-data.js'])writeFileSync(at('app/engine/'+f),f==='engine.js'?engine:take(f));

// 사전의 출처 글은 엔진 안에 들어 있다. 이 프로그램이 쓰지 않는 글자 인식기(Tesseract) 부분은 뺀다.
const mark=engine.indexOf('비춤 사전 · 교과 어휘 자료 1판');
if(mark<0)throw Error('사전의 출처 글을 찾지 못했습니다.');
const words=engine.slice(engine.lastIndexOf('`',mark)+1,engine.indexOf('`',mark)).trim().split('\n\n').filter(t=>!t.includes('Tesseract')).join('\n\n');
const safe=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const link=t=>safe(t).replace(/https:\/\/[^\s·)]+/g,u=>`<a href="${u}">${u}</a>`);
const long=(title,file)=>`<details><summary>${title}</summary><pre>${safe(read(file))}</pre></details>`;
writeFileSync(at('app/notice.html'),`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>비춤 필터 · 자료 출처와 이용 조건</title>
<style>body{max-width:46rem;margin:2.5rem auto;padding:0 1.2rem;font:15px/1.75 "Malgun Gothic",sans-serif;color:#22303c;background:#fbfcfd}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}hr{border:0;border-top:1px solid #d5dee8;margin:2rem 0}summary{cursor:pointer;font-weight:700}</style>
${[read('NOTICE.txt'),words,read('../filter/context/NOTICE.txt')].map(t=>`<pre>${link(t.trim())}</pre>`).join('\n<hr>\n')}
<hr>
${long('PaddleOCR 이용 조건 (Apache License 2.0)','app/models/PADDLEOCR-LICENSE.txt')}
${long('ONNX Runtime 이용 조건 (MIT License)','app/models/ONNXRUNTIME-LICENSE.txt')}
</html>
`);
console.log('사전·문맥 엔진 '+version+'판과 출처 쪽을 넣었습니다.');
