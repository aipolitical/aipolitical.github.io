import en from './en.js';

// To add Polish: create pl.js with the same keys and choose the dictionary per locale here.
export const locale = 'en';
export const t = en;

export function formatDate(isoDate) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}
