'use strict';
/* =================================================================
 * MODEL 1 — the review-gap planner. Cepeda et al. (2008) found the
 * best gap between study sessions is about 20–40% of the time you
 * want to remember for at one week, falling to 5–10% at one year.
 * This model interpolates between those two published anchor points
 * on a log scale — the interpolation is ours, the anchors are theirs.
 * ================================================================= */
(function () {
  var HORIZONS = [3, 7, 14, 30, 60, 90, 180, 365];
  var A = { r: 7, lo: 0.20, hi: 0.40 }, Z = { r: 365, lo: 0.05, hi: 0.10 };

  function compute(p) {
    var r = HORIZONS[p.i];
    var u = clamp((Math.log(r) - Math.log(A.r)) / (Math.log(Z.r) - Math.log(A.r)), 0, 1);
    var lo = A.lo + (Z.lo - A.lo) * u, hi = A.hi + (Z.hi - A.hi) * u;
    var gLo = r * lo, gHi = r * hi, mid = (gLo + gHi) / 2;
    return {
      r: r, lo: lo, hi: hi, gLo: gLo, gHi: gHi,
      reviews: Math.floor(84 / mid),          // in a 12-week course
      outside: r < A.r || r > Z.r
    };
  }
  function days(n) { return n < 10 ? n.toFixed(1) : String(Math.round(n)); }

  function draw(p, m) {
    var b = [], x = scale(Math.log(3), Math.log(365), 40, 340), y = scale(0, 0.45, 150, 20);
    b.push(txt(40, 14, 'BEST GAP, AS A SHARE OF HOW LONG YOU WANT TO REMEMBER', { s: 8, f: FAINT, ls: 0.6 }));
    b.push(line(40, 150, 340, 150, AX), line(40, 150, 40, 20, AX));
    [0, 0.1, 0.2, 0.3, 0.4].forEach(function (v) {
      b.push(line(40, y(v), 340, y(v), G100), txt(36, y(v) + 3, Math.round(v * 100) + '%', { a: 'end', s: 8, f: FAINT }));
    });
    HORIZONS.forEach(function (r) { b.push(txt(x(Math.log(r)), 164, r < 30 ? r + 'd' : r < 365 ? Math.round(r / 30) + 'mo' : '1yr', { a: 'middle', s: 8, f: FAINT })); });
    // the band between the low and high bounds, drawn from the same formula
    var top = [], bot = [];
    for (var k = 0; k <= 40; k++) {
      var lr = Math.log(3) + (Math.log(365) - Math.log(3)) * k / 40;
      var u = clamp((lr - Math.log(7)) / (Math.log(365) - Math.log(7)), 0, 1);
      top.push(x(lr).toFixed(1) + ',' + y(0.40 + (0.10 - 0.40) * u).toFixed(1));
      bot.unshift(x(lr).toFixed(1) + ',' + y(0.20 + (0.05 - 0.20) * u).toFixed(1));
    }
    b.push('<polygon points="' + top.concat(bot).join(' ') + '" fill="' + OAT + '"/>');
    [[7, 0.2, 0.4], [365, 0.05, 0.1]].forEach(function (a) {
      b.push(line(x(Math.log(a[0])), y(a[1]), x(Math.log(a[0])), y(a[2]), INK, 2.5));
    });
    b.push(txt(x(Math.log(7)) + 5, y(0.42), 'published', { s: 7.5, f: INK }));
    b.push(line(x(Math.log(m.r)), 150, x(Math.log(m.r)), 20, CLAYD, 1.5, '3 3'));
    b.push('<circle cx="' + x(Math.log(m.r)) + '" cy="' + y((m.lo + m.hi) / 2) + '" r="5" fill="' + CLAYD + '"/>');
    return svg('0 0 360 172', b.join(''));
  }

  function params() { return { i: +el('gp-r').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('gp-r-v').textContent = m.r < 30 ? m.r + ' days' : m.r < 365 ? Math.round(m.r / 30) + ' months' : '1 year';
    el('gp-fig').innerHTML = draw(p, m);
    el('gp-ro-gap').textContent = days(m.gLo) + '–' + days(m.gHi) + ' days';
    el('gp-ro-share').textContent = Math.round(m.lo * 100) + '–' + Math.round(m.hi * 100) + '%';
    el('gp-ro-n').textContent = String(m.reviews);
    el('gp-note').innerHTML = (m.outside
      ? '<strong>Outside the measured range.</strong> The study tested 1 week to 1 year; below a week the model just holds the one-week share. '
      : '') + 'To remember for <strong>' + el('gp-r-v').textContent + '</strong>, review about every <strong>' + days(m.gLo) + '–' + days(m.gHi) + ' days</strong>. Notice the share <em>falls</em> as the horizon grows: the longer you want to keep something, the smaller the gap relative to it — but the gap in days still grows. Anki does this arithmetic for you, card by card.';
    if (st) st.refresh();
  }
  el('gp-r').addEventListener('input', render);
  st = Stepper(el('ap-gp'), [
    { t: 'Pick how long you want to remember something.', lit: ['gp-ro-gap'], v: function (m) { return m.r + ' days'; } },
    { t: 'The best gap is a share of that horizon — 20–40% at one week, 5–10% at one year in the study.', lit: ['gp-ro-share'], v: function (m) { return Math.round(m.lo * 100) + '–' + Math.round(m.hi * 100) + '%'; } },
    { t: 'Multiply to get the gap in days.', lit: ['gp-ro-gap'], v: function (m) { return days(m.gLo) + '–' + days(m.gHi) + ' days'; } },
    { t: 'Over a 12-week course, that is how many spaced reviews fit at that gap.', lit: ['gp-ro-n'], v: function (m) { return m.reviews + ' reviews'; } }
  ], function () { return compute(params()); });
  render();
})();

/* =================================================================
 * MODEL 2 — the session planner. The course's own rule, computed:
 * a standard session is 41 minutes in fixed proportions; under 20
 * minutes it collapses to the minimum session (recall, ear, hands).
 * ================================================================= */
(function () {
  var STD = [['Prime', 1], ['Recall', 5], ['Lesson', 7], ['Ear lab', 10], ['Hands', 12], ['Song', 4], ['Close', 2]];
  var MIN = [['Recall', 2], ['Ear lab', 5], ['Hands', 5]];
  var STD_TOTAL = 41;

  function compute(p) {
    var blocks;
    if (p.min < 20) {
      // minimum session, stretched evenly if there is a little more time
      var extra = p.min - 12, per = extra / 3;
      blocks = MIN.map(function (b) { return [b[0], b[1] + per]; });
    } else {
      blocks = STD.map(function (b) { return [b[0], b[1] * p.min / STD_TOTAL]; });
    }
    var get = function (n) { var f = blocks.filter(function (b) { return b[0] === n; })[0]; return f ? f[1] : 0; };
    return { blocks: blocks, minimum: p.min < 20, ear: get('Ear lab'), hands: get('Hands'), recall: get('Recall') };
  }

  var COL = { 'Prime': G100, 'Recall': CLAY, 'Lesson': OAT, 'Ear lab': OLIVE, 'Hands': INK, 'Song': '#D9D4C7', 'Close': G100 };
  function draw(p, m) {
    var b = [], x = 30, W = 300, sx = W / p.min;
    b.push(txt(30, 16, (m.minimum ? 'MINIMUM SESSION' : 'STANDARD SESSION') + ' · ' + p.min + ' MIN', { s: 8, f: FAINT, ls: 0.8 }));
    m.blocks.forEach(function (bl) {
      var w = bl[1] * sx;
      b.push(rect(x + 1, 28, Math.max(w - 2, 1), 40, COL[bl[0]], 4));
      if (w > 30) b.push(txt(x + w / 2, 46, bl[0], { a: 'middle', s: 8, f: bl[0] === 'Hands' || bl[0] === 'Ear lab' || bl[0] === 'Recall' ? '#fff' : INK }));
      if (w > 20) b.push(txt(x + w / 2, 60, Math.round(bl[1]) + '′', { a: 'middle', s: 8, f: bl[0] === 'Hands' || bl[0] === 'Ear lab' || bl[0] === 'Recall' ? '#fff' : INK }));
      x += w;
    });
    b.push(txt(30, 90, 'Width is minutes. Recall, ear and hands never drop out.', { s: 8, f: FAINT }));
    return svg('0 0 360 100', b.join(''));
  }
  function params() { return { min: +el('sp-m').value }; }
  var st;
  function render() {
    var p = params(), m = compute(p);
    el('sp-m-v').textContent = p.min + ' min';
    el('sp-fig').innerHTML = draw(p, m);
    el('sp-ro-kind').textContent = m.minimum ? 'minimum' : 'standard';
    el('sp-ro-recall').textContent = Math.round(m.recall) + ' min';
    el('sp-ro-ear').textContent = Math.round(m.ear) + ' min';
    el('sp-ro-hands').textContent = Math.round(m.hands) + ' min';
    el('sp-note').innerHTML = m.minimum
      ? '<strong>The minimum session.</strong> Under 20 minutes the lesson, song and close drop out and only the three blocks that move the skill remain. Twelve minutes still counts — the habit matters more than the dose in the first ten weeks.'
      : '<strong>The standard session, scaled.</strong> Every block keeps its share of the time. Past about 45 minutes, add a second session later in the day rather than stretching this one: spacing beats massing.';
    if (st) st.refresh();
  }
  el('sp-m').addEventListener('input', render);
  st = Stepper(el('ap-sp'), [
    { t: 'Set the time you actually have today.', lit: ['sp-ro-kind'], v: function (m) { return m.minimum ? 'minimum session' : 'standard session'; } },
    { t: 'Recall comes first, cold, before any reference.', lit: ['sp-ro-recall'], v: function (m) { return Math.round(m.recall) + ' min'; } },
    { t: 'The ear lab: cadence, sing, answer.', lit: ['sp-ro-ear'], v: function (m) { return Math.round(m.ear) + ' min'; } },
    { t: 'Hands: short mixed rotations with rests.', lit: ['sp-ro-hands'], v: function (m) { return Math.round(m.hands) + ' min'; } }
  ], function () { return compute(params()); });
  render();
})();
