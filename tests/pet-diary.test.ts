import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanDiary, isRealDay, needsCall, remove, summary, timeline, upsert, validateEntry, type Entry, type Form } from '../src/features/pet-diary/logic';

const TODAY = '2026-12-15';
const PETS = [{ id: 'p1', birth: '2022-03-01' }, { id: 'p2', birth: '2026-12-01' }];
const good: Form = { petId: 'p1', day: '2026-12-14', mood: 'ok', appetite: 'full', symptoms: [], note: '' };
const entry = (over: Partial<Entry>): Entry => ({ id: 'e', petId: 'p1', day: TODAY, mood: 'good', appetite: 'full', symptoms: [], note: '', createdAt: 1, ...over });

test('a normal day validates, and an empty symptom list is fine', () => {
  assert.equal(validateEntry(good, PETS, TODAY), null);
});

test('dates must be real, not in the future, and not before the pet was born', () => {
  const cases: [Partial<Form>, string, string][] = [
    [{ day: '2026-02-30' }, 'day', 'missing'],
    [{ day: '14/12/2026' }, 'day', 'missing'],
    [{ day: '2026-12-16' }, 'day', 'future'],
    [{ day: '2022-02-28' }, 'day', 'early'],
    [{ petId: 'p2', day: '2026-11-30' }, 'day', 'early'],
    [{ petId: 'ghost' }, 'pet', 'missing'],
  ];
  for (const [patch, field, code] of cases) {
    const err = validateEntry({ ...good, ...patch }, PETS, TODAY);
    assert.deepEqual(err && { field: err.field, code: err.code }, { field, code }, JSON.stringify(patch));
  }
  assert.equal(validateEntry({ ...good, petId: 'p2', day: '2026-12-01' }, [{ id: 'p2', birth: '2026-12-01' }], TODAY), null, 'born that day is fine');
});

test('a day needs a mood and an appetite, and only known signs are accepted', () => {
  assert.equal(validateEntry({ ...good, mood: '' }, PETS, TODAY)?.field, 'mood');
  assert.equal(validateEntry({ ...good, appetite: 'lots' }, PETS, TODAY)?.field, 'appetite');
  assert.equal(validateEntry({ ...good, symptoms: ['vomit', 'made-up'] }, PETS, TODAY)?.code, 'invalid');
  assert.equal(validateEntry({ ...good, note: 'x'.repeat(201) }, PETS, TODAY)?.code, 'long');
  assert.equal(validateEntry({ ...good, note: 'x'.repeat(200) }, PETS, TODAY), null);
});

test('isRealDay rejects impossible calendar dates, including leap years', () => {
  assert.equal(isRealDay('2028-02-29'), true);
  assert.equal(isRealDay('2026-02-29'), false);
  assert.equal(isRealDay('2026-4-1'), false);
});

test('one pet has one entry per day: saving again replaces it and keeps its id', () => {
  const first = upsert([], { petId: 'p1', day: TODAY, mood: 'good', appetite: 'full', symptoms: [], note: 'a' }, 'id1', 10);
  const again = upsert(first, { petId: 'p1', day: TODAY, mood: 'poorly', appetite: 'none', symptoms: ['noeat'], note: 'b' }, 'id2', 20);
  assert.equal(again.length, 1);
  assert.deepEqual(again[0], { id: 'id1', petId: 'p1', day: TODAY, mood: 'poorly', appetite: 'none', symptoms: ['noeat'], note: 'b', createdAt: 10 });
  assert.equal(first[0].note, 'a', 'the old list is not changed');
});

test('another pet, or another day, gets its own entry', () => {
  let list = upsert([], { petId: 'p1', day: TODAY, mood: 'good', appetite: 'full', symptoms: [], note: '' }, 'a', 1);
  list = upsert(list, { petId: 'p2', day: TODAY, mood: 'good', appetite: 'full', symptoms: [], note: '' }, 'b', 2);
  list = upsert(list, { petId: 'p1', day: '2026-12-14', mood: 'good', appetite: 'full', symptoms: [], note: '' }, 'c', 3);
  assert.equal(list.length, 3);
  assert.equal(remove(list, 'b').length, 2);
});

test('the timeline shows one pet, newest day first', () => {
  const list = [
    entry({ id: 'a', day: '2026-12-10' }),
    entry({ id: 'b', day: '2026-12-12' }),
    entry({ id: 'c', petId: 'p2', day: '2026-12-15' }),
  ];
  assert.deepEqual(timeline(list, 'p1').map((e) => e.id), ['b', 'a']);
  assert.deepEqual(timeline(list, 'nobody'), []);
});

test('the vet summary counts only the last 14 days, today included', () => {
  const list = [
    entry({ id: 'today', day: TODAY, appetite: 'none', mood: 'low', symptoms: ['vomit'] }),
    entry({ id: 'day13', day: '2026-12-02', appetite: 'some', mood: 'poorly', symptoms: ['vomit', 'itch'] }),
    entry({ id: 'day14', day: '2026-12-01', appetite: 'none', mood: 'poorly', symptoms: ['vomit'] }),
    entry({ id: 'other', petId: 'p2', day: TODAY, appetite: 'none' }),
  ];
  const sum = summary(list, 'p1', TODAY);
  assert.equal(sum.count, 2);
  assert.equal(sum.notEating, 1);
  assert.equal(sum.quietOrPoorly, 2);
  assert.deepEqual(sum.symptomCounts, { vomit: 2, itch: 1 });
});

test('a sign on the site emergency list asks the visitor to call now', () => {
  assert.equal(needsCall(['breathing']), true);
  assert.equal(needsCall(['vomit', 'breathing']), true);
  assert.equal(needsCall(['itch']), false);
  assert.equal(needsCall([]), false);
});

test('stored entries that are damaged are dropped or cleaned, not crashed on', () => {
  assert.deepEqual(cleanDiary('nope'), []);
  assert.deepEqual(cleanDiary(null), []);
  const kept = cleanDiary([
    { id: 'ok', petId: 'p1', day: TODAY, mood: 'good', appetite: 'full', symptoms: ['vomit', 'gone-id', 7], note: 'hi', createdAt: 1 },
    { id: 'badday', petId: 'p1', day: '2026-02-30', mood: 'good', appetite: 'full', symptoms: [], note: '', createdAt: 1 },
    { id: 'badmood', petId: 'p1', day: TODAY, mood: 'angry', appetite: 'full', symptoms: [], note: '', createdAt: 1 },
    { petId: 'p1', day: TODAY, mood: 'good', appetite: 'full', symptoms: [], note: '', createdAt: 1 },
  ]);
  assert.equal(kept.length, 1);
  assert.deepEqual(kept[0].symptoms, ['vomit']);
});
