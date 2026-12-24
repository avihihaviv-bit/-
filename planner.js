/* Maslul planner: day types you can edit, duplicate and assign to weekdays,
   a 7-day plan, and a smarter daily view (summary, durations, free windows).
   Day types live in state.customTemplates (a built-in key stored there overrides the built-in),
   weekday defaults in state.weekMap, per-date choices in state.dayOverride. */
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
  function t2m(t) { var p = String(t || '0:0').split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function m2t(m) { m = ((Math.round(m) % 1440) + 1440) % 1440; return U().pad(Math.floor(m / 60)) + ':' + U().pad(m % 60); }
  var DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var SLEEP_RE = /לישון|שינה/;

  function tpls() { return SC().templates(); }
  function label(k) { var t = tpls()[k]; return t ? t.label : '?'; }
  function isBuiltin(k) { return SC().builtinKeys().indexOf(k) >= 0; }
  function edited(k) { return isBuiltin(k) && !!(S().customTemplates || {})[k]; }
  function weekMap() { var st = S(); st.weekMap = st.weekMap && typeof st.weekMap === 'object' ? st.weekMap : {}; return st.weekMap; }
  function dateOf(offset) { var d = SC().todayDate(); d.setDate(d.getDate() + offset); return d; }
  function itemsFromTasks(list) { return list.slice().sort(function (a, b) { return a.time.localeCompare(b.time); }).map(function (t) { return { time: t.time, title: t.title, category: t.category }; }); }
  // old = the day's current list: an activity that exists in both keeps its tick, id (no double XP) and notes
  function freshTasks(items, old) {
    old = (old || []).slice();
    return items.map(function (it) {
      var i = old.findIndex(function (o) { return o.title === it.title; }), prev = i >= 0 ? old.splice(i, 1)[0] : null;
      return { id: prev ? prev.id : api().uid(), time: it.time, title: it.title, category: it.category, done: !!(prev && prev.done), completedAt: prev ? prev.completedAt || null : null, notes: prev ? prev.notes || '' : '', importance: prev ? prev.importance || null : null, optional: !!(prev && prev.optional) };
    });
  }
  function setTemplate(k, lbl, items) { var st = S(); st.customTemplates = st.customTemplates || {}; st.customTemplates[k] = { label: lbl, items: items.slice().sort(function (a, b) { return a.time.localeCompare(b.time); }) }; save(); }
  function applyToDate(d, k) {
    var st = S(), key = SC().dkey(d), t = tpls()[k]; if (!t) return;
    st.dayOverride[key] = k;
    var isToday = key === SC().dkey(SC().todayDate());
    if (isToday || st.tasksByDate[key]) st.tasksByDate[key] = freshTasks(t.items, st.tasksByDate[key]);
    save();
  }
  function todayKey() { return SC().keyForDate(SC().todayDate()); }

  /* ================= daily view additions ================= */
  function durations(list) {
    var out = {}, sorted = list.slice().sort(function (a, b) { return a.time.localeCompare(b.time); });
    sorted.forEach(function (t, i) { var nx = sorted[i + 1]; out[t.id] = nx ? t2m(nx.time) - t2m(t.time) : null; });
    return out;
  }
  function fmtDur(m) { if (m == null || m <= 0) return ''; return m >= 60 ? (Math.floor(m / 60) + ':' + U().pad(m % 60) + ' ש׳') : (m + ' דק׳'); }
  function summaryHtml(list) {
    var done = list.filter(function (t) { return t.done; }).length, pct = list.length ? Math.round(done / list.length * 100) : 0;
    var dur = durations(list), cats = SC().cats(), per = {}, total = 0;
    list.forEach(function (t) { var d = dur[t.id]; if (d > 0 && d < 600 && !SLEEP_RE.test(t.title)) { per[t.category] = (per[t.category] || 0) + d; total += d; } });
    var nowM = new Date().getHours() * 60 + new Date().getMinutes();
    var gaps = []; try { gaps = SC().freeGaps(30) || []; } catch (e) {}
    var sleep = list.filter(function (t) { return SLEEP_RE.test(t.title); })[0];
    var bar = Object.keys(per).sort(function (a, b) { return per[b] - per[a]; }).map(function (k) { return '<i style="flex:' + per[k] + ';background:' + SC().catColor(k) + '" title="' + esc((cats[k] || {}).label || k) + ': ' + fmtDur(per[k]) + '"></i>'; }).join('');
    var legend = Object.keys(per).sort(function (a, b) { return per[b] - per[a]; }).slice(0, 4).map(function (k) { return '<span><span class="dot" style="background:' + SC().catColor(k) + '"></span>' + esc((cats[k] || {}).label || k) + ' ' + fmtDur(per[k]) + '</span>'; }).join('');
    var next = list.filter(function (t) { return !t.done && t2m(t.time) > nowM; })[0];
    return '<div class="card pl-sum" id="pl-sum"><div class="pl-sum-top"><div class="pl-ring" style="--p:' + pct + '"><b class="num">' + pct + '%</b></div><div style="flex:1;min-width:0;">' +
      '<div class="pl-sum-line"><b class="num">' + done + '/' + list.length + '</b> פעילויות הושלמו · <b>' + esc(label(todayKey())) + '</b></div>' +
      '<div class="page-sub">' + (next ? 'הבא: <b>' + esc(next.title) + '</b> ב-<span dir="ltr">' + next.time + '</span> (בעוד ' + fmtDur(t2m(next.time) - nowM) + ')' : 'אין עוד פעילויות היום') + '</div>' +
      '<div class="page-sub">' + (gaps.length ? '🕳 ' + gaps.length + ' חלונות פנויים (30+ דק׳), הגדול: <span dir="ltr">' + m2t(gaps.slice().sort(function (a, b) { return b.minutes - a.minutes; })[0].start) + '</span> · ' + fmtDur(gaps.slice().sort(function (a, b) { return b.minutes - a.minutes; })[0].minutes) : 'אין חלונות פנויים גדולים היום') + (sleep ? ' · 😴 <span dir="ltr">' + sleep.time + '</span>' : '') + '</div></div></div>' +
      (total ? '<div class="pl-cats">' + bar + '</div><div class="cat-legend pl-legend">' + legend + '</div>' : '') + '</div>';
  }
  function weekStripHtml() {
    var out = '';
    for (var i = 0; i < 7; i++) {
      var d = dateOf(i), k = SC().keyForDate(d), ov = !!S().dayOverride[SC().dkey(d)];
      out += '<button class="pl-day' + (i === 0 ? ' today' : '') + '" data-plday="' + i + '"><span class="pl-dow">' + (i === 0 ? 'היום' : i === 1 ? 'מחר' : DAYS[d.getDay()]) + '</span><span class="pl-dnum num">' + d.getDate() + '</span><span class="pl-dtype' + (ov ? ' ov' : '') + '">' + esc(label(k)) + '</span></button>';
    }
    return '<div class="pl-week" aria-label="תכנון השבוע">' + out + '</div>';
  }
  function toolbarHtml() {
    var k = todayKey();
    return '<div class="pl-tools"><button class="btn btn-primary btn-sm" id="pl-today-type">📅 היום: ' + esc(label(k)) + ' ▾</button><button class="btn btn-ghost btn-sm" id="pl-manage">🗂 ניהול ימים</button><button class="btn btn-ghost btn-sm" id="pl-dup-today">📄 שכפל את היום</button><button class="btn btn-ghost btn-sm" id="pl-save-today" title="שמור את הלוח של היום בתור &quot;' + esc(label(k)) + '&quot;">💾 שמור לסוג היום</button></div>';
  }
  function enhance(el) {
    if (el.querySelector('#pl-sum')) return;
    var list = SC().todayTasks(), sw = el.querySelector('.day-switch');
    if (!sw) return;
    // order: now bar → today's summary → week plan → tools → timeline (the old day pills are replaced by "📅 היום ▾")
    var wrap = document.createElement('div'); wrap.className = 'pl-top';
    wrap.innerHTML = summaryHtml(list) + weekStripHtml() + toolbarHtml();
    sw.parentNode.insertBefore(wrap, sw);
    // duration + gap markers on each row
    var dur = durations(list);
    list.forEach(function (t) {
      var row = el.querySelector('.t-item[data-id="' + t.id + '"] .t-row'); if (!row) return;
      var d = dur[t.id];
      if (d > 0 && d < 600) { var s = document.createElement('span'); s.className = 'pl-dur num'; s.textContent = fmtDur(d); var tm = row.querySelector('.t-time'); if (tm) { tm.classList.add('pl-time2'); tm.appendChild(s); } }
    });
    el.querySelector('#pl-today-type').addEventListener('click', function () { pickTypeFor(0); });
    el.querySelector('#pl-manage').addEventListener('click', openManager);
    el.querySelector('#pl-dup-today').addEventListener('click', function () { dupDialog(null, itemsFromTasks(SC().todayTasks()), label(todayKey())); });
    el.querySelector('#pl-save-today').addEventListener('click', saveTodayToType);
    U().on(el, '[data-plday]', 'click', function (b) { pickTypeFor(+b.dataset.plday); });
  }
  var prev = F.hooks.schedule;
  F.hooks.schedule = function (el) { if (prev) prev(el); try { enhance(el); } catch (e) { console.error('planner', e); } };

  function saveTodayToType() {
    var k = todayKey(), items = itemsFromTasks(SC().todayTasks()), t = tpls()[k];
    var same = JSON.stringify(items) === JSON.stringify((t.items || []).slice().sort(function (a, b) { return a.time.localeCompare(b.time); }).map(function (x) { return { time: x.time, title: x.title, category: x.category }; }));
    if (same) { api().toast('אין שינויים לשמור: היום זהה ל"' + t.label + '"', 'success'); return; }
    api().openConfirmModal('לשמור את הלוח של היום (' + items.length + ' פעילויות) בתור "' + t.label + '"? כל יום עתידי מהסוג הזה יתחיל ככה.' + (isBuiltin(k) ? ' (אפשר לשחזר את המקור בניהול ימים)' : ''), function () {
      setTemplate(k, t.label, items); api().toast('✓ "' + t.label + '" עודכן', 'success'); SC().render();
    }, { danger: false, confirmLabel: 'שמור', title: 'לעדכן את סוג היום?' });
  }
  function pickTypeFor(offset) {
    var d = dateOf(offset), key = SC().dkey(d), cur = SC().keyForDate(d), auto = SC().autoFor(d), all = tpls();
    var m = U().openModal('<h3>' + (offset === 0 ? 'היום' : offset === 1 ? 'מחר' : 'יום ' + DAYS[d.getDay()]) + ' · ' + d.getDate() + '/' + (d.getMonth() + 1) + '</h3><p class="page-sub">איזה סוג יום יהיה?' + (offset === 0 ? ' הלוח של היום יוחלף.' : '') + '</p>' +
      '<div class="pl-pick">' + Object.keys(all).map(function (k) { return '<button class="pl-pick-b' + (k === cur ? ' on' : '') + '" data-pk="' + k + '"><b>' + esc(all[k].label) + '</b><span class="page-sub">' + all[k].items.length + ' פעילויות' + (k === auto ? ' · ברירת המחדל של יום ' + DAYS[d.getDay()] : '') + '</span></button>'; }).join('') + '</div>' +
      '<div class="modal-actions">' + (S().dayOverride[key] && offset > 0 ? '<button class="btn btn-ghost btn-block" id="pp-auto">↺ חזור לברירת המחדל</button>' : '') + '<button class="btn btn-ghost" id="pp-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    m.querySelector('#pp-x').addEventListener('click', api().closeModal);
    var au = m.querySelector('#pp-auto'); if (au) au.addEventListener('click', function () { delete S().dayOverride[key]; if (S().tasksByDate[key]) delete S().tasksByDate[key]; save(); api().closeModal(); SC().render(); });
    U().on(m, '[data-pk]', 'click', function (b) {
      // the type it already is: nothing to rebuild (rebuilding used to wipe the day's edits)
      if (b.dataset.pk === cur && S().tasksByDate[key]) { api().closeModal(); api().toast('זה כבר סוג היום'); return; }
      var go = function () { applyToDate(d, b.dataset.pk); api().closeModal(); SC().render(); api().toast((offset === 0 ? 'היום' : 'יום ' + DAYS[d.getDay()]) + ': ' + label(b.dataset.pk), 'success'); };
      var todayChanged = offset === 0 && SC().todayTasks().some(function (t) { return t.done; });
      if (todayChanged) { api().closeModal(); api().openConfirmModal('להחליף את הלוח של היום? פעילויות שקיימות גם בסוג החדש ישמרו את סימון ה-✓, ושאר השינויים של היום יוחלפו.', go, { danger: false, confirmLabel: 'החלף' }); } else go();
    });
  }

  /* ================= day manager ================= */
  function openManager() {
    var all = tpls(), wm = weekMap(), cats = SC().cats();
    var usedBy = {}; for (var d = 0; d < 7; d++) { var dd = new Date(2024, 0, 7 + d); var k = SC().autoFor(dd); (usedBy[k] = usedBy[k] || []).push(d); }
    var m = U().openModal('<h3>🗂 ניהול ימים</h3><p class="page-sub">כל סוג יום הוא תבנית. אפשר לערוך, <b>לשכפל ולשנות רק מה ששונה</b>, ולבחור איזה סוג יום מגיע בכל יום בשבוע.</p>' +
      '<div class="pl-types">' + Object.keys(all).map(function (k) {
        var t = all[k], first = t.items.slice().sort(function (a, b) { return a.time.localeCompare(b.time); });
        return '<div class="pl-type"><div class="pl-type-h"><b>' + esc(t.label) + '</b>' + (edited(k) ? '<span class="fx-chip">נערך</span>' : '') + (isBuiltin(k) ? '' : '<span class="fx-chip">שלי</span>') + '</div>' +
          '<div class="page-sub">' + t.items.length + ' פעילויות' + (first.length ? ' · <span dir="ltr">' + first[0].time + '–' + first[first.length - 1].time + '</span>' : '') + (usedBy[k] ? ' · ימי ' + usedBy[k].map(function (x) { return DAYS[x]; }).join(', ') : '') + '</div>' +
          '<div class="pl-type-b"><button class="btn btn-ghost btn-sm" data-ted="' + k + '">' + ic('edit') + 'ערוך</button><button class="btn btn-ghost btn-sm" data-tdup="' + k + '">📄 שכפל</button>' +
            (edited(k) ? '<button class="btn btn-ghost btn-sm" data-trst="' + k + '">↺ שחזר מקור</button>' : '') + (!isBuiltin(k) ? '<button class="btn btn-ghost btn-sm" data-tdel="' + k + '" aria-label="מחק">' + ic('trash') + '</button>' : '') + '</div></div>';
      }).join('') + '</div>' +
      '<button class="btn btn-ghost btn-block" id="pm-new" style="margin-top:8px;">' + ic('plus') + 'סוג יום חדש (ריק)</button>' +
      '<h3 style="margin-top:18px;">📅 איזה יום בכל יום בשבוע</h3><div class="pl-wm">' + DAYS.map(function (n, i) {
        var cur = SC().autoFor(new Date(2024, 0, 7 + i));
        return '<label class="pl-wm-row"><span>' + n + '</span><select data-wm="' + i + '">' + Object.keys(all).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(all[k].label) + '</option>'; }).join('') + '</select></label>';
      }).join('') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="pm-ok">' + ic('check') + 'סגור</button></div>', { noFocus: true });
    var reopen = function () { api().closeModal(); setTimeout(openManager, 30); };
    m.querySelector('#pm-ok').addEventListener('click', function () { api().closeModal(); SC().render(); });
    m.querySelector('#pm-new').addEventListener('click', function () { api().closeModal(); editTemplate(null, { label: '', items: [] }, reopen); });
    U().on(m, '[data-ted]', 'click', function (b) { api().closeModal(); editTemplate(b.dataset.ted, tpls()[b.dataset.ted], reopen); });
    U().on(m, '[data-tdup]', 'click', function (b) { var t = tpls()[b.dataset.tdup]; api().closeModal(); dupDialog(b.dataset.tdup, t.items, t.label, reopen); });
    U().on(m, '[data-trst]', 'click', function (b) { var k = b.dataset.trst; api().closeModal(); api().openConfirmModal('לשחזר את "' + label(k) + '" לגרסה המקורית? השינויים שעשית בתבנית יימחקו (ימים שכבר עברו לא משתנים).', function () { delete S().customTemplates[k]; save(); SC().render(); openManager(); }); });
    U().on(m, '[data-tdel]', 'click', function (b) { var k = b.dataset.tdel; api().closeModal(); api().openConfirmModal('למחוק את סוג היום "' + label(k) + '"? ימים שכבר עברו לא נמחקים.', function () {
      var st = S(); delete st.customTemplates[k];
      Object.keys(st.weekMap || {}).forEach(function (d) { if (st.weekMap[d] === k) delete st.weekMap[d]; });
      Object.keys(st.dayOverride || {}).forEach(function (dk) { if (st.dayOverride[dk] === k && dk >= SC().dkey(SC().todayDate())) { delete st.dayOverride[dk]; if (dk > SC().dkey(SC().todayDate())) delete st.tasksByDate[dk]; } });
      save(); SC().render(); openManager();
    }); });
    U().on(m, '[data-wm]', 'change', function (s) { weekMap()[s.dataset.wm] = s.value; save(); api().toast('יום ' + DAYS[+s.dataset.wm] + ' → ' + label(s.value), 'success'); });
  }
  function dupDialog(srcKey, items, srcLabel, after) {
    var m = U().openModal('<h3>📄 שכפול: ' + esc(srcLabel) + '</h3><p class="page-sub">נוצר עותק עם כל ' + items.length + ' הפעילויות. אחר כך משנים רק את מה ששונה ביום החדש.</p>' +
      '<div class="field"><label for="dp-n">שם לסוג היום החדש</label><input type="text" id="dp-n" maxlength="30" value="' + esc(srcLabel) + ' 2"></div>' +
      '<div class="field"><label>לשים אותו גם ב… (לא חובה)</label><div class="cl-chips">' + DAYS.map(function (n, i) { return '<button type="button" class="cl-chip" data-dpd="' + i + '">' + n + '</button>'; }).join('') + '</div></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="dp-ok">📄 שכפל ופתח לעריכה</button><button class="btn btn-ghost" id="dp-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    var days = {};
    U().on(m, '[data-dpd]', 'click', function (b) { days[b.dataset.dpd] = !days[b.dataset.dpd]; b.classList.toggle('on', !!days[b.dataset.dpd]); });
    m.querySelector('#dp-x').addEventListener('click', api().closeModal);
    var inp = m.querySelector('#dp-n'); setTimeout(function () { inp.focus(); inp.select(); }, 50);
    m.querySelector('#dp-ok').addEventListener('click', function () {
      var name = inp.value.trim(); if (!name) { api().toast('תן שם לסוג היום', 'error'); return; }
      var k = 'custom_' + api().uid();
      setTemplate(k, name, items.map(function (x) { return { time: x.time, title: x.title, category: x.category }; }));
      Object.keys(days).forEach(function (d) { if (days[d]) weekMap()[d] = k; }); save();
      api().closeModal();
      editTemplate(k, tpls()[k], after || function () { SC().render(); }, true);
    });
  }

  /* ================= template editor ================= */
  function editTemplate(k, t, after, fresh) {
    var isNew = !k, lbl = t.label, items = t.items.map(function (x) { return { time: x.time, title: x.title, category: x.category }; }).sort(function (a, b) { return a.time.localeCompare(b.time); });
    var cats = SC().cats(), dirty = false;
    var m = U().openModal('<h3>' + (isNew ? 'סוג יום חדש' : (fresh ? '✏️ העותק נוצר! עכשיו שנה מה שצריך' : '✏️ עריכת סוג יום')) + '</h3>' +
      '<div class="field"><label for="te-n">שם</label><input type="text" id="te-n" maxlength="30" value="' + esc(lbl) + '" placeholder="למשל: יום חוג"></div>' +
      '<div class="pl-shift"><span class="page-sub">הזז את כל הלו״ז:</span><button class="fx-mini" data-tsh="-30">−30׳</button><button class="fx-mini" data-tsh="-15">−15׳</button><button class="fx-mini" data-tsh="15">+15׳</button><button class="fx-mini" data-tsh="30">+30׳</button></div>' +
      '<div id="te-list" class="pl-items"></div>' +
      '<button class="btn btn-ghost btn-block" id="te-add">' + ic('plus') + 'הוסף פעילות</button>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="te-ok">' + ic('check') + 'שמור</button><button class="btn btn-ghost" id="te-x" aria-label="ביטול">' + ic('x') + '</button></div>', { noFocus: true });
    var host = m.querySelector('#te-list');
    // tapping outside / leaving saves instead of dropping the edits
    document.getElementById('modal-root')._autosave = function () { if (!dirty) return false; m.querySelector('#te-ok').click(); return true; };
    m.querySelector('#te-n').addEventListener('input', function () { dirty = true; });
    function paint(focusIdx) {
      host.innerHTML = items.length ? items.map(function (it, i) {
        return '<div class="pl-item" style="--cat:' + SC().catColor(it.category) + '"><input type="time" value="' + it.time + '" data-tt="' + i + '" aria-label="שעה"><input type="text" value="' + esc(it.title) + '" data-tn="' + i + '" maxlength="80" placeholder="מה עושים?" aria-label="פעילות">' +
          '<select data-tc="' + i + '" aria-label="קטגוריה">' + Object.keys(cats).map(function (c) { return '<option value="' + c + '"' + (c === it.category ? ' selected' : '') + '>' + esc(cats[c].label) + '</option>'; }).join('') + '</select>' +
          '<span class="pl-item-b"><button class="fx-mini" data-tcp="' + i + '" aria-label="שכפל פעילות" title="שכפל">⧉</button><button class="fx-mini" data-tx="' + i + '" aria-label="מחק פעילות">×</button></span></div>';
      }).join('') : '<p class="page-sub">אין פעילויות עדיין.</p>';
      if (focusIdx != null) { var f = host.querySelector('[data-tn="' + focusIdx + '"]'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); } }
    }
    paint();
    var sortItems = function () { items.sort(function (a, b) { return a.time.localeCompare(b.time); }); };
    host.addEventListener('change', function (e) {
      var x = e.target, i;
      if ((i = x.dataset.tt) != null) { items[+i].time = x.value || items[+i].time; sortItems(); dirty = true; paint(); }
      else if ((i = x.dataset.tc) != null) { items[+i].category = x.value; dirty = true; paint(); }
    });
    host.addEventListener('input', function (e) { var i = e.target.dataset.tn; if (i != null) { items[+i].title = e.target.value; dirty = true; } });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tx != null) { items.splice(+b.dataset.tx, 1); dirty = true; paint(); }
      if (b.dataset.tcp != null) { var src = items[+b.dataset.tcp], cp = { time: m2t(t2m(src.time) + 15), title: src.title, category: src.category }; items.push(cp); sortItems(); dirty = true; paint(items.indexOf(cp)); }
    });
    U().on(m, '[data-tsh]', 'click', function (b) { var d = +b.dataset.tsh; items.forEach(function (it) { it.time = m2t(t2m(it.time) + d); }); sortItems(); dirty = true; paint(); });
    m.querySelector('#te-add').addEventListener('click', function () { var last = items[items.length - 1]; var it = { time: last ? m2t(t2m(last.time) + 30) : '08:00', title: '', category: last ? last.category : 'personal' }; items.push(it); sortItems(); dirty = true; paint(items.indexOf(it)); });
    m.querySelector('#te-x').addEventListener('click', function () { if (!dirty) { api().closeModal(); if (after) after(); return; } api().closeModal(); api().openConfirmModal('לצאת בלי לשמור את השינויים?', function () { if (after) after(); }, { confirmLabel: 'צא בלי לשמור' }); });
    m.querySelector('#te-ok').addEventListener('click', function () {
      var name = m.querySelector('#te-n').value.trim();
      if (!name) { api().toast('תן שם לסוג היום', 'error'); return; }
      var clean = items.filter(function (it) { return it.title.trim(); }).map(function (it) { return { time: it.time, title: it.title.trim(), category: it.category }; });
      var key = k || 'custom_' + api().uid();
      setTemplate(key, name, clean);
      api().closeModal();
      var isTodayType = todayKey() === key;
      var done = function () { SC().render(); api().toast('✓ "' + name + '" נשמר', 'success'); if (after) after(); };
      if (isTodayType) api().openConfirmModal('"' + name + '" הוא סוג היום של היום. להחיל את השינויים גם על הלוח של היום? (סימוני ✓ של פעילויות קיימות יישמרו)', function () { applyToDate(SC().todayDate(), key); done(); }, { onCancel: done, danger: false, confirmLabel: 'החל גם על היום', title: 'גם להיום?' });
      else done();
    });
  }

  F.planner = { openManager: openManager, editTemplate: editTemplate, dupDialog: dupDialog, applyToDate: applyToDate, pickTypeFor: pickTypeFor, freshTasks: freshTasks };
})();
