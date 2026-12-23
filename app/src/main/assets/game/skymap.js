// Edges are approved word + origin keys. Never save OCR strings, coordinates or images.
window.StarMap=(()=>{
  const byRoot=new Map();
  const pageSize=6;
  let focus='',page=0,selected=null;
  const ids=r=>[...r.w].map((ch,i)=>ch+r.h[i]);
  const known=id=>linksFor(id).filter(k=>keys.has(k));
  const randomFrom=list=>list[Math.floor(Math.random()*list.length)];
  const curated={
    '수중:水中':['물고기가 헤엄치는 ','을 들여다봤어.','물속으로 쏙 들어갔어.'],
    '수면:水面':['바람이 불자 호수의 ','이 흔들렸어.','물 위에 작은 물결이 일어.'],
    '수력:水力':['흐르는 물의 힘을 ','이라고 해.','댐에서 물로 전기를 만들지.'],
    '수조:水槽':['금붕어가 사는 ','에 물을 채웠어.','물을 담는 곳이야.'],
    '수도:水道':['추운 날 ','가 얼어 버렸어.','수도꼭지를 틀어도 안 나와.'],
    '수영장:水泳場':['튜브를 들고 ','으로 달려갔어.','어디에서 헤엄을 치지?'],
    '수평선:水平線':['바다와 하늘이 만나는 ','이 보여.','바닷물이 어디까지 펼쳐졌지?'],
    '생수:生水':['목이 말라 ','를 한 모금 마셨어.','시원하고 맑아.']
  };
  // An incomplete origin gets one confirmed syllable. Do not infer
  // any of its neighbours or grant additional links for repetitions.
  const isSample=(id,k)=>!HunterGate.roster[id][3]&&D.symbols[id][3]===k;
  function labelFor(id,k){
    if(!isSample(id,k))return word(keys.get(k));
    const [,example,at]=HunterGate.roster[id];
    return esc(example.slice(0,at))+'<b style="color:'+toneOf(id)+'">'+esc(id[0])+'</b>'+esc(example.slice(at+1));
  }
  function setup(){
    byRoot.clear();
    for(const [key,r] of keys){
      if(r.w.length<2 || r.w.length!==r.h.length || !ids(r).every(id=>D.symbols[id]))continue;
      for(const id of new Set(ids(r))){
        if(!byRoot.has(id))byRoot.set(id,[]);
        byRoot.get(id).push(key);
      }
    }
    for(const id of Object.keys(HunterGate.roster)){
      const k=D.symbols[id][3];
      if(isSample(id,k)&&keys.has(k)&&!byRoot.has(id))byRoot.set(id,[k]);
    }
    for(const [id,list] of byRoot){
      const preferred=[...awards.filter(a=>a[0]===id).map(a=>a[2]),...(variants[id]||[]).map(a=>a[0]),...Object.keys(curated).filter(k=>curated[k])];
      const weight=k=>preferred.includes(k)?preferred.indexOf(k)-100:keys.get(k).d[2];
      list.sort((a,b)=>weight(a)-weight(b));
    }
  }
  function fresh(id){
    const taken=new Set(known(id));
    const left=(byRoot.get(id)||[]).filter(k=>!taken.has(k));
    return randomFrom(left.slice(0,5));
  }
  function context(id,k){
    const r=keys.get(k), pos=ids(r).indexOf(id);
    if(pos<0)return;
    if(isSample(id,k)){
      const [,example,at]=HunterGate.roster[id];
      return [k,pos,example.slice(0,at),example.slice(at+1),easy[id]];
    }
    const a=awards.find(a=>a[0]===id&&a[2]===k);
    if(a)return [k,pos,a[4],a[5],a[7]];
    const v=variants[id]?.find(t=>t[0]===k);
    if(v)return v;
    if(curated[k])return [k,pos,...curated[k]];
    const gloss=r.g||easy[id];
    return [k,pos,'',' · '+(gloss.length>35?gloss.slice(0,33)+'…':gloss),easy[id]];
  }
  function variant(id,n){
    if(n<1+(variants[id]?.length||0))return;
    const k=fresh(id);return k&&context(id,k);
  }
  function next(id){
    if(!stats(id).count)return false;
    const k=fresh(id);if(!k)return false;
    const [,i,a,b]=context(id,k);
    selectEncounter(fromWord(keys.get(k),i,a,b));return true;
  }
  function start(id,k){
    if(!keys.has(k)||!ids(keys.get(k)).includes(id))return;
    const [,i,a,b,hint]=context(id,k);
    $('#pop').close();
    document.body.classList.remove('inLens');
    const item=fromWord(keys.get(k),i,a,b);item[7]=hint;
    selectEncounter(item, true);enterFight();render();centerLake();
  }
  const button=(act,value,label,cls='')=>'<button type="button" class="'+cls+'" data-pixel="'+act+'" data-value="'+esc(String(value))+'">'+label+'</button>';
  const mini=id=>'<a class="jamLink" href="rhythm.html?game=random&pair='+encodeURIComponent(id)+'">♫ 무작위</a>';
  const links=id=>button('orbit',id,'✧ 별자리')+mini(id);
  const card=id=>{
    const n=known(id).length;
    const level=stats(id).level;
    return '<div class="astroCard">'+button('readPair',id,'▷ 뜻음 듣기')+button('orbit',id,'✧ 연결 '+n+'개')+mini(id)+'</div>'+
      (level<3?'<div class="evolve">'+picture(id,level+1)+'<span>다음 그림까지 '+(stats(id).next-stats(id).points)+'점</span></div>':'')+
      (n?'<p>낱말 보너스 +'+stats(id).linkBonus+'점'+(n>=5?' · 별빛 테두리 획득!':'')+'</p>':'')+
      (known(id).includes('수중:水中')&&id==='중中'?'<p>수중은 물속이야. 여기서 중은 ‘속’을 뜻해.</p>':'');
  };
  function entry(){
    const id=[...bag.keys()].pop()||'수水';
    return '<div class="chartEntry">'+button('orbit',id,'✧ 낱말 별자리')+button('journey',id,'탐험 의뢰')+'</div>';
  }
  function draw(){
    const id=focus, owned=known(id), all=byRoot.get(id)||[];
    const pool=[...new Set([...owned,...all])],total=Math.max(1,Math.ceil(pool.length/pageSize));
    page=Math.min(total-1,Math.max(0,page));
    const slice=pool.slice(page*pageSize,(page+1)*pageSize);
    const points=[[50,12],[82,31],[82,69],[50,88],[18,69],[18,31]];
    const lines=[],nodes=[];
    slice.forEach((k,i)=>{
      const r=keys.get(k),got=owned.includes(k);
      const [x,y]=points[Math.floor(i*6/slice.length)];
      lines.push('<line x1="50" y1="50" x2="'+x+'" y2="'+y+'" class="'+(got?'lit':'')+'"/>');
      const label= r.w.length<=4?labelFor(id,k):esc(r.w.slice(0,3))+'…';
      nodes.push('<button data-pixel="branch" data-value="'+esc(k)+'" style="left:'+x+'%;top:'+y+'%;animation-delay:'+i*60+'ms" class="planet '+(got?'lit':'')+(selected===k?' chosen':'')+'">'+(got?'✦ ':'')+label+'</button>');
    });
    let detail='<p>낱말을 누르면 이어지는 뜻별을 만날 수 있어.</p>';
    if(selected&&pool.includes(selected)){
      const r=keys.get(selected);
      detail='<div class="branchDetail"><b>'+labelFor(id,selected)+'</b>　'+esc(r.g||'')+'<div class="rootPaths">'+[...new Set(ids(r))].filter(root=>root!==id).map(root=>button('branchRoot',root,titleFor(root)+' 별자리 →')).join('')+'</div>'+
       button('follow',id,HunterGate.can(id)?(owned.includes(selected)?'다시 포획하기':'이 낱말에서 잡기'):'🔒 필요한 자격증 보기','pathGo')+'</div>';
    }
    if(!pool.length){
      const [,example,at]=HunterGate.roster[id];
      const label=esc(example.slice(0,at))+'<b style="color:'+toneOf(id)+'">'+esc(id[0])+'</b>'+esc(example.slice(at+1));
      detail='<div class="branchDetail">'+label+' · '+esc(easy[id])+button('practiceRoot',id,'이 뜻별 만나기','pathGo')+mini(id)+'</div>';
    }
    showModal('낱말 별자리','<div class="starChart"><div class="chartInfo"><b>'+titleFor(id)+'</b><span>'+(pool.length?'연결 '+owned.length+' / '+pool.length:'대표 낱말')+'</span></div>'+
      '<div class="nightMap"><svg viewBox="0 0 100 100" preserveAspectRatio="none">'+lines.join('')+'</svg>'+nodes.join('')+
      '<button data-pixel="slot" data-value="'+esc(id)+'" class="hub" style="--t:'+toneOf(id)+'">'+esc(id[0])+'</button></div>'+
      (total>1?'<div class="turnPage">'+button('orbitPage',-1,'‹ 이전')+'<span>'+(page+1)+' / '+total+'</span>'+button('orbitPage',1,'다음 ›')+'</div>':'')+
      detail+(pool.length>1?'<small>두 번째 낱말부터 새 연결마다 +2점</small>':'')+
      '<div class="chartEntry">'+button('journey',id,'탐험 의뢰')+button('bag',id,'도감으로')+'</div></div>');
  }
  function show(id){
    if(!D.symbols[id])return;
    focus=id;page=0;selected=null;draw();
  }
  const skins=[['lake','별빛 호수'],['shoot','별똥별 밤'],['cloud','구름 성'],['deep','바닷속'],['gold','황금 서재']];
  function tasks(){
    const roots=[...bag.keys()];
    const most=Math.max(0,...roots.map(i=>known(i).length));
    const trinity=['수水','중中','영泳'].filter(id=>bag.has(id)).length;
    return [['첫 별을 가방에 담기',roots.length,1],['같은 뜻을 세 낱말에서 잡기',most,3],
      ['다른 뜻별 다섯 개 모으기',roots.length,5],['물 수 · 가운데 중 · 헤엄칠 영 모으기',trinity,3],['한 뜻으로 열 낱말 잇기',most,10]];
  }
  function restore(){
    const target=HunterGate.dataStore().getItem('ch.sky.'+HunterGate.suffix())||'lake';
    document.body.dataset.skin=skins.some(x=>x[0]===target)?target:'lake';
    const best=HunterGate.dataStore().getItem('ch.fish.'+HunterGate.suffix());
    bestRun=Math.max(0,Math.min(5,Number(best??get('comets',0))||0));
    const saved=HunterGate.dataStore().getItem('ch.curtain.'+HunterGate.suffix());
    skyLit=bestRun>=3&&(saved===null?get('aurora',true):saved==='true');
  }
  function curtain(on){HunterGate.dataStore().setItem('ch.curtain.'+HunterGate.suffix(),String(on))}
  function fish(n){HunterGate.dataStore().setItem('ch.fish.'+HunterGate.suffix(),String(n))}
  function journey(){
    const goals=tasks();
    const labels=skins.map(([k,title],i)=>{
      const [name,n,total]=goals[i];
      const ok=i===0||n>=total,active=document.body.dataset.skin===k;
      return '<div class="mission"><strong>'+title+'</strong><small>'+name+' · '+Math.min(total,n)+'/'+total+'</small>'+
      (ok?button('theme',i,active?'사용 중':'적용',active?'chosen':''):'<span>🔒</span>')+'</div>';
    }).join('');
    showModal('탐험 의뢰','<div class="starChart"><p>의뢰를 완성하면 호수의 하늘이 바뀌어.</p>'+labels+'<p>같은 뜻별에 낱말 5개를 연결하면 별빛 테두리가 생겨.</p>'+
    button('orbit',focus||'수水','별자리 보기','pathGo')+'</div>');
  }
  function handle(act,v){
    switch(act){
      case 'orbit':show(v);break;
      case 'orbitPage':page+=Number(v);selected=null;draw();break;
      case 'branch':selected=v;draw();break;
      case 'branchRoot':{
        if(!selected||!keys.has(selected)||!ids(keys.get(selected)).includes(v))break;
        const pool=[...new Set([...known(v),...(byRoot.get(v)||[])])];
        focus=v;page=Math.floor(pool.indexOf(selected)/pageSize);draw();break;
      }
      case 'practiceRoot':
        if(v!==focus)break;
        $('#pop').close();document.body.classList.remove('inLens');
        chooseStar(v);enterFight();render();centerLake();break;
      case 'follow':if(selected)start(focus,selected);break;
      case 'journey':focus=v;journey();break;
      case 'theme':{
        const t=tasks()[v];if(!t||(+v!==0&&t[1]<t[2]))break;
        HunterGate.dataStore().setItem('ch.sky.'+HunterGate.suffix(),skins[v][0]);restore();journey();break;
      }
      case 'readPair':speak(v);break;
      default:return false;
    }
    return true;
  }
  function speak(id){
    if(effect.sound&&!inLibrary())HunterVoice.read([D.symbols[id][0],id[0]]);
    else say('소리가 꺼져 있어. 설정에서 켤 수 있어.');
  }
  return {isSample,curtain,setup,entry,show,handle,restore,card,links,variant,next,fish,speak};
})();
