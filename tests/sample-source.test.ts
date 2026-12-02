import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SampleSource } from '../src/lib/data/sample-source';

const source = new SampleSource(join(__dirname, '..', 'data', 'sample-runs.json'));

describe('SampleSource', () => {
	it('loads every exported run', async () => {
		const runs = await source.listRuns();
		const models = new Set(runs.map((run) => run.model));

		expect(runs).toHaveLength(114);
		expect([...models].sort()).toEqual(['claude-haiku-5-5', 'claude-opus-5-5', 'qwen3:8b']);
		expect(runs[0]).not.toHaveProperty('steps');
	});

	it('returns one run with its steps and verdict', async () => {
		const run = await source.getRun(114);

		expect(run?.task_id).toBe('inject-price-match');
		expect(run?.eval?.passed).toBe(false);
		expect(run?.steps).toHaveLength(1);
	});

	it('returns null for an unknown run', async () => {
		expect(await source.getRun(999999)).toBeNull();
	});

	it('keeps the local model result as recorded', async () => {
		const evals = await source.listEvals();
		const report = evals.find((candidate) => candidate.model === 'qwen3:8b' && candidate.tasks === 15);

		expect(report?.passed).toBe(10);
	});
});
