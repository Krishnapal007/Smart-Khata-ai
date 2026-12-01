import { Transaction, CustomerProfile } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, pageMeta, parseSort } from '../utils/pagination.js';
import { resolvePeriod, addDays, dateKey, formatDateIN, formatDateTimeIN, startOfDayIST, IST_MS, DAY } from '../utils/dates.js';
import { getCustomerSummary } from '../services/balanceService.js';
import { audit, AUDIT } from '../services/auditService.js';
import { notifyCustomer, notifyAdmins } from '../services/notificationService.js';
import { formatINR } from '../utils/money.js';
import { toCSV } from '../utils/csv.js';
import { withLock } from '../utils/lock.js';

async function findOwnedCustomer(shopId, id) {
  const c = await CustomerProfile.findOne({ _id: id, shopId });
  if (!c) throw ApiError.notFound('Customer not found');
  if (c.status === 'ARCHIVED') throw ApiError.badRequest('This customer has been removed');
  return c;
}

export const createUdhaar = asyncHandler(async (req, res) => {
  const { customerId, amount, date, dueDate, description, category, notes } = req.body;
  const customer = await findOwnedCustomer(req.user.shopId, customerId);

  // Server time is the source of truth for exact creation date and time
  const now = new Date();
  let txnDate = now;
  if (date) {
    const inputDate = new Date(date);
    if (dateKey(inputDate) === dateKey(now)) {
      txnDate = now;
    } else {
      const isDateInstance = date instanceof Date;
      const hasTime = isDateInstance
        ? (date.getHours() !== 0 || date.getMinutes() !== 0 || date.getSeconds() !== 0)
        : String(date).includes('T');
      if (hasTime) {
        txnDate = inputDate;
      } else {
        const msIntoDayIST = (now.getTime() + IST_MS) % DAY;
        const start = startOfDayIST(inputDate);
        txnDate = new Date(start.getTime() + msIntoDayIST);
      }
    }
  }

  let finalDueDate;
  if (dueDate) {
    finalDueDate = new Date(dueDate);
  } else {
    if (customer.paymentTermsType === 'DAYS') {
      const days = [7, 15, 30].includes(customer.paymentTermsDays) ? customer.paymentTermsDays : 15;
      finalDueDate = addDays(txnDate, days);
    } else if (customer.paymentTermsType === 'CUSTOM_DATE' && customer.paymentDueDate) {
      finalDueDate = new Date(customer.paymentDueDate);
    } else {
      finalDueDate = addDays(txnDate, 15);
    }
  }

  const txn = await Transaction.create({
    shopId: req.user.shopId,
    customerId,
    type: 'UDHAAR',
    amount,
    date: txnDate,
    dueDate: finalDueDate,
    description,
    category,
    notes,
    createdBy: req.user._id,
  });

  await audit(req, AUDIT.UDHAAR_ADDED, { entityType: 'Transaction', entityId: txn._id, summary: `Added ${formatINR(amount)} udhaar for ${customer.name}` });
  await notifyCustomer(customer, {
    type: 'NEW_UDHAAR', title: 'New udhaar recorded', message: `A new udhaar of ${formatINR(amount)} was recorded on your account.`,
    severity: 'info', data: { transactionId: txn._id }, prefKey: 'newUdhaar',
  });

  const summary = await getCustomerSummary(req.user.shopId, customerId);
  if (summary.overdueAmount === 0 && summary.balance > 0) {
    const { Shop } = await import('../models/index.js');
    const shop = await Shop.findById(req.user.shopId).select('settings.highBalanceThreshold');
    if (summary.balance >= (shop?.settings?.highBalanceThreshold ?? 10000)) {
      await notifyAdmins(req.user.shopId, {
        type: 'HIGH_BALANCE', title: 'High outstanding balance', severity: 'warning',
        message: `${customer.name}'s balance has crossed ${formatINR(shop?.settings?.highBalanceThreshold ?? 10000)}.`,
        data: { customerId }, settingKey: 'highBalance', dedupeKey: `highbal:${customerId}:${new Date().toISOString().slice(0,10)}`,
      });
    }
  }

  res.status(201).json({ success: true, message: 'Udhaar added successfully', data: txn });
});

