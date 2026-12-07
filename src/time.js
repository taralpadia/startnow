// Small timezone helpers (no external libraries).

function tzOffsetMs(tz, date) {
  // Offset of `tz` from UTC at `date`, in ms.
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = {};
  for (const part of dtf.formatToParts(date)) p[part.type] = part.value;
  const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUTC - date.getTime();
}

// Convert a wall-clock date ('YYYY-MM-DD') and time ('HH:MM') in `tz` into a UTC Date.
function zonedToUtc(dateStr, timeStr, tz) {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  const [hh, mm] = (timeStr || '00:00').split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let off = tzOffsetMs(tz, new Date(guess));
  let ts = guess - off;
  const off2 = tzOffsetMs(tz, new Date(ts));
  if (off2 !== off) ts = guess - off2;
  return new Date(ts);
}

function safeTz(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return 'Asia/Kolkata'; }
}

function dateStr(d) {
  // Postgres DATE comes back as a JS Date at local midnight; normalise to YYYY-MM-DD.
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// When should a task/goal with this deadline remind its owner?
// - With a time: deadline minus the chosen lead time.
// - Without a time: 9:00 on the due day (or 9:00 the day before when lead is 1 day).
// Returns null if the deadline has already passed.
function computeRemindAt(due_date, due_time, leadMin, tz) {
  if (!due_date) return null;
  const ds = dateStr(due_date);
  let deadline, remind;
  if (due_time) {
    deadline = zonedToUtc(ds, due_time, tz);
    remind = new Date(deadline.getTime() - leadMin * 60000);
  } else {
    deadline = zonedToUtc(ds, '23:59', tz);
    remind = zonedToUtc(ds, '09:00', tz);
    if (leadMin >= 1440) remind = new Date(remind.getTime() - 86400000);
  }
  if (deadline.getTime() < Date.now()) return null;
  if (remind.getTime() < Date.now()) remind = new Date(Date.now() + 30000);
  return remind;
}

module.exports = { zonedToUtc, computeRemindAt, safeTz, dateStr };
