// 프로그램 안에서 스스로 시험한다: 시험 쪽을 띄우고, 색이 올라오는지 · 되풀이해 읽지 않는지 · 쪽을 넘기면 따라오는지 본다.
//   BICHUM_TEST=이 파일의 주소 BICHUM_OUT=사진 둘 폴더 로 실행한다.
import {BrowserWindow,desktopCapturer,nativeImage} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url)),out=process.env.BICHUM_OUT||here('run');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export default async t=>{
  fs.mkdirSync(out,{recursive:true});
  const result={platform:process.platform,version:process.getSystemVersion(),steps:[]},events=[],t0=Date.now();
  const say=(name,ok,more={})=>{result.steps.push({name,ok,...more});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(more))};
  t.ipcMain.on('say',(e,name,value)=>events.push({name,value,at:Date.now()}));
  const main=()=>[...t.views.values()].find(v=>v.display.id===t.screen.getPrimaryDisplay().id);
  const report=async()=>{const from=events.length;t.send(main().glass,'report');for(let i=0;i<60;i++){await wait(25);const e=events.slice(from).find(e=>e.name==='report');if(e)return e.value}return null};
  const until=async(f,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){const v=await f();if(v)return v;await wait(60)}return null};
  const shot=async name=>{
    const d=t.screen.getPrimaryDisplay(),[s]=(await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:Math.round(d.size.width*d.scaleFactor),height:Math.round(d.size.height*d.scaleFactor)}})).filter((s,i,a)=>a.length===1||s.display_id===String(d.id));
    fs.writeFileSync(path.join(out,name+'.png'),s.thumbnail.toPNG());return s.thumbnail;
  };
  /** 화면 사진에 비춤 색(뚜렷한 색)이 얼마나 있는지 */
  const colour=image=>{const b=image.toBitmap();let n=0;for(let i=0;i<b.length;i+=16){const hi=Math.max(b[i],b[i+1],b[i+2]),lo=Math.min(b[i],b[i+1],b[i+2]);if(hi-lo>110)n++}return n};
  const words=r=>r?r.lines.flatMap(l=>l.words.map(w=>w.replace('~',''))):[];
  let code=1;
  try{
    result.display=t.screen.getPrimaryDisplay();
    const page=new BrowserWindow({fullscreen:true,frame:false,show:true,backgroundColor:'#fff',webPreferences:{sandbox:true}});
    await page.loadFile(here('pages/check.html'));page.moveTop();
    const ready=await until(()=>t.state().ready||t.state().failed,60000);
    say('읽기 준비',!!ready&&!t.state().failed,{ms:Date.now()-t0,failed:t.state().failed});
    const read=()=>events.filter(e=>e.name==='eye-read');
    const want=['원:圓','원주:圓周','구:求','수:數','원주율:圓周率'];
    const found=await until(async()=>{const w=words(await report());return want.every(x=>w.includes(x))&&w},30000);
    const first=await report();
    say('첫 화면의 낱말',!!found,{words:words(first),kind:events.find(e=>e.name==='ready')?.value});
    // 우리 색을 우리가 다시 보고 껐다 켰다 하지 않는지까지 본다
    const flicker=()=>events.filter(e=>e.name==='why'&&e.value.off.length).length;
    await wait(2500);const n=read().length,f0=flicker();await wait(4000);
    say('가만히 있으면 다시 읽거나 깜빡이지 않음',read().length-n<=1&&flicker()-f0<=1,{again:read().length-n,flicker:flicker()-f0,probe:events.filter(e=>e.name==='eye-probe').map(e=>e.value)});
    // 색이 화면 사진에 잡히는지: 윈도우에서는 평소에 잡히지 않아야 한다
    const plain=colour(await shot('평소'));
    t.set('share',true);await wait(3500);const shared=colour(await shot('공유할때'));
    const isWin=process.platform==='win32'&&t.state().hidable;
    say('화면 사진과 색',isWin?shared-plain>150:shared>200,{plain,shared,hidable:t.state().hidable});
    // 색이 글자 바로 위에 놓였는지: 첫 글자 '원'의 네모 안과 그 옆 '의'의 네모 안을 견준다
    const at=await page.webContents.executeJavaScript(`(()=>{const n=document.getElementById('t').firstChild,out=[];for(const i of [0,1]){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const b=r.getBoundingClientRect();out.push([b.left,b.top,b.right,b.bottom].map(v=>v*devicePixelRatio))}return {boxes:out,ratio:devicePixelRatio,width:innerWidth}})()`);
    const photo=nativeImage.createFromPath(path.join(out,'공유할때.png')),size=photo.getSize(),k=size.width/(at.width*at.ratio),bits=photo.toBitmap();
    const dyed=([l,t,r,b])=>{let n=0,all=0;for(let y=Math.round(t*k);y<b*k;y++)for(let x=Math.round(l*k);x<r*k;x++){const o=(y*size.width+x)*4;all++;if(Math.max(bits[o],bits[o+1],bits[o+2])-Math.min(bits[o],bits[o+1],bits[o+2])>110)n++}return +(n/all).toFixed(3)};
    const [on,off2]=at.boxes.map(dyed);say('색이 글자 위에 놓임',on>.1&&off2<on/4,{원:on,의:off2,ratio:at.ratio,photo:size});
    await wait(1500);const m=read().length,f1=flicker();await wait(3500);
    say('공유할 때도 되풀이해 읽거나 깜빡이지 않음',read().length-m<=1&&flicker()-f1<=1,{again:read().length-m,flicker:flicker()-f1});
    t.set('share',false);await wait(1800);
    // 쪽 넘김
    const pages=[['문화유산:文化遺産','조사:調査','지역:地域'],['식물:植物','과정:過程','관찰:觀察'],['상대:相對','대화:對話','경험:經驗']],times=[];
    for(let i=0;i<pages.length;i++){
      const at=Date.now();await page.webContents.executeJavaScript('next()');
      const ok=await until(async()=>{const w=words(await report());return pages[i].every(x=>w.includes(x))},12000);
      times.push(ok?Date.now()-at:null);await wait(900);
    }
    say('쪽을 넘기면 따라옴',times.every(v=>v),{ms:times});
    // 네모로 고른 곳만
    const id=main().id,{width}=t.screen.getPrimaryDisplay().bounds;
    t.setArea(id,[0,0,width,Math.round(t.screen.getPrimaryDisplay().bounds.height*.3)]);
    await wait(2500);const part=await report();t.setArea(null);await wait(2500);const whole=await report();
    say('고른 곳만 칠함',part.lines.length>0&&part.lines.length<whole.lines.length,{part:part.lines.length,whole:whole.lines.length});
    // 끄고 켜기
    t.toggle(false,true);await wait(900);const off=await report();t.toggle(true,true);
    const back=await until(async()=>(await report())?.lines.length>=whole.lines.length,12000);
    say('끄고 다시 켜기',off.lines.length===0&&!!back,{off:off.lines.length});
    page.destroy();
    code=result.steps.every(s=>s.ok)?0:1;
  }catch(e){say('시험 중 오류',false,{error:String(e?.stack??e).slice(0,600)})}
  result.reads=events.filter(e=>e.name==='eye-read').map(e=>e.value);result.notes=events.filter(e=>e.name==='note').map(e=>e.value);result.eye=events.find(e=>e.name==='eye-on')?.value;
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,1));
  t.app.exit(code);
};
