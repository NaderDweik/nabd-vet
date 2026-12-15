// Pet diary: one entry per pet per day, checked and kept on the device. Pure functions, no DOM.
import { symptoms } from '../../site/content';
import { diffDays, fmtDay, parseDay, triage, type Pet } from '../../site/logic';

export const MOODS = ['good', 'ok', 'low', 'poorly'] as const;
export const APPETITES = ['full', 'some', 'none'] as const;
export type Mood = (typeof MOODS)[number];
export type Appetite = (typeof APPETITES)[number];
export type Entry = { id: string; petId: string; day: string; mood: Mood; appetite: Appetite; symptoms: string[]; note: string; createdAt: number };
export type Form = { petId: string; day: string; mood: string; appetite: string; symptoms: string[]; note: string };
export type DiaryError = { field: 'pet' | 'day' | 'mood' | 'appetite' | 'symptoms' | 'note'; code: 'missing' | 'future' | 'early' | 'invalid' | 'long' };

export const NOTE_MAX = 200;
export const WINDOW_DAYS = 14;
const SYMPTOM_IDS = symptoms.map((s) => s.id);

/** A real calendar day: 2026-02-30 is rejected even though Date.UTC would roll it over. */
export function isRealDay(s: string): boolean {
  const t = parseDay(s);
  return t !== null && fmtDay(t) === s;
}

/** Returns the first problem with a diary day, or null when it can be saved. */
export function validateEntry(f: Form, pets: Pick<Pet, 'id' | 'birth'>[], today: string): DiaryError | null {
  const pet = pets.find((p) => p.id === f.petId);
  if (!pet) return { field: 'pet', code: 'missing' };
  if (!isRealDay(f.day)) return { field: 'day', code: 'missing' };
  if (f.day > today) return { field: 'day', code: 'future' };
  if (f.day < pet.birth) return { field: 'day', code: 'early' };
  if (!(MOODS as readonly string[]).includes(f.mood)) return { field: 'mood', code: 'missing' };
  if (!(APPETITES as readonly string[]).includes(f.appetite)) return { field: 'appetite', code: 'missing' };
  if (f.symptoms.some((id) => !SYMPTOM_IDS.includes(id))) return { field: 'symptoms', code: 'invalid' };
  if (f.note.trim().length > NOTE_MAX) return { field: 'note', code: 'long' };
  return null;
}

/** True when a ticked sign is an emergency on the site's own triage list. */
export function needsCall(ids: string[]): boolean {
  return triage(ids) === 'emergency';
}

/** Adds the entry, or replaces the one the same pet already has for that day (keeping its id and creation time). */
export function upsert(entries: Entry[], next: Omit<Entry, 'id' | 'createdAt'>, newId: string, now: number): Entry[] {
  const i = entries.findIndex((e) => e.petId === next.petId && e.day === next.day);
  if (i === -1) return [...entries, { ...next, id: newId, createdAt: now }];
  const old = entries[i];
  return entries.map((e, j) => (j === i ? { ...next, id: old.id, createdAt: old.createdAt } : e));
}

export function remove(entries: Entry[], id: string): Entry[] {
  return entries.filter((e) => e.id !== id);
}

/** One pet's days, newest first. */
export function timeline(entries: Entry[], petId: string): Entry[] {
  return entries
    .filter((e) => e.petId === petId)
    .sort((a, b) => (a.day === b.day ? b.createdAt - a.createdAt : a.day < b.day ? 1 : -1));
}

/** What the vet needs to see: counts over the last WINDOW_DAYS days, today included. */
export function summary(entries: Entry[], petId: string, today: string) {
  const recent = entries.filter((e) => e.petId === petId && diffDays(e.day, today) >= 0 && diffDays(e.day, today) < WINDOW_DAYS);
  const symptomCounts: Record<string, number> = {};
  for (const e of recent) for (const id of e.symptoms) symptomCounts[id] = (symptomCounts[id] ?? 0) + 1;
  return {
    count: recent.length,
    notEating: recent.filter((e) => e.appetite === 'none').length,
    quietOrPoorly: recent.filter((e) => e.mood === 'low' || e.mood === 'poorly').length,
    symptomCounts,
  };
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';

/** Keeps only well-formed entries from storage, and drops symptom ids that no longer exist. */
export function cleanDiary(x: unknown): Entry[] {
  if (!Array.isArray(x)) return [];
  return x.flatMap((e): Entry[] => {
    if (!isObj(e) || typeof e.id !== 'string' || typeof e.petId !== 'string' || typeof e.day !== 'string' || !isRealDay(e.day)) return [];
    if (!(MOODS as readonly string[]).includes(e.mood as string) || !(APPETITES as readonly string[]).includes(e.appetite as string)) return [];
    if (typeof e.note !== 'string' || typeof e.createdAt !== 'number') return [];
    const symptomsIn = Array.isArray(e.symptoms) ? e.symptoms.filter((id): id is string => typeof id === 'string' && SYMPTOM_IDS.includes(id)) : [];
    return [{ id: e.id, petId: e.petId, day: e.day, mood: e.mood as Mood, appetite: e.appetite as Appetite, symptoms: symptomsIn, note: e.note, createdAt: e.createdAt }];
  });
}
