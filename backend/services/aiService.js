import { config } from '../config/env.js';
import { formatINR } from '../utils/money.js';
import { formatDateIN } from '../utils/dates.js';

/**
 * Thin abstraction over an LLM completion API. Works with the Anthropic Messages API by
 * default; set AI_PROVIDER=openai + AI_BASE_URL to point at an OpenAI-compatible endpoint
 * instead. The app never sends financial write instructions to the model — only a JSON
 * bundle of numbers the deterministic rules layer already computed — and never lets the
 * model's output touch the database. Returns null (never throws) when AI is not configured
 * or the call fails, so the UI can show a graceful "AI insights unavailable" state.
 */
export const isAIAvailable = () => Boolean(config.ai.apiKey);

async function callAnthropic(systemPrompt, userPrompt) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': config.ai.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: config.ai.model || 'claude-sonnet-4-6',
      max_tokens: 700,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
    signal: AbortSignal.timeout(config.ai.timeoutMs),
  });
  if (!res.ok) throw new Error(`AI provider responded with ${res.status}`);
  const data = await res.json();
  return (data.content || []).map((b) => b.text || '').join('\n').trim();
}

async function callOpenAICompatible(systemPrompt, userPrompt) {
  const url = config.ai.baseUrl || 'https://api.openai.com/v1/chat/completions';
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${config.ai.apiKey}` },
    body: JSON.stringify({
      model: config.ai.model || 'gpt-4o-mini',
      max_tokens: 700,
      messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
    }),
    signal: AbortSignal.timeout(config.ai.timeoutMs),
  });
  if (!res.ok) throw new Error(`AI provider responded with ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

async function complete(systemPrompt, userPrompt) {
  if (!isAIAvailable()) return null;
  try {
    return config.ai.provider === 'openai' ? await callOpenAICompatible(systemPrompt, userPrompt) : await callAnthropic(systemPrompt, userPrompt);
  } catch (err) {
    console.error('[ai] provider call failed:', err.message);
    return null;
  }
}

const FACTS_SYSTEM = `You are a financial summarizer for a small Indian shop's credit-management app called Smart Khata AI.
You are given ONLY pre-computed, verified JSON figures for this shop or customer. Write a short, neutral, plain-language
narrative grounded strictly in the numbers provided. Do not invent numbers. Do not give financial, legal, or tax advice.
Do not suggest specific actions against named customers beyond a general reminder suggestion. Keep it factual and calm,
3-6 short sentences maximum, plain text (no markdown headers).`;

export async function narrateBusinessInsights(facts) {
  return complete(FACTS_SYSTEM, `Shop data (JSON):\n${JSON.stringify(facts)}\n\nWrite the business summary narrative now.`);
}

export async function narrateCustomerInsight(facts) {
  return complete(FACTS_SYSTEM, `Customer data (JSON):\n${JSON.stringify(facts)}\n\nWrite the customer insight narrative now.`);
}

/**
 * Natural-language query -> structured intent, using the LLM purely as a classifier.
 * The LLM never touches the database; it only chooses one of a fixed set of intents and
 * parameters, which the controller then executes with normal, permission-scoped Mongo queries.
 */
const INTENT_SYSTEM = `You convert a shop owner's question into ONE JSON object describing a read-only query against
their credit-management data. Never invent an intent outside this list. Respond with ONLY compact JSON, no prose, no markdown.

Intents:
- {"intent":"customers_above_balance","amount":number}
- {"intent":"customers_overdue"}
- {"intent":"collected_this_period","period":"today"|"week"|"month"|"lastMonth"|"year"}
- {"intent":"udhaar_this_period","period":"today"|"week"|"month"|"lastMonth"|"year"}
- {"intent":"top_customers_by_balance","limit":number}
- {"intent":"business_summary"}
- {"intent":"unknown"}

Examples:
"Show customers with outstanding balance above 5000" -> {"intent":"customers_above_balance","amount":5000}
"How much did I collect this month?" -> {"intent":"collected_this_period","period":"month"}
"Which customers have overdue payments?" -> {"intent":"customers_overdue"}
"Show this month's udhaar" -> {"intent":"udhaar_this_period","period":"month"}
"Who owes me the most?" -> {"intent":"top_customers_by_balance","limit":5}`;

function ruleBasedIntent(question) {
  const q = question.toLowerCase();
  const amountMatch = q.match(/(\d[\d,]*)\s*(?:rs|inr|rupees|₹)?/);
  if (/overdue/.test(q)) return { intent: 'customers_overdue' };
  if (/(above|over|more than|greater than)/.test(q) && amountMatch) {
    return { intent: 'customers_above_balance', amount: Number(amountMatch[1].replace(/,/g, '')) };
  }
  if (/collect/.test(q)) {
    const period = /last month/.test(q) ? 'lastMonth' : /week/.test(q) ? 'week' : /year/.test(q) ? 'year' : /today/.test(q) ? 'today' : 'month';
    return { intent: 'collected_this_period', period };
  }
  if (/udhaar|credit given|lent/.test(q)) {
    const period = /last month/.test(q) ? 'lastMonth' : /week/.test(q) ? 'week' : /year/.test(q) ? 'year' : /today/.test(q) ? 'today' : 'month';
    return { intent: 'udhaar_this_period', period };
  }
  if (/(top|highest|most)/.test(q) && /(owe|balance|due)/.test(q)) return { intent: 'top_customers_by_balance', limit: 5 };
  if (/summary|overview|how.*business/.test(q)) return { intent: 'business_summary' };
  return { intent: 'unknown' };
}

export async function classifyQuery(question) {
  if (!isAIAvailable()) return ruleBasedIntent(question);
  const raw = await complete(INTENT_SYSTEM, question);
  if (!raw) return ruleBasedIntent(question);
  try {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.intent === 'string') return parsed;
  } catch {
    /* fall through to rules */
  }
  return ruleBasedIntent(question);
}

export { formatINR, formatDateIN };
