// Writes the country list to paste into the Tally dropdown.
import fs from 'node:fs';
import { countryOptions } from '../src/lib/countries.mjs';

fs.writeFileSync('docs/tally-countries.txt', `${countryOptions().join('\n')}\n`);
