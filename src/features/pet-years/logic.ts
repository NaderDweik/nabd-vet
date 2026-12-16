// Pet age in human years, as a rough rule of thumb, with a life stage per species. Pure functions, no DOM.
// Dogs and cats get a number. Rabbits get life stages only. Birds vary too much by species for one number.

export type Species = 'dog' | 'cat' | 'rabbit' | 'bird';
export type Size = 'small' | 'medium' | 'large';
export type Stage = 'young' | 'adult' | 'senior';
export type Raw = { species: string; years: string; months: string; size: string };
export type FieldError = { field: 'species' | 'years' | 'months' | 'size'; code: 'missing' | 'range' | 'invalid' | 'zero' };
export type Values = { species: Species; totalMonths: number; size: Size };
export type Result = { humanYears: number | null; stage: Stage | null; seniorFrom: number | null };

export const LIMITS = { years: [0, 30] as [number, number], months: [0, 11] as [number, number] };
const SPECIES: Species[] = ['dog', 'cat', 'rabbit', 'bird'];
const SIZES: Size[] = ['small', 'medium', 'large'];

/** Years after the second birthday, per year of life (cats age a little more slowly than dogs). */
const AFTER_TWO: Record<'dog' | 'cat', Record<Size, number>> = {
  dog: { small: 4, medium: 5, large: 6 },
  cat: { small: 4, medium: 4, large: 4 },
};

/** Life stage limits in years: young below the first value, senior from the second. */
const STAGE_YEARS: Record<Species, { young: number; senior: number } | null> = {
  dog: { young: 2, senior: 7 },
  cat: { young: 2, senior: 11 },
  rabbit: { young: 1, senior: 5 },
  bird: null,
};

/** Human years for a pet age in months. Year one counts 15, year two adds 9, then a fixed amount per year. */
export function humanYears(species: Species, totalMonths: number, size: Size): number | null {
  if (species === 'rabbit' || species === 'bird') return null;
  const years = totalMonths / 12;
  const perYear = AFTER_TWO[species][size];
  const first = Math.min(years, 1) * 15;
  const second = Math.max(0, Math.min(years, 2) - 1) * 9;
  const later = Math.max(0, years - 2) * perYear;
  return Math.round(first + second + later);
}

/** Dogs of large size age faster, so their senior stage starts a year earlier. */
export function seniorFrom(species: Species, size: Size): number | null {
  const limits = STAGE_YEARS[species];
  if (!limits) return null;
  return species === 'dog' && size === 'large' ? limits.senior - 1 : limits.senior;
}

export function stageFor(species: Species, totalMonths: number, size: Size): Stage | null {
  const limits = STAGE_YEARS[species];
  const senior = seniorFrom(species, size);
  if (!limits || senior === null) return null;
  const years = totalMonths / 12;
  if (years < limits.young) return 'young';
  if (years >= senior) return 'senior';
  return 'adult';
}

export function result(v: Values): Result {
  const senior = seniorFrom(v.species, v.size);
  return {
    humanYears: humanYears(v.species, v.totalMonths, v.size),
    stage: stageFor(v.species, v.totalMonths, v.size),
    seniorFrom: senior,
  };
}

const whole = (x: string, [min, max]: [number, number]) => {
  if (x.trim() === '') return { error: 'missing' as const };
  const n = Number(x);
  if (!Number.isInteger(n) || n < min || n > max) return { error: 'range' as const };
  return { value: n };
};

/** Checks the raw form values. Returns the first problem, or clean values. */
export function parse(raw: Raw): { ok: true; values: Values } | { ok: false; error: FieldError } {
  if (!(SPECIES as string[]).includes(raw.species)) return { ok: false, error: { field: 'species', code: 'invalid' } };
  const size = raw.size as Size;
  if (!(SIZES as string[]).includes(raw.size)) return { ok: false, error: { field: 'size', code: 'invalid' } };
  const y = whole(raw.years, LIMITS.years);
  if (y.error) return { ok: false, error: { field: 'years', code: y.error } };
  const m = whole(raw.months, LIMITS.months);
  if (m.error) return { ok: false, error: { field: 'months', code: m.error } };
  const totalMonths = y.value! * 12 + m.value!;
  if (totalMonths === 0) return { ok: false, error: { field: 'years', code: 'zero' } };
  return { ok: true, values: { species: raw.species as Species, totalMonths, size } };
}
