import { test } from 'node:test';
import assert from 'node:assert/strict';
import { humanYears, parse, result, stageFor, type Raw, type Size, type Species } from '../src/features/pet-years/logic';

const ok = (raw: Partial<Raw>) => {
  const r = parse({ species: 'dog', years: '1', months: '0', size: 'medium', ...raw });
  assert.ok(r.ok, JSON.stringify(r));
  return r.values;
};

test('a first year is 15 human years and a second year adds 9 more', () => {
  assert.equal(humanYears('dog', 12, 'medium'), 15);
  assert.equal(humanYears('dog', 24, 'medium'), 24);
  assert.equal(humanYears('cat', 12, 'medium'), 15);
  assert.equal(humanYears('cat', 24, 'medium'), 24);
});

test('after year two, dogs age faster by size and cats by a fixed amount', () => {
  assert.equal(humanYears('dog', 36, 'small'), 28);
  assert.equal(humanYears('dog', 36, 'medium'), 29);
  assert.equal(humanYears('dog', 36, 'large'), 30);
  assert.equal(humanYears('cat', 36, 'large'), 28);
  assert.equal(humanYears('cat', 60, 'medium'), 36);
});

test('half years are counted and rounded, so six months is about 8', () => {
  assert.equal(humanYears('dog', 6, 'medium'), 8);
  assert.equal(humanYears('dog', 1, 'medium'), 1);
});

test('the number grows with age for every size and species that has one', () => {
  const sizes: Size[] = ['small', 'medium', 'large'];
  for (const sp of ['dog', 'cat'] as Species[]) for (const z of sizes) {
    let prev = -1;
    for (let m = 0; m <= 240; m++) {
      const y = humanYears(sp, m, z) ?? -1;
      assert.ok(y >= prev, `${sp} ${z} at ${m} months`);
      prev = y;
    }
  }
});

test('rabbits and birds get no human-year number', () => {
  assert.equal(humanYears('rabbit', 60, 'medium'), null);
  assert.equal(humanYears('bird', 60, 'medium'), null);
  assert.equal(result({ species: 'bird', totalMonths: 60, size: 'medium' }).stage, null);
});

test('life stages change at the right ages for each species', () => {
  assert.equal(stageFor('dog', 23, 'medium'), 'young');
  assert.equal(stageFor('dog', 24, 'medium'), 'adult');
  assert.equal(stageFor('dog', 84, 'medium'), 'senior');
  assert.equal(stageFor('dog', 72, 'large'), 'senior', 'large dogs are senior a year earlier');
  assert.equal(stageFor('dog', 71, 'large'), 'adult');
  assert.equal(stageFor('cat', 131, 'medium'), 'adult');
  assert.equal(stageFor('cat', 132, 'medium'), 'senior');
  assert.equal(stageFor('rabbit', 11, 'medium'), 'young');
  assert.equal(stageFor('rabbit', 12, 'medium'), 'adult');
  assert.equal(stageFor('rabbit', 60, 'medium'), 'senior');
});

test('the senior threshold is reported with the stage result', () => {
  assert.equal(result({ species: 'dog', totalMonths: 12, size: 'large' }).seniorFrom, 6);
  assert.equal(result({ species: 'dog', totalMonths: 12, size: 'small' }).seniorFrom, 7);
  assert.equal(result({ species: 'rabbit', totalMonths: 12, size: 'small' }).seniorFrom, 5);
});

test('zero years and zero months together is rejected as an age of zero', () => {
  const r = parse({ species: 'cat', years: '0', months: '0', size: 'small' });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(r.error, { field: 'years', code: 'zero' });
});

test('blank, fractional and out of range ages are rejected', () => {
  const cases: [Partial<Raw>, string, string][] = [
    [{ years: '' }, 'years', 'missing'],
    [{ years: '2.5' }, 'years', 'range'],
    [{ years: '31' }, 'years', 'range'],
    [{ years: '-1' }, 'years', 'range'],
    [{ months: '' }, 'months', 'missing'],
    [{ months: '12' }, 'months', 'range'],
    [{ species: 'hamster' }, 'species', 'invalid'],
    [{ size: 'huge' }, 'size', 'invalid'],
  ];
  for (const [patch, field, code] of cases) {
    const r = parse({ species: 'dog', years: '2', months: '0', size: 'medium', ...patch });
    assert.equal(r.ok, false, JSON.stringify(patch));
    if (!r.ok) assert.deepEqual(r.error, { field, code }, JSON.stringify(patch));
  }
});

test('a valid form gives clean values in total months', () => {
  assert.equal(ok({ years: '3', months: '5' }).totalMonths, 41);
});
