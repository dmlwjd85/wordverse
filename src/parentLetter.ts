import { finishedPlanet, nameRecord, type PlanetBook, type PlanetName } from './planetStory';
import { favoriteRecord, paths, restore, snapshot, validScene, type Favorite } from './planetReply';
import type { Sign } from './planetMorning';
import { hundredPages, momentPage, sameMoment, type Page } from './planetPages';
import { koreaDay } from './studyVisits';

export const letterLimit=240;
type Pair={favorite:Favorite;same:boolean};
export type ParentLetter={
  at:number; text:string; opened?:true;
  picture:{scene:string;focus:number;title:string;label:string;seal?:Sign;heart?:true;planetName?:PlanetName;
    pair?:Pair|null};
};
export type Sender={
  sent:boolean;
  send:(letter:ParentLetter)=>Promise<'sent'|'exists'>;
};
export type ParentPost=Sender & {
  letter?:ParentLetter;
  acknowledge:(at:number)=>Promise<void>;
};
export let parentPost:ParentPost|undefined;
export function setParentPost(post?:ParentPost) { parentPost=post; }

export function cleanLetter(value:unknown) {
  if (typeof value!=='string') return '';
  const text=value.normalize('NFC').replace(/\r\n?/g,'\n').trim();
  if (text.length>letterLimit || !text.replace(/[\s\p{Cf}]/gu,'') || /[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text)) return '';
  return text;
}

// Freeze the actual picture. Page numbers can shift when mail arrives or the
// author changes the last page. Free text stays out of the downloadable book.
export function parentLetter(page:Page,text:string,at=Date.now(),favorite?:Favorite):ParentLetter {
  const {book,focus,title,label,seal,heart}=page;
  const body=cleanLetter(text);
  if (!body) throw Error('empty');
  // The same memory may appear twice, with a different title on the final page.
  // null means the child hadn't chosen one yet. Older letters omit this field.
  const pair=favorite?{favorite,same:sameMoment(favorite.moment,page.moment)}:null;
  return {at,text:body,picture:{scene:snapshot(book,99),focus,title,label,pair,
    ...(seal?{seal}:{}),...(heart?{heart:true as const,...nameRecord(book.steps,book.planetName)}:{})}};
}
function readPair(pair:Pair|null|undefined,steps:number[],at:number) {
  if(pair===undefined) return {};
  const favorite=favoriteRecord(steps,Math.min(koreaDay(),koreaDay(at)),pair?.favorite).favoriteV1;
  return {pair:favorite && typeof pair?.same==='boolean' ? {favorite,same:pair.same} : null};
}
export function readParentLetter(raw:unknown, source:'book'|'bookV2', steps:number[]):ParentLetter|undefined {
  if (!raw || typeof raw!=='object' || !finishedPlanet({steps})) return;
  const item=raw as ParentLetter & {source:string};
  if (item.source!==source || !Number.isSafeInteger(item.at) || item.at<1 ||
      item.at>8640000000000000 || !item.picture) return;
  const {scene,focus,title,label,seal,heart,planetName}=item.picture;
  const text=cleanLetter(item.text);
  if (!text || typeof title!=='string' || !title || title.length>150 || typeof label!=='string' ||
      label.length>180 || typeof scene!=='string' || scene.length>100 || !validScene(steps,scene,scene.length) ||
      !Number.isInteger(focus) || focus<0 || focus>=scene.length || scene[focus]==='-' ||
      (seal!==undefined && (typeof seal!=='string' || !Object.hasOwn(paths,seal)))) return;
  return {at:item.at,text,...(item.opened===true?{opened:true as const}:{}),
    picture:{scene,focus,title,label,...readPair(item.picture.pair,steps,item.at),...(seal?{seal}:{}),
      ...(heart===true?{heart:true as const,...nameRecord(steps.slice(0,100),planetName)}:{})}};
}
export function deliveredPage(letter:ParentLetter):Page {
  const {scene,planetName,focus,title,label,seal,heart}=letter.picture;
  return {focus,title,label,seal,heart,book:{...restore(scene),planetName},lines:[letter.text]};
}

// Recover pre-comparison letters only if we can still identify the printed
// page and the child hasn't picked a new favourite since the reading.
function originalPair(book:PlanetBook,{picture,at}:ParentLetter):Pair|undefined {
  const favorite=book.favoriteV1;
  if(!favorite || favorite.at>at) return;
  const page=hundredPages(book,'',at).find(p=>p.focus===picture.focus && p.label===picture.label &&
    p.title===picture.title && p.seal===picture.seal && !!p.heart===!!picture.heart &&
    snapshot(p.book,99)===picture.scene);
  if(page) return {favorite,same:sameMoment(favorite.moment,page.moment)};
}
export function familyScenes(book:PlanetBook,letter:ParentLetter) {
  const {pair}=letter.picture;
  const chosen=pair===undefined?originalPair(book,letter):pair;
  if(!chosen) return;
  const child=momentPage(chosen.favorite.moment,koreaDay(letter.at));
  const parent=deliveredPage(letter);
  if(chosen.same) {
    // Do not substitute the child's artwork for an inconsistent saved picture.
    if(parent.heart || child.focus!==parent.focus || child.seal!==parent.seal ||
        snapshot(child.book,99)!==letter.picture.scene) return;
    // The final page has a special heading. Show the original scene title on both sides.
    parent.label=child.label;
    parent.title=child.title;
  }
  return {child,parent,same:chosen.same};
}
// Starting lesson 101 is sufficient even for a family who studies several
// lessons in a day. On a later visit, offer the letter before the next lesson.
export function canDeliver(book:PlanetBook, letter?:ParentLetter, index=-1, now=Date.now()) {
  return !!letter && finishedPlanet(book) && (!!letter.opened || index>=100 ||
    book.steps.slice(100).some(n=>n>0) || koreaDay(now)>koreaDay(letter.at));
}
