// Trips of TREK (GET /api/v1/trips) shown on /voyages/: only those over before
// the current month, like /today/, and only their dates. Title, description
// and the rest stay private. [{ id, start: 'YYYY-MM-DD', year, days }], newest
// first: the id only to read the trip's places, then dropped (src/_data/trek.js).
export function pastTrips(trips, now) {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
  return trips
    .filter(trip => /^\d{4}-\d{2}-\d{2}$/.test(trip.start_date ?? '') && /^\d{4}-\d{2}-\d{2}$/.test(trip.end_date ?? ''))
    .filter(trip => trip.end_date < monthStart)
    .map(trip => ({
      id: trip.id,
      start: trip.start_date,
      year: trip.start_date.slice(0, 4),
      days: (Date.parse(trip.end_date) - Date.parse(trip.start_date)) / 86400000 + 1,
    }))
    .sort((a, b) => b.start.localeCompare(a.start));
}

// Two-letter codes of the countries of a trip (GET /api/v1/trips/{id}?include=places):
// those of its planned places, by their coordinates. Places collected but never
// planned (unplanned_places) were not necessarily visited.
export function tripCountries(trip, countryAt) {
  const places = (trip.days ?? []).flatMap(day => day.places ?? []);
  const codes = places.filter(place => Number.isFinite(place.lat) && Number.isFinite(place.lng)).map(place => countryAt(place.lng, place.lat));
  return [...new Set(codes.filter(Boolean))];
}
