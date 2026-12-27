/** Local time as a world line, `0.HHMMSS` before noon and `1.HHMMSS` after. */
export function divergence(now: Date) {
	const time = [now.getHours(), now.getMinutes(), now.getSeconds()];
	return `${now.getHours() < 12 ? 0 : 1}.${time.map((n) => String(n).padStart(2, '0')).join('')}`;
}
