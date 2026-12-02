import Link from 'next/link';
import { runSource } from '../lib/data';
import { formatCost, formatCount, formatDuration, formatTime, totalInputTokens } from '../lib/format';
import { applyRunQuery, parseRunQuery, QueryError, VERDICTS, type RunQuery, type SortField } from '../lib/query';
import { RUN_STATUSES } from '../lib/types';
import { VerdictBadge } from './badge';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function toParams(values: Record<string, string | string[] | undefined>): URLSearchParams {
	const params = new URLSearchParams();

	for (const [name, value] of Object.entries(values)) {
		if (typeof value === 'string') {
			params.set(name, value);
		}
	}

	return params;
}

function readQuery(params: URLSearchParams): { query: RunQuery; error: string | null } {
	try {
		return { query: parseRunQuery(params), error: null };
	} catch (error) {
		if (!(error instanceof QueryError)) {
			throw error;
		}

		const defaults = new URLSearchParams();

		return { query: parseRunQuery(defaults), error: error.message };
	}
}

function SortHeader({ field, label, query }: { field: SortField; label: string; query: RunQuery }) {
	const isActive = (query.sort === field) ? true : false;
	const direction = (isActive && query.direction === 'desc') ? 'asc' : 'desc';
	const params = new URLSearchParams({ sort: field, direction });

	for (const name of ['model', 'status', 'verdict'] as const) {
		const value = query[name];

		if (value !== null) {
			params.set(name, value);
		}
	}

	const arrow = query.direction === 'asc' ? ' ↑' : ' ↓';

	return (
		<th className={field === 'created_at' ? undefined : 'number'} aria-sort={isActive ? (query.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
			<Link href={`/?${params.toString()}`}>{label}{isActive ? arrow : ''}</Link>
		</th>
	);
}

function Filter({ name, label, value, options }: { name: string; label: string; value: string | null; options: readonly string[] }) {
	return (
		<label>
			{label}
			<select name={name} defaultValue={value ?? ''}>
				<option value="">All</option>
				{options.map((option) => <option key={option} value={option}>{option}</option>)}
			</select>
		</label>
	);
}

export default async function RunList({ searchParams }: { searchParams: SearchParams }) {
	const values = await searchParams;
	const params = toParams(values);
	const { query, error } = readQuery(params);
	const all = await runSource().listRuns();
	const runs = applyRunQuery(all, query);
	const models = [...new Set(all.map((run) => run.model))].sort();
	// A plain GET form: the filters live in the URL, so a filtered view can be shared.
	const formKey = params.toString();

	return (
		<main>
			<h1>Agent runs</h1>
			<p><Link href="/models">Compare models →</Link></p>
			{error === null ? null : <p className="error" role="alert">{error}. Showing all runs.</p>}
			<form key={formKey} className="filters" action="/" method="get">
				<Filter name="model" label="Model" value={query.model} options={models} />
				<Filter name="status" label="Status" value={query.status} options={RUN_STATUSES} />
				<Filter name="verdict" label="Eval" value={query.verdict} options={VERDICTS} />
				<input type="hidden" name="sort" value={query.sort} />
				<input type="hidden" name="direction" value={query.direction} />
				<button type="submit">Apply</button>
				<Link href="/">Reset</Link>
			</form>
			<p className="muted">{runs.length} of {all.length} runs</p>
			<div className="scroll">
				<table>
					<thead>
						<tr>
							<SortHeader field="created_at" label="When" query={query} />
							<th>Question</th>
							<th>Model</th>
							<th>Status</th>
							<th>Eval</th>
							<SortHeader field="turns" label="Turns" query={query} />
							<th className="number">Tokens in / out</th>
							<SortHeader field="latency_ms" label="Latency" query={query} />
							<SortHeader field="cost_usd" label="Cost" query={query} />
						</tr>
					</thead>
					<tbody>
						{runs.map((run) => {
							const inputTokens = totalInputTokens(run);

							return (
								<tr key={run.id}>
									<td className="nowrap">{formatTime(run.created_at)}</td>
									<td><Link href={`/runs/${run.id}`}>{run.question}</Link></td>
									<td className="nowrap">{run.model}</td>
									<td>{run.status}</td>
									<td><VerdictBadge run={run} /></td>
									<td className="number">{run.turns}</td>
									<td className="number nowrap">{formatCount(inputTokens)} / {formatCount(run.output_tokens)}</td>
									<td className="number nowrap">{formatDuration(run.latency_ms)}</td>
									<td className="number nowrap">{formatCost(run)}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
			{runs.length === 0 ? <p>No run matches these filters.</p> : null}
		</main>
	);
}
