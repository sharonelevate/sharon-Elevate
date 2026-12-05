(() => {
  'use strict';
  const cfg = window.SE_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* year */
  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));

  /* email links follow config */
  $$('[data-email]').forEach((a) => { if (cfg.email) { a.href = 'mailto:' + cfg.email; a.textContent = cfg.email; } });

  /* mobile menu */
  const btn = $('.menu-btn'), nav = $('#nav');
  if (btn && nav) {
    const set = (open) => {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => set(!nav.classList.contains('open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width: 901px)').addEventListener('change', () => set(false));
  }

  /* reveal on scroll */
  const targets = $$('.reveal, .global');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((t, i) => { t.style.transitionDelay = (i % 3) * 70 + 'ms'; io.observe(t); });
  } else targets.forEach((t) => t.classList.add('in'));

  /* portfolio filters */
  const chips = $$('.chip[data-filter]');
  if (chips.length) {
    const cards = $$('.proj');
    const apply = (f) => {
      chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
      cards.forEach((c) => { c.hidden = !(f === 'All' || c.dataset.category === f); });
      const n = cards.filter((c) => !c.hidden).length;
      const live = $('#filter-live'); if (live) live.textContent = n + (n === 1 ? ' project shown' : ' projects shown');
    };
    chips.forEach((c) => c.addEventListener('click', () => apply(c.dataset.filter)));
  }

  /* testimonial slider */
  const slider = $('.testi');
  if (slider) {
    const slides = $$('.quote', slider), count = $('.testi-count', slider);
    let i = 0, timer;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('active', k === i));
      if (count) count.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    };
    const pv = $('.prev', slider), nx = $('.next', slider);
    pv && pv.addEventListener('click', () => { show(i - 1); stop(); });
    nx && nx.addEventListener('click', () => { show(i + 1); stop(); });
    const stop = () => clearInterval(timer);
    show(0);
    if (!reduce && slides.length > 1) { timer = setInterval(() => show(i + 1), 8000); slider.addEventListener('focusin', stop); slider.addEventListener('mouseenter', stop); }
  }

  /* forms (contact + testimonial feedback) */
  const setupForm = (form, { rules, endpoint, kind, label, okMsg }) => {
    const status = $('.status', form), submit = $('button[type=submit]', form);
    const say = (k, html) => { status.className = 'status show ' + k; status.innerHTML = html; status.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); };
    const val = (el) => (el.type === 'checkbox' ? el.checked : el.value);
    const check = (name) => {
      const el = form.elements[name], f = el.closest('.field'), msg = rules[name](val(el));
      f.classList.toggle('invalid', !!msg); $('.err', f).textContent = msg; el.setAttribute('aria-invalid', !!msg);
      return !msg;
    };
    Object.keys(rules).forEach((n) => { const el = form.elements[n]; el.addEventListener('blur', () => check(n)); el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => el.closest('.field').classList.contains('invalid') && check(n)); });
    let sending = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      const ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) { say('bad', 'Please fix the highlighted fields and try again.'); const bad = $('.invalid input, .invalid select, .invalid textarea', form); bad && bad.focus(); return; }
      if (form.elements.company_site.value) return; // honeypot
      const data = Object.fromEntries(new FormData(form).entries()); delete data.company_site; data._form = kind;
      if (!endpoint) {
        const body = encodeURIComponent(Object.entries(data).filter(([k]) => k !== '_form').map(([k, v]) => `${k}: ${v || '-'}`).join('\n'));
        const mail = cfg.email ? ` You can <a href="mailto:${cfg.email}?subject=${encodeURIComponent(label)}&body=${body}">send it by email instead</a>.` : '';
        say('info', '<strong>Not sent.</strong> This form is not connected to a backend yet, so nothing has been submitted.' + mail);
        return;
      }
      sending = true; submit.disabled = true; const idle = submit.textContent; submit.textContent = 'Sending…';
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        form.reset(); say('ok', okMsg); submit.textContent = 'Sent'; // stays disabled to prevent duplicates; reload to send another
      } catch (err) {
        sending = false; submit.disabled = false; submit.textContent = idle;
        say('bad', 'Sorry, something went wrong and your message was not sent. Please try again' + (cfg.email ? ` or email <a href="mailto:${cfg.email}">${cfg.email}</a>.` : '.'));
      }
    });
    return form;
  };
  const text = (min, msg) => (v) => (v.trim().length >= min ? '' : msg);

  const inquiry = $('#inquiry');
  if (inquiry) {
    const params = new URLSearchParams(location.search);
    if (params.get('service')) { const sel = inquiry.elements.service; [...sel.options].forEach((o) => { if (o.text === params.get('service')) sel.value = o.value || o.text; }); }
    setupForm(inquiry, {
      kind: 'contact', label: 'Project enquiry', endpoint: cfg.formEndpoint,
      okMsg: '<strong>Thank you.</strong> Your enquiry has been sent. We will be in touch soon.',
      rules: { name: text(2, 'Please enter your full name.'), email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'), service: (v) => (v ? '' : 'Please choose a service.'), message: text(20, 'Please describe your project in at least 20 characters.') }
    });
  }
  const feedback = $('#feedback');
  if (feedback) setupForm(feedback, {
    kind: 'testimonial', label: 'Client feedback', endpoint: cfg.testimonialEndpoint || cfg.formEndpoint,
    okMsg: '<strong>Thank you for your feedback.</strong> It has been sent to our team. Nothing is published without your permission and our review.',
    rules: { name: text(2, 'Please enter your full name.'), testimonial: text(20, 'Please write at least 20 characters.'), permission: (v) => (v ? '' : 'Please confirm whether we may publish your feedback, or leave this form and email us instead.') }
  });

  /* portfolio filters: remember choice in the URL */
  const initial = new URLSearchParams(location.search).get('category');
  if (initial) { const c = $$('.chip[data-filter]').find((x) => x.dataset.filter === initial); c && c.click(); }

  /* project gallery lightbox */
  const lb = $('.lightbox');
  if (lb) {
    const items = $$('.gal-item'), img = $('img', lb), cap = $('figcaption', lb);
    let cur = 0;
    const show = (n) => { cur = (n + items.length) % items.length; img.src = items[cur].dataset.full; img.alt = items[cur].dataset.alt; cap.textContent = (cur + 1) + ' / ' + items.length; };
    items.forEach((it, i) => it.addEventListener('click', () => { show(i); lb.showModal(); }));
    $('.lb-close', lb).addEventListener('click', () => lb.close());
    $('.lb-prev', lb).addEventListener('click', () => show(cur - 1));
    $('.lb-next', lb).addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  }

  /* WhatsApp */
  $$('[data-whatsapp]').forEach((a) => {
    if (cfg.whatsapp) { a.href = 'https://wa.me/' + cfg.whatsapp.replace(/\D/g, ''); a.target = '_blank'; a.rel = 'noopener'; }
    else a.addEventListener('click', (e) => { e.preventDefault(); const s = $('#form-status'); if (s) { s.className = 'status show info'; s.textContent = 'WhatsApp is not set up yet. Please use the form or email instead.'; } });
  });
})();
