import { describe, expect, it } from 'vitest';
import { formatCost, formatDuration, formatTime, totalInputTokens } from '../src/lib/format';

describe('format', () => {
	it('labels local runs instead of showing a zero price', () => {
		expect(formatCost({ model: 'qwen3:8b', cost_usd: 0 })).toBe('local, no API cost');
		expect(formatCost({ model: 'claude-haiku-5-5', cost_usd: 0.000192 })).toBe('$0.000192');
	});

	it('switches to seconds at one second', () => {
		expect(formatDuration(999)).toBe('999 ms');
		expect(formatDuration(1685)).toBe('1.7 s');
	});

	it('counts cached tokens as input', () => {
		expect(totalInputTokens({ input_tokens: 6, cache_write_tokens: 100, cache_read_tokens: 900, output_tokens: 5 })).toBe(1006);
	});

	it('prints times in UTC', () => {
		expect(formatTime('2026-12-03T02:29:09+04:00')).toBe('2026-12-02 22:29 UTC');
	});
});
