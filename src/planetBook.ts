import { planetSVG } from './planetArt';
import { hundredSky, visitor } from './planetIllustrations';
import { albumMoments, dateText, exchange, hundredPages, memories, momentPage, sameMoment, type Page } from './planetPages';
import { albumRecord, chooseFavorite, editionRecord, favoriteRecord, paths, type Moment } from './planetReply';
import { finishedPlanet, nameRecord, planetRecord, planets, type PlanetBook } from './planetStory';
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
function draw(root:ParentNode,page:Page) {
  const leaf=el(root,'article',page.cover?'cover':page.favorite?'favorite':'');
  const art=el(leaf,'div','art');
  art.setAttribute('role','img');
  art.setAttribute('aria-label',page.heart?'백 개의 별이 감싼 내 행성':page.title+' 그림');
  // The only markup is locally drawn SVG. Even the author's name is a text node.
  art.innerHTML=page.heart ? hundredSky(page.book) : planetSVG(page.book,page.focus,'letter');
  if(page.seal) el(art,'span','seal').innerHTML=visitor(page.seal);
  const copy=el(leaf,'div','copy');
  el(copy,'small','',page.label);
  el(copy,'h2','',page.title);
  for(const line of page.lines) el(copy,'p',line.startsWith('나  “')?'reply':'',line);
  if(page.note) el(copy,'p','note',page.note);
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

export type BookMode='album'|'choose'|'book'|'read';
type Options={save?:()=>void; onClose?:()=>void};
export function openKeepsake(book:PlanetBook,author:string,mode:BookMode='album',options:Options={}) {
  const {save,onClose}=options;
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
  let n=0;
  let syncPage=()=>{};
  let moments:Moment[]=[];
  let finished=false;
  function show(index:number) {
    if(mode==='read' && index>=pages.length) {
      finished=true;
      nav.hidden=true;
      foot.replaceChildren();
      const end=el(foot,'div','thanks');
      el(end,'strong','','끝까지 들어 주셔서 고맙습니다.');
      el(end,'span','','부모님, 마음에 남는 장면 하나를 아이에게 들려주세요.');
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
    shell.className=mode;
    syncPage=()=>{};
    const titles={album:'추억 앨범',choose:'추억 앨범',book:'나의 100일 그림책',read:'부모님께 읽어 드리기'};
    dialog.style.width=mode==='read'?'min(96vw,1120px)':'min(94vw,920px)';
    label.textContent=titles[mode];
    dialog.setAttribute('aria-label',label.textContent);
    foot.replaceChildren();
    tools.replaceChildren();
    guide.replaceChildren();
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
      pages=hundredPages(book,author);
      if(mode==='read') {
        button(tools,'책으로',()=>render('book',n));
      } else {
        button(tools,'책 저장',()=>download(pages)).title='그림책 전체를 이 기기에 HTML 파일로 저장해요';
        button(foot,'부모님께 읽어 드리기',()=>render('read'),'read-start');
        if (onClose) {
          el(foot,'a','','워드버스에서 추억 보기').href='/wordverse/?planet=1&album=1';
        } else {
          if (canPick) button(foot,book.favoriteV1?'♥ 마지막 장 바꾸기':'♥ 마지막 장 고르기',()=>render('choose'),'choose-start');
          button(foot,'추억 앨범',()=>render('album'));
          const status=el(foot,'span');
          button(foot,'비춤 픽쳐북에서 읽기',()=>{
            if(!document.querySelector('#malbit-home .account[data-sync="saved"]')) {
              status.textContent='계정에 저장되면 같은 아이의 보관함에서 열 수 있어.';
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
    const refs:Moment[]=[];
    if(canPick) button(foot,book.favoriteV1?'♥ 마지막 장 바꾸기':'♥ 가장 행복한 순간 고르기',
      ()=>render('choose',0,refs[n]),'choose-start');
    if(ready) button(foot,'✦ 나의 100일 그림책',()=>render('book'),'gold');
    else el(foot,'span','','1~100일 차 탐험을 마치면 내 그림책이 완성돼.  '+book.steps.slice(0,100).filter(v=>v===6).length+' / 100');
    if(!stamps.length) {
      const focus=book.steps.findLastIndex(step=>step===6);
      pages=[{book,focus:Math.max(focus,0),label:'첫 편지를 기다리며',title:'여기, 네 자리를 비워 뒀어.',
        lines:canPick?['우리가 함께 탐험한 곳 중에서 가장 행복했던 순간을 골라 봐.']:['낱말로 행성을 꾸미고 다음 날 친구의 소식에 답장해 봐.','그날의 모습과 우리가 나눈 이야기를 이곳에 모아 둘게.']}];
      show(0);
      return;
    }
    const select=el(tools,'select');
    select.setAttribute('aria-label','답장 보낸 날 고르기');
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
    select.onchange=()=>show(Number(select.value));
    syncPage=()=>{select.value=String(starts.findLast(start=>start<=n));};
    el(foot,'small','','편지 '+stamps.length+'통  ·  하루에 마지막으로 보낸 답장이 남아.');
    show(starts.at(-1)!);
  }
  dialog.onkeydown=e=>{
    if(e.composedPath()[0] instanceof HTMLSelectElement) return;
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

// Public, read-only entry used by the same-origin Picbook shelf. The host
// supplies one selected profile only. No account lookup, storage or tracking.
type Raw=Record<string,unknown>;
function object(value:unknown):Raw {
  return value && typeof value==='object' && !Array.isArray(value) ? value as Raw : {};
}
export function mountHundred(child:Raw, close:()=>void) {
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
  return openKeepsake(book,child.name,'book',{onClose:close});
}
