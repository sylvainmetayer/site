// Language hints, for visitors whose browser prefers the other language:
// - the banner offering the translation of the page (partials/lang-suggest.njk).
//   Closing it stores the choice and it does not come back; following it does not,
//   so the next visit to another page still gets the offer;
// - on a French article without translation, the notice saying so in English
//   (layouts/post.njk), also shown when coming from the English pages.
(function () {
  var STORAGE_KEY = 'lang-suggest-dismissed';
  var current = document.documentElement.lang;

  // First of the browser languages that the site has
  function preferredLanguage(offered) {
    return (navigator.languages || [navigator.language || ''])
      .map(function (language) { return String(language).slice(0, 2).toLowerCase(); })
      .find(function (language) { return language === offered || language === current; });
  }

  // Empty referrer (direct visit, Referrer-Policy): not from the English pages
  function comesFromEnglishPages() {
    return document.referrer.startsWith(location.origin + '/en/');
  }

  var untranslated = document.querySelector('[data-untranslated]');
  if (untranslated) {
    var reader = untranslated.dataset.untranslated;
    if (preferredLanguage(reader) === reader || comesFromEnglishPages()) untranslated.hidden = false;
  }

  var banner = document.querySelector('[data-lang-suggest]');
  if (!banner) return;

  try {
    if (localStorage.getItem(STORAGE_KEY)) return;
  } catch (e) {
    // Storage blocked: the banner may come back, which is acceptable
  }

  var offered = banner.dataset.langSuggest;
  if (preferredLanguage(offered) !== offered) return;

  banner.querySelector('[data-lang-suggest-close]').addEventListener('click', function () {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (e) {
      // Ignored, see above
    }
    banner.hidden = true;
    if (observer) observer.disconnect();
    document.documentElement.style.scrollPaddingBottom = '';
    document.body.style.paddingBottom = '';
    // The focused button is gone: back to the content, without scrolling to it
    var main = document.getElementById('main-content');
    if (main) main.focus({ preventScroll: true });
  });

  // The banner is fixed at the bottom: a link reached with the keyboard must
  // not end up under it, the last ones of the page included. Its height changes
  // with the width (wrapping) and the fonts, hence the observer.
  function reserveSpace() {
    document.documentElement.style.scrollPaddingBottom = banner.offsetHeight + 'px';
    document.body.style.paddingBottom = banner.offsetHeight + 'px';
  }
  var observer = window.ResizeObserver ? new ResizeObserver(reserveSpace) : null;
  banner.hidden = false;
  reserveSpace();
  if (observer) observer.observe(banner);
})();
