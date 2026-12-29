/* Maslul polish pass: less scrolling, nothing covering the content. Only changes what is shown first; no data is touched
   except two display preferences (prefs.homeOpen, prefs.doneOpen). */
(function () {
  'use strict';
  var F = window.MaslulFeatures;
  if (!F) return;
  function api() { return F.api(); }
  function S() { return api().state(); }
  function P() { var s = S(); return s.prefs = s.prefs || {}; }
  function ic(n) { return F.util.ic(n); }
  function chain(id, fn) { var prev = F.hooks[id]; F.hooks[id] = function (el) { if (prev) prev(el); try { fn(el); } catch (e) { console.error('polish ' + id, e); } }; }

  /* ---------- home: the first cards stay open, the rest is one tap away (phones only, see polish.css) ---------- */
  var HOME_FIRST = 6;
  function foldHome(el) {
    var dash = el.querySelector('.fx-dash'); if (!dash || el.querySelector('#po-home-more')) return;
    var rest = Array.prototype.slice.call(dash.children, HOME_FIRST); if (rest.length < 3) return;
    rest.forEach(function (n) { n.classList.add('po-fold'); });
    var b = document.createElement('button'); b.type = 'button'; b.id = 'po-home-more'; b.className = 'btn btn-ghost btn-block po-more';
    var paint = function () {
      var open = !!P().homeOpen; dash.classList.toggle('po-open', open);
      b.setAttribute('aria-expanded', open); b.textContent = open ? 'הצג פחות ▴' : 'עוד ' + rest.length + ' כרטיסים ▾';
    };
    b.addEventListener('click', function () {
      P().homeOpen = !P().homeOpen; api().save(); paint();
      if (!P().homeOpen) b.scrollIntoView({ block: 'center' });
    });
    dash.parentNode.insertBefore(b, dash.nextSibling); paint();
  }
  function homeHabits(el) {
    var w = el.querySelector('.fx-dash [data-w="habits"]'), h = w && w.querySelector('h3'); if (!h || h.querySelector('.po-count')) return;
    var all = w.querySelectorAll('.habit-toggle').length, done = w.querySelectorAll('.habit-toggle.done').length;
    var s = document.createElement('span'); s.className = 'po-count num'; s.dir = 'ltr'; s.textContent = done + '/' + all; h.appendChild(s);
  }
  chain('dashboard', function (el) { homeHabits(el); foldHome(el); });

  /* ---------- schedule: finished activities from earlier today fold into one line; rare tools fold too ---------- */
  function foldDone(el) {
    var tl = el.querySelector('#t-timeline'); if (!tl || el.querySelector('#po-done')) return;
    var now = new Date(), min = now.getHours() * 60 + now.getMinutes(), list = api().schedule.todayTasks(), byId = {};
    list.forEach(function (t) { byId[t.id] = t; });
    var old = Array.prototype.filter.call(tl.querySelectorAll('.t-item.done'), function (n) { var t = byId[n.dataset.id]; return t && api().timeToMin(t.time) < min; });
    if (old.length < 3) return;
    old.forEach(function (n) { n.classList.add('po-done-item'); });
    var b = document.createElement('button'); b.type = 'button'; b.id = 'po-done'; b.className = 'btn btn-ghost btn-sm po-done-btn';
    var paint = function () { var open = !!P().doneOpen; tl.classList.toggle('po-hide-done', !open); b.setAttribute('aria-expanded', open); b.textContent = '✓ ' + old.length + ' פעילויות שהושלמו ' + (open ? '▴' : '▾'); };
    b.addEventListener('click', function () { P().doneOpen = !P().doneOpen; api().save(); paint(); });
    tl.parentNode.insertBefore(b, tl); paint();
  }
  function foldTools(el) {
    var t = el.querySelector('.pl-tools'); if (!t || t.querySelector('#po-tools')) return;
    var rare = ['#pl-dup-today', '#pl-save-today'].map(function (q) { return t.querySelector(q); }).filter(Boolean); if (rare.length < 2) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'po-tools'; b.className = 'btn btn-ghost btn-sm'; b.textContent = '⋯'; b.setAttribute('aria-label', 'עוד פעולות ליום'); b.setAttribute('aria-expanded', 'false');
    rare.forEach(function (x) { x.classList.add('po-rare'); }); t.insertBefore(b, rare[0]);
    b.addEventListener('click', function () { b.setAttribute('aria-expanded', t.classList.toggle('po-open')); });
  }
  chain('schedule', function (el) { foldTools(el); foldDone(el); });

  /* ---------- habits: the list to tick comes first, the cold-shower timer after it ---------- */
  chain('habits', function (el) {
    var grid = el.querySelector(':scope > .grid-3'), cold = el.querySelector(':scope > .bo-cold');
    if (grid && cold && (cold.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING)) grid.parentNode.insertBefore(cold, grid.nextSibling);
  });

  /* ---------- settings: jump straight to a section ---------- */
  chain('settings', function (el) {
    var head = el.querySelector('.page-head'); if (!head || el.querySelector('.po-jump')) return;
    var cards = Array.prototype.filter.call(el.querySelectorAll('.card, .upd-card, .chime-card, .bo-card'), function (c) { return !(c.parentElement && c.parentElement.closest('.card')); });
    var items = cards.map(function (c) { var t = c.querySelector('h3, .lbl'); return t && t.textContent.trim() ? [t.textContent.trim() === 'שם' ? '👤 שם, מראה וגיבוי' : t.textContent.trim(), c] : null; }).filter(Boolean);
    if (items.length < 4) return;
    var nav = document.createElement('nav'); nav.className = 'po-jump'; nav.setAttribute('aria-label', 'קפיצה לחלק בהגדרות');
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'po-jump-b'; b.textContent = it[0];
      b.addEventListener('click', function () {
        it[1].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        it[1].classList.add('po-flash'); setTimeout(function () { it[1].classList.remove('po-flash'); }, 1200);
      });
      nav.appendChild(b);
    });
    head.parentNode.insertBefore(nav, head.nextSibling);
  });

  /* ---------- "+" button: out of the way while reading down or typing, back on scroll up ---------- */
  F.boot = (function (prev) { return function () {
    if (prev) prev.apply(this, arguments);
    try {
      var last = window.scrollY, root = document.documentElement;
      window.addEventListener('scroll', function () {
        var y = Math.max(0, window.scrollY), end = y + window.innerHeight >= root.scrollHeight - 4;
        if (y < 40) root.classList.remove('po-fab-off'); else if (Math.abs(y - last) > 8) root.classList.toggle('po-fab-off', y > last || end);
        if (Math.abs(y - last) > 8 || y < 40) last = y;
      }, { passive: true });
      var typing = function (t) { return t && /INPUT|TEXTAREA|SELECT/.test(t.tagName) && !/checkbox|radio|range|button/.test(t.type); };
      document.addEventListener('focusin', function (e) { root.classList.toggle('po-typing', !!typing(e.target)); });
      document.addEventListener('focusout', function () { root.classList.remove('po-typing'); });
    } catch (e) { console.error('polish boot', e); }
  }; })(F.boot);
})();
