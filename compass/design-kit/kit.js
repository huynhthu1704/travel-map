// Bee There design kit (REQ-072): open a screen with ?lang=en to see its English text.
// Every visible text is Vietnamese with the English in data-en (aria-label → data-en-aria-label,
// placeholder → data-en-placeholder); see compass/design-kit/INSTRUCTIONS.md.
(function () {
  if (new URLSearchParams(location.search).get('lang') !== 'en') return;
  document.documentElement.lang = 'en';
  document.querySelectorAll('[data-en]').forEach((el) => { el.textContent = el.getAttribute('data-en'); });
  document.querySelectorAll('[data-en-aria-label]').forEach((el) => { el.setAttribute('aria-label', el.getAttribute('data-en-aria-label')); });
  document.querySelectorAll('[data-en-placeholder]').forEach((el) => { el.setAttribute('placeholder', el.getAttribute('data-en-placeholder')); });
  document.querySelectorAll('[data-en-title]').forEach((el) => { el.title = el.getAttribute('data-en-title'); });
  document.querySelectorAll('[data-en-alt]').forEach((el) => { el.alt = el.getAttribute('data-en-alt'); });
  document.querySelectorAll('[data-en-aria-valuetext]').forEach((el) => { el.setAttribute('aria-valuetext', el.getAttribute('data-en-aria-valuetext')); });
  document.querySelectorAll('[data-en-value]').forEach((el) => { el.value = el.getAttribute('data-en-value'); });
})();
