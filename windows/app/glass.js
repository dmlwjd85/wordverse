// 화면 맨 위에 놓인 투명한 유리. 글자 모양 그대로 색만 올린다. 누르고 쓰는 일은 아래 프로그램이 그대로 받는다.
const ink=document.getElementById('ink'),tip=document.getElementById('tip'),toast=document.getElementById('toast'),probe=document.getElementById('probe');
const ports={},lines=new Map();let ratio=1,card=true;
// live: 본체가 켜 둔 동안만 참. 꺼진 뒤에 늦게 온 글자는 그리지 않는다.
// era: 화면을 처음부터 다시 읽을 때마다 커지는 차례 번호. 지난 차례의 글자도 그리지 않는다.
let live=false,era=-1;
const part=(s,h,o)=>Bichum.part(s,h,o);
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];

/** 글줄 하나를 그린다. 화소는 읽는 쪽(ink.js)이 원래 굵기 그대로 물들여 보낸 것이다. */
function draw(line,still){
  // 같은 줄을 다시 그릴 때는 가려져 있던 것은 가린 채로 둔다
  const hidden=lines.get(line.id)?.canvas.hidden??!!line.shaken;remove(line.id);
  const glyphs=line.marks.flatMap(m=>m.glyphs);if(!glyphs.length)return;
  const rise=g=>g.star?Math.max(6,Math.min(g.w*.34,g.h*.33))+2:0;
  const l=Math.floor(Math.min(...glyphs.map(g=>g.x)))-1,t=Math.floor(Math.min(...glyphs.map(g=>g.y-rise(g))))-1,r=Math.ceil(Math.max(...glyphs.map(g=>g.x+g.w)))+1,b=Math.ceil(Math.max(...glyphs.map(g=>g.y+g.h)))+1;
  const c=document.createElement('canvas');c.width=r-l;c.height=b-t;c.style.left=l+'px';c.style.top=t+'px';c.hidden=hidden;if(still)c.style.animation='none';
  const g=c.getContext('2d'),all=g.createImageData(c.width,c.height),to=new Uint32Array(all.data.buffer);
  for(const v of glyphs){
    const from=new Uint32Array(v.pixels.buffer,v.pixels.byteOffset,v.w*v.h);
    for(let y=0,i=0;y<v.h;y++)for(let x=0,o=(v.y-t+y)*c.width+v.x-l;x<v.w;x++,i++,o++)if(from[i])to[o]=from[i];
  }
  g.putImageData(all,0,0);
  for(const v of glyphs)if(v.star){
    const size=Math.max(5,Math.min(v.w*.34,v.h*.33));
    g.font='bold '+size+'px "Segoe UI Symbol","Noto Sans Symbols2",sans-serif';g.textAlign='center';g.textBaseline='bottom';
    g.fillStyle=v.starColour;g.fillText(v.star,v.x-l+v.w/2,Math.max(size,v.y-t-1),v.w);
  }
  ink.append(c);
  // cores: 색이 실제로 놓인 자리. 여기가 바뀔 때만 색을 가린다.
  const cores=line.marks.map(m=>[m.box[0],Math.min(...m.glyphs.map(g=>g.y-rise(g))),m.box[2],m.box[3]]);
  lines.set(line.id,{canvas:c,marks:line.marks,box:[l,t,r,b],cores});
}
function remove(id){const v=lines.get(id);if(!v)return false;v.canvas.remove();lines.delete(id);return true}
function clear(){for(const id of [...lines.keys()])remove(id);ink.replaceChildren();quiet()}
addEventListener('message',e=>{
  const name=e.data?.port;if(!name)return;
  const p=ports[name]=e.ports[0];
  p.onmessage=({data:m})=>{
    if(m.size)fit(m.size);
    if(m.probe!==undefined){probe.hidden=!m.probe;if(m.probe){const [x,y,side]=m.probe.map(v=>v*ratio);Object.assign(probe.style,{left:x+'px',top:y+'px',width:side+'px',height:side+'px'})}return}
    if(m.clear){era=Math.max(era,m.era??era);clear();return}
    for(const id of m.veil||[]){const v=lines.get(id);if(v){v.canvas.hidden=true;v.canvas.style.animation='none';if(m.turn&&hover&&v.marks.some(k=>overlap(k.box,hover.box)))quiet()}}
    for(const id of m.show||[]){const v=lines.get(id);if(v)v.canvas.hidden=false}
    if(m.lines){
      if(!live||m.era<era)return;                     // 꺼졌거나 지난 차례의 글자
      if(m.era>era){clear();era=m.era}
      const off=(m.gone||[]).filter(remove),on=[];
      for(const line of m.lines){draw(line,m.sheer);const v=lines.get(line.id);if(v)on.push([line.id,[Math.min(v.box[0],line.box[0]),Math.min(v.box[1],line.box[1]),Math.max(v.box[2],line.box[2]),Math.max(v.box[3],line.box[3])],v.cores,v.canvas.hidden]);else off.push(line.id)}
      if(on.length||off.length)ports.eye?.postMessage({on,off,era});
      bichum.say('ink',{lines:lines.size,words:[...lines.values()].reduce((n,v)=>n+v.marks.length,0)});
    }
    if(m.veil||m.show||m.lines)point(spot);
    // 다 읽었는데 마우스 밑의 낱말이 다시 나오지 않았으면 뜻풀이를 닫는다
    if(m.done&&held&&overlap(m.done,hover.box))quiet();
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
/** 마우스가 색칠한 낱말 위에 머무르면 뜻을 보여 주고, 떠날 때까지 그대로 둔다 */
let hover=null,spot=null,dwell,held=null;               // hover: {key, box, mark} 지금 가리키는 낱말
function quiet(){clearTimeout(dwell);clearTimeout(held);held=null;hover=null;tip.hidden=true;if(opened){ports.eye?.postMessage({card:opened});opened=null}}
const key=m=>m.word.word+m.word.origin,within=(b,x,y,p)=>x>=b[0]-p&&x<=b[2]+p&&y>=b[1]-p&&y<=b[3]+p;
function under(x,y){for(const v of lines.values()){if(v.canvas.hidden)continue;const m=v.marks.find(m=>within(m.box,x,y,3));if(m)return m}}
function point(p){
  spot=p;
  if(!card||!p){if(hover)quiet();return}
  const x=p[0]/ratio,y=p[1]/ratio,found=under(x,y);
  if(hover){
    // 같은 낱말이 다시 그려졌을 뿐이면 뜻풀이를 그대로 둔다
    if(found&&key(found)===hover.key&&overlap(found.box,hover.box)){clearTimeout(held);held=null;hover.mark=found;hover.box=found.box;return}
    // 마우스는 그 자리인데 색만 잠깐 걷힌 때(다시 읽는 중)에는 기다린다
    if(!found&&within(hover.box,x,y,6)){held??=setTimeout(quiet,3000);return}
    quiet();
  }
  if(!found)return;
  hover={key:key(found),box:found.box,mark:found};
  dwell=setTimeout(()=>{if(hover)explain(hover.mark)},650);
}
/** 그림에서 색이 놓인 화소의 비율 (시험할 때만 쓴다) */
const filled=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>60;return +(n*4/d.length).toFixed(3)};
let toastTimer;
bichum.hear((name,value)=>{
  if(name==='live'){live=!!value;if(!live)clear()}
  else if(name==='point')point(value);
  else if(name==='card'){card=value;if(!card)quiet()}
  else if(name==='toast'){toast.textContent=value;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.hidden=true},1500)}
  else if(name==='report')bichum.say('report',{ratio,live,visible:document.visibilityState,lines:[...lines].map(([id,v])=>({id,box:v.box,hidden:v.canvas.hidden,words:v.marks.map(m=>m.word.word+':'+m.word.origin+(m.word.guess?'~':'')),spots:v.marks.map(m=>m.box),fill:filled(v.canvas)})),tip:tip.hidden?null:tip.textContent});
});
bichum.say('glass-ready');
