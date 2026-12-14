/* Char-roll hover: each letter slides up and its text-shadow copy rolls in from below.
   Desktop only (>=480px, fine pointer), like the reference. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD || !VD.hasGsap) return;

  VD.motion(() => {
    const links = VD.$$('[data-roll]');
    const split = SplitText.create('[data-roll-text]', {
      type: 'words, chars', wordsClass: 'roll-word', charsClass: 'roll-char', autoSplit: true,
    });
    const chars = (link) => link.querySelectorAll('[data-roll-text] .roll-char');

    const enter = (e) => gsap.to(chars(e.currentTarget), {
      yPercent: -110, duration: 0.35, ease: 'power4.inOut', stagger: { amount: 0.2, from: 'start' }, overwrite: true,
    });
    const leave = (e) => gsap.to(chars(e.currentTarget), {
      yPercent: 0, duration: 0.25, ease: 'power4.inOut', stagger: { amount: 0.2, from: 'end' }, overwrite: true,
    });

    links.forEach((link) => {
      link.addEventListener('mouseenter', enter);
      link.addEventListener('mouseleave', leave);
    });
    return () => {
      links.forEach((link) => {
        link.removeEventListener('mouseenter', enter);
        link.removeEventListener('mouseleave', leave);
      });
      split.revert();
    };
  }, `(min-width: 480px) and ${VD.FINE}`);
})();
