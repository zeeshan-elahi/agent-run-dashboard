import { verdictOf } from '../lib/query';
import type { RunSummary } from '../lib/types';

export function VerdictBadge({ run }: { run: RunSummary }) {
	const verdict = verdictOf(run);

	if (verdict === null) {
		return <span className="muted">not evaluated</span>;
	}

	return <span className={`badge ${verdict}`}>{verdict}</span>;
}
