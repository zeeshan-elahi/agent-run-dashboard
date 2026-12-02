export const RUN_STATUSES = ['running', 'completed', 'refused', 'truncated', 'max_turns', 'failed'] as const;

export type RunStatus = (typeof RUN_STATUSES)[number];

export interface TokenUsage {
	input_tokens: number;
	output_tokens: number;
	cache_write_tokens: number;
	cache_read_tokens: number;
}

export interface ToolCall {
	name: string;
	input: Record<string, unknown>;
	is_error: boolean;
}

export interface Step extends TokenUsage {
	turn: number;
	stop_reason: string | null;
	text: string | null;
	tool_calls: ToolCall[];
	latency_ms: number;
}

export interface EvalVerdict {
	passed: boolean;
	failures: string[];
}

export interface RunSummary extends TokenUsage {
	id: number;
	question: string;
	model: string;
	status: RunStatus;
	turns: number;
	latency_ms: number;
	cost_usd: number;
	created_at: string;
	task_id: string | null;
	eval: EvalVerdict | null;
}

export interface Run extends RunSummary {
	answer: string | null;
	refusal_category: string | null;
	steps: Step[];
}

export interface EvalReport {
	name: string;
	model: string;
	tasks: number;
	passed: number;
	cost_usd: number;
	avg_latency_ms: number;
	run_ids: number[];
}
