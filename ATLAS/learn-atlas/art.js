/* ATLAS drawing kit: the route line from the logo, used for the pathway map and the default covers.
   Shared by learn.html and identity.html. No dependencies. */
(function () {
  'use strict';

  // ---------- Default covers ----------
  // main: heavy line drawing. accent: the route inside it. dots: ends of the route, as in the logo.
  // Drawn on a 120 x 90 box.
  var GLYPH = {
    shield: { main: 'M60 8 L96 20 V46 Q96 70 60 84 Q24 70 24 46 V20 Z', accent: 'M42 46 L54 58 L78 34', dots: [[42, 46], [78, 34]] },
    lock: { main: 'M36 40 H84 Q92 40 92 48 V76 Q92 84 84 84 H36 Q28 84 28 76 V48 Q28 40 36 40 Z M42 40 V26 A18 18 0 0 1 78 26 V40', accent: 'M46 68 L54 60 H66 L74 52', dots: [[46, 68], [74, 52]] },
    helmet: { main: 'M14 70 H106 M26 70 V56 A34 34 0 0 1 94 56 V70', accent: 'M60 22 V46', dots: [[60, 22], [60, 46]] },
    book: { main: 'M60 22 Q40 10 16 16 V72 Q40 66 60 78 Q80 66 104 72 V16 Q80 10 60 22 Z M60 22 V78', accent: 'M72 52 L78 46 H86 L92 38', dots: [[72, 52], [92, 38]] },
    mail: { main: 'M24 16 H96 Q104 16 104 24 V68 Q104 76 96 76 H24 Q16 76 16 68 V24 Q16 16 24 16 Z', accent: 'M32 32 L60 54 L88 32', dots: [[32, 32], [88, 32]] },
    flag: { main: 'M34 84 V10 M34 14 H96 L82 32 L96 50 H34', accent: 'M50 38 L58 30 H64 L70 24', dots: [[50, 38], [70, 24]] },
    calm: { main: 'M10 64 Q22 52 35 64 T60 64 T85 64 T110 64 M22 82 Q34 70 47 82 T72 82 T97 82', accent: 'M42 40 A18 18 0 0 1 78 40', dots: [[42, 40], [78, 40]] },
    folder: { main: 'M22 14 H46 L58 26 H98 Q106 26 106 34 V68 Q106 76 98 76 H22 Q14 76 14 68 V22 Q14 14 22 14 Z', accent: 'M36 60 L46 50 H64 L74 40', dots: [[36, 60], [74, 40]] },
    talk: { main: 'M26 10 H94 Q104 10 104 20 V50 Q104 60 94 60 H54 L36 82 V60 H26 Q16 60 16 50 V20 Q16 10 26 10 Z', accent: 'M38 44 L48 34 H66 L76 24', dots: [[38, 44], [76, 24]] },
    adapt: { main: 'M10 70 H36 L62 44 H106', accent: 'M36 70 M62 44 L84 20 H106', dots: [[10, 70], [106, 20]] },
    check: { main: 'M34 14 H86 Q94 14 94 22 V76 Q94 84 86 84 H34 Q26 84 26 76 V22 Q26 14 34 14 Z M48 8 H72 V20 H48 Z', accent: 'M44 54 L54 64 L76 42', dots: [[44, 54], [76, 42]] }
  };
  // Grounds use logo colours only. One per skill category, so a category is recognisable in the grid.
  var GROUND = {
    deep: { bg: '#31425D', line: '#FFFFFF', route: '#FBB017' },
    amber: { bg: '#FBB017', line: '#10222C', route: '#FFFFFF' },
    pale: { bg: '#CDE5EE', line: '#31425D', route: '#F15A22' },
    orange: { bg: '#0D719A', line: '#FFFFFF', route: '#FBB017' },
    cream: { bg: '#FFEBC2', line: '#0D719A', route: '#F15A22' }
  };
  // tile: the drawing stays centred and whole in a slot of any shape (default: wide 16:7 card cover)
  function cover(glyph, ground, tile) {
    var g = GLYPH[glyph] || GLYPH.book, c = GROUND[ground] || GROUND.deep;
    return '<svg class="art" viewBox="' + (tile ? '133 -10 190 160" preserveAspectRatio="xMidYMid meet"' : '0 0 320 140" preserveAspectRatio="xMidYMid slice"') + ' aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="-1000" y="-1000" width="2400" height="2400" fill="' + c.bg + '"/>' +
      (tile ? '' : '<path d="M-1000 118 H64 L94 88 H154" stroke="' + c.line + '" stroke-width="7" opacity=".22"/>') +
      '<g transform="translate(168 25)" stroke-width="7"><path d="' + g.main + '" stroke="' + c.line + '"/><path d="' + g.accent + '" stroke="' + c.route + '"/>' +
      g.dots.map(function (d) { return '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="6.5" fill="' + c.route + '"/>'; }).join('') + '</g></svg>';
  }

  // ---------- Route map ----------
  // stops: [{ name, note, state: done | now | renew | locked, need, done }]
  // Each stage is one leg: flat, 45 degrees up, flat (the logo's line). Reaching its stop means the stage is complete.
  // The "You are here" point sits part way along the open leg, by items done.
  function route(stops, esc) {
    var W = 1080, L = 16, R = 160, TOP = 48, n = stops.length || 1, seg = (W - L - R) / n, CLIMB = 140, rise = CLIMB / n, H = TOP + CLIMB + 44;
    var y = function (i) { return TOP + CLIMB - rise * i; }, x = function (i) { return L + seg * i; };
    function leg(i) { var m = x(i) + seg / 2 - rise / 2; return [[x(i), y(i)], [m, y(i)], [m + rise, y(i + 1)], [x(i + 1), y(i + 1)]]; }
    function dist(a, b) { return Math.hypot(b[0] - a[0], b[1] - a[1]); }
    // Points of a leg from its start to fraction f
    function upTo(pts, f) {
      var total = 0, i; for (i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
      var left = total * f, out = [pts[0]];
      for (i = 1; i < pts.length; i++) {
        var d = dist(pts[i - 1], pts[i]);
        if (left >= d) { out.push(pts[i]); left -= d; continue; }
        var k = d ? left / d : 0; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]); break;
      }
      return out;
    }
    var str = function (p) { return p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
    var all = [], gone = [[x(0), y(0)]], here = null, ticks = '', nodes = '', labels = '';
    var pct = function (px, py) { return 'left:' + (px / W * 100).toFixed(2) + '%;top:' + (py / H * 100).toFixed(2) + '%'; };
    stops.forEach(function (s, i) {
      var pts = leg(i); all = all.concat(pts);
      if (s.state === 'done' || s.state === 'renew') gone = gone.concat(pts);
      if (s.state === 'now') { var part = upTo(pts, s.need ? s.done / s.need : 0); gone = gone.concat(part); here = part[part.length - 1]; }
      for (var k = 1; k < s.need; k++) {
        var t = upTo(pts, k / s.need), q = t[t.length - 1], passed = s.state !== 'locked' && (s.state !== 'now' || k <= s.done);
        ticks += '<circle class="tick' + (passed ? ' on' : '') + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4.5"/>';
      }
      nodes += '<circle class="stop ' + s.state + '" cx="' + x(i + 1).toFixed(1) + '" cy="' + y(i + 1).toFixed(1) + '" r="10"/>';
      labels += '<li class="' + s.state + '" style="' + pct(x(i + 1), y(i + 1)) + ';--w:' + (i === n - 1 ? R : seg) / W * 100 + '%"><b>' + esc(s.name) + '</b><span>' + esc(s.note) + '</span></li>';
    });
    if (!here && stops.every(function (s) { return s.state !== 'locked'; })) here = [x(n), y(n)];
    return '<div class="route' + (n > 5 ? ' dense' : '') + '"><svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<polyline class="ahead" points="' + str(all) + '"/><polyline class="gone" points="' + str(gone) + '"/>' + ticks +
      '<circle class="stop done" cx="' + x(0) + '" cy="' + y(0) + '" r="10"/>' + nodes +
      (here ? '<circle class="halo" cx="' + here[0].toFixed(1) + '" cy="' + here[1].toFixed(1) + '" r="19"/><circle class="here" cx="' + here[0].toFixed(1) + '" cy="' + here[1].toFixed(1) + '" r="13"/>' : '') + '</svg>' +
      (here ? '<span class="here-tag' + (here[0] < 60 ? ' at-start' : '') + '" style="' + pct(here[0], here[1]) + '">You are here</span>' : '') +
      '<span class="start-tag" style="' + pct(x(0), y(0)) + '">Start</span><ol aria-label="Stages">' + labels + '</ol></div>';
  }

  window.ATLAS_ART = { cover: cover, route: route, GLYPH: GLYPH, GROUND: GROUND };
})();
