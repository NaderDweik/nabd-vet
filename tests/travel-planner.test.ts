import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COUNTRY_MAX, rabiesFor, stepsFor, timingFor, validateTrip, type Form } from '../src/features/travel-planner/logic';
import { strings } from '../src/features/travel-planner/strings';
import { SPECIES } from '../src/site/content';
import type { Dose } from '../src/site/logic';

const TODAY = '2026-12-15';
const TRAVEL = '2027-03-01';
const pets = [{ id: 'p1' }];
const good: Form = { petId: 'p1', country: 'Germany', travel: TRAVEL };

test('a complete trip validates', () => {
  assert.equal(validateTrip(good, pets, TODAY), null);
});

test('each trip field reports its own problem', () => {
  const cases: [Partial<Form>, string, string][] = [
    [{ petId: 'ghost' }, 'pet', 'missing'],
    [{ country: '   ' }, 'country', 'missing'],
    [{ country: 'x'.repeat(COUNTRY_MAX + 1) }, 'country', 'long'],
    [{ travel: '' }, 'travel', 'missing'],
    [{ travel: '2027-02-29' }, 'travel', 'missing'],
    [{ travel: TODAY }, 'travel', 'past'],
    [{ travel: '2026-12-01' }, 'travel', 'past'],
    [{ travel: '2030-01-01' }, 'travel', 'far'],
  ];
  for (const [patch, field, code] of cases) {
    const err = validateTrip({ ...good, ...patch }, pets, TODAY);
    assert.deepEqual(err && { field: err.field, code: err.code }, { field, code }, JSON.stringify(patch));
  }
});

test('the steps count back from the travel date, and the rabies step is for dogs and cats only', () => {
  const dog = stepsFor('dog', TRAVEL, '2026-01-01');
  assert.equal(dog.find((s) => s.id === 'rules')?.date, '2026-12-07', 'twelve weeks before 1 March');
  assert.equal(dog.find((s) => s.id === 'rabies')?.date, '2027-01-18', 'six weeks before');
  assert.ok(dog.find((s) => s.id === 'rabies'));
  assert.equal(stepsFor('rabbit', TRAVEL, TODAY).some((s) => s.id === 'rabies'), false);
  assert.equal(stepsFor('bird', TRAVEL, TODAY).some((s) => s.id === 'rabies'), false);
  assert.equal(stepsFor('fish', TRAVEL, TODAY).length, 0);
});

test('a step is passed, today or ahead, compared with today', () => {
  const steps = stepsFor('cat', '2026-12-20', TODAY);
  const status = Object.fromEntries(steps.map((s) => [s.id, s.status]));
  assert.equal(status.rules, 'passed');
  assert.equal(status.airline, 'passed', 'seven days before the 20th is the 13th');
  assert.equal(status.papers, 'ahead', 'three days before the 20th is the 17th');
  const day = stepsFor('dog', '2026-12-18', TODAY).find((s) => s.id === 'papers');
  assert.equal(day?.date, TODAY);
  assert.equal(day?.status, 'today');
});

test('timing shows how much time is left, and the thresholds are exact', () => {
  assert.equal(timingFor(84), 'ample');
  assert.equal(timingFor(83), 'tight');
  assert.equal(timingFor(21), 'tight');
  assert.equal(timingFor(20), 'urgent');
  assert.equal(timingFor(3), 'urgent');
});

const dose = (over: Partial<Dose>): Dose => ({ key: 'r:0', vax: 'rabies', dueDay: '2026-12-01', doneDay: null, status: 'overdue', ...over });

test('the saved record says whether a rabies dose is overdue, needed before the trip, or later', () => {
  assert.equal(rabiesFor([], TRAVEL, TODAY), 'none', 'no rabies in the record');
  assert.equal(rabiesFor([dose({ doneDay: '2026-12-01', dueDay: '2026-12-01' })], TRAVEL, TODAY), 'current');
  assert.equal(rabiesFor([dose({ dueDay: '2026-12-01' })], TRAVEL, TODAY), 'overdue');
  assert.equal(rabiesFor([dose({ dueDay: '2027-01-20', status: 'due' })], TRAVEL, TODAY), 'beforeTrip');
  assert.equal(rabiesFor([dose({ dueDay: '2027-06-01', status: 'due' })], TRAVEL, TODAY), 'later');
  const mixed = [dose({ key: 'a', doneDay: '2026-01-01', dueDay: '2026-01-01' }), dose({ key: 'b', dueDay: '2027-01-20', status: 'due' })];
  assert.equal(rabiesFor(mixed, TRAVEL, TODAY), 'beforeTrip', 'the next dose that is not done counts');
});

test('every step has text in both languages and every species name is known', () => {
  for (const lang of ['en', 'ar'] as const) {
    for (const id of ['rules', 'micro', 'rabies', 'parasites', 'certbook', 'cert', 'airline', 'papers']) {
      const item = (strings[lang].steps as Record<string, { title: string; detail: string }>)[id];
      assert.ok(item?.title && item.detail, `${lang} ${id}`);
    }
  }
  assert.equal(SPECIES.length, 4);
});

test('the copy says requirements differ by country and must be confirmed with authorities and a vet', () => {
  for (const lang of ['en', 'ar'] as const) {
    assert.ok(strings[lang].disclaimer.length > 40, lang);
  }
  assert.match(strings.en.disclaimer, /differ by country/i);
  assert.match(strings.en.disclaimer, /authorit/i);
  assert.match(strings.en.disclaimer, /vet/i);
  assert.match(strings.ar.disclaimer, /تختلف.*دولة/);
  assert.match(strings.ar.disclaimer, /الجهات المختصة/);
  assert.match(strings.ar.disclaimer, /طبيب/);
});
