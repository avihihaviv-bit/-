/* Maslul fun extras:
   - 🎡 "מה עכשיו?" wheel that picks one of today's open tasks (or a small idea) when you can't decide
   - ✉️ time capsule: a letter to your future self that stays locked until a date you choose
   - 🎉 confetti + XP bonus the moment every daily habit is done
   Loaded after features.js; only uses MaslulFeatures' public hooks. */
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
  function reduced() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ================= confetti ================= */
  function confetti(n) {
    if (reduced()) return;
    var cv = document.createElement('canvas');
    cv.className = 'cl-confetti'; cv.setAttribute('aria-hidden', 'true');
    var dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    var colors = ['#14b8a6', '#f59e0b', '#ef4444', '#6366f1', '#22c55e', '#ec4899'], ps = [];
    for (var i = 0; i < (n || 140); i++) ps.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: colors[i % colors.length] });
    var t0 = performance.now();
    (function frame(t) {
      var el = t - t0; ctx.clearRect(0, 0, W, H);
      ps.forEach(function (p) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - el / 2600); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (el < 2600) requestAnimationFrame(frame); else cv.remove();
    })(t0);
  }

  function dailyHabits() { return (S().customHabits || []).filter(function (h) { return h.freq !== 'weekly' && !h.archived; }); }
  function allHabitsDone() {
    var st = S(), hs = dailyHabits();
    return hs.length >= 2 && hs.every(function (h) { return C.habitDoneOn(h, st.habitLog || {}, st.habitValues || {}, tk()); });
  }
  var wasAll = null;
  function checkAllHabits() {
    var now; try { now = allHabitsDone(); } catch (e) { return; }
    if (wasAll === false && now) {
      confetti();
      var got = api().grantXPOnce('allhabits:' + tk(), 30, 'bonus', { label: 'כל ההרגלים' });
      api().toast('🎉 כל ההרגלים של היום הושלמו!' + (got ? ' +30 XP' : ''), 'success');
      if (got) api().flushXP();
    }
    wasAll = now;
  }

  /* ================= wheel ================= */
  var IDEAS = ['10 דקות סידור', 'כוס מים והליכה קצרה', '5 דקות מתיחות', 'לקרוא 10 עמודים', 'לתרגל פסנתר 10 דקות', 'לכתוב 3 דברים שאני מודה עליהם', 'לסדר את השולחן', '20 שכיבות סמיכה', 'לשלוח הודעה למישהו שאני אוהב', 'סשן ריכוז של 25 דקות'];
  function wheelItems() {
    var open = C.filterTasks(U().tasks(), { view: 'today' }, tk()).filter(function (t) { return t.status !== 'done'; });
    if (open.length >= 2) return { fromTasks: true, items: open.slice(0, 8).map(function (t) { return { label: t.title, task: t }; }) };
    var pool = IDEAS.slice().sort(function () { return Math.random() - .5; }).slice(0, 6);
    return { fromTasks: false, items: pool.map(function (x) { return { label: x }; }) };
  }
  var WCOL = ['#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#22c55e', '#0ea5e9', '#ef4444', '#a855f7'];
  function wheelSvg(items) {
    var n = items.length, R = 120, out = '';
    items.forEach(function (it, i) {
      var a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
      var x0 = R + R * Math.cos(a0), y0 = R + R * Math.sin(a0), x1 = R + R * Math.cos(a1), y1 = R + R * Math.sin(a1);
      out += '<path d="M' + R + ',' + R + ' L' + x0.toFixed(1) + ',' + y0.toFixed(1) + ' A' + R + ',' + R + ' 0 ' + (n === 1 ? 1 : 0) + ',1 ' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' Z" fill="' + WCOL[i % WCOL.length] + '"/>';
      var lbl = it.label.length > 14 ? it.label.slice(0, 13) + '…' : it.label, deg = am * 180 / Math.PI; if (deg > 90 && deg < 270) deg -= 180;
      out += '<text x="' + (R + R * .6 * Math.cos(am)).toFixed(1) + '" y="' + (R + R * .6 * Math.sin(am)).toFixed(1) + '" transform="rotate(' + deg.toFixed(1) + ' ' + (R + R * .6 * Math.cos(am)).toFixed(1) + ' ' + (R + R * .6 * Math.sin(am)).toFixed(1) + ')" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="11" font-weight="600">' + esc(lbl) + '</text>';
    });
    return '<svg viewBox="0 0 240 240" class="cl-wheel-svg" role="img" aria-label="גלגל">' + out + '<circle cx="120" cy="120" r="16" fill="var(--surface)"/></svg>';
  }
  function openWheel() {
    var w = wheelItems();
    var m = U().openModal('<h3>🎡 מה עושים עכשיו?</h3><p class="page-sub">' + (w.fromTasks ? 'לא יודע במה להתחיל? הגלגל יבחר אחת מהמשימות הפתוחות של היום.' : 'אין מספיק משימות פתוחות להיום, אז הגלגל יבחר רעיון קטן.') + '</p>' +
      '<div class="cl-wheel"><div class="cl-pointer" aria-hidden="true">▼</div><div class="cl-rot" id="wh-rot">' + wheelSvg(w.items) + '</div></div>' +
      '<div class="cl-result" id="wh-res" aria-live="polite"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="wh-spin">🎡 סובב</button><button class="btn btn-ghost" id="wh-x" aria-label="סגור">' + ic('x') + '</button></div>', { noFocus: true });
    var rot = 0, busy = false, rotEl = m.querySelector('#wh-rot');
    m.querySelector('#wh-x').addEventListener('click', api().closeModal);
    m.querySelector('#wh-spin').addEventListener('click', function () {
      if (busy) return; busy = true;
      var n = w.items.length, pick = Math.floor(Math.random() * n);
      // slice `pick` is centred at angle (pick+.5)/n of a turn from the top; rotate so it lands under the pointer
      var target = 360 - ((pick + .5) / n) * 360;
      rot = rot - (rot % 360) + 360 * 5 + target;
      rotEl.style.transition = reduced() ? 'none' : 'transform 3.2s cubic-bezier(.17,.67,.21,1)';
      rotEl.style.transform = 'rotate(' + rot + 'deg)';
      m.querySelector('#wh-res').innerHTML = '';
      setTimeout(function () {
        busy = false;
        var it = w.items[pick];
        m.querySelector('#wh-res').innerHTML = '<div class="cl-pick">👉 <b>' + esc(it.label) + '</b></div><div class="fx-btn-row">' +
          (it.task ? '<button class="btn btn-primary btn-sm" id="wh-focus">' + ic('play') + 'התחל ריכוז על זה</button>' : '<button class="btn btn-primary btn-sm" id="wh-add">' + ic('plus') + 'הוסף כמשימה להיום</button>') +
          '<button class="btn btn-ghost btn-sm" id="wh-again">סובב שוב</button></div>';
        var f = m.querySelector('#wh-focus'); if (f) f.addEventListener('click', function () { api().closeModal(); api().showPanel('focus'); });
        var a = m.querySelector('#wh-add'); if (a) a.addEventListener('click', function () { U().addTask({ title: it.label, due: tk() }); api().closeModal(); api().toast('נוסף למשימות של היום', 'success'); api().rerender(); });
        m.querySelector('#wh-again').addEventListener('click', function () { m.querySelector('#wh-spin').click(); });
      }, reduced() ? 50 : 3300);
    });
  }

  /* ================= time capsule ================= */
  function caps() { var st = S(); if (!Array.isArray(st.capsules)) st.capsules = []; return st.capsules; }
  function addDaysKey(n) { var d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + U().pad(d.getMonth() + 1) + '-' + U().pad(d.getDate()); }
  function daysUntil(k) { var a = new Date(k + 'T00:00:00'), b = new Date(tk() + 'T00:00:00'); return Math.round((a - b) / 86400000); }
  function ready(c) { return daysUntil(c.openOn) <= 0; }
  function heDate(k) { return new Date(k + 'T00:00:00').toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function openNewCapsule(after) {
    var m = U().openModal('<h3>✉️ מכתב לעצמי בעתיד</h3><p class="page-sub">כתוב לעצמך מה אתה מרגיש, מה המטרות שלך ומה אתה מקווה שיקרה. המכתב יינעל ותוכל לקרוא אותו רק בתאריך שתבחר.</p>' +
      '<div class="field"><label for="tc-text">המכתב</label><textarea id="tc-text" rows="6" placeholder="היי אני מהעתיד…"></textarea></div>' +
      '<div class="field"><label>מתי לפתוח?</label><div class="cl-chips" id="tc-when">' +
        [[7, 'בעוד שבוע'], [30, 'בעוד חודש'], [90, 'בעוד 3 חודשים'], [365, 'בעוד שנה']].map(function (o, i) { return '<button type="button" class="cl-chip' + (i === 1 ? ' on' : '') + '" data-days="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
      '</div><input type="date" id="tc-date" value="' + addDaysKey(30) + '" min="' + addDaysKey(1) + '" style="margin-top:8px;"></div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="tc-save">🔒 נעל את המכתב</button><button class="btn btn-ghost" id="tc-x" aria-label="ביטול">' + ic('x') + '</button></div>');
    var dateIn = m.querySelector('#tc-date');
    U().on(m, '[data-days]', 'click', function (b) { m.querySelectorAll('[data-days]').forEach(function (x) { x.classList.toggle('on', x === b); }); dateIn.value = addDaysKey(+b.dataset.days); });
    m.querySelector('#tc-x').addEventListener('click', api().closeModal);
    m.querySelector('#tc-save').addEventListener('click', function () {
      var text = m.querySelector('#tc-text').value.trim(), d = dateIn.value;
      if (!text) { api().toast('כתוב משהו במכתב', 'error'); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || daysUntil(d) < 1) { api().toast('בחר תאריך עתידי', 'error'); return; }
      caps().push({ id: api().uid(), text: text, created: tk(), openOn: d, opened: false });
      save(); api().closeModal();
      api().toast('🔒 המכתב נעול עד ' + heDate(d), 'success');
      if (after) after(); else api().rerender();
    });
  }
  function openCapsule(id) {
    var c = caps().filter(function (x) { return x.id === id; })[0]; if (!c) return;
    if (!ready(c)) { api().toast('🔒 נפתח בעוד ' + daysUntil(c.openOn) + ' ימים', 'error'); return; }
    var first = !c.opened;
    c.opened = true; save();
    if (first) confetti(90);
    var m = U().openModal('<h3>✉️ מכתב מ-' + heDate(c.created) + '</h3><div class="cl-letter">' + esc(c.text).replace(/\n/g, '<br>') + '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="tc-ok">' + ic('check') + 'סגור</button><button class="btn btn-ghost" id="tc-del">' + ic('trash') + 'מחק</button></div>');
    m.querySelector('#tc-ok').addEventListener('click', function () { api().closeModal(); api().rerender(); });
    m.querySelector('#tc-del').addEventListener('click', function () {
      api().closeModal(); api().openConfirmModal('למחוק את המכתב? אי אפשר לשחזר אותו.', function () { removeCap(c.id); });
    });
  }
  function removeCap(id) { var st = S(); st.capsules = caps().filter(function (x) { return x.id !== id; }); save(); api().rerender(); }
  function capsuleCard(full) {
    var list = caps().slice().sort(function (a, b) { return a.openOn < b.openOn ? -1 : 1; });
    var readyN = list.filter(function (c) { return ready(c) && !c.opened; }).length;
    var rows = list.slice(0, full ? 50 : 3).map(function (c) {
      var r = ready(c), d = daysUntil(c.openOn);
      return '<button class="cl-cap' + (r ? ' ready' : '') + (r && !c.opened ? ' new' : '') + '" data-cap="' + c.id + '"><span>' + (r ? (c.opened ? '📖' : '💌') : '🔒') + '</span><span class="cl-cap-t">' + (r ? (c.opened ? 'מכתב מ-' + heDate(c.created) : 'מכתב חדש מחכה לך!') : 'נפתח ב-' + heDate(c.openOn)) + '</span><span class="page-sub">' + (r ? '' : 'עוד ' + d + ' ימים') + '</span></button>';
    }).join('');
    return '<div class="card"><div class="fx-row-between"><h3>✉️ קפסולת זמן' + (readyN ? ' <span class="cl-dot">' + readyN + '</span>' : '') + '</h3><button class="btn btn-ghost btn-sm" data-cap-new>' + ic('plus') + 'מכתב חדש</button></div>' +
      (rows ? '<div class="cl-caps">' + rows + '</div>' : '<p class="page-sub">כתוב מכתב לעצמך בעתיד. הוא יינעל עד התאריך שתבחר.</p>') + '</div>';
  }
  function wireCaps(n) {
    U().on(n, '[data-cap-new]', 'click', function () { openNewCapsule(); });
    U().on(n, '[data-cap]', 'click', function (b) { openCapsule(b.dataset.cap); });
  }

  /* ================= widgets ================= */
  F.widgets.wheel = {
    label: 'גלגל "מה עכשיו?"',
    html: function () { return '<div class="card fx-row-between"><div><h3>🎡 לא יודע במה להתחיל?</h3><div class="page-sub">הגלגל יבחר בשבילך</div></div><button class="btn btn-primary" data-wheel>סובב</button></div>'; },
    wire: function (n) { U().on(n, '[data-wheel]', 'click', openWheel); }
  };
  F.widgets.capsule = { label: 'קפסולת זמן', html: function () { return capsuleCard(false); }, wire: wireCaps };

  var origBoot = F.boot;
  F.boot = function (bridge) {
    origBoot(bridge);
    try { wasAll = allHabitsDone(); } catch (e) { wasAll = null; }
    setInterval(checkAllHabits, 1200);
    // a letter that just unlocked: tell the user once per day
    setTimeout(function () {
      var n = caps().filter(function (c) { return ready(c) && !c.opened; }).length, p = S().prefs || {};
      if (n && p.capNotified !== tk()) { p.capNotified = tk(); save(); api().toast('💌 יש לך ' + (n > 1 ? n + ' מכתבים' : 'מכתב') + ' מהעבר! פתח במסך הבית', 'success'); }
    }, 2500);
  };
  F.cool = { confetti: confetti, openWheel: openWheel, openNewCapsule: openNewCapsule, openCapsule: openCapsule, allHabitsDone: allHabitsDone };
})();
