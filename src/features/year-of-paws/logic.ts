// Year of paws: walks logged on this page, read together with saved weights and visits, into a year summary. Pure, no DOM.
import { fmtDay, parseDay, seriesFor, type Appt, type Pet, type WeightEntry } from '../../site/logic';

export interface Walk { id: string; petId: string; day: string; minutes: number; createdAt: number }
export type WalkError = { field: 'pet' | 'day' | 'minutes'; code: 'missing' | 'future' | 'old' | 'range' };
export interface Change { petId: string; from: number; to: number }
export interface YearSummary {
  year: string;
  walks: number;
  walkMinutes: number;
  weighed: number;
  changes: Change[];
  visits: number;
  petIds: string[];
  hasData: boolean;
}

export const WALK_MAX = 600;

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const yearOf = (day: string) => day.slice(0, 4);
/** A real calendar day: parseDay alone lets 2026-02-30 roll over into March. */
const realDay = (s: string) => { const t = parseDay(s); return t !== null && fmtDay(t) === s; };

/** Keeps only well-formed walks from storage. */
export function cleanWalks(x: unknown): Walk[] {
  if (!Array.isArray(x)) return [];
  return x.filter(
    (w): w is Walk =>
      isObj(w) && typeof w.id === 'string' && typeof w.petId === 'string' && typeof w.day === 'string' && realDay(w.day)
      && typeof w.minutes === 'number' && Number.isInteger(w.minutes) && w.minutes >= 1 && w.minutes <= WALK_MAX && typeof w.createdAt === 'number'
  );
}

/** Whole minutes from the form. Anything else is refused, not rounded. */
export function parseMinutes(raw: string): number | null {
  const t = raw.trim();
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= WALK_MAX ? n : null;
}

/** Every problem with a walk form, one per field. A walk can be logged for this year or last year, never in the future. */
export function walkErrors(o: { pets: Pet[]; petId: string; day: string; minutes: string; today: string }): WalkError[] {
  const out: WalkError[] = [];
  if (!o.pets.some((p) => p.id === o.petId)) out.push({ field: 'pet', code: 'missing' });
  if (!realDay(o.day)) out.push({ field: 'day', code: 'missing' });
  else if (o.day > o.today) out.push({ field: 'day', code: 'future' });
  else if (![Number(yearOf(o.today)), Number(yearOf(o.today)) - 1].includes(Number(yearOf(o.day)))) out.push({ field: 'day', code: 'old' });
  if (parseMinutes(o.minutes) === null) out.push({ field: 'minutes', code: 'range' });
  return out;
}

/** The first problem, or null. */
export function validateWalk(o: { pets: Pet[]; petId: string; day: string; minutes: string; today: string }): WalkError | null {
  return walkErrors(o)[0] ?? null;
}

/** Reads one year of the visitor's own saved data. Future visits and walks do not count yet. */
export function summarizeYear(o: { year: string; today: string; pets: Pet[]; walks: Walk[]; weights: WeightEntry[]; appts: Appt[] }): YearSummary {
  const inYear = (day: string) => yearOf(day) === o.year && day <= o.today;
  const walks = o.walks.filter((w) => inYear(w.day));
  const visits = o.appts.filter((a) => inYear(a.day));
  const weights = o.weights.filter((w) => inYear(w.day));
  const changes: Change[] = [];
  for (const p of o.pets) {
    const series = seriesFor(weights, p.id);
    if (series.length >= 2) changes.push({ petId: p.id, from: series[0].kg, to: series[series.length - 1].kg });
  }
  const petIds = [...new Set([...walks, ...visits, ...weights].map((e) => e.petId))].sort();
  const walkMinutes = walks.reduce((sum, w) => sum + w.minutes, 0);
  return {
    year: o.year,
    walks: walks.length,
    walkMinutes,
    weighed: weights.length,
    changes,
    visits: visits.length,
    petIds,
    hasData: walks.length + weights.length + visits.length > 0,
  };
}

/** Example numbers for a visitor with nothing saved yet. The page labels them as sample data wherever they show. */
export const SAMPLE_SUMMARY: YearSummary = {
  year: '',
  walks: 42,
  walkMinutes: 1520,
  weighed: 4,
  changes: [{ petId: 'sample', from: 11.2, to: 12.4 }],
  visits: 3,
  petIds: ['sample'],
  hasData: false,
};

export function yearsOffered(today: string): string[] {
  const y = yearOf(today);
  return [y, String(Number(y) - 1)];
}

