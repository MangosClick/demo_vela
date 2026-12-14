/* Booking modal: native <dialog>, three steps (service -> contact -> confirmed), client-side checks.
   Demo only: nothing is submitted anywhere. */
(() => {
  'use strict';
  const VD = window.VD;
  if (!VD) return;
  const dialog = VD.$('[data-modal]');
  const form = dialog && VD.$('[data-booking-form]', dialog);
  if (!dialog || !form || typeof dialog.showModal !== 'function') return;

  const reduceQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = VD.$$('[data-step]', form);
  const tabs = VD.$$('[data-step-tab]', dialog);
  const nextBtn = VD.$('[data-next]', form);
  const radios = (name) => VD.$$(`input[name="${name}"]`, form);
  let lastFocus = null;
  let titleSplit = null;
  let openTl = null;

  // ---------- Steps ----------
  const goToStep = (n) => {
    steps.forEach((s) => s.classList.toggle('is-current', Number(s.dataset.step) === n));
    tabs.forEach((t) => {
      const k = Number(t.dataset.stepTab);
      t.classList.toggle('is-active', k === n);
      t.classList.toggle('is-done', k < n);
      if (k === n) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current');
    });
    const content = VD.$('.modal__content', dialog);
    if (content) content.scrollTop = 0;
  };
  const step1Valid = () => ['treatment', 'doctor'].every((g) => radios(g).some((r) => r.checked));
  const syncNext = () => { if (nextBtn) nextBtn.disabled = !step1Valid(); };
  form.addEventListener('change', (e) => { if (e.target.matches('input[type="radio"]')) syncNext(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { if (step1Valid()) { goToStep(2); VD.$('#b-name', form).focus(); } });
  const back = VD.$('[data-back]', form);
  if (back) back.addEventListener('click', () => { goToStep(1); if (nextBtn) nextBtn.focus(); });

  // ---------- Step 2 validation ----------
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const RULES = {
    name: (v) => (!v ? 'Please enter your full name' : v.length < 2 ? 'Name must be at least 2 characters' : ''),
    email: (v) => (!v ? 'Please enter your email' : !EMAIL_RE.test(v) ? 'Please enter a valid email address' : ''),
    phone: (v) => (!v ? 'Please enter your mobile number' : v.replace(/\D/g, '').length < 6 ? 'Please enter a valid mobile number' : ''),
  };
  let attempted = false;
  const checkField = (name) => {
    const input = form.elements[name];
    const msg = RULES[name](input.value.trim());
    const err = VD.$(`#${input.getAttribute('aria-describedby')}`, form);
    input.setAttribute('aria-invalid', String(Boolean(msg)));
    if (err) err.textContent = msg;
    return !msg;
  };
  const phone = form.elements.phone;
  const PHONE_MAX = 16;
  // Phone mask: optional leading "+", digits only, at most 16 characters.
  phone.addEventListener('input', () => {
    const v = phone.value;
    const cleaned = (v.trim().startsWith('+') ? '+' : '') + v.replace(/\D/g, '');
    const next = cleaned.slice(0, PHONE_MAX);
    if (next !== v) phone.value = next;
  });
  Object.keys(RULES).forEach((name) => {
    form.elements[name].addEventListener('input', () => { if (attempted) checkField(name); });
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    attempted = true;
    const results = Object.keys(RULES).map(checkField);
    if (results.every(Boolean)) {
      goToStep(3);
      VD.$('[data-step="3"] .bform__title', form).focus();
      return;
    }
    const firstBad = VD.$('[aria-invalid="true"]', form);
    if (firstBad) firstBad.focus();
  });

  const resetForm = () => {
    form.reset();
    attempted = false;
    VD.$$('[aria-invalid]', form).forEach((i) => i.removeAttribute('aria-invalid'));
    VD.$$('.bform__error', form).forEach((p) => { p.textContent = ''; });
    syncNext();
    goToStep(1);
  };

  // ---------- Open / close ----------
  const animateOpen = () => {
    if (!VD.hasGsap || reduceQ.matches) return;
    if (openTl) openTl.kill();
    const overlay = VD.$('.modal__overlay', dialog);
    const box = VD.$('[data-modal-anim="box"]', dialog);
    const title = VD.$('[data-modal-anim="title"]', dialog);
    const items = VD.$$('[data-modal-anim="item"]', dialog);
    const cards = VD.$$('[data-modal-anim="card"]', dialog);
    dialog.classList.add('is-animating');
    gsap.set([overlay, box], { opacity: 0 });
    gsap.set(items, { opacity: 0, y: 24 });
    gsap.set(cards, { opacity: 0, y: 16 });
    openTl = gsap.timeline({
      onComplete: () => {
        dialog.classList.remove('is-animating');
        gsap.set([overlay, box, ...items, ...cards], { clearProps: 'opacity,transform' });
      },
    })
      .to(overlay, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0)
      .to(box, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.05)
      .to(items, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.09 }, 0.35)
      .to(cards, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.05 }, 0.55);
    // Split fresh on each open: the dialog only has real layout once it is shown.
    if (title) {
      if (titleSplit) titleSplit.revert();
      titleSplit = SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: false });
      openTl.from(titleSplit.lines, { yPercent: 110, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }, 0.35);
    }
  };

  const open = (trigger) => {
    if (dialog.open) return;
    lastFocus = document.activeElement;
    // Opened from the mobile menu (which closes): hand focus back to the burger instead.
    if (lastFocus && lastFocus.closest && lastFocus.closest('#site-menu') && window.matchMedia('(max-width: 479px)').matches) {
      lastFocus = VD.$('[data-burger]');
    }
    resetForm();
    const treatment = trigger && trigger.dataset.bookTreatment;
    const radio = treatment && VD.$(`input[name="treatment"][value="${CSS.escape(treatment)}"]`, form);
    if (radio) { radio.checked = true; syncNext(); }
    dialog.showModal();
    document.body.classList.add('is-locked');
    animateOpen();
    const closeBtn = VD.$('.modal__close', dialog);
    if (closeBtn) closeBtn.focus();
  };

  const close = () => {
    if (!dialog.open) return;
    if (openTl) { openTl.progress(1).kill(); openTl = null; }
    dialog.close();
  };

  dialog.addEventListener('close', () => {
    document.body.classList.remove('is-locked');
    resetForm();
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  });
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-book]');
    if (trigger) { e.preventDefault(); open(trigger); return; }
    if (e.target.closest('[data-modal-close]') && dialog.contains(e.target)) { e.preventDefault(); close(); }
  });

  VD.booking = { open, close };
})();
