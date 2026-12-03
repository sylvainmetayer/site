import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
import { codeOf } from './countries.js';

// The countries of the world (Natural Earth 1:110m, package world-atlas), read
// at build time: a static SVG map of /pays/, and the country of a point (the
// places of a TREK trip). Nothing of it is loaded by the browser but the SVG.
const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('world-atlas/countries-110m.json'), 'utf8'));

// Natural Earth names that are not the English name Node knows
const ALIASES = {
  'Bosnia and Herz.': 'BA', 'Central African Rep.': 'CF', Congo: 'CG', "Côte d'Ivoire": 'CI',
  'Dem. Rep. Congo': 'CD', 'Dominican Rep.': 'DO', 'Eq. Guinea': 'GQ', 'Falkland Is.': 'FK',
  'Fr. S. Antarctic Lands': 'TF', Macedonia: 'MK', Myanmar: 'MM', Palestine: 'PS',
  'S. Sudan': 'SS', 'Solomon Is.': 'SB', 'Trinidad and Tobago': 'TT', Turkey: 'TR',
  'United States of America': 'US', 'W. Sahara': 'EH',
};

// Antarctica left out: a band across the bottom of the map that says nothing
const countries = feature(atlas, atlas.objects.countries).features
  .filter(shape => shape.properties.name !== 'Antarctica')
  .map(shape => ({ shape, code: ALIASES[shape.properties.name] ?? codeOf(shape.properties.name) ?? '' }));

const WIDTH = 960;
const HEIGHT = 460;
const projection = geoNaturalEarth1().fitSize([WIDTH, HEIGHT], { type: 'FeatureCollection', features: countries.map(c => c.shape) });
const path = geoPath(projection).digits(0);

// Two-letter code of the country at [longitude, latitude], or ''
export function countryAt(lng, lat) {
  return countries.find(c => geoContains(c.shape, [lng, lat]))?.code ?? '';
}

// The SVG map, the countries whose code is in `visited` filled. Decorative:
// the list of the page says the same to a screen reader.
export function worldMap(visited) {
  // '' (a name without code) is not a country: it would fill every shape without one
  const codes = new Set(visited.filter(Boolean));
  const shapes = countries.map(c => `<path${codes.has(c.code) ? ' class="visited"' : ''} d="${path(c.shape)}"/>`).join('');
  return `<svg class="world-map" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true" focusable="false">${shapes}</svg>`;
}
