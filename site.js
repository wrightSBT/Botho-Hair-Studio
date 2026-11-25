// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.nav');
if (menuBtn && nav) {
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });
}

// Pill filters: show the [data-panel] items matching the pressed pill
document.querySelectorAll('[data-tabs]').forEach(group => {
  const panels = document.querySelectorAll(`[data-group="${group.dataset.tabs}"] [data-panel]`);
  group.addEventListener('click', e => {
    const pill = e.target.closest('[data-tab]');
    if (!pill) return;
    group.querySelectorAll('[data-tab]').forEach(p => p.setAttribute('aria-pressed', p === pill));
    panels.forEach(panel => {
      panel.hidden = pill.dataset.tab !== 'all' && !panel.dataset.panel.split(' ').includes(pill.dataset.tab);
    });
  });
});

// Review carousel
const quotes = document.querySelectorAll('.quotes blockquote');
if (quotes.length) {
  let current = 0;
  const count = document.querySelector('.count');
  const show = step => {
    current = (current + step + quotes.length) % quotes.length;
    quotes.forEach((q, i) => { q.hidden = i !== current; });
    count.textContent = `${current + 1} / ${quotes.length}`;
  };
  document.querySelector('[data-prev]').addEventListener('click', () => show(-1));
  document.querySelector('[data-next]').addEventListener('click', () => show(1));
}
