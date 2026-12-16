import { test } from 'node:test';
import assert from 'node:assert/strict';
import { factor, parse, plan, rer, type Raw } from '../src/features/feeding-calculator/logic';

const base: Raw = { species: 'dog', kg: '20', months: '36', activity: 'normal', kcal: '3.5' };
const ok = (r: Raw) => {
  const p = parse(r);
  assert.ok(p.ok, JSON.stringify(p));
  return p.values;
};

test('resting energy follows 70 x kg^0.75', () => {
  assert.equal(Math.round(rer(8)), 333);
  assert.equal(Math.round(rer(20)), 662);
});

test('an 8 kg indoor adult cat gets about 115 g of 3.5 kcal food a day', () => {
  const p = plan(ok({ species: 'cat', kg: '8', months: '48', activity: 'normal', kcal: '3.5' }));
  assert.equal(p.grams, 115);
  assert.equal(p.perMeal, 60);
});

test('a 20 kg adult dog with normal activity gets about 305 g a day', () => {
  const p = plan(ok(base));
  assert.equal(p.grams, 305); // 662 kcal x 1.6 = 1059 kcal, over 3.5 kcal per gram
  assert.equal(p.growing, false);
});

test('more activity means more food, for both species', () => {
  for (const sp of ['dog', 'cat'] as const) {
    const g = (activity: 'low' | 'normal' | 'high') => plan(ok({ ...base, species: sp, activity, kg: '10' })).grams;
    assert.ok(g('low') < g('normal'), sp);
    assert.ok(g('normal') < g('high'), sp);
  }
});

test('heavier pets eat more, but less than in proportion (energy scales with kg^0.75)', () => {
  const small = plan(ok({ ...base, kg: '5' })).grams;
  const big = plan(ok({ ...base, kg: '10' })).grams;
  assert.ok(big > small);
  assert.ok(big < small * 2);
});

test('a young animal uses the growth factor whatever its activity', () => {
  assert.equal(factor('dog', 4, 'low'), factor('dog', 4, 'high'));
  assert.equal(factor('cat', 5, 'low'), 2.5);
  const p = plan(ok({ ...base, months: '5', kg: '6', activity: 'low' }));
  assert.equal(p.growing, true);
  assert.ok(p.grams > plan(ok({ ...base, months: '36', kg: '6', activity: 'low' })).grams);
});

test('a lower energy density means more grams for the same energy', () => {
  const dry = plan(ok({ ...base, kcal: '4' })).grams;
  const wet = plan(ok({ ...base, kcal: '1' })).grams;
  assert.ok(wet > dry * 3);
});

test('grams are rounded to the nearest 5 and the meal split adds up to the day', () => {
  for (const kg of ['3.3', '7.7', '12.1', '41.9']) {
    const p = plan(ok({ ...base, kg }));
    assert.equal(p.grams % 5, 0);
    assert.ok(Math.abs(p.perMeal * 2 - p.grams) <= 5);
  }
});

test('blank, non-numeric and out of range values are rejected with the right field', () => {
  const cases: [Partial<Raw>, string, string][] = [
    [{ kg: '' }, 'kg', 'missing'],
    [{ kg: 'twenty' }, 'kg', 'range'],
    [{ kg: '0.2' }, 'kg', 'range'],
    [{ kg: '40', species: 'cat' }, 'kg', 'range'],
    [{ months: '' }, 'months', 'missing'],
    [{ months: '2.5' }, 'months', 'range'],
    [{ months: '0' }, 'months', 'range'],
    [{ activity: 'extreme' }, 'activity', 'invalid'],
    [{ species: 'rabbit' }, 'species', 'invalid'],
    [{ kcal: '' }, 'kcal', 'missing'],
    [{ kcal: '12' }, 'kcal', 'range'],
  ];
  for (const [patch, field, code] of cases) {
    const r = parse({ ...base, ...patch });
    assert.equal(r.ok, false, JSON.stringify(patch));
    if (!r.ok) assert.deepEqual(r.error, { field, code }, JSON.stringify(patch));
  }
});

test('a rejected weight for a cat is an error even if the dog limit would allow it', () => {
  assert.equal(parse({ ...base, species: 'cat', kg: '20' }).ok, false);
});
