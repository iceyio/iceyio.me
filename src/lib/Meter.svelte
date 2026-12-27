<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { divergence } from './divergence';

	const TUBE = 128;
	const SETTLE = 170;

	// Each cathode is a thick numeral plus the thin construction lines behind it.
	const cathodes = [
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

	// Unlit until mounted, because the prerendered page cannot know the visitor's clock.
	let value = $state('');
	let tubes = $state([...' .      ']);
	let flicker = $state(-1);

	onMount(() => {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const start = performance.now();
		let timer: ReturnType<typeof setTimeout>;

		function tick() {
			const now = new Date();
			const settled = still ? tubes.length : Math.floor((performance.now() - start) / SETTLE);
			const shifting = settled < tubes.length;
			value = divergence(now);
			tubes = [...value].map((c, i) =>
				c === '.' || i < settled ? c : String(Math.floor(Math.random() * 10))
			);
			flicker = !still && Math.random() < 0.2 ? Math.floor(Math.random() * tubes.length) : -1;
			timer = setTimeout(tick, shifting ? 70 : 1000 - now.getMilliseconds());
		}

		tick();
		return () => clearTimeout(timer);
	});
</script>

<svg
	viewBox="0 0 {TUBE * tubes.length} 380"
	role="img"
	aria-label="Divergence meter set by your clock{value && `, reading ${value}`}"
	class="block w-full"
>
	<defs>
		{#each cathodes as [numeral, lines], digit (digit)}
			<g id="c{digit}"><path class="numeral" d={numeral} /><path class="lines" d={lines} /></g>
		{/each}

		<linearGradient id="shell" x2="0" y2="1">
			<stop offset="0" stop-color="#1c0206" stop-opacity="0" />
			<stop offset=".3" stop-color="#1c0206" />
			<stop offset=".8" stop-color="#1a0206" />
			<stop offset="1" stop-color="#0a0102" stop-opacity="0" />
		</linearGradient>
		<linearGradient id="gap">
			<stop offset="0" stop-color="#000" />
			<stop offset=".09" stop-color="#000" stop-opacity="0" />
			<stop offset=".91" stop-color="#000" stop-opacity="0" />
			<stop offset="1" stop-color="#000" />
		</linearGradient>
		<linearGradient id="plate" x2="0" y2="1">
			<stop offset="0" stop-color="#3b2024" />
			<stop offset=".18" stop-color="#2c0c0d" />
			<stop offset=".8" stop-color="#2a0b0d" />
			<stop offset="1" stop-color="#35191d" />
		</linearGradient>
		<radialGradient id="heat">
			<stop offset="0" stop-color="#b32600" stop-opacity=".75" />
			<stop offset=".6" stop-color="#7a1200" stop-opacity=".4" />
			<stop offset="1" stop-color="#5a0a00" stop-opacity="0" />
		</radialGradient>
		<linearGradient id="shine" x2="0" y2="1">
			<stop offset="0" stop-color="#fff" stop-opacity="0" />
			<stop offset=".35" stop-color="#ffe9e0" stop-opacity=".34" />
			<stop offset="1" stop-color="#fff" stop-opacity="0" />
		</linearGradient>
		<linearGradient id="pin">
			<stop offset="0" stop-color="#0c0606" />
			<stop offset=".4" stop-color="#4d3f3e" />
			<stop offset="1" stop-color="#120808" />
		</linearGradient>
		<linearGradient id="rim">
			<stop offset="0" stop-color="#5b4a48" stop-opacity=".2" />
			<stop offset=".35" stop-color="#cfc4c0" />
			<stop offset=".7" stop-color="#6f605d" />
			<stop offset="1" stop-color="#5b4a48" stop-opacity=".2" />
		</linearGradient>
		<pattern id="mesh" width="5.6" height="5.6" patternUnits="userSpaceOnUse">
			<path d="M0 0H5.6M0 0V5.6" stroke="#0a0000" stroke-width="1.5" stroke-opacity=".7" />
		</pattern>
		<filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
			<feGaussianBlur stdDeviation="1.5" />
		</filter>
		<filter id="glow" filterUnits="userSpaceOnUse" x="-20" y="50" width="168" height="260">
			<feGaussianBlur in="SourceGraphic" stdDeviation="11" result="wide" />
			<feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="near" />
			<feColorMatrix in="wide" values="1 0 0 0 0  0 .35 0 0 0  0 0 0 0 0  0 0 0 1.1 0" result="wide" />
			<feColorMatrix in="near" values="1 0 0 0 0  0 .55 0 0 0  0 0 0 0 0  0 0 0 1.2 0" result="near" />
			<feMerge>
				<feMergeNode in="wide" />
				<feMergeNode in="near" />
				<feMergeNode in="SourceGraphic" />
			</feMerge>
		</filter>

		<g id="back">
			<rect y="8" width="128" height="350" fill="url(#shell)" />
			<rect x="14" y="74" width="101" height="226" fill="url(#plate)" />
			<ellipse cx="64" cy="178" rx="52" ry="104" fill="url(#heat)" opacity=".55" />
			<g class="ghost">
				{#each cathodes as _, digit (digit)}<use href="#c{digit}" />{/each}
			</g>
		</g>

		<g id="front">
			<rect x="14" y="74" width="101" height="226" fill="url(#mesh)" />
			<rect x="19" y="82" width="5" height="150" fill="url(#shine)" filter="url(#soft)" />
			<rect x="14" y="74" width="101" height="226" fill="none" stroke="#5a3a3c" stroke-opacity=".5" />

			<path d="M55 68h18v15h-18z" fill="#231418" />
			<ellipse cx="65" cy="66" rx="22" ry="4.5" fill="#2a0503" stroke="#b8260a" stroke-width="2.5" filter="url(#soft)" />
			<g fill="#e9dcd8" filter="url(#soft)">
				<path d="M15 50c14 5 32 4 48 1v3c-18 4-36 5-48 1z" opacity=".5" />
				<ellipse cx="84" cy="37" rx="11" ry="2.5" opacity=".3" />
				<circle cx="42" cy="14" r="2.5" opacity=".25" />
			</g>

			<path d="M20 300h90l-6 16q-40 8-78 0z" fill="#12070a" />
			<path d="M55 291h20v16h-20z" fill="#1d1218" />
			<path d="M36 312q28 6 56 0" fill="none" stroke="#a81f0a" stroke-width="2.5" opacity=".7" filter="url(#soft)" />
			<g fill="url(#pin)">
				<path d="M28 316h5l3 28h-5zM45 318h5v30h-5zM61 319h7v31h-7zM80 318h5v30h-5zM97 316h5l-4 28h-5z" />
			</g>
			<ellipse cx="64" cy="345" rx="58" ry="9" fill="#1a0508" fill-opacity=".45" />
			<path d="M6 345a58 9 0 0 0 116 0" fill="none" stroke="url(#rim)" stroke-width="2" />
			<path d="M24 357q28 7 52 1" fill="none" stroke="#d8d0cc" stroke-width="1.5" opacity=".45" />
			<rect width="128" height="380" fill="url(#gap)" />
		</g>
	</defs>

	{#each tubes as c, i (i)}
		<g transform="translate({i * TUBE})">
			<use href="#back" />
			<g class={{ flicker: i === flicker }}>
				{#key c}
					<g filter="url(#glow)" out:fade={{ duration: 110 }}>
						{#if c === '.'}
							<circle cx="99" cy="279" r="5.5" fill="#ffc04a" stroke="#ff7a12" stroke-width="2" />
						{:else if c !== ' '}
							<use href="#c{c}" class="edge" />
							<use href="#c{c}" class="core" />
						{/if}
					</g>
				{/key}
			</g>
			<use href="#front" />
		</g>
	{/each}
</svg>

<style>
	.numeral,
	.lines {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: var(--wire);
	}
	.lines {
		stroke-width: calc(var(--wire) * 0.5);
		opacity: 0.6;
	}
	.ghost {
		--wire: 1.4px;
		stroke: #e0401a;
		stroke-dasharray: 13 2.5;
		opacity: 0.3;
	}
	.edge {
		--wire: 8.5px;
		stroke: #ff7a12;
	}
	.core {
		--wire: 4.5px;
		stroke: #ffd04f;
	}
	.flicker {
		animation: flicker 0.32s steps(1, end);
	}
	@keyframes flicker {
		0%,
		45% {
			opacity: 0.25;
		}
		20%,
		70% {
			opacity: 0.85;
		}
	}
</style>
