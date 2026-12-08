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
  // opts: { s, flip, sel, targets[], last{from,to}, hint{from,to}, wrong, onSquare(i), coords: bool }
  function boardHtml(o) {
    var out = '', ck = X.inCheck(o.s) ? o.s.b.indexOf(o.s.turn === 'w' ? 'K' : 'k') : -1;
    for (var v = 0; v < 64; v++) {
      var i = o.flip ? 63 - v : v, r = i >> 3, f = i & 7, p = o.s.b[i];
      var cls = 'cb-sq ' + ((r + f) % 2 ? 'dk' : 'lt');
      if (o.last && (o.last.from === i || o.last.to === i)) cls += ' last';
      if (o.sel === i) cls += ' sel';
      if (o.hint && (o.hint.from === i || o.hint.to === i)) cls += ' hint';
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
    return '<div class="cb-board' + (o.wrong ? ' wrong' : '') + '" dir="ltr">' + out + '</div>';
  }
  // interactive board controller: tap a piece, then a target
  function mountBoard(host, cfg) {
    // cfg: { getState(), canMove(color), onMove(move), flip(), extra() }
    var sel = -1;
    function paint(extra) {
      var s = cfg.getState(), targets = [];
      if (sel >= 0) targets = X.legal(s).filter(function (m) { return m.from === sel; }).map(function (m) { return m.to; });
      var o = Object.assign({ s: s, flip: cfg.flip(), sel: sel, targets: targets }, cfg.extra ? cfg.extra() : {}, extra || {});
      host.innerHTML = boardHtml(o);
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sq]'); if (!b) return;
      var i = +b.dataset.sq, s = cfg.getState();
      if (!cfg.canMove(s.turn)) return;
      var p = s.b[i];
      if (sel >= 0) {
        var ms = X.legal(s).filter(function (m) { return m.from === sel && m.to === i; });
        if (ms.length) {
          sel = -1;
          if (ms.length > 1) { pickPromo(X.color(s.b[ms[0].from]), function (pp) { cfg.onMove(ms.filter(function (m) { return m.promo === pp; })[0]); }); return; }
          cfg.onMove(ms[0]); return;
        }
      }
      sel = p && X.color(p) === s.turn && sel !== i ? i : -1;
      paint();
    });
    return { paint: paint, clear: function () { sel = -1; } };
  }
  function pickPromo(c, cb) {
    var m = U().openModal('<h3>הכתרה: למה להפוך את הרגלי?</h3><div class="cb-promo">' + ['q', 'r', 'b', 'n'].map(function (p) { return '<button class="cb-promo-b" data-pp="' + p + '"><span class="cb-pc ' + c + '">' + GLYPH[p] + '︎</span><small>' + PNAME[p] + '</small></button>'; }).join('') + '</div>', { noFocus: true });
    U().on(m, '[data-pp]', 'click', function (b) { api().closeModal(); cb(b.dataset.pp); });
  }
  function sideHe(c) { return c === 'w' ? 'לבן' : 'שחור'; }

  /* ================= play vs computer ================= */
  var LEVELS = [[1, 'מתחיל'], [2, 'בינוני'], [3, 'חזק']];
  function game() {
    var c = ch();
    if (!c.cur || !c.cur.start) c.cur = { start: X.START, moves: [], level: 1, me: 'w', over: null, id: api().uid() };
    return c.cur;
  }
  function gameState(g) { var s = X.parseFEN(g.start); g.moves.forEach(function (u) { s = X.make(s, X.legal(s).filter(function (m) { return X.uci(m) === u; })[0]); }); return s; }
  function gameSans(g) { var s = X.parseFEN(g.start), out = []; g.moves.forEach(function (u) { var m = X.legal(s).filter(function (x) { return X.uci(x) === u; })[0]; out.push(X.san(s, m)); s = X.make(s, m); }); return out; }
  function repetition(g) {
    var s = X.parseFEN(g.start), seen = {}, key = function (x) { return X.toFEN(x).split(' ').slice(0, 4).join(' '); };
    seen[key(s)] = 1;
    for (var i = 0; i < g.moves.length; i++) { var u = g.moves[i]; s = X.make(s, X.legal(s).filter(function (m) { return X.uci(m) === u; })[0]); var k = key(s); seen[k] = (seen[k] || 0) + 1; if (seen[k] >= 3) return true; }
    return false;
  }
  function endText(st, s) {
    if (st === 'mate') return 'מט! ' + sideHe(s.turn === 'w' ? 'b' : 'w') + ' ניצח';
    return { stalemate: 'פט: תיקו (אין מסעים חוקיים)', insufficient: 'תיקו: אין מספיק כלים למט', fifty: 'תיקו: חוק 50 המסעים', repetition: 'תיקו: חזרה משולשת' }[st] || '';
  }
  function finishGame(g, st, s) {
    if (g.over) return;
    var res = st === 'mate' ? (s.turn === g.me ? 'loss' : 'win') : 'draw';
    g.over = res;
    ch().games.unshift({ id: g.id, date: tk(), result: res, opp: 'מחשב · ' + LEVELS[g.level - 1][1], platform: 'מסלול', moves: Math.ceil(g.moves.length / 2), note: '' });
    var xp = res === 'win' ? 25 : 10;
    if (api().grantXPOnce('chessgame:' + g.id, xp, 'chess', { label: 'משחק שחמט' })) api().flushXP();
    if (res === 'win') confetti(140);
    save();
  }
  var playUI = { hint: null, thinking: false };
  function renderPlay(box) {
    var g = game(), s = gameState(g), st = X.status(s);
    if (st !== 'mate' && st !== 'stalemate' && st !== 'insufficient' && st !== 'fifty' && repetition(g)) st = 'repetition';
    var ended = /mate|stalemate|insufficient|fifty|repetition/.test(st) && st !== 'check';
    if (ended && !g.over) finishGame(g, st, s);
    var sans = gameSans(g), pairs = '';
    for (var i = 0; i < sans.length; i += 2) pairs += '<span class="cb-mv"><b class="num">' + (i / 2 + 1) + '.</b> ' + sans[i] + (sans[i + 1] ? ' ' + sans[i + 1] : '') + '</span>';
    var statusLine = ended ? '<b>' + endText(st, s) + '</b>' : playUI.thinking ? 'המחשב חושב…' : s.turn === g.me ? 'תורך (' + sideHe(g.me) + ')' + (st === 'check' ? ' · <b>שח!</b>' : '') : 'תור המחשב';
    box.innerHTML = '<div class="cb-layout"><div class="cb-wrap" id="pl-board"></div><div class="cb-side">' +
      '<div class="cb-status" aria-live="polite">' + statusLine + '</div>' +
      '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" id="pl-new">' + ic('plus') + 'משחק חדש</button><button class="btn btn-ghost btn-sm" id="pl-undo"' + (g.moves.length && !playUI.thinking ? '' : ' disabled') + '>↶ חזור מסע</button><button class="btn btn-ghost btn-sm" id="pl-hint"' + (ended || s.turn !== g.me ? ' disabled' : '') + '>💡 רמז</button></div>' +
      '<div class="page-sub">רמה: <b>' + LEVELS[g.level - 1][1] + '</b> · אתה משחק ב' + sideHe(g.me) + '</div>' +
      '<div class="cb-moves">' + (pairs || '<span class="page-sub">המסעים יופיעו כאן</span>') + '</div>' +
      (ended ? '<div class="fx-tip">' + (g.over === 'win' ? '🏆 ניצחון! +25 XP' : g.over === 'loss' ? 'הפסד הוא שיעור. נסה לזהות איפה המשחק התהפך, ואז משחק חדש.' : '🤝 תיקו. +10 XP') + '</div>' : '') +
      '</div></div>';
    var ctl = mountBoard(box.querySelector('#pl-board'), {
      getState: function () { return gameState(g); },
      canMove: function (turn) { return !g.over && !playUI.thinking && turn === g.me; },
      flip: function () { return g.me === 'b'; },
      extra: function () { var l = lastMove(g); return { last: l, hint: playUI.hint }; },
      onMove: function (m) { playUI.hint = null; g.moves.push(X.uci(m)); save(); renderPlay(box); computerTurn(box); }
    });
    ctl.paint();
    box.querySelector('#pl-new').addEventListener('click', function () { newGameDialog(function () { renderPlay(box); computerTurn(box); }); });
    box.querySelector('#pl-undo').addEventListener('click', function () {
      if (g.over) g.over = null; // undoing out of a finished game reopens it (the logged result stays)
      g.moves.pop(); if (g.moves.length && gameState(g).turn !== g.me) g.moves.pop();
      playUI.hint = null; save(); renderPlay(box);
    });
    box.querySelector('#pl-hint').addEventListener('click', function () {
      var m = X.bestMove(gameState(g), 3, function () { return 0; });
      if (m) { playUI.hint = { from: m.from, to: m.to }; renderPlay(box); }
    });
  }
  function lastMove(g) { if (!g.moves.length) return null; var u = g.moves[g.moves.length - 1]; return { from: X.sqIndex(u.slice(0, 2)), to: X.sqIndex(u.slice(2, 4)) }; }
  function computerTurn(box) {
    var g = game(), s = gameState(g);
    if (g.over || s.turn === g.me || /mate|stalemate|insufficient|fifty/.test(X.status(s)) || repetition(g)) return;
    playUI.thinking = true; renderPlay(box);
    setTimeout(function () {
      var m = X.bestMove(gameState(g), g.level);
      playUI.thinking = false;
      if (m && game() === g) { g.moves.push(X.uci(m)); save(); }
      if (document.body.contains(box)) renderPlay(box);
    }, 250);
  }
  function newGameDialog(after) {
    var c = ch(), prev = c.cur || {}, lvl = prev.level || 1, me = prev.me || 'w';
    var m = U().openModal('<h3>♟ משחק חדש נגד המחשב</h3><div class="field"><label>רמה</label><div class="cl-chips">' + LEVELS.map(function (l) { return '<button type="button" class="cl-chip' + (l[0] === lvl ? ' on' : '') + '" data-lvl="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>אני משחק ב</label><div class="cl-chips"><button type="button" class="cl-chip' + (me === 'w' ? ' on' : '') + '" data-me="w">⚪ לבן</button><button type="button" class="cl-chip' + (me === 'b' ? ' on' : '') + '" data-me="b">⚫ שחור</button></div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="ng-go">התחל</button><button class="btn btn-ghost" id="ng-x" aria-label="ביטול">' + ic('x') + '</button></div>', { noFocus: true });
    U().on(m, '[data-lvl]', 'click', function (b) { lvl = +b.dataset.lvl; m.querySelectorAll('[data-lvl]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    U().on(m, '[data-me]', 'click', function (b) { me = b.dataset.me; m.querySelectorAll('[data-me]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#ng-x').addEventListener('click', api().closeModal);
    m.querySelector('#ng-go').addEventListener('click', function () { c.cur = { start: X.START, moves: [], level: lvl, me: me, over: null, id: api().uid() }; playUI.hint = null; save(); api().closeModal(); after(); });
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
  function renderPuzzles(box) {
    var c = ch();
    if (pz.idx == null) pickPuzzle(pz.kind);
    var list = pzList(), solvedN = list.filter(function (_, j) { return c.solved[pzKey(pz.kind, j)]; }).length, me = X.parseFEN(list[pz.idx]).turn;
    box.innerHTML = '<div class="fx-row-between" style="flex-wrap:wrap;gap:8px;"><div class="cl-chips"><button class="cl-chip' + (pz.kind === 'm1' ? ' on' : '') + '" data-pk="m1">מט ב-1</button><button class="cl-chip' + (pz.kind === 'm2' ? ' on' : '') + '" data-pk="m2">מט ב-2</button></div>' +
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
    U().on(box, '[data-pk]', 'click', function (b) { pickPuzzle(b.dataset.pk); renderPuzzles(box); });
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
      pz.wrong = true; pz.msg = '❌ זה לא מט' + (pz.kind === 'm2' && pz.stage === 0 ? ' בכפייה' : '') + '. נסה מסע אחר.';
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
    save();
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
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>♟ יומן משחקים</h3><button class="btn btn-ghost btn-sm" id="lg-game">' + ic('plus') + 'הוסף משחק</button></div>' +
      '<div class="fx-mini-stats"><span><b class="num">' + w + '</b> ניצחונות</span><span><b class="num">' + d + '</b> תיקו</span><span><b class="num">' + l + '</b> הפסדים</span>' + (g.length ? '<span><b class="num">' + Math.round(w / g.length * 100) + '%</b> ניצחון</span>' : '') + '</div>' +
      (g.length ? '<div class="cs-games">' + g.slice(0, 30).map(function (x) { return '<div class="cs-game"><span class="cs-res ' + x.result + '">' + { win: 'נ', loss: 'ה', draw: 'ת' }[x.result] + '</span><div style="flex:1;min-width:0;"><b>' + esc(x.opp || 'יריב') + '</b> <span class="page-sub">' + U().fmtDate(x.date) + (x.platform ? ' · ' + esc(x.platform) : '') + '</span>' + (x.note ? '<div class="page-sub">📝 ' + esc(x.note) + '</div>' : '') + '</div><button class="fx-mini" data-gnote="' + x.id + '" aria-label="מה למדתי">📝</button><button class="fx-mini" data-gdel="' + x.id + '" aria-label="מחק">×</button></div>'; }).join('') + '</div>' : '<p class="page-sub">עוד אין משחקים. משחקים נגד המחשב נרשמים לבד, ואפשר להוסיף משחקים מאתרים אחרים.</p>') + '</div>' +
      '<div class="card fx-card-gap"><h3>📝 מה אני לומד (הערות שלי)</h3><textarea id="lg-notes" class="fx-note-body" style="min-height:110px;" placeholder="למשל: אני מפסיד הרבה כי לא בודק מה היריב מאיים…">' + esc(c.notes || '') + '</textarea></div>';
    U().on(box, '[data-plan]', 'change', function (cb) {
      c.plan.done[cb.dataset.plan] = cb.checked; save();
      if (PLAN.every(function (p) { return c.plan.done[p[0]]; })) { confetti(80); if (api().grantXPOnce('chessplan:' + k, 20, 'chess', { label: 'תוכנית שחמט' })) api().flushXP(); }
      renderLog(box);
    });
    box.querySelector('#lg-rate').addEventListener('click', function () { rateDialog(function () { renderLog(box); }); });
    box.querySelector('#lg-game').addEventListener('click', function () { gameDialog(null, function () { renderLog(box); }); });
    U().on(box, '[data-gnote]', 'click', function (b) { gameDialog(c.games.filter(function (x) { return x.id === b.dataset.gnote; })[0], function () { renderLog(box); }); });
    U().on(box, '[data-gdel]', 'click', function (b) { api().openConfirmModal('למחוק את המשחק מהיומן?', function () { c.games = c.games.filter(function (x) { return x.id !== b.dataset.gdel; }); save(); renderLog(box); }); });
    box.querySelector('#lg-notes').addEventListener('input', U().debounce(function (e) { c.notes = e.target.value; save(); }, 500));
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

  /* ================= page ================= */
  var TABS = [['play', '♟ שחק'], ['puzzles', '🧩 פאזלים'], ['openings', '📖 פתיחות'], ['learn', '🎓 למד'], ['log', '📈 התקדמות']];
  function render(el) {
    var c = ch();
    var solvedAll = Object.keys(c.solved).length, wins = c.games.filter(function (x) { return x.result === 'win'; }).length;
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">שחמט</h2><p class="page-sub">משחקים נגד המחשב, פאזלים, פתיחות ושיעורים, ומעקב אחרי ההתקדמות שלך</p></div></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('פאזלים שנפתרו', '<span class="num">' + solvedAll + '</span>') + U().kpi('רצף פאזלים', '<span class="num">' + pzStreak() + '</span> ימים') + U().kpi('ניצחונות', '<span class="num">' + wins + '</span>') + U().kpi('דירוג', c.ratings.length ? '<span class="num">' + c.ratings[c.ratings.length - 1].r + '</span>' : '—') + '</div>' +
      '<div class="cs-tabs" role="tablist">' + TABS.map(function (t) { return '<button role="tab" class="cs-tab' + (c.tab === t[0] ? ' on' : '') + '" aria-selected="' + (c.tab === t[0]) + '" data-ctab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="card fx-card-gap" id="cs-body"></div>';
    U().on(el, '[data-ctab]', 'click', function (b) { c.tab = b.dataset.ctab; save(); render(el); });
    var box = el.querySelector('#cs-body');
    ({ play: renderPlay, puzzles: renderPuzzles, openings: renderOpenings, learn: renderLearn, log: renderLog })[c.tab](box);
    if (c.tab === 'play') computerTurn(box);
  }

  F.modules.push({ id: 'chess', label: 'שחמט', icon: 'chess', group: 'life', nav: true, render: render });
  F.icons.chess = '<path d="M9 21h6M8 18h8l-1-6h-6z"/><path d="M10 12V9l-1.5-1L10 4h4l1.5 4L14 9v3"/>';
  F.widgets.chess = {
    label: 'פאזל שחמט',
    html: function () { var c = ch(); return '<div class="card fx-row-between"><div><h3>🧩 פאזל שחמט</h3><div class="page-sub">🔥 רצף ' + pzStreak() + ' ימים · היום ' + (c.pzDays[tk()] || 0) + ' נפתרו</div></div><button class="btn btn-primary" data-chess-pz>פתור</button></div>'; },
    wire: function (n) { U().on(n, '[data-chess-pz]', 'click', function () { ch().tab = 'puzzles'; save(); api().showPanel('chess'); }); }
  };
  F.chess = { OPENINGS: OPENINGS, PZ: PZ, opLine: opLine };
})();
