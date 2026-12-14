// Home page body.
import { esc, img, roll, bookBtn, sliderNav } from './lib.mjs';
import { testimonials, cta } from './sections.mjs';

// 4-column grid with three deliberate gaps (slots 2, 7, 9), as in the reference layout.
const SLOTS = [0, null, 1, 2, 3, 4, null, 5, null, 6, 7, 8];

const WHY = [
  ['Experienced Professionals', 'Our skilled team brings years of experience and the latest advancements to deliver effective, innovative dental care for a confident smile.', 'Precision & Trust', 'Two smiling dentists in white coats standing side by side.'],
  ['State-of-the-Art Technology', 'We utilize the latest advancements and state-of-the-art technology to ensure accurate diagnostics and effective treatments for optimal patient care.', 'Cutting-Edge Perfection', 'Dentist reviewing a dental X-ray on a screen.'],
  ['Comfort-Focused Care', 'Gentle techniques, clear explanations and a calm, unhurried pace mean every visit feels easy, from a routine check-up to complex treatment.', 'Smiles with Ease', 'Dentist examining a patient with modern equipment.'],
  ['Patient-Centered Approach', 'Your health and satisfaction are our top priority. We take the time to listen to your concerns and tailor our treatments to your needs.', 'Focused on You', 'Smiling patient in a dental chair.'],
];

const HOME_QUOTES = [
  { text: 'The implantation process was much easier than I expected. The result feels just like a real tooth. I can finally eat and smile without hesitation.', name: 'Grace', avatar: 1, stars: 5, caption: 'Implantation' },
  { text: 'The surgical procedure was complex, but the doctors’ care made it smooth. Recovery was faster than expected, and the results are great.', name: 'Nadia', avatar: 2, stars: 4.5, caption: 'Surgical dentistry' },
  { text: 'I was dreading my wisdom tooth extraction, but the entire procedure was quick and painless. I couldn’t believe how smooth everything went.', name: 'Priya', avatar: 3, stars: 4.5, caption: 'Wisdom tooth extraction' },
  { text: 'My veneers look incredibly natural and completely transformed my smile. The whole process was comfortable, and I couldn’t be happier with the result.', name: 'Chloe', avatar: 4, stars: 4.5, caption: 'Veneers' },
  { text: 'Getting braces was tough at first, but the support from the team made all the difference. After months of dedication, my smile is perfect, and I couldn’t be happier with the results.', name: 'Isla', avatar: 5, stars: 5, caption: 'Braces' },
];

const hero = () => `
<section class="hero" aria-labelledby="hero-title" data-hero>
  <div class="photo-bg" data-bg data-hero-bg>${img('hero.jpg', '', { w: 2400, h: 1500, lazy: false })}</div>
  <div class="pad" style="height:100%"><div class="container hero__wrap">
    <h1 class="hero__title t-display" id="hero-title" data-split="manual">Your Smile,<br>Our Commitment <span class="t-display-serif">to Excellence</span></h1>
    <div class="hero__cta">
      <p class="t-b1" data-reveal="rise" data-hero-text>Professional dental care that ensures your comfort and well-being. Schedule an appointment with us today!</p>
      ${bookBtn({ attrs: ' data-reveal="rise" data-hero-btn' })}
    </div>
  </div></div>
</section>`;

const about = (site) => `
<section class="intro" aria-labelledby="about-title">
  <div class="anchor" id="about"></div>
  <div class="pad"><div class="container intro__wrap">
    <div class="intro__head">
      <p class="caption t-b2m" data-reveal="up">About</p>
      <h2 class="intro__title t-h2" id="about-title" data-split><span class="intro__title-indent">At ${esc(site.brand)}, we are dedicated to</span>
        providing exceptional <span class="t-h2-serif">dental care in a warm,</span> welcoming environment. Our experienced team
        uses the latest technology <span class="t-h2-serif">to offer a range of treatments.</span></h2>
    </div>
    <div class="intro__bottom">
      <div class="intro__media" data-reveal="img">${img('intro.jpg', 'Close-up of a smiling woman with closed eyes touching her cheek.', { w: 800, h: 850 })}</div>
      <div class="intro__text">
        <span class="circle-icn" data-reveal="icon" aria-hidden="true"></span>
        <p class="t-b1" data-reveal="text">We offer top-tier dental care in a welcoming space, using advanced technology for tailored treatments that prioritize your smile.</p>
      </div>
    </div>
  </div></div>
</section>`;

