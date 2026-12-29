import { expect, it } from 'vitest';
import { loadDay } from './expedition';
import { transferCards } from './transferCards';
import { chooseTransfer, setTransfer, transferStats, offers, transferHistory, type Probe, type Transfers } from './transfer';
import { koreaDay } from './studyVisits';
import { retention } from './retention';
import { combine, journal, cloudJournal, mergeGuest, parseFamily } from './journal';
import { recordPoint, solvedOn } from './journey';
import { bridges } from './inference';
import { words } from './words';

const today=koreaDay(), day=86400000, midnight=today*day-9*3600000;
const anchor={lesson:21,slot:6,word:'파동',senses:['파물결','동움직임']};
const probe:Probe={lesson:21,slot:6,word:'방파제',shown:midnight-day};
it('only uses a correct, regular answer on exactly the Korean date seven days ago',()=>{
  const log=journal().week;
  const t=midnight-7*day;
  recordPoint(log,20,6,'solve',t-10);
  recordPoint(log,21,6,'open',t);
  recordPoint(log,21,5,'miss',t+2000);
  recordPoint(log,21,4,'reviewSolve',t+3000);
  recordPoint(log,21,6,'solve',t+day-10);
  recordPoint(log,22,1,'solve',t+day);
  expect(solvedOn(log,today-7).map(p=>p.slot)).toEqual([6]);
  expect(chooseTransfer(log,[])).toBeUndefined();
  expect(chooseTransfer(log,[anchor])?.card.word).toBe('방파제');
  expect(chooseTransfer(log,[{...anchor,senses:['수손']}])?.card.word).toBe('수신호');
  expect(chooseTransfer(log,[{...anchor,senses:['수셈']}])?.card.word).toBe('짝수');
});
it('keeps the first submission and any prior hint on offline merge, with no second award',()=>{
  const a=journal(),b=journal(),t=probe.shown;
  setTransfer(a.week,probe,'show',t);
  setTransfer(a.week,probe,'hint',t+100);
  setTransfer(b.week,probe,'right',t+500);
  setTransfer(a.week,probe,'wrong',t+300);
  expect(setTransfer(a.week,probe,'right',t+400)).toBe(false);
  const left=combine(a,b).week, right=combine(b,a).week;
  expect(left.probesV1).toEqual([{...probe,hint:t+100,at:t+300,result:'wrong'}]);
  expect(right.probesV1).toEqual(left.probesV1);
  expect(chooseTransfer(left,[anchor],t+600)).toBeUndefined();
  expect(chooseTransfer(left,[anchor],midnight)?.card.word).not.toBe(probe.word);
  expect(setTransfer(a.week,probe,'right',midnight)).toBe(false);
  const stats=transferStats(today);
  stats.add(left);
  expect(stats.total).toMatchObject({attempts:1,solo:0,helped:1});
  expect(mergeGuest(journal(),a).week.probesV1).toBeUndefined();
});
it('round trips a pending card under its own generation and never carries it into reset',()=>{
  const book=journal();
  setTransfer(book.week,probe,'hint',probe.shown+1);
  const saved=cloudJournal(book);
  expect(saved.book.week).not.toHaveProperty('probesV1');
  const load=(extra:object)=>parseFamily({wordverseV1:{['a'.repeat(32)]:{name:'달',planet:1,...saved,...extra}}}).children[0].book.week;
  expect(chooseTransfer(load({}),[anchor],probe.shown+10)?.probe.hint).toBe(probe.shown+1);
  expect(load({bookV2:{week:{}}}).probesV1).toBeUndefined();
  expect(transferHistory(today,{probesV1:[{...probe,word:'잘못된 값'},{...probe,shown:midnight+day}]})).toEqual({});
});
it('counts all answered offers in the denominator and compares the same children with equal weights',()=>{
  function sample(rows:Array<[number,Probe['result'],boolean?]>):Transfers {
    return {probesV1:rows.map(([ago,result,help],i)=>{
      const shown=midnight-day*ago;
      return {...probe,word:transferCards[i].word,shown,at:shown+10,result,hint:help?shown+5:undefined};
    })};
  }
  const x=sample([[14,'wrong'],[8,'right',true],[7,'right'],[4,'right'],[1,'known'],[3,'skip'],[2,undefined],[0,'wrong']]);
  const y=sample([[9,'right'],[6,'wrong'],[5,'right']]);
  const z=sample([[2,'right']]);
  const stat=retention(today);
  stat.add(x);stat.add(y);stat.add(z);stat.add(y,false);
  expect(stat.transfer.total).toEqual({solo:5,attempts:9,helped:1,helpRight:1,skipped:1,known:1,unanswered:1});
  expect(stat.transfer.pair).toEqual({children:2,previous:1,recent:1.5,up:1,flat:0,down:1});
  expect(stat.transfer.weeks.reduce((sum,w)=>sum+w.attempts,0)).toBe(9);
  const conflicting={probesV1:[probe,{...probe,word:'수압',shown:probe.shown+10}]};
  expect(offers(conflicting).size).toBe(1);
  expect(transferHistory(today,conflicting).probesV1).toHaveLength(2);
});
it('covers every source lesson and avoids prior words, examples, choices and reused sounds',async()=>{
  const text=words.map(w=>w.join(' '));
  const heard=new Set<string>();
  const log:Transfers={};
  for(let index=0;index<365;index++){
    const d=await loadDay(index);
    text.push(d.name,d.speak,d.line);
    const sources=d.missions.map((m,i)=>{
      heard.add(m.word);
      text.push(m.scene,m.ask,m.clue,m.discovery,...m.choices);
      return {word:m.word,lesson:index+1,slot:i+1,senses:m.stars.map(s=>s.id)};
    });
    const free=chooseTransfer({},sources);
    expect(free,'lesson '+(index+1)).toBeDefined();
    if(index<34) expect(free?.card.word).toBe(transferCards[index].word);
    const now=midnight-(365-index)*day;
    const p=chooseTransfer(log,sources,now);
    if(p){
      expect(p.source.senses).toContain(p.card.sense);
      expect(log.probesV1?.some(r=>r.word===p.probe.word)).not.toBe(true);
      setTransfer(log,p.probe,'right',now);
    }
  }
  expect(log.probesV1!.length).toBeGreaterThan(60);
  text.push(...Object.values(bridges).flatMap(b=>[b.scene,b.hint,b.teaser,...b.meanings]));
  const corpus=text.join(' ').replace(/\[([^\]/]+)(?:\/[^\]]+)?\]/g,'$1');
  expect(new Set(transferCards.map(c=>c.word)).size).toBe(80);
  for(const c of transferCards){
    expect(c.word).toContain(c.sense[0]);
    expect(c.scene).toContain(c.word);
    expect(heard.has(c.word),c.word).toBe(false);
    expect(corpus.includes(c.word),c.word).toBe(false);
    const other=transferCards.filter(row=>row.word!==c.word);
    expect(other.some(row=>[row.scene,row.clue,...row.choices].join(' ').includes(c.word)),c.word).toBe(false);
    expect(new Set(c.choices).size).toBe(3);
  }
});
