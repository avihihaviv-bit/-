/* Maslul routine chime: an optional short chime + vibration whenever the daily routine moves
   on to the next activity (its start time arrives). Turned on in Settings.
   Works while the app is open (a web page can't ring when it is fully closed). */
(function () {
  'use strict';
  var F = window.MaslulFeatures;
  if (!F) return;
  function api() { return F.api(); }
  function S() { return api().state(); }
  function save() { api().save(); }
  function esc(x) { return F.util.esc(x); }
  function prefs() {
    var p = S().prefs = S().prefs || {};
    if (!p.chime || typeof p.chime !== 'object') p.chime = { on: false, sound: true, vibrate: true, style: 'bell', volume: 0.6 };
    return p.chime;
  }
  var canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  /* ---- sound: one shared AudioContext, unlocked on the first tap (iPhone needs that) ---- */
  var ctx = null;
  function audio() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }
  var unlock = function () { audio(); document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true); };
  var STYLES = {
    bell: { label: '🔔 פעמון', notes: [[880, 0, 0.9], [1320, 0.0, 0.6]] },
    soft: { label: '🌙 עדין', notes: [[660, 0, 0.7], [990, 0.18, 0.7]] },
    dingdong: { label: '🎵 דינג-דונג', notes: [[988, 0, 0.5], [784, 0.32, 0.7]] }
  };
  function playChime(styleKey, vol) {
    var a = audio(); if (!a) return false;
    var st = STYLES[styleKey] || STYLES.bell, t0 = a.currentTime + 0.02, v = Math.max(0.05, Math.min(1, vol == null ? 0.6 : vol)) * 0.35;
    st.notes.forEach(function (n) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t0 + n[1]);
      g.gain.exponentialRampToValueAtTime(v, t0 + n[1] + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
      o.connect(g); g.connect(a.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + 0.05);
    });
    return true;
  }
  function buzz() { if (canVibrate) { try { navigator.vibrate([90, 60, 90]); } catch (e) {} } }
  function ring(task) {
    var p = prefs();
    if (p.sound) playChime(p.style, p.volume);
    if (p.vibrate) buzz();
    if (task) api().toast('🔔 עכשיו: ' + task.title, 'info');
  }

  /* ---- detect "the routine moved to the next activity" ---- */
  function toMin(t) { var x = String(t || '').split(':'); return (+x[0]) * 60 + (+x[1] || 0); }
  var lastMin = null; // minute of the previous check; null until the first check (no ring on opening the app)
  var rang = {};
  function check(now) {
    now = now || new Date();
    var p = prefs(), nowMin = now.getHours() * 60 + now.getMinutes();
    var prev = lastMin; lastMin = nowMin;
    if (!p.on || prev == null || nowMin === prev) return null;
    // only starts that happened since the last check, and at most 2 minutes ago (a sleeping phone shouldn't ring for old ones)
    var from = Math.max(prev < nowMin ? prev : nowMin - 1, nowMin - 2);
    var k = api().schedule.dkey(now), list = (S().tasksByDate[k] || []).slice().sort(function (a, b) { return a.time.localeCompare(b.time); });
    var due = list.filter(function (t) { var m = toMin(t.time); return m > from && m <= nowMin && !t.done && !rang[k + t.id]; });
    if (!due.length) return null;
    var t = due[due.length - 1];
    due.forEach(function (x) { rang[k + x.id] = 1; });
    ring(t);
    return t;
  }

  /* ---- settings card ---- */
  function card() {
    var p = prefs();
    var row = function (id, lbl, desc, on, dis) { return '<div class="settings-row"><div><div class="lbl">' + lbl + '</div>' + (desc ? '<div class="desc">' + desc + '</div>' : '') + '</div><label class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span></span></label></div>'; };
    return '<div class="card fx-card-gap" id="chime-card"><h3>🔔 צלצול במעבר פעילות</h3>' +
      '<p class="page-sub">צלצול קצר ורטט בכל פעם שבשגרה מגיעה השעה של הפעילות הבאה, עם הודעה מה מתחיל עכשיו.</p>' +
      row('ch-on', 'הפעל צלצול ורטט', '', p.on) +
      '<div class="ch-more"' + (p.on ? '' : ' hidden') + '>' +
        row('ch-sound', 'צלצול', '', p.sound) +
        row('ch-vib', 'רטט', canVibrate ? '' : 'המכשיר או הדפדפן הזה לא תומכים ברטט (למשל אייפון). הצלצול כן יעבוד.', p.vibrate && canVibrate, !canVibrate) +
        '<div class="settings-row" style="border:none;"><div><div class="lbl">סוג צלצול</div></div><div class="ch-styles">' + Object.keys(STYLES).map(function (k) { return '<button class="ft-chip' + (p.style === k ? ' on' : '') + '" data-ch-style="' + k + '">' + STYLES[k].label + '</button>'; }).join('') + '</div></div>' +
        '<div class="settings-row" style="border:none;"><div><div class="lbl">עוצמה</div></div><input type="range" id="ch-vol" min="0.1" max="1" step="0.1" value="' + (p.volume || 0.6) + '" aria-label="עוצמת צלצול" style="width:140px;"></div>' +
        '<button class="btn btn-ghost btn-sm" id="ch-test">▶ נסה עכשיו</button>' +
        '<p class="page-sub ch-note">הצלצול הזה עובד רק כשהאפליקציה פתוחה מולך. כדי לקבל רטט גם כשאתה באפליקציה אחרת, השתמש ב"רטט גם כשהאפליקציה סגורה" למעלה.</p>' +
      '</div></div>';
  }
  function wire(el) {
    var c = el.querySelector('#chime-card'); if (!c) return;
    var p = prefs();
    c.querySelector('#ch-on').addEventListener('change', function (e) { p.on = e.target.checked; save(); c.querySelector('.ch-more').hidden = !p.on; if (p.on) { lastMin = null; ring(null); api().toast('🔔 הצלצול הופעל', 'success'); } });
    c.querySelector('#ch-sound').addEventListener('change', function (e) { p.sound = e.target.checked; save(); });
    c.querySelector('#ch-vib').addEventListener('change', function (e) { p.vibrate = e.target.checked; save(); if (p.vibrate) buzz(); });
    c.querySelector('#ch-vol').addEventListener('change', function (e) { p.volume = +e.target.value; save(); if (p.sound) playChime(p.style, p.volume); });
    c.querySelectorAll('[data-ch-style]').forEach(function (b) { b.addEventListener('click', function () { p.style = b.dataset.chStyle; save(); c.querySelectorAll('[data-ch-style]').forEach(function (x) { x.classList.toggle('on', x === b); }); playChime(p.style, p.volume); }); });
    c.querySelector('#ch-test').addEventListener('click', function () { var p2 = prefs(); playChime(p2.style, p2.volume); if (p2.vibrate) buzz(); });
  }
  var prevSettings = F.hooks.settings;
  F.hooks.settings = function (el) {
    if (prevSettings) prevSettings(el);
    try {
      if (el.querySelector('#chime-card')) return;
      var box = document.createElement('div'); box.innerHTML = card();
      var anchor = el.querySelector('#upd-card');
      el.insertBefore(box.firstChild, anchor ? anchor.nextSibling : el.children[1] || null);
      wire(el);
    } catch (e) { console.error('chime settings', e); }
  };

  var origBoot = F.boot;
  F.boot = function (bridge) {
    origBoot(bridge);
    document.addEventListener('pointerdown', unlock, true); document.addEventListener('keydown', unlock, true);
    check(); // remembers "now" so opening the app never rings for an activity that already started
    setInterval(function () { check(); }, 15000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  };
  F.chime = { check: check, ring: ring, play: playChime, _reset: function (m) { lastMin = m; rang = {}; } };
})();
