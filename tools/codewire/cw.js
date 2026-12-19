// CodeWire Education: phone-first views (Dec 2026 clean redesign). Data and rules come from
// education-data.js, cases.js and learning-engine.js; this file only renders and handles input.
(() => {
  'use strict';
  const D = window.CODEWIRE_EDUCATION, C = window.CODEWIRE_CASES, E = window.CodeWireLearning;
  const $ = s => document.querySelector(s), main = $('#main');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const topic = id => D.topics.find(t => t.id === id), source = id => D.sources.find(s => s.id === id);
  const KEY = 'codewire.education.v1';
  let raw; try { raw = localStorage.getItem(KEY); } catch {}
  let progress = E.safeProgress(raw, D.topics, C);
  let search = '', searchOpen = false, savedOnly = false;
  let caseTopic = 'all', caseFilter = 'all', filtersOpen = false, activeCase = null;
  let codeQuery = '', codeSide = 'all', codeLimit = 40, codePromise;
  let mdmVals = {patient: 'established', problems: null, data: null, risk: null};
  let globalVals = {date: '', days: ''};

  const read = id => progress.read.includes(id), saved = id => progress.saved.includes(id);
  const complete = id => read(id) && C.filter(c => c.topic === id).every(c => progress.answers[c.id] === c.answer);
  const stats = () => { const a = C.filter(c => progress.answers[c.id] !== undefined); return {answered: a.length, correct: a.filter(c => progress.answers[c.id] === c.answer).length, completed: D.topics.filter(t => complete(t.id)).length}; };
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { notify('Progress stays in this session only.'); } }
  let toastTimer;
  function notify(m) { const s = $('#status'); s.textContent = m; s.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => s.classList.remove('visible'), 3200); }

  const I = {
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const srcLinks = ids => ids.map(id => { const s = source(id); return s ? `<a class="srclink" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(s.title)}</b><span>${esc(s.scope)}</span></a>` : ''; }).join('');
  const nextTopic = () => D.topics.find(t => !complete(t.id)) || D.topics[0];
  const STAGES = [['Foundations', 0, 2], ['Clinic', 2, 8], ['Surgery', 8, 11], ['Coverage', 11, 12]];
  const dock = html => { document.body.classList.toggle('has-dock', !!html); $('#dock').innerHTML = html ? `<div>${html}</div>` : ''; $('#dock').hidden = !html; };

  /* ---------- Home ---------- */
  function home() {
    const st = stats(), next = nextTopic(), left = 24 - st.answered, allDone = st.completed === 12;
    main.innerHTML = `<section class="hero dotted"><span class="ribbon">Coding arcade / podiatry</span>
        <h1 tabindex="-1"><span>Code</span><span class="arcade">Wire</span></h1>
        <div class="art"><img src="art/cartridge.webp" alt="A retro orange cartridge reader with a mint chevron cartridge and yellow controls." width="800" height="640"></div>
        <div class="scoreboard"><span class="micro">Lessons complete</span><div class="score">${st.completed}<small>/12</small></div><div class="meter"><i style="width:${st.completed / 12 * 100}%"></i></div></div>
        <a class="btn p" href="#lesson/${next.id}"><span class="play" aria-hidden="true"></span><span class="grow">${allDone ? 'Review' : read(next.id) ? 'Finish' : 'Continue'}: ${esc(next.title)}</span><span class="micro" style="color:var(--ink)">${next.number}</span></a></section>
      <div class="stripe"></div>
      <div class="tiles"><a class="tile mint" href="#practice"><span class="micro">${left ? 'Cases left' : 'Cases'}</span><b>${left || 'Done'}</b></a><a class="tile peach" href="#tools/icd"><span class="micro">ICD-10 codes</span><b>74,879</b></a></div>
      <ul class="list home-links"><li><a class="row" href="#sources"><span class="grow t">Sources</span><span class="micro">${D.sources.length}</span><span class="arrow">›</span></a></li></ul>`;
  }

  /* ---------- Learn ---------- */
  const stageOf = t => STAGES.find(([, a, b]) => { const i = D.topics.indexOf(t); return i >= a && i < b; })[0].toLowerCase();
  function learnRow(t) {
    const done = complete(t.id), cur = !done && t.id === nextTopic().id;
    return `<li><a class="row lrow st-${stageOf(t)} ${done ? 'done' : cur ? 'cur' : ''}" href="#lesson/${t.id}"><span class="ticket" aria-hidden="true">${done ? '✓' : t.number}</span><span class="grow"><span class="t">${esc(t.title)}</span>${saved(t.id) ? '<span class="star" aria-label="saved">★</span>' : ''}</span><span class="min">${t.minutes} min</span></a></li>`;
  }
  function learn() {
    const st = stats();
    main.innerHTML = `<section class="band lilac dotted"><div class="head-row"><h1 tabindex="-1">Learn</h1><button class="iconbtn" data-toggle-search aria-pressed="${searchOpen}" aria-label="Search lessons">${icon('search')}</button></div>
      <div class="meter-row"><div class="meter"><i style="width:${st.completed / 12 * 100}%"></i></div><span class="micro" style="color:var(--ink)">${st.completed} of 12</span></div></section>
      ${searchOpen ? `<div class="search-open"><label class="field">${icon('search')}<span class="sr-only">Search lessons</span><input id="topic-search" type="search" placeholder="Search lessons" value="${esc(search)}" autocomplete="off"></label><div class="chips"><button class="chip" data-saved-only aria-pressed="${savedOnly}">Saved</button></div></div>` : ''}
      <div id="stages"></div>
      <div class="reset"><details><summary>Reset progress</summary><p>Clears read status and case answers. Saved lessons stay.</p><button class="btn" data-reset>Reset</button></details></div>`;
    renderStages();
    if (searchOpen) { const i = $('#topic-search'); i.addEventListener('input', e => { search = e.target.value; renderStages(); }); if (!search) i.focus(); }
  }
  function renderStages() {
    const q = searchOpen ? search.toLowerCase().trim().split(/\s+/).filter(Boolean) : [];
    const match = t => (!searchOpen || !savedOnly || saved(t.id)) && q.every(w => JSON.stringify(t).toLowerCase().includes(w));
    const html = STAGES.map(([name, a, b]) => { const ts = D.topics.slice(a, b).filter(match); return ts.length ? `<section class="stage"><h2 class="micro">${name}</h2><ul class="list">${ts.map(learnRow).join('')}</ul></section>` : ''; }).join('');
    $('#stages').innerHTML = html || '<div class="empty"><b>No lessons match</b><a href="#tools/icd" style="text-decoration:underline">Search ICD-10 instead</a></div>';
  }

  /* ---------- Lesson ---------- */
  const BAND = {Foundations: 'lilac', Clinic: 'mint', Surgery: 'peach', Coverage: 'gold'};
  function section(s) {
    return `<section class="lsec"><h2>${esc(s.title)}</h2>${s.body ? `<p>${esc(s.body)}</p>` : ''}${s.items ? `<ul>${s.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${s.table ? `<div class="mtable" role="list">${s.table.map(([a, b]) => `<div class="r" role="listitem"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>` : ''}</section>`;
  }
  function lesson(id) {
    const t = topic(id); if (!t) return notFound();
    const i = D.topics.indexOf(t), prev = D.topics[i - 1], next = D.topics[i + 1], first = C.find(c => c.topic === id);
    main.innerHTML = `<article class="lesson"><section class="band ${BAND[t.category] || 'mint'} dotted"><a class="back" href="#learn">Learn</a>
      <div class="tags" style="margin-top:8px"><span class="tag">${t.number} · ${esc(t.category)}</span><span class="tag">${t.minutes} min</span>${complete(id) ? '<span class="tag gold">Complete</span>' : ''}</div>
      <h1 tabindex="-1">${esc(t.title)}</h1><p class="lead">${esc(t.lead)}</p><span class="micro scope">${esc(t.scope)}</span></section>
      ${t.sections.map(section).join('')}
      <div class="paper"><span class="micro">Worked example</span><h3>${esc(t.example.title)}</h3><p>${esc(t.example.body)}</p></div>
      <div class="trap"><span class="micro">Common trap</span><p>${esc(t.pitfall)}</p></div>
      ${t.lab ? `<ul class="list section"><li><a class="row" href="#tools/${t.lab}"><span class="grow t">${t.lab === 'mdm' ? 'Try the MDM tool' : 'Try the global period tool'}</span><span class="arrow">›</span></a></li></ul>` : ''}
      <section class="section"><h2>Checklist</h2><ul class="list checklist">${t.checklist.map(x => `<li class="row">${esc(x)}</li>`).join('')}</ul></section>
      <section class="section"><h2>Sources</h2><div class="card srcbox">${srcLinks(t.sources)}</div><p class="micro" style="margin:10px 2px 0">Checked ${D.checked ? dateLabel(D.checked) : 'Oct 14, 2026'}</p></section>
      <div class="section"><button class="btn" style="width:100%" data-save="${id}" aria-pressed="${saved(id)}">${saved(id) ? '★ Saved' : '☆ Save lesson'}</button></div>
      <nav class="lesson-foot" aria-label="More lessons">${prev ? `<a href="#lesson/${prev.id}"><span class="micro">‹ Previous</span><b>${esc(prev.title)}</b></a>` : '<a href="#learn"><span class="micro">‹ Back</span><b>Learn</b></a>'}${next ? `<a href="#lesson/${next.id}"><span class="micro">Next ›</span><b>${esc(next.title)}</b></a>` : '<a href="#learn"><span class="micro">Back ›</span><b>Learn</b></a>'}</nav></article>`;
    dock(`<button class="btn ${read(id) ? 'mint' : 'p'}" data-read="${id}" aria-pressed="${read(id)}">${read(id) ? 'Read ✓' : 'Mark as read'}</button><a class="btn" href="#practice/${first.id}">2 cases</a>`);
  }

  /* ---------- Cases ---------- */
  const filtered = () => C.filter(c => (caseTopic === 'all' || c.topic === caseTopic) && (caseFilter === 'all' || caseFilter === 'unanswered' && progress.answers[c.id] === undefined || caseFilter === 'missed' && progress.answers[c.id] !== undefined && progress.answers[c.id] !== c.answer));
  function practice(id) {
    if (id) { const c = C.find(x => x.id === id); if (!c) return notFound(); if (!filtered().includes(c)) { caseTopic = 'all'; caseFilter = 'all'; } activeCase = id; }
    const list = filtered(), st = stats();
    if (!list.some(c => c.id === activeCase)) activeCase = list[0]?.id || null;
    main.innerHTML = `<section class="band mint dotted"><div class="head-row"><h1 tabindex="-1">Cases</h1><button class="iconbtn" data-toggle-filters aria-pressed="${filtersOpen}" aria-label="Filter cases">${icon('filter')}</button></div><p class="micro" style="margin-top:10px;color:var(--ink)">${st.answered}/24 answered · ${st.correct} correct</p></section>
      ${filtersOpen ? `<div class="card filters"><label><span class="micro">Topic</span><select id="case-topic"><option value="all">All topics</option>${D.topics.map(t => `<option value="${t.id}" ${caseTopic === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></label><label><span class="micro">Show</span><select id="case-filter">${[['all', 'All cases'], ['unanswered', 'Unanswered'], ['missed', 'Missed']].map(([v, l]) => `<option value="${v}" ${caseFilter === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>` : ''}
      <div id="case"></div>`;
    if (filtersOpen) { $('#case-topic').addEventListener('change', e => { caseTopic = e.target.value; activeCase = null; practice(); }); $('#case-filter').addEventListener('change', e => { caseFilter = e.target.value; activeCase = null; practice(); }); }
    renderCase();
  }
  function renderCase() {
    const list = filtered(), el = $('#case');
    if (!activeCase) { el.innerHTML = '<div class="empty"><b>No cases here</b>Change the filter to see more.</div>'; return; }
    if (location.hash !== '#practice/' + activeCase) history.replaceState(null, '', '#practice/' + activeCase);
    const c = C.find(x => x.id === activeCase), t = topic(c.topic), idx = list.indexOf(c), chosen = progress.answers[c.id], answered = chosen !== undefined, right = chosen === c.answer;
    const dot = x => { const a = progress.answers[x.id]; return x.id === c.id ? 'now' : a === undefined ? '' : a === x.answer ? 'ok' : 'miss'; };
    el.innerHTML = `<div class="machine"><div class="machine-head"><span class="micro">Case ${idx + 1} of ${list.length}</span><span class="lights" aria-hidden="true">${list.map(x => `<i class="${dot(x)}"></i>`).join('')}</span></div>
      <div class="chart"><div class="paper"><span class="micro">Chart extract / ${esc(t.title)}</span><h3 tabindex="-1">${esc(c.title)}</h3><p>${esc(c.stem)}</p></div></div>
      <div class="question"><span class="micro">Pick one</span>
      <div class="choices" style="margin-top:12px">${c.choices.map(([text], i) => `<button class="choice ${answered && i === c.answer ? 'correct' : ''} ${answered && i === chosen && !right ? 'incorrect' : ''}" data-answer="${i}" ${answered ? 'disabled' : ''}><span class="l">${String.fromCharCode(65 + i)}</span><span>${esc(text)}${answered && i === chosen ? '<small>Your answer</small>' : ''}</span></button>`).join('')}</div>
      ${answered ? `<div class="feedback ${right ? 'ok' : 'bad'}" role="status"><span class="micro">${right ? 'Correct' : 'Not quite'}</span><h3>${esc(c.takeaway)}</h3><p>${esc(c.choices[chosen][1])}</p>${right ? '' : `<p><b>Why ${String.fromCharCode(65 + c.answer)}:</b> ${esc(c.choices[c.answer][1])}</p>`}<details><summary>All options</summary>${c.choices.map(([x, why], i) => `<p><b>${String.fromCharCode(65 + i)}. ${esc(x)}</b><br>${esc(why)}</p>`).join('')}</details></div><div class="actions"><button class="btn" data-retry="${c.id}">Try again</button><button class="btn p" data-step="1">${idx < list.length - 1 ? 'Next case' : 'Done'}</button></div>` : ''}
      </div></div>
      <div class="casenav"><button class="btn quiet" data-step="-1" ${idx === 0 ? 'disabled style="visibility:hidden"' : ''}>‹ Previous</button><button class="btn quiet" data-step="1" ${idx === list.length - 1 ? 'disabled style="visibility:hidden"' : ''}>Next ›</button></div>
      <div class="list more"><a class="row" href="#lesson/${t.id}"><span class="grow t">Lesson: ${esc(t.title)}</span><span class="arrow">›</span></a><details><summary>Sources</summary>${srcLinks(t.sources)}</details></div>`;
  }

  /* ---------- Tools ---------- */
  function tools(which) {
    which = ['icd', 'mdm', 'global'].includes(which) ? which : 'icd';
    main.innerHTML = `<div class="tools"><section class="band peach dotted"><h1 tabindex="-1">Tools</h1></section>
      <nav class="seg" aria-label="Tool">${[['icd', 'ICD-10'], ['mdm', 'MDM'], ['global', 'Global period']].map(([k, l]) => `<a href="#tools/${k}" ${which === k ? 'aria-current="page"' : ''}>${l}</a>`).join('')}</nav><div id="tool"></div></div>`;
    ({icd, mdm, global: globalTool})[which]();
  }
  function ensureCodes() {
    if (window.CODEWIRE_ICD) return Promise.resolve();
    if (!codePromise) codePromise = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'icd-data.js'; s.onload = res; s.onerror = () => { codePromise = null; s.remove(); rej(); }; document.head.append(s); });
    return codePromise;
  }
  function icd() {
    $('#tool').innerHTML = `<p class="micro top">FY 2027 · Oct 1, 2026 to Sep 30, 2027 · 74,879 codes</p>
      <label class="field">${icon('search')}<span class="sr-only">Code or description</span><input id="code-search" type="search" placeholder="Code or description" value="${esc(codeQuery)}" autocomplete="off"></label>
      <div class="chips" role="group" aria-label="Side">${[['all', 'Any side'], ['right', 'Right'], ['left', 'Left'], ['bilateral', 'Bilateral'], ['unspecified', 'Unspecified']].map(([v, l]) => `<button class="chip" data-side="${v}" aria-pressed="${codeSide === v}">${l}</button>`).join('')}</div>
      <p id="code-count" class="micro top" role="status"></p><div id="code-results"></div>
      <p class="foot-note">Check the Tabular List for excludes and sequencing. <a href="https://www.cms.gov/medicare/coding-billing/icd-10-codes" target="_blank" rel="noopener noreferrer">CMS files ↗</a></p>`;
    $('#code-search').addEventListener('input', e => { codeQuery = e.target.value; codeLimit = 40; renderCodes(); });
    $('#code-count').textContent = window.CODEWIRE_ICD ? '' : 'Loading codes…';
    ensureCodes().then(() => { if ($('#code-results')) renderCodes(); }).catch(() => { if ($('#code-count')) $('#code-count').textContent = 'The code file could not load. Reload to try again.'; });
    if (!codeQuery) renderCodes();
  }
  function renderCodes() {
    const out = $('#code-results'); if (!out) return;
    if (!codeQuery.trim()) { $('#code-count').textContent = ''; out.innerHTML = `<section class="examples"><h2 class="micro">Try</h2><div class="chips">${['plantar fasciitis', 'L89.61', 'I87.31', 'fracture fifth metatarsal'].map(q => `<button class="chip" data-query="${q}">${q}</button>`).join('')}</div></section>`; return; }
    if (!window.CODEWIRE_ICD) return;
    const found = E.searchCodes(window.CODEWIRE_ICD, codeQuery, codeSide);
    $('#code-count').textContent = `${found.length.toLocaleString()} ${found.length === 1 ? 'match' : 'matches'}${found.length ? ' · tap to copy' : ''}`;
    out.innerHTML = found.length ? `<ul class="ticket-book">${found.slice(0, codeLimit).map(([code, desc]) => `<li><button class="trow" data-copy="${esc(code)}" aria-label="Copy ${esc(code)}: ${esc(desc)}"><b>${esc(code)}</b><span>${esc(desc)}</span></button></li>`).join('')}</ul>${found.length > codeLimit ? '<button class="btn" style="width:100%;margin-top:12px" data-more>Show 40 more</button>' : ''}` : '<div class="empty"><b>No matches</b>Try fewer words or another side.</div>';
  }
  function mdm() {
    const lv = () => ['Minimal', 'Low', 'Moderate', 'High'];
    $('#tool').innerHTML = `<div class="pick"><span class="micro label">Patient</span><div class="seg" role="group" aria-label="Patient status">${[['established', 'Established'], ['new', 'New']].map(([v, l]) => `<button data-mdm="patient" data-v="${v}" aria-pressed="${mdmVals.patient === v}">${l}</button>`).join('')}</div></div>
      ${[['problems', 'Problems addressed'], ['data', 'Data analyzed'], ['risk', 'Risk of management']].map(([k, title]) => `<div class="pick"><span class="micro label">${title}</span><div class="seg" role="group" aria-label="${title}">${lv(k).map((l, i) => `<button data-mdm="${k}" data-v="${i}" aria-pressed="${mdmVals[k] === i}" ${k === 'data' && i === 0 ? 'aria-label="Minimal or none"' : ''}>${l}</button>`).join('')}</div></div>`).join('')}
      <div id="tool-result"></div>
      <p class="foot-note">Does not classify clinical details, judge medical necessity, or decide whether a separate E/M can be reported. 99211 is outside this model.</p>
      <div class="card srcbox section">${srcLinks(['grid', 'mdm'])}</div>`;
    renderMdm();
  }
  function renderMdm() {
    const v = [mdmVals.problems, mdmVals.data, mdmVals.risk], r = v.every(x => x !== null) ? E.mdm(v, mdmVals.patient) : null;
    $('#tool-result').innerHTML = r ? `<div class="card result ok" role="status"><span class="micro" style="color:var(--ink)">Office E/M level</span><div class="code">${r.code}</div><div class="lvl">${r.level} MDM</div><p>${r.qualifying.filter(Boolean).length} of 3 elements meet or exceed ${r.level.toLowerCase()}. ${r.rank < 3 ? 'Fewer than two reach the next level.' : 'At least two reach the highest level.'}</p><a class="link" href="#lesson/mdm">E/M by MDM lesson ›</a></div>` : '<div class="card result wait">Pick a level for all three elements</div>';
  }
  const dateLabel = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
  function globalTool() {
    $('#tool').innerHTML = `<div class="pick"><label><span class="micro label">Procedure date</span><input id="global-date" type="date" value="${esc(globalVals.date)}"></label></div>
      <div class="pick"><span class="micro label">Global indicator</span><div class="seg" role="group" aria-label="Global indicator">${[['0', '000'], ['10', '010'], ['90', '090']].map(([v, l]) => `<button data-global="${v}" aria-pressed="${globalVals.days === v}">${l}</button>`).join('')}</div></div>
      <div id="tool-result"></div>
      <p class="foot-note">Other indicators are not modeled. Dates alone do not decide whether a service is included.</p>
      <div class="card srcbox section">${srcLinks(['global'])}</div>`;
    $('#global-date').addEventListener('change', e => { globalVals.date = e.target.value; renderGlobal(); });
    renderGlobal();
  }
  function renderGlobal() {
    const r = globalVals.date && globalVals.days !== '' ? E.globalPeriod(globalVals.date, Number(globalVals.days)) : null;
    $('#tool-result').innerHTML = r ? `<div class="card result" role="status"><span class="micro">Last included day</span><div class="lvl" style="font-size:32px;letter-spacing:-.03em">${dateLabel(r.end)}</div><ol class="timeline"><li><span>Package starts</span><b>${dateLabel(r.start)}</b></li><li><span>Procedure</span><b>${dateLabel(r.surgery)}</b></li><li class="end"><span>Last included</span><b>${dateLabel(r.end)}</b></li><li><span>Next day</span><b>${dateLabel(r.next)}</b></li></ol><p>${r.total} calendar ${r.total === 1 ? 'day' : 'days'}.${globalVals.days === '90' ? ' A 90-day package also includes the day before.' : ''}</p><a class="link" href="#lesson/global">Global periods lesson ›</a></div>` : '<div class="card result wait">Pick a date and an indicator</div>';
  }

  /* ---------- Sources ---------- */
  function sources() {
    main.innerHTML = `<div class="sources"><section class="band sand dotted"><a class="back" href="#home">Home</a><h1 tabindex="-1" style="margin-top:6px">Sources</h1><p class="micro" style="margin-top:10px;color:var(--ink)">${D.sources.length} sources · Edition 2026.10</p></section>
      <div class="card">${D.sources.map(s => `<div class="src"><a class="srclink" style="padding:0;border:0" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(s.title)}</b></a><p>${esc(s.owner)} · ${esc(s.scope)} · ${esc(s.version)}</p></div>`).join('')}</div>
      <div class="card"><h2>About this edition</h2><p>Teaching summaries and hypothetical cases were drafted against the linked sources on October 14, 2026. The ICD-10 lookup comes from the CMS FY 2027 description file. Source checks and software tests are not an independent coding-expert review. No CME or payer approval is claimed.</p></div>
      <div class="card"><h2>Scope</h2><p>Code-set guidance explains classification and reporting. National Medicare guidance applies within Medicare. Local MAC guidance applies within its jurisdiction and dates; WPS J8 is the Indiana example, and First Coast and Novitas examples are not Indiana policy.</p></div>
      <div class="card"><h2>Privacy</h2><p>No patient notes, accounts, analytics or API calls. Lesson status, saved lessons and case answers stay in this browser.</p></div>
      <div class="card"><h2>Archive</h2><p>The earlier quick-reference app is kept as an unreviewed archive.</p><a class="back" href="archive/index.html">Open archive ›</a></div></div>`;
  }
  function notFound() { main.innerHTML = '<section class="band gold dotted"><h1 tabindex="-1">Not found</h1></section><a class="btn p" style="margin-top:20px" href="#home">Home</a>'; }

  /* ---------- routing ---------- */
  const ALIAS = {reference: 'home', '': 'home', course: 'learn', codes: 'tools/icd', explore: 'tools'};
  function route() {
    let [name, id] = location.hash.slice(1).split('/');
    if (name in ALIAS) { const a = ALIAS[name].split('/'); name = a[0]; id = a[1] || id; }
    dock('');
    const tab = {home: 'home', lesson: 'learn', learn: 'learn', practice: 'practice', tools: 'tools', sources: 'home'}[name];
    document.querySelectorAll('.tabbar a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const view = {home, learn, lesson, practice, tools, sources}[name];
    if (view) view(id); else notFound();
    document.title = (name === 'home' ? 'CodeWire' : (main.querySelector('h1')?.innerText || 'CodeWire') + ' · CodeWire');
    window.scrollTo(0, 0);
  }

  main.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const d = b.dataset;
    if ('toggleSearch' in d) { searchOpen = !searchOpen; if (!searchOpen) { search = ''; savedOnly = false; } learn(); }
    if ('savedOnly' in d) { savedOnly = !savedOnly; b.setAttribute('aria-pressed', savedOnly); renderStages(); }
    if ('reset' in d) { progress.read = []; progress.answers = {}; persist(); learn(); notify('Progress reset. Saved lessons kept.'); }
    if (d.save) { const id = d.save; progress.saved = saved(id) ? progress.saved.filter(x => x !== id) : [...progress.saved, id]; persist(); b.textContent = saved(id) ? '★ Saved' : '☆ Save lesson'; b.setAttribute('aria-pressed', saved(id)); notify(saved(id) ? 'Lesson saved' : 'Removed from saved'); }
    if ('toggleFilters' in d) { filtersOpen = !filtersOpen; practice(); }
    if (d.answer !== undefined) { const c = C.find(x => x.id === activeCase); if (progress.answers[c.id] === undefined) { progress.answers[c.id] = Number(d.answer); persist(); renderCase(); $('.feedback')?.scrollIntoView({behavior: 'smooth', block: 'nearest'}); } }
    if (d.retry) { delete progress.answers[d.retry]; persist(); renderCase(); }
    if (d.step) { const list = filtered(), i = list.findIndex(c => c.id === activeCase) + Number(d.step); if (i >= 0 && i < list.length) { activeCase = list[i].id; renderCase(); window.scrollTo({top: 0, behavior: 'smooth'}); } else if (i >= list.length) { location.hash = 'learn'; notify('End of these cases'); } }
    if (d.side) { codeSide = d.side; codeLimit = 40; document.querySelectorAll('[data-side]').forEach(x => x.setAttribute('aria-pressed', x === b)); renderCodes(); }
    if (d.query) { codeQuery = d.query; $('#code-search').value = codeQuery; codeLimit = 40; renderCodes(); }
    if ('more' in d) { codeLimit += 40; renderCodes(); }
    if (d.copy) { try { await navigator.clipboard.writeText(d.copy); notify('Copied ' + d.copy); } catch { notify('Copy unavailable here'); } }
    if (d.mdm) { mdmVals[d.mdm] = d.mdm === 'patient' ? d.v : Number(d.v); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderMdm(); }
    if (d.global !== undefined) { globalVals.days = d.global; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderGlobal(); }
  });
  $('#dock').addEventListener('click', e => {
    const b = e.target.closest('[data-read]'); if (!b) return; const id = b.dataset.read;
    progress.read = read(id) ? progress.read.filter(x => x !== id) : [...progress.read, id]; persist();
    b.textContent = read(id) ? 'Read ✓' : 'Mark as read'; b.classList.toggle('p', !read(id)); b.classList.toggle('mint', read(id)); b.setAttribute('aria-pressed', read(id));
    notify(read(id) ? 'Marked as read. Finish its 2 cases to complete it.' : 'Marked as unread');
  });
  window.addEventListener('hashchange', () => { route(); main.querySelector('h1')?.focus({preventScroll: true}); });
  document.addEventListener('keydown', e => { if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) { const i = $('#topic-search') || $('#code-search'); if (i) { e.preventDefault(); i.focus(); } } });
  $('.skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  route();

  // Offline + home-screen install
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(reg => reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => {
      if (w.state === 'installed' && navigator.serviceWorker.controller) { const bar = document.createElement('div'); bar.className = 'update-bar'; bar.setAttribute('role', 'status'); bar.innerHTML = '<span>New version ready</span><button type="button">Refresh</button>'; bar.querySelector('button').onclick = () => location.reload(); document.body.append(bar); }
    }); })).catch(() => {});
  }
})();
