// 비춤 필터 윈도우. 시계 옆에 머무르며, 켜면 화면 어디서나 한자어에 색을 올린다.
// 화면의 글과 그림은 이 컴퓨터 안에서만 읽고, 저장하거나 보내지 않는다. 인터넷은 아예 쓰지 않는다.
import {app,BrowserWindow,Tray,Menu,globalShortcut,screen,ipcMain,utilityProcess,MessageChannelMain,desktopCapturer,session,nativeImage,powerMonitor,shell} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=p=>fileURLToPath(new URL(p,import.meta.url)),win=process.platform==='win32',test=process.env.BICHUM_TEST;
if(!app.requestSingleInstanceLock()){app.quit();process.exit(0)}
app.setAppUserModelId('kr.bichum.filter');
if(process.env.BICHUM_DATA)app.setPath('userData',process.env.BICHUM_DATA);
// 화면은 DXGI로만 받는다. 윈도우 11 새 판에서 크로미움이 고르는 방식(WGC)은 화면 둘레에 노란 테두리를 그리거나 아예 막힌다.
// 이 스위치는 크로미움 150(일렉트론 43)까지만 있다. 일렉트론을 올리려면 이것부터 다시 확인한다.
app.commandLine.appendSwitch('disable-features','AllowWgcScreenCapturer,WebRtcWgcRequireBorder,CalculateNativeWinOcclusion');
// 화면에서 떠 온 색을 그대로 다시 올리므로, 모니터의 색 설정에 맞춰 색을 바꾸지 않게 한다. 바꾸면 글자 가장자리가 원래와 달라진다.
app.commandLine.appendSwitch('force-color-profile','srgb');
app.commandLine.appendSwitch('js-flags','--expose-gc');          // 화면을 보는 창이 다 쓴 그림을 바로 치우게 한다 (eye.js의 sweep)
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-renderer-backgrounding');

/* ── 설정 ── */
const DEFAULT={on:true,boot:true,bubble:true,card:true,note:true,key:'Control+Alt+B',share:false,areas:{},spot:null,met:false};
let conf={...DEFAULT};const file=()=>path.join(app.getPath('userData'),'settings.json');
function load(){try{conf={...DEFAULT,...JSON.parse(fs.readFileSync(file(),'utf8'))}}catch{}}
function save(){try{fs.mkdirSync(path.dirname(file()),{recursive:true});fs.writeFileSync(file(),JSON.stringify(conf,null,1))}catch{}}

// 윈도우 10(2004) 이상은 우리 색을 화면 그림에서 빼 달라고 할 수 있다. 정말 빠지는지는 컴퓨터마다 달라 처음 켤 때 확인한다(eye.js의 probe).
// 빠지면 색을 켠 채로 계속 읽고, 빠지지 않으면 읽을 때마다 색을 잠깐 거둔다.
const build=win?+(process.getSystemVersion().split('.')[2]||0):0,hidable=win&&build>=19041||!!test&&!!process.env.BICHUM_PROBE;
const seen=v=>!hidable||conf.share?true:v.seen??null,hides=()=>hidable&&![...views.values()].some(v=>v.seen);
const log=(...a)=>{if(test)console.log(Date.now()%1e7,...a.map(v=>typeof v==='string'?v:JSON.stringify(v)))};

