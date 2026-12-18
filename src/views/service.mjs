// Service detail page body, rendered once per entry in content/services.json.
import { esc, ifText, img, bookBtn, accentHeading } from './lib.mjs';
import { testimonials, cta } from './sections.mjs';

// Grid cells (col,row) for the stage cards; gaps mirror the reference layout.
const STAGE_CELLS = {
  6: [[1, 1], [3, 1], [4, 1], [1, 2], [2, 2], [4, 2]],
  5: [[1, 1], [3, 1], [4, 1], [2, 2], [4, 2]],
};

/** "top-70" (px in the reference) -> inline --top in rem. */
const topVar = (cls) => (cls ? ` style="--top:${(Number(cls.slice(4)) / 16).toFixed(2)}rem"` : '');

const hero = (s, site) => `
<section class="s-hero" aria-labelledby="s-title" data-s-hero>
  <div class="pad"><div class="container s-hero__wrap">
    <div class="s-hero__head">
      <h1 class="t-display" id="s-title" data-split="manual">${esc(s.name)}</h1>
      <p class="t-b1m" data-reveal="rise" data-hero-text>${esc(s.tagline)}</p>
    </div>
    ${bookBtn({ label: site.bookLabel, treatment: s.slug, attrs: ' data-reveal="rise" data-hero-btn' })}
  </div></div>
  <div class="s-hero__rings" aria-hidden="true">
    <div class="s-hero__ring-box s-hero__ring-box--1"><div class="s-hero__ring" data-ring></div></div>
    <div class="s-hero__ring-box s-hero__ring-box--2"><div class="s-hero__ring" data-ring></div></div>
  </div>
</section>`;

const note = (text, i, tops) => `
      <div class="note note--${i + 1}"${i < 2 ? topVar(tops[i]) : ''}>
        <span class="note__icn"><span class="circle-icn" data-reveal="icon" aria-hidden="true"></span></span>
        <p class="note__text t-b1" data-reveal="text">${esc(text)}</p>
      </div>`;

const about = (s, page) => `
<section class="s-about" aria-labelledby="s-about-title">
  <div class="anchor" id="about"></div>
  <div class="pad"><div class="container s-about__wrap">
    <div class="s-about__head">
      <p class="caption t-b2m" data-reveal="up">${esc(page.aboutEyebrow)}</p>
      <h2 class="s-about__title t-h2" id="s-about-title" data-split>${accentHeading({ text: s.about, lead: s.aboutLead, serif: s.aboutSerif ?? [] }, { indentClass: 's-about__indent', serifClass: 't-h2-serif' })}</h2>
    </div>
    <div class="s-about__bottom">
      <div class="s-about__media" data-reveal="img">${img(s.image, { w: 900, h: 1130 })}</div>
      ${s.notes.map((t, i) => note(t, i, s.noteTops ?? [])).join('')}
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

const stages = (s, page) => `
<section class="stages" aria-labelledby="stages-title">
  <div class="pad"><div class="container stages__wrap">
    <div class="section-head">
      <p class="caption t-b2m" data-reveal="up">${esc(page.stagesEyebrow)}</p>
      <div class="section-head__title">
        <h2 class="t-h1" id="stages-title" data-split>${esc(page.stagesTitle)}<br><span class="t-h1-serif">${esc(s.stagesSerif)}</span></h2>${ifText(page.stagesSub, (text) => `
        <p class="section-head__sub t-b1" data-reveal="sub">${esc(text)}</p>`)}
      </div>
    </div>
    <ol class="stages__grid">${s.stages.map(stage).join('')}
    </ol>
  </div></div>
</section>`;

export const servicePage = (s, { site, shared }) => `
<main id="main">
${hero(s, site)}
${about(s, shared.servicePage)}
${stages(s, shared.servicePage)}
${testimonials({ ...shared.servicePage.testimonials, variant: 'service', caption: s.name, quotes: s.quotes })}
${cta(shared.cta, site)}
</main>`;
