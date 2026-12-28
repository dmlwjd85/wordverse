function startRoom(Bichum,notice,cloud){
const $=id=>document.getElementById(id)
const {analyze,profile,palette,part,choicesFor}=Bichum
$('credits').textContent=notice
const lessons=[
['수상','수상 스키 대회에서 수상했어요.'],
['시장','서울 시장은 전통 시장을 방문했어요.'],
['기상','오늘은 기상 후에 기상 예보를 확인했어요.'],
['사과','과일 가게에서 사과를 샀어요. 동생에게 진심으로 사과했어요.'],
['수면','수면 위에 달이 비쳐요. 충분한 수면을 취했어요.'],
['전기','도서관에서 위인 전기를 읽었어요. 발전소는 전기를 만들어요.'],
['사고','창의적인 사고로 교통 사고를 줄여요.'],
['검사','검사가 혈액 검사를 의뢰했어요.'],
['수도','서울은 우리나라의 수도다. 축구 수비가 튼튼하다. 경찰이 사건을 수사했다. 쌀 수요가 늘었다.'],
['수도','우리나라의 수도는 서울이에요. 수도에서 물이 나와요.'],
['유리','자연환경이 유리한 지역에 모여 살았다. 창문은 투명한 유리로 만들었다.'],
['인구밀도','인구 밀도는 인구수와 면적에 어떤 영향을 받나요?'],
['분자','분수의 분자는 가로선 위에 써요. 물 분자는 원자로 이루어져요.']]
function tag(el,n,text){let a=document.createElement(n);el.append(a);a.textContent=text;return a}
lessons.forEach(([name],i)=>$('sample').add(new Option(String(i+1).padStart(2,'0')+'　'+(i===8?'십색과 별':name),i)))
palette.forEach(c=>tag($('colors'),'i','').style.background=Bichum.finish.swatch(c))
let stage=0,sentence='',hits=[],sel=0,epoch=0,member=false
const session=new Map()
function load(str){
 sentence=str;stage=0;sel=0
 $('notice').textContent=''
 sync(true)
}
function draw(el,w,h,lit){
  Array.from(w).forEach((c,i)=>{const a=tag(el,'span',c);const info=part(c,h?.[i],h);if(lit&&info)Bichum.sense(a,info)})
}
function render(){
 const paper=$('paper'),msg=$('meaning');paper.replaceChildren();msg.replaceChildren()
 paper.style.fontSize=sentence.length>76?'clamp(24px,2.6vw,46px)':''
 let pos=0
 hits.forEach((v,i)=>{
  paper.append(sentence.slice(pos,v.start))
  const b=tag(paper,'button','')
  const color=new Map(v.at.map((a,k)=>[a,part(v.word[k],v.origin?.[k],v.origin)]))
  for(let j=v.start;j<v.end;j++){const glyph=tag(b,'span',sentence[j]);if(stage&&color.get(j))Bichum.sense(glyph,color.get(j))}
  b.className=stage&&sel===i?'focus':stage&&v.provisional?'weak':''
  b.onclick=()=>{sel=i;stage=Math.max(stage,1);render();if(sentence.length>70)$('meaning').scrollIntoView({block:'center'})}
  pos=v.end
 })
 paper.append(sentence.slice(pos))
 const v=hits[sel]
 $('edit').disabled=!v;$('reveal').disabled=!v
 if(!v)tag(msg,'span','뜻을 찾은 낱말이 없어요. 앞뒤 문장을 더 넣어 보세요.')
 else if(!stage)tag(msg,'span','어떤 낱말이 눈에 띄나요?')
 else if(stage===1){tag(msg,'span','밑줄 친 낱말은 어떤 뜻일까요?');tag(msg,'small','앞뒤에서 단서를 찾아보세요.')}
 else {
  const def=tag(msg,'strong','');draw(def,v.word,v.origin,true);def.append('　'+(v.gloss||'등록된 음절 뜻을 함께 읽어 보세요.'))
  const chips=tag(msg,'div','');chips.className='syll'
  Array.from(v.word).forEach((c,i)=>{const partData=part(c,v.origin?.[i],v.origin);if(!partData)return;const a=tag(chips,'span',partData.meaning+' ');Bichum.sense(tag(a,'b',c),partData)})
  tag(msg,'small',v.label|| (v.chosen?'선생님이 고른 뜻':v.provisional?'문맥에 따른 추천 · 다른 뜻도 확인해 보세요.':'비춤 사전에서 찾은 뜻'))
 }
 ;['plain','color','reveal'].forEach((id,i)=>$(id).setAttribute('aria-pressed',String(stage===i)))
}
function sample(i){if($('sample').length>lessons.length)$('sample').remove(lessons.length);$('sample').value=i;load(lessons[i][1])}
$('sample').onchange=e=>{if(+e.target.value<lessons.length)sample(+e.target.value)}
$('next').onclick=()=>sample((+$('sample').value+1)%lessons.length)
$('reset').onclick=()=>{$('text').value='';$('options').replaceChildren();session.clear();sample(0)}
$('custom').onclick=()=>{$('text').value=$('sample').value==lessons.length?sentence:'';$('write').showModal();$('text').focus()}
$('apply').onclick=()=>{const v=$('text').value.trim();if(!v)return;$('write').close();if($('sample').length===lessons.length)$('sample').add(new Option('내 문장',lessons.length));$('sample').value=lessons.length;load(v)}
$('write').onclose=()=>{
 $('text').value=''
 $('write').querySelector('h2').textContent='수업에 쓸 문장'
 $('write').querySelector('small').textContent='이름이나 개인 정보는 빼고, 수업 자료를 600자까지 입력하세요.'
}
$('edit').onclick=()=>{
 const v=hits[sel];if(!v)return
 $('undo').hidden=!['내가 고친 뜻','이 수업에서 고른 뜻'].includes(v.label)
 const list=$('options');list.replaceChildren()
 for(const {gloss,origin} of choicesFor(v.word)){
  const b=tag(list,'button','');draw(b,v.word,origin,true);b.append('　'+(gloss||Array.from(v.word).map((c,i)=>part(c,origin[i])?.meaning||c).join(' · ')))
  b.onclick=()=>{correct(v,{gloss,origin})}
 }
 $('pick').showModal()
}
$('guide').onclick=()=>$('help').showModal()
$('full').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{$('full').textContent='F11로 전체 화면'}}
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'전체 화면 닫기':'전체 화면'}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
;['plain','color','reveal'].forEach((k,i)=>$(k).onclick=()=>{stage=i;render()})
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.matches('select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return
 if(['1','2','3'].includes(e.key))$( ['plain','color','reveal'][+e.key-1] ).click()
 else if(hits.length&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();sel=(sel+(e.key==='ArrowRight'?1:-1)+hits.length)%hits.length;stage=Math.max(1,stage);render()}
})
// A temporary choice is scoped to this room. It never changes a different occurrence.
const slot=h=>JSON.stringify([sentence,h.start,h.word])
function sync(focus=false){
 const id=++epoch
 const current=analyze(sentence,false,{levels:[profile(sentence)],article:true,lesson:true,school:true})
 if(focus===true)sel=Math.max(0,current.findIndex(h=>h.word===lessons[+$('sample').value]?.[0]))
 const apply=values=>{
   if(id!==epoch)return
   hits=current.map((v,i)=>{
     const patch=session.get(slot(v))||values[i]
     return patch?{...v,...patch,chosen:true,provisional:false}:v
   })
   render()
 }
 apply([])
 if(cloud)Promise.all(current.map(v=>cloud.resolve(sentence,v))).then(apply).catch(()=>{$('notice').textContent='저장된 뜻을 확인하지 못했습니다.'})
}
function correct(hit,option){
 const localUndo=!option&&hit.label==='이 수업에서 고른 뜻'
 $('pick').close()
 stage=2
 const key=slot(hit)
 if(option)session.set(key,{...option,label:'이 수업에서 고른 뜻'})
 else session.delete(key)
 sync()
 if(localUndo||!member||!cloud||option&&!$('cloudsave').checked){
   $('notice').textContent='이 수업에서만 적용했습니다.'
   return
 }
 $('notice').textContent='저장 중…'
 cloud.save(sentence,hit,option).then(()=>{
   session.delete(key)
   $('notice').textContent=option?'내 계정에 저장하고 검수를 요청했습니다.':'내 수정과 검수 요청을 지웠습니다.'
   sync()
 }).catch(()=>{$('notice').textContent='계정 저장 실패 · 연결과 로그인을 확인하고 다시 선택하세요.'})
}
$('undo').onclick=()=>correct(hits[sel])
function clip(t,h){
 const a=t.slice(0,h.start).split(/[.?!。！？\n]/).pop().trimStart()
 const b=t.slice(h.end).match(/^[^.?!。！？\n]*[.?!。！？]?/)[0]
 return [(a.length>60?'…':'')+a.slice(-60),t.slice(h.start,h.end),b.slice(0,64)+(b.length>64?'…':'')]
}
function gloss(v){return (v.gloss||'').trim().replace(/[.]$/,'')}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const fallback=['수면','시장','지도','기상','수도','수상','전기','부상','사과'].flatMap(w=>choicesFor(w).slice(0,2))
function quiz(){
 const used=new Set()
 const deck=[...hits.slice(sel),...hits.slice(0,sel)].filter(h=>{
   if(!h.origin||!gloss(h)||used.has(h.word+h.origin+gloss(h))||h.provisional)return false
   used.add(h.word+h.origin+gloss(h));return true
 }).slice(0,5)
 if(!deck.length || hits[sel]?.provisional){
   $('notice').textContent=hits.length?'추천한 뜻을 먼저 확인해 주세요. 고른 뒤 다시 퀴즈를 누르세요.':'한자어가 있는 문장을 넣어 주세요.'
   if(hits.length)$('edit').click()
   return
 }
 let n=0,score=0
 const source=sentence
 function next(){
   const h=deck[n],right=gloss(h),box=$('answers'),q=$('question')
   const [left,target,tail]=clip(source,h)
   $('quiz').querySelector('h2').hidden=false
   $('number').textContent='낱말 퀴즈　'+(n+1)+' / '+deck.length
   q.replaceChildren(left);tag(q,'mark',target);q.append(tail)
   box.replaceChildren()
   $('advance').hidden=true
   $('show').hidden=false
   $('feedback').textContent='문장에서 뜻을 짐작해 보세요.'
   const similar=choicesFor(h.word).filter(v=>v.origin!==h.origin||h.word==='분자')
   const pool=[...similar,...deck.filter(v=>v.word!==h.word),...fallback].map(gloss)
   const wrong=[...new Set(pool)].filter(v=>v && v!==right && v.length<72 && !right.includes(v) && !v.includes(right) && !v.includes(h.word)).slice(0,2)
   let clean=true,done=false
   function reveal(teacher){
     if(done)return
     done=true
     if(clean&&!teacher)score++
     for(const b of box.children){b.disabled=true;if(b.dataset.index===String(options.indexOf(right)))b.className='correct'}
     const text=$('feedback')
     text.replaceChildren(teacher?'정답 공개　':'맞았어요!　')
     draw(text,h.word,h.origin,true);text.append(' · '+right)
     $('show').hidden=true
     $('advance').hidden=false
     $('advance').textContent=n===deck.length-1?'결과 보기':'다음 문제 ›'
   }
   const options=shuffle([right,...wrong])
   options.forEach((label,i)=>{
     const b=tag(box,'button','');b.dataset.index=i
     tag(b,'b',String(i+1).padStart(2,'0'));tag(b,'span',label)
     b.onclick=()=>{
       if(done)return
       if(label===right)return reveal(false)
       clean=false;b.className='wrong';b.disabled=true
       $('feedback').textContent='다시 읽어 보세요. 앞뒤 말과 어울리는 뜻은 무엇일까요?'
     }
   })
   $('show').onclick=()=>reveal(true)
   $('advance').onclick=()=>{
     if(++n<deck.length)return next()
     $('quiz').querySelector('h2').hidden=true
     $('number').textContent='퀴즈 마침'
     q.textContent='첫 시도에 맞힌 문제　'+score+' / '+deck.length
     box.replaceChildren()
     $('feedback').textContent='어떤 말이 단서였는지 설명해 볼까요?'
     $('advance').textContent='문장으로 돌아가기'
     $('advance').onclick=()=>$('quiz').close()
   }
 }
 next();$('quiz').showModal()
}
$('ask').onclick=quiz
// Sentences and intended senses are paired explicitly. Never let a frequency guess become a comparison key.
const pairs=[
 ['수상','水上','강에서 수상 스키를 탔어요.','受賞','글쓰기 대회에서 수상했어요.'],
 ['수도','首都','우리나라의 수도는 서울이에요.','水道','수도를 틀자 물이 나왔어요.'],
 ['기상','起床','아침 여섯 시에 기상했어요.','氣象','비가 올지 기상 예보를 봐요.'],
 ['시장','市長','시장이 시청에서 회의를 열었어요.','市場','시장에서 채소를 샀어요.'],
 ['사과','沙果','잘 익은 사과를 깎았어요.','謝過','잘못을 인정하고 사과했어요.'],
 ['수면','水面','잔잔한 수면에 달이 비쳐요.','睡眠','건강하려면 충분한 수면이 필요해요.'],
 ['전기','傳記','위인의 전기를 읽었어요.','電氣','전기가 흐르면 전구가 켜져요.'],
 ['사고','思考','새로운 생각에는 창의적 사고가 필요해요.','事故','횡단보도에서 교통 사고가 났어요.'],
 ['검사','檢事','검사가 법정에서 질문했어요.','檢査','병원에서 혈액 검사를 받았어요.'],
 ['유리','有利','자연환경이 유리한 지역에 모여 살았어요.','琉璃','창문은 투명한 유리로 만들었어요.'],
 ['유리','有利','연습을 많이 한 쪽이 유리해요.','遊離','현실과 유리된 계획을 다시 짰어요.'],
 ['분자','分子','분수의 분자는 가로선 위에 써요.','分子','물 분자는 원자로 이루어져요.'],
 ['부상','負傷','경기 중에 팔에 부상을 입었어요.','浮上','잠수함이 물 위로 부상했어요.'],
 ['지도','地圖','지도에서 우리 학교를 찾아요.','指導','선생님의 지도를 받아 연습해요.'],
 ['주식','主食','우리 가족은 쌀을 주식으로 먹어요.','株式','회사의 주식을 샀어요.'],
 ['사료','史料','옛 기록은 역사를 연구하는 사료예요.','飼料','농장에서 소에게 사료를 주었어요.'],
 ['지방','地方','남부 지방에 비가 왔어요.','脂肪','견과류에는 지방이 들어 있어요.'],
 ['수입','收入','우리 집의 수입과 지출을 적어요.','輸入','외국에서 과일을 수입했어요.']
]
function compare(){
 const select=$('pairselect')
 select.replaceChildren()
 const cards=[]
 function add(title,a,b){
   if(!a||!b||!gloss(a)||!gloss(b)||gloss(a)===gloss(b))return
   select.add(new Option(title,cards.length))
   cards.push([a,b])
 }
 const chosen=hits[sel]
 if(chosen && !chosen.provisional){
   const other=hits.find(v=>v.word===chosen.word && gloss(v)!==gloss(chosen) && !v.provisional)
   if(other)add(chosen.word+' · 지금 문장',... [chosen,other].map(h=>({...h,parts:clip(sentence,h)})))
 }
 for(const [w,x,a,y,b] of [...pairs].sort((a,b)=>Number(b[0]===chosen?.word)-Number(a[0]===chosen?.word))){
   const options=choicesFor(w)
   function make(t,o,i){
     const pos=t.indexOf(w),v=options.find(u=>u.origin===o && (w!=='분자'||u.gloss.includes(i?'물질':'분수')))
     if(!v||pos<0)return null
     return {...v,word:w,parts:[t.slice(0,pos),w,t.slice(pos+w.length)]}
   }
   add(w+(w==='유리'?(y==='琉璃'?' · 창문':' · 현실'):''),make(a,x,0),make(b,y,1))
 }
 function show(lit){
   const body=$('pairbody')
   body.replaceChildren()
   cards[select.selectedIndex].forEach((v,i)=>{
     const block=tag(body,'article','')
     tag(block,'small',i?'두 번째 문장':'첫 번째 문장')
     const p=tag(block,'p',v.parts[0])
     const target=tag(p,'b','');draw(target,v.word,v.origin,lit);p.append(v.parts[2])
     tag(block,'div',lit?gloss(v):'어떤 말이 단서일까요?')
   })
   $('contrast').textContent=lit?'다시 가리기':'색과 뜻 함께 보기'
   $('contrast').onclick=()=>show(!lit)
 }
 select.onchange=()=>show(false)
 show(false);$('pair').showModal()
}
$('compare').onclick=compare
async function moderate(){
 const list=$('queue')
 if(!$('reviews').open)$('reviews').showModal()
 list.textContent='검수 요청을 확인하고 있습니다.'
 try{
   const rows=await cloud.review()
   if(!$('reviews').open)return
   list.textContent=rows.length?'':'검수 요청이 없습니다.'
   for(const {key,e,gloss,published} of rows){
     const row=tag(list,'div','');row.className='decision'
     tag(row,'small',(published?'적용 중':'검수 대기')+' · 단서 '+(e.clue||'없음')+' · '+key.slice(0,7))
     tag(row,'p',e.word+' ('+e.origin+')　'+gloss)
     for(const [action,title] of published?[['withdraw','적용 철회']]:[['approve','승인'],['reject','반려']]){
       const b=tag(row,'button',title)
       b.onclick=async()=>{
         for(const item of row.querySelectorAll('button'))item.disabled=true
         try{await cloud.decide(key,e,action);await moderate()}
         catch{tag(row,'p','처리하지 못했습니다. 다시 열어 확인하세요.')}
       }
     }
   }
 }catch{list.textContent='검수함을 불러올 수 없습니다. 관리자 로그인과 연결을 확인하세요.'}
}
$('moderate').onclick=moderate
function receive(text,check=false){
 if(typeof text!=='string'||!text.trim())return
 $('text').value=text.slice(0,600)
 if(check){
   $('write').querySelector('h2').textContent='인식한 문장을 확인해 주세요'
   $('write').querySelector('small').textContent='숫자·단위와 띄어쓰기는 원문과 다를 수 있어요. 학생 이름이나 개인 정보는 빼고, 수업에 쓸 문장만 남겨 주세요. 앞 600자까지 표시합니다.'
   $('write').showModal()
   return
 }
 $('apply').click()
 $('text').value=''
 if(text.length>600)$('notice').textContent='앞 600자만 가져왔습니다.'
}
sample(0)
if(cloud){
 $('login').href=new URL('login',location.href).href
 cloud.watch(sync,(label,connected,admin)=>{
   if(member&&!connected){session.clear();$('notice').textContent='';$('pick').close();$('quiz').close();$('pair').close()}
   member=connected
   if(!admin){$('reviews').close();$('queue').replaceChildren()}
   $('status').textContent=label
   $('login').hidden=member
   $('moderate').hidden=!admin
   $('savefield').hidden=!member
   $('explain').textContent=member?'검수 전에는 내 계정에만 적용됩니다. 승인 후에는 같은 문장을 읽는 사람에게도 적용됩니다.':'로그인 전에는 이 수업에서만 적용됩니다.'
 })
}else{
 $('explain').textContent='이 창에서만 적용됩니다. 다른 기기에도 저장하려면 계정 연동 수업판에서 고르세요.'
 $('online').hidden=false
 $('online').onclick=()=>{
   const target='https://bichum.net'
   const child=window.open(target+'/picbook/?study=classroom')
   if(!child){$('notice').textContent='팝업을 허용하고 다시 눌러 주세요.';return}
   const send=event=>{
     if(event.source!==child||event.origin!==target||event.data!=='bichum-room-ready')return
     child.postMessage({type:'bichum-lesson',text:sentence},target)
     removeEventListener('message',send)
   }
   addEventListener('message',send)
   setTimeout(()=>removeEventListener('message',send),30000)
 }
}
return receive
}

