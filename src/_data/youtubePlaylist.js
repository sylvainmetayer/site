import { readFileSync } from 'node:fs';
import Fetch from '@11ty/eleventy-fetch';
import { playlistVideos } from '../11ty/playlist.js';

// Videos of the talks playlist (talks.json) that no session links to yet,
// shown at the end of /talks/ until they are filed under their talk. The feed
// is public, so no secret; if YouTube does not answer, there are none.
// shortcut: the feed only has the 15 latest videos, use the YouTube Data API
// (and a key) if more than 15 can be waiting at once.
const { playlist, talks } = JSON.parse(readFileSync(new URL('talks.json', import.meta.url), 'utf8'));

export default async function youtubePlaylist() {
  try {
    const id = new URL(playlist).searchParams.get('list');
    const xml = await Fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(id)}`, { duration: '1d', type: 'text' });
    return playlistVideos(xml, talks);
  } catch (error) {
    console.warn(`[youtubePlaylist] ${error.message}`);
    return [];
  }
}
