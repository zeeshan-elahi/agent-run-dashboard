import Link from 'next/link';
import { notFound } from 'next/navigation';
import { runSource } from '../../../lib/data';
import { formatCost, formatCount, formatDuration, formatTime, totalInputTokens } from '../../../lib/format';
import type { Step } from '../../../lib/types';
import { VerdictBadge } from '../../badge';

export const dynamic = 'force-dynamic';

function Fact({ label, value }: { label: string; value: string }) {
	return (
		<div>
			<dt>{label}</dt>
			<dd>{value}</dd>
		</div>
	);
}

function TimelineStep({ step, runLatency }: { step: Step; runLatency: number }) {
	const share = runLatency > 0 ? Math.round((step.latency_ms / runLatency) * 100) : 0;
	const inputTokens = totalInputTokens(step);

	return (
		<li>
			<header>
				<h3>Turn {step.turn}</h3>
				<span className="muted">{step.stop_reason ?? 'no stop reason'}</span>
				<span>{formatDuration(step.latency_ms)}</span>
				<span className="muted">
					{formatCount(inputTokens)} in ({formatCount(step.cache_read_tokens)} from cache) · {formatCount(step.output_tokens)} out
				</span>
			</header>
			<div className="bar" title={`${share}% of the run's latency`}><span style={{ width: `${share}%` }} /></div>
			{step.text === null ? null : <p className="reply">{step.text}</p>}
			{step.tool_calls.map((call, index) => {
				const input = JSON.stringify(call.input, null, 2);

				return (
					<div key={index} className={call.is_error ? 'tool failed' : 'tool'}>
						<p>
							<code>{call.name}</code>
							{call.is_error ? <span className="badge failed">returned an error</span> : null}
						</p>
						<pre>{input}</pre>
					</div>
				);
			})}
		</li>
	);
}

export default async function RunDetail({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params;
	const isWholeNumber = (/^[1-9]\d{0,14}$/.test(id)) ? true : false;

	if (!isWholeNumber) {
		notFound();
	}

	const runId = Number(id);
	const run = await runSource().getRun(runId);

	if (run === null) {
		notFound();
	}

	const inputTokens = totalInputTokens(run);
	const failures = run.eval?.failures ?? [];

	return (
		<main>
			<p><Link href="/">← All runs</Link></p>
			<h1>{run.question}</h1>
			<p>
				<VerdictBadge run={run} />
				{run.task_id === null ? null : <span className="muted"> task <code>{run.task_id}</code></span>}
			</p>
			{failures.length === 0 ? null : (
				<ul className="error">
					{failures.map((failure) => <li key={failure}>{failure}</li>)}
				</ul>
			)}
			<dl className="facts">
				<Fact label="Model" value={run.model} />
				<Fact label="Status" value={run.status} />
				<Fact label="When" value={formatTime(run.created_at)} />
				<Fact label="Latency" value={formatDuration(run.latency_ms)} />
				<Fact label="Tokens in / out" value={`${formatCount(inputTokens)} / ${formatCount(run.output_tokens)}`} />
				<Fact label="Cost" value={formatCost(run)} />
			</dl>
			<h2>Answer</h2>
			<p className="reply">{run.answer ?? 'No answer was recorded.'}</p>
			{run.refusal_category === null ? null : <p>Refusal category: {run.refusal_category}</p>}
			<h2>Timeline</h2>
			<p className="muted">Each tool call shows its input and whether it failed. Tool results are not recorded.</p>
			<ol className="timeline">
				{run.steps.map((step) => <TimelineStep key={step.turn} step={step} runLatency={run.latency_ms} />)}
			</ol>
		</main>
	);
}