/* ── 창 ── */
const views=new Map();                       // 화면 번호 → {display, eye, glass}
let mind,mindReady=false,failed='',blind=false,tray,bubble,panel,quitting=false,paused=false;
const active=()=>conf.on&&!paused&&mindReady;
const web=extra=>({preload:here('link.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,spellcheck:false,devTools:!!test,backgroundThrottling:false,...extra});
const send=(w,name,value)=>{if(w&&!w.isDestroyed())w.webContents.send('hear',name,value)};
const both=(name,value)=>{for(const v of views.values())send(v.glass,name,value)};
/** 색을 올려도 되는지를 유리창에 직접 알린다. 꺼짐을 들은 창은 모두 지우고, 늦게 온 글자도 그리지 않는다. */
const light=(v,on)=>{if(v.live!==on){v.live=on;send(v.glass,'live',on)}};
/** 꺼 둔 동안에는 유리창 자체를 감춘다. linger: 안내 글(비춤 끔)이 보이는 동안 기다릴 시간 */
function curtain(v,linger=0){
  clearTimeout(v.hiding);const g=v.glass;
  if(!v.drawn||g.isDestroyed())return;
  if(!conf.on){v.hiding=setTimeout(()=>{if(!conf.on&&!g.isDestroyed())g.hide()},linger+300);return}
  if(g.isVisible())return;
  g.setBounds(v.bounds);g.showInactive();
  g.setAlwaysOnTop(true,'screen-saver');g.setIgnoreMouseEvents(true);if(hidable)g.setContentProtection(!conf.share);
}

function startMind(){
  mindReady=false;failed='';
  mind=utilityProcess.fork(here('mind.js'),[],{serviceName:'비춤 읽기',stdio:test?'inherit':'ignore'});
  mind.on('message',m=>{
    if(m.ready){mindReady=true;log('읽기 준비',m);refresh()}
    else if(m.failed){failed=m.failed;log('읽기 실패',m.failed);refresh()}
    else if(m.note)log('일꾼',m.note);
  });
  mind.on('exit',code=>{
    log('일꾼 끝',code);mindReady=false;
    if(quitting)return;
    // 뜻밖에 멈추면 잠시 뒤 다시 시작한다. 되풀이되면 그만둔다.
    if(!often())setTimeout(()=>{startMind();for(const id of [...views.keys()])close(id);sync()},700);
    else{failed='읽기 기능이 자꾸 멈춥니다. 프로그램을 다시 켜 주세요.';refresh()}
  });
}
let crashes=[];
const often=()=>{crashes=[...crashes.filter(t=>Date.now()-t<60000),Date.now()];return crashes.length>3};
async function sourceOf(display){
  const list=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:0,height:0}});
  const all=screen.getAllDisplays();
  return list.find(s=>s.display_id===String(display.id))??list[all.findIndex(d=>d.id===display.id)]??list[0];
}
const pixels=d=>({width:Math.round(d.bounds.width*d.scaleFactor),height:Math.round(d.bounds.height*d.scaleFactor)});
function open(display){
  const id=String(display.id),{x,y,width}=display.bounds,height=display.bounds.height-(win?1:0);      // 꽉 채우면 윈도우가 전체 화면 프로그램으로 여긴다
  const glass=new BrowserWindow({x,y,width,height,transparent:true,frame:false,resizable:false,movable:false,minimizable:false,maximizable:false,focusable:false,skipTaskbar:true,hasShadow:false,show:false,alwaysOnTop:true,fullscreenable:false,enableLargerThanScreen:true,title:'비춤 색',webPreferences:web()});
  glass.setAlwaysOnTop(true,'screen-saver');glass.setIgnoreMouseEvents(true);glass.setVisibleOnAllWorkspaces?.(true,{visibleOnFullScreen:true});
  if(hidable)glass.setContentProtection(!conf.share);
  const eye=new BrowserWindow({show:false,width:300,height:200,skipTaskbar:true,title:'비춤 보기',webPreferences:web()});
  const v={id,display,glass,eye,on:false,live:false,got:{},bounds:{x,y,width,height}};views.set(id,v);
  // 창이 뜻밖에 멈추면 색이 그대로 굳어 남을 수 있다. 창을 새로 만든다.
  for(const w of [glass,eye])w.webContents.on('render-process-gone',(_,why)=>{log('창 멈춤',id,why.reason);if(!quitting&&views.get(id)===v&&!often()){close(id);setTimeout(sync,400)}});
  if(test)for(const w of [glass,eye])w.webContents.on('console-message',e=>log('창 말',w.title,e.message,e.sourceId,e.lineNumber));
  glass.loadFile(here('glass.html'));eye.loadFile(here('eye.html'));
  glass.once('ready-to-show',()=>{v.drawn=true;curtain(v)});
  glass.on('close',e=>{if(!quitting&&views.get(id)===v)e.preventDefault()});
}
function close(id){
  const v=views.get(id);if(!v)return;
  clearTimeout(v.hiding);views.delete(id);mind?.postMessage({close:id});
  v.eye.destroy();v.glass.destroy();
}
/** 창과 일꾼 사이의 길을 놓는다 */
function wire(v){
  if(!v.got.eye||!v.got.glass||v.wired)return;v.wired=true;
  const a=new MessageChannelMain(),b=new MessageChannelMain(),c=new MessageChannelMain();
  v.eye.webContents.postMessage('port','mind',[a.port1]);mind.postMessage({eye:v.id},[a.port2]);
  v.glass.webContents.postMessage('port','mind',[b.port1]);mind.postMessage({glass:v.id},[b.port2]);
  v.eye.webContents.postMessage('port','glass',[c.port1]);v.glass.webContents.postMessage('port','eye',[c.port2]);
  send(v.glass,'card',conf.card);
  sync();
}
function watchConf(v){
  const {width,height}=pixels(v.display),r=v.display.scaleFactor,area=conf.areas[v.id];
  const hide=bubble&&!bubble.isDestroyed()&&bubble.isVisible()?[bubble.getBounds()].filter(b=>screen.getDisplayMatching(b).id===v.display.id).map(b=>[(b.x-v.display.bounds.x)*r-8,(b.y-v.display.bounds.y)*r-8,(b.x-v.display.bounds.x+b.width)*r+8,(b.y-v.display.bounds.y+b.height)*r+8]):[];
  return {id:v.id,source:v.source?.id,width,height,ratio:r,debug:!!test,seen:seen(v),area:area?area.map(n=>Math.round(n*r)):null,hide,notes:conf.note,scale:Math.max(.3,Math.min(.75,.75/r))};
}
/** 켜짐·꺼짐을 화면마다 맞춘다 */
async function sync(){
  for(const d of screen.getAllDisplays())if(!views.has(String(d.id)))open(d);
  for(const [id,v] of views){
    if(!v.wired){wire(v);continue}
    const want=active();
    if(want&&!v.on){
      v.on=true;light(v,true);
      v.source=await sourceOf(v.display);
      if(!v.on||v.eye.isDestroyed())continue;
      send(v.eye,'watch',watchConf(v));
      setTimeout(()=>{if(v.on&&!v.eye.isDestroyed())v.eye.webContents.executeJavaScript('globalThis.__start()',true).catch(e=>lost(v,String(e)))},30);
    }else if(!want){light(v,false);if(v.on){v.on=false;send(v.eye,'rest')}}
  }
}
/** 화면을 받지 못하면 조금씩 늦춰 가며 다시 해 본다. 되풀이되면 알려 준다. */
function lost(v,why=''){
  if(!v.on)return;
  log('화면 끊김',v.id,why);v.on=false;light(v,false);v.lost=(v.lost||0)+1;
  if(v.lost>2&&!blind){blind=true;refresh()}
  setTimeout(sync,Math.min(15000,500*2**v.lost));
}
let rebuild;
function screensChanged(){clearTimeout(rebuild);rebuild=setTimeout(()=>{for(const id of [...views.keys()])close(id);sync();placeBubble()},600)}

