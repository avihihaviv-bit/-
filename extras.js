/* Maslul extras: update checker, what's-new, shortcuts help, more dashboard widgets,
   and additions to the classic screens (fitness, money, learning).
   Loaded after features.js; it only extends MaslulFeatures through its public hooks. */
(function () {
  'use strict';
  var F = window.MaslulFeatures, C = window.MaslulCore;
  if (!F || !C) return;
  var APP_VERSION = '2026.12.29.2';
  var CHANGELOG = [
    { v: '2026.12.29.2', items: ['מסך הבית קצר יותר בטלפון: הכרטיסים החשובים פתוחים, השאר בלחיצה אחת', 'כפתור ה-+ זז הצידה כשגוללים או מקלידים, ולא מסתיר תוכן', 'שגרה: פעילויות שסיימת מתקפלות, כדי להגיע ישר למה שנשאר', 'הרגלים: הרשימה לסימון ראשונה. הגדרות: קפיצה ישר לחלק שצריך', 'תיקונים: סימני וי הפוכים בשגרה, קפיצת זום באייפון בלחיצה על שדה, רווחים מיותרים וגופן לא אחיד'] },
    { v: '2026.12.29.1', items: ['כושר: שיא חדש נותן עכשיו 50 XP'] },
    { v: '2026.12.28.2', items: ['כושר: כל שיא חדש נותן 25 XP, גם בתרגילי משקל גוף, זמן וקליסטניקס'] },
    { v: '2026.12.28.1', items: ['מסע הגיבור: Evolution כל 10 רמות עם סמל, צבעים ומסגרת משלו (ארד, כסף, זהב, מיתי, קריסטל, קוסמי ועד מתעלה), ומסך Evolution חגיגי', 'פס רמה ומטבעות בכל מסך, אנימציה בהרווחה ובהוצאה, וארנק עם היסטוריה', 'חנות חדשה: דמויות, תלבושות, הילות, אפקטים, מסגרות, רקעים, סמלים, ערכות עיצוב ותארים, ב-6 דרגות נדירות', 'משימות יומיות, Boss שבועי, עץ יכולות עם 5 תחומים, תיבות פרסים, הישגים חדשים וסודיים, פרס כניסה יומי וחזרה לשגרה', 'בוסטרים פסיביים: 19 שדרוגים קבועים עם 5 דרגות ותקרה משותפת', 'ערכת עיצוב בז׳ כברירת מחדל (אפשר לחזור לקלאסי בחנות)'] },
    { v: '2026.12.25.2', items: ['אפליקציות: לימודים (Lumen), חד״כ, Glow Up וקלוריות. הקישורים לכושר ולקלוריות בשאר המסכים עודכנו לכתובות החדשות'] },
    { v: '2026.12.25.1', items: ['בהגדרות > רטט גם כשהאפליקציה סגורה: טבלה של איזה סוג יום בכל יום בשבוע (למשל ראשון יום ארוך, חמישי יום קצר). הלוח וההתראות מתעדכנים לפיה אוטומטית', 'התראות ביומן שחוזרות כל שבוע, בלי תאריך סיום ובלי צורך לחדש. אפשר לכבות התראות בימים מסוימים', 'כפתור ליצירת סוג יום חדש (שכפול של יום בית ספר ושינוי מה ששונה)'] },
    { v: '2026.12.24.10', items: ['רטט גם כשהאפליקציה סגורה: בהגדרות > צלצול במעבר פעילות > "הוסף את השגרה ליומן". כל פעילות נכנסת ליומן של הטלפון עם התראה, והטלפון רוטט גם כשאתה באפליקציה אחרת', 'אפשר לבחור כמה ימים קדימה (7/14/30) ומתי להתריע (בהתחלה או כמה דקות לפני)'] },
    { v: '2026.12.24.9', items: ['תוקן: הרגל האימון ציפה לאימון ביום רביעי (מנוחה) ודילג על שלישי (Legs). עכשיו ימי האימון נלקחים מהתוכנית, והרצף לא נשבר', 'מסך הבית: האימון של היום, מחר במבט אחד, פתק מהיר שהופך למשימה, כמה חלבון נשאר עם הוספה בלחיצה, ותזכורת גיבוי', 'אפשר להוסיף במסך הבית: מילת היום ס/ש, נשימה מודרכת, ימי הולדת, כמה עבר מהיום/שבוע/שנה', 'כושר: טיימר אינטרוולים, מונה חזרות, מתיחות ליום מנוחה, והצעה להשלים אימון שפספסת', 'תזונה: הוספה מהירה מהמאכלים שלי, "כמו אתמול", בקבוק חצי ליטר, שיתוף רשימת קניות, והארוחה הבאה מסומנת', 'הרגלים: טיימר 10 שניות למקלחת קרה שמסמן לבד. שינה: מחשבון שעת שינה לפי מחזורים. הגדרות: רטט קטן בסימון', 'נגישות: לכל כפתור ושדה יש שם לקוראי מסך'] },
    { v: '2026.12.24.8', items: ['תזונה לפי ימי האימון: א׳ Push, ב׳ Pull, ג׳ Legs, ד׳ מנוחה, ה׳ Upper, ו׳ Lower (לא חובה), ש׳ מנוחה. בכל יום אימון יש ארוחה לפני אימון (בננה, או ביום קצר פריכיות עם חמאת בוטנים, דבש ובננה) ואחרי אימון', 'לחיצה על מאכל פותחת עריכה: שם, חלבון וקלוריות מדויקים. הערכים נשמרים ב"המאכלים שלי" ומחושבים בכל מקום', 'ב"אכלתי עוד משהו" אפשר לכתוב חלבון וקלוריות, והם נזכרים לפעם הבאה'] },
    { v: '2026.12.24.7', items: ['תוכנית אימונים שבועית חדשה: א׳ Push, ב׳ Pull, ג׳ Legs, ד׳ מנוחה, ה׳ Upper, ו׳ Lower (לא חובה), ש׳ מנוחה', 'האימון של היום נבחר לפי היום בשבוע, ובימי מנוחה מופיע יום מנוחה. אפשר לשייך כל אימון ליום ולסמן "לא חובה". התוכנית הקודמת נשמרה ואפשר לחזור אליה מתבניות'] },
    { v: '2026.12.24.6', items: ['תזונה: רואים רק בוקר, צהריים, ערב ולפני/אחרי אימון. הביניים מוסתרים, ויש כפתור להציג אותם', 'לפני אימון: בננה, או פריכיות עם חמאת בוטנים ובננה ביום שמסיימים מוקדם. אחרי אימון: מעדן חלבון ופרי (בננה או תפוח)'] },
    { v: '2026.12.24.5', items: ['🔔 צלצול ורטט במעבר פעילות בשגרה: מפעילים בהגדרות, בוחרים סוג צלצול ועוצמה, ויש כפתור לנסות'] },
    { v: '2026.12.24.4', items: ['שגרה: שינויים נשמרים גם כשיוצאים מהחלון בלי ללחוץ שמור (לחיצה בחוץ, מעבר עמוד)', 'לחיצה על ✕ אחרי שינוי שואלת אם לשמור', 'לחיצה על סוג היום הנוכחי כבר לא מאפסת את הסימונים, ומעבר לסוג יום אחר שומר ✓ של פעילויות זהות'] },
    { v: '2026.12.24.3', items: ['שגרה: הוסרה הגרירה. שעה משנים רק דרך עריכת המשימה'] },
    { v: '2026.12.24.2', items: ['שגרה: לחיצה על ידית הגרירה כבר לא משנה את השעה. השעה משתנה רק כשגוררים משימה למקום אחר'] },
    { v: '2026.12.24.1', items: ['הרגל חדש: 🚿 10 שניות מקלחת קרה'] },
    { v: '2026.12.21.1', items: ['דיבור ס/ש: לשונית "בדיקת הגייה" חדשה. מקליטים מילה, והמערכת מודדת את תדרי הצליל עצמו (ניתוח ספקטרום, לא תמלול) ואומרת: נכון, לא נכון, או לא ניתן לקבוע', 'משוב על הצליל שבו טעית, עם הסבר איך לתקן, גרף ספקטרום, והשוואה לניסיון הקודם', 'מילים עם ס/ש בתחילה, באמצע ובסוף, זוגות מינימליים, השמעת הגייה, כיול לקול שלך, ניקוד ומעקב התקדמות', 'תוקנו זוגות שגויים (שַׂק ושָׂפָה נהגות עם ס)', 'כושר: מחשבון פלטות, 1RM עם טבלת אחוזים, סטים לחימום, מפת התאוששות שרירים, ותבניות תוכנית (כולל V-Taper) עם ביטול', 'תפריט "עוד": שורת עמודים אחרונים, ידית אחת. כפתור "למעלה" בעמודים ארוכים'] },
    { v: '2026.12.12.1', items: ['💡 טיפים לגוף: נוספו 36 כרטיסי טיפים מהמסמך שלך, ב-6 נושאים: טסטוסטרון, V Shape, הרכב גוף, מסת שריר, Glow Up ו-Debloat', 'כולל כל הסרטונים מהמסמך כקישורים שנפתחים בלחיצה, וחיפוש וסינון לפי נושא'] },
    { v: '2026.12.11.1', items: ['😴 עמוד שינה: רישום לילה ב-10 שניות, ממוצע, חוב שינה, עקביות שעת השינה, גרף 14 לילות ותובנות. מסמן לבד את "שינה בזמן"', '📚 עמוד קריאה: ספרים (קורא / רוצה לקרוא / סיימתי), +10 עמודים בלחיצה, יעד שנתי, רצף קריאה. 10 עמודים ביום מסמנים את הרגל הקריאה', '📓 עמוד יומן: שאלה יומית, 3 דברים שאני מודה עליהם, מצב רוח, חיפוש, ו"ביום הזה לפני…"', 'ווידג׳טים חדשים למסך הבית: שינה, הספר שאתה קורא, יומן', 'היועץ משלב שינה וקריאה בסיכום השבועי', 'מצב כהה: תפריטי בחירה כבר לא לבנים'] },
    { v: '2026.12.10.2', items: ['📄 שגרה: שכפול סוגי ימים. משכפלים יום, משנים רק את מה ששונה, ושומרים', '🗂 ניהול ימים: עריכת כל סוג יום (גם המובנים, עם שחזור למקור), הזזת כל הלו״ז ב-15/30 דק׳, שכפול פעילות', '📅 בחירה איזה סוג יום מגיע בכל יום בשבוע, ותכנון 7 הימים הקרובים בלחיצה', 'סיכום יומי: אחוז ביצוע, הפעילות הבאה, חלונות פנויים, שעת שינה וחלוקת הזמן לפי קטגוריה. משך כל פעילות מופיע ליד השעה', 'תוקן: אחרי סימון פעילות נעלמו "אני מאחר" ו"מצב פוקוס"', '💬 יועץ יומי חדש: שיחה, תמונת מצב, ועשרות סוגי שאלות (להוסיף/להזיז/להוריד פעילות, זמן פנוי, עייפות, שינה, מחר, מבחנים, סיכום שבוע). כל הצעה היא כפתור שעושה אותה', '🎯 יעדים: יעדים מוכנים עם שלבים בלחיצה', 'שדרוגים בעברית, ותיקון שורת הצעדים שנמעכה בטלפון'] },
    { v: '2026.12.10.1', items: ['📱 בטלפון: הכפתור הראשי של כל עמוד (+ פעילות, + משימה, תרגיל חדש…) עבר למטה, ליד האגודל', 'חלונות נפתחים מלמטה, וכפתור השמירה תמיד נשאר גלוי בתחתית', 'כל הכפתורים הקטנים הוגדלו לגודל אצבע: כפתורים, צ׳יפים, תיבות סימון, בחירות, כותרות נפתחות ועוד', 'בשנה בפיקסלים: כפתורי יום קודם/הבא אם נגעת בריבוע הלא נכון'] },
    { v: '2026.12.09.2', items: ['🤸 קליסטניקס: אימון מודרך לפי שגרה, תרגיל אחרי תרגיל עם טיימר מנוחה, וסיכום בסוף שמסמן את הרגל "אימון"', 'שגרות משלך + 4 תבניות מוכנות (גוף מלא, דחיפה, משיכה, רגליים וליבה)', 'סטופר להחזקות (פלאנק, L-sit) עם ספירה לאחור', 'משקל נוסף לתרגילים (מתח ומקבילים עם משקל) ושיאים שמתחשבים במשקל', '"היום נסה": יעד מוצע לפי האימון הקודם', 'לשונית התקדמות: לוח 12 שבועות, השוואה לשבוע שעבר לפי סוג, וגרף לכל תרגיל', 'עריכת סט (כולל תאריך) וכפתור "סיימתי להתאמן היום"'] },
    { v: '2026.12.09.1', items: ['♟ ניתוח משחק: אחוז דיוק, סימון טעויות (?!, ?, ??), גרף יתרון, "הרגעים החשובים שלך" והמסע שהיה עדיף', '📥 ייבוא משחקים מ-chess.com ו-lichess (PGN) לניתוח', '⚡ Puzzle Rush: כמה מטים תפתור ב-3 דקות', '🏰 מאמן סיומים: מלכה, צריח, שני צריחים ורגלי נגד מלך', 'גרירת כלים, צלילים, כלים שנאכלו ומאזן חומר, מד יתרון, 4 עיצובי לוח, כניעה וצפייה במסעים קודמים', 'מנוע חכם יותר שרואה מטים בכפייה אחרי שחים'] },
    { v: '2026.12.08.1', items: ['♟ עמוד שחמט: משחק נגד המחשב ב-3 רמות עם רמזים, 56 פאזלי מט ב-1 וב-2, 10 פתיחות עם מצב תרגול מהזיכרון, 7 שיעורים, משחק קואורדינטות, יומן משחקים, מעקב דירוג ותוכנית אימון יומית', '🤸 עמוד קליסטניקס: התרגילים שלך עם חזרות או שניות, רישום סטים, שיאים, יעדים, 6 סולמות התקדמות לסקילס', '💡 עמוד טיפים לגוף: טיפים משלך בנושאים שאתה בוחר, חיפוש, נעיצה, טיפ אקראי וטיפ היום במסך הבית', '🗣 דיבור ס/ש: לשוניות, זוגות מילים ס/ש עם זיהוי דיבור, משפטי לשון ומפת 35 ימים'] },
    { v: '2026.12.07.1', items: ['⚔️ הבוס של השבוע: כל משימה, הרגל, דקות ריכוז וסט באימון פוגעים בבוס. ניצחון = +100 XP', '🟩 השנה שלי בפיקסלים: כל השנה לפי מצב רוח, ואפשר לסמן כל יום', '🎬 סיכום השבוע בסגנון סטוריז: משימות, הרגלים, ריכוז, אימונים, מצב רוח והיום הכי חזק'] },
    { v: '2026.12.04.1', items: ['🎡 גלגל "מה עכשיו?": לא יודע במה להתחיל? הגלגל בוחר אחת מהמשימות של היום', '✉️ קפסולת זמן: מכתב לעצמך בעתיד שננעל עד התאריך שבחרת', '🎉 קונפטי ו-30 XP כשכל ההרגלים של היום הושלמו'] },
    { v: '2026.12.02.1', items: ['👟 צעדים מ-Apple Health: כפתור "📋 מ-Health" שמדביק את הצעדים מקיצור דרך באייפון, עם הוראות הכנה'] },
    { v: '2026.12.01.1', items: ['הרגלים חדשים: 👟 10K צעדים (כותבים כמה צעדים עשית) ו-🥗 תפריט נכון', '"תפריט נכון" מסומן אוטומטית כשמסמנים את כל הארוחות במסך התזונה'] },
    { v: '2026.11.29.3', items: ['"אני מאחר": כשאין מנוחה או שהיא קצרה מדי, האפליקציה שואלת מאיזו פעילות לקחת את הזמן'] },
    { v: '2026.11.29.2', items: ['שגרה: כפתור "⏰ אני מאחר" - כותבים בכמה דקות, והלוח של היום זז קדימה עד המנוחה הבאה, שמתקצרת', 'תצוגה מקדימה של השעות החדשות לפני שמאשרים, ואפשר לבטל את ההזזה'] },
    { v: '2026.11.29.1', items: ['כושר: "האימון שלי" - כותבים לפני האימון את התרגילים, הרשימה נשמרת לפעם הבאה ומסמנים ✓ על מה שעשית', 'דירוג טכניקה 1-5 לכל סט, ושדה "במה להשתפר"', 'בפעם הבאה באותו תרגיל מופיעה תזכורת למה שרצית לשפר'] },
    { v: '2026.11.27.1', items: ['שגרה: לכל פעילות אפשר לכתוב תיאור ופרטים (למשל מה יש באימון ביתי, איזה אתר למידה), והם מוצגים רק כשלוחצים על הפעילות', 'התיאור נשמר לפי שם הפעילות ומופיע בכל הימים, עם אפשרות "רק ליום הזה"', 'קישורים בתיאור נפתחים בלחיצה, ופעילות עם תיאור מסומנת באייקון', 'כפתור "מה עושים" בכרטיס "עכשיו" במסך הבית'] },
    { v: '2026.11.26.1', items: ['מאמן חינמי: שיחה אמיתית שעונה לפי הנתונים שלך בלי AI ובלי תשלום', 'תכנון יום ושבוע, ניתוח אימונים ותזונה, עידוד כשעייף, איך להתמיד בהרגלים', 'פועל מקומית ובלי אינטרנט, וההמלצות הופכות למשימות בלחיצה', 'אם תחבר מפתח AI, המאמן עובר אליו אוטומטית והחינמי נשאר כגיבוי'] },
    { v: '2026.11.25.4', items: ['🎵 מוזיקת רקע נעימה: 3 סגנונות (רגוע, לו-פיי, ריכוז) שנוצרים בזמן אמת, בלי קבצים', 'כפתור בתפריט, ליד הלוגו במחשב, בהגדרות ובמסך הבית, ומקש M', 'זוכרת את הבחירה שלך וממשיכה בלחיצה הראשונה, ונעצרת כשהאפליקציה ברקע'] },
    { v: '2026.11.25.3', items: ['תזונה: הארוחות של היום כרשימת סימון, מעקב מים בכוסות והערכת חלבון וקלוריות', 'תזונה: "אכלתי עוד משהו", מעקב 14 יום עם גרפים ותובנות, עריכת התוכנית השבועית', 'תזונה: יעדי חלבון ומים לפי המשקל שלך, ורשימת קניות שבועית אוטומטית', 'מאמן AI: שיחה אמיתית שזוכרת את ההקשר, עם הצעות שאלות', 'מאמן AI: רואה גם את האימונים, משקל הגוף והתזונה, ויש ניתוח אימונים וניתוח תזונה', 'מאמן AI: הפיכת המלצות למשימות בלחיצה, העתקה, והוראות חיבור ברורות עם "בדוק שוב"', 'ווידג׳ט מים ותזונה למסך הבית'] },
    { v: '2026.11.25.2', items: ['כושר נפתח בלשונית "רישום": כל תרגיל שתרצה עם שם, משקל וחזרות, בלי קשר לתוכנית', 'כל שם תרגיל שאתה מקליד נשמר ומופיע ככפתור בפעם הבאה (וגם בהשלמה אוטומטית)', 'רשימת "רשמת היום" מתחת לטופס, עם עריכה ומחיקה של כל סט', 'האימון לפי תוכנית עבר ללשונית "לפי תוכנית"'] },
    { v: '2026.11.25.1', items: ['כושר: שדות גדולים וברורים עם כותרת, יחידה בתוך השדה וכפתורי − / + בסדר נכון', 'אי אפשר יותר לשמור סט בלי משקל או בלי שם תרגיל. מופיעה הודעה ברורה מתחת לשדה', 'בחירת תרגיל בלחיצה מרשימת התרגילים שלך, עם מילוי אוטומטי מהפעם הקודמת', 'בחירה בין "עם משקל" ל"משקל גוף"', 'הכפתור מראה בדיוק מה יישמר (למשל "45 ק״ג × 10")', 'עריכת כל סט ביומן בלחיצה, כולל תאריך', 'מספרים מוצגים בעברית ברורה: "35 ק״ג × 9" במקום "35×9"'] },
    { v: '2026.11.24.2', items: ['עמוד כושר חדש בלשוניות: אימון היום, התקדמות, תוכנית, יומן וספרייה', 'אימון לפי תוכנית: רישום סטים עם הצעה אוטומטית למשקל הבא (עומס מתקדם)', 'טיימר מנוחה שמתחיל לבד אחרי כל סט, וזיהוי שיאים חדשים', 'גרף התקדמות לכל תרגיל, נפח שבועי, איזון קבוצות שריר ומשקל גוף', 'עורך תוכנית: ימים, תרגילים, סטים, טווח חזרות ומנוחה', 'סיום אימון מסמן אוטומטית את הרגל "אימון"'] },
    { v: '2026.11.24.1', items: ['כפתור "בדוק עדכונים" בהגדרות ובתפריט, עם התראה כשיש גרסה חדשה', 'מטריצת אייזנהאואר, דחייה למחר ושכפול משימות', 'אירועים חוזרים וצבעים בלוח השנה, ותצוגת "סדר יום"', 'צלילי רקע ויעד יומי בפוקוס', 'מפת התמדה של 16 שבועות וייצוא CSV בנתונים', 'בכושר: טיימר מנוחה, נפח אימון שבועי ושיאים', 'בכסף: גרף חודשי והוצאה מובילה', 'בלמידה: ספירה לאחור למבחנים', 'בבית: 3 המשימות החשובות, רצועת שבוע, אירועי היום וצ׳ק-אין מצב רוח', 'תרגיל אקראי בעמוד הדיבור, היסטוריית סקירות, צבעים ומונה מילים לפתקים'] }
  ];

  function api() { return F.api(); }
  function U() { return F.util; }
  function S() { return api().state(); }
  function chain(id, fn) { var prev = F.hooks[id]; F.hooks[id] = function (el) { if (prev) prev(el); fn(el); }; }

  /* ================= updates ================= */
  var upd = { status: 'idle', remote: null, checkedAt: 0 };
  function checkForUpdates(manual) {
    if (location.protocol === 'file:') { upd.status = 'unsupported'; if (manual) api().toast('בדיקת עדכונים זמינה רק באתר עצמו', 'error'); paintUpdateUI(); return Promise.resolve(); }
    if (navigator.onLine === false) { upd.status = 'offline'; if (manual) api().toast('אין חיבור לאינטרנט', 'error'); paintUpdateUI(); return Promise.resolve(); }
    upd.status = 'checking'; paintUpdateUI();
    var swUpdate = (navigator.serviceWorker && navigator.serviceWorker.getRegistration) ? navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}) : Promise.resolve();
    return Promise.all([swUpdate, fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })])
      .then(function (res) {
        var remote = res[1];
        upd.remote = remote; upd.checkedAt = Date.now();
        upd.status = remote.version && remote.version !== APP_VERSION ? 'available' : 'latest';
        if (manual) api().toast(upd.status === 'available' ? 'יש גרסה חדשה: ' + remote.version : 'יש לך את הגרסה האחרונה ✓', 'success');
        if (upd.status === 'available') showUpdateBanner();
        paintUpdateUI();
      })
      .catch(function () { upd.status = 'error'; if (manual) api().toast('הבדיקה נכשלה. נסה שוב מאוחר יותר', 'error'); paintUpdateUI(); });
  }
  function applyUpdate() {
    api().toast('מעדכן…');
    // the service worker is network-first for our files, so a reload fetches the new version; clear its cache too for good measure
    var clear = window.caches ? caches.keys().then(function (keys) { return Promise.all(keys.map(function (k) { return caches.delete(k); })); }).catch(function () {}) : Promise.resolve();
    clear.then(function () { location.reload(); });
  }
  function showUpdateBanner() {
    if (document.getElementById('upd-banner')) return;
    var b = document.createElement('div');
    b.id = 'upd-banner'; b.className = 'fx-upd-banner'; b.setAttribute('role', 'status');
    b.innerHTML = '<span>✨ גרסה חדשה של מסלול זמינה</span><button class="btn btn-primary btn-sm" id="upd-go">עדכן עכשיו</button><button class="fx-mini" id="upd-x" aria-label="אחר כך">אחר כך</button>';
    document.body.appendChild(b);
    document.getElementById('upd-go').addEventListener('click', applyUpdate);
    document.getElementById('upd-x').addEventListener('click', function () { b.remove(); });
  }
  function updateCardHtml() {
    var st = upd.status;
    var line = { idle: 'לא נבדק עדיין בפתיחה הזו', checking: 'בודק…', latest: 'יש לך את הגרסה האחרונה ✓', available: 'גרסה חדשה זמינה: ' + (upd.remote && upd.remote.version), error: 'הבדיקה נכשלה', offline: 'אין חיבור לאינטרנט', unsupported: 'הבדיקה זמינה רק באתר עצמו (לא בקובץ מקומי)' }[st];
    return '<div class="card fx-card-gap" id="upd-card"><h3>גרסה ועדכונים</h3>' +
      '<div class="settings-row"><div><div class="lbl">גרסה מותקנת: <span class="num" dir="ltr">' + APP_VERSION + '</span></div><div class="desc" id="upd-line">' + line + (upd.checkedAt ? ' · נבדק ב-' + new Date(upd.checkedAt).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : '') + '</div></div>' +
        '<div class="fx-btn-row" style="margin:0;">' + (st === 'available' ? '<button class="btn btn-primary btn-sm" id="upd-apply">עדכן עכשיו</button>' : '') + '<button class="btn btn-ghost btn-sm" id="upd-check"' + (st === 'checking' ? ' disabled' : '') + '>' + U().ic('reset') + 'בדוק עדכונים</button></div></div>' +
      '<div class="settings-row" style="border:none;padding-bottom:0;"><div><div class="lbl">מה חדש</div><div class="desc">רשימת השינויים האחרונים</div></div><button class="btn btn-ghost btn-sm" id="upd-news">' + U().ic('star') + 'מה חדש</button></div>' +
      '<div class="settings-row" style="border:none;padding-bottom:0;"><div><div class="lbl">קיצורי מקלדת</div><div class="desc">במחשב: לחץ ?</div></div><button class="btn btn-ghost btn-sm" id="upd-keys">⌨ הצג</button></div></div>';
  }
  function paintUpdateUI() {
    var card = document.getElementById('upd-card');
    if (card) { var tmp = document.createElement('div'); tmp.innerHTML = updateCardHtml(); card.replaceWith(tmp.firstChild); wireUpdateCard(); }
  }
  function wireUpdateCard() {
    var c = document.getElementById('upd-check'); if (c) c.addEventListener('click', function () { checkForUpdates(true); });
    var a = document.getElementById('upd-apply'); if (a) a.addEventListener('click', applyUpdate);
    var n = document.getElementById('upd-news'); if (n) n.addEventListener('click', openWhatsNew);
    var k = document.getElementById('upd-keys'); if (k) k.addEventListener('click', openShortcuts);
  }
  function openWhatsNew() {
    U().openModal('<h3>✨ מה חדש במסלול</h3>' + CHANGELOG.map(function (c) { return '<div class="page-sub num" dir="ltr" style="text-align:right;">' + c.v + '</div><ul class="fx-steps">' + c.items.map(function (i) { return '<li>' + U().esc(i) + '</li>'; }).join('') + '</ul>'; }).join('') +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" id="wn-ok">מעולה</button></div>', { noFocus: true });
    document.getElementById('wn-ok').addEventListener('click', api().closeModal);
  }
  function openShortcuts() {
    var rows = [['N', 'הוספה מהירה'], ['Ctrl + K  /  /', 'חיפוש בכל האפליקציה'], ['T', 'שגרה יומית'], ['H', 'הרגלים'], ['F', 'פוקוס'], ['G', 'כושר'], ['?', 'החלון הזה'], ['Esc', 'סגירת חלון']];
    U().openModal('<h3>⌨ קיצורי מקלדת</h3><div class="fx-keys">' + rows.map(function (r) { return '<div><kbd>' + r[0] + '</kbd><span>' + r[1] + '</span></div>'; }).join('') + '</div><div class="modal-actions"><button class="btn btn-ghost btn-block" id="kb-ok">סגור</button></div>', { noFocus: true });
    document.getElementById('kb-ok').addEventListener('click', api().closeModal);
  }

  chain('settings', function (el) {
    var box = document.createElement('div');
    box.innerHTML = updateCardHtml();
    el.insertBefore(box.firstChild, el.querySelector('.page-head').nextSibling);
    wireUpdateCard();
  });

  /* ================= more dashboard widgets ================= */
  var W = F.widgets;
  W.top3 = {
    label: '3 הדברים הכי חשובים להיום',
    html: function () {
      var tk = U().todayKey(), list = (S().reviews['top3:' + tk] || []).filter(function (x) { return x && x.trim(); });
      var done = S().reviews['top3done:' + tk] || {};
      return '<div class="card"><div class="fx-row-between"><h3>3 החשובים להיום</h3><button class="btn btn-ghost btn-sm" data-w-top3-edit>' + U().ic('edit') + 'ערוך</button></div>' +
        (list.length ? list.map(function (t, i) { return '<label class="fx-pick"><input type="checkbox" data-top3-i="' + i + '"' + (done[i] ? ' checked' : '') + '><span' + (done[i] ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + U().esc(t) + '</span></label>'; }).join('')
          : '<p class="page-sub">מה שלושת הדברים שאם תעשה רק אותם, היום יהיה מוצלח?</p><button class="btn btn-primary btn-sm" data-w-top3-edit>' + U().ic('plus') + 'קבע עכשיו</button>') + '</div>';
    },
    wire: function (n) {
      var tk = U().todayKey();
      U().on(n, '[data-w-top3-edit]', 'click', function () {
        var cur = S().reviews['top3:' + tk] || [];
        var m = U().openModal('<h3>3 החשובים להיום</h3>' + [0, 1, 2].map(function (i) { return '<input type="text" class="ms-input fx-top3" data-t3="' + i + '" maxlength="80" value="' + U().esc(cur[i] || '') + '" placeholder="' + (i + 1) + '.">'; }).join('') + '<div class="modal-actions"><button class="btn btn-primary btn-block" id="t3-save">שמור</button></div>');
        document.getElementById('t3-save').addEventListener('click', function () { S().reviews['top3:' + tk] = [0, 1, 2].map(function (i) { return m.querySelector('[data-t3="' + i + '"]').value.trim(); }); api().save(); api().closeModal(); api().rerender(); });
      });
      U().on(n, '[data-top3-i]', 'change', function (c) {
        var d = S().reviews['top3done:' + tk] = S().reviews['top3done:' + tk] || {};
        d[c.dataset.top3I] = c.checked; api().save();
        var all = (S().reviews['top3:' + tk] || []).filter(function (x) { return x && x.trim(); });
        if (all.length && all.every(function (_, i) { return d[i]; })) { api().grantXPOnce('top3:' + tk, 30, 'top3', {}); api().flushXP(c); api().toast('שלושת החשובים הושלמו! 🎯', 'success'); }
        api().rerender();
      });
    }
  };
  W.week = {
    label: 'רצועת השבוע',
    html: function () {
      var tk = U().todayKey(), st = S(), start = C.addDays(tk, -C.parseKey(tk).getDay()), cells = '';
      for (var i = 0; i < 7; i++) {
        var k = C.addDays(start, i), c = C.dayCompletion(st, k);
        var cls = k > tk ? 'fut' : c.rate == null ? '' : c.rate >= 80 ? 'great' : c.rate >= 50 ? 'ok' : 'low';
        cells += '<div class="fx-wk-cell ' + cls + (k === tk ? ' today' : '') + '"><span>' + U().HE_DAYS_SHORT[i] + '</span><b class="num">' + (k > tk || c.rate == null ? '·' : c.rate + '%') + '</b></div>';
      }
      return '<div class="card"><h3>השבוע שלך</h3><div class="fx-week-strip">' + cells + '</div></div>';
    }
  };
  W.events = {
    label: 'אירועים היום',
    html: function () {
      var tk = U().todayKey(), ev = U().dayItems(tk).events, tm = U().dayItems(C.addDays(tk, 1)).events;
      if (!ev.length && !tm.length) return '';
      var row = function (e, when) { return '<div class="fx-day-row"><span class="fx-day-time" dir="ltr">' + (e.time || '—') + '</span><span><i class="fx-dot" style="background:' + (e.color || 'var(--accent-2)') + '"></i>' + U().esc(e.title) + '</span><span class="fx-chip">' + when + '</span></div>'; };
      return '<div class="card"><div class="fx-row-between"><h3>אירועים</h3><button class="btn btn-ghost btn-sm" data-go="calendar">לוח שנה</button></div>' + ev.map(function (e) { return row(e, 'היום'); }).join('') + tm.map(function (e) { return row(e, 'מחר'); }).join('') + '</div>';
    }
  };
  W.mood = {
    label: 'צ׳ק-אין מצב רוח',
    html: function () {
      var tk = U().todayKey(), r = S().reviews['day:' + tk] || {};
      var faces = ['😞', '😕', '😐', '🙂', '😄'];
      return '<div class="card fx-row-between"><div><h3>איך אתה מרגיש היום?</h3><div class="page-sub">' + (r.mood ? 'סימנת ' + faces[r.mood - 1] + ' · אפשר לשנות' : 'לחיצה אחת, נשמר בסקירות') + '</div></div><div class="fx-faces">' + faces.map(function (f, i) { return '<button class="fx-face' + (r.mood === i + 1 ? ' on' : '') + '" data-mood="' + (i + 1) + '" aria-label="מצב רוח ' + (i + 1) + '">' + f + '</button>'; }).join('') + '</div></div>';
    },
    wire: function (n) {
      U().on(n, '[data-mood]', 'click', function (b) { var tk = U().todayKey(); var r = S().reviews['day:' + tk] = S().reviews['day:' + tk] || {}; r.mood = +b.dataset.mood; api().save(); api().toast('נשמר', 'success'); api().rerender(); });
    }
  };

  /* ================= money: monthly chart, top category ================= */
  chain('money', function (el) {
    var entries = (S().money && S().money.entries) || [];
    if (!entries.length) return;
    var now = new Date(), months = [], exp = [], inc = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1), key = d.getFullYear() + '-' + U().pad(d.getMonth() + 1);
      months.push(d.toLocaleDateString('he-IL', { month: 'short' }));
      exp.push(Math.round(entries.filter(function (e) { return e.type !== 'income' && (e.date || '').slice(0, 7) === key; }).reduce(function (a, e) { return a + (+e.amount || 0); }, 0)));
      inc.push(Math.round(entries.filter(function (e) { return e.type === 'income' && (e.date || '').slice(0, 7) === key; }).reduce(function (a, e) { return a + (+e.amount || 0); }, 0)));
    }
    var thisKey = now.getFullYear() + '-' + U().pad(now.getMonth() + 1), byCat = {};
    entries.filter(function (e) { return e.type !== 'income' && (e.date || '').slice(0, 7) === thisKey; }).forEach(function (e) { byCat[e.category] = (byCat[e.category] || 0) + (+e.amount || 0); });
    var top = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; })[0];
    var dayOfMonth = now.getDate(), daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    var forecast = dayOfMonth ? Math.round(exp[5] / dayOfMonth * daysInMonth) : 0;
    var box = document.createElement('div');
    box.innerHTML = '<div class="grid-2 fx-card-gap"><div class="card"><h3>הוצאות לפי חודש (₪)</h3>' + U().barChart(exp, months, { showLabels: true, highlight: 5, unit: ' ₪', aria: 'הוצאות חודשיות' }) + '</div>' +
      '<div class="card"><h3>החודש</h3><div class="fx-kpis fx-kpis-sm" style="grid-template-columns:1fr 1fr;">' + U().kpi('הוצאות', exp[5] + ' ₪') + U().kpi('הכנסות', inc[5] + ' ₪') + U().kpi('תחזית לסוף החודש', forecast + ' ₪', 'לפי הקצב עד היום') + U().kpi('יתרה', (inc[5] - exp[5]) + ' ₪') + '</div>' +
      (top ? '<p class="page-sub">ההוצאה המובילה החודש: <b>' + U().esc(catName(top)) + '</b> (' + Math.round(byCat[top]) + ' ₪)</p>' : '') + '</div></div>';
    var head = el.querySelector('.page-head');
    el.insertBefore(box, head ? head.nextSibling : el.firstChild);
  });
  function catName(id) { var map = { food: 'אוכל', games: 'משחקים', tech: 'טכנולוגיה', fitness: 'כושר', hobby: 'תחביבים', edu: 'לימודים', shopping: 'קניות', other: 'אחר' }; return map[id] || id; }

  /* ================= learning: exam countdown ================= */
  chain('learning', function (el) {
    var exams = ((S().learning && S().learning.exams) || []).filter(function (e) { return e.date && e.date >= U().todayKey(); }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    if (!exams.length) return;
    var tk = U().todayKey();
    var box = document.createElement('div');
    box.innerHTML = '<div class="card fx-card-gap"><h3>📅 ספירה לאחור למבחנים</h3><div class="fx-exams">' + exams.slice(0, 6).map(function (e) {
      var days = Math.round((C.parseKey(e.date) - C.parseKey(tk)) / 864e5);
      return '<div class="fx-exam' + (days <= 3 ? ' soon' : '') + '"><b class="num">' + (days === 0 ? 'היום!' : days) + '</b><span>' + (days === 0 ? '' : 'ימים') + '</span><div class="fx-exam-t">' + U().esc(e.title) + '</div><button class="fx-mini" data-exam-plan="' + e.id + '">' + U().ic('plus') + 'משימת למידה</button></div>';
    }).join('') + '</div></div>';
    var head = el.querySelector('.page-head');
    el.insertBefore(box, head ? head.nextSibling : el.firstChild);
    U().on(box, '[data-exam-plan]', 'click', function (b) {
      var ex = exams.filter(function (x) { return x.id === b.dataset.examPlan; })[0];
      U().openTaskEditor(null, { title: 'ללמוד ל' + ex.title, due: C.addDays(ex.date, -1) < tk ? tk : C.addDays(ex.date, -1), category: 'לימודים', priority: 'high', estimate: 60 });
    });
  });

  /* ================= boot ================= */
  var origBoot = F.boot;
  F.boot = function (bridge) {
    origBoot(bridge);
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '?') { e.preventDefault(); openShortcuts(); }
    });
    var st = bridge.state();
    // after an update: show what's new once (not on the very first install)
    if (st.prefs.seenVersion && st.prefs.seenVersion !== APP_VERSION) setTimeout(openWhatsNew, 1500);
    st.prefs.seenVersion = APP_VERSION; bridge.save();
    setTimeout(function () { checkForUpdates(false); }, 4000);
    setInterval(function () { checkForUpdates(false); }, 30 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && Date.now() - upd.checkedAt > 10 * 60 * 1000) checkForUpdates(false); });
  };
  F.checkForUpdates = function () { return checkForUpdates(true); };
  F.APP_VERSION = APP_VERSION;
})();
