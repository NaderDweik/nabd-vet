// Lost pet poster: checks the form and writes the age in words. Pure functions, no DOM.
import { ageParts, diffDays } from '../../site/logic';

export type Field = 'pet' | 'colour' | 'place' | 'date' | 'description' | 'phone' | 'reward';
export type FieldError = { field: Field; code: 'missing' | 'long' | 'invalid' | 'future' };
export type Form = { petId: string; colour: string; place: string; date: string; description: string; phone: string; reward: string };

export const LIMITS = { colour: 40, place: 80, description: 200, reward: 60 };
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Keeps digits and a leading plus; spaces, dashes and brackets are dropped. */
export function normalizePhone(s: string): string {
  return s.trim().replace(/[\s()\-.]/g, '');
}

export function phoneOk(s: string): boolean {
  return /^\+?\d{7,15}$/.test(normalizePhone(s));
}

/** Returns the first problem, or null when the poster can be printed. */
export function validate(f: Form, pets: { id: string }[], today: string): FieldError | null {
  if (!pets.some((p) => p.id === f.petId)) return { field: 'pet', code: 'missing' };
  if (f.colour.trim().length > LIMITS.colour) return { field: 'colour', code: 'long' };
  const place = f.place.trim();
  if (!place) return { field: 'place', code: 'missing' };
  if (place.length > LIMITS.place) return { field: 'place', code: 'long' };
  if (!DAY_RE.test(f.date)) return { field: 'date', code: 'missing' };
  if (f.date > today) return { field: 'date', code: 'future' };
  if (f.description.trim().length > LIMITS.description) return { field: 'description', code: 'long' };
  if (!f.phone.trim()) return { field: 'phone', code: 'missing' };
  if (!phoneOk(f.phone)) return { field: 'phone', code: 'invalid' };
  if (f.reward.trim().length > LIMITS.reward) return { field: 'reward', code: 'long' };
  return null;
}

/** Age in words: "3 years 2 months" in English, or Arabic with the right plural form. */
export function ageText(birth: string, today: string, lang: 'en' | 'ar'): string {
  if (diffDays(birth, today) < 0) return '';
  const { years, months } = ageParts(birth, today);
  if (lang === 'en') {
    const parts = [years ? `${years} ${years === 1 ? 'year' : 'years'}` : '', months ? `${months} ${months === 1 ? 'month' : 'months'}` : ''].filter(Boolean);
    return parts.join(' ') || 'under a month';
  }
  const yr = years === 0 ? '' : years === 1 ? 'سنة' : years === 2 ? 'سنتان' : years <= 10 ? `${years} سنوات` : `${years} سنة`;
  const mo = months === 0 ? '' : months === 1 ? 'شهر' : months === 2 ? 'شهران' : months <= 10 ? `${months} أشهر` : `${months} شهراً`;
  const parts = [yr, mo].filter(Boolean);
  return parts.join(' و') || 'أقل من شهر';
}
