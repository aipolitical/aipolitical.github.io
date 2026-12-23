import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { publish, PublishError } from '../scripts/publish.mjs';
import { readIncidents } from '../src/lib/incidents.mjs';
import { site } from '../src/site.config.mjs';

const config = { ...site, tallyFormId: 'form123' };

const env = {
  TALLY_API_KEY: 'test-key',
  SUBMISSION: 'abc123',
  TITLE: 'Synthetic audio of a candidate shared online',
  SUMMARY: 'A recording presented as a candidate speaking was found to be machine generated.',
  STATUS: 'alleged',
  TYPE: 'from submission',
};

function submission(answers = {}) {
  const all = {
    'Date of the incident': '2026-04-02',
    Country: ['option-pl'],
    'Type of incident': ['Deepfake'],
    'Source links': 'https://example.org/a,\nwww.example.org/b javascript:alert(1)',
    Email: 'private@example.org',
    Description: 'SECRET raw description',
    'Incident title': 'SECRET raw title',
    ...answers,
  };
  return {
    questions: Object.keys(all).map((title) => ({
      id: title,
      title,
      fields: title === 'Country' ? [{ uuid: 'option-pl', title: 'Poland' }] : [],
    })),
    submission: {
      isCompleted: true,
      responses: Object.entries(all).map(([questionId, answer]) => ({ questionId, answer })),
    },
  };
}

function fakeFetch(data, { status = 200, requests = [] } = {}) {
  return async (url, options) => {
    requests.push({ url, options });
    if (url.startsWith('https://api.tally.so/')) return Response.json(data, { status });
    if (url.endsWith('/save/https://example.org/a')) {
      return new Response(null, {
        status: 302,
        headers: { location: '/web/20261223000000/https://example.org/a' },
      });
    }
    throw new Error('archive unavailable');
  };
}

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'publish-test-'));

test('creates a valid file containing only allowed data', async (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true }));
  fs.writeFileSync(path.join(dir, '2026-0004.yaml'), '');
  const requests = [];

  const result = await publish({
    env: { ...env, INVOLVED: 'Candidate A; Party B', TAKEN_IDS: '2026-0007' },
    fetch: fakeFetch(submission(), { requests }),
    dir,
    config,
    today: '2026-12-23',
  });
  fs.rmSync(path.join(dir, '2026-0004.yaml'));

  assert.equal(requests[0].url, 'https://api.tally.so/forms/form123/submissions/abc123');
  assert.equal(requests[0].options.headers.Authorization, 'Bearer test-key');
  assert.equal(result.id, '2026-0008');

  const { incidents, errors } = readIncidents(dir);
  assert.deepEqual(errors, []);
  assert.equal(incidents[0].country, 'PL');
  assert.equal(incidents[0].type, 'deepfake');
  assert.deepEqual(incidents[0].involved, ['Candidate A', 'Party B']);
  assert.deepEqual(incidents[0].sources, [
    {
      url: 'https://example.org/a',
      archived_url: 'https://web.archive.org/web/20261223000000/https://example.org/a',
    },
    { url: 'https://www.example.org/b' },
  ]);

  const published = fs.readFileSync(result.file, 'utf8') + result.body;
  assert.doesNotMatch(published, /SECRET|private@example\.org|javascript:/);
  assert.match(result.body, /1 source\(s\) have no archived link/);
  assert.match(result.body, /1 submitted link\(s\) were left out/);
});

test('a submission can be found by one of its source links', async (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const entry = (link, submittedAt) => {
    const data = submission({ 'Source links': link });
    return { questions: data.questions, submission: { ...data.submission, submittedAt } };
  };
  const older = entry('https://example.org/wanted', '2026-01-01T00:00:00Z');
  const newer = entry('https://example.org/wanted/', '2026-02-01T00:00:00Z');
  newer.submission.responses.find((r) => r.questionId === 'Date of the incident').answer = '2026-01-30';
  const pages = [
    [entry('https://example.org/other', '2026-03-01T00:00:00Z'), older],
    [newer],
  ];
  const fetch = async (url) => {
    const page = Number(new URL(url).searchParams.get('page'));
    if (!url.startsWith('https://api.tally.so/')) throw new Error('archive unavailable');
    return Response.json({
      questions: older.questions,
      submissions: pages[page - 1].map((item) => item.submission),
      hasMore: page < pages.length,
    });
  };
  const run = (link) => publish({ env: { ...env, SUBMISSION: link }, fetch, dir, config });

  await assert.rejects(run('https://example.org/missing'), /No completed submission/);

  const result = await run('https://example.org/wanted');
  assert.equal(readIncidents(dir).incidents[0].date, '2026-01-30');
  assert.match(result.body, /2 submissions contain that link/);
});

test('workflow inputs replace unusable answers', async (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const data = submission({ Country: 'somewhere', 'Source links': 'none' });

  await assert.rejects(publish({ env, fetch: fakeFetch(data), dir, config }), /country was not recognised/);

  await publish({
    env: { ...env, COUNTRY: 'Türkiye', TYPE: 'bot-network', SOURCES: 'https://example.org/c' },
    fetch: fakeFetch(data),
    dir,
    config,
  });
  const [incident] = readIncidents(dir).incidents;
  assert.equal(incident.country, 'TR');
  assert.equal(incident.type, 'bot-network');
});

test('failures write nothing and do not quote submission data', async (t) => {
  const dir = tempDir();
  t.after(() => fs.rmSync(dir, { recursive: true }));
  const cases = [
    { env: { ...env, SUBMISSION: '../forms' } },
    { env: { ...env, SUMMARY: 'too short' } },
    { env, status: 404 },
    { env, data: submission({ 'Type of incident': 'SECRET type' }) },
    { env, data: submission({ 'Date of the incident': 'SECRET date' }) },
  ];

  for (const item of cases) {
    await assert.rejects(
      publish({ env: item.env, fetch: fakeFetch(item.data ?? submission(), item), dir, config }),
      (error) => error instanceof PublishError && !error.message.includes('SECRET'),
    );
  }
  assert.deepEqual(fs.readdirSync(dir), []);
});
