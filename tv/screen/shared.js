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
    { k: 'bedroom', t: 'The Bedroom', by: 'Vincent van Gogh, 1889', at: '50% 40%', dark: 'lc' },
    // clip: a short loop in clips/ that plays over the still. Filmed by Mike Toillion for NASA in Kobuk Valley National Park; slowed nine times, smoothed and looped here
    { k: 'aurora', t: 'Northern Lights', by: 'Kobuk Valley, Alaska, 2025', at: '50% 50%', clip: true }
  ];
  // How light each painting is, in 32 by 18 squares from 0 to f, so lettering can be dark on pale parts and white on dark ones
  var LIGHT = {
    wheat: 'aaaaa99aaaaaa99999aaaaaaaaaaabbbaaaaa99aaaa999999aaaaaaaaaaaaabbaaaaaa9aa9a9999aa999aaaaaaaaaaaaaaaaaaaaaaaaaa9a9999a9aaaaaaaaaaaaaaaaaaaaaaaaaa99999aaaaaaaaaaaaaaa9888888888888788899868aaaaaa776766667777877877677775568888896666666666667776655566655567788877666666666666555555565555567677666767655666666655445666566665676777766556666666665666666666666688887655546777777666656656666677888877666678777777876665566556777777788888888888777766666666567788888878888888777777777676667777888888877787777777777777778887878888787777777777777777788888887787777777777777777766788888888787',
    beach: '887888888888999a99999a9aa9aababb889988999999988999999a99999aaaaa8889888999989888999a9a99aa9999aa88898999a99999898899899998999999888988889998888999aa999888898888888888998887878889aa998888889998999998888877777889998877788898889888888888888877888887777788898877888889888999988888888888788889557899999999aaa9999998888888888965455777789999999999988888888999776455556655777777677768888888887788888888888887787765357777777778aa998988877888887775468888888879aa77794aa999844555567788888888888965466aaaa995344455557788887844444446789baa99854566667778777754455447888aaaa999aaaaaaaa999887',
    rain: '67acccccb79cccc9bcccbb9888766654888ccccb989ccccabbccbb8998766654899cccc98889cccaccccbb888876665489accc989898bccac9cccb8889aa976599acca8999988ccaa8aaa987888a6666789ca88999988acaaa999a6644344456887a8888889988aa998999555564444289a888899898888888516755445656426788888876578887763267652456664267877666465447667665866435666664533599aa58955aa8985479865666664253689aaa6aa44aa794442583347653226389aaaaabb66aa753663322325632226389aaaabba64aa633342323333421125489a99aaaa65aa6242325523223121155799999aa887996333329723314331165799999a98778a6344327633325431166799999999789a82455297232254311',
    jatte: '79998666666756665566544565644554889a87776676565565556545655445646666776666777766556666555455356479a9976779989998799788777546546577988899888777877888878887666565778888888888878667788688754666567888988888887786787687776446777679878789876777887767998754477677898797888757779989688887654766666887a688885788a989788676655456667886766788798798876785976555488779877887876988878877859765555776777888758868988776666666555545556788864568465545556656555555455578888655664554355555555665554455787655566744444555556656655544555666655666664455666676655444445579766555665655566666555555554454',
    pond: '443333433333344555456466546556763533335433434445664455564444566446434434334345455544544446444554674344443333454555444444444555457775554433344454544433333334444566766653344335545444443334444444555566554333445453333433444544555445566533332464544444334445545444354556533334444444444455444443433344555443444454444456776556673333344445434455543445677667776633333344455454455555556754555556333344454566666778788887665544443444334456877888889788988766545644443334478878877778899787787777545445435788777888788766688889996544443446555556765555566555656744445444455556667675456676666556',
    lilies: '665555555556666665666666666655555565555555566666667767876666655555555555556766688887666766777768555566555666656668877887777876665555665667766665566666666555665555566777777666665666666765655555665667787776556667888897765666676666677777766666678888777556786776766777777766665566778767877776666677777777765666667778766667876666677777777666777777777666667766666776677777777777777777666788765666666667777777777777677687766665566666666777767767676666666755665566666667777776777766666655568766667666666666677766666665545478766565657866887766766666555558557656776567656667667666655555',
    wave: 'bbbcccccbbbcbbbbbbbbbbccbbbbbbbbbbbbbbbbcccbabbabbbbbbbbbbbbbbbbababbaccbba999a9aaaaabbbbbaaabab9baaaccb96749aa99aaaaaabaaaaaaaaaaaaccb6542358abb9aaaaaaaaaaaaaaaaacccc4343337aaaaaaaaabaaaaaaaa8accbccba54449aabaaaaaabbbabbbbabcca9bb9a9637aaaaaaaaaabbaabbabaaa88a9988a958aabaaaaaaabbbbbbaabaa969aa956737aabbbbbbaabbabbbabc9764888974546aabbbbbbbbbbbbbaacba965644656ca68abbbbbbaabaaa99cc9aa9865447cccc59aaa9999998877cc9667899888ccbcca865557b654479ca747755899bccbabccba65799958abba888bcbbbcbbbaaab99b9a978889aa98988babababaabbaba7889677babbaba768a76ba88699aa99a9598965698976659ba76',
    train: '44456778678777776778877755765444334456678654367666678887666555443344347644577456657767887666544333343333579aa988647877777655444344543358a999aa98887788665665433444445799aa9aa9a988888864455444444468999aaabaaaa98888996554443444699abbccbbaaaaaaa998896546543544ba99aabbbaaaaaaaa988886445734444bb9998bb9aaaaaaaa8866464445344459b9ba9ab9998aaaaa664555544535565489aba9acaa989878753555555544756378887568a78866676333565665457563352233345576766563334445444555733633333345567643432232233333445346444434665787555232334344445453455445466655665554333344555555534455555666656665555555545555555',
    bedroom: '7878899697786897888999999999877777788aa78777788887888999999988778777889788786877777889a99aaa87777777888778776876657888a989aa87777778887776778887898998888888877777788788878888779ba8b977777877787787767777788878bba77777777777787777766666688888b75777777777777777787766767887778557777777777777777887777667877775577777777777777878877777677777765777777777777777887777776887887877777777777777778977778887877887877777777777777787778888988788877777777777777777777788888888887877777777777777777778888888898888777777777767777778788898887888887777787877767777777888888887888887888877787787',
    aurora: '222222222222222222222222221221113322222222222222222222222222222233332222222222222222222222222221433332222222222222222222222222214444333332332222222222222222222154444333333322222222222222222221555544343333322222222222222222224565554433433222223222222222222234566555434333223332222222222222224676655444333333322222222222222223676675554333333332222222222222223566755654433333333222222222222223477666665333333322222222221122223356655564333333222222221100111111223332332222221111000000000000000000000000000000000000000000000000000000000000000000111100000000000000000000001111111111'
  };
  // First match on the app's name. bg and fg: the tile's colours
  var APPS = [
    { k: 'plex', n: 'Plex', bg: '#1f2326', fg: '#ebaf00' },
    { k: 'crave', n: 'Crave', bg: '#0a2bd6', fg: '#ffffff' },
    { k: 'prime', n: 'Prime Video', bg: '#0f79d0', fg: '#ffffff' },
    { k: 'netflix', n: 'Netflix', bg: '#0b0b0b', fg: '#f0121d' },
    { k: 'youtube', n: 'YouTube', bg: '#e00f0f', fg: '#ffffff' },
    { k: 'nuvio', n: 'Nuvio', bg: '#33363f', fg: '#ffffff' }
  ];
  var DEFAULT = { paint: 'wheat', rotate: false, day: 0, own: null, apps: [], hdmi: {}, clock: true, label: true, idle: 3 };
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
  // The TV has three plugs and all three always show, because it stops mentioning a plug whose box is switched off
  function hdmi(c, seen) {
    var all = [1, 2, 3].map(function (i) { return { i: i, n: '' }; }), live;
    (seen && seen.hdmi || []).forEach(function (h) { all = all.filter(function (o) { return o.i !== h.i; }); all.push(h); });
    live = all.some(function (h) { return h.l; });
    return all.sort(function (a, b) { return a.i - b.i; }).map(function (h) {
      var s = (c.hdmi || {})[h.i] || {};
      return { i: h.i, was: h.n, name: s.n || h.n || 'HDMI ' + h.i, on: s.on !== false, off: live && !h.l };
    });
  }
  // a number that goes up by one at midnight
  function today(now) { var d = now || new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function art(c, now) {
    if (c.paint === 'own' && c.own) { return { k: 'own', src: c.own, t: '', by: '', at: '50% 50%' }; }
    var i = 0, j;
    for (j = 0; j < ART.length; j++) { if (ART[j].k === c.paint) { i = j; } }
    if (c.rotate) { i = (i + Math.max(0, today(now) - (c.day || today(now)))) % ART.length; }   // the one that was picked, then the next one each day after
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
  return { ART: ART, LIGHT: LIGHT, SAMPLE: SAMPLE, cfg: cfg, apps: apps, hdmi: hdmi, art: art, today: today, call: call };
})();
