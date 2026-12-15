// Pure pet, vaccine, triage, booking and weight logic for Nabd Veterinary Clinic.
// Dates are ISO day strings (YYYY-MM-DD) handled in UTC so that no timezone shifts a day.
import { SPECIES, symptoms, type Level, type Species, type VaxKey } from './content';

export const STORE = 'nabd-vet';
const DAY = 86400000;
const pad = (n: number) => String(n).padStart(2, '0');

export type Pet = { id: string; name: string; species: Species; breed: string; birth: string; weight: number; createdAt: number };
export type WeightEntry = { id: string; petId: string; day: string; kg: number };
export type Appt = { id: string; petId: string; day: string; time: string; symptoms: string[]; level: Level; note: string; createdAt: number };
export type VaxDef = { id: string; vax: VaxKey; weeks: number; repeatWeeks?: number };
export type Dose = { key: string; vax: VaxKey; dueDay: string; doneDay: string | null; status: 'done' | 'overdue' | 'due' };
export type FieldError = { field: string; code: string };

/** Standard schedules, simplified. Doses are counted from the birthday, in weeks. */
export const SCHEDULES: Record<Species, VaxDef[]> = {
  dog: [
    { id: 'dhpp-1', vax: 'dhpp', weeks: 6 },
    { id: 'dhpp-2', vax: 'dhpp', weeks: 10 },
    { id: 'dhpp-3', vax: 'dhpp', weeks: 14 },
    { id: 'dhpp-adult', vax: 'dhpp', weeks: 52, repeatWeeks: 156 },
    { id: 'rabies', vax: 'rabies', weeks: 14, repeatWeeks: 52 },
  ],
  cat: [
    { id: 'fvrcp-1', vax: 'fvrcp', weeks: 8 },
    { id: 'fvrcp-2', vax: 'fvrcp', weeks: 12 },
    { id: 'fvrcp-3', vax: 'fvrcp', weeks: 16 },
    { id: 'fvrcp-adult', vax: 'fvrcp', weeks: 52, repeatWeeks: 156 },
    { id: 'rabies', vax: 'rabies', weeks: 12, repeatWeeks: 52 },
  ],
  rabbit: [{ id: 'rhdv', vax: 'rhdv', weeks: 10, repeatWeeks: 52 }],
  bird: [],
};

export function parseDay(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(t) ? null : t;
}

