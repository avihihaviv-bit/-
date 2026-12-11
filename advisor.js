/* Maslul daily advisor ("יועץ יומי"), rebuilt.
   A free, on-device advisor: it reads your real schedule, habits, goals, exams and workouts,
   answers in plain Hebrew, and every suggestion is a button that actually does it
   (add / move / remove an activity, plan tomorrow, open the right screen).
   It is rule-based, not a language model: it is honest about that and about what it didn't understand. */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function SC() { return api().schedule; }
  function save() { api().save(); }
  function esc(x) { return U().esc(x); }
  function ic(n) { return U().ic(n); }
  function tk() { return U().todayKey(); }
  function t2m(t) { var p = String(t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function m2t(m) { m = Math.max(0, Math.min(1439, Math.round(m))); return U().pad(Math.floor(m / 60)) + ':' + U().pad(m % 60); }
  function nowMin() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function dur(m) { return m >= 60 ? (Math.floor(m / 60) + (m % 60 ? ':' + U().pad(m % 60) : '') + ' ש׳') : m + ' דק׳'; }
  var SLEEP_RE = /לישון|שינה/;
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

  /* ================= data readers ================= */
  function today() { return SC().todayTasks(); }
  function dateOffset(n) { var d = SC().todayDate(); d.setDate(d.getDate() + n); return d; }
  function tomorrowItems() {
    var d = dateOffset(1), key = SC().dkey(d), st = S();
    if (st.tasksByDate[key]) return st.tasksByDate[key].slice().sort(function (a, b) { return a.time.localeCompare(b.time); });
    var t = SC().templates()[SC().keyForDate(d)]; return t ? t.items.slice().sort(function (a, b) { return a.time.localeCompare(b.time); }) : [];
  }
  function gaps(min) { try { return (SC().freeGaps(min || 20) || []).slice(); } catch (e) { return []; } }
  function habitsPending() {
    var st = S(), k = tk();
    return (st.customHabits || []).filter(function (h) { return h.freq !== 'weekly' && !h.archived; })
      .filter(function (h) { try { return !C.habitDoneOn(h, st.habitLog || {}, st.habitValues || {}, k); } catch (e) { return false; } });
  }
  function exams() {
    var list = ((S().learning || {}).exams || []).filter(function (e) { return e.date && e.date >= tk(); });
    list.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return list.map(function (e) { return { title: e.title, date: e.date, days: Math.round((C.parseKey(e.date) - C.parseKey(tk())) / 86400000) }; });
  }
  function goalStep() {
    var found = null;
    (S().goals || []).some(function (g) { var st = (g.milestones || []).filter(function (m) { return !m.done; })[0]; if (st && api().goalProgress(g) < 100) { found = { goal: g, step: st }; return true; } return false; });
    return found;
  }
  function workoutDays(n) {
    var st = S(), since = C.addDays(tk(), -(n - 1)), days = {};
    ((st.fitness || {}).sessions || []).forEach(function (s) { if (s.date >= since) days[s.date] = 1; });
    (st.workoutLog || []).forEach(function (s) { if (s.date >= since) days[s.date] = 1; });
    ((st.calis || {}).log || []).forEach(function (s) { if (s.date >= since) days[s.date] = 1; });
    Object.keys((st.habitLog || {}).train || {}).forEach(function (d) { if (d >= since && st.habitLog.train[d]) days[d] = 1; });
    return Object.keys(days).length;
  }
  function sleepInfo() {
    var tl = today(), sl = tl.filter(function (t) { return SLEEP_RE.test(t.title); })[0];
    var tm = tomorrowItems(), wake = tm.filter(function (t) { return !SLEEP_RE.test(t.title); })[0];
    if (!sl || !wake) return null;
    var mins = (24 * 60 - t2m(sl.time)) + t2m(wake.time);
    return { sleep: sl, wakeTime: wake.time, wakeTitle: wake.title, hours: mins / 60 };
  }
  function load() {
    var tl = today(), planned = 0;
    tl.forEach(function (t, i) { var nx = tl[i + 1]; if (nx && !SLEEP_RE.test(t.title)) { var d = t2m(nx.time) - t2m(t.time); if (d > 0 && d < 600) planned += d; } });
    var level = tl.length > 24 || planned > 15 * 60 ? 'עמוס' : tl.length < 8 ? 'קליל' : 'מאוזן';
    return { count: tl.length, planned: planned, level: level, done: tl.filter(function (t) { return t.done; }).length };
  }
  function findActivity(q) {
    var words = norm(q).split(' ').filter(function (w) { return w.length > 1 && !STOP[w]; });
    var best = null, bestScore = 0;
    today().forEach(function (t) { var title = norm(t.title), sc = 0; words.forEach(function (w) { if (title.indexOf(w) >= 0) sc += w.length; }); if (sc > bestScore) { bestScore = sc; best = t; } });
    return bestScore >= 2 ? best : null;
  }
  var STOP = {}; 'את של על אל עם ב ל ה מ ו תזיז תדחה תוסיף תקבע תבטל תוריד הזז דחה לבטל להוריד להזיז לדחות אני רוצה בבקשה היום מחר עכשיו שעה דקות דק ל-'.split(' ').forEach(function (w) { STOP[w] = 1; });
  function norm(s) { return String(s || '').replace(/[֑-ׇ]/g, '').replace(/(\d)\.(\d{2})/g, '$1:$2').replace(/[?!.,"'״׳;()]/g, ' ').replace(/:(?!\d)|(^|[^\d]):/g, '$1 ').replace(/\s+/g, ' ').trim(); }
  function guessCat(text) {
    if (/אימון|כושר|ריצ|איגרוף|חד"?כ|קרדיו|ספורט|אתלטיקה|כדור|קליסטניקס|שכיבות|מתח/.test(text)) return 'fitness';
    if (/למיד|ללמוד|שיעור|לימוד|אתר|קוד|מבחן|שפה|שיעורי|פסיכולוגיה|תכנות/.test(text)) return 'learning';
    if (/אוכל|ארוח|לאכול|מים|בריאות|לבשל/.test(text)) return 'health';
    if (/פסנתר|תחביב|ציור|גיטרה|מוזיק|שחמט/.test(text)) return 'hobby';
    if (/חבר|מפגש|יציאה|משפחה|סבא|סבתא/.test(text)) return 'social';
    return 'personal';
  }
  function parseTime(q) {
    var m = q.match(/(\d{1,2})[:.](\d{2})/); if (m && +m[1] < 24 && +m[2] < 60) return U().pad(+m[1]) + ':' + m[2];
    m = q.match(/(?:ב-?|בשעה\s*|ל-?)(\d{1,2})(?!\d|\s*(?:דק|דקות|שעות|ש׳))/); if (m && +m[1] < 24) { var h = +m[1]; if (h <= 7 && /ערב|לילה|אחה"?צ|אחר הצהריים/.test(q)) h += 12; if (h >= 1 && h <= 6 && !/בוקר/.test(q)) h += 12; return U().pad(h) + ':00'; }
    return null;
  }
  function parseMinutes(q) {
    var m = q.match(/(\d{1,3})\s*(?:דק|דקות|דק׳)/); if (m) return +m[1];
    if (/חצי שעה/.test(q)) return 30; if (/רבע שעה/.test(q)) return 15; if (/שעה וחצי/.test(q)) return 90; if (/שעתיים/.test(q)) return 120;
    m = q.match(/(\d)\s*שעות/); if (m) return +m[1] * 60; if (/(^|\s)שעה(\s|$)|שעה פנויה|שעה אחת/.test(q)) return 60;
    return null;
  }
  function titleFrom(q, time) {
    var t = q.replace(/(?:בשעה\s*|ב-?\s*|ל-?\s*)?\d{1,2}[:.]\d{2}/g, ' ').replace(/(?:בשעה\s*|ב-?)\d{1,2}/g, ' ')
      .replace(/^(?:אני\s+)?(?:רוצה\s+)?(?:ש)?(?:תוסיף|תקבע|להוסיף|לקבוע|תכניס|תשים|הוסף|קבע)\s*(?:לי\s*)?/, '')
      .replace(/(^|\s)(היום|מחר|בבקשה|בערב|בבוקר|בצהריים|ללוח|לשגרה|לי)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return t ? t.charAt(0) + t.slice(1) : 'פעילות חדשה';
  }
  function suggestFor(minutes) {
    var hp = habitsPending(), ex = exams()[0], gs = goalStep(), wk = workoutDays(7), out = [];
    if (ex && ex.days <= 10) out.push({ title: 'למידה למבחן: ' + ex.title, cat: 'learning', why: 'המבחן בעוד ' + ex.days + ' ימים' });
    if (gs) out.push({ title: gs.step.title, cat: 'personal', why: 'השלב הבא ביעד "' + gs.goal.title + '"' });
    if (wk < 3 && minutes >= 30) out.push({ title: 'אימון קצר', cat: 'fitness', why: 'התאמנת ' + wk + ' ימים השבוע' });
    hp.slice(0, 2).forEach(function (h) { out.push({ title: (h.emoji ? h.emoji + ' ' : '') + h.name, cat: 'health', why: 'הרגל שעוד לא סומן היום' }); });
    if (!out.length) out.push({ title: 'זמן פנוי: קריאה, מתיחות או תחביב', cat: 'personal', why: 'הכל מסודר להיום' });
    return out;
  }

  function lifeLines() {
    var out = '';
    try { var L = F.life && F.life.sleepLast(7); if (L && L.length) out += '\n• שינה: ממוצע ' + (L.reduce(function (a, x) { return a + x.m; }, 0) / L.length / 60).toFixed(1) + ' ש׳ (' + L.length + ' לילות)'; } catch (e) {}
    try { var pg = (S().reading || {}).pages || {}, w = 0; for (var i = 0; i < 7; i++) w += pg[C.addDays(tk(), -i)] || 0; if (w) out += '\n• קריאה: ' + w + ' עמודים'; } catch (e) {}
    return out;
  }
  /* ================= actions (serializable, executed on tap) ================= */
  function act(a) {
    var st = S();
    if (a.type === 'add') {
      if (a.date === 'tomorrow') {
        var d = dateOffset(1), key = SC().dkey(d);
        if (!st.tasksByDate[key]) { var k = SC().keyForDate(d), t = SC().templates()[k]; st.tasksByDate[key] = F.planner.freshTasks(t ? t.items : []); st.dayOverride[key] = k; }
        st.tasksByDate[key].push({ id: api().uid(), time: a.time, title: a.title, category: a.category || 'personal', done: false, notes: '' });
        save(); api().toast('נוסף למחר ב-' + a.time, 'success'); return true;
      }
      var list = st.tasksByDate[tk()] || (today(), st.tasksByDate[tk()]);
      list.push({ id: api().uid(), time: a.time, title: a.title, category: a.category || 'personal', done: false, notes: '', importance: null, optional: false });
      save(); SC().render(); api().toast('נוסף ללוח ב-' + a.time, 'success'); return true;
    }
    if (a.type === 'move') { var t1 = (st.tasksByDate[tk()] || []).filter(function (x) { return x.id === a.id; })[0]; if (!t1) { api().toast('הפעילות כבר לא קיימת', 'error'); return false; } t1.time = a.time; save(); SC().render(); api().toast('"' + t1.title + '" הוזז ל-' + a.time, 'success'); return true; }
    if (a.type === 'remove') {
      var t2 = (st.tasksByDate[tk()] || []).filter(function (x) { return x.id === a.id; })[0]; if (!t2) return false;
      api().openConfirmModal('להוריד את "' + t2.title + '" מהלוח של היום? (רק היום, סוג היום לא משתנה)', function () { st.tasksByDate[tk()] = st.tasksByDate[tk()].filter(function (x) { return x.id !== a.id; }); save(); SC().render(); api().toast('הוסר מהיום', 'success'); markDone(a); renderThread(); }, { confirmLabel: 'הורד' });
      return false;
    }
    if (a.type === 'page') { api().showPanel(a.id); return true; }
    if (a.type === 'late') { api().showPanel('schedule'); setTimeout(function () { if (F.openLate) F.openLate(); }, 120); return true; }
    if (a.type === 'manager') { api().showPanel('schedule'); setTimeout(function () { if (F.planner) F.planner.openManager(); }, 120); return true; }
    if (a.type === 'tomorrow') { api().showPanel('schedule'); setTimeout(function () { if (F.planner) F.planner.pickTypeFor(1); }, 120); return true; }
    if (a.type === 'ask') { send(a.q); return false; }
    return false;
  }
  function markDone(a) { a.done = true; save(); }

  /* ================= brain ================= */
  function reply(qRaw) {
    var q = norm(qRaw), nm = nowMin(), tl = today(), L = load();
    var R = function (text, actions, chips) { return { text: text, actions: actions || [], chips: chips || [] }; };
    var addAct = function (title, time, cat, date) { return { type: 'add', title: title, time: time, category: cat, date: date, label: '+ ' + title + ' ב-' + time + (date === 'tomorrow' ? ' (מחר)' : '') }; };
    var firstGapFor = function (min) { return gaps(min).filter(function (g) { return g.minutes >= min; })[0] || null; };

    if (!q || /^(היי|הי|שלום|אהלן|מה נשמע|עזרה|help|מה אתה יודע|מה אפשר)(\s|$)/.test(q)) {
      return R('היי! אני היועץ היומי שלך. אני מסתכל על הלוח, ההרגלים, המטרות, המבחנים והאימונים שלך, ועונה לפי זה. כל הצעה שלי היא כפתור שעושה אותה בשבילך.\n\nאפשר לשאול למשל:\n• "יש לי חצי שעה פנויה"\n• "תוסיף אימון ב-20:00"\n• "תזיז את הפסנתר ל-19:30"\n• "היום עמוס מדי"\n• "מתי ללכת לישון?"\n• "איך היה השבוע?"\n• "תכנן לי את מחר"', [], ['מה עכשיו?', 'יש לי שעה פנויה', 'איך היה השבוע?']);
    }
    // late
    var lm = q.match(/מאחר(?:ת)?\s*(?:ב-?)?\s*(\d{1,3})?/);
    if (lm) return R('אין בעיה, זה קורה. בכלי "אני מאחר" כותבים בכמה דקות, והלוח של היום זז קדימה עד המנוחה הבאה (שמתקצרת), כך ששאר היום לא נהרס.', [{ type: 'late', label: '⏰ פתח "אני מאחר"' }]);
    // move
    if (/(תזיז|הזז|להזיז|תדחה|דחה|לדחות|תקדים|להקדים)/.test(q)) {
      var a = findActivity(q);
      if (!a) return R('לא מצאתי בלוח של היום פעילות שמתאימה למה שכתבת. נסה לכתוב את השם כמו שהוא מופיע בלוח, למשל "תזיז את פסנתר ל-19:30".', [{ type: 'page', id: 'schedule', label: 'פתח את הלוח' }]);
      var to = parseTime(q), by = parseMinutes(q);
      if (!to && by) to = m2t(t2m(a.time) + (/(תקדים|להקדים)/.test(q) ? -by : by));
      if (!to) return R('לאיזו שעה להזיז את "' + a.title + '" (עכשיו ב-' + a.time + ')?', [{ type: 'move', id: a.id, time: m2t(t2m(a.time) + 15), label: '+15 דק׳ (' + m2t(t2m(a.time) + 15) + ')' }, { type: 'move', id: a.id, time: m2t(t2m(a.time) + 30), label: '+30 דק׳ (' + m2t(t2m(a.time) + 30) + ')' }, { type: 'move', id: a.id, time: m2t(t2m(a.time) + 60), label: '+שעה (' + m2t(t2m(a.time) + 60) + ')' }]);
      var clash = tl.filter(function (t) { return t.id !== a.id && t.time === to; })[0];
      return R('להזיז את "' + a.title + '" מ-' + a.time + ' ל-' + to + '?' + (clash ? '\n⚠ ב-' + to + ' כבר יש "' + clash.title + '". אפשר בכל זאת, או לבחור שעה סמוכה.' : ''), [{ type: 'move', id: a.id, time: to, label: '✓ הזז ל-' + to }].concat(clash ? [{ type: 'move', id: a.id, time: m2t(t2m(to) + 15), label: 'הזז ל-' + m2t(t2m(to) + 15) }] : []));
    }
    // add
    if (/(תוסיף|תקבע|להוסיף|לקבוע|תכניס|תשים|הוסף|קבע)/.test(q)) {
      var time = parseTime(q), title = titleFrom(norm(qRaw), time), cat = guessCat(q), tomorrow = /מחר/.test(q);
      if (!time) {
        var g0 = firstGapFor(30);
        return R('באיזו שעה להוסיף את "' + title + '"?' + (g0 && !tomorrow ? ' החלון הפנוי הקרוב הוא ב-' + m2t(g0.start) + ' (' + dur(g0.minutes) + ').' : ''), g0 && !tomorrow ? [addAct(title, m2t(g0.start), cat)] : [], tomorrow ? [] : ['תוסיף ' + title + ' ב-20:00']);
      }
      var list = tomorrow ? tomorrowItems() : tl, clash2 = list.filter(function (t) { return Math.abs(t2m(t.time) - t2m(time)) < 10; })[0];
      var notes = [];
      if (cat === 'fitness') { var sl = list.filter(function (t) { return SLEEP_RE.test(t.title); })[0]; if (sl && t2m(sl.time) - t2m(time) < 90) notes.push('אימון פחות משעה וחצי לפני השינה (' + sl.time + ') יכול להקשות להירדם. אם אפשר, קצת יותר מוקדם.'); }
      if (!tomorrow && t2m(time) < nm) notes.push('השעה ' + time + ' כבר עברה היום.');
      if (clash2) {
        var alt = (tomorrow ? [] : gaps(20)).filter(function (g) { return g.start >= t2m(time) - 60; })[0];
        return R('ב-' + time + (tomorrow ? ' מחר' : '') + ' כבר יש "' + clash2.title + '" (' + clash2.time + ').' + (alt ? '\nהחלון הפנוי הקרוב: ' + m2t(alt.start) + ' (' + dur(alt.minutes) + ').' : '') + (notes.length ? '\n' + notes.join('\n') : ''),
          (alt ? [addAct(title, m2t(alt.start), cat, tomorrow ? 'tomorrow' : null)] : []).concat([addAct(title, time, cat, tomorrow ? 'tomorrow' : null)]));
      }
      return R('"' + title + '" ב-' + time + (tomorrow ? ' מחר' : '') + ' לא מתנגש עם שום דבר. ' + (notes.length ? '\n' + notes.join('\n') : 'נראה מצוין.'), [addAct(title, time, cat, tomorrow ? 'tomorrow' : null)]);
    }
    // remove / busy
    if (/(עמוס|לחוץ|יותר מדי|מה להוריד|מה כדאי להוריד|תבטל|תוריד|לבטל|להוריד|אין לי זמן)/.test(q)) {
      var target = /(תבטל|תוריד|לבטל|להוריד)/.test(q) ? findActivity(q) : null;
      if (target) return R('להוריד את "' + target.title + '" (' + target.time + ') מהלוח של היום? זה רק להיום, סוג היום לא משתנה.', [{ type: 'remove', id: target.id, label: '🗑 הורד מהיום' }, { type: 'move', id: target.id, time: m2t(t2m(target.time) + 60), label: 'או: דחה בשעה' }]);
      var up = tl.filter(function (t) { return !t.done && t2m(t.time) > nm && !SLEEP_RE.test(t.title); });
      var cand = up.filter(function (t) { return t.optional; }).concat(up.filter(function (t) { return !t.optional && /hobby|social|personal/.test(t.category) && !/אוכל|ארוח|מקלחת|שירותים|תפילין/.test(t.title); })).slice(0, 3);
      return R('יש לך היום ' + L.count + ' פעילויות (' + dur(L.planned) + ' מתוכננות), ' + (L.level === 'עמוס' ? 'זה באמת יום עמוס.' : 'זה לא חריג, אבל אפשר לפנות אוויר.') + (cand.length ? '\nהכי בטוח לוותר היום על אחד מאלה, בלי לפגוע בלימודים, כושר ושינה:' : '\nלא מצאתי משהו שבטוח לוותר עליו. אפשר לקצר משהו ב-10-15 דקות במקום לבטל.'),
        cand.map(function (t) { return { type: 'remove', id: t.id, label: '🗑 ' + t.title + ' (' + t.time + ')' }; }), ['איך לא להתעייף?']);
    }
    // tired / motivation
    if (/(עייף|עייפה|אין לי כוח|מותש|גמור|חלש)/.test(q)) {
      var fit = tl.filter(function (t) { return t.category === 'fitness' && !t.done && t2m(t.time) > nm; })[0];
      var sl2 = tl.filter(function (t) { return SLEEP_RE.test(t.title); })[0], si = sleepInfo();
      var acts = [];
      if (fit) acts.push({ type: 'move', id: fit.id, time: m2t(t2m(fit.time) + 30), label: 'דחה את "' + fit.title + '" בחצי שעה' });
      if (sl2) acts.push({ type: 'move', id: sl2.id, time: m2t(t2m(sl2.time) - 30), label: '😴 ללכת לישון ב-' + m2t(t2m(sl2.time) - 30) });
      var gp = firstGapFor(20); if (gp) acts.push(addAct('מנוחה קצרה (20 דק׳)', m2t(gp.start), 'personal'));
      return R('עייפות היא מידע אמיתי, לא חולשה. ' + (si ? 'הלילה מתוכננות לך בערך ' + si.hours.toFixed(1) + ' שעות שינה' + (si.hours < 8 ? ', וזה פחות ממה שגוף צעיר צריך (8-10).' : '.') : '') + '\nמה שהכי עוזר עכשיו: מים, 10 דקות אוויר או מנוחה, ו' + (fit ? 'באימון "' + fit.title + '" לרדת בעצימות במקום לוותר עליו.' : 'להקדים קצת את השינה.'), acts);
    }
    if (/(מוטיבציה|מבואס|קשה לי|לא בא לי|דחיינות|תקוע)/.test(q)) {
      var nx = tl.filter(function (t) { return !t.done && t2m(t.time) >= nm - 30; })[0];
      return R('זה בסדר לא להרגיש מוטיבציה. מוטיבציה מגיעה אחרי שמתחילים, לא לפני.\nהטריק: לבחור צעד של 2 דקות בלבד. ' + (nx ? 'למשל להתחיל את "' + nx.title + '" רק ל-2 דקות, ואם בא לך להמשיך, ממשיכים.' : 'למשל לסדר את השולחן או לשתות כוס מים.') + '\nוכל יום שסימנת בו משהו נספר ברצף שלך.', [{ type: 'page', id: 'focus', label: '🎯 טיימר ריכוז' }, { type: 'page', id: 'dashboard', label: '🎡 גלגל "מה עכשיו?"' }]);
    }
    // sleep
    if (/(לישון|שינה|אשן|להירדם|מתי לקום|לקום)/.test(q)) {
      var si2 = sleepInfo();
      if (!si2) return R('לא מצאתי בלוח פעילות "ללכת לישון" היום או פעילות ראשונה מחר, אז קשה לי לחשב. כדאי להוסיף "ללכת לישון" לשגרה.', [addAct('ללכת לישון', '22:00', 'personal')]);
      var need = 9, target2 = m2t(t2m(si2.wakeTime) - need * 60 + 1440);
      return R('מחר הפעילות הראשונה שלך היא "' + si2.wakeTitle + '" ב-' + si2.wakeTime + '. אם תלך לישון ב-' + si2.sleep.time + ', תישן בערך ' + si2.hours.toFixed(1) + ' שעות.\n' + (si2.hours >= 8.5 ? 'זה מצוין ✓' : si2.hours >= 7.5 ? 'סביר, אבל לגיל שלך 8.5-9 שעות זה אידיאלי.' : 'זה מעט מדי. לגיל שלך מומלץ 8.5-9 שעות כדי להתאושש מאימונים וללמוד טוב.') + '\nבשביל 9 שעות: לישון ב-' + target2 + '. וחצי שעה לפני: בלי מסכים.', si2.hours < 8.5 ? [{ type: 'move', id: si2.sleep.id, time: target2, label: '😴 קבע שינה ל-' + target2 }, { type: 'move', id: si2.sleep.id, time: m2t(t2m(si2.sleep.time) - 30), label: 'או חצי שעה מוקדם יותר (' + m2t(t2m(si2.sleep.time) - 30) + ')' }] : []);
    }
    // tomorrow
    if (/(מחר|תכנן|לתכנן)/.test(q)) {
      var d1 = dateOffset(1), tkey = SC().keyForDate(d1), items = tomorrowItems(), ex = exams().filter(function (e) { return e.days <= 2; });
      var first = items.filter(function (t) { return !SLEEP_RE.test(t.title); })[0];
      return R('מחר (יום ' + DAYS[d1.getDay()] + ') הוא "' + (SC().templates()[tkey] || {}).label + '" עם ' + items.length + ' פעילויות' + (first ? ', מתחיל ב-' + first.time + ' ב"' + first.title + '"' : '') + '.' + (ex.length ? '\n📚 שים לב: מבחן ב"' + ex[0].title + '" ' + (ex[0].days <= 1 ? 'מחר!' : 'בעוד יומיים') + '. כדאי להכניס חזרה היום.' : '') + '\nאפשר להחליף את סוג היום של מחר, או להוסיף לו משהו ("תוסיף מחר ריצה ב-17:00").', [{ type: 'tomorrow', label: '📅 בחר סוג יום למחר' }, { type: 'manager', label: '🗂 ניהול ימים' }].concat(ex.length && firstGapFor(40) ? [addAct('חזרה למבחן: ' + ex[0].title, m2t(firstGapFor(40).start), 'learning')] : []), ['מתי ללכת לישון?']);
    }
    // exams / study
    if (/(מבחן|מבחנים|ללמוד|למידה|בחינה)/.test(q)) {
      var exs = exams();
      if (!exs.length) return R('אין לך מבחנים קרובים ברשימה. אפשר להוסיף מבחן בעמוד "למידה", ואז אני אעזור לפזר זמני למידה עד אליו.', [{ type: 'page', id: 'learning', label: '📚 לעמוד הלמידה' }]);
      var e0 = exs[0], sessions = Math.max(1, Math.min(6, e0.days)), gList = gaps(40).slice(0, 2);
      return R('המבחן הקרוב: "' + e0.title + '" ' + (e0.days === 0 ? 'היום!' : 'בעוד ' + e0.days + ' ימים') + '.' + (exs[1] ? ' (אחריו: "' + exs[1].title + '" בעוד ' + exs[1].days + ')' : '') + '\nתוכנית: ' + sessions + ' מפגשים של 40 דקות, אחד בכל יום, עם חזרה פעילה (לענות על שאלות, לא רק לקרוא), והמפגש האחרון ערב לפני: חזרה קלה ושינה טובה.', gList.map(function (g) { return addAct('למידה: ' + e0.title, m2t(g.start), 'learning'); }).concat(gList.length ? [] : [addAct('למידה: ' + e0.title, '19:00', 'learning', 'tomorrow'), { type: 'page', id: 'learning', label: '📚 לעמוד הלמידה' }]));
    }
    // week / progress
    if (/(שבוע|סיכום|התקדמות|איך היה|איך אני|סטטיסטיקה)/.test(q)) {
      var st = S(), daysDone = 0, daysTot = 0, rt = 0, rtDone = 0;
      for (var i = 0; i < 7; i++) {
        var k = C.addDays(tk(), -i), list2 = st.tasksByDate[k]; if (list2 && list2.length) { daysTot++; rt += list2.length; rtDone += list2.filter(function (t) { return t.done; }).length; if (list2.filter(function (t) { return t.done; }).length / list2.length >= .6) daysDone++; }
      }
      var hs = (st.customHabits || []).filter(function (h) { return h.freq !== 'weekly'; }), hDone = 0, hTot = hs.length * 7;
      hs.forEach(function (h) { for (var j = 0; j < 7; j++) { try { if (C.habitDoneOn(h, st.habitLog || {}, st.habitValues || {}, C.addDays(tk(), -j))) hDone++; } catch (e) {} } });
      var fm = 0; for (var j2 = 0; j2 < 7; j2++) { try { fm += C.focusMinutes(st, C.addDays(tk(), -j2)) || 0; } catch (e) {} }
      var wd = workoutDays(7), rpct = rt ? Math.round(rtDone / rt * 100) : 0, hpct = hTot ? Math.round(hDone / hTot * 100) : 0;
      var tip = rpct < 40 ? 'הלוח כנראה שאפתני מדי. עדיף לוח קצר שמבצעים מלוח ארוך שמוותרים עליו. נסה לשכפל את סוג היום ולהוריד 2-3 פעילויות.' : hpct < 50 ? 'ההרגלים הם החוליה החלשה. חבר כל הרגל לפעילות שכבר קורית (למשל מים אחרי התפילין).' : wd < 3 ? 'כדאי להגיע ל-3 ימי אימון בשבוע. אפילו 20 דקות קליסטניקס נחשבות.' : 'שבוע חזק! תמשיך בדיוק ככה, ותנסה להעלות בקטנה רק דבר אחד.';
      return R('📊 7 הימים האחרונים:\n• שגרה: ' + rpct + '% מהפעילויות בוצעו (' + daysDone + '/' + daysTot + ' ימים טובים)\n• הרגלים: ' + hpct + '%\n• ימי אימון: ' + wd + '\n• ריכוז: ' + dur(fm) + lifeLines() + '\n\n💡 ' + tip, [{ type: 'page', id: 'analytics', label: '📈 לנתונים המלאים' }]);
    }
    // workout
    if (/(אימון|להתאמן|כושר|ספורט|קליסטניקס)/.test(q)) {
      var wd2 = workoutDays(7), g45 = firstGapFor(40), fitToday = tl.filter(function (t) { return t.category === 'fitness'; });
      return R('השבוע התאמנת ' + wd2 + ' ימים.' + (fitToday.length ? ' היום יש לך בלוח: ' + fitToday.map(function (t) { return '"' + t.title + '" (' + t.time + ')'; }).join(', ') + '.' : ' היום אין אימון בלוח.') + (g45 && !fitToday.length ? '\nיש חלון פנוי ב-' + m2t(g45.start) + ' (' + dur(g45.minutes) + '), מתאים לאימון.' : ''),
        (g45 && !fitToday.length ? [addAct('אימון', m2t(g45.start), 'fitness')] : []).concat([{ type: 'page', id: 'calisthenics', label: '🤸 אימון מודרך בקליסטניקס' }, { type: 'page', id: 'fitness', label: '🏋️ לעמוד הכושר' }]));
    }
    // habits
    if (/(הרגל|הרגלים|מה נשאר|מה עוד)/.test(q)) {
      var hp = habitsPending();
      return R(hp.length ? 'נשארו היום ' + hp.length + ' הרגלים: ' + hp.map(function (h) { return (h.emoji || '') + ' ' + h.name; }).join(', ') + '.\nהכי קל להתחיל במה שלוקח פחות מ-2 דקות.' : 'סימנת את כל ההרגלים של היום! 🎉', [{ type: 'page', id: 'habits', label: '🔥 לעמוד ההרגלים' }]);
    }
    // day types
    if (/(סוג יום|סוגי ימים|שכפל|שכפול|תבנית)/.test(q)) {
      return R('בשגרה לוחצים "🗂 ניהול ימים": שם אפשר לשכפל סוג יום (למשל "יום בית ספר") ולשנות רק את מה ששונה, לערוך כל סוג יום, ולבחור איזה סוג יום מגיע בכל יום בשבוע. "📄 שכפל את היום" הופך את הלוח של היום לסוג יום חדש.', [{ type: 'manager', label: '🗂 פתח ניהול ימים' }]);
    }
    // free time
    var mins = parseMinutes(q);
    if (/(פנוי|פנויה|מה לעשות|מה כדאי לעשות|משעמם|זמן)/.test(q) || mins) {
      var need2 = mins || 30, gl = gaps(Math.min(need2, 240)).filter(function (g) { return g.minutes >= Math.min(need2, 240); });
      if (!gl.length) return R('לא מצאתי היום חלון פנוי של ' + dur(need2) + ' ברצף. אם הזמן פנוי עכשיו בפועל, הנה מה שהכי כדאי:', suggestFor(need2).slice(0, 3).map(function (s) { return addAct(s.title, m2t(nm + 2), s.cat); }));
      var g1 = gl[0], sug = suggestFor(g1.minutes);
      return R('יש לך ' + dur(g1.minutes) + ' פנויות מ-' + m2t(g1.start) + '.' + (gl[1] ? ' (ועוד חלון ב-' + m2t(gl[1].start) + ')' : '') + '\nמה הכי שווה לעשות בו:\n' + sug.slice(0, 3).map(function (s) { return '• ' + s.title + ' (' + s.why + ')'; }).join('\n'), sug.slice(0, 3).map(function (s) { return addAct(s.title, m2t(g1.start), s.cat); }));
    }
    // now / next (also the default)
    var now = tl.filter(function (t) { return t2m(t.time) <= nm; }).slice(-1)[0], next = tl.filter(function (t) { return t2m(t.time) > nm; })[0], hp2 = habitsPending();
    var isNow = /(עכשיו|הבא|מה אני|מה לעשות|מה צריך)/.test(q);
    return R((isNow ? '' : 'לא בטוח שהבנתי בדיוק, אז הנה תמונת מצב.\n') + (now ? 'עכשיו: "' + now.title + '" (מ-' + now.time + ')' + (now.done ? ' ✓' : '') : 'אין פעילות כרגע') + '.\n' + (next ? 'הבא: "' + next.title + '" ב-' + next.time + ' (בעוד ' + dur(t2m(next.time) - nm) + ').' : 'אין עוד פעילויות היום.') + (hp2.length ? '\nהרגל שעוד לא סומן: ' + (hp2[0].emoji || '') + ' ' + hp2[0].name + '.' : ''),
      [{ type: 'page', id: 'focus', label: '🎯 התחל ריכוז' }, { type: 'page', id: 'schedule', label: '📅 ללוח' }], isNow ? ['יש לי חצי שעה פנויה', 'היום עמוס מדי'] : ['עזרה']);
  }

  /* ================= UI ================= */
  function chat() { var st = S(); if (!Array.isArray(st.advisorChat)) st.advisorChat = []; return st.advisorChat; }
  function send(text) {
    text = String(text || '').trim(); if (!text) return;
    var c = chat(), r;
    c.push({ who: 'me', text: text, t: Date.now() });
    try { r = reply(text); } catch (e) { console.error(e); r = { text: 'משהו השתבש אצלי בחישוב. נסה לנסח אחרת.', actions: [], chips: [] }; }
    c.push({ who: 'bot', text: r.text, actions: r.actions, chips: r.chips, t: Date.now() });
    while (c.length > 80) c.shift();
    save(); renderThread(true);
  }
  function briefing() {
    var L = load(), nm = nowMin(), tl = today(), next = tl.filter(function (t) { return t2m(t.time) > nm; })[0], gl = gaps(30), si = sleepInfo(), ex = exams()[0], hp = habitsPending(), gs = goalStep(), wd = workoutDays(7);
    var h = new Date().getHours(), hello = h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב';
    var name = (S().userName || (S().prefs || {}).userName || '').trim();
    var rows = [];
    rows.push(['📅', 'היום: <b>' + L.done + '/' + L.count + '</b> פעילויות · יום <b>' + L.level + '</b> (' + dur(L.planned) + ')']);
    if (next) rows.push(['⏭', 'הבא: <b>' + esc(next.title) + '</b> ב-<span dir="ltr">' + next.time + '</span>']);
    if (gl.length) rows.push(['🕳', 'חלונות פנויים: ' + gl.slice(0, 3).map(function (g) { return '<span dir="ltr">' + m2t(g.start) + '</span> (' + dur(g.minutes) + ')'; }).join(' · ')]);
    if (hp.length) rows.push(['🔥', 'הרגלים שנשארו: ' + hp.slice(0, 3).map(function (x) { return esc((x.emoji || '') + ' ' + x.name); }).join(', ') + (hp.length > 3 ? ' ועוד ' + (hp.length - 3) : '')]);
    if (ex && ex.days <= 14) rows.push(['📚', 'מבחן ב<b>' + esc(ex.title) + '</b> ' + (ex.days === 0 ? 'היום' : 'בעוד ' + ex.days + ' ימים')]);
    if (gs) rows.push(['🎯', 'הצעד הבא ביעד: ' + esc(gs.step.title)]);
    rows.push(['💪', 'ימי אימון השבוע: <b>' + wd + '</b>']);
    if (si) rows.push(['😴', 'שינה הלילה: ~<b>' + si.hours.toFixed(1) + '</b> שעות' + (si.hours < 8 ? ' <span class="ad-warn">פחות מדי</span>' : '')]);
    return '<div class="card ad-brief"><div class="ad-brief-h"><div class="advisor-avatar">' + ic('spark') + '</div><div><b>' + hello + (name ? ', ' + esc(name) : '') + '</b><div class="page-sub">תמונת המצב שלך עכשיו</div></div></div>' +
      rows.map(function (r) { return '<div class="ad-row"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>'; }).join('') + '</div>';
  }
  function contextChips() {
    var h = new Date().getHours(), out = [];
    if (h < 11) out.push('מה עכשיו?', 'תכנן לי את היום');
    else if (h < 18) out.push('יש לי חצי שעה פנויה', 'מה עכשיו?');
    else out.push('מתי ללכת לישון?', 'תכנן לי את מחר');
    out.push('היום עמוס מדי', 'אני עייף', 'איך היה השבוע?', 'תוסיף אימון ב-20:00');
    if (exams()[0]) out.push('איך ללמוד למבחן?');
    return out.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 7);
  }
  function bubble(m, i) {
    if (m.who === 'me') return '<div class="ad-msg me"><div class="ad-b">' + esc(m.text) + '</div></div>';
    var acts = (m.actions || []).map(function (a, j) { return '<button class="btn ' + (j === 0 ? 'btn-primary' : 'btn-ghost') + ' btn-sm ad-act" data-am="' + i + '|' + j + '"' + (a.done ? ' disabled' : '') + '>' + (a.done ? '✓ ' : '') + esc(a.label || 'בצע') + '</button>'; }).join('');
    var chips = (m.chips || []).map(function (c) { return '<button class="cl-chip ad-chip" data-chip="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
    return '<div class="ad-msg bot"><div class="ad-av">' + ic('spark') + '</div><div class="ad-b">' + esc(m.text).replace(/\n/g, '<br>') + (acts ? '<div class="ad-acts">' + acts + '</div>' : '') + (chips ? '<div class="ad-chips">' + chips + '</div>' : '') + '</div></div>';
  }
  var hostEl = null;
  function renderThread(scroll) {
    if (!hostEl || !document.body.contains(hostEl)) return;
    var c = chat(), th = hostEl.querySelector('#ad-thread');
    th.innerHTML = c.length ? c.map(bubble).join('') : '<div class="ad-empty page-sub">שאל אותי משהו, או בחר הצעה למטה 👇</div>';
    var last = th.lastElementChild; if (last && c.length) last.scrollIntoView({ block: 'end', behavior: scroll ? 'smooth' : 'auto' });
  }
  function render(el) {
    hostEl = el;
    el.innerHTML = '<div class="page-head"><div><h2 class="page-title">יועץ יומי</h2><p class="page-sub">שואלים בשפה חופשית, מקבלים תשובה לפי הלוח, ההרגלים, המטרות והאימונים שלך. בחינם, בלי אינטרנט</p></div>' + (chat().length ? '<button class="btn btn-ghost btn-sm" id="ad-clear">' + ic('trash') + 'נקה שיחה</button>' : '') + '</div>' +
      briefing() + '<div id="ad-thread" class="ad-thread" aria-live="polite"></div>' +
      '<div class="ad-compose"><div class="ad-suggest">' + contextChips().map(function (c) { return '<button class="cl-chip ad-chip" data-chip="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<form id="ad-form" class="ad-form"><input type="text" id="ad-in" placeholder="למשל: תוסיף ריצה ב-18:00" autocomplete="off" enterkeyhint="send" aria-label="שאלה ליועץ">' +
      (window.SpeechRecognition || window.webkitSpeechRecognition ? '<button type="button" class="btn btn-ghost" id="ad-mic" aria-label="דבר">' + ic('mic') + '</button>' : '') +
      '<button type="submit" class="btn btn-primary" aria-label="שלח">' + ic('send') + '</button></form>' +
      '<div class="page-sub ad-note">יועץ חכם שעובד לפי כללים על הנתונים שלך, לא בינה מלאכותית. אם הוא לא הבין, הוא יגיד. לשיחה עם AI אמיתי יש את "מאמן AI".</div></div>';
    renderThread(false);
    var form = el.querySelector('#ad-form'), inp = el.querySelector('#ad-in');
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value; inp.value = ''; send(v); });
    el.addEventListener('click', function (e) {
      var ch = e.target.closest('[data-chip]'); if (ch) { send(ch.dataset.chip); return; }
      var ab = e.target.closest('[data-am]'); if (ab) { var p = ab.dataset.am.split('|'), m = chat()[+p[0]], a = m && m.actions[+p[1]]; if (a && !a.done && act(a)) { markDone(a); renderThread(false); } }
    });
    var cl = el.querySelector('#ad-clear'); if (cl) cl.addEventListener('click', function () { api().openConfirmModal('לנקות את השיחה עם היועץ?', function () { S().advisorChat = []; save(); render(el); }, { confirmLabel: 'נקה' }); });
    var mic = el.querySelector('#ad-mic');
    if (mic) mic.addEventListener('click', function () {
      var R = window.SpeechRecognition || window.webkitSpeechRecognition, r = new R(); r.lang = 'he-IL'; r.interimResults = false;
      mic.classList.add('on'); r.onresult = function (e) { inp.value = e.results[0][0].transcript; send(inp.value); inp.value = ''; }; r.onend = function () { mic.classList.remove('on'); }; r.onerror = function () { mic.classList.remove('on'); api().toast('לא הצלחתי לשמוע', 'error'); };
      try { r.start(); } catch (err) { mic.classList.remove('on'); }
    });
  }

  F.modules.push({ id: 'advisor', label: 'יועץ יומי', icon: 'bookmark', group: 'growth', render: render, override: true });
  F.advisor = { reply: reply, send: send };
})();
