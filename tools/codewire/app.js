/* PodCode — GuideWire utility. Vanilla JS, no build step. */
(function () {
  'use strict';

  var D = window.PODCODE_DATA;
  var cptByCode = {};
  D.cpt.forEach(function (e) { cptByCode[e.code] = e; });

  /* ---------- persistence ---------- */
  var LS = {
    read: function (k, fallback) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; }
      catch (e) { return fallback; }
    },
    write: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ }
    }
  };

  var state = {
    tab: LS.read('podcode.tab.v1', 'icd'),
    q: '',
    cat: 'All',
    pins: new Set(LS.read('podcode.pins.v1', [])),
    expanded: new Set(),
    em: LS.read('podcode.em.v1', { pt: 'new', prob: null, data: null, risk: null })
  };
  if (['icd', 'cpt', 'mod', 'em'].indexOf(state.tab) === -1) state.tab = 'icd';

  /* ---------- E/M reference (2021+ AMA MDM) ---------- */
  var EM = {
    levels: ['Straightforward', 'Low', 'Moderate', 'High'],
    codes: {
      'new': ['99202', '99203', '99204', '99205'],
      'est': ['99212', '99213', '99214', '99215']
    },
    times: {
      '99202': '15–29 min', '99203': '30–44 min', '99204': '45–59 min', '99205': '60–74 min',
      '99212': '10–19 min', '99213': '20–29 min', '99214': '30–39 min', '99215': '40–54 min'
    },
    cols: [
      {
        id: 'prob', title: 'Problems addressed',
        opts: [
          '1 self-limited or minor problem — simple corn/callus, uncomplicated wart.',
          '2+ self-limited/minor problems; 1 stable chronic illness (stable onychomycosis, controlled gout); or acute uncomplicated illness/injury (simple ingrown nail, low-grade ankle sprain).',
          '1+ chronic illness with exacerbation/progression (worsening diabetic neuropathy); 2+ stable chronic illnesses; undiagnosed new problem with uncertain prognosis; acute illness with systemic symptoms (cellulitis with fever); acute complicated injury.',
          '1+ chronic illness with severe exacerbation; acute/chronic problem posing threat to life or bodily function (wet gangrene, necrotizing infection, critical limb ischemia).'
        ]
      },
      {
        id: 'data', title: 'Data reviewed & analyzed',
        opts: [
          'Minimal or none.',
          'Meet 1 of 2: (Cat 1) any 2 of — review external notes / review unique test / order unique test; (Cat 2) independent historian.',
          'Meet 1 of 3: (Cat 1) any 3 of — notes, test review, test order, independent historian; (Cat 2) independent interpretation of a test (you read the film yourself); (Cat 3) discussion of management with external physician/QHP.',
          'Meet 2 of 3: extended Cat 1 (3 items); independent interpretation; discussion with external physician/QHP.'
        ]
      },
      {
        id: 'risk', title: 'Risk of management',
        opts: [
          'Minimal risk — rest, bandages, superficial dressings.',
          'Low risk — OTC meds, simple wound care, minor procedure with no identified risk factors.',
          'Moderate risk — prescription drug management, minor surgery with identified risk factors, major elective surgery decision without risk factors, diagnosis/treatment limited by social determinants.',
          'High risk — drug therapy requiring intensive toxicity monitoring, major surgery decision with risk factors, emergency major surgery, decision regarding hospitalization.'
        ]
      }
    ]
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/\./g, ''); }
  function q() { return norm(state.q.trim()); }

  function matchIcd(e, w) {
    return !w || norm(e.desc).indexOf(w) !== -1 || norm(e.keywords || '').indexOf(w) !== -1 ||
      e.codes.some(function (c) { return norm(c.c).indexOf(w) !== -1; });
  }
  function matchCpt(e, w) {
    return !w || norm(e.desc).indexOf(w) !== -1 || norm(e.code).indexOf(w) !== -1 ||
      norm(e.pairs || '').indexOf(w) !== -1 || norm(e.note || '').indexOf(w) !== -1;
  }
  function matchMod(e, w) {
    return !w || norm(e.desc).indexOf(w) !== -1 || norm(e.code).indexOf(w) !== -1 ||
      norm(e.note || '').indexOf(w) !== -1;
  }

  function filteredIcd() {
    var w = q();
    return D.icd.filter(function (e) { return (state.cat === 'All' || e.cat === state.cat) && matchIcd(e, w); });
  }
  function filteredCpt() {
    var w = q();
    return D.cpt.filter(function (e) { return (state.cat === 'All' || e.cat === state.cat) && matchCpt(e, w); });
  }
  function filteredMod() {
    var w = q();
    return D.mods.filter(function (e) { return matchMod(e, w); });
  }

  /* ---------- clipboard ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('pc-toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1500);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
    } else { legacyCopy(text); }
  }
  function legacyCopy(text) {
    var t = document.createElement('textarea');
    t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) { /* no-op */ }
    document.body.removeChild(t);
  }
  function flashChip(btn, code) {
    copyText(code);
    toast(code + ' copied');
    var chips = document.querySelectorAll('.pc-code.is-copied');
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.remove('is-copied');
      chips[i].textContent = chips[i].getAttribute('data-code');
    }
    btn.classList.add('is-copied');
    btn.textContent = '✓ copied';
    setTimeout(function () {
      if (btn.classList.contains('is-copied')) {
        btn.classList.remove('is-copied');
        btn.textContent = code;
      }
    }, 1400);
  }

  /* ---------- row templates ---------- */
  function chipHtml(code, label) {
    var chip = '<button class="pc-code" data-action="copy" data-code="' + esc(code) + '" title="Copy ' + esc(code) + '">' + esc(code) + '</button>';
    if (!label) return chip;
    return '<span class="pc-chipset">' + chip + '<span class="pc-chip-label">' + esc(label) + '</span></span>';
  }
  function pinBtnHtml(key) {
    var on = state.pins.has(key);
    return '<button class="pc-pin" data-action="pin" data-key="' + esc(key) + '" aria-pressed="' + on + '" title="' + (on ? 'Unpin' : 'Pin to top') + '">' + (on ? '★' : '☆') + '</button>';
  }

  function icdRowHtml(e) {
    var key = 'icd:' + e.desc;
    var pinned = state.pins.has(key);
    var open = state.expanded.has(key);
    var h = '<div class="pc-row' + (pinned ? ' is-pinned-row' : '') + '">';
    h += '<div class="pc-row-head"><div style="min-width:0">';
    h += '<div class="pc-row-desc">' + esc(e.desc) + '</div>';
    h += '<div class="pc-row-cat">' + esc(e.cat) + '</div>';
    h += '<div class="pc-chips">';
    e.codes.forEach(function (c) { h += chipHtml(c.c, c.l); });
    h += '</div>';
    if (e.note) h += '<div class="pc-row-note">' + esc(e.note) + '</div>';
    if (e.procedures && e.procedures.length) {
      h += '<button class="pc-proc-toggle' + (open ? ' is-open' : '') + '" data-action="proc" data-key="' + esc(key) + '"><span class="tri">▸</span> Suggested procedures (' + e.procedures.length + ')</button>';
      if (open) {
        h += '<div class="pc-procs">';
        e.procedures.forEach(function (code) {
          var p = cptByCode[code];
          if (!p) return;
          h += '<div class="pc-proc-line">' + chipHtml(p.code) + '<span class="pc-proc-desc">' + esc(p.desc) + '</span></div>';
        });
        h += '</div>';
      }
    }
    h += '</div>' + pinBtnHtml(key) + '</div></div>';
    return h;
  }

  function cptRowHtml(e) {
    var key = 'cpt:' + e.code;
    var pinned = state.pins.has(key);
    var h = '<div class="pc-row' + (pinned ? ' is-pinned-row' : '') + '">';
    h += '<div class="pc-row-head"><div style="min-width:0">';
    h += '<div class="pc-row-desc">' + esc(e.desc) + '</div>';
    h += '<div class="pc-row-cat">' + esc(e.cat) + '</div>';
    h += '<div class="pc-chips">' + chipHtml(e.code) + '</div>';
    if (e.pairs) h += '<div class="pc-row-pairs"><strong>Common dx pairing:</strong> <span class="mono">' + esc(e.pairs) + '</span></div>';
    if (e.note) h += '<div class="pc-row-note">' + esc(e.note) + '</div>';
    h += '</div>' + pinBtnHtml(key) + '</div></div>';
    return h;
  }

  function modRowHtml(e) {
    var h = '<div class="pc-row"><div class="pc-row-head"><div style="min-width:0">';
    h += '<div class="pc-chips" style="margin-top:0">' + chipHtml(e.code) + '</div>';
    h += '<div class="pc-row-desc" style="margin-top:.45rem">' + esc(e.desc) + '</div>';
    if (e.note) h += '<div class="pc-row-note">' + esc(e.note) + '</div>';
    h += '</div></div></div>';
    return h;
  }

  function emptyHtml() {
    return '<div class="pc-empty">No matches for <span class="q">“' + esc(state.q.trim()) + '”</span>.' +
      '<div class="pc-empty-hint">Try a broader keyword — condition names (“bunion”), body parts (“heel”), or partial codes (“M20”).</div></div>';
  }

  /* ---------- E/M calculator ---------- */
  function emResultHtml() {
    var em = state.em;
    var sel = [em.prob, em.data, em.risk];
    if (sel.some(function (v) { return v == null; })) {
      return '<div class="pc-em-result"><div class="pc-em-result-meta">' +
        '<div class="pc-em-result-label">Result</div>' +
        '<div class="pc-em-result-mdm">Select one option in each column</div>' +
        '<div class="pc-em-result-note">Level of MDM = the middle value of the three (2-of-3 rule).</div>' +
        '</div></div>';
    }
    var sorted = sel.slice().sort(function (a, b) { return a - b; });
    var mdm = sorted[1]; // 2 of 3
    var code = EM.codes[em.pt][mdm];
    return '<div class="pc-em-result">' +
      '<button class="pc-code" data-action="copy" data-code="' + code + '" title="Copy ' + code + '">' + code + '</button>' +
      '<div class="pc-em-result-meta">' +
      '<div class="pc-em-result-label">' + (em.pt === 'new' ? 'New patient' : 'Established patient') + ' · office/outpatient</div>' +
      '<div class="pc-em-result-mdm">MDM: ' + EM.levels[mdm] + '</div>' +
      '<div class="pc-em-result-note">2-of-3 rule — the middle of your three selections sets the level.</div>' +
      '</div>' +
      '<div class="pc-em-result-time">Time alternative:<br><strong>' + code + '</strong> = ' + EM.times[code] + ' total time on the date of the encounter</div>' +
      '</div>';
  }

  function emHtml() {
    var em = state.em;
    var h = '<div class="pc-em">';
    h += '<p class="pc-em-intro">Office/outpatient E/M by medical decision making (2021+ AMA guidelines). Pick the highest level you can defend in each column — the <strong>middle</strong> of the three drives the code. 99211 (minimal, established) needs no MDM.</p>';
    h += '<div class="pc-em-seg" role="group" aria-label="Patient type">';
    h += '<button data-action="em-pt" data-pt="new" aria-pressed="' + (em.pt === 'new') + '">New patient</button>';
    h += '<button data-action="em-pt" data-pt="est" aria-pressed="' + (em.pt === 'est') + '">Established</button>';
    h += '</div>';
    h += emResultHtml();
    h += '<div class="pc-em-grid">';
    EM.cols.forEach(function (col) {
      h += '<div><p class="pc-em-col-title">' + esc(col.title) + '</p><div class="pc-em-opts">';
      col.opts.forEach(function (ex, i) {
        var on = em[col.id] === i;
        h += '<button class="pc-em-opt" data-action="em-sel" data-col="' + col.id + '" data-lvl="' + i + '" aria-pressed="' + on + '">' +
          '<span class="lvl">' + EM.levels[i] + '</span><span class="ex">' + esc(ex) + '</span></button>';
      });
      h += '</div></div>';
    });
    h += '</div>';
    h += '<details class="pc-em-times"><summary>Full time-based table ▸</summary><table><tr><th>New</th><th>Time</th><th>Established</th><th>Time</th></tr>';
    for (var i = 0; i < 4; i++) {
      var n = EM.codes['new'][i], e2 = EM.codes.est[i];
      h += '<tr><td class="mono">' + n + '</td><td>' + EM.times[n] + '</td><td class="mono">' + e2 + '</td><td>' + EM.times[e2] + '</td></tr>';
    }
    h += '</table></details>';
    h += '</div>';
    return h;
  }

  /* ---------- render ---------- */
  function tabDefs() {
    var w = q();
    return [
      { id: 'icd', label: 'ICD-10', count: w ? D.icd.filter(function (e) { return matchIcd(e, w); }).length : D.icd.length },
      { id: 'cpt', label: 'CPT / HCPCS', count: w ? D.cpt.filter(function (e) { return matchCpt(e, w); }).length : D.cpt.length },
      { id: 'mod', label: 'Modifiers', count: w ? D.mods.filter(function (e) { return matchMod(e, w); }).length : D.mods.length },
      { id: 'em', label: 'E/M Calc', count: null }
    ];
  }

  function renderTabs() {
    var w = q();
    var h = tabDefs().map(function (t) {
      var c = t.count == null ? '' : '<span class="count' + (w ? ' is-match' : '') + '">' + t.count + '</span>';
      return '<button class="pc-tab" role="tab" data-action="tab" data-tab="' + t.id + '" aria-selected="' + (state.tab === t.id) + '">' + t.label + c + '</button>';
    }).join('');
    document.getElementById('pc-tabs').innerHTML = h;
  }

  function renderCats() {
    var cats = state.tab === 'icd' ? D.icdCats : state.tab === 'cpt' ? D.cptCats : [];
    var el = document.getElementById('pc-cats');
    if (!cats.length) { el.innerHTML = ''; return; }
    el.innerHTML = ['All'].concat(cats).map(function (c) {
      return '<button class="pc-cat" data-action="cat" data-cat="' + esc(c) + '" aria-pressed="' + (state.cat === c) + '">' + esc(c) + '</button>';
    }).join('');
  }

  function renderPinned() {
    var el = document.getElementById('pc-pinned');
    var pinnedIcd = D.icd.filter(function (e) { return state.pins.has('icd:' + e.desc); });
    var pinnedCpt = D.cpt.filter(function (e) { return state.pins.has('cpt:' + e.code); });
    if ((!pinnedIcd.length && !pinnedCpt.length) || q()) { el.innerHTML = ''; return; }
    var h = '<div class="bezel pc-pinned"><div class="bezel-core">';
    h += '<div class="pc-pinned-head">★ Pinned — your frequent codes</div>';
    h += pinnedIcd.map(icdRowHtml).join('') + pinnedCpt.map(cptRowHtml).join('');
    h += '</div></div>';
    el.innerHTML = h;
  }

  function renderList(animate) {
    var el = document.getElementById('pc-list');
    var h = '';
    if (state.tab === 'icd') {
      var a = filteredIcd(); h = a.length ? a.map(icdRowHtml).join('') : emptyHtml();
    } else if (state.tab === 'cpt') {
      var b = filteredCpt(); h = b.length ? b.map(cptRowHtml).join('') : emptyHtml();
    } else if (state.tab === 'mod') {
      var m = filteredMod(); h = m.length ? m.map(modRowHtml).join('') : emptyHtml();
    } else {
      h = emHtml();
    }
    el.innerHTML = h;
    if (animate) {
      el.classList.remove('is-swap');
      void el.offsetWidth; // restart animation
      el.classList.add('is-swap');
    }
  }

  function renderAll(animate) {
    renderTabs();
    renderCats();
    renderPinned();
    renderList(animate);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');

    if (action === 'copy') {
      flashChip(btn, btn.getAttribute('data-code'));

    } else if (action === 'pin') {
      var key = btn.getAttribute('data-key');
      if (state.pins.has(key)) state.pins.delete(key); else state.pins.add(key);
      LS.write('podcode.pins.v1', Array.from(state.pins));
      renderPinned(); renderList(false);

    } else if (action === 'proc') {
      var k = btn.getAttribute('data-key');
      if (state.expanded.has(k)) state.expanded.delete(k); else state.expanded.add(k);
      renderPinned(); renderList(false);

    } else if (action === 'tab') {
      var t = btn.getAttribute('data-tab');
      if (t !== state.tab) {
        state.tab = t; state.cat = 'All';
        LS.write('podcode.tab.v1', t);
        renderAll(true);
      }

    } else if (action === 'cat') {
      state.cat = btn.getAttribute('data-cat');
      renderCats(); renderList(true);

    } else if (action === 'em-pt') {
      state.em.pt = btn.getAttribute('data-pt');
      LS.write('podcode.em.v1', state.em);
      renderList(false);

    } else if (action === 'em-sel') {
      var col = btn.getAttribute('data-col');
      var lvl = parseInt(btn.getAttribute('data-lvl'), 10);
      state.em[col] = state.em[col] === lvl ? null : lvl;
      LS.write('podcode.em.v1', state.em);
      renderList(false);
    }
  });

  var searchEl = document.getElementById('pc-search');
  searchEl.addEventListener('input', function () {
    state.q = searchEl.value;
    // typing while on the calculator jumps you to the best-matching code tab
    if (q() && state.tab === 'em') {
      var best = tabDefs().filter(function (t) { return t.count != null; })
        .sort(function (a, b) { return b.count - a.count; })[0];
      state.tab = best.id; state.cat = 'All';
      LS.write('podcode.tab.v1', state.tab);
    }
    renderAll(false);
  });
  searchEl.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { searchEl.value = ''; state.q = ''; renderAll(false); }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === '/' && document.activeElement !== searchEl &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
      ev.preventDefault(); searchEl.focus();
    }
  });

  /* ---------- reveal on load ---------- */
  function reveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  renderAll(false);
  reveal();
})();
