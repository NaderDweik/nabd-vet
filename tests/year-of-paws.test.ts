import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanWalks, parseMinutes, summarizeYear, validateWalk, walkErrors, yearsOffered, SAMPLE_SUMMARY, type Walk } from '../src/features/year-of-paws/logic';
import type { Appt, Pet, WeightEntry } from '../src/site/logic';

const TODAY = '2026-12-15';
const pets: Pet[] = [
  { id: 'p1', name: 'Luna', species: 'dog', breed: '', birth: '2020-01-01', weight: 12, createdAt: 1 },
  { id: 'p2', name: 'Miso', species: 'cat', breed: '', birth: '2021-01-01', weight: 4, createdAt: 2 },
];
const walk = (id: string, petId: string, day: string, minutes: number): Walk => ({ id, petId, day, minutes, createdAt: 1 });
const w = (id: string, petId: string, day: string, kg: number): WeightEntry => ({ id, petId, day, kg });
const appt = (id: string, petId: string, day: string): Appt => ({ id, petId, day, time: '10:00', symptoms: [], level: 'routine', note: '', createdAt: 1 });

test('minutes are whole numbers from 1 to 600, anything else is refused', () => {
  assert.equal(parseMinutes('45'), 45);
  assert.equal(parseMinutes(' 600 '), 600);
  assert.equal(parseMinutes('0'), null);
  assert.equal(parseMinutes('601'), null);
  assert.equal(parseMinutes('12.5'), null);
  assert.equal(parseMinutes('-3'), null);
  assert.equal(parseMinutes('abc'), null);
  assert.equal(parseMinutes(''), null);
});

test('a walk can be logged this year or last year, not in the future, for a saved pet', () => {
  const args = { pets, petId: 'p1', day: '2026-12-10', minutes: '30', today: TODAY };
  assert.equal(validateWalk(args), null);
  assert.equal(validateWalk({ ...args, day: '2025-01-03' }), null, 'last year is fine');
  assert.deepEqual(validateWalk({ ...args, day: '2026-12-16' }), { field: 'day', code: 'future' });
  assert.deepEqual(validateWalk({ ...args, day: '2024-06-01' }), { field: 'day', code: 'old' });
  assert.deepEqual(validateWalk({ ...args, day: '2026-02-30' }), { field: 'day', code: 'missing' });
  assert.deepEqual(validateWalk({ ...args, petId: 'ghost' }), { field: 'pet', code: 'missing' });
  assert.deepEqual(validateWalk({ ...args, minutes: '0' }), { field: 'minutes', code: 'range' });
});

test('every wrong field is reported at once, not just the first', () => {
  const errs = walkErrors({ pets, petId: 'p1', day: '2026-12-20', minutes: '0', today: TODAY });
  assert.deepEqual(errs.map((e) => `${e.field}:${e.code}`), ['day:future', 'minutes:range']);
});

test('stored walks that are damaged are dropped, the rest are kept', () => {
  const good = walk('a', 'p1', '2026-03-01', 30);
  const list = cleanWalks([good, { ...good, id: 'b', minutes: 0 }, { ...good, id: 'c', minutes: 1.5 }, { ...good, id: 'd', day: '2026-13-01' }, 'x', null]);
  assert.deepEqual(list.map((x) => x.id), ['a']);
  assert.deepEqual(cleanWalks('nope'), []);
});

test('the year summary counts only this year, only what has happened, and names the pets seen', () => {
  const s = summarizeYear({
    year: '2026', today: TODAY, pets,
    walks: [walk('a', 'p1', '2026-03-01', 30), walk('b', 'p1', '2026-03-05', 20), walk('c', 'p2', '2025-12-30', 99), walk('d', 'p2', '2026-12-20', 10)],
    weights: [w('w1', 'p1', '2026-01-10', 11.2), w('w2', 'p1', '2026-11-01', 12.4), w('w3', 'p2', '2026-06-01', 4)],
    appts: [appt('x', 'p2', '2026-05-05'), appt('y', 'p2', '2026-12-30')],
  });
  assert.equal(s.walks, 2);
  assert.equal(s.walkMinutes, 50);
  assert.equal(s.weighed, 3);
  assert.deepEqual(s.changes, [{ petId: 'p1', from: 11.2, to: 12.4 }], 'a change needs two readings in the year');
  assert.equal(s.visits, 1, 'a visit later in the year has not happened yet');
  assert.deepEqual(s.petIds, ['p1', 'p2']);
  assert.equal(s.hasData, true);
});

test('an empty year has no data, so the page shows labelled sample numbers instead', () => {
  const s = summarizeYear({ year: '2025', today: TODAY, pets, walks: [], weights: [], appts: [] });
  assert.equal(s.hasData, false);
  assert.equal(s.walks, 0);
  assert.equal(SAMPLE_SUMMARY.hasData, false);
  assert.ok(SAMPLE_SUMMARY.walks > 0, 'the sample shows a plausible year');
});

test('the card offers this year and the one before, and at the turn of the year too', () => {
  assert.deepEqual(yearsOffered('2026-12-15'), ['2026', '2025']);
  assert.deepEqual(yearsOffered('2027-01-02'), ['2027', '2026']);
});
