import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BREEDS, breedsFor, canCompare, findBreed, normalizeName } from '../src/features/breed-guide/logic';
import { strings } from '../src/features/breed-guide/strings';
import { SPECIES } from '../src/site/content';

test('a typed breed is found whatever its case, spacing or accent, in English or Arabic', () => {
  assert.equal(findBreed('  labrador   retriever ', 'dog')?.id, 'labrador');
  assert.equal(findBreed('LABRADOR RETRIEVER')?.id, 'labrador');
  assert.equal(findBreed('لابرادور ريتريفر')?.id, 'labrador');
  assert.equal(findBreed('الفارِسية', 'cat')?.id, 'persian');
  assert.equal(findBreed('نذرلاند دوارف', 'rabbit')?.id, 'netherland-dwarf');
  assert.equal(findBreed('Budgerigar (budgie)', 'bird')?.id, 'budgerigar');
});

test('an empty, unknown or wrong-species breed text finds nothing', () => {
  assert.equal(findBreed(''), undefined);
  assert.equal(findBreed('   '), undefined);
  assert.equal(findBreed('Mixed'), undefined);
  assert.equal(findBreed('Persian', 'dog'), undefined, 'a cat breed is not a dog');
  assert.equal(findBreed('Lab'), undefined, 'a very short word is not enough');
  assert.equal(findBreed('Bulldog', 'dog'), undefined, 'two breeds share this word, so it is not guessed');
});

test('the first word of a breed name is enough when only one breed starts with it', () => {
  assert.equal(findBreed('Labrador', 'dog')?.id, 'labrador');
  assert.equal(findBreed('golden')?.id, 'golden-retriever');
  assert.equal(findBreed('Maine', 'cat')?.id, 'maine-coon');
  assert.equal(findBreed('Persian', 'cat')?.id, 'persian');
});

test('normalizeName folds case and punctuation and keeps Arabic letters', () => {
  assert.equal(normalizeName('  Maine-Coon! '), 'maine coon');
  assert.equal(normalizeName('مَاين كون'), normalizeName('ماين كون'));
  assert.equal(normalizeName('ة'), normalizeName('ه'));
});

test('breeds are listed per species, and an unknown species has none', () => {
  for (const sp of SPECIES) assert.ok(breedsFor(sp).length >= 3, sp);
  assert.deepEqual(breedsFor('fish'), []);
  assert.deepEqual(breedsFor('constructor'), []);
  assert.ok(breedsFor('dog').every((b) => b.species === 'dog'));
});

test('two picks compare only when they are different breeds of one species', () => {
  assert.equal(canCompare('labrador', 'german-shepherd'), 'ok');
  assert.equal(canCompare('labrador', 'labrador'), 'same');
  assert.equal(canCompare('labrador', 'persian'), 'missing', 'dog and cat');
  assert.equal(canCompare('labrador', 'nope'), 'missing');
  assert.equal(canCompare('', ''), 'missing');
});

test('every breed id is unique and has a name in both languages', () => {
  const ids = BREEDS.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const b of BREEDS) assert.ok(b.en && b.ar, b.id);
});

test('every breed has notes and issues in both languages, and the copy is general', () => {
  for (const lang of ['en', 'ar'] as const) {
    for (const b of BREEDS) {
      const info = (strings[lang].breeds as Record<string, { note: string; issues: string[] }>)[b.id];
      assert.ok(info?.note, `${lang} ${b.id} note`);
      assert.ok(info.issues.length >= 2 && info.issues.length <= 4, `${lang} ${b.id} issues`);
    }
  }
  assert.match(strings.en.disclaimer, /vet/i);
  assert.match(strings.ar.disclaimer, /طبيب/);
});
