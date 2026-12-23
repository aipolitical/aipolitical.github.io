import { z } from 'zod';
import { countryCodes } from './countries.mjs';

export const TYPES = [
  'deepfake',
  'disinformation-campaign',
  'bot-network',
  'surveillance',
  'chatbot-misinformation',
  'government-ai-use',
  'other',
];

export const STATUSES = ['confirmed', 'alleged', 'disputed'];

export function isWebUrl(value) {
  if (typeof value !== 'string' || value.length > 2000 || /\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === 'https:' || url.protocol === 'http:') &&
      url.hostname.includes('.') &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

const webUrl = z.string().refine(isWebUrl, 'must be a full http(s) URL');

const isoDate = z.iso.date('must be a date written as YYYY-MM-DD');

// Rejects control characters and invisible text-direction overrides.
const text = (min, max) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine(
      (value) => !/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/.test(value),
      'contains control characters',
    );

export const incidentSchema = z
  .strictObject({
    id: z.string().regex(/^(\d{4}-\d{4}|sample-\d+)$/, 'must look like 2026-0001'),
    sample: z.boolean().optional(),
    title: text(5, 160),
    date: isoDate,
    country: z.enum(countryCodes),
    type: z.enum(TYPES),
    status: z.enum(STATUSES),
    summary: text(30, 3000),
    involved: z.array(text(1, 160)).default([]),
    technology: z.array(text(1, 160)).default([]),
    sources: z.array(z.strictObject({ url: webUrl, archived_url: webUrl.optional() })).min(1),
    added: isoDate,
    updated: isoDate,
  })
  .refine((incident) => incident.country !== 'XX' || incident.sample, {
    path: ['country'],
    message: 'XX is only for sample incidents',
  });
