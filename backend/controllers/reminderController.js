import { Reminder, CustomerProfile, Shop } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, pageMeta } from '../utils/pagination.js';
import { computeBalances } from '../services/balanceService.js';
import { sendReminder } from '../services/reminderService.js';
import { audit, AUDIT } from '../services/auditService.js';

export const createReminder = asyncHandler(async (req, res) => {
  const { customerId, template, message, force } = req.body;
  const reminder = await sendReminder({ shopId: req.user.shopId, customerId, template, customMessage: message, sentBy: req.user._id, force });
  const customer = await CustomerProfile.findById(customerId).select('name');
  await audit(req, AUDIT.REMINDER_SENT, { entityType: 'Reminder', entityId: reminder._id, summary: `Sent reminder to ${customer?.name || 'customer'}` });
  res.status(201).json({ success: true, message: 'Reminder sent', data: reminder });
});

/** Overview table: outstanding customers with due date, days overdue, last reminder, status. */
export const reminderOverview = asyncHandler(async (req, res) => {
  const shopId = req.user.shopId;
  const { page, limit, skip } = parsePagination(req.query);
  const { filter = 'all' } = req.query;

  const shop = await Shop.findById(shopId).select('settings.reminderCooldownHours');
  const cooldownHours = shop?.settings?.reminderCooldownHours ?? 24;

  const balances = await computeBalances(shopId);
  let rows = [...balances.entries()].filter(([, s]) => s.balance > 0);

  const ids = rows.map(([id]) => id);
  const profiles = await CustomerProfile.find({ _id: { $in: ids } }).select('name phone').lean();
  const profileMap = new Map(profiles.map((p) => [String(p._id), p]));
  const lastByCustomer = new Map();
  for (const r of await Reminder.find({ shopId }).sort({ sentAt: -1 }).select('customerId sentAt status').lean()) {
    const k = String(r.customerId);
    if (!lastByCustomer.has(k)) lastByCustomer.set(k, r);
  }

  let combined = rows.map(([id, s]) => {
    const last = lastByCustomer.get(id);
    const onCooldown = last && Date.now() - new Date(last.sentAt).getTime() < cooldownHours * 3600 * 1000;
    return {
      customerId: id,
      name: profileMap.get(id)?.name || 'Customer',
      phone: profileMap.get(id)?.phone,
      outstanding: s.balance,
      overdueAmount: s.overdueAmount,
      dueDate: s.nextDueDate,
      daysOverdue: s.daysOverdue,
      lastReminderAt: last?.sentAt || null,
      onCooldown,
      cooldownHours,
    };
  });

  if (filter === 'overdue') combined = combined.filter((r) => r.overdueAmount > 0);
  if (filter === 'never') combined = combined.filter((r) => !r.lastReminderAt);
  if (filter === 'cooldown') combined = combined.filter((r) => r.onCooldown);

  combined.sort((a, b) => b.overdueAmount - a.overdueAmount || b.outstanding - a.outstanding);
  const total = combined.length;
  const page_ = combined.slice(skip, skip + limit);

  res.json({ success: true, data: page_, meta: pageMeta(total, page, limit) });
});

export const listReminders = asyncHandler(async (req, res) => {
  const { shopId, role } = req.user;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { shopId };
  if (role === 'CUSTOMER') filter.customerId = req.customer._id;
  else if (req.query.customerId) filter.customerId = req.query.customerId;

  const [items, total] = await Promise.all([
    Reminder.find(filter).sort({ sentAt: -1 }).skip(skip).limit(limit).populate('customerId', 'name code').lean(),
    Reminder.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: pageMeta(total, page, limit) });
});

export const markReminderRead = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, shopId: req.user.shopId };
  if (req.user.role === 'CUSTOMER') filter.customerId = req.customer._id;
  const reminder = await Reminder.findOneAndUpdate(filter, { readAt: new Date() }, { new: true });
  if (!reminder) throw ApiError.notFound('Reminder not found');
  res.json({ success: true, data: reminder });
});
