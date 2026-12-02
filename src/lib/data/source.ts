import type { EvalReport, Run, RunSummary } from '../types';

export interface RunSource {
	listRuns(): Promise<RunSummary[]>;
	getRun(id: number): Promise<Run | null>;
	listEvals(): Promise<EvalReport[]>;
}

export function summaryOf(run: Run): RunSummary {
	const { answer, refusal_category, steps, ...summary } = run;

	return summary;
}
