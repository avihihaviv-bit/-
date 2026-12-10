/* Maslul UX pass: small, app-wide improvements that don't belong to one feature.
   - goals: a real empty state with ready-made goals (each with steps), one tap to create */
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
})();
