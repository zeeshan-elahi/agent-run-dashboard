import { RUN_STATUSES, type RunStatus, type RunSummary } from './types';

export const SORT_FIELDS = ['created_at', 'latency_ms', 'cost_usd', 'turns'] as const;

export type SortField = (typeof SORT_FIELDS)[number];

export const VERDICTS = ['passed', 'failed'] as const;

export type Verdict = (typeof VERDICTS)[number];

export interface RunQuery {
	model: string | null;
	status: RunStatus | null;
	verdict: Verdict | null;
	sort: SortField;
	direction: 'asc' | 'desc';
}

export class QueryError extends Error {}

function choice<T extends string>(value: string | null, allowed: readonly T[], name: string): T | null {
	if (value === null || value === '') {
		return null;
	}

	const found = allowed.find((candidate) => candidate === value);

	if (found === undefined) {
		throw new QueryError(`${name} must be one of: ${allowed.join(', ')}`);
	}

	return found;
}

export function parseRunQuery(params: URLSearchParams): RunQuery {
	const model = params.get('model');
	const status = choice(params.get('status'), RUN_STATUSES, 'status');
	const verdict = choice(params.get('verdict'), VERDICTS, 'verdict');
	const sort = choice(params.get('sort'), SORT_FIELDS, 'sort');
	const direction = choice(params.get('direction'), ['asc', 'desc'] as const, 'direction');

	return {
		model: model === '' ? null : model,
		status,
		verdict,
		sort: sort ?? 'created_at',
		direction: direction ?? 'desc',
	};
}

/** Runs outside an eval have no verdict. */
export function verdictOf(run: RunSummary): Verdict | null {
	if (run.eval === null) {
		return null;
	}

	return run.eval.passed ? 'passed' : 'failed';
}

export function applyRunQuery(runs: readonly RunSummary[], query: RunQuery): RunSummary[] {
	const sign = query.direction === 'asc' ? 1 : -1;
	const matching = runs.filter((run) => {
		const modelMatches = (query.model === null || run.model === query.model) ? true : false;
		const statusMatches = (query.status === null || run.status === query.status) ? true : false;

		const runVerdict = verdictOf(run);
		const verdictMatches = (query.verdict === null || runVerdict === query.verdict) ? true : false;

		return modelMatches && statusMatches && verdictMatches;
	});

	return matching.sort((first, second) => {
		const left = first[query.sort];
		const right = second[query.sort];

		// Equal values fall back to the run id, so the order is the same on every call.
		if (left === right) {
			return (first.id - second.id) * sign;
		}

		return left < right ? -sign : sign;
	});
}
