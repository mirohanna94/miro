// Clear glass, worked out once. Each button gets a small picture of the painting bent the way a glass ball bends it,
// painted when the painting or the buttons change and never again, so moving around costs the TV nothing.
window.GLASS = (function () {
  'use strict';
  var W = 1920, H = 1080, PAD = 36, src = document.createElement('canvas'), ready = false;

  // the same crop of the painting that is on the screen, with the same shade over it
  function look(img, at, z) {
    ready = false; if (!img.naturalWidth) { return; }
    src.width = W; src.height = H;
    var c = src.getContext('2d'), k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    var p = at.split(' ').map(function (v) { return parseFloat(v) / 100; });
    c.save(); if (z) { c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2); }
    c.drawImage(img, (W - w) * p[0], (H - h) * p[1], w, h); c.restore();
    ready = true;
  }
  function shape(c, x, y, w, h) {
    var r = h / 2; c.beginPath(); c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); c.closePath();
  }
  // a gradient from [[stop, colour], …]
  function mix(g, l) { l.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

  function make(el) {
    var old = el.querySelector('canvas'); if (old) { el.removeChild(old); } if (!ready) { return; }
    var w = el.offsetWidth, h = el.offsetHeight, x0 = el.offsetLeft + el.offsetParent.offsetLeft, y0 = el.offsetTop + el.offsetParent.offsetTop;
    var v = document.createElement('canvas'), c = v.getContext('2d'), r = h / 2, i, n = Math.round(r / 2.2), cx = x0 + w / 2, cy = y0 + h / 2;
    v.width = w + PAD * 2; v.height = h + PAD * 2; c.translate(PAD, PAD);

    // soft shadow on the painting
    c.save(); c.shadowColor = 'rgba(0,0,0,.42)'; c.shadowBlur = r * .3; c.shadowOffsetY = r * .13; shape(c, 1, 1, w - 2, h - 2); c.fillStyle = '#333'; c.fill(); c.restore();

    // the bend: strong at the rim, gently magnified in the middle
    for (i = 0; i <= n; i++) {
      var t = 1 - i / n, inset = r * (1 - t), f = .74 + 1.05 * Math.pow(t, 7), iw = w - inset * 2, ih = h - inset * 2;
      if (ih < 2) { break; }
      c.save(); shape(c, inset, inset, iw, ih); c.clip();
      // f: how much of the painting is squeezed into this ring. A long capsule bends by the same distance on every side
      var dx = r * (f - 1), sx = (w / 2 + dx) / (w / 2), sy = f;
      c.translate(w / 2, h / 2); c.scale(1 / sx, 1 / sy); c.translate(-cx, -cy); c.drawImage(src, 0, 0); c.restore();
    }

    c.save(); shape(c, 0, 0, w, h); c.clip();
    // body: a little light above, a little depth in the middle so white lettering reads
    c.fillStyle = 'rgba(18,20,26,.16)'; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, h / 2); c.scale(w / h, 1); c.fillStyle = mix(c.createRadialGradient(0, 0, 0, 0, 0, r), [[0, 'rgba(14,16,22,.42)'], [.5, 'rgba(14,16,22,.3)'], [1, 'rgba(14,16,22,0)']]); c.fillRect(-r, -r, h, h); c.restore();
    c.fillStyle = mix(c.createLinearGradient(0, 0, 0, h), [[0, 'rgba(255,255,255,.3)'], [.42, 'rgba(255,255,255,.04)'], [.7, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.26)']]); c.fillRect(0, 0, w, h);
    if (w === h) {
      // light gathers low on the far side of a ball
      c.fillStyle = mix(c.createRadialGradient(r * 1.3, h * .98, 0, r * 1.3, h * .98, r * .85), [[0, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(0, 0, w, h);
      // the window's reflection
      c.save(); c.translate(r * .74, r * .34); c.rotate(-.42); c.scale(1, .36);
      c.fillStyle = mix(c.createRadialGradient(0, 0, 0, 0, 0, r * .5), [[0, 'rgba(255,255,255,.72)'], [.5, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]); c.beginPath(); c.arc(0, 0, r * .5, 0, 7); c.fill(); c.restore();
    }
    // dark line just inside the rim gives it thickness
    c.lineWidth = r * .12; c.strokeStyle = 'rgba(0,0,0,.13)'; shape(c, r * .1, r * .1, w - r * .2, h - r * .2); c.stroke();
    c.restore();
    // the bright rim, strongest at the top left and bottom right
    c.lineWidth = Math.max(2, r * .03); c.strokeStyle = mix(c.createLinearGradient(w * .5 - r * .8, 0, w * .5 + r * .8, h), [[0, 'rgba(255,255,255,.95)'], [.4, 'rgba(255,255,255,.22)'], [.62, 'rgba(255,255,255,.22)'], [1, 'rgba(255,255,255,.85)']]);
    shape(c, 1.5, 1.5, w - 3, h - 3); c.stroke();
    el.insertBefore(v, el.firstChild);
  }
  // is this part of the picture pale? Only a person's own photo needs asking, the paintings are marked already
  function pale(x, y, w, h) {
    try {
      var d = src.getContext('2d').getImageData(x, y, w, h).data, t = 0, n = 0, i;
      for (i = 0; i < d.length; i += 64) { t += .2126 * Math.pow(d[i] / 255, 2.2) + .7152 * Math.pow(d[i + 1] / 255, 2.2) + .0722 * Math.pow(d[i + 2] / 255, 2.2); n++; }
      return t / n > .24;
    } catch (e) { return false; }
  }
  return { look: look, make: make, pale: pale };
})();
