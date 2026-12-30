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
  try{brain.start()}catch(e){post({note:'데우기 오류: '+String(e?.stack??e).slice(0,200)})}
  post({ready:true,kind,threads});
}

const outs=new Map();              // 화면마다 그리는 창으로 가는 길
/** 글자 아래에 적을 작은 글씨. 이 일꾼은 글꼴을 다룰 수 없어, 그리는 창에 부탁해 받은 글자를 모아 두고 쓴다. */
const pen={faces:new Map(),calls:new Map(),serial:0,async write(notes){
  const want=new Map();for(const n of notes)for(const c of n.text)if(!this.faces.get(n.size).cells.has(c)){if(!want.has(n.size))want.set(n.size,new Set());want.get(n.size).add(c)}
  const port=outs.values().next().value;if(!port)return;
  await Promise.all([...want].map(([size,set])=>new Promise(ok=>{
    const text=[...set].join(''),call=++this.serial;this.calls.set(call,data=>{const {step,tall,cells}=this.faces.get(size),n=Math.ceil(step)*tall;if(data)[...text].forEach((c,i)=>cells.set(c,data.subarray(i*n,i*n+n)));ok()});
    port.postMessage({write:{size,text,call}});setTimeout(()=>{if(this.calls.delete(call))ok()},500);      // 답이 없으면 색만 올린다
  })));
}};
function hearGlass({data:m}){
  if(m.faces)for(const [size,step,tall] of m.faces)if(!pen.faces.has(size))pen.faces.set(size,{step,tall,cells:new Map()});
  if(m.written){const f=pen.calls.get(m.written);pen.calls.delete(m.written);f?.(m.data)}
}
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const area=r=>Math.max(0,r[2]-r[0])*Math.max(0,r[3]-r[1]);
const shared=(a,b)=>area([Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]);
/** 읽으려던 자리(targets) 가운데 그사이 바뀐 넓이의 비율. 옆에서 영상이 돌아도 읽으려던 글이 그대로면 0이다. */
function covered(rects,targets){
  let n=0,all=0;
  for(const [l,t,r,b] of targets){
    const near=rects.filter(q=>overlap(q,[l,t,r,b])),sx=Math.max(8,(r-l)/24),sy=Math.max(8,(b-t)/24);
    for(let y=t+sy/2;y<b;y+=sy)for(let x=l+sx/2;x<r;x+=sx){all+=sx*sy;if(near.some(q=>x>=q[0]&&x<q[2]&&y>=q[1]&&y<q[3]))n+=sx*sy}
  }
  return all?n/all:0;
}
const jobs=[];let busy=false,current=null;

