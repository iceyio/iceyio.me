import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveProfile } from '../src/lib/meter.ts';

test('normal desktop device animates and clamps DPR to 2', () => {
	assert.deepEqual(
		resolveProfile({
			reducedMotion: false,
			saveData: false,
			deviceMemory: 8,
			hardwareConcurrency: 8,
			devicePixelRatio: 3
		}),
		{ lowEnd: false, dpr: 2, animate: true }
	);
});

test('standard 1x DPR is preserved without upscaling', () => {
	assert.deepEqual(
		resolveProfile({
			reducedMotion: false,
			saveData: false,
			devicePixelRatio: 1
		}),
		{ lowEnd: false, dpr: 1, animate: true }
	);
});

test('undefined browser hints do not trigger low-end mode', () => {
	assert.deepEqual(
		resolveProfile({
			reducedMotion: false,
			saveData: false,
			deviceMemory: undefined,
			hardwareConcurrency: undefined,
			devicePixelRatio: 1.5
		}),
		{ lowEnd: false, dpr: 1.5, animate: true }
	);
});

test('low-end and preference signals disable animation and cap DPR to 1', () => {
	const cases = [
		{ reducedMotion: true, saveData: false, deviceMemory: 8, hardwareConcurrency: 8, devicePixelRatio: 2 },
		{ reducedMotion: false, saveData: true, deviceMemory: 8, hardwareConcurrency: 8, devicePixelRatio: 2 },
		{ reducedMotion: false, saveData: false, deviceMemory: 2, hardwareConcurrency: 8, devicePixelRatio: 2 },
		{ reducedMotion: false, saveData: false, deviceMemory: 8, hardwareConcurrency: 4, devicePixelRatio: 2 }
	];
	for (const env of cases) {
		assert.deepEqual(resolveProfile(env), { lowEnd: true, dpr: 1, animate: false });
	}
});
