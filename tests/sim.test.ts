import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Swarm } from '../src/lib/sim.ts';

test('a volley hits its target and then goes idle', () => {
	const swarm = new Swarm();
	assert.equal(swarm.busy, false);
	swarm.volley(400, 300, 1280, 800);
	assert.equal(swarm.shots.length, 14);

	const hits = new Set();
	for (let i = 0; i < 60 * 10; i++) {
		swarm.step(1 / 60);
		for (const boom of swarm.booms) hits.add(boom);
	}
	assert.equal(hits.size, 14);
	assert.equal(swarm.busy, false, 'the animation loop would never stop');
});

test('spam clicking is capped', () => {
	const swarm = new Swarm();
	for (let i = 0; i < 50; i++) swarm.volley(400, 300, 1280, 800);
	assert.equal(swarm.shots.length, 90);
});
