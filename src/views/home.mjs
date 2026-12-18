// Home page body. Every word and image comes from content/home.json, services.json and team.json.
import { esc, escBr, ifText, img, roll, bookBtn, sliderNav, accentHeading } from './lib.mjs';
import { testimonials, cta } from './sections.mjs';

// 4-column grid with three deliberate gaps (slots 2, 7, 9), as in the reference layout.
const SLOTS = [0, null, 1, 2, 3, 4, null, 5, null, 6, 7, 8];

/** "(01)", "(02)" … derived from position. */
const num = (i) => `(${String(i + 1).padStart(2, '0')})`;

const hero = (h, site) => `
<section class="hero" aria-labelledby="hero-title" data-hero>
  <div class="photo-bg" data-bg data-hero-bg>${img(h.image, { w: 2400, h: 1500, lazy: false })}</div>
  <div class="pad" style="height:100%"><div class="container hero__wrap">
    <h1 class="hero__title t-display" id="hero-title" data-split="manual">${escBr(h.title)}${ifText(h.titleSerif, (text) => ` <span class="t-display-serif">${esc(text)}</span>`)}</h1>
    <div class="hero__cta">
      <p class="t-b1" data-reveal="rise" data-hero-text>${esc(h.text)}</p>
      ${bookBtn({ label: site.bookLabel, attrs: ' data-reveal="rise" data-hero-btn' })}
    </div>
  </div></div>
</section>`;

const about = (a) => `
<section class="intro" aria-labelledby="about-title">
  <div class="anchor" id="about"></div>
  <div class="pad"><div class="container intro__wrap">
    <div class="intro__head">
      <p class="caption t-b2m" data-reveal="up">${esc(a.eyebrow)}</p>
      <h2 class="intro__title t-h2" id="about-title" data-split>${accentHeading(a.heading, { indentClass: 'intro__title-indent', serifClass: 't-h2-serif' })}</h2>
    </div>
    <div class="intro__bottom">
      <div class="intro__media" data-reveal="img">${img(a.image, { w: 800, h: 850 })}</div>
      <div class="intro__text">
        <span class="circle-icn" data-reveal="icon" aria-hidden="true"></span>
        <p class="t-b1" data-reveal="text">${esc(a.text)}</p>
      </div>
    </div>
  </div></div>
</section>`;

const svcCard = (s, i, site) => `
      <li class="svc" data-svc>
        <a class="svc__link" href="/services/${esc(s.slug)}/" aria-label="${esc(s.name)}: ${esc(s.cardDesc)}"></a>
        <article class="svc-card" data-reveal="card">
          <div class="svc-card__top">
            <button type="button" class="svc-card__book" data-book data-book-treatment="${esc(s.slug)}" data-roll tabindex="-1" aria-hidden="true">${roll(site.bookLabel)}</button>
            <span class="svc-card__plus" aria-hidden="true"><span>(</span><span>+</span><span>)</span></span>
          </div>
          <div class="svc-card__media">${img(s.image, { w: 240, h: 240, alt: '' })}</div>
          <div class="svc-card__info">
            <p class="svc-card__num">${num(i)}</p>
            <h3 class="svc-card__title t-p2">${esc(s.cardWord)}${ifText(s.cardSerif, (text) => ` <span class="t-p2-serif">${esc(text)}</span>`)}</h3>
            <div class="svc-card__descr-wrap" data-svc-descr><p class="svc-card__descr t-b2">${esc(s.cardDesc)}</p></div>
          </div>
          <div class="svc-card__bg"></div>
        </article>
      </li>`;

