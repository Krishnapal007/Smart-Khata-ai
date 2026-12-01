import { CustomerProfile, Transaction, Payment, Reminder } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/security.js';

export const globalSearch = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const shopId = req.user.shopId;
  const re = new RegExp(escapeRegex(q), 'i');

  const [customers, transactions, payments, reminders] = await Promise.all([
    CustomerProfile.find({ shopId, status: { $ne: 'ARCHIVED' }, $or: [{ name: re }, { phone: re }, { code: re }, { email: re }] }).select('name phone code').limit(6).lean(),
    Transaction.find({ shopId, status: 'ACTIVE', description: re }).populate('customerId', 'name').sort({ date: -1 }).limit(6).lean(),
    Payment.find({ shopId, status: 'COMPLETED', $or: [{ receiptNo: re }, { reference: re }] }).populate('customerId', 'name').sort({ date: -1 }).limit(6).lean(),
    Reminder.find({ shopId, message: re }).populate('customerId', 'name').sort({ sentAt: -1 }).limit(4).lean(),
  ]);

  res.json({
    success: true,
    data: {
      customers: customers.map((c) => ({ type: 'customer', id: c._id, title: c.name, subtitle: c.phone || c.code })),
      transactions: transactions.map((t) => ({ type: 'transaction', id: t._id, title: t.description || t.type, subtitle: t.customerId?.name })),
      payments: payments.map((p) => ({ type: 'payment', id: p._id, title: p.receiptNo, subtitle: p.customerId?.name })),
      reminders: reminders.map((r) => ({ type: 'reminder', id: r._id, title: r.message.slice(0, 60), subtitle: r.customerId?.name })),
    },
  });
});