export function fmtDay(t: number): string {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Today's date on the visitor's own calendar, as YYYY-MM-DD. */
export function localToday(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

export function addDays(day: string, n: number): string {
  const t = parseDay(day);
  return t === null ? day : fmtDay(t + n * DAY);
}

/** Whole days from a to b (positive when b is later). */
export function diffDays(a: string, b: string): number {
  const x = parseDay(a);
  const y = parseDay(b);
  if (x === null || y === null) return 0;
  return Math.round((y - x) / DAY);
}

export function ageParts(birth: string, today: string): { years: number; months: number } {
  const b = parseDay(birth);
  const t = parseDay(today);
  if (b === null || t === null) return { years: 0, months: 0 };
  const bd = new Date(b);
  const td = new Date(t);
  let months = (td.getUTCFullYear() - bd.getUTCFullYear()) * 12 + (td.getUTCMonth() - bd.getUTCMonth());
  if (td.getUTCDate() < bd.getUTCDate()) months -= 1;
  months = Math.max(0, months);
  return { years: Math.floor(months / 12), months: months % 12 };
}

/** Returns the first problem with a new pet, or null when it can be saved. */
export function validatePet(p: { name: string; species: string; breed: string; birth: string; weight: string }, today: string): FieldError | null {
  const name = p.name.trim();
  if (!name) return { field: 'name', code: 'required' };
  if (name.length > 24) return { field: 'name', code: 'long' };
  if (!(SPECIES as string[]).includes(p.species)) return { field: 'species', code: 'invalid' };
  if (p.breed.trim().length > 40) return { field: 'breed', code: 'long' };
  if (parseDay(p.birth) === null) return { field: 'birth', code: 'missing' };
  if (p.birth > today) return { field: 'birth', code: 'future' };
  if (diffDays(p.birth, today) > 30 * 365) return { field: 'birth', code: 'old' };
  if (p.weight.trim() === '') return { field: 'weight', code: 'missing' };
  const w = Number(p.weight);
  if (!Number.isFinite(w) || w < 0.1 || w > 90) return { field: 'weight', code: 'range' };
  return null;
}

export function validateWeight(day: string, kg: string, today: string): FieldError | null {
  if (parseDay(day) === null) return { field: 'day', code: 'missing' };
  if (day > today) return { field: 'day', code: 'future' };
  if (kg.trim() === '') return { field: 'weight', code: 'missing' };
  const w = Number(kg);
  if (!Number.isFinite(w) || w < 0.1 || w > 90) return { field: 'weight', code: 'range' };
  return null;
}

/**
 * Builds the dose list for one pet. Repeating doses show the latest past dose
 * (so an overdue booster is visible) plus the next two, to keep the list short.
 */
export function buildSchedule(pet: Pet, today: string, done: Record<string, string>): Dose[] {
  const out: Dose[] = [];
  const age = diffDays(pet.birth, today);
  for (const d of SCHEDULES[pet.species] ?? []) {
    const step = (d.repeatWeeks ?? 0) * 7;
    const k0 = step ? Math.max(0, Math.floor((age - d.weeks * 7) / step)) : 0;
    const count = step ? 3 : 1;
    for (let k = k0; k < k0 + count; k++) {
      const dueDay = addDays(pet.birth, d.weeks * 7 + k * step);
      const key = `${d.id}:${k}`;
      const doneDay = done[`${pet.id}|${key}`] ?? null;
      const status: Dose['status'] = doneDay ? 'done' : dueDay < today ? 'overdue' : 'due';
      out.push({ key, vax: d.vax, dueDay, doneDay, status });
    }
  }
  return out;
}

export const STATUS_ORDER: Record<Dose['status'], number> = { overdue: 0, due: 1, done: 2 };

const RANK: Record<Level, number> = { routine: 0, soon: 1, urgent: 2, emergency: 3 };

/** The most serious level among the ticked symptoms. */
export function triage(ids: string[]): Level {
  let top: Level = 'routine';
  for (const s of symptoms) {
    if (ids.includes(s.id) && RANK[s.level] > RANK[top]) top = s.level;
  }
  return top;
}

export const CLOSED_DOW = 5; // Friday
export const SLOTS: string[] = (() => {
  const out: string[] = [];
  const blocks: [number, number][] = [
    [9, 13],
    [14, 18],
  ];
  for (const [h0, h1] of blocks) {
    for (let h = h0; h < h1; h++) {
      out.push(`${pad(h)}:00`, `${pad(h)}:30`);
    }
  }
  return out;
})();

/** Deterministic clinic diary: about one slot in five is already taken. */
export function slotTaken(day: string, time: string): boolean {
  let h = 2166136261;
  const s = `${day}|${time}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 5 === 0;
}

export function validateBooking(o: { petId: string; pets: Pet[]; day: string; time: string; today: string }): FieldError | null {
  if (!o.pets.some((p) => p.id === o.petId)) return { field: 'pet', code: 'missing' };
  const t = parseDay(o.day);
  if (t === null) return { field: 'day', code: 'missing' };
  if (o.day < o.today) return { field: 'day', code: 'past' };
  if (diffDays(o.today, o.day) > 60) return { field: 'day', code: 'far' };
  if (new Date(t).getUTCDay() === CLOSED_DOW) return { field: 'day', code: 'closed' };
  if (!SLOTS.includes(o.time)) return { field: 'time', code: 'missing' };
  if (slotTaken(o.day, o.time)) return { field: 'time', code: 'taken' };
  return null;
}

/** Weight series for one pet, oldest first. */
export function seriesFor(entries: WeightEntry[], petId: string): WeightEntry[] {
  return entries
    .filter((e) => e.petId === petId)
    .sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : 1));
}

/** Points for an inline SVG line chart. Horizontal spacing follows the real dates. */
export function chartGeom(series: WeightEntry[], w: number, h: number, pad: number) {
  const kgs = series.map((e) => e.kg);
  const min = Math.min(...kgs);
  const max = Math.max(...kgs);
  const spanKg = max - min || 1;
  const first = parseDay(series[0].day) ?? 0;
  const last = parseDay(series[series.length - 1].day) ?? first;
  const spanDays = Math.max(1, (last - first) / DAY);
  const points = series.map((e) => {
    const d = ((parseDay(e.day) ?? first) - first) / DAY;
    return {
      x: pad + (d / spanDays) * (w - 2 * pad),
      y: h - pad - ((e.kg - min) / spanKg) * (h - 2 * pad),
      kg: e.kg,
      day: e.day,
    };
  });
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return { points, path, min, max };
}

// ---- Safe storage: every access is wrapped, so a blocked or full store never breaks the page. ----
export function loadKey<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${STORE}:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveKey(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(`${STORE}:${key}`, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';

export function cleanPets(x: unknown): Pet[] {
  if (!Array.isArray(x)) return [];
  return x.filter(
    (p): p is Pet =>
      isObj(p) &&
      typeof p.id === 'string' &&
      typeof p.name === 'string' &&
      (SPECIES as string[]).includes(p.species as string) &&
      typeof p.birth === 'string' &&
      parseDay(p.birth) !== null &&
      typeof p.weight === 'number' &&
      typeof p.breed === 'string'
  );
}

export function cleanWeights(x: unknown): WeightEntry[] {
  if (!Array.isArray(x)) return [];
  return x.filter(
    (e): e is WeightEntry =>
      isObj(e) && typeof e.id === 'string' && typeof e.petId === 'string' && typeof e.day === 'string' && parseDay(e.day) !== null && typeof e.kg === 'number'
  );
}

export function cleanAppts(x: unknown): Appt[] {
  if (!Array.isArray(x)) return [];
  return x.filter(
    (a): a is Appt =>
      isObj(a) &&
      typeof a.id === 'string' &&
      typeof a.petId === 'string' &&
      typeof a.day === 'string' &&
      parseDay(a.day) !== null &&
      typeof a.time === 'string' &&
      Array.isArray(a.symptoms) &&
      typeof a.level === 'string'
  );
}

export function cleanDone(x: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (isObj(x)) {
    for (const [k, v] of Object.entries(x)) if (typeof v === 'string') out[k] = v;
  }
  return out;
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}
