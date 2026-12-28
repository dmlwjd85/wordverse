// 화면에 떠 있는 동그란 단추. 누르면 켜고 끄고, 길게 누르거나 오른쪽을 누르면 차림표, 끌면 자리를 옮긴다.
const b=document.querySelector('button');let from,moved,hold;
const show=s=>{b.classList.toggle('on',s.on&&!s.failed);b.classList.toggle('wait',s.on&&!s.ready&&!s.failed);b.setAttribute('aria-pressed',s.on);b.title=(s.failed?'비춤이 멈췄어요. 설정에서 까닭을 볼 수 있어요.':s.on?'비춤 끄기':'비춤 켜기')+(s.key?' ('+s.key+')':'')};
bichum.hear((name,value)=>{if(name==='state')show(value)});
b.addEventListener('pointerdown',e=>{
  if(e.button)return;
  b.setPointerCapture(e.pointerId);from=[e.screenX,e.screenY];moved=false;
  hold=setTimeout(()=>{if(from&&!moved){from=null;bichum.say('menu')}},650);
});
b.addEventListener('pointermove',e=>{
  if(!from)return;
  if(!moved&&Math.hypot(e.screenX-from[0],e.screenY-from[1])<7)return;
  moved=true;clearTimeout(hold);bichum.say('drag');
});
b.addEventListener('pointerup',()=>{clearTimeout(hold);if(!from)return;from=null;bichum.say(moved?'drop':'tap')});
b.addEventListener('pointercancel',()=>{clearTimeout(hold);if(moved)bichum.say('drop');from=null});
b.addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(hold);from=null;bichum.say('menu')});
