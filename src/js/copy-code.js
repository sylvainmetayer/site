// "Copy" button on the code blocks of an article. The labels come from the
// attributes of this script tag (layouts/post.njk), in the language of the page.
// Without the Clipboard API (http, old browser) the blocks stay as they are.
(function () {
  var script = document.currentScript;
  if (!script || !navigator.clipboard) return;

  var label = script.dataset.label;
  var copied = script.dataset.copied;

  // One live region for the page: a region whose own button text changes is
  // announced unevenly by screen readers
  var status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  document.body.appendChild(status);

  document.querySelectorAll('.prose pre').forEach(function (pre) {
    // The button sits outside <pre>, which scrolls horizontally
    var wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = label;
    wrapper.appendChild(button);

    var timer;
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(pre.innerText).then(function () {
        button.textContent = copied;
        // Emptied then filled again: the same text twice in a row is announced twice
        status.textContent = '';
        setTimeout(function () {
          status.textContent = copied;
        }, 50);
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.textContent = label;
        }, 2000);
      }).catch(function () {
        // Permission denied or page not focused: the text stays selectable by hand
      });
    });
  });
})();
