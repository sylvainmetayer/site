// Everything dated on the site, by year, newest first (/chronologie/). An event:
// { kind, date: 'YYYY-MM-DD' or 'YYYY', title, url, detail, lang }. Concerts and
// trips are only counted: their own pages say what is public about them.
const day = date => new Date(date).toISOString().slice(0, 10);

export function timeline({ posts = [], notes = [], work = [], projects = [], formations = [], talks = [], concerts = [], trips = [] }, slugOf) {
  const page = kind => item => ({ kind, date: day(item.date), title: item.data.title, url: item.url, lang: item.data.lang });
  const events = [
    ...posts.map(page('post')),
    ...notes.map(page('note')),
    // One event per role: a promotion counts as much as an arrival. No roles on a job added in Pages CMS
    ...work.flatMap(({ data }) => (data.roles ?? [{ start: data.start }]).map(role => ({ kind: 'work', date: day(role.start), title: data.title, detail: role.title, lang: data.lang }))),
    ...projects.map(project => ({ kind: 'project', date: String(project.data.year), title: project.data.title, anchor: slugOf(project), lang: project.data.lang })),
    // Listed oldest first in formations.json: reversed for the ties within a year
    ...formations.toReversed().map(({ title, shortTitle, start, end }) => ({ kind: 'study', date: String(start ?? end), title: shortTitle ?? title })),
    ...talks.flatMap(talk => talk.sessions.map(session => ({ kind: 'talk', date: session.date, title: talk.title, anchor: slugOf(talk), detail: session.event }))),
  ];
  const years = new Map();
  const yearOf = year => years.get(year) ?? years.set(year, { year, events: [], concerts: 0, trips: 0 }).get(year);
  // An event known by its year only comes after the dated ones
  for (const event of events.sort((a, b) => b.date.localeCompare(a.date))) yearOf(event.date.slice(0, 4)).events.push(event);
  for (const { year } of concerts) yearOf(year).concerts++;
  for (const { year } of trips) yearOf(year).trips++;
  return [...years.values()].sort((a, b) => b.year.localeCompare(a.year));
}
