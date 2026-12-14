/* Header: load intro, dark bar once scrolled, mobile menu. Also the footer year. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD) return;
  const header = VD.$('[data-header]');
  if (!header) { VD.built.header = true; return; }

  // ---- Dark bar after the first pixel of scroll (rAF-throttled, writes only on change).
  let scrolled = null;
  let ticking = false;
  const syncScrolled = () => {
    ticking = false;
    const next = window.scrollY > 1;
    if (next !== scrolled) {
      scrolled = next;
      header.classList.toggle('is-scrolled', next);
    }
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(syncScrolled); }
  }, { passive: true });
  syncScrolled();

  // ---- Intro: logo, then nav items, then CTA + burger.
  if (VD.hasGsap) {
    VD.motion((ctx) => {
      const play = () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.7, opacity: 1, y: 0 } });
        tl.to(VD.$$('[data-intro="logo"]', header), {}, 0)
          .to(VD.$$('[data-intro="nav"]', header), { stagger: 0.06 }, 0.15)
          .to(VD.$$('[data-intro="cta"]', header), { stagger: 0.06 }, 0.45)
          .add(() => VD.markDone(VD.$$('[data-intro]', header)));
      };
      return VD.afterFonts(ctx, play);
    });
  }

  // ---- Mobile menu (<480px): slide-over panel, Esc and link clicks close it.
  const burger = VD.$('[data-burger]', header);
  const menu = VD.$('#site-menu');
  const mobileQ = window.matchMedia('(max-width: 479px)');
  const outside = () => [VD.$('#main'), VD.$('.footer')].filter(Boolean);

  const setOpen = (open, { focusBurger = false } = {}) => {
    header.classList.toggle('is-menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('is-locked', open);
    outside().forEach((el) => { el.inert = open; });
    if (open) {
      const first = menu.querySelector('a, button');
      if (first) first.focus();
    } else if (focusBurger) {
      burger.focus();
    }
  };
  const isOpen = () => header.classList.contains('is-menu-open');

  if (burger && menu) {
    burger.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', (e) => {
      if (isOpen() && e.target.closest('a, [data-book]')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) setOpen(false, { focusBurger: true });
    });
    mobileQ.addEventListener('change', () => { if (!mobileQ.matches && isOpen()) setOpen(false); });
  }

  VD.$$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  VD.built.header = true;
})();
