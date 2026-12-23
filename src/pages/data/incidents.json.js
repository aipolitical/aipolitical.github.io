import { loadIncidents } from '../../lib/incidents.mjs';
import { site } from '../../site.config.mjs';

export function GET() {
  const body = {
    license: 'CC BY 4.0',
    attribution: `AI Political Incidents Database, ${site.operator}`,
    incidents: loadIncidents(),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
