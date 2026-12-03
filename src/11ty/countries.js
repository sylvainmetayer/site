// French names and flags of countries given by their English name, sorted. Node has the translations (Intl.DisplayNames) but only by
// two-letter code, hence the lookup by English name; an unknown name is kept.
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const en = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
const fr = new Intl.DisplayNames('fr', { type: 'region' });
const codes = new Map();
// Old codes share a name with today's (UK and GB, DD and DE, FX and FR…): the
// canonical form of the code is today's
const current = code => Intl.getCanonicalLocales(`und-${code}`)[0].slice(4);
for (const a of letters) for (const b of letters) if (en.of(a + b)) codes.set(en.of(a + b).toLowerCase(), current(a + b));

// Emoji flag of a two-letter code: its two regional indicator symbols
const flagOf = code => String.fromCodePoint(...[...code].map(letter => 0x1F1A5 + letter.charCodeAt(0)));

// Short names of Natural Earth (the world map, the countries Dawarich gives)
// that are not the English name Node knows
const ALIASES = {
  'antigua and barb.': 'AG', 'ashmore and cartier is.': 'AU', 'bosnia and herz.': 'BA', 'br. indian ocean ter.': 'IO',
  'british virgin is.': 'VG', 'cabo verde': 'CV', 'cayman is.': 'KY', 'central african rep.': 'CF', congo: 'CG',
  'cook is.': 'CK', "côte d'ivoire": 'CI', 'dem. rep. congo': 'CD', 'dominican rep.': 'DO', 'eq. guinea': 'GQ',
  'faeroe is.': 'FO', 'falkland is.': 'FK', 'fr. polynesia': 'PF', 'fr. s. antarctic lands': 'TF',
  'heard i. and mcdonald is.': 'HM', 'hong kong': 'HK', 'indian ocean ter.': 'AU', macao: 'MO', macedonia: 'MK',
  'marshall is.': 'MH', myanmar: 'MM', 'n. mariana is.': 'MP', palestine: 'PS', 'pitcairn is.': 'PN',
  's. geo. and the is.': 'GS', 's. sudan': 'SS', 'saint helena': 'SH', 'saint lucia': 'LC',
  'são tomé and principe': 'ST', 'solomon is.': 'SB', 'st-barthélemy': 'BL', 'st-martin': 'MF',
  'st. kitts and nevis': 'KN', 'st. pierre and miquelon': 'PM', 'st. vin. and gren.': 'VC',
  'trinidad and tobago': 'TT', 'turks and caicos is.': 'TC', turkey: 'TR', 'u.s. virgin is.': 'VI',
  'united states of america': 'US', vatican: 'VA', 'w. sahara': 'EH', 'wallis and futuna is.': 'WF', åland: 'AX',
};

// Two-letter code of an English country name, or undefined
export const codeOf = name => codes.get(name.trim().toLowerCase()) ?? ALIASES[name.trim().toLowerCase()];

// { code, name, flag } of a two-letter code, the name in French
export const country = code => ({ code, name: fr.of(code), flag: flagOf(code) });

// [{ code, name, flag }] of English names, sorted by French name. An unknown
// name is kept as written, without code nor flag.
export function frenchCountries(names) {
  const byName = new Map();
  for (const name of names.map(name => name.trim())) {
    const code = codeOf(name);
    const found = code ? country(code) : { code: '', name, flag: '' };
    byName.set(found.name, found);
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
