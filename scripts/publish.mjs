/**
 * Turns one Tally submission into an incident file, for review in a pull request.
 *
 * Workflow logs are public, so nothing read from Tally may be printed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { stringify } from 'yaml';
import en from '../src/i18n/en.js';
import { countryCode } from '../src/lib/countries.mjs';
import { DATA_DIR } from '../src/lib/incidents.mjs';
import { incidentSchema, isWebUrl, TYPES } from '../src/lib/schema.mjs';
import { site } from '../src/site.config.mjs';

const MAX_SOURCES = 10;

/** An error whose message is safe to show in a public log. */
export class PublishError extends Error {}

const normalise = (value) => value.trim().toLowerCase();

async function tallyGet({ fetch, formId, apiKey }, path) {
  const response = await fetch(
    `https://api.tally.so/forms/${encodeURIComponent(formId)}/submissions${path}`,
    { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(30_000) },
  );
  if (response.status === 401 || response.status === 403) {
    throw new PublishError('Tally rejected the API key. Check the TALLY_API_KEY secret.');
  }
  if (response.status === 404) {
    throw new PublishError('Submission or form not found. Check the submission and the form ID.');
  }
  if (!response.ok) throw new PublishError(`Tally API error (HTTP ${response.status}).`);
  return response.json();
}

async function fetchById(tally, submissionId) {
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(submissionId)) {
    throw new PublishError('Enter a Tally submission ID or a full source link.');
  }
  const data = await tallyGet(tally, `/${encodeURIComponent(submissionId)}`);
  if (data.submission?.isCompleted === false) throw new PublishError('This submission is incomplete.');
  return { data, matches: 1 };
}

const comparable = (link) => link.replace(/\/+$/, '');

/** Finds the newest completed submission that lists the given source link. */
async function fetchByLink(tally, link, sourcesTitle) {
  const [wanted] = parseLinks([link]).valid.map(comparable);
  const matches = [];
  for (let page = 1, more = true; more && page <= 200; page++) {
    const data = await tallyGet(tally, `?filter=completed&page=${page}`);
    for (const submission of data.submissions) {
      const entry = { questions: data.questions, submission };
      const links = parseLinks(answersTo(entry, sourcesTitle)).valid.map(comparable);
      if (wanted && links.includes(wanted)) matches.push(entry);
    }
    more = data.hasMore;
  }
  if (!matches.length) throw new PublishError('No completed submission contains that source link.');
  matches.sort((a, b) => String(b.submission.submittedAt).localeCompare(String(a.submission.submittedAt)));
  return { data: matches[0], matches: matches.length };
}

/** Returns the answer to one allowed question as a list of strings. */
function answersTo(data, questionTitle) {
  const question = data.questions.find(
    (q) => !q.isDeleted && q.title && normalise(q.title) === normalise(questionTitle),
  );
  if (!question) {
    throw new PublishError(
      `The form has no question titled "${questionTitle}". Fix the title, or fill in the matching workflow input.`,
    );
  }
  const response = data.submission.responses.find((r) => r.questionId === question.id);
  return [response?.answer ?? []]
    .flat()
    .map((value) => question.fields?.find((field) => field.uuid === value)?.title ?? value)
    .filter((value) => typeof value === 'string' && value.trim());
}

function parseLinks(values) {
  const links = values
    .flatMap((value) => value.split(/\s+/))
    .map((link) => link.replace(/[,;]+$/, ''))
    .filter(Boolean)
    .map((link) => (link.startsWith('www.') ? `https://${link}` : link));
  const unique = [...new Set(links)];
  const valid = unique.filter(isWebUrl).slice(0, MAX_SOURCES);
  return { valid, skipped: unique.length - valid.length };
}

/** Asks the Wayback Machine for a copy of the page. Returns undefined if that fails. */
async function archive(url, fetch) {
  try {
    const saved = await fetch(`https://web.archive.org/save/${url}`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(60_000),
    });
    const location = saved.headers.get('content-location') ?? saved.headers.get('location');
    if (location && /\/web\/\d{14}\//.test(location)) {
      return new URL(location, 'https://web.archive.org').href;
    }
  } catch {
    // Fall back to an existing snapshot.
  }
  try {
    const response = await fetch(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(30_000),
    });
    const snapshot = (await response.json()).archived_snapshots?.closest?.url;
    return snapshot?.replace(/^http:/, 'https:');
  } catch {
    return undefined;
  }
}

