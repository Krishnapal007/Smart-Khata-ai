import { AIInsight, CustomerProfile } from '../models/index.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { buildBusinessFacts, buildBusinessSections, buildCustomerFacts, buildCustomerSections } from '../services/insightsService.js';
import { isAIAvailable, narrateBusinessInsights, narrateCustomerInsight, classifyQuery } from '../services/aiService.js';
import { computeBalances } from '../services/balanceService.js';
import { resolvePeriod } from '../utils/dates.js';
import { formatINR, round2 } from '../utils/money.js';

const CACHE_MS = 5 * 60 * 1000;

export const getAIInsights = asyncHandler(async (req, res) => {
  const { scope, customerId, refresh } = req.body;
  const shopId = req.user.shopId;

  if (scope === 'CUSTOMER') {
    if (!customerId) throw ApiError.badRequest('customerId is required for a customer-scoped insight');
    const owned = await CustomerProfile.findOne({ _id: customerId, shopId });
    if (!owned) throw ApiError.notFound('Customer not found');
  }

  if (!refresh) {
    const cached = await AIInsight.findOne({ shopId, scope, customerId: customerId || null }).sort({ createdAt: -1 });
    if (cached && Date.now() - cached.createdAt.getTime() < CACHE_MS) {
      return res.json({ success: true, data: cached, aiAvailable: isAIAvailable() });
    }
  }

  let facts, sections, narrative = null;
  if (scope === 'CUSTOMER') {
    facts = await buildCustomerFacts(shopId, customerId);
    if (!facts) throw ApiError.notFound('Not enough data for this customer yet');
    sections = buildCustomerSections(facts);
    if (isAIAvailable()) {
      const text = await narrateCustomerInsight(facts);
      if (text) narrative = text;
    }
  } else {
    facts = await buildBusinessFacts(shopId);
    sections = buildBusinessSections(facts);
    if (isAIAvailable()) {
      const text = await narrateBusinessInsights(facts);
      if (text) narrative = text;
    }
  }

  const insight = await AIInsight.create({
    shopId, scope, customerId: customerId || undefined, facts, sections, narrative,
    generatedBy: narrative ? 'LLM' : 'RULES', expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  res.json({ success: true, data: insight, aiAvailable: isAIAvailable() });
});

/** Natural-language query over the shop's own data. AI only classifies intent; all data access is via normal scoped Mongo queries. */
export const aiQuery = asyncHandler(async (req, res) => {
  const { question } = req.body;
  const shopId = req.user.shopId;
  const intent = await classifyQuery(question);

  switch (intent.intent) {
    case 'customers_above_balance': {
      const min = Number(intent.amount) || 0;
      const balances = await computeBalances(shopId);
      const matches = [...balances.entries()].filter(([, s]) => s.balance > min);
      const profiles = await CustomerProfile.find({ _id: { $in: matches.map(([id]) => id) } }).select('name phone code').lean();
      const map = new Map(profiles.map((p) => [String(p._id), p]));
      const results = matches
        .map(([id, s]) => ({ ...map.get(id), balance: s.balance, overdueAmount: s.overdueAmount }))
        .sort((a, b) => b.balance - a.balance);
      return res.json({
        success: true,
        data: {
          answer: results.length
            ? `${results.length} customer${results.length === 1 ? '' : 's'} ${results.length === 1 ? 'has' : 'have'} an outstanding balance above ${formatINR(min)}.`
            : `No customers currently have an outstanding balance above ${formatINR(min)}.`,
          type: 'customer_list', results,
        },
      });
    }
    case 'customers_overdue': {
      const balances = await computeBalances(shopId);
      const matches = [...balances.entries()].filter(([, s]) => s.overdueAmount > 0);
      const profiles = await CustomerProfile.find({ _id: { $in: matches.map(([id]) => id) } }).select('name phone code').lean();
      const map = new Map(profiles.map((p) => [String(p._id), p]));
      const results = matches
        .map(([id, s]) => ({ ...map.get(id), balance: s.balance, overdueAmount: s.overdueAmount, daysOverdue: s.daysOverdue }))
        .sort((a, b) => b.overdueAmount - a.overdueAmount);
      return res.json({
        success: true,
        data: {
          answer: results.length ? `${results.length} customer${results.length === 1 ? '' : 's'} ${results.length === 1 ? 'has' : 'have'} overdue payments.` : 'No customers currently have overdue payments.',
          type: 'customer_list', results,
        },
      });
    }
    case 'collected_this_period':
    case 'udhaar_this_period': {
      const { Transaction } = await import('../models/index.js');
      const mongoose = (await import('mongoose')).default;
      const type = intent.intent === 'collected_this_period' ? 'PAYMENT' : 'UDHAAR';
      const { from, to, label } = resolvePeriod(intent.period || 'month');
      const [agg] = await Transaction.aggregate([
        { $match: { shopId: new mongoose.Types.ObjectId(String(shopId)), type, status: 'ACTIVE', date: { $gte: from, $lte: to } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]);
      const total = round2(agg?.total || 0);
      const verb = type === 'PAYMENT' ? 'collected' : 'given as udhaar';
      return res.json({
        success: true,
        data: { answer: `${formatINR(total)} was ${verb} ${label.toLowerCase()} across ${agg?.count || 0} transaction${(agg?.count || 0) === 1 ? '' : 's'}.`, type: 'metric', value: total, period: label },
      });
    }
    case 'top_customers_by_balance': {
      const balances = await computeBalances(shopId);
      const sorted = [...balances.entries()].filter(([, s]) => s.balance > 0).sort((a, b) => b[1].balance - a[1].balance).slice(0, intent.limit || 5);
      const profiles = await CustomerProfile.find({ _id: { $in: sorted.map(([id]) => id) } }).select('name phone code').lean();
      const map = new Map(profiles.map((p) => [String(p._id), p]));
      const results = sorted.map(([id, s]) => ({ ...map.get(id), balance: s.balance }));
      return res.json({ success: true, data: { answer: `Top ${results.length} customers by outstanding balance.`, type: 'customer_list', results } });
    }
    case 'business_summary': {
      const facts = await buildBusinessFacts(shopId);
      const sections = buildBusinessSections(facts);
      return res.json({ success: true, data: { answer: sections.summary, type: 'text', facts } });
    }
    default:
      return res.json({
        success: true,
        data: {
          answer:
            "I couldn't match that to a specific report. Try asking things like \"Show customers with outstanding balance above ₹5000\", \"How much did I collect this month?\", or \"Which customers have overdue payments?\".",
          type: 'text',
        },
      });
  }
});
