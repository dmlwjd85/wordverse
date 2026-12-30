import {app,BrowserWindow,desktopCapturer,session,screen} from 'electron';
import {fileURLToPath} from 'node:url';
app.commandLine.appendSwitch('disable-features','AllowWgcScreenCapturer,WebRtcWgcRequireBorder,CalculateNativeWinOcclusion');app.commandLine.appendSwitch('js-flags','--expose-gc');
const wait=ms=>new Promise(r=>setTimeout(r,ms)),say=(...a)=>console.log(a.map(v=>typeof v==='string'?v:JSON.stringify(v)).join(' '));
app.whenReady().then(async()=>{
  session.defaultSession.setDisplayMediaRequestHandler(async(q,done)=>{const [s]=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:0,height:0}});done({video:s})});
  const page=new BrowserWindow({fullscreen:true,frame:false,show:true,backgroundColor:'#ffffff'});await page.loadURL('data:text/html,<body style="background:white;font:60px sans-serif;cursor:none"><p id=a>가나다</p>');page.moveTop();
  const eye=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});await eye.loadFile(fileURLToPath(new URL('eye.html',import.meta.url)));
  const js=c=>eye.webContents.executeJavaScript(c,true),turn=n=>page.webContents.executeJavaScript(`document.getElementById('a').textContent='${n}'`);
  await wait(3000);
  await js(`(async()=>{
    globalThis.wait=ms=>new Promise(r=>setTimeout(r,ms));globalThis.got=[];
    globalThis.sum=async f=>{const n=new Uint8Array(f.allocationSize());await f.copyTo(n);let a=0;for(let i=0;i<n.length;i+=97)a=(a*31+n[i])>>>0;return a%10007};
    const s=await navigator.mediaDevices.getDisplayMedia({audio:false,video:{cursor:'never',width:{ideal:screen.width},height:{ideal:screen.height},frameRate:{ideal:10,max:12}}});globalThis.track=s.getVideoTracks()[0];
    globalThis.read=(t,name,keep)=>{const p=new MediaStreamTrackProcessor({track:t,maxBufferSize:1}).readable.getReader();(async()=>{for(;;){const {done,value}=await p.read();if(done)break;got.push([name,Math.round(performance.now()),await sum(value)]);if(!keep||!globalThis.hold)value.close();else (globalThis.kept??=[]).push(value)}})().catch(()=>{});return ()=>p.cancel().catch(()=>{})};
    read(track,'본',true);await wait(1500);got.length=0;await wait(3000);return got.length})()`).then(n=>say('가만히 3초 동안 온 그림',n));
  const fresh=(name,how)=>js(`(async()=>{const t0=performance.now();got.length=0;${how};await wait(420);const r=got.map(g=>[g[0],Math.round(g[1]-t0),g[2]]);got.length=0;return r})()`).then(r=>say(name,r));
  const clone=`const c=track.clone(),stop=read(c,'새')`,off=`;await wait(400);stop();c.stop()`;
  for(let k=0;k<3;k++)await fresh('복제해서 새로 붙임',clone+off);
  await turn('바뀜하나');await wait(700);await fresh('화면을 바꾼 뒤 복제',clone+off);
  for(let k=0;k<2;k++)await fresh('같은 트랙에 새 처리기',`const stop=read(track,'새')`+`;await wait(400);stop()`);
  await fresh('설정 다시 적용',`await track.applyConstraints({frameRate:{ideal:9+Math.random(),max:12}})`);
  await fresh('grabFrame',`try{const b=await new ImageCapture(track).grabFrame();got.push(['장면',performance.now(),b.width]);b.close?.()}catch(e){got.push([String(e),0,0])}`);
  await fresh('video 요소',`const v=document.createElement('video');v.muted=true;v.srcObject=new MediaStream([track]);await v.play();got.push(['재생',performance.now(),v.videoWidth]);v.srcObject=null`);
  // 끊김 흉내: 그림을 닫지 않고 쌓는다
  await js('globalThis.hold=true');for(let i=0;i<14;i++){await turn('쌓기'+i);await wait(160)}
  await js('got.length=0');await turn('막힌 뒤');await wait(700);say('쌓은 뒤 화면을 바꾸면 본 처리기에',await js('got.length'),'쌓인 것',await js('kept.length'));
  await fresh('막힌 채로 복제',clone+off);await turn('막힌 뒤 둘');await wait(300);await fresh('막힌 채로 또 복제',clone+off);
  await js('hold=false;kept.forEach(f=>f.close());kept.length=0');await wait(300);await turn('풀림');await wait(500);say('푼 뒤',await js('got.length'));
  // 따로 찍기
  for(const size of [{width:240,height:135},{width:480,height:270},{width:1920,height:1080}]){const t=[];for(let k=0;k<6;k++){const a=performance.now();const [s]=await desktopCapturer.getSources({types:['screen'],thumbnailSize:size});const b=s.thumbnail.toBitmap();t.push(Math.round(performance.now()-a))}say('따로 찍기',size,t)}
  // 복제를 0.5초마다 30번: 새고 쌓이는 것이 없는지, 그림이 계속 오는지
  await js('got.length=0');let miss=0;for(let k=0;k<40;k++){const n=await js(`(async()=>{const c=track.clone();const n0=got.length;const stop=read(c,'새');for(let i=0;i<30&&got.length===n0;i++)await wait(10);const ok=got.length>n0;stop();c.stop();return ok})()`);if(!n)miss++;await wait(180)}say('마흔 번 가운데 그림이 안 온 것',miss);
  await turn('끝');await wait(400);say('그 뒤 바뀐 것',await js('got.slice(-3)'));
  app.exit(0);
}).catch(e=>{console.log('오류',e);app.exit(1)});
setTimeout(()=>{console.log('시간 넘김');app.exit(2)},90000);
