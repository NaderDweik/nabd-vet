// First-aid cards: which situation is shown and which pet note applies. Pure functions, no DOM.

export const SITUATIONS = ['choking', 'heatstroke', 'bleeding', 'poisoning'] as const;
export type Situation = (typeof SITUATIONS)[number];

export function isSituation(x: string): x is Situation {
  return (SITUATIONS as readonly string[]).includes(x);
}

/** The note for a pet's species, or an empty string when the species is unknown or missing. */
export function petNote(notes: Record<string, string>, species: string | undefined): string {
  if (!species || !Object.prototype.hasOwnProperty.call(notes, species)) return '';
  return notes[species];
}
