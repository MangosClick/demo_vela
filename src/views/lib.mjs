// Shared view helpers: escaping, char-roll labels, buttons, icons, stars.
// Every content value goes through esc() (text and double-quoted attributes alike).
export const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Escape first, then turn the editor's line breaks into <br>. */
export const escBr = (s) => esc(s).replace(/\n/g, '<br>');

/** True when an optional text field holds something to show: absent, '' and blanks are empty. */
export const hasText = (value) => typeof value === 'string' && value.trim() !== '';

/** `html(value)` for a filled optional field, nothing otherwise (no empty animated element, no stray space). */
export const ifText = (value, html) => (hasText(value) ? html(value) : '');

/** Second line of defence behind content validation: site images only, no traversal. */
const SAFE_IMAGE_SRC = /^\/assets\/img\/(?!.*\.\.)(?!.*\/\/)[A-Za-z0-9._~/-]+$/;

/** The image's src when it is a site image; throws otherwise (also used for the share image). */
export const safeImageSrc = (image) => {
  if (!SAFE_IMAGE_SRC.test(String(image?.src))) throw new Error(`Refusing image outside /assets/img/: ${image?.src}`);
  return image.src;
};

/** Image from content ({ src, alt }); the template decides the layout size. `alt: ''` for decorative uses. */
export const img = (image, { w = 1200, h = 900, cls = 'cover', lazy = true, extra = '', alt } = {}) => {
  safeImageSrc(image);
  return `<img class="${cls}" src="${esc(image.src)}" alt="${esc(alt ?? image.alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}${extra}>`;
};

/**
 * Heading with an indented opening (`lead`) and italic phrases (`serif`), rendered segment by segment:
 * content never becomes markup or a String.replace pattern. If `lead` is not the start of `text`,
 * the heading renders without the indent instead of failing.
 */
export function accentHeading({ text, lead = '', serif = [] }, { indentClass, serifClass }) {
  const hasLead = lead !== '' && text.startsWith(lead);
  const rest = hasLead ? text.slice(lead.length) : text;
  const marks = serif
    .map((phrase) => ({ phrase, at: phrase ? rest.indexOf(phrase) : -1 }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => a.at - b.at);
  let out = '';
  let cursor = 0;
  for (const { phrase, at } of marks) {
    if (at < cursor) continue;
    out += `${esc(rest.slice(cursor, at))}<span class="${serifClass}">${esc(phrase)}</span>`;
    cursor = at + phrase.length;
  }
  out += esc(rest.slice(cursor));
  return (hasLead ? `<span class="${indentClass}">${esc(lead)}</span>` : '') + out;
}

/** "tel:" value derived from the displayed phone number. */
export const telHref = (phone) => String(phone).replace(/[^\d+]/g, '');

/** Same-page anchors (#about) need "/" in front on inner pages; other links stay as they are. */
export const navHref = (href, { home }) => {
  const value = String(href);
  // Second line of defence behind content validation: only page, section, https, mail and phone links.
  if (!/^(?:#|\/(?![/\\\s])|https:\/\/|mailto:|tel:)/.test(value)) throw new Error(`Refusing unsafe link: ${value}`);
  return !home && value.startsWith('#') ? `/${value}` : value;
};

/** Label whose characters roll on hover (desktop, fine pointer). */
export const roll = (label) => `<span data-roll-text>${esc(label)}</span>`;

/** "( Book an Appointment )" text button that opens the booking dialog. */
export const bookBtn = ({ label, cls = '', attrs = '', treatment = '' }) =>
  `<button type="button" class="text-btn ${cls}" data-book${treatment ? ` data-book-treatment="${esc(treatment)}"` : ''} data-roll${attrs}>` +
  `<span data-part aria-hidden="true">(</span><span data-part>${roll(label)}</span><span data-part aria-hidden="true">)</span></button>`;

/** Bracketed modal button: "( Next )". */
export const btn = (label, attrs = '', cls = '') =>
  `<button class="btn ${cls}" data-roll ${attrs}><span><span aria-hidden="true">(</span>${roll(label)}<span aria-hidden="true">)</span></span></button>`;

export const icon = (id, cls = '') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${id}"/></svg>`;

export const stars = (n) => {
  const value = Math.min(5, Math.max(0, Number(n) || 0)); // never print the raw input
  const full = Math.floor(value);
  const parts = Array.from({ length: full }, () => icon('star')).join('') + (value % 1 ? icon('star-half') : '');
  return `<div class="stars" role="img" aria-label="${value} out of 5 stars">${parts}</div>`;
};

/** Brand wordmark: a sail mark plus fixed-width lettering. */
export const wordmark = (brand, cls = 'wordmark') => `
  <svg class="${cls}" viewBox="0 0 216 22" role="img" aria-label="${esc(brand)}">
    <path d="M1 20.5h13.2L8.4 1.2C6.6 8.6 4.4 14.9 1 20.5Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M8.4 1.2v19.3" stroke="currentColor" stroke-width="1.3"/>
    <text x="22" y="20" textLength="194" lengthAdjust="spacingAndGlyphs" fill="currentColor"
      font-family="Inter Tight, Inter, Arial, sans-serif" font-weight="400" font-size="24">${esc(brand.toUpperCase())}</text>
  </svg>`;

export const sprite = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="i-star" viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.6 2.8 6 6.6.7-4.9 4.5 1.4 6.5L12 17l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/></symbol>
  <symbol id="i-star-half" viewBox="0 0 24 24">
    <path fill="none" stroke="currentColor" stroke-width="1.2" d="m12 2.6 2.8 6 6.6.7-4.9 4.5 1.4 6.5L12 17l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/>
    <path fill="currentColor" d="M12 2.6v14.4l-5.9 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/>
  </symbol>
  <symbol id="i-arrow" viewBox="0 0 32 32"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M6 16h20m-8-8 8 8-8 8"/></symbol>
  <symbol id="i-arrow-l" viewBox="0 0 32 32"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M26 16H6m8-8-8 8 8 8"/></symbol>
  <symbol id="i-close" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.6" d="m6 6 12 12M18 6 6 18"/></symbol>
  <symbol id="i-burger" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M3 7h18M3 12h18M3 17h18"/></symbol>
  <symbol id="i-help" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path fill="none" stroke="currentColor" stroke-width="1.4" d="M7.6 7.6a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1 .8-1 1.5v.6"/><circle cx="10" cy="14.4" r=".9" fill="currentColor"/></symbol>
</svg>`;

/** Slider prev/next nav with a "01/05" counter. */
export const sliderNav = (label) => `
  <div class="slider-nav" data-slider-nav>
    <p class="slide-counter" data-slider-counter aria-live="polite"></p>
    <div class="slider-btns">
      <button type="button" class="slider-btn slider-btn--prev" data-slider-prev aria-label="Previous ${label}">
        <span class="slider-btn__arrows">${icon('arrow-l')}${icon('arrow-l')}</span></button>
      <button type="button" class="slider-btn slider-btn--next" data-slider-next aria-label="Next ${label}">
        <span class="slider-btn__arrows">${icon('arrow')}${icon('arrow')}</span></button>
    </div>
  </div>`;
