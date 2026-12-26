(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, preview = !SYS.real;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* it still works, it just forgets */ } }
  var saved = load('tv.cfg', { ver: 0, cfg: null }), seen = load('tv.seen', null) || (preview ? TV.SAMPLE : { apps: [], hdmi: [] });
  var C = TV.cfg(saved.cfg), rows = [[], []], row = 0, col = [0, 0], used = false, shown = '';

  // the code that links a phone to this TV
  function code() {
    var c = load('tv.code', null), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b;
    if (!c) { b = new Uint32Array(8); crypto.getRandomValues(b); c = [].map.call(b, function (n) { return A[n % A.length]; }).join(''); save('tv.code', c); }
    return c;
  }
  function el(cls, text) { var e = document.createElement('div'); e.className = cls; e.textContent = text; return e; }
  var PLUG = '<svg viewBox="0 0 24 24"><path d="M4 8h16v5l-3 4H7l-3-4zM9 17v3M15 17v3M8 11h8"/></svg>';

  function draw() {
    var a = TV.art(C), src = a.src || 'art/' + a.k + '.jpg', p = $('pic');
    if (shown !== src) { shown = src; p.src = src; }
    p.style.objectPosition = a.at; p.style.transform = a.z ? 'scale(' + a.z + ')' : '';
    $('label').hidden = !C.label || !a.t; $('label').innerHTML = '';
    if (a.t) { var i = document.createElement('i'); i.textContent = a.t; $('label').appendChild(i); $('label').appendChild(document.createTextNode(a.by)); }
    var A = $('apps'), P = $('plugs'); A.innerHTML = P.innerHTML = '';
    rows = [[], []];
    TV.apps(C, seen).filter(function (x) { return x.on; }).forEach(function (x) {
      var e = el('app', x.name); e.style.background = x.bg; e.style.color = x.fg; A.appendChild(e);
      rows[0].push({ e: e, go: function () { SYS.open(x); } });
    });
    // more than six share the width
    var n = rows[0].length, w = n > 6 ? Math.floor((1728 - 24 * (n - 1)) / n) : 268;
    rows[0].forEach(function (r) { r.e.style.width = w + 'px'; r.e.style.fontSize = Math.min(42, w / (r.e.textContent.length > 9 && r.e.textContent.indexOf(' ') < 0 ? 7.4 : 5.4)) + 'px'; });
    TV.hdmi(C, seen).filter(function (h) { return h.on; }).forEach(function (h) {
      var e = el('plug', ''); e.innerHTML = PLUG; e.appendChild(document.createTextNode(h.name)); P.appendChild(e); rows[1].push({ e: e, go: function () { SYS.plug(h); } });
    });
    [['Edit', link], ['TV settings', SYS.settings], ['Samsung', SYS.samsung]].forEach(function (s, i) {
      var e = el('plug small', s[0]); if (!i) { e.style.marginLeft = 'auto'; } P.appendChild(e); rows[1].push({ e: e, go: s[1] });
    });
    if (!used) { row = 0; col = [0, 0]; }   // start on the first app, even when the TV is slow to list them
    tick(); focus();
  }
  function focus() {
    if (!rows[row].length) { row = 1; }
    col[row] = Math.max(0, Math.min(col[row], rows[row].length - 1));
    rows.forEach(function (r, i) { r.forEach(function (x, j) { x.e.classList.toggle('on', i === row && j === col[i]); }); });
  }
  function tick() {
    var d = new Date(), c = $('clock'); c.hidden = !C.clock;
    c.innerHTML = ''; c.appendChild(document.createTextNode(d.toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[ap]\.?m\.?$/i, '')));
    var s = document.createElement('span'); s.textContent = d.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' }); c.appendChild(s);
    if (C.rotate && TV.art(C).k !== (shown.match(/art\/(\w+)/) || [])[1] && shown) { draw(); }
  }
  setInterval(tick, 10000);

  var mt; function say(t) { var m = $('msg'); m.textContent = t; m.hidden = false; clearTimeout(mt); mt = setTimeout(function () { m.hidden = true; }, 3200); } SYS.onsay(say);

  // left alone, everything steps aside and only the painting is left
  var it; function bare(on) { $('tv').classList.toggle('bare', on); }
  function awake() { clearTimeout(it); if (C.idle) { it = setTimeout(function () { if (!SYS.watching() && $('card').hidden) { bare(true); } }, C.idle * 60000); } }

  // ---- phone link
  var busy = false;
  function hello(tellSeen, done) {
    if (preview || busy) { return; } busy = true;
    TV.call('tv_hello', { p_code: code(), p_seen: tellSeen ? seen : null, p_ver: saved.ver }, function (r) {
      busy = false; if (r && r.cfg) { saved = { ver: r.ver, cfg: r.cfg }; save('tv.cfg', saved); C = TV.cfg(r.cfg); draw(); awake(); if (!$('card').hidden) { link(false); say('Linked to your phone'); } }
      if (done) { done(!!r && !r.full); }
    }, function () { busy = false; if (done) { done(false); } });
  }
  function link(on) {
    var show = on !== false; $('card').hidden = !show; if (!show) { return; }
    $('code').textContent = preview ? 'ABCD2345' : code().slice(0, 4) + ' ' + code().slice(4);
    $('cardnote').textContent = 'Press Back when you’re done.';
    hello(true, function (ok) { if (!ok) { $('cardnote').textContent = 'The TV can’t reach the internet right now.'; } });
  }
  var beat = 0;
  setInterval(function () { if (document.hidden || SYS.watching()) { return; } if (!$('card').hidden || ++beat % 4 === 0) { hello(false); } }, 5000);

  function relook() { SYS.look(seen, function (s) { if (!s) { return; } var ch = JSON.stringify(s) !== JSON.stringify(seen); seen = s; save('tv.seen', s); if (ch) { draw(); } hello(ch || !saved.ver); }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { SYS.tell('/home'); bare(false); awake(); tick(); relook(); } });

  // ---- the remote
  function key(k) {
    if (SYS.watching()) { if (k === 'back') { SYS.unplug(); } return; }
    if (!$('card').hidden) { if (k === 'back' || k === 'ok') { link(false); } return; }
    awake(); used = true;
    if ($('tv').classList.contains('bare')) { bare(false); return; }   // the first press only brings things back
    if (k === 'left') { col[row]--; } else if (k === 'right') { col[row]++; }
    else if (k === 'up') { if (row) { row = 0; } else { bare(true); } }
    else if (k === 'down') { row = 1; }
    else if (k === 'back') { row = 0; col = [0, 0]; }
    else if (k === 'ok') { rows[row][col[row]].go(); return; }
    focus();
  }
  var K = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 10009: 'back', 27: 'back', 8: 'back' };
  document.addEventListener('keydown', function (e) { var k = K[e.keyCode]; if (k) { e.preventDefault(); key(k); } });

  if (preview) {
    // in a browser or in the editor: shrink to fit, and take clicks
    var fit = function () { var s = Math.min(innerWidth / 1920, innerHeight / 1080), t = $('tv'); t.style.transform = 'scale(' + s + ')'; t.style.left = (innerWidth - 1920 * s) / 2 + 'px'; t.style.top = (innerHeight - 1080 * s) / 2 + 'px'; };
    addEventListener('resize', fit); fit();
    document.addEventListener('click', function (e) { if (!$('card').hidden) { return link(false); } if ($('tv').classList.contains('bare')) { return bare(false); } rows.forEach(function (r, i) { r.forEach(function (x, j) { if (x.e.contains(e.target)) { row = i; col[i] = j; focus(); if (parent === window) { x.go(); } } }); }); });
    addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.tv) { C = TV.cfg(e.data.cfg); seen = e.data.seen || TV.SAMPLE; draw(); } });
    if (parent !== window) { parent.postMessage({ tvready: 1 }, location.origin); }
  }
  draw(); awake(); relook(); if (!preview) { SYS.tell('/home'); }
  window.__tv = { key: key };
})();
