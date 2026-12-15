// Page shell: <head>, header + mobile menu, footer, booking dialog, scripts.
import { esc, img, roll, bookBtn, btn, icon, wordmark, sprite } from './lib.mjs';

const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Inter+Tight:wght@400;500'
  + '&family=Instrument+Serif:ital@1&family=Playfair+Display:ital@1&display=swap';

// Adds .motion-ok before first paint when motion is allowed; JS clears it if it never boots.
const MOTION_GATE = `<script>(function(d){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;`
  + `d.documentElement.classList.add('motion-ok');setTimeout(function(){if(!(window.VD&&window.VD.ready))`
  + `d.documentElement.classList.remove('motion-ok')},4000)})(document)</script>`;

const CSS = ['base', 'motion', 'home', 'service', 'modal', 'legal'];
const JS = ['core', 'links', 'header', 'reveals', 'services', 'whyus', 'sliders', 'modal', 'service-hero'];

export const head = (site, { title, desc, preload }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title ? `${title} | ${site.brand}` : `${site.brand} | Your Smile, Our Commitment`)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title || site.brand)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#222326">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
${preload ? `<link rel="preload" as="image" href="/assets/img/${preload}" fetchpriority="high">\n` : ''}${CSS.map((c) => `<link rel="stylesheet" href="/css/${c}.css">`).join('\n')}
${MOTION_GATE}
</head>
<body>
${sprite}
<a class="skip-link" href="#main">Skip to content</a>
<div class="page">`;

export const header = (site, { home }) => {
  const base = home ? '' : '/';
  const links = site.nav.map(([label, href]) => `
            <li data-intro="nav"><a class="nav__link" href="${base}${href}" data-roll>${roll(label)}</a></li>`).join('');
  return `
<header class="header" data-header>
  <div class="nav">
    <div class="nav__bg"></div>
    <div class="nav__inner">
      <a class="logo" href="/" data-intro="logo" aria-label="${esc(site.brand)}, home">${wordmark(site.brand)}</a>
      <nav class="nav__menu" id="site-menu" aria-label="Main">
        <ul class="nav__list">${links}
        </ul>
        <div class="nav__cta" data-intro="cta">${bookBtn()}</div>
      </nav>
      <button type="button" class="burger" data-intro="cta" data-burger aria-expanded="false" aria-controls="site-menu" aria-label="Open menu">
        ${icon('burger', 'burger__open')}${icon('close', 'burger__close')}
      </button>
    </div>
  </div>
</header>`;
};

export const footer = (site, { home }) => {
  const base = home ? '' : '/';
  const link = (label, href) => `<li><a class="footer__link" href="${href}" data-roll>${roll(label)}</a></li>`;
  return `
<footer class="footer">
  <div class="pad"><div class="container footer__wrap">
    <div class="footer__brand">
      <a href="/" aria-label="${esc(site.brand)}, home">${wordmark(site.brand, 'footer__logo')}</a>
      <p class="t-b1">${esc(site.tagline)}</p>
    </div>
    <div class="footer__nav">
      <nav class="footer__col" aria-label="Footer">
        <p class="t-b1m">Menu</p>
        <ul class="footer__list">${site.nav.map(([l, h]) => link(l, base + h)).join('')}</ul>
      </nav>
      <div class="footer__col">
        <p class="t-b1m">Contact Us</p>
        <ul class="footer__list">
          ${link(site.email, `mailto:${site.email}`)}
          ${link(site.phone, `tel:${site.phoneHref}`)}
          <li><p class="footer__link">${esc(site.address)}</p></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <div class="footer__rights t-b1">
        <p>© <span data-year>2026</span> ${esc(site.brand)}. All rights reserved.</p>
        <span class="footer__dot" aria-hidden="true"></span>
        <p>Demo site. Not a real practice.</p>
      </div>
      <ul class="footer__legal">${link('Terms', '/terms/')}${link('Privacy', '/privacy/')}</ul>
    </div>
  </div></div>
