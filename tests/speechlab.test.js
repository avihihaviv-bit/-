const test = require('node:test');
const assert = require('node:assert');
const Lab = require('../speechlab.js');

// deterministic PRNG
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
// band-limited noise: many random-phase sines inside [lo, hi]
function bandNoise(n, sr, lo, hi, amp, r) {
  const out = new Float32Array(n), K = 120;
  const comps = []; for (let i = 0; i < K; i++) comps.push([lo + (hi - lo) * r(), 2 * Math.PI * r()]);
  for (let t = 0; t < n; t++) { let v = 0; for (const [f, ph] of comps) v += Math.sin(2 * Math.PI * f * t / sr + ph); out[t] = v / Math.sqrt(K) * amp; }
  return out;
}
function vowel(n, sr, amp) { const out = new Float32Array(n); for (let t = 0; t < n; t++) { let v = 0; for (let h = 1; h <= 18; h++) v += Math.sin(2 * Math.PI * 140 * h * t / sr) / h; out[t] = v * amp * 0.5; } return out; }
function word(sr, fric, opts = {}) {
  const r = rng(opts.seed || 7), parts = [];
  const sil = n => bandNoise(n, sr, 100, 8000, opts.noise || 0.0006, r);
  parts.push(sil(sr * 0.25 | 0), vowel(sr * 0.18 | 0, sr, 0.3));
  if (fric) parts.push(bandNoise(sr * (opts.dur || 0.18) | 0, sr, fric[0], fric[1], opts.famp || 0.12, r));
  parts.push(vowel(sr * 0.2 | 0, sr, 0.3), sil(sr * 0.25 | 0));
  const len = parts.reduce((a, p) => a + p.length, 0), x = new Float32Array(len); let o = 0;
  for (const p of parts) { x.set(p, o); o += p.length; }
  if (opts.bg) { const b = bandNoise(len, sr, 200, 10000, opts.bg, r); for (let i = 0; i < len; i++) x[i] += b[i]; }
  return x;
}

test('fft finds a pure tone', () => {
  const n = 1024, re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = Math.sin(2 * Math.PI * 64 * i / n);
  Lab.fft(re, im);
  let best = 0, bk = 0; for (let k = 1; k < n / 2; k++) { const p = re[k] * re[k] + im[k] * im[k]; if (p > best) { best = p; bk = k; } }
  assert.strictEqual(bk, 64);
});

test('/s/-like hiss (5.5–9 kHz) → s, confident', () => {
  for (const sr of [44100, 48000]) {
    const r = Lab.analyze(word(sr, [5500, 9000]), sr);
    assert.strictEqual(r.verdict, 's', JSON.stringify(r.reasons) + ' m=' + r.m);
    assert.ok(r.conf >= 0.6, 'conf ' + r.conf);
    assert.strictEqual(r.position, 'middle');
    assert.strictEqual(Lab.judge(r, 's').status, 'correct');
    assert.strictEqual(Lab.judge(r, 'sh').status, 'wrong');
  }
});

test('/ʃ/-like hiss (2.2–4 kHz) → sh', () => {
  const r = Lab.analyze(word(48000, [2200, 4000]), 48000);
  assert.strictEqual(r.verdict, 'sh', JSON.stringify(r.reasons) + ' m=' + r.m);
  assert.ok(r.m < 4300);
  assert.strictEqual(Lab.judge(r, 'sh').status, 'correct');
});

test('in-between hiss → no verdict ("between")', () => {
  const r = Lab.analyze(word(48000, [4300, 5300]), 48000);
  assert.strictEqual(r.verdict, null, 'm=' + r.m);
  assert.ok(r.reasons.includes('between'));
  assert.strictEqual(Lab.judge(r, 's').status, 'unsure');
});

test('honest failures: silence, vowel only, low sample rate, clipping, noise', () => {
  const sr = 48000;
  assert.ok(Lab.analyze(new Float32Array(sr), sr).reasons.includes('quiet'));
  assert.ok(Lab.analyze(word(sr, null), sr).reasons.includes('nofric'));
  assert.ok(Lab.analyze(word(8000, [2000, 3800]), 8000).reasons.includes('lowrate'));
  const loud = word(sr, [5500, 9000]); for (let i = 0; i < loud.length; i++) loud[i] = Math.max(-1, Math.min(1, loud[i] * 12));
  assert.ok(Lab.analyze(loud, sr).reasons.includes('clipped'));
  const noisy = Lab.analyze(word(sr, [5500, 9000], { bg: 0.09 }), sr);
  assert.strictEqual(noisy.verdict, null, 'noisy should not get a verdict: m=' + noisy.m + ' ' + noisy.reasons);
  assert.ok(noisy.reasons.includes('noise'), String(noisy.reasons));
  const blip = Lab.analyze(word(sr, [5500, 9000], { dur: 0.02 }), sr);
  assert.strictEqual(blip.verdict, null);
});

test('calibration moves the boundary and refuses bad input', () => {
  const sr = 48000;
  const s = Lab.analyze(word(sr, [5000, 8000], { seed: 3 }), sr), sh = Lab.analyze(word(sr, [2000, 3600], { seed: 4 }), sr);
  const c = Lab.calibrate(s, sh);
  assert.ok(c.ok); assert.ok(c.cal.boundary > sh.m && c.cal.boundary < s.m);
  assert.strictEqual(Lab.calibrate(s, s).ok, false);
  assert.strictEqual(Lab.calibrate(null, sh).ok, false);
});

test('wav encoder writes a valid header', () => {
  const b = Buffer.from(Lab.wav(new Float32Array(100), 48000));
  assert.strictEqual(b.toString('ascii', 0, 4), 'RIFF');
  assert.strictEqual(b.length, 44 + 200);
  assert.strictEqual(b.readUInt32LE(24), 48000);
});

test('word bank: one sibilant per word and targets match the letters', () => {
  const plain = w => w.replace(/[\u0591-\u05C7]/g, '');
  for (const w of Lab.WORDS) {
    const sib = (plain(w.w).match(/[סש]/g) || []).length;
    assert.strictEqual(sib, 1, w.w);
    if (w.t === 'sh') assert.ok(w.w.includes('\u05C1'), 'שׁ needs shin dot: ' + w.w);
    else assert.ok(!w.w.includes('\u05C1'), w.w);
  }
  for (const p of Lab.PAIRS) { assert.ok(!p[0].includes('\u05C1') && p[1].includes('\u05C1'), p.join('/')); }
});
