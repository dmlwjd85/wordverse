const box=document.querySelector('div');let from;
const rect=e=>[Math.min(from[0],e.clientX),Math.min(from[1],e.clientY),Math.max(from[0],e.clientX),Math.max(from[1],e.clientY)];
addEventListener('pointerdown',e=>{if(e.button){bichum.say('picked',null);return}from=[e.clientX,e.clientY];document.body.setPointerCapture(e.pointerId)});
addEventListener('pointermove',e=>{if(!from)return;const [l,t,r,b]=rect(e);Object.assign(box.style,{display:'block',left:l+'px',top:t+'px',width:r-l+'px',height:b-t+'px'});document.body.style.background='transparent'});
addEventListener('pointerup',e=>{if(!from)return;const r=rect(e);from=null;bichum.say('picked',r[2]-r[0]>60&&r[3]-r[1]>30?r:null)});
addEventListener('keydown',e=>{if(e.key==='Escape')bichum.say('picked',null)});
