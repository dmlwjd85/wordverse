// 진짜 윈도우에서 설치부터 지우기까지 시험한다. 먼저 npm run build 로 설치 파일을 만들어 둔다.
//   node test/windows.mjs
import {execFileSync,spawn,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const here=p=>fileURLToPath(new URL(p,import.meta.url)),out=here('run/windows'),wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const {version}=JSON.parse(fs.readFileSync(here('../package.json'))),setup=here(`../dist/Bichum-Filter-Windows-${version}-setup.exe`);
const ps=(cmd,quiet)=>{const r=spawnSync('powershell',['-NoProfile','-NonInteractive','-Command','[Console]::OutputEncoding=[Text.Encoding]::UTF8;$ProgressPreference="SilentlyContinue";'+cmd],{encoding:'utf8'});if(r.status&&!quiet)console.log('  '+String(r.stderr).trim().slice(0,400));return String(r.stdout).trim()};
let bad=0;const steps=[];
const say=(name,ok,more='')=>{steps.push({name,ok,more});if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+name+' '+(typeof more==='string'?more:JSON.stringify(more)))};
const photo=name=>ps(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object Drawing.Bitmap $b.Width,$b.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);$i.Save('${path.join(out,name+'.png')}')`);
const running=()=>+ps('@(Get-Process BichumFilter -ErrorAction SilentlyContinue).Count');
const quit=async()=>{spawnSync('taskkill',['/IM','BichumFilter.exe','/F','/T'],{stdio:'ignore'});await wait(1500)};
const keys=k=>ps(`Add-Type -AssemblyName System.Windows.Forms;[Windows.Forms.SendKeys]::SendWait('${k}')`);

console.log(os.version(),os.release(),os.cpus().length+'코어',os.cpus()[0]?.model,ps('(Get-CimInstance Win32_VideoController | % { $_.Name + " " + $_.CurrentHorizontalResolution + "x" + $_.CurrentVerticalResolution }) -join ", "'));
ps('Set-DisplayResolution -Width 1920 -Height 1080 -Force',true);await wait(1500);
console.log('화면',ps('Add-Type -AssemblyName System.Windows.Forms;[Windows.Forms.Screen]::PrimaryScreen.Bounds.ToString()'));

const conf=()=>{try{return JSON.parse(fs.readFileSync(path.join(process.env.APPDATA,'비춤 필터','settings.json'),'utf8'))}catch{return {}}};
const key='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',boot=()=>ps(`(Get-Item '${key}').Property | ? { $_ -match 'bichum|비춤' } | % { $_ + ' = ' + (Get-ItemProperty '${key}').$_ }`);
const home=path.join(process.env.LOCALAPPDATA,'Programs','bichum-filter-windows'),exe=path.join(home,'BichumFilter.exe');

// 앞선 판이 켜져 있는 채로 새 판을 덮어 설치하기: 설정과 함께 시작이 그대로 남아야 한다
const older=here('../older/Bichum-Filter-Windows-0.9.0-setup.exe');
if(fs.existsSync(older)){
  const edition=()=>ps(`(Get-Item '${exe}').VersionInfo.ProductVersion`,true),until=async want=>{for(let i=0;i<90&&!edition().startsWith(want);i++)await wait(1000);await wait(2500)};
  spawnSync(older,['/S'],{stdio:'ignore'});await until('0.9.0');const first=edition();
  spawn(exe,[],{detached:true,stdio:'ignore'}).unref();await wait(12000);
  keys('^%b');await wait(1500);
  const before={켜짐:conf().on,시작등록:!!boot(),돌고있음:running()>3};
  spawnSync(setup,['/S'],{stdio:'ignore'});await until(version);
  const after={켜짐:conf().on,처음아님:conf().met,시작등록:!!boot(),돌고있음:running()>0},same=ps(`@(Get-ChildItem 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall' -ErrorAction SilentlyContinue | % { (Get-ItemProperty $_.PSPath).DisplayName } | ? { $_ -like '비춤 필터*' }).Count`);
  say('앞선 판 위에 덮어 설치',first.startsWith('0.9.0')&&edition().startsWith(version)&&before.켜짐===false&&before.시작등록&&before.돌고있음&&after.켜짐===false&&after.처음아님===true&&after.시작등록&&+same===1,{앞:first,뒤:edition(),before,after,목록:same});
  // 처음 까는 컴퓨터처럼 되돌린다
  await quit();spawnSync(path.join(home,fs.readdirSync(home).find(f=>/^Uninstall.*\.exe$/.test(f))),['/S'],{stdio:'ignore'});
  for(let i=0;i<60&&(fs.existsSync(exe)||fs.existsSync(path.join(process.env.APPDATA,'비춤 필터')));i++)await wait(1000);
  await wait(2000);
}

