import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGap } from '../.test-dist/src/review-navigation.js';

test('move to the next empty field even if the current one was just filled', () => {
  assert.equal(nextGap([1, 4, 17], -1), 1);
  assert.equal(nextGap([1, 4, 17], 1), 4);
  assert.equal(nextGap([1, 17], 4), 17);
  assert.equal(nextGap([1, 17], 17), 1);
  assert.equal(nextGap([], 17), undefined);
});
