const MAX_SHOTS = 90;
const TAU = Math.PI * 2;
export const PUFF_LIFE = 1.5;
export const BOOM_LIFE = 0.55;

/** `t` is age in seconds. It starts negative on shots to stagger the launch. */
export type Shot = {
	x: number;
	y: number;
	angle: number;
	speed: number;
	targetX: number;
	targetY: number;
	t: number;
	phase: number;
	wobble: number;
	sincePuff: number;
};
export type Puff = { x: number; y: number; t: number; r: number };
export type Boom = Puff & { angle: number };

const spread = (range: number) => (Math.random() - 0.5) * range;

export class Swarm {
	shots: Shot[] = [];
	puffs: Puff[] = [];
	booms: Boom[] = [];
	shake = 0;
	clock = 0;

	get busy() {
		return this.shots.length + this.puffs.length + this.booms.length + this.shake > 0;
	}

	/** Launch at (x, y) from below a w by h view. */
	volley(x: number, y: number, w: number, h: number) {
		// Start on the side opposite the target so the missiles have room to curve.
		const left = x > w / 2 ? 0.04 : 0.72;
		const count = Math.min(14, MAX_SHOTS - this.shots.length);
		for (let i = 0; i < count; i++) {
			this.shots.push({
				x: w * (left + Math.random() * 0.24),
				y: h + 20 + Math.random() * 40,
				angle: -Math.PI / 2 + spread(2.1),
				speed: 300 + Math.random() * 120,
				targetX: x + spread(60),
				targetY: y + spread(60),
				t: -i * 0.045,
				phase: Math.random() * TAU,
				wobble: (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 2.6),
				sincePuff: 0
			});
		}
	}

	step(dt: number) {
		this.clock += dt;
		for (const p of this.puffs) p.t += dt;
		for (const b of this.booms) b.t += dt;
		this.shots = this.shots.filter((shot) => !this.#fly(shot, dt));
		this.puffs = this.puffs.filter((p) => p.t < PUFF_LIFE).slice(-5000);
		this.booms = this.booms.filter((b) => b.t < BOOM_LIFE);
		this.shake *= 0.02 ** dt;
		if (this.shake < 0.004) this.shake = 0;
	}

	/** Moves one shot and returns true once it has exploded. */
	#fly(m: Shot, dt: number) {
		m.t += dt;
		if (m.t < 0) return false;

		const want = Math.atan2(m.targetY - m.y, m.targetX - m.x) - m.angle;
		const off = Math.atan2(Math.sin(want), Math.cos(want));
		const turn = m.t < 0.3 ? 0 : Math.min(11, 1.6 + (m.t - 0.3) * 6);
		m.angle += Math.max(-turn, Math.min(turn, off * 7)) * dt;
		m.angle += Math.sin(m.t * 7 + m.phase) * m.wobble * Math.max(0, 1 - m.t / 1.6) * dt;
		m.speed = Math.min(860, m.speed + 420 * dt);

		const dist = m.speed * dt;
		const cos = Math.cos(m.angle);
		const sin = Math.sin(m.angle);
		m.x += cos * dist;
		m.y += sin * dist;
		m.sincePuff += dist;
		while (m.sincePuff > 6) {
			m.sincePuff -= 6;
			this.puffs.push({
				x: m.x - cos * m.sincePuff,
				y: m.y - sin * m.sincePuff,
				t: 0,
				r: 4 + Math.random() * 3.5
			});
		}

		if (Math.hypot(m.targetX - m.x, m.targetY - m.y) >= 20 && m.t <= 4) return false;
		this.booms.push({ x: m.x, y: m.y, t: 0, r: 26 + Math.random() * 30, angle: Math.random() * TAU });
		this.shake = Math.min(1, this.shake + 0.22);
		return true;
	}
}
