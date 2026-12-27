import assert from 'node:assert/strict';
import { test } from 'node:test';
import { divergence } from '../src/lib/divergence.ts';

const at = (h: number, m: number, s: number) => divergence(new Date(2010, 6, 28, h, m, s));

test('local time reads as a divergence number', () => {
	assert.equal(at(0, 0, 0), '0.000000');
	assert.equal(at(9, 5, 7), '0.090507');
	assert.equal(at(11, 59, 59), '0.115959');
	assert.equal(at(12, 0, 0), '1.120000');
	assert.equal(at(13, 4, 26), '1.130426');
});
