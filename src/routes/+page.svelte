<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { play } from '../lib/play';

	const links = [
		{
			name: 'Email',
			href: 'mailto:mail@immanuelisaiah.dev',
			icon: 'M2 4h20v1.6l-10 7-10-7zM2 8v12h20V8l-10 7z'
		},
		{
			name: 'GitHub',
			href: 'https://github.com/iceyio',
			icon: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
		},
		{
			name: 'Twitter',
			href: 'https://x.com/icey_io',
			icon: 'M21.543 7.104c.015.211.015.423.015.636 0 6.507-4.954 14.01-14.01 14.01v-.003A13.94 13.94 0 0 1 0 19.539a9.88 9.88 0 0 0 7.287-2.041 4.93 4.93 0 0 1-4.6-3.42 4.916 4.916 0 0 0 2.223-.084A4.926 4.926 0 0 1 .96 9.167v-.062a4.887 4.887 0 0 0 2.235.616A4.928 4.928 0 0 1 1.67 3.148 13.98 13.98 0 0 0 11.82 8.292a4.929 4.929 0 0 1 8.39-4.49 9.868 9.868 0 0 0 3.128-1.196 4.941 4.941 0 0 1-2.165 2.724A9.828 9.828 0 0 0 24 4.555a10.019 10.019 0 0 1-2.457 2.549z'
		}
	];

	let root: HTMLElement;
	let canvas: HTMLCanvasElement;
	let logo: HTMLElement;

	onMount(() => play(root, canvas, logo));
</script>

<svelte:head>
	<title>iceyio</title>
	<meta
		name="description"
		content="iceyio, the casual corner of Immanuel Isaiah. Click anywhere to launch missiles."
	/>
</svelte:head>

<main
	bind:this={root}
	class="relative flex min-h-dvh flex-col justify-end overflow-hidden text-lg font-bold select-none motion-safe:cursor-crosshair"
>
	<p
		bind:this={logo}
		class="pointer-events-none absolute inset-x-0 top-[42%] -translate-y-1/2 text-center text-[5.5rem] leading-none tracking-tighter sm:text-[11rem]"
	>
		iceyio
	</p>
	<canvas bind:this={canvas} aria-hidden="true" class="pointer-events-none absolute inset-0 size-full"
	></canvas>
	<div
		class="relative flex flex-wrap items-center justify-between gap-x-10 px-6 pb-5 sm:px-14 sm:pb-8"
	>
		<h1>Immanuel Isaiah</h1>
		<nav aria-label="Social links" class="flex flex-wrap gap-x-4 sm:gap-x-6">
			{#each links as { name, href, icon } (name)}
				<a
					{href}
					class="flex min-h-11 items-center gap-2 outline-offset-3 outline-ink hover:text-rust focus-visible:outline-3"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true" class="size-5 fill-current"><path d={icon} /></svg>
					{name}
				</a>
			{/each}
		</nav>
	</div>
</main>
