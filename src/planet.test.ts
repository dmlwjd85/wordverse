import { describe, it, expect } from 'vitest';
import { readLog, earnedFrom, loadDay } from './expedition';
import { combine, journal, mergeGuest } from './journal';
import { lessonText } from './lesson';
import { courseAccess } from './access';
import { choose, picked, unlocked, planets, finishedPlanet, buddy, districtOf, districts, regionProgress, teaser } from './planetStory';
import { planetSVG } from './planetArt';
import { namePlanet, starName } from './planetStory';
import { hundredSky, messages } from './planetBirthday';
import { fruit, stones, yearTree, rainScene, constellation } from './planetKeepsakes';
import { wordMark } from './planetSeasons';

describe('365일 낱말 행성', () => {
  it('2,190문제의 목표 낱말로만 꾸미고, 진도나 별을 더 주지 않는다', async () => {
    const log = readLog(null);
    expect(planets).toHaveLength(365);
    for (const [i, p] of planets.entries()) {
      const day = await loadDay(i);
      expect(day.missions).toHaveLength(6);
      log.steps[i] = 5;
      expect(choose(log,i,0)).toBe(false);
      log.steps[i] = 6;
      const before = earnedFrom(log);
      for (const [j,[word]] of p.choices.entries()) {
        const target = word.slice(1,-1);
        expect(day.missions.map(m=>m.target)).toContain(target);
        expect(lessonText(word).hits[0].tones.every(n=>n>=0)).toBe(true);
        expect(choose(log,i,j)).toBe(true);
        expect(picked(readLog(JSON.stringify(log)),i)).toBe(j);
        expect(planetSVG(log)).not.toMatch(/undefined|NaN/);
      }
      expect(earnedFrom(log)).toEqual(before);
      expect(courseAccess('free',log).next).toBe(Math.min(99,i+1));
      expect(courseAccess('sequential',log).next).toBe(i===364?undefined:i+1);
      expect(finishedPlanet(log,30)).toBe(i>=29);
      for(const end of [100,200,300,365])expect(finishedPlanet(log,end)).toBe(i>=end-1);
    }
  });
  it('101일 차부터는 같은 소리의 낱말도 뜻에 맞는 그림을 각각 보여 준다', () => {
    const duplicates=[];
    for (const [i,p] of planets.entries()) {
      if(i<100)continue;
      const marks=p.choices.map(([word])=>wordMark(word.slice(1,-1)));
      for(const mark of marks)expect(mark,p.title).toBeTruthy();
      if(marks[0]===marks[1])duplicates.push([i+1,...p.choices.map(c=>c[0])]);
    }
    expect(duplicates).toEqual([]);
  });
  it('꾸미기를 건너뛰어도 마친 수업까지 선물이 열리고 고르지 않은 낱말은 지어내지 않는다', () => {
    const book=readLog(JSON.stringify({steps:Array(365).fill(6)}));
    book.steps[249]=5;
    expect([100,200,300,365].map(n=>finishedPlanet(book,n))).toEqual([true,true,false,false]);
    book.steps[249]=6;
    expect(finishedPlanet(book,365)).toBe(true);
    expect(fruit(book)).toHaveLength(12);
    expect(fruit(book).every(m=>m.ref===undefined && m.word==='')).toBe(true);
    for (const body of [rainScene(book,3),constellation(book,8),yearTree(book)]) {
      expect(body).not.toMatch(/undefined|NaN/);
    }
  });
  it('별자리와 열매는 내 기록을 다시 읽고 같은 소리인 두 사과도 구분한다', () => {
    const book=readLog(JSON.stringify({steps:Array(365).fill(6)}));
    choose(book,0,1);
    choose(book,114,0);
    namePlanet(book,114);
    choose(book,119,0);
    choose(book,364,1);
    const sky=stones(book);
    expect(sky).toHaveLength(8);
    expect(sky[3].key).toBe('사과/모래');
    choose(book,114,1);
    const saved=journal({week:JSON.parse(JSON.stringify(book))}).week;
    expect(stones(saved)[3].key).toBe('사과/사과하다');
    expect(stones(saved)[3].x).not.toBe(sky[3].x);
    expect(fruit(saved)[3]).toMatchObject({index:114,key:'사과/사과하다'});
    expect(fruit(saved)[11]).toMatchObject({index:364,word:'작문'});
    expect(starName(saved)).toBe('사과별');
    expect(buddy(saved)).toBe('꼬마 문어');
    expect(yearTree(saved).match(/class="memory-fruit"/g)).toHaveLength(12);
  });
  it('옛 진도도 새로 풀지 않고 꾸밀 수 있으며 잠긴 날과 잘못된 선택은 무시한다', () => {
    const week = readLog(JSON.stringify({steps:[6,6,6,6,5]}));
    expect(unlocked(week,0)).toBe(true);
    expect(week.planetV1).toBeUndefined();
    expect(choose(week,0,3)).toBe(false);
    expect(choose(week,0,1)).toBe(true);
    expect(choose(week,1,-1)).toBe(false);
    expect(choose(week,7,0)).toBe(false);
    const restored = readLog(JSON.stringify({...week,planetV1:{...week.planetV1,
      1:{pick:2,at:5},2:{pick:'0',at:4},3:{pick:0,at:-1},4:{pick:0,at:2},7:{pick:0,at:2}}}));
    expect(Object.keys(restored.planetV1!)).toEqual(['0']);
    expect(buddy(restored)).toBe('꼬마 문어');
  });
  it('첫 주 저장 기록에서 이어 가며, 건너뛴 꾸미기만 나중에 채워도 엽서가 열린다', () => {
    const first = readLog(JSON.stringify({steps:Array(7).fill(6)}));
    for(let i=0;i<7;i++) choose(first,i,1);
    const log = readLog(JSON.stringify(first));
    expect(regionProgress(log,0).ready).toBe(true);
    expect(regionProgress(log,1).latest).toBeUndefined();
    expect(choose(log,7,1)).toBe(false);
    for(let i=7;i<30;i++){
      log.steps[i]=6;
      if(i!==9) choose(log,i,0);
    }
    expect(finishedPlanet(log,30)).toBe(true);
    expect(finishedPlanet(log)).toBe(false);
    expect(regionProgress(log,1)).toMatchObject({complete:true,missing:9,ready:false});
    expect(choose(log,9,1)).toBe(true);
    const saved=readLog(JSON.stringify(log));
    expect(saved.planetV1).toMatchObject(first.planetV1!);
    expect(buddy(saved)).toBe('꼬마 문어');
    expect(districts.slice(0,5).map((_,r)=>regionProgress(saved,r).ready)).toEqual(Array(5).fill(true));
    expect(districts.slice(0,5).map((_,r)=>regionProgress(saved,r).latest)).toEqual([6,12,17,23,29]);
  });
  it('8일 차부터 모든 선택에 서로 다른 예고가 있고 각 지역의 가족 퀴즈가 비춤으로 읽힌다', () => {
    const log = readLog(JSON.stringify({steps:Array(365).fill(6)}));
    for (const [r,d] of districts.entries()) {
      expect(districtOf(d.start)).toBe(r);
      expect(districtOf(d.end-1)).toBe(r);
      expect(lessonText(d.answer).hits).toHaveLength(2);
    }
    for(let i=7;i<365;i++) {
      expect(teaser(log,i)).toBe(planets[i].next);
      const prompts = planets[i].choices.map(([, , ,prompt],j)=>{
        choose(log,i,j);
        expect(prompt).toBeTruthy();
        expect(teaser(log,i)).toBe(prompt);
        return prompt;
      });
      expect(new Set(prompts).size).toBe(prompts.length);
    }
  });
  it('귀환하면 첫 호수가 가운데 오고, 여행 지도의 마지막 칸에는 하늘역이 남는다', () => {
    const log = readLog(JSON.stringify({steps:Array(30).fill(6)}));
    for(let i=0;i<30;i++) choose(log,i,0);
    choose(log,29,1);
    const home = planetSVG(log);
    const card = planetSVG(log,29,'postcard');
    expect(home.split('class="focused-world"')[1]).toContain('-lake)');
    expect(card.split('class="focused-world"')[1]).toContain('-station)');
    const ids = Array.from((home+card).matchAll(/id="([^"]+)"/g), m=>m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('98일 차 두 가지 사과의 뜻을 비춤 색과 그림으로 구별한다', () => {
    const book = readLog(JSON.stringify({steps:Array(98).fill(6)}));
    const [a,b]=planets[97].choices.map(([word])=>lessonText(word).hits[0]);
    expect(a.tones).not.toEqual(b.tones);
    choose(book,97,0);
    expect(planetSVG(book)).toContain('미안해');
    choose(book,97,1);
    expect(planetSVG(book)).not.toContain('미안해');
  });
  it('좋아하는 낱말을 이름으로 따로 기억하고, 이름 변경과 기기별 꾸미기를 함께 보존한다', () => {
    const a=journal({week:{steps:Array(90).fill(6)}});
    expect(namePlanet(a.week,57)).toBe(false);
    choose(a.week,57,0);
    expect(namePlanet(a.week,57)).toBe(true);
    choose(a.week,57,1);
    const b=journal(a);
    expect(starName(b.week)).toBe('반사별');
    expect(picked(b.week,57)).toBe(1);
    choose(b.week,84,1);
    namePlanet(b.week,84);
    choose(a.week,89,1);
    for(const result of [combine(a,b),combine(b,a)]) {
      expect(starName(result.week)).toBe('초원별');
      expect(picked(result.week,89)).toBe(1);
    }
    expect(journal({week:{steps:[],planetName:a.week.planetName}}).week.planetName).toBeUndefined();
    expect(journal({week:{...a.week,planetName:{day:57,pick:77,at:1}}}).week.planetName).toBeUndefined();
    expect(combine(b,journal({afterReset:true})).week.planetName).toBeUndefined();
  });
  it('100일 편지에는 연속 출석이나 모든 꾸미기가 필요 없고, 첫 친구와 골랐던 풍경이 남는다', () => {
    const book=readLog(JSON.stringify({steps:Array(100).fill(6)}));
    book.steps[34]=5;
    expect(finishedPlanet(book)).toBe(false);
    book.steps[34]=6;
    expect(finishedPlanet(book)).toBe(true);
    expect(courseAccess('free',book).canOpen(99)).toBe(false);
    expect(courseAccess('sequential',book).canOpen(100)).toBe(true);
    choose(book,0,2);choose(book,57,1);choose(book,84,0);namePlanet(book,57);
    expect(messages(book)).toMatchObject({who:'날개 물고기',sky:'수채별',flower:expect.stringContaining('그려'),ride:expect.stringContaining('파란')});
    const art=hundredSky(book);
    const stars=Array.from(art.matchAll(/class="hundred-star" transform="([^"]+)"/g),m=>m[1]);
    expect(stars).toHaveLength(100);
    expect(new Set(stars).size).toBe(100);
    expect(art).not.toMatch(/undefined|NaN/);
  });
  it('기기별 편집을 일차별로 합치며 초기화나 다른 아이에게 섞이지 않는다', () => {
    const a=journal({week:{steps:[6,6],planetV1:{0:{pick:0,at:2},1:{pick:1,at:2}}}});
    const b=journal({week:{steps:[6],planetV1:{0:{pick:2,at:3}}}});
    const merged = combine(a,b);
    expect(merged.week.planetV1).toEqual(combine(b,a).week.planetV1);
    expect(buddy(merged.week)).toBe('날개 물고기');
    expect(picked(merged.week,1)).toBe(1);
    expect(journal().week.planetV1).toBeUndefined();
    const reset = journal({afterReset:true});
    expect(combine(merged,reset).week.planetV1).toBeUndefined();
    expect(mergeGuest(reset,merged).week.planetV1).toEqual(merged.week.planetV1);
  });
});
