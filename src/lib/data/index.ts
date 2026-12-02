import { join } from 'node:path';
import { Pool } from 'pg';
import { DatabaseSource } from './database-source';
import { SampleSource } from './sample-source';
import type { RunSource } from './source';

export function createRunSource(environment: Record<string, string | undefined>): RunSource {
	const mode = environment.DATA_SOURCE || 'sample';

	if (mode === 'sample') {
		const path = join(process.cwd(), 'data', 'sample-runs.json');

		return new SampleSource(path);
	}

	if (mode !== 'database') {
		throw new Error(`DATA_SOURCE must be "sample" or "database", not "${mode}"`);
	}

	const connectionString = environment.DATABASE_URL;

	if (!connectionString) {
		throw new Error('DATABASE_URL is required when DATA_SOURCE is "database"');
	}

	// Every session starts read-only, on top of whatever the database user is allowed to do.
	const pool = new Pool({ connectionString, options: '-c default_transaction_read_only=on' });

	return new DatabaseSource(pool);
}

let source: RunSource | null = null;

export function runSource(): RunSource {
	source ??= createRunSource(process.env);

	return source;
}