const receiveLesson=startRoom(Bichum,"비춤 사전 · 교과 어휘 자료 1판\n\n대한민국 교육부 고시 제2022-33호 및 국가교육위원회 고시 제2024-3호 관련 성취기준\n국가교육과정정보센터 https://ncic.re.kr\n구조화 자료 greatsong, k-curriculum-2022\nhttps://github.com/greatsong/k-curriculum-2022/tree/817c725d96c68eb8afa33d6ac295b0eb3b7fb3f0\n데이터베이스 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n성취기준과 해설·적용상의 고려 사항에서 명사와 복합어를 추출해 학교급, 교과군, 과목과 연결함.\n학교급이 비어 있는 1,993건은 전문으로 별도 분류함.\n\n국립국어원 표준국어대사전 및 한국어기초사전 2019년 공개 XML 자료\nhttps://stdict.korean.go.kr/  https://krdict.korean.go.kr/\nhttps://github.com/spellcheck-ko/korean-dict-nikl-stdict\nhttps://github.com/spellcheck-ko/korean-dict-nikl-krdict\n한자 표기, 항목 번호, 분야, 뜻풀이 일부를 선별하고 이체자 통일 및 일부 요약·수정을 거침.\n해당 사전 자료와 가공한 교과 어휘 데이터는 저작자표시-동일조건변경허락 2.0 대한민국 조건으로 이용할 수 있습니다.\nhttps://creativecommons.org/licenses/by-sa/2.0/kr/\n저작자의 보증이나 공식 검정을 의미하지 않습니다.\n\n초등 교과서·수업 자료는 확인 가능한 텍스트에서 낱말의 표기 여부만 추출함.\n한글 표기 출현은 특정 한자·뜻의 출현을 확정하지 않습니다. 보충 어휘도 별도로 포함합니다.\n빈도 및 십색 등급은 기존 표준 사전의 통계와 확정값을 유지합니다.\n공개 앱용으로 한자음별 확정 여부를 대조하고, 미확정 글자와 원문 위치 및 식별자를 제외했습니다.\n\n연어 사전은 국립국어원 한국어기초사전의 구 단위 용례에서 앞뒤 낱말을 추출하고,\n일부 표현을 보충하여 생성했습니다. 뜻풀이를 선별하고 지명과 한자 표기를 일부\n정리했습니다. 이 가공 자료에도 위 CC BY-SA 2.0 대한민국 조건이 적용됩니다.\n문장 분석은 기기에서 처리하며 문맥 단서는 자동 추천입니다.\n\n비춤 언어 엔진 2.1 실험판\n국립국어원 한국어기초사전·표준국어대사전·우리말샘의 표제어, 예문과 뜻풀이를\n가공해 주변 표현의 빈도와 유사도, 뜻별 추천 순위를 계산했습니다.\nhttps://krdict.korean.go.kr/ · https://stdict.korean.go.kr/ · https://opendict.korean.go.kr/\n2026년 자료 배포본 spellcheck-ko/korean-dict-nikl\nhttps://github.com/spellcheck-ko/korean-dict-nikl/tree/42c0d01889f34536e9cf94fe57f62bd2055b1bde\nCC BY-SA 2.0 대한민국 · https://creativecommons.org/licenses/by-sa/2.0/kr/\n국립국어원 「국어 사용 빈도 조사 2」(2005) 명사 출현 빈도 참고\nhttps://www.korean.go.kr/front/reportData/reportDataView.do?mn_id=207&report_seq=1\n한국어 위키백과 기여자 · 2025-06-11 덤프 · Chang-Su/ko-wiki-250611\nhttps://ko.wikipedia.org/ · https://creativecommons.org/licenses/by-sa/4.0/\n위 자료에서 가공한 추천 모델은 CC BY-SA 4.0으로 제공합니다.\n추천 모델에는 원문 전체와 사용자의 입력을 저장하지 않습니다.\n생활·경제 보충 어휘는 국립국어원 표준국어대사전의 한자 표기와 의미를 참고해 문맥 단서와 풀이를 별도로 작성했습니다.\n\n일반 어휘 확장 자료\n국립국어원 한국어기초사전과 표준국어대사전의 위 2026년 배포본에서 명사, 한자, 뜻풀이와 구 단서를 선별하고 글자 대응과 일부 풀이를 정리했습니다. 대명사·활용형은 본문 오인식 방지에 이용했습니다. 국어 사용 빈도 조사 2의 표기별 빈도를 선별 및 정렬에 참고했습니다. 가공한 사전은 CC BY-SA 2.0 대한민국으로 제공합니다.\nhttps://creativecommons.org/licenses/by-sa/2.0/kr/\n일반 어휘는 교과서 수록 여부를 확인한 목록이 아닙니다. 검색 전용 낱말을 포함하며 뜻과 색의 추천은 문맥에 따라 틀릴 수 있습니다.\n\n비춤 사전 2.2 실험판 · 문맥 추천\nKLUE 벤치마크 저자 및 연합뉴스 제목 자료 YNAT v1.1의 학습 분할에서\n주제별 낱말 통계를 추출했습니다. 개발 분할은 점검에만 사용했습니다.\nhttps://github.com/KLUE-benchmark/KLUE/tree/3efd98708a40ff49251fddde35453f8fbb11f536/klue_benchmark/ynat-v1.1\n한국어 위키백과 기여자 · 2025-06-11 덤프 · Chang-Su/ko-wiki-250611\nhttps://huggingface.co/datasets/Chang-Su/ko-wiki-250611/tree/948314f88dc5beefbb8191495fce2e8e6f37577a\nhttps://ko.wikipedia.org/ · 위의 국립국어원 사전과 기존 추천 자료를 함께 참조했습니다.\n본문에서 낱말과 자주 어울리는 표현을 추출하고, 주제 및 후보 우선순위 규칙을 추가했습니다.\n이 가공 통계는 CC BY-SA 4.0으로 제공합니다. https://creativecommons.org/licenses/by-sa/4.0/\n일부 용례는 주변 단서로 자동 추정했습니다. 직접 한자를 대조한 사례와 구별합니다.\n화면에서 얻은 단서는 기기에서만 처리하며 추천 모델에 추가 학습하지 않습니다.\n\n비춤 사전 2.4 실험판 · 검색과 풀이 보강\n표준국어대사전 2026년 공개 XML에서 표기와 한자를 대조하여 일부 전문 용어와 첫 번째 뜻풀이의 첫 문장을 가공했습니다. 위의 국립국어원 출처 및 CC BY-SA 2.0 대한민국 조건을 따릅니다. 한국어 위키백과 기반의 기존 문맥 자료에서 낱말이 등장하는 횟수를 참고했습니다. 위키백과 원문을 배포하지 않습니다. 이 집계에는 위의 CC BY-SA 4.0 조건이 적용됩니다.\n교육과정 자료의 출현 표기는 해당 한자나 뜻의 교육부 검정을 의미하지 않습니다. 보충 설명과 추천은 비춤에서 작성했습니다. 자동 선별한 자료는 오류가 있을 수 있습니다. 검색 전용 낱말은 직접 입력하여 확인할 수 있습니다.\n\n비춤 렌즈 한글 문자 인식\nTesseract.js · Tesseract.js Core · Tesseract 한국어 학습 자료\nhttps://github.com/naptha/tesseract.js · https://github.com/tesseract-ocr/tessdata_fast\nApache License 2.0 · https://www.apache.org/licenses/LICENSE-2.0\n사진은 기기에서만 처리하며 서버로 보내거나 사전에 저장하지 않습니다.\n\n비춤 사전 2.4.1 · 뜻풀이 보완\n국립국어원 우리말샘 및 표준국어대사전 공개 데이터와 누리집의 한자, 뜻과 전문 분야를 대조했습니다. https://opendict.korean.go.kr/ · https://stdict.korean.go.kr/\n원문 일치 항목은 첫 뜻 발췌, 쉬운 풀이, 수식 및 이체자 정리를 거쳤습니다. 가공한 사전은 CC BY-SA 2.0 대한민국 조건으로 제공합니다. https://creativecommons.org/licenses/by-sa/2.0/kr/\n한글 표제어만 일치할 때는 교육과정 용례, 관련 용어와 분야 자료도 살폈습니다. 교과 복합어와 설명은 비춤의 보충 자료로, 국립국어원의 공식 검수나 승인과 구분합니다. 확인하지 못한 한자 표기는 기존에 확인된 뜻으로 통합하거나 교과 용례에 맞게 교정했습니다.\n")
const lessonId=location.hash.slice(1)
if(lessonId){
  history.replaceState(null,'',location.pathname)
  chrome.runtime.sendMessage({to:'bichum-consume',id:lessonId}).then(text=>{
    if(text===null)document.getElementById('notice').textContent='화면 전달 시간이 지났습니다. 수업 화면에서 다시 열어 주세요.'
    else receiveLesson(text,true)
  })
}
