/* Allvra: loader, hero intro, stacked cards, work carousel, smooth scroll. */
(function () {
  'use strict';
  var doc = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { doc.classList.remove('js'); document.body.classList.remove('is-loading'); return; }
  window.__allvraReady = true;

  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desktop = window.matchMedia('(min-width: 1024px)');

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(120, 16); // during the loader a hiccup pauses the animation instead of skipping it
    lenis.stop();
  }
  function scrollToEl(el) {
    if (lenis) lenis.scrollTo(el, { duration: 1.4 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.getElementById(id.slice(1));
      if (!t) return;
      e.preventDefault();
      scrollToEl(t);
      if (id === '#main') t.setAttribute('tabindex', '-1'), t.focus({ preventScroll: true });
    });
  });

  /* ---------- Hero panel shape (top-right notch for the Contact button) ---------- */
  var panel = $('.hero-panel');
  function shapePanel() {
    if (!desktop.matches) { panel.style.clipPath = ''; return; }
    var rem = parseFloat(getComputedStyle(doc).fontSize);
    var w = panel.offsetWidth, h = panel.offsetHeight;
    var r = 4 * rem, ri = 3 * rem, nw = 16.5 * rem, nd = 6.5 * rem;
    var x1 = w - nw;
    var d = 'M' + r + ',0 H' + (x1 - ri) +
      ' A' + ri + ',' + ri + ' 0 0 1 ' + x1 + ',' + ri +
      ' V' + (nd - ri) +
      ' A' + ri + ',' + ri + ' 0 0 0 ' + (x1 + ri) + ',' + nd +
      ' H' + (w - r) +
      ' A' + r + ',' + r + ' 0 0 1 ' + w + ',' + (nd + r) +
      ' V' + (h - r) +
      ' A' + r + ',' + r + ' 0 0 1 ' + (w - r) + ',' + h +
      ' H' + r +
      ' A' + r + ',' + r + ' 0 0 1 0,' + (h - r) +
      ' V' + r +
      ' A' + r + ',' + r + ' 0 0 1 ' + r + ',0 Z';
    panel.style.clipPath = "path('" + d + "')";
    panel.style.borderRadius = '0';
  }
  shapePanel();
  window.addEventListener('resize', shapePanel);

  /* ---------- Service card: 01 / 02 / 03 tabs, auto-rotating every 4s ---------- */
  var REV = [
    { label: 'IT Support', big: 'Unlimited', sub: 'Helpdesk tickets, one flat price' },
    { label: 'Cybersecurity', big: '24/7', sub: 'Monitoring and protection' },
    { label: 'AI Automations', big: 'Hours', sub: 'Saved every week' }
  ];
  var revCard = $('[data-rev]'), revNum = $('[data-rev-num]'), revLabel = $('.rev-label'), revSub = $('.rev-sub');
  var revBody = $('.rev-body'), revTabs = $$('.rev-pager button'), revIdx = 0, revTimer = 0, revHold = false;
  function fitRev() { // shrink the big word only if it would overflow the card
    revNum.style.fontSize = '';
    var box = revNum.parentNode.clientWidth, w = revNum.scrollWidth;
    if (w > box) revNum.style.fontSize = (parseFloat(getComputedStyle(revNum).fontSize) * box / w * 0.98).toFixed(1) + 'px';
  }
  function showRev(i, focus) {
    if (i === revIdx) return;
    revIdx = i;
    revTabs.forEach(function (x, k) {
      var on = k === i;
      x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    });
    if (focus) revTabs[i].focus();
    revBody.setAttribute('aria-labelledby', revTabs[i].id);
    var parts = [revLabel, revNum.parentNode, revSub];
    function swap() { revLabel.textContent = REV[i].label; revNum.textContent = REV[i].big; revSub.textContent = REV[i].sub; fitRev(); }
    if (reduce) { swap(); return; }
    gsap.timeline()
      .to(parts, { opacity: 0, filter: 'blur(4px)', duration: 0.25, stagger: 0.03 })
      .add(swap)
      .to(parts, { opacity: 1, filter: 'blur(0px)', duration: 0.4, stagger: 0.04, clearProps: 'filter' });
  }
  function revRestart() {
    clearInterval(revTimer);
    if (reduce) return; // no auto-rotation with reduced motion
    revTimer = setInterval(function () { if (!revHold && !document.hidden) showRev((revIdx + 1) % REV.length); }, 4000);
  }
  revTabs.forEach(function (b, k) {
    b.addEventListener('click', function () { showRev(k); revRestart(); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); showRev((revIdx + d + REV.length) % REV.length, true); revRestart();
    });
  });
  // pause while the visitor is pointing at or tabbing through the card
  revCard.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') revHold = true; });
  revCard.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') revHold = false; });
  revCard.addEventListener('focusin', function () { revHold = true; });
  revCard.addEventListener('focusout', function () { revHold = false; });
  window.addEventListener('resize', fitRev);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRev);
  fitRev();

  /* ---------- Initial states ---------- */
  var heroBits = {
    canvas: $('.hero-gl'),
    nav: $$('.nav-pill'),
    rail: $$('.rail-ico'),
    line: $('.rail-line'),
    railFoot: $('.rail-foot'),
    btns: $$('.hero-btns .btn'),
    lines: $$('.hero-title .ln > span'),
    rev: $('.rev')
  };

  if (!reduce) {
    gsap.set(panel, { opacity: 0 });
    gsap.set(heroBits.canvas, { opacity: 0, scale: 1.25, filter: 'blur(28px)' });
    gsap.set([].concat(heroBits.nav, heroBits.btns), { opacity: 0 });
    gsap.set(heroBits.rail, { opacity: 0, scale: 0.6 });
    gsap.set(heroBits.line, { scaleY: 0 });
    gsap.set(heroBits.railFoot, { opacity: 0, y: 20 });
    gsap.set(heroBits.lines, { yPercent: 115 });
    gsap.set(heroBits.rev, { opacity: 0, y: 70 });
  }

  /* ---------- Loader ---------- */
  var loader = $('.loader');
  var prepped = false;
  function prepSite() { // heavy setup, run while the loader is still and covering the page
    if (prepped) return;
    prepped = true;
    document.body.classList.remove('is-loading');
    initScroll();
  }
  function startSite() {
    prepSite();
    if (lenis) { gsap.ticker.lagSmoothing(0); lenis.start(); }
    heroIntro();
    window.dispatchEvent(new Event('allvra:start'));
  }
  // play the loader once the 3D hero has finished its startup work and the font is in, so nothing interrupts it
  function whenReady(cb) {
    var done = false, gl = !!window.__allvraGL, fonts = false;
    function go() { if (done) return; done = true; requestAnimationFrame(function () { requestAnimationFrame(cb); }); }
    function check() { if (gl && fonts) go(); }
    window.addEventListener('allvra:gl', function () { gl = true; check(); });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { fonts = true; check(); });
    setTimeout(go, 1400);
  }

  /* ---------- Hero intro ---------- */
  function heroIntro() {
    if (reduce) { revRestart(); return; }
    var h = heroBits;
    var t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.to(panel, { opacity: 1, duration: 0.8, ease: 'power1.out' }, 0)
      .to(h.canvas, { opacity: 1, scale: 1, filter: 'blur(0px)', clearProps: 'filter', duration: 2.2, ease: 'power2.out' }, 0)
      .fromTo(h.nav, { y: -12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, stagger: 0.09 }, 0.15)
      .to(h.rail.slice(0, 1), { opacity: 1, scale: 1, duration: 0.8 }, 0.2)
      .to(h.line, { scaleY: 1, duration: 0.9, ease: 'power3.inOut' }, 0.35)
      .to(h.rail.slice(1), { opacity: 1, scale: 1, duration: 0.8, stagger: 0.09 }, 0.6)
      .to(h.railFoot, { opacity: 1, y: 0, duration: 1 }, 0.3)
      .fromTo(h.btns, { filter: 'blur(8px)', scale: 0.94 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1, stagger: 0.08 }, 0.25)
      .to(h.lines, { yPercent: 0, duration: 1.3, stagger: 0.12 }, 0.3)
      .to(h.rev, { opacity: 1, y: 0, duration: 1.2 }, 0.65)
      .add(revRestart, 1.2);
  }

  /* ---------- Card reveals ---------- */
  var cards = $$('.card');
  function cardParts(card) {
    return {
      tag: $('.tag', card), h3: $('h3', card), p: $('p', card), img: $('.card-media > img, .card-media > video', card),
      w: $('[data-count]', card), num: $('[data-num]', card), extra: $$('.w-boost, .w-team, .media-tools', card),
      moons: $$('.moons i', card)
    };
  }
  function prepCard(card) {
    var c = cardParts(card);
    gsap.set(c.tag, { opacity: 0, filter: 'blur(6px)' });
    gsap.set(c.h3, { opacity: 0.18, filter: 'blur(5px)' });
    gsap.set(c.p, { opacity: 0, y: 12 });
    gsap.set(c.w, { opacity: 0, rotate: -12, scale: 0.86, x: -30, '--p': 0 });
    gsap.set(c.extra, { opacity: 0, y: 24, rotate: 5 });
    if (c.moons.length) gsap.set(c.moons, { '--m': 0 });
  }
  function revealCard(card) {
    if (card.dataset.shown) return;
    card.dataset.shown = '1';
    var c = cardParts(card), target = +c.w.dataset.count, o = { p: 0 };
    if (c.w.hasAttribute('data-inf')) { c.w.dataset.revealed = '1'; c.w.dispatchEvent(new Event('ring:reveal')); }
    var t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.to(c.tag, { opacity: 1, filter: 'blur(0px)', duration: 0.9 }, 0)
      .to(c.h3, { opacity: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power2.out' }, 0.05)
      .to(c.p, { opacity: 1, y: 0, duration: 1.1 }, 0.45)
      .fromTo(c.img, { scale: 1.1 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0)
      .to(c.w, { opacity: 1, rotate: 0, scale: 1, x: 0, duration: 1.4, ease: 'back.out(1.3)' }, 0.15)
      .to(c.extra, { opacity: 1, y: 0, rotate: 0, duration: 1.2, stagger: 0.1 }, 0.4)
      .to(o, { // the unlimited badge skips this and runs its own counter (initInfRing)
        p: 1, duration: 2.4, ease: 'power2.out',
        onUpdate: function () {
          if (c.w.hasAttribute('data-inf')) return;
          if (c.num) c.num.textContent = Math.round(o.p * target);
          c.w.style.setProperty('--p', o.p.toFixed(3));
          c.moons.forEach(function (m, k) { m.style.setProperty('--m', Math.max(0, Math.min(1, o.p * 4 - k)).toFixed(3)); });
        }
      }, 0.2);
  }

  /* ---------- Unlimited-tickets badge: 0 → 999 while the ring closes, then ∞ ---------- */
  function initInfRing() {
    var w = $('.w-ring[data-inf]');
    if (!w) return;
    var num = $('.ring-num', w), inf = $('.ring-inf', w);
    function finish() { w.style.setProperty('--p', 1); w.classList.add('is-inf'); }
    if (reduce || !('IntersectionObserver' in window)) { finish(); return; }
    var seen = false, started = false;
    function go() { // runs once the badge is in view and its card has revealed
      if (started || !seen || !w.dataset.revealed) return;
      started = true;
      var o = { p: 0 };
      gsap.timeline({ delay: 0.45 })
        .to(o, {
          p: 1, duration: 1.75, ease: 'power1.inOut',
          onUpdate: function () {
            w.style.setProperty('--p', o.p.toFixed(4));
            num.textContent = Math.min(999, Math.round(Math.pow(1000, o.p) - 1)); // speeds up: 0 → 10 → 50 → 100 → 500 → 999
          }
        })
        .to(num, { opacity: 0, scale: 0.7, duration: 0.18, ease: 'power2.in' })
        .fromTo(inf, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(2)', onComplete: function () { w.classList.add('is-inf'); gsap.set([num, inf], { clearProps: 'all' }); } }, '-=0.05');
    }
    w.addEventListener('ring:reveal', go);
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      seen = true; go();
    }, { threshold: 0.6 });
    io.observe($('.w-ring-c', w));
  }

  /* ---------- Scroll-driven sections ---------- */
  function initScroll() {
    // headings with line masks
    $$('.adv-title, .contact-title').forEach(function (el) {
      var lines = $$('.ln > span', el);
      if (reduce) return;
      gsap.set(lines, { yPercent: 115 });
      ST.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () {
        gsap.to(lines, { yPercent: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out' });
      } });
    });
    if (!reduce) {
      var advBtns = $$('.adv-btns .btn');
      gsap.set(advBtns, { opacity: 0, filter: 'blur(8px)' });
      ST.create({ trigger: '.adv-btns', start: 'top 92%', once: true, onEnter: function () {
        gsap.to(advBtns, { opacity: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.1, ease: 'power2.out', delay: 0.25 });
      } });
      cards.forEach(prepCard);
    } else {
      cards.forEach(function (c) { var p = cardParts(c); if (p.num) p.num.textContent = p.w.dataset.count; p.w.style.setProperty('--p', 1); p.moons.forEach(function (m) { m.style.setProperty('--m', 1); }); });
    }

    var mm = gsap.matchMedia();

    // Desktop: pin the section and stack the cards over each other
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', function () {
      doc.classList.add('has-pin');
      var stage = $('.adv-stage'), stack = $('.stack');
      var below = function () { return window.innerHeight - stack.offsetTop + 40; };
      gsap.set(cards[1], { y: below });
      gsap.set(cards[2], { y: below });
      var tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.to(cards[1], { y: 0, duration: 1 })
        .to(cards[0], { scale: 0.955, y: -36, duration: 1 }, '<')
        .to({}, { duration: 0.25 })
        .to(cards[2], { y: 0, duration: 1 })
        .to(cards[1], { scale: 0.955, y: -36, duration: 1 }, '<')
        .to(cards[0], { scale: 0.91, y: -70, duration: 1 }, '<')
        .to({}, { duration: 0.35 });
      ST.create({
        trigger: stage, start: 'top top', end: function () { return '+=' + Math.round(window.innerHeight * 2.3); },
        pin: true, scrub: 0.8, animation: tl, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: function (self) {
          if (self.progress > 0.3) revealCard(cards[1]);
          if (self.progress > 0.76) revealCard(cards[2]);
        }
      });
      ST.create({ trigger: cards[0], start: 'top 82%', once: true, onEnter: function () { revealCard(cards[0]); } });
      return function () { doc.classList.remove('has-pin'); gsap.set(cards, { clearProps: 'transform' }); };
    });

    // Tablet / phone: cards stick and reveal one by one
    mm.add('(max-width: 1023px), (prefers-reduced-motion: reduce)', function () {
      if (reduce) return;
      cards.forEach(function (c) { ST.create({ trigger: c, start: 'top 80%', once: true, onEnter: function () { revealCard(c); } }); });
    });

    // Cases
    if (!reduce) {
      gsap.set('.cases-bar > *', { opacity: 0, filter: 'blur(8px)' });
      ST.create({ trigger: '.cases-stage', start: 'top 40%', once: true, onEnter: function () {
        gsap.to('.cases-bar > *', { opacity: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.08, ease: 'power2.out', delay: 0.3 });
      } });
      mm.add('(min-width: 1024px)', function () { return casesDesktop(); });
      gsap.from('.contact-call', { scale: 0.4, opacity: 0, rotate: -40, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.contact-band', start: 'top 85%', once: true } });
    }

    initInfRing();
    initCarousel();
    initWorks();
    ST.refresh();
  }

  /* ---------- Our Work, desktop: the big title drifts up into place ---------- */
  function casesDesktop() {
    var stage = $('.cases-stage');
    var t1 = gsap.fromTo('.cases-title span', { y: function () { return window.innerHeight * 0.38; } }, {
      y: 0, ease: 'none', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true }
    });
    return function () {
      t1.scrollTrigger && t1.scrollTrigger.kill();
      gsap.set('.cases-title span', { clearProps: 'transform' });
    };
  }

  /* ---------- Our Work: 3D curved carousel ----------
     Cards sit on the inside of a cylinder: x = R·sin(a), z = R·(1 − cos a), each turned to face the middle.
     `st.p` is the (unbounded) position in cards; every card's offset from it is wrapped, so the loop never jumps. */
  function initCarousel() {
    var root = $('[data-carousel]');
    if (!root) return;
    var view = $('.car-view', root), cards = $$('.car-card', root), prog = $('.car-progress', root);
    var prevBtn = $('[data-car-prev]', root), nextBtn = $('[data-car-next]', root), N = cards.length;
    function wrap(v, n) { return ((v % n) + n) % n; }

    if (reduce) { // flat row: native sideways scroll, arrows step one card
      root.classList.add('is-flat');
      var stepBy = function (d) { view.scrollBy({ left: d * (cards[0].offsetWidth + 16) }); };
      var upd = function () { var m = view.scrollWidth - view.clientWidth; prog.style.setProperty('--pp', m > 0 ? (view.scrollLeft / m * (N - 1)).toFixed(3) : 0); };
      prevBtn.addEventListener('click', function () { stepBy(-1); });
      nextBtn.addEventListener('click', function () { stepBy(1); });
      view.addEventListener('scroll', upd, { passive: true });
      upd();
      return;
    }

    var st = { p: 0 }, W = 240, G = 16, R = 800, STEP = 17, VIS = 5, tween = null;
    function layout() {
      var vw = view.clientWidth;
      VIS = vw >= 1024 ? 5 : vw >= 640 ? 3 : 1.35;    // cards in view: desktop, tablet, phone
      STEP = vw >= 1024 ? 17 : vw >= 640 ? 21 : 26;   // degrees between neighbouring cards
      G = Math.max(12, vw * 0.012);
      W = Math.min(360, vw / (VIS + 0.5) - G);
      root.style.setProperty('--cw', W.toFixed(1) + 'px');
      root.style.setProperty('--ch', (W * 0.82).toFixed(1) + 'px');
      R = (W + G) / (2 * Math.sin(STEP * Math.PI / 360));
      render();
    }
    function render() {
      var a = STEP * Math.PI / 180, lim = VIS / 2 + 1.2;
      for (var i = 0; i < N; i++) {
        var o = wrap(i - st.p + N / 2, N) - N / 2, ao = Math.abs(o);
        var op = ao >= lim ? 0 : ao > lim - 0.8 ? (lim - ao) / 0.8 : 1;
        cards[i].style.transform = 'translate3d(' + (R * Math.sin(o * a)).toFixed(1) + 'px,0,' + (R * (1 - Math.cos(o * a))).toFixed(1) + 'px) rotateY(' + (-o * STEP).toFixed(2) + 'deg)';
        cards[i].style.opacity = op.toFixed(3);
        cards[i].style.visibility = op ? '' : 'hidden';
      }
      prog.style.setProperty('--pp', wrap(st.p, N).toFixed(3));
    }
    function go(target, dur, ease) {
      if (tween) tween.kill();
      tween = gsap.to(st, { p: target, duration: dur || 0.9, ease: ease || 'power3.inOut', onUpdate: render });
    }

    // auto-advance every 3s, paused on hover, while dragging, off screen or in a hidden tab
    var hover = false, inView = false, timer = 0, drag = null;
    function tick() { if (!hover && !drag && inView && !document.hidden) go(Math.round(st.p) + 1); }
    function restart() { clearInterval(timer); timer = setInterval(tick, 3000); }
    view.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    view.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
    new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: 0.3 }).observe(view);

    prevBtn.addEventListener('click', function () { go(Math.round(st.p) - 1); restart(); });
    nextBtn.addEventListener('click', function () { go(Math.round(st.p) + 1); restart(); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(st.p) + (e.key === 'ArrowLeft' ? -1 : 1)); restart(); }
    });

    // drag with the mouse, swipe on touch (vertical swipes still scroll the page)
    view.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      drag = { x: e.clientX, y: e.clientY, p: st.p, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId };
    });
    view.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        if (e.pointerType !== 'mouse' && Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; return; }
        drag.moved = true;
        if (tween) tween.kill();
        drag.p = st.p; drag.x = e.clientX; dx = 0;
        view.setPointerCapture(e.pointerId);
        view.classList.add('is-drag');
      }
      var now = performance.now();
      drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.lt);
      drag.lx = e.clientX; drag.lt = now;
      st.p = drag.p - dx / (W + G);
      render();
    });
    function endDrag() {
      if (!drag) return;
      if (drag.moved) {
        var fling = Math.max(-2, Math.min(2, -drag.v * 160 / (W + G)));
        go(Math.round(st.p + fling), 0.7, 'power3.out');
        restart();
      }
      drag = null;
      view.classList.remove('is-drag');
    }
    view.addEventListener('pointerup', endDrag);
    view.addEventListener('pointercancel', endDrag);
    view.addEventListener('lostpointercapture', endDrag);

    var raf = 0;
    window.addEventListener('resize', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); });
    layout();
    restart();
  }

  /* ---------- All Works button: every case is already shown, so it brings the gallery into view ---------- */
  function initWorks() {
    var btn = $('[data-works]'), stage = $('.cases-stage');
    if (!btn || !stage) return;
    btn.addEventListener('click', function () { scrollToEl(stage); });
  }
  function boot() {
  if (reduce) {
    loader.remove();
    gsap.set('.logo-mark, .logo-word, .hdr-cta', { opacity: 1 });
    startSite();
  } else {
    var chars = $$('.loader-word span');
    var lm = $$('.lm'), gap = $('.lm-gap');
    // the mark is drawn as one continuous pen stroke: [mask, where it starts, its length] along the pen's path
    var segs = [[lm[0], 0, 366.3], [lm[1], 343, 297], [lm[2], 617, 336.3], [lm[3], 905, 193.2], [lm[4], 1038, 193.2]];
    var pen = { d: 18 };
    var paint = function () {
      for (var i = 0; i < segs.length; i++) {
        var f = Math.min(1, Math.max(0, (pen.d - segs[i][1]) / segs[i][2]));
        segs[i][0].setAttribute('stroke-dashoffset', (1 - f).toFixed(4));
      }
      gap.style.opacity = 1 - Math.min(1, Math.max(0, (pen.d - 700) / 260));
    };
    var tl = gsap.timeline({ paused: true });
    tl.to(pen, { d: 1193, duration: 1.5, ease: 'sine.inOut', onUpdate: paint,
        onComplete: function () { segs.forEach(function (sg) { sg[0].setAttribute('stroke-dashoffset', 0); }); } }, 0.05)
      .to('.loader-mark', { scale: 1.03, duration: 0.3, ease: 'sine.out' }, 1.5)
      .to('.loader-mark', { scale: 1, duration: 0.45, ease: 'sine.inOut' }, 1.8)
      .to(chars, { opacity: 1, duration: 0.5, stagger: 0.07, ease: 'sine.out' }, 1.45)
      .add(prepSite, 2.35)
      // exit: the logo lifts away and the page shows through
      .to('.loader-logo', { opacity: 0, y: -14, filter: 'blur(5px)', duration: 0.45, ease: 'sine.in' }, 2.5)
      .to(loader, { opacity: 0, duration: 0.55, ease: 'sine.inOut' }, 2.65)
      .add(startSite, 2.6)
      .fromTo('.logo-mark', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'expo.out' }, 2.7)
      .fromTo('.logo-word', { opacity: 0, x: -24, filter: 'blur(8px)' }, { opacity: 1, x: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out' }, 2.75)
      .fromTo('.hdr-cta', { opacity: 0, filter: 'blur(8px)', scale: 0.92 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1, ease: 'expo.out' }, 2.8)
      .add(function () { loader.remove(); }, 3.25);
    whenReady(function () { tl.play(); });
  }
  }
  boot();
})();
