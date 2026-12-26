// Clear glass, worked out once. Each button gets a small picture of the painting bent the way a glass ball bends it,
// painted when the painting or the buttons change and never again, so moving around costs the TV nothing.
window.GLASS = (function () {
  'use strict';
  var W = 1920, H = 1080, PAD = 36, src = document.createElement('canvas'), ready = false, light = null, flat = false;

  // the same crop of the painting that is on the screen, with the same shade over it
  function look(img, at, z, grid, moving) {
    light = grid; flat = !!moving;   // over a clip the glass is a plain clear ring: a bent still would not match the picture moving behind it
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

  function make(el) {
    var old = el.querySelector('canvas'); if (old) { el.removeChild(old); } if (!ready) { return; }
    var w = el.offsetWidth, h = el.offsetHeight, x0 = el.offsetLeft + el.offsetParent.offsetLeft, y0 = el.offsetTop + el.offsetParent.offsetTop;
    var v = document.createElement('canvas'), c = v.getContext('2d'), r = h / 2, i, n = Math.round(r / 2.2), cx = x0 + w / 2, cy = y0 + h / 2;
    v.width = w + PAD * 2; v.height = h + PAD * 2; c.translate(PAD, PAD);

    // soft shadow on the painting
    if (!flat) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = r * .22; c.shadowOffsetY = r * .07; shape(c, 1, 1, w - 2, h - 2); c.fillStyle = '#333'; c.fill(); c.restore();

    // the bend: strong at the rim, gently magnified in the middle
    for (i = 0; i <= n; i++) {
      var t = 1 - i / n, inset = r * (1 - t), f = .74 + 1.05 * Math.pow(t, 7), iw = w - inset * 2, ih = h - inset * 2;
      if (ih < 2) { break; }
      c.save(); shape(c, inset, inset, iw, ih); c.clip();
      // f: how much of the painting is squeezed into this ring. A long capsule bends by the same distance on every side
      var dx = r * (f - 1), sx = (w / 2 + dx) / (w / 2), sy = f;
      c.translate(w / 2, h / 2); c.scale(1 / sx, 1 / sy); c.translate(-cx, -cy); c.drawImage(src, 0, 0); c.restore();
    }

    }
    // a hairline edge, and nothing painted inside: the glass is clear
    c.lineWidth = 1.25; c.strokeStyle = 'rgba(255,255,255,.62)'; shape(c, .6, .6, w - 1.2, h - 1.2); c.stroke();
    el.insertBefore(v, el.firstChild);
    return { el: el, l: glow(x0 + w * .15, y0 + h * .3, w * .7, h * .4) };
  }
  // glass for every button. The lettering keeps to one colour across the painting, unless a button sits on something much paler or darker
  function all(list) {
    if (!ready) { return; }
    var m = [].map.call(list, make), mid = m.map(function (b) { return b.l; }).sort(function (a, b) { return a - b; })[m.length >> 1];
    m.forEach(function (b) { b.el.classList.toggle('dark', b.l > (mid > .24 ? .17 : .3)); });
  }
  // how light is this part of the picture, 0 to 1? The paintings come with a map of their light; a person's own photo is measured
  function glow(x, y, w, h) {
    var t = 0, n = 0, i, j;
    if (light) {
      for (j = Math.floor(y / 60); j * 60 < y + h && j < 18; j++) { for (i = Math.floor(x / 60); i * 60 < x + w && i < 32; i++) { t += Math.pow(parseInt(light[j * 32 + i], 16) / 15, 2); n++; } }
      return t / n;
    }
    try {
      var d = src.getContext('2d').getImageData(x, y, w, h).data;
      for (i = 0; i < d.length; i += 64) { t += .2126 * Math.pow(d[i] / 255, 2.2) + .7152 * Math.pow(d[i + 1] / 255, 2.2) + .0722 * Math.pow(d[i + 2] / 255, 2.2); n++; }
      return t / n;
    } catch (e) { return 0; }
  }
  return { look: look, all: all, pale: function (x, y, w, h) { return glow(x, y, w, h) > .22; } };
})();
