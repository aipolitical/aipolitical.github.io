import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://aipolitical.github.io',
  trailingSlash: 'always',
  // Keeps the space between text and a link written on the next line.
  compressHTML: true,
  devToolbar: { enabled: false },
});
