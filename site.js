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

// ── Motion and interaction ──
const root = document.documentElement;
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const enter = (el, from, delay = 0, duration = 900) => {
  if (calm || !el.animate) return;
  el.animate([{ opacity: 0, ...from }, {}], { duration, delay, easing: EASE, fill: 'backwards' });
};

// Header that hides on the way down and returns on the way up, progress bar, floating booking button
const header = document.querySelector('.header');
const footer = document.querySelector('.footer');
const headerCta = document.querySelector('.nav .btn');

const progress = document.createElement('div');
progress.className = 'progress';
progress.setAttribute('aria-hidden', 'true');
document.body.append(progress);

let fab;
if (headerCta && footer && !document.querySelector('[data-enquiry-form]')) {
  fab = headerCta.cloneNode(true);
  fab.className = 'btn fab';
  footer.before(fab);
}

let lastY = window.scrollY;
let queued = false;
const onScroll = () => {
  queued = false;
  const y = window.scrollY;
  const max = root.scrollHeight - window.innerHeight;
  progress.style.scale = `${max > 0 ? Math.min(y / max, 1) : 0} 1`;
  if (header) {
    const busy = nav?.classList.contains('open') || header.contains(document.activeElement);
    header.classList.toggle('scrolled', y > 10);
    if (y < 200 || y < lastY - 4 || busy) header.classList.remove('away');
    else if (y > lastY + 4) header.classList.add('away');
  }
  if (fab) fab.classList.toggle('show', y > 600 && footer.getBoundingClientRect().top > window.innerHeight);
  lastY = y;
};
const queueScroll = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);
header?.addEventListener('focusin', () => header.classList.remove('away'));
onScroll();

// Footer wordmark, one letter at a time
const wordmark = document.querySelector('.wordmark');
if (wordmark && !calm) {
  wordmark.innerHTML = [...wordmark.textContent.trim()].map(c => `<span>${c}</span>`).join('');
}

// Reveal on scroll. Content is only hidden once this script is running, so it never stays invisible without it.
if (!calm && 'IntersectionObserver' in window) {
  const targets = document.querySelectorAll([
    '.head', '.head-row', '.wrap > .h2', '.trio-intro', '.trio-img', '.entry',
    '.collage > *', '.split-copy > :not(.facts)', '.arch-img', '.facts > .fact', '.steps > li',
    '.bento > img', '.reviews-inner', '.prices-side > *', '.prices-main[data-group]',
    '.prices-main:not([data-group]) .row', '.card', '.footer-top > *', '.wordmark', '.footer-nav', '.footer-base',
  ].join(','));
  const observer = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach(({ target }, i) => {
      observer.unobserve(target);
      target.classList.remove('pre');
      const delay = Math.min(i * 90, 540);
      if (target === wordmark) {
        [...target.children].forEach((letter, n) => enter(letter, { translate: '0 60%', rotate: '6deg' }, n * 90, 1100));
      } else if (target.matches('img, .badge')) {
        enter(target, { scale: '.9', translate: '0 40px' }, delay, 1100);
      } else {
        enter(target, { translate: '0 34px' }, delay);
      }
    });
  }, { rootMargin: '0px 0px -40px 0px' });
  targets.forEach(el => { el.classList.add('pre'); observer.observe(el); });
}

// Rows cascade in when a filter or tab changes
document.querySelectorAll('[data-tabs]').forEach(group => {
  group.addEventListener('click', e => {
    if (!e.target.closest('[data-tab]')) return;
    const box = document.querySelector(`[data-group="${group.dataset.tabs}"]`);
    [...box.querySelectorAll('.row')].filter(row => row.offsetParent)
      .forEach((row, i) => enter(row, { translate: '28px 0' }, Math.min(i * 70, 420), 600));
  });
});

// Hero layers drift with the pointer
const hero = document.querySelector('.hero');
if (hero && canHover && !calm) {
  const drift = (x, y) => {
    hero.style.setProperty('--px', x);
    hero.style.setProperty('--py', y);
  };
  hero.addEventListener('pointermove', e => {
    const box = hero.getBoundingClientRect();
    drift(((e.clientX - box.left) / box.width - .5).toFixed(3), ((e.clientY - box.top) / box.height - .5).toFixed(3));
  });
  hero.addEventListener('pointerleave', () => drift(0, 0));
}

// Home services: the arch photo follows the service you point at
const trioImg = document.querySelector('.trio-img');
if (trioImg) {
  const photos = {
    plaiting: ['braids-client', 'Client with long box braids in the salon chair'],
    treatments: ['afro-care', 'Woman caring for her natural afro hair'],
    products: ['products-blush', 'Hair care products on a blush background'],
  };
  const entries = document.querySelectorAll('.trio .entry');
  let shown = 'plaiting';
  entries.forEach(entry => {
    const key = entry.dataset.photo;
    if (!photos[key]) return;
    const [name, alt] = photos[key];
    const src = `assets/img/${name}.jpg`;
    new Image().src = src;
    const pick = () => {
      entries.forEach(other => other.classList.toggle('active', other === entry));
      if (shown === key) return;
      shown = key;
      trioImg.src = src;
      trioImg.alt = alt;
      enter(trioImg, { scale: '1.04' }, 0, 700);
    };
    entry.addEventListener('pointerenter', pick);
    entry.addEventListener('focusin', pick);
    if (key === shown) entry.classList.add('active');
  });
}

// Swipe through reviews
const reviews = document.querySelector('.reviews-inner');
if (reviews) {
  let startX = null;
  reviews.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  reviews.addEventListener('touchend', e => {
    if (startX === null) return;
    const moved = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(moved) > 50) document.querySelector(moved < 0 ? '[data-next]' : '[data-prev]').click();
  });
}

// Gallery viewer
const shots = [...document.querySelectorAll('.bento > img')];
if (shots.length && typeof HTMLDialogElement === 'function') {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', 'Photo viewer');
  viewer.innerHTML = `<figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>
    <a class="btn btn-sm" data-enquire="booking"></a>
    <div class="stepper">
      <button type="button" class="round" data-step="-1" aria-label="Previous photo">←</button>
      <button type="button" class="btn btn-sm" data-close>Close</button>
      <button type="button" class="round" data-step="1" aria-label="Next photo">→</button>
    </div>`;
  document.body.append(viewer);
  const big = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  const ask = viewer.querySelector('[data-enquire]');
  let at = 0;
  const showShot = (index, from) => {
    at = (index + shots.length) % shots.length;
    big.src = shots[at].src;
    big.alt = shots[at].alt;
    caption.textContent = `${shots[at].alt} (${at + 1} of ${shots.length})`;
    // Offer to enquire about what is in the photo
    const product = /products-/.test(shots[at].src);
    const note = product ? '' : `I like this photo on your website: ${shots[at].alt}`;
    ask.textContent = product ? 'Order products' : 'Ask for this look';
    ask.dataset.enquire = product ? 'order' : 'booking';
    ask.dataset.note = note;
    ask.href = `https://wa.me/26778416589?text=${encodeURIComponent(note || "Hi Botho! I'd like to order some products.")}`;
    enter(big, from, 0, 500);
  };
  const step = n => showShot(at + n, { translate: `${n * 40}px 0` });
  shots.forEach((shot, i) => {
    shot.tabIndex = 0;
    shot.setAttribute('role', 'button');
    shot.setAttribute('aria-haspopup', 'dialog');
    const open = () => { viewer.showModal(); showShot(i, { scale: '.92' }); };
    shot.addEventListener('click', open);
    shot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
  viewer.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (button?.dataset.step) step(Number(button.dataset.step));
    else if (button || e.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
}
