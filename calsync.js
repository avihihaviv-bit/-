/* Maslul calendar alerts: a web page can't vibrate once you leave it (iPhone suspends it right away).
   The phone's own calendar can: every routine activity becomes a calendar event with an alert at
   its start, so the phone rings or vibrates (silent mode: vibrate) even when the app is closed.
   Pure part (buildICS) is exported for node tests; the UI sits inside the chime settings card. */
(function () {
  'use strict';

  /* ---------- pure: iCalendar text ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(t) { return String(t == null ? '' : t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function utf8len(s) { var n = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); n += c < 0x80 ? 1 : c < 0x800 ? 2 : (c >= 0xd800 && c < 0xdc00) ? (i++, 4) : 3; } return n; }
  // RFC 5545: lines longer than 75 octets are folded (CRLF + space); never split inside a character
  function fold(line) {
    if (utf8len(line) <= 75) return line;
    var out = [], cur = '', lim = 75;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i], c = line.charCodeAt(i);
      if (c >= 0xd800 && c < 0xdc00 && i + 1 < line.length) { ch += line[i + 1]; i++; }
      if (utf8len(cur + ch) > lim) { out.push(cur); cur = ch; lim = 74; } else cur += ch;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  function stamp(date, hm) { var q = String(hm).split(':'); return date.replace(/-/g, '') + 'T' + pad(+q[0]) + pad(+q[1] || 0) + '00'; }
  function addMin(date, hm, add) {
    var q = date.split('-'), t = String(hm).split(':');
    var d = new Date(+q[0], +q[1] - 1, +q[2], +t[0], (+t[1] || 0) + add);
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function toMin(t) { var x = String(t || '').split(':'); return (+x[0]) * 60 + (+x[1] || 0); }
  /* days: [{ date: 'YYYY-MM-DD', items: [{ time: 'HH:MM', title }] }]
     opts: { before: minutes before the start for the alert (0 = at the start), now: Date (skip what already started), name } */
  function buildICS(days, opts) {
    opts = opts || {};
    var before = Math.max(0, Math.min(60, +opts.before || 0));
    var nowStamp = opts.now ? opts.now.getFullYear() + pad(opts.now.getMonth() + 1) + pad(opts.now.getDate()) + 'T' + pad(opts.now.getHours()) + pad(opts.now.getMinutes()) + '00' : null;
    var dtstamp = (opts.stamp || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maslul//Routine//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc(opts.name || 'מסלול - שגרה')];
    var count = 0;
    (days || []).forEach(function (d) {
      var items = (d.items || []).filter(function (x) { return /^\d{1,2}:\d{2}$/.test(String(x.time || '')) && String(x.title || '').trim(); })
        .slice().sort(function (a, b) { return toMin(a.time) - toMin(b.time); });
      items.forEach(function (it, i) {
        var start = stamp(d.date, it.time);
        if (nowStamp && start <= nowStamp) return;
        var nxt = items[i + 1], dur = nxt ? toMin(nxt.time) - toMin(it.time) : 15;
        if (dur <= 0) dur = 5; if (dur > 180) dur = 180;
        var title = String(it.title).trim();
        L.push('BEGIN:VEVENT',
          'UID:maslul-' + d.date.replace(/-/g, '') + '-' + start.slice(9, 13) + '-' + hash(title) + '@maslul',
          'DTSTAMP:' + dtstamp, 'DTSTART:' + start, 'DTEND:' + addMin(d.date, it.time, dur),
          'SUMMARY:' + esc(title), 'TRANSP:TRANSPARENT',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(title), 'TRIGGER:' + (before ? '-PT' + before + 'M' : 'PT0M'), 'END:VALARM',
          'END:VEVENT');
        count++;
      });
    });
    L.push('END:VCALENDAR');
    return { text: L.map(fold).join('\r\n') + '\r\n', count: count };
  }
  var Cal = { buildICS: buildICS, fold: fold, utf8len: utf8len };
  if (typeof module !== 'undefined' && module.exports) module.exports = Cal;
  if (typeof window === 'undefined') return;

  /* ---------- app ---------- */
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function S() { return api().state(); }
  function save() { api().save(); }
  function h(x) { return F.util.esc(x); }
  function P() { var p = S().prefs; if (!p.calSync || typeof p.calSync !== 'object') p.calSync = { days: 14, before: 0, last: null, until: null }; return p.calSync; }
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // the real routine of each date: today's edited list if it exists, otherwise that date's day type
  function routineFor(k) {
    var live = (S().tasksByDate || {})[k];
    if (live && live.length) return live.map(function (t) { return { time: t.time, title: t.title }; });
    var sch = api().schedule, key = sch.keyForDate(C.parseKey(k)), tpl = sch.templates()[key];
    return tpl ? (tpl.items || []).map(function (t) { return { time: t.time, title: t.title }; }) : [];
  }
  function build() {
    var p = P(), today = F.util.todayKey(), days = [];
    for (var i = 0; i < p.days; i++) { var k = C.addDays(today, i); days.push({ date: k, items: routineFor(k) }); }
    return { r: buildICS(days, { before: p.before, now: new Date() }), until: C.addDays(today, p.days - 1) };
  }
  function deliver(text) {
    var name = 'maslul-routine-' + F.util.todayKey() + '.ics';
    // iPhone: a calendar file opened from a real web address shows "Add all"; a blob download in a home-screen app often does nothing
    if (isIOS && /^https?:/.test(location.protocol)) {
      var f = document.createElement('form'); f.method = 'POST'; f.action = '/api/ics'; f.target = '_blank'; f.style.display = 'none';
      var i = document.createElement('input'); i.type = 'hidden'; i.name = 'ics'; i.value = text; f.appendChild(i);
      document.body.appendChild(f); f.submit(); setTimeout(function () { f.remove(); }, 1000);
      return 'ios';
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return 'file';
  }

  function sectionHtml() {
    var p = P(), today = F.util.todayKey(), left = p.until ? Math.round((C.parseKey(p.until) - C.parseKey(today)) / 864e5) : null;
    return '<div class="cs-box" id="cs-box"><div class="lbl">📳 רטט גם כשהאפליקציה סגורה</div>' +
      '<p class="page-sub">אתר לא יכול לרטוט כשאתה באפליקציה אחרת (באייפון הוא נעצר מיד). היומן של הטלפון כן יכול: כל פעילות בשגרה נכנסת ליומן עם התראה בשעת ההתחלה, והטלפון רוטט או מצלצל גם כשהאפליקציה סגורה. במצב שקט זה רק רטט.</p>' +
      '<div class="cs-opts"><label>כמה ימים קדימה <select id="cs-days">' + [7, 14, 30].map(function (d) { return '<option value="' + d + '"' + (p.days === d ? ' selected' : '') + '>' + d + ' ימים</option>'; }).join('') + '</select></label>' +
      '<label>מתי להתריע <select id="cs-before">' + [[0, 'בדיוק בהתחלה'], [1, 'דקה לפני'], [2, '2 דקות לפני'], [5, '5 דקות לפני']].map(function (o) { return '<option value="' + o[0] + '"' + (p.before === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<button class="btn btn-primary btn-sm" id="cs-go">📅 הוסף את השגרה ליומן</button>' +
      (p.last ? '<p class="page-sub cs-status' + (left != null && left < 3 ? ' warn' : '') + '">נוסף לאחרונה ב-' + p.last.split('-').reverse().join('/') + ', מכסה עד ' + p.until.split('-').reverse().join('/') + (left != null && left < 3 ? '. ⚠️ כמעט נגמר, כדאי להוסיף שוב' : '') + '.</p>' : '') +
      '<details class="cs-help"><summary>איך זה עובד באייפון?</summary><ol>' +
        '<li>לחץ "הוסף את השגרה ליומן". ייפתח ספארי עם רשימת אירועים. לחץ "הוסף הכל" ובחר יומן (מומלץ ליצור יומן בשם "מסלול").</li>' +
        '<li>בהגדרות > צלילים ורטט > התראות יומן: בחר צליל, או "ללא" אם אתה רוצה רק רטט. ודא שהרטט פועל.</li>' +
        '<li>בהגדרות > יומן: ודא שההתראות של היומן מופעלות.</li>' +
        '<li>כששינית את השגרה, הוסף שוב. אם מופיעים אירועים כפולים, מחק את היומן "מסלול" ביומן של הטלפון והוסף מחדש.</li></ol></details>' +
      '</div>';
  }
  function wire(root) {
    var box = root.querySelector('#cs-box'); if (!box) return;
    var p = P();
    box.querySelector('#cs-days').addEventListener('change', function (e) { p.days = +e.target.value; save(); });
    box.querySelector('#cs-before').addEventListener('change', function (e) { p.before = +e.target.value; save(); });
    box.querySelector('#cs-go').addEventListener('click', function () {
      var b = build();
      if (!b.r.count) { api().toast('אין פעילויות קדימה בשגרה', 'error'); return; }
      var how = deliver(b.r.text);
      p.last = F.util.todayKey(); p.until = b.until; save();
      api().toast(b.r.count + ' פעילויות ' + (how === 'ios' ? 'נשלחו ליומן. לחץ "הוסף הכל" בחלון שנפתח' : 'בקובץ. פתח אותו כדי להוסיף ליומן'), 'success');
      var nb = document.createElement('div'); nb.innerHTML = sectionHtml(); box.replaceWith(nb.firstChild); wire(root);
    });
  }
  function mount(el) {
    var card = el.querySelector('#chime-card'); if (!card || card.querySelector('#cs-box')) return;
    var holder = document.createElement('div'); holder.innerHTML = sectionHtml();
    var h3 = card.querySelector('h3'); card.insertBefore(holder.firstChild, h3 ? h3.nextSibling : card.firstChild);
    wire(card);
  }
  var prev = F.hooks.settings;
  F.hooks.settings = function (el) { if (prev) prev(el); try { mount(el); } catch (e) { console.error('calsync', e); } };
  F.calSync = { build: build, routineFor: routineFor, buildICS: buildICS };
})();
