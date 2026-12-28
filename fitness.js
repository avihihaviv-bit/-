/* Maslul fitness module: workout sessions from a split plan, smart set logging with
   progressive-overload suggestions, auto rest timer, progress charts, body weight,
   plan editor, and the original log + exercise library.
   Every set is stored in state.workoutLog (the original format) so nothing old breaks. */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function FS() { return S().fitness; }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function ic(n) { return U().ic(n); }
  function tk() { return U().todayKey(); }
  function uid() { return api().uid(); }
  function r1(n) { return Math.round((+n || 0) * 10) / 10; }

  var GROUPS = ['חזה', 'גב', 'כתפיים', 'ידיים', 'רגליים', 'בטן', 'קרדיו', 'אחר'];
  var TYPE_LABEL = { weight: 'משקל × חזרות', bodyweight: 'משקל גוף (חזרות)', time: 'זמן (דקות)' };
  function ex(name, group, sets, reps, type, rest) { return { id: uid(), name: name, group: group, sets: sets, reps: reps, type: type || 'weight', rest: rest || 90 }; }
  function defaultPlan() {
    return { days: [
      { id: uid(), name: 'Upper 1', focus: 'חזה, גב, כתפיים, ידיים, בטן', exercises: [ex('לחיצת חזה', 'חזה', 3, '8-12'), ex('פולי עליון', 'גב', 3, '8-12'), ex('לחיצת כתפיים', 'כתפיים', 3, '8-12'), ex('כפיפת מרפקים', 'ידיים', 3, '10-12', 'weight', 75), ex('פשיטת מרפקים בפולי', 'ידיים', 3, '10-12', 'weight', 75), ex('כפיפות בטן', 'בטן', 3, '12-15', 'bodyweight', 60)] },
      { id: uid(), name: 'Lower 1', focus: 'רגליים, בטן', exercises: [ex('לחיצת רגליים', 'רגליים', 3, '8-12', 'weight', 120), ex('פשיטת ברכיים', 'רגליים', 3, '10-12'), ex('כפיפת ברכיים', 'רגליים', 3, '10-12'), ex('תאומים', 'רגליים', 3, '12-15', 'weight', 60), ex('פלאנק (שניות)', 'בטן', 3, '30-60', 'bodyweight', 60)] },
      { id: uid(), name: 'Upper 2', focus: 'קליסטניקס + גב וכתפיים', exercises: [ex('מתח', 'גב', 2, '6-8', 'bodyweight', 150), ex('מקבילים', 'חזה', 2, '6-8', 'bodyweight', 150), ex('חתירה בכבל', 'גב', 3, '8-12'), ex('הרחקת כתפיים', 'כתפיים', 3, '12-15', 'weight', 60), ex('פטישים', 'ידיים', 3, '10-12', 'weight', 75), ex('הרמת רגליים', 'בטן', 3, '10-15', 'bodyweight', 60)] },
      { id: uid(), name: 'Lower 2 / קרדיו', focus: 'כדורגל, איגרוף, ריצה או אירובי', exercises: [ex('קרדיו / ספורט', 'קרדיו', 1, '30-45', 'time', 0), ex('סקוואט משקל גוף', 'רגליים', 2, '15-20', 'bodyweight', 60)] }
    ] };
  }
  function plan() { var f = FS(); if (!f.plan || !Array.isArray(f.plan.days) || !f.plan.days.length) { f.plan = defaultPlan(); save(); } return f.plan; }
  function dayById(id) { return plan().days.filter(function (d) { return d.id === id; })[0]; }
  function setsOf(name) { var n = (name || '').trim(); return (S().workoutLog || []).filter(function (e) { return (e.machine || '').trim() === n; }); }
  function setDate(e) { return e.date || (e.at ? C.dkey(new Date(e.at)) : ''); }
  // sets of an exercise grouped by session/date, newest first
  function historyOf(name) {
    var by = {}, order = [];
    setsOf(name).sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).forEach(function (e) { var k = e.sessionId || setDate(e); if (!by[k]) { by[k] = []; order.push(k); } by[k].push(e); });
    return order.map(function (k) { return { key: k, date: setDate(by[k][0]), sets: by[k].slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }) }; });
  }
  function lastSessionSets(name, excludeSessionId) {
    var h = historyOf(name).filter(function (x) { return x.key !== excludeSessionId; });
    return h.length ? h[0] : null;
  }
  function groupOf(name) {
    var n = (name || '').trim(), g = null;
    plan().days.forEach(function (d) { d.exercises.forEach(function (x) { if (x.name.trim() === n) g = x.group; }); });
    return g || 'אחר';
  }
  function fmtSet(e, type) { return type === 'time' ? (e.reps + ' דק׳') : (+e.kg ? r1(e.kg) + ' ק״ג × ' + e.reps : e.reps + ' חזרות'); }

  var ui = { tab: null, exSel: null, editDay: null, logName: '', logType: null, allChips: false };

  /* A labelled number field: big value, unit inside the box, − on the left and + on the right
     (number-line order, forced LTR so RTL doesn't flip it), and an error line under it. */
  function numField(id, label, unit, value, step, opts) {
    opts = opts || {};
    return '<div class="ft-field' + (opts.hidden ? ' ft-hidden' : '') + '" data-field="' + id + '">' +
      '<label class="ft-field-l" for="' + id + '">' + label + (opts.optional ? ' <span class="ft-opt">(לא חובה)</span>' : '') + '</label>' +
      '<div class="ft-num" dir="ltr"><button type="button" class="ft-num-btn" data-nstep="' + id + '" data-d="-' + step + '" aria-label="הפחת ' + label + '">−</button>' +
      '<div class="ft-num-box"><input type="number" id="' + id + '" inputmode="' + (step % 1 ? 'decimal' : 'numeric') + '" min="0" step="' + (step % 1 ? 0.5 : 1) + '" value="' + (value === '' || value == null ? '' : value) + '" placeholder="' + (opts.placeholder || '0') + '" aria-describedby="err-' + id + '"><span class="ft-unit">' + unit + '</span></div>' +
      '<button type="button" class="ft-num-btn" data-nstep="' + id + '" data-d="' + step + '" aria-label="הוסף ' + label + '">+</button></div>' +
      '<div class="ft-err" id="err-' + id + '" role="alert"></div></div>';
  }
  function wireNum(root, onChange) {
    U().on(root, '[data-nstep]', 'click', function (b) {
      var inp = root.querySelector('#' + b.dataset.nstep);
      inp.value = r1(Math.max(0, (+inp.value || 0) + (+b.dataset.d)));
      clearErr(root, b.dataset.nstep); if (onChange) onChange();
    });
    U().on(root, '.ft-num-box input, .ft-name-in', 'input', function (i) { clearErr(root, i.id); if (onChange) onChange(); });
  }
  function showErr(root, id, msg) {
    var e = root.querySelector('#err-' + id), f = root.querySelector('[data-field="' + id + '"]');
    if (e) e.textContent = msg; if (f) f.classList.add('ft-bad');
    var inp = root.querySelector('#' + id); if (inp) { inp.focus(); try { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) {} }
  }
  function clearErr(root, id) { var e = root.querySelector('#err-' + id), f = root.querySelector('[data-field="' + id + '"]'); if (e) e.textContent = ''; if (f) f.classList.remove('ft-bad'); }
  /* A record beats everything logged before it. The first day of an exercise only sets the baseline.
     weight: best estimated 1RM. bodyweight / time: no earlier set was at least as heavy AND at least as long. */
  var PR_XP = 25;
  function isRecord(name, kg, reps, type) {
    var old = setsOf(name); if (!(reps > 0) || !old.some(function (e) { return setDate(e) < tk(); })) return false;
    if (type === 'weight') { var b = Math.max.apply(null, old.map(function (e) { return C.e1rm(e.kg, e.reps); })); return b > 0 && C.e1rm(kg, reps) > b; }
    return !old.some(function (e) { return (+e.kg || 0) >= (+kg || 0) && (+e.reps || 0) >= reps; });
  }
  // the id holds the exact result, so deleting a set and logging it again never pays twice
  function rewardRecord(name, kg, reps, type) {
    var n = name.trim(), r = api().grantXPOnce('pr:' + n + ':' + (+kg || 0) + 'x' + reps, PR_XP, 'pr', { label: 'שיא חדש: ' + n });
    api().toast('🏆 שיא חדש ב' + n + ': ' + setLabel(kg, reps, type) + (r ? ' · +' + r.amount + ' XP' : ''), 'success');
    if (r) api().flushXP(null);
  }
  function setLabel(kg, reps, type) {
    if (type === 'time') return reps ? reps + ' דק׳' : '';
    if (!reps || (type === 'weight' && !(+kg))) return '';
    return (+kg ? r1(kg) + ' ק״ג × ' : (type === 'bodyweight' ? 'משקל גוף × ' : '')) + reps;
  }

  /* ---------------- rest timer (floating, wall-clock) ---------------- */
  var rest = { endsAt: 0, total: 0, iv: null };
  function startRest(sec) {
    if (!(sec > 0)) return;
    rest.total = sec; rest.endsAt = Date.now() + sec * 1000;
    clearInterval(rest.iv); rest.iv = setInterval(paintRest, 250); paintRest();
  }
  function stopRest() { clearInterval(rest.iv); rest.endsAt = 0; var b = document.getElementById('ft-rest'); if (b) b.remove(); }
  function paintRest() {
    var left = Math.max(0, Math.round((rest.endsAt - Date.now()) / 1000));
    var bar = document.getElementById('ft-rest');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'ft-rest'; bar.className = 'ft-rest'; bar.setAttribute('role', 'timer');
      bar.innerHTML = '<span class="ft-rest-l">מנוחה</span><b class="num" id="ft-rest-t"></b><div class="ft-rest-bar"><i id="ft-rest-f"></i></div><button class="fx-mini" id="ft-rest-plus">+30</button><button class="fx-mini" id="ft-rest-skip">דלג</button>';
      document.body.appendChild(bar);
      bar.querySelector('#ft-rest-plus').addEventListener('click', function () { rest.endsAt += 30000; rest.total += 30; paintRest(); });
      bar.querySelector('#ft-rest-skip').addEventListener('click', stopRest);
    }
    bar.querySelector('#ft-rest-t').textContent = U().pad(Math.floor(left / 60)) + ':' + U().pad(left % 60);
    bar.querySelector('#ft-rest-f').style.width = (rest.total ? (1 - left / rest.total) * 100 : 0) + '%';
    if (left <= 0) {
      clearInterval(rest.iv); rest.endsAt = 0;
      U().beep(); try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
      U().notify('focus', 'המנוחה נגמרה', 'לסט הבא 💪');
      bar.classList.add('done'); bar.querySelector('#ft-rest-t').textContent = 'לסט הבא!';
      setTimeout(function () { if (!rest.endsAt) { var b = document.getElementById('ft-rest'); if (b) b.remove(); } }, 4000);
    }
  }

  /* ---------------- render ---------------- */
  function render(el) {
    try { migrateWeekly(); } catch (e) { console.error('fitness weekly', e); }
    var f = FS(); plan();
    // default: free logging (any exercise), unless a plan workout is running
    if (!ui.tab) ui.tab = f.active ? 'today' : 'quick';
    var tabs = [['quick', 'רישום'], ['today', f.active ? 'אימון פעיל •' : 'לפי תוכנית'], ['progress', 'התקדמות'], ['plan', 'תוכנית'], ['log', 'יומן'], ['tools', '🧮 כלים'], ['library', 'ספרייה']];
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">כושר</h2><p class="page-sub">אימון לפי תוכנית, מעקב משקלים, התקדמות וטיפים</p></div></div>' +
      '<div class="fx-tabs">' + tabs.map(function (t) { return '<button class="fx-tab' + (ui.tab === t[0] ? ' active' : '') + '" data-ft-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div id="ft-body"></div>';
    var body = el.querySelector('#ft-body');
    try {
      ({ quick: function (b, e) { renderLog(b, e, 'quick'); }, today: renderToday, progress: renderProgress, plan: renderPlan, log: function (b, e) { renderLog(b, e, 'log'); }, tools: renderTools, library: renderLibrary })[ui.tab](body, el);
    } catch (e) { console.error(e); body.innerHTML = '<div class="card">משהו השתבש במסך הזה. הנתונים שלך בטוחים.</div>'; }
    U().on(el, '[data-ft-tab]', 'click', function (b) { ui.tab = b.dataset.ftTab; render(el); });
  }

  /* ---------- TODAY ---------- */
  function weekStats() {
    var f = FS(), ws = C.weekStartKey(tk());
    var sessions = f.sessions.filter(function (s) { return s.endedAt && s.date >= ws; });
    var days = {}; sessions.forEach(function (s) { days[s.date] = true; });
    (S().workoutLog || []).forEach(function (e) { var d = setDate(e); if (d >= ws) days[d] = true; });
    return { count: Object.keys(days).length, days: days, ws: ws };
  }
  function weekStreak() {
    // consecutive weeks (before this one) that met the weekly goal
    var goal = FS().weeklyGoal, n = 0, ws = C.addDays(C.weekStartKey(tk()), -7);
    var dates = {}; FS().sessions.forEach(function (s) { if (s.endedAt) dates[s.date] = true; }); (S().workoutLog || []).forEach(function (e) { dates[setDate(e)] = true; });
    for (var g = 0; g < 104; g++) { var c = 0; for (var i = 0; i < 7; i++) if (dates[C.addDays(ws, i)]) c++; if (c >= goal) { n++; ws = C.addDays(ws, -7); } else break; }
    return n;
  }
  function renderToday(body, el) {
    var f = FS(), p = plan();
    if (f.active) return renderActive(body, el);
    var weekly = isWeekly(p), dowNow = C.parseKey(tk()).getDay();
    var autoIdx = weekly ? weeklyIndex(p, dowNow) : C.nextSplitIndex(f.sessions, p.days);
    if (ui.pickDate !== tk()) { ui.pickDay = null; ui.pickDate = tk(); } // a manual pick is for today only
    var idx = ui.pickDay != null ? ui.pickDay : autoIdx;
    var rest = idx < 0, day = rest ? null : (p.days[idx] || p.days[0]);
    var nx = weekly ? nextWeekly(p, dowNow) : null;
    var chipName = function (d) { return (weekly && d.dow != null ? DOW[d.dow] + ' · ' : '') + d.name; };
    var w = weekStats(), streak = weekStreak();
    var strip = '';
    for (var i = 0; i < 7; i++) { var k = C.addDays(w.ws, i), pd = weekly ? p.days[weeklyIndex(p, C.parseKey(k).getDay())] : null; strip += '<div class="fx-wk-cell' + (w.days[k] ? ' great' : '') + (k === tk() ? ' today' : '') + (k > tk() ? ' fut' : '') + '"><span>' + U().HE_DAYS_SHORT[i] + '</span><b>' + (w.days[k] ? '💪' : '·') + '</b>' + (weekly ? '<small class="ft-wk-plan' + (pd && pd.optional ? ' opt' : '') + '">' + (pd ? esc(pd.name) : 'מנוחה') + '</small>' : '') + '</div>'; }
    body.innerHTML =
      (rest ? '<div class="ft-hero card ft-restday"><div class="ft-hero-top"><div><div class="page-sub">היום</div><div class="ft-hero-name">😴 יום מנוחה</div><div class="page-sub">השרירים גדלים בזמן המנוחה.' + (nx ? ' האימון הבא: <b>' + esc(p.days[nx.idx].name) + '</b> ' + (nx.inDays === 1 ? 'מחר' : 'ביום ' + DOW[nx.dow]) + '.' : '') + '</div></div></div>' +
        '<div class="ft-daypick">' + p.days.map(function (d, i) { return '<button class="fx-mini" data-pick="' + i + '">' + esc(chipName(d)) + '</button>'; }).join('') + '</div><p class="page-sub" style="margin:8px 0 0;">רוצה בכל זאת להתאמן? בחר אימון.</p>' +
        (function () { var mw = F.boost && F.boost.missedThisWeek(); return mw ? '<div class="fx-insight fx-insight-time" style="margin-top:10px;">פספסת השבוע את <b>' + esc(mw.name) + '</b>. היום מנוחה, אז אפשר להשלים אותו.<div style="margin-top:8px;"><button class="btn btn-primary btn-sm" id="ft-missed" data-idx="' + p.days.indexOf(mw) + '">השלם עכשיו</button></div></div>' : ''; })() +
        (F.boost ? '<button class="btn btn-ghost btn-sm" id="ft-rest-stretch" style="margin-top:10px;">🧘 10 דקות מתיחות להתאוששות</button>' : '') + '</div>' :
      '<div class="ft-hero card"><div class="ft-hero-top"><div><div class="page-sub">' + (weekly && ui.pickDay == null ? 'האימון של היום' : 'האימון הבא בתוכנית') + '</div><div class="ft-hero-name">' + esc(day.name) + (day.optional ? ' <span class="fx-chip">לא חובה</span>' : '') + '</div><div class="page-sub">' + esc(day.focus || '') + ' · ' + day.exercises.length + ' תרגילים · כ-' + estMinutes(day) + ' דק׳</div></div>' +
        '<button class="btn btn-primary ft-start" id="ft-start">' + ic('play') + 'התחל אימון</button></div>' +
        '<div class="ft-daypick">' + p.days.map(function (d, i) { return '<button class="fx-mini' + (i === idx ? ' fx-mini-on' : '') + '" data-pick="' + i + '">' + esc(chipName(d)) + '</button>'; }).join('') + '</div>' +
        '<div class="ft-preview">' + day.exercises.map(function (x) {
          var last = lastSessionSets(x.name), sug = last ? C.suggestNext(last.sets, x.reps, x.type) : null;
          return '<div class="ft-prev-row"><span class="ft-prev-name">' + esc(x.name) + '</span><span class="page-sub">' + x.sets + ' סטים × <bdi>' + esc(x.reps) + '</bdi>' + (x.type === 'time' ? ' דק׳' : '') + '</span>' + (sug && x.type !== 'time' ? '<span class="fx-chip fx-chip-accent">' + (sug.action === 'up' ? '▲ ' + sug.kg + ' ק״ג' : '<bdi>' + last.sets.map(function (s) { return fmtSet(s, x.type); }).slice(-1)[0] + '</bdi>') + '</span>' : '') + '</div>';
        }).join('') + '</div></div>') +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>השבוע</h3><span class="page-sub">' + w.count + '/' + f.weeklyGoal + ' אימונים' + (streak ? ' · 🔥 ' + streak + ' שבועות ברצף' : '') + '</span></div>' + U().progressBar(Math.round(w.count / f.weeklyGoal * 100), w.count >= f.weeklyGoal ? 'var(--success)' : null) + '<div class="fx-week-strip" style="margin-top:10px;">' + strip + '</div></div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>⏱ טיימר מנוחה</h3><span class="page-sub">מתחיל לבד אחרי כל סט באימון</span></div><div class="fx-btn-row">' + [60, 90, 120, 150, 180].map(function (s) { return '<button class="btn btn-ghost btn-sm" data-rest="' + s + '">' + (s % 60 ? s + ' שנ׳' : (s / 60) + ' דק׳') + '</button>'; }).join('') + '</div></div>' +
      bodyweightQuickHtml() +
      '<div class="ft-tip page-sub">💡 העיקרון החשוב: <b>עומס מתקדם</b>. כשכל הסטים מגיעים לקצה העליון של טווח החזרות, מעלים משקל. האפליקציה מציעה לך את זה אוטומטית.</div>';
    U().on(body, '[data-pick]', 'click', function (b) { ui.pickDay = +b.dataset.pick; render(el); });
    var rs1 = body.querySelector('#ft-rest-stretch'); if (rs1) rs1.addEventListener('click', function () { F.boost && F.boost.openStretch(); });
    var mw = body.querySelector('#ft-missed'); if (mw) mw.addEventListener('click', function () { ui.pickDay = +mw.dataset.idx; render(el); });
        var stb = body.querySelector('#ft-start'); if (stb) stb.addEventListener('click', function () {
      f.active = { id: 'ses_' + uid(), dayId: day.id, startedAt: Date.now(), extra: [] }; ui.tab = 'today';
      ui.pickDay = null; save(); render(el); window.scrollTo(0, 0);
    });
    U().on(body, '[data-rest]', 'click', function (b) { startRest(+b.dataset.rest); });
    wireBodyweightQuick(body, el);
  }
  function estMinutes(day) { return Math.round(day.exercises.reduce(function (a, x) { return a + (x.type === 'time' ? (C.parseRepRange(x.reps).max) : x.sets * (0.75 + (x.rest || 90) / 60)); }, 0) + 5); }

  function renderActive(body, el) {
    var f = FS(), a = f.active, day = dayById(a.dayId) || { name: 'אימון חופשי', exercises: [] };
    var list = day.exercises.concat(a.extra || []);
    var sesSets = (S().workoutLog || []).filter(function (e) { return e.sessionId === a.id; });
    var mins = Math.round((Date.now() - a.startedAt) / 60000);
    var vol = sesSets.reduce(function (s, e) { return s + (+e.kg || 0) * (+e.reps || 0); }, 0);
    var doneEx = list.filter(function (x) { return sesSets.filter(function (e) { return (e.machine || '').trim() === x.name.trim(); }).length >= x.sets; }).length;
    body.innerHTML =
      '<div class="ft-live card"><div><div class="page-sub">אימון פעיל</div><div class="ft-hero-name">' + esc(day.name) + '</div></div>' +
        '<div class="ft-live-stats"><span><b class="num" id="ft-elapsed">' + mins + '</b> דק׳</span><span><b class="num">' + sesSets.length + '</b> סטים</span><span><b class="num">' + Math.round(vol) + '</b> ק״ג נפח</span><span><b class="num">' + doneEx + '/' + list.length + '</b> תרגילים</span></div>' +
        U().progressBar(list.length ? Math.round(doneEx / list.length * 100) : 0, 'var(--success)') + '</div>' +
      list.map(function (x, xi) { return exerciseCardHtml(x, xi, sesSets, a); }).join('') +
      '<div class="card fx-card-gap"><div class="ms-add-row"><input type="text" class="ms-input" id="ft-add-ex" list="ft-ex-names" placeholder="הוסף תרגיל לאימון הזה"><datalist id="ft-ex-names">' + allExerciseNames().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><button class="btn btn-ghost btn-sm" id="ft-add-ex-btn">' + ic('plus') + '</button></div></div>' +
      '<div class="ft-finish-row"><button class="btn btn-primary btn-block" id="ft-finish">' + ic('check') + 'סיים אימון</button><button class="btn btn-ghost" id="ft-cancel">בטל</button></div>';
    var elapsed = setInterval(function () { var t = document.getElementById('ft-elapsed'); if (!t || !FS().active) { clearInterval(elapsed); return; } t.textContent = Math.round((Date.now() - a.startedAt) / 60000); }, 20000);

    // live button label: shows exactly what will be saved
    var paintBtns = function () {
      U().$$('[data-logset]', body).forEach(function (btn) {
        var i = btn.dataset.logset, x2 = list[+i], kgI = body.querySelector('#kg-' + i), rpI = body.querySelector('#rp-' + i);
        var lbl = setLabel(kgI ? kgI.value : 0, rpI ? rpI.value : 0, x2.type);
        var n = (S().workoutLog || []).filter(function (e) { return e.sessionId === a.id && e.machine === x2.name.trim(); }).length;
        btn.querySelector('.ft-log-lbl').textContent = (lbl ? 'שמור סט ' + (n + 1) + ': ' : 'שמור סט ' + (n + 1)) + lbl;
      });
    };
    wireNum(body, paintBtns); paintBtns();
    U().on(body, '[data-logset]', 'click', function (b) {
      var i = b.dataset.logset, x = list[+i];
      var kgEl = body.querySelector('#kg-' + i), kg = kgEl ? (+kgEl.value || 0) : 0;
      var reps = Math.round(+body.querySelector('#rp-' + i).value || 0);
      if (x.type === 'weight' && !(kg > 0)) { showErr(body, 'kg-' + i, 'חסר משקל: כמה ק״ג הרמת? (אם זה תרגיל משקל גוף, שנה את סוג התרגיל בתוכנית)'); return; }
      if (!reps) { showErr(body, 'rp-' + i, x.type === 'time' ? 'כמה דקות?' : 'חסר מספר חזרות'); return; }
      var isPR = isRecord(x.name, kg, reps, x.type);
      S().workoutLog.push({ id: uid(), machine: x.name.trim(), kg: x.type === 'time' ? 0 : kg, reps: reps, date: tk(), at: Date.now(), sessionId: a.id, dayId: a.dayId, pr: isPR });
      save();
      if (isPR) rewardRecord(x.name, kg, reps, x.type); else api().toast('נשמר: ' + setLabel(kg, reps, x.type), 'success');
      var nowSets = (S().workoutLog || []).filter(function (e) { return e.sessionId === a.id && e.machine === x.name.trim(); }).length;
      if (x.type !== 'time' && nowSets < x.sets + 3) startRest(x.rest || 90);
      render(el);
      var card = document.querySelector('[data-ex-card="' + b.dataset.logset + '"]'); if (card && nowSets >= x.sets) { var next = document.querySelector('[data-ex-card="' + (+b.dataset.logset + 1) + '"]'); if (next) next.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    });
    U().on(body, '[data-delset]', 'click', function (b) { S().workoutLog = S().workoutLog.filter(function (e) { return e.id !== b.dataset.delset; }); save(); render(el); });
    var addEx = function () {
      var n = body.querySelector('#ft-add-ex').value.trim(); if (!n) return;
      a.extra = a.extra || []; a.extra.push({ id: uid(), name: n, group: groupOf(n), sets: 3, reps: '8-12', type: 'weight', rest: 90 }); save(); render(el);
    };
    body.querySelector('#ft-add-ex-btn').addEventListener('click', addEx);
    body.querySelector('#ft-add-ex').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addEx(); } });
    body.querySelector('#ft-cancel').addEventListener('click', function () {
      api().openConfirmModal(sesSets.length ? 'לבטל את האימון? ' + sesSets.length + ' הסטים שרשמת יישארו ביומן.' : 'לבטל את האימון?', function () { f.active = null; save(); stopRest(); render(el); }, { title: 'ביטול אימון', confirmLabel: 'בטל אימון' });
    });
    body.querySelector('#ft-finish').addEventListener('click', function () { finishWorkout(el, day, sesSets); });
  }
  function exerciseCardHtml(x, xi, sesSets, a) {
    var mine = sesSets.filter(function (e) { return (e.machine || '').trim() === x.name.trim(); });
    var last = lastSessionSets(x.name, a.id);
    var sug = last && x.type !== 'time' ? C.suggestNext(last.sets, x.reps, x.type) : null;
    var lastMine = mine[mine.length - 1];
    var preKg = lastMine ? lastMine.kg : (sug ? sug.kg : (last ? last.sets[0].kg : ''));
    var preReps = lastMine ? lastMine.reps : (sug ? sug.reps : C.parseRepRange(x.reps).min);
    var done = mine.length >= x.sets;
    var unit = x.type === 'time' ? 'דקות' : 'חזרות';
    return '<div class="card fx-card-gap ft-ex' + (done ? ' done' : '') + '" data-ex-card="' + xi + '">' +
      '<div class="fx-row-between"><div><div class="ft-ex-name">' + (done ? '✅ ' : '') + esc(x.name) + '</div><div class="page-sub">' + esc(x.group || '') + ' · יעד ' + x.sets + ' סטים × <bdi>' + esc(x.reps) + '</bdi>' + ' ' + (x.type === 'time' ? 'דק׳' : '') + (x.rest && x.type !== 'time' ? ' · מנוחה ' + x.rest + ' שנ׳' : '') + '</div></div><span class="ft-count num">' + mine.length + '/' + x.sets + '</span></div>' +
      (last ? '<div class="ft-last page-sub">פעם קודמת (' + U().relDate(last.date) + '): <b><bdi>' + last.sets.map(function (s) { return fmtSet(s, x.type); }).join(' , ') + '</bdi></b></div>' : '<div class="ft-last page-sub">פעם ראשונה: התחל במשקל נוח שאפשר לבצע בו את כל החזרות בטכניקה טובה.</div>') +
      (sug ? '<div class="ft-sug ft-sug-' + sug.action + '">' + (sug.action === 'up' ? '▲ ' : '→ ') + esc(sug.text) + '</div>' : '') +
      (mine.length ? '<div class="ft-sets">' + mine.map(function (e, i) { return '<span class="ft-set"><b>סט ' + (i + 1) + '</b> <bdi>' + fmtSet(e, x.type) + '</bdi><button class="ft-set-x" data-delset="' + e.id + '" aria-label="מחק סט">×</button></span>'; }).join('') + '</div>' : '') +
      '<div class="ft-input">' +
        (x.type === 'weight' ? numField('kg-' + xi, 'משקל', 'ק״ג', preKg === '' ? '' : r1(preKg), 2.5, { placeholder: 'כמה?' }) : '') +
        (x.type === 'bodyweight' ? numField('kg-' + xi, 'תוספת משקל', 'ק״ג', preKg ? r1(preKg) : '', 2.5, { optional: true, placeholder: '0' }) : '') +
        numField('rp-' + xi, x.type === 'time' ? 'זמן' : 'חזרות', x.type === 'time' ? 'דק׳' : 'חזרות', preReps, 1) +
      '</div>' +
      '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' btn-block ft-log-btn" data-logset="' + xi + '" data-type="' + x.type + '">' + ic('check') + '<span class="ft-log-lbl">' + (done ? 'סט נוסף' : 'שמור סט ' + (mine.length + 1)) + '</span></button>' +
    '</div>';
  }
  function finishWorkout(el, day, sesSets) {
    var f = FS(), a = f.active;
    if (!sesSets.length) { api().toast('עוד לא רשמת אף סט', 'error'); return; }
    var mins = Math.max(1, Math.round((Date.now() - a.startedAt) / 60000));
    var vol = Math.round(sesSets.reduce(function (s, e) { return s + (+e.kg || 0) * (+e.reps || 0); }, 0));
    // PRs: best e1RM in this session beats everything before it
    var prs = [];
    var names = sesSets.map(function (e) { return e.machine; }).filter(function (n, i, arr) { return arr.indexOf(n) === i; });
    names.forEach(function (n) {
      var before = setsOf(n).filter(function (e) { return e.sessionId !== a.id; }).map(function (e) { return C.e1rm(e.kg, e.reps); });
      var now = sesSets.filter(function (e) { return e.machine === n; }).map(function (e) { return C.e1rm(e.kg, e.reps); });
      var bmax = Math.max.apply(null, [0].concat(before)), nmax = Math.max.apply(null, [0].concat(now));
      if ((before.length && nmax > bmax) || sesSets.some(function (e) { return e.machine === n && e.pr; })) prs.push(n);
    });
    f.sessions.push({ id: a.id, dayId: a.dayId, dayName: day.name, date: tk(), startedAt: a.startedAt, endedAt: Date.now(), minutes: mins, sets: sesSets.length, volume: vol, prs: prs });
    f.active = null;
    save(); stopRest();
    api().grantXPOnce('workout:' + a.id, 40 + Math.min(40, sesSets.length * 2), 'workout', {});
    var st = S(); if (st.habitLog && !((st.habitLog.train || {})[tk()])) { api().toggleHabit('train'); }
    api().flushXP(null);
    ui.tab = 'today'; render(el);
    var m = U().openModal('<div class="ft-done-hero">🎉</div><h3 style="text-align:center;">אימון הושלם!</h3>' +
      '<div class="fx-kpis fx-kpis-sm" style="grid-template-columns:repeat(2,1fr);">' + U().kpi('זמן', mins + ' דק׳') + U().kpi('סטים', sesSets.length) + U().kpi('נפח', vol + ' ק״ג') + U().kpi('שיאים', prs.length ? '🏆 ' + prs.length : '—') + '</div>' +
      (prs.length ? '<p class="page-sub" style="text-align:center;">שיאים חדשים: <b>' + prs.map(esc).join(', ') + '</b></p>' : '') +
      '<p class="page-sub" style="text-align:center;">הרגל "אימון" סומן להיום ✓</p><div class="modal-actions"><button class="btn btn-primary btn-block" id="ft-done-ok">מעולה</button></div>', { noFocus: true });
    m.querySelector('#ft-done-ok').addEventListener('click', api().closeModal);
  }
  function allExerciseNames() {
    var n = {}; plan().days.forEach(function (d) { d.exercises.forEach(function (x) { n[x.name.trim()] = 1; }); }); (S().workoutLog || []).forEach(function (e) { if (e.machine) n[e.machine.trim()] = 1; });
    return Object.keys(n).sort();
  }

  /* ---------- body weight ---------- */
  function bodyweightQuickHtml() {
    var bw = FS().bodyweight.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    var last = bw[bw.length - 1], first = bw[0];
    return '<div class="card fx-card-gap"><div class="fx-row-between"><h3>⚖️ משקל גוף</h3>' + (last ? '<span class="page-sub">אחרון: <b class="num">' + last.kg + '</b> ק״ג' + (bw.length > 1 ? ' · ' + (last.kg - first.kg > 0 ? '+' : '') + r1(last.kg - first.kg) + ' מההתחלה' : '') + '</span>' : '') + '</div>' +
      '<div class="ms-add-row" style="margin-top:8px;"><input type="number" inputmode="decimal" step="0.1" min="20" max="300" class="ms-input" id="ft-bw" placeholder="המשקל שלך היום (ק״ג)"><button class="btn btn-ghost btn-sm" id="ft-bw-save">' + ic('plus') + 'שמור</button></div>' +
      (bw.length > 1 ? U().barChart(bw.slice(-12).map(function (x) { return x.kg; }), bw.slice(-12).map(function (x) { return U().fmtDate(x.date); }), { unit: ' ק״ג', highlight: Math.min(11, bw.length - 1), aria: 'משקל גוף' }) : '<p class="page-sub">שקילה פעם בשבוע, באותה שעה, נותנת תמונה אמינה.</p>') + '</div>';
  }
  function wireBodyweightQuick(body, el) {
    var b = body.querySelector('#ft-bw-save'); if (!b) return;
    b.addEventListener('click', function () {
      var v = r1(body.querySelector('#ft-bw').value);
      if (!(v >= 20 && v <= 300)) { api().toast('מספר לא תקין', 'error'); return; }
      var list = FS().bodyweight, ex2 = list.filter(function (x) { return x.date === tk(); })[0];
      if (ex2) ex2.kg = v; else list.push({ date: tk(), kg: v });
      save(); api().toast('נשמר', 'success'); render(el);
    });
  }

  /* ---------- PROGRESS ---------- */
  function renderProgress(body, el) {
    var log = S().workoutLog || [], f = FS(), today = tk();
    if (!log.length) { body.innerHTML = recoveryHtml(false) + U().emptyState('chart', 'עוד אין נתונים', 'התחל אימון ורשום סטים, והגרפים יתמלאו.'); return; }
    var weeks = [], wl = [], sessW = [];
    for (var w = 7; w >= 0; w--) {
      var ws = C.addDays(C.weekStartKey(today), -7 * w), we = C.addDays(ws, 6);
      var inW = log.filter(function (e) { var d = setDate(e); return d >= ws && d <= we; });
      weeks.push(Math.round(inW.reduce(function (a, e) { return a + (+e.kg || 0) * (+e.reps || 0); }, 0)));
      var dset = {}; inW.forEach(function (e) { dset[setDate(e)] = 1; }); sessW.push(Object.keys(dset).length);
      wl.push(w === 0 ? 'השבוע' : U().fmtDate(ws));
    }
    var monthStart = today.slice(0, 7) + '-01';
    var byGroup = {}; log.filter(function (e) { return setDate(e) >= monthStart; }).forEach(function (e) { var g = groupOf(e.machine); byGroup[g] = (byGroup[g] || 0) + 1; });
    var gKeys = GROUPS.filter(function (g) { return byGroup[g]; });
    var gMax = Math.max.apply(null, [1].concat(gKeys.map(function (g) { return byGroup[g]; })));
    var names = allExerciseNames().filter(function (n) { return setsOf(n).length; });
    if (!ui.exSel || names.indexOf(ui.exSel) < 0) ui.exSel = names[0];
    var h = historyOf(ui.exSel).slice(0, 12).reverse();
    var best = h.map(function (s) { return Math.max.apply(null, s.sets.map(function (e) { return C.e1rm(e.kg, e.reps); })); });
    var topSet = h.map(function (s) { return Math.max.apply(null, s.sets.map(function (e) { return +e.kg || 0; })); });
    var prs = names.map(function (n) { var b = null; setsOf(n).forEach(function (e) { var v = C.e1rm(e.kg, e.reps); if (!b || v > b.v) b = { v: v, e: e }; }); return { n: n, b: b }; }).filter(function (x) { return x.b && x.b.v > 0; }).sort(function (a, b) { return b.b.v - a.b.v; });
    var recentPRs = f.sessions.slice().reverse().filter(function (s) { return s.prs && s.prs.length; }).slice(0, 5);
    var totalSets = log.length, monthSets = log.filter(function (e) { return setDate(e) >= monthStart; }).length;
    body.innerHTML = recoveryHtml(false) +
      '<div class="fx-kpis">' + U().kpi('אימונים השבוע', sessW[7] + '/' + f.weeklyGoal) + U().kpi('רצף שבועות ביעד', weekStreak() + ' 🔥') + U().kpi('נפח השבוע', weeks[7] + ' ק״ג', weeks[6] ? (weeks[7] >= weeks[6] ? '▲ ' : '▼ ') + Math.abs(Math.round((weeks[7] - weeks[6]) / Math.max(1, weeks[6]) * 100)) + '% משבוע שעבר' : '') + U().kpi('סטים החודש', monthSets, 'סה״כ ' + totalSets) + '</div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>התקדמות בתרגיל</h3><select id="ft-ex-sel" aria-label="בחר תרגיל">' + names.map(function (n) { return '<option' + (n === ui.exSel ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div>' +
        (h.length > 1 ? '<p class="page-sub">1RM משוער לכל אימון (כמה היית מרים לחזרה אחת). שיא: <b>' + Math.max.apply(null, best) + ' ק״ג</b> · משקל עבודה אחרון: <b>' + topSet[topSet.length - 1] + ' ק״ג</b></p>' + U().barChart(best, h.map(function (s) { return U().fmtDate(s.date); }), { unit: ' ק״ג', showLabels: h.length <= 8, highlight: best.length - 1, aria: 'התקדמות 1RM משוער' }) :
          '<p class="page-sub">צריך לפחות שני אימונים בתרגיל הזה כדי לראות מגמה.</p>') +
        '<div class="ft-hist">' + historyOf(ui.exSel).slice(0, 6).map(function (s) { return '<div class="fx-day-row"><span class="fx-day-time">' + U().relDate(s.date) + '</span><span><bdi>' + s.sets.map(function (e) { return fmtSet(e, 'weight'); }).join(' , ') + '</bdi></span></div>'; }).join('') + '</div></div>' +
      '<div class="grid-2 fx-card-gap"><div class="card"><h3>נפח שבועי</h3>' + U().barChart(weeks, wl, { unit: ' ק״ג', highlight: 7, aria: 'נפח שבועי' }) + '<p class="page-sub" style="margin-bottom:0;">נפח = משקל × חזרות של כל הסטים</p></div>' +
        '<div class="card"><h3>אימונים בשבוע</h3>' + U().barChart(sessW, wl, { highlight: 7, max: Math.max(f.weeklyGoal, 1), unit: ' אימונים', aria: 'אימונים בשבוע' }) + '<p class="page-sub" style="margin-bottom:0;">יעד: ' + f.weeklyGoal + ' בשבוע</p></div></div>' +
      (gKeys.length ? '<div class="card fx-card-gap"><h3>סטים לפי קבוצת שריר · החודש</h3>' + gKeys.map(function (g) { return '<div class="fx-hrow"><span class="fx-hname">' + g + '</span>' + U().progressBar(Math.round(byGroup[g] / gMax * 100)) + '<span class="num fx-hval">' + byGroup[g] + '</span></div>'; }).join('') +
        balanceHint(byGroup) + '</div>' : '') +
      '<div class="card fx-card-gap"><h3>🏆 שיאים אישיים</h3><p class="page-sub">כל שיא חדש שתרשום שווה <b class="num" dir="ltr">+' + PR_XP + ' XP</b></p>' + prs.slice(0, 10).map(function (x, i) { return '<div class="fx-day-row"><span class="ft-rank">' + (i + 1) + '</span><span style="flex:1">' + esc(x.n) + '</span><span class="page-sub num"><bdi>' + fmtSet(x.b.e, 'weight') + '</bdi></span><span class="num"><b>' + x.b.v + '</b> ק״ג 1RM</span></div>'; }).join('') +
        (recentPRs.length ? '<p class="page-sub" style="margin-top:10px;">שיאים אחרונים: ' + recentPRs.map(function (s) { return U().relDate(s.date) + ' (' + s.prs.map(esc).join(', ') + ')'; }).join(' · ') + '</p>' : '') +
        '<p class="page-sub" style="font-size:11.5px;margin-bottom:0;">1RM משוער לפי נוסחת Epley. זו הערכה, לא מדידה, ולא כדאי לנסות חזרה מקסימלית בלי השגחה.</p></div>' +
      bodyweightQuickHtml();
    body.querySelector('#ft-ex-sel').addEventListener('change', function (e) { ui.exSel = e.target.value; render(el); });
    wireBodyweightQuick(body, el);
  }
  function balanceHint(g) {
    var push = (g['חזה'] || 0) + (g['כתפיים'] || 0), pull = g['גב'] || 0, legs = g['רגליים'] || 0, upper = push + pull + (g['ידיים'] || 0);
    var tips = [];
    if (push > 0 && pull < push * 0.7) tips.push('יש הרבה יותר דחיפה (חזה/כתפיים) ממשיכה (גב). כדאי להוסיף סטים לגב בשביל כתפיים בריאות ויציבה.');
    if (upper > 0 && legs < upper * 0.3) tips.push('רגליים מקבלות מעט סטים יחסית לפלג גוף עליון.');
    return tips.length ? '<div class="fx-insight fx-insight-habit" style="margin-top:10px;">' + tips.map(esc).join('<br>') + '</div>' : '<p class="page-sub" style="margin:10px 0 0;">האיזון בין קבוצות השריר נראה טוב ✓</p>';
  }

  /* ---------- PLAN ---------- */
  function renderPlan(body, el) {
    var p = plan(), f = FS();
    body.innerHTML =
      '<div class="card"><div class="fx-row-between"><h3>יעד שבועי</h3><div class="fx-counter"><button class="wl-step-btn" id="ft-goal-m" aria-label="פחות">−</button><span class="num">' + f.weeklyGoal + '</span><button class="wl-step-btn" id="ft-goal-p" aria-label="יותר">+</button></div></div><p class="page-sub" style="margin:0;">' + (isWeekly(p) ? 'כמה אימונים בשבוע (בלי האימונים שלא חובה). כל אימון משויך ליום בשבוע.' : 'כמה אימונים בשבוע. חלוקת האימונים מסתובבת לפי הסדר: כל אימון מתחיל מהיום הבא בתוכנית.') + '</p></div>' +
      (isWeekly(p) ? '<div class="card fx-card-gap"><h3>📅 השבוע שלי</h3><div class="ft-week-plan">' + DOW.map(function (dn, dw) { var d = p.days[weeklyIndex(p, dw)]; return '<div class="ft-wp' + (d ? (d.optional ? ' opt' : ' on') : ' rest') + (dw === C.parseKey(tk()).getDay() ? ' today' : '') + '"><span>' + dn + '</span><b>' + (d ? esc(d.name) : '😴') + '</b>' + (d && d.optional ? '<small>לא חובה</small>' : (d ? '' : '<small>מנוחה</small>')) + '</div>'; }).join('') + '</div></div>' : '') +
      p.days.map(function (d, di) {
        var editing = ui.editDay === d.id;
        return '<div class="card fx-card-gap ft-day"><div class="fx-row-between">' +
          (editing ? '<input type="text" class="ms-input" data-day-name="' + d.id + '" value="' + esc(d.name) + '" maxlength="30" style="flex:1;font-weight:700;">' : '<div><h3 style="margin:0;">' + (d.dow != null ? 'יום ' + DOW[d.dow] + ' · ' : (di + 1) + '. ') + esc(d.name) + (d.optional ? ' <span class="fx-chip">לא חובה</span>' : '') + '</h3><div class="page-sub">' + esc(d.focus || '') + ' · כ-' + estMinutes(d) + ' דק׳</div></div>') +
          '<div class="fx-btn-row" style="margin:0;"><button class="fx-mini" data-day-edit="' + d.id + '">' + (editing ? ic('check') + 'סיום' : ic('edit') + 'עריכה') + '</button>' + (editing ? '<button class="fx-mini" data-day-del="' + d.id + '" aria-label="מחק יום">' + ic('trash') + '</button>' : '') + '</div></div>' +
          (editing ? '<input type="text" class="ms-input" data-day-focus="' + d.id + '" value="' + esc(d.focus || '') + '" placeholder="מיקוד (למשל: חזה, גב)" style="margin-top:8px;width:100%;">' +
            '<div class="ft-day-when"><select data-day-dow="' + d.id + '" aria-label="באיזה יום בשבוע"><option value="">בלי יום קבוע</option>' + DOW.map(function (dn, dw) { return '<option value="' + dw + '"' + (d.dow === dw ? ' selected' : '') + '>יום ' + dn + '</option>'; }).join('') + '</select>' +
            '<label><input type="checkbox" data-day-opt="' + d.id + '"' + (d.optional ? ' checked' : '') + '> לא חובה</label></div>' : '') +
          '<div class="ft-plan-list">' + d.exercises.map(function (x, xi) {
            return '<div class="ft-plan-ex"><span class="ft-plan-n">' + esc(x.name) + '</span><span class="page-sub">' + x.sets + ' סטים × <bdi>' + esc(x.reps) + '</bdi>' + ' · ' + esc(x.group) + (x.type !== 'weight' ? ' · ' + TYPE_LABEL[x.type] : '') + '</span>' +
              (editing ? '<span class="ft-plan-act"><button class="fx-mini" data-ex-up="' + d.id + '|' + xi + '"' + (xi === 0 ? ' disabled' : '') + ' aria-label="למעלה">▲</button><button class="fx-mini" data-ex-edit="' + d.id + '|' + x.id + '" aria-label="ערוך">' + ic('edit') + '</button><button class="fx-mini" data-ex-del="' + d.id + '|' + x.id + '" aria-label="מחק">' + ic('x') + '</button></span>' : '') + '</div>';
          }).join('') + '</div>' +
          (editing ? '<button class="btn btn-ghost btn-sm" data-ex-add="' + d.id + '" style="margin-top:8px;">' + ic('plus') + 'תרגיל</button>' : '') +
        '</div>';
      }).join('') +
      '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" id="ft-tpls">📋 תבניות תוכנית</button><button class="btn btn-ghost btn-sm" id="ft-day-add">' + ic('plus') + 'יום אימון</button><button class="btn btn-ghost btn-sm" id="ft-plan-reset">' + ic('reset') + 'תוכנית ברירת מחדל</button></div>';
    var goal = function (d) { f.weeklyGoal = Math.max(1, Math.min(7, f.weeklyGoal + d)); save(); render(el); };
    body.querySelector('#ft-goal-m').addEventListener('click', function () { goal(-1); });
    body.querySelector('#ft-goal-p').addEventListener('click', function () { goal(1); });
    U().on(body, '[data-day-edit]', 'click', function (b) { ui.editDay = ui.editDay === b.dataset.dayEdit ? null : b.dataset.dayEdit; render(el); });
    U().on(body, '[data-day-name]', 'change', function (i) { var d = dayById(i.dataset.dayName); d.name = i.value.trim() || d.name; save(); });
    U().on(body, '[data-day-focus]', 'change', function (i) { dayById(i.dataset.dayFocus).focus = i.value.trim(); save(); });
    U().on(body, '[data-day-dow]', 'change', function (i) {
      var d = dayById(i.dataset.dayDow), v = i.value === '' ? null : +i.value;
      if (v != null) p.days.forEach(function (o) { if (o !== d && o.dow === v) o.dow = null; }); // one workout per weekday
      if (v == null) delete d.dow; else d.dow = v;
      p.days.sort(function (a, b) { return (a.dow == null ? 9 : a.dow) - (b.dow == null ? 9 : b.dow); });
      save(); render(el);
    });
    U().on(body, '[data-day-opt]', 'change', function (c) { dayById(c.dataset.dayOpt).optional = c.checked; save(); render(el); });
    U().on(body, '[data-day-del]', 'click', function (b) {
      if (p.days.length <= 1) { api().toast('צריך לפחות יום אחד', 'error'); return; }
      api().openConfirmModal('למחוק את יום האימון? (הסטים שכבר רשמת נשארים ביומן)', function () { p.days = p.days.filter(function (d) { return d.id !== b.dataset.dayDel; }); ui.editDay = null; save(); render(el); });
    });
    U().on(body, '[data-ex-up]', 'click', function (b) { var q = b.dataset.exUp.split('|'), d = dayById(q[0]), i = +q[1]; var t = d.exercises[i]; d.exercises[i] = d.exercises[i - 1]; d.exercises[i - 1] = t; save(); render(el); });
    U().on(body, '[data-ex-del]', 'click', function (b) { var q = b.dataset.exDel.split('|'), d = dayById(q[0]); d.exercises = d.exercises.filter(function (x) { return x.id !== q[1]; }); save(); render(el); });
    U().on(body, '[data-ex-add]', 'click', function (b) { openExerciseEditor(dayById(b.dataset.exAdd), null, el); });
    U().on(body, '[data-ex-edit]', 'click', function (b) { var q = b.dataset.exEdit.split('|'), d = dayById(q[0]); openExerciseEditor(d, d.exercises.filter(function (x) { return x.id === q[1]; })[0], el); });
    body.querySelector('#ft-day-add').addEventListener('click', function () { var d = { id: uid(), name: 'יום ' + (p.days.length + 1), focus: '', exercises: [] }; p.days.push(d); ui.editDay = d.id; save(); render(el); });
    body.querySelector('#ft-tpls').addEventListener('click', function () { openTemplates(el); });
    body.querySelector('#ft-plan-reset').addEventListener('click', function () { api().openConfirmModal('להחזיר את התוכנית לברירת המחדל? (היומן וההיסטוריה לא נמחקים)', function () { FS().plan = defaultPlan(); ui.editDay = null; save(); render(el); }); });
  }
  function openExerciseEditor(day, x, el) {
    var isEdit = !!x; x = x || { name: '', group: 'חזה', sets: 3, reps: '8-12', type: 'weight', rest: 90 };
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת תרגיל' : 'תרגיל חדש') + ' · ' + esc(day.name) + '</h3>' +
      '<div class="field"><label>שם</label><input type="text" id="xe-name" list="xe-names" maxlength="40" value="' + esc(x.name) + '" autofocus><datalist id="xe-names">' + allExerciseNames().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div>' +
      '<div class="field-row"><div class="field"><label>קבוצת שריר</label><select id="xe-group">' + GROUPS.map(function (g) { return '<option' + (x.group === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div><div class="field"><label>סוג</label><select id="xe-type">' + Object.keys(TYPE_LABEL).map(function (t) { return '<option value="' + t + '"' + (x.type === t ? ' selected' : '') + '>' + TYPE_LABEL[t] + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field-row"><div class="field"><label>סטים</label><input type="number" id="xe-sets" min="1" max="10" value="' + x.sets + '"></div><div class="field"><label>טווח חזרות / דקות</label><input type="text" id="xe-reps" maxlength="10" value="' + esc(x.reps) + '" placeholder="8-12"></div><div class="field"><label>מנוחה (שנ׳)</label><input type="number" id="xe-rest" min="0" max="600" step="15" value="' + x.rest + '"></div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="xe-save">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="xe-x" aria-label="סגור">' + ic('x') + '</button></div>');
    m.querySelector('#xe-x').addEventListener('click', api().closeModal);
    m.querySelector('#xe-save').addEventListener('click', function () {
      var name = m.querySelector('#xe-name').value.trim(); if (!name) { m.querySelector('#xe-name').classList.add('fx-invalid'); return; }
      var v = { name: name, group: m.querySelector('#xe-group').value, type: m.querySelector('#xe-type').value, sets: Math.max(1, Math.min(10, +m.querySelector('#xe-sets').value || 3)), reps: m.querySelector('#xe-reps').value.trim() || '8-12', rest: Math.max(0, +m.querySelector('#xe-rest').value || 0) };
      if (isEdit) Object.assign(x, v); else day.exercises.push(Object.assign({ id: uid() }, v));
      save(); api().closeModal(); render(el);
    });
  }

  /* ---------- LOG ---------- */
  function recentNames() {
    var seen = {}, out = [];
    (S().workoutLog || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).forEach(function (e) { var n = (e.machine || '').trim(); if (n && !seen[n]) { seen[n] = 1; out.push(n); } });
    plan().days.forEach(function (d) { d.exercises.forEach(function (x) { if (x.type !== 'time' && !seen[x.name.trim()]) { seen[x.name.trim()] = 1; out.push(x.name.trim()); } }); });
    return out;
  }
  function guessType(name) {
    var n = (name || '').trim(), t = null;
    plan().days.forEach(function (d) { d.exercises.forEach(function (x) { if (x.name.trim() === n) t = x.type; }); });
    if (t === 'weight' || t === 'bodyweight') return t;
    var prev = setsOf(n);
    if (prev.length && prev.every(function (e) { return !(+e.kg); })) return 'bodyweight';
    return 'weight';
  }
  function planRange(name) { var r = null; plan().days.forEach(function (d) { d.exercises.forEach(function (x) { if (x.name.trim() === name.trim()) r = x.reps; }); }); return r || '8-12'; }
  function renderLog(body, el, mode) {
    if (mode === 'log') return renderJournal(body, el);
    var name = ui.logName, type = ui.logType || (name ? guessType(name) : 'weight');
    var last = name ? lastSessionSets(name) : null;
    // continuing today's sets on the same exercise: keep the same weight; suggest progression only vs an earlier day
    var sameDay = last && last.date === tk();
    var sug = last && !sameDay ? C.suggestNext(last.sets, planRange(name), type) : null;
    var names = recentNames();
    var lastSet = last ? last.sets[last.sets.length - 1] : null;
    var preKg = ui.logKg != null ? ui.logKg : (sug ? sug.kg : (lastSet ? lastSet.kg : ''));
    var preReps = ui.logReps != null ? ui.logReps : (sug ? sug.reps : (lastSet ? lastSet.reps : ''));
    var ses = FS().sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; });
    body.innerHTML =
      myWorkoutHtml() +
      '<div class="card ft-quick fx-card-gap" id="ft-quick-card"><h3>רישום תרגיל</h3><p class="page-sub" style="margin-top:0;">כל תרגיל שתרצה: שם, משקל וחזרות. נשמר ביומן, והשם נשמר לפעם הבאה.</p>' +
        '<div class="ft-field" data-field="lg-name"><label class="ft-field-l" for="lg-name">1. איזה תרגיל?</label>' +
          '<input type="text" class="ft-name-in" id="lg-name" maxlength="40" value="' + esc(name) + '" placeholder="הקלד שם תרגיל (כל שם) או בחר למטה" autocomplete="off" list="lg-names" aria-describedby="err-lg-name">' +
          '<div class="ft-err" id="err-lg-name" role="alert"></div>' +
          '<datalist id="lg-names">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>' +
          (names.length ? '<div class="ft-chips-l page-sub">התרגילים שלך:</div><div class="ft-chips ft-chips-wrap" role="list">' + (ui.allChips ? names : names.slice(0, 10)).map(function (n) { return '<button type="button" class="ft-chip' + (n === name ? ' on' : '') + '" data-pickname="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + (names.length > 10 ? '<button type="button" class="ft-chip ft-chip-more" id="lg-more">' + (ui.allChips ? 'פחות' : 'עוד ' + (names.length - 10)) + '</button>' : '') + '</div>' : '') +
        '</div>' +
        (name ? '<div class="ft-ctx">' + (last ? '<div>' + (sameDay ? 'היום עד עכשיו' : 'פעם קודמת') + ' (' + U().relDate(last.date) + '): <b><bdi>' + last.sets.map(function (x) { return fmtSet(x, type); }).join(' , ') + '</bdi></b></div>' : '<div>תרגיל חדש. התחל במשקל שאפשר לבצע בו את כל החזרות נקי.</div>') +
          (sug ? '<div class="ft-sug ft-sug-' + sug.action + '">' + (sug.action === 'up' ? '▲ ' : '→ ') + esc(sug.text) + '</div>' : '') +
          (function () { var tn = lastTechNote(name); return tn ? '<div class="ft-technote">🎯 בפעם הקודמת רצית לשפר: <b>' + esc(tn) + '</b></div>' : ''; })() + '</div>' : '') +
        '<div class="ft-field-l" style="margin-top:14px;">2. סוג</div><div class="seg fx-seg ft-type"><button type="button" data-ltype="weight" class="' + (type === 'weight' ? 'active' : '') + '">עם משקל</button><button type="button" data-ltype="bodyweight" class="' + (type === 'bodyweight' ? 'active' : '') + '">משקל גוף</button></div>' +
        '<div class="ft-field-l" style="margin-top:14px;">3. כמה?</div>' +
        '<div class="ft-input">' +
          numField('lg-kg', type === 'bodyweight' ? 'תוספת משקל' : 'משקל', 'ק״ג', preKg === '' ? '' : r1(preKg), 2.5, { optional: type === 'bodyweight', placeholder: type === 'bodyweight' ? '0' : 'כמה?' }) +
          numField('lg-reps', 'חזרות', 'חזרות', preReps, 1, { placeholder: 'כמה?' }) +
        '</div>' +
        '<div class="ft-field-l" style="margin-top:14px;">4. איך הייתה הטכניקה?</div>' +
        '<div class="ft-tech" role="radiogroup" aria-label="דירוג טכניקה">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="ft-tech-b' + (ui.logTech === n ? ' on' : '') + '" data-tech="' + n + '" aria-label="' + n + ' מתוך 5">' + n + '</button>'; }).join('') + '<span class="page-sub ft-tech-l">' + techLabel(ui.logTech) + '</span></div>' +
        '<input type="text" class="ft-name-in ft-technote-in" id="lg-technote" maxlength="120" value="' + esc(ui.logTechNote || '') + '" placeholder="במה להשתפר עוד טיפה? (למשל: לרדת יותר לאט)">' +
        '<details class="ft-more"><summary>תאריך אחר</summary><input type="date" id="lg-date" value="' + (ui.logDate || tk()) + '" max="' + tk() + '"></details>' +
        '<button class="btn btn-primary btn-block ft-log-btn" id="lg-save">' + ic('check') + '<span class="ft-log-lbl">שמור סט</span></button>' +
      '</div>' +
      todayListHtml();

    var paint = function () {
      var lbl = setLabel(body.querySelector('#lg-kg').value, body.querySelector('#lg-reps').value, type);
      var n = body.querySelector('#lg-name').value.trim();
      body.querySelector('#lg-save .ft-log-lbl').textContent = n && lbl ? 'שמור: ' + n + ' · ' + lbl : 'שמור סט';
    };
    wireNum(body, paint); paint();
    var nameIn = body.querySelector('#lg-name');
    var choose = function (n) { ui.logName = n; ui.logType = null; ui.logKg = null; ui.logReps = null; render(el); var r = document.querySelector('#lg-reps'); if (r) r.focus(); };
    U().on(body, '[data-pickname]', 'click', function (b) { choose(b.dataset.pickname); });
    var more = body.querySelector('#lg-more'); if (more) more.addEventListener('click', function () { ui.allChips = !ui.allChips; keepNums(); ui.logName = nameIn.value.trim(); render(el); });
    nameIn.addEventListener('change', function () { var v = nameIn.value.trim(); if (v !== ui.logName) { keepNums(); ui.logName = v; ui.logType = null; render(el); } });
    nameIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); } });
    U().on(body, '[data-ltype]', 'click', function (b) { keepNums(); ui.logName = nameIn.value.trim(); ui.logType = b.dataset.ltype; render(el); });
    function keepNums() { var k = body.querySelector('#lg-kg').value, r = body.querySelector('#lg-reps').value; ui.logKg = k === '' ? null : +k; ui.logReps = r === '' ? null : +r; var d = body.querySelector('#lg-date'); ui.logDate = d ? d.value : null; }
    body.querySelector('#lg-save').addEventListener('click', function () {
      var n = nameIn.value.trim(), kg = +body.querySelector('#lg-kg').value || 0, reps = Math.round(+body.querySelector('#lg-reps').value || 0);
      var date = (body.querySelector('#lg-date') || {}).value || tk();
      if (!n) { showErr(body, 'lg-name', 'חסר שם תרגיל: הקלד או בחר מהרשימה'); return; }
      if (type === 'weight' && !(kg > 0)) { showErr(body, 'lg-kg', 'חסר משקל: כמה ק״ג הרמת? (תרגיל בלי משקל? בחר "משקל גוף")'); return; }
      if (!reps) { showErr(body, 'lg-reps', 'חסר מספר חזרות'); return; }
      var isPR = isRecord(n, kg, reps, type);
      var techNote = (body.querySelector('#lg-technote').value || '').trim();
      S().workoutLog.push({ id: uid(), machine: n, kg: kg, reps: reps, date: date > tk() ? tk() : date, at: date === tk() ? Date.now() : C.parseKey(date).getTime() + 12 * 3600e3, technique: ui.logTech || null, techNote: techNote, pr: isPR });
      markMyWorkout(n);
      save();
      if (isPR) rewardRecord(n, kg, reps, type); else api().toast('נשמר: ' + n + ' · ' + setLabel(kg, reps, type), 'success');
      ui.logName = n; ui.logType = type; ui.logKg = kg; ui.logReps = reps; ui.logDate = date; ui.logTech = null; ui.logTechNote = '';
      render(el);
      var r = document.querySelector('#lg-reps'); if (r) r.focus();
    });
    U().on(body, '[data-set-edit]', 'click', function (b) { openSetEditor(b.dataset.setEdit, el); });
    U().on(body, '[data-tech]', 'click', function (b) { keepNums(); ui.logName = nameIn.value.trim(); ui.logTechNote = body.querySelector('#lg-technote').value; var v = +b.dataset.tech; ui.logTech = ui.logTech === v ? null : v; render(el); });
    wireMyWorkout(body, el);
    U().on(body, '[data-ses-del]', 'click', function (b) {
      api().openConfirmModal('למחוק את רשומת האימון? הסטים עצמם יישארו ביומן.', function () { FS().sessions = FS().sessions.filter(function (s2) { return s2.id !== b.dataset.sesDel; }); save(); render(el); });
    });
  }
  function techLabel(n) { return ({ 1: 'צריך הרבה עבודה', 2: 'בסדר, יש מה לתקן', 3: 'טובה', 4: 'טובה מאוד', 5: 'מושלמת' })[n] || 'דרג 1-5 (גם כשהיא טובה, תמיד יש מה לשפר)'; }
  function techBadge(e) { return e.technique ? ' <span class="ft-tech-badge" title="טכניקה">🎯' + e.technique + '/5</span>' : ''; }
  function lastTechNote(name) { var n = (name || '').trim(); var w = setsOf(n).filter(function (e) { return e.techNote; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0]; return w ? w.techNote : ''; }
  /* ---- pre-workout list: written before training, kept for next time, ticked off as you go ---- */
  function myW() { var f = FS(); if (!f.myWorkout) f.myWorkout = { items: [], doneDate: null }; var w = f.myWorkout; if (w.doneDate !== tk()) { w.items.forEach(function (x) { x.done = false; }); w.doneDate = tk(); save(); } return w; }
  function markMyWorkout(name) { var w = myW(), k = C.activityKey(name); w.items.forEach(function (x) { if (C.activityKey(x.name) === k) x.done = true; }); }
  function myWorkoutHtml() {
    var w = myW(), done = w.items.filter(function (x) { return x.done; }).length;
    return '<div class="card ft-myw"><div class="fx-row-between"><h3>📋 האימון שלי</h3>' + (w.items.length ? '<span class="page-sub">' + done + '/' + w.items.length + ' בוצעו</span>' : '') + '</div>' +
      (w.items.length ? U().progressBar(Math.round(done / w.items.length * 100), done === w.items.length ? 'var(--success)' : null) : '<p class="page-sub" style="margin:4px 0 0;">לפני האימון כתוב את התרגילים שתעשה. הרשימה נשמרת לפעם הבאה, ומסמנים ✓ על מה שעשית.</p>') +
      '<div class="ft-myw-list">' + w.items.map(function (x, i) {
        return '<div class="ft-myw-row' + (x.done ? ' on' : '') + '"><button class="nt-check" data-myw-t="' + i + '" aria-pressed="' + !!x.done + '" aria-label="סמן ' + esc(x.name) + '">' + (x.done ? ic('check') : '') + '</button>' +
          '<button class="ft-myw-name" data-myw-log="' + i + '" title="רשום סט לתרגיל הזה">' + esc(x.name) + '</button>' +
          '<button class="fx-mini" data-myw-up="' + i + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="הזז למעלה">▲</button><button class="fx-mini" data-myw-del="' + i + '" aria-label="הסר">' + ic('x') + '</button></div>';
      }).join('') + '</div>' +
      '<div class="nt-extra-row" style="margin-top:8px;"><input type="text" class="ft-name-in" id="myw-in" maxlength="40" list="lg-names" placeholder="הוסף תרגיל לאימון"><button class="btn btn-ghost btn-sm" id="myw-add" aria-label="הוסף">' + ic('plus') + '</button></div>' +
      (w.items.length ? '<p class="page-sub" style="margin:6px 0 0;font-size:12px;">לחיצה על שם התרגיל ממלאת אותו בטופס למטה. שמירת סט מסמנת אותו ✓ אוטומטית.</p>' : '') + '</div>';
  }
  function wireMyWorkout(body, el) {
    var w = myW();
    var add = function () { var inp = body.querySelector('#myw-in'), v = inp.value.trim(); if (!v) { inp.focus(); return; } v.split(/[,\n]/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) { w.items.push({ id: uid(), name: x, done: false }); }); save(); render(el); var n = document.querySelector('#myw-in'); if (n) n.focus(); };
    body.querySelector('#myw-add').addEventListener('click', add);
    body.querySelector('#myw-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    U().on(body, '[data-myw-t]', 'click', function (b) { var x = w.items[+b.dataset.mywT]; x.done = !x.done; save(); if (w.items.length && w.items.every(function (y) { return y.done; })) { api().grantXPOnce('myworkout:' + tk(), 25, 'workout', {}); api().flushXP(b); api().toast('כל התרגילים בוצעו 💪', 'success'); } render(el); });
    U().on(body, '[data-myw-del]', 'click', function (b) { w.items.splice(+b.dataset.mywDel, 1); save(); render(el); });
    U().on(body, '[data-myw-up]', 'click', function (b) { var i = +b.dataset.mywUp, t = w.items[i]; w.items[i] = w.items[i - 1]; w.items[i - 1] = t; save(); render(el); });
    U().on(body, '[data-myw-log]', 'click', function (b) { ui.logName = w.items[+b.dataset.mywLog].name; ui.logType = null; ui.logKg = null; ui.logReps = null; ui.logTech = null; ui.logTechNote = ''; render(el); var c = document.getElementById('ft-quick-card'); if (c) c.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  }
  function todayListHtml() {
    var today = (S().workoutLog || []).filter(function (e) { return setDate(e) === tk(); }).sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
    if (!today.length) return '<div class="card fx-card-gap"><h3>היום</h3><p class="page-sub" style="margin:0;">עוד לא רשמת סטים היום. כל סט שתשמור יופיע כאן.</p></div>';
    var by = {}, order = [];
    today.forEach(function (e) { var n = (e.machine || '').trim(); if (!by[n]) { by[n] = []; order.push(n); } by[n].push(e); });
    var vol = today.reduce(function (a, e) { return a + (+e.kg || 0) * (+e.reps || 0); }, 0);
    return '<div class="card fx-card-gap"><div class="fx-row-between"><h3>רשמת היום</h3><span class="page-sub">' + today.length + ' סטים · ' + order.length + ' תרגילים' + (vol ? ' · ' + Math.round(vol) + ' ק״ג נפח' : '') + '</span></div>' +
      order.map(function (n) {
        return '<div class="ft-today-ex"><div class="ft-log-name">' + esc(n) + '</div>' + by[n].map(function (e, i) { return '<button class="ft-log-row" data-set-edit="' + e.id + '"><span class="fx-day-time">סט ' + (i + 1) + '</span><span class="ft-log-val">' + (+e.kg ? '<b class="num">' + r1(e.kg) + '</b> ק״ג × <b class="num">' + e.reps + '</b> חזרות' : '<b class="num">' + e.reps + '</b> חזרות (משקל גוף)') + techBadge(e) + (e.techNote ? '<span class="ft-row-note">' + esc(e.techNote) + '</span>' : '') + '</span>' + ic('edit') + '</button>'; }).join('') + '</div>';
      }).join('') + '<p class="page-sub" style="margin:8px 0 0;font-size:12px;">לחיצה על סט לעריכה או מחיקה. כל ההיסטוריה בלשונית "יומן".</p></div>';
  }
  function renderJournal(body, el) {
    var ses = FS().sessions.slice().sort(function (a, b) { return b.endedAt - a.endedAt; });
    body.innerHTML = logListHtml() +
      '<div class="card fx-card-gap"><h3>אימונים לפי תוכנית</h3>' + (ses.length ? ses.slice(0, 30).map(function (s2) {
        return '<div class="fx-day-row"><span class="fx-day-time">' + U().relDate(s2.date) + '</span><span style="flex:1"><b>' + esc(s2.dayName || '') + '</b> · ' + s2.minutes + ' דק׳ · ' + s2.sets + ' סטים · ' + s2.volume + ' ק״ג' + (s2.prs && s2.prs.length ? ' · 🏆 ' + s2.prs.length : '') + '</span><button class="fx-mini" data-ses-del="' + s2.id + '" aria-label="מחק אימון">' + ic('trash') + '</button></div>';
      }).join('') : '<p class="page-sub">אימונים שתסיים בלשונית "לפי תוכנית" יופיעו כאן.</p>') + '</div>';
    U().on(body, '[data-set-edit]', 'click', function (b) { openSetEditor(b.dataset.setEdit, el); });
    U().on(body, '[data-ses-del]', 'click', function (b) {
      api().openConfirmModal('למחוק את רשומת האימון? הסטים עצמם יישארו ביומן.', function () { FS().sessions = FS().sessions.filter(function (s2) { return s2.id !== b.dataset.sesDel; }); save(); render(el); });
    });
  }
  function logListHtml() {
    var groups = {}, order = [];
    (S().workoutLog || []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); }).forEach(function (e) { var n = (e.machine || '').trim() || 'ללא שם'; if (!groups[n]) { groups[n] = []; order.push(n); } groups[n].push(e); });
    if (!order.length) return '<div class="card fx-card-gap">' + U().emptyState('dumbbell', 'היומן ריק', 'הסט הראשון שתרשום יופיע כאן.') + '</div>';
    return '<div class="card fx-card-gap"><div class="fx-row-between"><h3>היומן שלי</h3><span class="page-sub">לחיצה על סט לעריכה</span></div>' + order.slice(0, 25).map(function (n) {
      var sets = groups[n], best = sets.reduce(function (m, e) { return C.e1rm(e.kg, e.reps) > C.e1rm(m.kg, m.reps) ? e : m; }, sets[0]);
      var bw = sets.every(function (e) { return !(+e.kg); });
      return '<details class="ft-log-group"' + (order.indexOf(n) < 3 ? ' open' : '') + '><summary><span class="ft-log-name">' + esc(n) + '</span><span class="page-sub">' + sets.length + ' סטים · שיא <bdi>' + fmtSet(best, bw ? 'bodyweight' : 'weight') + '</bdi></span></summary>' +
        sets.slice(0, 10).map(function (e) { return '<button class="ft-log-row" data-set-edit="' + e.id + '"><span class="fx-day-time">' + U().relDate(setDate(e)) + '</span><span class="ft-log-val">' + (+e.kg ? '<b class="num">' + r1(e.kg) + '</b> ק״ג × <b class="num">' + e.reps + '</b> חזרות' : '<b class="num">' + e.reps + '</b> חזרות (משקל גוף)') + '</span>' + ic('edit') + '</button>'; }).join('') + '</details>';
    }).join('') + '</div>';
  }
  function openSetEditor(id, el) {
    var e = (S().workoutLog || []).filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var m = U().openModal('<h3>עריכת סט</h3>' +
      '<div class="ft-field" data-field="se-name"><label class="ft-field-l" for="se-name">תרגיל</label><input type="text" class="ft-name-in" id="se-name" maxlength="40" value="' + esc(e.machine) + '"><div class="ft-err" id="err-se-name" role="alert"></div></div>' +
      '<div class="ft-input">' + numField('se-kg', 'משקל', 'ק״ג', +e.kg ? r1(e.kg) : '', 2.5, { optional: true }) + numField('se-reps', 'חזרות', 'חזרות', e.reps, 1) + '</div>' +
      '<div class="field" style="margin-top:10px;"><label>טכניקה (1-5)</label><div class="ft-tech">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="ft-tech-b' + (e.technique === n ? ' on' : '') + '" data-setech="' + n + '">' + n + '</button>'; }).join('') + '</div><input type="text" class="ft-name-in" id="se-technote" maxlength="120" style="margin-top:6px;" value="' + esc(e.techNote || '') + '" placeholder="במה להשתפר?"></div>' +
      '<div class="field" style="margin-top:10px;"><label>תאריך</label><input type="date" id="se-date" value="' + setDate(e) + '" max="' + tk() + '"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="se-save">' + ic('check') + 'שמור</button><button class="btn btn-danger" id="se-del" aria-label="מחק סט">' + ic('trash') + '</button><button class="btn btn-ghost" id="se-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    wireNum(m);
    U().on(m, '[data-setech]', 'click', function (b) { var was = b.classList.contains('on'); U().$$('[data-setech]', m).forEach(function (x) { x.classList.remove('on'); }); if (!was) b.classList.add('on'); });
    m.querySelector('#se-x').addEventListener('click', api().closeModal);
    m.querySelector('#se-del').addEventListener('click', function () { S().workoutLog = S().workoutLog.filter(function (x) { return x.id !== id; }); save(); api().closeModal(); api().toast('הסט נמחק'); render(el); });
    m.querySelector('#se-save').addEventListener('click', function () {
      var n = m.querySelector('#se-name').value.trim(), reps = Math.round(+m.querySelector('#se-reps').value || 0);
      if (!n) { showErr(m, 'se-name', 'חסר שם תרגיל'); return; }
      if (!reps) { showErr(m, 'se-reps', 'חסר מספר חזרות'); return; }
      e.machine = n; e.kg = +m.querySelector('#se-kg').value || 0; e.reps = reps;
      var on = m.querySelector('[data-setech].on'); e.technique = on ? +on.dataset.setech : null; e.techNote = m.querySelector('#se-technote').value.trim();
      var d = m.querySelector('#se-date').value; if (d && d !== setDate(e)) { e.date = d; e.at = C.parseKey(d).getTime() + 12 * 3600e3; }
      save(); api().closeModal(); api().toast('הסט עודכן', 'success'); render(el);
    });
  }

  /* ---------- LIBRARY ---------- */
  function renderLibrary(body) {
    var L = api().fitnessLegacy();
    body.innerHTML =
      '<a href="' + L.EXTERNAL_FITNESS_APP + '" target="_blank" rel="noopener" class="card card-tight ft-ext"><div><div style="font-weight:700;">אפליקציית כושר חיצונית</div><div class="page-sub">נפתח בכרטיסייה חדשה</div></div><span class="btn btn-ghost btn-sm" style="pointer-events:none;">פתיחה ↗</span></a>' +
      '<div class="card fx-card-gap"><h3>תרגילים לפי שריר</h3><p class="page-sub">סרטונים שנשמרו. לחיצה על קבוצה פותחת אותה.</p>' + L.EX_LIBRARY.map(function (g) {
        return '<details class="fx-drill"><summary>' + esc(g.group) + ' <span class="page-sub">(' + g.items.length + ')</span></summary><ul class="ex-list">' + g.items.map(function (it) { return '<li><span class="lb">' + esc(it[0]) + '</span>' + (it[1] ? '<a href="' + it[1] + '" target="_blank" rel="noopener">צפייה ↗</a>' : '<span class="plain">אין קישור</span>') + '</li>'; }).join('') + '</ul></details>';
      }).join('') + '</div>' +
      '<div class="card fx-card-gap"><h3>הכי טוב לכל שריר: מדע ואלופים</h3><div class="tip-row">' + L.SCIENCE_LINKS.map(function (l) { return '<a class="tip-chip" href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>'; }).join('') + '</div></div>' +
      '<div class="card fx-card-gap"><h3>טיפים לאימון ולשריפת שומן</h3><div class="tip-row">' + L.TIP_LINKS.map(function (l) { return '<a class="tip-chip" href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + ' ↗</a>'; }).join('') + '</div></div>' +
      '<div class="card fx-card-gap"><h3>עקרונות בסיס</h3><ul class="fx-steps">' +
        '<li><b>עומס מתקדם:</b> כשכל הסטים מגיעים לקצה העליון של טווח החזרות, מעלים משקל (2.5 ק״ג או המדרגה הקטנה במכונה).</li>' +
        '<li><b>קליסטניקס:</b> 2 סטים של 6-8 חזרות עד כשל, עם 2-2.5 דקות מנוחה.</li>' +
        '<li><b>נפח:</b> כ-10-20 סטים לשבוע לכל קבוצת שריר זה טווח טוב להתפתחות.</li>' +
        '<li><b>טכניקה לפני משקל:</b> אם הטכניקה נשברת, המשקל כבד מדי.</li>' +
        '<li><b>שינה וחלבון:</b> השריר נבנה במנוחה. כ-1.6-2 גרם חלבון לק״ג גוף ביום, ושינה של 8 שעות.</li></ul>' +
        '<p class="page-sub" style="margin-bottom:0;">מידע כללי, לא ייעוץ רפואי. כאב חד או מתמשך: לעצור ולהתייעץ.</p></div>';
  }

  // register as the fitness screen (overrides the old single long page; old functions stay for the Log tab)
  /* ---------- RECOVERY MAP ---------- */
  var REC_GROUPS = [['חזה', '🛡️'], ['גב', '🪽'], ['כתפיים', '🏔️'], ['ידיים', '💪'], ['רגליים', '🦵'], ['בטן', '🎯']];
  var CALIS_MAP = { push: ['חזה', 'כתפיים', 'ידיים'], pull: ['גב', 'ידיים'], legs: ['רגליים'], core: ['בטן'] };
  function lastTrained() {
    var last = {}, put = function (g, t) { if (t && (!last[g] || t > last[g])) last[g] = t; };
    (S().workoutLog || []).forEach(function (e) { var d = setDate(e); put(groupOf(e.machine), e.at || (d ? C.parseKey(d).getTime() + 18 * 3600e3 : 0)); });
    var cs = S().calis || {}, exs = {}; (cs.exercises || []).forEach(function (x) { exs[x.id] = x; });
    (cs.log || []).forEach(function (l) { var x = exs[l.exId]; (x && CALIS_MAP[x.cat] || []).forEach(function (g) { put(g, l.at); }); });
    return last;
  }
  function recoveryData() {
    var last = lastTrained(), now = Date.now();
    return REC_GROUPS.map(function (g) { var t = last[g[0]], h = t ? (now - t) / 3600e3 : null; return { g: g[0], emo: g[1], h: h, st: C.recoveryStatus(h) }; });
  }
  function recoveryHtml(compact) {
    var R = recoveryData(), LBL = { none: 'עוד לא אומן', sore: 'אומן היום', rec: 'מתאושש', ready: 'מוכן' };
    var ready = R.filter(function (x) { return x.st === 'ready' || x.st === 'none'; }).sort(function (a, b) { return (b.h == null ? 1e9 : b.h) - (a.h == null ? 1e9 : a.h); });
    // which plan day trains mostly rested muscles?
    var best = null; plan().days.forEach(function (d) { var gs = {}; d.exercises.forEach(function (x) { gs[x.group] = 1; }); var keys = Object.keys(gs).filter(function (g) { return REC_GROUPS.some(function (r) { return r[0] === g; }); }); if (!keys.length) return; var ok = keys.filter(function (g) { var r = R.filter(function (x) { return x.g === g; })[0]; return r && (r.st === 'ready' || r.st === 'none'); }).length / keys.length; if (!best || ok > best.ok) best = { d: d, ok: ok }; });
    var chips = R.map(function (x) { return '<div class="ft-rec ' + x.st + '"><span class="ft-rec-e">' + x.emo + '</span><b>' + x.g + '</b><span>' + LBL[x.st] + (x.st === 'rec' ? ' · עוד ~' + Math.max(1, Math.round(48 - x.h)) + ' ש׳' : x.h != null && x.st === 'ready' ? ' · ' + Math.floor(x.h / 24) + ' ימים' : '') + '</span></div>'; }).join('');
    return '<div class="card fx-card-gap ft-recovery"><div class="fx-row-between"><h3>🔋 מפת התאוששות</h3><span class="page-sub">שריר צריך ~48 שעות</span></div><div class="ft-rec-grid">' + chips + '</div>' +
      '<div class="page-sub" style="margin-top:8px;">' + (ready.length ? '✅ מוכנים לאימון: <b>' + ready.slice(0, 4).map(function (x) { return x.g; }).join(', ') + '</b>' : 'כל השרירים בהתאוששות. יום מנוחה או קרדיו קל יהיו מצוינים.') + (best && best.ok >= 0.6 && !compact ? '<br>📋 מתאים היום מהתוכנית: <b>' + esc(best.d.name) + '</b>' : '') + '</div></div>';
  }

  /* ---------- TOOLS ---------- */
  var PLATE_COL = { 25: '#e11d48', 20: '#2563eb', 15: '#eab308', 10: '#16a34a', 5: '#e5e7eb', 2.5: '#334155', 1.25: '#94a3b8' };
  function renderTools(body) {
    var t = ui.tools = ui.tools || { target: 60, bar: 20, w: 60, r: 8, work: 60 };
    var pp = C.platesPerSide(t.target, t.bar), oneRm = C.e1rm(t.w, t.r), wu = C.warmupSets(t.work, t.bar);
    var bars = pp.plates.map(function (p) { return '<i class="ft-plate" style="background:' + PLATE_COL[p] + ';height:' + (40 + p * 2.4) + 'px" title="' + p + '">' + p + '</i>'; }).join('');
    body.innerHTML =
      '<div class="card"><h3>⚡ כלים לאימון</h3><div class="fx-btn-row"><button class="btn btn-primary btn-sm" id="tl-hiit">⏱ טיימר אינטרוולים</button><button class="btn btn-ghost btn-sm" id="tl-reps">🔢 מונה חזרות</button><button class="btn btn-ghost btn-sm" id="tl-stretch">🧘 מתיחות</button></div></div>' +
      '<div class="card fx-card-gap"><h3>🏋️ מחשבון פלטות</h3><p class="page-sub">כמה פלטות לשים בכל צד של המוט.</p>' +
        '<div class="ft-tools-row"><label>משקל כולל (ק״ג)<input type="number" inputmode="decimal" step="2.5" min="0" max="400" id="tl-target" value="' + t.target + '"></label><label>מוט<select id="tl-bar">' + [[20, 'אולימפי 20'], [15, '15'], [10, 'קצר 10'], [0, 'בלי מוט']].map(function (b) { return '<option value="' + b[0] + '"' + (b[0] === t.bar ? ' selected' : '') + '>' + b[1] + '</option>'; }).join('') + '</select></label></div>' +
        (t.target <= t.bar ? '<p class="page-sub">' + (t.target === t.bar ? 'רק המוט, בלי פלטות.' : 'המשקל קטן מהמוט.') + '</p>' :
          '<div class="ft-bar-vis" dir="ltr"><span class="ft-sleeve"></span>' + bars + '<span class="ft-collar"></span></div><div class="ft-plates-txt">בכל צד: <b>' + (pp.plates.length ? pp.plates.join(' + ') + ' ק״ג' : '—') + '</b>' + (pp.left ? ' <span class="ad-warn">(חסר ' + pp.left + ' ק״ג בכל צד, אין פלטה כזו)</span>' : '') + '</div>') + '</div>' +
      '<div class="card fx-card-gap"><h3>📈 1RM וטבלת אחוזים</h3><p class="page-sub">הכנס סט שעשית, וקבל הערכה כמה היית מרים לחזרה אחת, ובאיזה משקל לעבוד לכל מספר חזרות.</p>' +
        '<div class="ft-tools-row"><label>משקל<input type="number" inputmode="decimal" step="2.5" min="0" id="tl-w" value="' + t.w + '"></label><label>חזרות<input type="number" inputmode="numeric" min="1" max="30" id="tl-r" value="' + t.r + '"></label><div class="ft-1rm"><b class="num">' + oneRm + '</b><span>1RM משוער</span></div></div>' +
        (oneRm ? '<div class="ft-pct">' + C.pctTable(oneRm).map(function (x) { return '<div><b class="num">' + x.kg + '</b><span>' + x.pct + '% · ~' + x.reps + ' חזרות</span></div>'; }).join('') + '</div>' : '') +
        '<p class="page-sub" style="font-size:11.5px;margin:8px 0 0;">הערכה לפי נוסחת Epley. לא לנסות חזרה מקסימלית אמיתית בלי מאמן או שומר.</p></div>' +
      '<div class="card fx-card-gap"><h3>🔥 סטים של חימום</h3><p class="page-sub">לפני משקל העבודה: כמה סטים קלים שמכינים את השרירים והמפרקים.</p>' +
        '<div class="ft-tools-row"><label>משקל עבודה<input type="number" inputmode="decimal" step="2.5" min="0" id="tl-work" value="' + t.work + '"></label></div>' +
        (wu.length ? '<div class="ft-wu">' + wu.map(function (s, i) { return '<div><span class="num">' + (i + 1) + '</span><b class="num">' + s.kg + ' ק״ג × ' + s.reps + '</b></div>'; }).join('') + '<div class="work"><span>💪</span><b class="num">' + t.work + ' ק״ג · סטי עבודה</b></div></div>' : '<p class="page-sub">משקל העבודה צריך להיות גבוה מהמוט.</p>') + '</div>';
    var rerender = U().debounce(function () { renderTools(body); var a = document.activeElement; }, 450);
    var bind = function (id, key, parse) { var e = body.querySelector('#' + id); e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', function () { var v = parse(e.value); if (!isNaN(v)) { t[key] = v; if (e.tagName === 'SELECT') renderTools(body); else rerender(); } }); };
    [['tl-hiit', 'openInterval'], ['tl-reps', 'openReps'], ['tl-stretch', 'openStretch']].forEach(function (q) { var b = body.querySelector('#' + q[0]); if (b) b.addEventListener('click', function () { if (F.boost) F.boost[q[1]](); }); });
    bind('tl-target', 'target', parseFloat); bind('tl-bar', 'bar', parseFloat); bind('tl-w', 'w', parseFloat); bind('tl-r', 'r', function (v) { return Math.max(1, parseInt(v, 10)); }); bind('tl-work', 'work', parseFloat);
  }

  /* ---------- PLAN TEMPLATES ---------- */
  var TPLS = [
    { id: 'ppl', name: 'Push / Pull / Legs', desc: '3 ימים: דחיפה, משיכה, רגליים. אפשר לחזור פעמיים בשבוע', days: function () { return [
      { name: 'Push', focus: 'חזה, כתפיים, יד אחורית', exercises: [ex('לחיצת חזה', 'חזה', 3, '6-10', 'weight', 120), ex('לחיצת חזה בשיפוע', 'חזה', 3, '8-12'), ex('לחיצת כתפיים', 'כתפיים', 3, '8-12'), ex('הרחקת כתפיים', 'כתפיים', 3, '12-15', 'weight', 60), ex('פשיטת מרפקים בפולי', 'ידיים', 3, '10-12', 'weight', 75)] },
      { name: 'Pull', focus: 'גב, כתף אחורית, יד קדמית', exercises: [ex('פולי עליון', 'גב', 3, '8-12'), ex('מתח', 'גב', 2, '5-8', 'bodyweight', 150), ex('חתירה בכבל', 'גב', 3, '8-12'), ex('כתף אחורית', 'כתפיים', 3, '12-15', 'weight', 60), ex('כפיפת מרפקים', 'ידיים', 3, '10-12', 'weight', 75)] },
      { name: 'Legs', focus: 'רגליים, בטן', exercises: [ex('לחיצת רגליים', 'רגליים', 3, '8-12', 'weight', 120), ex('כפיפת ברכיים', 'רגליים', 3, '10-12'), ex('פשיטת ברכיים', 'רגליים', 3, '10-12'), ex('תאומים', 'רגליים', 3, '12-15', 'weight', 60), ex('הרמת רגליים', 'בטן', 3, '10-15', 'bodyweight', 60)] }]; } },
    { id: 'ul', name: 'Upper / Lower', desc: '4 ימים: פלג גוף עליון ותחתון לסירוגין (התוכנית המקורית)', days: function () { return defaultPlan().days; } },
    { id: 'vtaper', name: 'V-Taper (גב וכתפיים)', desc: 'מבוסס על הטיפים שלך: דגש על רחב גבי, כתף צדית ואחורית, בלי להזניח רגליים', days: function () { return [
      { name: 'V1 · גב וכתפיים', focus: 'רחב גבי, כתף צדית ואחורית', exercises: [ex('פולי עליון', 'גב', 3, '8-12'), ex('מתח', 'גב', 3, '5-8', 'bodyweight', 150), ex('פולי עליון אחיזה צרה', 'גב', 3, '10-12'), ex('הרחקת כתפיים', 'כתפיים', 4, '12-15', 'weight', 60), ex('כתף אחורית', 'כתפיים', 3, '12-15', 'weight', 60)] },
      { name: 'V2 · חזה, כתפיים ובטן', focus: 'חזה עליון, כתפיים, בטן', exercises: [ex('לחיצת כתפיים', 'כתפיים', 3, '8-12'), ex('לחיצת חזה בשיפוע', 'חזה', 3, '8-12'), ex('הרחקת כתפיים', 'כתפיים', 3, '12-15', 'weight', 60), ex('כפיפות בטן', 'בטן', 3, '12-15', 'bodyweight', 60), ex('פלאנק (שניות)', 'בטן', 3, '30-60', 'bodyweight', 60)] },
      { name: 'V3 · גב ורגליים', focus: 'גב עליון, רגליים', exercises: [ex('חתירה נמוכה', 'גב', 3, '8-12'), ex('פולי עליון', 'גב', 3, '10-12'), ex('לחיצת רגליים', 'רגליים', 3, '8-12', 'weight', 120), ex('כפיפת ברכיים', 'רגליים', 3, '10-12'), ex('תאומים', 'רגליים', 3, '12-15', 'weight', 60)] }]; } },
    { id: 'full', name: 'Full Body למתחילים', desc: '3 ימים בשבוע, כל הגוף בכל אימון. בסיס חזק ופשוט', days: function () { var d = function (n) { return { name: n, focus: 'כל הגוף', exercises: [ex('לחיצת חזה', 'חזה', 3, '8-12'), ex('פולי עליון', 'גב', 3, '8-12'), ex('לחיצת רגליים', 'רגליים', 3, '10-12', 'weight', 120), ex('לחיצת כתפיים', 'כתפיים', 2, '10-12'), ex('חתירה בכבל', 'גב', 2, '10-12'), ex('פלאנק (שניות)', 'בטן', 2, '30-45', 'bodyweight', 60)] }; }; return [d('Full A'), d('Full B'), d('Full C')]; } }
  ];
  /* ---------- WEEKLY SPLIT: each workout belongs to a weekday (0 = Sunday) ---------- */
  var DOW = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
  function isWeekly(p) { return (p.days || []).some(function (d) { return d.dow != null; }); }
  function weeklyIndex(p, dow) { for (var i = 0; i < p.days.length; i++) if (p.days[i].dow === dow) return i; return -1; }
  function nextWeekly(p, fromDow) { for (var k = 1; k <= 7; k++) { var dw = (fromDow + k) % 7, i = weeklyIndex(p, dw); if (i >= 0) return { idx: i, dow: dw, inDays: k }; } return null; }
  // Push/Pull/Legs, rest, Upper/Lower, rest. Friday's Lower is optional. Reuses the user's own exercises when a day with that name exists.
  function pplulDays(cur) {
    var have = function (re) { return ((cur && cur.days) || []).filter(function (d) { return re.test(d.name || ''); })[0]; };
    var tpl = TPLS.filter(function (t) { return t.id === 'ppl'; })[0].days(), base = defaultPlan().days;
    var pick = function (re, fallback, name, dow, optional) {
      var src = have(re) || fallback;
      return { name: name, focus: src.focus, dow: dow, optional: !!optional, exercises: JSON.parse(JSON.stringify(src.exercises)) };
    };
    return [
      pick(/^push/i, tpl[0], 'Push', 0), pick(/^pull/i, tpl[1], 'Pull', 1), pick(/^legs/i, tpl[2], 'Legs', 2),
      pick(/^upper/i, base[0], 'Upper', 4), pick(/^lower(?! 2)/i, base[1], 'Lower', 5, true)
    ];
  }
  TPLS.unshift({ id: 'pplul', name: 'PPL + Upper/Lower (שבועי)', desc: 'א׳ Push · ב׳ Pull · ג׳ Legs · ד׳ מנוחה · ה׳ Upper · ו׳ Lower (לא חובה) · ש׳ מנוחה', days: function () { return pplulDays(FS().plan); }, goal: 4 });
  function migrateWeekly() {
    var f = FS(); if (f.weeklySplitV1) return;
    var cur = plan();
    f.planBackup = JSON.parse(JSON.stringify(cur));
    f.plan = { days: pplulDays(cur).map(function (d) { d.id = uid(); d.exercises.forEach(function (x) { x.id = x.id || uid(); }); return d; }) };
    f.weeklyGoal = 4; f.weeklySplitV1 = true; save();
  }
  function openTemplates(el) {
    var f = FS();
    var m = U().openModal('<h3>📋 תבניות תוכנית</h3><p class="page-sub">החלפת תוכנית לא מוחקת שום אימון שרשמת. התוכנית הנוכחית נשמרת ואפשר לחזור אליה.</p>' +
      '<div class="pl-pick">' + TPLS.map(function (t) { var n = t.days().length; return '<button class="pl-pick-b" data-tpl="' + t.id + '"><b>' + esc(t.name) + '</b><span class="page-sub">' + esc(t.desc) + ' · ' + n + ' ימים</span></button>'; }).join('') + '</div>' +
      (f.planBackup ? '<button class="btn btn-ghost btn-block" id="tp-undo">↩ חזור לתוכנית הקודמת</button>' : '') +
      '<div class="modal-actions"><button class="btn btn-ghost" id="tp-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    m.querySelector('#tp-x').addEventListener('click', api().closeModal);
    var un = m.querySelector('#tp-undo'); if (un) un.addEventListener('click', function () { var cur = f.plan; f.plan = f.planBackup; f.planBackup = cur; save(); api().closeModal(); api().toast('חזרת לתוכנית הקודמת', 'success'); render(el); });
    U().on(m, '[data-tpl]', 'click', function (b) {
      if (f.active) { api().toast('יש אימון פעיל. סיים אותו לפני החלפת תוכנית', 'error'); return; }
      var t = TPLS.filter(function (x) { return x.id === b.dataset.tpl; })[0];
      api().closeModal();
      api().openConfirmModal('להחליף את התוכנית ל"' + t.name + '"? האימונים שרשמת נשארים, ואפשר לחזור לתוכנית הנוכחית.', function () {
        f.planBackup = JSON.parse(JSON.stringify(f.plan));
        f.plan = { days: t.days().map(function (d) { var o = { id: uid(), name: d.name, focus: d.focus, exercises: d.exercises }; if (d.dow != null) { o.dow = d.dow; o.optional = !!d.optional; } return o; }) };
        if (t.goal) f.weeklyGoal = t.goal;
        f.splitIdx = 0; save(); api().toast('✓ התוכנית הוחלפה ל' + t.name, 'success'); render(el);
      }, { danger: false, confirmLabel: 'החלף תוכנית', title: 'החלפת תוכנית' });
    });
  }
  F.modules.push({ id: 'fitness', label: 'כושר', icon: 'dumbbell', group: 'body', render: render, override: true });
  F.fitness = { startRest: startRest, render: render };
})();
