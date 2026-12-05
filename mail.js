/* Email links without the address in the page source, so address-harvesting bots can't scrape it.
   Markup: <a href="/#contact" data-mail="user domain">user<span data-at></span>domain</a>
   The "@" is drawn by CSS ([data-at]::before), and the real mailto: is set when someone points at,
   focuses or clicks the link. The listeners are delegated, so links rewritten by translation keep working. */
(function(){
  'use strict';
  function addr(v){ var p = (v || '').split(' '); return p.length === 2 ? p[0] + String.fromCharCode(64) + p[1] : ''; }
  function arm(e){
    var a = e.target && e.target.closest && e.target.closest('a[data-mail]');
    if(a){ var m = addr(a.getAttribute('data-mail')); if(m) a.href = 'mailto:' + m; }
  }
  ['pointerover', 'focusin', 'touchstart', 'mousedown', 'click'].forEach(function(t){ document.addEventListener(t, arm, { capture: true, passive: true }); });
  // copying a selection that includes the address gives the real "@"
  document.addEventListener('copy', function(e){
    var s = getSelection(); if(!s || s.isCollapsed || !e.clipboardData) return;
    var box = document.createElement('div'); box.appendChild(s.getRangeAt(0).cloneContents());
    if(!box.querySelector('[data-at]')) return;
    box.querySelectorAll('[data-at]').forEach(function(n){ n.textContent = String.fromCharCode(64); });
    e.clipboardData.setData('text/plain', box.textContent); e.preventDefault();
  });
  window.TMMail = addr;
})();
