'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const X = require('../chess.js');

function perft(s, d) { if (!d) return 1; let n = 0; for (const m of X.legal(s)) n += perft(X.make(s, m), d - 1); return n; }

test('perft: start position and tricky positions match known counts', () => {
  assert.strictEqual(perft(X.parseFEN(X.START), 3), 8902);
  assert.strictEqual(perft(X.parseFEN('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'), 2), 2039);
  assert.strictEqual(perft(X.parseFEN('8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1'), 3), 2812);
  assert.strictEqual(perft(X.parseFEN('rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8'), 2), 1486);
});

test('SAN, mate and stalemate detection', () => {
  let s = X.parseFEN(X.START);
  for (const t of ['f3', 'e5', 'g4']) s = X.make(s, X.fromSAN(s, t));
  const m = X.fromSAN(s, 'Qh4');
  assert.strictEqual(X.san(s, m), 'Qh4#');
  assert.strictEqual(X.status(X.make(s, m)), 'mate');
  assert.strictEqual(X.status(X.parseFEN('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate');
});

const ui = fs.readFileSync(path.join(__dirname, '..', 'chessui.js'), 'utf8');
const PZ = JSON.parse(ui.match(/var PZ = (\{.*?\});/)[1]);

test('every puzzle is a real mate-in-1 / mate-in-2', () => {
  assert.ok(PZ.m1.length >= 30 && PZ.m2.length >= 10);
  for (const f of PZ.m1) assert.ok(X.hasMateIn1(X.parseFEN(f)), f);
  for (const f of PZ.m2) { const s = X.parseFEN(f); assert.ok(!X.hasMateIn1(s) && X.hasMateIn2(s), f); }
});

test('every opening line is legal', () => {
  const lines = [...ui.matchAll(/line: '([^']+)'/g)].map(x => x[1]);
  assert.ok(lines.length >= 8);
  for (const line of lines) {
    let s = X.parseFEN(X.START);
    for (const t of line.split(' ')) { const m = X.fromSAN(s, t); assert.ok(m, line + ' @ ' + t); s = X.make(s, m); }
  }
});

test('computer takes a mate in one', () => {
  const s = X.parseFEN('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
  for (const lvl of [1, 2, 3]) assert.ok(X.isMateAfter(s, X.bestMove(s, lvl)));
});

test('PGN import: tags, comments, variations, castling, result', () => {
  const r = X.parsePGN('[White "a"]\n[Black "b"]\n[Result "0-1"]\n1. e4 {c} e5 2. Nf3 (2. f4 exf4) Nc6 3. Bb5 a6 $1 4. Ba4 Nf6 5. O-O Be7 0-1');
  assert.strictEqual(r.error, undefined);
  assert.deepStrictEqual(r.moves.slice(-2), ['e1g1', 'f8e7']);
  assert.strictEqual(r.tags.Result, '0-1');
  assert.ok(X.parsePGN('1. e4 e5 2. Ke3').error);
  const fen = X.parsePGN('[FEN "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1"]\n1. Kd6 Kd8');
  assert.strictEqual(fen.moves.length, 2);
});

test('endgame trainer positions are legal and playable', () => {
  const fens = [...ui.matchAll(/fen: '([^']+)'/g)].map(x => x[1]);
  assert.ok(fens.length >= 5);
  for (const f of fens) {
    const s = X.parseFEN(f);
    assert.strictEqual(s.turn, 'w');
    assert.ok(!X.inCheck(s, 'b'), 'black in check while white to move: ' + f);
    assert.strictEqual(X.status(s), 'ok', f);
  }
});

test('analysis scores: the blunder in scholar\'s mate is the worst move', () => {
  const r = X.parsePGN('1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#');
  let s = X.parseFEN(r.start);
  for (let i = 0; i < 6; i++) s = X.make(s, X.legal(s).find(m => X.uci(m) === r.moves[i]));
  const sc = X.scoreMoves(s, 2);
  assert.ok(sc[0].v > 90000, 'white has mate in one after 3...Nf6');
});

test('judgeMove gives the same scores as scoring every move, and sees Légal\'s mate', () => {
  const r = X.parsePGN('1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#');
  let s = X.parseFEN(r.start); const loss = [];
  for (const u of r.moves) {
    const pm = X.legal(s).find(m => X.uci(m) === u), j = X.judgeMove(s, pm, 2), sc = X.scoreMoves(s, 2);
    assert.strictEqual(j.best.v, sc[0].v); assert.strictEqual(j.played.v, sc.find(x => X.uci(x.m) === u).v);
    loss.push(j.best.v - j.played.v); s = X.make(s, pm);
  }
  assert.strictEqual(loss[8], 0, 'Nxe5 (the sacrifice) is the best move');
  assert.ok(loss[9] > 90000, 'Bxd1 (taking the queen) walks into mate');
  assert.strictEqual(loss[10], 0, 'Bxf7+ is best');
});
