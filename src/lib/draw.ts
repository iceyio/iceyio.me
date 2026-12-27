import { BOOM_LIFE, PUFF_LIFE, type Boom, type Puff, type Shot, type Swarm } from './sim';

export type Point = { x: number; y: number };
type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

export function draw(g: Ctx, w: number, h: number, swarm: Swarm, pointer: Point | null) {
	g.clearRect(0, 0, w, h);
	// Two flat passes, shade then white, give the smoke a cel-shaded edge.
	drawPuffs(g, swarm.puffs, '#7f959e', 2.5, 0);
	drawPuffs(g, swarm.puffs, '#ffffff', 0, 1);
	for (const shot of swarm.shots) if (shot.t >= 0) drawShot(g, shot);
	for (const boom of swarm.booms) drawBoom(g, boom);
	if (pointer) drawReticle(g, pointer, swarm.shots.length ? Math.sin(swarm.clock * 24) * 3 : 0);
}

function drawPuffs(g: Ctx, puffs: Puff[], color: string, offset: number, inset: number) {
	g.fillStyle = color;
	g.beginPath();
	for (const p of puffs) {
		const grow = p.t < 0.25 ? 0.45 + p.t * 3.2 : 1.25 * (1 - (p.t - 0.25) / (PUFF_LIFE - 0.25));
		const r = Math.max(0, p.r * grow - inset);
		g.moveTo(p.x + offset + r, p.y + offset);
		g.arc(p.x + offset, p.y + offset, r, 0, TAU);
	}
	g.fill();
}

function polygon(g: Ctx, color: string, points: [number, number][]) {
	g.fillStyle = color;
	g.beginPath();
	for (const [x, y] of points) g.lineTo(x, y);
	g.fill();
}

function drawShot(g: Ctx, shot: Shot) {
	g.save();
	g.translate(shot.x, shot.y);
	g.rotate(shot.angle);
	polygon(g, '#ff8a2b', [[-9, -4], [-26 - Math.random() * 10, 0], [-9, 4]]);
	polygon(g, '#1b262b', [[13, 0], [5, -3.5], [-9, -3.5], [-13, -7], [-13, 7], [-9, 3.5], [5, 3.5]]);
	g.restore();
}

function drawBoom(g: Ctx, b: Boom) {
	const k = b.t / BOOM_LIFE;
	const r = b.r * (0.4 + Math.sqrt(k) * 1.1);
	g.fillStyle = k < 0.18 ? '#ffffff' : k < 0.5 ? '#ffb35c' : '#ff7a2e';
	g.beginPath();
	g.arc(b.x, b.y, r, 0, TAU);
	// A growing hole wound the other way turns the disc into a crescent.
	if (k > 0.3) g.arc(b.x + r * 0.15, b.y - r * 0.1, r * Math.min(0.98, (k - 0.3) * 1.45), 0, TAU, true);
	g.fill();

	g.strokeStyle = '#ff7a2e';
	g.lineWidth = 3 * (1 - k);
	g.beginPath();
	for (let i = 0; i < 6; i++) {
		const cos = Math.cos(b.angle + (i * TAU) / 6) * r;
		const sin = Math.sin(b.angle + (i * TAU) / 6) * r;
		g.moveTo(b.x + cos * 1.2, b.y + sin * 1.2);
		g.lineTo(b.x + cos * 1.65, b.y + sin * 1.65);
	}
	g.stroke();
}

function drawReticle(g: Ctx, { x, y }: Point, pulse: number) {
	const q = 24 + pulse;
	g.strokeStyle = '#c23c00';
	g.lineWidth = 3;
	g.beginPath();
	for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
		g.moveTo(x + i * q, y + j * (q - 10));
		g.lineTo(x + i * q, y + j * q);
		g.lineTo(x + i * (q - 10), y + j * q);
	}
	g.stroke();
}
