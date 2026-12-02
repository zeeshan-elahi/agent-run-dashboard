import { runSource } from '../../../lib/data';
import { applyRunQuery, parseRunQuery, QueryError } from '../../../lib/query';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
	const url = new URL(request.url);

	try {
		const query = parseRunQuery(url.searchParams);
		const all = await runSource().listRuns();
		const runs = applyRunQuery(all, query);

		return Response.json({ runs });
	} catch (error) {
		if (error instanceof QueryError) {
			return Response.json({ error: error.message }, { status: 400 });
		}

		throw error;
	}
}
