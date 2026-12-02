import { describe, expect, it } from 'vitest';
import { DatabaseSource, type Queryable } from '../src/lib/data/database-source';

// Rows as `pg` returns them: bigint and decimal as strings, timestamps as Date.
const runRow = {
	id: '7',
	question: 'Where is my order?',
	model: 'qwen3:8b',
	status: 'completed',
	answer: 'It shipped.',
	refusal_category: null,
	turns: 1,
	input_tokens: 100,
	output_tokens: 20,
	cache_write_tokens: 0,
	cache_read_tokens: 0,
	latency_ms: 500,
	cost_usd: '0.000000',
	created_at: new Date('2026-12-02T22:29:09Z'),
};

const stepRow = {
	turn: 1,
	stop_reason: 'end_turn',
	text: 'It shipped.',
	tool_calls: null,
	input_tokens: 100,
	output_tokens: 20,
	cache_write_tokens: 0,
	cache_read_tokens: 0,
	latency_ms: 500,
};

function fake(rows: Record<string, unknown>[][]): { database: Queryable; statements: string[] } {
	const statements: string[] = [];
	const database: Queryable = {
		async query(sql) {
			statements.push(sql);

			return { rows: rows.shift() ?? [] };
		},
	};

	return { database, statements };
}

describe('DatabaseSource', () => {
	it('converts rows to typed runs', async () => {
		const { database } = fake([[runRow], [stepRow]]);
		const run = await new DatabaseSource(database).getRun(7);

		expect(run?.id).toBe(7);
		expect(run?.cost_usd).toBe(0);
		expect(run?.created_at).toBe('2026-12-02T22:29:09.000Z');
		expect(run?.eval).toBeNull();
		expect(run?.steps[0]?.tool_calls).toEqual([]);
	});

	it('only reads, and names its columns', async () => {
		const { database, statements } = fake([[runRow], [runRow], [stepRow]]);
		const source = new DatabaseSource(database);

		await source.listRuns();
		await source.getRun(7);

		expect(statements).toHaveLength(3);

		for (const sql of statements) {
			expect(sql).toMatch(/^SELECT /);
			expect(sql).not.toContain('*');
		}
	});

	it('does not look for steps of a missing run', async () => {
		const { database, statements } = fake([[]]);

		expect(await new DatabaseSource(database).getRun(1)).toBeNull();
		expect(statements).toHaveLength(1);
	});

	it('rejects an unknown status', async () => {
		const { database } = fake([[{ ...runRow, status: 'exploded' }]]);

		await expect(new DatabaseSource(database).listRuns()).rejects.toThrow('status "exploded" is unknown');
	});
});