// 설치
let t=Date.now();spawnSync(setup,['/S'],{stdio:'ignore'});
for(let i=0;i<60&&!fs.existsSync(exe);i++)await wait(1000);
await wait(2000);
say('설치',fs.existsSync(exe),((Date.now()-t)/1000).toFixed(0)+'초, '+ps(`"{0:N0}MB" -f ((Get-ChildItem -Recurse '${home}' | Measure-Object Length -Sum).Sum/1MB)`));
const links=ps(`@([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs')) | % { Test-Path (Join-Path $_ '비춤 필터.lnk') }`).split(/\s+/);
say('바탕 화면과 시작 차림표',links.join()==='True,True',links);

/** 시험 모듈을 끼워 실행한다 */
const run=(module,env={},args=[],limit=150000)=>{
  const data=fs.mkdtempSync(path.join(os.tmpdir(),'bichum-'));fs.writeFileSync(path.join(data,'settings.json'),JSON.stringify({met:true,boot:false}));
  const r=spawnSync(exe,args,{encoding:'utf8',timeout:limit,maxBuffer:2**28,env:{...process.env,BICHUM_DATA:data,BICHUM_TEST:pathToFileURL(here(module)).href,BICHUM_OUT:out,...env}});
  fs.appendFileSync(path.join(out,'log.txt'),`==== ${module} ${JSON.stringify(env)} ${args}\n${r.stdout}\n${r.stderr}\n`);
  return r;
};
const checks=(name,env,args)=>{
  const dir=path.join(out,name);const r=run('check.mjs',{BICHUM_OUT:dir,...env},args);
  let v;try{v=JSON.parse(fs.readFileSync(path.join(dir,'result.json'),'utf8'))}catch{}
  if(!v)return say(name,false,'끝까지 돌지 못함 '+r.status+' '+String(r.stderr).slice(-300));
  for(const s of v.steps){const {name:n,ok,...more}=s;say(name+' · '+n,ok,more)}
};
checks('기본',{},[]);
checks('웹어셈블리',{BICHUM_WASM:'1'},[]);
// 새로 나타난 글자, 끈 뒤에 남는 글자, 뜻풀이를 되풀이해 본다
const again=(name,env={})=>{
  const dir=path.join(out,name);fs.mkdirSync(dir,{recursive:true});const r=run('fresh.mjs',{BICHUM_OUT:dir,BICHUM_N:'8',BICHUM_OFF:'25',BICHUM_FUZZ:'20',...env},[],1600000);
  let v;try{v=JSON.parse(fs.readFileSync(path.join(dir,'fresh.json'),'utf8'))}catch{}
  if(!v)return say(name,false,'끝까지 돌지 못함 '+(r.error??r.status)+' '+String(r.stderr).slice(-300));
  for(const s of v.steps){const {name:n,ok,...more}=s;say(name+' · '+n,ok,more)}
};
again('새 글자');
// 화면 배율을 진짜로 바꿔 본다 (설정 → 디스플레이 → 배율)
const zoom=rel=>ps(`Add-Type 'using System;using System.Runtime.InteropServices;public class Dpi{[StructLayout(LayoutKind.Sequential)]public struct L{public uint a;public int b;}[StructLayout(LayoutKind.Sequential)]public struct H{public int type;public uint size;public L ad;public uint id;}[StructLayout(LayoutKind.Sequential)]public struct G{public H h;public int min;public int cur;public int max;}[StructLayout(LayoutKind.Sequential)]public struct S{public H h;public int rel;}[DllImport("user32.dll")]static extern int GetDisplayConfigBufferSizes(uint f,out uint p,out uint m);[DllImport("user32.dll")]static extern int QueryDisplayConfig(uint f,ref uint np,IntPtr p,ref uint nm,IntPtr m,IntPtr t);[DllImport("user32.dll")]static extern int DisplayConfigGetDeviceInfo(ref G g);[DllImport("user32.dll")]static extern int DisplayConfigSetDeviceInfo(ref S s);public static string Put(int rel){uint np,nm;GetDisplayConfigBufferSizes(2,out np,out nm);IntPtr p=Marshal.AllocHGlobal((int)np*72+72),m=Marshal.AllocHGlobal((int)nm*64+64);int r=QueryDisplayConfig(2,ref np,p,ref nm,m,IntPtr.Zero);L a;a.a=(uint)Marshal.ReadInt32(p,0);a.b=Marshal.ReadInt32(p,4);uint id=(uint)Marshal.ReadInt32(p,8);G g=new G();g.h.type=-3;g.h.size=32;g.h.ad=a;g.h.id=id;int q=DisplayConfigGetDeviceInfo(ref g);S s=new S();s.h.type=-4;s.h.size=24;s.h.ad=a;s.h.id=id;s.rel=rel;int w=DisplayConfigSetDeviceInfo(ref s);return "query "+r+" get "+q+" ("+g.min+","+g.cur+","+g.max+") set "+w;}}';[Dpi]::Put(${rel})`);
for(const [rel,name] of [[1,'배율 125'],[2,'배율 150']]){console.log('  '+name,zoom(rel));await wait(2500);checks(name,{},[]);if(rel===2)again('새 글자 150',{BICHUM_ONLY:'마우스 밑에 나타남,영상 옆에 나타남,영상 위의 자막,뜻이 다른 글을 덮지 않음,여러 바탕에서 깜빡이지 않음,마구 섞기,끄면 하나도 남지 않음,마우스가 지나가도 깜빡이지 않음,올려 둔 동안 뜻풀이 유지,작은 글자를 가리켜도 색과 뜻풀이가 남음'})}
console.log('  배율 되돌리기',zoom(0));await wait(2500);

