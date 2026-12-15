// Medication schedule: which doses are due, given, upcoming or missed. Pure functions, no DOM.
// Days are YYYY-MM-DD on the visitor's own calendar; times are HH:MM local time.
import { addDays, fmtDay, parseDay } from '../../site/logic';

export type Med = { id: string; petId: string; name: string; dose: string; times: string[]; startDay: string; days: number; createdAt: number };
export type Taken = Record<string, true>;
export type Status = 'taken' | 'due' | 'upcoming' | 'missed';
export type Dose = { key: string; med: Med; day: string; time: string; status: Status };
export type FieldError = { field: 'pet' | 'name' | 'dose' | 'time' | 'startDay' | 'days'; code: 'missing' | 'long' | 'invalid' | 'range' | 'duplicate' | 'future' | 'unknown' };

/** Minutes after a dose time during which it is still "due" rather than "missed". */
export const GRACE_MIN = 120;
export const MAX_TIMES = 4;
export const MAX_DAYS = 365;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const toMin = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const doseKey = (medId: string, day: string, time: string): string => `${medId}|${day}|${time}`;

/** A course is active from its start day, for "days" days (0 means ongoing). */
export function isActive(m: Med, day: string): boolean {
  if (day < m.startDay) return false;
  if (m.days > 0 && day >= addDays(m.startDay, m.days)) return false;
  return true;
}

export function statusOf(day: string, time: string, today: string, nowMin: number, given: boolean): Status {
  if (given) return 'taken';
  if (day < today) {
    // A late-evening dose is still "due" just after midnight.
    const sinceMidnight = nowMin + 1440 - toMin(time);
    return addDays(day, 1) === today && sinceMidnight <= GRACE_MIN ? 'due' : 'missed';
  }
  if (day > today) return 'upcoming';
  const t = toMin(time);
  if (nowMin < t) return 'upcoming';
  return nowMin - t <= GRACE_MIN ? 'due' : 'missed';
}

/** True when a dose time was already well past when the course was saved, so it was never being tracked. */
export function beforeTracking(m: Med, day: string, time: string): boolean {
  const [y, mo, d] = day.split('-').map(Number);
  const at = new Date(y, mo - 1, d, Number(time.slice(0, 2)), Number(time.slice(3, 5))).getTime();
  return at < m.createdAt - GRACE_MIN * 60000;
}

/** All doses for one day, in time order. Doses from before the course was saved are left out, unless ticked. */
export function dosesFor(meds: Med[], day: string, today: string, nowMin: number, taken: Taken): Dose[] {
  const out: Dose[] = [];
  for (const m of meds) {
    if (!isActive(m, day)) continue;
    for (const time of m.times) {
      const key = doseKey(m.id, day, time);
      if (taken[key] !== true && beforeTracking(m, day, time)) continue;
      out.push({ key, med: m, day, time, status: statusOf(day, time, today, nowMin, taken[key] === true) });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time) || a.med.name.localeCompare(b.med.name));
}

/** Missed doses on the last n days, counting today. Doses on days before a course started are not counted. */
export function missedLastDays(meds: Med[], today: string, nowMin: number, taken: Taken, n = 7): Dose[] {
  const out: Dose[] = [];
  for (let i = 0; i < n; i++) {
    const day = addDays(today, -i);
    out.push(...dosesFor(meds, day, today, nowMin, taken).filter((d) => d.status === 'missed'));
  }
  return out;
}

const isTime = (x: string) => TIME_RE.test(x);
/** A real calendar day. parseDay alone would roll month 13 over into the next year. */
const isDay = (x: unknown): x is string => typeof x === 'string' && DAY_RE.test(x) && parseDay(x) !== null && fmtDay(parseDay(x)!) === x;

/** Checks the form. Returns the first problem, or null when the course can be saved. */
export function validateMed(
  raw: { petId: string; name: string; dose: string; times: string[]; startDay: string; days: string },
  pets: { id: string }[],
  today: string,
): FieldError | null {
  if (!pets.some((p) => p.id === raw.petId)) return { field: 'pet', code: 'missing' };
  const name = raw.name.trim();
  if (!name) return { field: 'name', code: 'missing' };
  if (name.length > 40) return { field: 'name', code: 'long' };
  if (raw.dose.trim().length > 40) return { field: 'dose', code: 'long' };
  const times = raw.times.map((x) => x.trim()).filter((x) => x !== '');
  if (times.length === 0) return { field: 'time', code: 'missing' };
  if (times.length > MAX_TIMES) return { field: 'time', code: 'range' };
  for (const t of times) if (!isTime(t)) return { field: 'time', code: 'invalid' };
  if (new Set(times).size !== times.length) return { field: 'time', code: 'duplicate' };
  if (!isDay(raw.startDay)) return { field: 'startDay', code: 'missing' };
  if (raw.startDay > addDays(today, 365)) return { field: 'startDay', code: 'future' };
  const days = raw.days.trim() === '' ? NaN : Number(raw.days);
  if (!Number.isInteger(days) || days < 0 || days > MAX_DAYS) return { field: 'days', code: 'range' };
  return null;
}

/** Builds a saved course from checked values. Times are sorted and kept unique. */
export function makeMed(
  raw: { petId: string; name: string; dose: string; times: string[]; startDay: string; days: string },
  id: string,
  now: number,
): Med {
  const times = [...new Set(raw.times.map((x) => x.trim()).filter((x) => x !== ''))].sort();
  return { id, petId: raw.petId, name: raw.name.trim(), dose: raw.dose.trim(), times, startDay: raw.startDay, days: Number(raw.days.trim() || 0), createdAt: now };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Keeps only well-formed courses from storage. */
export function cleanMeds(x: unknown): Med[] {
  if (!Array.isArray(x)) return [];
  return x.filter(
    (m): m is Med =>
      isObj(m) &&
      typeof m.id === 'string' &&
      typeof m.petId === 'string' &&
      typeof m.name === 'string' && m.name.trim() !== '' && m.name.length <= 40 &&
      typeof m.dose === 'string' && m.dose.length <= 40 &&
      Array.isArray(m.times) && m.times.length >= 1 && m.times.length <= MAX_TIMES &&
      m.times.every((t) => typeof t === 'string' && isTime(t)) &&
      isDay(m.startDay) &&
      typeof m.days === 'number' && Number.isInteger(m.days) && m.days >= 0 && m.days <= MAX_DAYS &&
      typeof m.createdAt === 'number',
  );
}

/** Keeps only true marks, for storage. */
export function cleanTaken(x: unknown): Taken {
  if (!isObj(x)) return {};
  const out: Taken = {};
  for (const [k, v] of Object.entries(x)) if (v === true && k.split('|').length === 3) out[k] = true;
  return out;
}
