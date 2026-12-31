// 새로 나타난 글자를 놓치지 않는지, 끈 뒤에 글자가 남지 않는지, 뜻풀이가 그대로 있는지 되풀이해 본다.
//   BICHUM_TEST=이 파일 BICHUM_OUT=결과 폴더 (BICHUM_ONLY=이름,이름 BICHUM_GHOST=1: 우리 색이 화면 그림에 잡히지 않는 윈도우처럼)
import {BrowserWindow,desktopCapturer} from 'electron';
import {spawn,execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url)),out=process.env.BICHUM_OUT||here('run'),win=process.platform==='win32';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),only=(process.env.BICHUM_ONLY||'').split(',').filter(Boolean);
// 늘 한자어인 낱말들 (가만히 있는 화면에서 모두 칠해지는 것만)
const WORDS=['문화유산','식물','조사','온도','실험','관찰','지역','원주율','자석','전기','민주주의','환경','우주','태양','역사','경제','도형','계산','사회','과학','미술','체육','음악','학교','세계','국가','정부','선거','시장','생산'];
let seed=+process.env.BICHUM_SEED||7;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff},between=(a,b)=>a+(b-a)*rnd();

/** 마우스를 옮긴다 */
let shell;
function mouse(x,y){
  if(!win){execFileSync('xdotool',['mousemove',String(Math.round(x)),String(Math.round(y))]);return}
  if(!shell){shell=spawn('powershell',['-NoLogo','-NoProfile','-Command','-'],{stdio:['pipe','ignore','ignore']});shell.stdin.write('Add-Type -TypeDefinition \'using System.Runtime.InteropServices;public class M{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}\';[M]::SetProcessDPIAware()|Out-Null\n')}
  shell.stdin.write(`[M]::SetCursorPos(${Math.round(x)},${Math.round(y)})|Out-Null\n`);
}
export default async t=>{
  fs.mkdirSync(out,{recursive:true});
  const steps=[],events=[];const say=(name,ok,more={})=>{steps.push({name,ok,...more});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(more))};
  t.ipcMain.on('say',(e,name,value)=>events.push({name,value,at:Date.now()}));
  const view=()=>[...t.views.values()].find(v=>v.display.id===t.screen.getPrimaryDisplay().id);
  if(process.env.BICHUM_GHOST&&!win){                             // 우리 색을 화면에서 숨긴다
    const hide=()=>{for(const v of t.views.values())if(!v.ghost){v.ghost=true;const id=v.glass.getNativeWindowHandle().readUInt32LE(0);const f=()=>{try{execFileSync('xprop',['-id',String(id),'-f','_NET_WM_WINDOW_OPACITY','32c','-set','_NET_WM_WINDOW_OPACITY','0'])}catch{}};f();v.glass.on('show',f);setTimeout(f,300)}};
    hide();setInterval(hide,200);
  }
  const page=new BrowserWindow({fullscreen:true,frame:false,show:true,backgroundColor:'#fffdf6',webPreferences:{sandbox:true,backgroundThrottling:false}});
  await page.loadFile(here('pages/fresh.html'));page.moveTop();
  const js=code=>page.webContents.executeJavaScript(code),d=t.screen.getPrimaryDisplay(),ratio=d.scaleFactor,W=d.size.width,H=d.size.height;
  const put=(id,text,o)=>js(`put(${JSON.stringify(id)},${JSON.stringify(text)},${JSON.stringify(o)})`);
  /** 놓친 순간의 화면을 남긴다 */
  const shoot=async name=>{const [s]=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:Math.round(W*ratio),height:Math.round(H*ratio)}});if(s)fs.writeFileSync(path.join(out,name+'.png'),s.thumbnail.toPNG())};
  const report=async()=>{const from=events.length;t.send(view().glass,'report');for(let i=0;i<80;i++){await wait(12);const e=events.slice(from).find(e=>e.name==='report');if(e)return e.value}return null};
  const hiddenOf=()=>view().glass.webContents.executeJavaScript(`[...document.querySelectorAll('#ink canvas')].filter(c=>c.hidden).map(c=>c.style.left+','+c.style.top)`);
  /** 그 자리에 그 낱말이 칠해져 있는지 (box: 화면 배율 전의 자리) */
  const lit=async(word,box)=>{
    const r=await report(),off=new Set(await hiddenOf());if(!r)return false;
    const [l,t0,r0,b]=box.map(v=>v*ratio);
    return r.lines.some(v=>!v.hidden&&!off.has(v.box[0]+'px,'+v.box[1]+'px')&&v.box[0]<r0&&v.box[2]>l&&v.box[1]<b&&v.box[3]>t0&&v.words.some(w=>w.split(':')[0]===word||w.split(':')[0].includes(word)||word.includes(w.split(':')[0])));
  };
  const catchIt=async(word,box,ms)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await lit(word,box))return Date.now()-t0;await wait(40)}return null};
  const quietScreen=async()=>{await js('wipeAll();play(null)');mouse(W*ratio-6,H*ratio-6);await wait(700)};
  const place=size=>({x:Math.round(between(80,W-420)),y:Math.round(between(60,H-160)),size});
  const sizes=[20,26,34,48,64];
  const tally=(name,list,more={})=>{const got=list.filter(v=>v.ms!=null),s=got.map(v=>v.ms).sort((a,b)=>a-b);say(name,got.length===list.length,{caught:got.length+'/'+list.length,ms:s.length?[s[0],s[s.length>>1],s.at(-1)]:[],missed:list.filter(v=>v.ms==null).map(v=>v.word+(v.note?'('+v.note+')':'')),...more})};
  /** 화면에 있는 글과 올려 둔 색을 견주어 남은 색과 빠진 글을 찾는다 */
  const look=async()=>{
    const real=await js('spots()'),r=await report(),off=new Set(await hiddenOf()),lit=r.lines.filter(v=>!off.has(v.box[0]+'px,'+v.box[1]+'px')),bad=[];
    for(const v of lit)v.words.forEach((w,j)=>{const b=(v.spots?.[j]||v.box).map(n=>n/ratio),mid=[(b[0]+b[2])/2,(b[1]+b[3])/2];if(!real.some(q=>q.text.includes(w.split(':')[0])&&mid[0]>q.box[0]-6&&mid[0]<q.box[2]+6&&mid[1]>q.box[1]-6&&mid[1]<q.box[3]+6))bad.push('남은 색 '+w)});
    for(const q of real){const b=q.box.map(n=>n*ratio);if(!lit.some(v=>v.box[0]<b[2]&&v.box[2]>b[0]&&v.box[1]<b[3]&&v.box[3]>b[1]&&v.words.length))bad.push('빠진 글 '+q.text)}
    return {bad,n:real.length};
  };
  const ghosts=[];let blanks=0;
  const run=async(name,f)=>{
    if(only.length&&!only.includes(name))return;try{await f(name)}catch(e){say(name,false,{error:String(e?.stack??e).slice(0,400)})}
    // 시험이 끝날 때마다 화면을 비워, 글이 없는데도 자리를 지키는 색이 없는지 본다
    try{await quietScreen();await wait(1800);blanks++;const {bad}=await look();if(bad.length)ghosts.push(name+': '+bad.join(', '))}catch(e){ghosts.push(name+': '+e)}
  };
  const N=+process.env.BICHUM_N||15;
  let code=1;
  try{
    const end=Date.now()+60000;while(Date.now()<end&&!t.state().ready)await wait(100);
    say('읽기 준비',t.state().ready);
    mouse(W*ratio-6,H*ratio-6);await wait(2500);
    console.log('방식 '+JSON.stringify({ghost:!!process.env.BICHUM_GHOST,probe:events.filter(e=>e.name==='eye-probe').map(e=>e.value)}));
    let good=WORDS;
    await run('가만히 나타남',async name=>{
      const list=[];for(let i=0;i<WORDS.length;i++){await quietScreen();const word=WORDS[i],o=place(sizes[i%5]),box=await put('a',word,o);list.push({word,note:o.size,ms:await catchIt(word,box,5000)})}
      tally(name,list);good=list.filter(v=>v.ms!=null).map(v=>v.word);
    });
    const pickWord=i=>good[i%good.length];
    await run('마우스 밑에 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const word=pickWord(i),o=place(sizes[i%3]),mid=[o.x+o.size*word.length/2,o.y+o.size*.7];
        mouse(mid[0]*ratio-90,mid[1]*ratio+60);await wait(120);mouse(mid[0]*ratio,mid[1]*ratio);await wait([60,250,900][i%3]);
        // 화살표가 글자를 가려 못 읽는 수가 있다. 그래도 화살표가 비키면 곧바로 칠해야 한다
        const box=await put('a',word,o),under=await catchIt(word,box,4000);let after=null;
        if(under==null){mouse(mid[0]*ratio-120,mid[1]*ratio+90);after=await catchIt(word,box,1500)}
        list.push({word,note:o.size,ms:under??after,after})}
      const late=list.filter(v=>v.after!=null);tally(name,list,{'비킨 뒤에 칠한 것':late.map(v=>v.word+' '+v.after),'가린 채로도 칠한 것':list.length-late.length-list.filter(v=>v.ms==null).length});
      if(late.length>list.length*.2)say(name+': 가린 채로도 대개 읽음',false,{late:late.length});
    });
    await run('읽는 사이 잠깐 바뀜',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const word=pickWord(i+3),o=place(sizes[i%5]),box=await put('a',word,o);
        const from=events.length;for(let k=0;k<200&&!events.slice(from).some(e=>e.name==='read');k++)await wait(5);
        await js(`flash('a',${Math.round(between(60,130))})`);list.push({word,ms:await catchIt(word,box,4000)})}
      tally(name,list);
    });
    await run('영상 옆에 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();await js(`play([20,60,${Math.round(W*.52)},${Math.round(H*.8)}])`);await wait(1500);
        const word=pickWord(i+7),o={...place(sizes[i%5]),x:Math.round(between(W*.6,W-420))};o.y=Math.round(between(90,H*.7));
        const box=await put('a',word,o);list.push({word,ms:await catchIt(word,box,5000)})}
      tally(name,list);
    });
    await run('영상 위의 자막',async name=>{
      // 바탕이 계속 움직이는 자리의 글. 새 자막을 잡고, 바뀌면 옛 색을 바로 걷고, 사라지면 남기지 않는다.
      const list=[],stay=[],looks=['color:#fff;text-shadow:0 0 5px #000,0 0 3px #000,0 0 2px #000','color:#fff;background:#000c;padding:2px 14px','color:#ffeb3b;-webkit-text-stroke:3px #000;paint-order:stroke fill'];
      for(let i=0;i<N;i++){await quietScreen();const w=Math.round(W*.6),h=Math.round(H*.74);await js(`play([40,60,${w},${h}])`);await wait(1500);
        const size=[40,48,56][i%3],o={x:Math.round(60+w*.2+between(0,120)),y:Math.round(60+h-size*2.4),size,weight:700,css:looks[i%3]},a=pickWord(i*2),b=pickWord(i*2+9);
        const one=await put('a',a,o);list.push({word:a,note:'처음 '+size,ms:await catchIt(a,one,3500)});await wait(1500);
        // 그대로 있는 동안 색이 깜빡이지 않는지
        let on=0,off=0;for(let k=0;k<20;k++){(await lit(a,one))?on++:off++;await wait(60)}stay.push(off);
        await js(`made.get('a').textContent=${JSON.stringify(b)}`);const t0=Date.now();let gone=null;while(Date.now()-t0<2500){if(!await lit(a,one)){gone=Date.now()-t0;break}await wait(20)}
        if(gone==null||gone>400){console.log('놓친 순간',b,gone,JSON.stringify(await js('spots()')));await shoot('자막-'+i)}
        list.push({word:b,note:'바뀜',ms:gone==null||gone>400?null:await catchIt(b,one,3500)});
        await js(`drop('a')`);await wait(900);if(await lit(b,one))list.push({word:b,note:'사라진 뒤에 남음',ms:null})}
      tally(name,list,{깜빡임:stay});if(stay.some(v=>v>3))say(name+': 그대로 있는 자막은 깜빡이지 않음',false,{stay});
    });
    await run('화면을 밀어 올리다 멈춤',async name=>{
      const list=[];for(let i=0;i<Math.ceil(N/2);i++){await quietScreen();const words=[];for(let k=0;k<9;k++){const v=pickWord(i*3+k*2);words.push(v);await put('p'+k,v+' 이야기',{x:120+(k%3)*Math.min(560,Math.round(W*.29)),y:H+60+k*90,size:[28,36,44][k%3]})}
        await js(`(()=>{const all=[...made.values()],top=all.map(n=>parseFloat(n.style.top)),t0=performance.now();const f=()=>{const d=Math.min(1,(performance.now()-t0)/2200)*${H-60};all.forEach((n,i)=>n.style.top=top[i]-d+'px');if(d<${H-60})requestAnimationFrame(f)};f()})()`);await wait(2300);
        const real=await js('spots()');for(let k=0;k<9;k++){const q=real.find(q=>q.id==='p'+k);if(q.box[1]>4&&q.box[3]<H-4)list.push({word:words[k],ms:await catchIt(words[k],q.box,1500)})}}
      tally(name,list);
    });
    await run('뜻이 다른 글을 덮지 않음',async name=>{
      // 줄 사이가 넉넉하면 뜻이 붙고, 좁으면 아래 글을 덮느니 비워 둔다
      const over=[],few=[];let notes=0,cells=0;
      for(const [size,line,want] of [[18,1.9,.9],[22,1.75,.9],[28,1.7,.95],[36,1.6,.95],[48,1.5,.9],[20,1.25,0],[30,1.15,0]]){
        await quietScreen();for(let k=0;k<6;k++)await put('p'+k,Array.from({length:5},(_,j)=>WORDS[(k*5+j*3+size)%WORDS.length]).join('  '),{x:80,y:60+Math.round(k*size*line),size});
        await wait(2600);const r=await report(),real=await js('spots()');r.lines=r.lines.filter(l=>!l.hidden);const n=r.lines.flatMap(l=>l.notes),c=r.lines.flatMap(l=>l.words).join('').replace(/[가-힣:~]/g,'').length;notes+=n.length;cells+=c;
        for(const v of n)for(const q of real){const mid=(q.box[1]+q.box[3])/2*ratio,half=size*.3*ratio;if(v.box[0]<q.box[2]*ratio&&v.box[2]>q.box[0]*ratio&&v.box[3]>mid-half+1&&v.box[1]<mid+half-1)over.push(size+' '+v.text)}
        if(over.some(v=>v.startsWith(size+' '))){console.log('덮은 뜻',size,JSON.stringify(r.lines.map(l=>[l.box,l.words.length,l.notes.map(v=>[v.text,...v.box])])),JSON.stringify(real.map(q=>q.box)));await shoot('뜻-'+size)}
        // 줄 사이가 좁아도 낱말 서른 개를 거의 다 찾아야 한다
        const found=r.lines.reduce((n,l)=>n+l.words.length,0);if(found<27){few.push(size+'/'+line+' 낱말 '+found+'/30');await shoot('좁은 줄-'+size)}
        if(n.length<c*want)few.push(size+'/'+line+' '+n.length+'/'+c);
      }
      say(name,!over.length&&!few.length&&notes>60,{notes,cells,over:over.slice(0,6),few});
    });
    await run('작은 영상 옆에 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();await js(`play([60,200,420,300])`);await wait(1500);
        const word=pickWord(i+7),o={...place(sizes[i%5]),x:Math.round(between(560,W-420)),y:Math.round(between(200,440))};
        const box=await put('a',word,o);list.push({word,ms:await catchIt(word,box,5000)})}
      tally(name,list);
    });
    await run('움직이며 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const word=pickWord(i+11),o=place(sizes[i%5]),how=['fade','slide','type','pop'][i%4],box=await put('a',word,{...o,how});
        list.push({word,note:how,ms:await catchIt(word,box,5000)})}
      tally(name,list);
    });
    await run('서서히 나타남',async name=>{
      // 덜 나타난 때 읽고 끝나면 안 된다. 여러 바탕에서 서서히 나타나는 글
      const list=[],styles=[{},{back:'#ff9632',color:'#fff'},{back:'#2c6fd1',color:'#fff'},{color:'#888'},{back:'#1f2b3a',color:'#fff'},{back:'#fff176'}];
      for(let i=0;i<N*4;i++){
        if(i%6===0)await quietScreen();const word=pickWord(i*5+3),k=i%6,o={x:90+(k%3)*((W-160)/3|0),y:120+(k>2?1:0)*(H*.45|0),size:sizes[(i+(i/6|0))%5],weight:i%2?700:400,how:['fade','fade','slide','pop'][i%4],...styles[(i+(i/6|0))%6]};
        const box=await put('a'+k,word,o);await wait(between(0,260));list.push({word,box,note:o.how+' '+o.size,ms:null});
        if(k===5||i===N*4-1){await wait(3200);for(const v of list.slice(-(k+1))){v.ms=await catchIt(v.word,v.box,300);if(v.ms===null)console.log('놓친 순간',v.word,v.note,v.box.map(Math.round).join())}}
      }
      tally(name,list);
    });
    await run('잇달아 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const all=[];
        for(let k=0;k<3;k++){const word=pickWord(i*3+k),o={size:sizes[(i+k)%5],x:Math.round(between(80,W-420)),y:Math.round(100+k*H*.28+between(0,60))};all.push([word,await put('a'+k,word,o)]);await wait(between(120,500))}
        for(const [word,box] of all)list.push({word,ms:await catchIt(word,box,5000)})}
      tally(name,list);
    });
    await run('빈칸에 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const word=pickWord(i+5),size=[26,34,44][i%3],y=Math.round(between(80,H-160)),x=Math.round(between(60,400));
        await put('l','알맞은 말은 (',{x,y,size});await put('r',') 입니다.',{x:x+size*11.5,y,size});await wait([400,900,2200][i%3]);
        const box=await put('a',word,{x:Math.round(x+size*7.2),y,size});list.push({word,ms:await catchIt(word,box,5000)})}
      tally(name,list);
    });
    await run('색칠한 줄 옆에 이어 나타남',async name=>{
      const list=[];for(let i=0;i<N;i++){await quietScreen();const a=pickWord(i+2),b=pickWord(i+9),size=sizes[1+i%3],x=Math.round(between(60,300)),y=Math.round(between(80,H-300));
        const one=await put('a',a,{x,y,size});await catchIt(a,one,4000);await wait([0,300,1200][i%3]);
        const o=i%2?{x:Math.round(one[2]+size*.6),y,size}:{x,y:Math.round(y+size*1.6),size},two=await put('b',b,o);
        list.push({word:b,note:i%2?'옆':'아래',ms:await catchIt(b,two,5000)});await wait(500);list.push({word:a,note:'먼저 있던 말',ms:await catchIt(a,one,1500)})}
      tally(name,list);
    });
    await run('긴 글을 읽는 사이 한 줄이 잠깐 바뀜',async name=>{
      const list=[];for(let i=0;i<Math.ceil(N/2);i++){await quietScreen();const size=[30,33,36][i%3],rows=[];
        const most=Math.min(13,Math.floor((H-60)/78));for(let k=0;k<most;k++)rows.push(['p'+k,Array.from({length:6},(_,j)=>WORDS[(i*5+k*7+j*(1+i%4))%WORDS.length]).join(' '),{x:60+i*9,y:36+k*78,size}]);
        await js(rows.map(v=>`put(${JSON.stringify(v[0])},${JSON.stringify(v[1])},${JSON.stringify(v[2])})`).join(';'));
        const hit=Math.floor(between(0,most));await wait(between(180,1000));await js(`flash('p${hit}',${Math.round(between(60,160))})`);await wait(4200);
        const r=await report(),bad=rows.filter(v=>!r.lines.some(l=>!l.hidden&&l.box[1]<(v[2].y+size)*ratio&&l.box[3]>v[2].y*ratio&&l.words.length>3));list.push({word:'p'+hit,note:bad.map(v=>v[0]).join(),ms:bad.length?null:1})}
      tally(name,list);
    });
    await run('그림이 끊겨도 스스로 돌아옴',async name=>{
      // 윈도우가 새 그림을 주지 않는 것을 흉내 낸다: 지금 받는 그림을 모두 버린다
      const eye=view().eye.webContents,cut=()=>eye.executeJavaScript(`__cut()`),list=[];
      for(let i=0;i<4;i++){
        await quietScreen();const old=pickWord(i),word=pickWord(i+4),o=place(sizes[i%5]);const box=await put('a',old,o);await catchIt(old,box,3000);await wait(400);
        await cut();const from=events.length;await js(`wipeAll()`);const two=await put('b',word,{x:o.x,y:Math.max(60,(o.y+300)%(H-200)),size:40}),still=i===3;
        if(!still)for(let k=0;k<30;k++){mouse((300+k*9)*ratio,500*ratio);await wait(50)}
        const ms=await catchIt(word,two,still?35000:4000);await wait(700);const {bad}=await look();
        list.push({word,note:(still?'가만히':'화살표')+(bad.length?' '+bad.join():''),ms:bad.length?null:ms});
      }
      tally(name,list);
    });
    await run('짧게 켰다 꺼도 다음에 화면을 계속 받음',async name=>{
      // 켠 직후에 끄면 그 순간 오가던 그림이 닫히지 않은 채 쌓여, 다음에 켰을 때 새 그림이 오지 않던 일이 있었다. 켠 뒤 화면을 바꾸어 곧 알아채는지 본다.
      const late=[],rounds=win?30:8,fill=async()=>{for(let k=0;k<14;k++)await put('p'+k,Array.from({length:7},(_,j)=>WORDS[(k*7+j)%WORDS.length]).join(' '),{x:60,y:40+k*70,size:34})};
      await quietScreen();await fill();
      for(let i=0;i<rounds;i++){
        t.toggle(false,true);await wait(700);t.toggle(true,true);await wait([260,300,340,380,430,520][i%6]);t.toggle(false,true);await wait(700);t.toggle(true,true);await wait(2000);
        const from=events.length,t0=Date.now();await js('wipeAll()');let seen=null;while(Date.now()-t0<1200){if(events.slice(from).some(e=>e.name==='why')){seen=Date.now()-t0;break}await wait(25)}
        if(seen==null){late.push(i);t.toggle(false,true);await wait(1500);t.toggle(true,true)}
        await quietScreen();await fill();await wait(300);
      }
      say(name,!late.length,{rounds,late});
    });
    await run('칠하자마자 사라짐',async name=>{
      // 막 걷은 색이 화면 그림에 남아 있을 때 읽으면, 우리 색을 글로 읽고 그 위에 다시 칠해 영영 남는다
      const left=[],rounds=N*3;
      for(let i=0;i<rounds;i++){
        await quietScreen();const word=pickWord(i),o=place(sizes[i%5]),on=i%2;if(on)mouse((o.x+o.size*word.length/2)*ratio,(o.y+o.size*.7)*ratio);
        const box=await put('a',word,o);await catchIt(word,box,2500);await wait(between(0,380));
        if(i%3===2)await js(`made.get('a').textContent=${JSON.stringify(pickWord(i+5))}`);else await js(`drop('a')`);
        await wait(between(0,250));if(on)mouse(W*ratio-6,H*ratio-6);await wait(1700);
        const {bad}=await look();left.push(...bad.filter(v=>v.startsWith('남은')).map(v=>i+' '+v));
      }
      say(name,!left.length,{rounds,left});
    });
    await run('뜻풀이를 여닫는 사이에 둘레가 바뀜',async name=>{
      // 색이 화면 그림에 잡히는 컴퓨터에서는 뜻풀이 카드의 글도 화면의 글로 보인다. 그 글에 색을 올리면 카드가 닫힌 뒤에도 남는다.
      const left=[],miss=[];let opened=0;const rounds=Math.max(12,N);
      for(let i=0;i<rounds;i++){
        await quietScreen();const word=['문화유산','민주주의','실험','태양'][i%4],size=[24,34,44][i%3],x=Math.round(between(360,W-900)),y=Math.round(between(60,H*.45));
        const box=await put('w',word,{x,y,size});await put('n',pickWord(i+2),{x:Math.max(40,x-300),y:Math.round(y+size*2.4),size:30});await put('u',pickWord(i+8),{x,y:Math.round(y+size*2+40),size:26});await put('d',pickWord(i+5),{x:x+430,y:Math.round(y+size*2.1),size:32});
        await wait(1900);mouse((box[0]+box[2])/2*ratio,(box[1]+box[3])/2*ratio);await wait(1100);if((await report()).tip)opened++;
        const change=[`made.get('n').textContent=${JSON.stringify(pickWord(i+11))}`,`drop('u')`,`put('v',${JSON.stringify(pickWord(i+3))},${JSON.stringify({x:x+430,y:Math.round(y+size*2.1+80),size:34})})`,`drop('w')`,`made.get('w').textContent=${JSON.stringify(pickWord(i+6))}`,`drop('d')`];
        await js(change[i%6]);await wait(between(0,900));if(rnd()<.5){await js(change[(i+1+Math.floor(rnd()*4))%6]+';0').catch(()=>{});await wait(between(0,500))}
        mouse(W*ratio-6,H*ratio-6);await wait(3000);let {bad}=await look();if(bad.length){await wait(1500);bad=(await look()).bad}
        const lost=bad.filter(v=>v.startsWith('빠진'));left.push(...bad.filter(v=>v.startsWith('남은')).map(v=>i+' '+v));
        if(lost.length){t.again();await wait(2600);const then=(await look()).bad;miss.push(...lost.filter(v=>!then.includes(v)).map(v=>i+' '+v))}
      }
      say(name,!left.length&&!miss.length&&opened>=rounds*.7,{rounds,opened,left,miss});
    });
    await run('마구 섞기',async name=>{
      await quietScreen();const slots=[];for(let y=60;y+150<H;y+=160)for(let x=50;x+430<W;x+=455)slots.push({x,y});
      const have=new Map(),styles=[{},{},{},{back:'#ff9632',color:'#fff'},{back:'#2c6fd1',color:'#fff'},{back:'#1f2b3a',color:'#fff'},{back:'#fff176'}];let serialId=0,film=-1,wrong=0,missing=0,checked=0;const notes=[],limit=[];
      const spotOf=k=>slots[k],rounds=+process.env.BICHUM_FUZZ||40;
      for(let i=0;i<rounds;i++){
        const n=1+Math.floor(rnd()*6),done=[];
        for(let q=0;q<n;q++){
          const k=Math.floor(rnd()*slots.length),op=rnd();
          if(k===film&&op<.85)continue;
          if(op<.45){if(have.has(k)){await js(`drop('${have.get(k).id}')`);have.delete(k)}const id='f'+serialId++,word=pickWord(Math.floor(rnd()*99)),o={...spotOf(k),size:Math.round(between(20,48)),weight:rnd()<.5?700:400,how:rnd()<.7?'now':['fade','slide','pop'][q%3],...styles[Math.floor(rnd()*styles.length)]};o.x+=Math.round(between(0,120));o.y+=Math.round(between(10,50));await put(id,word,o);have.set(k,{id,word});done.push('새 글')}
          else if(op<.6&&have.has(k)){await js(`drop('${have.get(k).id}')`);have.delete(k);done.push('지움')}
          else if(op<.72&&have.has(k)){const v=have.get(k);v.word=pickWord(Math.floor(rnd()*99));await js(`made.get('${v.id}').textContent=${JSON.stringify(v.word)}`);done.push('바꿈')}
          else if(op<.8&&have.has(k)){await js(`flash('${have.get(k).id}',${Math.round(between(60,300))})`);done.push('번쩍')}
          else if(op<.88){const v=spotOf(k);mouse((v.x+between(0,200))*ratio,(v.y+between(0,80))*ratio);done.push('마우스')}
          else if(op<.94){if(film>=0){await js('play(null)');film=-1}else if(!have.has(k)){film=k;const v=spotOf(k);await js(`play([${v.x},${v.y},400,140])`)}done.push('영상')}
          else{t.toggle(false,true);await wait(between(30,500));t.toggle(true,true);done.push('껐다 켬')}
          await wait(between(10,420));
        }
        mouse(W*ratio-6,H*ratio-6);await wait(3300);
        // 남은 색과 빠진 글을 찾는다. 처음부터 다시 읽혀도 그대로면 움직임 탓이 아니라 읽기의 한계다.
        const first=await look();checked+=first.n;
        if(first.bad.length){await wait(1500);first.bad=(await look()).bad}
        if(first.bad.length){
          const log=events.slice(-400).filter(e=>['why','read','eye-read','veiled'].includes(e.name)).map(e=>[e.at%1e6,e.name,e.value]);
          t.again();await wait(2600);const then=(await look()).bad;
          for(const v of first.bad)if(then.includes(v))limit.push(v);else{if(v.startsWith('남은'))wrong++;else missing++;notes.push(i+' '+v+' ('+done.join()+')')}
          if(first.bad.some(v=>!then.includes(v)))fs.writeFileSync(path.join(out,'빠짐-'+i+'.json'),JSON.stringify({first,then,real:await js('spots()'),done,log}));
        }
      }
      say(name,!wrong&&!missing,{rounds,checked,wrong,missing,notes:notes.slice(0,8),'읽기의 한계':[...new Set(limit)]});await js('play(null)');
    });
    await run('여러 바탕에서 깜빡이지 않음',async name=>{
      // 색을 올린 뒤에 스스로 놀라 색을 걷었다 다시 올리는 일이 없는지
      const styles=[{},{back:'#ff9632',color:'#fff'},{back:'#2c6fd1',color:'#fff'},{back:'#1f2b3a',color:'#fff'},{back:'#fff176'},{back:'#d32f2f',color:'#fff'},{back:'#2f8f5b',color:'#fff'},{color:'#c00000'},{color:'#888'},{back:'#e3f2fd',color:'#0d47a1'},{back:'#000',color:'#ffeb3b'},{back:'#7a5cc8',color:'#fff'}];
      await quietScreen();const from=events.length,words=['원주율','식물','조사','온도','실험','관찰','지역','문화유산','자석','전기','금속','세계'];
      const across=Math.max(1,Math.floor((W-60)/450)),many=Math.min(36,across*Math.floor((H-60)/112));
      for(let k=0;k<many;k++)await put('s'+k,words[k%12],{x:70+(k%across)*450,y:40+Math.floor(k/across)*112,size:[22,30,40][Math.floor(k/12)],weight:k%2?700:400,...styles[(k+Math.floor(k/12)*5)%12]});
      await wait(6000);const mine=events.slice(from),veils=mine.filter(e=>e.name==='why'&&e.value.off.length&&!e.value.job).length,odd=mine.filter(e=>e.name==='셈 어긋남'),r=await report();
      say(name,veils<=1&&r.lines.length>=many*.85,{many,lines:r.lines.length,veils,odd:odd.length,odds:odd.slice(0,4).map(e=>e.value.cell),reads:mine.filter(e=>e.name==='eye-read').length,fill:Math.min(...r.lines.map(l=>l.fill??1))});
    });
    await run('끄면 하나도 남지 않음',async name=>{
      await quietScreen();const rows=[];
      for(let k=0;k<14;k++)rows.push(await put('p'+k,Array.from({length:7},(_,j)=>WORDS[(k*7+j)%WORDS.length]).join(' '),{x:60,y:40+k*70,size:34}));
      const left=[];
      for(let i=0;i<+(process.env.BICHUM_OFF||40);i++){
        t.toggle(false,true);await wait(250);await js(`made.get('p0').textContent=${JSON.stringify(WORDS[i%WORDS.length]+' '+i)}`);
        t.toggle(true,true);await wait(i%4===3?between(1500,3500):between(300,1900));t.toggle(false,true);await wait(900);
        const n=(await report())?.lines.length??-1;if(n)left.push(n);
      }
      say(name,!left.length,{again:+(process.env.BICHUM_OFF||40),left});t.toggle(true,true);await wait(2500);
    });
    await run('마우스가 지나가도 깜빡이지 않음',async name=>{
      await quietScreen();for(let k=0;k<12;k++)await put('p'+k,Array.from({length:9},(_,j)=>WORDS[(k*7+j)%WORDS.length]).join(' '),{x:60,y:40+k*80,size:34});
      await wait(3000);const before=(await report()).lines.length,from=events.length;let low=before,hid=0,n=0;
      for(let i=0;i<140;i++){const a=i/9;mouse((W*.42+Math.cos(a)*W*.36)*ratio,(H*.45+Math.sin(a*1.37)*H*.38)*ratio);await wait(45);if(i%4===0){const r=await report(),h=(await hiddenOf()).length;n++;hid+=h?1:0;low=Math.min(low,r.lines.length-h)}}
      const veils=events.slice(from).filter(e=>e.name==='why'&&e.value.off.length).length,reads=events.slice(from).filter(e=>e.name==='eye-read').length;
      mouse(W*ratio-6,H*ratio-6);await wait(2500);const after=(await report()).lines.length;
      say(name,after===before&&hid/n<.1,{lines:before,after,lowest:low,'가려진 때':hid+'/'+n,veils,reads});
    });
    await run('올려 둔 동안 뜻풀이 유지',async name=>{
      await quietScreen();const a=await put('a','우리 지역의 문화유산을 조사합니다.',{x:200,y:300,size:44}),b=await put('b','식물의 한살이를 관찰합니다.',{x:200,y:520,size:44});
      await wait(2500);const at=[(a[0]+44*8.6)*ratio,(a[1]+30)*ratio];mouse(at[0]-60,at[1]+100);await wait(200);mouse(...at);
      const tip=async()=>(await report())?.tip||null,first=await (async()=>{for(let i=0;i<60;i++){const v=await tip();if(v)return v;await wait(50)}return null})();
      let seen=0,gone=0,other=0;const t0=Date.now();let k=0;
      while(Date.now()-t0<14000){
        const s=Date.now()-t0;
        if(k===0&&s>2000){k=1;await js(`flash('a',250)`)}                                   // 그 줄의 바탕이 잠깐 바뀜
        if(k===1&&s>4500){k=2;await js(`put('c','새 글자가 나타남',{x:1100,y:300,size:44})`)}  // 같은 높이에 새 글
        if(k===2&&s>7000){k=3;await js(`put('e','자석과 전기',{x:200,y:760,size:44})`)}         // 다른 곳에 새 글
        const v=await tip();if(!v)gone++;else if(v===first)seen++;else other++;await wait(60);
      }
      say(name,!!first&&!gone&&!other,{first,seen,gone,other});
      mouse(at[0],at[1]+400);await wait(700);const after=await tip();
      say('마우스를 떼면 뜻풀이가 사라짐',!!first&&!after,{after});
      await js(`play([${Math.round(W*.62)},200,${Math.round(W*.3)},500])`);mouse(...at);await wait(1600);let on=0,offs=0;for(let i=0;i<60;i++){(await tip())?on++:offs++;await wait(70)}await js('play(null)');
      say('옆에서 영상이 돌아도 뜻풀이 유지',on>0&&!offs,{on,offs});
      await wait(400);const again=await tip();await js('wipeAll()');await wait(2500);
      say('글이 사라지면 뜻풀이도 사라짐',!!again&&!await tip(),{again});
    });
    await run('작은 글자를 가리켜도 색과 뜻풀이가 남음',async name=>{
      // 목록의 한 줄에 마우스를 올리면 그 줄의 바탕이 밝아지는 화면. 화살표가 글자를 가린 채로 다시 읽게 된다.
      const list=[];for(let i=0;i<N;i++){await quietScreen();const size=[15,17,20][i%3],row=[pickWord(i),pickWord(i+4),pickWord(i+9),pickWord(i+13)].join(' ')+' 차례',y=Math.round(between(200,H-300));
        const box=await put('a',row,{x:300,y,size});await wait(1500);
        const k=1+i%3,head=row.split(' ').slice(0,k).join(' ').length+1,word=row.split(' ')[k],W1=(box[2]-box[0])/row.length,px=(300+(head+word.length*.55)*W1),py=y+size*.7;
        mouse(px*ratio,py*ratio);await wait(180);await js(`made.get('a').style.background='#dfeaff'`);
        let tip=0;const t0=Date.now();while(Date.now()-t0<2600){if((await report())?.tip)tip++;await wait(60)}
        const r=await report(),l=r.lines.find(l=>l.box[1]<(y+size)*ratio&&l.box[3]>y*ratio),spot=l?.spots?.some(b=>b[0]-4<=px*ratio&&b[2]+4>=px*ratio);
        list.push({word,note:size+(spot?'':' 색 없음')+(tip?'':' 뜻풀이 없음'),ms:spot&&tip?tip:null})}
      tally(name,list);
    });
    if(blanks)say('시험마다 비운 화면에 남은 색 없음',!ghosts.length,{blanks,ghosts});
    code=steps.every(s=>s.ok)?0:1;
  }catch(e){say('시험 중 오류',false,{error:String(e?.stack??e).slice(0,600)})}
  fs.writeFileSync(path.join(out,'fresh.json'),JSON.stringify({steps,notes:events.filter(e=>e.name==='note').map(e=>e.value).slice(0,20)},null,1));
  shell?.kill();t.app.exit(code);
};
