/* Maslul fun 2:
   - 👾 weekly boss: everything you do this week (tasks, habits, focus, workout sets) hits the boss
   - 🟩 year in pixels: the whole year's mood as a grid of coloured squares, tap any day to set it
   - 🎬 weekly wrapped: a short story-style recap of the week
   All numbers are computed from data the app already stores; nothing invented. */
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
  function heShort(k) { return C.parseKey(k).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }); }

  /* ================= week stats ================= */
  function dayKeyOfTs(ts) { var d = new Date(ts); return d.getFullYear() + '-' + U().pad(d.getMonth() + 1) + '-' + U().pad(d.getDate()); }
  function weekStats(ws) {
    var st = S(), days = [], i;
    for (i = 0; i < 7; i++) days.push(C.addDays(ws, i));
    var inWeek = function (k) { return k >= days[0] && k <= days[6]; };
    var per = {}; days.forEach(function (k) { per[k] = { tasks: 0, habits: 0, focus: 0, sets: 0 }; });
    (st.todo && st.todo.tasks || []).forEach(function (t) { if (t.status === 'done' && t.doneAt) { var k = dayKeyOfTs(t.doneAt); if (per[k]) per[k].tasks++; } });
    var habitCount = {};
    Object.keys(st.habitLog || {}).forEach(function (id) { var log = st.habitLog[id] || {}; Object.keys(log).forEach(function (k) { if (log[k] === true && per[k]) { per[k].habits++; habitCount[id] = (habitCount[id] || 0) + 1; } }); });
    days.forEach(function (k) { try { per[k].focus = C.focusMinutes(st, k) || 0; } catch (e) { per[k].focus = 0; } });
    var exCount = {};
    (st.workoutLog || []).forEach(function (s) { if (per[s.date]) { per[s.date].sets++; exCount[s.machine] = (exCount[s.machine] || 0) + 1; } });
    var moods = days.map(function (k) { var r = (st.reviews || {})['day:' + k]; return r && r.mood ? r.mood : null; }).filter(Boolean);
    var tot = { tasks: 0, habits: 0, focus: 0, sets: 0 }, best = null, bestScore = -1;
    days.forEach(function (k) { var p = per[k]; tot.tasks += p.tasks; tot.habits += p.habits; tot.focus += p.focus; tot.sets += p.sets; var sc = dmg(p); if (sc > bestScore) { bestScore = sc; best = k; } });
    var topOf = function (o) { var b = null; Object.keys(o).forEach(function (x) { if (!b || o[x] > o[b]) b = x; }); return b; };
    var topHabitId = topOf(habitCount), hdef = (st.customHabits || []).filter(function (h) { return h.id === topHabitId; })[0];
    return { days: days, per: per, tot: tot, best: bestScore > 0 ? best : null, bestScore: bestScore, damage: days.reduce(function (a, k) { return a + dmg(per[k]); }, 0), moodAvg: moods.length ? moods.reduce(function (a, b) { return a + b; }, 0) / moods.length : null, moodDays: moods.length, topHabit: hdef ? (hdef.emoji ? hdef.emoji + ' ' : '') + hdef.name : null, topHabitN: topHabitId ? habitCount[topHabitId] : 0, topEx: topOf(exCount), topExN: exCount[topOf(exCount)] || 0, inWeek: inWeek };
  }
  // damage rules (shown to the user in the boss card)
  function dmg(p) { return p.tasks * 10 + p.habits * 5 + Math.floor(p.focus / 10) * 5 + p.sets * 2; }

  /* ================= boss ================= */
  var BOSSES = [['👾', 'פולש הדחיינות'], ['🐉', 'דרקון העצלות'], ['🦑', 'תמנון הסחות הדעת'], ['🧟', 'זומבי הגלילה'], ['👹', 'שד ה"מחר"'], ['🤖', 'רובוט העייפות'], ['🦖', 'טירנוזאור הבלגן'], ['👻', 'רוח התירוצים']];
  function bossFor(ws) {
    var p = S().prefs; p.boss = p.boss || {};
    if (!p.boss[ws]) {
      var prev = weekStats(C.addDays(ws, -7)).damage;
      var hp = Math.min(600, Math.max(150, Math.round(prev * 0.9 / 10) * 10));
      var idx = Math.floor(C.parseKey(ws).getTime() / (7 * 86400000)) % BOSSES.length;
      p.boss[ws] = { hp: hp, idx: idx };
      save();
    }
    var b = p.boss[ws];
    return { hp: b.hp, emoji: BOSSES[b.idx][0], name: BOSSES[b.idx][1] };
  }
  function bossState(ws) {
    var b = bossFor(ws), s = weekStats(ws), left = Math.max(0, b.hp - s.damage);
    return { boss: b, stats: s, left: left, dead: left === 0, pct: Math.round(left / b.hp * 100) };
  }
  function bossCard() {
    var ws = C.weekStartKey(tk()), x = bossState(ws), daysLeft = 6 - C.parseKey(tk()).getDay();
    return '<div class="card fn-boss' + (x.dead ? ' dead' : '') + '"><div class="fx-row-between"><h3>⚔️ הבוס של השבוע</h3><button class="btn btn-ghost btn-sm" data-wrap>🎬 סיכום השבוע</button></div>' +
      '<div class="fn-boss-row"><div class="fn-boss-emo" aria-hidden="true">' + (x.dead ? '💥' : x.boss.emoji) + '</div><div class="fn-boss-main"><div class="fn-boss-name">' + esc(x.boss.name) + (x.dead ? ' · <b>הובס!</b>' : '') + '</div>' +
      '<div class="fn-hp" role="progressbar" aria-valuemin="0" aria-valuemax="' + x.boss.hp + '" aria-valuenow="' + x.left + '" aria-label="חיים של הבוס"><span style="width:' + x.pct + '%"></span></div>' +
      '<div class="page-sub"><span class="num">' + x.left + '</span> / <span class="num">' + x.boss.hp + '</span> חיים' + (x.dead ? '' : ' · ' + (daysLeft ? 'עוד ' + (daysLeft + 1) + ' ימים' : 'היום אחרון!')) + '</div></div></div>' +
      '<details class="fn-rules"><summary>איך פוגעים?</summary>משימה שהושלמה −10 · סימון הרגל −5 · כל 10 דק׳ ריכוז −5 · סט באימון −2. הבוס מנוצח = +100 XP.</details></div>';
  }
  var lastLeft = null;
  function checkBoss() {
    var ws = C.weekStartKey(tk()), x;
    try { x = bossState(ws); } catch (e) { return; }
    if (lastLeft !== null && x.left < lastLeft) {
      document.querySelectorAll('.fn-boss-emo').forEach(function (e) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); });
    }
    if (lastLeft !== null && lastLeft > 0 && x.dead) {
      confetti(160);
      var got = api().grantXPOnce('boss:' + ws, 100, 'bonus', { label: 'ניצחון על הבוס' });
      api().toast('💥 ניצחת את ' + x.boss.name + '!' + (got ? ' +100 XP' : ''), 'success');
      if (got) api().flushXP();
      if (api().activePanel() === 'dashboard') api().rerender();
    }
    lastLeft = x.left;
  }

  /* ================= year in pixels ================= */
  var MOOD_FACE = ['😞', '😕', '😐', '🙂', '😄'];
  var MONTHS = ['ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יוני', 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצמ'];
  function pixelsHtml(year) {
    var rv = S().reviews || {}, today = tk(), cells = '', cnt = [0, 0, 0, 0, 0, 0];
    cells += '<div></div>' + MONTHS.map(function (m) { return '<div class="fn-px-m">' + m + '</div>'; }).join('');
    for (var d = 1; d <= 31; d++) {
      cells += '<div class="fn-px-d">' + (d % 5 === 1 ? d : '') + '</div>';
      for (var m = 0; m < 12; m++) {
        var dt = new Date(year, m, d);
        if (dt.getMonth() !== m) { cells += '<div class="fn-px none"></div>'; continue; }
        var k = year + '-' + U().pad(m + 1) + '-' + U().pad(d), r = rv['day:' + k], mood = r && r.mood ? r.mood : 0;
        cnt[mood]++;
        var future = k > today;
        cells += '<button class="fn-px m' + mood + (k === today ? ' today' : '') + '"' + (future ? ' disabled' : ' data-px="' + k + '"') + ' aria-label="' + k + (mood ? ' מצב רוח ' + mood : '') + '"></button>';
      }
    }
    var legend = MOOD_FACE.map(function (f, i) { return '<span><i class="fn-px m' + (i + 1) + '"></i>' + f + ' <span class="num">' + cnt[i + 1] + '</span></span>'; }).join('');
    return '<div class="card"><div class="fx-row-between"><h3>🟩 השנה שלי בפיקסלים <span class="page-sub num">' + year + '</span></h3></div><p class="page-sub">כל ריבוע הוא יום, לפי מצב הרוח. לחץ על יום כדי לסמן.</p><div class="fn-px-grid">' + cells + '</div><div class="fn-px-legend">' + legend + '</div></div>';
  }
  function openPixelDay(k, after) {
    var r = (S().reviews || {})['day:' + k] || {};
    var m = U().openModal('<h3>איך היה ' + C.parseKey(k).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }) + '?</h3>' +
      '<div class="fn-px-nav"><button class="fx-mini" id="pm-prev" aria-label="יום קודם">→ יום קודם</button><button class="fx-mini" id="pm-next" aria-label="יום הבא"' + (k >= tk() ? ' disabled' : '') + '>יום הבא ←</button></div>' +
      '<div class="fn-px-pick">' + MOOD_FACE.map(function (f, i) { return '<button class="fn-px-face m' + (i + 1) + (r.mood === i + 1 ? ' on' : '') + '" data-pm="' + (i + 1) + '" aria-label="מצב רוח ' + (i + 1) + '">' + f + '</button>'; }).join('') + '</div>' +
      '<div class="modal-actions">' + (r.mood ? '<button class="btn btn-ghost" id="pm-clear">נקה</button>' : '') + '<button class="btn btn-ghost" id="pm-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    U().on(m, '[data-pm]', 'click', function (b) { var st = S(); st.reviews = st.reviews || {}; var rec = st.reviews['day:' + k] = st.reviews['day:' + k] || {}; rec.mood = +b.dataset.pm; save(); api().closeModal(); after(); });
    var cl = m.querySelector('#pm-clear'); if (cl) cl.addEventListener('click', function () { delete S().reviews['day:' + k].mood; save(); api().closeModal(); after(); });
    m.querySelector('#pm-x').addEventListener('click', api().closeModal);
    // squares are tiny on a phone: let a slightly-off tap move to the right day
    m.querySelector('#pm-prev').addEventListener('click', function () { api().closeModal(); openPixelDay(C.addDays(k, -1), after); });
    var nx = m.querySelector('#pm-next'); nx.addEventListener('click', function () { if (C.addDays(k, 1) > tk()) return; api().closeModal(); openPixelDay(C.addDays(k, 1), after); });
  }

  /* ================= wrapped ================= */
  function wrapSlides(ws) {
    var x = bossState(ws), s = x.stats, t = s.tot, sl = [];
    var range = heShort(s.days[0]) + '–' + heShort(s.days[6]);
    sl.push({ big: '🎬', title: 'השבוע שלך', sub: range });
    if (!(t.tasks || t.habits || t.focus || t.sets || s.moodDays)) { sl.push({ big: '🌱', title: 'שבוע שקט', sub: 'לא נרשמה פעילות בשבוע הזה. שבוע חדש, התחלה חדשה.' }); return sl; }
    if (t.tasks) sl.push({ big: '<span class="num">' + t.tasks + '</span>', title: 'משימות הושלמו', sub: t.tasks >= 15 ? 'מכונה! 🔥' : t.tasks ? 'כל אחת נספרת' : 'השבוע הבא שלך' });
    if (t.habits) sl.push({ big: '<span class="num">' + t.habits + '</span>', title: 'סימוני הרגלים', sub: s.topHabit ? 'הכי עקבי: ' + esc(s.topHabit) + ' (' + s.topHabitN + '/7)' : '' });
    if (t.focus) sl.push({ big: '<span class="num">' + (t.focus >= 60 ? (t.focus / 60).toFixed(1) : t.focus) + '</span>', title: t.focus >= 60 ? 'שעות ריכוז' : 'דקות ריכוז', sub: 'זמן עמוק בלי הסחות' });
    if (t.sets) sl.push({ big: '<span class="num">' + t.sets + '</span>', title: 'סטים באימון', sub: s.topEx ? 'התרגיל המוביל: ' + esc(s.topEx) + ' (' + s.topExN + ' סטים)' : '' });
    if (s.moodDays) sl.push({ big: MOOD_FACE[Math.round(s.moodAvg) - 1], title: 'מצב רוח ממוצע ' + s.moodAvg.toFixed(1) + '/5', sub: 'לפי ' + s.moodDays + ' ימים שסימנת' });
    if (s.best) sl.push({ big: '⭐', title: 'היום הכי חזק: ' + U().HE_DAYS[C.parseKey(s.best).getDay()], sub: heShort(s.best) + ' · ' + s.per[s.best].tasks + ' משימות, ' + s.per[s.best].habits + ' הרגלים' });
    sl.push({ big: x.dead ? '💥' : x.boss.emoji, title: x.dead ? 'ניצחת את ' + x.boss.name + '!' : x.boss.name + ' שרד', sub: x.dead ? 'פגיעה כוללת: ' + s.damage : 'נשארו לו ' + x.left + ' חיים מתוך ' + x.boss.hp });
    return sl;
  }
  function openWrapped(ws) {
    ws = ws || C.weekStartKey(tk());
    var slides = wrapSlides(ws), i = 0, thisWs = C.weekStartKey(tk());
    var m = U().openModal('<div class="fn-wrap" id="wr"><div class="fn-wrap-bars">' + slides.map(function () { return '<i></i>'; }).join('') + '</div><div class="fn-wrap-slide" id="wr-s" aria-live="polite"></div>' +
      '<div class="fn-wrap-nav"><button class="fx-mini" id="wr-prev">→ הקודם</button><div class="fx-btn-row" style="margin:0"><button class="fx-mini" id="wr-week">' + (ws === thisWs ? 'שבוע שעבר' : 'השבוע') + '</button><button class="fx-mini" id="wr-x" aria-label="סגור">' + ic('x') + '</button></div><button class="fx-mini" id="wr-next">הבא ←</button></div></div>', { noFocus: true });
    function paint() {
      var s = slides[i];
      m.querySelector('#wr-s').innerHTML = '<div class="fn-wrap-big">' + s.big + '</div><div class="fn-wrap-title">' + s.title + '</div><div class="fn-wrap-sub">' + (s.sub || '') + '</div>';
      m.querySelectorAll('.fn-wrap-bars i').forEach(function (b, j) { b.classList.toggle('on', j <= i); });
      m.querySelector('#wr-prev').disabled = i === 0;
      m.querySelector('#wr-next').textContent = i === slides.length - 1 ? 'סיום ✓' : 'הבא ←';
      if (i === slides.length - 1 && bossState(ws).dead) confetti(80);
    }
    m.querySelector('#wr-next').addEventListener('click', function () { if (i < slides.length - 1) { i++; paint(); } else api().closeModal(); });
    m.querySelector('#wr-prev').addEventListener('click', function () { if (i > 0) { i--; paint(); } });
    m.querySelector('#wr-s').addEventListener('click', function () { m.querySelector('#wr-next').click(); });
    m.querySelector('#wr-x').addEventListener('click', api().closeModal);
    m.querySelector('#wr-week').addEventListener('click', function () { api().closeModal(); setTimeout(function () { openWrapped(ws === thisWs ? C.addDays(thisWs, -7) : thisWs); }, 50); });
    paint();
  }

  /* ================= widgets ================= */
  F.widgets.boss = { label: 'הבוס של השבוע', html: bossCard, wire: function (n) { U().on(n, '[data-wrap]', 'click', function () { openWrapped(); }); } };
  F.widgets.pixels = {
    label: 'השנה בפיקסלים',
    html: function () { return '<div data-px-host>' + pixelsHtml(+tk().slice(0, 4)) + '</div>'; },
    wire: function (n) {
      var host = n.querySelector('[data-px-host]') || n;
      var bind = function () { U().on(host, '[data-px]', 'click', function (b) { openPixelDay(b.dataset.px, function () { host.innerHTML = pixelsHtml(+tk().slice(0, 4)); bind(); }); }); };
      bind();
    }
  };

  var origBoot = F.boot;
  F.boot = function (bridge) {
    origBoot(bridge);
    try { lastLeft = bossState(C.weekStartKey(tk())).left; } catch (e) { lastLeft = null; }
    setInterval(checkBoss, 1500);
    // Sunday (first day of the week): offer last week's recap once
    setTimeout(function () {
      var p = S().prefs, ws = C.weekStartKey(tk());
      if (C.parseKey(tk()).getDay() === 0 && p.wrapOffered !== ws && weekStats(C.addDays(ws, -7)).damage > 0) {
        p.wrapOffered = ws; save();
        api().toast('🎬 הסיכום של השבוע שעבר מוכן! לחץ "סיכום השבוע" בכרטיס הבוס', 'success');
      }
    }, 4000);
  };
  F.fun = { weekStats: weekStats, bossState: bossState, openWrapped: openWrapped, pixelsHtml: pixelsHtml };
})();
