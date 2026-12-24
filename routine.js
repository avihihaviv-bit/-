/* Maslul routine details: every activity in the daily routine can have a description
   (e.g. what's in the home workout, which page of the learning site, a link).
   It is hidden in the list and shows only when you tap the activity.
   Stored per activity NAME so it appears on every day; "only today" is optional. */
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

  function info(t) { try { return C.activityInfo(S().activityNotes, t); } catch (e) { return null; } }
  F.hasActivityInfo = function (t) { return !!info(t); };

  // text -> safe HTML: escaped, line breaks kept, bullet lines tidy, http(s) links clickable
  function richText(text) {
    var lines = esc(text).split('\n'), out = [], inList = false;
    lines.forEach(function (line) {
      var l = line.replace(/(https?:\/\/[^\s<]+)/g, function (u) { var clean = u.replace(/[.,;:!?)]+$/, ''), tail = u.slice(clean.length); return '<a href="' + clean + '" target="_blank" rel="noopener noreferrer">' + clean + '</a>' + tail; });
      var isLi = /^\s*([-•*]|\d+[.)])\s+/.test(line);
      if (isLi && !inList) { out.push('<ul>'); inList = true; }
      if (!isLi && inList) { out.push('</ul>'); inList = false; }
      if (isLi) out.push('<li>' + l.replace(/^\s*([-•*]|\d+[.)])\s+/, '') + '</li>');
      else if (l.trim()) out.push('<p>' + l + '</p>');
      else out.push('<div class="rt-gap"></div>');
    });
    if (inList) out.push('</ul>');
    return out.join('');
  }

  function openActivity(t) {
    if (!t) return;
    var key = C.activityKey(t.title);
    var m = U().openModal('', { noFocus: true });
    m.classList.add('rt-sheet');
    var mode = 'view';

    var root = document.getElementById('modal-root');
    function paint() {
      var cur = info(t), done = !!t.done;
      root._autosave = null;
      if (mode === 'view') {
        m.innerHTML =
          '<div class="rt-head"><div class="rt-time num" dir="ltr">' + esc(t.time) + '</div><h3 class="rt-title">' + esc(t.title) + '</h3>' +
            (done ? '<span class="fx-chip fx-chip-accent">בוצע ✓</span>' : '') + '</div>' +
          (cur ? '<div class="rt-body">' + richText(cur.text) + '</div>' +
              '<div class="page-sub rt-scope">' + (cur.scope === 'day' ? 'תיאור ליום הזה בלבד' : 'התיאור הזה מופיע בכל הימים שבהם יש "' + esc(t.title) + '"') + '</div>'
            : '<div class="rt-empty">' + ic('note') + '<div><b>עוד אין תיאור לפעילות הזאת</b><div class="page-sub">אפשר לכתוב מה עושים בה: תרגילים, סדר, קישור לאתר, זמן, מה להכין.</div></div></div>') +
          '<div class="modal-actions rt-actions">' +
            (!done ? '<button class="btn btn-primary" id="rt-done">' + ic('check') + 'סיימתי</button>' : '') +
            '<button class="btn ' + (cur ? 'btn-ghost' : 'btn-primary') + '" id="rt-edit-txt">' + ic('edit') + (cur ? 'ערוך תיאור' : 'כתוב תיאור') + '</button>' +
            '<button class="btn btn-ghost" id="rt-edit-act" aria-label="ערוך שעה, שם או קטגוריה">' + ic('calendar') + 'שעה ושם</button>' +
            '<button class="btn btn-ghost" id="rt-close" aria-label="סגור">' + ic('x') + '</button>' +
          '</div>';
        m.querySelector('#rt-close').addEventListener('click', api().closeModal);
        m.querySelector('#rt-edit-txt').addEventListener('click', function () { mode = 'edit'; paint(); });
        m.querySelector('#rt-edit-act').addEventListener('click', function () { api().closeModal(); api().openTaskModal(t); });
        var d = m.querySelector('#rt-done');
        if (d) d.addEventListener('click', function () { api().setRoutineDone(t.id, true); api().flushXP(d); api().closeModal(); api().toast('בוצע ✓', 'success'); api().rerender(); });
      } else {
        var dayOnly = !!(t.notes && String(t.notes).trim()) && (!S().activityNotes[key] || !S().activityNotes[key].text);
        var text = cur ? cur.text : '';
        m.innerHTML =
          '<h3 class="rt-title">תיאור: ' + esc(t.title) + '</h3>' +
          '<div class="field"><label for="rt-text">מה עושים בפעילות הזאת?</label>' +
            '<textarea id="rt-text" rows="9" maxlength="4000" placeholder="למשל:&#10;- 3 סטים שכיבות סמיכה&#10;- 3 סטים בטן&#10;- 10 דקות מתיחות&#10;&#10;אפשר להדביק קישור: https://…">' + esc(text) + '</textarea></div>' +
          '<label class="rt-day"><input type="checkbox" id="rt-dayonly"' + ((cur && cur.scope === 'day') || (!cur && false) ? ' checked' : '') + '> <span>רק ליום הזה<br><span class="page-sub">אם לא מסומן, התיאור יופיע בכל הימים שבהם יש "' + esc(t.title) + '"</span></span></label>' +
          '<div class="modal-actions"><button class="btn btn-primary btn-block" id="rt-save">' + ic('check') + 'שמור</button>' + (cur ? '<button class="btn btn-danger" id="rt-del" aria-label="מחק תיאור">' + ic('trash') + '</button>' : '') + '<button class="btn btn-ghost" id="rt-cancel" aria-label="ביטול">' + ic('x') + '</button></div>';
        var ta = m.querySelector('#rt-text'), startDay = m.querySelector('#rt-dayonly').checked;
        // leaving while editing keeps what was typed
        root._autosave = function () { if (ta.value.trim() !== String(text || '').trim() || m.querySelector('#rt-dayonly').checked !== startDay) m.querySelector('#rt-save').click(); return false; };
        setTimeout(function () { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }, 40);
        m.querySelector('#rt-cancel').addEventListener('click', function () { mode = 'view'; paint(); });
        m.querySelector('#rt-save').addEventListener('click', function () {
          var v = ta.value.trim(), dayOnly2 = m.querySelector('#rt-dayonly').checked;
          if (dayOnly2) { t.notes = v; }
          else {
            t.notes = ''; // the all-days text must be the one shown
            if (v) S().activityNotes[key] = { text: v, updatedAt: Date.now() }; else delete S().activityNotes[key];
          }
          save(); api().toast(v ? 'התיאור נשמר' : 'התיאור נמחק', 'success'); mode = 'view'; paint(); api().rerender();
        });
        var del = m.querySelector('#rt-del');
        if (del) del.addEventListener('click', function () {
          api().openConfirmModal('למחוק את התיאור של "' + t.title + '"?' + (cur.scope === 'all' ? ' הוא יימחק מכל הימים.' : ''), function () {
            t.notes = ''; delete S().activityNotes[key]; save(); api().toast('התיאור נמחק'); api().rerender();
          });
        });
      }
    }
    paint();
  }
  F.openActivity = openActivity;

  /* ---------- running late: shift today only, the next rest absorbs it ---------- */
  function todayList() { var k = U().todayKey(); return (S().tasksByDate[k] || []).slice().sort(function (a, b) { return a.time.localeCompare(b.time); }); }
  function startIndex(list) {
    var now = api().nowNextLater().now, d = new Date(), nm = d.getHours() * 60 + d.getMinutes();
    if (now && !now.done) { var i = list.indexOf(now); if (i < 0) i = list.map(function (x) { return x.id; }).indexOf(now.id); if (i >= 0) return i; }
    for (var j = 0; j < list.length; j++) { var p = list[j].time.split(':'); if (!list[j].done && (+p[0]) * 60 + (+p[1]) >= nm) return j; }
    return -1;
  }
  function openLate() {
    var list = todayList(), si = startIndex(list), delay = 10, takeFrom = null;
    var m = U().openModal('', { noFocus: true });
    function paint() {
      if (si < 0) { m.innerHTML = '<h3>⏰ אני מאחר</h3><p class="page-sub">אין יותר פעילויות היום שאפשר להזיז.</p><div class="modal-actions"><button class="btn btn-ghost btn-block" id="lt-x">סגור</button></div>'; m.querySelector('#lt-x').addEventListener('click', api().closeModal); return; }
      var REST = /מנוחה|הפסקה|חופשי|פנאי|זמן פנוי/;
      var auto = C.planDelay(list, si, delay);
      var needAsk = auto.leftover > 0;
      var plan = takeFrom ? C.planDelay(list, si, delay, function (t) { return t.id === takeFrom || REST.test(t.title || ''); }) : auto;
      var later = list.slice(si + 1).filter(function (t) { return !t.done; });
      m.innerHTML = '<h3>⏰ אני מאחר</h3><p class="page-sub">בכמה דקות? הפעילויות זזות קדימה רק להיום, עד המנוחה הבאה, והמנוחה מתקצרת.</p>' +
        '<div class="lt-chips">' + [5, 10, 15, 20, 30, 45].map(function (n) { return '<button class="ft-chip' + (n === delay ? ' on' : '') + '" data-lt="' + n + '">' + n + ' דק׳</button>'; }).join('') +
          '<label class="lt-custom"><input type="number" id="lt-in" min="1" max="180" value="' + delay + '" inputmode="numeric"> דק׳</label></div>' +
        '<div class="lt-preview">' + plan.changes.map(function (c) { return '<div class="lt-row' + (plan.absorbedBy && plan.absorbedBy.id === c.id ? ' rest' : '') + '"><span>' + esc(c.title) + '</span><span class="num" dir="ltr"><s>' + c.from + '</s> → <b>' + c.to + '</b></span></div>'; }).join('') + '</div>' +
        (needAsk && later.length ? '<div class="lt-ask"><b>' + (auto.absorbedBy ? 'המנוחה קצרה מדי.' : 'אין מנוחה בהמשך היום.') + ' ממה לקחת את הזמן?</b><div class="page-sub">הפעילות שתבחר תתקצר, ומה שאחריה יישאר בזמן.</div><div class="lt-chips">' +
          later.map(function (t) { return '<button class="ft-chip' + (takeFrom === t.id ? ' on' : '') + '" data-take="' + t.id + '">' + esc(t.time + ' ' + t.title) + '</button>'; }).join('') +
          '<button class="ft-chip' + (!takeFrom ? ' on' : '') + '" data-take="">לא לקצר, להזיז הכל</button></div></div>' : '') +
        '<div class="lt-sum">' + (plan.absorbedBy ? (plan.leftover ? '⚠️ ה"' + esc(plan.absorbedBy.title) + '" קצרה מדי וספגה רק ' + plan.absorbedBy.shortenedBy + ' דק׳, ושאר הפעילויות זזות ב-' + plan.leftover + ' דק׳.' : '✓ ה"' + esc(plan.absorbedBy.title) + '" מתקצרת ב-' + plan.absorbedBy.shortenedBy + ' דק׳, ומה שאחריה נשאר בזמן.') : (plan.leftover ? '⚠️ אין מנוחה בהמשך היום, אז כל הפעילויות זזות ב-' + delay + ' דק׳.' : '')) + '</div>' +
        '<div class="modal-actions"><button class="btn btn-primary btn-block" id="lt-go">' + ic('check') + 'הזז ' + plan.changes.length + ' פעילויות</button><button class="btn btn-ghost" id="lt-x" aria-label="ביטול">' + ic('x') + '</button></div>';
      U().on(m, '[data-lt]', 'click', function (b) { delay = +b.dataset.lt; paint(); });
      U().on(m, '[data-take]', 'click', function (b) { takeFrom = b.dataset.take || null; paint(); });
      var inp = m.querySelector('#lt-in'); inp.addEventListener('change', function () { var v = Math.round(+inp.value); if (v >= 1 && v <= 180) { delay = v; paint(); } });
      m.querySelector('#lt-x').addEventListener('click', api().closeModal);
      m.querySelector('#lt-go').addEventListener('click', function () {
        var byId = {}; list.forEach(function (t) { byId[t.id] = t; });
        var prev = {}; plan.changes.forEach(function (c) { prev[c.id] = c.from; byId[c.id].time = c.to; });
        S().delayUndo = S().delayUndo || {}; S().delayUndo[U().todayKey()] = { prev: prev, minutes: delay, at: Date.now() };
        save(); api().closeModal(); api().toast('הלוח של היום זז ב-' + delay + ' דק׳', 'success'); api().rerender();
      });
    }
    paint();
  }
  function undoLate() {
    var k = U().todayKey(), u = (S().delayUndo || {})[k]; if (!u) return;
    (S().tasksByDate[k] || []).forEach(function (t) { if (u.prev[t.id]) t.time = u.prev[t.id]; });
    delete S().delayUndo[k]; save(); api().toast('השעות חזרו למקור'); api().rerender();
  }
  var prevSched = F.hooks.schedule;
  F.hooks.schedule = function (el) {
    if (prevSched) prevSched(el);
    var bar = el.querySelector('.fx-routine-bar > div:last-child') || el.querySelector('.page-head');
    if (!bar || el.querySelector('#lt-btn')) return;
    var b = document.createElement('button'); b.className = 'btn btn-ghost btn-sm'; b.id = 'lt-btn'; b.textContent = '⏰ אני מאחר';
    b.addEventListener('click', openLate); bar.appendChild(b);
    var u = (S().delayUndo || {})[U().todayKey()];
    if (u) { var ub = document.createElement('button'); ub.className = 'btn btn-ghost btn-sm'; ub.id = 'lt-undo'; ub.textContent = '↩ בטל הזזה (' + u.minutes + ' דק׳)'; ub.addEventListener('click', undoLate); bar.appendChild(ub); }
  };
  F.openLate = openLate;

  // dashboard "now" card: add a details button
  var prevDash = F.hooks.dashboard;
  F.hooks.dashboard = function (el) {
    if (prevDash) prevDash(el);
    var card = el.querySelector('.now-card'), act = card && card.querySelector('.now-actions');
    if (!act || act.querySelector('[data-now-details]')) return;
    var now = api().nowNextLater().now;
    if (!now) return;
    var b = document.createElement('button');
    b.className = 'btn btn-ghost btn-sm'; b.setAttribute('data-now-details', '1');
    b.innerHTML = ic('note') + (info(now) ? 'מה עושים' : 'פרטים');
    b.addEventListener('click', function () { openActivity(now); });
    act.insertBefore(b, act.firstChild.nextSibling);
  };
})();
