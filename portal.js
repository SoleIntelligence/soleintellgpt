/* Sole Intelligence 2.0 — shared page script (cinematic edition).
   Renders tools (tools.js) and editorial cards (infographics.js), runs the
   mobile menu and catalog search, and drives motion with self-hosted GSAP +
   ScrollTrigger. Everything is readable without JS or with reduced motion. */
(function () {
  "use strict";

  var root = document.documentElement;
  var THUMBS = window.GUIDEWIRE_THUMBNAILS || {};
  var CATALOG = (window.INFOGRAPHICS || []).slice();
  var TOOLS = window.SI_TOOLS || [];
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function thumb(p) { return p ? THUMBS[p] || p : ""; }
  function fmtDate(d) {
    if (!d) return "";
    var t = new Date(d + "T12:00:00");
    return isNaN(t) ? "" : t.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  }
  function linkAttrs(u) {
    return 'href="' + esc(u) + '"' + (/^https?:/i.test(u || "") || /\.mp4$/i.test(u) ? ' target="_blank" rel="noreferrer"' : "");
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* ---------- Header ---------- */
  var toggle = $(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";
      document.body.classList.toggle("menu-open", open);
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a") && nav.classList.contains("open")) toggle.click();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) toggle.click();
    });
  }
  var onScroll = function () { root.classList.toggle("scrolled", window.scrollY > 40); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Tools ---------- */
  function pill(s) {
    var label = s === "soon" ? "In the lab" : s === "beta" ? "Beta" : "Live";
    return '<span class="pill ' + esc(s || "live") + '">' + label + "</span>";
  }

  var stack = document.getElementById("tool-stack");
  if (stack && TOOLS.length) {
    stack.innerHTML = TOOLS.map(function (t, i) {
      var soon = t.status === "soon" || !t.url;
      var tag = soon ? "div" : "a";
      var cls = "tool-card" + (t.featured ? " featured" : "") + (soon ? " soon" : "") + (t.layout === "phone" ? " phone" : "");
      var points = t.points && t.points.length
        ? '<ul class="tool-points">' + t.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>"
        : "";
      return (
        '<div class="tool-panel' + (soon ? " lab" : "") + '">' +
        "<" + tag + ' class="' + cls + '"' + (soon ? "" : " " + linkAttrs(t.url)) + ">" +
        '<span class="grid-bg" aria-hidden="true"></span>' +
        '<div class="tool-body"><div class="tool-meta"><span class="tool-index">' + pad(i + 1) + " / " + pad(TOOLS.length) + "</span>" + pill(t.status) + "</div>" +
        "<h3>" + esc(t.name) + "</h3>" +
        '<p class="tool-tagline">' + esc(t.tagline) + "</p>" +
        '<p class="tool-desc">' + esc(t.description) + "</p>" + points +
        '<span class="tool-audience">For ' + esc(t.audience) + "</span>" +
        (soon ? "" : '<span class="btn btn-primary tool-open">Open ' + esc(t.name) + ' <span class="arrow" aria-hidden="true">→</span></span>') +
        "</div>" +
        (t.image ? '<div class="tool-media"><img src="' + esc(t.image) + '" alt="" loading="lazy" /></div>' : "") +
        "</" + tag + "></div>"
      );
    }).join("");
    // "Next in the lab" sits after the pinned stack, so it never slides over a pinned panel.
    var labs = stack.querySelectorAll(".tool-panel.lab");
    if (labs.length) {
      var after = document.createElement("div");
      after.className = "tool-after";
      Array.prototype.forEach.call(labs, function (l) { after.appendChild(l); });
      stack.insertAdjacentElement("afterend", after);
    }
  }

  var launcher = document.getElementById("launcher");
  if (launcher && TOOLS.length) {
    launcher.innerHTML = TOOLS.filter(function (t) { return t.status !== "soon" && t.url; }).slice(0, 4).map(function (t, i) {
      return (
        '<a class="launch" ' + linkAttrs(t.url) + '><span class="ix">' + pad(i + 1) + "</span>" +
        "<span><strong>" + esc(t.name.replace(/^The /, "")) + "</strong><small>" + esc(t.tagline) + "</small></span>" +
        '<span class="go" aria-hidden="true">↗</span></a>'
      );
    }).join("");
  }

  /* ---------- Editorial cards ---------- */
  function card(item, big) {
    var src = thumb(item.thumbnail);
    var media = src
      ? '<div class="thumb"><img src="' + esc(src) + '" alt="" loading="lazy" /></div>'
      : '<div class="thumb placeholder">' + esc(item.kicker || "GuideWire") + "</div>";
    return (
      '<a class="content-card' + (big ? " big" : "") + '" ' + linkAttrs(item.url) +
      ' data-search="' + esc((item.title + " " + item.description + " " + (item.kicker || "")).toLowerCase()) + '">' +
      media + '<div class="body"><div class="meta"><span>' + esc(item.kicker || "") + "</span>" +
      '<time datetime="' + esc(item.date || "") + '">' + fmtDate(item.date) + "</time></div>" +
      "<h3>" + esc(item.title) + "</h3><p>" + esc(item.description) + "</p></div></a>"
    );
  }
  function byNewest(a, b) { return (b.date || "").localeCompare(a.date || ""); }

  $$("[data-catalog]").forEach(function (el) {
    var cats = el.getAttribute("data-catalog").split(",");
    var limit = parseInt(el.getAttribute("data-limit") || "0", 10);
    var exclude = (el.getAttribute("data-exclude") || "").split(",").filter(Boolean);
    var items = CATALOG.filter(function (i) {
      return cats.indexOf(i.category) > -1 && exclude.indexOf(i.url) === -1;
    }).sort(byNewest);
    if (limit) items = items.slice(0, limit);
    var bigFirst = el.hasAttribute("data-big-first");
    el.innerHTML = items.map(function (it, idx) { return card(it, bigFirst && idx === 0); }).join("");
  });

  $$("[data-count]").forEach(function (el) {
    var cats = el.getAttribute("data-count").split(",");
    el.textContent = CATALOG.filter(function (i) { return cats.indexOf(i.category) > -1; }).length;
  });

  /* Thumbnail marquee: two opposing rows of real catalog artwork */
  var mq = document.getElementById("marquee");
  if (mq) {
    var withThumbs = CATALOG.filter(function (i) { return i.thumbnail && !/\.mp4$/i.test(i.url) && !/fellowship-database\.html/i.test(i.url); }).sort(byNewest);
    var half = Math.ceil(withThumbs.length / 2);
    var row = function (items) {
      return items.map(function (it) {
        return "<a " + linkAttrs(it.url) + ' tabindex="-1"><img src="' + esc(thumb(it.thumbnail)) + '" alt="" loading="lazy" /><span>' + esc(it.title) + "</span></a>";
      }).join("");
    };
    mq.innerHTML = '<div class="marquee-row">' + row(withThumbs.slice(0, half)) + '</div><div class="marquee-row">' + row(withThumbs.slice(half)) + "</div>";
  }

  /* ---------- Search ---------- */
  var search = document.getElementById("catalog-search");
  if (search) {
    var grid = document.getElementById(search.getAttribute("aria-controls"));
    var countEl = $(".result-count");
    var emptyEl = $(".empty");
    var run = function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      $$(".content-card", grid).forEach(function (c) {
        var hit = !q || c.getAttribute("data-search").indexOf(q) > -1;
        c.hidden = !hit;
        if (hit) shown++;
      });
      if (countEl) countEl.textContent = shown + (shown === 1 ? " piece" : " pieces");
      if (emptyEl) emptyEl.classList.toggle("show", shown === 0);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    search.addEventListener("input", run);
    run();
  }

  /* ---------- Pointer spotlight (hero, cards) ---------- */
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.addEventListener("pointermove", function (e) {
      var t = e.target.closest && e.target.closest(".hero, .tool-card, .content-card");
      if (!t) return;
      var r = t.getBoundingClientRect();
      t.style.setProperty("--mx", e.clientX - r.left + "px");
      t.style.setProperty("--my", e.clientY - r.top + "px");
    }, { passive: true });
  }

  /* ---------- HUD timecode ---------- */
  var tc = document.getElementById("timecode");
  if (tc) {
    var t0 = performance.now();
    setInterval(function () {
      var s = (performance.now() - t0) / 1000;
      tc.textContent = pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(Math.floor(s) % 60) + ":" + pad(Math.floor((s % 1) * 24));
    }, 1000 / 24);
  }

  /* ---------- Muted loops play only on screen ---------- */
  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (v.hasAttribute("data-once") && v.ended) { vio.unobserve(v); return; }
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.2 });
    $$("video[data-autoplay]").forEach(function (v) {
      if (v.hasAttribute("data-once")) {
        /* Play once, then hold the last frame */
        v.addEventListener("ended", function () { vio.unobserve(v); });
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          v.autoplay = false;
          v.addEventListener("loadedmetadata", function () { v.currentTime = Math.max(0, v.duration - 0.05); }, { once: true });
          return;
        }
      }
      vio.observe(v);
    });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Motion ---------- */
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!gsap || !ST || reduce) { root.classList.remove("motion"); return; }
  gsap.registerPlugin(ST);

  // Split the mission statement into words for the scrubbed read-along.
  var big = $(".statement .big");
  if (big) {
    big.setAttribute("aria-label", big.textContent.replace(/\s+/g, " ").trim());
    big.innerHTML = big.innerHTML.split(/(<br\s*\/?>)/i).map(function (part) {
      return /^<br/i.test(part) ? part : part.replace(/(<[^>]+>)|([^\s<]+)/g, function (m, tag, word) {
        return tag ? tag : '<span class="word" aria-hidden="true">' + word + "</span>";
      });
    }).join("");
    gsap.to($$(".word", big), {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: big, start: "top 80%", end: "bottom 45%", scrub: 0.6 }
    });
  }

  // Hero entrance: masked line rise, then the supporting pieces.
  var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
  tl.from(".hero h1 .line > span, .page-hero h1 .line > span", { yPercent: 115, duration: 1.15, stagger: 0.11 })
    .from(".hero .eyebrow, .page-hero .eyebrow, .page-hero .crumbs", { y: 16, opacity: 0, duration: 0.7 }, 0.2)
    .from(".hero-mission, .hero-actions > *, .page-hero .lead, .sub-tabs a", { y: 24, opacity: 0, duration: 0.8, stagger: 0.06 }, 0.45)
    .from(".launch", { y: 40, opacity: 0, duration: 0.9, stagger: 0.07 }, 0.6)
    .from(".hero-video, .page-hero video", { scale: 1.12, duration: 2.4, ease: "power2.out" }, 0);

  // Hero video drifts and dims as it leaves.
  if ($(".hero")) {
    gsap.to(".hero-video", { yPercent: 18, opacity: 0.35, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-content h1", { yPercent: -18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  // Generic rises.
  $$("[data-rise]").forEach(function (el) {
    gsap.to(el, {
      opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 92%", once: true, onEnter: function (self) { if (Math.abs(self.getVelocity()) > 2000) self.animation && self.animation.progress(1); } }
    });
  });

  // Big section titles slide in from the side.
  $$(".section-head h2, .gw-title, .map-feature h2").forEach(function (h) {
    gsap.from(h, { xPercent: -6, opacity: 0, duration: 1.1, ease: "power4.out", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  });

  // Cards stagger in per grid.
  $$(".card-grid").forEach(function (g) {
    var cards = $$(".content-card", g);
    if (!cards.length) return;
    ST.batch(cards, {
      start: "top 94%", once: true,
      onEnter: function (b) { gsap.from(b, { y: 50, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.07, clearProps: "transform,opacity" }); }
    });
  });

  var mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", function () {
    // Tool artwork parallax inside each panel.
    $$(".tool-media img").forEach(function (img) {
      gsap.fromTo(img, { y: 50 }, { y: -30, ease: "none", scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: true } });
    });
  });

  // Fellowship map tilts up flat as it scrolls in.
  var mv = $(".map-visual");
  if (mv) {
    gsap.to(mv, { rotateX: 0, scale: 1, ease: "none", scrollTrigger: { trigger: ".map-stage", start: "top 95%", end: "top 25%", scrub: 0.8 } });
  }
  // Count-up figures.
  $$("[data-countup]").forEach(function (el) {
    var end = parseInt(el.getAttribute("data-countup"), 10), o = { v: 0 };
    gsap.to(o, {
      v: end, duration: 1.6, ease: "power2.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      onUpdate: function () { el.textContent = Math.round(o.v); }
    });
  });

  // Opposing marquee rows, scroll-linked.
  $$(".marquee-row").forEach(function (r, i) {
    gsap.fromTo(r, { x: i ? -420 : 0 }, { x: i ? 0 : -420, ease: "none", scrollTrigger: { trigger: "#marquee", start: "top bottom", end: "bottom top", scrub: 0.7 } });
  });

  // Cinema reel grows to full width.
  var cin = $(".cinema");
  if (cin) gsap.from(cin, { scale: 0.86, borderRadius: 60, ease: "none", scrollTrigger: { trigger: cin, start: "top 95%", end: "top 35%", scrub: 0.6 } });

  // Footer wordmark rises letter-row.
  var fw = $(".footer-word");
  if (fw) gsap.from(fw, { yPercent: 40, opacity: 0, duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: fw, start: "top 98%", once: true } });

  // Magnetic primary buttons.
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    $$(".btn-primary, .btn-dark").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.12, y: (e.clientY - r.top - r.height / 2) * 0.2, duration: 0.3, overwrite: true });
      });
      b.addEventListener("pointerleave", function () { gsap.to(b, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }); });
    });
  }

  window.addEventListener("load", function () { ST.refresh(); });
})();
