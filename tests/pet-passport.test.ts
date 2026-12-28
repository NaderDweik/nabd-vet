import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chipError, cleanChip, cleanChips, recentWeights, vaccineSummary } from '../src/features/pet-passport/logic';
import { buildSchedule, type Pet, type WeightEntry } from '../src/site/logic';
import { strings } from '../src/features/pet-passport/strings';

const pet: Pet = { id: 'p1', name: 'Luna', species: 'dog', breed: '', birth: '2026-01-01', weight: 8, createdAt: 1 };

test('a microchip number is 9 to 15 digits, spaces allowed, and blank means not given', () => {
  assert.equal(chipError(''), null);
  assert.equal(chipError('   '), null);
  assert.equal(chipError('985 112 000 123'), null);
  assert.equal(chipError('985112000123456'), null);
  assert.equal(chipError('123456789'), null);
  assert.equal(chipError('12345678'), 'length');
  assert.equal(chipError('9851120001234567'), 'length');
  assert.equal(chipError('98511A000123'), 'digits');
  assert.equal(chipError('+962 79 555'), 'digits');
});

test('chip spacing is tidied for storage', () => {
  assert.equal(cleanChip('  985   112 000 123 '), '985 112 000 123');
});

test('stored chips that are damaged or not numbers are dropped, the rest survive', () => {
  const out = cleanChips({ p1: '985 112 000 123', p2: 'abc', p3: 42, p4: '', p5: null, p6: ['x'] });
  assert.deepEqual(out, { p1: '985 112 000 123' });
  assert.deepEqual(cleanChips(null), {});
  assert.deepEqual(cleanChips([]), {});
});

test('recent weights are this pet only, newest first, and capped', () => {
  const w = (id: string, petId: string, day: string, kg: number): WeightEntry => ({ id, petId, day, kg });
  const list = [
    w('a', 'p1', '2026-01-01', 7), w('b', 'p2', '2026-03-01', 30), w('c', 'p1', '2026-02-01', 7.5),
    w('d', 'p1', '2026-04-01', 8), w('e', 'p1', '2026-05-01', 8.2),
  ];
  assert.deepEqual(recentWeights(list, 'p1', 2).map((e) => e.day), ['2026-05-01', '2026-04-01']);
  assert.deepEqual(recentWeights(list, 'p1', 10).map((e) => e.id), ['e', 'd', 'c', 'a']);
  assert.deepEqual(recentWeights(list, 'nobody', 6), []);
});

test('the vaccine summary counts done and overdue doses from the real schedule', () => {
  const early = buildSchedule(pet, '2026-01-10', {});
  assert.equal(vaccineSummary(early).overdue, 0);
  const late = buildSchedule(pet, '2026-08-01', {});
  const sum = vaccineSummary(late);
  assert.ok(sum.overdue > 0, 'a dog past its first doses has overdue ones');
  assert.equal(sum.done, 0);
  const key = late[0].key;
  const some = buildSchedule(pet, '2026-08-01', { [`${pet.id}|${key}`]: '2026-07-01' });
  assert.equal(vaccineSummary(some).done, 1);
  assert.equal(late[0].status, "overdue");
  assert.equal(vaccineSummary(some).overdue, sum.overdue - 1);
});

test('English and Arabic strings have the same shape and the age line uses both units', () => {
  assert.equal(strings.en.ageText(1, 1), '1 year, 1 month');
  assert.equal(strings.en.ageText(3, 0), '3 years, 0 months');
  assert.equal(strings.ar.ageText(2, 2), 'سنتان، شهران');
  assert.equal(strings.en.vaxSummary(2, 5, 0), '2 of 5 doses done.');
  assert.equal(strings.en.vaxSummary(2, 5, 1), '2 of 5 doses done, 1 overdue.');
  assert.deepEqual(Object.keys(strings.ar).sort(), Object.keys(strings.en).sort());
});
