import { curriculum, exam, grade, question, shuffled, type Attempt, type HunterSummary } from './hunter';
import { eligible, milestone, names, rankName, ranks, remaining, requirements, tones, years } from './hunterRules';
import { streak } from './studyVisits';
import type { Reader } from './hunterDesk';
import type { Log } from './expedition';

export function openSchool(dialog:HTMLDialogElement,reader:Reader|undefined,log:Log){
  function element(parent:HTMLElement,tag:string,cls:string,text=''){
    const node=document.createElement(tag);
    node.className=cls;node.textContent=text;parent.append(node);
    return node;
  }
  function action(parent:HTMLElement,text:string,run:()=>void,cls='ac-action'){
    const b=element(parent,'button',cls,text) as HTMLButtonElement;
    b.type='button';
    b.onclick=()=>{if(b.isConnected && dialog.open)run()};
    return b;
  }
  function screen(label:string){
    dialog.replaceChildren();
    const row=element(dialog,'div','ac-head');
    const h=element(row,'h2','',label);h.tabIndex=-1;
    action(row,'×',()=>dialog.close(),'ac-close').setAttribute('aria-label','닫기');
    const body=element(dialog,'div','ac-body');
    dialog.scrollTop=0;h.focus({preventScroll:true});
    return body;
  }
  async function refresh(){
    if(!reader){desk();return}
    screen('자격증 확인 중…');
    try{
      const state=await reader.read();
      if(dialog.open)desk(state);
    }catch{
      if(dialog.open)desk();
    }
  }
  function launchGame(view: HTMLElement, signed: boolean) {
    const link = document.createElement('a');
    link.className = 'ac-hunt';
    // Use the current Firebase session on bichum.net. Never send IDs or tokens in the link.
    const base = import.meta.env.DEV ? '' : 'https://bichum.net';
    link.href = base + '/catchhunter/' + (signed ? '?from=school' : '');
    link.textContent = signed ? '캐치헌터에서 사냥하기  ›' : '캐치헌터 연습하기  ›';
    view.append(link);
  }
  function desk(saved?:HunterSummary){
    const view=screen('헌터 육성 학교');
    const progress=saved??years(log,curriculum);
    const tier=saved?.tier??0,next=tier+1;
    const run=saved?.run??streak(log);
    const card=element(view,'div','ac-badge');
    card.style.setProperty('--ink',tones[tier-1]??tones[0]);
    element(card,'strong','',tier?ranks[tier-1]:'✦');
    const caption=element(card,'div','');
    element(caption,'b','',saved?reader!.name+' · '+rankName(tier):'나의 학습 기록');
    element(caption,'small','','최근 '+run+'일 연속 학습 접속');
    element(view,'p','ac-row','기본 '+progress.basic+'일　청소년 '+progress.teen+'일　성인 '+progress.adult+'일');
    if(saved?.bag){
      const {kinds,catches}=saved.bag;
      element(view,'p','ac-rule','캐치헌터 가방 · '+kinds.toLocaleString('ko-KR')+'종 · 총 '+catches.toLocaleString('ko-KR')+'회 포획');
    }else if(saved?.bag===null){
      element(view,'p','ac-rule','가방은 캐치헌터에서 확인해 주세요.');
    }
    if(!saved){
      element(view,'p','ac-tip',reader?'기기의 진도예요. 연결 후 자격증을 확인해 주세요.':'비춤 어휘에 로그인하고 내 우주를 선택하면 시험을 볼 수 있어요.');
      if(reader)action(view,'다시 확인',refresh);
      else action(view,'계정 열기',()=>{dialog.close(); document.querySelector<HTMLButtonElement>('#malbit-home .account')?.click()});
    }else if(tier<10){
      const ok=eligible(saved.total,next);
      const req=requirements(next);
      element(view,'h3','',rankName(next)+' 도전 · '+milestone(next));
      element(view,'p','ac-rule','뜻 '+req.total+'문제 중 '+req.need+'개'+(req.ink?' · 뜻과 색 '+req.ink+'문제 중 '+req.inkNeed+'개':'')+' 이상 정답');
      if(!ok)element(view,'p','ac-tip',remaining(saved.total,next)+' · 진도를 저장한 뒤 다시 확인해 봐요.');
      if(next>7&&!saved.paid)element(view,'p','ac-tip','S급부터는 비춤 어휘 이용권이 필요해요.');
      if(ok&&(next<=7||saved.paid))action(view,rankName(next)+' 시험 시작',()=>ask(exam(next,saved.reset),0));
      else action(view,'진도 새로고침',refresh,'ac-alt');
    }else element(view,'h3','','모든 빛을 모은 SSS급 헌터예요!');
    launchGame(view,!!saved);
    element(view,'p','ac-note','하루 쉬어도 응시 자격은 그대로예요. 캐치헌터에서 같은 우주를 고르면 합격한 색까지 사냥할 수 있어요.');
    const list=element(view,'ol','ac-list');
    ranks.forEach((_,i)=>{
      const row=element(list,'li',i+1===next&&tier?'next':'');
      row.style.setProperty('--ink',tones[i]);
      element(row,'b','',rankName(i+1));
      element(row,'span','',milestone(i+1));
      element(row,'small','',(i<tier?'✓ ':'')+names[i]);
    });
  }
  function ask(test:Attempt,index:number){
    if(index===test.ids.length){void finish(test);return}
    const q=question(test,index)!;
    const color=index<requirements(test.tier).ink&&test.responses.length>index;
    const view=screen(rankName(test.tier)+' 승급 시험');
    element(view,'p','ac-row',(index+1)+' / '+test.ids.length+'　'+(color?'표시된 글자의 색을 골라요':'문장에 맞는 뜻을 골라요'));
    const bar=element(view,'div','ac-meter');
    element(bar,'div','').style.width=((index+1)/test.ids.length*100)+'%';
    const prompt=element(view,'h3','ac-scene');
    for(const part of q.scene.split(/(\[.\])/g)) {
      if(/^\[.\]$/.test(part))element(prompt,'mark','',part[1]);
      else prompt.append(part);
    }
    const group=element(view,'div',color?'ac-options inks':'ac-options');
    const labels=color?names:q.answers;
    const order=labels.map((_,i)=>i);
    let answered=false;
    for(const i of color?order:shuffled(order)){
      const b=action(group,labels[i],()=>{
        if(answered)return;
        answered=true;
        for(const choice of group.querySelectorAll('button'))choice.disabled=true;
        b.setAttribute('aria-pressed','true');
        if(color)test.ink.push(i+1);else test.responses.push(i);
        // A double tap must never answer the next question.
        const next=!color&&index<requirements(test.tier).ink?index:index+1;
        action(view,next===test.ids.length?'결과 확인':next===index?'색 고르기':'다음 문제',()=>ask(test,next));
      },'ac-choice');
      if(color)b.style.setProperty('--ink',tones[i]);
    }
    action(view,'그만두기',refresh,'ac-alt');
  }
  async function finish(test:Attempt){
    const result=grade(test,test.tier);
    if(result.pass){
      screen('자격증을 저장하고 있어요');
      try{
        await reader!.read(test);
      }catch{
        if(!dialog.open)return;
        const view=screen('자격증 확인이 필요해요');
        element(view,'p','ac-tip','연결이나 진도가 바뀌었어요. 이미 합격했다면 최신 자격증을 확인하세요.');
        action(view,'다시 저장',()=>void finish(test));
        action(view,'최신 자격증 확인',refresh,'ac-alt');
        return;
      }
    }
    if(!dialog.open)return;
    const view=screen(result.pass?rankName(test.tier)+' 합격!':'다시 연습할 뜻');
    element(view,'h3','','뜻 '+result.right+' / '+test.ids.length+(test.ink.length?' · 뜻과 색 '+result.paired+' / '+test.ink.length:''));
    if(result.pass)element(view,'p','ac-tip','캐치헌터에서 같은 우주의 헌터 자격증을 열어 봐요. '+names[test.tier-1]+' 뜻별까지 열렸어요.');
    test.ids.forEach((_,i)=>{
      const q=question(test,i)!;
      if(test.responses[i]===0&&(i>=test.ink.length||test.ink[i]===q.color))return;
      const item=element(view,'p','ac-review',q.scene.replace(/[\[\]]/g,''));
      element(item,'b','',q.answers[0]+' · '+names[q.color-1]).style.color=tones[q.color-1];
    });
    if(result.pass)launchGame(view,true);
    action(view,'자격증 보기',refresh);
  }
  void refresh();
}
