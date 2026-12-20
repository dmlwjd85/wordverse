// One appearance per grade across the dictionary, web highlights, OCR and PPTX.
// Colour identifiers in the dictionary never change with the background.
import { palette } from '../malbitFeed'
type Tone = 'dark'|'light'|'tinted'
type Info = {color:string}
const light=['BA252D','9F4900','856000','087545','0869AB','444DB1','803DA9','AC2263','525D70','895E00']
const tinted=['661021','592500','463600','003923','022E5E','201E66','450E66','600637','222B3B','483400']
const dark=palette.map(c=>c.slice(1))
export const colour=(info:Info,mode:Tone)=>({light,tinted,dark}[mode]||light)[palette.indexOf(info.color)]
// A static, diagonal reflection stays inside the glyph. DrawingML uses
// clockwise angles from the positive x-axis, CSS uses clockwise from up.
const metal={
  silver:['778BA5','BFC8DA','F4FAFF','FFFFFF','BFC8DA','718AA6','A9BDD3','FFFFFF','E1F2FF','A1B5CF','D0E2F8'],
  gold:['AD6904','EAB02D','FFDB59','FFFFDB','FFD669','BE7907','D9A52B','FFFEDD','FFE572','DE960A','FFDC67']
}
export const stops=[0,20,30,34,39,48,55,60,63,73,100]
const rim=['981C29','8F4200','715200','096539','035F9D','393F9A','73289E','961B57','46546B','704800']
export function ink(info:Info|null,mode:Tone,style='outline'){
  const i=info?palette.indexOf(info.color):-1
  if(!info||i<0)return null
  const c=colour(info,mode)
  const border=mode==='dark'?dark[i].match(/../g)!.map(v=>Math.round(parseInt(v,16)*.6+102).toString(16)).join('').toUpperCase():mode==='tinted'?tinted[i]:rim[i]
  const shine=style==='outline'&&i>=8?(i===8?metal.silver:metal.gold):null
  const edge=!shine?null:mode==='dark'?
    (i===8?['CFDEF0','FFFFFF','95AEC8','E5F2FF']:['FFDB77','FFF8C9','CC8317','FFED92']):
    (i===8?['334865','657E99','293A55','556B86']:['774000','AC6805','704000','895100'])
  return {c:style==='outline'?dark[i]:c,border:edge?edge[0]:border,rank:i+1,shine,edge,stops,u:i<3?'sng':i<6?'dash':i<8?'wavy':'dbl'}
}

function reflection(colors:string[]){
  return 'linear-gradient(145deg,'+colors.map((c,i)=>'#'+c+' '+stops[i]+'%').join(',')+')'
}
export function swatch(color:string){
  const paint=ink({color},'dark')
  return paint?.shine?reflection(paint.shine):color
}
export function outline(node:HTMLElement,paint:NonNullable<ReturnType<typeof ink>>){
  const css=node.style
  css.color='#'+paint.c
  // Leave the face of narrow strokes visible. Don't add layout or change weight.
  css.paintOrder='stroke fill'
  css.webkitTextStroke=(paint.shine?'.035em':'.05em')+' #'+paint.border
  if(paint.shine && CSS.supports('background-clip','text') && !matchMedia('(forced-colors:active)').matches){
    css.backgroundImage=reflection(paint.shine)
    css.backgroundClip='text'
    css.webkitTextFillColor='transparent'
    node.classList.add('reflect')
  }
}
export function glyph(node:HTMLElement,color?:string,mode:Tone='dark'){
  if(!color)return
  const paint=ink({color},mode)
  if(paint)outline(node,paint)
  else node.style.color=color
}
// Custom Highlights draw on top of the original text. Only a directional
// rim is possible there, so use a pale top edge and a deeper lower edge.
export function highlight(color:string,mode:Tone){
  const paint=ink({color},mode)!
  const top=paint.edge?.[1]||paint.border
  const base=paint.edge?.[2]||paint.border
  const side=paint.edge?.[3]||paint.border
  const radius=mode==='dark'?.021:.036
  const shadows=[[0,-1,top],[1,0,side],[0,1,base],[-1,0,paint.border],
    [.71,-.71,top],[-.71,-.71,paint.border],[.71,.71,base],[-.71,.71,base]]
    .map(([x,y,c])=>Number(x)*radius+'em '+Number(y)*radius+'em 0 #'+c)
  if(paint.shine){
    // A narrow reflected edge within the rim, with the opposite side in shade.
    const glint=paint.rank===9?'FFFFFF':'FFFFDB'
    shadows.unshift('-.008em -.017em 0 #'+glint,'.01em .015em 0 #'+paint.shine[0])
  }
  const face=paint.shine?(paint.rank===9?'D8E8FB':'FFD456'):paint.c
  return 'color:#'+face+'!important;text-shadow:'+shadows.join(',')+'!important'
}
