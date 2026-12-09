/* Maslul "שחמט" page: play vs computer, mate puzzles, openings trainer, lessons,
   coordinates game and a training log. Uses the rules engine in chess.js (MaslulChess).
   Every puzzle here was generated from games and proven by the engine to be mate in 1 / mate in 2;
   answers are checked by search, so any move that mates counts. */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore, X = window.MaslulChess;
  if (!F || !C || !X) return;
  var PZ = {"m1": ["r2k1q1r/5pbb/8/3pN1P1/1ppP2Q1/p7/2P2P2/2R1K1NR w K - 1 26", "r4r2/1p6/1P3pkn/p7/2Q1P2p/PR3P1R/6BK/3qq3 b - - 0 31", "2Q5/1B6/3B2P1/pk5P/5p2/5P2/4K3/8 w - - 1 66", "b4b2/p1qpn1p1/p1pkppr1/8/1PPPP1pP/P4P2/5K2/R1B1Q1NR w - - 1 28", "5r2/3nk3/7p/r1p3pP/3p4/NQ6/6q1/2RK1b2 b - - 3 46", "r4kr1/8/1p1p1b2/p3p2Q/7P/5K2/1q2N1P1/3q3R b - - 1 47", "2rk1q2/2p3Rp/3b1p1P/p1p2Q2/Pp6/8/1R1N1K2/8 w - - 7 76", "8/q1k1r3/5n2/p4PQ1/5K1P/PP6/5P2/6R1 b - - 12 52", "r7/3Qn1k1/1bNp1p2/p7/2P1PpP1/R2P4/6PK/3q1B2 b - - 7 39", "rn2kr2/1b3p2/ppp1pQp1/7p/P3P2P/bqP1P1PN/1B3P2/3RK2R w Kq - 2 20", "R4bk1/8/6r1/2P5/1N2pp2/2P4P/4NK2/7q b - - 3 47", "k7/8/1Q6/P5KP/8/6P1/1B3R2/8 w - - 5 74", "8/7r/4k3/1nn5/3q2p1/pN4P1/2K5/2R3N1 b - - 1 53", "b3k3/8/5P2/3P4/1Q1PP2P/5K2/8/8 w - - 1 70", "5br1/4p3/2R1Pk2/5P2/5N1p/4nn1p/2B5/7K b - - 1 68", "r3k2r/p2np1bp/1p2b3/1Pp3PP/4P1n1/N2Q4/P2BN2q/3RKBR1 b k - 0 23", "4k2r/4bn2/Q2p4/PP2n3/8/3P2K1/3q4/6R1 b - - 1 37", "rn2b2r/1p1kn1p1/1Bq4p/p2p1p2/P6P/RP3PP1/4PQ2/1N2KB1R b - - 3 23", "rnb4r/ppqp1pb1/3k3n/2pPp1BR/2B1P1P1/NP3Q2/PKP2PP1/5RN1 w - - 13 18", "2k5/p6r/p1pQp3/P1P3p1/3P2p1/1R6/4N3/1K2b3 w - - 5 51", "rk6/2R1pr2/p4q1p/8/3n1pP1/3R4/3N1K2/q3N2Q w - - 20 63", "2k5/6rn/p2b4/R2b1p1p/7P/2N2P2/8/3R3K b - - 5 71", "6k1/p7/np4q1/2np3R/P1p4p/P1P2p2/5P1K/2R5 b - - 4 35", "8/5k2/8/p3p3/bq2P2Q/2r4P/P5r1/RB2K3 b - - 2 46", "2k5/n1p3R1/8/q7/8/b3P2P/4K1Q1/8 w - - 10 39", "2rk2n1/p2r4/3P4/P6p/1B3R2/R7/P1b1N3/5K2 w - - 6 35", "r3qb1r/p7/2b1pp1p/2p1k1B1/N3P3/PP1Q1P2/2R1KP1R/4n3 w - - 1 31", "4k1r1/6pp/1p6/3b1qB1/1Q1Pn1pP/1P4P1/4P2R/3K4 w - - 3 45", "rn4kr/p2p3p/b5pP/1pp2p2/4P3/P1p2P1B/P3K3/R1B3q1 b - - 0 19", "3rkb2/3qp3/3pp3/p6P/P2PQ1n1/4P1P1/2PB4/4K1R1 w - - 0 38", "8/8/3kp3/5pNn/Pp1qpPp1/8/2r5/R3KQ2 b - - 5 45", "r2k3r/8/2q5/p6P/Pn3NR1/1P2QP1P/8/RK6 b - - 2 42", "4k3/4b3/8/1bn2KP1/7q/4N2P/8/3B4 b - - 5 57", "r6k/8/p2Pp3/1Bp5/1b1P3P/1Q6/6qN/3K4 b - - 0 54", "2r1k3/8/2P3rp/p1Q5/3N1RP1/8/PP4K1/RNBq4 w - a6 0 35", "5r2/2p5/6p1/2N1Pk2/pp1n4/1P6/3B1KR1/8 w - - 2 43", "6r1/6b1/1n3p2/1p1k1N2/pP1P2P1/P1R5/4R2N/2BK4 w - - 1 56", "2k2r2/r6p/1p5K/p1p2P2/Q1p1q3/P7/1P2nR2/3R1B2 b - - 0 34", "1R6/4k3/1n1r1p2/5P2/q7/b7/PB6/5K1Q w - - 4 41", "6Q1/Q7/8/KN3r1k/P7/2B5/8/8 w - - 5 77"], "m2": ["7b/8/5k2/7R/8/6K1/1r2p3/5q2 b - - 0 74", "2k5/4B3/8/7p/4P3/p4r2/4N2Q/1R2KB2 w - h6 0 60", "b3k3/8/8/2PP1R1n/r3N2P/5p2/2K5/6Q1 w - - 1 47", "1q2k3/8/1bpr3r/p1p2Pp1/P1P4p/3PKRpP/3Q4/7R b - - 34 58", "4r3/1k6/3Bp2q/2Rp1p1p/2P2PpP/6R1/6P1/5KQ1 w - - 1 69", "5bk1/r1p5/2b5/2p2N1R/8/1p2K3/8/5B2 w - - 10 52", "2k5/8/3qbn2/2p2p2/1p6/1r2P3/4R2Q/K4N2 b - - 17 70", "4k3/3n4/1p6/1P4p1/8/3K4/r5q1/8 b - - 2 56", "r1k5/1n3K2/q2p1b1r/ppp1p2p/P1P1Q1nP/BP1P1NP1/1R3P2/1B4R1 b - - 4 44", "r1q2k2/3n4/4pP2/Ppp5/6Q1/8/8/1nK1NR2 w - - 0 44", "k2br3/4n1p1/8/5n2/2B5/7K/7R/1R6 w - - 13 46", "4kb1r/4pppp/5n2/8/3Q3P/4P3/4K1P1/q1q3NR b k - 1 20", "6k1/2r2N2/5K1B/8/p7/7R/8/8 w - - 10 79", "1r4kr/2pp3p/n6P/1p1bq3/pP4pR/P1P1p1P1/4N1B1/R3KQ2 w - - 0 23", "4br2/8/8/2kp1pNp/3p3P/b3qP1B/Q7/3KR3 b - - 13 41", "4k1n1/4b3/8/p1p2pP1/PP4p1/N1Pr1q2/3N3Q/R1B1K3 b - - 2 28"]};
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function ic(n) { return U().ic(n); }
  function tk() { return U().todayKey(); }
  function confetti(n) { if (F.cool) F.cool.confetti(n); }
  function ch() {
    var st = S();
    if (!st.chess || typeof st.chess !== 'object') st.chess = {};
    var c = st.chess;
    c.games = Array.isArray(c.games) ? c.games : [];
    c.ratings = Array.isArray(c.ratings) ? c.ratings : [];
    c.solved = c.solved && typeof c.solved === 'object' ? c.solved : {};
    c.pzDays = c.pzDays && typeof c.pzDays === 'object' ? c.pzDays : {};
    c.lessons = c.lessons && typeof c.lessons === 'object' ? c.lessons : {};
    c.plan = c.plan && typeof c.plan === 'object' ? c.plan : {};
    c.coordsBest = c.coordsBest || 0;
    c.tab = c.tab || 'play';
    return c;
  }

  var GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var PNAME = { k: 'מלך', q: 'מלכה', r: 'צריח', b: 'רץ', n: 'פרש', p: 'רגלי' };

  /* ================= board component ================= */
  var THEMES = [['green', 'ירוק'], ['brown', 'עץ'], ['blue', 'כחול'], ['gray', 'אפור']];
  // opts: { s, flip, sel, targets[], last{from,to}, hint{from,to}, bad{from,to}, wrong, coords }
  function boardHtml(o) {
    var out = '', ck = X.inCheck(o.s) ? o.s.b.indexOf(o.s.turn === 'w' ? 'K' : 'k') : -1;
    for (var v = 0; v < 64; v++) {
      var i = o.flip ? 63 - v : v, r = i >> 3, f = i & 7, p = o.s.b[i];
      var cls = 'cb-sq ' + ((r + f) % 2 ? 'dk' : 'lt');
      if (o.last && (o.last.from === i || o.last.to === i)) cls += ' last';
      if (o.sel === i) cls += ' sel';
      if (o.hint && (o.hint.from === i || o.hint.to === i)) cls += ' hint';
      if (o.bad && (o.bad.from === i || o.bad.to === i)) cls += ' bad';
      if (ck === i) cls += ' chk';
      var tgt = o.targets && o.targets.indexOf(i) >= 0;
      if (tgt) cls += p ? ' cap' : ' mv';
      var lbl = '';
      if (o.coords !== false) {
        if ((o.flip ? f === 7 : f === 0)) lbl += '<span class="cb-rk">' + (8 - r) + '</span>';
        if ((o.flip ? r === 0 : r === 7)) lbl += '<span class="cb-fl">' + 'abcdefgh'[f] + '</span>';
      }
      out += '<button type="button" class="' + cls + '" data-sq="' + i + '" aria-label="' + X.sqName(i) + (p ? ' ' + (X.color(p) === 'w' ? 'לבן' : 'שחור') + ' ' + PNAME[p.toLowerCase()] : '') + '">' + lbl + (p ? '<span class="cb-pc ' + X.color(p) + '">' + GLYPH[p.toLowerCase()] + '︎</span>' : '') + '</button>';
    }
    return '<div class="cb-board th-' + (ch().theme || 'green') + (o.wrong ? ' wrong' : '') + '" dir="ltr">' + out + '</div>';
  }
  /* sounds: tiny Web Audio clicks, no files */
  var AC = null;
  function sfx(kind) {
    if (ch().sound === false) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      var f = { move: 520, capture: 300, check: 880, end: 660, wrong: 160, good: 990 }[kind] || 520;
      o.type = kind === 'wrong' ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(f, t);
      if (kind === 'capture') o.frequency.exponentialRampToValueAtTime(180, t + .09);
      if (kind === 'good' || kind === 'end') o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .15);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + (kind === 'end' || kind === 'good' ? .3 : .12));
      o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .35);
    } catch (e) {}
  }
  function moveSound(s, m) { var n = X.make(s, m), st = X.status(n); sfx(st === 'mate' ? 'end' : X.inCheck(n) ? 'check' : (s.b[m.to] || m.ep) ? 'capture' : 'move'); }
  // interactive board: tap a piece then a square, or drag it (mouse or finger)
  function mountBoard(host, cfg) {
    // cfg: { getState(), canMove(color), onMove(move), flip(), extra() }
    var sel = -1, drag = null;
    function paint(extra) {
      var s = cfg.getState(), targets = [];
      if (sel >= 0) targets = X.legal(s).filter(function (m) { return m.from === sel; }).map(function (m) { return m.to; });
      var o = Object.assign({ s: s, flip: cfg.flip(), sel: sel, targets: targets }, cfg.extra ? cfg.extra() : {}, extra || {});
      host.innerHTML = boardHtml(o);
    }
    function attempt(from, to) {
      var s = cfg.getState(), ms = X.legal(s).filter(function (m) { return m.from === from && m.to === to; });
      if (!ms.length) return false;
      sel = -1;
      if (ms.length > 1) { paint(); pickPromo(X.color(s.b[from]), function (pp) { var m = ms.filter(function (x) { return x.promo === pp; })[0]; moveSound(s, m); cfg.onMove(m); }); return true; }
      moveSound(s, ms[0]); cfg.onMove(ms[0]); return true;
    }
    function tap(i) {
      var s = cfg.getState(); if (!cfg.canMove(s.turn)) return;
      if (sel >= 0 && attempt(sel, i)) return;
      var p = s.b[i];
      sel = p && X.color(p) === s.turn && sel !== i ? i : -1;
      paint();
    }
    function sqAt(x, y) { var el = document.elementFromPoint(x, y); el = el && el.closest ? el.closest('[data-sq]') : null; return el && host.contains(el) ? +el.dataset.sq : -1; }
    host.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-sq]'); if (!b || (e.button && e.button !== 0)) return;
      var i = +b.dataset.sq, s = cfg.getState(), p = s.b[i];
      drag = { i: i, x: e.clientX, y: e.clientY, on: false, piece: p && X.color(p) === s.turn && cfg.canMove(s.turn) ? b.querySelector('.cb-pc') : null, ghost: null, id: e.pointerId };
    });
    host.addEventListener('pointermove', function (e) {
      if (!drag || !drag.piece || e.pointerId !== drag.id) return;
      if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!drag.on) {
        drag.on = true; sel = drag.i; paint();
        var src = host.querySelector('[data-sq="' + drag.i + '"] .cb-pc'); if (!src) { drag = null; return; }
        var sz = host.querySelector('.cb-sq').getBoundingClientRect().width;
        drag.ghost = src.cloneNode(true); drag.ghost.classList.add('cb-ghost'); drag.ghost.style.fontSize = (sz * .9) + 'px';
        document.body.appendChild(drag.ghost); src.style.opacity = '.3';
        try { host.setPointerCapture(e.pointerId); } catch (err) {}
      }
      drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
    });
    function endDrag(e, cancel) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.ghost) d.ghost.remove();
      if (d.on) { var to = cancel ? -1 : sqAt(e.clientX, e.clientY); if (to < 0 || to === d.i || !attempt(d.i, to)) { if (to !== d.i) sel = -1; paint(); } return; }
      if (!cancel) tap(d.i);
    }
    host.addEventListener('pointerup', function (e) { endDrag(e, false); });
    host.addEventListener('pointercancel', function (e) { endDrag(e, true); });
    return { paint: paint, clear: function () { sel = -1; } };
  }
  function pickPromo(c, cb) {
    var m = U().openModal('<h3>הכתרה: למה להפוך את הרגלי?</h3><div class="cb-promo">' + ['q', 'r', 'b', 'n'].map(function (p) { return '<button class="cb-promo-b" data-pp="' + p + '"><span class="cb-pc ' + c + '">' + GLYPH[p] + '︎</span><small>' + PNAME[p] + '</small></button>'; }).join('') + '</div>', { noFocus: true });
    U().on(m, '[data-pp]', 'click', function (b) { api().closeModal(); cb(b.dataset.pp); });
  }
  function sideHe(c) { return c === 'w' ? 'לבן' : 'שחור'; }
  var VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  // captured pieces + material balance, from the board alone
  function material(s) {
    var start = { P: 8, N: 2, B: 2, R: 2, Q: 1, p: 8, n: 2, b: 2, r: 2, q: 1 }, cnt = {}, sum = 0;
    s.b.forEach(function (p) { if (p) { cnt[p] = (cnt[p] || 0) + 1; sum += (X.color(p) === 'w' ? 1 : -1) * VAL[p.toLowerCase()]; } });
    var lost = { w: [], b: [] };
    'QRBNP'.split('').forEach(function (P) { var k = Math.max(0, start[P] - (cnt[P] || 0)), kb = Math.max(0, start[P.toLowerCase()] - (cnt[P.toLowerCase()] || 0)); for (var i = 0; i < k; i++) lost.w.push(P.toLowerCase()); for (var j = 0; j < kb; j++) lost.b.push(P.toLowerCase()); });
    return { lost: lost, diff: sum };
  }
  // pieces `by` has taken (= the other side's lost pieces)
  function capsHtml(s, by) {
    var m = material(s), taken = m.lost[by === 'w' ? 'b' : 'w'], adv = by === 'w' ? m.diff : -m.diff;
    return '<div class="cb-caps">' + taken.map(function (p) { return '<span class="cb-pc ' + (by === 'w' ? 'b' : 'w') + '">' + GLYPH[p] + '︎</span>'; }).join('') + (adv > 0 ? '<b class="num">+' + adv + '</b>' : '') + '</div>';
  }
  function winPct(cp) { return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1); }
  function clampCp(v) { return v > 90000 ? 2000 : v < -90000 ? -2000 : Math.max(-1500, Math.min(1500, v)); }
  function evalBarHtml(cpWhite, mateTxt) {
    var pct = Math.round(winPct(cpWhite));
    return '<div class="cb-eval" title="מד יתרון (הערכה של המנוע)"><span style="width:' + pct + '%"></span><b dir="ltr">' + (mateTxt || ((cpWhite >= 0 ? '+' : '') + (cpWhite / 100).toFixed(1))) + '</b></div>';
  }

  /* ================= play vs computer ================= */
  var LEVELS = [[1, 'מתחיל'], [2, 'בינוני'], [3, 'חזק']];
  function game() {
    var c = ch();
    if (!c.cur || !c.cur.start) c.cur = { start: X.START, moves: [], level: 1, me: 'w', over: null, id: api().uid() };
    return c.cur;
  }
  function findMove(s, u) { return X.legal(s).filter(function (m) { return X.uci(m) === u; })[0]; }
  function stateAt(start, moves, ply) { var s = X.parseFEN(start); for (var i = 0; i < ply; i++) s = X.make(s, findMove(s, moves[i])); return s; }
  function gameState(g) { return stateAt(g.start, g.moves, g.moves.length); }
  function sansOf(start, moves) { var s = X.parseFEN(start), out = []; moves.forEach(function (u) { var m = findMove(s, u); out.push(X.san(s, m)); s = X.make(s, m); }); return out; }
  function repetition(g) {
    var s = X.parseFEN(g.start), seen = {}, key = function (x) { return X.toFEN(x).split(' ').slice(0, 4).join(' '); };
    seen[key(s)] = 1;
    for (var i = 0; i < g.moves.length; i++) { s = X.make(s, findMove(s, g.moves[i])); var k = key(s); seen[k] = (seen[k] || 0) + 1; if (seen[k] >= 3) return true; }
    return false;
  }
  function endText(st, s, g) {
    if (st === 'resign') return 'נכנעת. ' + sideHe(g.me === 'w' ? 'b' : 'w') + ' ניצח';
    if (st === 'mate') return 'מט! ' + sideHe(s.turn === 'w' ? 'b' : 'w') + ' ניצח';
    return { stalemate: 'פט: תיקו (אין מסעים חוקיים)', insufficient: 'תיקו: אין מספיק כלים למט', fifty: 'תיקו: חוק 50 המסעים', repetition: 'תיקו: חזרה משולשת' }[st] || '';
  }
  function finishGame(g, st, s) {
    if (g.over) return;
    var res = st === 'resign' ? 'loss' : st === 'mate' ? (s.turn === g.me ? 'loss' : 'win') : 'draw';
    g.over = res; g.endReason = st;
    var c = ch();
    c.games = c.games.filter(function (x) { return x.id !== g.id; });
    c.games.unshift({ id: g.id, date: tk(), result: res, opp: 'מחשב · ' + LEVELS[g.level - 1][1], platform: 'מסלול', moves: g.moves.slice(), start: g.start, me: g.me, note: '' });
    var xp = res === 'win' ? 25 : 10;
    if (api().grantXPOnce('chessgame:' + g.id, xp, 'chess', { label: 'משחק שחמט' })) api().flushXP();
    if (res === 'win') confetti(140);
    sfx('end'); save();
  }
  var playUI = { hint: null, thinking: false, view: null, evalTxt: null, evalCp: 0, evalFor: '' };
  function gameStatus(g, s) {
    if (g.over && g.endReason === 'resign') return 'resign';
    var st = X.status(s);
    if (st !== 'mate' && st !== 'stalemate' && st !== 'insufficient' && st !== 'fifty' && repetition(g)) st = 'repetition';
    return st;
  }
  function renderPlay(box) {
    var c = ch(), g = game(), live = gameState(g), st = gameStatus(g, live);
    var ended = /mate|stalemate|insufficient|fifty|repetition|resign/.test(st) && st !== 'check';
    if (ended && !g.over) finishGame(g, st, live);
    var viewing = playUI.view != null && playUI.view < g.moves.length;
    if (!viewing) playUI.view = null;
    var ply = viewing ? playUI.view : g.moves.length, s = viewing ? stateAt(g.start, g.moves, ply) : live;
    var sans = sansOf(g.start, g.moves), list = '';
    for (var i = 0; i < sans.length; i++) list += (i % 2 === 0 ? '<b class="num cb-no">' + (i / 2 + 1) + '.</b>' : '') + '<button class="cb-mvb' + (i === ply - 1 ? ' now' : '') + '" data-ply="' + (i + 1) + '">' + sans[i] + '</button>';
    var opp = g.me === 'w' ? 'b' : 'w';
    var statusLine = viewing ? '👀 צופה במסע ' + Math.ceil(ply / 2) + ' · <button class="cb-link" id="pl-live">חזרה למשחק</button>'
      : ended ? '<b>' + endText(st, live, g) + '</b>' : playUI.thinking ? 'המחשב חושב…' : live.turn === g.me ? 'תורך (' + sideHe(g.me) + ')' + (st === 'check' ? ' · <b>שח!</b>' : '') : 'תור המחשב';
    box.innerHTML = '<div class="cb-layout"><div class="cb-wrap">' +
      (c.evalBar ? '<div id="pl-eval">' + evalBarHtml(playUI.evalFor === X.toFEN(s) ? playUI.evalCp : 0, playUI.evalFor === X.toFEN(s) ? playUI.evalTxt : '…') + '</div>' : '') +
      capsHtml(s, opp) + '<div id="pl-board"></div>' + capsHtml(s, g.me) +
      '<div class="cb-nav"><button class="fx-mini" data-nav="first" aria-label="להתחלה">⏮</button><button class="fx-mini" data-nav="prev" aria-label="מסע קודם">◀</button><button class="fx-mini" data-nav="next" aria-label="מסע הבא">▶</button><button class="fx-mini" data-nav="last" aria-label="למסע האחרון">⏭</button></div></div>' +
      '<div class="cb-side"><div class="cb-status" aria-live="polite">' + statusLine + '</div>' +
      '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" id="pl-new">' + ic('plus') + 'משחק חדש</button>' +
        (ended ? '<button class="btn btn-primary btn-sm" id="pl-analyze">🔍 נתח את המשחק</button>' : '<button class="btn btn-ghost btn-sm" id="pl-hint"' + (viewing || live.turn !== g.me ? ' disabled' : '') + '>💡 רמז</button>') +
        '<button class="btn btn-ghost btn-sm" id="pl-undo"' + (g.moves.length && !playUI.thinking ? '' : ' disabled') + '>↶ חזור מסע</button>' +
        (!ended && g.moves.length >= 2 ? '<button class="btn btn-ghost btn-sm" id="pl-resign">🏳 כניעה</button>' : '') + '</div>' +
      '<div class="page-sub">רמה: <b>' + LEVELS[g.level - 1][1] + '</b> · אתה משחק ב' + sideHe(g.me) + '</div>' +
      '<div class="cb-moves">' + (list || '<span class="page-sub">המסעים יופיעו כאן. אפשר לגרור כלי או ללחוץ עליו ואז על המשבצת.</span>') + '</div>' +
      (ended ? '<div class="fx-tip">' + (g.over === 'win' ? '🏆 ניצחון! +25 XP. כדאי לנתח גם ניצחונות: אולי היה מט מהיר יותר.' : g.over === 'loss' ? 'הפסד הוא שיעור. לחץ "נתח את המשחק" כדי לראות בדיוק איפה זה התהפך.' : '🤝 תיקו. +10 XP') + '</div>' : '') +
      '<details class="fn-rules"><summary>⚙️ הגדרות לוח</summary><div class="cs-set">' +
        '<label class="fx-pick"><input type="checkbox" id="pl-evalbar"' + (c.evalBar ? ' checked' : '') + '><span>מד יתרון (הערכת המנוע)</span></label>' +
        '<label class="fx-pick"><input type="checkbox" id="pl-sound"' + (c.sound !== false ? ' checked' : '') + '><span>צלילים</span></label>' +
        '<div class="cl-chips">' + THEMES.map(function (t) { return '<button class="cl-chip' + ((c.theme || 'green') === t[0] ? ' on' : '') + '" data-theme="' + t[0] + '"><i class="cs-sw th-' + t[0] + '"></i>' + t[1] + '</button>'; }).join('') + '</div></div></details>' +
      '</div></div>';
    var ctl = mountBoard(box.querySelector('#pl-board'), {
      getState: function () { return s; },
      canMove: function (turn) { return !viewing && !g.over && !playUI.thinking && turn === g.me; },
      flip: function () { return g.me === 'b'; },
      extra: function () { var u = ply ? g.moves[ply - 1] : null; return { last: u ? { from: X.sqIndex(u.slice(0, 2)), to: X.sqIndex(u.slice(2, 4)) } : null, hint: viewing ? null : playUI.hint }; },
      onMove: function (m) { playUI.hint = null; g.moves.push(X.uci(m)); save(); renderPlay(box); computerTurn(box); }
    });
    ctl.paint();
    var q = function (id, fn) { var e = box.querySelector(id); if (e) e.addEventListener('click', fn); };
    q('#pl-new', function () { newGameDialog(function () { playUI.view = null; renderPlay(box); computerTurn(box); }); });
    q('#pl-live', function () { playUI.view = null; renderPlay(box); });
    q('#pl-undo', function () {
      if (g.over) { g.over = null; g.endReason = null; } // undoing out of a finished game reopens it (the logged result stays)
      g.moves.pop(); if (g.moves.length && gameState(g).turn !== g.me) g.moves.pop();
      playUI.hint = null; playUI.view = null; save(); renderPlay(box);
    });
    q('#pl-hint', function () { var m = X.bestMove(gameState(g), 3, function () { return 0; }); if (m) { playUI.hint = { from: m.from, to: m.to }; renderPlay(box); } });
    q('#pl-resign', function () { api().openConfirmModal('להיכנע במשחק הזה?', function () { g.endReason = 'resign'; finishGame(g, 'resign', live); renderPlay(box); }); });
    q('#pl-analyze', function () { var rec = ch().games.filter(function (x) { return x.id === g.id; })[0] || { id: g.id, start: g.start, moves: g.moves, me: g.me, opp: 'מחשב', result: g.over }; openReview(rec); });
    U().on(box, '[data-ply]', 'click', function (b) { playUI.view = +b.dataset.ply; renderPlay(box); });
    U().on(box, '[data-nav]', 'click', function (b) {
      var n = g.moves.length, cur = playUI.view == null ? n : playUI.view;
      cur = { first: 0, prev: Math.max(0, cur - 1), next: Math.min(n, cur + 1), last: n }[b.dataset.nav];
      playUI.view = cur >= n ? null : cur; renderPlay(box);
    });
    var eb = box.querySelector('#pl-evalbar'); eb.addEventListener('change', function () { c.evalBar = eb.checked; save(); renderPlay(box); });
    var sb = box.querySelector('#pl-sound'); sb.addEventListener('change', function () { c.sound = sb.checked; save(); });
    U().on(box, '[data-theme]', 'click', function (b) { c.theme = b.dataset.theme; save(); renderPlay(box); });
    if (c.evalBar && playUI.evalFor !== X.toFEN(s)) {
      var fen = X.toFEN(s);
      setTimeout(function () {
        if (!document.body.contains(box)) return;
        var sc = X.scoreMoves(s, 2), v, txt = null;
        if (!sc.length) { var stt = X.status(s); v = stt === 'mate' ? (s.turn === 'w' ? -2000 : 2000) : 0; if (stt === 'mate') txt = 'מט'; }
        else { v = sc[0].v; if (Math.abs(v) > 90000) txt = 'מט'; v = clampCp(v) * (s.turn === 'w' ? 1 : -1); }
        playUI.evalCp = v; playUI.evalTxt = txt; playUI.evalFor = fen;
        var host = box.querySelector('#pl-eval'); if (host) host.innerHTML = evalBarHtml(v, txt);
      }, 30);
    }
  }
  function computerTurn(box) {
    var g = game(), s = gameState(g);
    if (g.over || s.turn === g.me || /mate|stalemate|insufficient|fifty/.test(X.status(s)) || repetition(g)) return;
    playUI.thinking = true; renderPlay(box);
    setTimeout(function () {
      var s2 = gameState(g), m = X.bestMove(s2, g.level);
      playUI.thinking = false;
      if (m && game() === g && !g.over) { moveSound(s2, m); g.moves.push(X.uci(m)); save(); }
      if (document.body.contains(box)) renderPlay(box);
    }, 250);
  }
  function newGameDialog(after) {
    var c = ch(), prev = c.cur || {}, lvl = prev.level || 1, me = prev.me || 'w';
    var m = U().openModal('<h3>♟ משחק חדש נגד המחשב</h3><div class="field"><label>רמה</label><div class="cl-chips">' + LEVELS.map(function (l) { return '<button type="button" class="cl-chip' + (l[0] === lvl ? ' on' : '') + '" data-lvl="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>אני משחק ב</label><div class="cl-chips"><button type="button" class="cl-chip' + (me === 'w' ? ' on' : '') + '" data-me="w">⚪ לבן</button><button type="button" class="cl-chip' + (me === 'b' ? ' on' : '') + '" data-me="b">⚫ שחור</button><button type="button" class="cl-chip" data-me="r">🎲 אקראי</button></div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="ng-go">התחל</button><button class="btn btn-ghost" id="ng-x" aria-label="ביטול">' + ic('x') + '</button></div>', { noFocus: true });
    U().on(m, '[data-lvl]', 'click', function (b) { lvl = +b.dataset.lvl; m.querySelectorAll('[data-lvl]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    U().on(m, '[data-me]', 'click', function (b) { me = b.dataset.me; m.querySelectorAll('[data-me]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#ng-x').addEventListener('click', api().closeModal);
    m.querySelector('#ng-go').addEventListener('click', function () { var side = me === 'r' ? (Math.random() < .5 ? 'w' : 'b') : me; c.cur = { start: X.START, moves: [], level: lvl, me: side, over: null, id: api().uid() }; playUI.hint = null; playUI.view = null; save(); api().closeModal(); after(); });
  }

  /* ================= puzzles ================= */
  var pz = { kind: 'm1', idx: null, s: null, stage: 0, wrong: false, hint: null, done: false, last: null, msg: '' };
  function pzList() { return pz.kind === 'm1' ? PZ.m1 : PZ.m2; }
  function pzKey(kind, i) { return kind + ':' + i; }
  function pickPuzzle(kind, i) {
    var c = ch(); pz.kind = kind;
    var list = pzList();
    if (i == null) { var un = []; list.forEach(function (_, j) { if (!c.solved[pzKey(kind, j)]) un.push(j); }); i = un.length ? un[0] : Math.floor(Math.random() * list.length); }
    pz.idx = i; pz.s = X.parseFEN(list[i]); pz.stage = 0; pz.wrong = false; pz.hint = null; pz.done = false; pz.last = null; pz.msg = '';
  }
  function pzStreak() { var d = ch().pzDays, k = tk(), n = 0; if (!d[k]) k = C.addDays(k, -1); while (d[k]) { n++; k = C.addDays(k, -1); } return n; }
  function pzHead() { return '<div class="cl-chips" style="margin-bottom:8px;"><button class="cl-chip' + (pz.kind === 'm1' ? ' on' : '') + '" data-pk="m1">מט ב-1</button><button class="cl-chip' + (pz.kind === 'm2' ? ' on' : '') + '" data-pk="m2">מט ב-2</button><button class="cl-chip' + (pz.kind === 'rush' ? ' on' : '') + '" data-pk="rush">⚡ Rush</button></div>'; }
  function wireHead(box) { U().on(box, '[data-pk]', 'click', function (b) { if (rush.on && b.dataset.pk !== 'rush') stopRush(null); if (b.dataset.pk === 'rush') { pz.kind = 'rush'; } else pickPuzzle(b.dataset.pk); renderPuzzles(box); }); }
  function renderPuzzles(box) {
    var c = ch();
    if (pz.kind === 'rush') return renderRush(box, pzHead());
    if (pz.idx == null) pickPuzzle(pz.kind);
    var list = pzList(), solvedN = list.filter(function (_, j) { return c.solved[pzKey(pz.kind, j)]; }).length, me = X.parseFEN(list[pz.idx]).turn;
    box.innerHTML = pzHead() + '<div class="fx-row-between" style="flex-wrap:wrap;gap:8px;"><div></div>' +
      '<div class="page-sub">פתרת <b class="num">' + solvedN + '/' + list.length + '</b> · 🔥 רצף ' + pzStreak() + ' ימים · היום ' + (c.pzDays[tk()] || 0) + '</div></div>' +
      '<div class="cb-layout" style="margin-top:10px;"><div class="cb-wrap" id="pz-board"></div><div class="cb-side">' +
      '<div class="cb-status" aria-live="polite">' + (pz.done ? '✅ <b>פתרת!</b>' : (pz.msg || ('<b>' + sideHe(me) + '</b> משחק. מצא ' + (pz.kind === 'm1' ? 'מט במסע אחד' : (pz.stage ? 'את המט עכשיו!' : 'מט בשני מסעים')) + '.'))) + '</div>' +
      '<div class="page-sub">פאזל <span class="num">' + (pz.idx + 1) + '</span> מתוך <span class="num">' + list.length + '</span>' + (c.solved[pzKey(pz.kind, pz.idx)] ? ' · נפתר בעבר ✓' : '') + '</div>' +
      '<div class="fx-btn-row">' + (pz.done ? '<button class="btn btn-primary btn-sm" id="pz-next">הבא ←</button>' : '<button class="btn btn-ghost btn-sm" id="pz-hint">💡 רמז</button><button class="btn btn-ghost btn-sm" id="pz-sol">הצג פתרון</button>') + '<button class="btn btn-ghost btn-sm" id="pz-reset">↺ מההתחלה</button>' + (pz.done ? '' : '<button class="btn btn-ghost btn-sm" id="pz-skip">דלג</button>') + '</div>' +
      '<details class="fn-rules"><summary>איך מוצאים מט?</summary>בדוק קודם את כל ה<b>שחים</b> (Checks), אחר כך <b>הכאות</b> (Captures), ואז <b>איומים</b>. לכל שח שאל: לאן המלך יכול לברוח? מי יכול לחסום או להכות?</details>' +
      '</div></div>';
    var ctl = mountBoard(box.querySelector('#pz-board'), {
      getState: function () { return pz.s; },
      canMove: function (turn) { return !pz.done && turn === me; },
      flip: function () { return me === 'b'; },
      extra: function () { return { last: pz.last, hint: pz.hint, wrong: pz.wrong }; },
      onMove: function (m) { tryPuzzleMove(m, box); }
    });
    ctl.paint();
    wireHead(box);
    var q = function (id, fn) { var e = box.querySelector(id); if (e) e.addEventListener('click', fn); };
    q('#pz-next', function () { var n = (pz.idx + 1) % pzList().length; var c2 = ch(), list2 = pzList(); for (var j = 0; j < list2.length; j++) { var k = (pz.idx + 1 + j) % list2.length; if (!c2.solved[pzKey(pz.kind, k)]) { n = k; break; } } pickPuzzle(pz.kind, n); renderPuzzles(box); });
    q('#pz-skip', function () { pickPuzzle(pz.kind, (pz.idx + 1) % pzList().length); renderPuzzles(box); });
    q('#pz-reset', function () { pickPuzzle(pz.kind, pz.idx); renderPuzzles(box); });
    q('#pz-hint', function () { var m = solutionMove(); if (m) { pz.hint = { from: m.from, to: -1 }; pz.msg = '💡 הכלי המסומן הוא זה שזז. איזה שח הוא נותן?'; renderPuzzles(box); } });
    q('#pz-sol', function () { var m = solutionMove(); if (m) { pz.hint = { from: m.from, to: m.to }; pz.msg = 'הפתרון: <b dir="ltr">' + X.san(pz.s, m) + '</b>. נסה לשחק אותו.'; renderPuzzles(box); } });
  }
  function solutionMove() {
    var s = pz.s, l = X.legal(s);
    if (pz.kind === 'm1' || pz.stage === 1) return l.filter(function (m) { return X.isMateAfter(s, m); })[0];
    return l.filter(function (m) { return X.forcesMateIn2(s, m); })[0];
  }
  function tryPuzzleMove(m, box) {
    var s = pz.s, ok = (pz.kind === 'm1' || pz.stage === 1) ? X.isMateAfter(s, m) : (X.forcesMateIn2(s, m) && !X.isMateAfter(s, m)) || X.isMateAfter(s, m);
    if (!ok) {
      sfx('wrong'); pz.wrong = true; pz.msg = '❌ זה לא מט' + (pz.kind === 'm2' && pz.stage === 0 ? ' בכפייה' : '') + '. נסה מסע אחר.';
      renderPuzzles(box); setTimeout(function () { pz.wrong = false; }, 500); return;
    }
    pz.wrong = false; pz.hint = null; pz.last = { from: m.from, to: m.to }; pz.s = X.make(s, m);
    if (X.status(pz.s) === 'mate') return solved(box);
    // mate in 2: the defender answers with its most stubborn reply, then you mate
    pz.stage = 1; pz.msg = 'מסע טוב! היריב עונה…'; renderPuzzles(box);
    setTimeout(function () {
      var r = X.bestMove(pz.s, 2, function () { return 0; });
      if (r) { pz.last = { from: r.from, to: r.to }; pz.s = X.make(pz.s, r); }
      pz.msg = 'עכשיו: <b>מט!</b>'; renderPuzzles(box);
    }, 600);
  }
  function solved(box) {
    var c = ch(), key = pzKey(pz.kind, pz.idx), first = !c.solved[key];
    pz.done = true; c.solved[key] = tk(); c.pzDays[tk()] = (c.pzDays[tk()] || 0) + (first ? 1 : 0);
    save(); sfx('good');
    confetti(70);
    if (first && api().grantXPOnce('chesspz:' + key, pz.kind === 'm1' ? 5 : 12, 'chess', { label: 'פאזל שחמט' })) api().flushXP();
    renderPuzzles(box);
  }

  /* ================= openings ================= */
  var OPENINGS = [
    { id: 'italian', name: 'הפתיחה האיטלקית', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4', idea: 'פיתוח מהיר, הרץ מכוון ל-f7 (הנקודה החלשה של שחור), ו-c3+d4 בונים מרכז חזק.', tips: ['הצרח מוקדם (O-O) כדי לשמור על המלך', 'אל תוציא את המלכה מוקדם מדי', 'אחרי d4 תפתח את הרץ השני ותחבר צריחים'] },
    { id: 'ruy', name: 'הספרדית (רוי לופז)', side: 'w', line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7', idea: 'לחץ על הפרש ב-c6 שמגן על e5. פתיחה קלאסית עם תוכנית ארוכת טווח.', tips: ['Re1 ו-c3 ואחר כך d4', 'הרץ נסוג ל-a4 ול-b3 ונשאר על האלכסון', 'סבלנות: זו פתיחה של לחץ, לא של התקפה מהירה'] },
    { id: 'london', name: 'מערך לונדון', side: 'w', line: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6', idea: 'מערך פשוט שמשחקים כמעט נגד הכל: רץ ל-f4, פירמידה של רגלים c3-d4-e3.', tips: ['Bd3, Nbd2 והצרחה', 'אם שחור מעלה ...Bd6, אפשר להחליף או לשמור עם Bg3', 'מעולה כדי להתחיל: מעט תאוריה'] },
    { id: 'qg', name: 'גמביט המלכה', side: 'w', line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7', idea: 'מציעים רגלי ב-c4 כדי למשוך את רגלי d5 מהמרכז. אם שחור לוקח, לבן מקבל מרכז גדול.', tips: ['זה לא באמת הקרבה: את הרגלי בדרך כלל מחזירים', 'e3, Nf3, Bd3 והצרחה', 'הלחץ על d5 הוא כל הסיפור'] },
    { id: 'sicilian', name: 'הסיציליאנית', side: 'b', line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', idea: 'שחור נלחם על המרכז מהצד (c5) ומקבל משחק לא מאוזן עם סיכויים לנצח.', tips: ['...a6 (נאידורף) מונע Nb5 ו-Bb5', 'שחור תוקף באגף המלכה, לבן בדרך כלל באגף המלך', 'הרבה תאוריה: למד את הרעיונות לפני המסעים'] },
    { id: 'french', name: 'הצרפתית', side: 'b', line: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7', idea: 'הגנה סולידית: שחור מאתגר את e4 עם d5, ונבנית שרשרת רגלים.', tips: ['הרץ הלבן של שחור (c8) הוא הבעיה: תכנן איך לשחרר אותו', 'הלחץ ...c5 על בסיס השרשרת', 'מבנה יציב, טוב למי שאוהב משחק מתון'] },
    { id: 'caro', name: 'קארו-קאן', side: 'b', line: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5', idea: 'כמו הצרפתית אבל הרץ של c8 יוצא לפני ...e6. סולידי מאוד.', tips: ['אחרי Bf5 ממשיכים ...e6, ...Nd7, ...Ngf6', 'מבנה רגלים בריא, מעט חולשות', 'בחירה טובה נגד שחקנים תוקפניים'] },
    { id: 'kid', name: 'הודית המלך', side: 'b', line: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O', idea: 'שחור נותן ללבן את המרכז ואז תוקף אותו (...e5 או ...c5), עם רץ חזק על g7.', tips: ['...e5 הוא המסע הקלאסי אחרי ההצרחה', 'ההתקפה של שחור בדרך כלל באגף המלך (...f5)', 'מתאים למי שאוהב משחק חד'] },
    { id: 'scandi', name: 'הסקנדינבית', side: 'b', line: 'e4 d5 exd5 Qxd5 Nc3 Qa5', idea: 'שחור מאתגר את e4 מיד. המלכה יוצאת מוקדם, אבל ל-a5 היא בטוחה יחסית.', tips: ['...Nf6, ...Bf5 ו-...c6 אחר כך', 'פשוט ללמוד, כי זה תמיד מתחיל אותו דבר', 'שים לב לא לאבד זמנים עם המלכה'] },
    { id: 'scholar', name: 'מלכודת: מט המלומד (ואיך לא ליפול)', side: 'w', line: 'e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#', idea: 'המלכה והרץ תוקפים יחד את f7. מבוגרים כמעט לא נופלים בזה, אבל חשוב להכיר.', tips: ['ההגנה: ...g6 או ...Qe7 במקום ...Nf6', 'אם מישהו משחק Qh5 מוקדם, תבדוק את f7', 'כלבן: אל תסמוך על מלכודות, תפתח כלים'] }
  ];
  var op = { id: null, ply: 0, quiz: false, qs: null, qply: 0, errors: 0, msg: '', wrong: false };
  function opLine(o) { var s = X.parseFEN(X.START), moves = []; o.line.split(' ').forEach(function (t) { var m = X.fromSAN(s, t); moves.push(m); s = X.make(s, m); }); return moves; }
  function opStateAt(o, ply) { var s = X.parseFEN(X.START); opLine(o).slice(0, ply).forEach(function (m) { s = X.make(s, m); }); return s; }
  function renderOpenings(box) {
    var c = ch();
    if (!op.id) {
      box.innerHTML = '<p class="page-sub">בחר פתיחה. אפשר לצפות בה מסע אחרי מסע, ואז לתרגל: אתה משחק את הצד שלך מהזיכרון.</p><div class="cs-grid">' + OPENINGS.map(function (o) {
        var best = (c.lessons['op:' + o.id] || {});
        return '<button class="cs-op" data-op="' + o.id + '"><b>' + esc(o.name) + '</b><span class="page-sub">' + (o.side === 'w' ? '⚪ ללבן' : '⚫ לשחור') + (best.ok ? ' · ✓ תורגל' : '') + '</span><span class="cs-line" dir="ltr">' + o.line + '</span></button>';
      }).join('') + '</div>';
      U().on(box, '[data-op]', 'click', function (b) { op = { id: b.dataset.op, ply: 0, quiz: false, errors: 0, msg: '' }; renderOpenings(box); });
      return;
    }
    var o = OPENINGS.filter(function (x) { return x.id === op.id; })[0], moves = opLine(o), total = moves.length;
    var sansArr = []; (function () { var s = X.parseFEN(X.START); moves.forEach(function (m) { sansArr.push(X.san(s, m)); s = X.make(s, m); }); })();
    var cur = op.quiz ? op.qs : opStateAt(o, op.ply), curPly = op.quiz ? op.qply : op.ply;
    var list = sansArr.map(function (t, i) { return '<span class="cb-mv' + (i < curPly ? ' done' : '') + (i === curPly - 1 ? ' now' : '') + '">' + (i % 2 === 0 ? '<b class="num">' + (i / 2 + 1) + '.</b> ' : '') + (op.quiz && i >= curPly ? '?' : t) + '</span>'; }).join('');
    box.innerHTML = '<button class="btn btn-ghost btn-sm" id="op-back">→ כל הפתיחות</button><h3 style="margin:8px 0 4px;">' + esc(o.name) + '</h3><p class="page-sub">' + esc(o.idea) + '</p>' +
      '<div class="cb-layout"><div class="cb-wrap" id="op-board"></div><div class="cb-side">' +
      '<div class="cb-status" aria-live="polite">' + (op.msg || (op.quiz ? 'מצב תרגול: שחק את המסע של ה' + sideHe(o.side) + '. טעויות: ' + op.errors : 'מסע ' + curPly + ' מתוך ' + total)) + '</div>' +
      '<div class="cb-moves" dir="ltr">' + list + '</div>' +
      (op.quiz ? '<div class="fx-btn-row"><button class="btn btn-ghost btn-sm" id="op-stopq">סיים תרגול</button><button class="btn btn-ghost btn-sm" id="op-qhint">💡 רמז</button></div>'
        : '<div class="fx-btn-row"><button class="btn btn-ghost btn-sm" id="op-first" aria-label="להתחלה">⏮</button><button class="btn btn-ghost btn-sm" id="op-prev">→ הקודם</button><button class="btn btn-primary btn-sm" id="op-next">הבא ←</button><button class="btn btn-ghost btn-sm" id="op-last" aria-label="לסוף">⏭</button></div><button class="btn btn-primary btn-sm" id="op-quiz" style="margin-top:6px;">🧠 תרגל מהזיכרון</button>') +
      '<div class="fx-tip" style="margin-top:8px;"><b>טיפים:</b><ul style="margin:4px 0 0;padding-inline-start:18px;">' + o.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '</div></div>';
    var last = curPly ? { from: moves[curPly - 1].from, to: moves[curPly - 1].to } : null;
    var ctl = mountBoard(box.querySelector('#op-board'), {
      getState: function () { return cur; },
      canMove: function (turn) { return op.quiz && op.qply < total && turn === o.side; },
      flip: function () { return o.side === 'b'; },
      extra: function () { return { last: last, hint: op.hintSq, wrong: op.wrong }; },
      onMove: function (m) {
        var want = moves[op.qply];
        if (X.uci(m) !== X.uci(want)) { op.errors++; op.wrong = true; op.msg = '❌ לא המסע של הפתיחה. נסה שוב (טעויות: ' + op.errors + ')'; renderOpenings(box); op.wrong = false; return; }
        op.hintSq = null; op.qs = X.make(op.qs, m); op.qply++; op.msg = '';
        stepQuiz(o, moves, box);
      }
    });
    ctl.paint();
    var q = function (id, fn) { var e = box.querySelector(id); if (e) e.addEventListener('click', fn); };
    q('#op-back', function () { op = { id: null }; renderOpenings(box); });
    q('#op-first', function () { op.ply = 0; renderOpenings(box); });
    q('#op-prev', function () { op.ply = Math.max(0, op.ply - 1); renderOpenings(box); });
    q('#op-next', function () { op.ply = Math.min(total, op.ply + 1); renderOpenings(box); });
    q('#op-last', function () { op.ply = total; renderOpenings(box); });
    q('#op-quiz', function () { op.quiz = true; op.qs = X.parseFEN(X.START); op.qply = 0; op.errors = 0; op.msg = ''; stepQuiz(o, moves, box); });
    q('#op-stopq', function () { op.quiz = false; op.msg = ''; renderOpenings(box); });
    q('#op-qhint', function () { var w = moves[op.qply]; if (w) { op.hintSq = { from: w.from, to: -1 }; renderOpenings(box); } });
  }
  function stepQuiz(o, moves, box) {
    // the trainer plays the other side's moves automatically
    while (op.qply < moves.length && op.qs.turn !== o.side) { op.qs = X.make(op.qs, moves[op.qply]); op.qply++; }
    if (op.qply >= moves.length) {
      var c = ch(); c.lessons['op:' + o.id] = { ok: true, errors: op.errors, date: tk() }; save();
      op.msg = op.errors === 0 ? '🏆 מושלם! שיחקת את כל הפתיחה בלי טעויות' : '✅ סיימת! טעויות: ' + op.errors + '. נסה שוב בלי טעויות';
      if (op.errors === 0) { confetti(70); if (api().grantXPOnce('chessop:' + o.id + ':' + tk(), 8, 'chess', { label: 'פתיחה' })) api().flushXP(); }
    }
    renderOpenings(box);
  }

  /* ================= lessons + coordinates ================= */
  var LESSONS = [
    { id: 'basics', t: '♟ יסודות: איך כל כלי זז וכמה הוא שווה', b: ['רגלי = 1, פרש = 3, רץ = 3, צריח = 5, מלכה = 9. המלך לא נספר: בלעדיו המשחק נגמר.', 'רגלי זז קדימה ומכה באלכסון. בפעם הראשונה אפשר 2 משבצות. שמגיע לסוף הלוח הופך לכל כלי (בדרך כלל מלכה).', '<b>הצרחה</b>: המלך זז 2 משבצות לכיוון הצריח, והצריח קופץ מעליו. אסור אם המלך או הצריח זזו, אם המלך בשח או עובר דרך משבצת מותקפת.', '<b>הכאה דרך הילוכו (אן פסאן)</b>: רגלי שזז 2 משבצות ונחת ליד רגלי של היריב, אפשר להכות אותו כאילו זז רק 1. רק במסע הבא.'] },
    { id: 'principles', t: '🏁 10 עקרונות לפתיחה', b: ['שלוט במרכז (e4, d4, e5, d5).', 'פתח פרשים לפני רצים.', 'אל תזיז את אותו כלי פעמיים בפתיחה בלי סיבה.', 'אל תוציא את המלכה מוקדם.', 'הצרח מוקדם (בדרך כלל עד מסע 10).', 'חבר את הצריחים (פנה את השורה האחורית).', 'אל תזיז רגלים מול המלך שלך בלי צורך.', 'כל מסע צריך מטרה: לפתח, לשלוט, או לאיים.', 'אל תיקח רגלים "בחינם" כשאתה מפגר בפיתוח.', 'כשאתה מוביל בחומר, החלף כלים. כשאתה מפגר, הימנע מהחלפות.'] },
    { id: 'checklist', t: '🧠 צ׳קליסט לפני כל מסע (הכי חשוב!)', b: ['<b>מה היריב רוצה?</b> למה הוא שיחק את המסע האחרון? מה הוא מאיים?', '<b>שחים, הכאות, איומים</b> (CCT): קודם שלי, ואז של היריב אחרי המסע שלי.', '<b>האם הכלי שאני מזיז מגן על משהו?</b> אחרי שהוא זז, מה נשאר חשוף?', '<b>האם השארתי כלי לא מוגן?</b> כלים לא מוגנים הם המקור מספר 1 לטעויות.', 'רק אחרי זה: מה התוכנית שלי? איזה כלי הכי פחות פעיל?'] },
    { id: 'tactics', t: '⚔️ טקטיקות: המהלכים שמנצחים משחקים', b: ['<b>מזלג</b>: כלי אחד תוקף שניים בבת אחת. הפרש הוא המלך של המזלגות.', '<b>ריתוק</b>: כלי לא יכול לזוז כי מאחוריו כלי יקר יותר (או המלך).', '<b>שיפוד</b>: הפוך מריתוק: תוקפים כלי יקר, וכשהוא זז לוקחים את מה שמאחוריו.', '<b>התקפה נגלית</b>: מזיזים כלי, ומאחוריו נפתחת התקפה של כלי אחר. אם שניהם תוקפים, זה כמעט תמיד מנצח.', '<b>שח כפול</b>: שני כלים נותנים שח ביחד. המלך חייב לזוז.', '<b>מט בשורה האחורית</b>: מלך תקוע מאחורי הרגלים שלו. מונעים עם "חלון" (h3 או g3).', '<b>הסטה ופיתוי</b>: מכריחים מגן לזוז מתפקידו, או מושכים את המלך למשבצת גרועה.', '<b>הסרת המגן</b>: מכים את הכלי שמגן על משהו חשוב.'] },
    { id: 'mates', t: '♛ מטים בסיסיים שחייבים לדעת', b: ['<b>מלכה + מלך נגד מלך</b>: דוחפים את המלך לשפה עם המלכה (במרחק פרש ממנו), מביאים את המלך שלך, ואז מט. זהירות מפט!', '<b>צריח + מלך</b>: "הקופסה": הצריח חותך את המלך היריב, ומקטינים את הקופסה. המלכים מול מול, ואז שח מהצד.', '<b>שני צריחים</b>: "סולם": צריח אחד נותן שח, השני חוסם את השורה הבאה, ומתקדמים לסירוגין.', '<b>מט הנשיקה</b>: מלכה צמודה למלך היריב, מוגנת על ידי כלי אחר.', '<b>מט החנק</b>: פרש נותן מט למלך שמוקף בכלים שלו עצמו.'] },
    { id: 'endgame', t: '🏰 סיומים: כללי אצבע', b: ['בסיום <b>המלך הוא כלי תוקף</b>: הבא אותו למרכז.', 'רגלי חופשי (שאין רגלים שעוצרים אותו) צריך לדחוף. "רגלים חופשיים נועדו לרוץ".', '<b>אופוזיציה</b>: במלך+רגלי נגד מלך, מי שצריך לזוז כשהמלכים מול מול, מפסיד שטח.', '<b>כלל הריבוע</b>: מצייר ריבוע מהרגלי לשורת ההכתרה. אם המלך היריב נכנס לריבוע, הוא תופס את הרגלי.', 'צריחים שייכים <b>מאחורי</b> רגלים חופשיים (שלך או של היריב).', 'רצים בצבעים שונים מגדילים מאוד את סיכויי התיקו.'] },
    { id: 'improve', t: '📈 איך באמת משתפרים (תוכנית)', b: ['<b>טקטיקה כל יום</b>: 10-20 פאזלים. זה הדבר עם הכי הרבה השפעה עד דירוג 1500.', '<b>משחקים איטיים</b>: 10+5 או יותר. בבליץ לא לומדים לחשוב.', '<b>נתח כל הפסד</b>: מצא את הרגע שבו זה השתבש. רשום אותו ביומן כאן.', '<b>רפרטואר קטן</b>: פתיחה אחת ללבן, אחת נגד e4, אחת נגד d4. עדיף להבין מאשר לשנן.', '<b>סיומים</b>: 15 דקות בשבוע. הם חוזרים בכל משחק.', 'שחק נגד אנשים חזקים ממך קצת. ניצחון קל לא מלמד.'] }
  ];
  var openLes = {};
  var cg = { on: false, target: -1, score: 0, end: 0, iv: null, flip: false, last: null };
  function renderLearn(box) {
    var c = ch(), done = LESSONS.filter(function (l) { return c.lessons[l.id]; }).length;
    box.innerHTML = '<div class="card fx-card-gap" style="margin-top:0;"><div class="fx-row-between"><h3>🎯 משחק הקואורדינטות</h3><span class="page-sub">שיא: <b class="num">' + c.coordsBest + '</b></span></div><p class="page-sub">מופיע שם של משבצת (למשל e4), לחץ עליה הכי מהר שאפשר. 30 שניות. עוזר לקרוא ניתוחים ולחשב מהר.</p>' +
      '<div class="cb-layout"><div class="cb-wrap" id="cg-board"></div><div class="cb-side"><div class="cg-target" id="cg-t" dir="ltr">' + (cg.on ? X.sqName(cg.target) : '—') + '</div><div class="cb-status" id="cg-s">' + (cg.on ? 'נקודות: ' + cg.score : cg.last != null ? 'סיימת עם <b>' + cg.last + '</b> נקודות' : 'מוכן?') + '</div>' +
      '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" id="cg-go">' + (cg.on ? 'עצור' : '▶ התחל') + '</button><label class="fx-pick" style="margin:0;"><input type="checkbox" id="cg-flip"' + (cg.flip ? ' checked' : '') + '><span>מצד שחור</span></label></div></div></div></div>' +
      '<div class="fx-row-between" style="margin-top:12px;"><h3>שיעורים</h3><span class="page-sub">' + done + '/' + LESSONS.length + ' נלמדו</span></div>' +
      LESSONS.map(function (l) { return '<details class="cs-lesson" data-lesd="' + l.id + '"' + (openLes[l.id] ? ' open' : '') + '><summary>' + (c.lessons[l.id] ? '✅ ' : '') + l.t + '</summary><ul>' + l.b.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><button class="btn btn-ghost btn-sm" data-les="' + l.id + '">' + (c.lessons[l.id] ? 'סמן כלא נלמד' : '✓ למדתי') + '</button></details>'; }).join('');
    var hb = box.querySelector('#cg-board');
    var paintCG = function () { hb.innerHTML = boardHtml({ s: X.parseFEN('8/8/8/8/8/8/8/8 w - - 0 1'), flip: cg.flip, coords: !cg.on }); };
    paintCG();
    hb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sq]'); if (!b || !cg.on) return;
      var i = +b.dataset.sq, good = i === cg.target;
      b.classList.add(good ? 'cg-ok' : 'cg-bad');
      if (good) { cg.score++; cg.target = Math.floor(Math.random() * 64); box.querySelector('#cg-t').textContent = X.sqName(cg.target); }
      box.querySelector('#cg-s').textContent = 'נקודות: ' + cg.score;
      setTimeout(function () { b.classList.remove('cg-ok', 'cg-bad'); }, 250);
    });
    box.querySelector('#cg-flip').addEventListener('change', function (e) { cg.flip = e.target.checked; paintCG(); });
    box.querySelector('#cg-go').addEventListener('click', function () {
      if (cg.on) { stopCG(box); return; }
      cg.on = true; cg.score = 0; cg.target = Math.floor(Math.random() * 64); cg.end = Date.now() + 30000;
      clearInterval(cg.iv); cg.iv = setInterval(function () { var left = Math.ceil((cg.end - Date.now()) / 1000); var s = document.getElementById('cg-s'); if (!s) { clearInterval(cg.iv); cg.on = false; return; } if (left <= 0) stopCG(box); else s.textContent = 'נקודות: ' + cg.score + ' · ' + left + ' שנ׳'; }, 250);
      renderLearn(box);
    });
    box.querySelectorAll('[data-lesd]').forEach(function (d) { d.addEventListener('toggle', function () { openLes[d.dataset.lesd] = d.open; }); });
    U().on(box, '[data-les]', 'click', function (b) { var id = b.dataset.les; if (c.lessons[id]) delete c.lessons[id]; else { c.lessons[id] = tk(); if (api().grantXPOnce('chessles:' + id, 10, 'chess', { label: 'שיעור שחמט' })) api().flushXP(); } save(); renderLearn(box); });
  }
  function stopCG(box) {
    clearInterval(cg.iv); cg.on = false; cg.last = cg.score;
    var c = ch(); if (cg.score > c.coordsBest) { c.coordsBest = cg.score; if (cg.score >= 10) confetti(60); api().toast('🎯 שיא חדש: ' + cg.score, 'success'); }
    save(); if (document.body.contains(box)) renderLearn(box);
  }

  /* ================= log: rating, games, daily plan ================= */
  var PLAN = [['pz', '🧩 10 פאזלים'], ['game', '♟ משחק אחד (10 דקות ומעלה)'], ['review', '🔍 ניתוח המשחק: איפה טעיתי?'], ['study', '📚 15 דק׳ פתיחה או סיום']];
  function renderLog(box) {
    var c = ch(), k = tk();
    if (c.plan.date !== k) c.plan = { date: k, done: {} };
    var g = c.games, w = g.filter(function (x) { return x.result === 'win'; }).length, l = g.filter(function (x) { return x.result === 'loss'; }).length, d = g.filter(function (x) { return x.result === 'draw'; }).length;
    var rs = c.ratings.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }), lastR = rs[rs.length - 1], firstR = rs[0];
    var planDone = PLAN.filter(function (p) { return c.plan.done[p[0]]; }).length;
    box.innerHTML = '<div class="card" style="margin-top:0;"><div class="fx-row-between"><h3>📋 תוכנית האימון של היום</h3><span class="page-sub num">' + planDone + '/' + PLAN.length + '</span></div>' +
      PLAN.map(function (p) { return '<label class="fx-pick"><input type="checkbox" data-plan="' + p[0] + '"' + (c.plan.done[p[0]] ? ' checked' : '') + '><span>' + p[1] + '</span></label>'; }).join('') + '</div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>📈 הדירוג שלי</h3><button class="btn btn-ghost btn-sm" id="lg-rate">' + ic('plus') + 'עדכן דירוג</button></div>' +
      (lastR ? '<div class="fx-kpis fx-kpis-sm">' + U().kpi('עכשיו', '<span class="num">' + lastR.r + '</span>', esc(lastR.site || '')) + U().kpi('שינוי', '<span class="num" dir="ltr">' + (lastR.r - firstR.r >= 0 ? '+' : '') + (lastR.r - firstR.r) + '</span>', 'מאז ' + U().fmtDate(firstR.date)) + U().kpi('שיא', '<span class="num">' + Math.max.apply(null, rs.map(function (x) { return x.r; })) + '</span>') + '</div>' + (rs.length > 1 ? sparkline(rs.map(function (x) { return x.r; })) : '') : '<p class="page-sub">רשום את הדירוג שלך מ-chess.com או lichess, ותראה כאן את ההתקדמות.</p>') + '</div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>♟ יומן משחקים</h3><div class="fx-btn-row" style="margin:0;"><button class="btn btn-primary btn-sm" id="lg-import">📥 ייבא PGN לניתוח</button><button class="btn btn-ghost btn-sm" id="lg-game">' + ic('plus') + 'הוסף</button></div></div>' + reviewStats(g) +
      '<div class="fx-mini-stats"><span><b class="num">' + w + '</b> ניצחונות</span><span><b class="num">' + d + '</b> תיקו</span><span><b class="num">' + l + '</b> הפסדים</span>' + (g.length ? '<span><b class="num">' + Math.round(w / g.length * 100) + '%</b> ניצחון</span>' : '') + '</div>' +
      (g.length ? '<div class="cs-games">' + g.slice(0, 30).map(function (x) { return '<div class="cs-game"><span class="cs-res ' + x.result + '">' + { win: 'נ', loss: 'ה', draw: 'ת' }[x.result] + '</span><div style="flex:1;min-width:0;"><b>' + esc(x.opp || 'יריב') + '</b> <span class="page-sub">' + U().fmtDate(x.date) + (x.platform ? ' · ' + esc(x.platform) : '') + '</span>' + (x.note ? '<div class="page-sub">📝 ' + esc(x.note) + '</div>' : '') + '</div>' + (x.moves && x.moves.length ? '<button class="fx-mini" data-gan="' + x.id + '" aria-label="נתח">🔍' + (x.review ? ' <span class="num">' + x.review.acc + '%</span>' : '') + '</button>' : '') + '<button class="fx-mini" data-gnote="' + x.id + '" aria-label="מה למדתי">📝</button><button class="fx-mini" data-gdel="' + x.id + '" aria-label="מחק">×</button></div>'; }).join('') + '</div>' : '<p class="page-sub">עוד אין משחקים. משחקים נגד המחשב נרשמים לבד, ואפשר להוסיף משחקים מאתרים אחרים.</p>') + '</div>' +
      '<div class="card fx-card-gap"><h3>📝 מה אני לומד (הערות שלי)</h3><textarea id="lg-notes" class="fx-note-body" style="min-height:110px;" placeholder="למשל: אני מפסיד הרבה כי לא בודק מה היריב מאיים…">' + esc(c.notes || '') + '</textarea></div>';
    U().on(box, '[data-plan]', 'change', function (cb) {
      c.plan.done[cb.dataset.plan] = cb.checked; save();
      if (PLAN.every(function (p) { return c.plan.done[p[0]]; })) { confetti(80); if (api().grantXPOnce('chessplan:' + k, 20, 'chess', { label: 'תוכנית שחמט' })) api().flushXP(); }
      renderLog(box);
    });
    box.querySelector('#lg-rate').addEventListener('click', function () { rateDialog(function () { renderLog(box); }); });
    box.querySelector('#lg-game').addEventListener('click', function () { gameDialog(null, function () { renderLog(box); }); });
    box.querySelector('#lg-import').addEventListener('click', importDialog);
    U().on(box, '[data-gan]', 'click', function (b) { openReview(c.games.filter(function (x) { return x.id === b.dataset.gan; })[0]); });
    U().on(box, '[data-gnote]', 'click', function (b) { gameDialog(c.games.filter(function (x) { return x.id === b.dataset.gnote; })[0], function () { renderLog(box); }); });
    U().on(box, '[data-gdel]', 'click', function (b) { api().openConfirmModal('למחוק את המשחק מהיומן?', function () { c.games = c.games.filter(function (x) { return x.id !== b.dataset.gdel; }); save(); renderLog(box); }); });
    box.querySelector('#lg-notes').addEventListener('input', U().debounce(function (e) { c.notes = e.target.value; save(); }, 500));
  }
  function reviewStats(g) {
    var r = g.filter(function (x) { return x.review; }).slice(0, 10);
    if (!r.length) return '<p class="page-sub" style="margin-top:6px;">💡 לחץ 🔍 ליד משחק כדי לנתח אותו, או ייבא משחק מ-chess.com / lichess.</p>';
    var avg = Math.round(r.reduce(function (a, x) { return a + x.review.acc; }, 0) / r.length), bl = r.reduce(function (a, x) { return a + x.review.blunders; }, 0);
    return '<div class="fx-tip" style="margin-top:8px;">📊 ב-' + r.length + ' המשחקים המנותחים האחרונים: דיוק ממוצע <b class="num">' + avg + '%</b>, <b class="num">' + bl + '</b> טעויות חמורות (' + (bl / r.length).toFixed(1) + ' למשחק).' + (bl / r.length >= 1 ? ' הכי משתלם עכשיו: צ׳קליסט לפני כל מסע ופאזלים כל יום.' : ' יפה! הטעויות החמורות נדירות.') + '</div>';
  }
  function sparkline(vals) {
    var w = 300, h = 70, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = mx - mn || 1;
    var pts = vals.map(function (v, i) { return (i / (vals.length - 1) * (w - 10) + 5).toFixed(1) + ',' + (h - 8 - (v - mn) / rg * (h - 16)).toFixed(1); });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="cs-spark" role="img" aria-label="גרף דירוג"><polyline points="' + pts.join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' + pts.map(function (p) { var xy = p.split(','); return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3" fill="var(--accent)"/>'; }).join('') + '</svg>';
  }
  function rateDialog(after) {
    var c = ch(), last = c.ratings[c.ratings.length - 1] || {};
    var m = U().openModal('<h3>עדכון דירוג</h3><div class="field"><label for="rt-r">דירוג</label><input type="number" id="rt-r" inputmode="numeric" min="100" max="3500" value="' + (last.r || '') + '" placeholder="למשל 850"></div><div class="field"><label for="rt-s">איפה</label><input type="text" id="rt-s" maxlength="30" value="' + esc(last.site || 'chess.com · Rapid') + '"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="rt-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="rt-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    m.querySelector('#rt-x').addEventListener('click', api().closeModal);
    m.querySelector('#rt-ok').addEventListener('click', function () {
      var r = Math.round(+m.querySelector('#rt-r').value);
      if (!(r >= 100 && r <= 3500)) { api().toast('דירוג בין 100 ל-3500', 'error'); return; }
      c.ratings = c.ratings.filter(function (x) { return x.date !== tk(); });
      c.ratings.push({ date: tk(), r: r, site: m.querySelector('#rt-s').value.trim() }); save(); api().closeModal(); after();
    });
  }
  function gameDialog(g, after) {
    var c = ch(), isEdit = !!g; g = g || { result: 'win', opp: '', platform: 'chess.com', note: '' };
    var res = g.result;
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת משחק' : 'משחק חדש ביומן') + '</h3><div class="field"><label>תוצאה</label><div class="cl-chips">' + [['win', '🏆 ניצחון'], ['draw', '🤝 תיקו'], ['loss', '❌ הפסד']].map(function (o) { return '<button type="button" class="cl-chip' + (o[0] === res ? ' on' : '') + '" data-res="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="gm-o">יריב / דירוג יריב</label><input type="text" id="gm-o" maxlength="40" value="' + esc(g.opp || '') + '" placeholder="למשל: דני (920)"></div>' +
      '<div class="field"><label for="gm-p">איפה</label><input type="text" id="gm-p" maxlength="30" value="' + esc(g.platform || '') + '"></div>' +
      '<div class="field"><label for="gm-n">מה למדתי מהמשחק?</label><textarea id="gm-n" rows="3" placeholder="למשל: השארתי פרש לא מוגן במסע 14">' + esc(g.note || '') + '</textarea></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="gm-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="gm-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-res]', 'click', function (b) { res = b.dataset.res; m.querySelectorAll('[data-res]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#gm-x').addEventListener('click', api().closeModal);
    m.querySelector('#gm-ok').addEventListener('click', function () {
      g.result = res; g.opp = m.querySelector('#gm-o').value.trim(); g.platform = m.querySelector('#gm-p').value.trim(); g.note = m.querySelector('#gm-n').value.trim();
      if (!isEdit) { g.id = api().uid(); g.date = tk(); c.games.unshift(g); if (api().grantXPOnce('chesslog:' + g.id, 5, 'chess', { label: 'יומן שחמט' })) api().flushXP(); }
      save(); api().closeModal(); after();
    });
  }

  /* ================= game review ================= */
  // For each move: the engine scores every legal move (depth 2 + captures), and the played move is
  // compared with the best one. Accuracy uses the common win-probability formula.
  var CLS = {
    best: ['✓', 'המסע הכי טוב', 'best'], good: ['👍', 'מסע טוב', 'good'], inacc: ['?!', 'אי-דיוק', 'inacc'],
    mistake: ['?', 'טעות', 'mistake'], blunder: ['??', 'טעות חמורה', 'blunder']
  };
  var rv = { rec: null, plies: null, ply: 0, showBest: false, job: 0, progress: 0 };
  var reviewCache = {};
  function classify(loss, bestV, playedV) {
    if (loss <= 8) return 'best';
    // already completely winning (or lost): small slips don't change the result
    if (bestV > 700 && playedV > 400 && loss < 600) return loss <= 150 ? 'good' : 'inacc';
    if (bestV < -700 && playedV < -700) return loss <= 150 ? 'good' : 'inacc';
    if (loss <= 40) return 'good';
    if (loss <= 100) return 'inacc';
    if (loss <= 250) return 'mistake';
    return 'blunder';
  }
  function analyzeGame(rec, onStep, onDone) {
    var job = ++rv.job, s = X.parseFEN(rec.start || X.START), out = [], i = 0;
    function step() {
      if (job !== rv.job) return;
      var t0 = Date.now();
      while (i < rec.moves.length && Date.now() - t0 < 40) {
        var u = rec.moves[i], pm = findMove(s, u);
        if (!pm) break;
        var jm = X.judgeMove(s, pm, 2), played = jm.played, best = jm.best, bv = clampCp(best.v), pv = clampCp(played.v), loss = Math.max(0, bv - pv);
        if (best.v > 90000 && played.v > 90000) loss = 0;
        var acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * (winPct(bv) - winPct(pv))) - 3.1669));
        var san = X.san(s, played.m), bestSan = X.san(s, best.m), mover = s.turn;
        var cls = X.uci(best.m) === u ? 'best' : classify(loss, bv, pv);
        s = X.make(s, played.m);
        var stAfter = X.status(s);
        var evalW = stAfter === 'mate' ? (mover === 'w' ? 2000 : -2000) : pv * (mover === 'w' ? 1 : -1);
        out.push({ san: san, best: bestSan, bestMove: { from: best.m.from, to: best.m.to }, played: { from: played.m.from, to: played.m.to }, loss: loss, cls: cls, acc: acc, evalW: evalW, mover: mover, mate: best.v > 90000 && played.v < 90000 });
        i++;
      }
      onStep(i / rec.moves.length);
      if (i < rec.moves.length) setTimeout(step, 0); else onDone(out);
    }
    setTimeout(step, 30);
  }
  function summary(plies) {
    var r = { w: { n: 0, acc: 0 }, b: { n: 0, acc: 0 } };
    ['w', 'b'].forEach(function (c) { Object.keys(CLS).forEach(function (k) { r[c][k] = 0; }); });
    plies.forEach(function (p) { var x = r[p.mover]; x.n++; x.acc += p.acc; x[p.cls]++; });
    ['w', 'b'].forEach(function (c) { r[c].acc = r[c].n ? Math.round(r[c].acc / r[c].n) : 0; });
    return r;
  }
  function openReview(rec) {
    if (!rec || !rec.moves || !rec.moves.length) { api().toast('אין מסעים לנתח', 'error'); return; }
    rv.rec = rec; rv.ply = rec.moves.length; rv.showBest = false; rv.plies = reviewCache[rec.id] || null; rv.progress = 0;
    var c = ch(); c.view = 'review'; c.tab = c.tab || 'play';
    if (api().activePanel() === 'chess') api().rerender(); else api().showPanel('chess');
  }
  function closeReview() { rv.job++; rv.rec = null; ch().view = null; save(); }
  function renderReview(box) {
    var rec = rv.rec, me = rec.me || 'w';
    if (!rv.plies) {
      box.innerHTML = '<button class="btn btn-ghost btn-sm" id="rv-back">→ חזרה</button><h3 style="margin:10px 0 4px;">🔍 מנתח את המשחק…</h3><p class="page-sub">המנוע בודק כל מסע מול המסע הכי טוב. זה לוקח כמה שניות.</p><div class="fn-hp" style="height:14px;"><span id="rv-prog" style="width:' + Math.round(rv.progress * 100) + '%;background:var(--accent)"></span></div>';
      box.querySelector('#rv-back').addEventListener('click', function () { closeReview(); render(box.closest('.panel')); });
      analyzeGame(rec, function (p) { rv.progress = p; var b = document.getElementById('rv-prog'); if (b) b.style.width = Math.round(p * 100) + '%'; }, function (plies) {
        reviewCache[rec.id] = plies; rv.plies = plies;
        var sm = summary(plies), c = ch(), g = c.games.filter(function (x) { return x.id === rec.id; })[0];
        if (g) { g.review = { acc: sm[me].acc, oppAcc: sm[me === 'w' ? 'b' : 'w'].acc, blunders: sm[me].blunder, mistakes: sm[me].mistake, inacc: sm[me].inacc }; }
        c.plan = c.plan || {}; if (c.plan.date === tk()) { c.plan.done = c.plan.done || {}; c.plan.done.review = true; }
        save();
        if (api().grantXPOnce('chessreview:' + rec.id, 10, 'chess', { label: 'ניתוח משחק' })) api().flushXP();
        if (document.body.contains(box)) renderReview(box);
      });
      return;
    }
    var plies = rv.plies, sm = summary(plies), opp = me === 'w' ? 'b' : 'w', ply = rv.ply;
    var cur = ply ? plies[ply - 1] : null;
    var showBefore = rv.showBest && cur;
    var s = stateAt(rec.start || X.START, rec.moves, showBefore ? ply - 1 : ply);
    var worst = plies.map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.p.mover === me && /mistake|blunder|inacc/.test(x.p.cls); }).sort(function (a, b) { return b.p.loss - a.p.loss; }).slice(0, 3);
    var list = plies.map(function (p, i) { return (i % 2 === 0 ? '<b class="num cb-no">' + (i / 2 + 1) + '.</b>' : '') + '<button class="cb-mvb rv-' + p.cls + (i === ply - 1 ? ' now' : '') + '" data-rply="' + (i + 1) + '">' + p.san + (p.cls === 'best' || p.cls === 'good' ? '' : '<sup>' + CLS[p.cls][0] + '</sup>') + '</button>'; }).join('');
    var card = function (c, label) { var x = sm[c]; return '<div class="rv-acc' + (c === me ? ' me' : '') + '"><div class="page-sub">' + label + ' · ' + sideHe(c) + '</div><div class="rv-acc-n num">' + x.acc + '%</div><div class="rv-cnt"><span class="rv-blunder">?? ' + x.blunder + '</span><span class="rv-mistake">? ' + x.mistake + '</span><span class="rv-inacc">?! ' + x.inacc + '</span><span class="rv-best">✓ ' + x.best + '</span></div></div>'; };
    var caption = '';
    if (cur) {
      var c0 = CLS[cur.cls];
      caption = '<div class="rv-cap rv-' + cur.cls + '"><b>' + Math.ceil(ply / 2) + (cur.mover === 'w' ? '.' : '...') + ' ' + cur.san + '</b> · ' + c0[1] + ' ' + c0[0] +
        (cur.cls !== 'best' ? '<div class="page-sub">' + (cur.mate ? 'החמצת מט! ' : '') + 'המנוע מעדיף: <b dir="ltr">' + cur.best + '</b>' + (cur.loss >= 40 && cur.loss < 1500 ? ' · הפסד של כ-' + (cur.loss / 100).toFixed(1) + ' רגלים' : '') + '</div>' : '') + '</div>';
    } else caption = '<div class="rv-cap">עמדת הפתיחה. לחץ ▶ או על מסע ברשימה.</div>';
    box.innerHTML = '<div class="fx-row-between"><button class="btn btn-ghost btn-sm" id="rv-back">→ חזרה</button><span class="page-sub">' + esc(rec.opp || '') + (rec.result ? ' · ' + { win: '🏆 ניצחון', loss: 'הפסד', draw: 'תיקו' }[rec.result] : '') + '</span></div>' +
      '<div class="rv-accs">' + card(me, 'אתה') + card(opp, 'היריב') + '</div>' +
      evalGraph(plies, ply) +
      '<div class="cb-layout" style="margin-top:10px;"><div class="cb-wrap"><div id="rv-board"></div>' +
        '<div class="cb-nav"><button class="fx-mini" data-rnav="first" aria-label="להתחלה">⏮</button><button class="fx-mini" data-rnav="prev" aria-label="מסע קודם">◀</button><button class="fx-mini" data-rnav="next" aria-label="מסע הבא">▶</button><button class="fx-mini" data-rnav="last" aria-label="לסוף">⏭</button></div></div>' +
      '<div class="cb-side">' + caption +
        (cur && cur.cls !== 'best' ? '<button class="btn ' + (rv.showBest ? 'btn-primary' : 'btn-ghost') + ' btn-sm" id="rv-best">💡 ' + (rv.showBest ? 'חזרה למסע ששוחק' : 'הראה את המסע הטוב') + '</button>' : '') +
        (worst.length ? '<div class="rv-key"><b>🎯 הרגעים החשובים שלך</b>' + worst.map(function (x) { return '<button class="rv-km rv-' + x.p.cls + '" data-rply="' + (x.i + 1) + '">מסע ' + Math.ceil((x.i + 1) / 2) + ': שיחקת <b dir="ltr">' + x.p.san + '</b>' + CLS[x.p.cls][0] + ', עדיף <b dir="ltr">' + x.p.best + '</b></button>'; }).join('') + '</div>' : '<div class="fx-tip">✨ לא נמצאו אצלך טעויות משמעותיות. משחק נקי!</div>') +
        '<div class="cb-moves">' + list + '</div>' +
        '<p class="page-sub" style="font-size:11.5px;">ניתוח מהיר של מנוע פשוט (בודק 2 מסעים קדימה וכל ההכאות). הוא מצוין למציאת טעויות טקטיות, פחות לתוכניות ארוכות טווח.</p>' +
      '</div></div>';
    var shown = showBefore ? { hint: cur.bestMove, bad: cur.cls === 'best' ? null : cur.played } : { last: cur ? cur.played : null };
    box.querySelector('#rv-board').innerHTML = boardHtml(Object.assign({ s: s, flip: me === 'b' }, shown));
    box.querySelector('#rv-back').addEventListener('click', function () { closeReview(); render(box.closest('.panel')); });
    var bb = box.querySelector('#rv-best'); if (bb) bb.addEventListener('click', function () { rv.showBest = !rv.showBest; renderReview(box); });
    U().on(box, '[data-rply]', 'click', function (b) { rv.ply = +b.dataset.rply; rv.showBest = false; renderReview(box); });
    U().on(box, '[data-rnav]', 'click', function (b) { var n = plies.length; rv.ply = { first: 0, prev: Math.max(0, rv.ply - 1), next: Math.min(n, rv.ply + 1), last: n }[b.dataset.rnav]; rv.showBest = false; renderReview(box); });
    U().on(box, '[data-gply]', 'click', function (b) { rv.ply = +b.dataset.gply; rv.showBest = false; renderReview(box); });
  }
  function evalGraph(plies, ply) {
    var w = 320, h = 90, n = plies.length, vals = [0].concat(plies.map(function (p) { return p.evalW; }));
    var y = function (v) { return (h / 2 - (winPct(v) - 50) / 50 * (h / 2 - 4)).toFixed(1); }, x = function (i) { return (i / Math.max(1, n) * w).toFixed(1); };
    var pts = vals.map(function (v, i) { return x(i) + ',' + y(v); }).join(' ');
    var dots = plies.map(function (p, i) { return /mistake|blunder/.test(p.cls) ? '<circle cx="' + x(i + 1) + '" cy="' + y(p.evalW) + '" r="3.5" class="rv-dot-' + p.cls + '"/>' : ''; }).join('');
    var hits = vals.map(function (_, i) { return '<rect x="' + (i / Math.max(1, n) * w - w / n / 2).toFixed(1) + '" y="0" width="' + (w / Math.max(1, n)).toFixed(1) + '" height="' + h + '" fill="transparent" data-gply="' + i + '"/>'; }).join('');
    return '<svg class="rv-graph" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" role="img" aria-label="גרף יתרון לאורך המשחק"><rect width="' + w + '" height="' + h + '" class="rv-g-bg"/><polygon points="0,' + h + ' ' + pts + ' ' + w + ',' + h + '" class="rv-g-w"/><line x1="0" x2="' + w + '" y1="' + h / 2 + '" y2="' + h / 2 + '" class="rv-g-mid"/>' +
      '<line x1="' + x(ply) + '" x2="' + x(ply) + '" y1="0" y2="' + h + '" class="rv-g-cur"/>' + dots + hits + '</svg>';
  }
  function importDialog() {
    var me = 'w';
    var m = U().openModal('<h3>📥 ייבוא משחק לניתוח</h3><p class="page-sub">ב-chess.com: במשחק לוחצים "שתף" ← PGN ← העתק. ב-lichess: "שתף וייצא" ← PGN. ואז מדביקים כאן.</p>' +
      '<div class="field"><label for="im-pgn">PGN</label><textarea id="im-pgn" rows="6" dir="ltr" placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ..."></textarea></div>' +
      '<div class="field"><label>שיחקתי ב</label><div class="cl-chips"><button type="button" class="cl-chip on" data-im="w">⚪ לבן</button><button type="button" class="cl-chip" data-im="b">⚫ שחור</button></div></div>' +
      '<div class="page-sub" id="im-err" style="color:var(--danger);min-height:18px;"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="im-go">🔍 נתח</button><button class="btn btn-ghost" id="im-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-im]', 'click', function (b) { me = b.dataset.im; m.querySelectorAll('[data-im]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#im-pgn').addEventListener('input', function (e) {
      var t = e.target.value, wt = (t.match(/\[White "([^"]*)"\]/) || [])[1], bt = (t.match(/\[Black "([^"]*)"\]/) || [])[1];
      var mine = (ch().pgnName || '').toLowerCase();
      if (mine && bt && bt.toLowerCase() === mine) m.querySelector('[data-im="b"]').click(); else if (mine && wt && wt.toLowerCase() === mine) m.querySelector('[data-im="w"]').click();
    });
    m.querySelector('#im-x').addEventListener('click', api().closeModal);
    m.querySelector('#im-go').addEventListener('click', function () {
      var text = m.querySelector('#im-pgn').value, r = X.parsePGN(text);
      if (r.error) { m.querySelector('#im-err').textContent = r.error; return; }
      if (!r.moves.length) { m.querySelector('#im-err').textContent = 'לא נמצאו מסעים. הדבק את ה-PGN המלא'; return; }
      var t = r.tags, res = t.Result === '1/2-1/2' ? 'draw' : t.Result === '1-0' ? (me === 'w' ? 'win' : 'loss') : t.Result === '0-1' ? (me === 'b' ? 'win' : 'loss') : 'draw';
      var oppName = me === 'w' ? t.Black : t.White, oppElo = me === 'w' ? t.BlackElo : t.WhiteElo, myName = me === 'w' ? t.White : t.Black;
      if (myName) ch().pgnName = myName;
      var rec = { id: api().uid(), date: tk(), result: res, opp: (oppName || 'יריב') + (oppElo ? ' (' + oppElo + ')' : ''), platform: /lichess/i.test(t.Site || '') ? 'lichess' : /chess\.com/i.test(t.Site || '') ? 'chess.com' : 'ייבוא', moves: r.moves, start: r.start, me: me, note: '' };
      ch().games.unshift(rec); save(); api().closeModal(); openReview(rec);
    });
  }

  /* ================= puzzle rush ================= */
  var rush = { on: false, score: 0, lives: 3, end: 0, iv: null, s: null, idx: -1, last: null, wrong: false, done: false, seen: [] };
  function rushNext() {
    var n = PZ.m1.length, i, guard = 0;
    do { i = Math.floor(Math.random() * n); } while (rush.seen.indexOf(i) >= 0 && guard++ < 50);
    rush.seen.push(i); if (rush.seen.length > n - 3) rush.seen = rush.seen.slice(-5);
    rush.idx = i; rush.s = X.parseFEN(PZ.m1[i]); rush.last = null;
  }
  function renderRush(box, head) {
    var c = ch();
    if (!rush.on) {
      box.innerHTML = head + '<div class="rush-intro"><div class="rush-big">⚡</div><h3>Puzzle Rush</h3><p class="page-sub">כמה מטים במסע אחד תפתור ב-3 דקות? יש לך 3 טעויות.</p><div class="rush-best">השיא שלך: <b class="num">' + (c.rushBest || 0) + '</b></div>' +
        (rush.done ? '<div class="cb-status" style="margin:10px 0;">סיימת עם <b class="num">' + rush.score + '</b> פתרונות' + (rush.score > 0 && rush.score >= (c.rushBest || 0) ? ' · 🏆 שיא!' : '') + '</div>' : '') +
        '<button class="btn btn-primary" id="rush-go">▶ התחל</button></div>';
      wireHead(box);
      box.querySelector('#rush-go').addEventListener('click', function () {
        rush.on = true; rush.done = false; rush.score = 0; rush.lives = 3; rush.end = Date.now() + 180000; rush.seen = []; rushNext();
        clearInterval(rush.iv); rush.iv = setInterval(function () { var t = document.getElementById('rush-t'); if (!t) { stopRush(null); return; } var left = Math.max(0, Math.ceil((rush.end - Date.now()) / 1000)); t.textContent = Math.floor(left / 60) + ':' + U().pad(left % 60); if (left <= 0) stopRush(box); }, 250);
        renderRush(box, head);
      });
      return;
    }
    var me = rush.s.turn, left = Math.max(0, Math.ceil((rush.end - Date.now()) / 1000));
    box.innerHTML = head + '<div class="rush-bar"><span>⏱ <b class="num" id="rush-t">' + Math.floor(left / 60) + ':' + U().pad(left % 60) + '</b></span><span>✅ <b class="num">' + rush.score + '</b></span><span>' + '❤️'.repeat(rush.lives) + '<span style="opacity:.25">' + '❤️'.repeat(3 - rush.lives) + '</span></span><button class="fx-mini" id="rush-stop">סיים</button></div>' +
      '<div class="cb-wrap" id="rush-board" style="margin-top:8px;"></div><div class="cb-status" style="margin-top:8px;text-align:center;"><b>' + sideHe(me) + '</b> משחק: מט במסע אחד</div>';
    wireHead(box);
    mountBoard(box.querySelector('#rush-board'), {
      getState: function () { return rush.s; }, canMove: function (t) { return rush.on && t === me; }, flip: function () { return me === 'b'; },
      extra: function () { return { wrong: rush.wrong }; },
      onMove: function (m) {
        if (X.isMateAfter(rush.s, m)) { rush.score++; sfx('good'); rushNext(); }
        else { rush.lives--; sfx('wrong'); rush.wrong = true; if (rush.lives <= 0) { stopRush(box); return; } rushNext(); }
        renderRush(box, head); rush.wrong = false;
      }
    }).paint();
    box.querySelector('#rush-stop').addEventListener('click', function () { stopRush(box); });
  }
  function stopRush(box) {
    clearInterval(rush.iv); if (!rush.on) return;
    rush.on = false; rush.done = true;
    var c = ch();
    if (rush.score > (c.rushBest || 0)) { c.rushBest = rush.score; if (rush.score >= 5) confetti(120); }
    c.rushLog = (c.rushLog || []).concat([{ date: tk(), score: rush.score }]).slice(-30);
    if (rush.score >= 5 && api().grantXPOnce('chessrush:' + tk(), 15, 'chess', { label: 'Puzzle Rush' })) api().flushXP();
    if (rush.score > 0) c.pzDays[tk()] = (c.pzDays[tk()] || 0) + rush.score;
    save(); sfx('end');
    if (box && document.body.contains(box)) renderPuzzles(box);
  }

  /* ================= endgame trainer ================= */
  var ENDGAMES = [
    { id: 'kq', t: 'מלכה ומלך נגד מלך', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', goal: 'mate', par: 10, tip: 'המלכה במרחק "קפיצת פרש" מהמלך היריב, ככה הקופסה שלו קטנה בלי לתת פט. כשהוא בשפה, הבא את המלך שלך ותן מט.' },
    { id: 'krr', t: 'שני צריחים נגד מלך', fen: '8/8/4k3/8/8/8/8/R3K2R w - - 0 1', goal: 'mate', par: 8, tip: '"הסולם": צריח אחד חוסם שורה, השני נותן שח בשורה הבאה. מתקדמים לסירוגין. אם המלך מתקרב לצריח, הזז אותו לצד השני של הלוח.' },
    { id: 'kr', t: 'צריח ומלך נגד מלך', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'mate', par: 18, tip: 'הצריח חותך את המלך לקופסה. מביאים את המלך שלך מול המלך היריב (אופוזיציה), ואז שח מהצד. כשהמלכים לא מול מול, עושים "מסע המתנה" עם הצריח.' },
    { id: 'kp', t: 'מלך ורגלי: להכתיר', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'promote', par: 8, tip: 'המלך שלך לפני הרגלי, בשורה השישית: זה ניצחון. שמור על אופוזיציה, ואל תדחוף את הרגלי מוקדם מדי, אחרת זה פט.' },
    { id: 'kqb', t: 'מלכה נגד מלך (מהפינה הרחוקה)', fen: '7k/8/8/8/8/8/8/K5Q1 w - - 0 1', goal: 'mate', par: 12, tip: 'בדיוק אותה טכניקה: צמצם את הקופסה. שים לב לא לחסום את כל המשבצות של המלך כשהוא לא בשח, זה פט.' }
  ];
  var eg = { id: null, s: null, moves: 0, last: null, result: null, thinking: false };
  function renderEndgames(box) {
    var c = ch(); c.endgames = c.endgames || {};
    if (!eg.id) {
      box.innerHTML = '<p class="page-sub">הסיומים האלה מופיעים בהמון משחקים. אתה משחק את הצד החזק, והמחשב מתגונן הכי טוב שהוא יכול. המטרה: לסיים במעט מסעים.</p><div class="cs-grid">' + ENDGAMES.map(function (e) {
        var b = c.endgames[e.id];
        return '<button class="cs-op" data-eg="' + e.id + '"><b>' + esc(e.t) + '</b><span class="page-sub">' + (e.goal === 'mate' ? '🎯 תן מט' : '👑 הכתר רגלי') + ' · יעד: ' + e.par + ' מסעים</span><span class="page-sub">' + (b ? '✅ השיא שלך: ' + b + ' מסעים' + (b <= e.par ? ' ⭐' : '') : 'עוד לא נפתר') + '</span></button>';
      }).join('') + '</div>';
      U().on(box, '[data-eg]', 'click', function (b) { startEg(b.dataset.eg); renderEndgames(box); });
      return;
    }
    var e = ENDGAMES.filter(function (x) { return x.id === eg.id; })[0];
    box.innerHTML = '<button class="btn btn-ghost btn-sm" id="eg-back">→ כל הסיומים</button><h3 style="margin:8px 0 4px;">' + esc(e.t) + '</h3>' +
      '<div class="cb-layout"><div class="cb-wrap" id="eg-board"></div><div class="cb-side">' +
      '<div class="cb-status" aria-live="polite">' + (eg.result === 'win' ? '🏆 <b>הצלחת ב-' + eg.moves + ' מסעים!</b>' + (eg.moves <= e.par ? ' ⭐ בתוך היעד' : ' (היעד: ' + e.par + ')') : eg.result ? '❌ <b>' + eg.result + '</b>' : eg.thinking ? 'המחשב מתגונן…' : 'מסעים: <b class="num">' + eg.moves + '</b> · יעד: ' + e.par) + '</div>' +
      '<div class="fx-btn-row"><button class="btn btn-ghost btn-sm" id="eg-reset">↺ התחל מחדש</button><button class="btn btn-ghost btn-sm" id="eg-hint"' + (eg.result ? ' disabled' : '') + '>💡 רמז</button></div>' +
      '<div class="fx-tip">💡 ' + esc(e.tip) + '</div></div></div>';
    mountBoard(box.querySelector('#eg-board'), {
      getState: function () { return eg.s; }, canMove: function (t) { return !eg.result && !eg.thinking && t === 'w'; }, flip: function () { return false; },
      extra: function () { return { last: eg.last, hint: eg.hint }; },
      onMove: function (m) { eg.hint = null; eg.s = X.make(eg.s, m); eg.moves++; eg.last = { from: m.from, to: m.to }; checkEg(e, box); }
    }).paint();
    box.querySelector('#eg-back').addEventListener('click', function () { eg.id = null; renderEndgames(box); });
    box.querySelector('#eg-reset').addEventListener('click', function () { startEg(e.id); renderEndgames(box); });
    box.querySelector('#eg-hint').addEventListener('click', function () { var m = X.bestMove(eg.s, eg.s.b.indexOf('Q') >= 0 ? 3 : 4, function () { return 0; }); if (m) { eg.hint = { from: m.from, to: m.to }; renderEndgames(box); } });
  }
  function startEg(id) { var e = ENDGAMES.filter(function (x) { return x.id === id; })[0]; eg = { id: id, s: X.parseFEN(e.fen), moves: 0, last: null, result: null, thinking: false, hint: null }; }
  function queenSafe(s) { var q = s.b.indexOf('Q'); return q >= 0 && !X.legal(s).some(function (m) { return m.to === q; }); }
  function checkEg(e, box) {
    var st = X.status(eg.s);
    if (st === 'mate') return egWin(e, box);
    if (st === 'stalemate') { eg.result = 'פט! זה תיקו. נסה שוב, ותשאיר למלך משבצת לזוז'; sfx('wrong'); return renderEndgames(box); }
    if (e.goal === 'promote' && queenSafe(eg.s)) return egWin(e, box);
    if (st === 'insufficient') { eg.result = 'אין מספיק כלים למט. נסה שוב'; sfx('wrong'); return renderEndgames(box); }
    if (eg.moves >= 50) { eg.result = '50 מסעים בלי מט. נסה שוב'; return renderEndgames(box); }
    eg.thinking = true; renderEndgames(box);
    setTimeout(function () {
      var m = X.bestMove(eg.s, 3, function () { return 0; });
      eg.thinking = false;
      if (m) { moveSound(eg.s, m); eg.s = X.make(eg.s, m); eg.last = { from: m.from, to: m.to }; }
      var st2 = X.status(eg.s);
      if (st2 === 'insufficient' || (e.goal === 'promote' && eg.s.b.indexOf('P') < 0 && eg.s.b.indexOf('Q') < 0)) eg.result = 'היריב הצליח לעצור אותך. נסה שוב';
      if (document.body.contains(box)) renderEndgames(box);
    }, 200);
  }
  function egWin(e, box) {
    var c = ch(); c.endgames = c.endgames || {};
    eg.result = 'win'; var prev = c.endgames[e.id];
    if (!prev || eg.moves < prev) c.endgames[e.id] = eg.moves;
    save(); confetti(eg.moves <= e.par ? 140 : 70); sfx('end');
    if (api().grantXPOnce('chesseg:' + e.id, 20, 'chess', { label: 'סיום שחמט' })) api().flushXP();
    renderEndgames(box);
  }

  /* ================= page ================= */
  var TABS = [['play', '♟ שחק'], ['puzzles', '🧩 פאזלים'], ['openings', '📖 פתיחות'], ['endgames', '🏰 סיומים'], ['learn', '🎓 למד'], ['log', '📈 התקדמות']];
  function render(el) {
    var c = ch();
    var solvedAll = Object.keys(c.solved).length, wins = c.games.filter(function (x) { return x.result === 'win'; }).length;
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">שחמט</h2><p class="page-sub">משחקים נגד המחשב, פאזלים, פתיחות ושיעורים, ומעקב אחרי ההתקדמות שלך</p></div></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('פאזלים שנפתרו', '<span class="num">' + solvedAll + '</span>') + U().kpi('רצף פאזלים', '<span class="num">' + pzStreak() + '</span> ימים') + U().kpi('ניצחונות', '<span class="num">' + wins + '</span>') + U().kpi('דירוג', c.ratings.length ? '<span class="num">' + c.ratings[c.ratings.length - 1].r + '</span>' : '—') + '</div>' +
      '<div class="cs-tabs" role="tablist">' + TABS.map(function (t) { return '<button role="tab" class="cs-tab' + (c.tab === t[0] ? ' on' : '') + '" aria-selected="' + (c.tab === t[0]) + '" data-ctab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="card fx-card-gap" id="cs-body"></div>';
    U().on(el, '[data-ctab]', 'click', function (b) { if (rv.rec) closeReview(); if (rush.on && b.dataset.ctab !== 'puzzles') stopRush(null); c.tab = b.dataset.ctab; save(); render(el); });
    var box = el.querySelector('#cs-body');
    if (rv.rec) { renderReview(box); return; }
    if (c.view === 'review') c.view = null;
    var R = { play: renderPlay, puzzles: renderPuzzles, openings: renderOpenings, endgames: renderEndgames, learn: renderLearn, log: renderLog };
    (R[c.tab] || renderPlay)(box);
    if (c.tab === 'play') computerTurn(box);
  }

  F.modules.push({ id: 'chess', label: 'שחמט', icon: 'chess', group: 'life', nav: true, render: render });
  F.icons.chess = '<path d="M9 21h6M8 18h8l-1-6h-6z"/><path d="M10 12V9l-1.5-1L10 4h4l1.5 4L14 9v3"/>';
  F.widgets.chess = {
    label: 'פאזל שחמט',
    html: function () { var c = ch(); return '<div class="card fx-row-between"><div><h3>🧩 פאזל שחמט</h3><div class="page-sub">🔥 רצף ' + pzStreak() + ' ימים · היום ' + (c.pzDays[tk()] || 0) + ' נפתרו</div></div><button class="btn btn-primary" data-chess-pz>פתור</button></div>'; },
    wire: function (n) { U().on(n, '[data-chess-pz]', 'click', function () { ch().tab = 'puzzles'; save(); api().showPanel('chess'); }); }
  };
  F.chess = { OPENINGS: OPENINGS, PZ: PZ, opLine: opLine, ENDGAMES: ENDGAMES, openReview: openReview, analyzeGame: analyzeGame, summary: summary };
})();
