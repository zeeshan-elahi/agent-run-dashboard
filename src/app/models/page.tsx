import Link from 'next/link';
import { runSource } from '../../lib/data';
import { formatCost, formatCount, formatDuration } from '../../lib/format';
import { summariseByModel, type ModelSummary } from '../../lib/summary';

export const dynamic = 'force-dynamic';

function EvalCell({ summary }: { summary: ModelSummary }) {
	const report = summary.latest_eval;

	if (report === null) {
		return <span className="muted">no eval data</span>;
	}

	return (
		<>
			<strong>{report.passed} of {report.tasks}</strong>
			<br />
			<span className="muted">{report.name.slice(0, 10)}</span>
		</>
	);
}

export default async function Models() {
	const source = runSource();
	const [runs, evals] = await Promise.all([source.listRuns(), source.listEvals()]);
	const summaries = summariseByModel(runs, evals);

	return (
		<main>
			<p><Link href="/">← All runs</Link></p>
			<h1>Models</h1>
			<div className="scroll">
				<table>
					<thead>
						<tr>
							<th>Model</th>
							<th className="number">Latest full eval</th>
							<th className="number">Runs, all recorded</th>
							<th className="number">Completed</th>
							<th className="number">Latency p50</th>
							<th className="number">Latency p95</th>
							<th className="number">Tokens in / out</th>
							<th className="number">Read from cache</th>
							<th className="number">Total cost</th>
						</tr>
					</thead>
					<tbody>
						{summaries.map((summary) => {
							const completedShare = Math.round((summary.completed / summary.runs) * 100);
							const cacheShare = summary.input_tokens > 0 ? Math.round((summary.cache_read_tokens / summary.input_tokens) * 100) : 0;
							const modelQuery = new URLSearchParams({ model: summary.model });

							return (
								<tr key={summary.model}>
									<td className="nowrap"><Link href={`/?${modelQuery.toString()}`}>{summary.model}</Link></td>
									<td className="number"><EvalCell summary={summary} /></td>
									<td className="number">{summary.runs}</td>
									<td className="number">{completedShare}%</td>
									<td className="number nowrap">{formatDuration(summary.p50_latency_ms)}</td>
									<td className="number nowrap">{formatDuration(summary.p95_latency_ms)}</td>
									<td className="number nowrap">{formatCount(summary.input_tokens)} / {formatCount(summary.output_tokens)}</td>
									<td className="number">{cacheShare}%</td>
									<td className="number nowrap">{formatCost(summary)}</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
			<h2>How to read this</h2>
			<ul>
				<li>The eval column is one run of the whole task set. The other columns cover every recorded run, including repeats and earlier attempts.</li>
				<li>&quot;Completed&quot; means the agent reached a final answer. It does not mean the answer was right: that is what the eval checks.</li>
				<li>Latency is not a like-for-like comparison. Local runs used one desktop GPU; hosted runs went over the network on a different day.</li>
				<li>With few runs, p95 is close to the single slowest one. The first local run also had to load the model.</li>
				<li>Cost is an estimate from the token counts and the prices configured when the run was recorded.</li>
			</ul>
		</main>
	);
}
