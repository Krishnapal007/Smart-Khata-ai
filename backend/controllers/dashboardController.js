import mongoose from 'mongoose';
import { Transaction, Payment, CustomerProfile } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeBalances, totalsFrom, getCustomerSummary } from '../services/balanceService.js';
import { lastMonthKeys, monthLabel, startOfDayIST, endOfDayIST, dateKey } from '../utils/dates.js';
import { round2 } from '../utils/money.js';
import { runOverdueScan } from '../services/notificationService.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

export const adminDashboard = asyncHandler(async (req, res) => {
  const shopId = req.user.shopId;
  const balances = await computeBalances(shopId);
  const totals = totalsFrom(balances);
  const totalCustomers = await CustomerProfile.countDocuments({ shopId, status: { $ne: 'ARCHIVED' } });

  const today = { from: startOfDayIST(), to: endOfDayIST() };
  const [todayCollectedAgg] = await Payment.aggregate([
    { $match: { shopId: oid(shopId), status: 'COMPLETED', date: { $gte: today.from, $lte: today.to } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const months = lastMonthKeys(6);
  const [udhaarByMonth, paidByMonth] = await Promise.all([
    Transaction.aggregate([{ $match: { shopId: oid(shopId), type: 'UDHAAR', status: 'ACTIVE', monthKey: { $in: months } } }, { $group: { _id: '$monthKey', total: { $sum: '$amount' } } }]),
    Transaction.aggregate([{ $match: { shopId: oid(shopId), type: 'PAYMENT', status: 'ACTIVE', monthKey: { $in: months } } }, { $group: { _id: '$monthKey', total: { $sum: '$amount' } } }]),
  ]);
  const uMap = new Map(udhaarByMonth.map((r) => [r._id, round2(r.total)]));
  const pMap = new Map(paidByMonth.map((r) => [r._id, round2(r.total)]));
  const monthlyTrend = months.map((m) => ({ month: m, label: monthLabel(m), udhaar: uMap.get(m) || 0, collected: pMap.get(m) || 0 }));

  const paymentMethods = await Payment.aggregate([
    { $match: { shopId: oid(shopId), status: 'COMPLETED' } },
    { $group: { _id: '$method', total: { $sum: '$amount' } } },
    { $sort: { total: -1 } },
  ]);

  // Outstanding balance trend: cumulative (udhaar - payments) per month over the last 6 months.
  let cumulative = 0;
  const balanceTrend = monthlyTrend.map((m) => { cumulative = round2(cumulative + m.udhaar - m.collected); return { month: m.month, label: m.label, balance: cumulative }; });

  const activityAgg = await Transaction.aggregate([
    { $match: { shopId: oid(shopId), status: 'ACTIVE', type: 'PAYMENT', monthKey: { $in: months } } },
    { $group: { _id: '$customerId', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 5 },
  ]);
  const activeIds = activityAgg.map((a) => a._id);
  const activeProfiles = await CustomerProfile.find({ _id: { $in: activeIds } }).select('name').lean();
  const nameMap = new Map(activeProfiles.map((p) => [String(p._id), p.name]));
  const customerActivity = activityAgg.map((a) => ({ name: nameMap.get(String(a._id)) || 'Customer', payments: a.count }));

  const recent = await Transaction.find({ shopId, status: 'ACTIVE' })
    .sort({ date: -1, createdAt: -1 })
    .limit(8)
    .populate('customerId', 'name code')
    .populate('createdBy', 'name')
    .lean();

  runOverdueScan(shopId).catch(() => {});

  res.json({
    success: true,
    data: {
      cards: {
        totalCustomers,
        totalUdhaar: totals.totalUdhaar,
        totalCollected: totals.totalPaid,
        outstandingBalance: totals.outstanding,
        overdueAmount: totals.overdue,
        todaysCollection: round2(todayCollectedAgg?.total || 0),
      },
      charts: { monthlyTrend, paymentMethods: paymentMethods.map((p) => ({ method: p._id, total: round2(p.total) })), balanceTrend, customerActivity },
      recentTransactions: recent,
    },
  });
});

export const customerDashboard = asyncHandler(async (req, res) => {
  const summary = await getCustomerSummary(req.user.shopId, req.customer._id);
  const [recentTxns, recentPayments] = await Promise.all([
    Transaction.find({ shopId: req.user.shopId, customerId: req.customer._id, status: 'ACTIVE' }).sort({ date: -1 }).limit(10).lean(),
    Payment.find({ shopId: req.user.shopId, customerId: req.customer._id, status: 'COMPLETED' }).sort({ date: -1 }).limit(10).lean(),
  ]);

  const creditLimit = req.customer.creditLimit !== undefined ? req.customer.creditLimit : 10000;
  const outstanding = Math.max(0, summary.balance);
  const availableCredit = Math.max(0, round2(creditLimit - outstanding));

  res.json({
    success: true,
    data: {
      customerName: req.customer.name,
      customerCode: req.customer.code,
      customerPhone: req.customer.phone,
      creditLimit,
      availableCredit,
      outstanding,
      overdueAmount: summary.overdueAmount,
      daysOverdue: summary.daysOverdue,
      cards: {
        totalUdhaar: summary.totalUdhaar,
        outstanding,
        currentBalance: summary.balance,
        creditLimit,
        availableCredit,
        overdueAmount: summary.overdueAmount,
        totalPaid: summary.totalPaid,
        nextDueDate: summary.nextDueDate,
      },
      recentTransactions: recentTxns,
      recentPayments,
    },
  });
});
