import mongoose from 'mongoose';
import { CustomerProfile, Transaction, Payment } from '../models/index.js';
import { computeBalances, totalsFrom, getCustomerSummary } from './balanceService.js';
import { lastMonthKeys, resolvePeriod, monthLabel, daysBetween } from '../utils/dates.js';
import { formatINR } from '../utils/money.js';
import { round2 } from '../utils/money.js';

const oid = (v) => new mongoose.Types.ObjectId(String(v));

/** All numbers here come straight from MongoDB aggregations — this is the "facts" layer that any LLM narrative is grounded in. */
export async function buildBusinessFacts(shopId) {
  const balances = await computeBalances(shopId);
  const totals = totalsFrom(balances);

  const months = lastMonthKeys(6);
  const [udhaarByMonth, paidByMonth] = await Promise.all([
    Transaction.aggregate([
      { $match: { shopId: oid(shopId), type: 'UDHAAR', status: 'ACTIVE', monthKey: { $in: months } } },
      { $group: { _id: '$monthKey', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      { $match: { shopId: oid(shopId), type: 'PAYMENT', status: 'ACTIVE', monthKey: { $in: months } } },
      { $group: { _id: '$monthKey', total: { $sum: '$amount' } } },
    ]),
  ]);
  const uMap = new Map(udhaarByMonth.map((r) => [r._id, r.total]));
  const pMap = new Map(paidByMonth.map((r) => [r._id, r.total]));
  const monthlyTrend = months.map((m) => ({ month: m, label: monthLabel(m), udhaar: round2(uMap.get(m) || 0), collected: round2(pMap.get(m) || 0) }));

  const thisMonth = monthlyTrend[monthlyTrend.length - 1];
  const prevMonth = monthlyTrend[monthlyTrend.length - 2] || { udhaar: 0, collected: 0 };
  const udhaarChangePct = prevMonth.udhaar > 0 ? round2(((thisMonth.udhaar - prevMonth.udhaar) / prevMonth.udhaar) * 100) : null;
  const collectionChangePct = prevMonth.collected > 0 ? round2(((thisMonth.collected - prevMonth.collected) / prevMonth.collected) * 100) : null;

  const paymentMethods = await Payment.aggregate([
    { $match: { shopId: oid(shopId), status: 'COMPLETED' } },
    { $group: { _id: '$method', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);

  // Partial-payment behaviour: customers whose payment count on udhaar-carrying accounts is high relative to udhaar count.
  const behaviorRows = [...balances.entries()].map(([id, s]) => ({ id, ...s }));
  const partialPayers = behaviorRows.filter((s) => s.paymentCount >= 2 && s.balance > 0).length;
  const overdueCustomers = behaviorRows.filter((s) => s.overdueAmount > 0);
  const clearedCustomers = behaviorRows.filter((s) => s.udhaarCount > 0 && s.balance <= 0).length;

  const topOverdue = overdueCustomers.sort((a, b) => b.overdueAmount - a.overdueAmount).slice(0, 5);
  const profiles = await CustomerProfile.find({ _id: { $in: topOverdue.map((s) => s.id) } }).select('name');
  const nameMap = new Map(profiles.map((p) => [String(p._id), p.name]));

  return {
    generatedAt: new Date().toISOString(),
    totals,
    activeCustomers: balances.size,
    monthlyTrend,
    thisMonth: { udhaar: thisMonth.udhaar, collected: thisMonth.collected, udhaarChangePct, collectionChangePct },
    paymentMethods: paymentMethods.map((p) => ({ method: p._id, total: round2(p.total), count: p.count })),
    behavior: { partialPayers, overdueCount: overdueCustomers.length, clearedCustomers },
    topOverdue: topOverdue.map((s) => ({ name: nameMap.get(s.id) || 'Customer', overdueAmount: s.overdueAmount, daysOverdue: s.daysOverdue })),
  };
}

/** Deterministic, rule-based sections (used as a fallback and always shown alongside any LLM narrative). */
export function buildBusinessSections(facts) {
  const sections = {};
  const { totals, thisMonth, behavior, topOverdue } = facts;

  sections.summary =
    thisMonth.udhaarChangePct === null
      ? `This month, ${formatINR(thisMonth.udhaar)} of udhaar was given and ${formatINR(thisMonth.collected)} was collected. Outstanding balance across all customers stands at ${formatINR(totals.outstanding)}.`
      : `Udhaar given this month is ${formatINR(thisMonth.udhaar)}, ${thisMonth.udhaarChangePct >= 0 ? 'up' : 'down'} ${Math.abs(thisMonth.udhaarChangePct)}% from last month. Collections are ${formatINR(thisMonth.collected)}. Outstanding balance across all customers is ${formatINR(totals.outstanding)}, with ${formatINR(totals.overdue)} overdue.`;

  sections.paymentBehavior =
    behavior.partialPayers > 0
      ? `${behavior.partialPayers} customer${behavior.partialPayers === 1 ? '' : 's'} regularly make partial payments rather than clearing balances in full. ${behavior.clearedCustomers} customer${behavior.clearedCustomers === 1 ? ' has' : 's have'} fully cleared their udhaar.`
      : `Most customers are either clearing their balance in full or have no repayment activity yet. ${behavior.clearedCustomers} customer${behavior.clearedCustomers === 1 ? ' has' : 's have'} fully cleared their udhaar.`;

  sections.overdueAnalysis =
    behavior.overdueCount > 0
      ? `${behavior.overdueCount} customer${behavior.overdueCount === 1 ? '' : 's'} currently ${behavior.overdueCount === 1 ? 'has' : 'have'} overdue balances totalling ${formatINR(totals.overdue)}. These accounts should be reviewed.${topOverdue[0] ? ` ${topOverdue[0].name} has the largest overdue amount at ${formatINR(topOverdue[0].overdueAmount)}, ${topOverdue[0].daysOverdue} days overdue.` : ''}`
      : 'No customers currently have an overdue balance based on their due dates.';

  sections.reminderSuggestions =
    behavior.overdueCount > 0
      ? `Consider sending reminders to the ${behavior.overdueCount} customer${behavior.overdueCount === 1 ? '' : 's'} past their due date, starting with the largest overdue amounts.`
      : 'No overdue reminders are needed right now. Keep an eye on customers approaching their due dates.';

  return sections;
}

export async function buildCustomerFacts(shopId, customerId) {
  const [summary, profile] = await Promise.all([
    getCustomerSummary(shopId, customerId),
    CustomerProfile.findOne({ _id: customerId, shopId }).select('name createdAt'),
  ]);
  if (!summary || !profile) return null;

  const recentPayments = await Payment.find({ shopId, customerId, status: 'COMPLETED' }).sort({ date: -1 }).limit(10).select('amount date method');
  const recentUdhaar = await Transaction.find({ shopId, customerId, type: 'UDHAAR', status: 'ACTIVE' }).sort({ date: -1 }).limit(10).select('amount date category');

  const avgPayment = recentPayments.length ? round2(recentPayments.reduce((s, p) => s + p.amount, 0) / recentPayments.length) : 0;
  const avgUdhaar = recentUdhaar.length ? round2(recentUdhaar.reduce((s, t) => s + t.amount, 0) / recentUdhaar.length) : 0;
  const partialCount = [...summary.perTxn.values()].filter((t) => t.settlement === 'PARTIAL').length;
  const memberDays = daysBetween(profile.createdAt);

  return {
    name: profile.name,
    memberSince: profile.createdAt,
    memberDays,
    balance: summary.balance,
    totalUdhaar: summary.totalUdhaar,
    totalPaid: summary.totalPaid,
    overdueAmount: summary.overdueAmount,
    daysOverdue: summary.daysOverdue,
    paymentCount: recentPayments.length,
    udhaarCount: recentUdhaar.length,
    avgPayment,
    avgUdhaar,
    partialPaymentCount: partialCount,
    lastPaymentAt: summary.lastPaymentAt,
  };
}

export function buildCustomerSections(facts) {
  if (!facts) return null;
  const sections = {};
  sections.paymentPattern =
    facts.paymentCount === 0
      ? 'No payments have been recorded yet for this customer.'
      : facts.partialPaymentCount > 0
      ? `Payment history indicates frequent partial payments (${facts.partialPaymentCount} udhaar entr${facts.partialPaymentCount === 1 ? 'y is' : 'ies are'} partially paid). Average payment amount is ${formatINR(facts.avgPayment)}.`
      : `This customer typically clears udhaar entries in full. Average payment amount is ${formatINR(facts.avgPayment)}.`;

  sections.outstandingTrend =
    facts.balance > 0
      ? `Current outstanding balance is ${formatINR(facts.balance)} out of ${formatINR(facts.totalUdhaar)} total udhaar recorded.`
      : 'This customer has no outstanding balance at the moment.';

  sections.recentActivity = `${facts.udhaarCount} recent udhaar entr${facts.udhaarCount === 1 ? 'y' : 'ies'} and ${facts.paymentCount} recent payment${facts.paymentCount === 1 ? '' : 's'} on record.${facts.lastPaymentAt ? ` Last payment was made on record.` : ''}`;

  sections.reminderRecommendation =
    facts.overdueAmount > 0
      ? `This customer has an overdue balance of ${formatINR(facts.overdueAmount)} (${facts.daysOverdue} day${facts.daysOverdue === 1 ? '' : 's'} overdue). Sending a reminder is recommended.`
      : facts.balance > 0
      ? 'Balance is outstanding but not yet overdue. A reminder is optional.'
      : 'No reminder is currently needed.';

  return sections;
}
