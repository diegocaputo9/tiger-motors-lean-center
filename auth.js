/* Tiger Motors Lean: free learner accounts (Supabase magic link), progress tracking, certificate of completion.
   Shared by index.html, modules.html, certificate.html and admin.html.
   Needs: supabase-js (CDN) and, for progress, modules-data.js (window.TM). */
(function(){
'use strict';

var CFG = {
  url: 'https://txmcwrwxqbribdhyprqu.supabase.co',
  key: 'sb_publishable_rv7klDuiZhvrve5O8wsqmg_1rctcFoo',   // public key: safe to ship in the page
  certificates: true,                                     // false hides the free certificate of completion everywhere
  enabled: true                                           // true: accounts are live for everyone (false hides them; ?preview=accounts still shows them)
};
var PREVIEW = false;
try {
  if(/[?&]preview=accounts\b/.test(location.search)) localStorage.setItem('tm-acct-preview', '1');
  if(/[?&]preview=off\b/.test(location.search)) localStorage.removeItem('tm-acct-preview');
  PREVIEW = localStorage.getItem('tm-acct-preview') === '1';
} catch(e){}
var ON = CFG.enabled || PREVIEW || window.TM_ACCOUNTS_FORCE === true;

var TM = window.TM || {};
var REQUIRED = TM.REQUIRED || [];
var LOCAL_KEY = 'tm-progress-local';
var sb = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(CFG.url, CFG.key, { auth: { flowType: 'implicit', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

var state = { ready: false, user: null, profile: null, done: {}, cert: null, watch: {} };
var listeners = [];
var lastUid = undefined;

/* ---------- what the magic link brought back in the URL ---------- */
var hash = location.hash || '';
var cameFromLink = /access_token=/.test(hash);
var linkError = /error_code=|error=access_denied/.test(hash) ? decodeURIComponent((hash.match(/error_description=([^&]+)/) || [,''])[1]).replace(/\+/g, ' ') : '';
/* Emails link straight to tigermotorslean.com with a one-time token after the #, and the site finishes the sign-in here.
   Keeping the link on our own domain helps the email stay out of spam, and link scanners that open the URL cannot use up the token. */
var tokenHash = (hash.match(/[#&]token_hash=([^&]+)/) || [])[1];
if(tokenHash){
  cameFromLink = true;
  var otpType = (hash.match(/[#&]type=([a-z_]+)/) || [, 'email'])[1];
  try { history.replaceState(null, '', location.pathname + location.search); } catch(e){}
  if(sb) sb.auth.verifyOtp({ token_hash: decodeURIComponent(tokenHash), type: otpType }).then(function(r){
    if(!r.error) return;
    cameFromLink = false;
    var msg = r.error.message || 'This sign-in link is no longer valid.';
    if(document.readyState === 'loading') linkError = msg; else if(ON) openDialog('expired', { detail: msg });
  });
}

/* ---------- helpers ---------- */
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function loadLocal(){ try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}; } catch(e){ return {}; } }
function saveLocal(o){ try { localStorage.setItem(LOCAL_KEY, JSON.stringify(o)); } catch(e){} }
function firstName(){ return (state.profile && state.profile.first_name) || ''; }
function redirectUrl(){ return location.origin + location.pathname; }

function stats(){
  var done = REQUIRED.filter(function(id){ return state.done[id]; }).length, total = REQUIRED.length;
  return { done: done, total: total, pct: total ? Math.round(done * 100 / total) : 0 };
}
function moduleStats(k){
  var m = TM.BYK && TM.BYK[k]; if(!m) return { done: 0, total: 0, pct: 0 };
  var ids = (m.items || []).filter(function(it){ return it.url && it.id && !it.optional; }).map(function(it){ return it.id; });
  if(m.quiz) ids.push(m.quiz.id);   // the module quiz counts once it is passed
  var done = ids.filter(function(id){ return state.done[id]; }).length;
  return { done: done, total: ids.length, pct: ids.length ? Math.round(done * 100 / ids.length) : 0 };
}


/* ---------- catching up, and NEW material ---------- */
// The day this learner started: account creation when signed in, otherwise the first visit on this device.
function since(){
  if(state.user && state.user.created_at) return String(state.user.created_at).slice(0, 10);
  try { var f = localStorage.getItem('tm-first-seen'); if(!f){ f = new Date().toISOString().slice(0, 10); localStorage.setItem('tm-first-seen', f); } return f; } catch(e){ return '9999'; }
}
// every required id with its module, title and the date it was added (modules-data.js: added:'YYYY-MM-DD')
function catalog(){
  var out = [];
  (TM.SEQ || []).forEach(function(k){ var m = TM.BYK[k];
    (m.items || []).forEach(function(it){ if(it.url && it.id && !it.optional) out.push({ k: k, id: it.id, t: it.short || it.title, added: it.added || '' }); });
    if(m.quiz) out.push({ k: k, id: m.quiz.id, t: 'Quiz', quiz: true, added: m.quiz.added || '' });
  });
  return out;
}
// NEW: added after this learner started, and not done yet
// once a learner opens a NEW item (starts a quiz, launches a resource) the tag goes away; the item itself stays
// unfinished in the panel and the house until it is completed
function seenNew(){ try { return JSON.parse(localStorage.getItem('tm-new-seen') || '{}') || {}; } catch(e){ return {}; } }
function markSeen(id){ var s = seenNew(); if(s[id]) return; s[id] = 1; try { localStorage.setItem('tm-new-seen', JSON.stringify(s)); } catch(e){} setTimeout(paint, 0); }
function isNew(id){ var c = catalog().filter(function(x){ return x.id === id; })[0]; return !!(c && c.added && !state.done[id] && !seenNew()[id] && c.added > since()); }
document.addEventListener('click', function(e){
  var q = e.target.closest && e.target.closest('[data-quiz-open]'), it = e.target.closest && e.target.closest('[data-item]');
  if(q){ var k = q.getAttribute('data-quiz-open'); if(TM.BYK[k] && TM.BYK[k].quiz) markSeen(TM.BYK[k].quiz.id); }
  if(it) markSeen(it.getAttribute('data-item'));
}, true);
function moduleNew(k){ return catalog().some(function(x){ return x.k === k && isNew(x.id); }); }
// what is still open behind the learner: anything in modules before the furthest one they have started (skipped items,
// quizzes, new material), plus any quiz whose resources are all done but which has not been passed yet
function behind(){
  var seq = TM.SEQ || [], far = -1;
  seq.forEach(function(k, i){ if(moduleStats(k).done > 0) far = i; });
  var cat = catalog();
  // a module whose resources are all done but whose quiz is not passed also counts, even when it is the last one
  function ready(k){ return cat.every(function(x){ return x.k !== k || x.quiz || state.done[x.id]; }); }
  return cat.filter(function(x){ return !state.done[x.id] && (seq.indexOf(x.k) < far || (x.quiz && ready(x.k) && seq.indexOf(x.k) <= far)); });
}
var NEWTAG = '<span class="new-tag">New</span>';
function catchupHTML(){
  var b = behind(); if(!b.length) return '';
  var rows = b.map(function(x){ var m = TM.BYK[x.k];
    return '<li><a href="modules#mod-' + x.k + '"><span class="cu-mod">Module ' + (+m.n) + ' · ' + esc(m.name) + '</span><b>' + esc(x.quiz ? 'Module ' + (+m.n) + ' quiz' : x.t) + '</b>' + (isNew(x.id) ? NEWTAG : '') + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></li>';
  }).join('');
  return '<div class="ab-catch"><p class="cu-h"><b>Still to do from earlier modules</b><span>' + b.length + (b.length === 1 ? ' item' : ' items') + ' needed for the certificate</span></p><ul>' + rows + '</ul></div>';
}

/* ---------- progress ---------- */
async function loadRemote(){
  var r = await sb.from('progress').select('item_id,done_at');
  if(r.error) throw r.error;
  var d = {}; r.data.forEach(function(x){ d[x.item_id] = x.done_at; }); return d;
}
async function mergeLocal(){
  var loc = loadLocal(), ids = Object.keys(loc).filter(function(k){ return !state.done[k]; });
  if(!ids.length){ saveLocal({}); return; }
  var r = await sb.from('progress').upsert(ids.map(function(id){ return { item_id: id, done_at: loc[id] }; }), { onConflict: 'user_id,item_id', ignoreDuplicates: true });
  if(!r.error){ ids.forEach(function(id){ state.done[id] = loc[id]; }); saveLocal({}); }
}
function markDone(id){
  if(!id || state.done[id]) return;
  var t = new Date().toISOString(); state.done[id] = t;
  if(state.user && sb){ sb.from('progress').insert({ item_id: id }).then(function(r){ if(r.error && r.error.code !== '23505') console.warn('progress', r.error.message); }); }
  else { var l = loadLocal(); l[id] = t; saveLocal(l); }
  emit();
}
function unmark(id){
  if(!id || !state.done[id]) return;
  delete state.done[id];
  if(state.user && sb){ sb.from('progress').delete().eq('item_id', id).then(function(){}); }
  else { var l = loadLocal(); delete l[id]; saveLocal(l); }
  emit();
}

/* ---------- how far lectures and podcasts were played (viewer.js) ---------- */
// signed in: the watch_progress table, so it follows the learner to any device; signed out: this browser (tm-watch)
var WATCH_KEY = 'tm-watch';
function loadWatchLocal(){ try { return JSON.parse(localStorage.getItem(WATCH_KEY) || '{}') || {}; } catch(e){ return {}; } }
function saveWatchLocal(o){ try { localStorage.setItem(WATCH_KEY, JSON.stringify(o)); } catch(e){} }
async function loadWatchRemote(){
  var r = await sb.from('watch_progress').select('item_id,pos,dur');
  if(r.error) throw r.error;
  var w = {}; r.data.forEach(function(x){ w[x.item_id] = { m: x.pos, d: x.dur }; }); return w;
}
// what was played before signing in is kept when it is further along than what the account has
async function mergeWatch(){
  var loc = loadWatchLocal(), rows = Object.keys(loc).filter(function(id){ return !state.done[id] && loc[id].m > ((state.watch[id] || {}).m || 0); })
    .map(function(id){ return { item_id: id, pos: clampW(loc[id].m), dur: clampW(loc[id].d), updated_at: new Date().toISOString() }; });
  if(rows.length){ var r = await sb.from('watch_progress').upsert(rows, { onConflict: 'user_id,item_id' }); if(r.error) return; rows.forEach(function(x){ state.watch[x.item_id] = { m: x.pos, d: x.dur }; }); }
  saveWatchLocal({});
}
function clampW(n){ return Math.max(0, Math.min(36000, Math.round(n || 0))); }
function watchGet(id){ return state.watch[id] || null; }
function watchSet(id, m, d){
  m = clampW(m); d = clampW(d); if(!id || !m || state.done[id]) return;
  state.watch[id] = { m: m, d: d };
  if(state.user && sb) sb.from('watch_progress').upsert({ item_id: id, pos: m, dur: d, updated_at: new Date().toISOString() }, { onConflict: 'user_id,item_id' }).then(function(r){ if(r.error) console.warn('watch', r.error.message); });
  else saveWatchLocal(state.watch);
}
function watchClear(id){
  if(!state.watch[id]) return;
  delete state.watch[id];
  if(state.user && sb) sb.from('watch_progress').delete().eq('item_id', id).then(function(){});
  else saveWatchLocal(state.watch);
}
function watchedPct(id){ var w = state.watch[id]; return w && w.d && w.m > 0 && !state.done[id] ? Math.max(1, Math.min(99, Math.floor(w.m * 100 / w.d))) : 0; }

/* ---------- session ---------- */
async function onSession(session){
  var uid = session && session.user ? session.user.id : null;
  if(uid === lastUid && state.ready) return;
  lastUid = uid;
  state.user = session ? session.user : null;
  if(state.user){
    try {
      var p = await sb.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
      state.profile = p.data || null;
      state.done = await loadRemote();
      await mergeLocal();
      state.watch = await loadWatchRemote();
      await mergeWatch();
      if(CFG.certificates){ var c = await sb.from('certificates').select('*').eq('kind', 'lean-house').maybeSingle(); state.cert = c.data || null; }
    } catch(e){ console.warn('account load', e); }
    if(cameFromLink){ cameFromLink = false; toast('Welcome' + (firstName() ? ', ' + firstName() : '') + '! You are signed in, and your progress is saved to your account.'); }
  } else {
    state.profile = null; state.cert = null; state.done = loadLocal(); state.watch = loadWatchLocal();
  }
  state.ready = true;
  emit();
}
if(sb){
  sb.auth.onAuthStateChange(function(ev, session){ setTimeout(function(){ onSession(session); }, 0); });
} else {
  state.done = loadLocal(); state.watch = loadWatchLocal(); state.ready = true;
}
if(/access_token=|error_code=|error=access_denied/.test(hash)){
  setTimeout(function(){ try { history.replaceState(null, '', location.pathname + location.search); } catch(e){} }, 1500);
}

async function signOut(){ if(sb) await sb.auth.signOut(); toast('You are signed out. Sign in again any time with your email.'); }

/* ---------- certificate ---------- */
async function getCertificate(){
  if(!CFG.certificates || !state.user) return;
  if(!state.cert){
    var r = await sb.rpc('issue_certificate', { p_required: REQUIRED });
    if(r.error){ toast('We could not issue the certificate yet: ' + r.error.message); return; }
    state.cert = r.data;
  }
  location.href = 'certificate?id=' + encodeURIComponent(state.cert.id);
}

/* ---------- painting the page ---------- */
function emit(){ paint(); listeners.forEach(function(fn){ try { fn(state); } catch(e){} }); }

function paint(){
  if(!ON) return;
  document.documentElement.classList.toggle('acct-loading', !state.ready);
  paintNav(); paintBanners(); paintChecks(); paintChips();
  $$('[data-reset-progress]').forEach(function(b){ b.hidden = !state.ready || !!state.user; });
}
// temporary reset for visitors who are not signed in: clears what this browser saved (checkmarks, lecture watch time, quiz scores)
function resetLocal(){
  if(state.user) return;
  var q = 'Reset your progress on this device? Your checkmarks, lecture watch progress and quiz scores will be cleared.';
  if(!confirm(window.TMI18n ? TMI18n.t(q) : q)) return;
  ['tm-progress-local', 'tm-watch', 'tm-quiz-best', 'tm-house-toured'].forEach(function(k){ try { localStorage.removeItem(k); } catch(e){} });
  state.done = {}; state.watch = {}; emit();
  document.dispatchEvent(new Event('tm-progress-reset'));   // the home page brings the Lean House tour prompt back, as on a first visit
  toast('Your progress was reset.');
}

function ring(pct, size){
  var r = 15, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return '<svg class="acct-ring" viewBox="0 0 36 36" width="' + size + '" height="' + size + '" aria-hidden="true"><circle cx="18" cy="18" r="' + r + '" class="rt"/><circle cx="18" cy="18" r="' + r + '" class="rv" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"/></svg>';
}

function paintNav(){
  var host = $('.nav-in'); if(!host) return;
  var box = $('#acctNav');
  if(!box){
    box = document.createElement('div'); box.id = 'acctNav'; box.className = 'acct-nav';
    var anchor = $('.lang-sw', host) || $('.mode-btn', host); host.insertBefore(box, anchor || null);
  }
  if(!state.ready){ box.innerHTML = '<span class="acct-skel" aria-hidden="true"></span>'; return; }
  if(!state.user){
    box.innerHTML = '<button type="button" class="acct-btn" data-acct="signin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span>Sign in</span></button>';
    return;
  }
  var s = stats();
  var fn = (state.profile && state.profile.first_name) || state.user.email || '?', ln = (state.profile && state.profile.last_name) || '';
  var ini = (fn.charAt(0) + ln.charAt(0)).toUpperCase();
  box.innerHTML = '<button type="button" class="acct-btn signed" aria-haspopup="true" aria-expanded="false" data-acct="menu">' + ring(s.pct, 30) + '<b class="acct-ini">' + esc(ini) + '</b><span class="acct-pct">' + s.pct + '%</span></button>' +
    '<div class="acct-menu" role="menu"><div class="am-head"><b>' + esc(((state.profile && (state.profile.first_name + ' ' + state.profile.last_name)) || '').trim() || state.user.email) + '</b><small>' + esc(state.user.email) + '</small></div>' +
    '<a role="menuitem" class="am-prog" href="/#lean-house" data-tip="Continue the Lean House" aria-label="Lean House progress: continue the Lean House"><span>Lean House progress</span><b>' + s.done + ' / ' + s.total + ' · ' + s.pct + '%</b><i><em style="width:' + s.pct + '%"></em></i></a>' +
    (CFG.certificates ? (state.cert ? '<a role="menuitem" href="certificate?id=' + encodeURIComponent(state.cert.id) + '">View my certificate</a>' : (s.pct === 100 ? '<button type="button" role="menuitem" data-acct="cert">Get my certificate</button>' : '<span class="am-lock">Certificate unlocks at 100%</span>')) : '') +
    '<button type="button" role="menuitem" data-acct="signout">Sign out</button></div>';
}

// how much material the course holds, from average lengths: lecture 35 min, 3DVista lab activity 30, podcast 60, reading 15, 360° video 5.
// Hidden for now at the owner's request: set SHOW_SIZE to true to show it in the free-account banner again.
var SHOW_SIZE = false;
var MINUTES = { lecture: 35, lab: 30, podcast: 60, reading: 15, video360: 5 };
function contentHTML(){
  if(!SHOW_SIZE) return '';
  var c = {}, min = 0;
  Object.keys(TM.BYK || {}).forEach(function(k){ (TM.BYK[k].items || []).forEach(function(it){ if(!it.url) return; c[it.type] = (c[it.type] || 0) + 1; min += MINUTES[it.type] || 0; }); });
  var n = function(v, one, many){ return v ? v + ' ' + (v === 1 ? one : many) : ''; };
  var parts = [n(c.lecture, 'lecture', 'lectures'), n(c.lab, 'lab activity', 'lab activities'), n(c.reading, 'reading', 'readings'), n(c.podcast, 'podcast', 'podcasts'), n(c.video360, '360° video', '360° videos')].filter(Boolean);
  return '<p class="ab-stats"><b>About ' + Math.round(min / 60) + ' hours of learning material</b><span>' + parts.map(function(t){ return '<i>' + t + '</i>'; }).join('') + '</span></p>';
}
var FEEDBACK = '<button type="button" class="ab-link" data-feedback="course">Share feedback on the course</button>';
function bannerHTML(){
  var s = stats();
  if(!state.user){
    var local = Object.keys(state.done).filter(function(k){ return REQUIRED.indexOf(k) > -1; }).length;
    return '<div class="ab-ico" aria-hidden="true">' + ring(s.pct, 54) + '<b>' + s.pct + '%</b></div>' +
      '<div class="ab-txt"><p class="ab-k">Free account</p><h3>Create a free account to track your progress' + (CFG.certificates ? ' and earn a certificate of completion' : '') + '</h3>' +
      '<p>Every lecture, reading and lab you open is checked off automatically' + (CFG.certificates ? ', and when you complete all the Lean House modules you get a certificate of completion' : '') + '. Your progress is saved to your account, so you can pick up on any device.' +
      (local ? ' <b>You have already opened ' + local + ' resource' + (local > 1 ? 's' : '') + ' on this device. Create an account to keep ' + (local > 1 ? 'them' : 'it') + '.</b>' : '') + '</p>' + catchupHTML() + contentHTML() + '</div>' +
      '<div class="ab-act"><button type="button" class="btn btn-primary" data-acct="signup">Create free account</button><button type="button" class="ab-link" data-acct="signin">I already have an account</button>' + (s.pct === 100 ? FEEDBACK : '') + '</div>';
  }
  var name = firstName();
  var mods = (TM.SEQ || []).map(function(k){
    var m = TM.BYK[k], ms = moduleStats(k);
    return '<li class="' + (ms.pct === 100 ? 'ok' : '') + '"><span>' + esc(m.name) + '</span><i><em style="width:' + ms.pct + '%"></em></i><b>' + ms.done + '/' + ms.total + '</b></li>';
  }).join('');
  var cert = '';
  if(CFG.certificates){
    cert = state.cert ? '<a class="btn btn-primary" href="certificate?id=' + encodeURIComponent(state.cert.id) + '">View my certificate</a>'
      : (s.pct === 100 ? '<button type="button" class="btn btn-primary" data-acct="cert">Get my certificate</button>' : '<p class="ab-lock">Your certificate unlocks when you complete all ' + s.total + ' resources.</p>');
  }
  return '<div class="ab-ico" aria-hidden="true">' + ring(s.pct, 54) + '<b>' + s.pct + '%</b></div>' +
    '<div class="ab-txt"><p class="ab-k">Your progress</p><h3>' + (name ? 'Hi ' + esc(name) + ', ' : '') + 'you have completed ' + s.done + ' of ' + s.total + ' resources</h3><ul class="ab-mods">' + mods + '</ul>' + catchupHTML() + contentHTML() + '</div>' +
    '<div class="ab-act">' + cert + (s.pct === 100 ? FEEDBACK : '') + '</div>';
}
// the box above the Lean House folds into a slim bar and opens again; it starts open, and folding is
// remembered on this device (separately for the signed-in progress box and the signed-out invite)
function minKey(){ return state.user ? 'tm-progress-min' : 'tm-promo-min'; }
function progressMin(){ try { return localStorage.getItem(minKey()) === '1'; } catch(e){ return false; } }
function setProgressMin(v){ try { localStorage.setItem(minKey(), v ? '1' : '0'); } catch(e){} }
function miniHTML(){
  var s = stats();
  return '<div class="ab-ico ab-ico-sm" aria-hidden="true">' + ring(s.pct, 34) + '</div>' +
    (state.user
      ? '<p class="ab-sum"><b>Your progress</b><span>' + s.done + ' of ' + s.total + ' resources · ' + s.pct + '%</span></p>'
      : '<p class="ab-sum"><b>Free account</b><span>Track your progress' + (CFG.certificates ? ' and earn a certificate' : '') + '</span></p>') +
    '<button type="button" class="ab-show" data-acct="show-progress" aria-expanded="false">Show <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
}
// smooth fold / unfold: the box eases between its two sizes, then its contents slide in from the left one by one
function toggleProgress(min){
  var els = $$('[data-acct-banner]').filter(function(el){ return !el.hidden; });
  // corner radius in px, capped at half the height so a pill does not balloon while it grows
  function rad(el, h){ return Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2); }
  // on big monitors the page is zoomed (styles.css, fit-wide): measured sizes are divided back to the box's own px
  function zf(el, r){ return (el.offsetWidth && r.width / el.offsetWidth) || 1; }
  var before = els.map(function(el){ var r = el.getBoundingClientRect(), z = zf(el, r); return { w: r.width / z, h: r.height / z, rad: rad(el, r.height / z) }; });
  setProgressMin(min); paintBanners();
  var f = $('[data-acct-banner] [data-acct="' + (min ? 'show' : 'min') + '-progress"]'); if(f) f.focus({ preventScroll: true });
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(still || !Element.prototype.animate) return;
  var ease = 'cubic-bezier(.65,0,.35,1)', soft = 'cubic-bezier(.22,1,.36,1)';
  els.forEach(function(el, i){
    var r0 = el.getBoundingClientRect(), z = zf(el, r0), r = { width: r0.width / z, height: r0.height / z }, b = before[i], to = rad(el, r.height);
    el.style.overflow = 'hidden';
    var box = el.animate([{ width: b.w + 'px', height: b.h + 'px', borderRadius: b.rad + 'px' }, { width: r.width + 'px', height: r.height + 'px', borderRadius: to + 'px' }], { duration: 820, easing: ease });
    box.onfinish = box.oncancel = function(){ el.style.overflow = ''; };
    $$('.ab-ico,.ab-k,h3,.ab-txt>p:not(.ab-k),.ab-mods li,.ab-act>*,.ab-sum,.ab-show,.ab-min', el).forEach(function(n, k){
      n.animate([{ opacity: 0, transform: 'translateX(-16px)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 320 + k * 80, easing: soft, fill: 'backwards' });
    });
  });
}
function paintBanners(){
  $$('[data-acct-banner]').forEach(function(el){
    if(!state.ready){ el.hidden = true; return; }
    var mini = progressMin();
    el.hidden = false; el.classList.toggle('in', !!state.user); el.classList.toggle('mini', mini);
    if(mini){ el.innerHTML = miniHTML(); return; }
    el.innerHTML = '<button type="button" class="ab-x ab-min" data-acct="min-progress" aria-expanded="true" aria-label="' + (state.user ? 'Minimize your progress' : 'Minimize') + '" title="Minimize"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button>' + bannerHTML();
  });
}

// lectures and podcasts played in the viewer (viewer.js) count only when played to the end, not on the click
function isLecture(id){ return !!(window.TMViewer && TMViewer.tracked && TMViewer.tracked(id)); }
function paintChecks(){
  $$('[data-item]').forEach(function(el){
    var id = el.getAttribute('data-item'), on = !!state.done[id];
    el.classList.toggle('is-done', on);
    var w = isLecture(id) && !on ? TMViewer.watched(id) : 0;
    var heard = (el.getAttribute('data-type') || (itemType(id))) === 'podcast';
    if(el.matches('a.mini')){
      var mr = $('.wring', el);
      if(w && !mr){ mr = document.createElement('span'); mr.className = 'wring'; el.insertBefore(mr, $('.go', el)); }
      if(mr) paintRing(mr, w, heard);
      el.classList.toggle('has-ring', !!w);
    }
    if(el.matches('article.rc')){
      var tg = $('.tm-tg', el);
      if(!tg){ tg = document.createElement('button'); tg.type = 'button'; tg.className = 'tm-tg'; tg.setAttribute('data-tg', id); var top = $('.rc-top', el); if(top) top.appendChild(tg); }
      var title = on ? 'Done. Click to mark as not done' : isLecture(id) ? (el.getAttribute('data-type') === 'podcast' ? 'Listen to the end to complete' : 'Watch to the end to complete') : 'Mark as done';
      if(w) title = w + (heard ? '% listened' : '% watched');
      if(tg.__en !== title){ tg.__en = title; tg.title = title; tg.setAttribute('aria-label', title); }
      // a lecture or podcast part way through: the button becomes a ring that fills up, with the percentage inside
      if(w){ if(!tg.classList.contains('has-ring')){ tg.classList.add('has-ring'); tg.className += ' wring'; tg.innerHTML = ''; tg.removeAttribute('aria-pressed'); } paintRing(tg, w, heard); return; }
      if(tg.classList.contains('has-ring')){ tg.classList.remove('has-ring', 'wring'); tg.innerHTML = ''; tg.removeAttribute('aria-pressed'); }
      if(tg.getAttribute('aria-pressed') === (on ? 'true' : 'false')) return;
      tg.setAttribute('aria-pressed', on ? 'true' : 'false');
      tg.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
  });
}
function itemType(id){ var t = ''; Object.keys(TM.BYK || {}).forEach(function(k){ (TM.BYK[k].items || []).forEach(function(it){ if(it.id === id) t = it.type; }); }); return t; }
function paintRing(el, w, heard){
  if(!el.firstChild){
    el.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="wr-bg" cx="20" cy="20" r="17"/><circle class="wr-fg" cx="20" cy="20" r="17" pathLength="100" style="stroke-dasharray:0 100"/></svg><b></b>';
    el.__w = 0;
  }
  if(!el.matches('button')){ var t = w + (heard ? '% listened' : '% watched'); if(el.title !== t) el.title = t; }
  if(el.__w === w) return;
  el.__w = w;
  $('b', el).textContent = w + '%';
  // filled on the next frame, so a new ring sweeps up from zero
  var fg = $('.wr-fg', el);
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ fg.style.strokeDasharray = w + ' 100'; }); });
}
function paintNew(){
  $$('[data-item],[data-quiz]').forEach(function(el){
    var id = el.getAttribute('data-item'), qk = el.getAttribute('data-quiz');
    if(!id && qk && TM.BYK[qk] && TM.BYK[qk].quiz) id = TM.BYK[qk].quiz.id;
    var on = !!id && isNew(id), tag = el.querySelector(':scope > .new-corner');
    el.classList.toggle('is-new', on);
    if(on && !tag){ tag = document.createElement('span'); tag.className = 'new-tag new-corner'; tag.textContent = 'New'; el.appendChild(tag); }
    else if(!on && tag) el.removeChild(tag);
  });
  $$('.step-chip[data-k]').forEach(function(ch){ ch.classList.toggle('has-new', moduleNew(ch.getAttribute('data-k'))); });
  var any = (TM.SEQ || []).some(moduleNew);
  $$('header a[href$="#lean-house"]:not([role="menuitem"]), .nav a[href$="#lean-house"]:not([role="menuitem"])').forEach(function(l){ l.classList.toggle('nav-new', any); });
  $$('#house .hz[data-k]').forEach(function(g){
    var k = g.getAttribute('data-k'), on = (TM.SEQ || []).indexOf(k) > -1 && moduleNew(k), t = g.querySelector('.hz-new');
    if(on && !t){ var s = g.querySelector('.sh'); if(!s) return; var bb = s.getBBox(), NS = 'http://www.w3.org/2000/svg';
      t = document.createElementNS(NS, 'g'); t.setAttribute('class', 'hz-new'); t.setAttribute('transform', 'translate(' + (bb.x + bb.width - 4) + ' ' + (bb.y + 4) + ')');
      t.innerHTML = '<rect x="-46" y="-12" width="50" height="24" rx="12"/><text x="-21" y="5" text-anchor="middle">NEW</text>'; g.appendChild(t); }
    else if(!on && t) g.removeChild(t);
  });
}
function paintChips(){
  paintNew();
  $$('.step-chip[data-k]').forEach(function(ch){
    var k = ch.getAttribute('data-k'); if(!TM.BYK || !TM.BYK[k] || (TM.SEQ || []).indexOf(k) < 0) return;
    var ms = moduleStats(k), tag = $('.chip-prog', ch);
    if(!tag){ tag = document.createElement('span'); tag.className = 'chip-prog'; ch.appendChild(tag); }
    var txt = ms.pct === 100 ? '✓' : ms.done + '/' + ms.total; if(tag.textContent !== txt) tag.textContent = txt;
    ch.classList.toggle('chip-done', ms.pct === 100);
  });
  // the house turns green part by part as modules are completed, and all green once everything is done
  var house = $('#house'); if(!house) return;
  $$('#house .hz[data-k]').forEach(function(g){
    var k = g.getAttribute('data-k'); if((TM.SEQ || []).indexOf(k) < 0) return;
    g.classList.toggle('hz-done', moduleStats(k).pct === 100);
  });
  var all = stats(); house.classList.toggle('house-done', all.total > 0 && all.pct === 100);
}

/* ---------- pointer label: follows the mouse over elements with data-tip ---------- */
(function(){
  var tip = null;
  function show(el, e){
    if(!tip){ tip = document.createElement('div'); tip.className = 'cursor-tip'; tip.setAttribute('aria-hidden', 'true'); document.body.appendChild(tip); }
    var t = el.getAttribute('data-tip'); t = window.TMI18n && TMI18n.t ? TMI18n.t(t) : t;
    if(tip.textContent !== t) tip.textContent = t;
    tip.style.transform = 'translate(' + (e.clientX + 14) + 'px,' + (e.clientY + 16) + 'px)'; tip.classList.add('on');
  }
  document.addEventListener('pointermove', function(e){
    if(e.pointerType && e.pointerType !== 'mouse'){ return; }
    var el = e.target.closest && e.target.closest('[data-tip]');
    if(el) show(el, e); else if(tip) tip.classList.remove('on');
  }, { passive: true });
  document.addEventListener('pointerdown', function(){ if(tip) tip.classList.remove('on'); }, { passive: true });
})();

/* ---------- events ---------- */
document.addEventListener('click', function(e){
  if(!ON) return;
  var a = e.target.closest('a[data-item]');
  if(a && !isLecture(a.getAttribute('data-item'))){ markDone(a.getAttribute('data-item')); }
  var tg = e.target.closest('[data-tg]');
  if(tg){
    e.preventDefault(); e.stopPropagation(); var id = tg.getAttribute('data-tg');
    if(state.done[id]) unmark(id);
    else if(isLecture(id)){ var go = tg.closest('article.rc') && $('.rc-act', tg.closest('article.rc')); if(go) go.click(); }
    else markDone(id);
    return;
  }
  if(e.target.closest('[data-reset-progress]')){ resetLocal(); return; }
  var b = e.target.closest('[data-acct]');
  if(b){
    var act = b.getAttribute('data-acct');
    if(act === 'signin' || act === 'signup'){ e.preventDefault(); openDialog(act); }
    else if(act === 'menu'){ var nav = $('#acctNav'); var open = !nav.classList.contains('open'); nav.classList.toggle('open', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    else if(act === 'signout'){ signOut(); }
    else if(act === 'cert'){ getCertificate(); }
    else if(act === 'min-progress' || act === 'show-progress'){ toggleProgress(act === 'min-progress'); }
    else if(act === 'close-promo'){ toggleProgress(true); }
    return;
  }
  var nav2 = $('#acctNav'); if(nav2 && !nav2.contains(e.target)) nav2.classList.remove('open');
}, true);

/* ---------- sign-in / sign-up dialog ---------- */
var dlg = null, cooldownT = 0, lastEmail = '', lastCreate = false, lastData = null;
function buildDialog(){
  dlg = document.createElement('dialog'); dlg.className = 'auth-dlg'; dlg.setAttribute('aria-labelledby', 'authH');
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function(e){ if(e.target === dlg) dlg.close(); });
}
function field(name, label, type, auto, req){
  return '<label class="af"><span>' + label + (req ? '' : ' <i>(optional)</i>') + '</span><input name="' + name + '" type="' + type + '" autocomplete="' + auto + '"' + (req ? ' required' : '') + ' maxlength="' + (name === 'organization' ? 160 : 120) + '"></label>';
}
function openDialog(view, opts){
  if(!dlg) buildDialog();
  opts = opts || {};
  var html = '<div class="ad-in"><button type="button" class="ad-x" aria-label="Close" data-close>×</button>';
  if(view === 'signup'){
    html += '<p class="ad-k">Free account</p><h3 id="authH">Create your free account</h3>' +
      '<p class="ad-p">Track every lecture, reading and lab automatically' + (CFG.certificates ? ' and earn a certificate of completion when you finish the Lean House' : '') + '. No password: we email you a unique sign-in link, and clicking it signs you in automatically.</p>' +
      '<form class="ad-f" data-form="signup" novalidate>' +
      '<div class="af-row">' + field('first_name', 'First name', 'text', 'given-name', true) + field('last_name', 'Last name', 'text', 'family-name', true) + '</div>' +
      field('email', 'Email', 'email', 'email', true) +
      field('organization', 'Organization or school', 'text', 'organization', true) +
      '<label class="ac"><input type="checkbox" name="cert_updates"><span>Email me about the official certification when it becomes available.</span></label>' +
      '<p class="ad-err" role="alert" hidden></p>' +
      '<p class="ad-spam"><b>Heads up:</b> the sign-in email sometimes lands in <b>Spam</b> or <b>Junk</b>. If you do not see it in your inbox within a minute, please check there.</p>' +
      '<button type="submit" class="btn btn-primary ad-go">Email me my sign-in link</button>' +
      '<p class="ad-fine">We only use your details for your account and, if you tick the box, certification news. <a href="privacy" target="_blank" rel="noopener">Privacy</a></p></form>' +
      '<p class="ad-sw">Already have an account? <button type="button" data-view="signin">Sign in</button></p>';
  } else if(view === 'signin'){
    html += '<p class="ad-k">Welcome back</p><h3 id="authH">Sign in</h3>' +
      '<p class="ad-p">' + (opts.message ? esc(opts.message) + ' ' : '') + 'Enter the email you signed up with. We will email you a new one-time link; click it to sign in on this device.</p>' +
      '<form class="ad-f" data-form="signin" novalidate>' + field('email', 'Email', 'email', 'email', true) +
      '<p class="ad-err" role="alert" hidden></p><p class="ad-spam">The email can take a minute and sometimes lands in <b>Spam</b> or <b>Junk</b>.</p><button type="submit" class="btn btn-primary ad-go">Email me a sign-in link</button></form>' +
      '<p class="ad-sw">New here? <button type="button" data-view="signup">Create a free account</button></p>';
  } else if(view === 'sent'){
    html += '<div class="ad-mail" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 7 8.5-7"/></svg></div>' +
      '<p class="ad-k">Check your email</p><h3 id="authH">Your sign-in link is on its way</h3>' +
      '<p class="ad-p">We sent a link to <b>' + esc(lastEmail) + '</b>. Open the email <b>on this device</b> and click <b>Sign in</b>. You will come back here signed in, with your progress saved.</p>' +
      '<p class="ad-spam"><b>Do not see it?</b> Please check your <b>Spam</b> or <b>Junk</b> folder (and Promotions in Gmail). If it is there, mark it as “Not spam” so future emails reach your inbox.</p>' +
      '<ul class="ad-tips"><li>The link works once and expires after about an hour.</li><li>If you already had an account, this link simply signs you in.</li></ul>' +
      '<div class="ad-row"><button type="button" class="btn btn-primary" data-resend disabled>Resend link</button><button type="button" class="ab-link" data-view="' + (lastCreate ? 'signup' : 'signin') + '">Use a different email</button></div>';
  } else if(view === 'expired'){
    html += '<p class="ad-k">Link expired</p><h3 id="authH">That sign-in link no longer works</h3>' +
      '<p class="ad-p">Sign-in links work once and expire after about an hour' + (opts.detail ? ' (' + esc(opts.detail) + ')' : '') + '. Request a fresh one below.</p>' +
      '<form class="ad-f" data-form="signin" novalidate>' + field('email', 'Email', 'email', 'email', true) +
      '<p class="ad-err" role="alert" hidden></p><button type="submit" class="btn btn-primary ad-go">Send me a new link</button></form>';
  }
  html += '</div>';
  dlg.innerHTML = html;
  if(!dlg.open){ if(dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  if(opts.email){ var em = $('input[name=email]', dlg); if(em) em.value = opts.email; }
  var first = $('input', dlg); if(first) setTimeout(function(){ first.focus(); }, 30);
  if(view === 'sent') startCooldown(60);
  $$('[data-close]', dlg).forEach(function(x){ x.addEventListener('click', function(){ dlg.close(); }); });
  $$('[data-view]', dlg).forEach(function(x){ x.addEventListener('click', function(){ var em2 = $('input[name=email]', dlg); openDialog(x.getAttribute('data-view'), { email: (em2 && em2.value) || lastEmail }); }); });
  var f = $('form', dlg); if(f) f.addEventListener('submit', onSubmit);
  var rs = $('[data-resend]', dlg); if(rs) rs.addEventListener('click', function(){ send(lastEmail, lastCreate, lastData, rs); });
}
function startCooldown(sec){
  clearInterval(cooldownT);
  var btn = dlg && $('[data-resend]', dlg); if(!btn) return;
  var left = sec; btn.disabled = true; btn.textContent = 'Resend link in ' + left + 's';
  cooldownT = setInterval(function(){ left--; if(left <= 0){ clearInterval(cooldownT); btn.disabled = false; btn.textContent = 'Resend link'; } else btn.textContent = 'Resend link in ' + left + 's'; }, 1000);
}
function showErr(form, msg){ var e = $('.ad-err', form); e.innerHTML = msg; e.hidden = !msg; }
async function onSubmit(e){
  e.preventDefault();
  var form = e.target, kind = form.getAttribute('data-form'), fd = new FormData(form);
  var email = String(fd.get('email') || '').trim().toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){ showErr(form, 'Please enter a valid email address.'); return; }
  var data = null;
  if(kind === 'signup'){
    data = {
      first_name: String(fd.get('first_name') || '').trim(),
      last_name: String(fd.get('last_name') || '').trim(),
      organization: String(fd.get('organization') || '').trim(),
      cert_updates: !!fd.get('cert_updates')
    };
    if(!data.first_name || !data.last_name || !data.organization){ showErr(form, 'Please fill in your first name, last name and organization or school.'); return; }
  }
  await send(email, kind === 'signup', data, $('.ad-go', form), form);
}
async function send(email, create, data, btn, form){
  if(!sb){ if(form) showErr(form, 'Sign-in is temporarily unavailable. Please try again later.'); return; }
  lastEmail = email; lastCreate = create; lastData = data;
  var label = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = 'Sending…'; }
  var opts = { emailRedirectTo: redirectUrl(), shouldCreateUser: !!create };
  if(create && data) opts.data = data;
  var r = await sb.auth.signInWithOtp({ email: email, options: opts });
  if(btn){ btn.disabled = false; btn.textContent = label; }
  if(r.error){
    var m = r.error.message || '', msg;
    if(/signups? not allowed|not found|user not found/i.test(m)) msg = 'We could not find an account for <b>' + esc(email) + '</b>. <button type="button" class="ad-inline" data-view="signup">Create a free account</button>';
    else if(r.error.status === 429 || /security purposes|rate limit|after \d+ seconds/i.test(m)) msg = 'Too many requests right now. Please wait a minute and try again.';
    else msg = 'We could not send the link: ' + esc(m);
    if(form){ showErr(form, msg); var v = $('[data-view]', form); if(v) v.addEventListener('click', function(){ openDialog('signup', { email: email }); }); }
    else toast(msg.replace(/<[^>]+>/g, ''));
    return;
  }
  if(form) openDialog('sent'); else startCooldown(60);
}

/* ---------- toast ---------- */
function toast(msg){
  var t = $('#acctToast');
  if(!t){ t = document.createElement('div'); t.id = 'acctToast'; t.className = 'acct-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('show'); }, 5200);
}

/* ---------- start ---------- */
function boot(){
  if(!ON) return;
  paint();
  // panels and libraries re-render themselves: keep their checkmarks in sync
  var mt = 0;
  new MutationObserver(function(){ clearTimeout(mt); mt = setTimeout(function(){ paintChecks(); paintChips(); }, 30); })
    .observe(document.body, { childList: true, subtree: true });
  if(linkError){ openDialog('expired', { detail: linkError }); }
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

window.TMAuth = {
  client: sb, config: CFG, enabled: ON, state: state, stats: stats, moduleStats: moduleStats, isNew: isNew, behind: behind,
  markDone: markDone, unmark: unmark, watchGet: watchGet, watchSet: watchSet, watchClear: watchClear, watched: watchedPct, signOut: signOut, openSignIn: function(){ openDialog('signin'); },
  onChange: function(fn){ listeners.push(fn); if(state.ready) fn(state); }, repaint: paint
};
})();
