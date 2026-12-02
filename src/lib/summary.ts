import { totalInputTokens } from './format';
import type { EvalReport, RunSummary } from './types';

export interface ModelSummary {
	model: string;
	runs: number;
	completed: number;
	p50_latency_ms: number;
	p95_latency_ms: number;
	input_tokens: number;
	output_tokens: number;
	cache_read_tokens: number;
	cost_usd: number;
	latest_eval: EvalReport | null;
}

/** Nearest-rank percentile: always one of the measured values. */
export function percentile(values: readonly number[], rank: number): number {
	const sorted = [...values].sort((first, second) => first - second);
	const position = Math.max(1, Math.ceil((rank / 100) * sorted.length));

	return sorted[position - 1] ?? 0;
}

/**
 * The newest eval of a model that covers the whole task set. Partial runs (one or
 * two tasks repeated while fixing something) are not a pass rate. Report names
 * start with their timestamp, so the newest sorts last.
 */
export function latestFullEval(evals: readonly EvalReport[], model: string): EvalReport | null {
	const fullSize = Math.max(0, ...evals.map((report) => report.tasks));
	const full = evals.filter((report) => {
		const isFullRunOfModel = (report.model === model && report.tasks === fullSize) ? true : false;

		return isFullRunOfModel;
	});
	const ordered = full.sort((first, second) => first.name.localeCompare(second.name));

	return ordered.at(-1) ?? null;
}

function total(runs: readonly RunSummary[], read: (run: RunSummary) => number): number {
	return runs.reduce((sum, run) => sum + read(run), 0);
}

export function summariseByModel(runs: readonly RunSummary[], evals: readonly EvalReport[]): ModelSummary[] {
	const models = [...new Set(runs.map((run) => run.model))].sort();

	return models.map((model) => {
		const own = runs.filter((run) => run.model === model);
		const latencies = own.map((run) => run.latency_ms);

		return {
			model,
			runs: own.length,
			completed: own.filter((run) => run.status === 'completed').length,
			p50_latency_ms: percentile(latencies, 50),
			p95_latency_ms: percentile(latencies, 95),
			input_tokens: total(own, totalInputTokens),
			output_tokens: total(own, (run) => run.output_tokens),
			cache_read_tokens: total(own, (run) => run.cache_read_tokens),
			cost_usd: total(own, (run) => run.cost_usd),
			latest_eval: latestFullEval(evals, model),
		};
	});
}
