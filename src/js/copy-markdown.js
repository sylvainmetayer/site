// "Copy as Markdown" under an article: copies the Markdown version published
// next to the page (index.md, src/article-markdown.njk). The labels come from the
// attributes of this script tag (layouts/post.njk). Without the Clipboard API
// the plain link to index.md, already in the page, is all there is.
(function () {
  var script = document.currentScript;
  var source = document.querySelector('.post-source');
  if (!script || !source || !navigator.clipboard || !window.fetch) return;

  var label = script.dataset.label;

  var status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  document.body.appendChild(status);

  var button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  source.append(' · ', button);

  function markdown() {
    return fetch(script.dataset.src).then(function (response) {
      if (!response.ok) throw new Error(response.status);
      return response.blob();
    });
  }

  function copy() {
    // Safari only writes during the click itself: it is given the promise of the text.
    // Elsewhere the text is fetched first.
    if (window.ClipboardItem && navigator.clipboard.write) {
      var text = markdown().then(function (blob) {
        return new Blob([blob], { type: 'text/plain' });
      });
      return navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
    }
    return markdown()
      .then(function (blob) {
        return blob.text();
      })
      .then(function (text) {
        return navigator.clipboard.writeText(text);
      });
  }

  var timer;
  function say(message) {
    button.textContent = message;
    // Emptied then filled again: the same text twice in a row is announced twice
    status.textContent = '';
    setTimeout(function () {
      status.textContent = message;
    }, 50);
    clearTimeout(timer);
    timer = setTimeout(function () {
      button.textContent = label;
    }, 2000);
  }

  button.addEventListener('click', function () {
    // Inside a promise: a ClipboardItem that refuses a promise (older browsers) throws
    // at once, and must end in the same message as a refused write
    new Promise(function (resolve) {
      resolve(copy());
    }).then(
      function () {
        say(script.dataset.copied);
      },
      function () {
        say(script.dataset.failed);
      }
    );
  });
})();
