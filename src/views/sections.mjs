// Sections shared by the home and service pages: testimonials, CTA. Copy and images come from content.
import { esc, ifText, img, bookBtn, stars, sliderNav } from './lib.mjs';

const quoteCard = (q, caption) => `
        <li class="testis__item">
          <figure class="t-card" data-reveal="tcard">
            <div class="t-card__inner">
              <div class="t-card__head">${stars(q.stars)}
                <blockquote class="t-b1"><p>“${esc(q.text)}”</p></blockquote>
              </div>
              <figcaption class="t-card__author">
                ${img(q.avatar, { w: 80, h: 80, cls: 't-card__avatar', alt: '' })}
                <span class="t-card__name t-b2m">${esc(q.name)}</span>
                <span class="t-cap">${esc(caption || q.caption)}</span>
              </figcaption>
            </div>
          </figure>
        </li>`;

const photoCard = (image, wide) => `
        <li class="testis__item testis__item--img${wide ? ' testis__item--wide' : ''}" aria-hidden="true">
          <div class="t-card" data-reveal="tcard">${img(image, { w: wide ? 1400 : 700, h: 640 })}</div>
        </li>`;

/**
 * @param {{eyebrow: string, title: string, serif?: string, sub?: string, quotes: object[],
 *   photoWide: object, photoNarrow: object, caption?: string, variant?: 'home'|'service'}} o
 */
export const testimonials = (o) => {
  const service = o.variant === 'service';
  const cards = o.quotes.map((q) => quoteCard(q, o.caption));
  // Home: wide photo, 5 quotes, photo. Service: wide photo, 4 quotes, photo, last quote.
  const items = service
    ? [photoCard(o.photoWide, true), ...cards.slice(0, -1), photoCard(o.photoNarrow, false), cards.at(-1)]
    : [photoCard(o.photoWide, true), ...cards, photoCard(o.photoNarrow, false)];
  return `
<section class="testis${service ? ' testis--service' : ''}" aria-labelledby="testis-title" data-slider-wrap>
  <div class="pad"><div class="container testis__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">${esc(o.eyebrow)}</p>
      <div class="section-head__title testis__title">
        <h2 class="t-h1" id="testis-title" data-split>${esc(o.title)}${ifText(o.serif, (text) => `<br><span class="t-h1-serif">${esc(text)}</span>`)}</h2>${ifText(o.sub, (text) => `
        <p class="section-head__sub t-b1" data-reveal="sub">${esc(text)}</p>`)}
      </div>
    </div>
    <ul class="testis__list" data-testis-list>${items.join('')}
    </ul>
    ${sliderNav('testimonial')}
  </div></div>
  <div class="anchor" id="testimonials"></div>
</section>`;
};

export const cta = (c, site) => `
<section class="cta" aria-labelledby="cta-title" data-cta>
  <div class="photo-bg" data-bg>${img(c.image, { w: 2000, h: 1300 })}</div>
  <div class="pad" style="height:100%"><div class="container cta__wrap">
    <h2 class="cta__title t-display" id="cta-title" data-split="manual">${esc(c.title)}${ifText(c.titleSerif, (text) => ` <span class="t-display-serif">${esc(text)}</span>`)}</h2>
    <div class="cta__bottom">
      <p class="t-b1" data-reveal="rise" data-cta-text>${esc(c.text)}</p>
      ${bookBtn({ label: site.bookLabel, attrs: ' data-reveal="rise" data-cta-btn' })}
    </div>
  </div></div>
</section>`;
