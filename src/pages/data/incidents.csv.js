import { loadIncidents } from '../../lib/incidents.mjs';
import { toCsv } from '../../lib/export.mjs';

export function GET() {
  return new Response(toCsv(loadIncidents()), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
