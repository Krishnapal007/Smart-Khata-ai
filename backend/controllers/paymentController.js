import mongoose from 'mongoose';
import { Payment, Transaction, CustomerProfile, Shop } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { parsePagination, pageMeta, parseSort } from '../utils/pagination.js';
import { resolvePeriod, formatDateIN } from '../utils/dates.js';
import { getCustomerSummary } from '../services/balanceService.js';
import { audit, AUDIT } from '../services/auditService.js';
import { notifyCustomer, notifyAdmins } from '../services/notificationService.js';
import { formatINR, round2 } from '../utils/money.js';
import { toCSV } from '../utils/csv.js';
import { withLock } from '../utils/lock.js';

async function findOwnedCustomer(shopId, id) {
  const c = await CustomerProfile.findOne({ _id: id, shopId });
  if (!c) throw ApiError.notFound('Customer not found');
  if (c.status === 'ARCHIVED') throw ApiError.badRequest('This customer has been removed');
  return c;
}

async function nextReceiptNo(shopId) {
  const count = await Payment.countDocuments({ shopId });
  return `RCPT-${String(count + 1).padStart(5, '0')}`;
}

export const createPayment = asyncHandler(async (req, res) => {
  const { customerId, amount, date, method, reference, notes, transactionId } = req.body;
  const customer = await findOwnedCustomer(req.user.shopId, customerId);

  // Serialize concurrent payments for the same customer so the "cannot exceed balance"
  // check below cannot be bypassed by two simultaneous requests (backend is the source of truth).
  const result = await withLock(`customer:${customerId}`, async () => {
    const shop = await Shop.findById(req.user.shopId).select('settings.allowOverpayment');
    const summary = await getCustomerSummary(req.user.shopId, customerId);
    const outstanding = Math.max(0, summary.balance);

    if (!shop?.settings?.allowOverpayment && amount > outstanding + 0.01) {
      throw ApiError.badRequest(
        `Payment amount (${formatINR(amount)}) cannot exceed the outstanding balance (${formatINR(outstanding)}).`,
        { code: 'EXCEEDS_BALANCE', details: { outstanding } }
      );
    }

    const receiptNo = await nextReceiptNo(req.user.shopId);
    const ledgerRow = await Transaction.create({
      shopId: req.user.shopId, customerId, type: 'PAYMENT', amount, date: date || new Date(),
      description: `Payment received via ${method}`, paymentMethod: method, createdBy: req.user._id,
    });
    const payment = await Payment.create({
      shopId: req.user.shopId, customerId, transactionId, ledgerId: ledgerRow._id,
      receiptNo, amount, method, reference, date: date || new Date(), notes, createdBy: req.user._id,
    });
    ledgerRow.paymentId = payment._id;
    await ledgerRow.save();
    return { payment, ledgerRow };
  });

  await audit(req, AUDIT.PAYMENT_RECORDED, {
    entityType: 'Payment', entityId: result.payment._id,
    summary: `Recorded ${formatINR(amount)} payment from ${customer.name} via ${method}`,
  });

  await notifyCustomer(customer, {
    type: 'PAYMENT_RECORDED', title: 'Payment recorded', severity: 'success',
    message: `Your payment of ${formatINR(amount)} via ${method} has been recorded. Receipt: ${result.payment.receiptNo}.`,
    data: { paymentId: result.payment._id }, prefKey: 'paymentRecorded',
  });
  await notifyAdmins(req.user.shopId, {
    type: 'NEW_PAYMENT', title: 'Payment received', severity: 'success',
    message: `${customer.name} paid ${formatINR(amount)} via ${method}.`,
    data: { paymentId: result.payment._id }, settingKey: 'newPayment',
  });

  res.status(201).json({ success: true, message: 'Payment recorded successfully', data: result.payment });
});

export const voidPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ _id: req.params.id, shopId: req.user.shopId });
  if (!payment) throw ApiError.notFound('Payment not found');
  if (payment.status === 'VOIDED') throw ApiError.badRequest('This payment is already voided');

  await withLock(`customer:${payment.customerId}`, async () => {
    payment.status = 'VOIDED';
    await payment.save();
    if (payment.ledgerId) await Transaction.updateOne({ _id: payment.ledgerId }, { status: 'VOIDED', voidedAt: new Date(), voidedBy: req.user._id });
  });

  await audit(req, AUDIT.TRANSACTION_VOIDED, { entityType: 'Payment', entityId: payment._id, summary: `Voided payment ${payment.receiptNo}` });
  res.json({ success: true, message: 'Payment voided', data: payment });
});

export const listPayments = asyncHandler(async (req, res) => {
  const { shopId, role } = req.user;
  const { page, limit, skip } = parsePagination(req.query);
  const { customerId, method, status = 'COMPLETED', period, from, to, sort, format } = req.query;

  const filter = { shopId };
  if (role === 'CUSTOMER') filter.customerId = req.customer._id;
  else if (customerId) filter.customerId = customerId;
  if (method) filter.method = method;
  if (status && status !== 'ALL') filter.status = status;
  if (period && period !== 'all') {
    const { from: f, to: t } = resolvePeriod(period, from, to);
    filter.date = { $gte: f, $lte: t };
  }
  const sortSpec = parseSort(sort, ['date', 'amount', 'createdAt'], { date: -1 });

  if (format) {
    const rows = await Payment.find(filter).sort(sortSpec).limit(5000).populate('customerId', 'name').lean();
    const csv = toCSV(
      [
        { label: 'Receipt No', key: 'receiptNo' },
        { label: 'Date', value: (r) => formatDateIN(r.date) },
        { label: 'Customer', value: (r) => r.customerId?.name || '' },
        { label: 'Amount', key: 'amount' },
        { label: 'Method', key: 'method' },
        { label: 'Reference', key: 'reference' },
        { label: 'Status', key: 'status' },
      ],
      rows,
      { excel: format === 'excel' }
    );
    res.header('Content-Type', 'text/csv; charset=utf-8');
    res.attachment(`payments-${new Date().toISOString().slice(0, 10)}.csv`);
    return res.send(csv);
  }

  const [items, total] = await Promise.all([
    Payment.find(filter).sort(sortSpec).skip(skip).limit(limit).populate('customerId', 'name code').lean(),
    Payment.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: pageMeta(total, page, limit) });
});

export const getPayment = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, shopId: req.user.shopId };
  if (req.user.role === 'CUSTOMER') filter.customerId = req.customer._id;
  const payment = await Payment.findOne(filter).populate('customerId', 'name code');
  if (!payment) throw ApiError.notFound('Payment not found');
  res.json({ success: true, data: payment });
});
