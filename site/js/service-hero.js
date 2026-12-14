/* Vela Dental: service hero rings. Pointer-follow on fine pointers, slow organic drift otherwise. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD || !VD.hasGsap) return;

  const hero = VD.$('.s-hero');
  const rings = hero ? VD.$$('[data-ring]', hero) : [];
  if (!rings.length) return;

  // amp: shift in px, rot: rotation in deg, dir: direction, stretch: max squash.
  const RINGS = [
    { amp: 44, rot: 6, dir: 1, stretch: 0.05 },
    { amp: 26, rot: -4, dir: -1, stretch: 0.035 },
  ];
  const cfg = (i) => RINGS[i % RINGS.length];
  const FOLLOW = { duration: 1.1, ease: 'power3' };

  // Fine pointer: rings lag behind the cursor.
  const follow = () => {
    const movers = rings.map((el, i) => ({
      c: cfg(i),
      x: gsap.quickTo(el, 'x', FOLLOW),
      y: gsap.quickTo(el, 'y', FOLLOW),
      r: gsap.quickTo(el, 'rotation', { ...FOLLOW, duration: 1.4 }),
      sx: gsap.quickTo(el, 'scaleX', FOLLOW),
      sy: gsap.quickTo(el, 'scaleY', FOLLOW),
    }));

    let frame = 0;
    let last = null;
    const apply = () => {
      frame = 0;
      if (!last) return;
      const b = hero.getBoundingClientRect();
      const nx = ((last.x - b.left) / b.width - 0.5) * 2;
      const ny = ((last.y - b.top) / b.height - 0.5) * 2;
      movers.forEach(({ c, x, y, r, sx, sy }) => {
        x(nx * c.amp * c.dir);
        y(ny * c.amp * c.dir);
        r(nx * c.rot);
        sx(1 + Math.abs(nx) * c.stretch);
        sy(1 + Math.abs(ny) * c.stretch);
      });
    };
    const onMove = (e) => {
      last = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      last = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      movers.forEach(({ x, y, r, sx, sy }) => { x(0); y(0); r(0); sx(1); sy(1); });
    };

    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  };

  // Touch / coarse pointer: slow yoyo drift with mismatched durations so it never repeats visibly.
  const drift = () => {
    const O = { ease: 'sine.inOut', repeat: -1, yoyo: true };
    rings.forEach((el, i) => {
      const { amp, rot, dir, stretch } = cfg(i);
      const ax = amp * 0.6 * dir;
      const ay = amp * 0.45 * dir;
      const half = stretch * 0.5;
      gsap.fromTo(el, { x: -ax }, { x: ax, duration: 7 + i * 1.5, ...O });
      gsap.fromTo(el, { y: -ay }, { y: ay, duration: 9 + i * 1.5, ...O });
      gsap.fromTo(el, { rotation: -rot * 0.5 }, { rotation: rot * 0.5, duration: 12 + i * 2, ...O });
      gsap.fromTo(el, { scaleX: 1 - half, scaleY: 1 + half }, { scaleX: 1 + half, scaleY: 1 - half, duration: 10 + i * 2, ...O });
    });
  };

  // One context, re-run (and fully reverted) whenever motion or pointer type changes.
  VD.mm.add({ motion: VD.MOTION, fine: VD.FINE }, (ctx) => {
    const { motion, fine } = ctx.conditions;
    if (!motion) return undefined;
    return fine ? follow() : drift();
  });
})();
