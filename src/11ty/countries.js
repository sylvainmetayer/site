// French names of countries given by their English name, sorted. Node has the translations (Intl.DisplayNames) but only by
// two-letter code, hence the lookup by English name; an unknown name is kept.
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const en = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
const fr = new Intl.DisplayNames('fr', { type: 'region' });
const codes = new Map();
for (const a of letters) for (const b of letters) if (en.of(a + b)) codes.set(en.of(a + b).toLowerCase(), a + b);

export function frenchCountries(names) {
  const translated = names.map(name => name.trim()).map(name => (codes.has(name.toLowerCase()) ? fr.of(codes.get(name.toLowerCase())) : name));
  return [...new Set(translated)].sort((a, b) => a.localeCompare(b, 'fr'));
}

// The French names for a JSON array of English names; none when it is absent
// or is not such an array.
export function countriesFrom(json) {
  if (!json) return [];
  try {
    const names = JSON.parse(json);
    if (!Array.isArray(names) || !names.every(name => typeof name === 'string' && name.trim())) throw new Error('a JSON array of names is expected');
    // A name Node cannot translate is shown as written: most likely a typo
    names.filter(name => !codes.has(name.trim().toLowerCase())).forEach(name => console.warn(`[visitedCountries] unknown country: ${name}`));
    return frenchCountries(names);
  } catch (error) {
    console.warn(`[visitedCountries] ${error.message}`);
    return [];
  }
}
