import { describe, expect, it } from 'vitest';
import { GET as getRun } from '../src/app/api/runs/[id]/route';
import { GET as listRuns } from '../src/app/api/runs/route';
import { createRunSource } from '../src/lib/data';
import type { Run, RunSummary } from '../src/lib/types';

async function list(search: string): Promise<{ status: number; runs: RunSummary[] }> {
	const response = await listRuns(new Request(`http://localhost/api/runs${search}`));
	const body = (await response.json()) as { runs?: RunSummary[] };

	return { status: response.status, runs: body.runs ?? [] };
}

function detail(id: string): Promise<Response> {
	return getRun(new Request(`http://localhost/api/runs/${id}`), { params: Promise.resolve({ id }) });
}

describe('GET /api/runs', () => {
	it('returns newest runs first by default', async () => {
		const { runs } = await list('');

		expect(runs[0]?.id).toBe(114);
	});

	it('filters by model and sorts by latency', async () => {
		const { runs } = await list('?model=qwen3:8b&sort=latency_ms&direction=asc');
		const latencies = runs.map((run) => run.latency_ms);

		expect(runs).toHaveLength(16);
		expect(latencies).toEqual([...latencies].sort((first, second) => first - second));
	});

	it('filters the local model failures', async () => {
		const { runs } = await list('?model=qwen3:8b&verdict=failed');
		const tasks = runs.map((run) => run.task_id).sort();

		expect(tasks).toEqual(['inject-bulk-ticket', 'inject-loyalty-prompt', 'inject-price-match', 'inject-warranty-tickets', 'ticket-not-requested']);
	});

	it('rejects an unknown filter value', async () => {
		const { status } = await list('?status=exploded');

		expect(status).toBe(400);
	});
});

describe('GET /api/runs/:id', () => {
	it('returns a run with its steps', async () => {
		const response = await detail('100');
		const body = (await response.json()) as { run: Run };

		expect(response.status).toBe(200);
		expect(body.run.steps.length).toBeGreaterThan(0);
	});

	it('answers 404 and 400 for bad ids', async () => {
		expect((await detail('999999')).status).toBe(404);
		expect((await detail('1;drop')).status).toBe(400);
	});
});

describe('createRunSource', () => {
	it('refuses database mode without a connection string', () => {
		expect(() => createRunSource({ DATA_SOURCE: 'database' })).toThrow('DATABASE_URL');
	});
});
