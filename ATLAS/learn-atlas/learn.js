/* ATLAS Learn, in the look of the live product (demo.atlaslearn.ai). Logic comes from learn-tab/atlas-learn-prototype.html.
   Learners by URL: ?who=ayu | renewal | new | norole. Views: ?tab=Course | PALS | CBL | Assessment | path | skills | record */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var toastTimer;
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600); }

  // ==========================================================================
  // DATA
  // The Career Planner admin saves its edits in this browser; read them when present so both
  // prototypes show the same roles, paths and skills. Otherwise use the shared seed.
  // ==========================================================================
  var STORE = (function () {
    try { var v = localStorage.getItem(CAREER.STORE_KEY); if (v) { var o = JSON.parse(v); if (o && o.paths && o.roles) return o; } } catch (e) { /* use the seed */ }
    return CAREER.seed();
  })();
  // Only 7 PALS courses in this prototype (the shared sample has 16; real organisations have a handful).
  // Kept: the ones the sample learners use (p1, p2, p6 done or started, p5 and p8 assigned) plus two to explore.
  var PALS_KEEP = ['p1', 'p2', 'p3', 'p5', 'p6', 'p8', 'p13'];
  CAREER.CONTENT = CAREER.CONTENT.filter(function (c) { return c.kind !== 'PALS' || PALS_KEEP.indexOf(c.id) !== -1; });
  var CONTENT = {}; CAREER.CONTENT.forEach(function (c) { CONTENT[c.id] = c; });
  var SKILL_CAT = {}, CATS = {}, SKILL_NAME = {};
  STORE.categories.forEach(function (k) { CATS[k.id] = k; k.skills.forEach(function (s) { SKILL_CAT[s.id] = k.id; SKILL_NAME[s.id] = s.name; }); });
  function skillsOf(id) { var t = STORE.tags && STORE.tags[id]; return t ? t.map(function (x) { return x.s; }) : (CONTENT[id] ? CONTENT[id].skills : []); }
  function catsOf(id) { var out = []; skillsOf(id).forEach(function (s) { var k = SKILL_CAT[s]; if (k && out.indexOf(k) === -1) out.push(k); }); return out; }

  var KINDS = ['Course', 'PALS', 'CBL', 'Assessment'];
  var KIND_ONE = { Course: 'Course', PALS: 'PALS course', CBL: 'CBL role-play', Assessment: 'Assessment' };
  var KIND_MANY = { Course: 'Courses', PALS: 'PALS courses', CBL: 'CBL role-plays', Assessment: 'Assessments' };
  var KIND_SUB = {
    Course: 'Courses with lessons, imported (SCORM/xAPI) or built in ATLAS.',
    PALS: 'Personalised adaptive courses that adjust to how you answer.',
    CBL: 'Practise real conversations with an AI role-play partner.',
    Assessment: 'Checks assigned to you or open to everyone.'
  };
  var ILLU = { Course: 'courses', PALS: 'pals', CBL: 'cbl', Assessment: 'assessments' };
  var ICON = {
    Course: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5"/></svg>',
    PALS: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/></svg>',
    CBL: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H8l-5 4V5a2 2 0 012-2h14a2 2 0 012 2z"/><path d="M8 9h8M8 13h5"/></svg>',
    Assessment: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 12l2 2 4-4"/></svg>'
  };
  var I = {
    spark: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/></svg>',
    search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    bell: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg>',
    lock: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>'
  };
  var ASSETS = '../course-ux-prototypes/assets/';
  // Customer Service Essentials is built for real in the Courses prototype (handover version)
  var REAL = { c5: { page: '../course-ux-prototypes/handover/course.html?course=cs', resume: '../course-ux-prototypes/handover/lesson.html?course=cs&lesson=4', cover: ASSETS + 'courses/customer-service-cover.webp' } };

  // "Today" for the sample dates
  var TODAY = new Date(2026, 11, 15);
  function daysTo(iso) { var p = iso.split('-'); return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - TODAY) / 86400000); }
  function fmtDate(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  function dueText(iso) { var d = daysTo(iso); return d < 0 ? 'Overdue · ' + fmtDate(iso) : d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : 'Due ' + fmtDate(iso) + ' · in ' + d + ' days'; }

  // ==========================================================================
  // LEARNERS: the same four situations as the Career Planner learner prototype.
  //   s: done | prog   ago: days since it was completed (renewals count from here)   p: progress 0-1 (courses)
  //   score: last or best score (CBL, assessments)   picks: items chosen in a Choose-from stage
  //   due / assigned: deadlines and extra items from Groups   base: starting skill bands   extra: records from outside the catalogue
  // ==========================================================================
  var SEED = {
    ayu: { label: 'Mid-path', uid: 'u1', joined: 262, last: 'c5', lastNote: 'Lesson 4 of 8 · The moments that matter',
      state: { c1: { s: 'done', ago: 250 }, c2: { s: 'done', ago: 250 }, c3: { s: 'done', ago: 249 }, c4: { s: 'done', ago: 249 }, a1: { s: 'done', ago: 248, score: 90 },
        c5: { s: 'prog', p: 0.4 }, b1: { s: 'done', ago: 101, score: 82, tries: 2 }, p1: { s: 'done', ago: 30 }, p2: { s: 'prog', mastery: 0.45 }, c8: { s: 'prog', p: 0.2 } },
      picks: {},   // the Communication stage opens after Customer Experience; p1 and p2 were started on her own
      due: { c5: '2026-12-20', b2: '2026-12-31', p8: '2027-01-09' },
      assigned: { p8: 'Open Day volunteers' },
      base: { s_enq: 2, s_diff: 2, s_write: 2 }, extra: { x2: 260, x1: 200 } },
    renewal: { label: 'Renewal due', uid: 'u1', joined: 1130, nominated: true, last: '', lastNote: '',
      state: { c1: { s: 'done', ago: 1105 }, c2: { s: 'done', ago: 1080 }, c3: { s: 'done', ago: 1100 }, c4: { s: 'done', ago: 1100 }, a1: { s: 'done', ago: 1090, score: 85 },
        c5: { s: 'done', ago: 700 }, b1: { s: 'done', ago: 690, score: 88, tries: 3 }, b2: { s: 'done', ago: 680, score: 79, tries: 2 },
        p1: { s: 'done', ago: 600 }, p2: { s: 'done', ago: 595 }, p6: { s: 'done', ago: 590 }, a2: { s: 'done', ago: 580, score: 92 } },
      picks: { st4: ['p1', 'p2', 'p6'] },   // Growth (Emerging leaders) is open: nominated by HR, Leadership basics still to pick
      due: {}, assigned: {},
      base: { s_enq: 3, s_diff: 2, s_write: 3, s_pres: 2, s_recov: 2 }, extra: { x2: 1125, x1: 800 } },
    'new': { label: 'New joiner', uid: 'u5', joined: 2, last: '', lastNote: '',
      state: {}, picks: {}, due: {}, assigned: {}, base: {}, extra: {} },
    norole: { label: 'No role', uid: 'u21', joined: 40, last: 'c2', lastNote: 'Lesson 2 of 5',
      state: { c1: { s: 'done', ago: 30 }, c2: { s: 'prog', p: 0.35 } },
      picks: {},
      due: { c2: '2026-12-26', c3: '2026-12-26', c4: '2026-12-26', a1: '2027-01-02' },
      assigned: { p5: 'Front desk cover' }, base: {}, extra: {} }
  };
  // Live copies: "Complete next item", Start and picks change them; switching learner or Reset starts again
  var PEOPLE = {};
  function resetPerson(who) { PEOPLE[who] = JSON.parse(JSON.stringify(SEED[who])); }
  Object.keys(SEED).forEach(resetPerson);
  // Records from before Career Planner and offline sessions sit in the same learning record
  var EXTRA = {
    x1: { kind: 'Offline', title: 'First aid workshop', mins: 180, skills: ['s_well'], offline: true },
    x2: { kind: 'Course', title: 'Getting started with ATLAS', mins: 15, skills: [] }
  };

  // ==========================================================================
  // STATE (prototype controls + page state). Kept in the URL so a link opens the same view.
  // ==========================================================================
  var PLAN_TABS = ['path', 'skills', 'record'];   // My path, My skills, and the learning record (opened from My path)
  var q0 = new URLSearchParams(location.search);
  var S = {
    tab: KINDS.indexOf(q0.get('tab')) !== -1 || PLAN_TABS.indexOf(q0.get('tab')) !== -1 ? q0.get('tab') : 'foryou',
    who: PEOPLE[q0.get('who')] ? q0.get('who') : 'ayu',
    cbl: true,   // CBL is on for the org in this prototype; kindsOn() still respects it (L-08)
    q: '', fk: 'All', fs: '', rec: 'all'   // search, pool filters (My path), record filter
  };
  var EVENT = '';   // message after completing something (stage done, next stage open)
  function syncUrl() {
    var p = new URLSearchParams();
    if (S.tab !== 'foryou') p.set('tab', S.tab);
    if (S.who !== 'ayu') p.set('who', S.who);
    var qs = p.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }
  function isCareer() { return PLAN_TABS.indexOf(S.tab) !== -1; }   // My Career: its own top-bar item
  function validTab(t) { return t === 'foryou' || PLAN_TABS.indexOf(t) !== -1 || kindsOn().indexOf(t) !== -1; }
  function kindsOn() { return KINDS.filter(function (k) { return k !== 'CBL' || S.cbl; }); }   // L-08: only types enabled for the org
  function enabled(id) { return CONTENT[id] && kindsOn().indexOf(CONTENT[id].kind) !== -1; }

  // ==========================================================================
  // PLAN: the learner's paths in order (Career Planner model), with which stage is open
  // ==========================================================================
  function person() {
    var P = PEOPLE[S.who]; var u = STORE.staff.filter(function (x) { return x.id === P.uid; })[0] || {};
    return { P: P, u: u, role: STORE.roles.filter(function (r) { return r.id === u.role; })[0] || null, nominated: P.nominated != null ? P.nominated : !!u.nominated };
  }
  function stOf(id) { return PEOPLE[S.who].state[id] || null; }
  // An item counts while it has not expired. Renewal items (compliance) come back when they expire;
  // while one is being renewed it still counts as "ever done", so later stages stay open.
  var DAY = 86400000;
  function agoDate(n) { return new Date(TODAY.getTime() - n * DAY); }
  function fmtLong(d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function daysFrom(d) { return Math.round((d - TODAY) / DAY); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function renewYears(id) {
    var y = 0;
    STORE.paths.forEach(function (p) { p.stages.forEach(function (st) { (st.items || []).forEach(function (it) { if (it.c === id && it.renew) y = Math.max(y, +it.renew); }); }); });
    return y;
  }
  function doneDate(id) { var s = stOf(id); return s && (s.s === 'done' || s.renewing) ? agoDate(s.ago || 0) : null; }
  function expiry(id) { var y = renewYears(id), d = doneDate(id); if (!y || !d) return null; var e = new Date(d); e.setFullYear(e.getFullYear() + y); return e; }
  function isExpired(id) { var e = expiry(id); return !!(e && e <= TODAY); }
  function renewSoon(id) { var e = expiry(id); return !!(e && e > TODAY && daysFrom(e) <= 30); }
  function everDone(id) { var s = stOf(id); return !!(s && (s.s === 'done' || s.renewing)); }
  function isDone(id) { var s = stOf(id); return !!(s && s.s === 'done') && !isExpired(id); }

  function plan() {
    var me = person(), out = [];
    STORE.paths.forEach(function (p) {
      if (!p.active) return;
      var mine = p.type === 'foundation' || (p.type === 'role' && me.role && p.roles.indexOf(me.role.id) !== -1) || (p.type === 'growth' && me.nominated);
      if (mine) out.push(p);
    });
    var order = { foundation: 0, role: 1, growth: 2 };
    out.sort(function (a, b) { return order[a.type] - order[b.type]; });
    var open = true, steps = [];
    out.forEach(function (p) {
      p.stages.forEach(function (st) {
        var items = st.type === 'choose' ? (PEOPLE[S.who].picks[st.id] || []).slice() : st.items.map(function (x) { return x.c; });
        items = items.filter(enabled);
        var need = st.type === 'choose' ? st.n : items.length;
        var doneN = items.filter(isDone).length, everN = items.filter(everDone).length;
        var complete = need > 0 && doneN >= need, ever = need > 0 && everN >= need;
        // renew: finished once, but an item expired. The stages after it stay open.
        var state = complete ? 'done' : ever ? 'renew' : (open ? 'now' : 'locked');
        if (!ever) open = false;
        steps.push({ path: p, stage: st, items: items, need: need, done: Math.min(doneN, need), state: state, toPick: st.type === 'choose' ? Math.max(0, st.n - items.length) : 0 });
      });
    });
    return steps;
  }
  function planItems(steps) { var ids = []; steps.forEach(function (s) { s.items.forEach(function (id) { if (ids.indexOf(id) === -1) ids.push(id); }); }); return ids; }

  // Status of any item for this learner: done, prog, todo (assigned or open in the plan), later (in a locked stage), avail
  function status(id, steps) {
    var s = stOf(id);
    if (s && s.s === 'prog') return 'prog';
    if (s && s.s === 'done' && !isExpired(id)) return 'done';
    var P = PEOPLE[S.who];
    if (P.assigned[id] || P.due[id]) return 'todo';
    for (var i = 0; i < steps.length; i++) if (steps[i].items.indexOf(id) !== -1) return steps[i].state === 'locked' ? 'later' : 'todo';
    return 'avail';
  }
  function source(id, steps) {
    var P = PEOPLE[S.who];
    if (P.assigned[id]) return 'Assigned · ' + P.assigned[id];
    for (var i = 0; i < steps.length; i++) if (steps[i].items.indexOf(id) !== -1) return 'In your plan · ' + steps[i].stage.name;
    var s = stOf(id); if (s) return 'Started by you';
    return '';
  }
  // L-06: one format for every card. Courses have a lesson count; the other types show what they have.
  function progressLine(id, st) {
    var c = CONTENT[id], s = stOf(id) || {};
    if (st === 'todo' && isExpired(id)) return { label: 'Renewal due', pct: null };
    if (st === 'done') return { label: 'Completed' + (s.score != null ? ' · ' + (c.kind === 'CBL' ? 'best ' : '') + s.score + '%' : ''), pct: null };
    if (st === 'prog') return c.kind === 'Course' && s.p != null ? { label: 'In progress', pct: Math.round(s.p * 100) } : { label: 'In progress', pct: null };
    if (st === 'later') return { label: 'Later in your plan', pct: null };
    if (st === 'todo') return { label: 'Not started', pct: null };
    return { label: 'Available', pct: null };
  }
  function href(id) { return REAL[id] ? REAL[id].page : '#'; }
  function linkAttrs(id) { return REAL[id] ? 'href="' + REAL[id].page + '"' : 'href="#" data-open="' + id + '"'; }
  function kindTag(k, big) { return '<span class="kind k-' + k + '"><i>' + ICON[k] + '</i>' + (big ? '' : esc(KIND_ONE[k])) + '</span>'; }

  // ==========================================================================
  // RENDER
  // ==========================================================================
  var HELP_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>';
  function renderAppbar() {
    var career = isCareer();
    // [label, current page, tab it opens]; items without a tab are outside this preview
    var items = [['Dashboard', false], ['Learn', !career, 'foryou'], ['My Career', career, 'path'], ['Performance', false]];
    var nav = function (cls) {
      return '<nav class="appnav' + cls + '" aria-label="Main">' + items.map(function (x) {
        var act = x[2] ? ' data-tab="' + x[2] + '"' : ' data-toast="' + esc(x[0]) + ' is outside this preview"';
        return '<a href="#"' + (x[1] ? ' aria-current="page"' : '') + act + '>' + esc(x[0]) + '</a>';
      }).join('') + '</nav>';
    };
    var me = person(), due = dueList().length;
    $('#appbar').innerHTML = '<div class="in"><a class="logo" href="#" data-toast="Dashboard is outside this preview"><img src="' + ASSETS + 'atlas-logo-480.png" alt="ATLAS by HeyHi"></a>' +
      nav('') + '<div class="appright"><button type="button" class="bell" data-toast="Notifications are outside this preview" aria-label="Notifications' + (due ? ', ' + due + ' new' : '') + '">' + I.bell + (due ? '<b>' + due + '</b>' : '') + '</button><button type="button" class="help" data-toast="Help is outside this preview">' + HELP_ICON + '<span>Help</span></button><span class="avatar" title="' + esc(me.u.name || '') + '">' + esc((me.u.name || 'A').charAt(0)) + '</span></div></div>' + nav(' m');
  }

  // On narrow screens the tab rows scroll sideways: keep the current tab in view
  function showCurrentTab() {
    $$('.lpills, .ctabs, .appnav.m').forEach(function (row) {
      var on = row.querySelector('[aria-selected="true"], [aria-current="page"]');
      if (on) row.scrollLeft += on.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - on.offsetWidth) / 2;
    });
  }
  function render() { renderPage(); showCurrentTab(); }
  function renderPage() {
    renderAppbar();
    var app = $('#app'), steps = plan();
    if (!validTab(S.tab)) S.tab = 'foryou';
    if (isCareer()) {
      app.innerHTML = '<div class="hero"><div class="in">' + careerHeadHtml(steps) + '</div></div><div class="page">' + careerTabsHtml() + '<div id="results">' + panelHtml(steps) + '</div></div>';
      document.title = { path: 'My path', skills: 'My skills', record: 'Learning record' }[S.tab] + ' · My Career · ATLAS';
      return;
    }
    app.innerHTML = heroHtml() + '<div class="page">' + learnHeadHtml() + '<div id="results" role="tabpanel" aria-labelledby="tab-' + S.tab + '">' + panelHtml(steps) + '</div></div>';
    document.title = (S.tab === 'foryou' ? 'Learn' : KIND_MANY[S.tab]) + ' · ATLAS';
  }

  // ==========================================================================
  // TABS LAYOUT (proposed)
  // ==========================================================================
  function searchHtml() {
    return '<div class="search">' + I.search + '<label class="sr-only" for="q">Search all learning activities</label><input id="q" type="search" placeholder="Search all learning" value="' + esc(S.q) + '" autocomplete="off"></div>';
  }
  function learnHeadHtml() {
    return '<div class="learn-head">' + tabsHtml() + searchHtml() + '</div>';
  }
  // Banner: the product's own images, loaded from the demo like the Courses prototype does. [line, image]
  var DEMO = 'https://demo.atlaslearn.ai/assets/';
  var HERO = {
    foryou: ['Pick up where you left off, and see what comes next.', 'avatar-learner-banner-DG2N_tQt.png'],
    Course: ['Your enrolled and available courses.', 'banner-books-laptop-BRBkJyND.png'],
    PALS: ['Build your knowledge with courses that adapt to you.', 'banner-pals-student-BdpiJ-S1.png'],
    CBL: ['Sharpen your skills in AI-powered conversations.', 'avatar-jen-PlczQeCc.png'],
    Assessment: ['Check what you know and see your results.', '']
  };
  function heroHtml() {
    var x = HERO[S.tab];
    return '<div class="hero hero-' + S.tab + '"><div class="in"><div><h1>Learn</h1><p>' + x[0] + '</p></div>' +
      (x[1] ? '<div class="pic">' + (S.tab === 'CBL' ? '<span>Hi, I\u2019m Jen</span>' : '') + '<img src="' + DEMO + x[1] + '" alt=""></div>' : '') + '</div></div>';
  }
  var FORYOU_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>';
  // Learn tabs as a segmented control: For you, then the activity types
  function tabsHtml() {
    var pill = function (k, name, count) {
      var on = S.tab === k;
      return '<button type="button" role="tab" id="tab-' + k + '" data-tab="' + k + '" aria-selected="' + on + '" aria-controls="results" tabindex="' + (on ? '0' : '-1') + '" class="lpill">' + esc(name) + (count != null ? '<em>' + count + '</em>' : '') + '</button>';
    };
    return '<div class="lpills" role="tablist" aria-label="Learn">' + pill('foryou', 'For you') +
      kindsOn().map(function (k) { return pill(k, KIND_MANY[k], countOf(k)); }).join('') + '</div>';
  }
  // What sits under the tabs: search results, an activity type, or one of the plan views
  function panelHtml(steps) {
    if (S.q.trim() || KINDS.indexOf(S.tab) !== -1) return resultsHtml(steps);
    return ({ path: myPathHtml, skills: mySkillsHtml, record: recordHtml }[S.tab] || forYouHtml)(steps);
  }

  // The learner's pathway: the Foundation and role stages only, so the count matches the stepper.
  // Items assigned through Groups are not part of it; they show in "Due and assigned" instead.
  function overall(steps) {
    var items = planItems(steps), need = 0, done = 0;
    steps.forEach(function (s) { need += s.need; done += s.done; });
    return { items: items, need: need, done: done, pct: need ? Math.round(done / need * 100) : 0 };
  }
  // Default covers: a line drawing per course, on a ground per skill category. Uploaded covers win.
  var COVER = { c1: 'shield', c2: 'lock', c3: 'helmet', c4: 'book', c6: 'mail', c7: 'flag', c8: 'calm', c9: 'folder' };
  var KIND_COVER = { Course: 'book', PALS: 'adapt', CBL: 'talk', Assessment: 'check' };
  var CAT_GROUND = { k1: 'deep', k2: 'amber', k3: 'pale', k4: 'orange', k5: 'cream' };
  function coverOf(id, tile) {
    if (REAL[id] && REAL[id].cover) return '<img src="' + REAL[id].cover + '" alt="">';
    return ATLAS_ART.cover(COVER[id] || KIND_COVER[CONTENT[id].kind], CAT_GROUND[catsOf(id)[0]] || 'deep', tile);
  }
  function barHtml(pct, label) {
    return '<div class="bar" role="img" aria-label="' + esc(label) + '"><i style="width:' + pct + '%"></i></div>';
  }

  function forYouHtml(steps) {
    return '<section class="sheet" aria-labelledby="mapH">' + mapHtml(steps) + '<div class="sheet-b">' + nextHtml(steps) + dueColHtml() + '</div></section>' + skillsSummaryHtml();
  }

  // The one thing to look at first: continue (or start), with deadlines beside it
  // The one thing to do now: continue, renew, start, or choose
  function nextHtml(steps) {
    var P = PEOPLE[S.who], now = steps.filter(function (s) { return s.state === 'now'; })[0], ren = renewalIds()[0];
    var wrap = function (art, title, line, extra, cta) {
      return '<div class="next"><div class="ncover">' + art + '</div><div class="nbody"><h2>' + title + '</h2><p>' + line + '</p>' + extra + '<div class="cta">' + cta + '</div></div></div>';
    };
    if (P.last && enabled(P.last)) {
      var c = CONTENT[P.last], s = stOf(P.last) || {}, pct = s.p != null ? Math.round(s.p * 100) : null, real = REAL[P.last], due = P.due[P.last];
      return wrap(coverOf(P.last, true), esc(c.title), esc(KIND_ONE[c.kind]) + ' · ' + esc(P.lastNote), pct != null ? '<div class="pr">' + barHtml(pct, pct + '% complete') + '<span>' + pct + '%</span></div>' : '',
        '<a class="btn primary" ' + (real ? 'href="' + real.resume + '"' : 'href="#" data-open="' + P.last + '"') + '>Continue</a>' + (due ? dueLabel(P.last) : ''));
    }
    var id = ren || (now && now.items.filter(function (x) { return !isDone(x); })[0]);
    if (id) {
      var f = CONTENT[id];
      return wrap(coverOf(id, true), esc(f.title), ren ? 'Expired on ' + fmtLong(expiry(id)) + '. Renew it to keep your compliance up to date.' : (overall(steps).done ? 'Next on your route. ' : 'The first stop on your route. ') + esc(KIND_ONE[f.kind]) + ', ' + f.mins + ' min.', '',
        '<a class="btn primary" ' + linkAttrs(id) + '>' + (ren ? 'Renew' : 'Start') + '</a>');
    }
    if (now && now.toPick) return wrap(ATLAS_ART.cover('adapt', 'amber', true), 'Choose your next ' + now.toPick, esc(now.stage.name) + ' lets you pick what suits you.', '', '<button class="btn primary" type="button" data-tab="path">Choose in My path</button>');
    return wrap(ATLAS_ART.cover('flag', 'deep', true), 'You have reached the end of your route', 'Everything in your plan is complete. Explore more in Courses, or see where your skills can grow.', '', '<button class="btn primary" type="button" data-tab="skills">See my skills</button>');
  }
  function dueColHtml() {
    var due = dueList();
    return '<div class="due-col"><h3>Due and assigned</h3>' + (due.length ? due.slice(0, 3).map(function (id) {
      return '<a ' + linkAttrs(id) + '><span class="t">' + esc(CONTENT[id].title) + '</span><span class="s">' + esc(KIND_ONE[CONTENT[id].kind]) + ' · ' + dueLabel(id) + '</span></a>';
    }).join('') + (due.length > 3 ? '<span class="muted">and ' + (due.length - 3) + ' more</span>' : '')
      : '<p class="muted">Nothing due. Deadlines and learning your organisation assigns show here.</p>') + '</div>';
  }

  // Overall pathway, compact: one progress line, a stepper, and what is next
  // The pathway as a route: legs are stages, the orange point is the learner
  function mapHtml(steps) {
    var me = person(), o = overall(steps), now = steps.filter(function (s) { return s.state === 'now'; })[0];
    var stops = steps.map(function (s) {
      return { name: s.stage.name, state: s.state, need: s.need, done: s.done, note: s.state === 'renew' ? 'Renewal due' : s.state === 'locked' ? 'Opens later' : s.done + ' of ' + s.need };
    });
    return '<div class="map"><div class="map-h"><div><h2 id="mapH">' + (me.role ? 'Your route as ' + esc(me.role.title) : 'Your route as new staff') + '</h2><p>' + o.done + ' of ' + o.need + ' activities done.' +
      (now ? ' Now in ' + esc(now.stage.name) + '.' : '') + (me.role ? '' : ' Role learning joins your route once HR gives you a role.') + '</p></div>' +
      '<button class="btn onmap" type="button" data-tab="path">See my path</button></div>' + ATLAS_ART.route(stops, esc) + '</div>';
  }

  // ---- Due and assigned (L-04): used by the For you block ----
  function dueList() {
    var P = PEOPLE[S.who], open = function (id) { return enabled(id) && !isDone(id); };
    var ren = renewalIds(), soon = planItems(plan()).filter(function (id) { return enabled(id) && isDone(id) && renewSoon(id); }).sort(function (a, b) { return expiry(a) - expiry(b); });
    var dated = Object.keys(P.due).filter(open).filter(function (id) { return ren.indexOf(id) === -1; }).sort(function (a, b) { return daysTo(P.due[a]) - daysTo(P.due[b]); });
    var undated = Object.keys(P.assigned).filter(function (id) { return open(id) && !P.due[id]; });
    return ren.concat(soon, dated, undated);
  }
  // "Due 20 Dec · in 5 days" in red when close, or "Assigned · Front desk cover" when there is no date
  function dueLabel(id) {
    var P = PEOPLE[S.who];
    if (isExpired(id)) return '<span class="due soon">Expired ' + fmtLong(expiry(id)) + ' · renew now</span>';
    if (isDone(id) && renewSoon(id)) { var d = daysFrom(expiry(id)); return '<span class="due' + (d <= 7 ? ' soon' : '') + '">Renew by ' + expiry(id).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · in ' + plural(d, 'day') + '</span>'; }
    if (!P.due[id]) return '<span class="muted">Assigned · ' + esc(P.assigned[id]) + '</span>';
    return '<span class="due' + (daysTo(P.due[id]) <= 7 ? ' soon' : '') + '">' + dueText(P.due[id]) + '</span>';
  }
  function deptName(id) { var d = STORE.departments.filter(function (x) { return x.id === id; })[0]; return d ? d.name : ''; }
  function prevName(steps, s) { var i = steps.indexOf(s); for (var j = i - 1; j >= 0; j--) if (steps[j].state !== 'done') return steps[j].stage.name; return 'the stage before'; }

  function countOf(k) { return CAREER.CONTENT.filter(function (c) { return c.kind === k; }).length; }
  var ORDER = { prog: 0, todo: 1, later: 2, done: 3, avail: 4 };
  function sortIds(ids, steps) {
    var P = PEOPLE[S.who];
    return ids.slice().sort(function (a, b) {
      var sa = ORDER[status(a, steps)], sb = ORDER[status(b, steps)];
      if (sa !== sb) return sa - sb;
      var da = P.due[a] ? daysTo(P.due[a]) : 9999, db = P.due[b] ? daysTo(P.due[b]) : 9999;
      return da - db;
    });
  }
  function resultsHtml(steps) {
    steps = steps || plan();
    var ks = kindsOn();
    var tabbed = KINDS.indexOf(S.tab) !== -1;
    var shown = tabbed ? [S.tab] : ks;
    var term = S.q.trim().toLowerCase();
    if (term) {
      var hits = CAREER.CONTENT.filter(function (c) {
        if (shown.indexOf(c.kind) === -1) return false;
        var hay = (c.title + ' ' + KIND_ONE[c.kind] + ' ' + catsOf(c.id).map(function (k) { return CATS[k].name; }).join(' ')).toLowerCase();
        return hay.indexOf(term) !== -1;
      }).map(function (c) { return c.id; });
      if (!hits.length) return '<div class="empty" role="status"><h3>No activities match "' + esc(S.q) + '"</h3><p>Try another word' + (shown.length < ks.length ? ', or search from For you to look in every type.' : '.') + '</p>' +
        '<button class="btn" type="button" data-clear>Clear search</button></div>';
      return '<section class="type-sec" aria-live="polite"><header><div><h2 class="sec-title">' + hits.length + ' result' + (hits.length > 1 ? 's' : '') + ' for "' + esc(S.q) + '"</h2><p class="sec-sub">Across ' + (shown.length === ks.length ? 'all activity types' : esc(KIND_MANY[shown[0]])) + '</p></div><button class="link" type="button" data-clear>Clear search</button></header>' +
        '<div class="grid">' + sortIds(hits, steps).map(function (id) { return cardHtml(id, steps); }).join('') + '</div></section>';
    }
    return typeTabHtml(S.tab, steps);
  }

  // ==========================================================================
  // TYPE TABS: Your learning, Explore, Completed (folded). Each type has its own card;
  // the status words are the same everywhere (L-06).
  // ==========================================================================
  // Sample scenario lines for the CBL cards (the Career Planner data has titles only)
  var SCENARIO = {
    b1: { who: 'Mrs Tan', role: 'Parent, calling about Primary 1', line: 'I saw your school at the open day. Can you tell me how admissions work and when I need to apply?' },
    b2: { who: 'Mr Lim', role: 'Parent, upset', line: 'The school bus was 40 minutes late again today and nobody called me. This is the third time.' },
    b3: { who: 'Your team', role: 'Four admissions officers', line: 'Run a 15-minute weekly meeting: one person is quiet, one keeps going off topic.' },
    b4: { who: 'Daniel', role: 'Colleague', line: 'Daniel\u2019s replies to parents are often late. Give him feedback he can act on.' },
    b5: { who: 'Staff briefing', role: 'Teachers and office staff', line: 'Explain the new leave policy and answer the questions people will ask.' }
  };
  function catNames(id) { return catsOf(id).map(function (k) { return CATS[k].name; }).join(', '); }
  // quiet: no pill for "Available" (the Explore heading already says it)
  function stPill(id, steps, quiet) {
    var st = status(id, steps);
    if (quiet && st === 'avail') return '';
    return '<span class="st ' + st + '">' + (st === 'later' ? I.lock + ' ' : st === 'done' ? I.check + ' ' : '') + ({ done: 'Completed', prog: 'In Progress', later: 'Locked' }[st] || 'Not Started') + '</span>';
  }
  // Under the title: the deadline, why it is here, or when it opens
  function whyLine(id, steps) {
    var P = PEOPLE[S.who], st = status(id, steps);
    if (isExpired(id) || (P.due[id] && st !== 'done')) return dueLabel(id);
    if (st === 'prog') return '';
    if (st === 'later') { var s = steps.filter(function (x) { return x.items.indexOf(id) !== -1; })[0]; return '<span class="st-note">' + I.lock + ' Opens after ' + esc(s ? prevName(steps, s) : 'earlier stages') + '</span>'; }
    var src = source(id, steps);
    return src ? '<span class="st-note">' + esc(src) + '</span>' : '';
  }

  function typeTabHtml(k, steps) {
    var ids = sortIds(CAREER.CONTENT.filter(function (c) { return c.kind === k; }).map(function (c) { return c.id; }), steps);
    var by = { mine: [], avail: [], done: [] };
    ids.forEach(function (id) { var st = status(id, steps); (st === 'done' ? by.done : st === 'avail' ? by.avail : by.mine).push(id); });
    var h = '<section class="type-sec tabbed" id="sec-' + k + '" aria-label="' + esc(KIND_MANY[k]) + '">';
    if (!ids.length) return h + '<div class="empty"><h3>No ' + esc(KIND_MANY[k].toLowerCase()) + ' yet</h3><p>When your organisation adds some, they show here.</p></div></section>';
    // view(ids, steps, explore): "Your learning" may use a larger layout than "Explore"
    var view = { Course: courseGroup, PALS: palsGroup, CBL: cblGroup, Assessment: assessGroup }[k];
    if (k === 'PALS') {
      var rec = recommendPals(ids, steps);
      if (rec) {
        h += palsRecHtml(rec, steps);
        var drop = function (list) { return list.filter(function (id) { return id !== rec.id; }); };
        by.mine = drop(by.mine); by.avail = drop(by.avail);
      }
    }
    var group = function (title, list, explore) { return '<div class="tgroup"><h2>' + title + ' <span>' + list.length + '</span></h2>' + view(list, steps, explore) + '</div>'; };
    if (by.mine.length) h += group('Your learning', by.mine, false);
    // For assessments the result is the point, so it is shown, not folded away
    if (k === 'Assessment' && by.done.length) h += '<div class="tgroup"><h2>Results <span>' + by.done.length + '</span></h2>' + resultRows(by.done) + '</div>';
    if (by.avail.length) h += group('Explore', by.avail, true);
    if (k !== 'Assessment' && by.done.length) h += '<details class="tdone"><summary>Completed (' + by.done.length + ')</summary>' + doneRows(by.done, steps) + '</details>';
    return h + '</section>';
  }
  function doneRows(ids, steps) {
    return '<div class="rows">' + ids.map(function (id) {
      var c = CONTENT[id], pl = progressLine(id, 'done');
      return '<a ' + linkAttrs(id) + '><span><span class="t">' + esc(c.title) + '</span><span class="s"><span>' + c.mins + ' min · ' + esc(catNames(id)) + '</span></span></span>' +
        '<span class="st done">' + I.check + ' ' + esc(pl.label) + '</span></a>';
    }).join('') + '</div>';
  }

  // Courses: cover card with the next step
  function courseGroup(ids, steps) {
    var P = PEOPLE[S.who];
    return '<div class="cgrid">' + ids.map(function (id) {
      var c = CONTENT[id], st = status(id, steps), pl = progressLine(id, st);
      var where = id === P.last && P.lastNote ? P.lastNote.split(' · ')[0] : pl.pct + '%';
      var cta = { prog: 'Continue', todo: 'Start', avail: 'View course' }[st];
      return '<article class="ccard"><div class="thumb">' + coverOf(id) + stPill(id, steps) + '</div>' +
        '<div class="body"><h3><a ' + linkAttrs(id) + '>' + esc(c.title) + '</a></h3><div class="facts">' + c.mins + ' min · ' + esc(catNames(id)) + '</div>' +
        (pl.pct != null ? '<div class="pr">' + barHtml(pl.pct, pl.pct + '% complete') + '<span>' + esc(where) + '</span></div>' : '') +
        '<div class="foot">' + (whyLine(id, steps) || '<span></span>') + (cta ? '<span class="btn sm' + (st === 'avail' ? '' : ' primary') + '" aria-hidden="true">' + cta + '</span>' : '') + '</div></div></article>';
    }).join('') + '</div>';
  }

  // PALS: mastery instead of % done, because the course adapts to the learner (open question "progress").
  // Sample rule: completed = Proficient, in progress = Developing (with its mastery value), otherwise Not started.
  function masteryOf(id) {
    var s = stOf(id) || {};
    if (s.s === 'done') return { v: 1, label: 'Proficient' };
    if (s.s === 'prog') return { v: s.mastery != null ? s.mastery : 0.4, label: 'Developing' };
    return { v: 0, label: 'Not started' };
  }
  // Mastery as a short route: start, Developing, Proficient. The orange point is the learner.
  function masteryHtml(m) {
    var pct = Math.round(m.v * 100);
    return '<div class="mroute" role="img" aria-label="Mastery: ' + m.label + (m.v > 0 && m.v < 1 ? ', ' + pct + '%' : '') + '"><div class="ml"><i class="go" style="width:' + pct + '%"></i><i class="s' + (m.v > 0 ? ' on' : '') + '" style="left:0"></i>' +
      '<i class="s' + (m.v >= 0.33 ? ' on' : '') + '" style="left:33%"></i><i class="s' + (m.v >= 1 ? ' on' : '') + '" style="left:100%"></i>' + (m.v > 0 && m.v < 1 ? '<i class="me" style="left:' + pct + '%"></i>' : '') + '</div>' +
      '<div class="mt" aria-hidden="true"><span>Start</span><span>Developing</span><span>Proficient</span></div></div>';
  }
  function skillList(id) { return skillsOf(id).map(function (x) { return SKILL_NAME[x] || x; }).join(', '); }
  // One PALS course to point at: due soonest, then assigned, then in progress, then one that builds a skill of the learner's role
  function recommendPals(ids, steps) {
    var P = PEOPLE[S.who], open = ids.filter(function (id) { return !isDone(id) && status(id, steps) !== 'later'; });
    if (!open.length) return null;
    var due = open.filter(function (id) { return P.due[id]; }).sort(function (a, b) { return daysTo(P.due[a]) - daysTo(P.due[b]); })[0];
    if (due) return { id: due, why: dueText(P.due[due]) + ' · set by your organisation' };
    var asg = open.filter(function (id) { return P.assigned[id]; })[0];
    if (asg) return { id: asg, why: 'Assigned to you · ' + P.assigned[asg] };
    var prog = open.filter(function (id) { return status(id, steps) === 'prog'; })[0];
    if (prog) return { id: prog, why: 'You started this one' };
    var me = person(), roleSkills = me.role ? me.role.skills.map(function (x) { return x.s; }) : [];
    var fit = open.filter(function (id) { return skillsOf(id).some(function (x) { return roleSkills.indexOf(x) !== -1; }); })[0];
    if (fit) return { id: fit, why: 'Builds a skill your role needs' };
    return { id: open[0], why: 'A good place to start' };
  }
  function ctaOf(id, steps) { var st = status(id, steps); return st === 'prog' ? 'Continue' : st === 'done' ? 'Review' : st === 'later' ? '' : 'Start'; }
  function palsRecHtml(rec, steps) {
    var c = CONTENT[rec.id];
    return '<section class="prec" aria-labelledby="precH"><div class="pcover">' + coverOf(rec.id, true) + '</div>' +
      '<div class="body"><h2 id="precH"><a ' + linkAttrs(rec.id) + '>' + esc(c.title) + '</a></h2><p><b>Recommended next.</b> ' + esc(rec.why) + '</p>' +
      '<p class="muted">' + c.mins + ' min · builds ' + esc(skillList(rec.id)) + '</p>' +
      '<div class="cta"><span class="btn primary" aria-hidden="true">' + ctaOf(rec.id, steps) + '</span></div></div>' +
      '<div class="mside"><b>Your mastery</b>' + masteryHtml(masteryOf(rec.id)) + '<p>The questions adapt to how you answer, so there is no fixed length.</p></div></section>';
  }
  function palsGroup(ids, steps) {
    return '<div class="mgrid">' + ids.map(function (id) {
      var c = CONTENT[id], cta = ctaOf(id, steps), why = whyLine(id, steps);
      return '<article class="mcard"><div class="th"><h3><a ' + linkAttrs(id) + '>' + esc(c.title) + '</a></h3>' + stPill(id, steps) + '</div><p class="sk">' + c.mins + ' min · builds ' + esc(skillList(id)) + '</p>' + masteryHtml(masteryOf(id)) +
        '<div class="foot">' + (why || '<span></span>') + (cta ? '<span class="btn sm' + (status(id, steps) === 'avail' ? '' : ' primary') + '" aria-hidden="true">' + cta + '</span>' : '') + '</div></article>';
    }).join('') + '</div>';
  }

  // CBL: the situation, who you talk to, attempts and best score
  // CBL: what the other person says, in the logo's speech bubble. Scenes without a spoken line show the task instead.
  function cblGroup(ids, steps, explore) {
    return '<div class="' + (explore ? 'bgrid' : 'scenes') + '">' + ids.map(function (id) {
      var c = CONTENT[id], st = status(id, steps), sc = SCENARIO[id] || { who: 'Role-play', role: '', line: '' }, s = stOf(id) || {};
      var tries = s.tries || (s.s === 'prog' || everDone(id) ? 1 : 0), spoken = id === 'b1' || id === 'b2';
      var record = tries ? ' · ' + plural(tries, 'attempt') + (s.score != null ? ', best ' + s.score + '%' : '') : '';
      var cta = st === 'later' ? '' : s.s === 'prog' ? 'Continue' : tries ? 'Practice Again' : 'Start Practice';
      return '<article class="scene"><div class="stage"><blockquote>' + (spoken ? '\u201C' + esc(sc.line) + '\u201D' : esc(sc.line)) + '</blockquote>' +
        '<div class="who"><span class="av" aria-hidden="true">' + esc(sc.who.charAt(0)) + '</span><span><b>' + esc(sc.who) + '</b><small>' + esc(sc.role) + '</small></span></div></div>' +
        '<div class="sbody"><div class="th"><h3><a ' + linkAttrs(id) + '>' + esc(c.title) + '</a></h3>' + stPill(id, steps) + '</div><p class="muted">' + c.mins + ' min' + record + '</p>' +
        (explore ? '' : '<p class="muted">Practises ' + esc(skillList(id)) + '</p>') +
        '<div class="foot">' + (cta ? '<span class="btn ' + (explore ? 'sm' : 'primary') + '" aria-hidden="true">' + cta + '</span>' : '') + whyLine(id, steps) + '</div></div></article>';
    }).join('') + '</div>';
  }

  // Assessments: a table, with when it opens or the result
  // Assessments: in "Your learning" each one is a checkpoint, shown with the stages that lead to it
  function assessGroup(ids, steps, explore) {
    var button = function (id, cls) { return '<a class="btn ' + cls + '" ' + linkAttrs(id) + '>' + (status(id, steps) === 'prog' ? 'Continue' : 'Take Assessment') + '<span class="sr-only"> ' + esc(CONTENT[id].title) + '</span></a>'; };
    if (explore) return '<ul class="arows">' + ids.map(function (id) {
      var c = CONTENT[id];
      return '<li><div><b>' + esc(c.title) + '</b><span>' + c.mins + ' min · ' + esc(catNames(id)) + '</span></div>' + button(id, 'sm') + '</li>';
    }).join('') + '</ul>';
    return '<div class="scenes">' + ids.map(function (id) {
      var c = CONTENT[id], at = steps.filter(function (s) { return s.items.indexOf(id) !== -1; })[0];
      // Locked by its stage, even when it already has a deadline
      var locked = !!at && at.state === 'locked', why = whyLine(id, steps);
      if (locked && status(id, steps) !== 'later') why = '<span class="st-note">' + I.lock + ' Opens after ' + esc(prevName(steps, at)) + '</span>' + why;
      var trail = at ? steps.filter(function (s) { return s.path === at.path; }) : [];
      trail = trail.slice(0, trail.indexOf(at));
      return '<article class="checkp"><div class="ncover">' + coverOf(id, true) + '</div><div class="nbody"><h3>' + esc(c.title) + '</h3><p>' + c.mins + ' min · ' + esc(catNames(id)) + '</p>' +
        '<div class="cta">' + (locked ? '' : button(id, 'primary')) + why + '</div></div>' +
        (trail.length ? '<div class="before"><h4>Before this check</h4><ol>' + trail.map(function (s) {
          return '<li class="' + s.state + '"><b>' + esc(s.stage.name) + '</b><span>' + (s.state === 'locked' ? 'Opens later' : s.state === 'renew' ? 'Renewal due' : s.done + ' of ' + s.need) + '</span></li>';
        }).join('') + '</ol></div>' : '') + '</article>';
    }).join('') + '</div>';
  }
  function resultRows(ids) {
    return '<ul class="arows">' + ids.map(function (id) {
      var s = stOf(id) || {}, e = expiry(id);
      return '<li><strong class="score">' + (s.score != null ? s.score + '%' : 'Done') + '</strong><div><b>' + esc(CONTENT[id].title) + '</b><span>Taken ' + fmtLong(doneDate(id)) + (e ? ' · renews ' + fmtLong(e) : '') + '</span></div>' +
        '<a class="btn sm" ' + linkAttrs(id) + '>' + (renewSoon(id) ? 'Renew' : 'Review') + '<span class="sr-only"> ' + esc(CONTENT[id].title) + '</span></a></li>';
    }).join('') + '</ul>';
  }

  function cardHtml(id, steps) {
    var c = CONTENT[id], st = status(id, steps), pl = progressLine(id, st), P = PEOPLE[S.who], src = source(id, steps);
    var cats = catsOf(id).map(function (k) { return CATS[k].name; });
    return '<article class="item">' +
      '<div class="ih">' + kindTag(c.kind) + stPill(id, steps) + '</div>' +
      '<h3><a ' + linkAttrs(id) + '>' + esc(c.title) + '</a></h3>' +
      '<div class="meta">' + c.mins + ' min' + (cats.length ? ' · ' + esc(cats.join(', ')) : '') + '</div>' +
      (pl.pct != null ? '<div class="pr"><div class="row"><span>Progress</span><span>' + pl.pct + '%</span></div><div class="bar"><i style="width:' + pl.pct + '%"></i></div></div>' : '') +
      '<div class="foot">' + (P.due[id] && st !== 'done' ? '<span class="due' + (daysTo(P.due[id]) <= 7 ? ' soon' : '') + '">' + dueText(P.due[id]) + '</span>' : '<span class="src">' + esc(src) + '</span>') + '</div>' +
      '</article>';
  }

  // ==========================================================================
  // MY PATH, MY SKILLS, LEARNING RECORD: the Career Planner learner side ("My Career"), inside Learn
  // ==========================================================================
  var PATH_TYPES = CAREER.PATH_TYPES, BANDS = CAREER.BANDS;
  // Items due again: completed once, now expired (compliance renewals)
  function renewalIds() { return planItems(plan()).filter(function (id) { return enabled(id) && isExpired(id); }); }
  // A Choose-from stage's pool: one skill category, or a fixed list the admin picked
  function poolOf(st) {
    var ids = st.pool.mode === 'category'
      ? CAREER.CONTENT.filter(function (c) { return catsOf(c.id).indexOf(st.pool.cat) !== -1; }).map(function (c) { return c.id; })
      : st.pool.list.slice();
    return ids.filter(enabled);
  }
  // The plan grouped by path. A path is done, now (has the open stage), due (a renewal), or lock (opens later).
  function pathsOf(steps) {
    var out = [];
    steps.forEach(function (s) { var last = out[out.length - 1]; if (!last || last.path !== s.path) { last = { path: s.path, steps: [] }; out.push(last); } last.steps.push(s); });
    out.forEach(function (pp) {
      var st = pp.steps.map(function (s) { return s.state; });
      pp.state = st.indexOf('now') !== -1 ? 'now' : st.every(function (x) { return x === 'locked'; }) ? 'lock' : st.indexOf('renew') !== -1 ? 'due' : 'done';
      pp.items = []; pp.steps.forEach(function (s) { s.items.forEach(function (id) { if (pp.items.indexOf(id) === -1) pp.items.push(id); }); });
    });
    return out;
  }

  // ---------- My Career page: who you are, your plan, and three tabs ----------
  function careerHeadHtml(steps) {
    var me = person(), P = PEOPLE[S.who], o = overall(steps), paths = pathsOf(steps);
    var done = paths.filter(function (pp) { return pp.state === 'done'; }).length, name = me.u.name || 'Learner';
    var joined = P.joined < 30 ? 'Joined ' + plural(P.joined, 'day') + ' ago' : 'Joined ' + fmtLong(agoDate(P.joined));
    return '<section class="chead"><span class="face" aria-hidden="true">' + esc(name.charAt(0)) + '</span><div class="who"><h1>' + esc(name) + '</h1>' +
      '<p>' + (me.role ? '<b>' + esc(me.role.title) + '</b><span>·</span><span>' + esc(deptName(me.role.dept)) + '</span>' : '<b>No job role yet</b>') + '<span>·</span><span>' + joined + '</span></p></div>' +
      '<div class="plan"><span>Your learning plan</span><b>' + o.pct + '%</b><div class="bar" role="img" aria-label="' + o.pct + '% of your learning plan done"><i style="width:' + o.pct + '%"></i></div>' +
      '<span>' + done + ' of ' + plural(paths.length, 'path') + ' complete</span></div></section>';
  }
  function careerTabsHtml() {
    var ren = renewalIds().length;
    var t = function (k, name, extra) { return '<button type="button" class="ctab" data-tab="' + k + '"' + (S.tab === k ? ' aria-current="page"' : '') + '>' + name + (extra || '') + '</button>'; };
    return '<nav class="ctabs" aria-label="My Career">' + t('path', 'My path') + t('skills', 'My skills') +
      t('record', 'Learning record', ren ? '<span class="cnt">' + ren + ' due</span>' : '') + '</nav>';
  }

  // ---------- My path ----------
  function myPathHtml(steps) {
    var me = person(), paths = pathsOf(steps), ren = renewalIds(), h = '';
    if (EVENT) h += '<div class="banner" role="status">' + I.check + '<div>' + EVENT + '</div><button class="x" type="button" data-dismiss aria-label="Dismiss">×</button></div>';
    h += '<section class="journey" aria-label="Your paths in order"><span class="lbl">Your paths</span>' + paths.map(function (pp, i) {
      var c = pp.state, mark = c === 'done' ? I.check : c === 'lock' ? I.lock : c === 'due' ? '!' : String(i + 1);
      return '<span class="jp ' + c + '"><i aria-hidden="true">' + mark + '</i>' + esc(pp.path.name) +
        '<span class="sr-only">' + { done: ', complete', lock: ', opens later', due: ', renewal due', now: ', in progress' }[c] + '</span></span>';
    }).join('') + (me.nominated ? '' : '<span class="jnote">Growth paths open when HR nominates you.</span>') + '</section>';

    h += '<div class="pcolumns"><div class="pmain">';
    // Renewals first, as their own short block
    if (ren.length) {
      h += '<section class="pcard" aria-labelledby="renH"><div class="pcard-h"><div><h2 id="renH">Renew your compliance</h2></div><span class="muted" style="font-size:13px">Required by school policy</span></div>' +
        '<p class="pnote">' + esc(ren.map(function (id) { return CONTENT[id].title; }).join(', ')) + (ren.length === 1 ? ' has' : ' have') + ' expired. Your other learning carries on as normal.</p>' +
        '<div class="prows">' + ren.map(function (id) { return itemRowHtml(id, steps); }).join('') + '</div></section>';
    }
    var cur = paths.filter(function (pp) { return pp.state === 'now'; })[0];
    if (cur) h += pathCardHtml(cur, steps);
    else if (!ren.length) h += '<section class="pcard alldone"><span class="okdot big" aria-hidden="true">' + I.check + '</span><h2>You are up to date</h2><p class="muted">Everything in your plan is complete. My skills shows where to grow next.</p><button class="btn primary" type="button" data-tab="skills">See my skills</button></section>';
    var nextLocked = paths.filter(function (pp) { return pp.state === 'lock'; })[0];
    if (cur && nextLocked) h += '<p class="locknote">' + I.lock + '<span>Next: <b>' + esc(nextLocked.path.name) + '</b> opens when you finish ' + esc(cur.path.name) + '.</span></p>';
    h += '</div><aside class="pside">' + donePathsHtml(paths) + '</aside></div>';
    return h;
  }

  function pathCardHtml(pp, steps) {
    var ai = 0; pp.steps.forEach(function (s, i) { if (s.state === 'now') ai = i; });
    var h = '<section class="pcard" aria-labelledby="ph-' + pp.path.id + '"><div class="pcard-h"><div><h2 id="ph-' + pp.path.id + '">' + esc(pp.path.name) + '</h2><small>' + esc(PATH_TYPES[pp.path.type].label) + ' path</small></div>' +
      '<span class="muted" style="font-size:13px">Stage ' + (ai + 1) + ' of ' + pp.steps.length + '</span></div>';
    pp.steps.forEach(function (s, i) {
      var st = s.stage;
      if (s.state === 'done' || s.state === 'renew') {
        var dates = s.items.map(doneDate).filter(Boolean).sort(function (a, b) { return a - b; }), last = dates[dates.length - 1];
        h += '<div class="stg ' + s.state + '"><div class="stg-h"><span class="no" aria-hidden="true">' + (s.state === 'done' ? I.check : '!') + '</span><div class="t"><b>' + esc(st.name) + '</b><span>' +
          plural(s.need, 'item') + (s.state === 'renew' ? ' · renewal due' : last ? ' · finished ' + fmtLong(last) : '') + '</span></div></div></div>';
      } else if (s.state === 'now') {
        h += '<div class="stg now"><div class="stg-h"><span class="no" aria-hidden="true">' + (i + 1) + '</span><div class="t"><b>' + esc(st.name) + '</b><span>' +
          (st.type === 'choose' ? 'Choose ' + st.n + ' that suit you' : 'Complete all ' + plural(s.items.length, 'item')) + '</span></div><span class="st prog">Now</span></div>' +
          '<div class="stg-b">' + (st.type === 'choose' ? chooseHtml(s, steps) : '<div class="prows">' + s.items.map(function (id) { return itemRowHtml(id, steps); }).join('') + '</div>') + '</div></div>';
      } else {
        // Later stages: learners see their name, not their content
        h += '<div class="stg locked"><div class="stg-h"><span class="no" aria-hidden="true">' + (i + 1) + '</span><div class="t"><b>' + esc(st.name) + '</b><span>Opens when stage ' + i + ' is complete</span></div><span class="muted" aria-hidden="true">' + I.lock + '</span></div></div>';
      }
    });
    return h + '</section>';
  }

  // One activity in a stage: done, in progress, to start, or expired (renew)
  function itemRowHtml(id, steps) {
    var c = CONTENT[id], st = status(id, steps), exp = isExpired(id), e = expiry(id), y = renewYears(id), P = PEOPLE[S.who];
    var sub = [esc(KIND_ONE[c.kind]), c.mins + ' min'];
    if (exp) sub.push('<span class="due soon">Expired ' + fmtLong(e) + '</span>');
    else if (st === 'done') sub.push('Done ' + fmtLong(doneDate(id)) + (e ? ' · renews ' + fmtLong(e) : ''));
    else if (y) sub.push('renews every ' + plural(y, 'year'));
    if (P.due[id] && st !== 'done' && !exp) sub.push(dueLabel(id));
    var cls = exp ? 'renew' : st, cta = st === 'prog' ? 'Continue' : exp ? 'Renew' : st === 'done' ? 'Review' : 'Start';
    return '<div class="prow ' + cls + '"><span class="pst" aria-hidden="true">' + (st === 'done' ? I.check : exp ? '!' : '') + '</span>' +
      '<div class="t">' + kindTag(c.kind, true) + '<div><b>' + esc(c.title) + '</b><span class="sub">' + sub.join(' · ') + '</span></div></div>' +
      '<a class="btn sm' + (st === 'done' ? '' : ' primary') + '" ' + linkAttrs(id) + '>' + cta + '<span class="sr-only"> ' + esc(c.title) + '</span></a></div>';
  }

  // Choose-from stage: the learner's picks, then the pool to pick from
  function chooseHtml(s, steps) {
    var st = s.stage, P = PEOPLE[S.who], picks = (P.picks[st.id] || []).filter(enabled), n = st.n || 1, pool = poolOf(st);
    var doneN = picks.filter(isDone).length, full = picks.length >= n;
    var about = st.pool.mode === 'category' && CATS[st.pool.cat] ? CATS[st.pool.cat].name : st.name;
    var h = '<div class="pickhead"><div><b>Your picks: ' + picks.length + ' of ' + n + '</b><p>' + doneN + ' done. Pick from ' + plural(pool.length, 'item') + ' about ' + esc(about) + '. You can swap picks you have not started.</p></div>' +
      '<span class="dots" aria-hidden="true">' + Array.apply(null, Array(n)).map(function (_, i) { var id = picks[i]; return '<i class="' + (id ? (isDone(id) ? 'done' : 'picked') : '') + '"></i>'; }).join('') + '</span></div>';
    if (picks.length) h += '<div class="prows">' + picks.map(function (id) {
      return itemRowHtml(id, steps) + (stOf(id) ? '' : '<button class="unpick" type="button" data-unpick="' + id + '" data-st="' + st.id + '">Remove from my picks<span class="sr-only">: ' + esc(CONTENT[id].title) + '</span></button>');
    }).join('') + '</div>';
    if (doneN >= n) return h;
    var avail = pool.filter(function (id) { return picks.indexOf(id) === -1; });
    var kinds = ['All'].concat(KINDS.filter(function (k) { return avail.some(function (id) { return CONTENT[id].kind === k; }); }));
    if (kinds.indexOf(S.fk) === -1) S.fk = 'All';
    var skills = []; avail.forEach(function (id) { skillsOf(id).forEach(function (x) { if (SKILL_NAME[x] && skills.indexOf(x) === -1) skills.push(x); }); });
    if (skills.indexOf(S.fs) === -1) S.fs = '';
    var list = avail.filter(function (id) { return (S.fk === 'All' || CONTENT[id].kind === S.fk) && (!S.fs || skillsOf(id).indexOf(S.fs) !== -1); });
    h += '<div class="pfilters" role="group" aria-label="Filter what you can pick">' + kinds.map(function (k) { return '<button type="button" data-fk="' + k + '" aria-pressed="' + (S.fk === k) + '">' + (k === 'All' ? 'All' : esc(KIND_MANY[k])) + '</button>'; }).join('') +
      '<label class="sr-only" for="fSkill">Skill</label><select id="fSkill"><option value="">Any skill</option>' + skills.map(function (x) { return '<option value="' + x + '"' + (S.fs === x ? ' selected' : '') + '>' + esc(SKILL_NAME[x]) + '</option>'; }).join('') + '</select></div>';
    if (full) h += '<p class="muted" style="font-size:13px;margin-bottom:8px">You have picked ' + n + '. Remove a pick you have not started to swap it.</p>';
    h += '<div class="pool">' + (list.length ? list.map(function (id) {
      var c = CONTENT[id];
      return '<div class="pc">' + kindTag(c.kind) + '<b>' + esc(c.title) + '</b><span class="sk">' + esc(skillList(id)) + '</span>' +
        '<div class="ft"><span>' + c.mins + ' min' + (isDone(id) ? ' · done' : '') + '</span><button class="btn sm" type="button" data-pick="' + id + '" data-st="' + st.id + '"' + (full ? ' disabled' : '') + '>+ Pick<span class="sr-only"> ' + esc(c.title) + '</span></button></div></div>';
    }).join('') : '<p class="muted" style="font-size:13.5px">Nothing matches this filter.</p>') + '</div>';
    return h;
  }

  function donePathsHtml(paths) {
    var done = paths.filter(function (pp) { return pp.state === 'done' || pp.state === 'due'; });
    var h = '<section class="sidecard"><h3>Completed paths</h3>';
    if (!done.length) h += '<p class="muted" style="font-size:13.5px">Paths you finish show here, with any renewal dates.</p>';
    done.forEach(function (pp) {
      var dates = pp.items.map(doneDate).filter(Boolean).sort(function (a, b) { return a - b; }), last = dates[dates.length - 1];
      var next = pp.items.map(expiry).filter(function (e) { return e && e > TODAY; }).sort(function (a, b) { return a - b; })[0];
      h += '<div class="ln"><span class="okdot' + (pp.state === 'due' ? ' warn' : '') + '" aria-hidden="true">' + (pp.state === 'due' ? '!' : I.check) + '</span><div><b>' + esc(pp.path.name) + '</b><span>' +
        (pp.state === 'due' ? 'Renewal due now' : 'Finished ' + (last ? fmtLong(last) : '')) + (next ? ' · next renewal ' + fmtLong(next) : '') + '</span></div></div>';
    });
    return h + '<button class="link" type="button" data-tab="record" style="justify-self:start">View your learning record ›</button></section>';
  }

  // ---------- My skills ----------
  // Sample rule until Skills Analytics scoring is settled: a starting band plus one band for every
  // two completed items tagged with the skill, up to Advanced (open question "scoring").
  function band(skill) {
    var P = PEOPLE[S.who], n = 0;
    Object.keys(P.state).forEach(function (id) { if (CONTENT[id] && everDone(id) && skillsOf(id).indexOf(skill) !== -1) n++; });
    Object.keys(P.extra || {}).forEach(function (x) { if (EXTRA[x] && EXTRA[x].skills.indexOf(skill) !== -1) n++; });
    return Math.min(5, (P.base[skill] || 1) + Math.floor(n / 2));
  }
  function roleSkills() {
    var me = person();
    return me.role ? me.role.skills.filter(function (x) { return SKILL_NAME[x.s]; }).map(function (x) { return { id: x.s, t: x.t, name: SKILL_NAME[x.s], cat: SKILL_CAT[x.s] }; }) : [];
  }
  // Skill level as five stops: filled up to your band, amber ring on your role's target
  function trackHtml(b, t) {
    return '<span class="lvl" role="img" aria-label="' + BANDS[b - 1] + (t ? ', target ' + BANDS[t - 1] : '') + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<i class="' + (n <= b ? 'f' : '') + (n === t ? ' t' : '') + '"></i>'; }).join('') + '</span>';
  }

  // For you: one line per role skill, linking to My skills
  function skillsSummaryHtml() {
    var me = person(), req = roleSkills();
    if (!req.length) return '';
    var met = req.filter(function (x) { return band(x.id) >= x.t; }).length;
    return '<section class="block" aria-labelledby="skSumH"><div class="block-h"><div><h2 id="skSumH">Skills for your role</h2><p>' + met + ' of ' + req.length + ' at the level an ' + esc(me.role.title) + ' needs.</p></div>' +
      '<button class="link" type="button" data-tab="skills">See my skills</button></div><div class="sksum">' + req.map(function (x) {
        var b = band(x.id);
        return '<button class="sk1" type="button" data-skill="' + x.id + '"><b>' + esc(x.name) + '</b>' + trackHtml(b, x.t) +
          '<small>' + BANDS[b - 1] + (b >= x.t ? ', on target' : ', target ' + BANDS[x.t - 1]) + '</small></button>';
      }).join('') + '</div></section>';
  }

  // The skill closest to its target, and one activity that builds it (open in the plan first, then anything optional)
  function nextSkill(req, steps) {
    var open = req.filter(function (x) { return band(x.id) < x.t; }).sort(function (a, b) { return (a.t - band(a.id)) - (b.t - band(b.id)); });
    for (var i = 0; i < open.length; i++) {
      var ids = sortIds(CAREER.CONTENT.map(function (c) { return c.id; }).filter(function (id) { var st = status(id, steps); return enabled(id) && skillsOf(id).indexOf(open[i].id) !== -1 && st !== 'done' && st !== 'later'; }), steps);
      if (ids.length) return { skill: open[i], id: ids[0] };
    }
    return null;
  }
  function mySkillsHtml(steps) {
    var me = person(), req = roleSkills(), P = PEOPLE[S.who], h = '';
    if (me.role) {
      var met = req.filter(function (x) { return band(x.id) >= x.t; }).length, nx = nextSkill(req, steps);
      h += '<section class="sheet" aria-labelledby="skH"><div class="map skmap"><div><h2 id="skH">' + met + ' of ' + req.length + ' skills at the level your role needs</h2>' +
        '<p>' + (nx ? 'Closest to target: ' + esc(nx.skill.name) + ', ' + plural(nx.skill.t - band(nx.skill.id), 'level') + ' to go.' : met === req.length ? 'You meet every target for ' + esc(me.role.title) + '.' : 'Your plan opens more learning for the rest.') + '</p></div>' +
        (nx ? '<div class="sknext"><span><b>' + esc(CONTENT[nx.id].title) + '</b><small>' + esc(KIND_ONE[CONTENT[nx.id].kind]) + ' · ' + CONTENT[nx.id].mins + ' min</small></span><a class="btn onmap" ' + linkAttrs(nx.id) + '>' + ctaOf(nx.id, steps) + '<span class="sr-only"> ' + esc(CONTENT[nx.id].title) + '</span></a></div>' : '') + '</div>';
      // Grouped by skill category: these are the skill-category pathways (L-13). The band names head the columns.
      var cats = [], planIds = planItems(steps);
      req.forEach(function (x) { if (cats.indexOf(x.cat) === -1) cats.push(x.cat); });
      h += '<div class="skt"><div class="skaxis" aria-hidden="true"><span class="tgl"><i></i>Target for your role</span><span class="ax">' + BANDS.map(function (b) { return '<em>' + b + '</em>'; }).join('') + '</span><span></span></div>' +
        cats.map(function (k) {
          var inCat = planIds.filter(function (id) { return catsOf(id).indexOf(k) !== -1; }), dn = inCat.filter(isDone).length;
          return '<section aria-labelledby="skc-' + k + '"><h3 id="skc-' + k + '">' + esc(CATS[k].name) + (inCat.length ? '<span>' + dn + ' of ' + inCat.length + ' in your plan done</span>' : '') + '</h3>' +
            req.filter(function (x) { return x.cat === k; }).map(function (x) {
              var b = band(x.id);
              return '<button class="skr" type="button" data-skill="' + x.id + '"><span class="nm"><b>' + esc(x.name) + '</b><span>' + BANDS[b - 1] + ', target ' + BANDS[x.t - 1] + '</span></span>' + trackHtml(b, x.t) +
                '<span class="gap' + (b >= x.t ? ' ok' : '') + '">' + (b >= x.t ? 'On target' : plural(x.t - b, 'level') + ' to go') + '</span></button>';
            }).join('') + '</section>';
        }).join('') + '</div></section>';
    }
    // Other skills: from completed learning outside the role's requirements
    var reqIds = req.map(function (x) { return x.id; }), aux = [];
    var add = function (x) { if (reqIds.indexOf(x) === -1 && SKILL_NAME[x] && aux.indexOf(x) === -1) aux.push(x); };
    Object.keys(P.state).forEach(function (id) { if (CONTENT[id] && everDone(id)) skillsOf(id).forEach(add); });
    Object.keys(P.extra || {}).forEach(function (x) { (EXTRA[x] ? EXTRA[x].skills : []).forEach(add); });
    h += '<section class="block"><div class="block-h"><div><h2>' + (me.role ? 'Other skills you are building' : 'Skills you are building') + '</h2>' +
      (me.role ? '' : '<p>Targets appear here once HR gives you a role.</p>') + '</div></div>' +
      (aux.length ? '<div class="sksum">' + aux.map(function (x) { var b = band(x); return '<button class="sk1" type="button" data-skill="' + x + '"><b>' + esc(SKILL_NAME[x]) + '</b>' + trackHtml(b) + '<small>' + BANDS[b - 1] + '</small></button>'; }).join('') + '</div>'
        : '<p class="muted">None yet. Skills show here when you complete learning tagged with them.</p>') + '</section>';
    return h;
  }

  // Skill detail: what you completed, what is in your plan, and optional learning that builds it
  function openSkill(id) {
    if (!SKILL_NAME[id]) return;
    var rs = roleSkills().filter(function (x) { return x.id === id; })[0], P = PEOPLE[S.who], steps = plan(), planned = planItems(steps);
    var tagged = CAREER.CONTENT.filter(function (c) { return enabled(c.id) && skillsOf(c.id).indexOf(id) !== -1; }).map(function (c) { return c.id; });
    var done = tagged.filter(everDone);
    var inPlan = tagged.filter(function (x) { return !everDone(x) && planned.indexOf(x) !== -1; });
    var more = tagged.filter(function (x) { return !everDone(x) && planned.indexOf(x) === -1; });
    var extra = Object.keys(P.extra || {}).filter(function (x) { return EXTRA[x] && EXTRA[x].skills.indexOf(id) !== -1; });
    var b = band(id);
    var li = function (x, m) { var c = CONTENT[x]; return '<li><a ' + linkAttrs(x) + '>' + kindTag(c.kind, true) + '<b>' + esc(c.title) + '</b><span class="m">' + m + '</span></a></li>'; };
    $('#dlgBody').innerHTML = '<div class="dg"><div class="dg-h"><div><h2 id="dlgTitle">' + esc(SKILL_NAME[id]) + '</h2><p>' + esc(CATS[SKILL_CAT[id]].name) + ' · you: <b>' + BANDS[b - 1] + '</b>' + (rs ? ' · target: <b>' + BANDS[rs.t - 1] + '</b>' : '') + '</p></div>' +
      '<button class="x" type="button" data-close aria-label="Close">×</button></div>' + (rs ? trackHtml(b, rs.t) : '') +
      '<h3>Completed</h3>' + (done.length || extra.length ? '<ul>' + done.map(function (x) { return li(x, fmtLong(doneDate(x))); }).join('') +
        extra.map(function (x) { return '<li><span class="xrow"><b>' + esc(EXTRA[x].title) + '</b><span class="m">' + (EXTRA[x].offline ? 'Offline · ' : '') + fmtLong(agoDate(P.extra[x])) + '</span></span></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing yet.</p>') +
      '<h3>In your plan</h3>' + (inPlan.length ? '<ul>' + inPlan.map(function (x) { return li(x, status(x, steps) === 'later' ? 'Later in your plan' : CONTENT[x].mins + ' min'); }).join('') + '</ul>' : '<p class="muted">Nothing else in your plan builds this skill.</p>') +
      '<h3>More to explore</h3>' + (more.length ? '<ul>' + more.slice(0, 4).map(function (x) { return li(x, CONTENT[x].mins + ' min · optional'); }).join('') + '</ul>' : '<p class="muted">You have seen everything tagged with this skill.</p>') + '</div>';
    $('#dlg').showModal();
  }

  // ---------- Learning record ----------
  // The learning record is the road already travelled: one line, newest first, a stop per completion
  function recordHtml() {
    var P = PEOPLE[S.who];
    var rows = Object.keys(P.state).filter(function (id) { return CONTENT[id] && everDone(id); }).map(function (id) { return { id: id, x: CONTENT[id], d: doneDate(id), e: expiry(id) }; })
      .concat(Object.keys(P.extra || {}).filter(function (x) { return EXTRA[x]; }).map(function (x) { return { id: x, x: EXTRA[x], d: agoDate(P.extra[x]), e: null }; }));
    rows.forEach(function (r) { r.st = !r.e ? 'none' : r.e <= TODAY ? 'expired' : daysFrom(r.e) <= 90 ? 'soon' : 'ok'; });
    rows.sort(function (a, b) { return b.d - a.d; });
    var isRen = function (r) { return r.st === 'expired' || r.st === 'soon'; };
    var list = rows.filter(function (r) { return S.rec === 'all' || (S.rec === 'renew' ? isRen(r) : r.x.offline); });
    var mins = rows.reduce(function (n, r) { return n + r.x.mins; }, 0), hrs = Math.floor(mins / 60), rest = mins % 60;
    var tab = function (k, name, n) { return '<button type="button" data-rec="' + k + '" aria-pressed="' + (S.rec === k) + '">' + name + ' (' + n + ')</button>'; };
    var h = '<div class="rec-h"><div><h2>' + (rows.length ? plural(rows.length, 'activity').replace('activitys', 'activities') + ' completed, ' + (hrs ? hrs + ' h ' : '') + (rest || !hrs ? rest + ' min' : '') + ' of learning' : 'Your record starts here') + '</h2>' +
      '<p>Online and offline learning since you joined. HR sees the same record.</p></div>' +
      (rows.length ? '<div class="pfilters" role="group" aria-label="Show">' + tab('all', 'All', rows.length) + tab('renew', 'Renewals', rows.filter(isRen).length) + tab('offline', 'Offline', rows.filter(function (r) { return r.x.offline; }).length) + '</div>' : '') + '</div>';
    if (!list.length) return h + '<div class="empty"><h3>' + (rows.length ? (S.rec === 'renew' ? 'No renewals coming up' : 'No offline sessions') : 'Nothing completed yet') + '</h3><p>' +
      (rows.length ? (S.rec === 'renew' ? 'Anything that expires in the next 90 days shows here.' : 'Sessions that HR records for you show here.') : 'Finish your first activity and it becomes the first stop on this record.') + '</p>' +
      (rows.length ? '' : '<button class="btn primary" type="button" data-tab="path">See my path</button>') + '</div>';
    var years = [];
    list.forEach(function (r) { var y = r.d.getFullYear(), g = years[years.length - 1]; if (!g || g.y !== y) { g = { y: y, rows: [] }; years.push(g); } g.rows.push(r); });
    h += '<div class="travel">' + years.map(function (g) {
      return '<section aria-labelledby="yr-' + g.y + '"><h3 id="yr-' + g.y + '">' + g.y + '</h3><ol>' + g.rows.map(function (r) {
        var sk = CONTENT[r.id] ? skillList(r.id) : r.x.skills.map(function (x) { return SKILL_NAME[x]; }).filter(Boolean).join(', '), s = stOf(r.id) || {};
        var ren = r.st === 'none' ? '' : r.st === 'expired' ? '<span class="due soon">Expired ' + fmtLong(r.e) + '</span>'
          : r.st === 'soon' ? '<span class="due' + (daysFrom(r.e) <= 7 ? ' soon' : '') + '">Renew by ' + fmtLong(r.e) + '</span>' : '<span class="muted">Renews ' + fmtLong(r.e) + '</span>';
        return '<li class="' + r.st + '"><time datetime="' + r.d.getFullYear() + '-' + ('0' + (r.d.getMonth() + 1)).slice(-2) + '-' + ('0' + r.d.getDate()).slice(-2) + '">' + r.d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</time>' +
          '<div><b>' + esc(r.x.title) + '</b><span>' + esc(r.x.offline ? 'Offline session, recorded by HR' : KIND_ONE[r.x.kind] || r.x.kind) + (s.score != null ? ' · ' + s.score + '%' : '') + (sk ? ' · ' + esc(sk) : '') + '</span></div>' +
          '<div class="rn">' + ren + (r.st === 'expired' || (r.e && renewSoon(r.id)) ? '<a class="btn sm' + (r.st === 'expired' ? ' primary' : '') + '" ' + linkAttrs(r.id) + '>Renew<span class="sr-only"> ' + esc(r.x.title) + '</span></a>' : '') + '</div></li>';
      }).join('') + '</ol></section>';
    }).join('') + '</div>';
    return h;
  }

  // ---------- Completing items (prototype only) ----------
  // The first Start marks an item in progress; Continue completes it and says what it unlocked.
  function startOrFinish(id) {
    var c = CONTENT[id], P = PEOPLE[S.who], s = P.state[id];
    if (!c) return;
    var renewable = isExpired(id) || (isDone(id) && renewSoon(id));
    if (s && s.s === 'done' && !renewable) { toast('Opens "' + c.title + '" to review (outside this preview)'); return; }
    if (!s || s.s !== 'prog') {
      P.state[id] = { s: 'prog', p: c.kind === 'Course' ? 0.1 : undefined, renewing: renewable || undefined, ago: renewable ? s.ago : undefined };
      P.last = id; P.lastNote = c.kind === 'Course' ? 'Lesson 1' : renewable ? 'Renewal' : 'Just started';
      render(); toast('Started "' + c.title + '". Select Continue to finish it.');
      return;
    }
    complete(id);
  }
  function complete(id) {
    var c = CONTENT[id], P = PEOPLE[S.who], before = plan(), was = P.state[id] || {}, renewed = was.renewing || isExpired(id);
    var pathsBefore = pathsOf(before);
    P.state[id] = { s: 'done', ago: 0, score: c.kind === 'CBL' || c.kind === 'Assessment' ? Math.max(was.score || 0, 86) : undefined, tries: c.kind === 'CBL' ? (was.tries || 0) + 1 : undefined };
    if (P.last === id) { P.last = ''; P.lastNote = ''; }
    var after = plan(), msg = renewed ? '<b>Renewed: ' + esc(c.title) + '.</b> Next renewal ' + fmtLong(expiry(id)) + '.' : '';
    after.forEach(function (s, i) {
      var b = before[i]; if (!b || b.stage.id !== s.stage.id) return;
      if (b.state === 'now' && s.state === 'done') msg = '<b>Stage complete: ' + esc(s.stage.name) + '.</b>';
      if (b.state === 'locked' && s.state === 'now') msg += ' ' + esc(s.stage.name) + ' is now open.';
    });
    var finished = pathsOf(after).filter(function (pp) {
      return pp.state === 'done' && pathsBefore.some(function (q) { return q.path === pp.path && (q.state === 'now' || q.state === 'lock'); });
    })[0];
    if (finished) msg = '<b>You finished ' + esc(finished.path.name) + '.</b>' + msg.replace(/^<b>Stage complete:[^<]*<\/b>/, '');
    EVENT = msg; render(); toast(c.title + ' complete');
  }

  // ==========================================================================
  // EVENTS
  // ==========================================================================
  document.addEventListener('click', function (e) {
    var t = e.target;
    var tst = t.closest('[data-toast]'); if (tst) { e.preventDefault(); toast(tst.dataset.toast); return; }
    var op = t.closest('[data-open]');
    if (op) { e.preventDefault(); if ($('#dlg').open) $('#dlg').close(); startOrFinish(op.dataset.open); return; }
    if (t.closest('[data-dismiss]')) { EVENT = ''; render(); return; }
    var pk = t.closest('[data-pick]');
    if (pk) { var P1 = PEOPLE[S.who], arr = P1.picks[pk.dataset.st] = P1.picks[pk.dataset.st] || []; arr.push(pk.dataset.pick); render(); toast('Added to your picks'); return; }
    var up = t.closest('[data-unpick]');
    if (up) { var P2 = PEOPLE[S.who]; P2.picks[up.dataset.st] = (P2.picks[up.dataset.st] || []).filter(function (x) { return x !== up.dataset.unpick; }); render(); toast('Removed from your picks'); return; }
    var fk = t.closest('[data-fk]'); if (fk) { S.fk = fk.dataset.fk; render(); var f2 = $('[data-fk="' + S.fk + '"]'); if (f2) f2.focus(); return; }
    var sk = t.closest('[data-skill]'); if (sk) { openSkill(sk.dataset.skill); return; }
    if (t.closest('[data-close]')) { $('#dlg').close(); return; }
    var rc = t.closest('[data-rec]'); if (rc) { S.rec = rc.dataset.rec; render(); var r2 = $('[data-rec="' + S.rec + '"]'); if (r2) r2.focus(); return; }
    var tb = t.closest('[data-tab]');
    if (tb) {
      e.preventDefault();
      var fromPill = tb.getAttribute('role') === 'tab', fromCtab = tb.classList.contains('ctab');
      S.tab = tb.dataset.tab; S.q = fromPill ? S.q : ''; syncUrl(); render();
      if (fromPill) { var again = $('#tab-' + S.tab); if (again) again.focus(); }
      else if (fromCtab) { var c2 = $('.ctab[data-tab="' + S.tab + '"]'); if (c2) c2.focus(); }
      else window.scrollTo(0, 0);   // top-bar item or a link in the page: start the new page at the top
      return;
    }
    if (t.closest('[data-clear]')) { S.q = ''; var qi = $('#q'); qi.value = ''; refreshResults(); qi.focus(); return; }
  });
  // Re-render only the area below the search box, so typing keeps focus in the field
  function refreshResults() { $('#results').innerHTML = panelHtml(plan()); }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') { S.q = e.target.value; refreshResults(); }
  });
  // Arrow keys move between Learn tabs (WAI-ARIA tabs pattern)
  document.addEventListener('keydown', function (e) {
    var tab = e.target.closest && e.target.closest('[role="tab"]');
    var fwd = e.key === 'ArrowRight', back = e.key === 'ArrowLeft';
    if (!tab || (!fwd && !back)) return;
    e.preventDefault();
    var all = $$('[role="tab"]'), i = all.indexOf(tab) + (fwd ? 1 : -1);
    all[(i + all.length) % all.length].click();
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'fSkill') { S.fs = e.target.value; render(); var f3 = $('#fSkill'); if (f3) f3.focus(); }
  });

  $('#dlg').addEventListener('click', function (e) { if (e.target === this) this.close(); });   // click on the backdrop closes it

  syncUrl();
  render();
  if (document.fonts) document.fonts.ready.then(showCurrentTab);   // the web fonts change the tab widths
})();
