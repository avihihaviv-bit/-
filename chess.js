/* Maslul chess: a small, complete rules engine (legal moves, check, mate, stalemate, castling,
   en passant, promotion, SAN), a simple computer opponent, and the "שחמט" page:
   play vs computer, mate puzzles, openings trainer, lessons, coordinates game, and a training log.
   The engine part (MaslulChess) is pure so it can be unit-tested in Node. */
(function (root) {
  'use strict';
  var FILES = 'abcdefgh';
  function sqName(i) { return FILES[i & 7] + (8 - (i >> 3)); }
  function sqIndex(n) { return (8 - +n[1]) * 8 + FILES.indexOf(n[0]); }
  function color(p) { return !p ? null : p === p.toUpperCase() ? 'w' : 'b'; }
  function other(c) { return c === 'w' ? 'b' : 'w'; }

  function parseFEN(fen) {
    var parts = String(fen).trim().split(/\s+/), b = [], rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('bad fen');
    rows.forEach(function (r) { for (var i = 0; i < r.length; i++) { var ch = r[i]; if (/\d/.test(ch)) for (var k = 0; k < +ch; k++) b.push(''); else b.push(ch); } });
    if (b.length !== 64) throw new Error('bad fen');
    return { b: b, turn: parts[1] || 'w', castle: parts[2] && parts[2] !== '-' ? parts[2] : '', ep: parts[3] && parts[3] !== '-' ? sqIndex(parts[3]) : -1, half: +(parts[4] || 0), full: +(parts[5] || 1) };
  }
  function toFEN(s) {
    var out = '';
    for (var r = 0; r < 8; r++) { var e = 0; for (var f = 0; f < 8; f++) { var p = s.b[r * 8 + f]; if (!p) e++; else { if (e) { out += e; e = 0; } out += p; } } if (e) out += e; if (r < 7) out += '/'; }
    return out + ' ' + s.turn + ' ' + (s.castle || '-') + ' ' + (s.ep >= 0 ? sqName(s.ep) : '-') + ' ' + s.half + ' ' + s.full;
  }
  var START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  function on(r, f) { return r >= 0 && r < 8 && f >= 0 && f < 8; }

  // is square `sq` attacked by side `by`?
  function attacked(s, sq, by) {
    var r = sq >> 3, f = sq & 7, b = s.b, i, rr, ff, p;
    var pr = by === 'w' ? r + 1 : r - 1, pawn = by === 'w' ? 'P' : 'p';
    if (on(pr, f - 1) && b[pr * 8 + f - 1] === pawn) return true;
    if (on(pr, f + 1) && b[pr * 8 + f + 1] === pawn) return true;
    var kn = by === 'w' ? 'N' : 'n', kg = by === 'w' ? 'K' : 'k';
    for (i = 0; i < 8; i++) { rr = r + KN[i][0]; ff = f + KN[i][1]; if (on(rr, ff) && b[rr * 8 + ff] === kn) return true; }
    for (i = 0; i < 8; i++) { rr = r + KG[i][0]; ff = f + KG[i][1]; if (on(rr, ff) && b[rr * 8 + ff] === kg) return true; }
    var bq = by === 'w' ? 'BQ' : 'bq', rq = by === 'w' ? 'RQ' : 'rq';
    function ray(dirs, set) {
      for (var d = 0; d < 4; d++) { rr = r + dirs[d][0]; ff = f + dirs[d][1]; while (on(rr, ff)) { p = b[rr * 8 + ff]; if (p) { if (set.indexOf(p) >= 0) return true; break; } rr += dirs[d][0]; ff += dirs[d][1]; } }
      return false;
    }
    return ray(DIAG, bq) || ray(ORTH, rq);
  }
  function kingSq(s, c) { var k = c === 'w' ? 'K' : 'k'; return s.b.indexOf(k); }
  function inCheck(s, c) { var k = kingSq(s, c || s.turn); return k >= 0 && attacked(s, k, other(c || s.turn)); }

  function pseudo(s) {
    var mv = [], b = s.b, c = s.turn;
    function add(from, to, extra) { var m = { from: from, to: to }; if (extra) for (var k in extra) m[k] = extra[k]; mv.push(m); }
    for (var i = 0; i < 64; i++) {
      var p = b[i]; if (!p || color(p) !== c) continue;
      var r = i >> 3, f = i & 7, t = p.toLowerCase(), rr, ff, j, d;
      if (t === 'p') {
        var dir = c === 'w' ? -1 : 1, startR = c === 'w' ? 6 : 1, lastR = c === 'w' ? 0 : 7;
        var pushP = function (from, to) { if ((to >> 3) === lastR) ['q', 'r', 'b', 'n'].forEach(function (pp) { add(from, to, { promo: pp }); }); else add(from, to); };
        rr = r + dir;
        if (on(rr, f) && !b[rr * 8 + f]) { pushP(i, rr * 8 + f); if (r === startR && !b[(r + 2 * dir) * 8 + f]) add(i, (r + 2 * dir) * 8 + f, { dbl: true }); }
        [-1, 1].forEach(function (df) { var ff2 = f + df; if (!on(rr, ff2)) return; var to = rr * 8 + ff2; if (b[to] && color(b[to]) !== c) pushP(i, to); else if (to === s.ep) add(i, to, { ep: true }); });
      } else if (t === 'n' || t === 'k') {
        var offs = t === 'n' ? KN : KG;
        for (j = 0; j < 8; j++) { rr = r + offs[j][0]; ff = f + offs[j][1]; if (!on(rr, ff)) continue; var q = b[rr * 8 + ff]; if (!q || color(q) !== c) add(i, rr * 8 + ff); }
        if (t === 'k') {
          var home = c === 'w' ? 60 : 4, K = c === 'w' ? 'K' : 'k', Q = c === 'w' ? 'Q' : 'q', R = c === 'w' ? 'R' : 'r', o = other(c);
          if (i === home && !attacked(s, home, o)) {
            if (s.castle.indexOf(K) >= 0 && !b[home + 1] && !b[home + 2] && b[home + 3] === R && !attacked(s, home + 1, o) && !attacked(s, home + 2, o)) add(i, home + 2, { castle: 'k' });
            if (s.castle.indexOf(Q) >= 0 && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === R && !attacked(s, home - 1, o) && !attacked(s, home - 2, o)) add(i, home - 2, { castle: 'q' });
          }
        }
      } else {
        var dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : DIAG.concat(ORTH);
        for (d = 0; d < dirs.length; d++) { rr = r + dirs[d][0]; ff = f + dirs[d][1]; while (on(rr, ff)) { var q2 = b[rr * 8 + ff]; if (!q2) add(i, rr * 8 + ff); else { if (color(q2) !== c) add(i, rr * 8 + ff); break; } rr += dirs[d][0]; ff += dirs[d][1]; } }
      }
    }
    return mv;
  }
  function make(s, m) {
    var b = s.b.slice(), p = b[m.from], c = s.turn, cap = b[m.to];
    b[m.to] = m.promo ? (c === 'w' ? m.promo.toUpperCase() : m.promo) : p; b[m.from] = '';
    if (m.ep) { b[m.to + (c === 'w' ? 8 : -8)] = ''; cap = c === 'w' ? 'p' : 'P'; }
    if (m.castle === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
    if (m.castle === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
    var cs = s.castle;
    if (p === 'K') cs = cs.replace(/[KQ]/g, ''); if (p === 'k') cs = cs.replace(/[kq]/g, '');
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(function (x) { if (m.from === x[0] || m.to === x[0]) cs = cs.replace(x[1], ''); });
    return { b: b, turn: other(c), castle: cs, ep: m.dbl ? (m.from + m.to) / 2 : -1, half: (p.toLowerCase() === 'p' || cap) ? 0 : s.half + 1, full: s.full + (c === 'b' ? 1 : 0) };
  }
  function legal(s) { var c = s.turn; return pseudo(s).filter(function (m) { return !inCheck(make(s, m), c); }); }
  function insufficient(s) {
    var pcs = s.b.filter(function (p) { return p && p.toLowerCase() !== 'k'; });
    if (!pcs.length) return true;
    return pcs.length === 1 && /[bn]/i.test(pcs[0]);
  }
  function status(s) {
    var l = legal(s);
    if (!l.length) return inCheck(s) ? 'mate' : 'stalemate';
    if (insufficient(s)) return 'insufficient';
    if (s.half >= 100) return 'fifty';
    return inCheck(s) ? 'check' : 'ok';
  }
  function san(s, m) {
    var p = s.b[m.from], t = p.toLowerCase(), out;
    if (m.castle) out = m.castle === 'k' ? 'O-O' : 'O-O-O';
    else {
      var cap = !!s.b[m.to] || m.ep;
      if (t === 'p') out = (cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
      else {
        var amb = legal(s).filter(function (x) { return x.to === m.to && x.from !== m.from && s.b[x.from] === p; }), dis = '';
        if (amb.length) {
          var sameF = amb.some(function (x) { return (x.from & 7) === (m.from & 7); }), sameR = amb.some(function (x) { return (x.from >> 3) === (m.from >> 3); });
          dis = !sameF ? FILES[m.from & 7] : !sameR ? String(8 - (m.from >> 3)) : sqName(m.from);
        }
        out = t.toUpperCase() + dis + (cap ? 'x' : '') + sqName(m.to);
      }
    }
    var n = make(s, m), st = status(n);
    return out + (st === 'mate' ? '#' : inCheck(n) ? '+' : '');
  }
  function fromSAN(s, text) {
    var clean = String(text).replace(/[+#!?]/g, '').replace(/0/g, 'O');
    var l = legal(s);
    for (var i = 0; i < l.length; i++) if (san(s, l[i]).replace(/[+#]/g, '') === clean) return l[i];
    return null;
  }
  function uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo || ''); }

  /* ---------- computer opponent ---------- */
  var VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var CENTER = [0, 1, 2, 3, 3, 2, 1, 0];
  function evaluate(s) {
    var sc = 0;
    for (var i = 0; i < 64; i++) {
      var p = s.b[i]; if (!p) continue;
      var t = p.toLowerCase(), r = i >> 3, f = i & 7, v = VAL[t], sign = color(p) === 'w' ? 1 : -1;
      if (t === 'n' || t === 'b') v += (CENTER[r] + CENTER[f]) * 4;
      if (t === 'p') { v += (sign === 1 ? 6 - r : r - 1) * 8; if (f >= 2 && f <= 5) v += CENTER[r] * 3; }
      if (t === 'q') v += (CENTER[r] + CENTER[f]) * 1;
      sc += sign * v;
    }
    sc += mopUp(s);
    return s.turn === 'w' ? sc : -sc;
  }
  // lone king vs mating material: reward pushing it to the edge and bringing the other king close
  function mopUp(s) {
    var wm = 0, bm = 0, wk = -1, bk = -1;
    for (var i = 0; i < 64; i++) { var p = s.b[i]; if (!p) continue; if (p === 'K') wk = i; else if (p === 'k') bk = i; else if (color(p) === 'w') wm += VAL[p.toLowerCase()]; else bm += VAL[p.toLowerCase()]; }
    if (wk < 0 || bk < 0 || (wm && bm) || (!wm && !bm)) return 0;
    var strongW = wm > 0, weak = strongW ? bk : wk, strong = strongW ? wk : bk, mat = strongW ? wm : bm;
    if (mat < 500) return 0;
    var wr = weak >> 3, wf = weak & 7, edge = Math.max(3 - wr, wr - 4) + Math.max(3 - wf, wf - 4);
    var dist = Math.abs(wr - (strong >> 3)) + Math.abs(wf - (strong & 7));
    var bonus = edge * 20 + (14 - dist) * 6;
    return strongW ? bonus : -bonus;
  }
  function ordered(s) {
    return legal(s).map(function (m) { var cap = s.b[m.to]; return { m: m, k: (cap ? VAL[cap.toLowerCase()] * 10 - VAL[s.b[m.from].toLowerCase()] : 0) + (m.promo === 'q' ? 800 : 0) }; })
      .sort(function (a, b) { return b.k - a.k; }).map(function (x) { return x.m; });
  }
  function search(s, depth, alpha, beta, ply) {
    var moves = ordered(s);
    if (!moves.length) return inCheck(s) ? -100000 + ply : 0;
    if (depth <= 0) return quiesce(s, alpha, beta, 0, ply);
    for (var i = 0; i < moves.length; i++) {
      var v = -search(make(s, moves[i]), depth - 1, -beta, -alpha, ply + 1);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  // cheap test: could the piece landing on m.to attack the enemy king (direct checks only)?
  function mayCheck(s, m, k) {
    var p = s.b[m.from], t = (m.promo || p).toLowerCase(), to = m.to, r = to >> 3, f = to & 7, kr = k >> 3, kf = k & 7, dr = kr - r, df = kf - f;
    if (t === 'n') return (Math.abs(dr) === 1 && Math.abs(df) === 2) || (Math.abs(dr) === 2 && Math.abs(df) === 1);
    if (t === 'p') return Math.abs(df) === 1 && dr === (color(p) === 'w' ? -1 : 1);
    if (t === 'k') return false;
    var diag = Math.abs(dr) === Math.abs(df) && dr !== 0, orth = (dr === 0) !== (df === 0);
    if (!((diag && (t === 'b' || t === 'q')) || (orth && (t === 'r' || t === 'q')))) return false;
    var sr = dr === 0 ? 0 : dr > 0 ? 1 : -1, sf = df === 0 ? 0 : df > 0 ? 1 : -1, rr = r + sr, ff = f + sf;
    while (rr !== kr || ff !== kf) { var q = rr * 8 + ff; if (s.b[q] && q !== m.from) return false; rr += sr; ff += sf; }
    return true;
  }
  // captures (and, in the first plies, quiet checks); when in check every evasion is searched,
  // so short forcing mates beyond the horizon are still seen
  function quiesce(s, alpha, beta, d, ply, atk) {
    var me = s.turn, chk = inCheck(s), cand;
    if (chk) {
      var ev = ordered(s);
      if (!ev.length) return -100000 + ply;
      if (d > 6) return evaluate(s);
      cand = ev.map(function (m) { return { m: m, n: make(s, m) }; });
    } else {
      var stand = evaluate(s);
      if (stand >= beta) return beta;
      if (stand > alpha) alpha = stand;
      if (d > 5) return alpha;
      var ps = pseudo(s), caps = [], quiet = [], ek = (d === 0 || (atk && d < 5)) ? s.b.indexOf(me === 'w' ? 'k' : 'K') : -1;
      for (var j = 0; j < ps.length; j++) {
        var m = ps[j], cap = s.b[m.to];
        if (cap || m.ep || m.promo === 'q') caps.push({ m: m, k: (cap ? VAL[cap.toLowerCase()] * 10 : 1000) - VAL[s.b[m.from].toLowerCase()] });
        else if (ek >= 0 && !m.promo && !m.castle && mayCheck(s, m, ek)) quiet.push(m);
      }
      caps.sort(function (x, y) { return y.k - x.k; });
      cand = [];
      caps.forEach(function (x) { var n = make(s, x.m); if (!inCheck(n, me)) cand.push({ m: x.m, n: n }); });
      quiet.forEach(function (m) { var n = make(s, m); if (!inCheck(n, me) && inCheck(n, n.turn)) cand.push({ m: m, n: n }); });
    }
    for (var i = 0; i < cand.length; i++) {
      var v = -quiesce(cand[i].n, -beta, -alpha, d + 1, ply + 1, chk);
      if (v >= beta) return beta;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  // every legal move with its score (centipawns, from the mover's point of view), best first
  function scoreMoves(s, depth) {
    var moves = ordered(s), out = [];
    for (var i = 0; i < moves.length; i++) out.push({ m: moves[i], v: -search(make(s, moves[i]), depth - 1, -1e9, 1e9, 1) });
    out.sort(function (a, b) { return b.v - a.v; });
    return out;
  }
  // exact score of the played move and of the best move only (alpha-beta prunes everything worse)
  function judgeMove(s, played, depth) {
    var pv = -search(make(s, played), depth - 1, -1e9, 1e9, 1), best = { m: played, v: pv };
    var moves = ordered(s);
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i]; if (m.from === played.from && m.to === played.to && m.promo === played.promo) continue;
      var v = -search(make(s, m), depth - 1, -1e9, -best.v, 1);
      if (v > best.v) best = { m: m, v: v };
    }
    return { best: best, played: { m: played, v: pv } };
  }
  // level 1: plays loosely; 2: depth 2; 3: depth 3
  function bestMove(s, level, rnd) {
    rnd = rnd || Math.random;
    var scored = scoreMoves(s, level >= 4 ? 4 : level === 3 ? 3 : level === 2 ? 2 : 1);
    if (!scored.length) return null;
    var margin = level <= 1 ? 120 : level === 2 ? 25 : 5;
    if (scored[0].v > 90000) margin = 0; // always take a mate
    var good = scored.filter(function (x) { return x.v >= scored[0].v - margin; });
    return good[Math.floor(rnd() * good.length)].m;
  }
  // PGN text -> { start, moves: [uci...], tags } (comments, variations, NAGs and results are ignored)
  function parsePGN(text) {
    var tags = {}, t = String(text || '');
    t = t.replace(/\[(\w+)\s+"([^"]*)"\]/g, function (_, k, v) { tags[k] = v; return ' '; });
    t = t.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
    var prev; do { prev = t; t = t.replace(/\([^()]*\)/g, ' '); } while (t !== prev);
    t = t.replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)\s*$/, ' ');
    var s = parseFEN(tags.FEN || START), start = toFEN(s), moves = [];
    var toks = t.split(/\s+/).filter(Boolean);
    for (var i = 0; i < toks.length; i++) {
      var tok = toks[i].replace(/^\.+/, '').replace(/([a-h][18])([QRBN])([+#]?)$/, '$1=$2$3');
      if (!tok || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
      var m = fromSAN(s, tok);
      if (!m) return { error: 'מסע לא חוקי: ' + toks[i] + ' (מסע ' + (Math.floor(moves.length / 2) + 1) + ')', start: start, moves: moves, tags: tags };
      moves.push(uci(m)); s = make(s, m);
    }
    return { start: start, moves: moves, tags: tags };
  }

  /* ---------- puzzle checks (by search, not stored answers) ---------- */
  function isMateAfter(s, m) { return status(make(s, m)) === 'mate'; }
  function hasMateIn1(s) { return legal(s).some(function (m) { return isMateAfter(s, m); }); }
  // m forces mate in 2: every reply allows mate in 1 (and there is at least one reply, or it's mate already)
  function forcesMateIn2(s, m) {
    var n = make(s, m), replies = legal(n);
    if (!replies.length) return status(n) === 'mate';
    return replies.every(function (r) { return hasMateIn1(make(n, r)); });
  }
  function hasMateIn2(s) { return legal(s).some(function (m) { return forcesMateIn2(s, m); }); }

  var API = { START: START, parseFEN: parseFEN, toFEN: toFEN, legal: legal, make: make, status: status, inCheck: inCheck, san: san, fromSAN: fromSAN, uci: uci, sqName: sqName, sqIndex: sqIndex, color: color, bestMove: bestMove, scoreMoves: scoreMoves, judgeMove: judgeMove, parsePGN: parsePGN, evaluate: evaluate, isMateAfter: isMateAfter, hasMateIn1: hasMateIn1, forcesMateIn2: forcesMateIn2, hasMateIn2: hasMateIn2 };
  root.MaslulChess = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
