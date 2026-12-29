import { divergence } from './divergence.ts';

export interface ProfileEnv {
	reducedMotion: boolean;
	saveData: boolean;
	deviceMemory?: number;
	hardwareConcurrency?: number;
	devicePixelRatio: number;
}

export interface RenderProfile {
	lowEnd: boolean;
	dpr: number;
	animate: boolean;
}

export function resolveProfile(env: ProfileEnv): RenderProfile {
	const lowEnd =
		env.reducedMotion ||
		env.saveData ||
		(env.deviceMemory !== undefined && env.deviceMemory <= 2) ||
		(env.hardwareConcurrency !== undefined && env.hardwareConcurrency <= 4);

	const dpr = lowEnd ? 1 : Math.min(Math.max(env.devicePixelRatio || 1, 1), 2);
	return { lowEnd, dpr, animate: !lowEnd };
}

const TUBES = 8;
const TUBE_W = 128;
const TUBE_H = 380;
const SETTLE_MS = 170;
const SCRAMBLE_MS = 70;
const FADE_MS = 110;
const FLICKER_MS = 320;
const MIN_TUBE_W = 32;
const MAX_TUBE_W = 320;

// Each cathode is a thick numeral plus the thin construction lines behind it.
const CATHODES: readonly [string, string][] = [
	['M64 91A42 87 0 0 1 64 265A42 87 0 0 1 64 91Z', 'M28 135H100M64 91V265'],
	['M42 110L64 91V265', 'M22 135H106'],
	['M24 132A40 41 0 0 1 104 132C104 152 95 165 87 176L24 265H105', 'M24 135H104M64 91V208'],
	['M28 93H100L64 178A43 43 0 1 1 21 221', 'M21 221H107M64 178V264'],
	['M84 265V91L20 218H84', 'M84 218H106M64 131V265'],
	['M98 93H38L34 191A43 43 0 1 1 21 225', 'M21 222H107M64 179V265'],
	['M58 91L22.5 211M64 179A43 43 0 0 1 64 265A43 43 0 0 1 64 179Z', 'M21 222H107M64 179V265'],
	['M22 93H104L52 265', 'M54 178H98M64 93V225'],
	['M64 91A40 40 0 0 1 64 171A47 47 0 0 1 64 265A47 47 0 0 1 64 171A40 40 0 0 1 64 91Z', 'M24 131H104M17 218H111M64 91V265'],
	['M105.5 145L70 265M64 91A43 43 0 0 1 64 177A43 43 0 0 1 64 91Z', 'M21 134H107M64 91V177']
];

interface TubeState {
	current: string;
	prev: string;
	fadeStart: number;
}

interface NavigatorHints extends Navigator {
	connection?: { saveData?: boolean };
	deviceMemory?: number;
}

function readProfile(): RenderProfile {
	const nav = navigator as NavigatorHints;
	const reducedMotion =
		typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
	return resolveProfile({
		reducedMotion,
		saveData: Boolean(nav.connection?.saveData),
		deviceMemory: nav.deviceMemory,
		hardwareConcurrency: nav.hardwareConcurrency,
		devicePixelRatio: window.devicePixelRatio || 1
	});
}

function flickerOpacity(elapsed: number): number {
	const t = elapsed / FLICKER_MS;
	if (t < 0.2) return 0.25;
	if (t < 0.45) return 0.85;
	if (t < 0.7) return 0.25;
	return 0.85;
}

