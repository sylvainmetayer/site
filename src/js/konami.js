// Konami code (↑ ↑ ↓ ↓ ← → ← → B A): switches a phosphor-green "CRT" look on,
// the same code switches it off. The look is :root[data-crt] in site.css; it lasts
// for the browsing session and theme.js restores it before first paint.
(function () {
  var CODE = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
  var LENGTH = CODE.split(' ').length;
  var script = document.currentScript;
  var root = document.documentElement;
  if (!script) return;

  console.info(script.dataset.hint);

  var status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  document.body.appendChild(status);

  var typed = [];
  document.addEventListener('keydown', function (event) {
    var target = event.target;
    // Typing in a field (search palette included) or a shortcut is not the code
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Autofill sends keydown events without a key; a held key or a bare Shift is not a step
    if (!event.key || event.repeat || event.key === 'Shift') return;
    if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;

    typed.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    typed = typed.slice(-LENGTH);
    if (typed.join(' ') !== CODE) return;
    typed = [];

    var on = !('crt' in root.dataset);
    if (on) root.dataset.crt = '';
    else delete root.dataset.crt;
    try {
      if (on) sessionStorage.setItem('crt', '1');
      else sessionStorage.removeItem('crt');
    } catch (e) {}
    status.textContent = on ? script.dataset.on : script.dataset.off;
  });
})();