async function work(){
  if(busy)return;busy=true;
  while(jobs.length){
    const job=current=jobs.shift(),{screen:id,rect:[x,y],w,h,dirty,port}=job,tell=m=>outs.get(id)?.postMessage({...m,era:job.era});
    const px=new Uint8Array(job.pixels.buffer??job.pixels,job.pixels.byteOffset??0,w*h*4),t0=performance.now();
    let cut=false,count=0,lost=false,failed=false,hid=[];
    if(!job.dead)try{
      brain.forget(id,dirty,job.drop,job.held);if(job.sheer)brain.strip(id,job.worn,px,w,h,[x,y]);
      const old=brain.screen(id).lines.filter(l=>overlap(l.box,[x,y,x+w,y+h])),kept=old.filter(l=>job.held?.includes(l.id)),seen=dirty.map(d=>[d[0]-x,d[1]-y,d[2]-x,d[3]-y]);
      const result=await reader.look(px,w,h,{
        scale:job.scale,stop:()=>lost=job.dead||(job.careful?job.gone.length>0:!job.film&&!job.force&&job.gone.length>0&&covered(job.gone,dirty)>.5),
        // 이미 읽은 줄과 같은 자리이고 바뀌지 않았으면 다시 읽지 않는다
        skip:box=>{
          const b=[box[0]+x,box[1]+y,box[2]+x,box[3]+y];
          if(job.hide?.some(r=>shared(r,b)>area(b)*.7))return true;      // 우리 단추와 뜻풀이에 적힌 글
          if(kept.some(l=>shared(l.box,b)>Math.min(area(l.box),area(b))*.5))return true;      // 바탕만 움직이고 글자는 그대로인 줄
          if(box[1]<=3&&y>0||box[3]>=h-3&&y+h<job.H){if(seen.some(d=>overlap(d,box)))cut=true;return true}     // 읽는 자리의 끝에 걸려 잘린 줄
          if(seen.some(d=>overlap(d,box)))return false;
          // 바뀌지 않은 줄이거나 그 줄의 한 조각이다
          return old.some(l=>shared(l.box,b)>Math.min(area(l.box),area(b))*.6&&!(job.careful&&brain.faint(l)))||(job.murky||[]).reduce((n,r)=>n+shared(r,b),0)>area(b)*.2;
        },
        part:async rows=>{
          if(job.dead)return;
          // 화살표나 뜻풀이에 가린 줄이 있었으면 알려 준다. 그것이 떠나면 다시 읽는다.
          for(const s of job.shades||[])if(!hid.includes(s)&&rows.some(r=>overlap([r.box[0]+x,r.box[1]+y,r.box[2]+x,r.box[3]+y],s)))hid.push(s);
          // 읽는 사이에 바뀐 자리의 줄은 가린 채로 넘긴다. 화면이 제자리로 돌아오면(잠깐 바뀐 것) eye가 다시 보여 준다.
          const fresh=rows.filter(r=>{
            const b=[r.box[0]+x,r.box[1]+y,r.box[2]+x,r.box[3]+y];const hit=job.film?[]:job.gone.filter(g=>overlap(g,b));r.shaken=hit.length?hit:null;
            return !r.shaken||seen.some(d=>overlap(d,r.box));
          });
          if(!fresh.length)return;
          count+=fresh.length;
          if(job.debug)post({note:'읽은글 '+JSON.stringify(fresh.map(f=>[f.letters.map(g=>g.c).join(''),+(f.letters.reduce((n,g)=>n+g.sure,0)/f.letters.length).toFixed(2),f.box.map((v,i)=>v+(i%2?y:x))]))});     // 시험할 때만
          const gone=brain.add(id,fresh,px,w,h,[x,y],job),r=await brain.paint(id,{sheer:job.sheer,pen:job.notes&&pen.faces.size?pen:null,ratio:job.ratio});
          if(job.dead)return;
          tell({lines:r.lines,gone:[...gone,...r.gone]});
        }});
      if(result===null)lost=true;
    }catch(e){failed=true;post({note:'읽기 오류: '+String(e?.stack??e).slice(0,400)})}
    if(!lost&&!failed&&!job.dead){const gone=brain.finish(id);tell({lines:[],gone,done:[x,y,x+w,y+h]})}
    port.postMessage({done:job.id,ms:Math.round(performance.now()-t0),count,hid,cut:cut&&!lost,lost:lost||failed});
  }
  current=null;busy=false;
}
function attach(id,port){
  const mine=()=>[...jobs,...(current?[current]:[])].filter(j=>j.screen===id);
  port.on('message',({data:m})=>{
    if(m.region){jobs.push({...m.region,screen:id,port,gone:[]});ready.then(work)}
    // 읽는 사이에 바뀐 자리
    else if(m.cancel){for(const j of mine())for(const r of m.cancel)if(!j.gone.some(g=>g[0]<=r[0]&&g[1]<=r[1]&&g[2]>=r[2]&&g[3]>=r[3]))j.gone.push(r)}
    // 쪽이 넘어갔다: 앞쪽의 글을 옅은 문맥으로 남겨 둔다
    else if(m.turn&&brain){const s=brain.screen(id);brain.turn(id,s.lines.map(l=>l.letters.map(g=>g.c).join('')).join('\n'))}
    else if(m.clear){for(const j of mine())j.dead=true;brain?.clear(id)}
  });
  port.start();
}

process.parentPort.on('message',e=>{
  const m=e.data;
  if(m.eye!==undefined)attach(m.eye,e.ports[0]);
  else if(m.glass!==undefined){outs.set(m.glass,e.ports[0]);e.ports[0].on('message',hearGlass);e.ports[0].start()}
  else if(m.close!==undefined){outs.delete(m.close);brain?.clear(m.close)}
});
ready=open().catch(e=>{post({failed:String(e?.stack??e).slice(0,600)});throw e});
ready.catch(()=>{});
