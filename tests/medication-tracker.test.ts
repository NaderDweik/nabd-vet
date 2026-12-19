import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanMeds, cleanTaken, dosesFor, isActive, makeMed, missedLastDays, statusOf, validateMed, GRACE_MIN, doseKey, type Med,
} from '../src/features/medication-tracker/logic';

const TODAY = '2026-12-15';
const med = (over: Partial<Med> = {}): Med => ({
  id: 'm1', petId: 'p1', name: 'Amoxicillin', dose: '1 tablet', times: ['08:00', '20:00'], startDay: '2026-12-10', days: 7, createdAt: 1, ...over,
});
const pets = [{ id: 'p1' }];
const base = { petId: 'p1', name: 'Amoxicillin', dose: '1 tablet', times: ['08:00', '20:00'], startDay: TODAY, days: '5' };

test('a dose is upcoming before its time, due during the grace period, then missed', () => {
  assert.equal(statusOf(TODAY, '08:00', TODAY, 7 * 60 + 59, false), 'upcoming');
  assert.equal(statusOf(TODAY, '08:00', TODAY, 8 * 60, false), 'due');
  assert.equal(statusOf(TODAY, '08:00', TODAY, 8 * 60 + GRACE_MIN, false), 'due', 'the grace period is inclusive');
  assert.equal(statusOf(TODAY, '08:00', TODAY, 8 * 60 + GRACE_MIN + 1, false), 'missed');
});

test('a ticked dose stays taken whatever the time, and past days with no tick are missed', () => {
  assert.equal(statusOf(TODAY, '08:00', TODAY, 23 * 60, true), 'taken');
  assert.equal(statusOf('2026-12-14', '08:00', TODAY, 0, false), 'missed');
  assert.equal(statusOf('2026-12-14', '08:00', TODAY, 0, true), 'taken');
  assert.equal(statusOf('2026-12-16', '08:00', TODAY, 23 * 60, false), 'upcoming');
});

test('a course is active from its start day for its length, and ongoing when days is 0', () => {
  const m = med({ startDay: '2026-12-10', days: 3 });
  assert.equal(isActive(m, '2026-12-09'), false);
  assert.equal(isActive(m, '2026-12-10'), true);
  assert.equal(isActive(m, '2026-12-12'), true);
  assert.equal(isActive(m, '2026-12-13'), false, 'three days from the 10th ends on the 12th');
  assert.equal(isActive(med({ days: 0 }), '2030-01-01'), true);
});

test('dosesFor lists each time of each active course in time order, with unique keys', () => {
  const meds = [med({ id: 'a', name: 'Zeta', times: ['20:00'] }), med({ id: 'b', name: 'Alpha', times: ['08:00', '20:00'] }), med({ id: 'c', startDay: '2026-12-20' })];
  const rows = dosesFor(meds, TODAY, TODAY, 0, {});
  assert.deepEqual(rows.map((r) => `${r.time} ${r.med.name}`), ['08:00 Alpha', '20:00 Alpha', '20:00 Zeta']);
  assert.equal(new Set(rows.map((r) => r.key)).size, rows.length);
  assert.equal(rows[0].key, doseKey('b', TODAY, '08:00'));
});

test('missed doses are counted over the last seven days and never before a course started', () => {
  const m = med({ startDay: '2026-12-13', days: 0, times: ['08:00'] });
  const taken = { [doseKey('m1', '2026-12-14', '08:00')]: true as const };
  const missed = missedLastDays([m], TODAY, 11 * 60, taken, 7);
  // Started on the 13th: 13th missed, 14th ticked, today (08:00 dose, 11:00 now) is past the grace period, so missed.
  assert.deepEqual(missed.map((d) => d.day).sort(), ['2026-12-13', '2026-12-15']);
  assert.equal(missedLastDays([m], TODAY, 7 * 60, {}, 7).filter((d) => d.day === TODAY).length, 0, 'today is not missed yet');
  assert.equal(missedLastDays([m], TODAY, 11 * 60, {}, 1).length, 1, 'a window of one day is today alone');
});

