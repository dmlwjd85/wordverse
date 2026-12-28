const $=id=>document.getElementById(id);let now,waiting=false;
function show(s){
  now=s;
  $('status').textContent=s.failed?'글자를 읽지 못하고 있어요. 프로그램을 다시 켜 보세요.':s.blind?'화면을 받지 못하고 있어요. 녹화 프로그램을 끄거나 컴퓨터를 다시 켜 보세요.':!s.ready?'준비 중…':s.on?'켜짐 · 화면에 색을 입히는 중':'꺼짐 · 시계 옆에 머무르는 중';
  $('power').textContent=s.on?'끄기':'켜기';$('power').classList.toggle('on',s.on);
  $('whole').classList.toggle('now',!s.area);$('pick').classList.toggle('now',s.area);$('pick').textContent=s.area?'네모 다시 고르기':'네모로 고르기';
  for(const c of document.querySelectorAll('[data-set]'))c.checked=!!s[c.dataset.set];
  if(!waiting){$('key').textContent=s.keyName;$('keynote').textContent=s.keyOk?'':'다른 프로그램이 쓰고 있어요. 눌러서 바꿔 주세요.'}
  $('shareline').hidden=!s.hidable;$('version').textContent='비춤 필터 윈도우 '+s.version;
}
bichum.hear((name,value)=>{if(name==='state')show(value)});
bichum.ask('state').then(show);
$('power').onclick=()=>bichum.say('set',{name:'on',value:!now.on});
$('whole').onclick=()=>bichum.say('whole');$('pick').onclick=()=>bichum.say('pick');$('notice').onclick=()=>bichum.say('notice');
for(const c of document.querySelectorAll('[data-set]'))c.onchange=()=>bichum.say('set',{name:c.dataset.set,value:c.checked});
$('key').onclick=()=>{waiting=true;$('key').classList.add('wait');$('key').textContent='글쇠를 누르세요'};
addEventListener('keydown',e=>{
  if(!waiting)return;e.preventDefault();
  if(e.key==='Escape')return end();
  if(['Control','Alt','Shift','Meta'].includes(e.key))return;
  const k=/^Key[A-Z]$/.test(e.code)?e.code.slice(3):/^Digit\d$/.test(e.code)?e.code.slice(5):/^F\d+$/.test(e.code)?e.code:'';
  if(!k||!(e.ctrlKey||e.altKey)&&!/^F/.test(k)){$('keynote').textContent='Ctrl 이나 Alt 와 함께 눌러 주세요.';return}
  bichum.say('set',{name:'key',value:[e.ctrlKey&&'Control',e.altKey&&'Alt',e.shiftKey&&'Shift',k].filter(Boolean).join('+')});end();
});
function end(){waiting=false;$('key').classList.remove('wait');show(now)}
bichum.say('met');
