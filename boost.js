/* Maslul boost pack: small, real additions that use data the app already has.
   Dashboard: today's workout, tomorrow, quick note, time progress, ס/ש word of the day,
   protein left (with one-tap foods), guided breathing, birthdays, backup reminder.
   Elsewhere: cold-shower countdown (habits), bedtime calculator (sleep), haptic ticks,
   interval timer + rep counter + rest-day stretching (fitness, via F.boost). */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function ic(n) { return U().ic(n); }
  function tk() { return U().todayKey(); }
  function P() { var p = S().prefs; if (!p.boost || typeof p.boost !== 'object') p.boost = {}; return p.boost; }
  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function beep(f, ms, vol) { try { if (U().beep) return U().beep(f, ms, vol); } catch (e) {} }

  /* ---------- shared: tiny audio + vibration helpers ---------- */
  var ac = null;
  function tone(freq, ms) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.frequency.value = freq; o.type = 'sine'; o.connect(g); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.start(t); o.stop(t + ms / 1000 + 0.05);
    } catch (e) {}
  }
  function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }

  /* ---------- fitness plan helpers ---------- */
  function fplan() { var f = S().fitness; return f && f.plan && Array.isArray(f.plan.days) ? f.plan.days : []; }
  function workoutFor(date) { var d = date.getDay(); return fplan().filter(function (x) { return x.dow === d; })[0] || null; }
  function doneWorkoutOn(k) {
    var f = S().fitness || {};
    return (f.sessions || []).some(function (s) { return s.date === k && s.endedAt; }) || (S().workoutLog || []).some(function (e) { return e.date === k; });
  }
  // the latest mandatory workout this week whose day has passed without any workout logged that day
  function missedThisWeek() {
    var today = C.parseKey(tk()), ws = C.weekStartKey(tk()), out = null;
    for (var i = 0; i < today.getDay(); i++) {
      var k = C.addDays(ws, i), w = workoutFor(C.parseKey(k));
      if (w && !w.optional && !doneWorkoutOn(k)) out = w;
    }
    if (out && doneWorkoutOn(tk())) return null;
    if (out) { // already made up later in the week?
      var f = S().fitness || {}, made = (f.sessions || []).some(function (s) { return s.dayId === out.id && s.date >= ws && s.endedAt; });
      if (made) return null;
    }
    return out;
  }

  var W = F.widgets;

  /* 1. today's workout */
  W.workoutToday = {
    label: '🏋️ האימון של היום',
    html: function () {
      if (!fplan().length) return '';
      var now = C.parseKey(tk()), w = workoutFor(now), done = doneWorkoutOn(tk()), miss = missedThisWeek();
      var next = null; for (var i = 1; i <= 7 && !next; i++) { var d = C.parseKey(C.addDays(tk(), i)), x = workoutFor(d); if (x) next = { w: x, i: i, d: d }; }
      var body;
      if (done) body = '<div class="bo-big">✅ התאמנת היום</div><div class="page-sub">' + (next ? 'הבא: ' + esc(next.w.name) + ' ' + (next.i === 1 ? 'מחר' : 'ביום ' + DOW[next.d.getDay()]) : '') + '</div>';
      else if (w) body = '<div class="bo-big">' + esc(w.name) + (w.optional ? ' <span class="fx-chip">לא חובה</span>' : '') + '</div><div class="page-sub">' + esc(w.focus || '') + ' · ' + (w.exercises || []).length + ' תרגילים</div>';
      else body = '<div class="bo-big">😴 יום מנוחה</div><div class="page-sub">' + (miss ? 'פספסת השבוע את ' + esc(miss.name) + '. אפשר להשלים היום.' : next ? 'הבא: ' + esc(next.w.name) + ' ' + (next.i === 1 ? 'מחר' : 'ביום ' + DOW[next.d.getDay()]) : '') + '</div>';
      return '<div class="card fx-row-between"><div><h3>🏋️ האימון של היום</h3>' + body + '</div>' +
        (!done && (w || miss) ? '<button class="btn btn-primary btn-sm" data-bo-gofit>' + ic('play') + 'לאימון</button>' : '<button class="btn btn-ghost btn-sm" data-bo-gofit>לכושר</button>') + '</div>';
    },
    wire: function (n) { U().on(n, '[data-bo-gofit]', 'click', function () { api().showPanel('fitness'); }); }
  };

  /* 2. tomorrow at a glance */
  W.tomorrow = {
    label: '🌅 מחר במבט אחד',
    html: function () {
      var d = C.parseKey(C.addDays(tk(), 1)), sch = api().schedule, parts = [];
      try {
        var key = sch.keyForDate(d), t = sch.templates()[key];
        if (t) { var items = (t.items || []).slice().sort(function (a, b) { return a.time.localeCompare(b.time); }); parts.push('<div class="bo-row"><span>📅</span><span>' + esc(t.label || key) + (items[0] ? ' · מתחיל <bdi dir="ltr">' + esc(items[0].time) + '</bdi> (' + esc(items[0].title) + ')' : '') + '</span></div>'); }
      } catch (e) {}
      var w = workoutFor(d); parts.push('<div class="bo-row"><span>🏋️</span><span>' + (w ? esc(w.name) + (w.optional ? ' (לא חובה)' : '') : 'מנוחה') + '</span></div>');
      var ex = ((S().learning || {}).exams || []).filter(function (x) { return x.date === C.addDays(tk(), 1); });
      ex.forEach(function (x) { parts.push('<div class="bo-row"><span>📝</span><span>מבחן: ' + esc(x.subject || x.title || '') + '</span></div>'); });
      return '<div class="card"><h3>🌅 מחר · יום ' + DOW[d.getDay()] + '</h3>' + parts.join('') + '</div>';
    }
  };

  /* 3. quick note */
  W.quicknote = {
    label: '📝 פתק מהיר',
    html: function () {
      return '<div class="card"><div class="fx-row-between"><h3>📝 פתק מהיר</h3><span class="page-sub" data-bo-qn-st></span></div>' +
        '<textarea class="bo-qn" data-bo-qn rows="3" maxlength="2000" aria-label="פתק מהיר" placeholder="משהו לזכור? נשמר לבד">' + esc(P().quick || '') + '</textarea>' +
        '<div class="fx-btn-row" style="margin-top:6px;"><button class="btn btn-ghost btn-sm" data-bo-qn-task>' + ic('check') + 'הפוך למשימה</button><button class="btn btn-ghost btn-sm" data-bo-qn-clear>נקה</button></div></div>';
    },
    wire: function (n) {
      var ta = n.querySelector('[data-bo-qn]'), st = n.querySelector('[data-bo-qn-st]'), t = null;
      ta.addEventListener('input', function () { clearTimeout(t); st.textContent = '...'; t = setTimeout(function () { P().quick = ta.value; save(); st.textContent = 'נשמר ✓'; }, 400); });
      ta.addEventListener('blur', function () { P().quick = ta.value; save(); });
      n.querySelector('[data-bo-qn-task]').addEventListener('click', function () {
        var v = ta.value.trim(); if (!v) { ta.focus(); return; }
        var first = v.split('\n')[0].slice(0, 120);
        S().tasks = S().tasks || [];
        S().tasks.push({ id: api().uid(), title: first, notes: v.split('\n').slice(1).join('\n'), due: tk(), priority: 'medium', status: 'todo', category: '', tags: [], createdAt: Date.now() });
        P().quick = ''; save(); api().toast('נוצרה משימה להיום', 'success'); api().rerender();
      });
      n.querySelector('[data-bo-qn-clear]').addEventListener('click', function () { if (!ta.value) return; var old = ta.value; P().quick = ''; save(); ta.value = ''; api().toast('הפתק נוקה', 'info'); P().quickUndo = old; });
    }
  };

  /* 4. time progress */
  W.timeprog = {
    label: '⏳ כמה עבר מהזמן',
    html: function () {
      var n = new Date(), y = n.getFullYear();
      var day = (n.getHours() * 60 + n.getMinutes()) / 1440;
      var week = (n.getDay() + day) / 7;
      var dim = new Date(y, n.getMonth() + 1, 0).getDate(), month = (n.getDate() - 1 + day) / dim;
      var start = new Date(y, 0, 1), yr = (n - start) / (new Date(y + 1, 0, 1) - start);
      var row = function (l, v) { var pc = Math.min(100, Math.round(v * 100)); return '<div class="fx-hrow"><span class="fx-hname">' + l + '</span>' + U().progressBar(pc) + '<span class="num fx-hval">' + pc + '%</span></div>'; };
      return '<div class="card"><h3>⏳ כמה כבר עבר</h3>' + row('היום', day) + row('השבוע', week) + row('החודש', month) + row('השנה', yr) + '</div>';
    }
  };

  /* 5. ס/ש word of the day */
  W.sword = {
    label: '🗣 מילת היום ס/ש',
    html: function () {
      var L = F.speechLab && F.speechLab.lab; if (!L || !L.WORDS) return '';
      var d = C.parseKey(tk()), idx = Math.floor((d - new Date(2026, 0, 1)) / 864e5), w = L.WORDS[((idx % L.WORDS.length) + L.WORDS.length) % L.WORDS.length];
      var pair = L.PAIRS && L.PAIRS[((idx % L.PAIRS.length) + L.PAIRS.length) % L.PAIRS.length];
      return '<div class="card fx-row-between"><div><h3>🗣 מילת היום</h3><div class="bo-word">' + esc(w.w) + '</div><div class="page-sub">' + (w.t === 's' ? 'צליל ס' : 'צליל ש') + ' · ' + ({ start: 'בהתחלה', middle: 'באמצע', end: 'בסוף' })[w.p] + (pair ? ' · זוג: ' + esc(pair[0]) + ' / ' + esc(pair[1]) : '') + '</div></div>' +
        '<button class="btn btn-primary btn-sm" data-bo-sword>🎙 תרגל</button></div>';
    },
    wire: function (n) { U().on(n, '[data-bo-sword]', 'click', function () { api().showPanel('speech'); }); }
  };

  /* 6. protein left + one-tap foods */
  function nutr() { return S().nutrition || {}; }
  function proteinToday() {
    var l = (nutr().log || {})[tk()];
    var total = 0;
    try { var w = F.nutrition && F.nutrition.totals ? F.nutrition.totals(tk()) : null; if (w) return w; } catch (e) {}
    ((l && l.extras) || []).forEach(function (x) { total += +x.p || 0; });
    return { protein: Math.round(total) };
  }
  W.proteinLeft = {
    label: '🥩 כמה חלבון נשאר',
    html: function () {
      if (!F.nutrition || !F.nutrition.totals) return '';
      var t = F.nutrition.totals(tk()), goal = F.nutrition.targets().protein, left = Math.max(0, goal - t.protein);
      var foods = nutr().foods || {}, keys = Object.keys(foods).slice(0, 6);
      var chips = keys.length ? keys.map(function (k) { return '<button class="fx-mini bo-chip" data-bo-food="' + esc(k) + '">+ ' + esc(foods[k].name || k) + ' <small>' + (+foods[k].p || 0) + 'ג׳</small></button>'; }).join('') : '<span class="page-sub">שמור מאכלים עם ערכים בתזונה, והם יופיעו כאן להוספה בלחיצה.</span>';
      return '<div class="card"><div class="fx-row-between"><h3>🥩 חלבון היום</h3><span class="num"><b>' + t.protein + '</b>/' + goal + ' ג׳</span></div>' +
        U().progressBar(Math.min(100, Math.round(t.protein / goal * 100)), t.protein >= goal ? 'var(--success)' : null) +
        '<p class="page-sub" style="margin:6px 0;">' + (left ? 'נשארו בערך ' + Math.round(left) + ' ג׳.' : 'הגעת ליעד 💪') + '</p><div class="bo-chips">' + chips + '</div></div>';
    },
    wire: function (n) {
      U().on(n, '[data-bo-food]', 'click', function (b) {
        var f = (nutr().foods || {})[b.dataset.boFood]; if (!f) return;
        F.nutrition.addExtra(f.name || b.dataset.boFood, +f.p || 0, +f.k || 0);
        api().toast('נוסף: ' + (f.name || b.dataset.boFood), 'success'); api().rerender();
      });
    }
  };

  /* 7. guided breathing */
  function openBreathing() {
    var m = U().openModal('<h3>🌬 נשימה מודרכת</h3><p class="page-sub">נשימת קופסה: 4 שניות שאיפה, 4 עצירה, 4 נשיפה, 4 עצירה. מרגיע לפני מבחן, אימון או שינה.</p>' +
      '<div class="bo-breath"><div class="bo-ball" id="bo-ball"></div><div class="bo-phase" id="bo-phase">מוכן?</div><div class="page-sub num" id="bo-left"></div></div>' +
      '<div class="fx-btn-row" style="justify-content:center;">' + [1, 2, 3].map(function (x) { return '<button class="btn btn-ghost btn-sm" data-bo-min="' + x + '">' + x + ' דק׳</button>'; }).join('') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="bo-b-x">סגור</button><button class="btn btn-primary" id="bo-b-go">' + ic('play') + 'התחל</button></div>', { noFocus: true });
    var mins = 1, timer = null, root = document.getElementById('modal-root');
    var ball = m.querySelector('#bo-ball'), ph = m.querySelector('#bo-phase'), left = m.querySelector('#bo-left');
    U().on(m, '[data-bo-min]', 'click', function (b) { mins = +b.dataset.boMin; m.querySelectorAll('[data-bo-min]').forEach(function (x) { x.classList.toggle('btn-primary', x === b); x.classList.toggle('btn-ghost', x !== b); }); });
    var stop = function () { clearInterval(timer); timer = null; };
    var obs = new MutationObserver(function () { if (!document.body.contains(ball)) { stop(); obs.disconnect(); } }); obs.observe(root, { childList: true });
    m.querySelector('#bo-b-x').addEventListener('click', function () { stop(); api().closeModal(); });
    m.querySelector('#bo-b-go').addEventListener('click', function () {
      stop(); var total = mins * 60, t = 0, PH = [['שאיפה', 1.0], ['עצירה', 1.0], ['נשיפה', 0.45], ['עצירה', 0.45]];
      var tick = function () {
        if (t >= total) { stop(); ph.textContent = 'כל הכבוד 🙏'; left.textContent = ''; ball.style.transform = 'scale(.6)'; tone(528, 400); buzz(60); P().breathDays = (P().breathDays || 0) + 1; save(); return; }
        var cyc = Math.floor(t / 4) % 4, p = PH[cyc];
        if (t % 4 === 0) { ph.textContent = p[0]; ball.style.transform = 'scale(' + p[1] + ')'; if (cyc === 0) tone(440, 120); }
        left.textContent = (4 - t % 4) + ' · נשארו ' + Math.ceil((total - t) / 60) + ' דק׳';
        t++;
      };
      tick(); timer = setInterval(tick, 1000);
    });
  }
  W.breathe = {
    label: '🌬 נשימה מודרכת',
    html: function () { return '<div class="card fx-row-between"><div><h3>🌬 דקה של נשימה</h3><div class="page-sub">נשימת קופסה 4-4-4-4. טוב לפני מבחן או שינה.</div></div><button class="btn btn-ghost btn-sm" data-bo-breathe>' + ic('play') + 'התחל</button></div>'; },
    wire: function (n) { U().on(n, '[data-bo-breathe]', 'click', openBreathing); }
  };

  /* 8. birthdays */
  function bdays() { if (!Array.isArray(P().bdays)) P().bdays = []; return P().bdays; }
  function daysUntil(md) { // md = "MM-DD"
    var t = C.parseKey(tk()), y = t.getFullYear(), q = md.split('-'), d = new Date(y, +q[0] - 1, +q[1]);
    if (d < t) d = new Date(y + 1, +q[0] - 1, +q[1]);
    return Math.round((d - t) / 864e5);
  }
  function openBdays() {
    var paint = function () {
      var list = bdays().slice().sort(function (a, b) { return daysUntil(a.md) - daysUntil(b.md); });
      return list.length ? list.map(function (b) { var i = bdays().indexOf(b), n = daysUntil(b.md); return '<div class="fx-day-row"><span style="flex:1">🎂 ' + esc(b.name) + '</span><span class="page-sub num">' + b.md.split('-').reverse().join('/') + ' · ' + (n === 0 ? 'היום!' : n === 1 ? 'מחר' : 'עוד ' + n + ' ימים') + '</span><button class="fx-mini" data-bd-del="' + i + '" aria-label="מחק">' + ic('x') + '</button></div>'; }).join('') : '<p class="page-sub">עוד אין ימי הולדת.</p>';
    };
    var m = U().openModal('<h3>🎂 ימי הולדת</h3><div id="bd-list">' + paint() + '</div>' +
      '<div class="bo-bd-add"><input type="text" class="ms-input" id="bd-n" maxlength="40" placeholder="שם" aria-label="שם"><input type="date" class="ms-input" id="bd-d" aria-label="תאריך"><button class="btn btn-primary btn-sm" id="bd-add">' + ic('plus') + 'הוסף</button></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="bd-x">סגור</button></div>', { noFocus: true });
    var rewire = function () { m.querySelector('#bd-list').innerHTML = paint(); U().on(m.querySelector('#bd-list'), '[data-bd-del]', 'click', function (b) { bdays().splice(+b.dataset.bdDel, 1); save(); rewire(); }); };
    rewire();
    m.querySelector('#bd-add').addEventListener('click', function () {
      var nm = m.querySelector('#bd-n').value.trim(), dv = m.querySelector('#bd-d').value;
      if (!nm) { m.querySelector('#bd-n').focus(); return; } if (!dv) { m.querySelector('#bd-d').focus(); return; }
      bdays().push({ name: nm, md: dv.slice(5) }); save(); m.querySelector('#bd-n').value = ''; m.querySelector('#bd-d').value = ''; rewire(); api().toast('נשמר', 'success');
    });
    m.querySelector('#bd-x').addEventListener('click', function () { api().closeModal(); api().rerender(); });
  }
  W.bdays = {
    label: '🎂 ימי הולדת קרובים',
    html: function () {
      var up = bdays().map(function (b) { return { b: b, n: daysUntil(b.md) }; }).filter(function (x) { return x.n <= 14; }).sort(function (a, b) { return a.n - b.n; });
      return '<div class="card"><div class="fx-row-between"><h3>🎂 ימי הולדת</h3><button class="btn btn-ghost btn-sm" data-bo-bd>' + ic('edit') + 'נהל</button></div>' +
        (up.length ? up.map(function (x) { return '<div class="bo-row"><span>' + (x.n === 0 ? '🎉' : '🎂') + '</span><span><b>' + esc(x.b.name) + '</b> · ' + (x.n === 0 ? 'היום! תגיד מזל טוב' : x.n === 1 ? 'מחר' : 'בעוד ' + x.n + ' ימים') + '</span></div>'; }).join('') : '<p class="page-sub" style="margin:0;">' + (bdays().length ? 'אין ימי הולדת בשבועיים הקרובים.' : 'הוסף ימי הולדת של חברים ומשפחה, ותקבל תזכורת כאן.') + '</p>') + '</div>';
    },
    wire: function (n) { U().on(n, '[data-bo-bd]', 'click', openBdays); }
  };

  /* 9. backup reminder (shows only when due) */
  function markBackup() { P().lastBackup = Date.now(); save(); }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#st-export, [data-bo-backup]')) { if (e.target.closest('#st-export')) markBackup(); } }, true);
  W.backup = {
    label: '💾 תזכורת גיבוי',
    html: function () {
      var last = P().lastBackup || 0, days = last ? Math.floor((Date.now() - last) / 864e5) : null;
      var since = P().installedAt || (P().installedAt = Date.now());
      if (last && days < 14) return '';
      if (!last && Date.now() - since < 3 * 864e5) return '';
      return '<div class="card bo-backup fx-row-between"><div><h3>💾 זמן לגיבוי</h3><div class="page-sub">' + (last ? 'הגיבוי האחרון לפני ' + days + ' ימים.' : 'עוד לא גיבית.') + ' כל המידע שמור רק במכשיר הזה. קובץ גיבוי שומר עליו.</div></div><button class="btn btn-primary btn-sm" data-bo-backup>' + ic('download') + 'גבה עכשיו</button></div>';
    },
    wire: function (n) {
      U().on(n, '[data-bo-backup]', 'click', function () {
        var data = JSON.stringify(C.makeBackup(S()), null, 2), blob = new Blob([data], { type: 'application/json' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'maslul-backup-' + tk() + '.json'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        markBackup(); api().toast('הקובץ ירד. שמור אותו בדרייב או בוואטסאפ לעצמך', 'success'); api().rerender();
      });
    }
  };

  /* 10. cold shower countdown (habits page) + 12. bedtime calculator (sleep page) */
  function chain(id, fn) { var prev = F.hooks[id]; F.hooks[id] = function (el) { if (prev) prev(el); try { fn(el); } catch (e) { console.error('boost hook ' + id, e); } }; }
  function coldCard() {
    var has = (S().customHabits || []).some(function (h) { return h.id === 'ch_cold'; });
    if (!has) return null;
    var done = !!((S().habitLog || {}).ch_cold || {})[tk()];
    var c = document.createElement('div'); c.className = 'card fx-card-gap bo-cold';
    c.innerHTML = '<div class="fx-row-between"><div><h3>🚿 10 שניות מקלחת קרה</h3><div class="page-sub">' + (done ? 'בוצע היום ✓ גיבור' : 'לחץ כשאתה מעביר לקר. הטיימר יספור 10 שניות ויסמן את ההרגל.') + '</div></div>' +
      '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' bo-cold-btn" data-bo-cold>' + (done ? 'עוד פעם' : '❄️ התחל') + '</button></div><div class="bo-cold-n num" hidden></div>';
    var b = c.querySelector('[data-bo-cold]'), n = c.querySelector('.bo-cold-n'), t = null;
    b.addEventListener('click', function () {
      if (t) return; var left = 10; n.hidden = false; n.textContent = left; b.disabled = true; tone(660, 120);
      t = setInterval(function () {
        left--; n.textContent = left > 0 ? left : '🔥'; if (left > 0 && left <= 3) tone(520, 80);
        if (left <= 0) {
          clearInterval(t); t = null; tone(880, 300); buzz([80, 50, 80]); b.disabled = false;
          if (!((S().habitLog || {}).ch_cold || {})[tk()]) { api().toggleHabit('ch_cold'); api().toast('🚿 10 שניות! ההרגל סומן', 'success'); }
          setTimeout(function () { api().rerender(); }, 900);
        }
      }, 1000);
    });
    return c;
  }
  chain('habits', function (el) { if (el.querySelector('.bo-cold')) return; var c = coldCard(); if (c) { var head = el.querySelector('.page-head'); if (head) head.parentNode.insertBefore(c, head.nextSibling); else el.prepend(c); } });

  function bedCalc(el) {
    if (el.querySelector('.bo-bed')) return;
    var wake = P().wake || '06:00';
    var c = document.createElement('div'); c.className = 'card fx-card-gap bo-bed';
    var paint = function () {
      var q = wake.split(':'), w = (+q[0]) * 60 + (+q[1]), fall = 15;
      var opts = [6, 5, 4].map(function (cy) { var m = ((w - cy * 90 - fall) % 1440 + 1440) % 1440; return { t: pad(Math.floor(m / 60)) + ':' + pad(m % 60), cy: cy, h: cy * 1.5 }; });
      c.querySelector('.bo-bed-out').innerHTML = opts.map(function (o, i) { return '<div class="bo-bed-o' + (i === 0 ? ' best' : '') + '"><b class="num" dir="ltr">' + o.t + '</b><span class="page-sub">' + o.cy + ' מחזורים · ' + o.h + ' שע׳' + (i === 0 ? ' · מומלץ' : '') + '</span></div>'; }).join('');
    };
    c.innerHTML = '<h3>🛌 מתי ללכת לישון?</h3><p class="page-sub">שינה בנויה ממחזורים של כ-90 דקות. קימה בסוף מחזור מרגישה קלה יותר. כולל כ-15 דקות להירדם.</p>' +
      '<label class="bo-bed-w">אני קם ב- <input type="time" id="bo-wake" value="' + wake + '"></label><div class="bo-bed-out"></div>';
    paint();
    c.querySelector('#bo-wake').addEventListener('change', function (e) { if (!e.target.value) return; wake = e.target.value; P().wake = wake; save(); paint(); });
    el.appendChild(c);
  }
  chain('sleep', bedCalc);

  /* 11. haptic ticks */
  document.addEventListener('click', function (e) {
    if (!P().haptic) return;
    var t = e.target.closest && e.target.closest('.fx-check, [data-habit-toggle], [data-meal], .nt-check, [data-task-check], .task-check, [data-top3-i], .hb-check, [data-h-toggle]');
    if (t) buzz(12);
  }, true);

  /* settings card: haptics + new widgets */
  chain('settings', function (el) {
    if (el.querySelector('#bo-card')) return;
    var c = document.createElement('div'); c.className = 'card fx-card-gap'; c.id = 'bo-card';
    c.innerHTML = '<h3>✨ תחושה</h3><label class="fx-pick"><input type="checkbox" id="bo-hap"' + (P().haptic ? ' checked' : '') + '><span>רטט קטן כשמסמנים משימה, הרגל או ארוחה (באנדרואיד. אייפון לא תומך)</span></label>';
    c.querySelector('#bo-hap').addEventListener('change', function (e) { P().haptic = e.target.checked; save(); if (e.target.checked) buzz(20); api().toast(e.target.checked ? 'רטט הופעל' : 'רטט כובה', 'info'); });
    var anchor = el.querySelector('#chime-card') || el.querySelector('#upd-card');
    if (anchor) anchor.parentNode.insertBefore(c, anchor.nextSibling); else el.appendChild(c);
  });

  /* ---------- fitness tools: interval timer, rep counter, rest-day stretching ---------- */
  function openInterval() {
    var cfg = P().hiit || { work: 20, rest: 10, rounds: 8 };
    var m = U().openModal('<h3>⏱ טיימר אינטרוולים</h3><p class="page-sub">עבודה, מנוחה, וחוזר. טבטה קלאסי: 20/10 × 8.</p>' +
      '<div class="bo-hiit-cfg"><label>עבודה (שנ׳)<input type="number" id="hi-w" min="5" max="600" value="' + cfg.work + '"></label><label>מנוחה (שנ׳)<input type="number" id="hi-r" min="0" max="600" value="' + cfg.rest + '"></label><label>סבבים<input type="number" id="hi-n" min="1" max="50" value="' + cfg.rounds + '"></label></div>' +
      '<div class="fx-btn-row">' + [['20/10×8', 20, 10, 8], ['40/20×6', 40, 20, 6], ['30/30×10', 30, 30, 10], ['60/30×5', 60, 30, 5]].map(function (p) { return '<button class="fx-mini" data-hi-p="' + p.slice(1).join(',') + '">' + p[0] + '</button>'; }).join('') + '</div>' +
      '<div class="bo-hiit" id="hi-box"><div class="bo-hiit-ph" id="hi-ph">מוכן</div><div class="bo-hiit-t num" id="hi-t">0:' + pad(cfg.work) + '</div><div class="page-sub" id="hi-rd"></div></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="hi-x">סגור</button><button class="btn btn-primary" id="hi-go">' + ic('play') + 'התחל</button></div>', { noFocus: true });
    var iv = null, box = m.querySelector('#hi-box');
    var get = function () { return { work: Math.max(5, +m.querySelector('#hi-w').value || 20), rest: Math.max(0, +m.querySelector('#hi-r').value || 0), rounds: Math.max(1, Math.min(50, +m.querySelector('#hi-n').value || 1)) }; };
    U().on(m, '[data-hi-p]', 'click', function (b) { var q = b.dataset.hiP.split(','); m.querySelector('#hi-w').value = q[0]; m.querySelector('#hi-r').value = q[1]; m.querySelector('#hi-n').value = q[2]; });
    var stop = function () { clearInterval(iv); iv = null; };
    var obs = new MutationObserver(function () { if (!document.body.contains(box)) { stop(); obs.disconnect(); } }); obs.observe(document.getElementById('modal-root'), { childList: true });
    m.querySelector('#hi-x').addEventListener('click', function () { stop(); api().closeModal(); });
    var go = m.querySelector('#hi-go');
    go.addEventListener('click', function () {
      if (iv) { stop(); go.innerHTML = ic('play') + 'המשך'; return; }
      var c = get(); P().hiit = c; save();
      var st = box._st || { round: 1, phase: 'work', left: c.work };
      if (box._done) st = { round: 1, phase: 'work', left: c.work };
      box._done = false; go.innerHTML = '⏸ עצור'; tone(880, 200);
      var paint = function () { m.querySelector('#hi-ph').textContent = st.phase === 'work' ? '💪 עבודה' : '😮‍💨 מנוחה'; m.querySelector('#hi-t').textContent = Math.floor(st.left / 60) + ':' + pad(st.left % 60); m.querySelector('#hi-rd').textContent = 'סבב ' + st.round + ' מתוך ' + c.rounds; box.className = 'bo-hiit ' + st.phase; };
      paint();
      iv = setInterval(function () {
        st.left--;
        if (st.left > 0 && st.left <= 3) tone(600, 90);
        if (st.left <= 0) {
          if (st.phase === 'work' && c.rest > 0 && st.round < c.rounds) { st.phase = 'rest'; st.left = c.rest; tone(440, 300); buzz(80); }
          else if (st.round < c.rounds) { st.round++; st.phase = 'work'; st.left = c.work; tone(880, 300); buzz([60, 40, 60]); }
          else { stop(); box._done = true; m.querySelector('#hi-ph').textContent = '🏁 סיימת!'; m.querySelector('#hi-t').textContent = '0:00'; box.className = 'bo-hiit'; go.innerHTML = ic('play') + 'שוב'; tone(988, 600); buzz([100, 60, 100, 60, 200]); return; }
        }
        box._st = st; paint();
      }, 1000);
    });
  }
  function openReps() {
    var n = 0;
    var m = U().openModal('<h3>🔢 מונה חזרות</h3><p class="page-sub">לחץ על העיגול בכל חזרה. נוח למתח, מקבילים ושכיבות סמיכה.</p><button class="bo-reps" id="rp-b" aria-label="עוד חזרה"><span class="num" id="rp-n">0</span><small>לחץ לכל חזרה</small></button>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="rp-m">−1</button><button class="btn btn-ghost" id="rp-0">אפס</button><button class="btn btn-primary" id="rp-x">סיום</button></div>', { noFocus: true });
    var show = function () { m.querySelector('#rp-n').textContent = n; };
    m.querySelector('#rp-b').addEventListener('click', function () { n++; show(); buzz(15); if (n % 5 === 0) tone(700, 100); });
    m.querySelector('#rp-m').addEventListener('click', function () { n = Math.max(0, n - 1); show(); });
    m.querySelector('#rp-0').addEventListener('click', function () { n = 0; show(); });
    m.querySelector('#rp-x').addEventListener('click', function () { api().closeModal(); if (n) api().toast(n + ' חזרות 💪', 'success'); });
  }
  var STRETCH = [['סיבובי כתפיים', 30], ['מתיחת חזה בפתח דלת', 40], ['חתול-פרה', 40], ['מתיחת ירך אחורית (כל רגל)', 60], ['מתיחת כופפי ירך (כל רגל)', 60], ['ישיבת פרפר', 40], ['מתיחת תאומים בקיר (כל רגל)', 60], ['תנוחת ילד', 60], ['סיבוב גב בשכיבה (כל צד)', 60]];
  function openStretch() {
    var i = 0, left = STRETCH[0][1], iv = null;
    var total = STRETCH.reduce(function (a, x) { return a + x[1]; }, 0);
    var m = U().openModal('<h3>🧘 מתיחות ליום מנוחה</h3><p class="page-sub">כ-' + Math.round(total / 60) + ' דקות. עוזר להתאושש ולשמור על טווח תנועה.</p><ol class="bo-st-list" id="st-list">' + STRETCH.map(function (s, k) { return '<li data-st="' + k + '">' + esc(s[0]) + ' <span class="page-sub num">' + s[1] + ' שנ׳</span></li>'; }).join('') + '</ol>' +
      '<div class="bo-hiit"><div class="bo-hiit-ph" id="st-ph">' + esc(STRETCH[0][0]) + '</div><div class="bo-hiit-t num" id="st-t">' + left + '</div></div>' +
      '<div class="modal-actions"><button class="btn btn-ghost" id="st-x">סגור</button><button class="btn btn-ghost" id="st-skip">דלג ←</button><button class="btn btn-primary" id="st-go">' + ic('play') + 'התחל</button></div>', { noFocus: true });
    var list = m.querySelector('#st-list');
    var paint = function () { m.querySelector('#st-ph').textContent = i < STRETCH.length ? STRETCH[i][0] : '🏁 סיימת. כל הכבוד'; m.querySelector('#st-t').textContent = i < STRETCH.length ? left : ''; list.querySelectorAll('li').forEach(function (li, k) { li.className = k < i ? 'done' : k === i ? 'cur' : ''; }); };
    var stop = function () { clearInterval(iv); iv = null; };
    var obs = new MutationObserver(function () { if (!document.body.contains(list)) { stop(); obs.disconnect(); } }); obs.observe(document.getElementById('modal-root'), { childList: true });
    var next = function () { i++; if (i >= STRETCH.length) { stop(); tone(988, 500); buzz([80, 50, 80]); P().stretchDone = tk(); save(); paint(); return; } left = STRETCH[i][1]; tone(660, 200); paint(); };
    m.querySelector('#st-x').addEventListener('click', function () { stop(); api().closeModal(); });
    m.querySelector('#st-skip').addEventListener('click', function () { if (i < STRETCH.length) next(); });
    var go = m.querySelector('#st-go');
    go.addEventListener('click', function () {
      if (iv) { stop(); go.innerHTML = ic('play') + 'המשך'; return; }
      if (i >= STRETCH.length) { i = 0; left = STRETCH[0][1]; }
      go.innerHTML = '⏸ עצור'; paint();
      iv = setInterval(function () { left--; if (left > 0 && left <= 3) tone(520, 70); if (left <= 0) next(); else paint(); }, 1000);
    });
    paint();
  }

  F.boost = { openInterval: openInterval, openReps: openReps, openStretch: openStretch, openBreathing: openBreathing, openBdays: openBdays, missedThisWeek: missedThisWeek, workoutFor: workoutFor };

  /* once: keep the home screen calm. Essentials visible, the rest can be turned on in "התאמת מסך הבית" */
  F.boot = (function (prev) { return function () { if (prev) prev.apply(this, arguments); try {
    var p = P(); if (p.widgetsV1) return;
    var d = S().prefs.dashboard; if (d) { d.hidden = d.hidden || {}; ['timeprog', 'sword', 'breathe', 'bdays'].forEach(function (id) { d.hidden[id] = true; }); }
    p.widgetsV1 = true; p.installedAt = p.installedAt || Date.now(); save();
  } catch (e) { console.error('boost boot', e); } }; })(F.boot);
})();
