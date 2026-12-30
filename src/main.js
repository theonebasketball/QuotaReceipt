// Static labels and dynamic readings share the same active language.
function setLanguage(next) {
  if (next === language) return;
  language = next;
  if ($('modal').open) closeModal();
  $('toast').hidden = true;
  translatePage();
  paint();
}
for (const button of document.querySelectorAll('[data-lang]')) {
  button.onclick = () => {
    const next = button.dataset.lang;
    setLanguage(next);
    // replaceState avoids a reload or an extra history entry on each switch.
    // Local file origins may disallow it. The in-memory switch still works.
    try {
      history.replaceState(null, '', '#' + next);
    } catch {
      location.hash = next;
    }
  };
}
window.addEventListener('hashchange', () =>
  setLanguage(resolveLanguage(location.hash, navigator.language)),
);
translatePage();
// Tutorial links may select a built-in view only. Files are always chosen by the user.
const entryView = new URLSearchParams(location.search).get('view');
if (entryView === 'example' || entryView === 'report') loadData(publicCase(), 'case');
else loadData(sample(), 'sample');
if (entryView === 'manual') pairDialog();
else if (entryView === 'import') importDialog();
else if (entryView === 'report') showReport();
