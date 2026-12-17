import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isTheme, resolve, toggle } from '../src/features/night-theme/logic';

test('a saved choice always wins over the device setting', () => {
  assert.equal(resolve('dark', false), 'dark');
  assert.equal(resolve('light', true), 'light');
});

test('without a saved choice the device setting decides', () => {
  assert.equal(resolve(null, true), 'dark');
  assert.equal(resolve(undefined, false), 'light');
});

test('junk in storage is ignored and the device setting is used', () => {
  for (const junk of ['DARK', 'blue', '', 0, true, { theme: 'dark' }, ['dark'], 'null']) {
    assert.equal(resolve(junk, true), 'dark', JSON.stringify(junk));
    assert.equal(resolve(junk, false), 'light', JSON.stringify(junk));
  }
  assert.equal(isTheme('dark'), true);
  assert.equal(isTheme('system'), false);
});

test('toggling flips between light and dark and back again', () => {
  assert.equal(toggle('light'), 'dark');
  assert.equal(toggle('dark'), 'light');
  assert.equal(toggle(toggle('light')), 'light');
});