test('validation finds the first problem and accepts a good course', () => {
  assert.equal(validateMed(base, pets, TODAY), null);
  assert.equal(validateMed({ ...base, startDay: '2026-13-01' }, pets, TODAY)?.code, 'missing', 'month 13 is not a day');
  const cases: [Partial<typeof base>, string, string][] = [
    [{ petId: 'nobody' }, 'pet', 'missing'],
    [{ name: '   ' }, 'name', 'missing'],
    [{ name: 'x'.repeat(41) }, 'name', 'long'],
    [{ times: ['', ''] }, 'time', 'missing'],
    [{ times: ['8:00'] }, 'time', 'invalid'],
    [{ times: ['24:00'] }, 'time', 'invalid'],
    [{ times: ['08:00', '08:00'] }, 'time', 'duplicate'],
    [{ times: ['06:00', '08:00', '10:00', '12:00', '14:00'] }, 'time', 'range'],
    [{ startDay: '2026-2-1' }, 'startDay', 'missing'],
    [{ startDay: '2030-01-01' }, 'startDay', 'future'],
    [{ days: '-1' }, 'days', 'range'],
    [{ days: '2.5' }, 'days', 'range'],
    [{ days: '400' }, 'days', 'range'],
  ];
  for (const [patch, field, code] of cases) {
    const err = validateMed({ ...base, ...patch }, pets, TODAY);
    assert.deepEqual(err && { field: err.field, code: err.code }, { field, code }, JSON.stringify(patch));
  }
});

test('makeMed sorts and de-duplicates times, and an empty length means ongoing', () => {
  const m = makeMed({ ...base, times: ['20:00', ' 08:00 ', '20:00', ''], days: '' }, 'id1', 5);
  assert.deepEqual(m.times, ['08:00', '20:00']);
  assert.equal(m.days, 0);
  assert.equal(m.name, 'Amoxicillin');
});

test('storage cleaning drops malformed courses and marks but keeps good ones', () => {
  const good = med();
  const bad = [
    { ...good, times: ['8:00'] },
    { ...good, times: [] },
    { ...good, days: -3 },
    { ...good, startDay: '2026-13-01' },
    { ...good, name: '' },
    null,
    'x',
  ];
  assert.deepEqual(cleanMeds([good, ...bad]), [good]);
  assert.deepEqual(cleanMeds('junk'), []);
  assert.deepEqual(cleanTaken({ 'm1|2026-12-15|08:00': true, 'bad': true, 'm1|2026-12-15|20:00': 'yes', 'x|y|z': false }), { 'm1|2026-12-15|08:00': true });
  assert.deepEqual(cleanTaken(null), {});
});

test('a late-evening dose is still due just after midnight, then missed', () => {
  assert.equal(statusOf('2026-12-14', '23:30', TODAY, 60, false), 'due');
  assert.equal(statusOf('2026-12-14', '23:30', TODAY, 90, false), 'due');
  assert.equal(statusOf('2026-12-14', '23:30', TODAY, 91, false), 'missed');
  assert.equal(statusOf('2026-12-13', '23:30', TODAY, 60, false), 'missed');
});

test('doses from before a course was saved are not counted as missed', () => {
  const created = new Date(2026, 11, 15, 15, 0).getTime();
  const m = med({ startDay: TODAY, days: 0, times: ['08:00', '14:00', '20:00'], createdAt: created });
  const rows = dosesFor([m], TODAY, TODAY, 15 * 60 + 5, {});
  assert.deepEqual(rows.map((r) => r.time), ['14:00', '20:00'], 'the 08:00 dose is left out, 14:00 is inside the two-hour window');
  assert.equal(missedLastDays([m], TODAY, 15 * 60 + 5, {}, 7).filter((d) => d.time === '08:00').length, 0);
  const ticked = { [doseKey('m1', TODAY, '08:00')]: true as const };
  assert.equal(dosesFor([m], TODAY, TODAY, 15 * 60 + 5, ticked).length, 3, 'a ticked dose stays visible');
});
