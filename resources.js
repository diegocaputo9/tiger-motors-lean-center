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
  if(!dlg.open){ dlg.classList.remove('closing'); dlg.showModal(); if(fab) fab.classList.add('hide'); }
  stack = []; if(slug) stack.push(slug);
  render();
  ready().then(function(){ render(); }, function(){ body.innerHTML = '<p class="rs-msg">The library could not load. Check your connection and try again.</p>'; });
}
function close(){
  if(!dlg || !dlg.open) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){ dlg.close(); return done(); }
  dlg.classList.add('closing');
  setTimeout(function(){ dlg.close(); dlg.classList.remove('closing'); done(); }, 260);
  function done(){ if(fab) fab.classList.remove('hide'); if(/^#resources/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
}
function render(){
  var slug = stack[stack.length - 1];
  backBtn.hidden = !slug; wideBtn.hidden = !slug;
  if(!slug){ dlg.classList.remove('wide'); titleEl.textContent = 'Resource library'; }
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
    body.scrollTop = 0; body.focus({ preventScroll: true });
  }).catch(function(){ body.innerHTML = '<p class="rs-msg">This document could not load. Please try again.</p>'; });
}
/* repeat blank rows, make the boxes typeable, bring back what was typed before */
function prepare(paper, slug){
  [].forEach.call(paper.querySelectorAll('table.rs-form[data-rows]'), function(t){
    var tb = t.tBodies[0], row = tb && tb.rows[tb.rows.length - 1], n = +t.getAttribute('data-rows');
    for(var i = 2; i <= n && row; i++){ var c = row.cloneNode(true); var num = c.querySelector('td.n'); if(num) num.textContent = i; tb.appendChild(c); }
  });
  [].forEach.call(paper.querySelectorAll('table'), function(t){ if(t.parentNode.classList.contains('tw')) return; var w = document.createElement('div'); w.className = 'tw'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
  var saved = {}; try { saved = JSON.parse(localStorage.getItem('rs-fill:' + slug) || '{}'); } catch(e){}
  [].forEach.call(paper.querySelectorAll('.f'), function(el, i){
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
    var out = {}; [].forEach.call(dlg.querySelectorAll('.rs-paper .f'), function(f){ if(f.textContent.trim()) out[f.dataset.i] = f.innerText.replace(/\n$/, ''); });
    try { if(Object.keys(out).length) localStorage.setItem('rs-fill:' + slug, JSON.stringify(out)); else localStorage.removeItem('rs-fill:' + slug); } catch(err){}
  }, 300);
}
function printDoc(){
  var paper = $('.rs-paper', body); if(!paper) return;
  var old = document.getElementById('rsPrint'); if(old) old.remove();
  var wrap = document.createElement('div'); wrap.id = 'rsPrint'; wrap.appendChild(paper.cloneNode(true)); document.body.appendChild(wrap);
  var t = document.title; document.title = titleEl.textContent + ' · Tiger Motors Lean Education Center';
  document.documentElement.classList.add('rs-printing');
  function after(){ document.documentElement.classList.remove('rs-printing'); document.title = t; wrap.remove(); removeEventListener('afterprint', after); }
  addEventListener('afterprint', after);
  window.print();
  setTimeout(function(){ if(document.getElementById('rsPrint')) after(); }, 1500);
}
function onClick(e){
  var t = e.target.closest('[data-rs],[data-rs-open],[data-rs-filter],a[data-res]'); if(!t) return;
  if(t.hasAttribute('data-rs-open')){ stack.push(t.getAttribute('data-rs-open')); return render(); }
  if(t.hasAttribute('data-res')){ e.preventDefault(); stack.push(t.getAttribute('data-res')); return render(); }
  if(t.hasAttribute('data-rs-filter')){ filter = t.getAttribute('data-rs-filter'); return libraryView(); }
  var a = t.getAttribute('data-rs');
  if(a === 'close') close();
  else if(a === 'back'){ stack.pop(); render(); }
  else if(a === 'wide'){ var w = dlg.classList.toggle('wide'); wideBtn.setAttribute('aria-label', w ? 'Narrower panel' : 'Wider panel'); wideBtn.title = wideBtn.getAttribute('aria-label'); }
  else if(a === 'print') printDoc();
  else if(a === 'clear'){ var s = stack[stack.length - 1]; try { localStorage.removeItem('rs-fill:' + s); } catch(err){} render(); }
}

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
