import { draw, type Point } from './draw';
import { Swarm } from './sim';

/** Runs the missile toy on `root` until the returned cleanup is called. */
export function play(root: HTMLElement, canvas: HTMLCanvasElement, logo: HTMLElement) {
	const g = canvas.getContext('2d')!;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	const listeners = new AbortController();
	const { signal } = listeners;
	let swarm = new Swarm();
	let pointer: Point | null = null;
	let w = 0;
	let h = 0;
	let frame = 0;
	let last = 0;

	function fit() {
		const scale = Math.min(devicePixelRatio, 2);
		w = root.clientWidth;
		h = root.clientHeight;
		canvas.width = w * scale;
		canvas.height = h * scale;
		g.setTransform(scale, 0, 0, scale, 0, 0);
	}

	// The loop stops when nothing moves, so every visible change must call this.
	function wake() {
		frame ||= requestAnimationFrame(tick);
	}

	function tick(now: number) {
		swarm.step(Math.min((now - (last || now)) / 1000, 0.033));
		draw(g, w, h, swarm, pointer);
		const s = swarm.shake * 12;
		logo.style.transform = s ? `translate(${Math.sin(now / 17) * s}px, ${Math.cos(now / 13) * s}px)` : '';
		frame = 0;
		last = swarm.busy ? now : 0;
		if (swarm.busy) wake();
	}

	function start() {
		cancelAnimationFrame(frame);
		frame = last = 0;
		pointer = null;
		logo.style.transform = '';
		swarm = new Swarm();
		swarm.volley(w * 0.68, h * 0.26, w, h);
		if (!reduced.matches) return wake();
		// Reduced motion gets one still frame, taken mid-flight.
		for (let i = 0; i < 74; i++) swarm.step(1 / 60);
		draw(g, w, h, swarm, null);
	}

	const at = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY + scrollY });

	function aim(e: PointerEvent) {
		if (reduced.matches) return;
		pointer = e.type === 'pointerleave' || e.pointerType === 'touch' ? null : at(e);
		wake();
	}

	function fire(e: PointerEvent) {
		if (reduced.matches || e.button || (e.target as Element).closest('a')) return;
		const { x, y } = at(e);
		swarm.volley(x, y, w, h);
		wake();
	}

	function resize() {
		fit();
		if (reduced.matches) start();
		else wake();
	}

	root.addEventListener('pointermove', aim, { signal });
	root.addEventListener('pointerleave', aim, { signal });
	root.addEventListener('pointerdown', fire, { signal });
	addEventListener('resize', resize, { signal });
	reduced.addEventListener('change', start, { signal });
	fit();
	start();

	return () => {
		cancelAnimationFrame(frame);
		listeners.abort();
	};
}
