/* Allvra: loader, hero intro, stacked cards, cases gallery, smooth scroll. */
(function () {
  'use strict';
  var doc = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) { doc.classList.remove('js'); document.body.classList.remove('is-loading'); return; }
  window.__allvraReady = true;

  var gsap = window.gsap, ST = window.ScrollTrigger, Flip = window.Flip;
  gsap.registerPlugin(ST);
  if (Flip) gsap.registerPlugin(Flip);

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

  /* ---------- Hero panel shape (top-right notch for the header tools) ---------- */
  var panel = $('.hero-panel');
  function shapePanel() {
    if (!desktop.matches) { panel.style.clipPath = ''; return; }
    var rem = parseFloat(getComputedStyle(doc).fontSize);
    var w = panel.offsetWidth, h = panel.offsetHeight;
    var r = 4 * rem, ri = 3 * rem, nw = 26 * rem, nd = 6.5 * rem;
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

  /* ---------- Counter helper ---------- */
  function count(el, from, to, dur, ease) {
    var o = { v: from };
    return gsap.to(o, { v: to, duration: dur, ease: ease || 'power2.out', onUpdate: function () { el.textContent = Math.round(o.v); } });
  }

  /* ---------- Revenue card pager ---------- */
  var REV = [
    { label: 'Cost<br>Reduction', v: 35 },
    { label: 'Increased<br>Revenue', v: 20 },
    { label: 'Faster<br>Delivery', v: 48 }
  ];
  var revNum = $('[data-rev-num]'), revLabel = $('.rev-label'), revIdx = 1;
  $$('.rev-pager button').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.dataset.i;
      if (i === revIdx) return;
      revIdx = i;
      $$('.rev-pager button').forEach(function (x) { var on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); });
      gsap.timeline()
        .to(revLabel, { opacity: 0, filter: 'blur(4px)', duration: 0.25 })
        .add(function () { revLabel.innerHTML = REV[i].label; })
        .to(revLabel, { opacity: 1, filter: 'blur(0px)', duration: 0.4 });
      count(revNum, +revNum.textContent, REV[i].v, 1.1);
    });
  });

  /* ---------- Initial states ---------- */
  var heroBits = {
    canvas: $('.hero-gl'),
    nav: $$('.nav-pill'),
    tools: $$('.hero-tools .tool'),
    rail: $$('.rail-ico'),
    line: $('.rail-line'),
    railFoot: $('.rail-foot'),
    note: $$('.hero-note span'),
    btns: $$('.hero-btns .btn'),
    lines: $$('.hero-title .ln > span'),
    widgets: $$('.hero-widgets > *'),
    bars: $$('.bars i'),
    rev: $('.rev'),
    interview: $('.interview')
  };

  if (!reduce) {
    gsap.set(panel, { opacity: 0 });
    gsap.set(heroBits.canvas, { opacity: 0, scale: 1.25, filter: 'blur(28px)' });
    gsap.set([].concat(heroBits.nav, heroBits.tools, heroBits.note, heroBits.btns), { opacity: 0 });
    gsap.set(heroBits.rail, { opacity: 0, scale: 0.6 });
    gsap.set(heroBits.line, { scaleY: 0 });
    gsap.set(heroBits.railFoot, { opacity: 0, y: 20 });
    gsap.set(heroBits.lines, { yPercent: 115 });
    gsap.set(heroBits.widgets, { opacity: 0, y: 70 });
    gsap.set(heroBits.bars, { '--s': 0 });
    gsap.set(heroBits.rev, { opacity: 0, y: 70 });
    gsap.set(heroBits.interview, { opacity: 0, x: -24 });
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
    if (reduce) { revNum.textContent = REV[1].v; return; }
    var h = heroBits;
    var t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.to(panel, { opacity: 1, duration: 0.8, ease: 'power1.out' }, 0)
      .to(h.canvas, { opacity: 1, scale: 1, filter: 'blur(1.5px)', duration: 2.2, ease: 'power2.out' }, 0)
      .fromTo(h.nav, { y: -12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, stagger: 0.09 }, 0.15)
      .fromTo(h.tools, { scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.9, stagger: 0.08 }, 0.25)
      .to(h.rail.slice(0, 1), { opacity: 1, scale: 1, duration: 0.8 }, 0.2)
      .to(h.line, { scaleY: 1, duration: 0.9, ease: 'power3.inOut' }, 0.35)
      .to(h.rail.slice(1), { opacity: 1, scale: 1, duration: 0.8, stagger: 0.09 }, 0.6)
      .to(h.railFoot, { opacity: 1, y: 0, duration: 1 }, 0.3)
      .fromTo(h.btns, { filter: 'blur(8px)', scale: 0.94 }, { opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1, stagger: 0.08 }, 0.25)
      .to(h.lines, { yPercent: 0, duration: 1.3, stagger: 0.12 }, 0.3)
      .fromTo(h.note, { y: 12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, stagger: 0.12 }, 0.45)
      .to(h.widgets, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.55)
      .to(h.bars, { '--s': 1, duration: 1.1, stagger: 0.07, ease: 'power3.out' }, 0.9)
      .to(h.rev, { opacity: 1, y: 0, duration: 1.2 }, 0.65)
      .add(count(revNum, 14, REV[1].v, 2.2), 0.9)
      .to(h.interview, { opacity: 1, x: 0, duration: 1 }, 0.8);
  }

  /* ---------- Card reveals ---------- */
  var cards = $$('.card');
  function cardParts(card) {
    return {
      tag: $('.tag', card), h3: $('h3', card), p: $('p', card), img: $('.card-media > img', card),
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
    var t = gsap.timeline({ defaults: { ease: 'expo.out' } });
    t.to(c.tag, { opacity: 1, filter: 'blur(0px)', duration: 0.9 }, 0)
      .to(c.h3, { opacity: 1, filter: 'blur(0px)', duration: 1.5, ease: 'power2.out' }, 0.05)
      .to(c.p, { opacity: 1, y: 0, duration: 1.1 }, 0.45)
      .fromTo(c.img, { scale: 1.1 }, { scale: 1, duration: 1.8, ease: 'power3.out' }, 0)
      .to(c.w, { opacity: 1, rotate: 0, scale: 1, x: 0, duration: 1.4, ease: 'back.out(1.3)' }, 0.15)
      .to(c.extra, { opacity: 1, y: 0, rotate: 0, duration: 1.2, stagger: 0.1 }, 0.4)
      .to(o, {
        p: 1, duration: 2.4, ease: 'power2.out',
        onUpdate: function () {
          c.num.textContent = Math.round(o.p * target);
          c.w.style.setProperty('--p', o.p.toFixed(3));
          c.moons.forEach(function (m, k) { m.style.setProperty('--m', Math.max(0, Math.min(1, o.p * 4 - k)).toFixed(3)); });
        }
      }, 0.2);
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
      cards.forEach(function (c) { var p = cardParts(c); p.num.textContent = p.w.dataset.count; p.w.style.setProperty('--p', 1); p.moons.forEach(function (m) { m.style.setProperty('--m', 1); }); });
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
      gsap.from('.cases-info > span', { opacity: 0, y: 16, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.cases-info', start: 'top 90%', once: true } });
      var gal = $('[data-gallery]');
      gsap.set(gal, { '--capin': 0 });
      gsap.set('.cases-bar > *', { opacity: 0, filter: 'blur(8px)' });
      ST.create({ trigger: '.cases-stage', start: 'top 40%', once: true, onEnter: function () {
        gsap.to(gal, { '--capin': 1, duration: 1.2, ease: 'power2.out', delay: 0.1 });
        gsap.to('.cases-bar > *', { opacity: 1, filter: 'blur(0px)', duration: 1.1, stagger: 0.08, ease: 'power2.out', delay: 0.3 });
      } });
      mm.add('(min-width: 1024px)', function () { return casesDesktop(); });
      gsap.from('.contact-call', { scale: 0.4, opacity: 0, rotate: -40, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.contact-band', start: 'top 85%', once: true } });
    }

    initWorks();
    ST.refresh();
  }

  /* ---------- Cases, desktop: the stage pins; scrolling folds the gallery out into the full strip and back ---------- */
  var casesST = null;
  function casesDesktop() {
    var stage = $('.cases-stage'), gal = $('[data-gallery]');
    var items = $$('.g-item', gal), caps = $$('.g-cap', gal);
    var A = [], B = [];
    var isMore = items.map(function (it) { return it.classList.contains('g-more'); });
    var PROPS = 'left,top,width,height,x,opacity';

    function measure() {
      var gy = gsap.getProperty(gal, 'y');
      gsap.set(gal, { y: 0 });
      gsap.set(items, { clearProps: PROPS });
      gal.classList.remove('is-free', 'is-all');
      var sr = stage.getBoundingClientRect();
      var box = function (it) {
        var r = $('.g-img', it).getBoundingClientRect();
        return { left: r.left - sr.left, top: r.top - sr.top, width: r.width, height: r.height };
      };
      var a = items.map(box);
      gal.classList.add('is-all');
      B = items.map(box);
      gal.classList.remove('is-all');
      A = a.map(function (r, i) { return isMore[i] ? { left: B[i].left + 300, top: B[i].top, width: B[i].width, height: B[i].height } : r; });
      gal.classList.add('is-free');
      items.forEach(function (it, i) { gsap.set(it, { left: A[i].left, top: A[i].top, width: A[i].width, height: A[i].height, opacity: isMore[i] ? 0 : 1 }); });
      gsap.set(gal, { y: gy });
    }
    measure();

    var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    tl.fromTo(caps, { '--capm': 1 }, { '--capm': 0, duration: 0.15, ease: 'none' }, 0);
    items.forEach(function (it, i) {
      tl.fromTo(it, {
        left: function () { return A[i].left; }, top: function () { return A[i].top; },
        width: function () { return A[i].width; }, height: function () { return A[i].height; }, opacity: isMore[i] ? 0 : 1
      }, {
        left: function () { return B[i].left; }, top: function () { return B[i].top; },
        width: function () { return B[i].width; }, height: function () { return B[i].height; }, opacity: 1, duration: 1
      }, 0.05 + i * 0.025);
    });
    tl.to({}, { duration: 0.55 });
    var back = tl.duration();
    items.forEach(function (it, i) {
      tl.to(it, {
        left: function () { return A[i].left; }, top: function () { return A[i].top; },
        width: function () { return A[i].width; }, height: function () { return A[i].height; }, opacity: isMore[i] ? 0 : 1, duration: 1
      }, back + (items.length - 1 - i) * 0.025);
    });
    tl.to(caps, { '--capm': 1, duration: 0.2, ease: 'none' });
    tl.to({}, { duration: 0.2 });

    // the big title drifts up into place, the gallery rises as the section arrives
    var t1 = gsap.fromTo('.cases-title span', { y: function () { return window.innerHeight * 0.38; } }, {
      y: 0, ease: 'none', scrollTrigger: { trigger: stage, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true }
    });
    var t2 = gsap.fromTo(gal, { y: 220 }, { y: 0, ease: 'none', scrollTrigger: { trigger: stage, start: 'top 95%', end: 'top top', scrub: true } });

    var onRefreshInit = function () { measure(); };
    ST.addEventListener('refreshInit', onRefreshInit);
    casesST = ST.create({
      trigger: stage, start: 'top top', end: function () { return '+=' + Math.round(window.innerHeight * 1.7); },
      pin: true, scrub: 0.8, animation: tl, invalidateOnRefresh: true, anticipatePin: 1
    });

    return function () {
      ST.removeEventListener('refreshInit', onRefreshInit);
      casesST = null;
      t1.scrollTrigger && t1.scrollTrigger.kill(); t2.scrollTrigger && t2.scrollTrigger.kill();
      gal.classList.remove('is-free');
      gsap.set(items, { clearProps: PROPS });
      gsap.set(gal, { clearProps: 'transform' });
    };
  }

  /* ---------- All Works button ---------- */
  function initWorks() {
    var btn = $('[data-works]'), gal = $('[data-gallery]');
    if (!btn || !gal) return;
    var busy = false;
    btn.addEventListener('click', function () {
      // desktop: jump to the point of the pinned section where every case is laid out
      if (casesST) {
        var y = casesST.start + (casesST.end - casesST.start) * 0.47;
        if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      if (busy) return;
      var toAll = !gal.classList.contains('is-all');
      btn.setAttribute('aria-expanded', toAll);
      if (reduce || !Flip) { gal.classList.toggle('is-all', toAll); return; }
      busy = true;
      var items = $$('.g-item', gal);
      var state = Flip.getState(items);
      gal.classList.toggle('is-all', toAll);
      Flip.from(state, {
        duration: 0.9, ease: 'power3.inOut', absolute: true, stagger: 0.02,
        onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' }); },
        onLeave: function (els) { return gsap.to(els, { opacity: 0, duration: 0.3 }); },
        onComplete: function () { busy = false; ST.refresh(); }
      });
      if (lenis) lenis.resize();
    });
  }
  function boot() {
  if (reduce) {
    loader.remove();
    gsap.set('.logo-mark, .logo-word, .hdr-cta', { opacity: 1 });
    revNum.textContent = REV[1].v;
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
