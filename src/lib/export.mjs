const COLUMNS = [
  'id',
  'sample',
  'title',
  'date',
  'country',
  'type',
  'status',
  'summary',
  'involved',
  'technology',
  'sources',
  'archived_sources',
  'added',
  'updated',
];

function cell(value) {
  let text = String(value);
  // Stop spreadsheet programs from running submitted text as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function toCsv(incidents) {
  const rows = incidents.map((incident) => {
    const row = {
      ...incident,
      sample: Boolean(incident.sample),
      involved: incident.involved.join('; '),
      technology: incident.technology.join('; '),
      sources: incident.sources.map((source) => source.url).join(' '),
      archived_sources: incident.sources.map((source) => source.archived_url ?? '').join(' ').trim(),
    };
    return COLUMNS.map((column) => cell(row[column])).join(',');
  });
  return [COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}
