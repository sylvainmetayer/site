// Videos of a YouTube playlist feed (Atom) that no talk session links to yet,
// newest first. The id is all that is compared: session URLs carry extra
// parameters.
const videoId = url => /[?&]v=([\w-]{11})/.exec(url)?.[1];
const unescape = text => text.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name]);

export function playlistVideos(xml, talks) {
  const known = new Set(talks.flatMap(talk => talk.sessions).map(session => videoId(session.video || '')));
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)]
    .map(([, entry]) => ({
      id: /<yt:videoId>([\w-]{11})</.exec(entry)?.[1],
      title: unescape(/<title>([^<]*)</.exec(entry)?.[1] || ''),
      date: /<published>(\d{4}-\d{2}-\d{2})/.exec(entry)?.[1],
    }))
    .filter(video => video.id && video.title && video.date && !known.has(video.id))
    .map(({ id, title, date }) => ({ title, date, url: `https://www.youtube.com/watch?v=${id}` }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
