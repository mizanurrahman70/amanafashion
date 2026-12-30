// Amana Fashion site interactions. Every page is fully readable without this file.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Opening animation (the head script decides whether it plays). Any click, key or scroll skips it */
const root = document.documentElement;
if (root.classList.contains('intro-on')) {
  let timer;
  const skips = ['pointerdown', 'keydown', 'wheel'];
  const lift = () => {
    clearTimeout(timer);
    skips.forEach(type => removeEventListener(type, lift));
    root.classList.replace('intro-on', 'intro-lift');
    setTimeout(() => { root.classList.remove('intro-lift', 'intro-go'); $('.intro').remove(); }, 950);
  };
  skips.forEach(type => addEventListener(type, lift, { passive: true }));
  // Draw in the brand typeface, but never wait long for it
  Promise.race([document.fonts.load('700 112px Manrope'), new Promise(r => setTimeout(r, 1000))]).catch(() => {}).then(() => {
    if (!root.classList.contains('intro-on')) return;
    root.classList.add('intro-go');
    timer = setTimeout(lift, 3100);
  });
}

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
  $$('.process-intro > *, .stat, .stats-lead, .head > *, .page-head h1, .page-head .lead, .about-text, .story-text, .side, .collection-intro, .collection-note, .quote-text, .contact-title, .office > div, .contact-main, .contact-map, .faq h2, .faq details, .concerns li, .care-head > *, .certs, .clients, .unit-text, .closing-text')
    .forEach(el => reveal(el, 'reveal'));
  $$('.about-photo .photo, .story-photo, .unit-row > .photo, .trio .photo, .product-photo, .portrait, .quote .photo, .care .photo, .faq-photo, .mosaic a')
    .forEach(el => reveal(el, 'reveal-photo'));
}

/* Hero slider: the photo slides while its headline and text change with it.
   Dots, arrows, arrow keys, mouse drag and swipe all work. It plays by itself until the visitor takes over. */
const hero = $('.hero');
if (hero) {
  const HOLD = 6500;
  const slides = $$('.slide', hero), chapters = $$('.chapter', hero), dots = $$('.dots button', hero);
  const pause = $('[data-hero=pause]', hero), n = slides.length;
  let on = 0, playing = false, timer;

  // Shortest way round, so the last slide runs straight on into the first
  const place = () => slides.forEach((el, i) => {
    const at = ((i - on + 2 + n) % n) - 2, was = +el.style.getPropertyValue('--at');
    el.classList.toggle('no-slide', Math.abs(at - was) > 2);
    el.style.setProperty('--at', at);
  });
  const queue = () => { clearTimeout(timer); if (playing) timer = setTimeout(advance, HOLD); };
  const go = to => {
    on = (to + n) % n;
    place();
    [slides, chapters].forEach(set => set.forEach((el, i) => el.classList.toggle('is-on', i === on)));
    slides.forEach((el, i) => el.setAttribute('aria-hidden', i !== on));
    dots.forEach((b, i) => i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    queue();
  };
  function advance() {
    const img = $('img', slides[(on + 1) % n]);
    if (document.hidden || !img.complete || !img.naturalWidth) queue(); else go(on + 1);
  }
  const setPlaying = state => {
    playing = state;
    hero.classList.toggle('is-playing', playing);
    pause.setAttribute('aria-label', playing ? 'Pause slides' : 'Play slides');
    $('.chapters', hero).setAttribute('aria-live', playing ? 'off' : 'polite');
    queue();
  };
  const take = to => { setPlaying(false); go(to); };

  dots.forEach((b, i) => b.addEventListener('click', () => take(i)));
  $('[data-hero=prev]', hero).addEventListener('click', () => take(on - 1));
  $('[data-hero=next]', hero).addEventListener('click', () => take(on + 1));
  pause.addEventListener('click', () => setPlaying(!playing));
  $('.hero-nav', hero).addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') take(on + 1);
    if (e.key === 'ArrowLeft') take(on - 1);
  });

  let from = null, dx = 0;
  const release = e => {
    if (from === null) return;
    from = null;
    hero.classList.remove('is-dragging');
    hero.style.removeProperty('--drag');
    if (e.type === 'pointerup' && Math.abs(dx) > Math.min(90, innerWidth / 6)) take(on + (dx < 0 ? 1 : -1)); else queue();
  };
  hero.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button || e.target.closest('a, button')) return;
    from = e.clientX; dx = 0;
    clearTimeout(timer);
    hero.setPointerCapture(e.pointerId);
  });
  hero.addEventListener('pointermove', e => {
    if (from === null) return;
    dx = e.clientX - from;
    if (Math.abs(dx) > 5) hero.classList.add('is-dragging');
    hero.style.setProperty('--drag', dx + 'px');
  });
  hero.addEventListener('pointerup', release);
  hero.addEventListener('pointercancel', release);

  const start = () => {
    $$('[data-srcset]', hero).forEach(el => { el.srcset = el.dataset.srcset; });
    $('.hero-nav', hero).hidden = false;
    setPlaying(!calm);
  };
  go(0);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
}

/* Manufacturing story: the screen holds still while scrolling takes the garment through six stages.
   Without this, or with reduced motion, or on very short screens, the stages stay a plain grid. */
const story = $('.process');
if (story) {
  const track = $('.story-track', story), stages = $$('.stage', story), thread = $('.thread', story), steps = $$('button', thread);
  const last = stages.length - 1, fits = matchMedia('(min-height: 540px)');
  let pinned = false, now = -1, waiting = false;
  const top = () => track.getBoundingClientRect().top + scrollY;
  const room = () => track.offsetHeight - $('.story-screen', story).offsetHeight;
  const draw = () => {
    waiting = false;
    if (!pinned) return;
    const at = Math.min(Math.max((scrollY - top()) / room(), 0), 1) * last;
    // Each photo rests, then wipes in over the middle half of the way to it
    stages.forEach((el, i) => el.style.setProperty('--in', i ? Math.min(Math.max((at - i + .75) / .5, 0), 1) : 1));
    thread.style.setProperty('--sewn', at === last ? 1 : (at + .5) / (last + 1));
    if (Math.round(at) === now) return;
    now = Math.round(at);
    stages.forEach((el, i) => el.classList.toggle('is-now', i === now));
    steps.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  };
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  const setPinned = () => {
    pinned = !calm && fits.matches;
    story.classList.toggle('is-pinned', pinned);
    thread.hidden = !pinned;
    now = -1;
    draw();
  };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  fits.addEventListener('change', setPinned);
  steps.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: top() + room() * i / last })));
  // Fetch every photo before the first one is needed, so no wipe opens onto an empty frame
  new IntersectionObserver((entries, o) => {
    if (!entries[0].isIntersecting) return;
    o.disconnect();
    $$('img', story).forEach(img => { img.loading = 'eager'; });
  }, { rootMargin: '1200px 0px' }).observe(story);
  setPinned();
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
