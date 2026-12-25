/* Calendar file echo (Vercel serverless function).
   iPhone only offers "Add all to calendar" for a calendar file that comes from a real web address,
   so the app POSTs the routine's .ics text here and gets it straight back as text/calendar.
   Nothing is stored or logged. Only well-formed iCalendar text is accepted. */
const MAX = 600000;

function readBody(req) {
  return new Promise(function (resolve, reject) {
    if (typeof req.body === 'string') return resolve(req.body);
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let data = '';
    req.on('data', function (c) { data += c; if (data.length > MAX * 2) { reject(new Error('too_large')); req.destroy(); } });
    req.on('end', function () { resolve(data); });
    req.on('error', reject);
  });
}
function extract(body) {
  if (body && typeof body === 'object') return String(body.ics || '');
  const s = String(body || '');
  const m = /(?:^|&)ics=([^&]*)/.exec(s);
  if (!m) return '';
  try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return ''; }
}
function valid(ics) {
  if (!ics || ics.length > MAX) return false;
  const t = ics.replace(/\r\n/g, '\n').trim();
  if (!/^BEGIN:VCALENDAR\n/.test(t) || !/\nEND:VCALENDAR$/.test(t)) return false;
  if (/<\s*(script|html|iframe)/i.test(t)) return false;
  const ok = /^(BEGIN|END|VERSION|PRODID|CALSCALE|METHOD|X-WR-CALNAME|UID|DTSTAMP|DTSTART|DTEND|RRULE|SUMMARY|TRANSP|ACTION|DESCRIPTION|TRIGGER)[:;]/;
  return t.split('\n').every(function (l) { return l.startsWith(' ') || ok.test(l); });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow', 'POST'); return res.end('POST only'); }
  let body;
  try { body = await readBody(req); } catch (e) { res.statusCode = 413; return res.end('too large'); }
  const ics = extract(body);
  if (!valid(ics)) { res.statusCode = 400; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); return res.end('invalid calendar'); }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="maslul-routine.ics"');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.end(ics);
};
module.exports.valid = valid;
module.exports.extract = extract;
