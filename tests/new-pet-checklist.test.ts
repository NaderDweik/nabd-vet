import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKLIST, cleanDays, dayNumber, doneKey, dueDay, localDayOf, progress, statusOf, tasksFor, validArrival, type Task } from '../src/features/new-pet-checklist/logic';
import { strings } from '../src/features/new-pet-checklist/strings';
import { SPECIES } from '../src/site/content';

const TODAY = '2026-12-15';
const ARRIVAL = '2026-12-01';
const vet: Task = { id: 'dog-vet', offset: 2 };

test('each task is due a set number of days after the arrival day', () => {
  assert.equal(dueDay(ARRIVAL, vet), '2026-12-03');
  assert.equal(dueDay('2026-02-28', { id: 'x', offset: 1 }), '2026-03-01', 'month ends roll over');
});

test('a task is done when ticked, otherwise overdue, due today, or later', () => {
  assert.equal(statusOf(vet, ARRIVAL, TODAY, '2026-12-03'), 'done');
  assert.equal(statusOf(vet, ARRIVAL, TODAY, undefined), 'overdue');
  assert.equal(statusOf({ id: 'x', offset: 14 }, ARRIVAL, TODAY, undefined), 'today');
  assert.equal(statusOf({ id: 'x', offset: 30 }, ARRIVAL, TODAY, undefined), 'later');
});

test('the day number is 1 on the arrival day, and goes below 1 before the pet arrives', () => {
  assert.equal(dayNumber(TODAY, TODAY), 1);
  assert.equal(dayNumber(ARRIVAL, TODAY), 15);
  assert.equal(dayNumber('2026-12-20', TODAY), -4);
  assert.equal(dayNumber('2026-11-01', TODAY), 45);
});

test('progress counts ticked tasks and the overdue ones for one pet only', () => {
  const tasks = tasksFor('dog');
  const done = { [doneKey('p1', 'dog-id')]: TODAY, [doneKey('p2', 'dog-vet')]: TODAY, [doneKey('p1', 'dog-vet')]: '2026-12-03' };
  const pr = progress(tasks, ARRIVAL, TODAY, done, 'p1');
  assert.equal(pr.total, tasks.length);
  assert.equal(pr.finished, 2);
  assert.ok(pr.overdue > 0, 'some dog tasks from the first weeks are late');
  assert.equal(progress(tasks, ARRIVAL, TODAY, {}, 'p9').finished, 0);
});

test('every species has tasks, sorted by due day, and unknown species have none', () => {
  for (const sp of SPECIES) {
    const tasks = tasksFor(sp);
    assert.ok(tasks.length >= 6, sp);
    const offsets = tasks.map((t) => t.offset);
    assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b), sp);
    assert.ok(tasks.every((t) => t.offset >= 0 && t.offset <= 30), `${sp} stays in the first 30 days`);
  }
  assert.deepEqual(tasksFor('fish'), []);
  assert.deepEqual(tasksFor('constructor'), []);
  assert.deepEqual(tasksFor(undefined), []);
});

test('every task has a title and detail in both languages', () => {
  for (const sp of SPECIES) {
    for (const t of CHECKLIST[sp]) {
      for (const lang of ['en', 'ar'] as const) {
        const item = (strings[lang].items as Record<string, { title: string; detail: string }>)[t.id];
        assert.ok(item?.title && item.detail, `${lang} ${t.id}`);
      }
    }
  }
});

test('an arrival date must be real and within a year back or 60 days ahead', () => {
  assert.equal(validArrival('2026-12-15', TODAY), null);
  assert.equal(validArrival('2026-12-20', TODAY), null, 'a pet coming soon');
  assert.equal(validArrival('2027-02-13', TODAY), null, 'exactly 60 days ahead');
  assert.equal(validArrival('2027-02-14', TODAY), 'range');
  assert.equal(validArrival('2025-12-15', TODAY), null, 'exactly a year back');
  assert.equal(validArrival('2025-12-14', TODAY), 'range');
  assert.equal(validArrival('2026-02-30', TODAY), 'missing');
  assert.equal(validArrival('', TODAY), 'missing');
});

test('a pet with no arrival date starts from the local day it was added', () => {
  const added = new Date(2026, 11, 3, 23, 30).getTime();
  assert.equal(localDayOf(added), '2026-12-03');
});

test('stored arrival dates and checklist ticks that are not real days are dropped', () => {
  assert.deepEqual(cleanDays('x'), {});
  assert.deepEqual(cleanDays({ p1: '2026-12-01', p2: '2026-02-30', p3: 5, p4: '2026-13-01' }), { p1: '2026-12-01' });
});