// 다른 프로그램 위에서
const look=(name,want)=>{
  run('look.mjs',{BICHUM_NAME:name});let v;try{v=JSON.parse(fs.readFileSync(path.join(out,name+'.json'),'utf8'))}catch{return say(name,false,'결과 없음')}
  const got=want.filter(w=>v.words.some(x=>x.replace('~','')===w));
  say(name,got.length>=want.length*.8,{찾음:got.length+'/'+want.length,빠짐:want.filter(w=>!got.includes(w)),줄:v.lines,읽은시간:v.reads.map(r=>r.ms),쓰임:v.usage});
};
const words=['문화유산:文化遺産','조사:調査','방법:方法','검색:檢索','계획서:計劃書','역할:役割','식물:植物','과정:過程','관찰:觀察','조건:條件'];
const text='우리 지역의 문화유산을 조사하는 방법을 알아봅시다.\r\n누리집을 검색하거나 직접 답사할 수 있습니다.\r\n조사 계획서를 작성하고 역할을 나누어 봅시다.\r\n\r\n식물의 한살이\r\n강낭콩이 싹 트고 자라는 과정을 관찰합니다.\r\n씨가 싹 트는 데 필요한 조건은 무엇일까요?\r\n';
const file=path.join(out,'글.txt');fs.writeFileSync(file,'\ufeff'+text);
const front=(name)=>ps(`$s=New-Object -ComObject WScript.Shell;$null=$s.AppActivate('${name}');Start-Sleep -Milliseconds 400`);
const note=spawn('notepad.exe',[file],{stdio:'ignore'});await wait(3500);
ps(`Add-Type 'using System;using System.Runtime.InteropServices;public class W{[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int n);}';Get-Process notepad | % { [W]::ShowWindow($_.MainWindowHandle,3) }`);await wait(800);
look('메모장',words);note.kill();spawnSync('taskkill',['/IM','notepad.exe','/F'],{stdio:'ignore'});
const edge=['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(f=>fs.existsSync(f));
if(edge){
  const html=path.join(out,'글.html'),pdf=path.join(out,'글.pdf'),me=['--no-first-run','--no-default-browser-check','--disable-features=msEdgeWelcomePage','--user-data-dir='+path.join(os.tmpdir(),'edge-'+Date.now())];
  fs.writeFileSync(html,`<!doctype html><html lang="ko"><meta charset="utf-8"><title>글</title><body style="font:17px/1.8 'Malgun Gothic',sans-serif;max-width:760px;margin:40px">${text.trim().split(/\r\n/).map(l=>'<p>'+l+'</p>').join('')}`);
  const web=spawn(edge,[...me,'--start-maximized',pathToFileURL(html).href],{stdio:'ignore'});await wait(8000);
  look('엣지 웹페이지',words);web.kill();spawnSync('taskkill',['/IM','msedge.exe','/F','/T'],{stdio:'ignore'});await wait(1500);
  spawnSync(edge,[...me,'--headless','--disable-gpu','--no-pdf-header-footer','--print-to-pdf='+pdf,pathToFileURL(html).href],{timeout:60000,stdio:'ignore'});
  if(fs.existsSync(pdf)){const v=spawn(edge,[...me,'--start-maximized',pathToFileURL(pdf).href],{stdio:'ignore'});await wait(9000);look('엣지 PDF',words);v.kill();spawnSync('taskkill',['/IM','msedge.exe','/F','/T'],{stdio:'ignore'});await wait(1000)}
}

run('idle.mjs');{let v;try{v=JSON.parse(fs.readFileSync(path.join(out,'쉬는 동안.json'),'utf8'))}catch{}say('쉬는 동안 헛일을 하지 않음',!!v&&v.reads<4&&v.stale<2&&!v.lost,v??{})}
// 처음 켰을 때처럼: 설정 창, 단축키, 함께 시작
spawn(exe,[],{detached:true,stdio:'ignore'}).unref();await wait(12000);photo('처음 실행');
say('처음 실행',running()>3&&conf().met===true,conf());
// 우리 프로그램이 띄운, 눈에 보이는 창의 이름들
const title=()=>ps(`Add-Type 'using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;public class E{delegate bool F(IntPtr h,IntPtr l);[DllImport("user32.dll")]static extern bool EnumWindows(F f,IntPtr l);[DllImport("user32.dll")]static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetWindowText(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll")]static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);public static string All(uint[] ids){var o=new List<string>();EnumWindows((h,l)=>{uint p;GetWindowThreadProcessId(h,out p);if(Array.IndexOf(ids,p)>=0&&IsWindowVisible(h)){var s=new StringBuilder(200);GetWindowText(h,s,200);o.Add(s.ToString());}return true;},IntPtr.Zero);return string.Join("|",o);}}';[E]::All([uint32[]]@(Get-Process BichumFilter -ErrorAction SilentlyContinue | % Id))`).split('|').filter(Boolean);
say('설정 창',title().includes('비춤 필터'),title());
say('함께 시작 등록',/--hidden/.test(boot()),boot());
keys('^%b');await wait(1500);const off=conf().on;keys('^%b');await wait(1500);
say('단축키',off===false&&conf().on===true,{한번:off,두번:conf().on});
const cpu=()=>+ps('(Get-Process BichumFilter | Measure-Object CPU -Sum).Sum');
await wait(4000);const c0=cpu(),t0=Date.now();await wait(15000);
say('가만히 있을 때',true,{시피유:(100*(cpu()-c0)/((Date.now()-t0)/1000)).toFixed(1)+'% (한 코어 기준)',메모리:ps('"{0:N0}MB" -f ((Get-Process BichumFilter | Measure-Object WorkingSet64 -Sum).Sum/1MB)')});
await quit();
spawn(exe,['--hidden'],{detached:true,stdio:'ignore'}).unref();await wait(7000);
{const t=title();say('시계 옆에서만 시작',running()>3&&t.length>0&&!t.includes('비춤 필터'),t)}await quit();

// 지우기
const un=fs.readdirSync(home).find(f=>/^Uninstall.*\.exe$/.test(f));
spawnSync(path.join(home,un),['/S'],{stdio:'ignore'});const rest=()=>[exe,path.join(process.env.APPDATA,'비춤 필터')].filter(f=>fs.existsSync(f)),listed=()=>ps(`(Get-ChildItem 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall' -ErrorAction SilentlyContinue | % { (Get-ItemProperty $_.PSPath).DisplayName } | ? { $_ -match '비춤' }) -join ','`);
for(let i=0;i<60&&(rest().length||listed());i++)await wait(1000);
say('지우기',!rest().length&&!boot()&&!listed(),{남은것:rest(),프로그램목록:listed(),남은시작등록:boot(),바탕화면아이콘:ps(`Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) '비춤 필터.lnk')`)});
fs.writeFileSync(path.join(out,'steps.json'),JSON.stringify(steps,null,1));
console.log(bad?bad+'개 실패':'모두 통과');process.exit(bad?1:0);
