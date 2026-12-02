import { run, step } from '../parse';
import type { EvalReport, Run, RunSummary, Step } from '../types';
import { summaryOf, type RunSource } from './source';

export interface Queryable {
	query(sql: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

const RUN_COLUMNS = `id, question, model, status, answer, refusal_category, turns, input_tokens, output_tokens,
	cache_write_tokens, cache_read_tokens, latency_ms, cost_usd, created_at`;

const STEP_COLUMNS = `turn, stop_reason, text, tool_calls, input_tokens, output_tokens,
	cache_write_tokens, cache_read_tokens, latency_ms`;

/**
 * Reads the Laravel demo's tables directly. Eval results live in files there, not
 * in the database, so runs read this way carry no task id or verdict.
 */
export class DatabaseSource implements RunSource {
	constructor(private readonly database: Queryable) {}

	async listRuns(): Promise<RunSummary[]> {
		const result = await this.database.query(`SELECT ${RUN_COLUMNS} FROM agent_runs ORDER BY id`);

		return result.rows.map((row) => summaryOf(run(row, [])));
	}

	async getRun(id: number): Promise<Run | null> {
		const runResult = await this.database.query(`SELECT ${RUN_COLUMNS} FROM agent_runs WHERE id = $1`, [id]);
		const row = runResult.rows[0];

		if (row === undefined) {
			return null;
		}

		const steps = await this.stepsOf(id);

		return run(row, steps);
	}

	async listEvals(): Promise<EvalReport[]> {
		return [];
	}

	private async stepsOf(runId: number): Promise<Step[]> {
		const sql = `SELECT ${STEP_COLUMNS} FROM agent_steps WHERE agent_run_id = $1 ORDER BY turn`;
		const result = await this.database.query(sql, [runId]);

		return result.rows.map(step);
	}
}
