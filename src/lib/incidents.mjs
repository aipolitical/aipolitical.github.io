import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { incidentSchema } from './schema.mjs';

export const DATA_DIR = path.resolve('data/incidents');

/** Reads every incident file. Returns valid incidents (newest first) and a list of problems. */
export function readIncidents(dir = DATA_DIR) {
  const incidents = [];
  const errors = [];
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];

  for (const file of files) {
    if (file.startsWith('.')) continue;
    if (!file.endsWith('.yaml')) {
      errors.push(`${file}: incident files must end in .yaml`);
      continue;
    }

    let data;
    try {
      data = parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    } catch (error) {
      errors.push(`${file}: invalid YAML (line ${error.linePos?.[0].line ?? '?'})`);
      continue;
    }

    const result = incidentSchema.safeParse(data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`${file}: ${issue.path.join('.') || 'file'}: ${issue.message}`);
      }
    } else if (`${result.data.id}.yaml` !== file) {
      errors.push(`${file}: id must match the file name`);
    } else {
      incidents.push(result.data);
    }
  }

  incidents.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return { incidents, errors };
}

/** Like readIncidents, but stops the build if any file is invalid. */
export function loadIncidents(dir) {
  const { incidents, errors } = readIncidents(dir);
  if (errors.length) throw new Error(`Invalid incident data:\n${errors.join('\n')}`);
  return incidents;
}
