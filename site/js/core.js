/* Vela Dental: shared motion helpers (window.VD). Loaded first, after the GSAP vendor files. */
(() => {
  'use strict';
  const VD = (window.VD = window.VD || {});
  const root = document.documentElement;
  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');

  VD.hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined' && typeof window.SplitText !== 'undefined';
  VD.MOTION = '(prefers-reduced-motion: no-preference)';
  VD.FINE = '(hover: hover) and (pointer: fine)';
  VD.$ = (sel, ctx = document) => ctx.querySelector(sel);
  VD.$$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // html.motion-ok drives the CSS pre-animation states; it follows the OS setting live.
  let failed = false;
  const syncMotionClass = () => root.classList.toggle('motion-ok', VD.hasGsap && !failed && !reduceQ.matches);
  syncMotionClass();
  reduceQ.addEventListener('change', syncMotionClass);

  /** Something broke: drop every hidden pre-animation state so all content shows, unanimated. */
  VD.giveUp = (err) => {
    if (err) console.error('[Vela motion] disabled after an error:', err);
    failed = true;
    syncMotionClass();
    document.querySelectorAll('[data-reveal],[data-intro]').forEach((el) => el.classList.add('is-revealed'));
  };

  // Modules that hide content before animating it register here; deferred scripts all run
  // before DOMContentLoaded, so anything missing by then failed to load or threw.
  VD.built = {};
  const REQUIRED = ['header', 'reveals', 'whyus'];
  document.addEventListener('DOMContentLoaded', () => {
    if (!VD.hasGsap) return;
    if (REQUIRED.every((k) => VD.built[k])) VD.ready = true;
    else VD.giveUp(new Error(`modules missing: ${REQUIRED.filter((k) => !VD.built[k]).join(', ')}`));
  });
  if (!VD.hasGsap) { VD.ready = true; return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  VD.mm = gsap.matchMedia();

  /** Run fn only while motion is allowed; GSAP reverts everything it made when that changes.
      A throw inside fn turns motion off for the page instead of leaving content hidden. */
  VD.motion = (fn, extraQuery = '') => VD.mm.add(extraQuery ? `${VD.MOTION} and ${extraQuery}` : VD.MOTION, (ctx) => {
    try { return fn(ctx); } catch (err) { VD.giveUp(err); return undefined; }
  });

  // Fonts change line breaks, so intros wait for them, but never longer than FONT_WAIT_MS.
  const FONT_WAIT_MS = 1500;
  const fontsReady = Promise.race([
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
    new Promise((resolve) => { setTimeout(resolve, FONT_WAIT_MS); }),
  ]);

  /** Run fn after fonts, inside the matchMedia context ctx so it is reverted with it.
      Returns a cleanup that cancels the pending run if the context reverts first. */
  VD.afterFonts = (ctx, fn) => {
    let dead = false;
    fontsReady.then(() => {
      if (dead) return;
      try { ctx.add(fn); } catch (err) { VD.giveUp(err); }
    });
    return () => { dead = true; };
  };

  const tweens = new WeakMap();

  /** Mark elements finished: drops their CSS hidden state and GSAP's inline props. */
  VD.markDone = (targets, keepTransform = false) => {
    gsap.utils.toArray(targets).forEach((el) => {
      el.classList.add('is-revealed');
      if (!keepTransform) gsap.set(el, { clearProps: 'transform,opacity' });
    });
  };

  /** Tween targets to their resting state; remembers the tween so focus can finish it early. */
  VD.reveal = (targets, vars) => {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return null;
    const userDone = vars.onComplete;
    const tween = gsap.to(els, {
      opacity: 1, y: 0, scale: 1,
      ...vars,
      onComplete() {
        VD.markDone(els);
        if (userDone) userDone();
      },
    });
    els.forEach((el) => tweens.set(el, tween));
    return tween;
  };

  /** Line-by-line mask reveal used by every section title. Returns the SplitText instance. */
  VD.splitLines = (el, tweenVars) => SplitText.create(el, {
    type: 'lines',
    mask: 'lines',
    linesClass: 'line',
    autoSplit: true,
    onSplit(self) {
      el.classList.add('is-split');
      return gsap.from(self.lines, {
        yPercent: 110, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, ...tweenVars,
      });
    },
  });

  // Keyboard users must never land inside something still hidden: finish its reveal at once.
  document.addEventListener('focusin', (e) => {
    let el = e.target instanceof Element ? e.target.closest('[data-reveal]:not(.is-revealed)') : null;
    while (el) {
      const tween = tweens.get(el);
      if (tween) tween.progress(1);
      else VD.markDone(el);
      el = el.parentElement && el.parentElement.closest('[data-reveal]:not(.is-revealed)');
    }
  });

  // Fonts change line breaks and section heights: re-measure once they land.
  fontsReady.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
