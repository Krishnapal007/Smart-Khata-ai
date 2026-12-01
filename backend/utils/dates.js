// Timezone strategy: the business operates in India (IST, UTC+05:30, no DST).
// Dates are stored in UTC, but every "day" / "month" bucket is computed in IST so that
// dashboards, reports, and statements agree no matter where the server runs.
const IST_MS = 330 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

const shifted = (d) => new Date(new Date(d).getTime() + IST_MS);

export const dateKey = (d = new Date()) => shifted(d).toISOString().slice(0, 10); // YYYY-MM-DD (IST)
export const monthKey = (d = new Date()) => shifted(d).toISOString().slice(0, 7); // YYYY-MM (IST)

export const startOfDayIST = (d = new Date()) => {
  const s = shifted(d);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - IST_MS);
};
export const endOfDayIST = (d = new Date()) => new Date(startOfDayIST(d).getTime() + DAY - 1);
export const startOfMonthIST = (d = new Date()) => {
  const s = shifted(d);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), 1) - IST_MS);
};
export const endOfMonthIST = (d = new Date()) => {
  const s = shifted(d);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + 1, 1) - IST_MS - 1);
};
export const startOfWeekIST = (d = new Date()) => {
  // Weeks start on Monday.
  const s = shifted(d);
  const dow = (s.getUTCDay() + 6) % 7;
  return new Date(startOfDayIST(d).getTime() - dow * DAY);
};
export const addDays = (d, n) => new Date(new Date(d).getTime() + n * DAY);
export const addMonthsIST = (d, n) => {
  const s = shifted(d);
  return new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + n, 1) - IST_MS);
};
export const daysBetween = (from, to = new Date()) =>
  Math.floor((startOfDayIST(to).getTime() - startOfDayIST(from).getTime()) / DAY);

export const monthLabel = (key) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};

/** Last `n` month keys ending with the current IST month, oldest first. */
export const lastMonthKeys = (n = 6, ref = new Date()) => {
  const out = [];
  const base = startOfMonthIST(ref);
  for (let i = n - 1; i >= 0; i--) out.push(monthKey(addMonthsIST(base, -i)));
  return out;
};

export const formatDateIN = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '-';

export const formatDateTimeIN = (d) => {
  if (!d) return '-';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '-';
  const datePart = date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const timePart = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).toUpperCase().replace(/\u202f/g, ' ');
  return `${datePart} • ${timePart}`;
};

export { IST_MS, DAY };

/**
 * Resolve a named period into inclusive [from, to] Date bounds in IST.
 * period: today | week | month | lastMonth | year | custom | all
 */
export function resolvePeriod(period = 'month', from, to, now = new Date()) {
  switch (period) {
    case 'today': return { from: startOfDayIST(now), to: endOfDayIST(now), label: 'Today' };
    case 'week': return { from: startOfWeekIST(now), to: endOfDayIST(now), label: 'This week' };
    case 'month': return { from: startOfMonthIST(now), to: endOfDayIST(now), label: 'This month' };
    case 'lastMonth': {
      const start = addMonthsIST(startOfMonthIST(now), -1);
      return { from: start, to: endOfMonthIST(start), label: 'Last month' };
    }
    case 'year': {
      const s = shifted(now);
      return { from: new Date(Date.UTC(s.getUTCFullYear(), 0, 1) - IST_MS), to: endOfDayIST(now), label: 'This year' };
    }
    case 'custom': {
      const f = from ? startOfDayIST(new Date(from)) : startOfMonthIST(now);
      const t = to ? endOfDayIST(new Date(to)) : endOfDayIST(now);
      return { from: f, to: t, label: `${formatDateIN(f)} to ${formatDateIN(t)}` };
    }
    default: return { from: null, to: null, label: 'All time' };
  }
}
