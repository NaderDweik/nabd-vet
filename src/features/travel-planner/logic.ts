// Pet travel planner: counts the paperwork back from the travel date. Pure functions, no DOM.
// The steps are typical planning points, not the rules of any country.
import { SPECIES, type Species } from '../../site/content';
import { addDays, diffDays, fmtDay, parseDay, type Dose } from '../../site/logic';

export type View = 'book' | 'vaccines';
export type Step = { id: string; daysBefore: number; species?: Species[]; view?: View };
export type Form = { petId: string; country: string; travel: string };
export type TripError = { field: 'pet' | 'country' | 'travel'; code: 'missing' | 'long' | 'past' | 'far' };
export type StepStatus = 'passed' | 'today' | 'ahead';
export type Timing = 'ample' | 'tight' | 'urgent';
export type Rabies = 'none' | 'current' | 'overdue' | 'beforeTrip' | 'later';

export const COUNTRY_MAX = 60;
export const MAX_AHEAD_DAYS = 730;

/** Days before travel. Rabies applies to dogs and cats only, as the vaccine engine does. */
export const STEPS: Step[] = [
  { id: 'rules', daysBefore: 84 },
  { id: 'micro', daysBefore: 60 },
  { id: 'rabies', daysBefore: 42, species: ['dog', 'cat'], view: 'vaccines' },
  { id: 'parasites', daysBefore: 21 },
  { id: 'certbook', daysBefore: 14, view: 'book' },
  { id: 'cert', daysBefore: 10 },
  { id: 'airline', daysBefore: 7 },
  { id: 'papers', daysBefore: 3 },
];

export function isRealDay(s: string): boolean {
  const t = parseDay(s);
  return t !== null && fmtDay(t) === s;
}

/** Returns the first problem with a trip, or null when the plan can be shown. */
export function validateTrip(f: Form, pets: { id: string }[], today: string): TripError | null {
  if (!pets.some((p) => p.id === f.petId)) return { field: 'pet', code: 'missing' };
  const country = f.country.trim();
  if (!country) return { field: 'country', code: 'missing' };
  if (country.length > COUNTRY_MAX) return { field: 'country', code: 'long' };
  if (!isRealDay(f.travel)) return { field: 'travel', code: 'missing' };
  if (f.travel <= today) return { field: 'travel', code: 'past' };
  if (diffDays(today, f.travel) > MAX_AHEAD_DAYS) return { field: 'travel', code: 'far' };
  return null;
}

/** How much time is left, in planning terms. */
export function timingFor(daysLeft: number): Timing {
  if (daysLeft >= 84) return 'ample';
  if (daysLeft >= 21) return 'tight';
  return 'urgent';
}

export function stepsFor(species: string | undefined, travel: string, today: string) {
  if (!species || !(SPECIES as readonly string[]).includes(species)) return [];
  return STEPS.filter((s) => !s.species || s.species.includes(species as Species)).map((s) => {
    const date = addDays(travel, -s.daysBefore);
    const status: StepStatus = date < today ? 'passed' : date === today ? 'today' : 'ahead';
    return { id: s.id, date, status, view: s.view };
  });
}

/** What the saved vaccine record says about rabies before this trip. */
export function rabiesFor(doses: Dose[], travel: string, today: string): Rabies {
  const next = doses
    .filter((d) => d.vax === 'rabies' && !d.doneDay)
    .sort((a, b) => (a.dueDay < b.dueDay ? -1 : a.dueDay > b.dueDay ? 1 : 0))[0];
  if (!doses.some((d) => d.vax === 'rabies')) return 'none';
  if (!next) return 'current';
  if (next.dueDay < today) return 'overdue';
  if (next.dueDay <= travel) return 'beforeTrip';
  return 'later';
}
