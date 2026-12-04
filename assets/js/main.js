// Mobile menu, mega-menu toggles, scroll reveal, contact form
(function () {
  const header = document.querySelector('.header');
  const toggle = document.querySelector('.menu-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open);
      toggle.textContent = open ? '✕' : '☰';
    });
  }

  document.querySelectorAll('.has-mega > button').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const li = btn.parentElement;
      const isOpen = li.classList.contains('open');
      document.querySelectorAll('.has-mega.open').forEach((el) => el.classList.remove('open'));
      if (!isOpen) li.classList.add('open');
      btn.setAttribute('aria-expanded', !isOpen);
    });
  });
  document.addEventListener('click', () => {
    document.querySelectorAll('.has-mega.open').forEach((el) => el.classList.remove('open'));
  });

  // Reveal on scroll
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('visible'));
  }

  // Animated counters
  document.querySelectorAll('[data-count]').forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const decimals = (el.dataset.count.split('.')[1] || '').length;
    const run = () => {
      const start = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { run(); io.disconnect(); }
      });
      io.observe(el);
    } else {
      el.textContent = target + suffix;
    }
  });

  // Contact form (front-end only — wire to Formspree/Netlify/your backend)
  const form = document.querySelector('#contact-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      if (form.getAttribute('action')) return; // real endpoint configured
      e.preventDefault();
      form.reset();
      const ok = document.querySelector('.form-success');
      if (ok) ok.style.display = 'block';
    });
  }

  // 3D rack viewer: load Three.js only when the section is about to be seen
  const rack = document.querySelector('[data-rack3d]');
  if (rack) {
    const src = new URL('rack3d.js', document.currentScript ? document.currentScript.src : location.href).href;
    const load = () => import(src).catch((err) => { console.error(err); rack.classList.add('rack3d--error'); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { io.disconnect(); load(); }
      }, { rootMargin: '600px 0px' });
      io.observe(rack);
    } else load();
  }

  const year = document.querySelector('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
