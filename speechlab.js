/* Maslul speech lab: acoustic ס/ש (/s/ vs /ʃ/) pronunciation check.
   It does NOT rely on speech-to-text. It records raw PCM with the Web Audio API (noise suppression,
   echo cancellation and auto-gain OFF, because they smear high-frequency hiss), finds the sibilant
   (the loud, high-frequency, high zero-crossing stretch), averages its FFT power spectrum and measures
   where the energy sits: /ʃ/ concentrates around 2.5–4.5 kHz, /s/ around 5–9 kHz.
   When the signal is noisy, clipped, too quiet, too short, or the result lands between the two
   ranges, the verdict is "לא ניתן לקבוע" rather than a guess.
   The pure analysis part (Lab.*) also runs under node for unit tests. */
(function (root) {
  'use strict';

  /* ======================= pure DSP ======================= */
  function fft(re, im) { // in-place radix-2
    var n = re.length, i, j, k, len, half, ang, wr, wi, tr, ti, cr, ci, t;
    for (i = 1, j = 0; i < n; i++) { var bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (len = 2; len <= n; len <<= 1) {
      half = len >> 1; ang = -2 * Math.PI / len; wr = Math.cos(ang); wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        cr = 1; ci = 0;
        for (k = 0; k < half; k++) {
          var a = i + k, b = a + half;
          tr = re[b] * cr - im[b] * ci; ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
        }
      }
    }
  }
  var DEFAULT_CAL = { boundary: 4800, margin: 500, custom: false };
  var N = 1024;
  var HANN = null;
  function hann() { if (!HANN) { HANN = new Float32Array(N); for (var i = 0; i < N; i++) HANN[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)); } return HANN; }

  // frame-level features
  function frames(x, sr) {
    var hop = N / 4, out = [], re = new Float64Array(N), im = new Float64Array(N), w = hann(), bin = sr / N;
    var kLow = Math.round(1000 / bin), kHf = Math.round(2000 / bin), kTop = Math.min(N / 2, Math.round(11000 / bin));
    for (var s = 0; s + N <= x.length; s += hop) {
      var e = 0, z = 0, prev = x[s];
      for (var i = 0; i < N; i++) { var v = x[s + i]; e += v * v; if ((v >= 0) !== (prev >= 0)) z++; prev = v; re[i] = v * w[i]; im[i] = 0; }
      fft(re, im);
      var P = new Float32Array(N / 2), tot = 0, low = 0, hf = 0;
      for (var k = 1; k < N / 2; k++) { var p = re[k] * re[k] + im[k] * im[k]; P[k] = p; tot += p; if (k < kLow) low += p; if (k >= kHf && k < kTop) hf += p; }
      out.push({ s: s, rms: Math.sqrt(e / N), zcrHz: z * sr / (2 * N), hfRatio: tot ? hf / tot : 0, lowRatio: tot ? low / tot : 0, P: P });
    }
    return { list: out, hop: hop, bin: bin };
  }
  function pct(arr, q) { var a = arr.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.min(a.length - 1, Math.floor(q * a.length))] : 0; }

  /* analyze(samples, sampleRate, cal) → measurement + verdict ('s' | 'sh' | null) + reasons */
  function analyze(x, sr, cal) {
    cal = cal && cal.boundary ? cal : DEFAULT_CAL;
    var res = { verdict: null, reasons: [], warnings: [], centroid: 0, peak: 0, m: 0, conf: 0, dur: 0, snrDb: 0, spectrum: [], position: null, cal: cal };
    if (!x || x.length < N * 4) { res.reasons.push('short'); return res; }
    if (sr < 16000) { res.reasons.push('lowrate'); return res; }
    var clip = 0; for (var i = 0; i < x.length; i++) if (x[i] > 0.985 || x[i] < -0.985) clip++;
    var clipFrac = clip / x.length;
    var F = frames(x, sr), L = F.list;
    var rmsArr = L.map(function (f) { return f.rms; });
    var floor = Math.max(pct(rmsArr, 0.1), 1e-5), peakRms = Math.max.apply(null, rmsArr);
    res.snrDb = Math.round(20 * Math.log10(peakRms / floor));
    if (peakRms < 0.004) { res.reasons.push('quiet'); return res; }
    if (clipFrac > 0.02) { res.reasons.push('clipped'); return res; }
    if (res.snrDb < 10) { res.reasons.push('noise'); return res; } // nothing stands out from the background
    if (clipFrac > 0.003) res.warnings.push('clipped');
    var thr = Math.max(floor * 3, peakRms * 0.02);
    var active = L.map(function (f) { return f.rms > thr; });
    var fric = L.map(function (f, j) { return active[j] && f.hfRatio > 0.5 && f.lowRatio < 0.3 && f.zcrHz > 1500; });
    // runs of fricative frames (bridge 1-frame gaps), keep the most energetic
    var runs = [], cur = null;
    for (var j = 0; j < L.length; j++) {
      if (fric[j]) { if (cur && j - cur.b <= 2) cur.b = j; else { cur = { a: j, b: j }; runs.push(cur); } }
    }
    runs.forEach(function (r) { var e = 0; for (var q = r.a; q <= r.b; q++) e += L[q].rms * L[q].rms; r.e = e; });
    runs.sort(function (p, q) { return q.e - p.e; });
    var best = runs[0];
    if (!best) { res.reasons.push(active.some(Boolean) ? 'nofric' : 'quiet'); return res; }
    res.dur = Math.round(((best.b - best.a) * F.hop + N) / sr * 1000);
    if (res.dur < 45) { res.reasons.push('nofric'); return res; }
    // SNR of the sibilant itself vs background
    var segRms = Math.sqrt(best.e / (best.b - best.a + 1));
    var sibSnr = 20 * Math.log10(segRms / floor);
    if (sibSnr < 12) { res.reasons.push('noise'); return res; }
    // averaged power spectrum of the core of the sibilant (trim edges: transitions to/from vowels)
    var a = best.a, b = best.b; if (b - a >= 4) { a++; b--; }
    var avg = new Float64Array(N / 2);
    for (var f2 = a; f2 <= b; f2++) for (var k = 1; k < N / 2; k++) avg[k] += L[f2].P[k];
    var bin = F.bin, k0 = Math.ceil(1000 / bin), k1 = Math.min(N / 2 - 1, Math.floor(Math.min(11000, sr * 0.475) / bin));
    var num = 0, den = 0;
    for (k = k0; k <= k1; k++) { num += k * bin * avg[k]; den += avg[k]; }
    res.centroid = den ? Math.round(num / den) : 0;
    // smoothed peak (≈300 Hz moving average) between 1.5 and 10 kHz
    var wHalf = Math.max(1, Math.round(150 / bin)), bestV = -1, bestK = 0, sm = [], mean = 0, cnt = 0;
    var p0 = Math.ceil(1500 / bin), p1 = Math.min(k1, Math.floor(10000 / bin));
    for (k = p0; k <= p1; k++) {
      var s2 = 0, c2 = 0; for (var d = -wHalf; d <= wHalf; d++) { if (k + d > 0 && k + d < N / 2) { s2 += avg[k + d]; c2++; } }
      var v2 = s2 / c2; sm.push(v2); mean += v2; cnt++;
      if (v2 > bestV) { bestV = v2; bestK = k; }
    }
    mean /= cnt || 1;
    res.peak = Math.round(bestK * bin);
    res.peakiness = mean ? +(bestV / mean).toFixed(2) : 0;
    // display spectrum: 1–11 kHz in 48 bands, dB relative to max
    var bands = 48, maxDb = -Infinity, sp = [];
    for (var bi = 0; bi < bands; bi++) {
      var lo = 1000 + bi * 10000 / bands, hi = lo + 10000 / bands, s3 = 0, c3 = 0;
      for (k = Math.ceil(lo / bin); k < hi / bin && k < N / 2; k++) { s3 += avg[k]; c3++; }
      var db = c3 ? 10 * Math.log10(s3 / c3 + 1e-12) : -120; sp.push({ f: Math.round((lo + hi) / 2), db: db }); if (db > maxDb) maxDb = db;
    }
    res.spectrum = sp.map(function (p) { return { f: p.f, db: Math.max(-40, Math.round((p.db - maxDb) * 10) / 10) }; });
    // where in the word: relative to the active (non-silent) span
    var fa = active.indexOf(true), fb = active.lastIndexOf(true);
    if (fb > fa) { var mid = ((best.a + best.b) / 2 - fa) / (fb - fa); res.position = mid < 0.34 ? 'start' : mid > 0.66 ? 'end' : 'middle'; }
    // decision: blend centroid and spectral peak, compare with the boundary
    res.m = Math.round(0.6 * res.centroid + 0.4 * res.peak);
    var dist = res.m - cal.boundary;
    if (Math.abs(dist) <= cal.margin) { res.reasons.push('between'); res.conf = 0; }
    else { res.verdict = dist > 0 ? 's' : 'sh'; res.conf = Math.min(0.97, 0.55 + 0.42 * Math.min(1, (Math.abs(dist) - cal.margin) / (cal.margin * 2))); }
    if (res.verdict && res.warnings.indexOf('clipped') >= 0) res.conf = Math.min(res.conf, 0.7);
    if (res.peakiness && res.peakiness < 1.6 && res.reasons.indexOf('between') >= 0) res.warnings.push('diffuse');
    res.conf = Math.round(res.conf * 100) / 100;
    return res;
  }
  /* compare a measurement with the sound the word needs */
  function judge(res, target) {
    if (!res.verdict) return { status: 'unsure' };
    if (res.conf < 0.6) return { status: 'unsure', lean: res.verdict };
    return { status: res.verdict === target ? 'correct' : 'wrong' };
  }
  /* calibration from the user's own sustained ס and ש */
  function calibrate(sRes, shRes) {
    if (!sRes || !shRes || !sRes.m || !shRes.m) return { ok: false, why: 'missing' };
    var sep = sRes.m - shRes.m;
    if (sep < 700) return { ok: false, why: 'close', sep: sep };
    if (sRes.m < 4000 || shRes.m > 5600) return { ok: false, why: 'range', sep: sep };
    return { ok: true, cal: { boundary: Math.round((sRes.m + shRes.m) / 2), margin: Math.max(250, Math.round(sep * 0.18)), custom: true, s: sRes.m, sh: shRes.m } };
  }
  /* 16-bit mono WAV for playback (works on every browser, no MediaRecorder codecs needed) */
  function wav(x, sr) {
    var n = x.length, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), o = 0;
    function str(s) { for (var i = 0; i < s.length; i++) v.setUint8(o++, s.charCodeAt(i)); }
    function u32(a) { v.setUint32(o, a, true); o += 4; } function u16(a) { v.setUint16(o, a, true); o += 2; }
    str('RIFF'); u32(36 + n * 2); str('WAVE'); str('fmt '); u32(16); u16(1); u16(1); u32(sr); u32(sr * 2); u16(2); u16(16); str('data'); u32(n * 2);
    for (var i = 0; i < n; i++) { var s = Math.max(-1, Math.min(1, x[i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return buf;
  }

  /* ======================= word bank =======================
     Each word has ONE sibilant (ס, שׂ = /s/; שׁ = /ʃ/) and avoids צ/ז/ח-final/ף where possible,
     so the analysis measures the right sound. t = target, p = position. */
  var WORDS = [
    ['סַל', 's', 'start'], ['סִיר', 's', 'start'], ['סוֹד', 's', 'start'], ['סָבָא', 's', 'start'], ['סָלָט', 's', 'start'], ['סָגֹל', 's', 'start'], ['שָׂדֶה', 's', 'start'], ['שָׂרָה', 's', 'start'],
    ['אָסוּר', 's', 'middle'], ['נֶסֶר', 's', 'middle'], ['מוּסִיקָה', 's', 'middle'], ['מַסְלוּל', 's', 'middle'], ['בִּיסְקְוִיט', 's', 'middle'], ['כּוֹסוֹת', 's', 'middle'], ['נִסְיוֹן', 's', 'middle'],
    ['כּוֹס', 's', 'end'], ['תִּירָס', 's', 'end'], ['אָנָנָס', 's', 'end'], ['אוֹטוֹבּוּס', 's', 'end'], ['טַקְס', 's', 'end'],
    ['שִׁיר', 'sh', 'start'], ['שָׁלוֹם', 'sh', 'start'], ['שָׁעוֹן', 'sh', 'start'], ['שׁוֹקוֹ', 'sh', 'start'], ['שֵׁם', 'sh', 'start'], ['שַׁבָּת', 'sh', 'start'], ['שׁוּק', 'sh', 'start'],
    ['נֶשֶׁר', 'sh', 'middle'], ['גֶּשֶׁם', 'sh', 'middle'], ['אֲנָשִׁים', 'sh', 'middle'], ['יָשָׁן', 'sh', 'middle'], ['מִשְׁקָל', 'sh', 'middle'], ['מַשְׁאִית', 'sh', 'middle'], ['לְבַשֵּׁל', 'sh', 'middle'],
    ['דְּבַשׁ', 'sh', 'end'], ['רֹאשׁ', 'sh', 'end'], ['טִיפֵּשׁ', 'sh', 'end'], ['מִגְרָשׁ', 'sh', 'end'], ['יָבֵשׁ', 'sh', 'end'], ['קַשׁ', 'sh', 'end'], ['בַּיְשָׁן', 'sh', 'middle']
  ].map(function (w) { return { w: w[0], t: w[1], p: w[2] }; });
  // minimal pairs: same word except ס ↔ ש
  var PAIRS = [['סִיר', 'שִׁיר', 'start'], ['סַל', 'שֶׁל', 'start'], ['סַם', 'שֵׁם', 'start'], ['סוֹד', 'שׁוֹד', 'start'], ['סֵד', 'שֵׁד', 'start'], ['סַעַר', 'שַׁעַר', 'start'], ['סָר', 'שָׁר', 'start'], ['סוֹרֵק', 'שׁוֹרֵק', 'start'], ['סָבָא', 'שָׁבָא', 'start'],
    ['נֶסֶר', 'נֶשֶׁר', 'middle'], ['חֶסֶד', 'חֶשֶׁד', 'middle'], ['אָסוּר', 'אָשׁוּר', 'middle'], ['חַסָּה', 'חָשָׁה', 'middle'],
    ['חָס', 'חָשׁ', 'end']];
  var POS = { start: 'בתחילת המילה', middle: 'באמצע המילה', end: 'בסוף המילה' };
  var SND = { s: 'ס', sh: 'ש' };
  var REASONS = {
    short: 'ההקלטה קצרה מדי.',
    lowrate: 'המיקרופון מקליט באיכות נמוכה מדי (פחות מ-16kHz), ואי אפשר לראות את התדרים של ס.',
    quiet: 'כמעט לא נשמע קול. דבר חזק יותר, או קרב את הטלפון (כ-15-20 ס״מ מהפה).',
    clipped: 'ההקלטה חזקה מדי ונחתכה. התרחק קצת מהמיקרופון.',
    nofric: 'לא מצאתי צליל שורק ברור (ס/ש) בהקלטה. אמור את המילה ברור, ותמשיך את הצליל עוד רגע.',
    noise: 'יש יותר מדי רעש רקע ביחס לצליל. נסה במקום שקט יותר.',
    between: 'הצליל יצא באמצע בין ס ל-ש, ולכן לא אכריע. ייתכן שהלשון לא במקום ברור, או שהמיקרופון לא קלט טוב.'
  };
  var FIX = {
    // said ש instead of ס
    s: ['חייך קצת: שפתיים מתוחות לצדדים, לא מעוגלות קדימה.', 'קצה הלשון קדימה, ממש מאחורי השיניים (לא ביניהן).', 'השיניים כמעט סגורות, והאוויר יוצא בזרם דק אחד באמצע.', 'נסה: הגה "ת" ארוכה ומשם החלק ל-ססס.'],
    // said ס instead of ש
    sh: ['עגל את השפתיים ודחוף אותן קצת קדימה (כמו נשיקה).', 'הזז את הלשון מעט אחורה: גוף הלשון רחב ומורם, לא הקצה.', 'הזרם רחב ו"עבה" יותר, כמו להשתיק מישהו: ששש.', 'נסה: התחל בס ארוך ותוך כדי עגל שפתיים ומשוך את הלשון אחורה עד שיוצא ש.'],
    diffuse: 'הצליל יצא חלש ומפוזר. אם הלשון יוצאת בין השיניים (כמו th באנגלית), החזר אותה מאחורי השיניים ובדוק במראה.'
  };

  var Lab = { fft: fft, analyze: analyze, judge: judge, calibrate: calibrate, wav: wav, WORDS: WORDS, PAIRS: PAIRS, DEFAULT_CAL: DEFAULT_CAL, REASONS: REASONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = Lab;
  if (typeof window === 'undefined') return;
  root.MaslulSpeechLab = Lab;

  /* ======================= UI ======================= */
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function tk() { return U().todayKey(); }
  function plain(w) { return String(w).replace(/[֑-ׇ]/g, '').trim(); }
  function lab() { var sp = S().speech; sp.lab = sp.lab && typeof sp.lab === 'object' ? sp.lab : {}; var L = sp.lab; L.attempts = Array.isArray(L.attempts) ? L.attempts : []; L.points = L.points || 0; return L; }
  function cal() { var c = lab().cal; return c && c.boundary ? c : DEFAULT_CAL; }

  var ui = { mode: 'words', sound: 'all', pos: 'all', item: null, cur: null, prev: null, recording: false, calStep: null, calS: null, calSh: null, streak: 0, busy: false };
  var mic = { ctx: null, stream: null, node: null, src: null, chunks: [], len: 0, timer: null, meter: 0, sr: 48000 };

  function stats(filter) {
    var a = lab().attempts.filter(filter || function () { return true; }), ok = 0, bad = 0, uns = 0;
    a.forEach(function (x) { if (x.r === 'ok') ok++; else if (x.r === 'bad') bad++; else uns++; });
    return { n: a.length, ok: ok, bad: bad, uns: uns, acc: ok + bad ? Math.round(ok / (ok + bad) * 100) : null };
  }
  function wordAcc(w) { var s = stats(function (x) { return x.w === plain(w); }); return s.acc == null ? 0.5 : s.acc / 100; }
  function pickItem() {
    if (ui.mode === 'pairs') {
      var pool = PAIRS.filter(function (p) { return ui.pos === 'all' || p[2] === ui.pos; }); if (!pool.length) pool = PAIRS;
      var pr = pool[Math.floor(Math.random() * pool.length)], which = Math.random() < 0.5 ? 0 : 1;
      if (ui.sound !== 'all') which = ui.sound === 's' ? 0 : 1;
      return { w: pr[which], t: which === 0 ? 's' : 'sh', p: pr[2], pair: pr };
    }
    var list = WORDS.filter(function (x) { return (ui.sound === 'all' || x.t === ui.sound) && (ui.pos === 'all' || x.p === ui.pos); });
    if (!list.length) list = WORDS;
    // adaptive: words you get wrong more often come up more often
    var weights = list.map(function (x) { return 0.35 + (1 - wordAcc(x.w)); }), sum = weights.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum;
    for (var i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) break; }
    var it = list[Math.min(i, list.length - 1)];
    if (ui.item && it.w === ui.item.w && list.length > 1) return pickItem();
    return { w: it.w, t: it.t, p: it.p };
  }

  /* ---- reference audio ---- */
  function heVoice() { try { return (speechSynthesis.getVoices() || []).filter(function (v) { return /^he|^iw/i.test(v.lang); })[0] || null; } catch (e) { return null; } }
  function sayWord(w) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') { api().toast('אין במכשיר הזה השמעת דיבור. אפשר להשתמש ב"צליל לדוגמה"', 'error'); return; }
    var u = new SpeechSynthesisUtterance(w), v = heVoice(); u.lang = 'he-IL'; u.rate = 0.75; if (v) u.voice = v;
    if (!v) api().toast('לא נמצא קול עברי במכשיר. ההשמעה עלולה להיות לא מדויקת', 'info');
    try { speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { api().toast('ההשמעה נכשלה', 'error'); }
  }
  // a synthetic, always-available reference: band-limited noise shaped like ס or ש
  function playSibilant(kind) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(), dur = 0.9, n = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(); src.buffer = buf;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = kind === 's' ? 6800 : 3200; bp.Q.value = kind === 's' ? 1.6 : 1.3;
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = kind === 's' ? 4200 : 1800;
      var g = ctx.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(kind === 's' ? 0.5 : 0.35, 0.08); g.gain.setValueAtTime(kind === 's' ? 0.5 : 0.35, dur - 0.15); g.gain.linearRampToValueAtTime(0, dur);
      src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(ctx.destination); src.start(); src.onended = function () { ctx.close(); };
    } catch (e) { api().toast('השמעה לא נתמכת', 'error'); }
  }

  /* ---- recording raw PCM ---- */
  function startRec(onDone, maxSec) {
    if (ui.recording) return;
    var md = navigator.mediaDevices;
    if (!md || !md.getUserMedia) { api().toast('הדפדפן לא מאפשר גישה למיקרופון', 'error'); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { api().toast('הדפדפן לא תומך בניתוח שמע', 'error'); return; }
    var ctx = new AC(); mic.ctx = ctx; // created inside the click: needed on iOS
    ui.recording = true; paint();
    md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }).then(function (stream) {
      if (!ui.recording) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
      mic.stream = stream; mic.sr = ctx.sampleRate; mic.chunks = []; mic.len = 0;
      mic.src = ctx.createMediaStreamSource(stream);
      var node = ctx.createScriptProcessor ? ctx.createScriptProcessor(2048, 1, 1) : null;
      if (!node) { stopRec(); api().toast('הדפדפן לא תומך בהקלטה לניתוח', 'error'); return; }
      mic.node = node;
      node.onaudioprocess = function (e) {
        var d = e.inputBuffer.getChannelData(0); mic.chunks.push(new Float32Array(d)); mic.len += d.length;
        var s = 0; for (var i = 0; i < d.length; i += 4) s += d[i] * d[i]; mic.meter = Math.sqrt(s / (d.length / 4));
        var m = document.getElementById('sl-meter'); if (m) m.style.transform = 'scaleX(' + Math.min(1, mic.meter * 8) + ')';
      };
      var mute = ctx.createGain(); mute.gain.value = 0;
      mic.src.connect(node); node.connect(mute); mute.connect(ctx.destination);
      if (ctx.state === 'suspended') ctx.resume();
      mic.onDone = onDone;
      mic.timer = setTimeout(function () { stopRec(); }, (maxSec || 3) * 1000);
    }).catch(function () { ui.recording = false; try { ctx.close(); } catch (e) {} paint(); api().toast('אין הרשאה למיקרופון', 'error'); });
  }
  function stopRec() {
    clearTimeout(mic.timer);
    var done = mic.onDone; mic.onDone = null;
    try { if (mic.node) { mic.node.disconnect(); mic.node.onaudioprocess = null; } if (mic.src) mic.src.disconnect(); } catch (e) {}
    if (mic.stream) mic.stream.getTracks().forEach(function (t) { t.stop(); });
    var x = new Float32Array(mic.len), o = 0; mic.chunks.forEach(function (c) { x.set(c, o); o += c.length; });
    var sr = mic.sr; try { if (mic.ctx) mic.ctx.close(); } catch (e) {}
    mic.node = mic.src = mic.stream = mic.ctx = null; mic.chunks = []; mic.len = 0;
    ui.recording = false;
    if (done) done(x, sr); else paint();
  }
  // trims leading 120ms (button click) when there's room
  function trimClick(x, sr) { var cut = Math.floor(sr * 0.12); return x.length > cut * 6 ? x.subarray(cut) : x; }

  function attemptFrom(x, sr) {
    x = trimClick(x, sr);
    var res = analyze(x, sr, cal()), url = null;
    try { url = URL.createObjectURL(new Blob([wav(x, sr)], { type: 'audio/wav' })); } catch (e) {}
    return { res: res, url: url, at: Date.now() };
  }
  function record() {
    if (ui.recording) { stopRec(); return; }
    startRec(function (x, sr) {
      var att = attemptFrom(x, sr), it = ui.item;
      att.j = judge(att.res, it.t);
      if (ui.cur && ui.cur.w === it.w) { if (ui.prev && ui.prev.url) URL.revokeObjectURL(ui.prev.url); ui.prev = ui.cur; } else if (ui.cur) { if (ui.cur.url) URL.revokeObjectURL(ui.cur.url); if (ui.prev && ui.prev.url) URL.revokeObjectURL(ui.prev.url); ui.prev = null; }
      att.w = it.w; ui.cur = att;
      logAttempt(it, att);
      paint();
    }, 3);
  }
  function logAttempt(it, att) {
    var L = lab(), r = att.j.status === 'correct' ? 'ok' : att.j.status === 'wrong' ? 'bad' : 'unsure';
    L.attempts.push({ d: tk(), w: plain(it.w), t: it.t, p: it.p, r: r, m: att.res.m || 0, at: att.at, pair: it.pair ? 1 : 0 });
    if (L.attempts.length > 600) L.attempts.splice(0, L.attempts.length - 600);
    var pts = r === 'ok' ? 10 : r === 'bad' ? 2 : 0;
    if (r === 'ok') { ui.streak++; if (ui.streak > 0 && ui.streak % 5 === 0) { pts += 10; api().toast('🔥 ' + ui.streak + ' נכונות ברצף! +10 בונוס', 'success'); if (F.cool && F.cool.confetti) F.cool.confetti(40); } }
    else if (r === 'bad') ui.streak = 0;
    L.points += pts; L.best = Math.max(L.best || 0, ui.streak);
    var sp = S().speech, lg = sp.log[tk()] = sp.log[tk()] || { minutes: 0, levels: {} };
    lg.lab = (lg.lab || 0) + 1;
    if (!lg.minutes) lg.minutes = 2;
    if (lg.lab % 10 === 0) lg.minutes += 2; // ~10 recordings ≈ 2 more minutes of practice
    save();
    try { if (lg.minutes >= 2) { api().grantXPOnce('speech:' + tk(), 15, 'speech', {}); api().flushXP(null); } } catch (e) {}
  }

  /* ---- rendering ---- */
  function khz(hz) { return '<bdi dir="ltr">' + (hz / 1000).toFixed(1) + ' kHz</bdi>'; }
  function spectrumSvg(cur, prev) {
    var W = 320, H = 120, c = cal();
    var X = function (f) { return (f - 1000) / 10000 * W; };
    var Y = function (db) { return H - 8 - (db + 40) / 40 * (H - 16); };
    var path = function (sp) { return sp.map(function (p, i) { return (i ? 'L' : 'M') + X(p.f).toFixed(1) + ' ' + Y(p.db).toFixed(1); }).join(' '); };
    var shHi = c.boundary - c.margin, sLo = c.boundary + c.margin;
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="sl-spec" role="img" aria-label="ספקטרום הצליל" preserveAspectRatio="none">' +
      '<rect x="' + X(1800) + '" y="0" width="' + (X(shHi) - X(1800)) + '" height="' + H + '" class="sl-zone-sh"/>' +
      '<rect x="' + X(sLo) + '" y="0" width="' + (X(10500) - X(sLo)) + '" height="' + H + '" class="sl-zone-s"/>' +
      '<text x="' + (X(1800) + X(shHi)) / 2 + '" y="14" class="sl-zl">ש</text><text x="' + (X(sLo) + X(10500)) / 2 + '" y="14" class="sl-zl">ס</text>';
    [2, 4, 6, 8, 10].forEach(function (k) { g += '<text x="' + X(k * 1000) + '" y="' + (H - 1) + '" class="sl-ax">' + k + 'k</text>'; });
    if (prev && prev.res.spectrum.length) g += '<path d="' + path(prev.res.spectrum) + '" class="sl-line prev"/>';
    if (cur && cur.res.spectrum.length) {
      g += '<path d="' + path(cur.res.spectrum) + '" class="sl-line"/>';
      if (cur.res.m) g += '<line x1="' + X(cur.res.m) + '" x2="' + X(cur.res.m) + '" y1="18" y2="' + (H - 10) + '" class="sl-mark"/>';
    }
    return g + '</svg>';
  }
  function verdictHtml(att, it) {
    var r = att.res, j = att.j, need = SND[it.t];
    var head, cls, body = '';
    if (j.status === 'correct') { cls = 'ok'; head = '✓ נכון: נשמע ' + need; body = '<p>הצליל ' + need + ' יצא במקום הנכון בספקטרום (' + khz(r.m) + '). ' + (it.t === 's' ? 'זרם דק וחד, כמו שצריך.' : 'רחב ועמום, כמו שצריך.') + '</p>'; }
    else if (j.status === 'wrong') {
      cls = 'bad'; var got = SND[r.verdict]; head = '✗ לא נכון: נשמע יותר כמו ' + got;
      body = '<p>במילה הזו צריך <b>' + need + '</b> ' + (POS[it.p] || '') + ', אבל הצליל שנמדד (' + khz(r.m) + ') נמצא באזור של <b>' + got + '</b>.</p>' +
        '<div class="sl-fix"><b>איך לתקן את ה-' + need + ':</b><ul>' + FIX[it.t].map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
    } else {
      cls = 'uns'; head = '? לא ניתן לקבוע';
      var why = r.reasons.map(function (k) { return REASONS[k]; }).filter(Boolean);
      if (!why.length && j.lean) why.push('הנטייה היא ל-' + SND[j.lean] + ', אבל הביטחון נמוך מדי בשביל תשובה.');
      body = '<p>' + why.join(' ') + '</p>' + (r.reasons.indexOf('between') >= 0 ? '<div class="sl-fix"><b>טיפ ל-' + need + ':</b><ul>' + FIX[it.t].slice(0, 2).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>' : '');
    }
    if (r.warnings.indexOf('diffuse') >= 0) body += '<p class="sl-note">💡 ' + FIX.diffuse + '</p>';
    if (r.warnings.indexOf('clipped') >= 0) body += '<p class="sl-note">ההקלטה קצת חזקה מדי, ולכן הביטחון נמוך יותר.</p>';
    if (r.position && it.p && r.position !== it.p && j.status !== 'unsure') body += '<p class="sl-note">הצליל השורק החזק ביותר נמצא ' + POS[r.position] + ', והמילה מצפה לו ' + POS[it.p] + '. אם הגית צליל שורק נוסף, הבדיקה מתייחסת לחזק שבהם.</p>';
    var meta = r.m ? '<div class="sl-meta"><span>מרכז הצליל <b class="num">' + khz(r.m) + '</b></span><span>שיא <b class="num">' + khz(r.peak) + '</b></span><span>משך <b class="num">' + r.dur + 'ms</b></span>' + (r.verdict ? '<span>ביטחון <b class="num">' + Math.round(r.conf * 100) + '%</b></span>' : '') + '</div>' : '';
    return '<div class="sl-verdict ' + cls + '" aria-live="polite"><div class="sl-vh">' + head + '</div>' + body + meta + '</div>';
  }
  function compareHtml(cur, prev, it) {
    if (!prev || !cur || !cur.res.m || !prev.res.m) return '';
    var d = cur.res.m - prev.res.m, toward = it.t === 's' ? d : -d, msg;
    if (Math.abs(d) < 150) msg = 'כמעט אותו צליל כמו בניסיון הקודם.';
    else if (toward > 0) msg = '⬆ התקדמת לכיוון ' + SND[it.t] + ' (' + (d > 0 ? '+' : '') + Math.round(d) + ' Hz).';
    else msg = '⬇ התרחקת מ-' + SND[it.t] + ' (' + (d > 0 ? '+' : '') + Math.round(d) + ' Hz). חזור על מה שעשית בניסיון הקודם.';
    var lab2 = function (a) { return a.j.status === 'correct' ? '✓' : a.j.status === 'wrong' ? '✗' : '?'; };
    return '<div class="sl-cmp"><div class="sl-cmp-row"><span class="sl-cmp-k">קודם</span><b>' + lab2(prev) + ' ' + khz(prev.res.m) + '</b>' + (prev.url ? '<button class="fx-mini" data-sl-play="prev">▶</button>' : '') + '</div>' +
      '<div class="sl-cmp-row"><span class="sl-cmp-k">עכשיו</span><b>' + lab2(cur) + ' ' + khz(cur.res.m) + '</b>' + (cur.url ? '<button class="fx-mini" data-sl-play="cur">▶</button>' : '') + '</div><p>' + msg + '</p></div>';
  }
  function chips(name, val, opts) { return '<div class="sl-chips" role="group">' + opts.map(function (o) { return '<button class="sl-chip' + (val === o[0] ? ' on' : '') + '" data-sl-' + name + '="' + o[0] + '" aria-pressed="' + (val === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }

  function practiceHtml() {
    if (!ui.item) ui.item = pickItem();
    var it = ui.item, cur = ui.cur && ui.cur.w === it.w ? ui.cur : null, prev = cur ? ui.prev : null;
    var pairHtml = it.pair ? '<div class="sl-pair">' + it.pair.slice(0, 2).map(function (w) { return '<span class="' + (w === it.w ? 'on' : '') + '">' + w + '</span>'; }).join('<i>/</i>') + '</div>' : '';
    return '<div class="sl-word-card">' +
      '<div class="sl-tag">' + SND[it.t] + ' · ' + POS[it.p] + (it.pair ? ' · זוג מינימלי' : '') + '</div>' +
      (it.pair ? pairHtml + '<div class="sl-say">אמור את המודגשת</div>' : '<div class="sl-word">' + it.w + '</div>') +
      '<div class="sl-actions">' +
        '<button class="btn btn-ghost" id="sl-say" aria-label="השמע הגייה">🔊 השמע</button>' +
        '<button class="btn ' + (ui.recording ? 'btn-danger' : 'btn-primary') + ' sl-rec" id="sl-rec">' + (ui.recording ? '⏹ עצור' : (cur ? '🎙 הקלט שוב' : '🎙 הקלט')) + '</button>' +
        '<button class="btn btn-ghost" id="sl-next">הבאה ←</button>' +
      '</div>' +
      (ui.recording ? '<div class="sl-meter-wrap"><div class="sl-meter" id="sl-meter"></div></div><div class="sl-hint">מקליט עד 3 שניות… אמור את המילה ברור</div>' : '<div class="sl-hint">החזק את הטלפון 15-20 ס״מ מהפה, במקום שקט.</div>') +
      '</div>' +
      (cur ? verdictHtml(cur, it) + '<div class="sl-spec-wrap">' + spectrumSvg(cur, prev) + '<div class="sl-legend"><span class="sl-lg-cur">הניסיון הזה</span>' + (prev ? '<span class="sl-lg-prev">הניסיון הקודם</span>' : '') + '</div></div>' + compareHtml(cur, prev, it) + (cur.url ? '<div class="sl-play"><button class="btn btn-ghost btn-sm" data-sl-play="cur">▶ שמע את עצמי</button><button class="btn btn-ghost btn-sm" id="sl-say2">🔊 השמע שוב את הנכון</button></div>' : '') : '');
  }
  function calHtml() {
    var c = lab().cal;
    var step = ui.calStep;
    return '<div class="sl-cal"><p>הכיול מתאים את הגבול בין ס ל-ש לקול שלך (קולות גבוהים ונמוכים שונים). מקליטים ססס ארוך ואז ששש ארוך, 2 שניות כל אחד.</p>' +
      '<p class="sl-note">חשוב: הכיול מניח שה-ס וה-ש הארוכים שלך יוצאים נכון. אם לא בטוח, השאר את ברירת המחדל.</p>' +
      '<div class="sl-cal-steps"><button class="btn ' + (step === 's' && ui.recording ? 'btn-danger' : 'btn-primary') + '" data-sl-cal="s">' + (ui.calS ? '✓ ' : '') + '1. ססססס</button><button class="btn ' + (step === 'sh' && ui.recording ? 'btn-danger' : 'btn-primary') + '" data-sl-cal="sh"' + (ui.calS ? '' : ' disabled') + '>' + (ui.calSh ? '✓ ' : '') + '2. שששששש</button></div>' +
      (ui.recording && step ? '<div class="sl-meter-wrap"><div class="sl-meter" id="sl-meter"></div></div>' : '') +
      '<div id="sl-cal-msg" class="sl-note">' + (ui.calMsg || '') + '</div>' +
      '<div class="sl-cal-now">גבול נוכחי: <b class="num">' + khz(cal().boundary) + '</b> ' + (c && c.custom ? '(מכויל לקול שלך · ס ' + khz(c.s) + ' · ש ' + khz(c.sh) + ')' : '(ברירת מחדל)') + '</div>' +
      (c && c.custom ? '<button class="btn btn-ghost btn-sm" id="sl-cal-reset">חזור לברירת מחדל</button>' : '') + '</div>';
  }
  function progressHtml() {
    var L = lab(), all = stats();
    if (!all.n) return '<p class="page-sub">עוד אין בדיקות. כל הקלטה נשמרת כאן: אחוז הצלחה לפי צליל ולפי מיקום במילה.</p>';
    var cell = function (label, s) { return '<div class="sl-st"><span>' + label + '</span><b class="num">' + (s.acc == null ? '—' : s.acc + '%') + '</b><small>' + (s.ok + s.bad) + ' בדיקות' + (s.uns ? ' · ' + s.uns + ' ?' : '') + '</small></div>'; };
    var grid = '';
    ['s', 'sh'].forEach(function (t) { ['start', 'middle', 'end'].forEach(function (p) { grid += cell(SND[t] + ' ' + POS[p].replace('המילה', '').replace('ב', '').trim(), stats(function (x) { return x.t === t && x.p === p; })); }); });
    // last 14 days accuracy
    var bars = '', tkk = tk();
    for (var i = 13; i >= 0; i--) {
      var k = C.addDays(tkk, -i), s = stats(function (x) { return x.d === k; });
      bars += '<div class="sl-bar" title="' + k + '"><i style="height:' + (s.acc == null ? 0 : Math.max(4, s.acc)) + '%"' + (s.acc == null ? '' : ' class="' + (s.acc >= 80 ? 'hi' : s.acc >= 50 ? 'mid' : 'lo') + '"') + '></i></div>';
    }
    var weak = {}; L.attempts.slice(-200).forEach(function (x) { if (x.r === 'bad') weak[x.w] = (weak[x.w] || 0) + 1; });
    var weakList = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; }).slice(0, 5);
    return '<div class="sl-kpis"><div><b class="num">' + L.points + '</b><span>נקודות</span></div><div><b class="num">' + (all.acc == null ? '—' : all.acc + '%') + '</b><span>דיוק כללי</span></div><div><b class="num">' + all.n + '</b><span>הקלטות</span></div><div><b class="num">' + (L.best || 0) + '</b><span>רצף שיא</span></div></div>' +
      '<div class="sl-grid">' + cell('ס כללי', stats(function (x) { return x.t === 's'; })) + cell('ש כללי', stats(function (x) { return x.t === 'sh'; })) + cell('זוגות', stats(function (x) { return x.pair; })) + '</div>' +
      '<div class="page-sub" style="margin-top:10px;">לפי מיקום במילה</div><div class="sl-grid sl-grid-6">' + grid + '</div>' +
      '<div class="page-sub" style="margin-top:10px;">דיוק יומי · 14 ימים</div><div class="sl-bars" dir="ltr">' + bars + '</div>' +
      (weakList.length ? '<div class="page-sub" style="margin-top:10px;">מילים לחיזוק</div><div class="sl-weak">' + weakList.map(function (w) { return '<span>' + esc(w) + ' <small>×' + weak[w] + '</small></span>'; }).join('') + '</div>' : '') +
      '<p class="sl-note">"לא ניתן לקבוע" לא נספר באחוזים. נקודות: נכון 10, ניסיון 2, וכל 5 ברצף בונוס 10.</p>';
  }
  function cardHtml() {
    var supported = !!(navigator.mediaDevices && (window.AudioContext || window.webkitAudioContext));
    return '<div class="card fx-card-gap sl-card" id="sl-card"><div class="fx-row-between"><h3>🔬 בדיקת הגייה אקוסטית</h3>' + (ui.streak ? '<span class="sl-streak">🔥 ' + ui.streak + '</span>' : '') + '</div>' +
      '<p class="page-sub">מקליטים מילה, והמערכת מודדת את <b>התדרים</b> של הצליל השורק (לא תמלול). כשהיא לא בטוחה, היא אומרת את זה.</p>' +
      (supported ? '' : '<div class="fx-note-warn">הדפדפן הזה לא תומך בהקלטה לניתוח. נסה Chrome או Safari עדכני.</div>') +
      chips('mode', ui.mode, [['words', 'מילים'], ['pairs', 'זוגות מינימליים'], ['cal', 'כיול קול'], ['stats', 'התקדמות']]) +
      (ui.mode === 'words' || ui.mode === 'pairs' ? '<div class="sl-filters">' + chips('sound', ui.sound, [['all', 'ס + ש'], ['s', 'רק ס'], ['sh', 'רק ש']]) + '<span class="sl-sep"></span>' + chips('pos', ui.pos, [['all', 'כל מיקום'], ['start', 'התחלה'], ['middle', 'אמצע'], ['end', 'סוף']]) + '</div>' : '') +
      '<div id="sl-body">' + (ui.mode === 'cal' ? calHtml() : ui.mode === 'stats' ? progressHtml() : practiceHtml()) + '</div>' +
      '<div class="sl-ref"><span>צליל לדוגמה:</span><button class="btn btn-ghost btn-sm" data-sl-ref="s">ססס חד</button><button class="btn btn-ghost btn-sm" data-sl-ref="sh">ששש רחב</button></div>' +
      '<details class="sl-how"><summary>איך זה עובד ומה המגבלות</summary><ul>' +
        '<li>ההקלטה נעשית בלי סינון רעשים של המכשיר, כי הסינון מוחק בדיוק את התדרים הגבוהים של ס.</li>' +
        '<li>המערכת מוצאת את קטע ה"שריקה" במילה, מחשבת עליו FFT, ובודקת איפה האנרגיה מרוכזת (מרכז כובד + שיא). ש מרוכז סביב <bdi dir="ltr">2.5-4.5 kHz</bdi>, ס סביב <bdi dir="ltr">5-9 kHz</bdi>.</li>' +
        '<li>ש׳ עם נקודה משמאל (שׂ) נשמעת כמו ס, ולכן שָׂדֶה נבדקת כ-ס.</li>' +
        '<li>זו הערכה אקוסטית ולא אבחון. מיקרופונים זולים, אוזניות בלוטות׳ ורעש רקע פוגעים בדיוק. שיבוש צדי (אוויר מהצדדים) לא תמיד נמדד נכון, וכדאי לבדוק אותו אצל קלינאית.</li>' +
        '<li>ההקלטות לא נשמרות ולא נשלחות לשום מקום, רק התוצאות (מילה, תוצאה, תדר) נשמרות במכשיר.</li></ul></details></div>';
  }

  var host = null;
  function paint() {
    if (!host || !document.body.contains(host)) return;
    var cardEl = host.querySelector('#sl-card'); if (!cardEl) return;
    var tmp = document.createElement('div'); tmp.innerHTML = cardHtml();
    var n = tmp.firstChild; n.dataset.sptab = cardEl.dataset.sptab || 'lab'; n.hidden = cardEl.hidden;
    cardEl.replaceWith(n); wire(n);
  }
  function wire(card) {
    var q = function (s) { return card.querySelector(s); };
    card.querySelectorAll('[data-sl-mode]').forEach(function (b) { b.addEventListener('click', function () { if (ui.recording) return; ui.mode = b.dataset.slMode; if (ui.mode === 'words' || ui.mode === 'pairs') { ui.item = pickItem(); ui.cur = ui.prev = null; } paint(); }); });
    card.querySelectorAll('[data-sl-sound]').forEach(function (b) { b.addEventListener('click', function () { if (ui.recording) return; ui.sound = b.dataset.slSound; ui.item = pickItem(); paint(); }); });
    card.querySelectorAll('[data-sl-pos]').forEach(function (b) { b.addEventListener('click', function () { if (ui.recording) return; ui.pos = b.dataset.slPos; ui.item = pickItem(); paint(); }); });
    card.querySelectorAll('[data-sl-ref]').forEach(function (b) { b.addEventListener('click', function () { playSibilant(b.dataset.slRef); }); });
    var say = function () { sayWord(ui.item.w); };
    if (q('#sl-say')) q('#sl-say').addEventListener('click', say);
    if (q('#sl-say2')) q('#sl-say2').addEventListener('click', say);
    if (q('#sl-rec')) q('#sl-rec').addEventListener('click', record);
    if (q('#sl-next')) q('#sl-next').addEventListener('click', function () { if (ui.recording) return; ui.item = pickItem(); paint(); });
    card.querySelectorAll('[data-sl-play]').forEach(function (b) { b.addEventListener('click', function () { var a = b.dataset.slPlay === 'prev' ? ui.prev : ui.cur; if (a && a.url) { var au = new Audio(a.url); au.play().catch(function () {}); } }); });
    card.querySelectorAll('[data-sl-cal]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (ui.recording) { stopRec(); return; }
        var which = b.dataset.slCal; ui.calStep = which; ui.calMsg = '';
        startRec(function (x, sr) {
          var r = analyze(trimClick(x, sr), sr, { boundary: 4800, margin: 1 });
          if (!r.m) { ui.calMsg = 'לא הצלחתי למדוד: ' + (r.reasons.map(function (k) { return REASONS[k]; }).join(' ') || 'נסה שוב'); ui.calStep = null; paint(); return; }
          if (which === 's') { ui.calS = r; ui.calMsg = 'ס נמדד: ' + khz(r.m) + '. עכשיו ששש.'; }
          else {
            ui.calSh = r; var c = calibrate(ui.calS, ui.calSh);
            if (c.ok) { lab().cal = c.cal; save(); ui.calMsg = '✓ כויל! הגבול שלך: ' + khz(c.cal.boundary) + '.'; api().toast('הכיול נשמר', 'success'); }
            else ui.calMsg = c.why === 'close' ? 'ה-ס וה-ש יצאו קרובים מדי (' + Math.round(c.sep) + ' Hz). זה בעצמו סימן שכדאי לתרגל את ההבדל. הכיול לא נשמר.' : 'הערכים מחוץ לטווח הסביר, הכיול לא נשמר. נסה שוב במקום שקט.';
            ui.calS = ui.calSh = null;
          }
          ui.calStep = null; paint();
        }, 2.5);
      });
    });
    if (q('#sl-cal-reset')) q('#sl-cal-reset').addEventListener('click', function () { delete lab().cal; save(); ui.calMsg = 'חזרנו לברירת המחדל.'; paint(); });
  }
  /* called by renderSpeech (features.js) after it builds its tabs */
  function mount(el) {
    host = el;
    if (ui.recording) stopRec();
    var tmp = document.createElement('div'); tmp.innerHTML = cardHtml();
    var card = tmp.firstChild; card.dataset.sptab = 'lab';
    var tabs = el.querySelector('.sp-tabs');
    if (tabs && tabs.nextSibling) el.insertBefore(card, tabs.nextSibling); else el.appendChild(card);
    wire(card);
    return card;
  }
  // stop the mic if the user leaves the page mid-recording
  document.addEventListener('visibilitychange', function () { if (document.hidden && ui.recording) { mic.onDone = null; stopRec(); } });
  F.speechLab = { mount: mount, ui: ui, lab: Lab };
})(typeof window !== 'undefined' ? window : this);
