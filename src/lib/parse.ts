import { RUN_STATUSES, type EvalReport, type EvalVerdict, type Run, type RunStatus, type Step, type TokenUsage, type ToolCall } from './types';

/**
 * Turns untyped input (a JSON file or database rows) into the dashboard's types.
 * Anything that does not match throws with the name of the field, so bad data
 * fails at the edge instead of showing up as an empty cell.
 */
export class DataError extends Error {}

export type Row = Record<string, unknown>;

export function record(value: unknown, field: string): Row {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		throw new DataError(`${field} is not an object`);
	}

	return value as Row;
}

export function list(value: unknown, field: string): unknown[] {
	if (!Array.isArray(value)) {
		throw new DataError(`${field} is not a list`);
	}

	return value;
}

function text(value: unknown, field: string): string {
	if (typeof value !== 'string') {
		throw new DataError(`${field} is not a string`);
	}

	return value;
}

function optionalText(value: unknown, field: string): string | null {
	if (value === null || value === undefined) {
		return null;
	}

	return text(value, field);
}

// PostgreSQL returns bigint and decimal columns as strings.
function number(value: unknown, field: string): number {
	const parsed = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;

	if (typeof parsed !== 'number' || !Number.isFinite(parsed)) {
		throw new DataError(`${field} is not a number`);
	}

	return parsed;
}

function boolean(value: unknown, field: string): boolean {
	if (typeof value !== 'boolean') {
		throw new DataError(`${field} is not a boolean`);
	}

	return value;
}

function timestamp(value: unknown, field: string): string {
	if (value instanceof Date) {
		return value.toISOString();
	}

	return text(value, field);
}

function status(value: unknown): RunStatus {
	const found = RUN_STATUSES.find((candidate) => candidate === value);

	if (found === undefined) {
		throw new DataError(`status "${String(value)}" is unknown`);
	}

	return found;
}

function usage(row: Row): TokenUsage {
	return {
		input_tokens: number(row.input_tokens, 'input_tokens'),
		output_tokens: number(row.output_tokens, 'output_tokens'),
		cache_write_tokens: number(row.cache_write_tokens, 'cache_write_tokens'),
		cache_read_tokens: number(row.cache_read_tokens, 'cache_read_tokens'),
	};
}

function toolCall(value: unknown): ToolCall {
	const row = record(value, 'tool call');
	// PHP encodes an empty input as [] rather than {}.
	const isEmptyList = (Array.isArray(row.input) && row.input.length === 0) ? true : false;

	return {
		name: text(row.name, 'tool name'),
		input: isEmptyList ? {} : record(row.input, 'tool input'),
		is_error: boolean(row.is_error, 'is_error'),
	};
}

export function step(value: unknown): Step {
	const row = record(value, 'step');
	const toolCalls = row.tool_calls === null ? [] : list(row.tool_calls, 'tool_calls');

	return {
		...usage(row),
		turn: number(row.turn, 'turn'),
		stop_reason: optionalText(row.stop_reason, 'stop_reason'),
		text: optionalText(row.text, 'text'),
		tool_calls: toolCalls.map(toolCall),
		latency_ms: number(row.latency_ms, 'latency_ms'),
	};
}

function verdict(value: unknown): EvalVerdict | null {
	if (value === null || value === undefined) {
		return null;
	}

	const row = record(value, 'eval');
	const failures = list(row.failures, 'failures');

	return {
		passed: boolean(row.passed, 'passed'),
		failures: failures.map((failure) => text(failure, 'failure')),
	};
}

export function run(value: unknown, steps: Step[]): Run {
	const row = record(value, 'run');

	return {
		...usage(row),
		id: number(row.id, 'id'),
		question: text(row.question, 'question'),
		model: text(row.model, 'model'),
		status: status(row.status),
		answer: optionalText(row.answer, 'answer'),
		refusal_category: optionalText(row.refusal_category, 'refusal_category'),
		turns: number(row.turns, 'turns'),
		latency_ms: number(row.latency_ms, 'latency_ms'),
		cost_usd: number(row.cost_usd, 'cost_usd'),
		created_at: timestamp(row.created_at, 'created_at'),
		task_id: optionalText(row.task_id, 'task_id'),
		eval: verdict(row.eval),
		steps,
	};
}

export function evalReport(value: unknown): EvalReport {
	const row = record(value, 'eval report');
	const summary = record(row.summary, 'summary');
	const runIds = list(row.run_ids, 'run_ids');

	return {
		name: text(row.name, 'name'),
		model: text(summary.model, 'model'),
		tasks: number(summary.tasks, 'tasks'),
		passed: number(summary.passed, 'passed'),
		cost_usd: number(summary.cost_usd, 'cost_usd'),
		avg_latency_ms: number(summary.avg_latency_ms, 'avg_latency_ms'),
		run_ids: runIds.map((id) => number(id, 'run id')),
	};
}
