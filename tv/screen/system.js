// Talks to the TV: which apps are on it, opening them, switching plugs, and the Home button watcher.
// The launching and plug rules come from Clean TV Home and AeroTizen (both MIT), which were tested on this TV model.
window.SYS = (function () {
  'use strict';
  var tz = window.tizen || null, WATCHER = 'MiroTvHome.Watcher', AT = 'http://127.0.0.1:47791';
  // the watcher asks the TV about these by their store number
  var STORE = { 'org.tizen.netflix-app': '3201907018807', 'org.tizen.primevideo': '3201910019365', 'com.samsung.tv.aria-video': '3201807016597' }, YT = '111299001912';
  var HIDE = /service|emanual|companion|dummy|widget|klyq|MiroTvHome/i;
  var boxes = null, note = null;   // which plugs have a box switched on, and what the watcher has been doing
  var say = function () {}, moved = function () {}, watching = false;

  function store(a) { return STORE[a.id] || (/^youtube$/i.test(a.n) ? YT : a.id); }
  function start() {
    try { tz.application.launchAppControl(new tz.ApplicationControl('http://tizen.org/appcontrol/operation/service'), WATCHER, null, null); } catch (e) { /* Home then opens Samsung's screen */ }
  }
  function tell(path, ok, bad) {
    if (!tz) { return; }
    var x = new XMLHttpRequest();
    x.open('GET', AT + path + (boxes === null ? '' : (path.indexOf('?') < 0 ? '?' : '&') + 'live=' + boxes)); x.timeout = 1500;
    x.onload = function () { if (x.status === 200) { try { var j = JSON.parse(x.responseText); note = { live: j.live, last: j.last, told: j.toldLive, back: j.guard.history.filter(function (h) { return h.kind === 'launch' || h.kind === 'blocked' || h.kind === 'covered'; }).slice(-14) }; } catch (e) { /* only for finding faults */ } if (ok) { ok(); } } else if (bad) { bad(); } };
    x.onerror = x.ontimeout = function () { if (bad) { bad(); } else { start(); } };
    x.send();
  }
  function plugs(done) {
    try { tz.systeminfo.getPropertyValue('VIDEOSOURCE', function (v) { function pick(l) { return (l || []).filter(function (s) { return s.type === 'HDMI'; }); } var on = pick(v.connected); boxes = on.map(function (s) { return s.number; }).sort().join(','); done(on, pick(v.disconnected)); }, function () { done([], []); }); } catch (e) { done([], []); }
  }
  // the apps and plugs on this TV. A sleeping box drops off the list, so plugs seen before are kept
  function look(before, done) {
    if (!tz || !tz.application) { return done(null); }
    function finish(list) {
      plugs(function (live, off) {
        var h = (before && before.hdmi || []).map(function (o) { return { i: o.i, n: o.n, l: 0 }; });
        off.concat(live).forEach(function (s) { h = h.filter(function (o) { return o.i !== s.number; }); h.push({ i: s.number, n: s.editName || '', l: live.indexOf(s) < 0 ? 0 : 1 }); });
        h.sort(function (a, b) { return a.i - b.i; });
        done({ apps: list || before && before.apps || [], hdmi: h, note: note });
      });
    }
    try {
      tz.application.getAppsInfo(function (l) {
        var out = [];
        l.forEach(function (a) { if (a.show !== false && a.name && !HIDE.test(a.id) && (/^[A-Za-z0-9]{10}$/.test(a.packageId || '') || STORE[a.id])) { out.push({ id: a.id, n: a.name }); } });
        tell('/apps?ids=' + out.map(function (a) { return encodeURIComponent(store(a)); }).join(','));
        finish(out);
      }, function () { finish(null); });
    } catch (e) { finish(null); }
  }
  // the moment this screen is covered, tell the watcher whether a console is on
  document.addEventListener('visibilitychange', function () { if (document.hidden && tz) { plugs(function () { tell('/live'); }); } });
  function open(a) {
    if (!tz || !tz.application) { return say('Would open ' + a.name); }
    function bad() { tell('/home'); say('Couldn’t open ' + a.name); }
    function go() { try { tz.application.launch(a.id, null, bad); } catch (e) { bad(); } }
    if (store(a) === YT) { return tell('/leave', go, bad); }   // YouTube never says it is on screen, so the watcher stands down first
    tell('/watch?id=' + encodeURIComponent(store(a))); go();
  }
  function samsung() {
    if (!tz || !tz.application) { return say('Would open Samsung’s own screen'); }
    // the watcher gives you ten minutes there, or as long as an app you open from it
    tell('/leave?back=600', function () { try { tz.application.launch('com.samsung.tv.csfs', null, function () { tell('/home'); }); } catch (e) { tell('/home'); } }, function () { say('Samsung’s screen isn’t answering'); });
  }
  function settings() {
    if (!tz || !tz.application) { return say('Would open the TV’s settings'); }
    // settings lie on top of this screen, so the watcher waits however long they are open
    function bad() { tell('/home'); say('Couldn’t open settings'); }
    function go() { try { tz.application.launch('com.samsung.tv.coba.setting', null, bad); } catch (e) { bad(); } }
    tell('/leave', go, go);
  }
  function plug(h) {
    if (!tz || !tz.tvwindow) { return say('Would switch to ' + h.name); }
    plugs(function (live, off) {
      var s = live.concat(off).filter(function (x) { return x.number === h.i; })[0];
      if (!s) { try { var m = tz.tvwindow.getSource('MAIN'); if (m && m.type === 'HDMI' && m.number === h.i) { s = m; } } catch (e) { /* none */ } }
      if (!s) { return say(h.name + ' is off or asleep. Turn it on, then try again.'); }
      function bad() { watching = false; saver(true); moved(); say(h.name + ' isn’t answering. Turn it on, then try again.'); }
      watching = true; saver(false); moved();   // the clip must be gone before the console's picture arrives
      try { tz.tvwindow.setSource(s, function () { tz.tvwindow.show(function () { watching = true; document.documentElement.className = 'input'; hint(true); moved(); }, bad, ['0px', '0px', '1920px', '1080px'], 'MAIN'); }, bad, 'MAIN'); } catch (e) { bad(); }
    });
  }
  // no TV screensaver while a console is on: a game controller does not count as the remote, so it would start mid-game
  if (tz) { var w = document.createElement('script'); w.src = '$WEBAPIS/webapis/webapis.js'; document.head.appendChild(w); }
  function saver(on) { try { var c = window.webapis.appcommon; c.setScreenSaver(on ? c.AppCommonScreenSaverState.SCREEN_SAVER_ON : c.AppCommonScreenSaverState.SCREEN_SAVER_OFF, function () {}, function () {}); } catch (e) { /* older TVs */ } }
  var ht;
  function hint(on) { var h = document.getElementById('hint'); clearTimeout(ht); h.hidden = !on; if (on) { ht = setTimeout(function () { h.hidden = true; }, 5000); } }
  function unplug() { watching = false; saver(true); document.documentElement.className = ''; hint(false); moved(); try { tz.tvwindow.hide(function () {}, function () {}, 'MAIN'); } catch (e) { /* already hidden */ } }
  return { real: !!(tz && tz.application), look: look, open: open, plug: plug, unplug: unplug, samsung: samsung, settings: settings, tell: tell, watching: function () { return watching; }, onsay: function (f) { say = f; }, onwatch: function (f) { moved = f; } };
})();