const svcCard = (s) => `
      <li class="svc" data-svc>
        <a class="svc__link" href="/services/${s.slug}/" aria-label="${esc(s.name)}: ${esc(s.cardDesc)}"></a>
        <article class="svc-card" data-reveal="card">
          <div class="svc-card__top">
            <button type="button" class="svc-card__book" data-book data-book-treatment="${s.slug}" data-roll tabindex="-1" aria-hidden="true">${roll('Book an Appointment')}</button>
            <span class="svc-card__plus" aria-hidden="true"><span>(</span><span>+</span><span>)</span></span>
          </div>
          <div class="svc-card__media">${img(`svc-${s.slug}.jpg`, '', { w: 240, h: 240 })}</div>
          <div class="svc-card__info">
            <p class="svc-card__num">${s.num}</p>
            <h3 class="svc-card__title t-p2">${esc(s.cardWord)}${s.cardSerif ? ` <span class="t-p2-serif">${esc(s.cardSerif)}</span>` : ''}</h3>
            <div class="svc-card__descr-wrap" data-svc-descr><p class="svc-card__descr t-b2">${esc(s.cardDesc)}</p></div>
          </div>
          <div class="svc-card__bg"></div>
        </article>
      </li>`;

const services = (list) => `
<section class="services" aria-labelledby="services-title">
  <div class="pad"><div class="container services__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">Services</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="services-title" data-split>Transforming Smiles with <span class="t-h1-serif">Modern Treatments</span></h2>
        <p class="section-head__sub t-b1" data-reveal="sub">Whether you're in need of a routine check-up, a cosmetic enhancement, or emergency care, we have the expertise and technology to give you the best possible care.</p>
      </div>
    </div>
    <ul class="services__grid" data-svc-grid>${SLOTS.map((i) => (i === null ? '\n      <li class="svc svc--empty" aria-hidden="true"></li>' : svcCard(list[i]))).join('')}
    </ul>
  </div></div>
  <div class="anchor" id="services"></div>
</section>`;

const whyCard = ([title, text, label, alt], i) => `
        <article class="why__card" data-why-card>
          <div class="why-card">
            <div class="why-card__bg" aria-hidden="true"><span class="why-card__bg-text" data-why-bgtext>${esc(title)}</span></div>
            <div class="why-card__head">
              <h3 class="why-card__title t-p1">${esc(title)}</h3>
              <p class="t-b2">${esc(text)}</p>
            </div>
            <div class="why-card__bottom">
              <p class="why-card__num" aria-hidden="true">(0${i + 1})</p>
              <p class="why-card__label t-b2m">(${esc(label)})</p>
              <div class="why-card__img" data-why-img>
                <div class="why-card__img-wrap">${img(`why-${i + 1}.jpg`, alt, { w: 960, h: 470 })}</div>
                <span class="circle-icn" aria-hidden="true"></span>
              </div>
            </div>
          </div>
        </article>`;

const why = () => `
<section class="why" aria-labelledby="why-title" data-why>
  <div class="anchor" id="why-us"></div>
  <div class="pad"><div class="container why__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">Why us?</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="why-title" data-split><span class="t-h1-serif">Expert Solutions</span><br>with a Touch of Innovation</h2>
        <p class="section-head__sub t-b1" data-reveal="sub">Choosing the right dental clinic is important.<br>These are the reasons we stand out.</p>
      </div>
    </div>
    <div class="why__sticky">
      <div class="why__cards" data-why-cards>${WHY.map(whyCard).join('')}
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
              <ul class="team-card__spec-row t-b2m">${d.spec.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
            <div class="team-card__img">${img(`doc-${d.slug}.jpg`, `Portrait of Dr. ${d.first}.`, { w: 700, h: 900 })}</div>
            <p class="team-card__bio t-b2">${esc(d.bio)}</p>
          </article>
        </div>`;

const team = (site) => `
<section class="team" aria-labelledby="team-title">
  <div class="pad"><div class="container team__wrap">
    <div class="team__head">
      <p class="caption t-b2m" data-reveal="up">Team</p>
      <h2 class="t-h2" id="team-title" data-split><span class="team__indent">Our team</span> of <span class="t-h2-serif">skilled professionals</span> is committed to providing you with <span class="t-h2-serif">personalized, high-quality</span> dental care.</h2>
    </div>
    <div class="team__slider" data-team-slider data-reveal="tcard" role="region" aria-roledescription="carousel" aria-label="Our dentists">
      <div class="team__slides">${site.doctors.map(teamSlide).join('')}
      </div>
      ${sliderNav('dentist')}
    </div>
  </div></div>
  <div class="anchor" id="team"></div>
</section>`;

export const homePage = (site, list) => `
<main id="main">
${hero()}
${about(site)}
${services(list)}
${why()}
${testimonials({
  title: 'Behind Every Smile', serif: 'There’s a Story',
  sub: 'Comfort. Trust. Results. That’s what our patients talk about, and we’re honored to share their words.',
  quotes: HOME_QUOTES,
  photos: [['testi-1.jpg', 'Dentist examining a young patient’s teeth.'], ['testi-2.jpg', 'Smiling young woman with braces.']],
})}
${team(site)}
${cta()}
</main>`;