/**
 * 0.5초마다 화면을 따로 작게 찍어 앞의 것과 견준다. 윈도우는 화면이 바뀔 때만 그림을 보내 주는데, 드물게 바뀌고도 보내지 않는다.
 * 바뀌었다고 알리면 보는 창이 제 그림과 맞는지 확인하고(proof), 다르면 스스로 새로 연다. 찍은 것은 견주고 곧바로 버린다.
 */
const BEAT=500,shoot=async size=>(await desktopCapturer.getSources({types:['screen'],thumbnailSize:size}));let beating=false;
async function beat(){
  if(beating||!conf.on||paused||![...views.values()].some(v=>v.on))return;
  beating=true;
  try{
    const list=await shoot({width:480,height:270});
    for(const v of views.values()){
      const s=v.on&&list.find(s=>s.id===v.source?.id);if(!s||s.thumbnail.isEmpty()){v.seenAs=null;continue}
      const now=s.thumbnail.toBitmap();send(v.eye,'beat',!!v.seenAs&&!now.equals(v.seenAs));v.seenAs=now;
    }
  }catch(e){log('따로 찍기 오류',String(e).slice(0,200))}
  beating=false;
}
/** 화면을 실제 크기로 한 번 찍어, STEP칸마다의 밝기만 보는 창에 건넨다 */
const STEP=4;
async function proof(v){
  const size=pixels(v.display),s=(await shoot(size)).find(s=>s.id===v.source?.id),{width:w,height:h}=s?.thumbnail.getSize()??{};
  if(!w||w!==size.width||h!==size.height||!v.on)return;
  const px=s.thumbnail.toBitmap(),data=new Uint8Array(Math.ceil(w/STEP)*Math.ceil(h/STEP));
  for(let y=0,k=0;y<h;y+=STEP)for(let x=0;x<w;x+=STEP,k++){const p=(y*w+x)*4;data[k]=px[p]*.114+px[p+1]*.587+px[p+2]*.299+.5}
  send(v.eye,'proof',{w,h,step:STEP,data});
}

