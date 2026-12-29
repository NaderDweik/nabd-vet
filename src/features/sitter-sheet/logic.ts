// Sitter sheet: feeding, medicine and emergency notes packed into the link itself (base64url of compact UTF-8 JSON).
// Nothing is sent anywhere. Pure, no DOM.
import { SPECIES, type Species } from '../../site/content';
import { diffDays, fmtDay, parseDay, type Pet } from '../../site/logic';

export interface Sheet { v: 1; p: string; s: Species; u: string; f: string; m: string; e: string }
export type SheetError = { field: 'pet' | 'until' | 'notes'; code: 'missing' | 'past' | 'far' | 'long' | 'phone' };

export const MAX_LINK = 2048; // characters in the packed link
export const MAX_TEXT = 400;  // characters per note
export const MAX_DAYS = 31;   // the link can run for at most this many days

/** A phone number or a street address must not travel in a link. Spaces, brackets and dashes are ignored, then 7 digits in a row is a number. */
export function hasPhoneLike(text: string): boolean {
  const latin = text.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x6f0));
  return /\d{7,}/.test(latin.replace(/[\s().+-]/g, ''));
}

/** A real calendar day, so 2026-02-30 is refused. */
export function isRealDay(s: string): boolean {
  const t = parseDay(s);
  return t !== null && fmtDay(t) === s;
}

const b64url = (bytes: Uint8Array): string => {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export function encodeSheet(sheet: Sheet): { ok: true; d: string } | { ok: false; why: 'long' | 'phone' } {
  if ([sheet.f, sheet.m, sheet.e].some(hasPhoneLike)) return { ok: false, why: 'phone' };
  const d = b64url(new TextEncoder().encode(JSON.stringify(sheet)));
  return d.length <= MAX_LINK ? { ok: true, d } : { ok: false, why: 'long' };
}

export type DecodeWhy = 'missing' | 'broken' | 'field' | 'phone';

export type Opened =
  | { ok: true; sheet: Sheet; ended: boolean }
  | { ok: false; why: DecodeWhy };

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Opens a packed link. Every field is checked by itself; a broken or edited link never throws. */
export function decodeSheet(d: string | null | undefined, today: string): Opened {
  if (!d) return { ok: false, why: 'missing' };
  if (d.length > MAX_LINK || !/^[A-Za-z0-9_-]+$/.test(d) || d.length % 4 === 1) return { ok: false, why: 'broken' };
  let v: unknown;
  try {
    const std = d.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    v = JSON.parse(text);
  } catch {
    return { ok: false, why: 'broken' };
  }
  if (!isObj(v) || v.v !== 1) return { ok: false, why: 'broken' };
  const name = typeof v.p === 'string' ? v.p.trim() : '';
  const note = (x: unknown) => typeof x === 'string' && x.length <= MAX_TEXT;
  if (!name || name.length > 24) return { ok: false, why: 'field' };
  if (!(SPECIES as string[]).includes(v.s as string)) return { ok: false, why: 'field' };
  if (typeof v.u !== 'string' || !isRealDay(v.u)) return { ok: false, why: 'field' };
  if (!note(v.f) || !note(v.m) || !note(v.e)) return { ok: false, why: 'field' };
  const f = v.f as string, m = v.m as string, e = v.e as string;
  if (!f.trim() && !m.trim() && !e.trim()) return { ok: false, why: 'field' };
  if ([f, m, e].some(hasPhoneLike)) return { ok: false, why: 'phone' };
  const sheet: Sheet = { v: 1, p: name, s: v.s as Species, u: v.u, f, m, e };
  return { ok: true, sheet, ended: v.u < today };
}

/** Checks the owner's form before a link is made. */
export function validateSheet(o: { pet: Pet | undefined; until: string; f: string; m: string; e: string; today: string }): SheetError | null {
  if (!o.pet) return { field: 'pet', code: 'missing' };
  if (!isRealDay(o.until)) return { field: 'until', code: 'missing' };
  if (o.until < o.today) return { field: 'until', code: 'past' };
  if (diffDays(o.today, o.until) > MAX_DAYS) return { field: 'until', code: 'far' };
  if (![o.f, o.m, o.e].some((t) => t.trim())) return { field: 'notes', code: 'missing' };
  if ([o.f, o.m, o.e].some((t) => t.length > MAX_TEXT)) return { field: 'notes', code: 'long' };
  if ([o.f, o.m, o.e].some(hasPhoneLike)) return { field: 'notes', code: 'phone' };
  return null;
}

export function sheetFor(pet: Pet, until: string, f: string, m: string, e: string): Sheet {
  return { v: 1, p: pet.name.trim(), s: pet.species, u: until, f: f.trim(), m: m.trim(), e: e.trim() };
}
