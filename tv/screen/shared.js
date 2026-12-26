// Used by the TV screen and by its editor, so both always agree on what a setting means.
window.TV = (function () {
  'use strict';
  // The paintings live next to this file and inside the TV app, so nothing loads over the internet.
  // Pictures: Art Institute of Chicago, public domain (CC0). at: which part to keep when the edges are cropped.
  // dark: where the painting is pale, so the lettering is dark there (l: the title, c: the clock)
  var ART = [
    { k: 'wheat', t: 'Stacks of Wheat (End of Summer)', by: 'Claude Monet, 1890–91', at: '50% 40%', dark: 'lc' },
    { k: 'beach', t: 'The Beach at Sainte-Adresse', by: 'Claude Monet, 1867', at: '50% 45%', dark: 'lc' },
    { k: 'rain', t: 'Paris Street; Rainy Day', by: 'Gustave Caillebotte, 1877', at: '50% 22%', dark: 'c' },
    { k: 'jatte', t: 'A Sunday on La Grande Jatte', by: 'Georges Seurat, 1884–86', at: '50% 30%', dark: 'c' },
    { k: 'pond', t: 'Water Lily Pond', by: 'Claude Monet, 1900', at: '50% 22%' },
    { k: 'lilies', t: 'Water Lilies', by: 'Claude Monet, 1906', at: '50% 40%' },
    { k: 'wave', t: 'Under the Wave off Kanagawa', by: 'Katsushika Hokusai, about 1830', at: '50% 40%', dark: 'lc', z: 1.07 },
    { k: 'train', t: 'Arrival of the Normandy Train', by: 'Claude Monet, 1877', at: '50% 45%' },
    { k: 'bedroom', t: 'The Bedroom', by: 'Vincent van Gogh, 1889', at: '50% 40%', dark: 'lc' }
  ];
  // First match on the app's name. bg and fg: the tile's colours
  var APPS = [
    { k: 'plex', n: 'Plex', bg: '#1f2326', fg: '#ebaf00' },
    { k: 'crave', n: 'Crave', bg: '#0a2bd6', fg: '#ffffff' },
    { k: 'prime', n: 'Prime Video', bg: '#0f79d0', fg: '#ffffff' },
    { k: 'netflix', n: 'Netflix', bg: '#0b0b0b', fg: '#f0121d' },
    { k: 'youtube', n: 'YouTube', bg: '#e00f0f', fg: '#ffffff' },
    { k: 'nuvio', n: 'Nuvio', bg: '#33363f', fg: '#ffffff' }
  ];
  var DEFAULT = { paint: 'wheat', rotate: false, own: null, apps: [], hdmi: {}, clock: true, label: true, idle: 3 };
  // What the preview shows before a TV is linked
  var SAMPLE = { apps: APPS.map(function (a) { return { id: a.k, n: a.n }; }), hdmi: [{ i: 1, n: '' }, { i: 2, n: '' }, { i: 3, n: '' }] };

  function brand(n) {
    var l = n.toLowerCase();
    if (/youtube (tv|music|kids)/.test(l)) { return null; }
    for (var i = 0; i < APPS.length; i++) { if (l.indexOf(APPS[i].k) === 0) { return APPS[i]; } }
    return null;
  }
  function cfg(c) {
    var o = {}, k;
    for (k in DEFAULT) { o[k] = c && c[k] != null ? c[k] : DEFAULT[k]; }
    return o;
  }
  // Every app on the TV, in the order to show them. Saved choices first, then the usual six, then the rest switched off
  function apps(c, seen) {
    var left = (seen && seen.apps || []).slice(), out = [];
    function take(test) { for (var i = 0; i < left.length; i++) { if (test(left[i])) { return left.splice(i, 1)[0]; } } return null; }
    function add(a, on, name) {
      var b = brand(a.n) || {};
      out.push({ id: a.id, n: a.n, name: name || b.n || a.n, on: on, bg: b.bg || '#2b3038', fg: b.fg || '#ffffff' });
    }
    (c.apps || []).forEach(function (s) {
      var a = take(function (x) { return x.id === s.id; }) || take(function (x) { return x.n === s.n; });
      if (a) { add(a, s.on !== false, s.name); }
    });
    APPS.forEach(function (b) { var a = take(function (x) { return brand(x.n) === b; }); if (a) { add(a, true); } });
    left.sort(function (a, b) { return a.n.localeCompare(b.n); }).forEach(function (a) { add(a, false); });
    return out;
  }
  function hdmi(c, seen) {
    return (seen && seen.hdmi || []).map(function (h) {
      var s = (c.hdmi || {})[h.i] || {};
      return { i: h.i, was: h.n, name: s.n || h.n || 'HDMI ' + h.i, on: s.on !== false };
    });
  }
  function art(c, now) {
    if (c.paint === 'own' && c.own) { return { k: 'own', src: c.own, t: '', by: '', at: '50% 50%' }; }
    var i = 0, j;
    for (j = 0; j < ART.length; j++) { if (ART[j].k === c.paint) { i = j; } }
    if (c.rotate) { var d = now || new Date(); i = (i + Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5)) % ART.length; }
    return ART[i];
  }

  var URL_ = 'https://wcfxbrjwtfyctjqxgycz.supabase.co/rest/v1/rpc/', KEY = 'sb_publishable_fyK1xcmfHQ2R3gVFA3V2gA_iC0FJy6F';
  function call(fn, body, ok, bad) {
    var x = new XMLHttpRequest();
    x.open('POST', URL_ + fn); x.timeout = 9000;
    x.setRequestHeader('apikey', KEY); x.setRequestHeader('Content-Type', 'application/json');
    x.onload = function () { var v; if (x.status < 200 || x.status > 299) { if (bad) { bad(x.status); } return; } try { v = JSON.parse(x.responseText); } catch (e) { v = null; } ok(v); };
    x.onerror = x.ontimeout = function () { if (bad) { bad(0); } };
    x.send(JSON.stringify(body));
  }
  return { ART: ART, SAMPLE: SAMPLE, cfg: cfg, apps: apps, hdmi: hdmi, art: art, call: call };
})();
