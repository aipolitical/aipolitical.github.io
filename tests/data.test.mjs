import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toCsv } from '../src/lib/export.mjs';
import { incidentSchema } from '../src/lib/schema.mjs';

const incident = {
  id: '2026-0001',
  title: 'A "quoted" title, with a comma',
  date: '2026-01-31',
  country: 'PL',
  type: 'deepfake',
  status: 'alleged',
  summary: '=HYPERLINK("https://example.org") pretending to be a summary',
  involved: [],
  technology: [],
  sources: [{ url: 'https://example.org/a' }],
  added: '2026-02-01',
  updated: '2026-02-01',
};

test('CSV quotes text and disarms spreadsheet formulas', () => {
  const csv = toCsv([incident]);
  assert.match(csv, /"A ""quoted"" title, with a comma"/);
  assert.match(csv, /"'=HYPERLINK/);
});

test('incident validation rejects unsafe or wrong values', () => {
  assert.equal(incidentSchema.safeParse(incident).success, true);
  const bad = [
    { sources: [] },
    { sources: [{ url: 'javascript:alert(1)' }] },
    { sources: [{ url: 'https://user:pass@example.org/' }] },
    { date: '2026-02-30' },
    { country: 'QQ' },
    { country: 'XX' },
    { title: 'Reversed \u202E title' },
    { email: 'private@example.org' },
  ];
  for (const change of bad) {
    assert.equal(incidentSchema.safeParse({ ...incident, ...change }).success, false, JSON.stringify(change));
  }
});