const services = (sv, list, site) => `
<section class="services" aria-labelledby="services-title">
  <div class="pad"><div class="container services__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">${esc(sv.eyebrow)}</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="services-title" data-split>${esc(sv.title)}${ifText(sv.titleSerif, (text) => ` <span class="t-h1-serif">${esc(text)}</span>`)}</h2>${ifText(sv.sub, (text) => `
        <p class="section-head__sub t-b1" data-reveal="sub">${esc(text)}</p>`)}
      </div>
    </div>
    <ul class="services__grid" data-svc-grid>${SLOTS.map((i) => (i === null ? '\n      <li class="svc svc--empty" aria-hidden="true"></li>' : svcCard(list[i], i, site))).join('')}
    </ul>
  </div></div>
  <div class="anchor" id="services"></div>
</section>`;

const whyCard = (c, i) => `
        <article class="why__card" data-why-card>
          <div class="why-card">
            <div class="why-card__bg" aria-hidden="true"><span class="why-card__bg-text" data-why-bgtext>${esc(c.title)}</span></div>
            <div class="why-card__head">
              <h3 class="why-card__title t-p1">${esc(c.title)}</h3>
              <p class="t-b2">${esc(c.text)}</p>
            </div>
            <div class="why-card__bottom">
              <p class="why-card__num" aria-hidden="true">${num(i)}</p>
              <p class="why-card__label t-b2m">(${esc(c.label)})</p>
              <div class="why-card__img" data-why-img>
                <div class="why-card__img-wrap">${img(c.image, { w: 960, h: 470 })}</div>
                <span class="circle-icn" aria-hidden="true"></span>
              </div>
            </div>
          </div>
        </article>`;

const why = (w) => `
<section class="why" aria-labelledby="why-title" data-why>
  <div class="anchor" id="why-us"></div>
  <div class="pad"><div class="container why__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">${esc(w.eyebrow)}</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="why-title" data-split><span class="t-h1-serif">${esc(w.titleSerif)}</span><br>${esc(w.title)}</h2>${ifText(w.sub, (text) => `
        <p class="section-head__sub t-b1" data-reveal="sub">${escBr(text)}</p>`)}
      </div>
    </div>
    <div class="why__sticky">
      <div class="why__cards" data-why-cards>${w.cards.map(whyCard).join('')}
      </div>
    </div>
  </div></div>
</section>`;

const teamSlide = (d, i, all) => `
        <div class="team__slide${i === 0 ? ' is-active' : ''}" data-slide role="group" aria-roledescription="slide" aria-label="${i + 1} of ${all.length}">
          <article class="team-card">
            <div class="team-card__author">
              <h3 class="t-p1"><span class="t-p1-serif">Dr.</span><br>${esc(d.first)}</h3>
              <p class="t-b1m">${esc(d.role)}</p>
            </div>
            <div class="team-card__spec">
              <p class="t-cap">(Specialization)</p>
              <ul class="team-card__spec-row t-b2m">${(d.spec ?? []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
            <div class="team-card__img">${img(d.photo, { w: 700, h: 900 })}</div>
            <p class="team-card__bio t-b2">${esc(d.bio)}</p>
          </article>
        </div>`;

const team = (t, list) => `
<section class="team" aria-labelledby="team-title">
  <div class="pad"><div class="container team__wrap">
    <div class="team__head">
      <p class="caption t-b2m" data-reveal="up">${esc(t.eyebrow)}</p>
      <h2 class="t-h2" id="team-title" data-split>${accentHeading(t.heading, { indentClass: 'team__indent', serifClass: 't-h2-serif' })}</h2>
    </div>
    <div class="team__slider" data-team-slider data-reveal="tcard" role="region" aria-roledescription="carousel" aria-label="Our dentists">
      <div class="team__slides">${list.map(teamSlide).join('')}
      </div>
      ${sliderNav('dentist')}
    </div>
  </div></div>
  <div class="anchor" id="team"></div>
</section>`;

export const homePage = ({ site, home, services: list, team: dentists, shared }) => `
<main id="main">
${hero(home.hero, site)}
${about(home.intro)}
${services(home.services, list, site)}
${why(home.why)}
${testimonials(home.testimonials)}
${team(home.team, dentists)}
${cta(shared.cta, site)}
</main>`;
