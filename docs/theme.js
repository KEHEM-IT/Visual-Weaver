(() => {
  const key = 'visual-weaver-doc-theme';
  const valid = value => ['light', 'dark', 'auto'].includes(value);
  let preference = 'auto';
  try { const saved = localStorage.getItem(key); if (valid(saved)) preference = saved; } catch { /* Storage may be unavailable. */ }
  document.documentElement.dataset.docTheme = preference;
  window.addEventListener('DOMContentLoaded', () => {
    const select = document.querySelector('#doc-theme');
    if (select) {
      select.value = preference;
      select.addEventListener('change', () => {
        document.documentElement.dataset.docTheme = select.value;
        try { localStorage.setItem(key, select.value); } catch { /* Apply for this page only. */ }
      });
    }
    for (const pre of document.querySelectorAll('.docs-content pre')) {
      const text = pre.textContent;
      if (!navigator.clipboard?.writeText) continue;
      const wrapper = document.createElement('div');
      wrapper.className = 'snippet';
      pre.before(wrapper);
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'copy-snippet';
      copy.textContent = 'Copy';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; }
        catch { copy.textContent = 'Select code to copy'; }
        window.setTimeout(() => { copy.textContent = 'Copy'; }, 1600);
      });
      wrapper.append(copy, pre);
    }
  });
})();
