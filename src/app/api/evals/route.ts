import { runSource } from '../../../lib/data';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
	const evals = await runSource().listEvals();

	return Response.json({ evals });
}