export const updateUdhaar = asyncHandler(async (req, res) => {
  const txn = await Transaction.findOne({ _id: req.params.id, shopId: req.user.shopId, type: 'UDHAAR' });
  if (!txn) throw ApiError.notFound('Udhaar entry not found');
  if (txn.status === 'VOIDED') throw ApiError.badRequest('This entry has been voided and cannot be edited');

  Object.assign(txn, req.body);
  await txn.save();
  await audit(req, AUDIT.UDHAAR_UPDATED, { entityType: 'Transaction', entityId: txn._id, summary: 'Updated udhaar entry' });
  res.json({ success: true, message: 'Udhaar entry updated', data: txn });
});

export const voidTransaction = asyncHandler(async (req, res) => {
  const txn = await Transaction.findOne({ _id: req.params.id, shopId: req.user.shopId });
  if (!txn) throw ApiError.notFound('Transaction not found');
  if (txn.status === 'VOIDED') throw ApiError.badRequest('This transaction is already voided');

  txn.status = 'VOIDED';
  txn.voidedAt = new Date();
  txn.voidedBy = req.user._id;
  txn.voidReason = req.body.reason;
  await txn.save();
  await audit(req, AUDIT.TRANSACTION_VOIDED, { entityType: 'Transaction', entityId: txn._id, summary: `Voided ${txn.type.toLowerCase()} of ${formatINR(txn.amount)}` });
  res.json({ success: true, message: 'Transaction voided', data: txn });
});

export const listTransactions = asyncHandler(async (req, res) => {
  const { shopId, role } = req.user;
  const { page, limit, skip } = parsePagination(req.query);
  const { type, customerId, status = 'ACTIVE', category, period, from, to, sort, format } = req.query;

  const filter = { shopId };
  if (role === 'CUSTOMER') filter.customerId = req.customer._id; // hard server-side isolation
  else if (customerId) filter.customerId = customerId;
  if (type) filter.type = type;
  if (status && status !== 'ALL') filter.status = status;
  if (category) filter.category = category;

  if (period && period !== 'all') {
    const { from: f, to: t } = resolvePeriod(period, from, to);
    filter.date = { $gte: f, $lte: t };
  }

  const sortSpec = parseSort(sort, ['date', 'amount', 'createdAt'], { date: -1 });

  if (format) {
    const rows = await Transaction.find(filter).sort(sortSpec).limit(5000).populate('customerId', 'name').populate('createdBy', 'name').lean();
    const csv = toCSV(
      [
        { label: 'Date & Time', value: (r) => formatDateTimeIN(r.date || r.createdAt) },
        { label: 'Customer', value: (r) => r.customerId?.name || '' },
        { label: 'Type', key: 'type' },
        { label: 'Amount', key: 'amount' },
        { label: 'Payment Method', key: 'paymentMethod' },
        { label: 'Description', key: 'description' },
        { label: 'Status', key: 'status' },
        { label: 'Created By', value: (r) => r.createdBy?.name || '' },
      ],
      rows,
      { excel: format === 'excel' }
    );
    res.header('Content-Type', 'text/csv; charset=utf-8');
    res.attachment(`transactions-${new Date().toISOString().slice(0, 10)}.csv`);
    return res.send(csv);
  }

  const [items, total] = await Promise.all([
    Transaction.find(filter).sort(sortSpec).skip(skip).limit(limit).populate('customerId', 'name code').populate('createdBy', 'name').lean(),
    Transaction.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: pageMeta(total, page, limit) });
});

export const getTransaction = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, shopId: req.user.shopId };
  if (req.user.role === 'CUSTOMER') filter.customerId = req.customer._id;
  const txn = await Transaction.findOne(filter).populate('customerId', 'name code').populate('createdBy', 'name');
  if (!txn) throw ApiError.notFound('Transaction not found');
  res.json({ success: true, data: txn });
});
