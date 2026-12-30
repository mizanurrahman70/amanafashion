// Amana Fashion site interactions. Every page is fully readable without this file.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Homepage header: transparent over the hero, solid once the page scrolls */
const header = $('.site-header');
if ($('.hero')) {
  const onScroll = () => header.classList.toggle('is-solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* Mobile menu */
const menuButton = $('.menu-button');
const nav = $('#site-nav');
function setMenu(open) {
  menuButton.setAttribute('aria-expanded', open);
  $('.menu-label').textContent = open ? 'Close' : 'Menu';
  document.documentElement.classList.toggle('menu-open', open);
  $$('main, .site-footer').forEach(el => { el.inert = open; });
}
menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', e => {
  if (e.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { setMenu(false); menuButton.focus(); }
});
matchMedia('(min-width: 1001px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

/* Reveal on scroll, and count the statistics up once */
function countUp(el) {
  const end = +el.dataset.count, start = performance.now(), format = n => n.toLocaleString('en-US');
  el.style.minWidth = el.offsetWidth + 'px';
  (function tick(now) {
    const t = Math.min(Math.max((now - start) / 1400, 0), 1);
    el.textContent = format(Math.round(end * (1 - (1 - t) ** 4)));
    if (t < 1) requestAnimationFrame(tick); else el.style.minWidth = '';
  })(start);
}
if (!calm) {
  const photoOf = new Map();
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      (photoOf.get(e.target) ?? e.target).classList.add('is-in');
      $$('[data-count]', e.target).forEach(countUp);
    }
  }, { threshold: 0.12 });
  // Browsers skip lazy images that are fully clipped by the reveal, so fetch them as they come near
  const near = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      near.unobserve(e.target);
      $$('img[loading=lazy]', e.target).forEach(img => { img.loading = 'eager'; });
    }
  }, { rootMargin: '1000px 0px' });
  const reveal = (el, name) => {
    el.classList.add(name);
    // siblings follow one another
    const item = el.closest('li, .stat, .points > div');
    if (item) el.style.setProperty('--wait', ([...item.parentElement.children].indexOf(item) % 3) * 90 + 'ms');
    // A clipped photo has no visible area to observe, so its parent stands in for it
    if (name === 'reveal-photo') photoOf.set(el.parentElement, el);
    seen.observe(name === 'reveal-photo' ? el.parentElement : el);
    near.observe(el.parentElement);
  };
  $$('.stat, .stats-lead, .head > *, .page-head h1, .page-head .lead, .about-text, .story-text, .side, .collection-intro, .collection-note, .quote-text, .contact-main, .faq details, .concerns li, .commitments li, .certs, .clients, .unit-text, .closing-text')
    .forEach(el => reveal(el, 'reveal'));
  $$('.stage .photo, .about-photo .photo, .story-photo, .unit-row > .photo, .trio .photo, .product-photo, .portrait, .quote .photo, .mosaic a')
    .forEach(el => reveal(el, 'reveal-photo'));
}

/* Services page: mark the unit being read in the section links */
const unitLinks = $$('.unit-nav a');
if (unitLinks.length) {
  const reading = new IntersectionObserver(entries => {
    for (const e of entries) {
      const link = unitLinks.find(a => a.hash === '#' + e.target.id);
      if (e.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54%' });
  $$('.unit-row').forEach(el => reading.observe(el));
}

/* Gallery lightbox: links still open the photo if <dialog> is unavailable */
const box = $('.lightbox');
if (box?.showModal) {
  const photos = $$('.mosaic a');
  let current = 0;
  const show = i => {
    current = (i + photos.length) % photos.length;
    const a = photos[current], img = $('img', box);
    img.src = a.href;
    img.alt = $('img', a).alt;
    $('p', box).textContent = $('span', a).textContent;
  };
  photos.forEach((a, i) => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    show(i);
    box.showModal();
  }));
  box.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (step) show(current + +step.dataset.step);
    else if (e.target === box || e.target.closest('button')) box.close();
  });
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(current + 1);
    if (e.key === 'ArrowLeft') show(current - 1);
  });
}

/* Inquiry form: POST to data-endpoint when one is set, otherwise open a pre-filled email */
const form = $('#inquiry');
form?.addEventListener('submit', async e => {
  e.preventDefault();
  const data = new FormData(form), status = $('.form-status', form), button = $('button', form);
  const { endpoint, email } = form.dataset;
  if (!endpoint) {
    const body = [...data].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
    location.href = `mailto:${email}?subject=${encodeURIComponent('Website inquiry')}&body=${encodeURIComponent(body)}`;
    status.textContent = `Your email app should now be open. If not, write to ${email}.`;
    return;
  }
  button.disabled = true;
  status.textContent = 'Sending…';
  try {
    const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    status.textContent = 'Thank you. Your inquiry has been sent.';
  } catch {
    status.textContent = `Your inquiry was not sent. Please try again, or write to ${email}.`;
  }
  button.disabled = false;
});