export function mountMeter(canvas: HTMLCanvasElement): () => void {
	const ctx = canvas.getContext('2d', { alpha: false });
	if (!ctx) return () => {};

	const profile = readProfile();

	// Compile vector geometry once.
	const cathodePaths = CATHODES.map(([n, l]): [Path2D, Path2D] => [new Path2D(n), new Path2D(l)]);
	const topGlassArc = new Path2D('M15 50c14 5 32 4 48 1v3c-18 4-36 5-48 1z');
	const bottomSocket = new Path2D('M20 300h90l-6 16q-40 8-78 0z');
	const bottomGlow = new Path2D('M36 312q28 6 56 0');
	const pinsPath = new Path2D(
		'M28 316h5l3 28h-5zM45 318h5v30h-5zM61 319h7v31h-7zM80 318h5v30h-5zM97 316h5l-4 28h-5z'
	);
	const rimPath = new Path2D('M6 345a58 9 0 0 0 116 0');
	const bottomHighlight = new Path2D('M24 357q28 7 52 1');
	const meshPath = new Path2D();
	for (let x = 16.8; x <= 112.1; x += 5.6) {
		meshPath.moveTo(x, 74);
		meshPath.lineTo(x, 300);
	}
	for (let y = 78.4; y <= 296.9; y += 5.6) {
		meshPath.moveTo(14, y);
		meshPath.lineTo(115, y);
	}

	let tubeW = 0;
	let tubeH = 0;
	let scale = 1;
	let backTile!: HTMLCanvasElement;
	let frontTile!: HTMLCanvasElement;
	const digitCache = new Map<string, HTMLCanvasElement>();

	function makeTile(alpha: boolean): [HTMLCanvasElement, CanvasRenderingContext2D] {
		const tile = document.createElement('canvas');
		tile.width = tubeW;
		tile.height = tubeH;
		const tctx = tile.getContext('2d', { alpha })!;
		tctx.scale(scale, scale);
		return [tile, tctx];
	}

	function bakeBase(): void {
		const [back, bctx] = makeTile(false);
		bctx.fillStyle = '#000';
		bctx.fillRect(0, 0, TUBE_W, TUBE_H);

		const shellGrad = bctx.createLinearGradient(0, 8, 0, 358);
		shellGrad.addColorStop(0, 'rgba(28,2,6,0)');
		shellGrad.addColorStop(0.3, '#1c0206');
		shellGrad.addColorStop(0.8, '#1a0206');
		shellGrad.addColorStop(1, 'rgba(10,1,2,0)');
		bctx.fillStyle = shellGrad;
		bctx.fillRect(0, 8, TUBE_W, 350);

		const plateGrad = bctx.createLinearGradient(0, 74, 0, 300);
		plateGrad.addColorStop(0, '#3b2024');
		plateGrad.addColorStop(0.18, '#2c0c0d');
		plateGrad.addColorStop(0.8, '#2a0b0d');
		plateGrad.addColorStop(1, '#35191d');
		bctx.fillStyle = plateGrad;
		bctx.fillRect(14, 74, 101, 226);

		bctx.save();
		bctx.globalAlpha = 0.55;
		bctx.translate(64, 178);
		bctx.scale(1, 2);
		const heatGrad = bctx.createRadialGradient(0, 0, 0, 0, 0, 52);
		heatGrad.addColorStop(0, 'rgba(179,38,0,0.75)');
		heatGrad.addColorStop(0.6, 'rgba(122,18,0,0.4)');
		heatGrad.addColorStop(1, 'rgba(90,10,0,0)');
		bctx.fillStyle = heatGrad;
		bctx.beginPath();
		bctx.arc(0, 0, 52, 0, Math.PI * 2);
		bctx.fill();
		bctx.restore();

		bctx.save();
		bctx.strokeStyle = '#e0401a';
		bctx.lineCap = 'round';
		bctx.lineJoin = 'round';
		bctx.setLineDash([13, 2.5]);
		bctx.lineWidth = 1.4;
		bctx.globalAlpha = 0.3;
		for (const [numeral] of cathodePaths) bctx.stroke(numeral);
		bctx.lineWidth = 0.7;
		bctx.globalAlpha = 0.18;
		for (const [, lines] of cathodePaths) bctx.stroke(lines);
		bctx.restore();

		backTile = back;

		const [front, fctx] = makeTile(true);

		// Mesh clipped to inner plate window.
		fctx.save();
		fctx.beginPath();
		fctx.rect(14, 74, 101, 226);
		fctx.clip();
		fctx.strokeStyle = 'rgba(10,0,0,0.7)';
		fctx.lineWidth = 1.5;
		fctx.stroke(meshPath);
		fctx.restore();

		// Vertical glass shine with soft bloom.
		const softBlur = 3 * scale;
		fctx.save();
		const shineGrad = fctx.createLinearGradient(0, 82, 0, 232);
		shineGrad.addColorStop(0, 'rgba(255,255,255,0)');
		shineGrad.addColorStop(0.35, 'rgba(255,233,224,0.34)');
		shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
		fctx.fillStyle = shineGrad;
		fctx.shadowColor = 'rgba(255,233,224,0.28)';
		fctx.shadowBlur = softBlur;
		fctx.fillRect(19, 82, 5, 150);
		fctx.restore();

		// Inner frame border.
		fctx.strokeStyle = 'rgba(90,58,60,0.5)';
		fctx.lineWidth = 1;
		fctx.strokeRect(14, 74, 101, 226);

		// Top cap and glowing ring.
		fctx.fillStyle = '#231418';
		fctx.fillRect(55, 68, 18, 15);

		fctx.save();
		fctx.fillStyle = '#2a0503';
		fctx.strokeStyle = '#b8260a';
		fctx.lineWidth = 2.5;
		fctx.shadowColor = '#b8260a';
		fctx.shadowBlur = softBlur;
		fctx.beginPath();
		fctx.ellipse(65, 66, 22, 4.5, 0, 0, Math.PI * 2);
		fctx.fill();
		fctx.stroke();
		fctx.restore();

		// Top glass reflections.
		fctx.save();
		fctx.fillStyle = '#e9dcd8';
		fctx.shadowColor = '#e9dcd8';
		fctx.shadowBlur = softBlur;
		fctx.globalAlpha = 0.5;
		fctx.fill(topGlassArc);
		fctx.globalAlpha = 0.3;
		fctx.beginPath();
		fctx.ellipse(84, 37, 11, 2.5, 0, 0, Math.PI * 2);
		fctx.fill();
		fctx.globalAlpha = 0.25;
		fctx.beginPath();
		fctx.arc(42, 14, 2.5, 0, Math.PI * 2);
		fctx.fill();
		fctx.restore();

		// Bottom socket and red glow curve.
		fctx.fillStyle = '#12070a';
		fctx.fill(bottomSocket);
		fctx.fillStyle = '#1d1218';
		fctx.fillRect(55, 291, 20, 16);

		fctx.save();
		fctx.strokeStyle = '#a81f0a';
		fctx.lineWidth = 2.5;
		fctx.globalAlpha = 0.7;
		fctx.shadowColor = '#a81f0a';
		fctx.shadowBlur = softBlur;
		fctx.stroke(bottomGlow);
		fctx.restore();

		// Five pins with metallic gradient.
		const pinGrad = fctx.createLinearGradient(28, 0, 102, 0);
		pinGrad.addColorStop(0, '#0c0606');
		pinGrad.addColorStop(0.4, '#4d3f3e');
		pinGrad.addColorStop(1, '#120808');
		fctx.fillStyle = pinGrad;
		fctx.fill(pinsPath);

		// Base shadow, metallic rim arc, bottom highlight.
		fctx.fillStyle = 'rgba(26,5,8,0.45)';
		fctx.beginPath();
		fctx.ellipse(64, 345, 58, 9, 0, 0, Math.PI * 2);
		fctx.fill();

		const rimGrad = fctx.createLinearGradient(6, 0, 122, 0);
		rimGrad.addColorStop(0, 'rgba(91,74,72,0.2)');
		rimGrad.addColorStop(0.35, '#cfc4c0');
		rimGrad.addColorStop(0.7, '#6f605d');
		rimGrad.addColorStop(1, 'rgba(91,74,72,0.2)');
		fctx.strokeStyle = rimGrad;
		fctx.lineWidth = 2;
		fctx.stroke(rimPath);

		fctx.strokeStyle = 'rgba(216,208,204,0.45)';
		fctx.lineWidth = 1.5;
		fctx.stroke(bottomHighlight);

		// Side gap vignette so tubes blend smoothly into black.
		const gapGrad = fctx.createLinearGradient(0, 0, TUBE_W, 0);
		gapGrad.addColorStop(0, '#000');
		gapGrad.addColorStop(0.09, 'rgba(0,0,0,0)');
		gapGrad.addColorStop(0.91, 'rgba(0,0,0,0)');
		gapGrad.addColorStop(1, '#000');
		fctx.fillStyle = gapGrad;
		fctx.fillRect(0, 0, TUBE_W, TUBE_H);

		frontTile = front;
		digitCache.clear();
	}

	function getDigitTile(ch: string): HTMLCanvasElement {
		const cached = digitCache.get(ch);
		if (cached) return cached;

		const [tile, dctx] = makeTile(true);
		const wideBlur = 22 * scale;
		const nearBlur = 7 * scale;

		if (ch === '.') {
			const dot = new Path2D();
			dot.arc(99, 279, 5.5, 0, Math.PI * 2);

			dctx.fillStyle = '#ff3600';
			dctx.shadowColor = '#ff3600';
			dctx.shadowBlur = wideBlur;
			dctx.globalAlpha = 0.72;
			dctx.fill(dot);
			dctx.fill(dot);

			dctx.fillStyle = '#ff5c00';
			dctx.shadowColor = '#ff5c00';
			dctx.shadowBlur = nearBlur;
			dctx.globalAlpha = 0.95;
			dctx.fill(dot);

			dctx.shadowBlur = 0;
			dctx.globalAlpha = 1;
			dctx.fillStyle = '#ffc04a';
			dctx.strokeStyle = '#ff7a12';
			dctx.lineWidth = 2;
			dctx.fill(dot);
			dctx.stroke(dot);
		} else {
			const pair = cathodePaths[Number(ch)];
			if (pair) {
				const [numeral, lines] = pair;
				dctx.lineCap = 'round';
				dctx.lineJoin = 'round';

				// Wide orange-red bloom (matches SVG stdDeviation=11 + feColorMatrix alpha 1.1).
				dctx.strokeStyle = '#ff3600';
				dctx.shadowColor = '#ff3600';
				dctx.shadowBlur = wideBlur;
				dctx.lineWidth = 9;
				dctx.globalAlpha = 0.72;
				dctx.stroke(numeral);
				dctx.stroke(numeral);
				dctx.lineWidth = 4.5;
				dctx.globalAlpha = 0.43;
				dctx.stroke(lines);
				dctx.stroke(lines);

				// Tight warm bloom (matches SVG stdDeviation=3.5 + feColorMatrix alpha 1.2).
				dctx.strokeStyle = '#ff5c00';
				dctx.shadowColor = '#ff5c00';
				dctx.shadowBlur = nearBlur;
				dctx.lineWidth = 8.5;
				dctx.globalAlpha = 0.95;
				dctx.stroke(numeral);
				dctx.lineWidth = 4.25;
				dctx.globalAlpha = 0.57;
				dctx.stroke(lines);

				// Crisp outer edge.
				dctx.shadowBlur = 0;
				dctx.strokeStyle = '#ff7a12';
				dctx.lineWidth = 8.5;
				dctx.globalAlpha = 1;
				dctx.stroke(numeral);
				dctx.lineWidth = 4.25;
				dctx.globalAlpha = 0.6;
				dctx.stroke(lines);

				// Hot yellow core.
				dctx.strokeStyle = '#ffd04f';
				dctx.lineWidth = 4.5;
				dctx.globalAlpha = 1;
				dctx.stroke(numeral);
				dctx.lineWidth = 2.25;
				dctx.globalAlpha = 0.6;
				dctx.stroke(lines);
			}
		}

		digitCache.set(ch, tile);
		return tile;
	}

	const states: TubeState[] = Array.from({ length: TUBES }, () => ({
		current: ' ',
		prev: '',
		fadeStart: 0
	}));
	let flickerIdx = -1;
	let flickerStart = 0;
	let lastAriaValue = '';
	let timer: ReturnType<typeof setTimeout> | null = null;
	let rafId: number | null = null;
	let resizeTimer: ReturnType<typeof setTimeout> | null = null;
	let disposed = false;
	const mountStart = performance.now();

	function drawTube(i: number, nowPerf: number): void {
		const s = states[i];
		const x = i * tubeW;
		ctx!.globalAlpha = 1;
		ctx!.drawImage(backTile, x, 0);

		const flick =
			i === flickerIdx && nowPerf - flickerStart < FLICKER_MS
				? flickerOpacity(nowPerf - flickerStart)
				: 1;

		if (s.prev !== '') {
			const elapsed = nowPerf - s.fadeStart;
			if (elapsed < FADE_MS) {
				ctx!.globalAlpha = (1 - elapsed / FADE_MS) * flick;
				ctx!.drawImage(getDigitTile(s.prev), x, 0);
			} else {
				s.prev = '';
			}
		}

		if (s.current !== ' ') {
			ctx!.globalAlpha = flick;
			ctx!.drawImage(getDigitTile(s.current), x, 0);
		}

		ctx!.globalAlpha = 1;
		ctx!.drawImage(frontTile, x, 0);
	}

	function drawAll(nowPerf: number): void {
		for (let i = 0; i < TUBES; i++) drawTube(i, nowPerf);
	}

	function stopRaf(): void {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
	}

	function stopTimer(): void {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	}

	function hasActiveEffect(nowPerf: number): boolean {
		if (flickerIdx !== -1 && nowPerf - flickerStart < FLICKER_MS) return true;
		for (let i = 0; i < TUBES; i++) {
			if (states[i].prev !== '' && nowPerf - states[i].fadeStart < FADE_MS) return true;
		}
		return false;
	}

	function stepRaf(): void {
		rafId = null;
		if (disposed || document.hidden) return;
		const nowPerf = performance.now();
		let active = false;

		if (flickerIdx !== -1) {
			if (nowPerf - flickerStart < FLICKER_MS) {
				active = true;
				drawTube(flickerIdx, nowPerf);
			} else {
				const ended = flickerIdx;
				flickerIdx = -1;
				drawTube(ended, nowPerf);
			}
		}

		for (let i = 0; i < TUBES; i++) {
			if (states[i].prev !== '') {
				if (nowPerf - states[i].fadeStart < FADE_MS) {
					active = true;
					if (i !== flickerIdx) drawTube(i, nowPerf);
				} else {
					states[i].prev = '';
					if (i !== flickerIdx) drawTube(i, nowPerf);
				}
			}
		}

		if (active) rafId = requestAnimationFrame(stepRaf);
	}

	function ensureRaf(nowPerf: number): void {
		if (profile.animate && rafId === null && hasActiveEffect(nowPerf)) {
			rafId = requestAnimationFrame(stepRaf);
		}
	}

	function measureAndBake(): boolean {
		const cssW = canvas.clientWidth || Math.min(window.innerWidth - 16, 1216);
		const nextTubeW = Math.max(MIN_TUBE_W, Math.min(Math.round((cssW * profile.dpr) / TUBES), MAX_TUBE_W));
		if (tubeW > 0 && Math.abs(nextTubeW - tubeW) <= 1) return false;
		tubeW = nextTubeW;
		tubeH = Math.round((tubeW * TUBE_H) / TUBE_W);
		scale = tubeW / TUBE_W;
		canvas.width = tubeW * TUBES;
		canvas.height = tubeH;
		bakeBase();
		return true;
	}

	function tick(initial = false): void {
		timer = null;
		if (disposed || document.hidden) return;

		const now = new Date();
		const nowPerf = performance.now();
		const settled = profile.animate ? Math.floor((nowPerf - mountStart) / SETTLE_MS) : TUBES;
		const shifting = settled < TUBES;
		const val = divergence(now);

		if (val !== lastAriaValue) {
			lastAriaValue = val;
			canvas.setAttribute('aria-label', `Divergence meter set by your clock, reading ${val}`);
		}

		let prevFlicker = -1;
		if (profile.animate && Math.random() < 0.2) {
			prevFlicker = flickerIdx;
			flickerIdx = Math.floor(Math.random() * TUBES);
			flickerStart = nowPerf;
		} else if (flickerIdx !== -1 && nowPerf - flickerStart >= FLICKER_MS) {
			prevFlicker = flickerIdx;
			flickerIdx = -1;
		}

		const dirty = new Array<boolean>(TUBES);
		for (let i = 0; i < TUBES; i++) {
			const c = val[i];
			const next = c === '.' || i < settled ? c : String(Math.floor(Math.random() * 10));
			const s = states[i];
			if (next !== s.current) {
				if (profile.animate && !initial && s.current !== ' ') {
					s.prev = s.current;
					s.fadeStart = nowPerf;
				} else {
					s.prev = '';
				}
				s.current = next;
				dirty[i] = true;
			}
		}

		if (initial) {
			drawAll(nowPerf);
		} else {
			if (prevFlicker !== -1 && prevFlicker !== flickerIdx) dirty[prevFlicker] = true;
			if (flickerIdx !== -1) dirty[flickerIdx] = true;
			for (let i = 0; i < TUBES; i++) {
				if (dirty[i]) drawTube(i, nowPerf);
			}
		}

		ensureRaf(nowPerf);
		timer = setTimeout(tick, shifting ? SCRAMBLE_MS : 1000 - now.getMilliseconds());
	}

	function onVisibility(): void {
		if (document.hidden) {
			stopTimer();
			stopRaf();
		} else {
			flickerIdx = -1;
			for (let i = 0; i < TUBES; i++) states[i].prev = '';
			tick();
		}
	}

	function onResize(): void {
		if (resizeTimer !== null) clearTimeout(resizeTimer);
		resizeTimer = setTimeout(() => {
			resizeTimer = null;
			if (disposed || document.hidden) return;
			if (measureAndBake()) drawAll(performance.now());
		}, 150);
	}

	measureAndBake();
	tick(true);

	document.addEventListener('visibilitychange', onVisibility);
	window.addEventListener('resize', onResize, { passive: true });

	return () => {
		disposed = true;
		stopTimer();
		stopRaf();
		if (resizeTimer !== null) clearTimeout(resizeTimer);
		document.removeEventListener('visibilitychange', onVisibility);
		window.removeEventListener('resize', onResize);
	};
}
