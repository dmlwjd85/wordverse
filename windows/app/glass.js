// 화면 맨 위에 놓인 투명한 유리. 글자 모양 그대로 색만 올린다. 누르고 쓰는 일은 아래 프로그램이 그대로 받는다.
const ink=document.getElementById('ink'),tip=document.getElementById('tip'),toast=document.getElementById('toast'),probe=document.getElementById('probe');
const ports={},lines=new Map();let ratio=1,card=true,hover,dwell,away;
const part=(s,h,o)=>Bichum.part(s,h,o);

/** 획에 비춤 색을 입힌다. 테두리는 획을 조금 부풀려 만든다. (비춤 필터의 수업 화면과 같은 그림) */
function tint({w:nx,h:ny,alpha,dark,paint}){
  const c=document.createElement('canvas');c.width=nx;c.height=ny;
  const g=c.getContext('2d');
  const tone=(g,colors,stops,plain)=>{
    if(!colors)return '#'+plain;
    const v=g.createLinearGradient(0,0,.76*nx,ny);colors.forEach((color,i)=>v.addColorStop(stops[i]/100,'#'+color));return v;
  };
  const radius=Math.min(4,Math.max(.64,Math.min(nx,ny)*(dark?.023:.033))),points=[];
  for(let y=-Math.ceil(radius);y<=radius+1;y++)for(let x=-Math.ceil(radius);x<=radius+1;x++){const f=Math.min(1,radius+1-Math.hypot(x,y));if(f>0)points.push([x,y,f])}
  const data=g.createImageData(nx,ny);
  for(let y=0,i=0;y<ny;y++)for(let x=0;x<nx;x++,i++){
    const a=alpha[i];if(!a)continue;
    for(const [dx,dy,f] of points){
      if(x+dx<0||x+dx>=nx||y+dy<0||y+dy>=ny)continue;
      const j=4*(i+dx+nx*dy)+3;if(data.data[j]<a*f)data.data[j]=a*f;
    }
  }
  g.putImageData(data,0,0);
  g.globalCompositeOperation='source-in';g.fillStyle=tone(g,paint.edge,[0,31,65,100],paint.border);g.fillRect(0,0,nx,ny);
  const face=document.createElement('canvas');face.width=nx;face.height=ny;
  const f=face.getContext('2d');for(let i=0;i<alpha.length;i++)data.data[4*i+3]=alpha[i];
  f.putImageData(data,0,0);f.globalCompositeOperation='source-in';f.fillStyle=tone(f,paint.shine,paint.stops,paint.c);f.fillRect(0,0,nx,ny);
  g.globalCompositeOperation='source-over';g.drawImage(face,0,0);
  return c;
}
function draw(line){
  remove(line.id);
  const glyphs=line.marks.flatMap(m=>m.glyphs);if(!glyphs.length)return;
  const rise=g=>g.star?Math.max(6,Math.min(g.w*.34,g.h*.33))+2:0;
  const l=Math.floor(Math.min(...glyphs.map(g=>g.x)))-1,t=Math.floor(Math.min(...glyphs.map(g=>g.y-rise(g))))-1,r=Math.ceil(Math.max(...glyphs.map(g=>g.x+g.w)))+1,b=Math.ceil(Math.max(...glyphs.map(g=>g.y+g.h)))+1;
  const c=document.createElement('canvas');c.width=r-l;c.height=b-t;c.style.left=l+'px';c.style.top=t+'px';
  const g=c.getContext('2d');
  for(const v of glyphs){
    g.drawImage(tint(v),v.x-l,v.y-t);
    if(v.star){
      const size=Math.max(5,Math.min(v.w*.34,v.h*.33));
      g.font='bold '+size+'px "Segoe UI Symbol","Noto Sans Symbols2",sans-serif';g.textAlign='center';g.textBaseline='bottom';
      g.fillStyle=v.dark?(v.tier===8?'#e1edff':'#ffe076'):(v.tier===8?'#525d70':'#895e00');
      g.fillText(v.star,v.x-l+v.w/2,Math.max(size,v.y-t-1),v.w);
    }
  }
  ink.append(c);lines.set(line.id,{canvas:c,marks:line.marks,box:[l,t,r,b]});
}
function remove(id){const v=lines.get(id);if(!v)return false;v.canvas.remove();lines.delete(id);if(hover&&v.marks.includes(hover))quiet();return true}
function clear(){for(const id of [...lines.keys()])remove(id);quiet()}
addEventListener('message',e=>{
  const name=e.data?.port;if(!name)return;
  const p=ports[name]=e.ports[0];
  p.onmessage=({data:m})=>{
    if(m.size)fit(m.size);
    if(m.probe!==undefined){probe.hidden=!m.probe;if(m.probe){const [x,y,side]=m.probe.map(v=>v*ratio);Object.assign(probe.style,{left:x+'px',top:y+'px',width:side+'px',height:side+'px'})}return}
    if(m.clear){const off=[...lines.keys()];clear();if(off.length)ports.eye?.postMessage({off});return}
    for(const id of m.veil||[]){const v=lines.get(id);if(v){v.canvas.hidden=true;v.canvas.style.animation='none';if(hover&&v.marks.includes(hover))quiet()}}
    for(const id of m.show||[]){const v=lines.get(id);if(v)v.canvas.hidden=false}
    if(m.show)point(spot);
    if(!m.lines)return;
    const off=(m.gone||[]).filter(remove),on=[];
    for(const line of m.lines){draw(line);const v=lines.get(line.id);if(v)on.push([line.id,[Math.min(v.box[0],line.box[0]),Math.min(v.box[1],line.box[1]),Math.max(v.box[2],line.box[2]),Math.max(v.box[3],line.box[3])]])}
    ports.eye?.postMessage({on,off});
    if(on.length)point(spot);
    bichum.say('ink',{lines:lines.size,words:[...lines.values()].reduce((n,v)=>n+v.marks.length,0)});
  };
  p.start?.();
});
/** 화면의 실제 화소에 맞춘다. 그림을 원래 크기로 받았으면(native) 이 창의 배율만 보면 된다. */
function fit([w,,native]){ratio=native?1/devicePixelRatio:innerWidth/w;ink.style.transform='scale('+ratio+')'}

