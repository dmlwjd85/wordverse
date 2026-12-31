import { expect, it } from 'vitest';
import { loadDay, type Mission } from './expedition';
import { bridges,infer } from './inference';
import { lessonText } from './lesson';

it('connects 15 new words to earlier senses without changing 90 original missions',async()=>{
  const learned=new Map<string,Mission>();
  const selected:number[]=[];
  for(let day=1;day<=35;day++){
    const {missions}=await loadDay(day-1);
    expect(missions.length).toBe(6);
    for(const m of missions){
      const result=infer(day,m);
      if(result) {
        selected.push(day);
        const b=bridges[day], anchor=learned.get(b.anchor)!;
        expect(anchor,day+' anchor '+b.anchor).toBeDefined();
        expect(learned.has(m.target),m.target).toBe(false);
        const star=m.stars.find(s=>s.char===b.shared)!;
        expect(anchor.stars.map(s=>s.id)).toContain(star.id);
        expect(result.mission.stars).toBe(m.stars);
        expect(m.sentence).toBeFalsy();
        expect(result.mission.discovery).toBe(m.discovery);
        expect(new Set(result.mission.choices).size).toBe(3);
        if(day<30) expect(lessonText(result.link).text).toContain(anchor.word);
        else expect(result.mission.clue).toContain(anchor.word);
        expect(lessonText(result.solved).text).toContain(m.word);
        expect(result.mission.scene).toContain(m.word);
        expect(result.mission.ask).toBe('여기서 ‘'+m.word+'’의 뜻은 뭘까?');
      }
      learned.set(m.target,m);
    }
  }
  expect(selected).toEqual(Array.from({length:15},(_,i)=>i+20));
});
