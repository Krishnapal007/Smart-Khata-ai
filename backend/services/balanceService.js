import mongoose from 'mongoose';
import { CustomerProfile, Transaction } from '../models/index.js';
import { round2 } from '../utils/money.js';
import { daysBetween, startOfDayIST } from '../utils/dates.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

/**
 * Pure function: settles payments against opening balance and udhaar entries oldest-first (FIFO)
 * and derives every figure the UI shows. The database ledger is the single source of truth;
 * the frontend never calculates balances.
 *
 *   outstanding = openingBalance + sum(udhaar) - sum(payments)
 */
export function summarizeLedger({ openingBalance = 0, udhaar = [], totalPaid = 0, now = new Date() }) {
  const sorted = [...udhaar].sort((a, b) => new Date(a.date) - new Date(b.date));
  const today = startOfDayIST(now);
  let remaining = round2(totalPaid);

  const openingSettled = Math.min(openingBalance, remaining);
  remaining = round2(remaining - openingSettled);

  const perTxn = new Map();
  let overdueAmount = 0;
  let overdueSince = null;
  let nextDueDate = null;
  let entriesTotal = 0;

  for (const t of sorted) {
    const paid = Math.min(t.amount, remaining);
    remaining = round2(remaining - paid);
    const outstanding = round2(t.amount - paid);
    entriesTotal = round2(entriesTotal + t.amount);

    const isOverdue = outstanding > 0 && t.dueDate && new Date(t.dueDate) < today;
    let settlement = 'PENDING';
    if (outstanding === 0) settlement = 'PAID';
    else if (isOverdue) settlement = 'OVERDUE';
    else if (paid > 0) settlement = 'PARTIAL';
    perTxn.set(String(t._id), { paid, outstanding, settlement });

    if (outstanding > 0 && t.dueDate) {
      const due = new Date(t.dueDate);
      if (isOverdue) {
        overdueAmount = round2(overdueAmount + outstanding);
        if (!overdueSince || due < overdueSince) overdueSince = due;
      }
      if (!nextDueDate || due < nextDueDate) nextDueDate = due;
    }
  }

  const totalUdhaar = round2(openingBalance + entriesTotal);
  const balance = round2(totalUdhaar - totalPaid);
  return {
    openingBalance: round2(openingBalance),
    udhaarEntries: entriesTotal,
    totalUdhaar,
    totalPaid: round2(totalPaid),
    balance, // negative => customer has paid in advance (only possible when overpayment is allowed)
    overdueAmount,
    overdueSince,
    daysOverdue: overdueSince ? Math.max(0, daysBetween(overdueSince, now)) : 0,
    nextDueDate,
    perTxn,
  };
}

const stripPerTxn = ({ perTxn, ...rest }) => rest;
export { stripPerTxn };

/**
 * Loads ledger data with 2 queries (udhaar rows + grouped payment totals) and returns a
 * Map<customerId, summary>. Pass `customerIds` to limit the work to one page of customers.
 */
export async function computeBalances(shopId, { customerIds, includeArchived = false, now = new Date() } = {}) {
  const profileFilter = { shopId };
  if (customerIds) profileFilter._id = { $in: customerIds };
  if (!includeArchived) profileFilter.status = { $ne: 'ARCHIVED' };

  const profiles = await CustomerProfile.find(profileFilter).select('openingBalance').lean();
  const ids = profiles.map((p) => p._id);
  if (!ids.length) return new Map();

  const [udhaarRows, paymentRows] = await Promise.all([
    Transaction.find({ shopId, status: 'ACTIVE', type: 'UDHAAR', customerId: { $in: ids } })
      .select('customerId amount date dueDate')
      .sort({ date: 1, createdAt: 1 })
      .lean(),
    Transaction.find({ shopId, status: 'ACTIVE', type: 'PAYMENT', customerId: { $in: ids } })
      .select('customerId amount date')
      .sort({ date: -1 })
      .lean(),
  ]);

  const udhaarBy = new Map();
  for (const t of udhaarRows) {
    const k = String(t.customerId);
    if (!udhaarBy.has(k)) udhaarBy.set(k, []);
    udhaarBy.get(k).push(t);
  }
  // Grouped in application code (not $group) so this works identically on every MongoDB-
  // wire-compatible backend, including ones with a partial aggregation pipeline implementation.
  const paidBy = new Map();
  for (const p of paymentRows) {
    const k = String(p.customerId);
    const agg = paidBy.get(k) || { total: 0, count: 0, lastPaymentAt: null };
    agg.total = round2(agg.total + p.amount);
    agg.count += 1;
    if (!agg.lastPaymentAt || p.date > agg.lastPaymentAt) agg.lastPaymentAt = p.date;
    paidBy.set(k, agg);
  }

  const out = new Map();
  for (const p of profiles) {
    const k = String(p._id);
    const paid = paidBy.get(k);
    const summary = summarizeLedger({
      openingBalance: p.openingBalance || 0,
      udhaar: udhaarBy.get(k) || [],
      totalPaid: paid?.total || 0,
      now,
    });
    out.set(k, { ...summary, paymentCount: paid?.count || 0, lastPaymentAt: paid?.lastPaymentAt || null, udhaarCount: (udhaarBy.get(k) || []).length });
  }
  return out;
}

export async function getCustomerSummary(shopId, customerId, opts = {}) {
  const map = await computeBalances(shopId, { customerIds: [customerId], includeArchived: true, ...opts });
  return map.get(String(customerId)) || null;
}

/** Sums across a Map of summaries. */
export function totalsFrom(map) {
  let totalUdhaar = 0, totalPaid = 0, outstanding = 0, overdue = 0, withBalance = 0;
  for (const s of map.values()) {
    totalUdhaar += s.totalUdhaar;
    totalPaid += s.totalPaid;
    outstanding += Math.max(0, s.balance);
    overdue += s.overdueAmount;
    if (s.balance > 0) withBalance += 1;
  }
  return {
    totalUdhaar: round2(totalUdhaar),
    totalPaid: round2(totalPaid),
    outstanding: round2(outstanding),
    overdue: round2(overdue),
    customersWithBalance: withBalance,
  };
}
