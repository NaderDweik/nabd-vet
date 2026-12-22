// New pet checklist: tasks counted from the day a pet came home, per species. Pure functions, no DOM.
import { SPECIES, type Species } from '../../site/content';
import { addDays, diffDays, fmtDay, parseDay } from '../../site/logic';

export type Task = { id: string; offset: number; view?: 'book' | 'vaccines' | 'food' };
export type Status = 'done' | 'overdue' | 'today' | 'later';

export const DAYS = 30;
export const ARRIVAL_PAST_DAYS = 365;
export const ARRIVAL_AHEAD_DAYS = 60;

/** Each task is due a number of days after the pet came home (day 0 is the arrival day). */
export const CHECKLIST: Record<Species, Task[]> = {
  dog: [
    { id: 'dog-id', offset: 0 },
    { id: 'dog-food', offset: 0 },
    { id: 'dog-routine', offset: 1 },
    { id: 'dog-vet', offset: 2, view: 'book' },
    { id: 'dog-micro', offset: 14 },
    { id: 'dog-vax', offset: 14, view: 'vaccines' },
    { id: 'dog-walks', offset: 14, view: 'vaccines' },
    { id: 'dog-train', offset: 21 },
  ],
  cat: [
    { id: 'cat-room', offset: 0 },
    { id: 'cat-litter', offset: 0 },
    { id: 'cat-food', offset: 0 },
    { id: 'cat-vet', offset: 2, view: 'book' },
    { id: 'cat-micro', offset: 3 },
    { id: 'cat-scratch', offset: 7 },
    { id: 'cat-vax', offset: 8, view: 'vaccines' },
    { id: 'cat-meet', offset: 14 },
    { id: 'cat-indoors', offset: 14 },
  ],
  rabbit: [
    { id: 'rabbit-hay', offset: 0 },
    { id: 'rabbit-quiet', offset: 0 },
    { id: 'rabbit-proof', offset: 3, view: 'food' },
    { id: 'rabbit-vet', offset: 2, view: 'book' },
    { id: 'rabbit-diet', offset: 7 },
    { id: 'rabbit-vax', offset: 14, view: 'vaccines' },
    { id: 'rabbit-handle', offset: 14 },
  ],
  bird: [
    { id: 'bird-room', offset: 0 },
    { id: 'bird-fumes', offset: 0 },
    { id: 'bird-diet', offset: 1, view: 'food' },
    { id: 'bird-vet', offset: 2, view: 'book' },
    { id: 'bird-cover', offset: 3 },
    { id: 'bird-trust', offset: 14 },
  ],
};

export function tasksFor(species: string | undefined): Task[] {
  if (!species || !(SPECIES as readonly string[]).includes(species)) return [];
  return [...CHECKLIST[species as Species]].sort((a, b) => a.offset - b.offset);
}

/** The day a task is due, as YYYY-MM-DD. */
export function dueDay(arrival: string, task: Task): string {
  return addDays(arrival, task.offset);
}

export function statusOf(task: Task, arrival: string, today: string, doneDay: string | undefined): Status {
  if (doneDay) return 'done';
  const due = dueDay(arrival, task);
  if (due === today) return 'today';
  return due < today ? 'overdue' : 'later';
}

/** Which day of the first 30 the pet is on: 1 on the arrival day. Negative before it arrives, above 30 after. */
export function dayNumber(arrival: string, today: string): number {
  return diffDays(arrival, today) + 1;
}

export function progress(tasks: Task[], arrival: string, today: string, done: Record<string, string>, petId: string) {
  const total = tasks.length;
  const finished = tasks.filter((t) => done[doneKey(petId, t.id)]).length;
  const overdue = tasks.filter((t) => statusOf(t, arrival, today, done[doneKey(petId, t.id)]) === 'overdue').length;
  return { total, finished, overdue };
}

export function doneKey(petId: string, taskId: string): string {
  return `${petId}:${taskId}`;
}

/** The arrival day for a pet that has no date set: the local day it was added. */
export function localDayOf(ms: number): string {
  const d = new Date(ms);
  return fmtDay(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

/** A real day within a year back and sixty days ahead of today. */
export function validArrival(day: string, today: string): 'missing' | 'range' | null {
  const t = parseDay(day);
  if (t === null || fmtDay(t) !== day) return 'missing';
  if (day > addDays(today, ARRIVAL_AHEAD_DAYS) || day < addDays(today, -ARRIVAL_PAST_DAYS)) return 'range';
  return null;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';

/** Keeps only real days from storage. */
export function cleanDays(x: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (isObj(x)) for (const [k, v] of Object.entries(x)) if (typeof v === 'string' && parseDay(v) !== null && fmtDay(parseDay(v)!) === v) out[k] = v;
  return out;
}

