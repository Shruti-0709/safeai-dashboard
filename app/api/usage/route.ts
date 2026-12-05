import { DatabaseSync } from 'node:sqlite';
import { queryUsage } from '../../../lib/usage.mjs';

export const runtime = 'nodejs';

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const db = new DatabaseSync('.data/usage.sqlite', { readOnly: true });
  try {
    const result = queryUsage(db, params.get('from'), params.get('to'), params.get('service'));
    return result
      ? Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
      : Response.json({ error: 'Choose a date range within the available data.' }, { status: 400 });
  } finally {
    db.close();
  }
}
