import { Notification, User, Shop, CustomerProfile } from '../models/index.js';
import { dateKey } from '../utils/dates.js';
import { formatINR } from '../utils/money.js';

async function create(payload) {
  try {
    return await Notification.create(payload);
  } catch (err) {
    if (err?.code === 11000) return null; // duplicate dedupeKey => already notified
    console.error('[notify] failed', err.message);
    return null;
  }
}

/** Notify a customer (respecting their notification preferences). prefKey: newUdhaar | paymentRecorded | reminders | statements */
export async function notifyCustomer(profile, { type, title, message, severity = 'info', data, prefKey, dedupeKey }) {
  const user = await User.findById(profile.userId).select('notificationPrefs status shopId');
  if (!user) return null;
  if (prefKey && user.notificationPrefs?.[prefKey] === false) return null;
  return create({ shopId: profile.shopId, userId: user._id, type, title, message, severity, data, dedupeKey });
}

/** Notify all admins of a shop. settingKey maps to Shop.settings.notifications.* */
export async function notifyAdmins(shopId, { type, title, message, severity = 'info', data, settingKey, dedupeKey }) {
  if (settingKey) {
    const shop = await Shop.findById(shopId).select('settings.notifications');
    if (shop?.settings?.notifications?.[settingKey] === false) return [];
  }
  const admins = await User.find({ shopId, role: 'ADMIN', status: 'ACTIVE' }).select('_id');
  return Promise.all(
    admins.map((a) => create({ shopId, userId: a._id, type, title, message, severity, data, dedupeKey: dedupeKey ? `${dedupeKey}` : undefined }))
  );
}

// ------- Automatic overdue detection --------
const lastScan = new Map();

/**
 * Creates (at most one per customer per day) an admin "overdue" alert for every customer with overdue dues.
 * Throttled per shop so opening the dashboard repeatedly does not repeat the work.
 */
export async function runOverdueScan(shopId, { force = false } = {}) {
  const key = String(shopId);
  if (!force && Date.now() - (lastScan.get(key) || 0) < 30 * 60 * 1000) return 0;
  lastScan.set(key, Date.now());

  const { computeBalances } = await import('./balanceService.js');
  const balances = await computeBalances(shopId);
  const overdue = [...balances.entries()].filter(([, s]) => s.overdueAmount > 0);
  if (!overdue.length) return 0;

  const profiles = await CustomerProfile.find({ _id: { $in: overdue.map(([id]) => id) } }).select('name');
  const names = new Map(profiles.map((p) => [String(p._id), p.name]));
  const today = dateKey();
  let created = 0;
  for (const [id, s] of overdue) {
    const res = await notifyAdmins(shopId, {
      type: 'OVERDUE_CUSTOMER',
      title: 'Overdue payment',
      message: `${names.get(id) || 'A customer'} has ${formatINR(s.overdueAmount)} overdue (${s.daysOverdue} day${s.daysOverdue === 1 ? '' : 's'}).`,
      severity: 'warning',
      data: { customerId: id },
      settingKey: 'overdueCustomer',
      dedupeKey: `overdue:${id}:${today}`,
    });
    created += res.filter(Boolean).length;
  }
  return created;
}
