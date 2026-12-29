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

for(const [name,env,args] of [['백오십',{BICHUM_WAY:process.env.WAY},['--force-device-scale-factor=1.5']],['백',{BICHUM_WAY:process.env.WAY},[]]]){
  const dir=path.join(out,name);fs.mkdirSync(dir,{recursive:true});const r=run('fresh.mjs',{BICHUM_OUT:dir,BICHUM_STALL:'24',BICHUM_ONLY:'짧게 켰다 끈 뒤에도 화면을 계속 받음',...env},args,600000);
  console.log('== '+name);for(const l of (r.stdout+'\n'+r.stderr).split('\n'))if(/^PASS|^FAIL|^멈춤|garbage/.test(l)||/garbage/.test(l))console.log(l.slice(0,300));
}
