import { Reminder, Shop, CustomerProfile } from '../models/index.js';
import { formatINR } from '../utils/money.js';
import { formatDateIN } from '../utils/dates.js';
import { notifyCustomer } from './notificationService.js';
import { getCustomerSummary } from './balanceService.js';
import { ApiError } from '../utils/ApiError.js';

const TEMPLATES = {
  FRIENDLY: (name, amount) => `Hello ${name}, your outstanding balance is ${amount}. Please make the payment at your convenience. Thank you.`,
  FIRM: (name, amount) => `Hello ${name}, this is a reminder that ${amount} is still outstanding on your account. Kindly clear it soon.`,
  OVERDUE: (name, amount, days) => `Hello ${name}, your payment of ${amount} is overdue by ${days} day${days === 1 ? '' : 's'}. Please pay at the earliest to avoid further delay.`,
};

export function buildReminderMessage({ template, name, amount, daysOverdue, shopTemplate }) {
  const amt = formatINR(amount);
  if (template === 'OVERDUE') return TEMPLATES.OVERDUE(name, amt, Math.max(1, daysOverdue));
  if (template === 'FIRM') return TEMPLATES.FIRM(name, amt);
  if (shopTemplate) {
    return shopTemplate.replace('{name}', name).replace('{amount}', amt).replace('{shop}', '');
  }
  return TEMPLATES.FRIENDLY(name, amt);
}

/** Enforces the shop's reminder cooldown (per customer) unless `force` is true. */
export async function assertCooldown(shopId, customerId, force) {
  if (force) return;
  const shop = await Shop.findById(shopId).select('settings.reminderCooldownHours');
  const hours = shop?.settings?.reminderCooldownHours ?? 24;
  if (!hours) return;
  const since = new Date(Date.now() - hours * 60 * 60 * 1000);
  const recent = await Reminder.findOne({ shopId, customerId, sentAt: { $gte: since }, status: 'SENT' }).sort({ sentAt: -1 });
  if (recent) {
    throw ApiError.conflict(
      `A reminder was already sent to this customer recently. Please wait before sending another (cooldown: ${hours}h).`,
      { code: 'REMINDER_COOLDOWN', details: { lastSentAt: recent.sentAt, cooldownHours: hours } }
    );
  }
}

export async function sendReminder({ shopId, customerId, template = 'FRIENDLY', customMessage, sentBy, automatic = false, force = false }) {
  const profile = await CustomerProfile.findOne({ _id: customerId, shopId });
  if (!profile) throw ApiError.notFound('Customer not found');

  await assertCooldown(shopId, customerId, force);

  const summary = await getCustomerSummary(shopId, customerId);
  const amountDue = Math.max(0, summary?.balance || 0);
  if (amountDue <= 0) throw ApiError.badRequest('This customer has no outstanding balance to remind about');

  const shop = await Shop.findById(shopId).select('settings.reminderTemplate');
  const effectiveTemplate = summary.overdueAmount > 0 && template === 'FRIENDLY' ? 'FRIENDLY' : template;
  const message =
    template === 'CUSTOM' && customMessage
      ? customMessage
      : buildReminderMessage({
          template: effectiveTemplate,
          name: profile.name,
          amount: amountDue,
          daysOverdue: summary.daysOverdue,
          shopTemplate: shop?.settings?.reminderTemplate,
        });

  const reminder = await Reminder.create({
    shopId, customerId, message, template, amountDue,
    dueDate: summary.nextDueDate, daysOverdue: summary.daysOverdue,
    automatic, sentBy, status: 'SENT',
  });

  await notifyCustomer(profile, {
    type: 'PAYMENT_REMINDER',
    title: 'Payment reminder',
    message,
    severity: summary.overdueAmount > 0 ? 'warning' : 'info',
    data: { reminderId: reminder._id, amountDue },
    prefKey: 'reminders',
  });

  return reminder;
}
