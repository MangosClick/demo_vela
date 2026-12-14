/* Service cards (>=480px, hover devices): hovering or focusing a card fills it with the dark panel,
   shrinks the thumbnail, slides in "Book an Appointment" and drops the description open. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD || !VD.hasGsap) return;
  const items = VD.$$('[data-svc]');
  if (!items.length) return;

  const OPEN_S = 0.35;
  const CLOSE_S = 0.3;
  const CLOSE_DELAY_MS = 150;
  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  VD.mm.add(`(min-width: 480px) and ${VD.FINE}`, () => {
    const timers = new Map();
    const descr = (item) => item.querySelector('[data-svc-descr]');

    const open = (item) => {
      clearTimeout(timers.get(item));
      if (item.classList.contains('is-active')) return;
      items.forEach((other) => { if (other !== item) close(other); });
      item.classList.add('is-active');
      gsap.to(descr(item), { height: 'auto', duration: reduceQ.matches ? 0 : OPEN_S, ease: 'sine.inOut', overwrite: true });
    };
    const close = (item) => {
      clearTimeout(timers.get(item));
      if (!item.classList.contains('is-active')) return;
      item.classList.remove('is-active');
      gsap.to(descr(item), { height: 0, duration: reduceQ.matches ? 0 : CLOSE_S, ease: 'sine.inOut', overwrite: true });
    };
    const closeSoon = (item) => {
      clearTimeout(timers.get(item));
      timers.set(item, setTimeout(() => close(item), CLOSE_DELAY_MS));
    };

    const handlers = items.map((item) => {
      const onEnter = () => open(item);
      const onLeave = () => closeSoon(item);
      const onFocusOut = (e) => { if (!item.contains(e.relatedTarget)) closeSoon(item); };
      item.addEventListener('mouseenter', onEnter);
      item.addEventListener('mouseleave', onLeave);
      item.addEventListener('focusin', onEnter);
      item.addEventListener('focusout', onFocusOut);
      return () => {
        item.removeEventListener('mouseenter', onEnter);
        item.removeEventListener('mouseleave', onLeave);
        item.removeEventListener('focusin', onEnter);
        item.removeEventListener('focusout', onFocusOut);
      };
    });

    return () => {
      handlers.forEach((off) => off());
      timers.forEach((t) => clearTimeout(t));
      items.forEach((item) => {
        item.classList.remove('is-active');
        gsap.set(descr(item), { clearProps: 'height' });
      });
    };
  });
})();
