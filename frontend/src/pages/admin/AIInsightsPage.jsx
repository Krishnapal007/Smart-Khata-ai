import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, RefreshCw, AlertTriangle, TrendingUp, Users, BellRing } from 'lucide-react';
import { aiApi } from '../../services/endpoints.js';
import { Card, CardHeader, Button, Skeleton, Badge } from '../../components/shared/ui.jsx';
import { formatINR } from '../../utils/format.js';

const SECTION_META = {
  summary: { icon: TrendingUp, label: 'Business Summary' },
  paymentBehavior: { icon: Users, label: 'Payment Behavior' },
  overdueAnalysis: { icon: AlertTriangle, label: 'Overdue Analysis' },
  reminderSuggestions: { icon: BellRing, label: 'Reminder Suggestions' },
};

const SUGGESTIONS = [
  'Show customers with outstanding balance above ₹5000',
  'How much did I collect this month?',
  'Which customers have overdue payments?',
  'Show this month\'s udhaar',
];

export default function AIInsightsPage() {
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const scrollRef = useRef(null);

  const load = (refresh = false) => {
    setLoading(true);
    aiApi.insights({ scope: 'BUSINESS', refresh })
      .then((res) => { setInsight(res.data); })
      .catch(() => setInsight(null))
      .finally(() => setLoading(false));
  };
  useEffect(() => load(false), []);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [messages]);

  const ask = async (q) => {
    const text = q ?? question;
    if (!text.trim()) return;
    setMessages((m) => [...m, { role: 'user', text }]);
    setQuestion('');
    setAsking(true);
    try {
      const res = await aiApi.query({ question: text });
      setMessages((m) => [...m, { role: 'assistant', ...res.data }]);
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', answer: err.message, type: 'text' }]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-xl font-semibold text-ink-900"><Sparkles className="h-5 w-5 text-brand-500" />AI Insights</h1>
          <p className="text-sm text-ink-500">Data-backed analysis of your business — grounded in your actual ledger.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => load(true)}><RefreshCw className="mr-1.5 h-4 w-4" />Refresh</Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
          ) : insight ? (
            <>
              {insight.narrative && (
                <Card className="p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600"><Sparkles className="h-3.5 w-3.5" />AI narrative</p>
                  <p className="text-sm text-ink-700">{insight.narrative}</p>
                </Card>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                {Object.entries(insight.sections || {}).map(([key, text]) => {
                  const meta = SECTION_META[key] || { icon: Sparkles, label: key };
                  const Icon = meta.icon;
                  return (
                    <Card key={key} className="p-4">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><Icon className="h-3.5 w-3.5" />{meta.label}</p>
                      <p className="text-sm text-ink-700">{text}</p>
                    </Card>
                  );
                })}
              </div>
              {insight.facts?.topOverdue?.length > 0 && (
                <Card>
                  <CardHeader title="Top overdue customers" />
                  <div className="divide-y divide-ink-50">
                    {insight.facts.topOverdue.map((c) => (
                      <div key={c.name} className="flex items-center justify-between px-5 py-3 text-sm">
                        <span className="font-medium text-ink-800">{c.name}</span>
                        <span className="flex items-center gap-2">
                          <Badge tone="danger">{formatINR(c.overdueAmount)}</Badge>
                          <span className="text-xs text-ink-400">{c.daysOverdue}d overdue</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          ) : (
            <Card className="p-8 text-center text-sm text-ink-500">Not enough data yet to generate insights. Add some udhaar and payments first.</Card>
          )}
        </div>

        <Card className="flex h-[560px] flex-col">
          <CardHeader title="Ask your data" subtitle="Natural-language queries over your ledger" />
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto scrollbar-thin p-4">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-xs text-ink-400">Try asking:</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => ask(s)} className="block w-full rounded-lg border border-ink-100 bg-ink-50/60 px-3 py-2 text-left text-xs text-ink-600 hover:bg-ink-100">{s}</button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`max-w-[90%] rounded-xl px-3 py-2 text-xs ${m.role === 'user' ? 'ml-auto bg-brand-600 text-white' : 'bg-ink-50 text-ink-700'}`}>
                <p>{m.answer || m.text}</p>
                {m.type === 'customer_list' && m.results?.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-ink-200/50 pt-2">
                    {m.results.slice(0, 8).map((r) => (
                      <li key={r._id} className="flex justify-between">
                        <Link to={`/admin/customers/${r._id}`} className="underline decoration-dotted">{r.name}</Link>
                        <span className="num font-semibold">{formatINR(r.balance)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {asking && <div className="w-fit rounded-xl bg-ink-50 px-3 py-2 text-xs text-ink-400">Thinking…</div>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex items-center gap-2 border-t border-ink-100 p-3">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about your business…" className="h-9 flex-1 rounded-lg border border-ink-200 px-3 text-xs focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100" />
            <Button size="sm" type="submit" loading={asking}><Send className="h-4 w-4" /></Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
