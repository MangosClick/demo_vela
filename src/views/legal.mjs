// Terms / Privacy page body, from content/legal.json.
import { esc, escBr, ifText } from './lib.mjs';
import { cta } from './sections.mjs';

const block = (b, i) => `
    <section class="l-block" aria-labelledby="l-${i}">
      ${ifText(b.caption, (text) => `<p class="caption t-b2m" data-reveal="up">${esc(text)}</p>`)}
      <div class="l-block__right">
        <h2 class="l-block__title t-h2" id="l-${i}" data-split>${escBr(b.title)}</h2>
        <div class="l-block__text t-b1" data-reveal="sub">${b.paras.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      </div>
    </section>`;

export const legalPage = (doc, { site, shared }) => `
<main id="main">
<section class="l-hero" aria-labelledby="l-title" data-s-hero>
  <div class="pad"><div class="container l-hero__wrap">
    <h1 class="l-hero__title t-display" id="l-title" data-split="manual">${esc(doc.title)}${ifText(doc.serif, (text) => ` <span class="t-display-serif">${esc(text)}</span>`)}</h1>
    <p class="t-b1m" data-reveal="rise" data-hero-text>${esc(doc.updated)}</p>
  </div></div>
</section>
<div class="l-body"><div class="pad"><div class="container l-body__wrap">${doc.blocks.map(block).join('')}
</div></div></div>
${cta(shared.cta, site)}
</main>`;