</footer>`;
};

const option = (group, value, label, imgFile, alt) => `
          <input class="option__input" type="radio" id="${group}-${value}" name="${group}" value="${value}">
          <label class="option" for="${group}-${value}" data-modal-anim="card">
            <span class="option__img">${img(imgFile, alt, { w: 120, h: 120 })}</span>${esc(label)}
          </label>`;

export const modal = (site, services) => `
<dialog class="modal" id="booking" aria-labelledby="booking-title" data-modal>
  <div class="modal__overlay" data-modal-close></div>
  <div class="modal__box" data-modal-anim="box">
    <div class="modal__inner">
      <div class="modal__close-wrap" data-modal-anim="item">
        <button type="button" class="modal__close" data-modal-close aria-label="Close booking">${icon('close')}</button>
      </div>
      <aside class="modal__sidebar" aria-label="Booking progress">
        <ol class="steps" data-modal-anim="item">
          <li class="step is-active" data-step-tab="1"><span class="step__dot"></span><span class="step__label">Service</span></li>
          <li class="step__divider" aria-hidden="true"></li>
          <li class="step" data-step-tab="2"><span class="step__dot"></span><span class="step__label">Contact details</span></li>
          <li class="step__divider" aria-hidden="true"></li>
          <li class="step" data-step-tab="3"><span class="step__dot"></span><span class="step__label">Confirmation</span></li>
        </ol>
      </aside>
      <div class="modal__content">
        <form class="bform" data-booking-form novalidate>
          <section class="bform__step is-current" data-step="1">
            <h2 class="bform__title t-h1" id="booking-title" data-modal-anim="title">Book an <span class="t-h1-serif">Appointment</span></h2>
            <p class="bform__group-label" data-modal-anim="item">Select service</p>
            <fieldset class="bform__field bform__field--services">
              <legend class="bform__label" data-modal-anim="item">Treatment*</legend>
              <div class="options">${services.map((s) => option('treatment', s.slug, s.name, `svc-${s.slug}.jpg`, '')).join('')}
              </div>
            </fieldset>
            <fieldset class="bform__field">
              <legend class="bform__label" data-modal-anim="item">Doctor*</legend>
              <div class="options">${site.doctors.map((d) => option('doctor', d.slug, `Dr. ${d.first}`, `doc-${d.slug}.jpg`, '')).join('')}
              </div>
            </fieldset>
            <div class="bform__btns" data-modal-anim="item">${btn('Next', 'type="button" data-next disabled')}</div>
          </section>
          <section class="bform__step" data-step="2">
            <h2 class="bform__title t-h1">Book an <span class="t-h1-serif">Appointment</span></h2>
            <p class="bform__group-label">Contact details</p>
            <div class="bform__grid">
              <div class="bform__field"><label class="bform__label bform__label--bold" for="b-name">Name*</label>
                <input class="bform__input" id="b-name" name="name" type="text" placeholder="Type your name" autocomplete="name" aria-describedby="b-name-err">
                <p class="bform__error" id="b-name-err"></p></div>
              <div class="bform__field"><label class="bform__label bform__label--bold" for="b-phone">Mobile number*</label>
                <input class="bform__input" id="b-phone" name="phone" type="tel" placeholder="Your mobile phone" autocomplete="tel" inputmode="tel" maxlength="16" aria-describedby="b-phone-err">
                <p class="bform__error" id="b-phone-err"></p></div>
              <div class="bform__field"><label class="bform__label bform__label--bold" for="b-email">E-mail*</label>
                <input class="bform__input" id="b-email" name="email" type="email" placeholder="Your e-mail" autocomplete="email" aria-describedby="b-email-err">
                <p class="bform__error" id="b-email-err"></p></div>
            </div>
            <div class="bform__field"><label class="bform__label bform__label--bold" for="b-comment">Your comment</label>
              <textarea class="bform__input bform__input--area" id="b-comment" name="comment" placeholder="Your comment"></textarea></div>
            <div class="bform__btns">${btn('Back', 'type="button" data-back', 'btn--ghost')}${btn('Next', 'type="submit"')}</div>
          </section>
          <section class="bform__step" data-step="3">
            <h2 class="bform__title bform__title--done t-h1" tabindex="-1">Booking <span class="t-h1-serif">Confirmed!</span></h2>
            <p class="bform__text t-b1">Thank you for booking with us.<br>We will contact you shortly.</p>
            <p class="bform__text t-cap">This is a demo: nothing was sent.</p>
            <div class="bform__footer">
              <div class="bform__contact">
                <p class="bform__contact-title">${icon('help')}Questions?</p>
                <p class="bform__support">We’re here to help, contact us any time at
                  <a href="mailto:${site.support}" data-roll>${roll(site.support)}</a></p>
              </div>
              ${btn('Back Home', 'type="button" data-modal-close')}
            </div>
          </section>
        </form>
      </div>
    </div>
  </div>
</dialog>`;

export const foot = () => `
</div>
<script src="/js/vendor/gsap.min.js" defer></script>
<script src="/js/vendor/ScrollTrigger.min.js" defer></script>
<script src="/js/vendor/SplitText.min.js" defer></script>
${JS.map((f) => `<script src="/js/${f}.js" defer></script>`).join('\n')}
</body>
</html>
`;
