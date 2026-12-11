/* =========================================================
   main.js — interaksi & animasi bersama semua halaman
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function init() {
    if (window.feather) window.feather.replace();

    setupSplitText();
    setupReveal();
    setupScroll();
    setupPageTransitions();
    setupTilt();
    setupLightbox();
    setupSectionDots();
    setupSmoothButtons();
  }

  /* ---------- Teks terpecah per huruf ---------- */
  function setupSplitText() {
    $$('[data-split]').forEach(function (el) {
      var text = el.textContent.trim();
      var base = parseInt(el.getAttribute('data-split-delay') || '0', 10);
      el.setAttribute('aria-label', text);
      el.style.setProperty('--base', base + 'ms');
      el.textContent = '';
      var i = 0;
      text.split(/(\s+)/).forEach(function (part) {
        if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
        var word = document.createElement('span');
        word.className = 'split-word';
        word.setAttribute('aria-hidden', 'true');
        part.split('').forEach(function (ch) {
          var s = document.createElement('span');
          s.className = 'split-char';
          s.style.setProperty('--i', i++);
          s.textContent = ch;
          word.appendChild(s);
        });
        el.appendChild(word);
      });
    });
  }

  /* ---------- Muncul saat di-scroll ---------- */
  function setupReveal() {
    // Anak dari [data-stagger] otomatis dapat jeda berurutan
    $$('[data-stagger]').forEach(function (parent) {
      var step = parseFloat(parent.getAttribute('data-stagger')) || 0.12;
      var type = parent.getAttribute('data-stagger-type') || '';
      Array.prototype.forEach.call(parent.children, function (child, idx) {
        if (!child.hasAttribute('data-reveal')) child.setAttribute('data-reveal', type);
        child.style.setProperty('--d', (idx * step).toFixed(2) + 's');
      });
    });

    var items = $$('[data-reveal]');
    if (!items.length) return;

    function show(el) {
      el.classList.add('in');
      // setelah selesai, lepas atribut supaya hover/transform asli elemen tidak terganggu
      setTimeout(function () {
        el.removeAttribute('data-reveal');
        el.classList.remove('in');
        el.style.removeProperty('--d');
      }, 2200);
    }

    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Navbar, progress bar, parallax, tombol ke atas ---------- */
  function setupScroll() {
    var nav = $('.site-nav');
    var bar = $('.scroll-progress');
    var toTop = $('.to-top');
    var parallax = $$('[data-parallax]');
    var ticking = false;

    function update() {
      var y = window.scrollY || window.pageYOffset;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (nav) nav.classList.toggle('scrolled', y > 40);
      if (bar) bar.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      if (toTop) toTop.classList.toggle('show', y > 600);
      if (!reduceMotion) {
        parallax.forEach(function (el) {
          var speed = parseFloat(el.getAttribute('data-parallax')) || 0.2;
          el.style.transform = 'translate3d(0,' + (y * speed).toFixed(1) + 'px,0)';
        });
      }
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();

    if (toTop) toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Transisi halus antar halaman ---------- */
  function setupPageTransitions() {
    if (reduceMotion) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      if (a.origin !== location.origin && location.protocol !== 'file:') return;
      if (!/\.html?(\?|#|$)/i.test(href)) return;
      if (a.pathname === location.pathname && a.hash) return;
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(function () { location.href = a.href; }, 280);
    });
    // saat tombol Back (bfcache) kembali ke halaman ini
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) document.body.classList.remove('is-leaving');
    });
  }

  /* ---------- Efek miring 3D mengikuti kursor ---------- */
  function setupTilt() {
    if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
    $$('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 8;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = 'transform .08s linear';
        el.style.transform = 'perspective(900px) rotateY(' + (px * max).toFixed(2) + 'deg) rotateX(' + (-py * max).toFixed(2) + 'deg) translateY(-6px)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1)';
        el.style.transform = '';
      });
    });
  }

  /* ---------- Lightbox foto ---------- */
  function setupLightbox() {
    var imgs = $$('[data-lightbox]');
    if (!imgs.length) return;

    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Pratinjau foto');
    box.innerHTML = '<button class="lb-close" aria-label="Tutup">&times;</button><img alt=""><p></p>';
    document.body.appendChild(box);
    var bigImg = $('img', box), cap = $('p', box);

    function open(src, alt) {
      bigImg.src = src; bigImg.alt = alt || '';
      cap.textContent = alt || '';
      box.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      box.classList.remove('open');
      document.body.style.overflow = '';
    }

    imgs.forEach(function (img) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () { open(img.currentSrc || img.src, img.alt); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); img.click(); }
      });
    });
    box.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ---------- Titik navigasi section (halaman Food) ---------- */
  function setupSectionDots() {
    var wrap = $('.section-dots');
    if (!wrap) return;
    var links = $$('a', wrap);
    var targets = links.map(function (a) { return $(a.getAttribute('href')); });
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var idx = targets.indexOf(e.target);
          links.forEach(function (a, i) { a.classList.toggle('active', i === idx); });
        }
      });
    }, { threshold: 0.55 });
    targets.forEach(function (t) { if (t) io.observe(t); });
    // titik hanya tampil setelah melewati hero
    var hero = $('.food-hero');
    if (hero) {
      var vis = new IntersectionObserver(function (en) {
        wrap.classList.toggle('show', !en[0].isIntersecting);
      }, { threshold: 0.4 });
      vis.observe(hero);
    }
  }

  /* ---------- Tombol panah "lanjut" ---------- */
  function setupSmoothButtons() {
    $$('[data-scroll-to]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        var t = $(btn.getAttribute('data-scroll-to'));
        if (t) { e.preventDefault(); t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); }
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
