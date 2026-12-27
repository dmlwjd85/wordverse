import { planetSVG } from './planetArt';
import { hundredSky, visitor } from './planetIllustrations';
import { dateText, exchange, hundredPages, memories, type Page } from './planetPages';
import { albumRecord, editionRecord } from './planetReply';
import { finishedPlanet, nameRecord, planetRecord, type PlanetBook } from './planetStory';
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
  const leaf=el(root,'article',page.cover?'cover':'');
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

export function openKeepsake(book:PlanetBook,author:string,asBook=false,onClose?:()=>void) {
  const ready=finishedPlanet(book);
  if (asBook && !ready) throw Error('locked');
  const dialog=el(document.body,'dialog','wv-keepsake');
  dialog.style.cssText='color:#fff;background:#111438;border:1px solid #71679a;padding:0;border-radius:24px;width:min(94vw,920px);max-width:96vw;max-height:94dvh;overflow:auto;overscroll-behavior:contain;box-shadow:0 0 0 100vmax #060a24d9;margin:auto';
  const shadow=el(dialog,'div').attachShadow({mode:'open'});
  el(shadow,'style','',css);
  const shell=el(shadow,'section');
  const head=el(shell,'header');
  const label=el(head,'strong');
  const tools=el(head,'div','tools');
  button(head,'닫기',()=>dialog.close());
  const content=el(shell,'main');
  content.setAttribute('aria-live','polite');
  const nav=el(shell,'nav');
  let pages:Page[]=[];
  let n=0;
  let syncDate=()=>{};
  const prev=button(nav,'‹ 이전',()=>show(n-1));
  const counter=el(nav,'span');
  const next=button(nav,'다음 ›',()=>show(n+1));
  const foot=el(shell,'footer');
  function show(index:number) {
    n=index>=pages.length?0:Math.max(0,index);
    syncDate();
    content.replaceChildren();
    draw(content,pages[n]);
    counter.textContent=(n+1)+' / '+pages.length;
    prev.disabled=n===0;
    next.textContent=n===pages.length-1?'처음으로':asBook?'다음 ›':'다음 장 ›';
    nav.hidden=pages.length<2;
    dialog.scrollTop=0;
  }
  function render() {
    syncDate=()=>{};
    label.textContent=asBook?'나의 100일 그림책':'추억 앨범';
    dialog.setAttribute('aria-label',label.textContent);
    foot.replaceChildren();
    tools.replaceChildren();
    if (asBook) {
      pages=hundredPages(book,author);
      button(tools,'책 저장',()=>download(pages)).title='그림책 전체를 이 기기에 HTML 파일로 저장해요';
      if (onClose) {
        el(foot,'a','','워드버스에서 추억 보기').href='/wordverse/?planet=1&album=1';
      } else {
        button(foot,'추억 앨범',()=>{asBook=false;render();});
        const status=el(foot,'span');
        button(foot,'비춤 픽쳐북에서 읽기',()=>{
          if(!document.querySelector('#malbit-home .account[data-sync="saved"]')) {
            status.textContent='계정에 저장되면 같은 아이의 보관함에서 열 수 있어.';
            return;
          }
          location.assign('/picbook/bookshelf?planetBook=1');
        },'gold');
      }
      show(0);
      return;
    }
    const stamps=memories(book);
    if(ready) button(foot,'✦ 나의 100일 그림책',()=>{asBook=true;render();},'gold');
    else el(foot,'span','','1~100일 차 탐험을 마치면 내 그림책이 완성돼.  '+book.steps.slice(0,100).filter(v=>v===6).length+' / 100');
    if(!stamps.length) {
      const focus=book.steps.findLastIndex(step=>step===6);
      pages=[{book,focus:Math.max(focus,0),label:'첫 편지를 기다리며',title:'여기, 네 자리를 비워 뒀어.',
        lines:['낱말로 행성을 꾸미고 다음 날 친구의 소식에 답장해 봐.','그날의 모습과 우리가 나눈 이야기를 이곳에 모아 둘게.']}];
      show(0);
      return;
    }
    const select=el(tools,'select');
    select.setAttribute('aria-label','답장 보낸 날 고르기');
    const starts:number[]=[];
    pages=[];
    for(const stamp of stamps) {
      starts.push(pages.length);
      pages.push(...exchange(stamp));
    }
    for(let i=stamps.length-1;i>=0;i--) el(select,'option','',dateText(koreaDay(stamps[i].at))).value=String(starts[i]);
    select.onchange=()=>show(Number(select.value));
    syncDate=()=>{select.value=String(starts.findLast(start=>start<=n));};
    el(foot,'small','','편지 '+stamps.length+'통  ·  하루에 마지막으로 보낸 답장이 남아.');
    show(starts.at(-1)!);
  }
  dialog.onkeydown=e=>{
    if(e.composedPath()[0] instanceof HTMLSelectElement) return;
    if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
      e.preventDefault();
      show(n+(e.key==='ArrowRight'?1:-1));
    }
  };
  dialog.onclose=()=>{
    dialog.remove();
    onClose?.();
  };
  render();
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
  };
  return openKeepsake(book,child.name,true,close);
}
