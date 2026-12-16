// Feeding estimate for dogs and cats: resting energy, a life-stage and activity factor, then grams of food.
// A starting point only. Pure functions, no DOM.

export type Calc = 'dog' | 'cat';
export type Activity = 'low' | 'normal' | 'high';
export type Field = 'species' | 'kg' | 'months' | 'activity' | 'kcal';
export type FieldError = { field: Field; code: 'missing' | 'range' | 'invalid' };
export type Values = { species: Calc; kg: number; months: number; activity: Activity; kcalPerGram: number };
export type Plan = { rer: number; mer: number; grams: number; perMeal: number; growing: boolean };
export type Raw = { species: string; kg: string; months: string; activity: string; kcal: string };

export const LIMITS = {
  kg: { dog: [0.5, 90], cat: [0.5, 15] } as Record<Calc, [number, number]>,
  months: [1, 300] as [number, number],
  kcal: [0.5, 9] as [number, number],
  defaultKcal: '3.5',
};

const ACTIVITIES: Activity[] = ['low', 'normal', 'high'];

/** Multiplier on resting energy. Growing animals (under 12 months) use one growth factor. */
export function factor(species: Calc, months: number, activity: Activity): number {
  if (months < 12) return species === 'dog' ? 2.0 : 2.5;
  const adult: Record<Calc, Record<Activity, number>> = {
    dog: { low: 1.4, normal: 1.6, high: 2.0 },
    cat: { low: 1.0, normal: 1.2, high: 1.4 },
  };
  return adult[species][activity];
}

/** Resting energy requirement in kcal per day (70 x kg^0.75). */
export function rer(kg: number): number {
  return 70 * Math.pow(kg, 0.75);
}

const toFive = (g: number) => Math.max(5, Math.round(g / 5) * 5);

/** Full daily plan. Grams are rounded to the nearest 5 g; the meal split is two meals a day. */
export function plan(v: Values): Plan {
  const r = rer(v.kg);
  const f = factor(v.species, v.months, v.activity);
  const mer = r * f;
  const grams = toFive(mer / v.kcalPerGram);
  return {
    rer: Math.round(r),
    mer: Math.round(mer),
    grams,
    perMeal: toFive(grams / 2),
    growing: v.months < 12,
  };
}

const num = (x: string) => (x.trim() === '' ? NaN : Number(x));

/** Checks the raw form values. Returns the first problem, or the clean values. */
export function parse(raw: Raw): { ok: true; values: Values } | { ok: false; error: FieldError } {
  if (raw.species !== 'dog' && raw.species !== 'cat') return { ok: false, error: { field: 'species', code: 'invalid' } };
  const species = raw.species as Calc;

  const kg = num(raw.kg);
  if (raw.kg.trim() === '') return { ok: false, error: { field: 'kg', code: 'missing' } };
  const [kgMin, kgMax] = LIMITS.kg[species];
  if (!Number.isFinite(kg) || kg < kgMin || kg > kgMax) return { ok: false, error: { field: 'kg', code: 'range' } };

  const months = num(raw.months);
  if (raw.months.trim() === '') return { ok: false, error: { field: 'months', code: 'missing' } };
  if (!Number.isInteger(months) || months < LIMITS.months[0] || months > LIMITS.months[1]) return { ok: false, error: { field: 'months', code: 'range' } };

  if (!(ACTIVITIES as string[]).includes(raw.activity)) return { ok: false, error: { field: 'activity', code: 'invalid' } };

  const kcal = num(raw.kcal);
  if (raw.kcal.trim() === '') return { ok: false, error: { field: 'kcal', code: 'missing' } };
  if (!Number.isFinite(kcal) || kcal < LIMITS.kcal[0] || kcal > LIMITS.kcal[1]) return { ok: false, error: { field: 'kcal', code: 'range' } };

  return { ok: true, values: { species, kg, months, activity: raw.activity as Activity, kcalPerGram: kcal } };
}
