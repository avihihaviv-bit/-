/* Maslul pages: "קליסטניקס" (your own bodyweight exercises, sets, PRs, skill ladders)
   and "טיפים לגוף" (your own tips, in categories you choose). */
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
  function confetti(n) { if (F.cool) F.cool.confetti(n); }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function linkify(text) {
    return esc(text).replace(/(https?:\/\/[^\s<]+)/g, function (u) { var c = u.replace(/[.,;:!?)]+$/, ''); return '<a href="' + c + '" target="_blank" rel="noopener noreferrer">' + c + '</a>' + u.slice(c.length); }).replace(/\n/g, '<br>');
  }

  /* =====================================================================
     קליסטניקס
     ===================================================================== */
  var CATS = [['push', 'דחיפה', '💪'], ['pull', 'משיכה', '🧗'], ['legs', 'רגליים', '🦵'], ['core', 'ליבה', '🎯'], ['skill', 'סקילס', '🤸'], ['mobility', 'גמישות', '🧘']];
  function catOf(id) { return CATS.filter(function (c) { return c[0] === id; })[0] || CATS[0]; }
  var LIB = [
    ['מתח', 'pull', 'reps', 10], ['שכיבות סמיכה', 'push', 'reps', 30], ['מקבילים (דיפס)', 'push', 'reps', 15], ['סקוואט', 'legs', 'reps', 40],
    ['חתירה אוסטרלית', 'pull', 'reps', 15], ['פייק פוש-אפ', 'push', 'reps', 12], ['הרמות רגליים בתלייה', 'core', 'reps', 12], ['לאנג׳ים', 'legs', 'reps', 20],
    ['פלאנק', 'core', 'sec', 90], ['הולו הולד', 'core', 'sec', 45], ['L-sit', 'skill', 'sec', 20], ['עמידת ידיים', 'skill', 'sec', 30],
    ['תלייה חופשית', 'pull', 'sec', 60], ['מאסל-אפ', 'skill', 'reps', 5], ['פיסטול סקוואט', 'legs', 'reps', 8], ['ארצ׳ר פוש-אפ', 'push', 'reps', 10],
    ['פרונט לבר טאק', 'skill', 'sec', 15], ['ברפי', 'legs', 'reps', 20], ['שכיבות יהלום', 'push', 'reps', 20], ['צ׳ין-אפ', 'pull', 'reps', 12]
  ];
  var LADDERS = [
    { id: 'pullup', t: 'הדרך למתח', steps: ['תלייה 30 שניות', 'משיכות שכמות (Scap pulls) 3×10', 'חתירה אוסטרלית 3×12', 'ירידות איטיות (5 שנ׳) 3×5', 'מתח עם גומייה 3×8', 'מתח אחד מלא', '3×8 מתח', 'מתח עם משקל'] },
    { id: 'pushup', t: 'הדרך לשכיבת סמיכה ביד אחת', steps: ['שכיבות על קיר 3×20', 'שכיבות בשיפוע (ספסל) 3×15', 'שכיבות מלאות 3×15', 'שכיבות יהלום 3×12', 'ארצ׳ר פוש-אפ 3×6 לכל צד', 'יד אחת בשיפוע', 'שכיבה ביד אחת'] },
    { id: 'handstand', t: 'הדרך לעמידת ידיים', steps: ['פלאנק 60 שנ׳ + חיזוק פרקי ידיים', 'פייק פוש-אפ 3×10', 'הליכה על הקיר (Wall walk) 3×3', 'חזה לקיר 30 שנ׳', 'כניסה בבעיטה ליד קיר', 'עמידה חופשית 5 שנ׳', 'עמידה חופשית 30 שנ׳'] },
    { id: 'muscleup', t: 'הדרך למאסל-אפ', steps: ['10 מתח נקיים', 'מתח עד החזה 3×5', 'מקבילים 3×15', 'מתח מתפוצץ (לטבור) 3×3', 'מעבר עם גומייה', 'ירידה איטית במאסל-אפ', 'מאסל-אפ מלא'] },
    { id: 'lsit', t: 'הדרך ל-L-sit', steps: ['תמיכה על מקבילים 30 שנ׳', 'טאק סיט 3×15 שנ׳', 'רגל אחת ישרה 3×10 שנ׳ לכל צד', 'L-sit 5 שנ׳', 'L-sit 20 שנ׳', 'V-sit (מתקדם)'] },
    { id: 'pistol', t: 'הדרך לפיסטול סקוואט', steps: ['סקוואט מלא 3×20', 'סקוואט בולגרי 3×10', 'פיסטול לקופסה גבוהה', 'פיסטול לקופסה נמוכה', 'פיסטול עם אחיזה בעמוד', 'פיסטול מלא'] }
  ];
  function cs() {
    var st = S(); st.calis = obj(st.calis);
    var c = st.calis; c.exercises = arr(c.exercises); c.log = arr(c.log); c.prog = obj(c.prog); c.routines = arr(c.routines);
    return c;
  }
  function unitLbl(u, n) { return u === 'sec' ? (n != null ? n + ' שנ׳' : 'שניות') : (n != null ? n + ' חזרות' : 'חזרות'); }
  function exLog(id) { return cs().log.filter(function (l) { return l.exId === id; }); }
  function best(id) { return exLog(id).reduce(function (m, l) { return Math.max(m, l.val); }, 0); }
  function daysTrained() { var d = {}; cs().log.forEach(function (l) { d[l.date] = 1; }); return d; }
  function calStreak() { var d = daysTrained(), k = tk(), n = 0; if (!d[k]) k = C.addDays(k, -1); while (d[k]) { n++; k = C.addDays(k, -1); } return n; }
  var cui = { val: {}, kg: {}, openLad: {}, rest: null, restIv: null, statEx: null };
  var TEMPLATES = [
    { name: 'גוף מלא למתחילים', items: [['שכיבות סמיכה', 3, 10, 90], ['חתירה אוסטרלית', 3, 10, 90], ['סקוואט', 3, 15, 60], ['פלאנק', 3, 30, 60]] },
    { name: 'דחיפה (Push)', items: [['שכיבות סמיכה', 4, 12, 90], ['מקבילים (דיפס)', 3, 8, 120], ['פייק פוש-אפ', 3, 8, 90], ['שכיבות יהלום', 3, 10, 90]] },
    { name: 'משיכה (Pull)', items: [['מתח', 4, 6, 120], ['חתירה אוסטרלית', 3, 12, 90], ['צ׳ין-אפ', 3, 6, 120], ['תלייה חופשית', 2, 30, 60]] },
    { name: 'רגליים וליבה', items: [['סקוואט', 4, 20, 60], ['לאנג׳ים', 3, 12, 60], ['הרמות רגליים בתלייה', 3, 10, 90], ['הולו הולד', 3, 30, 60]] }
  ];
  function exById(id) { return cs().exercises.filter(function (e) { return e.id === id; })[0]; }
  function ensureEx(name) {
    var c = cs(), e = c.exercises.filter(function (x) { return x.name === name; })[0];
    if (e) return e;
    var L = LIB.filter(function (x) { return x[0] === name; })[0] || [name, 'push', 'reps', null];
    e = { id: api().uid(), name: L[0], cat: L[1], unit: L[2], goal: L[3], notes: '' }; c.exercises.push(e); return e;
  }
  // a set is a PR when no earlier set was at least as heavy AND at least as many reps/seconds
  function isPR(id, val, kg) {
    var lg = exLog(id); if (!lg.length) return false;
    return !lg.some(function (l) { return (l.kg || 0) >= (kg || 0) && l.val >= val; });
  }
  function lastSession(id) {
    var lg = exLog(id).filter(function (l) { return l.date < tk(); }); if (!lg.length) return null;
    var d = lg[lg.length - 1].date, day = lg.filter(function (l) { return l.date === d; });
    return { date: d, best: day.reduce(function (m, l) { return Math.max(m, l.val); }, 0), kg: day.reduce(function (m, l) { return Math.max(m, l.kg || 0); }, 0) };
  }
  function suggestion(e) { var ls = lastSession(e.id); if (!ls) return null; return e.unit === 'sec' ? ls.best + 5 : ls.best + 1; }
  function fmtSet(e, val, kg) { return unitLbl(e && e.unit, val) + (kg ? ' + ' + kg + ' ק״ג' : ''); }
  function logSet(id, val, kg) {
    var c = cs(), e = exById(id), pr = isPR(id, val, kg), prevBest = best(id), prXP = exLog(id).some(function (l) { return l.date < tk(); }) ? 50 : 5;
    c.log.push({ id: api().uid(), exId: id, val: val, kg: kg || 0, date: tk(), at: Date.now(), pr: pr });
    save();
    if (pr) { var got = api().grantXPOnce('calispr:' + id + ':' + val + ':' + (kg || 0), prXP, 'fitness', { label: 'שיא קליסטניקס' }); confetti(80); api().toast('🏆 שיא חדש ב' + e.name + ': ' + fmtSet(e, val, kg) + (got ? ' · +' + got.amount + ' XP' : ''), 'success'); }
    else api().toast('נרשם: ' + fmtSet(e, val, kg), 'success');
    if (e.goal && val >= e.goal && prevBest < e.goal) { confetti(120); api().toast('🎯 הגעת ליעד ב' + e.name + '!', 'success'); }
    api().grantXPOnce('calis:' + tk(), 10, 'fitness', { label: 'אימון קליסטניקס' }); api().flushXP();
    return pr;
  }
  /* ---------- rest timer ---------- */
  function startRest(sec, onDone) {
    clearInterval(cui.restIv);
    cui.rest = { end: Date.now() + sec * 1000, total: sec, onDone: onDone };
    cui.restIv = setInterval(tickRest, 250); tickRest();
  }
  function stopRest(fire) { clearInterval(cui.restIv); var r = cui.rest; cui.rest = null; paintRest(); if (fire && r && r.onDone) r.onDone(); }
  function tickRest() {
    if (!cui.rest) return;
    var left = Math.ceil((cui.rest.end - Date.now()) / 1000);
    if (left <= 0) { try { U().beep(); } catch (e) {} if (navigator.vibrate) navigator.vibrate([200, 100, 200]); api().toast('⏰ המנוחה נגמרה, לסט הבא!', 'success'); stopRest(true); return; }
    paintRest();
  }
  function restHtml() {
    if (!cui.rest) return '';
    var left = Math.max(0, Math.ceil((cui.rest.end - Date.now()) / 1000)), pct = Math.round(left / cui.rest.total * 100);
    return '<div class="ca-rest" role="timer" aria-live="off"><span>😮‍💨 מנוחה</span><b class="num">' + Math.floor(left / 60) + ':' + U().pad(left % 60) + '</b><div class="ca-rest-bar"><i style="width:' + pct + '%"></i></div><button class="fx-mini" data-rest="-15">−15</button><button class="fx-mini" data-rest="15">+15</button><button class="fx-mini" data-rest="skip">דלג ←</button></div>';
  }
  function paintRest() {
    document.querySelectorAll('[data-rest-host]').forEach(function (h) {
      h.innerHTML = restHtml();
      U().on(h, '[data-rest]', 'click', function (b) { var v = b.dataset.rest; if (v === 'skip') stopRest(true); else if (cui.rest) { cui.rest.end += (+v) * 1000; cui.rest.total = Math.max(cui.rest.total, Math.ceil((cui.rest.end - Date.now()) / 1000)); paintRest(); } });
    });
  }
  /* ---------- hold stopwatch (for seconds exercises) ---------- */
  function openHold(e, after) {
    var t0 = 0, iv = null, run = false, val = 0;
    var m = U().openModal('<h3>⏱ ' + esc(e.name) + '</h3><p class="page-sub">לחץ "התחל", החזק, ולחץ "עצור" כשאתה נשבר. יש 3 שניות להתמקם.</p><div class="ca-hold num" id="hd-t">0</div><div class="page-sub" id="hd-s" style="text-align:center;min-height:20px;">' + (best(e.id) ? 'השיא שלך: ' + best(e.id) + ' שנ׳' : '') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="hd-go">▶ התחל</button><button class="btn btn-ghost" id="hd-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    var tEl = m.querySelector('#hd-t'), go = m.querySelector('#hd-go'), sEl = m.querySelector('#hd-s');
    function close() { clearInterval(iv); api().closeModal(); }
    m.querySelector('#hd-x').addEventListener('click', close);
    go.addEventListener('click', function () {
      if (run) { // stop
        clearInterval(iv); run = false; val = Math.max(1, Math.floor((Date.now() - t0) / 1000));
        tEl.textContent = val; sEl.innerHTML = val > best(e.id) && best(e.id) ? '🏆 שיא חדש!' : '';
        go.textContent = '✓ רשום ' + val + ' שנ׳'; go.dataset.save = '1'; return;
      }
      if (go.dataset.save) { close(); var w = Math.round(+(cui.kg[e.id] || 0)) || 0; logSet(e.id, val, w); cui.val[e.id] = val; after(); return; }
      var cnt = 3; tEl.textContent = cnt; go.disabled = true;
      iv = setInterval(function () {
        cnt--; if (cnt > 0) { tEl.textContent = cnt; return; }
        clearInterval(iv); try { U().beep(); } catch (er) {} t0 = Date.now(); run = true; go.disabled = false; go.textContent = '■ עצור';
        iv = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000); tEl.textContent = s; if (best(e.id) && s === best(e.id) + 1) sEl.textContent = '🔥 עברת את השיא!'; }, 200);
      }, 1000);
    });
  }

  /* ---------- page ---------- */
  var CTABS = [['today', '💪 אימון'], ['routines', '📋 שגרות'], ['ladders', '🪜 סולמות'], ['stats', '📈 התקדמות']];
  function renderCalis(el) {
    var c = cs(), k = tk(), todayLog = c.log.filter(function (l) { return l.date === k; });
    var weekStart = C.addDays(k, -6), week = c.log.filter(function (l) { return l.date >= weekStart; });
    c.tab = c.tab || 'today';
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">קליסטניקס</h2><p class="page-sub">התרגילים שלך עם משקל גוף: אימון מודרך, שיאים והתקדמות בסקילס</p></div><button class="btn btn-primary" id="ca-add">' + ic('plus') + 'תרגיל חדש</button></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('סטים היום', '<span class="num">' + todayLog.length + '</span>') + U().kpi('השבוע', '<span class="num">' + week.length + '</span> סטים') + U().kpi('רצף אימונים', '<span class="num">' + calStreak() + '</span> ימים') + U().kpi('שיאים החודש', '<span class="num">' + c.log.filter(function (l) { return l.pr && l.date >= C.addDays(k, -29); }).length + '</span>') + '</div>' +
      '<div class="cs-tabs" role="tablist">' + CTABS.map(function (t) { return '<button role="tab" class="cs-tab' + (c.tab === t[0] ? ' on' : '') + '" aria-selected="' + (c.tab === t[0]) + '" data-catab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div data-rest-host></div><div id="ca-body"></div>';
    el.querySelector('#ca-add').addEventListener('click', function () { exDialog(null, function () { renderCalis(el); }); });
    U().on(el, '[data-catab]', 'click', function (b) { c.tab = b.dataset.catab; save(); renderCalis(el); });
    var box = el.querySelector('#ca-body');
    ({ today: tabToday, routines: tabRoutines, ladders: tabLadders, stats: tabStats })[c.tab](box, el);
    paintRest();
  }

  /* ---------- tab: today ---------- */
  function tabToday(box, el) {
    var c = cs(), k = tk(), todayLog = c.log.filter(function (l) { return l.date === k; });
    if (c.active && !routineById(c.active.rid)) c.active = null;
    var byCat = {}; c.exercises.forEach(function (e) { (byCat[e.cat] = byCat[e.cat] || []).push(e); });
    var cards = CATS.filter(function (ct) { return byCat[ct[0]]; }).map(function (ct) { return '<h3 class="ca-cat">' + ct[2] + ' ' + ct[1] + '</h3><div class="ca-grid">' + byCat[ct[0]].map(exCard).join('') + '</div>'; }).join('');
    var trained = ((S().habitLog || {}).train || {})[k];
    box.innerHTML = (c.active ? guidedHtml() : (c.routines.length ? '<div class="card fx-card-gap ca-start"><h3>▶ להתחיל אימון מודרך</h3><div class="cl-chips">' + c.routines.map(function (r) { return '<button class="cl-chip" data-rstart="' + r.id + '">' + esc(r.name) + ' <span class="page-sub">· ' + r.items.length + ' תרגילים</span></button>'; }).join('') + '</div></div>' :
        '<div class="card fx-card-gap ca-start"><h3>▶ אימון מודרך</h3><p class="page-sub">בנה שגרה (למשל "דחיפה" או "גוף מלא") והאפליקציה תוביל אותך: תרגיל, סט, מנוחה עם טיימר, סט הבא.</p><button class="btn btn-ghost btn-sm" data-catab2="routines">📋 לבניית שגרה</button></div>')) +
      (c.exercises.length ? cards : '<div class="card fx-card-gap"><h3>בוא נתחיל</h3><p class="page-sub">הוסף את התרגילים שאתה עושה. אפשר לכתוב שם משלך, או לבחור מהרשימה:</p><div class="ca-lib">' + LIB.map(function (x, i) { return '<button class="cl-chip" data-lib="' + i + '">' + catOf(x[1])[2] + ' ' + x[0] + '</button>'; }).join('') + '</div></div>') +
      (todayLog.length ? '<div class="card fx-card-gap"><div class="fx-row-between"><h3>רשמת היום</h3><span class="page-sub">' + todayLog.length + ' סטים</span></div>' + todayLog.slice().reverse().map(function (l) { var e = exById(l.exId); return '<div class="ca-logrow"><span>' + (e ? esc(e.name) : '?') + '</span><b class="num">' + fmtSet(e, l.val, l.kg) + '</b>' + (l.pr ? '<span class="ca-pr">🏆 שיא</span>' : '') + '<button class="fx-mini" data-cedit="' + l.id + '" aria-label="ערוך סט">' + ic('edit') + '</button><button class="fx-mini" data-cdel="' + l.id + '" aria-label="מחק סט">×</button></div>'; }).join('') +
        '<div class="fx-btn-row"><button class="btn ' + (trained ? 'btn-ghost' : 'btn-primary') + ' btn-sm" id="ca-done"' + (trained ? ' disabled' : '') + '>' + (trained ? '✓ הרגל "אימון" סומן היום' : '✓ סיימתי להתאמן היום') + '</button></div></div>' : '') +
      (c.exercises.length ? '<div class="card fx-card-gap"><h3>הוספה מהירה מהרשימה</h3><div class="ca-lib">' + LIB.filter(function (x) { return !c.exercises.some(function (e) { return e.name === x[0]; }); }).map(function (x) { return '<button class="cl-chip" data-lib="' + LIB.indexOf(x) + '">' + catOf(x[1])[2] + ' ' + x[0] + '</button>'; }).join('') + '</div></div>' : '');
    var on = U().on, rer = function () { renderCalis(el); };
    on(box, '[data-catab2]', 'click', function (b) { c.tab = b.dataset.catab2; save(); rer(); });
    on(box, '[data-rstart]', 'click', function (b) { c.active = { rid: b.dataset.rstart, i: 0, set: 1, started: Date.now(), done: [] }; save(); rer(); });
    on(box, '[data-lib]', 'click', function (b) { var x = LIB[+b.dataset.lib]; if (c.exercises.some(function (e) { return e.name === x[0]; })) return; ensureEx(x[0]); save(); api().toast('נוסף: ' + x[0], 'success'); rer(); });
    on(box, '[data-cval]', 'input', function (i) { cui.val[i.dataset.cval] = +i.value; });
    on(box, '[data-ckg]', 'input', function (i) { cui.kg[i.dataset.ckg] = +i.value; });
    on(box, '[data-cstep]', 'click', function (b) { var p = b.dataset.cstep.split('|'), inp = box.querySelector('[data-cval="' + p[0] + '"]'); var n = Math.max(1, (+inp.value || 0) + (+p[1])); inp.value = n; cui.val[p[0]] = n; });
    on(box, '[data-chold]', 'click', function (b) { openHold(exById(b.dataset.chold), rer); });
    on(box, '[data-clog]', 'click', function (b) {
      var id = b.dataset.clog, e = exById(id), v = Math.round(+box.querySelector('[data-cval="' + id + '"]').value), kgIn = box.querySelector('[data-ckg="' + id + '"]'), kg = kgIn ? Math.max(0, Math.round(+kgIn.value * 2) / 2) : 0;
      if (!(v >= 1 && v <= 9999)) { api().toast('כמה ' + unitLbl(e.unit) + '? מספר בין 1 ל-9999', 'error'); return; }
      cui.val[id] = v; if (kgIn) cui.kg[id] = kg;
      logSet(id, v, kg);
      if (cs().restAuto !== false) startRest(e.rest || (e.unit === 'sec' ? 60 : 90));
      rer();
    });
    on(box, '[data-cdel]', 'click', function (b) { c.log = c.log.filter(function (l) { return l.id !== b.dataset.cdel; }); save(); rer(); });
    on(box, '[data-cedit]', 'click', function (b) { setDialog(c.log.filter(function (l) { return l.id === b.dataset.cedit; })[0], rer); });
    on(box, '[data-cinfo]', 'click', function (b) { exInfo(b.dataset.cinfo, rer); });
    var dn = box.querySelector('#ca-done'); if (dn) dn.addEventListener('click', function () { markTrained(); rer(); });
    if (c.active) wireGuided(box, rer);
  }
  function markTrained() { var st = S(); if (st.habitLog && !((st.habitLog.train || {})[tk()])) { api().toggleHabit('train'); api().toast('✓ הרגל "אימון" סומן', 'success'); } }
  function exCard(e) {
    var b = best(e.id), lg = exLog(e.id), last = lg[lg.length - 1], sug = suggestion(e);
    var v = cui.val[e.id] != null ? cui.val[e.id] : (sug || (last ? last.val : (e.unit === 'sec' ? 30 : 10)));
    var kg = cui.kg[e.id] != null ? cui.kg[e.id] : (last ? last.kg || 0 : 0);
    var todayN = lg.filter(function (l) { return l.date === tk(); }).length, pct = e.goal ? Math.min(100, Math.round(b / e.goal * 100)) : 0;
    var hist = {}; lg.forEach(function (l) { hist[l.date] = Math.max(hist[l.date] || 0, l.val); }); var days = Object.keys(hist).sort().slice(-12);
    var mx = Math.max.apply(null, days.map(function (d) { return hist[d]; }).concat([1]));
    var step = e.unit === 'sec' ? 5 : 1;
    return '<div class="card ca-ex" data-ex="' + e.id + '"><div class="fx-row-between"><button class="ca-name" data-cinfo="' + e.id + '">' + esc(e.name) + (e.notes ? ' <span class="ca-has" title="יש תיאור">📝</span>' : '') + '</button>' + (todayN ? '<span class="fx-chip">' + todayN + ' היום</span>' : '') + '</div>' +
      '<div class="ca-meta"><span>🏆 שיא: <b class="num">' + (b ? unitLbl(e.unit, b) : '—') + '</b></span>' + (e.goal ? '<span>🎯 יעד: <b class="num">' + unitLbl(e.unit, e.goal) + '</b></span>' : '') + (sug && !todayN ? '<span class="ca-sug">📈 היום נסה: <b class="num">' + unitLbl(e.unit, sug) + '</b></span>' : '') + '</div>' +
      (e.goal ? '<div class="fn-hp ca-goal"><span style="width:' + pct + '%;background:var(--accent)"></span></div>' : '') +
      (days.length > 1 ? '<div class="ca-bars" aria-hidden="true">' + days.map(function (d) { return '<i style="height:' + Math.max(8, Math.round(hist[d] / mx * 100)) + '%"></i>'; }).join('') + '</div>' : '') +
      '<div class="ca-quick"><button class="ca-step" data-cstep="' + e.id + '|-' + step + '" aria-label="פחות">−</button><input type="number" inputmode="numeric" min="1" max="9999" value="' + v + '" data-cval="' + e.id + '" aria-label="' + unitLbl(e.unit) + '"><span class="ca-unit">' + (e.unit === 'sec' ? 'שנ׳' : 'חזרות') + '</span><button class="ca-step" data-cstep="' + e.id + '|' + step + '" aria-label="יותר">+</button>' +
        (e.weighted ? '<span class="ca-kg"><input type="number" inputmode="decimal" min="0" max="300" step="0.5" value="' + kg + '" data-ckg="' + e.id + '" aria-label="משקל נוסף בק״ג"><span class="ca-unit">ק״ג</span></span>' : '') +
        (e.unit === 'sec' ? '<button class="btn btn-ghost btn-sm" data-chold="' + e.id + '" aria-label="סטופר">⏱</button>' : '') +
        '<button class="btn btn-primary btn-sm" data-clog="' + e.id + '">' + ic('check') + 'רשום סט</button></div></div>';
  }
  function setDialog(l, after) {
    if (!l) return; var e = exById(l.exId);
    var m = U().openModal('<h3>עריכת סט · ' + esc(e ? e.name : '') + '</h3><div class="field"><label for="sd-v">' + unitLbl(e && e.unit) + '</label><input type="number" id="sd-v" inputmode="numeric" min="1" max="9999" value="' + l.val + '"></div>' +
      (e && e.weighted ? '<div class="field"><label for="sd-k">משקל נוסף (ק״ג)</label><input type="number" id="sd-k" inputmode="decimal" min="0" step="0.5" value="' + (l.kg || 0) + '"></div>' : '') +
      '<div class="field"><label for="sd-d">תאריך</label><input type="date" id="sd-d" value="' + l.date + '" max="' + tk() + '"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="sd-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="sd-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    m.querySelector('#sd-x').addEventListener('click', api().closeModal);
    m.querySelector('#sd-ok').addEventListener('click', function () {
      var v = Math.round(+m.querySelector('#sd-v').value), d = m.querySelector('#sd-d').value, kk = m.querySelector('#sd-k');
      if (!(v >= 1 && v <= 9999)) { api().toast('מספר בין 1 ל-9999', 'error'); return; }
      l.val = v; if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= tk()) l.date = d; if (kk) l.kg = Math.max(0, +kk.value || 0);
      cs().log.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at || 0) - (b.at || 0); });
      save(); api().closeModal(); after();
    });
  }

  /* ---------- guided workout ---------- */
  function routineById(id) { return cs().routines.filter(function (r) { return r.id === id; })[0]; }
  function guidedHtml() {
    var a = cs().active, r = routineById(a.rid), it = r.items[a.i], e = exById(it.exId);
    if (!e) return '';
    var total = r.items.reduce(function (s, x) { return s + x.sets; }, 0), doneN = a.done.length, pct = Math.round(doneN / total * 100);
    var v = cui.val['g:' + e.id] != null ? cui.val['g:' + e.id] : it.target, kg = cui.kg[e.id] || ((lastSession(e.id) || {}).kg || 0);
    var nextIt = a.set < it.sets ? null : r.items[a.i + 1], nextE = nextIt && exById(nextIt.exId);
    return '<div class="card fx-card-gap ca-guided"><div class="fx-row-between"><h3>▶ ' + esc(r.name) + '</h3><button class="fx-mini" id="gw-stop">סיים</button></div>' +
      '<div class="fn-hp" style="margin:6px 0 10px;"><span style="width:' + pct + '%;background:var(--accent)"></span></div>' +
      '<div class="ca-g-ex">' + catOf(e.cat)[2] + ' ' + esc(e.name) + '</div><div class="ca-g-set">סט <b class="num">' + a.set + '</b> מתוך <b class="num">' + it.sets + '</b> · יעד: <b class="num">' + unitLbl(e.unit, it.target) + '</b></div>' +
      (e.notes ? '<details class="fn-rules"><summary>איך עושים</summary>' + linkify(e.notes) + '</details>' : '') +
      '<div class="ca-quick ca-g-quick"><button class="ca-step" data-gstep="-' + (e.unit === 'sec' ? 5 : 1) + '" aria-label="פחות">−</button><input type="number" inputmode="numeric" min="1" max="9999" value="' + v + '" id="gw-v" aria-label="' + unitLbl(e.unit) + '"><button class="ca-step" data-gstep="' + (e.unit === 'sec' ? 5 : 1) + '" aria-label="יותר">+</button>' +
        (e.weighted ? '<span class="ca-kg"><input type="number" inputmode="decimal" min="0" step="0.5" value="' + kg + '" id="gw-kg" aria-label="משקל נוסף"><span class="ca-unit">ק״ג</span></span>' : '') +
        (e.unit === 'sec' ? '<button class="btn btn-ghost btn-sm" data-chold="' + e.id + '" aria-label="סטופר">⏱</button>' : '') + '</div>' +
      '<div class="fx-btn-row"><button class="btn btn-primary btn-block" id="gw-log">' + ic('check') + 'סיימתי את הסט</button></div>' +
      '<div class="fx-btn-row" style="justify-content:space-between;"><button class="fx-mini" id="gw-skip">דלג על התרגיל</button><span class="page-sub">' + (nextE ? 'הבא: ' + esc(nextE.name) : a.set < it.sets ? 'מנוחה ' + (it.rest || 90) + ' שנ׳ בין סטים' : 'תרגיל אחרון!') + '</span></div></div>';
  }
  function wireGuided(box, rer) {
    var c = cs(), a = c.active, r = routineById(a.rid), it = r.items[a.i], e = exById(it.exId);
    U().on(box, '[data-gstep]', 'click', function (b) { var inp = box.querySelector('#gw-v'); var n = Math.max(1, (+inp.value || 0) + (+b.dataset.gstep)); inp.value = n; cui.val['g:' + e.id] = n; });
    box.querySelector('#gw-v').addEventListener('input', function (ev) { cui.val['g:' + e.id] = +ev.target.value; });
    var kgI = box.querySelector('#gw-kg'); if (kgI) kgI.addEventListener('input', function () { cui.kg[e.id] = +kgI.value; });
    box.querySelector('#gw-log').addEventListener('click', function () {
      var v = Math.round(+box.querySelector('#gw-v').value), kg = kgI ? Math.max(0, +kgI.value || 0) : 0;
      if (!(v >= 1 && v <= 9999)) { api().toast('מספר בין 1 ל-9999', 'error'); return; }
      var pr = logSet(e.id, v, kg); a.done.push({ exId: e.id, val: v, kg: kg, pr: pr });
      advance(c, r, true, rer);
    });
    box.querySelector('#gw-skip').addEventListener('click', function () { a.i++; a.set = 1; if (a.i >= r.items.length) finishWorkout(rer); else { save(); stopRest(false); rer(); } });
    box.querySelector('#gw-stop').addEventListener('click', function () { if (a.done.length) finishWorkout(rer); else { c.active = null; save(); stopRest(false); rer(); } });
  }
  function advance(c, r, rest, rer) {
    var a = c.active, it = r.items[a.i];
    delete cui.val['g:' + it.exId];
    if (a.set < it.sets) a.set++; else { a.i++; a.set = 1; }
    if (a.i >= r.items.length) { finishWorkout(rer); return; }
    save();
    if (rest) startRest(it.rest || 90);
    rer();
  }
  function finishWorkout(rer) {
    var c = cs(), a = c.active; if (!a) return;
    var r = routineById(a.rid), mins = Math.max(1, Math.round((Date.now() - a.started) / 60000));
    var reps = a.done.reduce(function (s, x) { var e = exById(x.exId); return s + (e && e.unit === 'reps' ? x.val : 0); }, 0), prs = a.done.filter(function (x) { return x.pr; }).length;
    c.workouts = arr(c.workouts); c.workouts.unshift({ id: api().uid(), date: tk(), name: r ? r.name : 'אימון', sets: a.done.length, reps: reps, prs: prs, mins: mins });
    c.active = null; stopRest(false); save();
    if (a.done.length) {
      markTrained(); confetti(140);
      if (api().grantXPOnce('calisworkout:' + tk(), 20, 'fitness', { label: 'אימון מודרך' })) api().flushXP();
      var m = U().openModal('<div class="tp-show"><div class="tp-emo-big">💪</div><h3>האימון הושלם!</h3><div class="fx-mini-stats" style="justify-content:center;"><span><b class="num">' + a.done.length + '</b> סטים</span><span><b class="num">' + reps + '</b> חזרות</span><span><b class="num">' + mins + '</b> דק׳</span>' + (prs ? '<span>🏆 <b class="num">' + prs + '</b> שיאים</span>' : '') + '</div><p class="page-sub">הרגל "אימון" סומן להיום.</p></div><div class="modal-actions"><button class="btn btn-primary btn-block" id="wf-ok">' + ic('check') + 'יופי</button></div>', { noFocus: true });
      m.querySelector('#wf-ok').addEventListener('click', api().closeModal);
    }
    rer();
  }

  /* ---------- tab: routines ---------- */
  function tabRoutines(box, el) {
    var c = cs(), rer = function () { renderCalis(el); };
    box.innerHTML = '<div class="fx-row-between" style="margin-top:12px;"><h3>השגרות שלי</h3><button class="btn btn-primary btn-sm" id="rt-new">' + ic('plus') + 'שגרה חדשה</button></div>' +
      (c.routines.length ? c.routines.map(function (r) {
        return '<div class="card fx-card-gap"><div class="fx-row-between"><h3>' + esc(r.name) + '</h3><div class="fx-btn-row" style="margin:0;"><button class="btn btn-primary btn-sm" data-rgo="' + r.id + '">▶ התחל</button><button class="fx-mini" data-redit="' + r.id + '" aria-label="ערוך">' + ic('edit') + '</button></div></div>' +
          '<div class="ca-rlist">' + r.items.map(function (it, i) { var e = exById(it.exId); return '<div class="ca-ritem"><b class="num">' + (i + 1) + '.</b> ' + (e ? esc(e.name) : '?') + ' <span class="page-sub num">' + it.sets + '×' + (e && e.unit === 'sec' ? it.target + ' שנ׳' : it.target) + ' · מנוחה ' + (it.rest || 90) + ' שנ׳</span></div>'; }).join('') + '</div></div>';
      }).join('') : '<p class="page-sub">עוד אין שגרות. בנה אחת, או התחל מתבנית:</p>') +
      '<div class="card fx-card-gap"><h3>תבניות מוכנות</h3><p class="page-sub">בלחיצה נוצרת שגרה שאפשר לערוך (תרגילים שחסרים לך יתווספו).</p><div class="ca-lib">' + TEMPLATES.map(function (t, i) { return '<button class="cl-chip" data-tpl="' + i + '">' + esc(t.name) + '</button>'; }).join('') + '</div></div>' +
      '<div class="card fx-card-gap"><label class="fx-pick" style="margin:0;"><input type="checkbox" id="rt-auto"' + (c.restAuto !== false ? ' checked' : '') + '><span>להפעיל טיימר מנוחה אוטומטית אחרי כל סט (גם ברישום רגיל)</span></label></div>';
    box.querySelector('#rt-new').addEventListener('click', function () { routineDialog(null, rer); });
    box.querySelector('#rt-auto').addEventListener('change', function (ev) { c.restAuto = ev.target.checked; save(); });
    U().on(box, '[data-redit]', 'click', function (b) { routineDialog(routineById(b.dataset.redit), rer); });
    U().on(box, '[data-rgo]', 'click', function (b) { c.active = { rid: b.dataset.rgo, i: 0, set: 1, started: Date.now(), done: [] }; c.tab = 'today'; save(); rer(); });
    U().on(box, '[data-tpl]', 'click', function (b) {
      var t = TEMPLATES[+b.dataset.tpl];
      c.routines.push({ id: api().uid(), name: t.name, items: t.items.map(function (x) { return { exId: ensureEx(x[0]).id, sets: x[1], target: x[2], rest: x[3] }; }) });
      save(); api().toast('נוצרה שגרה: ' + t.name, 'success'); rer();
    });
  }
  function routineDialog(r, after) {
    var c = cs(), isEdit = !!r;
    var items = r ? r.items.map(function (x) { return Object.assign({}, x); }) : [];
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת שגרה' : 'שגרה חדשה') + '</h3><div class="field"><label for="rd-n">שם</label><input type="text" id="rd-n" maxlength="40" value="' + esc(r ? r.name : '') + '" placeholder="למשל: אימון בוקר"></div><div id="rd-items"></div>' +
      '<div class="field"><label for="rd-add">הוסף תרגיל</label><select id="rd-add"><option value="">בחר…</option>' + c.exercises.map(function (e) { return '<option value="' + e.id + '">' + esc(e.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="rd-ok">' + ic('check') + 'שמור</button>' + (isEdit ? '<button class="btn btn-ghost" id="rd-del">' + ic('trash') + '</button>' : '') + '<button class="btn btn-ghost" id="rd-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    function paint() {
      var host = m.querySelector('#rd-items');
      host.innerHTML = items.length ? items.map(function (it, i) { var e = exById(it.exId); return '<div class="ca-rd"><b>' + (e ? esc(e.name) : '?') + '</b><label>סטים <input type="number" min="1" max="20" value="' + it.sets + '" data-rds="' + i + '"></label><label>' + (e && e.unit === 'sec' ? 'שנ׳' : 'חזרות') + ' <input type="number" min="1" max="999" value="' + it.target + '" data-rdt="' + i + '"></label><label>מנוחה <input type="number" min="0" max="600" step="15" value="' + (it.rest || 90) + '" data-rdr="' + i + '"></label><span class="ca-rd-b"><button class="fx-mini" data-rdu="' + i + '" aria-label="למעלה"' + (i ? '' : ' disabled') + '>↑</button><button class="fx-mini" data-rdx="' + i + '" aria-label="הסר">×</button></span></div>'; }).join('') : '<p class="page-sub">הוסף תרגילים מהרשימה למטה.</p>';
      U().on(host, '[data-rds]', 'input', function (x) { items[+x.dataset.rds].sets = Math.max(1, Math.min(20, Math.round(+x.value) || 1)); });
      U().on(host, '[data-rdt]', 'input', function (x) { items[+x.dataset.rdt].target = Math.max(1, Math.round(+x.value) || 1); });
      U().on(host, '[data-rdr]', 'input', function (x) { items[+x.dataset.rdr].rest = Math.max(0, Math.round(+x.value) || 0); });
      U().on(host, '[data-rdu]', 'click', function (b) { var i = +b.dataset.rdu; var t = items[i]; items[i] = items[i - 1]; items[i - 1] = t; paint(); });
      U().on(host, '[data-rdx]', 'click', function (b) { items.splice(+b.dataset.rdx, 1); paint(); });
    }
    paint();
    m.querySelector('#rd-add').addEventListener('change', function (ev) { var e = exById(ev.target.value); if (!e) return; var ls = lastSession(e.id); items.push({ exId: e.id, sets: 3, target: ls ? ls.best : (e.unit === 'sec' ? 30 : 10), rest: e.unit === 'sec' ? 60 : 90 }); ev.target.value = ''; paint(); });
    m.querySelector('#rd-x').addEventListener('click', api().closeModal);
    var del = m.querySelector('#rd-del'); if (del) del.addEventListener('click', function () { api().closeModal(); api().openConfirmModal('למחוק את השגרה "' + r.name + '"? הסטים שרשמת נשארים.', function () { c.routines = c.routines.filter(function (x) { return x.id !== r.id; }); if (c.active && c.active.rid === r.id) c.active = null; save(); after(); }); });
    m.querySelector('#rd-ok').addEventListener('click', function () {
      var name = m.querySelector('#rd-n').value.trim();
      if (!name) { api().toast('תן שם לשגרה', 'error'); return; }
      if (!items.length) { api().toast('הוסף לפחות תרגיל אחד', 'error'); return; }
      if (isEdit) { r.name = name; r.items = items; } else c.routines.push({ id: api().uid(), name: name, items: items });
      save(); api().closeModal(); after();
    });
  }

  /* ---------- tab: ladders ---------- */
  function tabLadders(box, el) {
    var c = cs();
    box.innerHTML = '<div class="card fx-card-gap"><div class="fx-row-between"><h3>🪜 סולמות התקדמות</h3><span class="page-sub">מסמנים כל שלב שהשגת</span></div>' +
      LADDERS.map(function (L) { var p = obj(c.prog[L.id]), n = L.steps.filter(function (_, i) { return p[i]; }).length, nextI = L.steps.findIndex(function (_, i) { return !p[i]; }); return '<details class="cs-lesson" data-ladd="' + L.id + '"' + (cui.openLad[L.id] ? ' open' : '') + '><summary>' + esc(L.t) + ' <span class="page-sub num">' + n + '/' + L.steps.length + '</span><span class="ca-lad-bar"><i style="width:' + Math.round(n / L.steps.length * 100) + '%"></i></span></summary><div class="ca-ladder">' + L.steps.map(function (s, i) { return '<label class="fx-pick' + (p[i] ? ' done' : '') + (i === nextI ? ' next' : '') + '"><input type="checkbox" data-lad="' + L.id + '|' + i + '"' + (p[i] ? ' checked' : '') + '><span><b class="num">' + (i + 1) + '.</b> ' + esc(s) + (p[i] ? ' <span class="page-sub">· ' + U().fmtDate(p[i]) + '</span>' : i === nextI ? ' <span class="ca-next">← השלב הבא שלך</span>' : '') + '</span></label>'; }).join('') + '</div></details>'; }).join('') + '</div>';
    box.querySelectorAll('[data-ladd]').forEach(function (d) { d.addEventListener('toggle', function () { cui.openLad[d.dataset.ladd] = d.open; }); });
    U().on(box, '[data-lad]', 'change', function (i) {
      var p = i.dataset.lad.split('|'), L = c.prog[p[0]] = obj(c.prog[p[0]]);
      if (i.checked) { L[p[1]] = tk(); api().toast('🪜 שלב הושג!', 'success'); if (api().grantXPOnce('ladder:' + p[0] + ':' + p[1], 15, 'fitness', { label: 'שלב בסולם' })) api().flushXP(); confetti(60); }
      else delete L[p[1]];
      save(); renderCalis(el);
    });
  }

  /* ---------- tab: stats ---------- */
  function tabStats(box, el) {
    var c = cs(), k = tk(), perDay = {};
    c.log.forEach(function (l) { perDay[l.date] = (perDay[l.date] || 0) + 1; });
    var start = C.addDays(C.weekStartKey(k), -77), cells = '';
    for (var i = 0; i < 84; i++) { var d = C.addDays(start, i), n = perDay[d] || 0, lv = n >= 15 ? 4 : n >= 9 ? 3 : n >= 4 ? 2 : n ? 1 : 0; cells += '<span class="sp-hm l' + lv + (d === k ? ' today' : '') + (d > k ? ' fut' : '') + '" title="' + U().fmtDate(d) + ': ' + n + ' סטים"></span>'; }
    var thisW = C.weekStartKey(k), lastW = C.addDays(thisW, -7), catW = {}, catL = {};
    c.log.forEach(function (l) { var e = exById(l.exId); if (!e) return; if (l.date >= thisW) catW[e.cat] = (catW[e.cat] || 0) + 1; else if (l.date >= lastW) catL[e.cat] = (catL[e.cat] || 0) + 1; });
    var cmax = Math.max.apply(null, CATS.map(function (ct) { return Math.max(catW[ct[0]] || 0, catL[ct[0]] || 0); }).concat([1]));
    var totReps = c.log.reduce(function (s, l) { var e = exById(l.exId); return s + (e && e.unit === 'reps' ? l.val : 0); }, 0);
    var totSec = c.log.reduce(function (s, l) { var e = exById(l.exId); return s + (e && e.unit === 'sec' ? l.val : 0); }, 0);
    if (!cui.statEx || !exById(cui.statEx)) { var withLog = c.exercises.filter(function (e) { return exLog(e.id).length; }); cui.statEx = withLog.length ? withLog[0].id : null; }
    var se = cui.statEx && exById(cui.statEx);
    box.innerHTML = '<div class="fx-kpis fx-kpis-sm" style="margin-top:12px;">' + U().kpi('סה״כ סטים', '<span class="num">' + c.log.length + '</span>') + U().kpi('סה״כ חזרות', '<span class="num">' + totReps.toLocaleString('he-IL') + '</span>') + U().kpi('זמן בהחזקות', '<span class="num">' + Math.round(totSec / 60) + '</span> דק׳') + U().kpi('ימי אימון', '<span class="num">' + Object.keys(perDay).length + '</span>') + '</div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>🗓 12 השבועות האחרונים</h3><span class="page-sub">כל ריבוע = יום</span></div><div class="ca-heat" dir="ltr">' + cells + '</div></div>' +
      '<div class="card fx-card-gap"><h3>📊 סטים לפי סוג: השבוע מול שבוע שעבר</h3>' + CATS.map(function (ct) { var a = catW[ct[0]] || 0, b = catL[ct[0]] || 0; if (!a && !b) return ''; return '<div class="ca-cmp"><span>' + ct[2] + ' ' + ct[1] + '</span><div class="ca-cmp-bars"><i class="w" style="width:' + Math.round(a / cmax * 100) + '%"></i><i class="l" style="width:' + Math.round(b / cmax * 100) + '%"></i></div><b class="num">' + a + '</b><span class="page-sub num">(' + b + ')</span></div>'; }).join('') +
        (Object.keys(catW).length + Object.keys(catL).length ? '<div class="page-sub" style="font-size:11.5px;margin-top:6px;">פס כהה = השבוע, בהיר = שבוע שעבר. כדאי לאזן בין דחיפה ומשיכה.</div>' : '<p class="page-sub">עוד אין נתונים לשבועיים האחרונים.</p>') + '</div>' +
      '<div class="card fx-card-gap"><h3>📈 התקדמות לפי תרגיל</h3>' + (se ? '<div class="cl-chips">' + c.exercises.filter(function (e) { return exLog(e.id).length; }).map(function (e) { return '<button class="cl-chip' + (e.id === se.id ? ' on' : '') + '" data-sex="' + e.id + '">' + esc(e.name) + '</button>'; }).join('') + '</div>' + exChart(se) : '<p class="page-sub">רשום כמה סטים ותראה כאן גרף.</p>') + '</div>' +
      (arr(c.workouts).length ? '<div class="card fx-card-gap"><h3>🏁 אימונים מודרכים אחרונים</h3>' + c.workouts.slice(0, 8).map(function (w) { return '<div class="ca-logrow"><span>' + esc(w.name) + ' <span class="page-sub">' + U().fmtDate(w.date) + '</span></span><span class="page-sub num">' + w.sets + ' סטים · ' + w.mins + ' דק׳' + (w.prs ? ' · 🏆 ' + w.prs : '') + '</span></div>'; }).join('') + '</div>' : '');
    U().on(box, '[data-sex]', 'click', function (b) { cui.statEx = b.dataset.sex; renderCalis(el); });
  }
  function exChart(e) {
    var hist = {}; exLog(e.id).forEach(function (l) { hist[l.date] = Math.max(hist[l.date] || 0, l.val); });
    var days = Object.keys(hist).sort().slice(-20), vals = days.map(function (d) { return hist[d]; });
    var prs = exLog(e.id).filter(function (l) { return l.pr; }).slice(-5).reverse();
    var chart = '';
    if (vals.length > 1) {
      var w = 320, h = 110, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = mx - mn || 1;
      var pts = vals.map(function (v, i) { return [(i / (vals.length - 1) * (w - 20) + 10), (h - 18 - (v - mn) / rg * (h - 36))]; });
      chart = '<svg viewBox="0 0 ' + w + ' ' + h + '" class="cs-spark" style="height:120px;" role="img" aria-label="גרף ' + esc(e.name) + '"><polyline points="' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>' + pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="var(--accent)"/>' + (i === pts.length - 1 || vals[i] === mx ? '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 7).toFixed(1) + '" text-anchor="middle" font-size="10" fill="currentColor">' + vals[i] + '</text>' : ''); }).join('') + '</svg>';
    } else chart = '<p class="page-sub">צריך לפחות 2 ימי אימון בתרגיל הזה בשביל גרף.</p>';
    var first = vals[0], lastV = vals[vals.length - 1];
    return chart + (vals.length > 1 ? '<div class="page-sub">מ-<b class="num">' + unitLbl(e.unit, first) + '</b> ל-<b class="num">' + unitLbl(e.unit, lastV) + '</b>' + (lastV > first ? ' · <b style="color:var(--success,#16a34a)">+' + Math.round((lastV - first) / first * 100) + '%</b>' : '') + '</div>' : '') +
      (prs.length ? '<div style="margin-top:8px;">' + prs.map(function (l) { return '<div class="ca-logrow"><span>🏆 ' + U().fmtDate(l.date) + '</span><b class="num">' + fmtSet(e, l.val, l.kg) + '</b></div>'; }).join('') + '</div>' : '');
  }
  function exDialog(e, after) {
    var c = cs(), isEdit = !!e; e = e || { name: '', cat: 'push', unit: 'reps', goal: '', notes: '' };
    var cat = e.cat, unit = e.unit, weighted = !!e.weighted;
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת תרגיל' : 'תרגיל חדש') + '</h3>' +
      '<div class="field"><label for="ce-n">שם התרגיל</label><input type="text" id="ce-n" maxlength="40" value="' + esc(e.name) + '" placeholder="למשל: מתח רחב"></div>' +
      '<div class="field"><label>סוג</label><div class="cl-chips">' + CATS.map(function (ct) { return '<button type="button" class="cl-chip' + (ct[0] === cat ? ' on' : '') + '" data-ccat="' + ct[0] + '">' + ct[2] + ' ' + ct[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>מודדים ב</label><div class="cl-chips"><button type="button" class="cl-chip' + (unit === 'reps' ? ' on' : '') + '" data-cunit="reps">🔁 חזרות</button><button type="button" class="cl-chip' + (unit === 'sec' ? ' on' : '') + '" data-cunit="sec">⏱ שניות (החזקה)</button></div></div>' +
      '<label class="fx-pick"><input type="checkbox" id="ce-w"' + (weighted ? ' checked' : '') + '><span>🏋️ עם משקל נוסף (חגורה, אפוד, משקולת)</span></label>' +
      '<div class="field"><label for="ce-g">יעד (לא חובה)</label><input type="number" id="ce-g" inputmode="numeric" min="1" max="9999" value="' + (e.goal || '') + '" placeholder="למשל 15"></div>' +
      '<div class="field"><label for="ce-d">תיאור, טכניקה, קישור לסרטון (לא חובה)</label><textarea id="ce-d" rows="4" placeholder="למשל: אחיזה רחבה, שכמות למטה, לעלות עד שהסנטר מעל המוט">' + esc(e.notes || '') + '</textarea></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="ce-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="ce-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-ccat]', 'click', function (b) { cat = b.dataset.ccat; m.querySelectorAll('[data-ccat]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    U().on(m, '[data-cunit]', 'click', function (b) { unit = b.dataset.cunit; m.querySelectorAll('[data-cunit]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#ce-x').addEventListener('click', api().closeModal);
    m.querySelector('#ce-ok').addEventListener('click', function () {
      var name = m.querySelector('#ce-n').value.trim(), g = Math.round(+m.querySelector('#ce-g').value) || null;
      if (!name) { api().toast('כתוב שם לתרגיל', 'error'); return; }
      e.name = name; e.cat = cat; e.unit = unit; e.goal = g; e.weighted = m.querySelector('#ce-w').checked; e.notes = m.querySelector('#ce-d').value.trim();
      if (!isEdit) { e.id = api().uid(); c.exercises.push(e); }
      save(); api().closeModal(); after();
    });
  }
  function exInfo(id, after) {
    var c = cs(), e = c.exercises.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    var lg = exLog(id).slice().reverse();
    var m = U().openModal('<h3>' + catOf(e.cat)[2] + ' ' + esc(e.name) + '</h3>' + (e.notes ? '<div class="cl-letter">' + linkify(e.notes) + '</div>' : '<p class="page-sub">אין תיאור. אפשר להוסיף בעריכה.</p>') +
      '<div class="fx-mini-stats"><span>🏆 שיא <b class="num">' + (best(id) ? unitLbl(e.unit, best(id)) : '—') + '</b></span><span><b class="num">' + lg.length + '</b> סטים בסך הכל</span></div>' +
      (lg.length ? '<div class="ca-hist">' + lg.slice(0, 40).map(function (l) { return '<div class="ca-logrow"><span class="page-sub">' + U().fmtDate(l.date) + '</span><b class="num">' + fmtSet(e, l.val, l.kg) + '</b>' + (l.pr ? '<span class="ca-pr">🏆</span>' : '') + '</div>'; }).join('') + '</div>' : '') +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="ci-edit">' + ic('edit') + 'ערוך</button><button class="btn btn-ghost" id="ci-del">' + ic('trash') + 'מחק</button><button class="btn btn-ghost" id="ci-x" aria-label="סגור">' + ic('x') + '</button></div>');
    m.querySelector('#ci-x').addEventListener('click', api().closeModal);
    m.querySelector('#ci-edit').addEventListener('click', function () { api().closeModal(); exDialog(e, after); });
    m.querySelector('#ci-del').addEventListener('click', function () {
      api().closeModal();
      api().openConfirmModal('למחוק את "' + e.name + '"? ' + (lg.length ? 'ההיסטוריה (' + lg.length + ' סטים) תימחק גם היא.' : ''), function () { c.exercises = c.exercises.filter(function (x) { return x.id !== id; }); c.log = c.log.filter(function (l) { return l.exId !== id; }); save(); after(); });
    });
  }

  /* =====================================================================
     טיפים לגוף
     ===================================================================== */
  var SUGGEST = ['שינה', 'עור', 'שיער', 'יציבה', 'נשימה', 'כושר', 'תזונה', 'שתייה', 'אנרגיה', 'התאוששות', 'פנים', 'שיניים'];
  var EMOJIS = ['💡', '😴', '🧴', '💇', '🧍', '🌬', '💪', '🥗', '💧', '⚡', '🧊', '😁', '🧠', '❤️', '🔥', '⭐'];
  function bt() { var st = S(); st.bodyTips = obj(st.bodyTips); var b = st.bodyTips; b.tips = arr(b.tips); return b; }
  var tui = { q: '', cat: '' };
  function cats() { var m = {}; bt().tips.forEach(function (t) { if (t.cat) m[t.cat] = (m[t.cat] || 0) + 1; }); return m; }
  function renderTips(el) {
    var b = bt(), cm = cats(), q = tui.q.trim().toLowerCase();
    if (tui.cat && !cm[tui.cat]) tui.cat = '';
    var list = b.tips.filter(function (t) { return (!tui.cat || t.cat === tui.cat) && (!q || (t.title + ' ' + t.body + ' ' + (t.cat || '')).toLowerCase().indexOf(q) >= 0); })
      .sort(function (a, b2) { return (b2.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b2.updated || 0) - (a.updated || 0); });
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">טיפים לגוף</h2><p class="page-sub">הטיפים שלך, בנושאים שאתה מחליט. שומרים מה שעובד לך במקום אחד</p></div><button class="btn btn-primary" id="tp-add">' + ic('plus') + 'טיפ חדש</button></div>' +
      (b.tips.length ? '<div class="tp-bar"><div class="fx-search">' + ic('search') + '<input type="search" id="tp-q" placeholder="חיפוש בטיפים" value="' + esc(tui.q) + '"></div><button class="btn btn-ghost btn-sm" id="tp-rand">🎲 טיפ אקראי</button></div>' +
        '<div class="cl-chips tp-cats"><button class="cl-chip' + (!tui.cat ? ' on' : '') + '" data-tcat="">הכל <span class="num">' + b.tips.length + '</span></button>' + Object.keys(cm).sort().map(function (k) { return '<button class="cl-chip' + (tui.cat === k ? ' on' : '') + '" data-tcat="' + esc(k) + '">' + esc(k) + ' <span class="num">' + cm[k] + '</span></button>'; }).join('') + '</div>' +
        (list.length ? '<div class="tp-grid">' + list.map(tipCard).join('') + '</div>' : '<p class="page-sub" style="margin-top:12px;">לא נמצאו טיפים.</p>')
        : '<div class="card fx-card-gap"><h3>💡 המקום לטיפים שלך</h3><p class="page-sub">כל דבר שלמדת על הגוף שלך ושווה לזכור: מה עוזר לך להירדם, איך לשבת נכון, מה עושה לעור טוב, תרגיל נשימה שעובד. אתה מחליט על הנושאים.</p><button class="btn btn-primary" id="tp-add2">' + ic('plus') + 'הטיפ הראשון</button></div>');
    var a = el.querySelector('#tp-add'); a.addEventListener('click', function () { tipDialog(null, function () { renderTips(el); }); });
    var a2 = el.querySelector('#tp-add2'); if (a2) a2.addEventListener('click', function () { a.click(); });
    var qi = el.querySelector('#tp-q'); if (qi) qi.addEventListener('input', U().debounce(function () { tui.q = qi.value; renderTips(el); var n = el.querySelector('#tp-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250));
    U().on(el, '[data-tcat]', 'click', function (x) { tui.cat = x.dataset.tcat; renderTips(el); });
    var r = el.querySelector('#tp-rand'); if (r) r.addEventListener('click', function () { var t = b.tips[Math.floor(Math.random() * b.tips.length)]; showTip(t); });
    U().on(el, '[data-tpin]', 'click', function (x) { var t = find(x.dataset.tpin); t.pinned = !t.pinned; save(); renderTips(el); });
    U().on(el, '[data-tedit]', 'click', function (x) { tipDialog(find(x.dataset.tedit), function () { renderTips(el); }); });
    U().on(el, '[data-tdel]', 'click', function (x) { var t = find(x.dataset.tdel); api().openConfirmModal('למחוק את הטיפ "' + t.title + '"?', function () { b.tips = b.tips.filter(function (y) { return y.id !== t.id; }); save(); renderTips(el); }); });
    U().on(el, '[data-tmore]', 'click', function (x) { x.closest('.tp-card').classList.toggle('open'); x.textContent = x.closest('.tp-card').classList.contains('open') ? 'פחות' : 'עוד…'; });
  }
  function find(id) { return bt().tips.filter(function (t) { return t.id === id; })[0]; }
  function tipCard(t) {
    var long = (t.body || '').length > 220 || (t.body || '').split('\n').length > 5;
    return '<div class="card tp-card' + (t.pinned ? ' pinned' : '') + '"><div class="tp-head"><span class="tp-emo">' + (t.emoji || '💡') + '</span><div style="flex:1;min-width:0;"><b>' + esc(t.title) + '</b>' + (t.cat ? '<div><span class="fx-chip">' + esc(t.cat) + '</span></div>' : '') + '</div>' +
      '<button class="fx-mini' + (t.pinned ? ' on' : '') + '" data-tpin="' + t.id + '" aria-label="' + (t.pinned ? 'בטל נעיצה' : 'נעץ') + '" aria-pressed="' + !!t.pinned + '">📌</button></div>' +
      (t.body ? '<div class="tp-body">' + linkify(t.body) + '</div>' + (long ? '<button class="fx-mini tp-more" data-tmore>עוד…</button>' : '') : '') +
      '<div class="tp-actions"><button class="fx-mini" data-tedit="' + t.id + '">' + ic('edit') + 'ערוך</button><button class="fx-mini" data-tdel="' + t.id + '">' + ic('trash') + 'מחק</button></div></div>';
  }
  function showTip(t) {
    if (!t) return;
    var m = U().openModal('<div class="tp-show"><div class="tp-emo-big">' + (t.emoji || '💡') + '</div><h3>' + esc(t.title) + '</h3>' + (t.cat ? '<span class="fx-chip">' + esc(t.cat) + '</span>' : '') + (t.body ? '<div class="cl-letter" style="text-align:start;">' + linkify(t.body) + '</div>' : '') + '</div><div class="modal-actions"><button class="btn btn-primary btn-block" id="ts-ok">' + ic('check') + 'סגור</button></div>', { noFocus: true });
    m.querySelector('#ts-ok').addEventListener('click', api().closeModal);
  }
  function tipDialog(t, after) {
    var b = bt(), isEdit = !!t; t = t || { title: '', body: '', cat: tui.cat || '', emoji: '💡' };
    var emo = t.emoji || '💡', all = Object.keys(cats()).concat(SUGGEST).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת טיפ' : 'טיפ חדש') + '</h3>' +
      '<div class="field"><label for="te-t">כותרת</label><input type="text" id="te-t" maxlength="80" value="' + esc(t.title) + '" placeholder="למשל: להירדם מהר יותר"></div>' +
      '<div class="field"><label for="te-b">הטיפ</label><textarea id="te-b" rows="5" placeholder="מה עושים, למה זה עובד, קישור למקור…">' + esc(t.body) + '</textarea></div>' +
      '<div class="field"><label for="te-c">נושא (אתה מחליט)</label><input type="text" id="te-c" maxlength="30" value="' + esc(t.cat || '') + '" placeholder="למשל: שינה"><div class="cl-chips" style="margin-top:6px;">' + all.slice(0, 14).map(function (x) { return '<button type="button" class="cl-chip" data-tsug="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>אייקון</label><div class="tp-emos">' + EMOJIS.map(function (e) { return '<button type="button" class="tp-emo-b' + (e === emo ? ' on' : '') + '" data-temo="' + e + '">' + e + '</button>'; }).join('') + '</div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="te-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="te-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-tsug]', 'click', function (x) { m.querySelector('#te-c').value = x.dataset.tsug; });
    U().on(m, '[data-temo]', 'click', function (x) { emo = x.dataset.temo; m.querySelectorAll('[data-temo]').forEach(function (y) { y.classList.toggle('on', y === x); }); });
    m.querySelector('#te-x').addEventListener('click', api().closeModal);
    m.querySelector('#te-ok').addEventListener('click', function () {
      var title = m.querySelector('#te-t').value.trim();
      if (!title) { api().toast('כתוב כותרת לטיפ', 'error'); return; }
      t.title = title; t.body = m.querySelector('#te-b').value.trim(); t.cat = m.querySelector('#te-c').value.trim(); t.emoji = emo; t.updated = Date.now();
      if (!isEdit) { t.id = api().uid(); t.created = Date.now(); b.tips.push(t); if (api().grantXPOnce('tip:' + t.id, 3, 'note', { label: 'טיפ' })) api().flushXP(); }
      save(); api().closeModal(); after();
    });
  }

  F.modules.push({ id: 'calisthenics', label: 'קליסטניקס', icon: 'calis', group: 'body', nav: true, render: renderCalis });
  F.modules.push({ id: 'bodytips', label: 'טיפים לגוף', icon: 'bulb', group: 'body', nav: true, render: renderTips });
  F.icons.calis = '<circle cx="12" cy="4.5" r="2"/><path d="M4 9h16M12 9v6l-3 6M12 15l3 6"/>';
  F.icons.bulb = '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>';
  F.widgets.bodytip = {
    label: 'טיפ היום (גוף)',
    html: function () {
      var tips = bt().tips; if (!tips.length) return '<div class="card fx-row-between"><div><h3>💡 טיפ היום</h3><div class="page-sub">עוד אין טיפים. הוסף בעמוד "טיפים לגוף"</div></div><button class="btn btn-ghost btn-sm" data-tipgo="bodytips">לעמוד</button></div>';
      var pool = tips.filter(function (t) { return t.pinned; }); if (!pool.length) pool = tips;
      var k = tk(), h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
      var t = pool[h % pool.length];
      return '<div class="card"><div class="fx-row-between"><h3>' + (t.emoji || '💡') + ' טיפ היום</h3><button class="btn btn-ghost btn-sm" data-tipgo="bodytips">הכל</button></div><b>' + esc(t.title) + '</b>' + (t.body ? '<div class="page-sub tp-clamp">' + linkify(t.body) + '</div>' : '') + '</div>';
    },
    wire: function (n) { U().on(n, '[data-tipgo]', 'click', function () { api().showPanel('bodytips'); }); }
  };
})();
