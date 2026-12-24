// Shared with CatchHunter. Build its offline copy with tools/export-hunter.mjs.
export const ranks = ['견습','F','E','D','C','B','A','S','SS','SSS'];
export const names = ['빨강','주황','노랑','초록','파랑','남색','보라','분홍','은빛','금빛'];
export const tones = ['#ff716e','#ffa452','#ffe264','#68f4a3','#59beff','#969eff','#d495ff','#ff86c6','#bfc8da','#f6c552'];
export const thresholds = [0,3,10,30,60,100,180,365,730,1095];
export const rankName = (tier:number) => tier === 1 ? ranks[0] : ranks[tier-1]+'급';
export function milestone(tier:number) {
  if(tier===1) return '시작할 때';
  if(tier===9) return '청소년편 완주';
  if(tier===10) return '성인편 완주';
  return tier===8 ? '기본편 완주' : '기본편 '+thresholds[tier-1]+'일 차 완료';
}
export type CourseLog = {
  steps?: number[]; teenV1?: Record<string,number>; adultV1?: Record<string,number>; general?: string[];
};
export type Curriculum = { basic:number[]; teen:string[]; adult:string[] };
export function years(book:CourseLog, plan:Curriculum) {
  let basic=0,teen=0,adult=0;
  // Visiting a later lesson in preview or legacy free navigation is not completing a course.
  for (const goal of plan.basic) {
    if(book.steps?.[basic]!==goal) break;
    basic++;
  }
  for(const key of plan.teen) {
    if(book.teenV1?.[key]!==4) break;
    teen++;
  }
  const learned=new Set(book.general);
  for(const key of plan.adult) {
    const raw=book.adultV1?.[key]??0;
    if(Number.isInteger(raw)&&raw>=0&&raw<=63&&(raw|Number(learned.has(key)))===63) adult++;
  }
  const total=basic+(basic===365 ? teen+(teen===365?adult:0) : 0);
  return { basic,teen,adult,total };
}
export function eligible(total:number, next:number) {
  return Number.isInteger(next) && next>=2 && next<=10 && total>=thresholds[next-1];
}
export function remaining(total:number, next:number) {
  if(next>10) return '모든 등급을 획득했어요';
  const stage=total<365?'기본편':total<730?'청소년편':'성인편';
  if(eligible(total,next)) return rankName(next)+' 시험 응시 가능';
  const goal=Math.min(thresholds[next-1],total<365?365:total<730?730:1095);
  return stage+' '+(goal-total)+'개 수업 남음';
}
export function requirements(tier:number) {
  const total=tier<5?5:tier<8?6:tier===8?8:tier===9?10:12;
  const ink=[0,0,0,0,0,0,0,3,6,10][tier-1];
  return {total,ink,need:total-1,inkNeed:Math.max(0,ink-1)};
}
