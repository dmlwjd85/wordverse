import { conceptKey, type Concept } from './generalTerms';
import chapters from './culture.json';

export const cultureChapters = chapters.map((chapter) => chapter.title);
export const cultureMonths: Concept[][] = chapters.map((chapter) => chapter.terms);
export const cultureCalendar = cultureMonths.flat();
export const cultureTerms = new Map(cultureCalendar.map((t) => [conceptKey(t), t]));
