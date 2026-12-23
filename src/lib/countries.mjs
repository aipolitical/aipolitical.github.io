const ISO_CODES = (
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS ' +
  'BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE ' +
  'EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM ' +
  'HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC ' +
  'LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA ' +
  'NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
  'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO ' +
  'TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
).split(' ');

// XX is reserved for the fictional sample incidents.
const SPECIAL = {
  INT: 'International (several countries)',
  XX: 'Fictionland (sample)',
};

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

export const countryCodes = [...ISO_CODES, ...Object.keys(SPECIAL)];

export function countryName(code) {
  return SPECIAL[code] ?? regionNames.of(code);
}

const normalise = (name) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

const ALIASES = {
  usa: 'US',
  'united states of america': 'US',
  uk: 'GB',
  turkey: 'TR',
  'czech republic': 'CZ',
  burma: 'MM',
  myanmar: 'MM',
  'hong kong': 'HK',
  international: 'INT',
};

const byName = new Map([
  ...[...ISO_CODES, 'INT'].map((code) => [normalise(countryName(code)), code]),
  ...Object.entries(ALIASES),
]);

/** Accepts an English country name or an ISO code. Returns undefined if unknown. */
export function countryCode(value) {
  const code = value.trim().toUpperCase();
  if (ISO_CODES.includes(code) || code === 'INT') return code;
  return byName.get(normalise(value));
}

export function countryOptions() {
  const names = ISO_CODES.map(countryName).sort((a, b) => a.localeCompare(b, 'en'));
  return [SPECIAL.INT, ...names];
}
