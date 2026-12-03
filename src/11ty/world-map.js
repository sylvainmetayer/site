import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoBounds, geoCentroid, geoContains, geoNaturalEarth1, geoPath } from 'd3-geo';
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
