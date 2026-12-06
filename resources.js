/* Resource library for team leads on the train page.
   A Resources button opens a side panel. Signed-in accounts read the Train-the-Trainer guide and fill in the templates;
   the documents live in the database (table resources) and only signed-in accounts with an organization can read them.
   Sign-in (supabase-js + auth.js) loads only when the panel is first opened, or when a sign-in link brings the visitor back. */
(function(){
'use strict';
var $ = function(s, r){ return (r || document).querySelector(s); };
var deps = document.getElementById('rsDeps');
var dlg, body, titleEl, backBtn, wideBtn, fab;
var list = null, docs = {}, stack = [], filter = 'all', loading = null, lastUser;
var pos = {}, restoreTo = null, ro = null; // scroll position of each view, restored when coming back to it

var ICON = {
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 016.5 23H20v-5"/><path d="M8 7h8M8 11h6"/></svg>',
  sheet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  lib: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="M16.5 4.6l3.8-1 3.2 15.5-3.8 1z" transform="translate(-2.5 .4)"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  wide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v7H6z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>'
};
var GROUPS = [['all', 'Before you start and every session'], ['std', 'Module 2 · Standardization'], ['jidoka', 'Module 3 · Jidoka'], ['jit', 'Module 4 · Just in Time'], ['ci', 'Module 5 · Continuous Improvement'], ['final', 'Final session']];
var CHIPS = [['all', 'All'], ['guide', 'Guides'], ['template', 'Templates']];
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ---------- load sign-in only when needed ---------- */
function loadDeps(){
  if(window.TMAuth) return Promise.resolve();
  if(loading) return loading;
  var nodes = deps ? [].slice.call(deps.content.children) : [];
  loading = nodes.reduce(function(p, n){
    return p.then(function(){ return new Promise(function(ok, bad){
      if(n.tagName === 'LINK'){ var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = n.getAttribute('href'); document.head.appendChild(l); return ok(); }
      var s = document.createElement('script'); s.src = n.getAttribute('src');
      if(n.getAttribute('integrity')){ s.integrity = n.getAttribute('integrity'); s.crossOrigin = 'anonymous'; }
      s.onload = ok; s.onerror = function(){ bad(new Error('load ' + s.src)); }; document.body.appendChild(s);
    }); });
  }, Promise.resolve()).then(function(){
    window.TMAuth.onChange(function(st){ var u = st.user ? st.user.id : null; if(u !== lastUser){ lastUser = u; list = null; docs = {}; if(dlg && dlg.open && !stack.length) render(); } });
  }).catch(function(e){ loading = null; throw e; });
  return loading;
}
function ready(){ return loadDeps().then(function(){ return new Promise(function(ok){ window.TMAuth.onChange(function(st){ if(st.ready) ok(st); }); }); }); }

/* ---------- panel ---------- */
function build(){
  dlg = document.createElement('dialog'); dlg.className = 'rs-dlg'; dlg.setAttribute('aria-labelledby', 'rsTitle'); dlg.setAttribute('data-i18n-skip', '');
  dlg.innerHTML = '<div class="rs-panel"><div class="rs-top">' +
    '<button type="button" class="rs-ib" data-rs="back" aria-label="Back to the library" hidden>' + ICON.back + '</button>' +
    '<h2 id="rsTitle">Resource library</h2>' +
    '<button type="button" class="rs-ib rs-wide-btn" data-rs="wide" aria-label="Wider panel" title="Wider panel" hidden>' + ICON.wide + '</button>' +
    '<button type="button" class="rs-ib" data-rs="close" aria-label="Close">' + ICON.x + '</button></div>' +
    '<div class="rs-body" tabindex="-1"></div></div>';
  document.body.appendChild(dlg);
  body = $('.rs-body', dlg); titleEl = $('#rsTitle', dlg); backBtn = $('[data-rs="back"]', dlg); wideBtn = $('[data-rs="wide"]', dlg);
  dlg.addEventListener('click', onClick);
  dlg.addEventListener('mousedown', function(e){ if(e.target === dlg) close(); });
  dlg.addEventListener('cancel', function(e){ e.preventDefault(); close(); });
  dlg.addEventListener('input', onInput);
}
function open(slug){
  if(!dlg) build();
  if(!dlg.open){ dlg.classList.remove('closing'); dlg.showModal(); document.documentElement.classList.add('rs-open'); if(fab) fab.classList.add('hide'); }
  stack = []; if(slug) stack.push(slug);
  render();
  ready().then(function(){ render(); }, function(){ body.innerHTML = '<p class="rs-msg">The library could not load. Check your connection and try again.</p>'; });
}
function close(){
  if(!dlg || !dlg.open) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){ dlg.close(); return done(); }
  dlg.classList.add('closing');
  setTimeout(function(){ dlg.close(); dlg.classList.remove('closing'); done(); }, 260);
  function done(){ document.documentElement.classList.remove('rs-open'); if(fab) fab.classList.remove('hide'); if(/^#resources/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
}
function render(){
  var slug = stack[stack.length - 1];
  backBtn.hidden = !slug; wideBtn.hidden = false; dlg.classList.toggle('reading', !!slug);
  if(!slug) titleEl.textContent = 'Resource library';
  var A = window.TMAuth;
  if(!A || !A.state.ready){ body.innerHTML = '<div class="rs-spin" role="status" aria-label="Loading"></div>'; return; }
  if(!A.state.user) return gate();
  if(slug) return reader(slug);
  libraryView();
}
function gate(){
  titleEl.textContent = 'Resource library';
  body.innerHTML = '<div class="rs-gate"><div class="lock">' + ICON.lock + '</div><h3>For team leads and instructors</h3>' +
    '<p>Everything you need to run the Lean course with your own group. Sign in with your free account to open it.</p>' +
    '<ul><li>Train-the-Trainer guide: kickoff, the weekly rhythm and discussion questions for every module</li><li>Fill-in templates: 5S audit, standardized work, value stream map, A3 and more</li><li>Final reflection and a 30-60-90 day action plan</li></ul>' +
    '<div class="rs-acts"><button type="button" class="rs-btn pri" data-acct="signin">Sign in</button><button type="button" class="rs-btn" data-acct="signup">Create free account</button></div></div>';
}
function fetchList(){
  if(list) return Promise.resolve(list);
  return window.TMAuth.client.from('resources').select('slug,kind,module,title,summary,minutes,sort').order('sort').then(function(r){
    if(r.error) throw r.error; list = r.data || []; return list;
  });
}
function libraryView(){
  body.innerHTML = '<div class="rs-spin" role="status" aria-label="Loading"></div>';
  fetchList().then(function(rows){
    if(stack.length) return;
    var u = window.TMAuth.state, org = u.profile && u.profile.organization;
    var h = '<p class="rs-intro">Guides and templates for running the Lean course with your team or class. Start with the Train-the-Trainer guide.</p>' +
      (org ? '<p class="rs-who">' + esc(org) + '</p>' : '') +
      '<div class="rs-chips" role="group" aria-label="Show">' + CHIPS.map(function(c){ return '<button type="button" class="rs-chip" data-rs-filter="' + c[0] + '" aria-pressed="' + (filter === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>';
    var shown = rows.filter(function(r){ return filter === 'all' || r.kind === filter; });
    var guides = shown.filter(function(r){ return r.kind === 'guide'; });
    if(guides.length){ h += '<p class="rs-grp">Start here</p>' + guides.map(item).join(''); }
    GROUPS.forEach(function(g){
      var its = shown.filter(function(r){ return r.kind !== 'guide' && r.module === g[0]; });
      if(its.length) h += '<p class="rs-grp">' + g[1] + '</p>' + its.map(item).join('');
    });
    if(!rows.length) h += '<p class="rs-msg">The library is being prepared. Please check back soon.</p>';
    body.innerHTML = h;
    if(restoreTo != null){ body.scrollTop = restoreTo; restoreTo = null; }
  }).catch(function(){ body.innerHTML = '<p class="rs-msg">The library could not load. Please try again in a moment.</p>'; });
}
function item(r){
  return '<button type="button" class="rs-item ' + r.kind + '" data-rs-open="' + esc(r.slug) + '"><span class="ic">' + (r.kind === 'guide' ? ICON.book : ICON.sheet) + '</span>' +
    '<span><b>' + esc(r.title) + '</b><small>' + esc(r.summary) + '</small></span>' + (r.minutes ? '<span class="mn">' + r.minutes + ' min</span>' : '<span></span>') + '</button>';
}
function fetchDoc(slug){
  if(docs[slug]) return Promise.resolve(docs[slug]);
  return window.TMAuth.client.from('resources').select('slug,kind,title,body').eq('slug', slug).maybeSingle().then(function(r){
    if(r.error) throw r.error; if(!r.data) throw new Error('missing'); docs[slug] = r.data; return r.data;
  });
}
function reader(slug){
  body.innerHTML = '<div class="rs-spin" role="status" aria-label="Loading"></div>';
  fetchDoc(slug).then(function(d){
    if(stack[stack.length - 1] !== slug) return;
    titleEl.textContent = d.title;
    var tpl = d.kind === 'template';
    body.innerHTML = '<div class="rs-bar"><button type="button" class="rs-btn pri" data-rs="print">' + ICON.print + 'Print or save as PDF</button>' +
      (tpl ? '<span class="sp"></span><button type="button" class="rs-btn" data-rs="clear">Clear my entries</button>' : '') + '</div>' +
      (tpl ? '<p class="rs-hint">Click any box to type in it. What you type stays on this device until you clear it.</p>' : '') +
      '<article class="rs-paper"></article>';
    var paper = $('.rs-paper', body); paper.innerHTML = d.body; prepare(paper, slug);
    if(paper.querySelector('[data-wide]')) setWide(true);
    calcAll(paper); even(paper);
    if(ro) ro.disconnect();
    if(window.ResizeObserver){ var rw = 0; ro = new ResizeObserver(function(){ var w = paper.clientWidth; if(w !== rw){ rw = w; even(paper); if(paper.querySelector('[data-calc="combo"]')) calcAll(paper); } }); ro.observe(paper); }
    body.scrollTop = restoreTo != null ? restoreTo : 0; restoreTo = null; body.focus({ preventScroll: true });
  }).catch(function(){ body.innerHTML = '<p class="rs-msg">This document could not load. Please try again.</p>'; });
}
/* repeat blank rows, make the boxes typeable, bring back what was typed before */
function prepare(paper, slug){
  [].forEach.call(paper.querySelectorAll('table.rs-form[data-rows]'), function(t){
    var tb = t.tBodies[0], row = tb && tb.rows[tb.rows.length - 1], n = +t.getAttribute('data-rows');
    for(var i = 2; i <= n && row; i++){ var c = row.cloneNode(true); var num = c.querySelector('td.n'); if(num) num.textContent = i; tb.appendChild(c); }
  });
  [].forEach.call(paper.querySelectorAll('table'), function(t){ if(t.parentNode.classList.contains('tw')) return; var w = document.createElement('div'); w.className = 'tw'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
  var fields = paper.querySelectorAll('.f');
  var saved = {}; try { saved = JSON.parse(localStorage.getItem('rs-fill:' + slug) || '{}'); } catch(e){}
  if(saved._n != null && saved._n !== fields.length) saved = {}; // the template changed since: start clean
  [].forEach.call(fields, function(el, i){
    el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'true'); el.setAttribute('role', 'textbox'); el.dataset.i = i;
    var label = el.closest('label'); if(label) el.setAttribute('aria-label', label.textContent.trim());
    if(saved[i] != null){ el.textContent = saved[i]; if(el.classList.contains('hl')) el.classList.remove('hl'); }
  });
  [].forEach.call(paper.querySelectorAll('a[data-res]'), function(a){ a.setAttribute('href', '#resources/' + a.getAttribute('data-res')); });
}
var saveT;
function onInput(e){
  var el = e.target.closest && e.target.closest('.rs-paper .f'); if(!el) return;
  var slug = stack[stack.length - 1]; clearTimeout(saveT);
  saveT = setTimeout(function(){
    var fs = dlg.querySelectorAll('.rs-paper .f'), out = {}, n = 0;
    [].forEach.call(fs, function(f){ if(f.textContent.trim()){ out[f.dataset.i] = f.innerText.replace(/\n$/, ''); n++; } });
    out._n = fs.length;
    try { if(n) localStorage.setItem('rs-fill:' + slug, JSON.stringify(out)); else localStorage.removeItem('rs-fill:' + slug); } catch(err){}
  }, 300);
  if(!el.textContent.trim() && el.innerHTML) el.innerHTML = ''; // keep placeholders showing once a box is emptied
  var paper = el.closest('.rs-paper'); calcAll(paper);
  if(el.closest('table.eq')){ cancelAnimationFrame(evenT); evenT = requestAnimationFrame(function(){ even(paper); }); }
}
var evenT;
/* print or save as PDF: the document is copied into a hidden frame that holds nothing else, and printed from there */
var PAGE = { 'landscape': [986, '9mm'], 'A3 landscape': [1519, '9mm'] }; // printable width in CSS px (smallest common paper), margin
function printDoc(){
  var paper = $('.rs-paper', body); if(!paper) return;
  var old = document.getElementById('rsPrintFrame'); if(old) old.remove();
  var pg = paper.querySelector('[data-page]'), size = pg ? pg.getAttribute('data-page') : 'auto', pw = PAGE[size] || [688, '14mm'];
  var css = [].map.call(document.querySelectorAll('link[rel="stylesheet"]'), function(l){ return /resources\.css|fonts\.googleapis/.test(l.href) ? '<link rel="stylesheet" href="' + esc(l.href) + '">' : ''; }).join('');
  var clone = paper.cloneNode(true);
  [].forEach.call(clone.querySelectorAll('[contenteditable]'), function(el){ el.removeAttribute('contenteditable'); });
  [].forEach.call(clone.querySelectorAll('tr[style]'), function(r){ r.style.height = ''; });
  var fr = document.createElement('iframe'); fr.id = 'rsPrintFrame'; fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
  fr.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + pw[0] + 'px;height:1200px;border:0;opacity:0;pointer-events:none';
  document.body.appendChild(fr);
  var d = fr.contentDocument;
  d.open();
  d.write('<!doctype html><html class="rs-pf" lang="en"><head><meta charset="utf-8"><base href="' + esc(location.href) + '"><title>' + esc(titleEl.textContent + ' · Tiger Motors Lean Education Center') + '</title>' + css +
    '<style>@page{size:' + size + ';margin:' + pw[1] + '}</style></head><body><div id="rsPrint"></div></body></html>');
  d.close();
  d.getElementById('rsPrint').appendChild(d.importNode(clone, true));
  var w = fr.contentWindow, fired = false;
  function go(){
    if(fired) return; fired = true;
    even(d.querySelector('.rs-paper'));
    w.addEventListener('afterprint', function(){ setTimeout(function(){ fr.remove(); }, 500); });
    try { w.focus(); w.print(); } catch(e){ window.print(); }
  }
  function ready(){ (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(function(){ setTimeout(go, 60); }); }
  if(d.readyState === 'complete') setTimeout(ready, 30); else fr.addEventListener('load', ready);
  setTimeout(go, 2500); // print even if a font never finishes loading
}
function onClick(e){
  var t = e.target.closest('[data-rs],[data-rs-open],[data-rs-filter],a[data-res]'); if(!t) return;
  if(t.hasAttribute('data-rs-open')) return go(t.getAttribute('data-rs-open'));
  if(t.hasAttribute('data-res')){ e.preventDefault(); return go(t.getAttribute('data-res')); }
  if(t.hasAttribute('data-rs-filter')){ filter = t.getAttribute('data-rs-filter'); return libraryView(); }
  var a = t.getAttribute('data-rs');
  if(a === 'close') close();
  else if(a === 'back'){ stack.pop(); restoreTo = pos[stack[stack.length - 1] || ''] || 0; render(); }
  else if(a === 'wide') setWide(!dlg.classList.contains('wide'));
  else if(a === 'print') printDoc();
  else if(a === 'clear'){ var s = stack[stack.length - 1]; try { localStorage.removeItem('rs-fill:' + s); } catch(err){} render(); }
}

function go(slug){ pos[stack[stack.length - 1] || ''] = body.scrollTop; stack.push(slug); render(); }
function setWide(w){ dlg.classList.toggle('wide', w); wideBtn.setAttribute('aria-label', w ? 'Narrower panel' : 'Wider panel'); wideBtn.title = wideBtn.getAttribute('aria-label'); }

/* ---------- rows of equal height (tables marked eq) ---------- */
function even(paper){
  if(!paper) return;
  [].forEach.call(paper.querySelectorAll('table.eq'), function(t){
    var rows = [].filter.call(t.tBodies[0].rows, function(r){ return !r.classList.contains('sub'); });
    rows.forEach(function(r){ r.style.height = ''; });
    var m = Math.max.apply(0, rows.map(function(r){ return r.offsetHeight; }));
    if(m > 0) rows.forEach(function(r){ r.style.height = m + 'px'; });
  });
}

/* ---------- live calculations, colors and charts inside templates (data-calc) ---------- */
var SVGNS = 'http://www.w3.org/2000/svg';
function num(el){
  if(!el) return NaN;
  var t = (el.textContent || '').trim() || el.getAttribute('data-ph') || '';
  t = t.replace(/,/g, '').replace(/−/g, '-').replace(/[^\d.\-]/g, '');
  return t === '' || t === '-' || t === '.' ? NaN : parseFloat(t);
}
function z(n){ return isFinite(n) ? n : 0; }
function fmt(n, d){ if(!isFinite(n)) return '–'; return n.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
function k(w, name){ return w.querySelector('[data-k="' + name + '"]'); }
function out(w, name, text, cls){ [].forEach.call(w.querySelectorAll('[data-o="' + name + '"]'), function(el){ el.textContent = text; if(cls !== undefined){ el.classList.remove('ok', 'bad', 'mid'); if(cls) el.classList.add(cls); } }); }
function band(v){ return !isFinite(v) ? '' : v < 2 ? 'r' : v < 4 ? 'y' : 'g'; } // 0-1 red, 2-3 yellow, 4-5 green
function paint(el, v, ok){ el.classList.remove('sc-r', 'sc-y', 'sc-g', 'sc-x'); if(el.textContent.trim() === '') return; if(!ok) return el.classList.add('sc-x'); var b = band(v); if(b) el.classList.add('sc-' + b); }
function nice(m){ var steps = [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 180, 200, 240, 300, 360, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 3000, 5000, 10000]; for(var i = 0; i < steps.length; i++) if(m <= steps[i]) return steps[i]; return Math.ceil(m / 1000) * 1000; }
function svg(w, h, inner, cls){ return '<svg class="' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img" xmlns="' + SVGNS + '">' + inner + '</svg>'; }
function pdate(s){
  s = (s || '').trim(); if(!s) return null; var m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/);
  if(m){ var y = m[3] ? +m[3] : new Date().getFullYear(); if(y < 100) y += 2000; return new Date(y, +m[1] - 1, +m[2]); }
  m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if(m) return new Date(+m[1], +m[2] - 1, +m[3]);
  var d = Date.parse(s); return isNaN(d) ? null : new Date(d);
}
function calcAll(paper){ if(!paper) return; [].forEach.call(paper.querySelectorAll('[data-calc]'), function(w){ var f = CALC[w.getAttribute('data-calc')]; if(f) try { f(w); } catch(e){} }); }
function lineChart(el, opt){ // opt: {labels, series:[{vals, cls, dash}], max, min, band}
  var W = 760, H = 260, L = 40, R = 14, T = 14, B = 30, n = opt.labels.length, iw = W - L - R, ih = H - T - B;
  var x = function(i){ return L + (n > 1 ? i * iw / (n - 1) : iw / 2); }, y = function(v){ return T + ih - (v - opt.min) / (opt.max - opt.min) * ih; };
  var g = '';
  if(opt.band){ g += '<rect x="' + L + '" y="' + y(2) + '" width="' + iw + '" height="' + (y(0) - y(2)) + '" class="bd-r"/><rect x="' + L + '" y="' + y(4) + '" width="' + iw + '" height="' + (y(2) - y(4)) + '" class="bd-y"/><rect x="' + L + '" y="' + y(5) + '" width="' + iw + '" height="' + (y(4) - y(5)) + '" class="bd-g"/>'; }
  for(var v = opt.min; v <= opt.max; v += opt.step){ g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gl"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" class="ax" text-anchor="end">' + fmt(v, opt.step < 1 ? 1 : 0) + '</text>'; }
  opt.labels.forEach(function(l, i){ g += '<text x="' + x(i) + '" y="' + (H - 9) + '" class="ax" text-anchor="middle">' + l + '</text>'; });
  opt.series.forEach(function(s){
    var d = '', pts = '';
    s.vals.forEach(function(v, i){ if(!isFinite(v)) { d += ' '; return; } d += (d && !/ $/.test(d) ? ' L' : ' M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); pts += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + (s.dot || 4) + '" class="' + s.cls + (s.color ? ' sc-' + band(v) : '') + '"/>'; });
    g += '<path d="' + d.trim() + '" class="ln ' + s.cls + '"' + (s.dash ? ' stroke-dasharray="7 6"' : '') + '/>' + pts;
    if(s.label){ var li = -1; s.vals.forEach(function(v, i){ if(isFinite(v)) li = i; }); if(li >= 0){ var lx = x(li), ly = y(s.vals[li]) + (s.below ? 18 : -10); g += '<text x="' + Math.min(lx, W - R - 2) + '" y="' + ly + '" class="lgl ' + s.cls + '" text-anchor="' + (li > n - 3 ? 'end' : 'middle') + '">' + s.label + '</text>'; } }
  });
  el.innerHTML = svg(W, H, g, 'rs-svg');
}
function barChart(el, opt){ // opt: {labels, vals, max, line, lineLabel, cls(v)}
  var n = opt.vals.length, W = 760, H = 240, L = 44, R = 12, T = 16, B = 34, iw = W - L - R, ih = H - T - B;
  var bw = Math.min(64, iw / Math.max(n, 1) * .62), y = function(v){ return T + ih - v / opt.max * ih; }, g = '';
  var st = opt.max <= 5 ? 1 : opt.max / 4;
  for(var v = 0; v <= opt.max + 1e-9; v += st) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="gl"/><text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" class="ax" text-anchor="end">' + fmt(v, opt.max <= 5 ? 1 : 0) + '</text>';
  opt.vals.forEach(function(v, i){
    var cx = L + (i + .5) * iw / n;
    if(isFinite(v) && v > 0) g += '<rect x="' + (cx - bw / 2) + '" y="' + y(Math.min(v, opt.max)) + '" width="' + bw + '" height="' + (y(0) - y(Math.min(v, opt.max))) + '" rx="3" class="br ' + (opt.cls ? opt.cls(v) : '') + '"/><text x="' + cx + '" y="' + (y(Math.min(v, opt.max)) - 5) + '" class="vl" text-anchor="middle">' + fmt(v, opt.max <= 5 ? 1 : 0) + '</text>';
    g += '<text x="' + cx + '" y="' + (H - 12) + '" class="ax" text-anchor="middle">' + String(opt.labels[i]).slice(0, 14).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>';
  });
  if(isFinite(opt.line) && opt.line > 0) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(Math.min(opt.line, opt.max)) + '" y2="' + y(Math.min(opt.line, opt.max)) + '" class="tk"/><text x="' + (W - R) + '" y="' + (y(Math.min(opt.line, opt.max)) - 6) + '" class="tkl" text-anchor="end">' + opt.lineLabel + '</text>';
  el.innerHTML = svg(W, H, g, 'rs-svg');
}
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var CALC = {
  takt: function(w){
    var shift = z(num(k(w, 'sh_h'))) * 60 + z(num(k(w, 'sh_m')));
    var stops = z(num(k(w, 'lunch'))) + z(num(k(w, 'brk_n'))) * z(num(k(w, 'brk_m'))) + z(num(k(w, 'huddle'))) + z(num(k(w, 'maint'))) + z(num(k(w, 'clean'))) + z(num(k(w, 'other')));
    var shifts = num(k(w, 'shifts')); if(!isFinite(shifts)) shifts = 1;
    var avail = shift > 0 ? shift - stops : NaN, day = avail * shifts, dem = num(k(w, 'dem')), takt = day * 60 / dem;
    if(!(dem > 0) || !(day > 0)) takt = NaN;
    out(w, 'shift', fmt(shift || NaN)); out(w, 'stops', fmt(stops)); out(w, 'avail', fmt(avail), avail < 0 ? 'bad' : '');
    out(w, 'day', fmt(day)); out(w, 'day_s', fmt(day * 60)); out(w, 'takt', fmt(takt, 1));
    out(w, 'takt_m', isFinite(takt) ? Math.floor(takt / 60) + ' min ' + fmt(takt % 60, 0) + ' s' : '–');
    out(w, 'rate', fmt(3600 / takt, 1)); out(w, 'per_shift', fmt(dem / shifts, 0));
    var oee = num(k(w, 'oee')); out(w, 'pct', fmt(takt * oee / 100, 1));
    var work = num(k(w, 'work')); out(w, 'ops', isFinite(work / takt) ? fmt(work / takt, 2) + '  →  ' + Math.ceil(work / takt - 1e-9) + ' operators' : '–');
    var labels = [], vals = [];
    [].forEach.call(w.querySelectorAll('tr[data-r]'), function(r, i){
      var ct = num(k(r, 'r-ct')), d = ct - takt, name = (k(r, 'r-step').textContent || '').trim();
      out(r, 'r-tk', isFinite(ct) || name ? fmt(takt, 1) : '');
      out(r, 'r-diff', !isFinite(d) ? '' : d > 0 ? 'Over by ' + fmt(d, 1) + ' s' : 'Under by ' + fmt(-d, 1) + ' s', !isFinite(d) ? '' : d > 0 ? 'bad' : 'ok');
      if(isFinite(ct)){ labels.push(name || 'Step ' + (i + 1)); vals.push(ct); }
    });
    var ch = w.querySelector('[data-chart]');
    if(ch){ if(vals.length){ ch.hidden = false; barChart(ch, { labels: labels, vals: vals, max: nice(Math.max.apply(0, vals.concat([z(takt)])) * 1.1), line: takt, lineLabel: 'Takt ' + fmt(takt, 1) + ' s', cls: function(v){ return isFinite(takt) && v > takt ? 'over' : 'under'; } }); } else ch.hidden = true; }
  },
  '5s': function(w){
    var all = [], avgs = [], names = [];
    ['sort', 'set', 'shine', 'std', 'sus'].forEach(function(g){
      var sum = 0, cnt = 0;
      [].forEach.call(w.querySelectorAll('[data-g="' + g + '"]'), function(c){ var v = num(c), ok = isFinite(v) && v >= 0 && v <= 5; paint(c, v, ok); if(ok){ sum += v; cnt++; all.push(v); } });
      var a = cnt ? sum / cnt : NaN; avgs.push(a); names.push(w.querySelector('[data-name="' + g + '"]').textContent);
      out(w, g + '-sum', cnt ? fmt(sum) + ' / ' + cnt * 5 : '–'); out(w, g + '-avg', fmt(a, 1), band(a) ? 'sc-' + band(a) : '');
    });
    var tot = all.reduce(function(a, b){ return a + b; }, 0), av = all.length ? tot / all.length : NaN;
    out(w, 'tot-sum', all.length ? fmt(tot) + ' / ' + all.length * 5 : '–'); out(w, 'tot-avg', fmt(av, 2)); out(w, 'tot-n', all.length + ' of 25 items scored');
    [].forEach.call(w.querySelectorAll('[data-o="tot-avg"],[data-o$="-avg"]'), function(el){ el.classList.remove('sc-r', 'sc-y', 'sc-g'); var v = parseFloat(el.textContent); if(isFinite(v)) el.classList.add('sc-' + band(v)); });
    var lv = isFinite(av) ? (av < 2 ? 'Red: just getting started' : av < 4 ? 'Yellow: in progress' : 'Green: world class in sight') : 'Score the items to see where you stand';
    out(w, 'tot-lv', lv);
    var lo = -1; avgs.forEach(function(a, i){ if(isFinite(a) && (lo < 0 || a < avgs[lo])) lo = i; }); out(w, 'weak', lo < 0 ? '–' : names[lo] + ' (' + fmt(avgs[lo], 1) + ')');
    var prev = num(k(w, 'prev')); out(w, 'chg', isFinite(prev) && isFinite(av) ? (av - prev >= 0 ? '+' : '') + fmt(av - prev, 2) : '–', isFinite(prev) && isFinite(av) ? (av >= prev ? 'ok' : 'bad') : '');
    var ch = w.querySelector('[data-chart]'); if(ch) barChart(ch, { labels: names, vals: avgs, max: 5, line: num(k(w, 'target')), lineLabel: 'Target ' + fmt(num(k(w, 'target')), 1), cls: function(v){ return 'sc-' + band(v); } });
  },
  '5s-month': function(w){
    var a = num(k(w, 'g0')), b = num(k(w, 'g1')), goals = [], acts = [], on = 0, n = 0, last = NaN, sum = 0;
    [].forEach.call(w.querySelectorAll('tr[data-r]'), function(r, i){
      var gc = k(r, 'r-goal'), proj = isFinite(a) && isFinite(b) ? a + (b - a) * i / 11 : NaN;
      gc.setAttribute('data-ph', isFinite(proj) ? fmt(proj, 1) : '');
      var g = num(gc), ac = k(r, 'r-act'), v = num(ac), ok = isFinite(v) && v >= 0 && v <= 5;
      paint(ac, v, ok); goals.push(g); acts.push(ok ? v : NaN);
      if(ok){ n++; sum += v; last = v; if(!isFinite(g) || v >= g - 1e-9) on++; }
      var gap = ok && isFinite(g) ? v - g : NaN;
      out(r, 'r-gap', isFinite(gap) ? (gap >= 0 ? '+' : '') + fmt(gap, 1) : '', isFinite(gap) ? (gap >= 0 ? 'ok' : 'bad') : '');
      out(r, 'r-st', isFinite(gap) ? (gap >= 0 ? 'On track' : 'Below goal') : '', isFinite(gap) ? (gap >= 0 ? 'ok' : 'bad') : '');
    });
    out(w, 'ytd', fmt(n ? sum / n : NaN, 2)); out(w, 'last', fmt(last, 1)); out(w, 'on', n ? on + ' of ' + n : '–'); out(w, 'end', fmt(b, 1));
    var ch = w.querySelector('[data-chart]'); if(ch) { var la = -1; acts.forEach(function(v, i){ if(isFinite(v)) la = i; }); var low = la < 0 || !(acts[la] >= goals[la]); lineChart(ch, { labels: MONTHS, min: 0, max: 5, step: 1, series: [{ vals: goals, cls: 'goal', dash: true, dot: 3.5, label: 'Goal', below: !low }, { vals: acts, cls: 'act', dot: 5, label: 'Actual', below: low }] }); }
  },
  combo: function(w){
    var units = num(k(w, 'units')), avail = num(k(w, 'avail')), tk = k(w, 'takt');
    tk.setAttribute('data-ph', units > 0 && avail > 0 ? fmt(avail * 60 / units, 1) : '');
    var takt = num(tk), rows = [].slice.call(w.querySelectorAll('tr[data-r]')), t = 0, th = 0, ta = 0, tw = 0, segs = [], end = 0, first = '', lastEl = '';
    rows.forEach(function(r){
      var h = z(num(k(r, 'r-h'))), a = z(num(k(r, 'r-a'))), wk = z(num(k(r, 'r-w'))), el = (k(r, 'r-el').textContent || '').trim();
      if(el){ if(!first) first = el; lastEl = el; }
      segs.push({ s: t, h: h, a: a, w: wk, any: h || a || wk }); end = Math.max(end, t + h + a, t + h + wk);
      th += h; ta += a; tw += wk; t += h + wk;
    });
    var cycle = th + tw, S = nice(Math.max(z(takt), end, 30) * 1.04), wait = isFinite(takt) ? takt - cycle : NaN;
    out(w, 'th', fmt(th)); out(w, 'ta', fmt(ta)); out(w, 'tw', fmt(tw)); out(w, 'cyc', fmt(cycle, 1));
    out(w, 'wait', isFinite(wait) && wait > 0 ? fmt(wait, 1) : '0');
    out(w, 'vs', !isFinite(takt) || !cycle ? 'Enter the takt time and the step times' : cycle > takt ? 'Over takt by ' + fmt(cycle - takt, 1) + ' s: the operator cannot keep up' : 'Within takt: ' + fmt(takt - cycle, 1) + ' s of waiting each cycle', !isFinite(takt) || !cycle ? '' : cycle > takt ? 'bad' : 'ok');
    out(w, 'from', first || ''); out(w, 'to', lastEl || '');
    var X = function(v){ return v / S * 1000; }, grid = '', st = S / 20;
    for(var v = st; v < S; v += st) grid += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="0" y2="30" class="cg' + (Math.round(v / st) % 2 ? '' : ' cg2') + '"/>';
    var tl = isFinite(takt) && takt > 0 ? '<line x1="' + X(takt) + '" x2="' + X(takt) + '" y1="0" y2="30" class="ctk"/>' : '';
    var head = w.querySelector('[data-o="scale"]');
    if(head){ var hs = ''; for(var v2 = 0; v2 <= S + 1e-9; v2 += st * 2) hs += '<span style="left:' + (v2 / S * 100) + '%">' + fmt(v2) + '</span>'; if(tl) hs += '<b style="left:' + (takt / S * 100) + '%">Takt ' + fmt(takt, 1) + ' s</b>'; head.innerHTML = hs; }
    // a walk starts where the hand work of its row ends and finishes at the start of the next row's hand work,
    // so it is drawn as a zigzag that crosses into the row below (half in each row)
    var cw = (rows[0] && rows[0].querySelector('.cc') ? rows[0].querySelector('.cc').clientWidth : 0) || 450, sx = cw / 1000;
    function zig(xa, ya, xb, yb, rh){
      var sy = rh / 30, ax = xa * sx, ay = ya * sy, bx = xb * sx, by = yb * sy, L = Math.hypot(bx - ax, by - ay);
      if(L < 1) return '';
      var n = Math.max(2, Math.round(L / 7)), ux = (bx - ax) / L, uy = (by - ay) / L, px = -uy * 3.2, py = ux * 3.2, p = 'M' + xa.toFixed(1) + ' ' + ya.toFixed(1);
      for(var j = 1; j <= n; j++){ var f = j / n, side = j === n ? 0 : (j % 2 ? 1 : -1); p += ' L' + ((ax + (bx - ax) * f + px * side) / sx).toFixed(1) + ' ' + ((ay + (by - ay) * f + py * side) / sy).toFixed(1); }
      return '<path d="' + p + '" class="c-w"/>';
    }
    rows.forEach(function(r, i){
      var c = r.querySelector('.cc'), g = segs[i], d = grid, rh = c.clientHeight || 30, prev = segs[i - 1], next = segs[i + 1];
      if(g.any){
        var x0 = X(g.s), x1 = X(g.s + g.h);
        if(g.h) d += '<line x1="' + x0 + '" x2="' + x1 + '" y1="15" y2="15" class="c-h"/>';
        if(g.a) d += '<line x1="' + x1 + '" x2="' + X(g.s + g.h + g.a) + '" y1="21" y2="21" class="c-a"/>';
        if(g.w) d += zig(x1, 15, X(g.s + g.h + g.w / 2), 30, rh); // first half of the walk, down to the next row
        else if(next && next.any) d += '<line x1="' + x1 + '" x2="' + x1 + '" y1="15" y2="30" class="c-v"/>';
      }
      if(prev && prev.any){
        if(prev.w) d += zig(X(prev.s + prev.h + prev.w / 2), 0, X(prev.s + prev.h + prev.w), 15, rh); // second half, ending where this row starts
        else if(g.any) d += '<line x1="' + X(g.s) + '" x2="' + X(g.s) + '" y1="0" y2="15" class="c-v"/>';
      }
      d += tl;
      c.innerHTML = '<svg viewBox="0 0 1000 30" preserveAspectRatio="none" xmlns="' + SVGNS + '">' + d + '</svg>';
    });
  },
  vsm: function(w){
    var dem = num(k(w, 'dem')), hrs = num(k(w, 'hrs')), pt = 0, lt = 0, any = false;
    [].forEach.call(w.querySelectorAll('tr[data-r]'), function(r){
      var ct = num(k(r, 'r-ct')), inv = num(k(r, 'r-inv')), days = inv / dem;
      out(r, 'r-days', isFinite(days) ? fmt(days, 1) : '');
      if(isFinite(ct)){ pt += ct; any = true; } if(isFinite(days)){ lt += days; any = true; }
    });
    out(w, 'pt', any ? fmt(pt, 0) + ' s' : '–'); out(w, 'lt', any ? fmt(lt, 1) + ' days' : '–');
    var va = pt / (lt * z(hrs) * 3600) * 100; out(w, 'va', isFinite(va) && lt > 0 ? fmt(va, va < 1 ? 3 : 1) + ' %' : '–');
  },
  a3: function(w){
    var today = new Date(); today.setHours(0, 0, 0, 0);
    [].forEach.call(w.querySelectorAll('tr[data-r]'), function(r){
      var task = (k(r, 'r-task').textContent || '').trim(), due = pdate(k(r, 'r-due').textContent), done = pdate(k(r, 'r-done').textContent);
      var st = !task && !due ? '' : done ? 'g' : due && due < today ? 'r' : 'y';
      r.classList.remove('st-r', 'st-y', 'st-g'); if(st) r.classList.add('st-' + st);
      out(r, 'r-st', { r: 'Overdue', y: 'Current', g: 'Done', '': '' }[st]);
    });
  }
};

/* ---------- entry points ---------- */
function boot(){
  fab = document.createElement('button'); fab.type = 'button'; fab.className = 'rs-fab'; fab.setAttribute('data-resources', '');
  fab.innerHTML = ICON.lib + '<span>Resources</span>'; fab.setAttribute('aria-label', 'Open the resource library for team leads');
  document.body.appendChild(fab);
  document.addEventListener('click', function(e){ var b = e.target.closest('[data-resources]'); if(b){ e.preventDefault(); open(); } });
  // the sign-in link brings people back here: finish signing in, then show the library
  var h = location.hash;
  if(/access_token=|error_code=/.test(h)){ loadDeps().then(function(){ open(); }); }
  else if(/^#resources(\/[a-z0-9-]+)?$/.test(h)) open(h.split('/')[1]);
  addEventListener('hashchange', function(){ var m = location.hash.match(/^#resources(?:\/([a-z0-9-]+))?$/); if(m) open(m[1]); });
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
