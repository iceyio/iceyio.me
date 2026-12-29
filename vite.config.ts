import { defineConfig, type Plugin } from 'vite';

function inlineSingleFile(): Plugin {
	return {
		name: 'inline-single-file',
		apply: 'build',
		enforce: 'post',
		transformIndexHtml: {
			order: 'post',
			handler(html, ctx) {
				const bundle = ctx.bundle;
				if (!bundle) return html;

				for (const [name, entry] of Object.entries(bundle)) {
					if (entry.type === 'asset' && name.endsWith('.css')) {
						const css =
							typeof entry.source === 'string'
								? entry.source
								: new TextDecoder().decode(entry.source);
						const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
						const linkRe = new RegExp(`<link\\s+[^>]*href="[^"]*${escapedName}"[^>]*>`);
						if (linkRe.test(html)) {
							html = html.replace(linkRe, () => `<style>${css.trim()}</style>`);
							delete bundle[name];
						}
					} else if (entry.type === 'chunk' && entry.isEntry) {
						const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
						const scriptRe = new RegExp(
							`<script\\s+[^>]*src="[^"]*${escapedName}"[^>]*><\\/script>`
						);
						if (scriptRe.test(html)) {
							const code = entry.code
								.trim()
								.replace(/export\s*\{\s*\}\s*;?\s*$/, '')
								.replace(/<\/script/gi, '<\\/script');
							// Vite hoists module scripts into <head>; place classic script before </body> so #meter exists before First Paint.
							html = html.replace(scriptRe, '');
							html = html.replace(/<\/body>/i, () => `<script>(()=>{${code}})()</script>\n\t</body>`);
							delete bundle[name];
						}
					}
				}

				return html;
			}
		}
	};
}

export default defineConfig({
	publicDir: 'static',
	plugins: [inlineSingleFile()],
	build: {
		outDir: 'build',
		emptyOutDir: true,
		assetsInlineLimit: 8192,
		cssCodeSplit: false,
		modulePreload: false,
		target: 'es2020'
	}
});
