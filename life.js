/* Maslul life pages:
   - "שינה": nightly sleep log, averages, consistency, sleep debt, 14-night chart, tips
   - "קריאה": books (reading / want / finished), page progress, yearly goal, pages-per-day streak
   - "יומן": one entry per day with a rotating prompt, gratitude, mood; search and "on this day"
   Each one also ticks the matching built-in habit (sleep / read) when it's earned. */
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
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function t2m(t) { var p = String(t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function m2t(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return U().pad(Math.floor(m / 60)) + ':' + U().pad(m % 60); }
  function confetti(n) { if (F.cool) F.cool.confetti(n); }
  function markHabit(id) { var st = S(); if (!((st.habitLog || {})[id] || {})[tk()]) { api().toggleHabit(id); return true; } return false; }
  function hrs(m) { return (m / 60).toFixed(1); }
  var FACES = ['😫', '😕', '😐', '🙂', '😴'];
  function askNumber(title, value, max, cb) {
    var m = U().openModal('<h3>' + esc(title) + '</h3><div class="field"><input type="number" id="an-v" inputmode="numeric" min="0" max="' + max + '" value="' + (value || '') + '" style="font-size:22px;text-align:center;"></div><div class="modal-actions"><button class="btn btn-primary btn-block" id="an-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="an-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    var inp = m.querySelector('#an-v'); setTimeout(function () { inp.focus(); inp.select(); }, 50);
    var ok = function () { var v = Math.round(+inp.value); if (!(v >= 0 && v <= max)) { api().toast('מספר בין 0 ל-' + max, 'error'); return; } api().closeModal(); cb(v); };
    m.querySelector('#an-ok').addEventListener('click', ok); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') ok(); });
    m.querySelector('#an-x').addEventListener('click', api().closeModal);
  }

  /* =================== sleep =================== */
  function sl() { var st = S(); st.sleepLog = obj(st.sleepLog); var s = st.sleepLog; s.nights = obj(s.nights); s.goal = s.goal || 9; return s; }
  // a night is keyed by the date you WOKE UP on
  function nightMins(n) { var b = t2m(n.bed), w = t2m(n.wake); var d = w - b; if (d <= 0) d += 1440; return d; }
  function lastN(n) { var s = sl(), out = []; for (var i = 0; i < n; i++) { var k = C.addDays(tk(), -i); if (s.nights[k]) out.push({ k: k, n: s.nights[k], m: nightMins(s.nights[k]) }); } return out; }
  function bedMinsNorm(t) { var m = t2m(t); return m < 12 * 60 ? m + 1440 : m; } // 00:30 counts as after 23:00
  function scheduledSleep() { try { var l = api().schedule.todayTasks().filter(function (t) { return /לישון|שינה/.test(t.title); })[0]; return l ? l.time : null; } catch (e) { return null; } }
  function defaultsForToday() {
    var s = sl(), last = lastN(14)[0];
    var bed = last ? last.n.bed : (scheduledSleep() || '22:00');
    var wake = last ? last.n.wake : '06:30';
    try { var first = api().schedule.todayTasks()[0]; if (first && !last) wake = first.time; } catch (e) {}
    return { bed: bed, wake: wake };
  }
  function renderSleep(el) {
    var s = sl(), today = s.nights[tk()], d = today || defaultsForToday(), w7 = lastN(7), w30 = lastN(30), goalM = s.goal * 60;
    var avg = function (L) { return L.length ? L.reduce(function (a, x) { return a + x.m; }, 0) / L.length : 0; };
    var avg7 = avg(w7), debt = w7.reduce(function (a, x) { return a + Math.max(0, goalM - x.m); }, 0);
    var beds = w30.map(function (x) { return bedMinsNorm(x.n.bed); }), meanBed = beds.length ? beds.reduce(function (a, b) { return a + b; }, 0) / beds.length : 0;
    var sd = beds.length > 1 ? Math.sqrt(beds.reduce(function (a, b) { return a + Math.pow(b - meanBed, 2); }, 0) / beds.length) : 0;
    var q7 = w7.filter(function (x) { return x.n.q; }), avgQ = q7.length ? q7.reduce(function (a, x) { return a + x.n.q; }, 0) / q7.length : 0;
    var bars = ''; for (var i = 13; i >= 0; i--) { var k = C.addDays(tk(), -i), n = s.nights[k], m = n ? nightMins(n) : 0, h = Math.min(100, Math.round(m / (11 * 60) * 100)); bars += '<div class="sl-bar' + (n ? (m >= goalM - 15 ? ' ok' : m >= goalM - 90 ? ' mid' : ' low') : ' none') + '" title="' + U().fmtDate(k) + (n ? ': ' + hrs(m) + ' ש׳' : '') + '"><i style="height:' + (n ? Math.max(6, h) : 4) + '%"></i><span>' + C.parseKey(k).getDate() + '</span></div>'; }
    var goalLine = Math.round(goalM / (11 * 60) * 100);
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">שינה</h2><p class="page-sub">שינה טובה היא הבסיס לכל השאר: אימונים, למידה ומצב רוח</p></div></div>' +
      '<div class="card sl-log"><h3>' + (today ? '✓ רשמת את הלילה' : '🌙 איך ישנת הלילה?') + '</h3>' +
        '<div class="sl-times"><label>הלכתי לישון<input type="time" id="sl-bed" value="' + d.bed + '"></label><label>קמתי<input type="time" id="sl-wake" value="' + d.wake + '"></label><div class="sl-dur"><b class="num" id="sl-durv">' + hrs(nightMins(d)) + '</b><span>שעות</span></div></div>' +
        '<div class="sl-q"><span class="page-sub">איכות:</span>' + FACES.map(function (f, i) { return '<button class="sl-face' + ((today && today.q === i + 1) ? ' on' : '') + '" data-slq="' + (i + 1) + '" aria-label="איכות ' + (i + 1) + '">' + f + '</button>'; }).join('') + '</div>' +
        '<input type="text" id="sl-note" maxlength="80" placeholder="הערה (לא חובה): התעוררתי בלילה, חלום, מסך לפני השינה…" value="' + esc((today && today.note) || '') + '">' +
        '<button class="btn btn-primary btn-block" id="sl-save">' + ic('check') + (today ? 'עדכן' : 'שמור את הלילה') + '</button></div>' +
      '<div class="fx-kpis fx-kpis-sm fx-card-gap">' + U().kpi('ממוצע 7 לילות', w7.length ? '<span class="num">' + hrs(avg7) + '</span> ש׳' : '—', 'יעד ' + s.goal + ' ש׳') + U().kpi('חוב שינה השבוע', w7.length ? '<span class="num">' + hrs(debt) + '</span> ש׳' : '—') + U().kpi('שעת שינה ממוצעת', beds.length ? '<span class="num" dir="ltr">' + m2t(meanBed) + '</span>' : '—', beds.length > 2 ? 'סטייה ±' + Math.round(sd) + ' דק׳' : '') + U().kpi('איכות', avgQ ? FACES[Math.round(avgQ) - 1] + ' <span class="num">' + avgQ.toFixed(1) + '</span>' : '—') + '</div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>14 הלילות האחרונים</h3><label class="page-sub">יעד <select id="sl-goal">' + [7, 7.5, 8, 8.5, 9, 9.5, 10].map(function (g) { return '<option value="' + g + '"' + (g === s.goal ? ' selected' : '') + '>' + g + ' ש׳</option>'; }).join('') + '</select></label></div>' +
        '<div class="sl-chart" dir="ltr"><div class="sl-goal" style="bottom:' + goalLine + '%"></div>' + bars + '</div>' +
        '<div class="page-sub sl-insight">' + sleepInsight(w7, w30, avg7, sd, goalM) + '</div></div>' +
      '<div class="card fx-card-gap"><h3>💡 מה באמת עוזר</h3><ul class="fx-steps">' +
        '<li><b>אותה שעה כל יום</b>, גם בסופ״ש. העקביות חשובה יותר מכמה שעות "השלמה".</li><li><b>אור בוקר</b>: 5-10 דקות בחוץ אחרי שקמים מכוונות את השעון הפנימי.</li><li><b>מסכים</b>: חצי שעה לפני השינה בלי טלפון, או לפחות במצב לילה ובהירות נמוכה.</li><li><b>קפאין</b> (קולה, אנרגיה, קפה) לא אחרי 14:00.</li><li><b>אימון</b> עוזר לישון, אבל לא בשעה וחצי שלפני השינה.</li><li>לגיל ההתבגרות ממליצים על <b>8-10 שעות</b>.</li></ul></div>' +
      (w30.length ? '<div class="card fx-card-gap"><h3>היסטוריה</h3>' + w30.slice(0, 14).map(function (x) { return '<div class="ca-logrow"><span>' + U().fmtDate(x.k) + '</span><span class="num" dir="ltr">' + x.n.bed + '–' + x.n.wake + '</span><b class="num">' + hrs(x.m) + ' ש׳</b><span>' + (x.n.q ? FACES[x.n.q - 1] : '') + '</span><button class="fx-mini" data-sldel="' + x.k + '" aria-label="מחק לילה">×</button></div>'; }).join('') + '</div>' : '');
    var q = today ? today.q : 0;
    var upd = function () { el.querySelector('#sl-durv').textContent = hrs(nightMins({ bed: el.querySelector('#sl-bed').value || '22:00', wake: el.querySelector('#sl-wake').value || '06:00' })); };
    el.querySelector('#sl-bed').addEventListener('input', upd); el.querySelector('#sl-wake').addEventListener('input', upd);
    U().on(el, '[data-slq]', 'click', function (b) { q = +b.dataset.slq; el.querySelectorAll('[data-slq]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    el.querySelector('#sl-save').addEventListener('click', function () {
      var bed = el.querySelector('#sl-bed').value, wake = el.querySelector('#sl-wake').value;
      if (!bed || !wake) { api().toast('מלא שעת שינה ושעת קימה', 'error'); return; }
      var n = { bed: bed, wake: wake, q: q || null, note: el.querySelector('#sl-note').value.trim() }, m = nightMins(n);
      if (m < 120 || m > 16 * 60) { api().toast('יצא ' + hrs(m) + ' שעות. בדוק את השעות', 'error'); return; }
      s.nights[tk()] = n; save();
      // "שינה בזמן": went to bed no later than 15 minutes after the planned time, or slept the goal
      var plan = scheduledSleep(), onTime = plan ? bedMinsNorm(bed) <= bedMinsNorm(plan) + 15 : m >= s.goal * 60 - 15;
      var marked = onTime && markHabit('sleep');
      if (api().grantXPOnce('sleeplog:' + tk(), 5, 'health', { label: 'יומן שינה' })) api().flushXP();
      api().toast('נשמר: ' + hrs(m) + ' שעות' + (marked ? ' · הרגל "שינה בזמן" סומן ✓' : ''), 'success');
      renderSleep(el);
    });
    el.querySelector('#sl-goal').addEventListener('change', function (e) { s.goal = +e.target.value; save(); renderSleep(el); });
    U().on(el, '[data-sldel]', 'click', function (b) { api().openConfirmModal('למחוק את הרישום של ' + U().fmtDate(b.dataset.sldel) + '?', function () { delete s.nights[b.dataset.sldel]; save(); renderSleep(el); }); });
  }
  function sleepInsight(w7, w30, avg7, sd, goalM) {
    if (!w7.length) return 'רשום כמה לילות ותקבל כאן תובנות.';
    if (w7.length < 3) return 'עוד ' + (3 - w7.length) + ' לילות ותקבל תובנה ראשונה.';
    if (sd > 60) return '⏰ שעת השינה שלך זזה בהרבה (±' + Math.round(sd) + ' דק׳). לקבע שעה אחת יעזור יותר מכל טיפ אחר.';
    if (avg7 < goalM - 60) return '😴 בממוצע חסרה לך יותר משעה כל לילה. נסה ללכת לישון 20 דקות מוקדם יותר השבוע, ואז עוד 20.';
    var lowQ = w7.filter(function (x) { return x.n.q && x.n.q <= 2; });
    if (lowQ.length >= 2) return '🤔 היו כמה לילות באיכות נמוכה. בדוק בהערות מה משותף להם (מסך? אוכל מאוחר? אימון מאוחר?).';
    return '✅ שינה מסודרת השבוע. ככה ממשיכים.';
  }

  /* =================== reading =================== */
  function rd() { var st = S(); st.reading = obj(st.reading); var r = st.reading; r.books = arr(r.books); r.pages = obj(r.pages); r.goal = r.goal || 12; r.tab = r.tab || 'reading'; return r; }
  var BCOLORS = ['#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#22c55e', '#0ea5e9', '#ef4444', '#a855f7'];
  function pagesToday() { return rd().pages[tk()] || 0; }
  function readStreak() { var p = rd().pages, k = tk(), n = 0; if (!p[k]) k = C.addDays(k, -1); while (p[k]) { n++; k = C.addDays(k, -1); } return n; }
  function renderBooks(el) {
    var r = rd(), y = tk().slice(0, 4), finishedY = r.books.filter(function (b) { return b.status === 'done' && (b.finished || '').slice(0, 4) === y; }).length;
    var week = 0; for (var i = 0; i < 7; i++) week += r.pages[C.addDays(tk(), -i)] || 0;
    var list = r.books.filter(function (b) { return b.status === r.tab; });
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">קריאה</h2><p class="page-sub">הספרים שלך, כמה קראת, והיעד השנתי</p></div><button class="btn btn-primary" id="bk-add">' + ic('plus') + 'ספר</button></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('עמודים היום', '<span class="num">' + pagesToday() + '</span>', pagesToday() >= 10 ? '✓ הרגל קריאה' : 'עוד ' + (10 - pagesToday()) + ' להרגל') + U().kpi('השבוע', '<span class="num">' + week + '</span> עמ׳') + U().kpi('רצף קריאה', '<span class="num">' + readStreak() + '</span> ימים') + U().kpi('יעד ' + y, '<span class="num">' + finishedY + '/' + r.goal + '</span>', '<button class="cb-link" id="bk-goal">שנה יעד</button>') + '</div>' +
      '<div class="fn-hp" style="margin:10px 0 4px;height:10px;"><span style="width:' + Math.min(100, Math.round(finishedY / r.goal * 100)) + '%;background:var(--accent)"></span></div>' +
      '<div class="cs-tabs" role="tablist">' + [['reading', '📖 קורא עכשיו'], ['want', '🔖 רוצה לקרוא'], ['done', '✅ סיימתי']].map(function (t) { var n = r.books.filter(function (b) { return b.status === t[0]; }).length; return '<button role="tab" class="cs-tab' + (r.tab === t[0] ? ' on' : '') + '" data-bkt="' + t[0] + '">' + t[1] + ' <span class="num">' + n + '</span></button>'; }).join('') + '</div>' +
      (list.length ? '<div class="bk-grid">' + list.map(bookCard).join('') + '</div>' : '<div class="card fx-card-gap"><p class="page-sub">' + { reading: 'אין ספר בקריאה. הוסף ספר, או העבר אחד מ"רוצה לקרוא".', want: 'רשימת המשאלות ריקה. כל ספר שמישהו המליץ לך עליו, תכניס לכאן.', done: 'עוד לא סיימת ספר השנה. הראשון הוא הכי קשה 📚' }[r.tab] + '</p></div>');
    el.querySelector('#bk-add').addEventListener('click', function () { bookDialog(null, function () { renderBooks(el); }); });
    el.querySelector('#bk-goal').addEventListener('click', function () { askNumber('כמה ספרים השנה?', r.goal, 400, function (v) { if (v > 0) { r.goal = v; save(); renderBooks(el); } }); });
    U().on(el, '[data-bkt]', 'click', function (b) { r.tab = b.dataset.bkt; save(); renderBooks(el); });
    U().on(el, '[data-bkp]', 'click', function (b) { var p = b.dataset.bkp.split('|'); addPages(p[0], +p[1]); renderBooks(el); });
    U().on(el, '[data-bkset]', 'click', function (b) { var bk = find(b.dataset.bkset); askNumber('באיזה עמוד אתה עכשיו?' + (bk.total ? ' (מתוך ' + bk.total + ')' : ''), bk.page || 0, bk.total || 5000, function (n) { addPages(bk.id, n - (bk.page || 0)); renderBooks(el); }); });
    U().on(el, '[data-bkedit]', 'click', function (b) { bookDialog(find(b.dataset.bkedit), function () { renderBooks(el); }); });
    U().on(el, '[data-bkstart]', 'click', function (b) { var bk = find(b.dataset.bkstart); bk.status = 'reading'; bk.started = tk(); r.tab = 'reading'; save(); renderBooks(el); });
  }
  function find(id) { return rd().books.filter(function (b) { return b.id === id; })[0]; }
  function addPages(id, n) {
    var r = rd(), bk = find(id); if (!bk || !n) return;
    var before = bk.page || 0, after = Math.max(0, bk.total ? Math.min(bk.total, before + n) : before + n), diff = after - before;
    bk.page = after; if (diff > 0) r.pages[tk()] = (r.pages[tk()] || 0) + diff;
    save();
    if (pagesToday() >= 10 && markHabit('read')) api().toast('📖 10 עמודים היום, הרגל "קריאה" סומן ✓', 'success');
    else if (diff > 0) api().toast('+' + diff + ' עמ׳ · ' + after + (bk.total ? '/' + bk.total : ''), 'success');
    if (bk.total && after >= bk.total && bk.status !== 'done') finishBook(bk);
  }
  function finishBook(bk) {
    bk.status = 'done'; bk.finished = tk(); save(); confetti(160);
    if (api().grantXPOnce('book:' + bk.id, 50, 'learning', { label: 'סיום ספר' })) api().flushXP();
    var m = U().openModal('<div class="tp-show"><div class="tp-emo-big">🎉</div><h3>סיימת את "' + esc(bk.title) + '"!</h3><p class="page-sub">איך היה?</p><div class="sl-q" style="justify-content:center;">' + [1, 2, 3, 4, 5].map(function (n) { return '<button class="sl-face" data-bkr="' + n + '">' + '⭐'.repeat(n) + '</button>'; }).join('') + '</div><textarea id="bk-note" rows="3" placeholder="משפט אחד שאתה רוצה לזכור מהספר"></textarea></div><div class="modal-actions"><button class="btn btn-primary btn-block" id="bk-fin">' + ic('check') + 'שמור</button></div>', { noFocus: true });
    U().on(m, '[data-bkr]', 'click', function (b) { bk.rating = +b.dataset.bkr; m.querySelectorAll('[data-bkr]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    m.querySelector('#bk-fin').addEventListener('click', function () { bk.note = m.querySelector('#bk-note').value.trim(); save(); api().closeModal(); api().rerender(); });
  }
  function bookCard(b) {
    var pct = b.total ? Math.round((b.page || 0) / b.total * 100) : 0;
    return '<div class="card bk-card"><div class="bk-cover" style="background:' + (b.color || BCOLORS[0]) + '">' + esc((b.title || '?').trim().charAt(0)) + '</div><div class="bk-body"><b>' + esc(b.title) + '</b>' + (b.author ? '<div class="page-sub">' + esc(b.author) + '</div>' : '') +
      (b.status === 'reading' ? '<div class="fn-hp" style="height:8px;margin:8px 0 4px;"><span style="width:' + pct + '%;background:' + (b.color || 'var(--accent)') + '"></span></div><div class="page-sub num">עמוד ' + (b.page || 0) + (b.total ? ' מתוך ' + b.total + ' · ' + pct + '%' : '') + '</div>' +
        '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" data-bkp="' + b.id + '|10">+10 עמ׳</button><button class="btn btn-ghost btn-sm" data-bkp="' + b.id + '|25">+25</button><button class="btn btn-ghost btn-sm" data-bkset="' + b.id + '">עמוד…</button></div>'
        : b.status === 'want' ? '<div class="fx-btn-row"><button class="btn btn-primary btn-sm" data-bkstart="' + b.id + '">📖 התחל לקרוא</button></div>'
        : '<div class="page-sub">' + (b.rating ? '⭐'.repeat(b.rating) + ' · ' : '') + 'סיימת ' + U().fmtDate(b.finished) + '</div>' + (b.note ? '<div class="bk-note">"' + esc(b.note) + '"</div>' : '')) +
      '</div><button class="fx-mini bk-edit" data-bkedit="' + b.id + '" aria-label="ערוך">' + ic('edit') + '</button></div>';
  }
  function bookDialog(b, after) {
    var r = rd(), isEdit = !!b; b = b || { title: '', author: '', total: '', status: r.tab === 'done' ? 'reading' : r.tab, color: BCOLORS[r.books.length % BCOLORS.length] };
    var status = b.status, color = b.color;
    var m = U().openModal('<h3>' + (isEdit ? 'עריכת ספר' : 'ספר חדש') + '</h3><div class="field"><label for="bd-t">שם הספר</label><input type="text" id="bd-t" maxlength="80" value="' + esc(b.title) + '"></div><div class="field"><label for="bd-a">סופר (לא חובה)</label><input type="text" id="bd-a" maxlength="60" value="' + esc(b.author || '') + '"></div>' +
      '<div class="field"><label for="bd-n">כמה עמודים יש בספר?</label><input type="number" id="bd-n" inputmode="numeric" min="1" max="5000" value="' + (b.total || '') + '"></div>' +
      '<div class="field"><label>סטטוס</label><div class="cl-chips">' + [['reading', '📖 קורא'], ['want', '🔖 רוצה לקרוא'], ['done', '✅ סיימתי']].map(function (s) { return '<button type="button" class="cl-chip' + (s[0] === status ? ' on' : '') + '" data-bds="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>צבע</label><div class="tp-emos">' + BCOLORS.map(function (c) { return '<button type="button" class="tp-emo-b' + (c === color ? ' on' : '') + '" data-bdc="' + c + '" style="background:' + c + '" aria-label="צבע"></button>'; }).join('') + '</div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="bd-ok">' + ic('check') + 'שמור</button>' + (isEdit ? '<button class="btn btn-ghost" id="bd-del" aria-label="מחק">' + ic('trash') + '</button>' : '') + '<button class="btn btn-ghost" id="bd-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    U().on(m, '[data-bds]', 'click', function (x) { status = x.dataset.bds; m.querySelectorAll('[data-bds]').forEach(function (y) { y.classList.toggle('on', y === x); }); });
    U().on(m, '[data-bdc]', 'click', function (x) { color = x.dataset.bdc; m.querySelectorAll('[data-bdc]').forEach(function (y) { y.classList.toggle('on', y === x); }); });
    m.querySelector('#bd-x').addEventListener('click', api().closeModal);
    var del = m.querySelector('#bd-del'); if (del) del.addEventListener('click', function () { api().closeModal(); api().openConfirmModal('למחוק את "' + b.title + '"?', function () { r.books = r.books.filter(function (x) { return x.id !== b.id; }); save(); after(); }); });
    m.querySelector('#bd-ok').addEventListener('click', function () {
      var t = m.querySelector('#bd-t').value.trim(); if (!t) { api().toast('כתוב את שם הספר', 'error'); return; }
      b.title = t; b.author = m.querySelector('#bd-a').value.trim(); b.total = Math.round(+m.querySelector('#bd-n').value) || null; b.color = color;
      var becameDone = status === 'done' && b.status !== 'done';
      b.status = status; if (status === 'reading' && !b.started) b.started = tk(); if (status === 'done' && !b.finished) b.finished = tk();
      if (!isEdit) { b.id = api().uid(); b.page = 0; r.books.push(b); }
      r.tab = status; save(); api().closeModal();
      if (becameDone && isEdit) { b.status = 'reading'; finishBook(b); } else after();
    });
  }

  /* =================== journal =================== */
  var PROMPTS = ['מה היה הרגע הכי טוב היום?', 'במה הצלחת היום, אפילו בקטן?', 'מה למדת היום?', 'מה היה קשה, ואיך התמודדת?', 'על מי אתה גאה היום ולמה?', 'מה היית עושה אחרת אם היית מתחיל את היום מחדש?', 'מה גרם לך לחייך היום?', 'איזה דבר אחד אתה רוצה לעשות מחר?', 'מה הפתיע אותך היום?', 'אם היום היה פרק בסרט, איך היו קוראים לו?', 'מה עשית היום בשביל הגוף שלך?', 'מה עשית היום בשביל מישהו אחר?', 'איזו מחשבה חזרה אליך היום?', 'מה אתה מחכה לו השבוע?'];
  function jr() { var st = S(); st.journal = obj(st.journal); return st.journal; }
  function promptFor(k) { var h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return PROMPTS[h % PROMPTS.length]; }
  function jStreak() { var j = jr(), k = tk(), n = 0; if (!(j[k] && j[k].text)) k = C.addDays(k, -1); while (j[k] && (j[k].text || (j[k].grat || []).some(Boolean))) { n++; k = C.addDays(k, -1); } return n; }
  var jui = { q: '', open: null };
  function renderJournal(el) {
    var j = jr(), k = tk(), e = j[k] || {}, grat = e.grat || ['', '', ''], mood = ((S().reviews || {})['day:' + k] || {}).mood || 0;
    var past = Object.keys(j).filter(function (x) { return x !== k && j[x] && (j[x].text || (j[x].grat || []).some(Boolean)); }).sort().reverse();
    var q = jui.q.trim();
    var shown = q ? past.filter(function (x) { return (j[x].text + ' ' + (j[x].grat || []).join(' ')).indexOf(q) >= 0; }) : past.slice(0, 20);
    var memK = [7, 30, 365].map(function (n) { return C.addDays(k, -n); }).filter(function (x) { return j[x] && j[x].text; })[0];
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">יומן</h2><p class="page-sub">כמה שורות בערב. עוזר לזכור, להבין את עצמך, ולראות כמה התקדמת</p></div></div>' +
      '<div class="fx-kpis fx-kpis-sm">' + U().kpi('רצף כתיבה', '<span class="num">' + jStreak() + '</span> ימים') + U().kpi('סה״כ ימים', '<span class="num">' + (past.length + (e.text ? 1 : 0)) + '</span>') + '</div>' +
      (memK ? '<div class="card fx-card-gap jr-mem"><div class="page-sub">📅 ביום הזה, לפני ' + Math.round((C.parseKey(k) - C.parseKey(memK)) / 86400000) + ' ימים</div><div>' + esc(j[memK].text).slice(0, 240) + (j[memK].text.length > 240 ? '…' : '') + '</div></div>' : '') +
      '<div class="card fx-card-gap jr-today"><div class="fx-row-between"><h3>' + new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }) + '</h3><span class="page-sub" id="jr-saved"></span></div>' +
        '<div class="jr-prompt">✍️ ' + esc(promptFor(k)) + '</div>' +
        '<textarea id="jr-text" rows="6" placeholder="תכתוב חופשי, אין נכון ולא נכון…">' + esc(e.text || '') + '</textarea>' +
        '<div class="jr-grat"><b>🙏 3 דברים שאני מודה עליהם היום</b>' + [0, 1, 2].map(function (i) { return '<input type="text" maxlength="100" data-jg="' + i + '" value="' + esc(grat[i] || '') + '" placeholder="' + (i + 1) + '.">'; }).join('') + '</div>' +
        '<div class="sl-q"><span class="page-sub">מצב רוח:</span>' + ['😞', '😕', '😐', '🙂', '😄'].map(function (f, i) { return '<button class="sl-face' + (mood === i + 1 ? ' on' : '') + '" data-jm="' + (i + 1) + '" aria-label="מצב רוח ' + (i + 1) + '">' + f + '</button>'; }).join('') + '</div></div>' +
      '<div class="card fx-card-gap"><div class="fx-row-between"><h3>ימים קודמים</h3></div><div class="fx-search" style="margin:8px 0;">' + ic('search') + '<input type="search" id="jr-q" placeholder="חיפוש ביומן" value="' + esc(jui.q) + '"></div>' +
        (shown.length ? shown.map(function (x) { var en = j[x], open = jui.open === x; return '<div class="jr-past' + (open ? ' open' : '') + '"><button class="jr-past-h" data-jo="' + x + '"><b>' + C.parseKey(x).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'short' }) + '</b><span class="page-sub">' + esc((en.text || (en.grat || []).filter(Boolean).join(' · ')).slice(0, 70)) + '</span></button>' + (open ? '<div class="jr-past-b">' + esc(en.text || '').replace(/\n/g, '<br>') + ((en.grat || []).some(Boolean) ? '<div class="page-sub" style="margin-top:6px;">🙏 ' + en.grat.filter(Boolean).map(esc).join(' · ') + '</div>' : '') + '</div>' : '') + '</div>'; }).join('') : '<p class="page-sub">' + (q ? 'לא נמצא.' : 'כאן יופיעו הימים הקודמים.') + '</p>') + '</div>';
    var saveNow = U().debounce(function () {
      var cur = j[k] = j[k] || {}; cur.text = el.querySelector('#jr-text').value; cur.grat = [0, 1, 2].map(function (i) { return el.querySelector('[data-jg="' + i + '"]').value; }); cur.at = Date.now();
      save(); var s2 = el.querySelector('#jr-saved'); if (s2) s2.textContent = '✓ נשמר';
      if ((cur.text || '').trim().length >= 20 && api().grantXPOnce('journal:' + k, 10, 'review', { label: 'יומן' })) api().flushXP();
    }, 600);
    el.querySelector('#jr-text').addEventListener('input', saveNow);
    U().on(el, '[data-jg]', 'input', saveNow);
    U().on(el, '[data-jm]', 'click', function (b) { var st = S(); st.reviews = st.reviews || {}; var r = st.reviews['day:' + k] = st.reviews['day:' + k] || {}; r.mood = +b.dataset.jm; save(); el.querySelectorAll('[data-jm]').forEach(function (x) { x.classList.toggle('on', x === b); }); });
    el.querySelector('#jr-q').addEventListener('input', U().debounce(function (ev) { jui.q = ev.target.value; renderJournal(el); var n = el.querySelector('#jr-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300));
    U().on(el, '[data-jo]', 'click', function (b) { jui.open = jui.open === b.dataset.jo ? null : b.dataset.jo; renderJournal(el); });
  }

  /* =================== registration =================== */
  F.modules.push({ id: 'sleep', label: 'שינה', icon: 'moon', group: 'body', nav: true, render: renderSleep });
  F.modules.push({ id: 'reading', label: 'קריאה', icon: 'books', group: 'life', nav: true, render: renderBooks });
  F.modules.push({ id: 'journal', label: 'יומן', icon: 'pen', group: 'plan', nav: true, render: renderJournal });
  F.icons.moon = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  F.icons.books = '<path d="M4 19V5a1 1 0 0 1 1-1h4v16H5a1 1 0 0 1-1-1zM9 4h4v16H9zM14.5 4.5l3.8-1 3.2 15.5-3.8 1z"/>';
  F.icons.pen = '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>';
  F.widgets.sleepw = {
    label: 'שינה',
    html: function () { var s = sl(), t = s.nights[tk()], w = lastN(7), a = w.length ? w.reduce(function (x, y) { return x + y.m; }, 0) / w.length : 0; return '<div class="card fx-row-between"><div><h3>😴 ' + (t ? 'ישנת ' + hrs(nightMins(t)) + ' שעות' : 'איך ישנת הלילה?') + '</h3><div class="page-sub">' + (w.length ? 'ממוצע שבועי ' + hrs(a) + ' ש׳ · יעד ' + s.goal : 'רישום של 10 שניות כל בוקר') + '</div></div><button class="btn ' + (t ? 'btn-ghost' : 'btn-primary') + '" data-lgo="sleep">' + (t ? 'פרטים' : 'רשום') + '</button></div>'; },
    wire: function (n) { U().on(n, '[data-lgo]', 'click', function (b) { api().showPanel(b.dataset.lgo); }); }
  };
  F.widgets.readingw = {
    label: 'קריאה',
    html: function () { var r = rd(), b = r.books.filter(function (x) { return x.status === 'reading'; })[0]; if (!b) return ''; var pct = b.total ? Math.round((b.page || 0) / b.total * 100) : 0; return '<div class="card"><div class="fx-row-between"><h3>📖 ' + esc(b.title) + '</h3><span class="page-sub num">' + pct + '%</span></div><div class="fn-hp" style="height:8px;margin:8px 0;"><span style="width:' + pct + '%;background:' + (b.color || 'var(--accent)') + '"></span></div><div class="fx-row-between"><span class="page-sub">היום: ' + pagesToday() + ' עמ׳</span><button class="btn btn-primary btn-sm" data-rw="' + b.id + '">+10 עמ׳</button></div></div>'; },
    wire: function (n) { U().on(n, '[data-rw]', 'click', function (b) { addPages(b.dataset.rw, 10); api().rerender(); }); }
  };
  F.widgets.journalw = {
    label: 'יומן',
    html: function () { var e = jr()[tk()]; if (new Date().getHours() < 17 && !(e && e.text)) return ''; return '<div class="card fx-row-between"><div><h3>📓 ' + (e && e.text ? 'כתבת ביומן היום ✓' : 'כמה שורות ליומן?') + '</h3><div class="page-sub">' + esc(promptFor(tk())) + '</div></div><button class="btn ' + (e && e.text ? 'btn-ghost' : 'btn-primary') + '" data-jgo>' + (e && e.text ? 'פתח' : 'כתוב') + '</button></div>'; },
    wire: function (n) { U().on(n, '[data-jgo]', 'click', function () { api().showPanel('journal'); }); }
  };
  F.life = { nightMins: nightMins, addPages: addPages, promptFor: promptFor, sleepLast: lastN };
})();
