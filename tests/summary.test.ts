import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SampleSource } from '../src/lib/data/sample-source';
import { percentile, summariseByModel } from '../src/lib/summary';

const source = new SampleSource(join(__dirname, '..', 'data', 'sample-runs.json'));

async function summaries() {
	return summariseByModel(await source.listRuns(), await source.listEvals());
}

describe('percentile', () => {
	it('uses the nearest rank', () => {
		expect(percentile([40, 10, 30, 20], 50)).toBe(20);
		expect(percentile([40, 10, 30, 20], 95)).toBe(40);
		expect(percentile([7], 50)).toBe(7);
		expect(percentile([], 50)).toBe(0);
	});
});

describe('summariseByModel', () => {
	it('takes the pass rate from the latest full eval, not a partial rerun', async () => {
		const result = await summaries();
		const passed = result.map((summary) => [summary.model, summary.latest_eval?.passed, summary.latest_eval?.tasks]);

		expect(passed).toEqual([
			['claude-haiku-5-5', 15, 15],
			['claude-opus-5-5', 15, 15],
			['qwen3:8b', 10, 15],
		]);
	});

	it('counts every recorded run', async () => {
		const result = await summaries();

		expect(result.map((summary) => summary.runs)).toEqual([66, 32, 16]);
		expect(result[2]?.cost_usd).toBe(0);
	});

	it('shows no eval when there are no reports', async () => {
		const result = summariseByModel(await source.listRuns(), []);

		expect(result[0]?.latest_eval).toBeNull();
	});
});
