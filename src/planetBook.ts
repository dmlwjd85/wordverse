import { planetSVG, portrait } from './planetArt';
import { hundredSky, visitor } from './planetIllustrations';
import { albumMoments, dateText, exchange, hundredPages, memories, momentPage, savedPlaces, sameMoment, type Page } from './planetPages';
import { albumRecord, chooseFavorite, editionRecord, favoriteRecord, paths, type Moment } from './planetReply';
import { buddy, finishedPlanet, nameRecord, picked, planetRecord, planets, type PlanetBook } from './planetStory';
import { canDeliver, cleanLetter, deliveredPage, familyScenes, letterLimit, parentLetter, parentPost, type Sender } from './parentLetter';
import { koreaDay } from './studyVisits';
import css from './planetBook.css?inline';

function el<K extends keyof HTMLElementTagNameMap>(root:ParentNode,tag:K,cls='',text='') {
  const e=document.createElement(tag);
  e.className=cls;
  e.textContent=text;
  root.append(e);
  return e;
}
function button(root:ParentNode,label:string,fn:()=>void,cls='') {
  const b=el(root,'button',cls,label);
  b.type='button';
  b.onclick=fn;
  return b;
}
function illustrate(leaf:HTMLElement,page:Page) {
  const art=el(leaf,'div','art');
  art.setAttribute('role','img');
  art.setAttribute('aria-label',page.heart?'백 개의 별이 감싼 내 행성':page.title+' 그림');
  // The only markup is locally drawn SVG. Even the author's name is a text node.
  art.innerHTML=page.heart ? hundredSky(page.book) : planetSVG(page.book,page.focus,'letter');
  if(page.seal) el(art,'span','seal').innerHTML=visitor(page.seal);
}
function draw(root:ParentNode,page:Page) {
  const leaf=el(root,'article',page.cover?'cover':page.favorite?'favorite':'');
  illustrate(leaf,page);
  const copy=el(leaf,'div','copy');
  el(copy,'small','',page.label);
  el(copy,'h2','',page.title);
  for(const line of page.lines) el(copy,'p',line.startsWith('나  “')?'reply':'',line);
  if(page.note) el(copy,'p','note',page.note);
}

function sceneCard(root:HTMLElement,who:string,page:Page) {
  const card=el(root,'figure');
  el(card,'figcaption','',who);
  illustrate(card,page);
  const details=el(card,'div','caption');
  el(details,'small','',page.label);
  el(details,'strong','',page.title);
}

