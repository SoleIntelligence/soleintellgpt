/* CodeWire micro-motion. Shared by both apps; pure progressive enhancement.
   Count-ups, payment ticker, hero parallax, carousel depth, progress fills, press haptics.
   Everything is skipped when the person prefers reduced motion. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) { document.documentElement.classList.add('no-motion'); return; }
  document.documentElement.classList.add('motion');
  const ease = t => 1 - Math.pow(1 - t, 3);

  // ---- number count-ups --------------------------------------------------
  // Animates the first number inside an element, keeping its prefix, suffix, commas and decimals.
  const last = new Map();
  function countUp(el, key, dur = 700) {
    const node = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.textContent));
    if (!node || node.__counting) return;
    const raw = node.textContent;
    const m = raw.match(/-?[\d,]*\.?\d+/);
    if (!m) return;
    const str = m[0], to = parseFloat(str.replace(/,/g, ''));
    const decimals = (str.split('.')[1] || '').length, commas = str.includes(',');
    const from = key && last.has(key) ? last.get(key) : 0;
    if (key) last.set(key, to);
    if (from === to) return;
    const fmt = v => {
      let s = v.toFixed(decimals);
      if (commas) { const [i, d] = s.split('.'); s = Number(i).toLocaleString('en-US') + (d ? '.' + d : ''); }
      return raw.slice(0, m.index) + s + raw.slice(m.index + str.length);
    };
    node.__counting = true;
    const t0 = performance.now();
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      node.textContent = fmt(from + (to - from) * ease(p));
      if (p < 1) requestAnimationFrame(step);
      else { node.textContent = raw; node.__counting = false; }
    })(t0);
    if (key && from !== 0) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }

  const COUNT = [
    ['.score', null, 900], ['.tile b', null, 800], ['.result .code', null, 500]
  ];
  function scanCounts(root) {
    COUNT.forEach(([sel, key, dur]) => root.querySelectorAll(sel).forEach((el, i) => {
      if (el.__seen) return; el.__seen = true;
      countUp(el, key ? key + (i || '') : null, dur);
    }));
  }

  // ---- progress fills ------------------------------------------------------
  function fills(root) {
    root.querySelectorAll('.meter i').forEach(bar => {
      if (bar.__filled) return; bar.__filled = true;
      const w = bar.style.width; bar.style.width = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = w; }));
    });
  }

  // ---- lesson carousel depth ----------------------------------------------
  function carousel(root) {
    root.querySelectorAll('.lcards').forEach(track => {
      if (track.__depth) return; track.__depth = true;
      const cards = [...track.children];
      let raf = 0;
      const update = () => {
        raf = 0;
        const left = track.getBoundingClientRect().left + 16;
        cards.forEach(c => {
          const r = c.getBoundingClientRect();
          const d = Math.max(-1, Math.min(1, (r.left - left) / (r.width + 12)));
          const k = Math.abs(d);
          c.style.transform = `scale(${1 - k * 0.06})`;
          c.style.opacity = String(1 - Math.max(0, d) * 0.18);
          const n = c.querySelector('.lnum');
          if (n) n.style.transform = `translateX(${d * -18}px)`;
        });
      };
      track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
      update();
    });
  }

  // ---- hero parallax -------------------------------------------------------
  let heroRaf = 0;
  function parallax() {
    heroRaf = 0;
    const art = document.querySelector('.hero-art'), stat = document.querySelector('.hero-stat');
    if (!art) return;
    const y = Math.max(0, window.scrollY);
    art.style.setProperty('--py', (y * 0.35) + 'px');
    art.style.opacity = String(Math.max(0, 1 - y / 420));
    if (stat) stat.style.transform = `translateY(${y * 0.12}px)`;
  }
  addEventListener('scroll', () => { if (!heroRaf) heroRaf = requestAnimationFrame(parallax); }, { passive: true });

  // ---- staggered entrances -------------------------------------------------
  const STAGGER = '.list>li,.tile,.choice,.ticket-book>li';
  let staggerUntil = performance.now() + 1600;
  addEventListener('hashchange', () => { staggerUntil = performance.now() + 1200; });
  function stagger(root) {
    if (performance.now() > staggerUntil) return;
    const groups = new Map();
    root.querySelectorAll(STAGGER).forEach(el => {
      if (el.__in) return; el.__in = true;
      const p = el.parentElement;
      const i = groups.get(p) || 0; groups.set(p, i + 1);
      el.style.setProperty('--i', Math.min(i, 12));
      el.classList.add('m-in');
    });
  }

  // ---- press feedback ------------------------------------------------------
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest('button,a,.option,.choice,.procedure-button,summary');
    if (!t) return;
    if (navigator.vibrate && t.matches('.option,.choice,[data-add],[data-answer],.button.primary,.primary-button')) navigator.vibrate(6);
  }, { passive: true });

  // ---- wire up ---------------------------------------------------------------
  function scan(root = document) { scanCounts(root); fills(root); carousel(root); stagger(root); parallax(); }
  const targets = ['#main', '#results', '#catalog-list', '#active-encounter', '.pc-container'].map(s => document.querySelector(s)).filter(Boolean);
  const mo = new MutationObserver(muts => {
    if (muts.some(m => m.addedNodes.length)) requestAnimationFrame(() => scan(document));
  });
  targets.forEach(t => mo.observe(t, { childList: true, subtree: true }));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scan());
  else scan();
})();