const node=(parent,tag,cls,text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;parent.append(n);return n};
/** 뜻 카드 */
function explain(mark){
  const {word,origin,gloss,guess}=mark.word;
  tip.replaceChildren();
  const head=node(tip,'div','head'),label=node(head,'strong');
  if(guess)node(head,'span','guess','추천');
  if(gloss)node(tip,'div','gloss',gloss);
  const row=node(tip,'div','parts');
  [...word].forEach((c,i)=>{
    const glyph=node(label,'b','',c),info=origin[i]&&origin[i]!=='·'?part(c,origin[i],origin):null;
    if(!info)return;
    Bichum.sense(glyph,info);
    const pair=node(row,'span','',info.meaning+' ');pair.append(glyph.cloneNode(true));
  });
  tip.hidden=false;
  const [l,t,r,b]=mark.box.map(v=>v*ratio),x=(l+r-tip.offsetWidth)/2,below=b+12;
  tip.style.left=Math.max(8,Math.min(x,innerWidth-tip.offsetWidth-8))+'px';
  tip.style.top=Math.max(8,below+tip.offsetHeight<innerHeight-8?below:t-tip.offsetHeight-14)+'px';
  opened=['offsetLeft','offsetTop'].map(k=>tip[k]);opened=[opened[0]-14,opened[1]-6,opened[0]+tip.offsetWidth+14,opened[1]+tip.offsetHeight+20].map(v=>v/ratio);
  ports.eye?.postMessage({card:opened,open:true});
}
let opened=null;
function quiet(){clearTimeout(dwell);clearTimeout(away);hover=null;tip.hidden=true;if(opened){ports.eye?.postMessage({card:opened});opened=null}}
/** 마우스가 색칠한 낱말 위에 머무르면 뜻을 보여 준다 */
let spot=null;
function point(p){
  spot=p;
  if(!card||!p){if(hover)quiet();return}
  const x=p[0]/ratio,y=p[1]/ratio;let found;
  for(const v of lines.values()){if(v.canvas.hidden||y<v.box[1]-4||y>v.box[3]+4)continue;found=v.marks.find(m=>x>=m.box[0]-2&&x<=m.box[2]+2&&y>=m.box[1]-3&&y<=m.box[3]+3);if(found)break}
  if(found===hover)return;
  quiet();if(!found)return;
  hover=found;
  dwell=setTimeout(()=>{if(hover===found){explain(found);away=setTimeout(quiet,8000)}},650);
}
let toastTimer;
bichum.hear((name,value)=>{
  if(name==='point')point(value);
  else if(name==='card'){card=value;if(!card)quiet()}
  else if(name==='toast'){toast.textContent=value;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true},1500)}
  else if(name==='report')bichum.say('report',{ratio,lines:[...lines].map(([id,v])=>({id,box:v.box,words:v.marks.map(m=>m.word.word+':'+m.word.origin+(m.word.guess?'~':''))})),tip:tip.hidden?null:tip.textContent});
});
bichum.say('glass-ready');
