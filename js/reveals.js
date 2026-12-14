/* Scroll and load reveals: section titles, captions, subtitles, images, cards, hero and CTA intros.
   Numbers come from research/MOTION.md. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD || !VD.hasGsap) return;
  const { $, $$ } = VD;
  const st = (trigger, start) => ({ scrollTrigger: { trigger, start } });

  /** "(", label, ")" parts of a bracket button rise in one after another. */
  const btnParts = (tl, btn, at) => {
    const parts = $$(':scope > [data-part]', btn);
    if (parts.length) tl.from(parts, { yPercent: 60, opacity: 0, duration: 0.5, stagger: 0.05 }, at);
  };

  // Hero (home), service hero and legal hero share the intro: title lines, then text, then button.
  const heroIntro = (ctx) => {
    const hero = $('[data-hero], [data-s-hero]');
    if (!hero) return undefined;
    const bg = $('[data-hero-bg]', hero);
    const title = $('[data-split="manual"]', hero);
    const text = $('[data-hero-text]', hero);
    const btn = $('[data-hero-btn]', hero);

    if (bg) {
      gsap.set(bg, { scale: 1.12 });
      VD.markDone(bg, true);
      gsap.to(bg, { scale: 1, duration: 1.8, ease: 'power2.out' });
      gsap.to(bg, { yPercent: 15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }
    const play = () => {
      if (title) VD.splitLines(title, { delay: 0.4 });
      const tl = gsap.timeline({ delay: 1.1, defaults: { ease: 'power3.out', duration: 0.9 } });
      if (text) tl.to(text, { y: 0, opacity: 1 }, 0);
      if (btn) {
        tl.to(btn, { y: 0, opacity: 1 }, 0.1);
        btnParts(tl, btn, 0.2);
      }
      tl.add(() => VD.markDone([text, btn].filter(Boolean)));
    };
    return VD.afterFonts(ctx, play);
  };

  // CTA: same pattern as the hero, started when the section is 70% up the viewport.
  const ctaIntro = () => {
    $$('[data-cta]').forEach((section) => {
      const bg = $('[data-bg]', section);
      const title = $('[data-split="manual"]', section);
      const text = $('[data-cta-text]', section);
      const btn = $('[data-cta-btn]', section);
      const tl = gsap.timeline(st(section, 'top 70%'));
      if (bg) {
        gsap.set(bg, { scale: 1.12 });
        VD.markDone(bg, true);
        tl.to(bg, { scale: 1, duration: 1.8, ease: 'power2.out' }, 0);
      }
      if (title) VD.splitLines(title, st(section, 'top 70%'));
      if (text) tl.to(text, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, 0.5);
      if (btn) {
        tl.to(btn, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, 0.6);
        btnParts(tl, btn, 0.7);
      }
      tl.add(() => VD.markDone([text, btn].filter(Boolean)));
    });
  };

  const sectionHeads = () => {
    $$('[data-split]:not([data-split="manual"])').forEach((el) => VD.splitLines(el, st(el, 'top 80%')));
    $$('[data-reveal="up"]').forEach((el) => VD.reveal(el, { duration: 0.8, ease: 'power3.out', ...st(el, 'top 85%') }));
    $$('[data-reveal="sub"]').forEach((el) => VD.reveal(el, { duration: 0.9, ease: 'power3.out', delay: 0.15, ...st(el, 'top 85%') }));
  };

  // About blocks: image grows from its corner, then the dot icon pops and the text rises.
  const aboutBlocks = () => {
    $$('[data-reveal="img"]').forEach((el) => {
      const start = el.closest('.s-about') ? 'top 85%' : 'top 95%';
      VD.reveal(el, { duration: 1.4, ease: 'power2.out', ...st(el, start) });
    });
    $$('.intro__text, .note').forEach((group) => {
      const icon = $('[data-reveal="icon"]', group);
      const text = $('[data-reveal="text"]', group);
      const trigger = group.classList.contains('note') ? group : text || icon;
      const tl = gsap.timeline({ ...st(trigger, 'top 88%'), defaults: { ease: 'power3.out', duration: 0.8 } });
      if (icon) tl.add(VD.reveal(icon, { duration: 0.8, ease: 'power3.out' }), 0);
      if (text) tl.add(VD.reveal(text, { duration: 0.8, ease: 'power3.out' }), 0.1);
    });
  };

  // Card grids (services, stages) and testimonial lists rise in with a stagger.
  const cardGroups = () => {
    $$('.services__grid, .stages__grid').forEach((grid) => {
      VD.reveal($$('[data-reveal="card"]', grid), { duration: 0.8, ease: 'power3.out', stagger: 0.08, ...st(grid, 'top 85%') });
    });
    $$('[data-testis-list]').forEach((list) => {
      VD.reveal($$('[data-reveal="tcard"]', list), { duration: 0.8, ease: 'power3.out', stagger: 0.08, ...st(list, 'top 85%') });
    });
    $$('[data-team-slider]').forEach((slider) => {
      VD.reveal(slider, { duration: 1, ease: 'power3.out', delay: 0.15, ...st(slider, 'top 88%') });
    });
  };

  VD.motion((ctx) => {
    const cancelHero = heroIntro(ctx);
    sectionHeads();
    aboutBlocks();
    cardGroups();
    ctaIntro();
    return cancelHero;
  });
  VD.built.reveals = true;
})();
