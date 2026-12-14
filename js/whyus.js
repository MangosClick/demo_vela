/* Why us: pinned 3-D card stack. Each card flies up from below over its quarter of the section's
   scroll while the cards beneath sink back in z. Tablet portrait gets a simple per-card reveal. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD || !VD.hasGsap) return;
  VD.built.whyus = true;
  const section = VD.$('[data-why]');
  if (!section) return;
  const cards = VD.$$('[data-why-card]', section);
  const bgTexts = cards.map((c) => VD.$('[data-why-bgtext]', c));
  const images = cards.map((c) => VD.$('[data-why-img]', c));

  /** @param {{enterZ:number, sink:[number,number,number], sinkAt:number, sinkDur:number}} depth */
  const buildStack = (depth) => {
    gsap.set(cards.slice(1), { y: '100vh', z: 0 });
    gsap.set(cards[0], { y: 0, z: 0 });
    const step = () => section.offsetHeight / cards.length;

    cards.forEach((card, i) => {
      if (i === 0) return;
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: () => `top+=${(i - 1) * step()} top`,
          end: () => `top+=${i * step()} top`,
          scrub: 1,
          invalidateOnRefresh: true,
        },
        defaults: { ease: 'power1.out', immediateRender: false },
      });
      tl.fromTo(card, { y: '100vh', z: depth.enterZ }, { y: 0, z: 0, duration: 1 }, 0)
        .fromTo(bgTexts[i], { y: 150, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, 0)
        .fromTo(images[i], { scale: 0.8 }, { scale: 1, duration: 1 }, 0)
        .fromTo(cards[i - 1], { z: depth.sink[0] }, { z: depth.sink[1], duration: depth.sinkDur }, depth.sinkAt);
      if (i >= 2) {
        tl.fromTo(cards[i - 2], { z: depth.sink[1] }, { z: depth.sink[2], duration: depth.sinkDur }, depth.sinkAt);
      }
    });
  };

  // Desktop / landscape tablets.
  VD.motion(() => buildStack({ enterZ: 50, sink: [0, -100, -200], sinkAt: 0.35, sinkDur: 0.65 }),
    '(min-width: 480px) and (orientation: landscape)');

  // Phones: shallower depth.
  VD.motion(() => buildStack({ enterZ: 15, sink: [0, -20, -40], sinkAt: 0.5, sinkDur: 0.5 }), '(max-width: 479px)');

  // Portrait tablets: cards stay in flow and simply rise in.
  VD.motion(() => {
    cards.forEach((card, i) => {
      const trig = { trigger: card, start: 'top 85%' };
      gsap.fromTo(card, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: trig });
      gsap.fromTo(bgTexts[i], { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', scrollTrigger: trig });
      gsap.fromTo(images[i], { scale: 0.85 }, { scale: 1, duration: 1, ease: 'power2.out', scrollTrigger: trig });
    });
  }, '(min-width: 480px) and (orientation: portrait)');
})();
