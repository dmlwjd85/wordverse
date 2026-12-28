// 손으로 하는 일을 시험할 때 쓴다: 시험 쪽과 설정 창을 띄우고 창의 자리를 줄마다 적는다
import {BrowserWindow} from 'electron';
import {fileURLToPath} from 'node:url';
export default async t=>{
  const page=new BrowserWindow({fullscreen:true,frame:false,title:'시험 쪽'});
  await page.loadFile(fileURLToPath(new URL('pages/slide.html',import.meta.url)));
  t.openPanel();
  setInterval(()=>console.log('자리 '+JSON.stringify(Object.fromEntries(BrowserWindow.getAllWindows().filter(w=>w.isVisible()).map(w=>[w.getTitle(),Object.values(w.getBounds())])))),700);
};
