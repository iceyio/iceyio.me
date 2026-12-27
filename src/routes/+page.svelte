<script lang="ts">
	import '../app.css';
	import Meter from '../lib/Meter.svelte';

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
			icon: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z'
		},
		{
			name: 'MyAnimeList',
			href: 'https://myanimelist.net/profile/Isaiah-',
			icon: 'M14.921 6.479c-.82 0-3.683 0-4.947 3.156-.662 1.652-.986 4.812.876 7.886l1.934-1.41s-.767-1.095-1.083-3.191h2.897l.022 3.19h2.604V8.835h-2.581v2.043l-2.46-.023s.413-2.408 2.877-2.336h2.454l-.572-2.04ZM0 6.528v9.624h2.348v-5.84l2.031 2.664 2.047-2.652v5.828h2.336V6.528H6.437L4.368 9.474 2.31 6.528Zm18.447.022v9.583h5.022L24 14.09h-3.232V6.55Z'
		}
	];
</script>

<svelte:head>
	<title>Divergence Meter</title>
	<meta name="description" content="El Psy Kongroo." />
	<link rel="canonical" href="https://iceyio.me/" />
	<meta property="og:type" content="website" />
	<meta property="og:url" content="https://iceyio.me/" />
	<meta property="og:title" content="Divergence Meter" />
	<meta property="og:description" content="El Psy Kongroo." />
	<meta property="og:image" content="https://iceyio.me/og.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta
		property="og:image:alt"
		content="Nixie-tube divergence meter reading 1.048596 on a black background"
	/>
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<main
	class="mx-auto flex min-h-dvh max-w-7xl flex-col justify-center gap-6 px-2 py-8 text-lg font-bold sm:gap-8 sm:px-8"
>
	<Meter />
	<div class="flex flex-wrap items-center justify-between gap-x-10 gap-y-2 px-3 sm:px-4">
		<h1 class="text-2xl">Immanuel Isaiah</h1>
		<nav aria-label="Social links" class="flex flex-wrap gap-x-5 sm:gap-x-7">
			{#each links as { name, href, icon } (name)}
				<a
					{href}
					class="flex min-h-11 items-center gap-2 outline-offset-3 outline-lit hover:text-lit focus-visible:outline-3"
				>
					<svg viewBox="0 0 24 24" aria-hidden="true" class="size-5 fill-current"><path d={icon} /></svg>
					{name}
				</a>
			{/each}
		</nav>
	</div>
</main>