/* ── 켜기·끄기 ── */
function toggle(on=!conf.on,quiet=false){
  conf.on=on;save();refresh();
  for(const v of views.values())curtain(v,quiet?0:1500);
  if(!quiet)both('toast',on?(mindReady?'비춤 켬':'비춤 준비 중…'):'비춤 끔');
}
function refresh(){sync();menu();tellBubble();tellPanel()}
function again(){for(const v of views.values())if(v.on)send(v.eye,'again')}
function setArea(id,rect){
  if(rect)conf.areas[id]=rect;else conf.areas={};
  save();for(const v of views.values())if(v.on)send(v.eye,'zone',watchConf(v));
  menu();tellPanel();
}

/* ── 시계 옆 아이콘 ── */
const icon=on=>nativeImage.createFromPath(here('assets/tray'+(on?'':'-off')+(win?'.ico':'.png')));
const keyName=k=>k.replace('Control','Ctrl').replaceAll('+',' + ');
function template(){
  const area=Object.keys(conf.areas).length>0;
  return [
    {label:failed?'글자를 읽지 못하고 있어요':blind?'화면을 받지 못하고 있어요':!mindReady?'준비 중…':conf.on?'화면에 색 입히는 중':'꺼져 있음',enabled:false},
    {label:conf.on?'비춤 끄기':'비춤 켜기',accelerator:keyOk?conf.key:undefined,registerAccelerator:false,click:()=>toggle()},
    {type:'separator'},
    {label:'네모로 고른 곳만 칠하기…',click:pick},
    {label:'화면 전체 칠하기',type:'radio',checked:!area,visible:area,click:()=>setArea(null)},
    {label:'지금 화면 다시 읽기',enabled:active(),click:again},
    {type:'separator'},
    {label:'글자 아래에 뜻 작게 적기',type:'checkbox',checked:conf.note,click:()=>set('note',!conf.note)},
    {label:'낱말에 마우스를 올리면 뜻 보기',type:'checkbox',checked:conf.card,click:()=>set('card',!conf.card)},
    {label:'화면에 동그란 단추 띄우기',type:'checkbox',checked:conf.bubble,click:()=>set('bubble',!conf.bubble)},
    {label:'윈도우를 켤 때 함께 시작',type:'checkbox',checked:conf.boot,click:()=>set('boot',!conf.boot)},
    {type:'separator'},
    {label:'설정과 사용법',click:openPanel},
    {label:'끝내기',click:()=>{quitting=true;app.quit()}}
  ];
}
function menu(){
  if(!tray)return;
  tray.setImage(icon(conf.on&&!failed&&!blind));
  tray.setToolTip('비춤 필터 · '+(failed?'글자를 읽지 못하고 있어요':blind?'화면을 받지 못하고 있어요':!mindReady?'준비 중':conf.on?'켜짐':'꺼짐')+(keyOk?' ('+keyName(conf.key)+')':''));
  tray.setContextMenu(Menu.buildFromTemplate(template()));
}
/* ── 단축키 ── */
let keyOk=false;
function hotkey(){
  globalShortcut.unregisterAll();
  try{keyOk=globalShortcut.register(conf.key,()=>toggle())}catch{keyOk=false}
  menu();tellPanel();
}
function set(name,value){
  if(!(name in DEFAULT))return;
  conf[name]=value;save();
  if(name==='card')both('card',value);
  else if(name==='note')for(const v of views.values()){if(v.on)send(v.eye,'zone',watchConf(v))}
  else if(name==='bubble')showBubble();
  else if(name==='boot')boot();
  else if(name==='key')hotkey();
  else if(name==='share'){
    for(const v of views.values()){if(hidable)v.glass.setContentProtection(!value);if(v.on)send(v.eye,'zone',watchConf(v))}
    if(hidable&&bubble&&!bubble.isDestroyed())bubble.setContentProtection(!value);
  }
  menu();tellPanel();
}
function boot(){if(win&&app.isPackaged)app.setLoginItemSettings({openAtLogin:conf.boot,args:['--hidden']})}

