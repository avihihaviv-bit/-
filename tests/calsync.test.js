const test = require('node:test');
const assert = require('node:assert');
const Cal = require('../calsync.js');
const ics = require('../api/ics.js');

const days = [{ date: '2026-12-24', items: [{ time: '06:00', title: 'מקלחת' }, { time: '05:30', title: 'שירותים, מים' }, { time: '06:15', title: 'אימון; Upper' }] }];

test('one event per activity, sorted, with an alarm at the start', () => {
  const r = Cal.buildICS(days, { stamp: new Date('2026-12-24T00:00:00Z') });
  assert.equal(r.count, 3);
  const t = r.text;
  assert.match(t, /^BEGIN:VCALENDAR\r\n/);
  assert.match(t, /END:VCALENDAR\r\n$/);
  assert.equal((t.match(/BEGIN:VALARM/g) || []).length, 3);
  assert.equal((t.match(/TRIGGER:PT0M/g) || []).length, 3);
  assert.ok(t.indexOf('DTSTART:20261224T053000') < t.indexOf('DTSTART:20261224T060000'));
  assert.match(t, /DTSTART:20261224T053000\r\nDTEND:20261224T060000/); // ends when the next one starts
  assert.match(t, /SUMMARY:שירותים\\, מים/);
  assert.match(t, /SUMMARY:אימון\\; Upper/);
});
test('alert minutes before, and past activities are skipped', () => {
  const r = Cal.buildICS(days, { before: 2, now: new Date(2026, 11, 24, 5, 45) });
  assert.equal(r.count, 2);
  assert.equal((r.text.match(/TRIGGER:-PT2M/g) || []).length, 2);
  assert.doesNotMatch(r.text, /T053000/);
});
test('stable UIDs so adding again updates instead of duplicating', () => {
  const a = Cal.buildICS(days).text.match(/UID:[^\r]+/g), b = Cal.buildICS(days).text.match(/UID:[^\r]+/g);
  assert.deepEqual(a, b); assert.equal(new Set(a).size, 3);
});
test('long Hebrew lines are folded at 75 bytes without breaking characters', () => {
  const long = 'פעילות ארוכה מאוד עם הרבה מילים בעברית כדי לבדוק קיפול שורות נכון';
  const r = Cal.buildICS([{ date: '2026-12-24', items: [{ time: '07:00', title: long }] }]);
  r.text.split('\r\n').forEach(l => assert.ok(Cal.utf8len(l) <= 75, l));
  const unfolded = r.text.replace(/\r\n /g, '');
  assert.ok(unfolded.includes('SUMMARY:' + long));
});
test('server accepts only calendar text', () => {
  const t = Cal.buildICS(days).text;
  assert.equal(ics.valid(t), true);
  assert.equal(ics.valid('<html>hi</html>'), false);
  assert.equal(ics.valid(t.replace('SUMMARY:', 'X-EVIL:')), false);
  assert.equal(ics.valid(t.replace('מקלחת', '<script>')), false);
  assert.equal(ics.extract('ics=' + encodeURIComponent(t)), t);
});
test('server echoes it back as text/calendar', async () => {
  const t = Cal.buildICS(days).text, headers = {};
  const res = { statusCode: 0, setHeader: (k, v) => { headers[k] = v; }, end: (b) => { res.body = b; } };
  await ics({ method: 'POST', body: { ics: t } }, res);
  assert.equal(res.statusCode, 200); assert.match(headers['Content-Type'], /text\/calendar/); assert.equal(res.body, t);
  const r2 = { statusCode: 0, setHeader() {}, end() {} };
  await ics({ method: 'GET' }, r2); assert.equal(r2.statusCode, 405);
});
test('weekly mode: one repeating event per activity, first on the next matching weekday', () => {
  const week = [{ dow: 0, items: [{ time: '05:30', title: 'קימה' }, { time: '15:40', title: 'חוזר הביתה' }] }, { dow: 4, items: [{ time: '13:00', title: 'חוזר מוקדם' }] }];
  const r = Cal.buildWeeklyICS(week, { today: '2026-12-25', before: 1 }); // Friday
  assert.equal(r.count, 3);
  assert.match(r.text, /DTSTART:20261227T053000\r\nDTEND:20261227T083000\r\nRRULE:FREQ=WEEKLY;BYDAY=SU/);
  assert.match(r.text, /DTSTART:20261231T130000\r\nDTEND:20261231T131500\r\nRRULE:FREQ=WEEKLY;BYDAY=TH/);
  assert.equal((r.text.match(/TRIGGER:-PT1M/g) || []).length, 3);
  assert.equal(ics.valid(r.text), true);
});
