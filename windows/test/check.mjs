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
    await wait(700);const paper=colour(await shot('처음'));                        // 색을 올리기 전의 화면. 윈도우 글자는 가장자리에 옅은 색이 있어 0이 아니다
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
    // 끄면 화면에서 색이 정말 사라지는지, 색칠한 글자가 원래보다 두껍지 않은지: 끈 뒤의 사진과 견준다
    const sheets=await main().glass.webContents.executeJavaScript(`[...document.querySelectorAll('#ink canvas')].filter(c=>!c.hidden).map(c=>({x:parseInt(c.style.left),y:parseInt(c.style.top),url:c.toDataURL()}))`);
    t.toggle(false,true);await wait(2400);const after=colour(await shot('끈뒤')),gone=!main().glass.isVisible();
    say('끄면 화면에서 색이 사라짐',gone&&after<=paper+20,{사진의색:after,켰을때:shared,켜기전:paper,창감춤:gone});
    const some=await page.webContents.executeJavaScript(`(()=>{const n=document.getElementById('t').firstChild,out=[];for(const w of ['수를','구하려고','주를']){const i=n.data.indexOf(w),r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const b=r.getBoundingClientRect();out.push([b.left,b.top,b.right,b.bottom].map(v=>v*devicePixelRatio))}return out})()`);
    const bare=nativeImage.createFromPath(path.join(out,'끈뒤.png')).toBitmap(),ink=(px,[l,t,r,b])=>{const at=(x,y)=>(y*size.width+x)*4,p=at(Math.round(l*k)-1,Math.round(t*k)+2);let n=0;for(let y=Math.round(t*k);y<b*k;y++)for(let x=Math.round(l*k)-2;x<r*k+2;x++){const o=at(x,y);if(Math.abs(px[o]-px[p])+Math.abs(px[o+1]-px[p+1])+Math.abs(px[o+2]-px[p+2])>70)n++}return n};
    // 글자 아래에 적은 뜻은 빼고 잰다
    const spots=first.lines.flatMap(l=>l.spots);for(const b of some){const s=spots.find(s=>s[0]<b[2]&&s[2]>b[0]&&s[1]<b[3]&&s[3]>b[1]);if(s)b[3]=s[3]}
    const thick=some.map(b=>+(ink(bits,b)/ink(bare,b)).toFixed(2));
    say('원래 굵기 그대로',thick.every(v=>v>.75&&v<1.06),{원래의몇배:thick});
    // 우리가 그린 그림을 끈 뒤의 사진에 겹쳐 셈한 것과 켰을 때의 사진이 화소마다 같은지: 배율이 달라도 반 점도 밀리면 안 된다
    let all=0,off3=0;for(const s of sheets){const im=nativeImage.createFromDataURL(s.url),{width:w,height:h}=im.getSize(),d=im.toBitmap();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4,q=((s.y+y)*size.width+s.x+x)*4;if(!d[o+3])continue;all++;for(let c=0;c<3;c++)if(Math.abs(bits[q+c]-d[o+c]-bare[q+c]*(1-d[o+3]/255))>14){off3++;break}}}
    say('점이 꼭 맞음',all>3000&&off3/all<.02,{화소:all,어긋난비율:+(off3/all).toFixed(4),ratio:at.ratio});
    t.set('share',false);t.toggle(true,true);await until(async()=>(await report())?.lines.length>=first.lines.length,12000);await wait(1500);
    {const again=colour(await shot('다시켠뒤'));say('다시 켜도 화면 사진에 색이 잡히지 않음',!isWin||again<=plain+20,{다시켠뒤:again,평소:plain})}
    // 쪽 넘김
    const pages=[['문화유산:文化遺産','조사:調査','지역:地域'],['식물:植物','과정:過程','관찰:觀察'],['상대:相對','대화:對話','경험:經驗']],times=[];
    for(let i=0;i<pages.length;i++){
      const at=Date.now();await page.webContents.executeJavaScript('next()');
      const ok=await until(async()=>{const w=words(await report());return pages[i].every(x=>w.includes(x))},12000);
      times.push(ok?Date.now()-at:null);await wait(900);
    }
    say('쪽을 넘기면 따라옴',times.every(v=>v),{ms:times});
    // 색 바탕 위의 흰 글자 (제목 띠, 단추)
    await page.webContents.executeJavaScript(`document.body.style.background='#2f8f5b';document.getElementById('t').style.color='#fff'`);
    {await wait(400);const r=await until(async()=>{const v=await report();return v?.lines.length>=3&&v},9000);say('색 바탕 위의 흰 글자',!!r&&r.lines.every(l=>l.fill>.05),{칠한양:r?.lines.map(l=>l.fill)})}
    await page.webContents.executeJavaScript(`document.body.style.background='';document.getElementById('t').style.color=''`);await wait(2500);
    // 글자 아래의 뜻: 칠한 글자마다 있고, 끄면 사라진다
    {const r=await report(),say1=r.lines.flatMap(l=>l.notes.map(n=>n.text)),low=r.lines.every(l=>l.notes.every(n=>l.spots.some(s=>n.box[1]>=s[1]+(s[3]-s[1])*.8&&n.box[0]<s[2]+30&&n.box[2]>s[0]-30)));
    await shot('뜻적기');t.set('note',false);await wait(2500);const off=await report();t.set('note',true);await wait(2500);const on=await report();
    say('글자 아래에 뜻을 적음',say1.length>=6&&low&&off.lines.length===r.lines.length&&off.lines.every(l=>!l.notes.length)&&on.lines.flatMap(l=>l.notes).length===say1.length,{뜻:say1,끄면:off.lines.flatMap(l=>l.notes).length,다시켜면:on.lines.flatMap(l=>l.notes).length})}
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