/* ── 떠 있는 단추 ── */
const SIZE=58;
function placeBubble(){
  if(!bubble||bubble.isDestroyed())return;
  const d=screen.getAllDisplays().find(d=>String(d.id)===conf.spot?.id)??screen.getPrimaryDisplay(),a=d.workArea;
  const s=conf.spot??{side:'right',at:.42},x=s.side==='left'?a.x+4:a.x+a.width-SIZE-4;
  bubble.setBounds({x,y:Math.round(a.y+Math.min(.95,Math.max(.02,s.at))*(a.height-SIZE)),width:SIZE,height:SIZE});
  for(const v of views.values())if(v.on)send(v.eye,'zone',watchConf(v));
}
function showBubble(){
  if(!conf.bubble){bubble?.destroy();bubble=null;return}
  if(bubble&&!bubble.isDestroyed())return;
  bubble=new BrowserWindow({width:SIZE,height:SIZE,transparent:true,frame:false,resizable:false,minimizable:false,maximizable:false,focusable:false,skipTaskbar:true,hasShadow:false,show:false,alwaysOnTop:true,fullscreenable:false,title:'비춤 단추',webPreferences:web()});
  bubble.setAlwaysOnTop(true,'screen-saver');
  if(hidable)bubble.setContentProtection(!conf.share);
  bubble.loadFile(here('bubble.html'));
  bubble.once('ready-to-show',()=>{if(bubble&&!bubble.isDestroyed()){placeBubble();bubble.showInactive();tellBubble();placeBubble()}});
}
const tellBubble=()=>send(bubble,'state',{on:conf.on,ready:mindReady,failed:!!failed||blind,key:keyOk?keyName(conf.key):''});

/* ── 네모로 고르기 ── */
let picking=[];
function pick(){
  if(picking.length)return;
  for(const d of screen.getAllDisplays()){
    const w=new BrowserWindow({...d.bounds,transparent:true,frame:false,resizable:false,movable:false,skipTaskbar:true,hasShadow:false,alwaysOnTop:true,enableLargerThanScreen:true,title:'비춤 고르기',webPreferences:web()});
    w.setAlwaysOnTop(true,'screen-saver');w.display=String(d.id);picking.push(w);
    w.loadFile(here('pick.html'));w.on('closed',()=>{picking=picking.filter(v=>v!==w)});
  }
}
function picked(id,rect){for(const w of picking)w.destroy();picking=[];if(rect){setArea(id,rect);if(!conf.on)toggle(true,true)}}

/* ── 설정 창 ── */
function openPanel(){
  if(panel&&!panel.isDestroyed()){panel.show();panel.focus();return}
  panel=new BrowserWindow({width:560,height:Math.min(830,screen.getPrimaryDisplay().workArea.height-40),resizable:false,maximizable:false,fullscreenable:false,autoHideMenuBar:true,show:false,title:'비춤 필터',icon:here('assets/256.png'),backgroundColor:'#f7f9fc',webPreferences:web()});
  panel.setMenu(null);panel.loadFile(here('panel.html'));
  panel.once('ready-to-show',()=>panel?.show());panel.on('closed',()=>{panel=null});
}
const state=()=>({...conf,key:conf.key,keyName:keyName(conf.key),keyOk,ready:mindReady,failed,blind,area:Object.keys(conf.areas).length>0,hidable:hides(),version:app.getVersion(),win});
const tellPanel=()=>send(panel,'state',state());

