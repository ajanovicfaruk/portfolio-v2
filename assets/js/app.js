/* Faruk Ajanović portfolio, drill-down version.
   All content comes from data/portfolio.json; this file only draws it.
   Links are hash routes, so Back works and every view can be shared:
     #/                         landing (level 1)
     #/projects?g=bim           projects grid (level 2), optional filter bim | design
     #/projects/uqda/ext        one project (level 3), optional tab: overview | ext | int | site | dwg
     #/tools, #/tools/clashreport/download
     #/approach  #/experience  #/experience/fdp  #/about  #/contact  #/list
   Old links from the previous site (#project-uqda, #tools-revit, #design ...) are forwarded. */
(function () {
  'use strict';
  var D = null;                       // the data
  var app = document.getElementById('app');
  var crumbs = document.querySelector('.bar__crumbs');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cur = null, curRoute = null;     // current view element and route
  var pending = { rect: null, at: 0, dir: 0 };
  var gallery = null;                  // image switcher of the current detail view

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Text in [square brackets] is a placeholder: shown in yellow so it is easy to find and replace
  function fmt(s) { return esc(s).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }
  function isFile(n) { return n.indexOf('/') > -1 || /\.\w+$/.test(n); }
  function src(n, size) { return isFile(n) ? n : 'assets/img/' + n + '-' + (size || 800) + '.webp'; }
  function img(n, alt, o) {
    o = o || {};
    var a = '<img src="' + src(n, 800) + '"';
    if (!isFile(n)) a += ' srcset="' + src(n, 800) + ' 800w, ' + src(n, 1600) + ' 1600w" sizes="' + (o.sizes || '(min-width: 900px) 25vw, 50vw') + '"';
    if (o.size) a += ' width="' + o.size[0] + '" height="' + o.size[1] + '"';
    a += ' alt="' + esc(alt || '') + '"' + (o.eager ? '' : ' loading="lazy"') + ' decoding="async"' + (o.cls ? ' class="' + o.cls + '"' : '') + '>';
    return a;
  }
  function el(html) { var d = document.createElement('section'); d.className = 'view'; d.innerHTML = html; return d; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function tile(t) { return byId(D.tiles, t); }
  function back(href, label) { return '<a class="back" href="' + href + '" data-dir="-1">← ' + esc(label) + '</a>'; }

  /* ---------- routes ---------- */
  var LEGACY = { design: '#/projects?g=design', coordination: '#/approach', automation: '#/tools', downloads: '#/tools', experience: '#/experience', contact: '#/contact', top: '#/', main: '#/' };
  function legacy(h) {
    var m;
    if ((m = h.match(/^#project-([\w-]+)$/))) return '#/projects/' + m[1];
    if ((m = h.match(/^#tools-([\w-]+)$/))) return '#/tools?p=' + m[1];
    if ((m = h.match(/^#(\w+)$/)) && LEGACY[m[1]]) return LEGACY[m[1]];
    return null;
  }
  function parse(h) {
    var s = (h || '').replace(/^#/, '') || '/';
    var q = {}, i = s.indexOf('?');
    if (i > -1) { s.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); }); s = s.slice(0, i); }
    var parts = s.split('/').filter(Boolean);
    return { section: parts[0] || '', item: parts[1] || '', tab: parts[2] || '', q: q, depth: parts.length ? (parts[1] ? 2 : 1) : 0 };
  }

  /* ---------- views ---------- */
  function landing() {
    var p = D.person;
    var h = '<div class="landing">' +
      '<div class="intro">' +
        '<img class="intro__photo" src="' + p.photo + '" width="76" height="76" alt="Portrait of ' + esc(p.name) + '">' +
        '<h1 tabindex="-1">' + esc(p.name) + '</h1>' +
        '<p class="intro__title">' + esc(p.title) + '</p>' +
        '<p class="intro__base">' + esc(p.base) + ' · ' + esc(p.open) + '</p>' +
        '<p class="intro__line">' + esc(p.line) + '</p>' +
        '<ul class="stats">' + p.stats.map(function (s) { return '<li><strong>' + esc(s[0]) + '</strong><span>' + esc(s[1]) + '</span></li>'; }).join('') + '</ul>' +
        '<div class="intro__cta"><a class="btn" href="' + p.cv + '" download>Download CV</a><a class="btn btn--ghost" href="#/contact" data-grow>Contact</a></div>' +
      '</div>' +
      '<nav class="tiles" aria-label="Sections">' + D.tiles.map(function (t, i) {
        return '<a class="tile" href="#/' + t.id + '" data-grow data-id="' + t.id + '">' +
          img(t.cover, '', { eager: true, sizes: '(min-width: 1100px) 22vw, 50vw' }) +
          '<span class="tile__go" aria-hidden="true">→</span>' +
          '<span class="tile__body"><span class="tile__no">0' + (i + 1) + '</span><h2>' + esc(t.label) + '</h2>' +
          '<span class="tile__peek"><span><span>' + esc(t.preview) + '</span></span></span></span></a>';
      }).join('') + '</nav></div>';
    return { el: el(h), title: D.person.name + ' | ' + D.person.title };
  }

  function projectCard(p) {
    return '<a class="card" href="#/projects/' + p.id + '" data-grow data-id="' + p.id + '">' +
      img(p.cover, p.title, { size: p.images[0].size }) +
      '<span class="card__tag">' + esc(D.projectGroups[p.group]) + '</span>' +
      '<span class="card__body"><h3>' + esc(p.title) + '</h3><span class="card__peek"><div><dl>' +
      '<dt>Role</dt><dd>' + esc(p.role) + '</dd><dt>Where</dt><dd>' + esc(p.location) + '</dd><dt>Year</dt><dd>' + esc(p.year) + '</dd>' +
      '</dl></div></span></span></a>';
  }

  function projects(r) {
    var g = r.q.g || '';
    var list = D.projects.filter(function (p) { return !g || p.group === g; });
    var chip = function (val, label) { return '<a class="chip" href="#/projects' + (val ? '?g=' + val : '') + '" aria-current="' + (g === val) + '">' + esc(label) + '</a>'; };
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">' + D.projects.length + ' projects</p><h1 tabindex="-1">Projects</h1></div>' +
      '<div class="chips" role="group" aria-label="Filter projects">' + chip('', 'All') + chip('bim', D.projectGroups.bim) + chip('design', D.projectGroups.design) + '</div></div>' +
      '<div class="grid">' + list.map(projectCard).join('') + '</div></div>';
    return { el: el(h), title: 'Projects | ' + D.person.name };
  }

  // Stage with one or more images, arrows, thumbnails and swipe
  function stageHtml(images, note) {
    if (!images.length) return '<div class="stage__empty"><div><strong>' + esc(note || '') + '</strong></div></div>';
    var h = '<img class="stage__img" alt="">';
    if (images.length > 1) {
      h += '<span class="stage__count" aria-live="polite"></span>' +
        '<button class="icon-btn stage__nav stage__nav--prev" type="button" aria-label="Previous image">‹</button>' +
        '<button class="icon-btn stage__nav stage__nav--next" type="button" aria-label="Next image">›</button>' +
        '<div class="thumbs" role="group" aria-label="Images">' + images.map(function (im, i) {
          return '<button type="button" data-i="' + i + '" aria-label="Image ' + (i + 1) + ': ' + esc(im.alt) + '">' + img(im.src, '', {}) + '</button>';
        }).join('') + '</div>';
    }
    if (note) h += '<span class="stage__note">' + fmt(note) + '</span>';
    return h;
  }
  function setupStage(view, images) {
    var stage = view.querySelector('.stage');
    var pic = stage && stage.querySelector('.stage__img');
    if (!pic) { gallery = null; return; }
    var i = 0;
    function show(n) {
      i = (n + images.length) % images.length;
      var im = images[i], s = im.size;
      var portrait = s && s[0] / s[1] < 1.25;
      pic.className = 'stage__img' + (im.tab === 'dwg' ? ' stage__img--drawing' : (portrait || im.contain) ? ' stage__img--contain' : '');
      pic.removeAttribute('srcset');
      pic.src = src(im.src, isFile(im.src) ? 0 : 1600);
      if (!isFile(im.src)) { pic.srcset = src(im.src, 800) + ' 800w, ' + src(im.src, 1600) + ' 1600w'; pic.sizes = '(min-width: 860px) 70vw, 100vw'; }
      pic.alt = im.alt || '';
      pic.style.animation = 'none'; void pic.offsetWidth; pic.style.animation = '';
      var c = stage.querySelector('.stage__count'); if (c) c.textContent = (i + 1) + ' / ' + images.length;
      stage.querySelectorAll('.thumbs button').forEach(function (b) { b.setAttribute('aria-current', String(+b.dataset.i === i)); });
      var cur = stage.querySelector('.thumbs button[aria-current="true"]'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('stage__nav--prev')) show(i - 1);
      else if (b.classList.contains('stage__nav--next')) show(i + 1);
      else if (b.dataset.i) show(+b.dataset.i);
    });
    var x0 = null;
    stage.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45 && images.length > 1) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
    show(0);
    gallery = images.length > 1 ? { prev: function () { show(i - 1); }, next: function () { show(i + 1); } } : null;
  }

  function tabsHtml(base, tabs, active) {
    return '<nav class="tabs" aria-label="Views">' + tabs.map(function (t) {
      return '<a href="' + base + '/' + t.id + '" data-key="tab-' + t.id + '"' + (t.id === active ? ' aria-current="page"' : '') + '>' + esc(t.label) + (t.n ? '<span class="tabs__n">' + t.n + '</span>' : '') + '</a>';
    }).join('') + '</nav>';
  }
  function prevNext(list, id, base) {
    var i = list.findIndex(function (x) { return x.id === id; });
    var p = list[(i - 1 + list.length) % list.length], n = list[(i + 1) % list.length];
    return '<div><a class="icon-btn" href="' + base + p.id + '" data-dir="-1" aria-label="Previous: ' + esc(p.title || p.name) + '" title="' + esc(p.title || p.name) + '">‹</a>' +
      '<a class="icon-btn" href="' + base + n.id + '" data-dir="1" aria-label="Next: ' + esc(n.title || n.name) + '" title="' + esc(n.title || n.name) + '">›</a></div>';
  }

  function project(r) {
    var p = byId(D.projects, r.item);
    if (!p) return notFound();
    var order = ['ext', 'int', 'site', 'dwg'];
    var tabs = [{ id: 'overview', label: D.tabs.overview }];
    order.forEach(function (t) { var n = p.images.filter(function (im) { return im.tab === t; }).length; if (n) tabs.push({ id: t, label: D.tabs[t], n: n }); });
    var tab = tabs.some(function (t) { return t.id === r.tab; }) ? r.tab : 'overview';
    var images = tab === 'overview' ? [p.images[0]] : p.images.filter(function (im) { return im.tab === tab; });
    var note = p.id === 'nmdc' ? 'Illustrative view of New Murabba, not project imagery' : '';
    var h = '<div class="detail">' +
      '<div class="stage">' + stageHtml(images, note) + '</div>' +
      '<div class="panel">' +
        '<div class="panel__nav">' + back('#/projects', 'All projects') + prevNext(D.projects, p.id, '#/projects/') + '</div>' +
        '<p class="kicker">' + esc(D.projectGroups[p.group]) + '</p>' +
        '<h1 tabindex="-1">' + esc(p.title) + '</h1>' +
        '<dl class="facts"><dt>Role</dt><dd>' + esc(p.role) + '</dd><dt>Location</dt><dd>' + esc(p.location) + '</dd><dt>Year</dt><dd>' + esc(p.year) + '</dd>' + (p.scale ? '<dt>Scale</dt><dd>' + esc(p.scale) + '</dd>' : '') + '</dl>' +
        '<p>' + fmt(p.desc) + '</p>' +
        '<h2>What I did</h2><ul>' + p.bullets.map(function (b) { return '<li>' + fmt(b) + '</li>'; }).join('') + '</ul>' +
        '<details><summary>All project facts</summary><dl class="facts">' + p.meta.map(function (m) { return '<dt>' + esc(m[0]) + '</dt><dd>' + fmt(m[1]) + '</dd>'; }).join('') + '</dl></details>' +
      '</div>' +
      tabsHtml('#/projects/' + p.id, tabs, tab) + '</div>';
    var v = el(h);
    return { el: v, title: p.title + ' | ' + D.person.name, after: function () { setupStage(v, images); } };
  }

  /* Tools */
  var STATUS = { available: 'Free download', included: 'Free download · part of Faruk BIM Tools', dev: 'In development', internal: 'Built on CPK Airport · not released', soon: 'Script list coming soon' };
  var PLATFORMS = ['Navisworks', 'Revit', 'Dynamo'];
  function bundleOf(t) { return t.download === 'navis' ? D.navisBundle : t.download === 'revit' ? D.revitBundle : null; }
  function toolCard(t) {
    var cover = t.images[0];
    if (cover) {
      return '<a class="card" href="#/tools/' + t.id + '" data-grow data-id="' + t.id + '">' + img(cover.src, cover.alt) +
        '<span class="card__tag">' + esc(t.platform) + (bundleOf(t) ? ' · Faruk BIM Tools' : '') + '</span><span class="card__body"><h3>' + esc(t.name) + '</h3>' +
        '<span class="card__peek"><div><dl><dt>Does</dt><dd>' + esc(t.short) + '</dd><dt>Status</dt><dd>' + esc(STATUS[t.status]) + '</dd></dl></div></span></span></a>';
    }
    return '<a class="card card--text" href="#/tools/' + t.id + '" data-grow data-id="' + t.id + '"><span class="card__tag">' + esc(t.platform) + (bundleOf(t) ? ' · Faruk BIM Tools' : '') + '</span>' +
      '<span class="card__body"><h3>' + esc(t.name) + '</h3><p>' + esc(t.short) + '</p><span class="status">' + esc(STATUS[t.status]) + '</span></span></a>';
  }
  function tools(r) {
    var p = (r.q.p || '').toLowerCase();
    var plats = PLATFORMS.filter(function (x) { return !p || x.toLowerCase() === p; });
    var chip = function (val, label) { return '<a class="chip" href="#/tools' + (val ? '?p=' + val : '') + '" aria-current="' + (p === val) + '">' + esc(label) + '</a>'; };
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">' + D.tools.length + ' tools · ' + D.tools.reduce(function (a, t) { var f = bundleOf(t) ? bundleOf(t).file : t.download && t.download.file; if (f && a.indexOf(f) < 0) a.push(f); return a; }, []).length + ' free downloads</p><h1 tabindex="-1">BIM Tools &amp; Automation</h1></div>' +
      '<div class="chips" role="group" aria-label="Filter tools">' + chip('', 'All') + PLATFORMS.map(function (x) { return chip(x.toLowerCase(), x); }).join('') + '</div></div>' +
      '<p class="muted" style="max-width:80ch">' + esc(D.toolsIntro) + '</p>' +
      plats.map(function (pl) {
        var list = D.tools.filter(function (t) { return t.platform === pl; });
        return '<h2 class="group-title">' + esc(pl) + ' · ' + list.length + '</h2><div class="grid">' + list.map(toolCard).join('') + '</div>';
      }).join('') +
      '<div class="box" style="margin-top:28px"><h2>Custom Dynamo scripts &amp; BIM automation</h2><p>' + esc(D.contact.freelance) + '</p>' +
      '<a class="btn" href="mailto:' + D.contact.email + '?subject=BIM%20automation%20request">Contact me</a></div></div>';
    return { el: el(h), title: 'BIM Tools & Automation | ' + D.person.name };
  }
  function termsBox() {
    return '<div class="terms"><strong>Terms of use, in short</strong><ul>' +
      '<li><strong>Free</strong> to use, copy and share with anyone, free of charge, including on paid project work.</li>' +
      '<li><strong>Not for sale, no changes:</strong> no selling or charging for access, and no including the tools in paid products, bundles or courses. Share them only unchanged, as downloaded. Keep the author credit.</li>' +
      '<li><strong>At your own risk:</strong> provided as is, with no guarantee. Work on a copy and keep backups.</li></ul>' +
      '<label><input type="checkbox" class="terms__check"><span>I have read and agree to the full <a href="terms.html" target="_blank" rel="noopener">terms of use</a>.</span></label></div>';
  }
  function tool(r) {
    var t = byId(D.tools, r.item) || (/^(syncinator|boq|schedules|openings|bridge)$/.test(r.item) ? byId(D.tools, 'revit-bim-tools') : null);
    if (!t) return notFound();
    var dl = bundleOf(t) || t.download;
    var tabs = [{ id: 'overview', label: 'Overview' }];
    if (t.steps.length) tabs.push({ id: 'how', label: 'How it works' });
    if (t.scripts) tabs.push({ id: 'scripts', label: 'Scripts', n: t.scripts.reduce(function (a, g) { return a + g.items.length; }, 0) });
    if (t.images.length) tabs.push({ id: 'screens', label: 'Screenshots', n: t.images.length });
    if (dl) tabs.push({ id: 'download', label: 'Download' });
    var tab = tabs.some(function (x) { return x.id === r.tab; }) ? r.tab : 'overview';
    var images = t.images.map(function (im) { return { src: im.src, alt: im.alt, contain: true }; });
    var body = '', stageList = '';
    if (tab === 'how') body = '<h2>How it works</h2><ol>' + t.steps.map(function (s) { return '<li>' + fmt(s) + '</li>'; }).join('') + '</ol>';
    else if (tab === 'scripts') {
      var nScripts = t.scripts.reduce(function (a, g) { return a + g.items.length; }, 0);
      body = '<p>' + nScripts + ' scripts in ' + t.scripts.length + ' groups. The full list is <span class="only-wide">on the left</span>' +
        '<span class="only-narrow">below</span>, each with one line on what it does.</p>' +
        '<p class="muted">Most run from Dynamo Player with pop-up dialogs, no canvas wiring needed.</p>' +
        (dl ? '<p style="margin-top:18px"><a class="btn" href="#/tools/' + t.id + '/download">Download all (' + esc(dl.size) + ')</a></p>' : '');
      stageList = '<div class="slist"><div class="slist__cols">' + t.scripts.map(function (g) {
        return '<section class="slist__group"><h2>' + esc(g.title) + ' <span>' + g.items.length + '</span></h2><dl>' +
          g.items.map(function (it) { return '<dt>' + esc(it.name.replace(/\.(dyn|py)$/, '').replace(/_/g, ' ')) + '</dt><dd>' + esc(it.desc) + '</dd>'; }).join('') + '</dl></section>';
      }).join('') + (t.scriptsPrivate ? '<section class="slist__group slist__group--private"><h2>' + esc(t.scriptsPrivate.title) + '</h2><ul>' +
        t.scriptsPrivate.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>' : '') + '</div></div>';
    }
    else if (tab === 'download') body = '<h2>' + esc(dl.name || t.name) + (dl.version ? ' · v' + esc(dl.version) : '') + '</h2>' +
      (t.download === 'revit' ? '<p class="muted">One installer for all five tools; in setup you tick which ones you want.</p>' : bundleOf(t) ? '<p class="muted">This tool comes in one installer with the other ' + esc(t.platform) + ' tools of Faruk BIM Tools.</p>' : '') + termsBox() +
      '<p><a class="btn dl-btn" aria-disabled="true" data-file="' + esc(dl.file) + '" role="link">Download (' + esc(dl.size) + ')</a></p>' +
      '<dl class="spec"><dt>Requirements</dt><dd>' + esc(dl.req) + '</dd><dt>Includes</dt><dd>' + esc(dl.includes) + '</dd></dl>';
    else body = '<dl class="spec"><dt>Problem</dt><dd>' + esc(t.problem) + '</dd><dt>What it does</dt><dd>' + esc(t.what) + '</dd><dt>Impact</dt><dd>' + esc(t.impact) + '</dd></dl>' +
      (t.detail ? '<details><summary>Full description</summary><p>' + esc(t.detail) + '</p></details>' : '') +
      (t.project ? '<p style="margin-top:16px"><a class="link" href="#/projects/' + t.project + '">See the project: ' + esc(byId(D.projects, t.project).title) + ' →</a></p>' : '');
    var h = '<div class="detail"><div class="stage' + (stageList ? ' stage--list' : '') + '">' + (stageList || stageHtml(images, images.length ? '' : t.platform)) + '</div>' +
      '<div class="panel"><div class="panel__nav">' + back('#/tools', 'All tools') + prevNext(D.tools, t.id, '#/tools/') + '</div>' +
      '<p class="kicker">' + esc(t.platform) + ' · ' + esc(t.tech) + '</p><h1 tabindex="-1">' + esc(t.name) + '</h1>' +
      '<p class="muted">' + esc(t.short) + ' · <span style="color:var(--accent)">' + esc(STATUS[t.status]) + '</span></p>' + body + '</div>' +
      tabsHtml('#/tools/' + t.id, tabs, tab) + '</div>';
    var v = el(h);
    return { el: v, title: t.name + ' | ' + D.person.name, after: function () { setupStage(v, images); } };
  }

  function approach() {
    var a = D.approach;
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">ISO 19650 · coordination · standards</p><h1 tabindex="-1">How I work</h1></div></div>' +
      '<p class="lead">' + esc(a.lead) + '</p><div class="themes">' + a.themes.map(function (t) {
        var pr = t.project && byId(D.projects, t.project);
        return '<article class="theme"><span class="theme__no">' + t.no + '</span><h2>' + esc(t.title) + '</h2><p>' + fmt(t.text) + '</p><p class="theme__eg">' + fmt(t.eg) + '</p>' +
          (pr ? '<a class="link" href="#/projects/' + pr.id + '">See ' + esc(pr.title) + ' →</a>' : '') + '</article>';
      }).join('') + '</div></div>';
    return { el: el(h), title: 'How I work | ' + D.person.name };
  }

  function experience() {
    var min = 2019.5, max = 2027;
    var pos = function (y) { return ((y - min) / (max - min) * 100).toFixed(2) + '%'; };
    var now = 2026.95, years = [];
    for (var y = 2020; y <= 2026; y++) years.push(y);
    var rows = { tekton: 0, studioi: 1, walter: 0, fdp: 1 };
    var roles = D.experience.slice().reverse();
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">~7 years · 4 roles</p><h1 tabindex="-1">Experience</h1></div><p class="muted">Hover a role for a summary, click for details.</p></div>' +
      '<div class="timeline" aria-label="Timeline of roles"><div class="timeline__years" aria-hidden="true">' + years.map(function (y) { return '<span style="left:' + pos(y) + '">' + y + '</span>'; }).join('') + '</div>' +
      '<div class="timeline__axis"></div><div class="timeline__roles" style="height:200px">' + roles.map(function (r) {
        var row = rows[r.id] || 0, end = r.end || now;
        return '<div class="role-wrap" style="left:' + pos(r.start) + ';width:max(150px, calc(' + pos(end) + ' - ' + pos(r.start) + '));top:' + (row * 100 + 8) + 'px;height:90px">' +
          '<a class="role" href="#/experience/' + r.id + '" data-grow data-id="' + r.id + '"><strong>' + esc(r.org) + '</strong><span>' + esc(r.from) + ' – ' + esc(r.to) + '</span></a>' +
          '<div class="role__peek" role="tooltip"><strong>' + esc(r.title) + '</strong><br><span class="muted">' + esc(r.place) + '</span><p style="margin:8px 0 0">' + esc(r.points[0]) + '</p></div></div>';
      }).join('') + '</div></div>' +
      '<ul class="exp-list">' + D.experience.map(function (r) { return '<li><a href="#/experience/' + r.id + '" data-grow data-id="' + r.id + '"><strong>' + esc(r.title) + '</strong><span>' + esc(r.org) + ' · ' + esc(r.from) + ' – ' + esc(r.to) + '</span></a></li>'; }).join('') + '</ul>' +
      '<div class="facts-grid"><div class="box"><h2>Skills</h2>' + D.skills.map(function (s) {
        return '<p class="muted" style="margin:12px 0 6px;font-size:13px">' + esc(s[0]) + '</p><ul class="chips chips--static">' + s[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      }).join('') + '</div><div><div class="box"><h2>Languages</h2><ul class="plain">' + D.languages.map(function (l) { return '<li><strong>' + esc(l[0]) + '</strong>' + esc(l[1]) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="box"><h2>Education</h2><ul class="plain">' + D.education.map(function (l) { return '<li><strong>' + esc(l[0]) + '</strong>' + esc(l[1]) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="box"><h2>Registrations</h2><ul class="plain">' + D.registrations.map(function (l) { return '<li><strong>' + esc(l[0]) + '</strong>' + esc(l[1]) + '</li>'; }).join('') + '</ul></div></div></div></div>';
    return { el: el(h), title: 'Experience | ' + D.person.name };
  }
  function role(r) {
    var x = byId(D.experience, r.item);
    if (!x) return notFound();
    var list = D.experience;
    var h = '<div class="view__inner"><div class="panel__nav">' + back('#/experience', 'Timeline') + prevNext(list.map(function (e) { return { id: e.id, title: e.org }; }), x.id, '#/experience/') + '</div>' +
      '<div class="view-head"><div><p class="kicker">' + esc(x.from) + ' – ' + esc(x.to) + ' · ' + esc(x.place) + '</p><h1 tabindex="-1">' + esc(x.title) + '</h1><p class="muted" style="margin-top:6px">' + esc(x.org) + '</p></div></div>' +
      '<div class="box" style="max-width:900px"><ul style="padding-left:18px;margin:0">' + x.points.map(function (p) { return '<li style="margin-bottom:8px">' + fmt(p) + '</li>'; }).join('') + '</ul></div>' +
      '<h2 class="group-title">Projects in this role · ' + x.projects.length + '</h2><div class="grid">' + x.projects.map(function (id) { return projectCard(byId(D.projects, id)); }).join('') + '</div></div>';
    return { el: el(h), title: x.org + ' | ' + D.person.name };
  }

  function about() {
    var a = D.about, th = byId(D.projects, a.thesis);
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">Architect → BIM, on purpose</p><h1 tabindex="-1">About me</h1></div></div>' +
      '<div class="split"><div class="about"><img class="about__photo" src="' + D.person.photo + '" width="120" height="120" alt="Portrait of ' + esc(D.person.name) + '">' +
      a.paras.map(function (p) { return '<p>' + fmt(p) + '</p>'; }).join('') +
      '<p><a class="link" href="#/experience">See the experience timeline →</a></p></div>' +
      '<div><div class="box"><h2>Education</h2><ul class="plain">' + D.education.map(function (l) { return '<li><strong>' + esc(l[0]) + '</strong>' + esc(l[1]) + '</li>'; }).join('') + '</ul></div>' +
      '<p class="group-title" style="margin-top:6px">M.Arch thesis</p>' + projectCard(th) + '</div></div></div>';
    return { el: el(h), title: 'About | ' + D.person.name };
  }

  function contact() {
    var c = D.contact;
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">' + esc(D.person.open) + '</p><h1 tabindex="-1">Contact / CV</h1></div></div>' +
      '<div class="contact"><div><dl>' +
      '<dt>Phone</dt><dd><a href="' + c.phoneHref + '">' + esc(c.phone) + '</a></dd>' +
      '<dt>Email</dt><dd><a href="mailto:' + c.email + '">' + esc(c.email) + '</a></dd>' +
      '<dt>LinkedIn</dt><dd><a href="' + c.linkedin + '" target="_blank" rel="noopener">' + esc(c.linkedinLabel) + '</a></dd>' +
      '<dt>Location</dt><dd>' + esc(c.location) + '</dd></dl>' +
      '<p style="margin-top:26px"><a class="btn" href="' + D.person.cv + '" download>Download CV (PDF)</a> <a class="btn btn--ghost" href="mailto:' + c.email + '">Email me</a></p></div>' +
      '<div class="box"><h2>Custom BIM automation</h2><p>' + esc(c.freelance) + '</p><a class="link" href="#/tools">See my tools →</a></div></div></div>';
    return { el: el(h), title: 'Contact | ' + D.person.name };
  }

  function list() {
    var h = '<div class="view__inner">' + back('#/', 'Overview') +
      '<div class="view-head"><div><p class="kicker">Plain list</p><h1 tabindex="-1">All projects</h1></div></div>' +
      '<table class="table"><thead><tr><th>Project</th><th>My role</th><th>Location</th><th>Year</th><th>Type</th></tr></thead><tbody>' +
      D.projects.map(function (p) { return '<tr><td><a href="#/projects/' + p.id + '">' + esc(p.title) + '</a></td><td>' + esc(p.role) + '</td><td>' + esc(p.location) + '</td><td>' + esc(p.year) + '</td><td>' + esc(D.projectGroups[p.group]) + '</td></tr>'; }).join('') +
      '</tbody></table><h2 class="group-title">Tools</h2><ul class="plain" style="max-width:800px">' +
      D.tools.map(function (t) { return '<li><a class="link" href="#/tools/' + t.id + '">' + esc(t.name) + '</a> <span class="muted">· ' + esc(t.platform) + ' · ' + esc(STATUS[t.status]) + '</span></li>'; }).join('') + '</ul></div>';
    return { el: el(h), title: 'All projects | ' + D.person.name };
  }

  function notFound() {
    return { el: el('<div class="view__inner">' + back('#/', 'Overview') + '<h1 tabindex="-1">Not found</h1><p class="muted">That page does not exist. Try the <a class="link" href="#/list">list of all projects</a>.</p></div>'), title: 'Not found' };
  }

  function build(r) {
    switch (r.section) {
      case '': return landing();
      case 'projects': return r.item ? project(r) : projects(r);
      case 'tools': return r.item ? tool(r) : tools(r);
      case 'approach': return approach();
      case 'experience': return r.item ? role(r) : experience();
      case 'about': return about();
      case 'contact': return contact();
      case 'list': return list();
      default: return notFound();
    }
  }

  function setCrumbs(r) {
    var names = { projects: 'Projects', tools: 'BIM Tools & Automation', approach: 'How I work', experience: 'Experience', about: 'About me', contact: 'Contact / CV', list: 'All projects' };
    var parts = ['<a href="#/">Overview</a>'];
    if (r.section) {
      if (r.item) {
        var it = r.section === 'projects' ? byId(D.projects, r.item) : r.section === 'tools' ? byId(D.tools, r.item) : byId(D.experience, r.item);
        parts.push('<a href="#/' + r.section + '">' + esc(names[r.section] || r.section) + '</a>');
        parts.push('<span aria-current="page">' + esc(it ? (it.title || it.name || it.org) : r.item) + '</span>');
      } else parts.push('<span aria-current="page">' + esc(names[r.section] || r.section) + '</span>');
    }
    crumbs.innerHTML = parts.join('<i>/</i>');
    var al = document.querySelector('.bar__link');
    if (r.section === 'list') al.setAttribute('aria-current', 'page'); else al.removeAttribute('aria-current');
  }

  /* ---------- transitions ---------- */
  /* Transition speeds in milliseconds. To make everything slower or faster at once, change SPEED
     (1 = as listed, 1.5 = 50% slower, 0.8 = 20% faster). */
  var SPEED = 1;
  var T = {
    grow: 1000,     // clicked tile/card opens out to full screen
    settle: 1400,   // the big image eases from a slight zoom to rest while it opens
    shrink: 850,    // Back: the view closes back into its card
    slide: 700,     // Previous / Next item
    fade: 600       // other changes (e.g. browser Back to another section)
  };
  function ms(k) { return Math.round(T[k] * SPEED); }
  var EASE = 'cubic-bezier(.65,0,.35,1)';        // slow start, slow end: the movement is easy to follow
  var EASE_OUT = 'cubic-bezier(.22,.61,.36,1)';
  function insetOf(rect) {
    var b = app.getBoundingClientRect();
    return 'inset(' + Math.max(0, rect.top - b.top) + 'px ' + Math.max(0, b.right - rect.right) + 'px ' + Math.max(0, b.bottom - rect.bottom) + 'px ' + Math.max(0, rect.left - b.left) + 'px round 14px)';
  }
  function finish(anim, old) {
    var done = false, end = function () { if (!done) { done = true; if (old.parentNode) old.remove(); } };
    anim.finished.then(end, end); setTimeout(end, ms('settle') + 200);
  }
  function swapIn(v, kind, prevRoute) {
    // Drop any view still animating out from a fast earlier click
    Array.prototype.forEach.call(app.querySelectorAll('.view'), function (x) { if (x !== cur) x.remove(); });
    var fb = app.querySelector('.fallback'); if (fb) fb.remove();
    var old = cur; cur = v;
    if (!old || reduce.matches || kind === 'none' || !v.animate) { app.appendChild(v); if (old) old.remove(); return; }
    if (kind === 'shrink') {
      // New (parent) view underneath; the old view closes back into the card it came from
      app.insertBefore(v, old);
      var target = prevRoute && prevRoute.item && v.querySelector('[data-id="' + prevRoute.item + '"]');
      if (!target && prevRoute && !prevRoute.item) target = v.querySelector('[data-id="' + prevRoute.section + '"]');
      if (target) {
        target.scrollIntoView({ block: 'nearest' });
        var a = old.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { clipPath: insetOf(target.getBoundingClientRect()), opacity: .3 }], { duration: ms('shrink'), easing: EASE, fill: 'forwards' });
        finish(a, old);
      } else finish(old.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.97)' }], { duration: ms('fade'), easing: EASE, fill: 'forwards' }), old);
      return;
    }
    app.appendChild(v);
    var anim;
    if (kind === 'grow' && pending.rect) {
      anim = v.animate([{ clipPath: insetOf(pending.rect) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: ms('grow'), easing: EASE });
      // the page behind steps back and dims while the new view opens over it
      old.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: .35, transform: 'scale(.985)' }], { duration: ms('grow'), easing: EASE, fill: 'forwards' });
      var img = v.querySelector('.stage__img, .tile img');
      if (img) img.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: ms('settle'), easing: EASE_OUT });
    } else if (kind === 'slide') {
      var d = pending.dir || 1;
      anim = v.animate([{ opacity: 0, transform: 'translateX(' + (40 * d) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: ms('slide'), easing: EASE });
      old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (-40 * d) + 'px)' }], { duration: ms('slide'), easing: EASE, fill: 'forwards' });
    } else {
      anim = v.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: ms('fade'), easing: EASE_OUT });
    }
    finish(anim, old);
  }

  function route() {
    var h = location.hash;
    var lg = legacy(h); if (lg) { location.replace(lg); return; }
    if (h && h.indexOf('#/') !== 0) { location.replace('#/'); return; }
    var r = parse(h), prev = curRoute;
    var focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
    var kind = 'none';
    if (prev) {
      var fresh = pending.rect && Date.now() - pending.at < 1500;
      var same = prev.section === r.section && prev.item === r.item;
      if (r.depth < prev.depth) kind = 'shrink';
      else if (same) kind = 'none';                                   // tab or filter change: content only
      else if (fresh && r.depth > prev.depth) kind = 'grow';
      else if (fresh && prev.section !== r.section) kind = 'grow';   // e.g. role → project
      else if (prev.section === r.section && r.depth === prev.depth) kind = 'slide';
      else kind = 'fade';
    }
    var out = build(r);
    gallery = null;
    swapIn(out.el, kind, prev);
    if (out.after) out.after();
    document.title = out.title;
    setCrumbs(r);
    curRoute = r;
    pending.rect = null; pending.dir = 0;
    // Focus: keep it on the tab/filter that was used, otherwise on the new heading (screen readers announce the view)
    var f = focusKey && out.el.querySelector('[data-key="' + focusKey + '"]');
    if (f) f.focus(); else { var h1 = out.el.querySelector('h1'); if (h1) h1.focus({ preventScroll: true }); }
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-grow]');
    if (g) { pending.rect = g.getBoundingClientRect(); pending.at = Date.now(); }
    var d = e.target.closest('[data-dir]');
    if (d) pending.dir = +d.dataset.dir;
    var dl = e.target.closest('.dl-btn');
    if (dl && dl.getAttribute('aria-disabled') === 'true') {
      e.preventDefault();
      var box = dl.closest('.panel').querySelector('.terms'); if (box) { box.scrollIntoView({ block: 'center' }); box.querySelector('input').focus(); }
    }
  }, true);
  document.addEventListener('change', function (e) {
    if (!e.target.classList.contains('terms__check')) return;
    var b = e.target.closest('.panel').querySelector('.dl-btn');
    if (e.target.checked) { b.href = b.dataset.file; b.setAttribute('download', ''); b.removeAttribute('aria-disabled'); }
    else { b.removeAttribute('href'); b.removeAttribute('download'); b.setAttribute('aria-disabled', 'true'); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.matches && e.target.matches('input, textarea, select')) return;
    if (e.key === 'Escape' && curRoute && curRoute.depth > 0) {
      e.preventDefault();
      location.hash = curRoute.depth === 2 ? '#/' + curRoute.section : '#/';
    } else if (gallery && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.altKey) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') gallery.prev(); else gallery.next();
    }
  });
  window.addEventListener('hashchange', route);

  // no-cache: the browser re-checks the file each visit, so content edits show up straight away
  fetch('data/portfolio.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (data) {
    D = data; route();
  }).catch(function () {
    var fb = app.querySelector('.fallback');
    if (fb) fb.insertAdjacentHTML('beforeend', '<p class="ph">The portfolio data could not be loaded. Open the site through a web server (not by double-clicking index.html).</p>');
  });
})();