function nextId(year, dir, takenIds) {
  const names = [...fs.readdirSync(dir).map((file) => file.replace(/\.yaml$/, '')), ...takenIds];
  const numbers = names
    .filter((name) => new RegExp(`^${year}-\\d{4}$`).test(name))
    .map((name) => Number(name.slice(5)));
  return `${year}-${String(Math.max(0, ...numbers) + 1).padStart(4, '0')}`;
}

const list = (value = '') =>
  value
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean);

export async function publish({
  env,
  fetch = globalThis.fetch,
  dir = DATA_DIR,
  config = site,
  today = new Date().toISOString().slice(0, 10),
}) {
  const wanted = env.SUBMISSION?.trim() ?? '';
  if (!env.TALLY_API_KEY) throw new PublishError('The TALLY_API_KEY secret is not set.');
  if (!config.tallyFormId) throw new PublishError('Set tallyFormId in src/site.config.mjs first.');

  const tally = { fetch, formId: config.tallyFormId, apiKey: env.TALLY_API_KEY };
  const { data, matches } = /^(https?:\/\/|www\.)/i.test(wanted)
    ? await fetchByLink(tally, wanted, config.tallyFields.sources)
    : await fetchById(tally, wanted);

  // A workflow input, when filled in, replaces the submitted answer.
  const value = (input, field) => {
    const override = env[input]?.trim();
    return override && override !== 'from submission' ? [override] : answersTo(data, config.tallyFields[field]);
  };

  const date = value('DATE', 'date')[0]?.slice(0, 10);

  const countryAnswer = value('COUNTRY', 'country')[0];
  const country = countryAnswer && countryCode(countryAnswer);
  if (!country) throw new PublishError('The country was not recognised. Fill in the country input.');

  const typeAnswer = value('TYPE', 'type')[0];
  const type = TYPES.find(
    (key) => typeAnswer && [key, en.types[key]].map(normalise).includes(normalise(typeAnswer)),
  );
  if (!type) throw new PublishError('The type was not recognised. Fill in the type input.');

  const links = parseLinks(value('SOURCES', 'sources'));
  if (!links.valid.length) throw new PublishError('No usable source link. Fill in the sources input.');

  const incident = {
    id: nextId(today.slice(0, 4), dir, (env.TAKEN_IDS ?? '').split(/\s+/)),
    title: env.TITLE ?? '',
    date,
    country,
    type,
    status: env.STATUS,
    summary: env.SUMMARY ?? '',
    involved: list(env.INVOLVED),
    technology: list(env.TECHNOLOGY),
    sources: links.valid.map((url) => ({ url })),
    added: today,
    updated: today,
  };

  const result = incidentSchema.safeParse(incident);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new PublishError(`The incident is not valid:\n${problems.join('\n')}`);
  }

  for (const source of result.data.sources) {
    const archived = await archive(source.url, fetch);
    if (archived && isWebUrl(archived)) source.archived_url = archived;
  }

  const file = path.join(dir, `${incident.id}.yaml`);
  fs.writeFileSync(file, stringify(result.data, { lineWidth: 90 }), { flag: 'wx' });

  const unarchived = result.data.sources.filter((source) => !source.archived_url).length;
  const body = [
    `Adds incident \`${incident.id}\`. Nothing is published until you merge this.`,
    '',
    'Check before merging:',
    '- [ ] The sources support the title and summary',
    '- [ ] The status label matches the evidence',
    '- [ ] There is no private personal data (this pull request is public)',
    '- [ ] The date, country and type are right',
    '',
    'Sources:',
    '',
    // Indented as a code block so submitted links cannot add formatting or mentions.
    ...result.data.sources.map((source) => `    ${source.url}`),
    '',
    unarchived ? `**${unarchived} source(s) have no archived link.** Add \`archived_url\` in the file.` : '',
    links.skipped ? `**${links.skipped} submitted link(s) were left out** as invalid or over the limit.` : '',
    matches > 1 ? `**${matches} submissions contain that link.** The newest one was used.` : '',
  ].join('\n');

  return { id: incident.id, file, body };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const { id, body } = await publish({ env: process.env });
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `id=${id}\n`);
    if (process.env.RUNNER_TEMP) fs.writeFileSync(path.join(process.env.RUNNER_TEMP, 'pr-body.md'), body);
    console.log(`Created incident ${id}.`);
  } catch (error) {
    // Other error messages could quote submission data, so only the error name is shown.
    console.error(error instanceof PublishError ? error.message : `Unexpected ${error.name}.`);
    process.exit(1);
  }
}
