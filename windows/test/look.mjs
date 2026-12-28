// 화면에 떠 있는 다른 프로그램(메모장, 엣지 따위)의 글을 칠하는지 본다. 읽은 낱말과 사진을 남기고 끝낸다.
//   BICHUM_OUT=폴더 BICHUM_NAME=이름
import {desktopCapturer} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),out=process.env.BICHUM_OUT,name=process.env.BICHUM_NAME||'look';
export default async t=>{
  fs.mkdirSync(out,{recursive:true});
  const reads=[],notes=[];let report,last=0;
  t.ipcMain.on('say',(e,what,value)=>{if(what==='report')report=value;if(what==='eye-read'){reads.push({...value,at:Date.now()});last=Date.now()}if(what==='note')notes.push(value)});
  const view=()=>[...t.views.values()][0],ask=async()=>{report=null;t.send(view().glass,'report');for(let i=0;i<80&&!report;i++)await wait(25);return report};
  const end=Date.now()+45000;while(Date.now()<end&&!(last&&Date.now()-last>2500))await wait(100);
  const r=await ask(),state=t.state();
  t.set('share',true);await wait(4000);
  const d=t.screen.getPrimaryDisplay(),[s]=await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:Math.round(d.size.width*d.scaleFactor),height:Math.round(d.size.height*d.scaleFactor)}});
  fs.writeFileSync(path.join(out,name+'.png'),s.thumbnail.toPNG());
  const usage=t.app.getAppMetrics().map(m=>({type:m.type,name:m.name,cpu:+m.cpu.percentCPUUsage.toFixed(1),mb:Math.round((m.memory.privateBytes||m.memory.workingSetSize)/1024)}));
  fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({state,words:r?.lines.flatMap(l=>l.words)??[],lines:r?.lines.length??0,reads,notes,usage},null,1));
  t.app.exit(0);
};
