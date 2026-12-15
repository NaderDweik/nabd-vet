import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SITUATIONS, isSituation, petNote } from '../src/features/first-aid/logic';
import { strings } from '../src/features/first-aid/strings';

test('only the four known situations are accepted', () => {
  for (const id of SITUATIONS) assert.equal(isSituation(id), true, id);
  for (const bad of ['', 'Choking', ' bleeding', '__proto__', 'constructor', 'fracture']) {
    assert.equal(isSituation(bad), false, JSON.stringify(bad));
  }
});

test('a pet note comes only from its own species', () => {
  const notes = strings.en.speciesNotes;
  assert.equal(petNote(notes, 'rabbit'), notes.rabbit);
  assert.equal(petNote(notes, 'fish'), '');
  assert.equal(petNote(notes, undefined), '');
  assert.equal(petNote(notes, 'constructor'), '');
  assert.equal(petNote(notes, 'toString'), '');
});

test('every card has warning signs, steps and things not to do in both languages', () => {
  for (const lang of ['en', 'ar'] as const) {
    for (const id of SITUATIONS) {
      const c = strings[lang].cards[id];
      assert.ok(c.now.length >= 2, `${lang} ${id}: warning signs`);
      assert.ok(c.steps.length >= 4, `${lang} ${id}: steps`);
      assert.ok(c.avoid.length >= 2, `${lang} ${id}: do not`);
    }
  }
});

test('the English and Arabic cards have the same parts, so neither language is missing a step', () => {
  for (const id of SITUATIONS) {
    const en = strings.en.cards[id];
    const ar = strings.ar.cards[id];
    assert.deepEqual([en.now.length, en.steps.length, en.avoid.length], [ar.now.length, ar.steps.length, ar.avoid.length], id);
  }
});

test('every card says when to call or go to a vet at once', () => {
  for (const id of SITUATIONS) {
    const en = strings.en.cards[id];
    assert.match([...en.now, ...en.steps].join(' '), /vet|call/i, id);
    const ar = strings.ar.cards[id];
    assert.match([...ar.now, ...ar.steps].join(' '), /الطبيب|اتصل/, id);
  }
});

test('no card gives a drug dose or an amount of medicine', () => {
  const dose = /\d\s*(mg|mcg|µg|ml|g\/kg|mg\/kg|tablets?|pills?|drops?|units?|iu)\b|قرص|ملغ|ملّي/i;
  for (const lang of ['en', 'ar'] as const) {
    for (const id of SITUATIONS) {
      const c = strings[lang].cards[id];
      for (const line of [c.when, ...c.now, ...c.steps, ...c.avoid]) {
        assert.doesNotMatch(line, dose, `${lang} ${id}: ${line}`);
      }
    }
  }
});
