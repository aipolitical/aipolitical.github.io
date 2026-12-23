import { readIncidents } from '../src/lib/incidents.mjs';

const { incidents, errors } = readIncidents();

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

for (const incident of incidents) {
  const missing = incident.sources.filter((source) => !source.archived_url).length;
  if (missing) console.warn(`Warning: ${incident.id} has ${missing} source(s) without an archived link`);
}
console.log(`${incidents.length} incident file(s) are valid.`);
