// Service detail page body, rendered once per entry in services.json.
import { esc, img, bookBtn } from './lib.mjs';
import { testimonials, cta } from './sections.mjs';

// Grid cells (col,row) for the stage cards; gaps mirror the reference layout.
const STAGE_CELLS = {
  6: [[1, 1], [3, 1], [4, 1], [1, 2], [2, 2], [4, 2]],
  5: [[1, 1], [3, 1], [4, 1], [2, 2], [4, 2]],
};

/** "top-70" (px in the reference) -> inline --top in rem. */
const topVar = (cls) => (cls ? ` style="--top:${(Number(cls.slice(4)) / 16).toFixed(2)}rem"` : '');

const hero = (s) => `
<section class="s-hero" aria-labelledby="s-title" data-s-hero>
  <div class="pad"><div class="container s-hero__wrap">
    <div class="s-hero__head">
      <h1 class="t-display" id="s-title" data-split="manual">${esc(s.name)}</h1>
      <p class="t-b1m" data-reveal="rise" data-hero-text>${esc(s.tagline)}</p>
    </div>
    ${bookBtn({ treatment: s.slug, attrs: ' data-reveal="rise" data-hero-btn' })}
  </div></div>
  <div class="s-hero__rings" aria-hidden="true">
    <div class="s-hero__ring-box s-hero__ring-box--1"><div class="s-hero__ring" data-ring></div></div>
    <div class="s-hero__ring-box s-hero__ring-box--2"><div class="s-hero__ring" data-ring></div></div>
  </div>
</section>`;

/** About title: indented lead word, then the copy with its serif phrases italicised (from the data). */
const aboutTitle = (s) => {
  let body = esc(s.about.slice(s.aboutLead.length));
  for (const phrase of s.aboutSerif) {
    body = body.replace(esc(phrase), `<span class="t-h2-serif">${esc(phrase)}</span>`);
  }
  return `<span class="s-about__indent">${esc(s.aboutLead)}</span>${body}`;
};

const note = (text, i, tops) => `
      <div class="note note--${i + 1}"${i < 2 ? topVar(tops[i]) : ''}>
        <span class="note__icn"><span class="circle-icn" data-reveal="icon" aria-hidden="true"></span></span>
        <p class="note__text t-b1" data-reveal="text">${esc(text)}</p>
      </div>`;

const about = (s) => `
<section class="s-about" aria-labelledby="s-about-title">
  <div class="anchor" id="about"></div>
  <div class="pad"><div class="container s-about__wrap">
    <div class="s-about__head">
      <p class="caption t-b2m" data-reveal="up">About</p>
      <h2 class="s-about__title t-h2" id="s-about-title" data-split>${aboutTitle(s)}</h2>
    </div>
    <div class="s-about__bottom">
      <div class="s-about__media" data-reveal="img">${img(`svc-${s.slug}.jpg`, `${s.name} treatment close-up.`, { w: 900, h: 1130 })}</div>
      ${s.notes.map((t, i) => note(t, i, s.noteTops)).join('')}
    </div>
  </div></div>
</section>`;

const stage = (st, i, all) => {
  const [col, row] = (STAGE_CELLS[all.length] || [])[i] || [];
  const final = i === all.length - 1;
  return `
      <li class="stage${final ? ' stage--final' : ''}" data-reveal="card"${col ? ` data-col style="--col:${col};--row:${row}"` : ''}>
        <p class="stage__num" aria-hidden="true">(${String(i + 1).padStart(2, '0')})</p>
        <div class="stage__head">
          <h3 class="stage__title t-p2">${esc(st.title)}</h3>
          <p class="t-b2">${esc(st.text)}</p>
        </div>
      </li>`;
};

const stages = (s) => `
<section class="stages" aria-labelledby="stages-title">
  <div class="pad"><div class="container stages__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">Stages</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="stages-title" data-split>Stages of your<br><span class="t-h1-serif">${esc(s.stagesSerif)}</span></h2>
        <p class="section-head__sub t-b1" data-reveal="sub">Clear, guided process ensures your journey to a perfect smile is comfortable, predictable, and tailored to you.</p>
      </div>
    </div>
    <ol class="stages__grid">${s.stages.map(stage).join('')}
    </ol>
  </div></div>
</section>`;

export const servicePage = (s) => `
<main id="main">
${hero(s)}
${about(s)}
${stages(s)}
${testimonials({
  variant: 'service', title: 'Real Stories', serif: 'Real Confidence', caption: s.name,
  sub: 'Discover how our patients transformed their smiles and regained confidence through personalized aesthetic treatments.',
  quotes: s.quotes,
  photos: [['testi-svc-1.jpg', 'Close-up of a healthy, white smile.'], ['testi-svc-2.jpg', 'Older man laughing warmly.']],
})}
${cta()}
</main>`;
