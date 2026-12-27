// Cards of /projets/. A project with `points` in its front matter also gets its
// own page, /projets/<slug>/ ; the others have too little to say for one, their
// article does it. `slug.en.md` is the English translation of `slug.md` (src/11ty/i18n.js).
import { baseSlug, entryData } from '../11ty/i18n.js';

export default {
  layout: 'layouts/project.njk',
  eleventyComputed: {
    permalink: data => Boolean(data.points?.length) && `${entryData(data, 'projets').lang === 'en' ? '/en/projects' : '/projets'}/${baseSlug(data.page.fileSlug)}/`,
    lang: data => entryData(data, 'projets').lang,
    translationKey: data => entryData(data, 'projets').translationKey,
    updated: data => data.updated && new Date(data.updated),
  },
};
