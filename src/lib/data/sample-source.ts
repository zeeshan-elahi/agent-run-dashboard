import { readFile } from 'node:fs/promises';
import { evalReport, list, record, run, step } from '../parse';
import type { EvalReport, Run, RunSummary } from '../types';
import { summaryOf, type RunSource } from './source';

interface Sample {
	runs: Run[];
	evals: EvalReport[];
}

/** Runs and eval results from a file written by the Laravel demo's `agent:export`. */
export class SampleSource implements RunSource {
	private sample: Promise<Sample> | null = null;

	constructor(private readonly path: string) {}

	async listRuns(): Promise<RunSummary[]> {
		const sample = await this.load();

		return sample.runs.map(summaryOf);
	}

	async getRun(id: number): Promise<Run | null> {
		const sample = await this.load();

		return sample.runs.find((candidate) => candidate.id === id) ?? null;
	}

	async listEvals(): Promise<EvalReport[]> {
		const sample = await this.load();

		return sample.evals;
	}

	private load(): Promise<Sample> {
		this.sample ??= this.read();

		return this.sample;
	}

	private async read(): Promise<Sample> {
		const contents = await readFile(this.path, 'utf8');
		const parsed: unknown = JSON.parse(contents);
		const document = record(parsed, 'sample file');
		const runs = list(document.runs, 'runs').map((value) => {
			const row = record(value, 'run');
			const steps = list(row.steps, 'steps').map(step);

			return run(row, steps);
		});
		const evals = list(document.evals, 'evals').map(evalReport);

		return { runs, evals };
	}
}
