import type { RunSummary, TokenUsage } from './types';

export function formatDuration(milliseconds: number): string {
	if (milliseconds < 1000) {
		return `${milliseconds} ms`;
	}

	return `${(milliseconds / 1000).toFixed(1)} s`;
}

/** Ollama model names carry a tag after a colon; hosted Claude model ids do not. */
export function isLocalModel(model: string): boolean {
	return model.includes(':');
}

export function formatCost(run: Pick<RunSummary, 'model' | 'cost_usd'>): string {
	if (run.cost_usd === 0 && isLocalModel(run.model)) {
		return 'local, no API cost';
	}

	return `$${run.cost_usd.toFixed(6)}`;
}

/** Everything the model read: uncached input plus what was written to and read from the cache. */
export function totalInputTokens(usage: TokenUsage): number {
	return usage.input_tokens + usage.cache_write_tokens + usage.cache_read_tokens;
}

export function formatCount(value: number): string {
	return value.toLocaleString('en-US');
}

export function formatTime(timestamp: string): string {
	const iso = new Date(timestamp).toISOString();

	return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}
