import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageText, normalizePhone, phoneOk, validate, type Form } from '../src/features/lost-pet-poster/logic';

const TODAY = '2026-12-15';
const good: Form = { petId: 'p1', colour: 'Ginger', place: 'Abdoun, near the mosque', date: '2026-12-14', description: 'Wears a blue collar', phone: '+962 79 123 4567', reward: '' };
const pets = [{ id: 'p1' }];

test('a complete poster validates', () => {
  assert.equal(validate(good, pets, TODAY), null);
});

test('each field reports its own problem, and the date cannot be in the future', () => {
  const cases: [Partial<Form>, string, string][] = [
    [{ petId: 'ghost' }, 'pet', 'missing'],
    [{ colour: 'x'.repeat(41) }, 'colour', 'long'],
    [{ place: '  ' }, 'place', 'missing'],
    [{ place: 'x'.repeat(81) }, 'place', 'long'],
    [{ date: '' }, 'date', 'missing'],
    [{ date: '2026-12-16' }, 'date', 'future'],
    [{ description: 'x'.repeat(201) }, 'description', 'long'],
    [{ phone: '' }, 'phone', 'missing'],
    [{ phone: '079-123' }, 'phone', 'invalid'],
    [{ phone: '+962 abc 4567' }, 'phone', 'invalid'],
    [{ reward: 'x'.repeat(61) }, 'reward', 'long'],
  ];
  for (const [patch, field, code] of cases) {
    const err = validate({ ...good, ...patch }, pets, TODAY);
    assert.deepEqual(err && { field: err.field, code: err.code }, { field, code }, JSON.stringify(patch));
  }
  assert.equal(validate({ ...good, date: TODAY }, pets, TODAY), null, 'today is allowed');
});

test('phone numbers keep digits and a leading plus, and reject too short or too long', () => {
  assert.equal(normalizePhone(' +962 (79) 123-4567 '), '+962791234567');
  assert.equal(phoneOk('0791234567'), true);
  assert.equal(phoneOk('+962 79 123 4567'), true);
  assert.equal(phoneOk('123456'), false, 'six digits is too short');
  assert.equal(phoneOk('1234567890123456'), false, 'sixteen digits is too long');
  assert.equal(phoneOk('+96+27912345'), false, 'a plus only works at the start');
});

test('age is written in words for English, with the singular and plural forms', () => {
  assert.equal(ageText('2023-12-15', TODAY, 'en'), '3 years');
  assert.equal(ageText('2026-11-15', TODAY, 'en'), '1 month');
  assert.equal(ageText('2024-10-15', TODAY, 'en'), '2 years 2 months');
  assert.equal(ageText('2026-12-01', TODAY, 'en'), 'under a month');
  assert.equal(ageText('2027-01-01', TODAY, 'en'), '', 'a birthday after today gives no age');
});

test('age is written in Arabic with the right plural form for each count', () => {
  assert.equal(ageText('2025-12-15', TODAY, 'ar'), 'سنة');
  assert.equal(ageText('2024-12-15', TODAY, 'ar'), 'سنتان');
  assert.equal(ageText('2021-12-15', TODAY, 'ar'), '5 سنوات');
  assert.equal(ageText('2014-12-15', TODAY, 'ar'), '12 سنة');
  assert.equal(ageText('2024-12-15', '2026-12-15', 'ar'), 'سنتان');
  assert.equal(ageText('2026-09-15', TODAY, 'ar'), '3 أشهر');
  assert.equal(ageText('2026-12-01', TODAY, 'ar'), 'أقل من شهر');
});
