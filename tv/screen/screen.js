(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, preview = !SYS.real;
  function load(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* it still works, it just forgets */ } }
  var saved = load('tv.cfg', { ver: 0, cfg: null }), seen = load('tv.seen', null) || (preview ? TV.SAMPLE : { apps: [], hdmi: [] });
  var C = TV.cfg(saved.cfg), rows = [[], [], []], row = 0, col = [0, 0, 0], used = false, shown = '';

  // the code that links a phone to this TV
  function code() {
    var c = load('tv.code', null), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b;
    if (!c) { b = new Uint32Array(8); crypto.getRandomValues(b); c = [].map.call(b, function (n) { return A[n % A.length]; }).join(''); save('tv.code', c); }
    return c;
  }
  function el(cls, text) { var e = document.createElement('div'); e.className = cls; e.textContent = text; return e; }
  // two short lines sit better in a ball than one long one
  function word(t) { var b = document.createElement('b'); t.split(t.length > 8 ? ' ' : '\n').forEach(function (x, i) { if (i) { b.appendChild(document.createElement('br')); } b.appendChild(document.createTextNode(x)); }); return b; }
  // the glass shows the painting behind it, so it is painted again only when one of them changes
  function glaze() { var a = TV.art(C); GLASS.look($('pic'), a.at, a.z, TV.LIGHT[a.k], a.clip); if (a.k === 'own') { $('clock').className = GLASS.pale(84, 70, 320, 170) ? 'dark' : ''; } GLASS.all(document.querySelectorAll('.ball,.plug,.tool')); }
  $('pic').onload = glaze;
  var PLUG = '<svg viewBox="0 0 24 24"><path d="M4 8h16v5l-3 4H7l-3-4zM9 17v3M15 17v3M8 11h8"/></svg>';

  // a short looping clip sits over its own still picture, and only runs while this screen is the one being watched
  function roll(a) {
    var v = $('clip');
    if (!a.clip || SYS.watching() || document.hidden) { return drop(); }
    var s = 'clips/' + a.k + '.mp4'; if (v.getAttribute('src') !== s) { v.hidden = true; v.muted = true; v.onplaying = function () { v.hidden = false; }; v.src = s; }
    play();
  }
  // the TV has one video channel for clips and consoles alike, so the clip is let go of entirely, never just paused
  function drop() { var v = $('clip'); if (!v.getAttribute('src')) { return; } v.pause(); v.hidden = true; v.removeAttribute('src'); v.load(); }
  function play() {
    var v = $('clip'), p;
    p = v.play(); if (p && p.catch) { p.catch(function () { /* the still picture stays */ }); }
  }
  function reroll() { roll(TV.art(C)); }
  document.addEventListener('visibilitychange', reroll); SYS.onwatch(reroll);

  function draw() {
    var a = TV.art(C), src = a.src || 'art/' + a.k + '.jpg', p = $('pic');
    if (shown !== src) { shown = src; p.src = src; }
    roll(a);
    p.style.objectPosition = a.at; p.style.transform = a.z ? 'scale(' + a.z + ')' : '';
    var dk = a.dark || ''; $('label').className = dk.indexOf('l') < 0 ? '' : 'dark'; if (a.k !== 'own') { $('clock').className = dk.indexOf('c') < 0 ? '' : 'dark'; }
    $('label').hidden = !C.label || !a.t; $('label').innerHTML = '';
    if (a.t) { var i = document.createElement('i'); i.textContent = a.t; $('label').appendChild(i); $('label').appendChild(document.createTextNode(a.by)); }
    var D = $('dock'), P = $('plugs'), T = $('tools'); D.innerHTML = P.innerHTML = T.innerHTML = '';
    rows = [[], [], []];
    TV.apps(C, seen).filter(function (x) { return x.on; }).forEach(function (x) {
      var e = el('ball', ''); e.appendChild(word(x.name)); D.appendChild(e);
      rows[0].push({ e: e, go: function () { SYS.open(x); } });
    });
    // the apps share one line: as big as fits, up to 172
    var n = rows[0].length, gap = n > 8 ? 24 : 40, d = Math.min(172, Math.floor((1752 - gap * (n - 1)) / n));
    D.style.gap = gap + 'px';
    rows[0].forEach(function (r) {
      var b = r.e.firstChild, long = Math.max.apply(null, b.innerText.split('\n').map(function (x) { return x.length; }));
      r.e.style.width = r.e.style.height = d + 'px'; b.style.fontSize = Math.min(d * .19, d * .78 / (long * .56)) + 'px';
    });
    TV.hdmi(C, seen).filter(function (h) { return h.on; }).forEach(function (h) {
      var e = el('plug' + (h.off ? ' off' : ''), ''); e.innerHTML = PLUG + '<b></b>'; e.lastChild.textContent = h.name; P.appendChild(e);
      rows[1].push({ e: e, go: function () { SYS.plug(h); } });
    });
    [['Edit', link], ['TV settings', SYS.settings], ['Samsung Home', SYS.samsung]].forEach(function (s) {
      var e = el('tool', ''); e.innerHTML = '<b>' + s[0] + '</b>'; T.appendChild(e); rows[2].push({ e: e, go: s[1] });
    });
    if (!used) { row = 0; col = [0, 0, 0]; }   // start on the first app, even when the TV is slow to list them
    tick(); focus(); if ($('pic').complete) { glaze(); }
  }
  function focus() {
    if (!rows[row].length) { row = row === 1 ? 0 : row; } if (!rows[row].length) { row = 2; }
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

  function relook() { SYS.look(seen, function (s) { if (!s) { return; } var ch = JSON.stringify([s.apps, s.hdmi]) !== JSON.stringify([seen.apps, seen.hdmi]) || JSON.stringify(s.note) !== JSON.stringify(seen.note); seen = s; save('tv.seen', s); if (ch) { draw(); } hello(ch || !saved.ver); }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { SYS.tell('/home'); bare(false); awake(); tick(); relook(); } });

  // ---- the remote
  // up and down go to whatever sits closest above or below
  function step(by) {
    var from = rows[row][col[row]].e, x = from.offsetLeft + from.offsetWidth / 2, to = row + by;
    while (rows[to] && !rows[to].length) { to += by; }
    if (!rows[to]) { return false; }
    var best = 0, gap = 1e9; rows[to].forEach(function (r, i) { var g = Math.abs(r.e.offsetLeft + r.e.offsetWidth / 2 - x); if (g < gap) { gap = g; best = i; } });
    row = to; col[to] = best; return true;
  }
  function key(k) {
    if (SYS.watching()) { if (k === 'back') { SYS.unplug(); } return; }
    if (!$('card').hidden) { if (k === 'back' || k === 'ok') { link(false); } return; }
    awake(); used = true;
    if ($('tv').classList.contains('bare')) { bare(false); return; }   // the first press only brings things back
    if (k === 'left') { col[row]--; } else if (k === 'right') { col[row]++; }
    else if (k === 'up') { if (!step(-1)) { bare(true); } }
    else if (k === 'down') { step(1); }
    else if (k === 'back') { row = 0; col = [0, 0, 0]; }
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
