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
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      e.target.classList.add('is-in');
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
  $$('.stats-grid, .head, .page-head h1, .page-head p, .closing .wrap, .banner, .clients li, .faq details, .contact-main, .office, .about-photo, .about-text, .story-photo, .points > div, .concerns li, .unit, .unit-row, .trio li, .more-products, .products > li, .commitments li, .leaders li, .mosaic li, .certs li, .quotes figure')
    .forEach(el => {
      el.classList.add('reveal');
      // siblings follow one another
      const i = el.matches('li, figure, details, .points > div') ? [...el.parentElement.children].indexOf(el) : 0;
      el.style.setProperty('--wait', (i % 4) * 90 + 'ms');
      seen.observe(el);
      near.observe(el);
    });
}

/* Scroll progress, drawn as a running stitch under the header */
const stitch = document.createElement('span');
stitch.className = 'stitch';
stitch.setAttribute('aria-hidden', 'true');
header.append(stitch);
let queued = false;
const sew = () => {
  queued = false;
  const room = document.documentElement.scrollHeight - innerHeight;
  stitch.style.setProperty('--sewn', room > 0 ? Math.min(scrollY / room, 1) : 0);
};
addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(sew); } }, { passive: true });
sew();

/* Hero slideshow: starts once the page has loaded, and can be paused */
const slides = $$('.hero-photo');
if (slides.length > 1 && !calm) {
  const pause = $('.hero-pause');
  let on = 0, timer;
  const next = () => {
    const to = (on + 1) % slides.length;
    if (document.hidden || !slides[to].complete || !slides[to].naturalWidth) return;
    slides[on].classList.remove('is-on');
    slides[on = to].classList.add('is-on');
  };
  const play = () => { timer = setInterval(next, 6000); };
  pause.addEventListener('click', () => {
    if (timer) { clearInterval(timer); timer = null; } else { next(); play(); }
    pause.textContent = timer ? 'Pause slideshow' : 'Play slideshow';
    $('.hero').classList.toggle('is-paused', !timer);
  });
  const start = () => {
    slides.forEach(s => { if (s.dataset.srcset) s.srcset = s.dataset.srcset; });
    pause.hidden = false;
    play();
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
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
