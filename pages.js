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
    var c = st.calis; c.exercises = arr(c.exercises); c.log = arr(c.log); c.prog = obj(c.prog);
    return c;
  }
  function unitLbl(u, n) { return u === 'sec' ? (n != null ? n + ' שנ׳' : 'שניות') : (n != null ? n + ' חזרות' : 'חזרות'); }
  function exLog(id) { return cs().log.filter(function (l) { return l.exId === id; }); }
  function best(id) { return exLog(id).reduce(function (m, l) { return Math.max(m, l.val); }, 0); }
  function daysTrained() { var d = {}; cs().log.forEach(function (l) { d[l.date] = 1; }); return d; }
  function calStreak() { var d = daysTrained(), k = tk(), n = 0; if (!d[k]) k = C.addDays(k, -1); while (d[k]) { n++; k = C.addDays(k, -1); } return n; }
  var cui = { val: {}, openLad: {} };
  function renderCalis(el) {
    var c = cs(), k = tk(), todayLog = c.log.filter(function (l) { return l.date === k; });
    var weekStart = C.addDays(k, -6), week = c.log.filter(function (l) { return l.date >= weekStart; });
    var byCat = {}; c.exercises.forEach(function (e) { (byCat[e.cat] = byCat[e.cat] || []).push(e); });
    var cards = CATS.filter(function (ct) { return byCat[ct[0]]; }).map(function (ct) {
      return '<h3 class="ca-cat">' + ct[2] + ' ' + ct[1] + '</h3><div class="ca-grid">' + byCat[ct[0]].map(exCard).join('') + '</div>';
    }).join('');
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">קליסטניקס</h2><p class="page-sub">התרגילים שלך עם משקל גוף: רושמים סטים, רואים שיאים ומתקדמים בסקילס</p></div><button class="btn btn-primary" id="ca-add">' + ic('plus') + 'תרגיל חדש</button></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('סטים היום', '<span class="num">' + todayLog.length + '</span>') + U().kpi('השבוע', '<span class="num">' + week.length + '</span> סטים') + U().kpi('רצף אימונים', '<span class="num">' + calStreak() + '</span> ימים') + U().kpi('תרגילים', '<span class="num">' + c.exercises.length + '</span>') + '</div>' +
      (c.exercises.length ? cards : '<div class="card fx-card-gap"><h3>בוא נתחיל</h3><p class="page-sub">הוסף את התרגילים שאתה עושה. אפשר לכתוב שם משלך, או לבחור מהרשימה:</p><div class="ca-lib">' + LIB.map(function (x, i) { return '<button class="cl-chip" data-lib="' + i + '">' + catOf(x[1])[2] + ' ' + x[0] + '</button>'; }).join('') + '</div></div>') +
      (todayLog.length ? '<div class="card fx-card-gap"><div class="fx-row-between"><h3>רשמת היום</h3><span class="page-sub">' + todayLog.length + ' סטים</span></div>' + todayLog.slice().reverse().map(function (l) { var e = c.exercises.filter(function (x) { return x.id === l.exId; })[0]; return '<div class="ca-logrow"><span>' + (e ? esc(e.name) : '?') + '</span><b class="num">' + unitLbl(e && e.unit, l.val) + '</b>' + (l.pr ? '<span class="ca-pr">🏆 שיא</span>' : '') + '<button class="fx-mini" data-cdel="' + l.id + '" aria-label="מחק סט">×</button></div>'; }).join('') + '</div>' : '') +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>🪜 סולמות התקדמות</h3><span class="page-sub">מסמנים כל שלב שהשגת</span></div>' +
        LADDERS.map(function (L) { var p = obj(c.prog[L.id]), n = L.steps.filter(function (_, i) { return p[i]; }).length; return '<details class="cs-lesson" data-ladd="' + L.id + '"' + (cui.openLad[L.id] ? ' open' : '') + '><summary>' + esc(L.t) + ' <span class="page-sub num">' + n + '/' + L.steps.length + '</span></summary><div class="ca-ladder">' + L.steps.map(function (s, i) { return '<label class="fx-pick' + (p[i] ? ' done' : '') + '"><input type="checkbox" data-lad="' + L.id + '|' + i + '"' + (p[i] ? ' checked' : '') + '><span><b class="num">' + (i + 1) + '.</b> ' + esc(s) + (p[i] ? ' <span class="page-sub">· ' + U().fmtDate(p[i]) + '</span>' : '') + '</span></label>'; }).join('') + '</div></details>'; }).join('') + '</div>' +
      (c.exercises.length ? '<div class="card fx-card-gap"><h3>הוספה מהירה מהרשימה</h3><div class="ca-lib">' + LIB.filter(function (x) { return !c.exercises.some(function (e) { return e.name === x[0]; }); }).map(function (x) { return '<button class="cl-chip" data-lib="' + LIB.indexOf(x) + '">' + catOf(x[1])[2] + ' ' + x[0] + '</button>'; }).join('') + '</div></div>' : '');
    wireCalis(el);
  }
  function exCard(e) {
    var b = best(e.id), lg = exLog(e.id), last = lg[lg.length - 1], v = cui.val[e.id] != null ? cui.val[e.id] : (last ? last.val : (e.unit === 'sec' ? 30 : 10));
    var todayN = lg.filter(function (l) { return l.date === tk(); }).length, pct = e.goal ? Math.min(100, Math.round(b / e.goal * 100)) : 0;
    var hist = {}; lg.forEach(function (l) { hist[l.date] = Math.max(hist[l.date] || 0, l.val); }); var days = Object.keys(hist).sort().slice(-12);
    var mx = Math.max.apply(null, days.map(function (d) { return hist[d]; }).concat([1]));
    return '<div class="card ca-ex" data-ex="' + e.id + '"><div class="fx-row-between"><button class="ca-name" data-cinfo="' + e.id + '">' + esc(e.name) + (e.notes ? ' <span class="ca-has" title="יש תיאור">📝</span>' : '') + '</button>' + (todayN ? '<span class="fx-chip">' + todayN + ' היום</span>' : '') + '</div>' +
      '<div class="ca-meta"><span>🏆 שיא: <b class="num">' + (b ? unitLbl(e.unit, b) : '—') + '</b></span>' + (e.goal ? '<span>🎯 יעד: <b class="num">' + unitLbl(e.unit, e.goal) + '</b></span>' : '') + '</div>' +
      (e.goal ? '<div class="fn-hp ca-goal"><span style="width:' + pct + '%;background:var(--accent)"></span></div>' : '') +
      (days.length > 1 ? '<div class="ca-bars" aria-hidden="true">' + days.map(function (d) { return '<i style="height:' + Math.max(8, Math.round(hist[d] / mx * 100)) + '%"></i>'; }).join('') + '</div>' : '') +
      '<div class="ca-quick"><button class="ca-step" data-cstep="' + e.id + '|-' + (e.unit === 'sec' ? 5 : 1) + '" aria-label="פחות">−</button><input type="number" inputmode="numeric" min="1" max="9999" value="' + v + '" data-cval="' + e.id + '" aria-label="' + unitLbl(e.unit) + '"><span class="ca-unit">' + (e.unit === 'sec' ? 'שנ׳' : 'חזרות') + '</span><button class="ca-step" data-cstep="' + e.id + '|' + (e.unit === 'sec' ? 5 : 1) + '" aria-label="יותר">+</button><button class="btn btn-primary btn-sm" data-clog="' + e.id + '">' + ic('check') + 'רשום סט</button></div></div>';
  }
  function wireCalis(el) {
    var c = cs(), on = U().on;
    el.querySelector('#ca-add').addEventListener('click', function () { exDialog(null, function () { renderCalis(el); }); });
    on(el, '[data-lib]', 'click', function (b) { var x = LIB[+b.dataset.lib]; if (c.exercises.some(function (e) { return e.name === x[0]; })) return; c.exercises.push({ id: api().uid(), name: x[0], cat: x[1], unit: x[2], goal: x[3], notes: '' }); save(); api().toast('נוסף: ' + x[0], 'success'); renderCalis(el); });
    on(el, '[data-cval]', 'input', function (i) { cui.val[i.dataset.cval] = +i.value; });
    on(el, '[data-cstep]', 'click', function (b) { var p = b.dataset.cstep.split('|'), inp = el.querySelector('[data-cval="' + p[0] + '"]'); var n = Math.max(1, (+inp.value || 0) + (+p[1])); inp.value = n; cui.val[p[0]] = n; });
    on(el, '[data-clog]', 'click', function (b) {
      var id = b.dataset.clog, e = c.exercises.filter(function (x) { return x.id === id; })[0], v = Math.round(+el.querySelector('[data-cval="' + id + '"]').value);
      if (!(v >= 1 && v <= 9999)) { api().toast('כמה ' + unitLbl(e.unit) + '? מספר בין 1 ל-9999', 'error'); return; }
      var prev = best(id), pr = prev > 0 && v > prev;
      c.log.push({ id: api().uid(), exId: id, val: v, date: tk(), at: Date.now(), pr: pr });
      cui.val[id] = v; save();
      if (pr) { confetti(80); api().toast('🏆 שיא חדש ב' + e.name + ': ' + unitLbl(e.unit, v) + '!', 'success'); api().grantXPOnce('calispr:' + id + ':' + v, 5, 'fitness', { label: 'שיא קליסטניקס' }); }
      else api().toast('נרשם: ' + unitLbl(e.unit, v), 'success');
      if (e.goal && v >= e.goal && prev < e.goal) { confetti(120); api().toast('🎯 הגעת ליעד ב' + e.name + '!', 'success'); }
      api().grantXPOnce('calis:' + tk(), 10, 'fitness', { label: 'אימון קליסטניקס' }); api().flushXP();
      renderCalis(el);
    });
    on(el, '[data-cdel]', 'click', function (b) { c.log = c.log.filter(function (l) { return l.id !== b.dataset.cdel; }); save(); renderCalis(el); });
    on(el, '[data-cinfo]', 'click', function (b) { exInfo(b.dataset.cinfo, function () { renderCalis(el); }); });
    el.querySelectorAll('[data-ladd]').forEach(function (d) { d.addEventListener('toggle', function () { cui.openLad[d.dataset.ladd] = d.open; }); });
    on(el, '[data-lad]', 'change', function (i) {
      var p = i.dataset.lad.split('|'), L = c.prog[p[0]] = obj(c.prog[p[0]]);
      if (i.checked) { L[p[1]] = tk(); api().toast('🪜 שלב הושג!', 'success'); if (api().grantXPOnce('ladder:' + p[0] + ':' + p[1], 15, 'fitness', { label: 'שלב בסולם' })) api().flushXP(); confetti(60); }
      else delete L[p[1]];
      save(); renderCalis(el);
    });
  }
  function exDialog(e, after) {
    var c = cs(), isEdit = !!e; e = e || { name: '', cat: 'push', unit: 'reps', goal: '', notes: '' };
    var cat = e.cat, unit = e.unit;
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת תרגיל' : 'תרגיל חדש') + '</h3>' +
      '<div class="field"><label for="ce-n">שם התרגיל</label><input type="text" id="ce-n" maxlength="40" value="' + esc(e.name) + '" placeholder="למשל: מתח רחב"></div>' +
      '<div class="field"><label>סוג</label><div class="cl-chips">' + CATS.map(function (ct) { return '<button type="button" class="cl-chip' + (ct[0] === cat ? ' on' : '') + '" data-ccat="' + ct[0] + '">' + ct[2] + ' ' + ct[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>מודדים ב</label><div class="cl-chips"><button type="button" class="cl-chip' + (unit === 'reps' ? ' on' : '') + '" data-cunit="reps">🔁 חזרות</button><button type="button" class="cl-chip' + (unit === 'sec' ? ' on' : '') + '" data-cunit="sec">⏱ שניות (החזקה)</button></div></div>' +
      '<div class="field"><label for="ce-g">יעד (לא חובה)</label><input type="number" id="ce-g" inputmode="numeric" min="1" max="9999" value="' + (e.goal || '') + '" placeholder="למשל 15"></div>' +
      '<div class="field"><label for="ce-d">תיאור, טכניקה, קישור לסרטון (לא חובה)</label><textarea id="ce-d" rows="4" placeholder="למשל: אחיזה רחבה, שכמות למטה, לעלות עד שהסנטר מעל המוט">' + esc(e.notes || '') + '</textarea></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="ce-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="ce-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-ccat]', 'click', function (b) { cat = b.dataset.ccat; m.querySelectorAll('[data-ccat]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    U().on(m, '[data-cunit]', 'click', function (b) { unit = b.dataset.cunit; m.querySelectorAll('[data-cunit]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#ce-x').addEventListener('click', api().closeModal);
    m.querySelector('#ce-ok').addEventListener('click', function () {
      var name = m.querySelector('#ce-n').value.trim(), g = Math.round(+m.querySelector('#ce-g').value) || null;
      if (!name) { api().toast('כתוב שם לתרגיל', 'error'); return; }
      e.name = name; e.cat = cat; e.unit = unit; e.goal = g; e.notes = m.querySelector('#ce-d').value.trim();
      if (!isEdit) { e.id = api().uid(); c.exercises.push(e); }
      save(); api().closeModal(); after();
    });
  }
  function exInfo(id, after) {
    var c = cs(), e = c.exercises.filter(function (x) { return x.id === id; })[0]; if (!e) return;
    var lg = exLog(id).slice().reverse();
    var m = U().openModal('<h3>' + catOf(e.cat)[2] + ' ' + esc(e.name) + '</h3>' + (e.notes ? '<div class="cl-letter">' + linkify(e.notes) + '</div>' : '<p class="page-sub">אין תיאור. אפשר להוסיף בעריכה.</p>') +
      '<div class="fx-mini-stats"><span>🏆 שיא <b class="num">' + (best(id) ? unitLbl(e.unit, best(id)) : '—') + '</b></span><span><b class="num">' + lg.length + '</b> סטים בסך הכל</span></div>' +
      (lg.length ? '<div class="ca-hist">' + lg.slice(0, 40).map(function (l) { return '<div class="ca-logrow"><span class="page-sub">' + U().fmtDate(l.date) + '</span><b class="num">' + unitLbl(e.unit, l.val) + '</b>' + (l.pr ? '<span class="ca-pr">🏆</span>' : '') + '</div>'; }).join('') + '</div>' : '') +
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
