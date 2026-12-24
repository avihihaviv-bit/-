/* Maslul UX pass: small, app-wide improvements that don't belong to one feature.
   - goals: a real empty state with ready-made goals (each with steps), one tap to create
   - "עוד" sheet: one handle (was two), "recent pages" row on top
   - long pages on phones: a back-to-top pill */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function esc(x) { return U().esc(x); }

  var GOAL_IDEAS = [
    ['📚', 'לקרוא 12 ספרים השנה', ['לבחור את הספר הראשון', '10 עמודים ביום במשך שבוע', 'לסיים ספר ראשון', 'לסיים 3 ספרים', 'לסיים 6 ספרים', 'לסיים 12 ספרים']],
    ['🧗', '10 מתח ברצף', ['תלייה 30 שניות', 'מתח אחד מלא', '3 מתח ברצף', '5 מתח ברצף', '8 מתח ברצף', '10 מתח ברצף']],
    ['🎹', 'לנגן שיר שלם בפסנתר', ['לבחור שיר', 'יד ימין של הפתיחה', 'שתי ידיים בפתיחה', 'חצי שיר', 'שיר שלם לאט', 'שיר שלם בקצב']],
    ['💯', 'לשפר ממוצע בבית ספר', ['לרשום את כל המבחנים הקרובים', 'שעה למידה קבועה ביום', 'לסכם כל שיעור במשפט', 'ציון 90+ במבחן הבא']],
    ['♟', 'דירוג 1000 בשחמט', ['10 פאזלים ביום במשך שבוע', 'ללמוד פתיחה אחת לכל צבע', 'לנתח 5 משחקים', 'דירוג 800', 'דירוג 900', 'דירוג 1000']],
    ['💰', 'לחסוך 500 ₪', ['לקבוע סכום חודשי', 'חיסכון ראשון של 100 ₪', '250 ₪', '500 ₪']]
  ];
  function goalsEmpty(el) {
    if ((S().goals || []).length) return;
    var em = el.querySelector('.empty-msg'); if (!em || el.querySelector('.ux-goals-empty')) return;
    var box = document.createElement('div'); box.className = 'card ux-goals-empty';
    box.innerHTML = '<h3>🎯 מטרה אחת ברורה עדיפה על עשר מעורפלות</h3><p class="page-sub">יעד טוב מחולק לשלבים קטנים. בחר אחד מוכן (אפשר לערוך אחר כך) או צור משלך עם הכפתור למטה.</p>' +
      '<div class="ux-goal-ideas">' + GOAL_IDEAS.map(function (g, i) { return '<button class="ux-goal-idea" data-gidea="' + i + '"><span class="ux-gi-emo">' + g[0] + '</span><span><b>' + esc(g[1]) + '</b><span class="page-sub">' + g[2].length + ' שלבים · ' + esc(g[2][0]) + '…</span></span></button>'; }).join('') + '</div>';
    em.replaceWith(box);
    U().on(box, '[data-gidea]', 'click', function (b) {
      var g = GOAL_IDEAS[+b.dataset.gidea];
      S().goals.push({ id: api().uid(), title: g[1], targetDate: null, milestones: g[2].map(function (t) { return { id: api().uid(), title: t, done: false }; }), manualProgress: 0 });
      api().save(); api().toast('🎯 היעד "' + g[1] + '" נוסף עם ' + g[2].length + ' שלבים', 'success'); api().rerender();
    });
  }
  var prevGoals = F.hooks.goals;
  F.hooks.goals = function (el) { if (prevGoals) prevGoals(el); try { goalsEmpty(el); } catch (e) { console.error('ux goals', e); } };
  /* ---- recent pages in the "עוד" sheet ---- */
  function recents() { var p = S().prefs = S().prefs || {}; p.recentPanels = Array.isArray(p.recentPanels) ? p.recentPanels : []; return p.recentPanels; }
  function track(id) {
    if (!id || id === 'dashboard') return;
    var r = recents(), i = r.indexOf(id); if (i >= 0) r.splice(i, 1); r.unshift(id); if (r.length > 6) r.length = 6; api().save();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-more-panel],[data-panel]');
    if (b) track(b.dataset.morePanel || b.dataset.panel);
  }, true);
  function enhanceSheet(sheet) {
    if (sheet.dataset.uxDone) return; sheet.dataset.uxDone = '1';
    var ids = recents().filter(function (id) { return sheet.querySelector('[data-more-panel="' + id + '"]'); }).slice(0, 4);
    if (!ids.length) return;
    var grid = document.createElement('div'); grid.className = 'more-grid ux-recent';
    ids.forEach(function (id) {
      var t = sheet.querySelector('[data-more-panel="' + id + '"]').cloneNode(true);
      t.classList.remove('active'); t.removeAttribute('data-more-panel');
      t.addEventListener('click', function () { track(id); api().closeModal(); api().showPanel(id); });
      grid.appendChild(t);
    });
    var title = document.createElement('div'); title.className = 'more-group-title'; title.textContent = 'אחרונים';
    var first = sheet.querySelector('.more-group-title');
    if (first) { sheet.insertBefore(title, first); sheet.insertBefore(grid, first); }
  }
  var mr = document.getElementById('modal-root');
  if (mr && window.MutationObserver) new MutationObserver(function () { var sh = mr.querySelector('.more-sheet'); if (sh) enhanceSheet(sh); }).observe(mr, { childList: true, subtree: true });

  /* ---- accessibility: give every form field a name. Many forms use <label>X</label><input> side by side
     without "for"; screen readers (and voice control) then can't tell what the field is. ---- */
  function nameFields(root) {
    (root || document).querySelectorAll('input:not([type=hidden]):not([aria-label]), select:not([aria-label]), textarea:not([aria-label])').forEach(function (f) {
      if (f.id && document.querySelector('label[for="' + f.id + '"]')) return;
      if (f.closest('label')) return;
      var box = f.closest('.field, .xpval-field, .settings-row, .ft-field, .fx-field, .form-row'), txt = '';
      if (box) { var l = box.querySelector('label, .lbl'); if (l && !l.contains(f)) txt = l.textContent; }
      if (!txt && f.placeholder) txt = f.placeholder;
      if (!txt && f.previousElementSibling && /^(LABEL|SPAN|B|STRONG)$/.test(f.previousElementSibling.tagName)) txt = f.previousElementSibling.textContent;
      txt = (txt || '').replace(/\s+/g, ' ').trim();
      if (txt) f.setAttribute('aria-label', txt.slice(0, 80));
    });
  }
  var nfT = null;
  if (window.MutationObserver) new MutationObserver(function () { clearTimeout(nfT); nfT = setTimeout(function () { nameFields(document); }, 120); }).observe(document.body, { childList: true, subtree: true });
  setTimeout(function () { nameFields(document); }, 500);

  /* ---- back to top on long pages (phones) ---- */
  var topBtn = document.createElement('button');
  topBtn.className = 'ux-top'; topBtn.type = 'button'; topBtn.setAttribute('aria-label', 'חזרה למעלה'); topBtn.textContent = '↑ למעלה';
  topBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(topBtn);
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; topBtn.classList.toggle('on', window.scrollY > 1400 && window.innerWidth < 900); });
  }, { passive: true });
})();
