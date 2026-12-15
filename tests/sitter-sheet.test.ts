import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeSheet, encodeSheet, hasPhoneLike, isRealDay, sheetFor, validateSheet, MAX_LINK, type Sheet } from '../src/features/sitter-sheet/logic';
import type { Pet } from '../src/site/logic';

const TODAY = '2026-12-15';
const base: Sheet = { v: 1, p: 'Luna', s: 'dog', u: '2026-12-20', f: 'Dry food, 180 g at 8 and 18', m: 'Joint tablet with dinner', e: 'Vomiting twice: call the clinic' };
const pet: Pet = { id: 'p1', name: 'Luna', species: 'dog', breed: '', birth: '2020-01-01', weight: 12, createdAt: 1 };

test('a sheet round-trips through the link, including Arabic and emoji', () => {
  const s: Sheet = { ...base, p: 'لونا', f: 'طعام جاف ١٨٠ غ 🐶', m: 'قرص مفاصل مع العشاء' };
  const enc = encodeSheet(s);
  assert.equal(enc.ok, true);
  if (!enc.ok) return;
  assert.match(enc.d, /^[A-Za-z0-9_-]+$/, 'the link carries only URL-safe characters');
  const opened = decodeSheet(enc.d, TODAY);
  assert.ok(opened.ok);
  if (opened.ok) assert.deepEqual(opened.sheet, s);
});

test('a sheet that is too big for the link is refused, not cut', () => {
  const big = { ...base, f: 'ش'.repeat(400), m: 'ش'.repeat(400), e: 'ش'.repeat(400) };
  const enc = encodeSheet(big);
  assert.deepEqual(enc, { ok: false, why: 'long' });
  assert.ok(MAX_LINK >= 2000);
});

test('phone numbers and long digit runs are caught, dosage numbers are not', () => {
  assert.equal(hasPhoneLike('call +962 79 555 0199'), true);
  assert.equal(hasPhoneLike('0795550199'), true);
  assert.equal(hasPhoneLike('Dry food 180 g at 8 and 18'), false);
  assert.equal(hasPhoneLike('2 tablets, 500 mg, 08:00 and 20:00'), false);
  assert.deepEqual(encodeSheet({ ...base, e: 'Ring 0795 550 199 first' }), { ok: false, why: 'phone' });
});

test('a link with a phone number in it, made by hand, is refused on opening', () => {
  const raw = Buffer.from(JSON.stringify({ ...base, e: 'call 0795550199' }), 'utf8').toString('base64url');
  assert.deepEqual(decodeSheet(raw, TODAY), { ok: false, why: 'phone' });
});

test('broken links fail softly: missing, not base64, not JSON, wrong version', () => {
  assert.deepEqual(decodeSheet(null, TODAY), { ok: false, why: 'missing' });
  assert.deepEqual(decodeSheet('', TODAY), { ok: false, why: 'missing' });
  assert.deepEqual(decodeSheet('not valid!!', TODAY), { ok: false, why: 'broken' });
  assert.deepEqual(decodeSheet('abcde', TODAY), { ok: false, why: 'broken' });
  assert.deepEqual(decodeSheet(Buffer.from('{not json', 'utf8').toString('base64url'), TODAY), { ok: false, why: 'broken' });
  assert.deepEqual(decodeSheet(Buffer.from(JSON.stringify({ ...base, v: 2 }), 'utf8').toString('base64url'), TODAY), { ok: false, why: 'broken' });
  assert.deepEqual(decodeSheet('A'.repeat(MAX_LINK + 4), TODAY), { ok: false, why: 'broken' });
});

test('each field is checked by itself: species, date, name and empty notes', () => {
  const link = (o: object) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
  assert.equal(decodeSheet(link({ ...base, s: 'dragon' }), TODAY).ok, false);
  assert.equal(decodeSheet(link({ ...base, u: '2026-02-30' }), TODAY).ok, false, 'no 30 February');
  assert.equal(decodeSheet(link({ ...base, u: '20/12/2026' }), TODAY).ok, false);
  assert.equal(decodeSheet(link({ ...base, p: '   ' }), TODAY).ok, false);
  assert.equal(decodeSheet(link({ ...base, f: '', m: '', e: '  ' }), TODAY).ok, false, 'a sheet with no notes says nothing');
  assert.equal(decodeSheet(link({ ...base, f: 5 }), TODAY).ok, false);
});

test('the end date decides whether the sheet has ended, on the day itself it is still open', () => {
  const link = encodeSheet(base);
  if (!link.ok) throw new Error('setup');
  const on = decodeSheet(link.d, '2026-12-20');
  const after = decodeSheet(link.d, '2026-12-21');
  assert.ok(on.ok && on.ended === false);
  assert.ok(after.ok && after.ended === true);
});

test('the owner form refuses a past date, a date beyond the limit, empty notes and a phone number', () => {
  const args = { pet, today: TODAY, f: 'Food', m: '', e: '' };
  assert.equal(validateSheet({ ...args, until: '2026-12-20' }), null);
  assert.deepEqual(validateSheet({ ...args, until: '2026-12-14' }), { field: 'until', code: 'past' });
  assert.deepEqual(validateSheet({ ...args, until: '2027-03-01' }), { field: 'until', code: 'far' });
  assert.deepEqual(validateSheet({ ...args, until: '2026-13-01' }), { field: 'until', code: 'missing' });
  assert.deepEqual(validateSheet({ ...args, until: '2026-12-20', f: ' ' }), { field: 'notes', code: 'missing' });
  assert.deepEqual(validateSheet({ ...args, until: '2026-12-20', e: 'ring 0795550199' }), { field: 'notes', code: 'phone' });
  assert.deepEqual(validateSheet({ ...args, until: '2026-12-20', pet: undefined }), { field: 'pet', code: 'missing' });
});

test('the sheet takes the pet name and species and trims the notes', () => {
  const s = sheetFor(pet, '2026-12-20', '  Food  ', '', ' Call us ');
  assert.deepEqual(s, { v: 1, p: 'Luna', s: 'dog', u: '2026-12-20', f: 'Food', m: '', e: 'Call us' });
  assert.equal(isRealDay('2028-02-29'), true);
  assert.equal(isRealDay('2027-02-29'), false);
});