function familyTalk(root:HTMLElement,book:PlanetBook,same:boolean) {
  const questions=same ? [
    '“하나, 둘, 셋!” 하고 이 그림에서 가장 좋아하는 곳을 함께 짚어 볼래?',
    '이번엔 서로 물어봐. “여기를 보니까 어떤 기분이 들어?”',
  ] : [
    '네 그림을 보여 주면서 “나는 이때가 제일 행복했어요” 하고 그날 이야기를 들려줄래?',
    '부모님이 고른 그림을 보며 여쭤봐. “제가 이 장면을 읽어 드릴 때 어떤 생각이 드셨어요?”',
  ];
  const talk=el(root,'div','talk');
  const pick=picked(book,0);
  if(pick!==undefined) el(talk,'span','pal').innerHTML=portrait(pick);
  const bubble=el(talk,'div','bubble');
  el(bubble,'strong','',pick===undefined?'호수 친구':buddy(book));
  const question=el(bubble,'p','',questions[0]);
  question.setAttribute('aria-live','polite');
  let second=false;
  const nextLabel=same?'서로 물어보기':'부모님께 물어보기';
  const turn=button(bubble,nextLabel,()=>{
    second=!second;
    question.textContent=questions[second?1:0];
    turn.textContent=second?'첫 질문 다시 보기':nextLabel;
    turn.scrollIntoView({block:'nearest'});
  },'talk-turn');
}
function download(pages:Page[]) {
  const doc=document.implementation.createHTMLDocument(pages[0].title);
  const meta=doc.createElement('meta');
  meta.setAttribute('charset','utf-8');
  doc.head.prepend(meta);
  const viewport=doc.createElement('meta');
  viewport.name='viewport';
  viewport.content='width=device-width, initial-scale=1';
  doc.head.append(viewport);
  el(doc.head,'style','',css);
  doc.body.className='print';
  for(const p of pages) draw(doc.body,p);
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
  link.download='나의-행성-100일-그림책.html';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

export type BookMode='album'|'choose'|'book'|'read'|'letter';
type Options={save?:()=>void; onClose?:()=>void; sender?:Sender};

export function deliverFromHome(book:PlanetBook,index=-1) {
  const letter=parentPost?.letter;
  if(!letter || letter.opened || !canDeliver(book,letter,index) || document.hidden ||
      document.querySelector('dialog[open]')) return;
  openKeepsake(book,'','letter');
}

export function openKeepsake(book:PlanetBook,author:string,mode:BookMode='album',options:Options={}) {
  const {save,onClose}=options;
  const sender=options.sender??parentPost;
  const post=parentPost;
  const ready=finishedPlanet(book);
  const canPick=!!save && finishedPlanet(book,99);
  if ((mode==='book' || mode==='read') && !ready || mode==='choose' && !canPick) throw Error('locked');
  const dialog=el(document.body,'dialog','wv-keepsake');
  dialog.style.cssText='color:#fff;background:#111438;border:1px solid #71679a;padding:0;border-radius:24px;width:min(94vw,920px);max-width:96vw;max-height:94dvh;overflow:auto;overscroll-behavior:contain;box-shadow:0 0 0 100vmax #060a24d9;margin:auto';
  const shadow=el(dialog,'div').attachShadow({mode:'open'});
  el(shadow,'style','',css);
  const shell=el(shadow,'section');
  const head=el(shell,'header');
  const label=el(head,'strong');
  const tools=el(head,'div','tools');
  button(head,'닫기',()=>dialog.close());
  const guide=el(shell,'div','guide');
  const content=el(shell,'main');
  content.setAttribute('aria-live','polite');
  const nav=el(shell,'nav');
  const prev=button(nav,'‹ 이전',()=>show(n-1));
  const counter=el(nav,'span');
  const next=button(nav,'다음 ›',()=>show(n+1));
  const foot=el(shell,'footer');
  let pages:Page[]=[];
  let favorite:PlanetBook['favoriteV1'];
  let n=0;
  let syncPage=()=>{};
  let moments:Moment[]=[];
  let finished=false;
  let composing=false;
  let sending=false;
  function compose() {
    if (!sender || sender.sent || composing) return;
    composing=true;
    shell.className='compose';
    label.textContent='부모님의 답장';
    dialog.setAttribute('aria-label',label.textContent);
    tools.replaceChildren();
    nav.hidden=true;
    foot.replaceChildren();
    content.replaceChildren();
    const heading=el(guide,'strong','','어떤 장면이 가장 마음에 남으셨어요?');
    const select=el(guide,'select','scene-pick');
    select.setAttribute('aria-label','마음에 남는 장면');
    const placeholder=el(select,'option','','책에서 한 장면을 골라 주세요');
    placeholder.value='';
    placeholder.disabled=true;
    pages.forEach((page,i)=>{
      el(select,'option','',(i+1)+'쪽 · '+page.title+' · '+page.label).value=String(i);
    });
    select.value='';
    const form=el(foot,'div','compose-form');
    const field=el(form,'label','','“'+author+'”에게 전할 말');
    const input=el(field,'textarea');
    input.rows=3;
    input.maxLength=letterLimit;
    input.autocomplete='off';
    input.placeholder='네가 이 장면을 읽어 줄 때 나는…';
    const status=el(form,'small','post-status');
    status.setAttribute('role','status');
    const controls=el(form,'div','post-controls');
    const back=button(controls,'돌아가기',()=>render('read',pages.length-1));
    const send=button(controls,'친구에게 맡기기',async()=>{
      const text=cleanLetter(input.value);
      const page=pages[Number(select.value)];
      if (sending || !text || !page || !select.value || !dialog.open) return;
      if(!navigator.onLine) {
        status.textContent='아직 보내지 않았어요. 연결되면 이 화면에서 다시 눌러 주세요.';
        return;
      }
      sending=true;
      select.disabled=input.disabled=send.disabled=back.disabled=true;
      status.textContent='친구에게 답장을 맡기고 있어요…';
      try {
        const result=await sender.send(parentLetter(page,text,Date.now(),favorite));
        sender.sent=true;
        if (!dialog.open) return;
        input.value='';
        guide.replaceChildren();
        foot.replaceChildren();
        el(foot,'strong','post-receipt',result==='sent'?'답장을 잘 맡겼어요!':'이미 맡긴 편지가 있어요. 기존 답장을 간직할게요.');
        el(foot,'span','post-status','101일 차에 행성 친구가 이 장면과 편지를 함께 전해요.');
        button(foot,'닫기',()=>dialog.close(),'gold');
        foot.scrollIntoView({block:'nearest'});
      } catch {
        select.disabled=input.disabled=send.disabled=back.disabled=false;
        status.textContent='전송을 확인하지 못했어요. 연결과 학습 기록 저장 상태를 확인한 뒤 다시 눌러 주세요.';
      } finally { sending=false; }
    },'gold send-parent');
    send.disabled=true;
    function update() {
      status.textContent=input.value.length+' / '+letterLimit+'자 · 이 아이에게 한 통만 보낼 수 있어요. 보낸 뒤에는 바꿀 수 없어요.';
      send.disabled=!select.value || !cleanLetter(input.value);
    }
    input.oninput=update;
    select.onchange=()=>{
      const page=pages[Number(select.value)];
      if(!page) return;
      heading.textContent='이 장면과 함께 어떤 말을 남기고 싶으세요?';
      content.replaceChildren();
      draw(content,page);
      update();
    };
    update();
    dialog.scrollTop=0;
    select.focus({preventScroll:true});
  }
  function show(index:number) {
    if(mode==='read' && index>=pages.length) {
      finished=true;
      nav.hidden=true;
      foot.replaceChildren();
      const end=el(foot,'div','thanks');
      el(end,'strong','','끝까지 들어 주셔서 고맙습니다.');
      el(end,'span','',sender?.sent?'친구가 부모님의 답장을 맡아 두었어요.':'부모님, 마음에 남는 장면 하나를 아이에게 들려주세요.');
      if(sender && !sender.sent) button(foot,'부모님이 답장 남기기',compose,'read-start write-parent');
      button(foot,'마지막 장으로',()=>show(n));
      button(foot,'처음부터 다시 읽기',()=>show(0),'gold');
      foot.scrollIntoView({block:'nearest'});
      return;
    }
    finished=false;
    const count=mode==='choose'?moments.length:pages.length;
    n=index>=count?0:Math.max(0,index);
    content.replaceChildren();
    const page=mode==='choose'?momentPage(moments[n]):pages[n];
    draw(content,page);
    counter.textContent=(n+1)+' / '+count;
    prev.disabled=n===0;
    next.textContent=n===count-1 ? (mode==='read'?'다 읽었어요':'처음으로') : (mode==='book'?'다음 ›':'다음 장 ›');
    nav.hidden=count<2;
    syncPage();
    if(mode==='read') {
      foot.replaceChildren();
      if (page.cover) el(foot,'span','','“제가 만든 책이에요. 제가 읽어 드릴게요!”');
      else if (page.favorite) el(foot,'span','','이 장면이 왜 제일 행복했는지 내 말로 들려 드려 봐.');
      else el(foot,'span','','읽을 문장을 누르면 표시돼. 다 읽으면 직접 넘겨 줘.');
      for(const line of content.querySelectorAll('p:not(.note)')) {
        const text=line.textContent;
        const mark=button(line,'',()=>{
          for (const b of content.querySelectorAll('.line')) b.setAttribute('aria-pressed',String(b===mark));
        },'line');
        mark.setAttribute('aria-pressed','false');
        mark.textContent=text;
        line.replaceChildren(mark);
      }
    }
    dialog.scrollTop=0;
  }
  function render(view:BookMode,index=0,focus?:Moment) {
    mode=view;
    composing=false;
    shell.className=mode;
    syncPage=()=>{};
    const titles={album:'추억 앨범',choose:'추억 앨범',book:'나의 100일 그림책',read:'부모님께 읽어 드리기',letter:'부모님이 보낸 편지'};
    dialog.style.width=mode==='read'?'min(96vw,1120px)':'min(94vw,920px)';
    label.textContent=titles[mode];
    dialog.setAttribute('aria-label',label.textContent);
    foot.replaceChildren();
    tools.replaceChildren();
    guide.replaceChildren();
    if(mode==='letter' && post?.letter) {
      const letter=post.letter;
      const speaker=picked(book,0)===undefined?'호수 친구':buddy(book);
      const scenes=familyScenes(book,letter);
      if(scenes) {
        nav.hidden=true;
        content.replaceChildren();
        const line=scenes.same?'어? 둘이 똑같은 장면을 골랐어!':'와, 둘이 서로 다른 장면을 골랐네!';
        el(guide,'strong','',speaker+'  “'+line+'”');
        const spread=el(content,'div','spread');
        sceneCard(spread,'내가 가장 행복했던 순간',scenes.child);
        sceneCard(spread,'부모님 마음에 남은 장면',scenes.parent);
        const note=el(content,'article','family-note');
        el(note,'small','','부모님이 보낸 편지');
        el(note,'p','',letter.text);
        familyTalk(content,book,scenes.same);
        dialog.scrollTop=0;
      } else {
        el(guide,'strong','',speaker+'  “부모님이 네게 편지를 맡기셨어!”');
        pages=[deliveredPage(letter)];
        show(0);
        el(content,'p','single-prompt','부모님께 “이 장면에서 어떤 부분이 제일 좋으셨어요?” 하고 여쭤볼래?');
      }
      button(foot,'마음에 간직할게',()=>dialog.close(),'gold keep-letter');
      el(foot,'small','','추억 앨범에서 언제든 다시 읽을 수 있어.');
      if(!letter.opened) {
        letter.opened=true;
        void post.acknowledge(letter.at).catch(()=>{ delete letter.opened; });
      }
      return;
    }
    if (mode==='choose') {
      moments=albumMoments(book);
      const selected=focus??book.favoriteV1?.moment;
      el(guide,'strong','','우리 별에서 언제 가장 행복했어?');
      const select=el(guide,'select');
      select.setAttribute('aria-label','마지막 장에 담을 추억 고르기');
      moments.forEach((m,i)=>{
        const text=m.kind==='place' ? (m.index+1)+'일 차 · '+planets[m.index].title :
          dateText(koreaDay(m.stamp.at)+(m.kind==='news'?1:0))+' · '+(m.kind==='news'?'친구의 소식':'내 답장')+' · '+paths[m.stamp.sign][m.stamp.choice][0];
        el(select,'option','',text).value=String(i);
      });
      select.onchange=()=>show(Number(select.value));
      const status=el(foot,'span','status');
      status.setAttribute('role','status');
      button(foot,'앨범으로',()=>render('album'));
      const pin=button(foot,'',()=>{
        if(!chooseFavorite(book,moments[n])) {
          status.textContent='이 장면을 아직 담을 수 없어. 앨범을 다시 열어 줘.';
          return;
        }
        save?.();
        syncPage();
        if (ready) render('book',hundredPages(book,author).length-1);
      },'gold pin');
      const captions=Array.from(select.options,opt=>opt.textContent);
      let marked=-1;
      syncPage=()=>{
        const saved=book.favoriteV1?.moment;
        if (saved && !sameMoment(saved,moments[marked])) {
          if(marked>=0) select.options[marked].textContent=captions[marked];
          marked=moments.findIndex(m=>sameMoment(m,saved));
          if(marked>=0) select.options[marked].textContent='♥ '+captions[marked];
        }
        select.value=String(n);
        const chosen=n===marked;
        pin.disabled=chosen;
        pin.textContent=chosen?'♥ 마지막 장에 담았어':saved?'이 장면으로 바꾸기':'♥ 마지막 장에 담기';
        status.textContent=chosen ? ready?'그림책에서 이 장면을 만날 수 있어.':'100일 차를 마치면 이 장면이 책의 마지막에 나와.' :
          '내가 고른 한 장이 100일 그림책의 마지막 장이 돼.';
      };
      show(Math.max(0,moments.findIndex(m=>sameMoment(m,selected))));
      return;
    }
    if (mode==='book' || mode==='read') {
      favorite=book.favoriteV1;
      pages=hundredPages(book,author);
      if(mode==='read') {
        button(tools,'책으로',()=>render('book',n));
      } else {
        button(tools,'책 저장',()=>download(pages)).title='그림책 전체를 이 기기에 HTML 파일로 저장해요';
        button(foot,'부모님께 읽어 드리기',()=>render('read'),'read-start');
        if (onClose) {
          el(foot,'a','','비춤 어휘에서 추억 보기').href='/wordverse/?album=1';
        } else {
          if (canPick) button(foot,book.favoriteV1?'♥ 마지막 장 바꾸기':'♥ 마지막 장 고르기',()=>render('choose'),'choose-start');
          button(foot,'추억 앨범',()=>render('album'));
          const status=el(foot,'span');
          const shelf=button(foot,'비춤 픽쳐북에서 읽기',async()=>{
            const account=document.querySelector<HTMLElement>('#malbit-home .account');
            if(account?.dataset.sync==='saving') {
              shelf.disabled=true;
              status.textContent='책을 저장하고 있어. 끝나면 보관함을 열게.';
              for(let i=0; i<55 && account.dataset.sync==='saving'; i++) {
                await new Promise(resolve=>setTimeout(resolve,100));
                if(!shelf.isConnected || !dialog.open || post!==parentPost) return;
              }
              shelf.disabled=false;
            }
            if(account?.dataset.sync!=='saved' || !account.isConnected) {
              status.textContent='계정에 저장이 끝나면 다시 눌러 줘.';
              return;
            }
            location.assign('/picbook/bookshelf?planetBook=1');
          },'gold');
        }
      }
      show(index);
      return;
    }
    const stamps=memories(book);
    if (ready && post?.letter?.opened)
      button(foot,'부모님의 편지 다시 읽기',()=>render('letter'),'family-letter');
    const refs:Moment[]=[];
    if(canPick) button(foot,book.favoriteV1?'♥ 마지막 장 바꾸기':'♥ 가장 행복한 순간 고르기',
      ()=>render('choose',0,refs[n]),'choose-start');
    if(ready) button(foot,'✦ 나의 100일 그림책',()=>render('book'),'gold');
    else el(foot,'span','','1~100일 차 탐험을 마치면 내 그림책이 완성돼.  '+book.steps.slice(0,100).filter(v=>v===6).length+' / 100');
    const places = savedPlaces(book);
    if (!stamps.length && !places.length) {
      const focus = Math.max(0, book.steps.findLastIndex(step => step === 6));
      pages = [{ book, focus, label: '나의 탐험 기록', title: ready ? '100일 그림책이 열렸어!' : '별을 따라온 길',
        lines: canPick ? ['우리가 함께 탐험한 곳 중에서 가장 행복했던 순간을 골라 봐.']
          : ['배운 글자별을 찾아 비춤 우주로 떠나 봐.'] }];
      show(0);
      return;
    }
    const select = el(tools, 'select');
    select.setAttribute('aria-label', '추억 고르기');
    const starts:number[]=[];
    pages=[];
    for(const stamp of stamps) {
      starts.push(pages.length);
      const pair=exchange(stamp);
      pages.push(...pair);
      refs.push({kind:'reply',stamp});
      if(pair.length===2) refs.push({kind:'news',stamp});
    }
    for(let i=stamps.length-1;i>=0;i--) el(select,'option','',dateText(koreaDay(stamps[i].at))).value=String(starts[i]);
    const lastLetter = starts.at(-1);
    for (const place of places) {
      const page = momentPage(place);
      starts.push(pages.length);
      refs.push(place);
      pages.push(page);
      el(select, 'option', '', page.label).value = String(pages.length - 1);
    }
    select.onchange = () => show(Number(select.value));
    syncPage = () => { select.value = String(starts.findLast(start => start <= n)); };
    el(foot, 'small', '', '편지 ' + stamps.length + '통  ·  간직한 장면 ' + places.length + '개');
    show(lastLetter ?? starts.at(-1)!);
  }
  dialog.onkeydown=e=>{
    if(composing || mode==='letter' || e.composedPath()[0] instanceof HTMLSelectElement) return;
    if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      show(finished ? n : n+(e.key==='ArrowRight'?1:-1));
    }
  };
  dialog.onclose=()=>{
    dialog.remove();
    onClose?.();
  };
  render(mode);
  dialog.showModal();
  return ()=>dialog.close();
}

