import mongoose from 'mongoose';
import { Transaction, Payment, CustomerProfile } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { resolvePeriod, formatDateIN, dateKey } from '../utils/dates.js';
import { computeBalances, totalsFrom } from '../services/balanceService.js';
import { round2 } from '../utils/money.js';
import { toCSV } from '../utils/csv.js';
import PDFDocument from 'pdfkit';
import { formatINRPlain } from '../utils/money.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

async function buildSummary(shopId, period, from, to) {
  const { from: f, to: t, label } = resolvePeriod(period, from, to);
  const dateFilter = f && t ? { date: { $gte: f, $lte: t } } : {};

  const [udhaarAgg] = await Transaction.aggregate([
    { $match: { shopId: oid(shopId), type: 'UDHAAR', status: 'ACTIVE', ...dateFilter } },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  const [paidAgg] = await Payment.aggregate([
    { $match: { shopId: oid(shopId), status: 'COMPLETED', ...dateFilter } },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  const customerIdsInPeriod = await Transaction.distinct('customerId', { shopId: oid(shopId), status: 'ACTIVE', ...dateFilter });
  const balances = await computeBalances(shopId);
  const totals = totalsFrom(balances);

  return {
    period: label,
    range: { from: f, to: t },
    totalUdhaar: round2(udhaarAgg?.total || 0),
    totalPayments: round2(paidAgg?.total || 0),
    outstanding: totals.outstanding,
    overdue: totals.overdue,
    customerCount: customerIdsInPeriod.length,
    transactionCount: (udhaarAgg?.count || 0) + (paidAgg?.count || 0),
  };
}

export const summaryReport = asyncHandler(async (req, res) => {
  const { period = 'month', from, to } = req.query;
  const data = await buildSummary(req.user.shopId, period, from, to);
  res.json({ success: true, data });
});

export const monthlyReport = asyncHandler(async (req, res) => {
  const shopId = req.user.shopId;
  const { lastMonthKeys, monthLabel } = await import('../utils/dates.js');
  const months = lastMonthKeys(12);
  const [udhaar, payments] = await Promise.all([
    Transaction.aggregate([{ $match: { shopId: oid(shopId), type: 'UDHAAR', status: 'ACTIVE', monthKey: { $in: months } } }, { $group: { _id: '$monthKey', total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { shopId: oid(shopId), type: 'PAYMENT', status: 'ACTIVE', monthKey: { $in: months } } }, { $group: { _id: '$monthKey', total: { $sum: '$amount' } } }]),
  ]);
  const uMap = new Map(udhaar.map((r) => [r._id, round2(r.total)]));
  const pMap = new Map(payments.map((r) => [r._id, round2(r.total)]));
  const rows = months.map((m) => ({ month: m, label: monthLabel(m), udhaar: uMap.get(m) || 0, collected: pMap.get(m) || 0 }));
  res.json({ success: true, data: rows });
});

export const exportReport = asyncHandler(async (req, res) => {
  const { period = 'month', from, to, format = 'csv', kind = 'transactions' } = req.query;
  const shopId = req.user.shopId;
  const { from: f, to: t } = resolvePeriod(period, from, to);
  const filter = { shopId, status: 'ACTIVE' };
  if (f && t) filter.date = { $gte: f, $lte: t };

  if (kind === 'outstanding') {
    const balances = await computeBalances(shopId);
    const ids = [...balances.keys()];
    const profiles = await CustomerProfile.find({ _id: { $in: ids } }).select('name phone code').lean();
    const rows = profiles.map((p) => ({ ...p, ...balances.get(String(p._id)) })).filter((r) => r.balance > 0).sort((a, b) => b.balance - a.balance);
    const columns = [
      { label: 'Customer', key: 'name' }, { label: 'Code', key: 'code' }, { label: 'Phone', key: 'phone' },
      { label: 'Total Udhaar', key: 'totalUdhaar' }, { label: 'Total Paid', key: 'totalPaid' },
      { label: 'Outstanding', key: 'balance' }, { label: 'Overdue', key: 'overdueAmount' },
    ];
    if (format === 'pdf') return sendPdfReport(res, 'Outstanding Balances', columns, rows);
    const csv = toCSV(columns, rows, { excel: format === 'excel' });
    res.header('Content-Type', 'text/csv; charset=utf-8').attachment(`outstanding-${dateKey()}.csv`).send(csv);
    return;
  }

  const rows = await Transaction.find(filter).sort({ date: -1 }).limit(10000).populate('customerId', 'name').lean();
  const columns = [
    { label: 'Date', value: (r) => formatDateIN(r.date) },
    { label: 'Customer', value: (r) => r.customerId?.name || '' },
    { label: 'Type', key: 'type' },
    { label: 'Amount', key: 'amount' },
    { label: 'Category/Method', value: (r) => r.category || r.paymentMethod || '' },
    { label: 'Description', key: 'description' },
  ];
  if (format === 'pdf') return sendPdfReport(res, `Transactions Report (${resolvePeriod(period, from, to).label})`, columns, rows);
  const csv = toCSV(columns, rows, { excel: format === 'excel' });
  res.header('Content-Type', 'text/csv; charset=utf-8').attachment(`report-${dateKey()}.csv`).send(csv);
});

function sendPdfReport(res, title, columns, rows) {
  res.header('Content-Type', 'application/pdf').attachment(`report-${dateKey()}.pdf`);
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  doc.pipe(res);
  doc.fontSize(16).font('Helvetica-Bold').fillColor('#3730A3').text('Smart Khata AI', { continued: false });
  doc.fontSize(12).fillColor('#1F2937').text(title);
  doc.moveDown(0.5);
  const colWidth = (515) / columns.length;
  let y = doc.y;
  doc.fontSize(8.5).font('Helvetica-Bold');
  columns.forEach((c, i) => doc.text(c.label, 40 + i * colWidth, y, { width: colWidth - 4 }));
  y += 16;
  doc.font('Helvetica').fontSize(8);
  rows.slice(0, 500).forEach((r) => {
    if (y > 780) { doc.addPage(); y = 40; }
    columns.forEach((c, i) => {
      const v = typeof c.value === 'function' ? c.value(r) : r[c.key];
      const text = typeof v === 'number' ? formatINRPlain(v) : String(v ?? '');
      doc.text(text, 40 + i * colWidth, y, { width: colWidth - 4 });
    });
    y += 14;
  });
  doc.end();
}
