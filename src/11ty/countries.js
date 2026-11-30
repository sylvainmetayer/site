// French names of countries given by their English name (what Dawarich
// answers), sorted. Node has the translations (Intl.DisplayNames) but only by
// two-letter code, hence the lookup by English name; an unknown name is kept.
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const en = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });
const fr = new Intl.DisplayNames('fr', { type: 'region' });
const codes = new Map();
for (const a of letters) for (const b of letters) if (en.of(a + b)) codes.set(en.of(a + b).toLowerCase(), a + b);

export function frenchCountries(names) {
  const translated = names.map(name => (codes.has(name.toLowerCase()) ? fr.of(codes.get(name.toLowerCase())) : name));
  return [...new Set(translated)].sort((a, b) => a.localeCompare(b, 'fr'));
}
