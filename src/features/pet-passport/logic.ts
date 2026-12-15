// Pet passport: the record built from saved pets, weights and vaccines, plus the microchip number kept on the device. Pure, no DOM.
import { seriesFor, type Dose, type WeightEntry } from '../../site/logic';

/** Microchip numbers per pet id. Stored under the site's own prefix, so the privacy centre lists it. */
export type Chips = Record<string, string>;

/** Digits only, optional spaces. ISO chips have 15 digits; older ones 9 to 15. Empty means "not given". */
export function chipError(raw: string): 'digits' | 'length' | null {
  const t = raw.trim();
  if (t === '') return null;
  if (!/^[0-9 ]+$/.test(t)) return 'digits';
  const n = t.replace(/ /g, '').length;
  return n >= 9 && n <= 15 ? null : 'length';
}

/** Spaces between groups are kept as one space, so "985 112 000 123" reads the same everywhere. */
export const cleanChip = (raw: string): string => raw.trim().replace(/ +/g, ' ');

/** Keeps only valid chip numbers from storage, one per pet. */
export function cleanChips(x: unknown): Chips {
  const out: Chips = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  for (const [petId, v] of Object.entries(x)) {
    if (typeof v === 'string' && chipError(v) === null && v.trim() !== '') out[petId] = cleanChip(v);
  }
  return out;
}

/** The latest weights for one pet, newest first. */
export function recentWeights(entries: WeightEntry[], petId: string, n: number): WeightEntry[] {
  return seriesFor(entries, petId).slice(-n).reverse();
}

/** Counts for the summary line above the vaccine table. */
export function vaccineSummary(doses: Dose[]): { done: number; overdue: number; total: number } {
  return {
    total: doses.length,
    done: doses.filter((d) => d.status === 'done').length,
    overdue: doses.filter((d) => d.status === 'overdue').length,
  };
}
