import {palette} from '../malbitFeed'
import {glyph} from './finish'
import {markFor} from './rarity'

const seen = new Set<string>()
// Never insert a star into editable / selectable text or change source offsets.
// The glyph already belongs to a resolved sense, never to the word as a whole.
export function paintSense(node:HTMLElement, key:string, color?:string, animate=false){
  if(!color)return
  const grade=palette.indexOf(color)+1
  const mark=markFor(key,grade)
  if(!mark?.stars){glyph(node,color);return}
  node.classList.add('rare')
  node.style.color=color
  node.dataset.stars=mark.symbol
  node.dataset.grade=String(grade)
  if(mark.rank)node.dataset.order=String(mark.rank)
  node.title=mark.description
  node.setAttribute('aria-description',mark.description)
  node.closest('button')?.setAttribute('aria-description',
    [node.closest('button')?.getAttribute('aria-description'),key[0]+' '+mark.description].filter(Boolean).join(', '))
  if(animate&&!seen.has(key)){
    seen.add(key)
    node.classList.add('glint')
  }
}
