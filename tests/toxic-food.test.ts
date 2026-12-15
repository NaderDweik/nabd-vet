import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, SPECIES, lookup, normalize, verdictFor } from '../src/features/toxic-food/logic';

const ids = (q: string, sp: 'dog' | 'cat' | 'rabbit' | 'bird' = 'dog') => lookup(q, sp).map((r) => r.id);

test('normalize folds case, Arabic marks, alef and ta marbuta forms, and punctuation', () => {
  assert.equal(normalize('  CHOCOLATE!! '), 'chocolate');
  assert.equal(normalize('شُوكُولاتَة'), normalize('شوكولاته'));
  assert.equal(normalize('أفوكادو'), normalize('افوكادو'));
  assert.equal(normalize('جزرة'), normalize('جزره'));
  assert.equal(normalize('café'), 'cafe');
  assert.equal(normalize('(((  )))'), '');
});

test('an empty, blank or punctuation-only search returns the whole list', () => {
  for (const q of ['', '   ', '(((', '???']) {
    assert.equal(lookup(q, 'cat').length, FOODS.length, `query "${q}"`);
  }
});

test('finds foods by English and Arabic names and by common synonyms', () => {
  assert.deepEqual(ids('raisin'), ['grapes']);
  assert.ok(ids('زبيب').includes('grapes'));
  assert.ok(ids('cocoa').includes('chocolate'));
  assert.ok(ids('sugar free').includes('xylitol'));
  assert.ok(ids('Garlic').includes('onion'));
});

test('a multi-word search still finds a food when the words are spread over its names', () => {
  assert.ok(ids('dark chocolate').includes('chocolate'));
  assert.ok(ids('peanut butter').includes('peanut'));
});

test('a search with no match returns nothing rather than everything', () => {
  assert.deepEqual(lookup('spaceship fuel', 'dog'), []);
});

test('known toxic foods are marked do not give for dogs', () => {
  for (const q of ['chocolate', 'grapes', 'onion', 'xylitol', 'tea']) {
    const hit = lookup(q, 'dog')[0];
    assert.ok(hit, q);
    assert.equal(hit.verdict, 'avoid', q);
  }
});

test('the verdict depends on the pet: xylitol is only listed for dogs', () => {
  const dog = lookup('xylitol', 'dog')[0];
  const cat = lookup('xylitol', 'cat')[0];
  assert.equal(dog.verdict, 'avoid');
  assert.equal(cat.verdict, 'unknown');
  assert.match(cat.amount.en, /Not on our list/);
});

test('results put the most dangerous first and keep the list order inside each group', () => {
  const order = { avoid: 0, treat: 1, safe: 2, unknown: 3 } as const;
  for (const sp of SPECIES) {
    const rows = lookup('', sp);
    for (let i = 1; i < rows.length; i++) {
      assert.ok(order[rows[i - 1].verdict] <= order[rows[i].verdict], `${sp}: ${rows[i - 1].id} before ${rows[i].id}`);
    }
  }
  const dogAll = lookup('', 'dog').map((r) => r.id);
  const avoidIds = FOODS.filter((f) => f.rules.dog?.verdict === 'avoid').map((f) => f.id);
  assert.deepEqual(dogAll.slice(0, avoidIds.length).sort(), [...avoidIds].sort());
});

test('a rabbit gets hay as safe and chocolate as do not give', () => {
  assert.equal(lookup('hay', 'rabbit')[0].verdict, 'safe');
  assert.equal(lookup('chocolate', 'rabbit')[0].verdict, 'avoid');
});

test('the food data is complete in both languages', () => {
  const seen = new Set<string>();
  for (const f of FOODS) {
    assert.ok(!seen.has(f.id), `duplicate ${f.id}`);
    seen.add(f.id);
    assert.ok(f.name.en.trim() && f.name.ar.trim(), f.id);
    assert.ok(f.note.en.trim() && f.note.ar.trim(), f.id);
    assert.ok(Object.keys(f.rules).length > 0, `${f.id} has no rules`);
    for (const sp of SPECIES) {
      const rule = f.rules[sp];
      if (!rule) continue;
      assert.ok(rule.amount.en.trim() && rule.amount.ar.trim(), `${f.id}/${sp}`);
      assert.equal(verdictFor(f, sp), rule.verdict);
    }
  }
});

test('a search with extra words still shows a dangerous food it contains', () => {
  assert.equal(ids('chocolate cake')[0], 'chocolate');
  assert.ok(ids('grape juice').includes('grapes'));
  assert.deepEqual(lookup('spaceship fuel', 'dog'), []);
});

test('only truly dangerous foods raise the emergency flag, not milk or lettuce', () => {
  assert.equal(lookup('chocolate', 'dog')[0].urgent, true);
  assert.equal(lookup('milk', 'dog')[0].verdict, 'avoid');
  assert.equal(lookup('milk', 'dog')[0].urgent, false);
  assert.equal(lookup('iceberg', 'rabbit')[0].verdict, 'avoid');
  assert.equal(lookup('iceberg', 'rabbit')[0].urgent, false);
  assert.equal(lookup('onion', 'bird')[0].urgent, true);
});