// The shelf supplies the active profile and a narrowly scoped send callback.
// No credentials or private messages are passed to the reader.
type Raw=Record<string,unknown>;
function object(value:unknown):Raw {
  return value && typeof value==='object' && !Array.isArray(value) ? value as Raw : {};
}
export function mountHundred(child:Raw, close:()=>void,send?:Sender['send']) {
  const source=Object.hasOwn(child,'bookV2')?'bookV2':'book';
  const week=object(object(child[source]).week);
  const steps=Array.isArray(week.steps)?week.steps.slice(0,365).map(n=>n===6?6:0):[];
  const side=(key:string)=>object(child[key]).source===source?object(child[key]):{};
  const saved=side('keepsakesV1'),world=side('worldV1');
  if(typeof child.name!=='string'||!finishedPlanet({steps})) throw Error('locked');
  const book:PlanetBook={
    steps,...planetRecord(steps,week.planetV1,world.planetV1),
    ...nameRecord(steps,week.planetName,world.planetName),
    ...albumRecord(steps,koreaDay(),week.albumV1,saved.albumV1,week.repliesV1,side('mailV1').repliesV1),
    ...editionRecord(steps,week.editionV1,saved.editionV1),
    ...favoriteRecord(steps,koreaDay(),week.favoriteV1,saved.favoriteV1),
  };
  return openKeepsake(book,child.name,'book',{onClose:close,sender:send?{sent:child.parentSent===true,send}:undefined});
}
