// Figures of /today/ (src/today.njk). Only months already over: no figure on
// the page tells where I am, or what I do, right now.
const MONTH_NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december'];

// The n months before the current one, oldest first: ['2025-12', …, '2026-11']
export function lastMonths(now, n = 12) {
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n + i, 1)).toISOString().slice(0, 7));
}

// [{ label, value }] for these months, from dates that start with YYYY-MM
export function countByMonth(dates, months) {
  return months.map(month => ({ label: month, value: dates.filter(date => date.startsWith(month)).length }));
}

// [{ label, value }] per year of these dates (YYYY…), newest first
export function countByYear(dates) {
  const years = [...new Set(dates.map(date => date.slice(0, 4)))].sort((a, b) => b.localeCompare(a));
  return years.map(year => ({ label: year, value: dates.filter(date => date.startsWith(year)).length }));
}

// Dawarich GET /api/v1/stats: km of each month over, and the cities and
// countries of each year over. The current month and year are left out.
export function dawarichStats(stats, now) {
  const byYear = new Map(stats.yearlyStats.map(year => [year.year, year]));
  const months = lastMonths(now).map(month => {
    const [year, m] = month.split('-').map(Number);
    return { label: month, value: byYear.get(year)?.monthlyDistanceKm?.[MONTH_NAMES[m - 1]] ?? 0 };
  });
  const years = stats.yearlyStats
    .filter(year => year.year < now.getUTCFullYear())
    .map(year => ({ year: year.year, km: year.totalDistanceKm, cities: year.totalCitiesVisited, countries: year.totalCountriesVisited }))
    .sort((a, b) => b.year - a.year);
  const numbers = [...months.map(row => row.value), ...years.flatMap(row => [row.year, row.km, row.cities, row.countries])];
  if (!numbers.every(Number.isFinite)) throw new Error('unexpected answer');
  return { months, years };
}

// Rows of a bar chart: each with its share of the highest value, in percent
export function bars(rows) {
  const peak = Math.max(0, ...rows.map(row => row.value));
  return rows.map(row => ({ ...row, share: peak ? Math.round(row.value / peak * 100) : 0 }));
}
