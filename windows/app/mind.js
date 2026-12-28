// 읽고 생각하는 일꾼. 화면을 그리는 창과 따로 돌아서, 바쁠 때에도 다른 프로그램이 느려지지 않는다.
// 인터넷을 쓰지 않고, 읽은 글과 그림을 저장하지 않는다.
import fs from 'node:fs';
import os from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createReader} from './ocr.js';
import {openWords,createBrain} from './brain.js';
import {createWrap} from './wrap.js';

const require=createRequire(import.meta.url),here=p=>fileURLToPath(new URL(p,import.meta.url));
const post=m=>process.parentPort.postMessage(m);
const threads=Math.max(1,Math.min(4,Math.ceil((os.availableParallelism?.()??2)/2)));
try{os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{}

/** 빠른 실행기(onnxruntime-node)를 먼저 쓰고, 못 쓰는 컴퓨터에서는 웹어셈블리로 돌린다. */
async function runtimes(){
  const list=[];
  if(!process.env.BICHUM_WASM)try{const ort=require('onnxruntime-node');list.push({...pick(ort),kind:'node'})}catch(e){post({note:'빠른 실행기 없음: '+String(e?.message).slice(0,160)})}
  try{
    const ort=require('onnxruntime-web');
    ort.env.wasm.numThreads=threads;ort.env.logLevel='error';
    list.push({...pick(ort),kind:'web'});
  }catch(e){post({note:'웹어셈블리 없음: '+String(e?.message).slice(0,160)})}
  return list;
}
const pick=o=>({InferenceSession:o.InferenceSession,Tensor:o.Tensor});

let reader,brain,ready,kind='';
async function open(){
  const model=f=>new Uint8Array(fs.readFileSync(here('models/'+f))),letters=JSON.parse(fs.readFileSync(here('models/letters.json'),'utf8'));
  let last;
  for(const ort of await runtimes()){
    try{
      const r=await createReader({ort,find:model('find.onnx'),read:model('read.onnx'),letters,threads});
      const blank=new Uint8ClampedArray(320*64*4).fill(255);await r.look(blank,320,64);      // 처음 한 번은 느리므로 미리 돌려 둔다
      reader=r;kind=ort.kind;break;
    }catch(e){last=e}
  }
  if(!reader)throw last??Error('글자 인식을 시작하지 못했습니다.');
  brain=createBrain(openWords(f=>fs.readFileSync(here('engine/'+f),'utf8')),createWrap(new Int8Array(model('wrap.bin').buffer)));
  post({ready:true,kind,threads});
}

const outs=new Map();              // 화면마다 그리는 창으로 가는 길
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1]);
const shared=(a,b)=>area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
/** 네모들이 덮는 넓이의 비율 (같은 자리가 여러 번 바뀌어도 한 번만 센다) */
function covered(rects,[l,t,r,b]){
  const nx=32,ny=Math.max(4,Math.round(32*(b-t)/(r-l))),on=new Uint8Array(nx*ny);let n=0;
  for(const q of rects)for(let y=Math.max(0,Math.floor((q[1]-t)/(b-t)*ny));y<Math.min(ny,Math.ceil((q[3]-t)/(b-t)*ny));y++)for(let x=Math.max(0,Math.floor((q[0]-l)/(r-l)*nx));x<Math.min(nx,Math.ceil((q[2]-l)/(r-l)*nx));x++)if(!on[y*nx+x]){on[y*nx+x]=1;n++}
  return n/on.length;
}
const jobs=[];let busy=false;

function show(id,extra={}){
  const r=brain.paint(id);
  if(r.lines.length||r.gone.length||extra.gone?.length)outs.get(id)?.postMessage({lines:r.lines,gone:[...r.gone,...(extra.gone||[])]});
  return r;
}
async function work(){
  if(busy)return;busy=true;
  while(jobs.length){
    const job=jobs.shift(),{screen:id,rect:[x,y],w,h,dirty,port}=job;
    const px=new Uint8Array(job.pixels.buffer??job.pixels,job.pixels.byteOffset??0,w*h*4),t0=performance.now();
    let cut=false,count=0,lost=false;
    try{
      const stale=brain.forget(id,dirty);if(stale.length)outs.get(id)?.postMessage({lines:[],gone:stale});
      const s=brain.screen(id),old=s.lines.filter(l=>overlap(l.box,[x,y,x+w,y+h]));
      const seen=dirty.map(d=>[d[0]-x,d[1]-y,d[2]-x,d[3]-y]);
      const result=await reader.look(px,w,h,{
        scale:job.scale,stop:()=>lost=job.dead||job.gone.length>0&&covered(job.gone,[x,y,x+w,y+h])>.35,
        // 이미 읽은 줄과 같은 자리이고 바뀌지 않았으면 다시 읽지 않는다
        skip:box=>{
          const b=[box[0]+x,box[1]+y,box[2]+x,box[3]+y];
          if(box[1]<=1&&y>0||box[3]>=h-1&&y+h<job.H){if(seen.some(d=>overlap(d,box)))cut=true;return true}
          return !seen.some(d=>overlap(d,box))&&old.some(l=>shared(l.box,b)>area(l.box)*.6);
        },
        part:async rows=>{
          const fresh=rows.filter(r=>!job.gone.some(g=>overlap(g,[r.box[0]+x,r.box[1]+y,r.box[2]+x,r.box[3]+y])));
          if(!fresh.length||job.dead)return;
          count+=fresh.length;
          brain.add(id,fresh,px,w,h,[x,y]);show(id);
        }});
      if(result===null)lost=true;
    }catch(e){post({note:'읽기 오류: '+String(e?.stack??e).slice(0,400)})}
    port.postMessage({done:job.id,ms:Math.round(performance.now()-t0),count,cut:cut&&!lost,lost});
  }
  busy=false;
}
function attach(id,port){
  port.on('message',({data:m})=>{
    if(m.region){const job={...m.region,screen:id,port,gone:[]};jobs.push(job);ready.then(work)}
    // 읽는 사이에 바뀐 자리: 그 자리의 결과는 버린다
    else if(m.cancel){for(const j of [...jobs,...(current?[current]:[])])if(j.screen===id)j.gone.push(...m.cancel)}
    // 쪽이 넘어갔다: 앞쪽의 글을 옅은 문맥으로 남겨 둔다
    else if(m.turn&&brain){const s=brain.screen(id);brain.turn(id,s.lines.map(l=>l.letters.map(g=>g.c).join('')).join('\n'))}
    else if(m.clear){for(const j of [...jobs,...(current?[current]:[])])if(j.screen===id)j.dead=true;brain?.clear(id)}
  });
  port.start();
}
let current=null;
{const shift=jobs.shift.bind(jobs);jobs.shift=()=>current=shift()}

process.parentPort.on('message',e=>{
  const m=e.data;
  if(m.eye!==undefined)attach(m.eye,e.ports[0]);
  else if(m.glass!==undefined){outs.set(m.glass,e.ports[0]);e.ports[0].start()}
  else if(m.close!==undefined){outs.delete(m.close);brain?.clear(m.close)}
});
ready=open().catch(e=>{post({failed:String(e?.stack??e).slice(0,600)});throw e});
ready.catch(()=>{});
