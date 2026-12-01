export default {
  getReadingTime(text) {
    const wordsPerMinute = 200;
    // Tags dropped first (every highlighted token of a code block is a <span>); lone punctuation, e.g. a comma after a link, is not a word
    const numberOfWords = text.replace(/<[^<>]+>/g, ' ').split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
    return Math.max(1, Math.ceil(numberOfWords / wordsPerMinute));
  },
  url() {
    // Canonical host: Cloudflare Pages serves www, the apex redirects to it
    if (process.env.ELEVENTY_ENV === "production") {
      return "https://www.sylvain.dev";
    }

    // Cloudflare Pages preview URL (<hash>.<project>.pages.dev)
    if (process.env.CF_PAGES_URL) {
      return process.env.CF_PAGES_URL;
    }

    return "http://localhost:8080";
  },
};
