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

// Two-letter code of an English country name, or undefined
export const codeOf = name => codes.get(name.trim().toLowerCase());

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

// The countries ({ name, flag }) of a JSON array of English names; none when it is absent
// or is not such an array.
export function countriesFrom(json) {
  if (!json) return [];
  try {
    const names = JSON.parse(json);
    if (!Array.isArray(names) || !names.every(name => typeof name === 'string' && name.trim())) throw new Error('a JSON array of names is expected');
    // A name Node cannot translate is shown as written: most likely a typo
    names.filter(name => !codeOf(name)).forEach(name => console.warn(`[visitedCountries] unknown country: ${name}`));
    return frenchCountries(names);
  } catch (error) {
    console.warn(`[visitedCountries] ${error.message}`);
    return [];
  }
}