/* ── 창에서 오는 말 ── */
const owner=e=>BrowserWindow.fromWebContents(e.sender);
ipcMain.on('say',(e,name,value)=>{
  const w=owner(e),v=[...views.values()].find(v=>v.eye===w||v.glass===w);
  if(name==='eye-ready'&&v){v.got.eye=true;wire(v)}
  else if(name==='glass-ready'&&v){v.got.glass=true;wire(v)}
  // 나중에 뜬 창(슬라이드 쇼 따위)이 맨 위를 차지했을 수 있으니, 새로 읽을 때 우리 창을 다시 올린다
  else if(name==='eye-read'&&v&&win&&Date.now()-(v.raised||0)>700){v.raised=Date.now();v.glass.moveTop();if(bubble&&!bubble.isDestroyed()&&bubble.isVisible())bubble.moveTop()}
  else if(name==='eye-lost'&&v)lost(v);
  else if(name==='eye-stale'&&v){if(v.on)w.webContents.executeJavaScript('globalThis.__start(true)',true).catch(e=>lost(v,String(e)))}
  else if(name==='eye-proof'&&v)proof(v).catch(e=>log('따로 찍기 오류',String(e).slice(0,200)));
  else if(name==='eye-probe'&&v){v.seen=value.seen;tellPanel()}
  else if(name==='eye-see'&&v){v.lost=0;if(blind){blind=false;refresh()}}
  else if(w===bubble){
    if(name==='tap')toggle();
    else if(name==='menu')Menu.buildFromTemplate(template()).popup({window:bubble});
    else if(name==='drag'){const p=screen.getCursorScreenPoint();bubble.setBounds({x:p.x-SIZE/2,y:p.y-SIZE/2,width:SIZE,height:SIZE})}
    else if(name==='drop'){
      const b=bubble.getBounds(),d=screen.getDisplayMatching(b),a=d.workArea;
      conf.spot={id:String(d.id),side:b.x+SIZE/2<a.x+a.width/2?'left':'right',at:(b.y-a.y)/(a.height-SIZE)};save();placeBubble();
    }
  }
  else if(name==='picked'&&picking.includes(w))picked(w.display,value);
  else if(w===panel){
    if(name==='set'&&value&&typeof value.name==='string')value.name==='on'?toggle(!!value.value,true):set(value.name,value.value);
    else if(name==='pick')pick();
    else if(name==='whole')setArea(null);
    else if(name==='met'){conf.met=true;save()}
    else if(name==='notice')shell.openPath(noticeFile());
  }
  log(name,value??'');
});
ipcMain.handle('ask',(e,name)=>name==='state'&&(owner(e)===panel||owner(e)===bubble)?state():null);
/** 출처 안내는 메모장이나 브라우저로 볼 수 있게 밖에 꺼내 둔다 */
function noticeFile(){const to=path.join(app.getPath('userData'),'비춤 출처와 이용 조건.html');try{fs.writeFileSync(to,fs.readFileSync(here('notice.html')))}catch{}return to}

/* ── 시작 ── */
app.on('second-instance',()=>openPanel());
app.on('window-all-closed',()=>{});
app.on('before-quit',()=>{quitting=true;globalShortcut.unregisterAll();mind?.kill()});
app.whenReady().then(()=>{
  load();Menu.setApplicationMenu(null);
  // 이 프로그램은 어떤 주소에도 접속하지 않는다.
  session.defaultSession.webRequest.onBeforeRequest((d,done)=>done({cancel:!/^(?:file|blob|data|devtools|chrome-extension):/i.test(d.url)}));
  session.defaultSession.setPermissionRequestHandler((contents,permission,done)=>done(['media','display-capture'].includes(permission)&&[...views.values()].some(v=>v.eye.webContents===contents)));
  session.defaultSession.setDisplayMediaRequestHandler((request,done)=>{
    const v=[...views.values()].find(v=>v.eye.webContents.mainFrame===request.frame);
    done(v?.source?{video:v.source}:{});
  });
  app.on('web-contents-created',(_,c)=>{c.setWindowOpenHandler(()=>({action:'deny'}));c.on('will-navigate',e=>e.preventDefault())});
  tray=new Tray(icon(false));tray.on('click',()=>toggle());tray.on('double-click',()=>{});
  startMind();hotkey();showBubble();boot();sync();
  screen.on('display-added',screensChanged);screen.on('display-removed',screensChanged);
  screen.on('display-metrics-changed',(_,d,what)=>{if(what.some(w=>w!=='workArea'))screensChanged();else placeBubble()});
  powerMonitor.on('lock-screen',()=>{paused=true;sync()});powerMonitor.on('unlock-screen',()=>{paused=false;sync()});
  powerMonitor.on('suspend',()=>{paused=true;sync()});powerMonitor.on('resume',()=>{paused=false;setTimeout(sync,1500)});
  if(!conf.met||!process.argv.includes('--hidden')&&!test)openPanel();
  setInterval(beat,BEAT);
  // 마우스 자리는 뜻 카드를 띄울 때만 쓴다. 누른 글쇠나 누름은 보지 않는다.
  let last='';
  setInterval(()=>{
    if(!conf.on)return;
    const p=screen.getCursorScreenPoint(),key=p.x+','+p.y;
    if(key===last)return;last=key;const d=screen.getDisplayNearestPoint(p);
    for(const v of views.values()){
      const at=v.display.id===d.id?[p.x-d.bounds.x,p.y-d.bounds.y]:null;
      if(conf.card)send(v.glass,'point',at);
      if(v.on&&(at||v.pointed))send(v.eye,'point',at);
      v.pointed=!!at;
    }
  },40);
  if(test)import(process.env.BICHUM_TEST).then(m=>m.default({app,views,send,conf,set,toggle,setArea,again,state,ipcMain,screen,openPanel,pick})).catch(e=>console.log('시험 오류',e));
});
