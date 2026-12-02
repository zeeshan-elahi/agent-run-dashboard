import { runSource } from '../../../../lib/data';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
	const { id } = await context.params;
	const isWholeNumber = (/^[1-9]\d{0,14}$/.test(id)) ? true : false;

	if (!isWholeNumber) {
		return Response.json({ error: 'id must be a positive whole number' }, { status: 400 });
	}

	const runId = Number(id);
	const run = await runSource().getRun(runId);

	if (run === null) {
		return Response.json({ error: 'run not found' }, { status: 404 });
	}

	return Response.json({ run });
}
