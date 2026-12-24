// Breed guide: which breeds exist, how to find one by name, and whether two picks can be compared. Pure functions, no DOM.
import { SPECIES, type Species } from '../../site/content';

export type Size = 'small' | 'medium' | 'large';
export type Level = 'low' | 'medium' | 'high';
export type Breed = { id: string; species: Species; en: string; ar: string; size: Size; energy: Level; grooming: Level };

/** Typical adults of each breed. These are rough guides, not rules for any one animal. */
export const BREEDS: Breed[] = [
  { id: 'labrador', species: 'dog', en: 'Labrador Retriever', ar: 'لابرادور ريتريفر', size: 'large', energy: 'high', grooming: 'low' },
  { id: 'german-shepherd', species: 'dog', en: 'German Shepherd', ar: 'الراعي الألماني', size: 'large', energy: 'high', grooming: 'medium' },
  { id: 'golden-retriever', species: 'dog', en: 'Golden Retriever', ar: 'غولدن ريتريفر', size: 'large', energy: 'high', grooming: 'medium' },
  { id: 'french-bulldog', species: 'dog', en: 'French Bulldog', ar: 'البولدوغ الفرنسي', size: 'small', energy: 'low', grooming: 'low' },
  { id: 'english-bulldog', species: 'dog', en: 'English Bulldog', ar: 'البولدوغ الإنجليزي', size: 'medium', energy: 'low', grooming: 'low' },
  { id: 'dachshund', species: 'dog', en: 'Dachshund', ar: 'داكس هوند', size: 'small', energy: 'medium', grooming: 'low' },
  { id: 'miniature-poodle', species: 'dog', en: 'Miniature Poodle', ar: 'بودل صغير', size: 'small', energy: 'high', grooming: 'high' },
  { id: 'chihuahua', species: 'dog', en: 'Chihuahua', ar: 'تشيهواوا', size: 'small', energy: 'medium', grooming: 'low' },
  { id: 'domestic-shorthair', species: 'cat', en: 'Domestic shorthair', ar: 'قطة محلية قصيرة الشعر', size: 'medium', energy: 'medium', grooming: 'low' },
  { id: 'persian', species: 'cat', en: 'Persian', ar: 'الفارسية', size: 'medium', energy: 'low', grooming: 'high' },
  { id: 'siamese', species: 'cat', en: 'Siamese', ar: 'السيامي', size: 'medium', energy: 'high', grooming: 'low' },
  { id: 'maine-coon', species: 'cat', en: 'Maine Coon', ar: 'ماين كون', size: 'large', energy: 'medium', grooming: 'high' },
  { id: 'british-shorthair', species: 'cat', en: 'British Shorthair', ar: 'البريطاني قصير الشعر', size: 'medium', energy: 'low', grooming: 'medium' },
  { id: 'holland-lop', species: 'rabbit', en: 'Holland Lop', ar: 'هولاند لوب', size: 'small', energy: 'medium', grooming: 'medium' },
  { id: 'netherland-dwarf', species: 'rabbit', en: 'Netherland Dwarf', ar: 'نذرلاند دوارف', size: 'small', energy: 'high', grooming: 'medium' },
  { id: 'lionhead', species: 'rabbit', en: 'Lionhead', ar: 'ليون هد', size: 'small', energy: 'medium', grooming: 'high' },
  { id: 'budgerigar', species: 'bird', en: 'Budgerigar (budgie)', ar: 'ببغاء البادجي', size: 'small', energy: 'high', grooming: 'low' },
  { id: 'cockatiel', species: 'bird', en: 'Cockatiel', ar: 'الكوكاتيل', size: 'small', energy: 'high', grooming: 'low' },
  { id: 'african-grey', species: 'bird', en: 'African Grey', ar: 'الببغاء الرمادي الأفريقي', size: 'medium', energy: 'high', grooming: 'low' },
];

export function breedsFor(species: string | undefined): Breed[] {
  if (!species || !(SPECIES as readonly string[]).includes(species)) return [];
  return BREEDS.filter((b) => b.species === species);
}

export function breedById(id: string): Breed | undefined {
  return BREEDS.find((b) => b.id === id);
}

/** Lower-case, Arabic diacritics removed, alef and taa marbuta folded, spaces collapsed. */
export function normalizeName(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[ً-ٰٟ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * The breed a pet's typed breed refers to, by English or Arabic name. Unknown or empty text gives undefined.
 * A short form such as "Labrador" or "Golden" also matches when it is the start of exactly one breed (4 letters or more).
 */
export function findBreed(text: string, species?: string): Breed | undefined {
  const want = normalizeName(text);
  if (!want) return undefined;
  const pool = BREEDS.filter((b) => !species || b.species === species);
  const exact = pool.find((b) => normalizeName(b.en) === want || normalizeName(b.ar) === want);
  if (exact || want.length < 4) return exact;
  const starts = pool.filter((b) => [b.en, b.ar].some((n) => normalizeName(n).startsWith(`${want} `)));
  return starts.length === 1 ? starts[0] : undefined;
}

/** Two picks can be compared only when they are different breeds of the same species. */
export function canCompare(a: string, b: string): 'ok' | 'same' | 'missing' {
  const x = breedById(a);
  const y = breedById(b);
  if (!x || !y || x.species !== y.species) return 'missing';
  return x.id === y.id ? 'same' : 'ok';
}
