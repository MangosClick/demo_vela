/* Sliders: team crossfade (all widths) and testimonials scroll-snap carousel (<480px).
   Both show a "01/05" counter and hide prev/next at the ends. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD) return;
  const pad = (n) => String(n).padStart(2, '0');

  const wireNav = (wrap, total, getIndex, go) => {
    const counter = VD.$('[data-slider-counter]', wrap);
    const prev = VD.$('[data-slider-prev]', wrap);
    const next = VD.$('[data-slider-next]', wrap);
    const render = () => {
      const i = getIndex();
      if (counter) counter.textContent = `${pad(i + 1)}/${pad(total)}`;
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i >= total - 1;
    };
    // A button disappears at either end: move focus to the other one instead of losing it.
    const step = (delta, from, other) => {
      go(Math.min(total - 1, Math.max(0, getIndex() + delta)));
      render();
      if (from && from.disabled && other) other.focus();
    };
    if (prev) prev.addEventListener('click', () => step(-1, prev, next));
    if (next) next.addEventListener('click', () => step(1, next, prev));
    render();
    return render;
  };

  // ---- Team: slides share one grid cell; CSS crossfades the active one.
  VD.$$('[data-team-slider]').forEach((slider) => {
    const slides = VD.$$('[data-slide]', slider);
    let index = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
    const show = (i) => {
      index = i;
      slides.forEach((s, n) => {
        const active = n === i;
        s.classList.toggle('is-active', active);
        s.inert = !active;
        s.setAttribute('aria-hidden', String(!active));
      });
    };
    show(index);
    wireNav(slider, slides.length, () => index, show);
  });

  // ---- Testimonials on phones: native horizontal scroll-snap; buttons scroll by one card.
  VD.$$('[data-slider-wrap]').forEach((wrap) => {
    const list = VD.$('[data-testis-list]', wrap);
    if (!list) return;
    const cards = () => VD.$$('.testis__item:not(.testis__item--img)', list);
    const currentIndex = () => {
      const items = cards();
      const left = list.getBoundingClientRect().left;
      let best = 0;
      let bestDist = Infinity;
      items.forEach((el, i) => {
        const d = Math.abs(el.getBoundingClientRect().left - left - parseFloat(getComputedStyle(list).paddingLeft));
        if (d < bestDist) { bestDist = d; best = i; }
      });
      return best;
    };
    const goTo = (i) => {
      const el = cards()[i];
      if (!el) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const offset = el.getBoundingClientRect().left - list.getBoundingClientRect().left - parseFloat(getComputedStyle(list).paddingLeft);
      list.scrollTo({ left: list.scrollLeft + offset, behavior: reduce ? 'auto' : 'smooth' });
    };
    let target = 0;
    const render = wireNav(wrap, cards().length, () => target, (i) => { target = i; goTo(i); });
    let ticking = false;
    list.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        target = currentIndex();
        render();
      });
    }, { passive: true });
  });
})();
