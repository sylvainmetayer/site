import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoBounds, geoCentroid, geoConicConformal, geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
import { codeOf } from './countries.js';

// The countries of the world (Natural Earth, package world-atlas), read at
// build time: a static SVG map of /pays/, and the country of a point (the
// places of a TREK trip). Nothing of it is loaded by the browser but the SVG.
const load = file => {
  const atlas = JSON.parse(readFileSync(createRequire(import.meta.url).resolve(`world-atlas/${file}`), 'utf8'));
  return feature(atlas, atlas.objects.countries).features
    .map(shape => ({ shape, code: codeOf(shape.properties.name) ?? '' }));
};

// 1:110m to draw, light enough for a page; Antarctica left out, a band across
// the bottom of the map that says nothing
const drawn = load('countries-110m.json').filter(c => c.shape.properties.name !== 'Antarctica');
// 1:50m to find a point: Singapore, Malta and other small countries are in it
// (not Monaco nor the Vatican). Bounds first, geoContains is slow.
const detailed = load('countries-50m.json').map(c => ({ ...c, bounds: geoBounds(c.shape) }));

const WIDTH = 960;
const HEIGHT = 460;
const projection = geoNaturalEarth1().fitSize([WIDTH, HEIGHT], { type: 'FeatureCollection', features: drawn.map(c => c.shape) });
const path = geoPath(projection).digits(0);

// Whether [lng, lat] is within the bounds of a shape ([[west, south], [east, north]],
// west > east when the shape crosses the antimeridian)
const within = ([[west, south], [east, north]], [lng, lat]) =>
  lat >= south && lat <= north && (west <= east ? lng >= west && lng <= east : lng >= west || lng <= east);

// Two-letter code of the country at [longitude, latitude], or ''
export function countryAt(lng, lat) {
  return detailed.find(c => within(c.bounds, [lng, lat]) && geoContains(c.shape, [lng, lat]))?.code ?? '';
}

// The SVG map, the countries whose code is in `visited` filled; a visited
// country too small for the 1:110m map is a dot. Decorative: the list of the
// page says the same to a screen reader.
export function worldMap(visited) {
  // '' (a name without code) is not a country: it would fill every shape without one
  const codes = new Set(visited.filter(Boolean));
  const shapes = drawn.map(c => `<path${codes.has(c.code) ? ' class="visited"' : ''} d="${path(c.shape)}"/>`);
  const onMap = new Set(drawn.map(c => c.code));
  const dots = detailed.filter(c => codes.has(c.code) && !onMap.has(c.code)).map(c => {
    const [x, y] = projection(geoCentroid(c.shape)).map(Math.round);
    return `<circle class="visited" cx="${x}" cy="${y}" r="4"/>`;
  });
  return `<svg class="world-map" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true" focusable="false">${shapes.join('')}${dots.join('')}</svg>`;
}

// Cities where I gave talks (`address` of src/_data/talks.json): longitude, latitude,
// and the side of the label when the right one is taken
export const CITIES = {
  'Bordeaux, France': [-0.58, 44.84],
  'Grenoble, France': [5.72, 45.19],
  'London, United Kingdom': [-0.13, 51.51],
  'Montpellier, France': [3.88, 43.61],
  'Nantes, France': [-1.55, 47.22],
  'Paris, France': [2.35, 48.86],
  'Rennes, France': [-1.68, 48.11],
  'Toulouse, France': [1.44, 43.6, 'left'],
  'Tours, France': [0.69, 47.39],
};

// 'London, United Kingdom' -> 'Londres' in French
export const cityName = (address, lang) => {
  const [city] = address.split(',');
  return lang === 'fr' && city === 'London' ? 'Londres' : city;
};

// Cities of the sessions of the talks, the most visited first: [{ address, count }]
export function sessionCities(talks) {
  const counts = new Map();
  for (const { address } of talks.flatMap(talk => talk.sessions)) {
    if (address) counts.set(address, (counts.get(address) ?? 0) + 1);
  }
  return [...counts].map(([address, count]) => ({ address, count })).sort((a, b) => b.count - a.count);
}

// SVG map of these cities, framed on
// them, a bigger dot for more sessions. Decorative: the caption names the cities.
// shortcut: the map shows Western Europe, label places may need a hand elsewhere.
export function cityMap(cities, lang) {
  const size = 640;
  const known = cities.filter(city => CITIES[city.address]);
  const frame = geoConicConformal().parallels([42, 52]).rotate([-2, 0])
    .fitExtent([[70, 50], [size - 110, size - 50]], { type: 'MultiPoint', coordinates: known.map(city => CITIES[city.address].slice(0, 2)) })
    .clipExtent([[0, 0], [size, size]]);
  const outline = geoPath(frame).digits(0);
  const shapes = detailed.map(country => outline(country.shape)).filter(Boolean).map(d => `<path d="${d}"/>`);
  const dots = known.map(({ address, count }) => {
    const [longitude, latitude, side] = CITIES[address];
    const [x, y] = frame([longitude, latitude]).map(Math.round);
    const gap = 10 + 2 * count;
    const place = side === 'left' ? `x="${x - gap}" text-anchor="end"` : `x="${x + gap}"`;
    return `<circle cx="${x}" cy="${y}" r="${5 + 2 * count}"/><text ${place} y="${y + 6}">${cityName(address, lang)}</text>`;
  });
  return `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true" focusable="false">${shapes.join('')}${dots.join('')}</svg>`;
}
