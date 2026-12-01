import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Receipt, Wallet, Bell as BellIcon } from 'lucide-react';
import { searchApi } from '../../services/endpoints.js';

const icons = { customer: User, transaction: Receipt, payment: Wallet, reminder: BellIcon };

export function GlobalSearch() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const navigate = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setResults(null); return; }
    timer.current = setTimeout(async () => {
      try { const res = await searchApi.global(q.trim()); setResults(res.data); setOpen(true); } catch { setResults(null); }
    }, 300);
    return () => clearTimeout(timer.current);
  }, [q]);

  const flat = results ? [...results.customers, ...results.transactions, ...results.payments, ...results.reminders] : [];

  const go = (item) => {
    setOpen(false); setQ('');
    if (item.type === 'customer') navigate(`/admin/customers/${item.id}`);
    else navigate(`/admin/transactions`);
  };

  return (
    <div className="relative w-full max-w-sm" ref={ref}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => q.trim().length >= 2 && setOpen(true)}
        placeholder="Search customers, transactions, receipts…"
        className="h-9 w-full rounded-lg border border-ink-200 bg-ink-50/60 pl-9 pr-3 text-sm text-ink-800 placeholder:text-ink-400 focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
      />
      {open && results && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 max-h-96 overflow-y-auto rounded-xl2 border border-ink-100 bg-white shadow-pop scrollbar-thin">
          {flat.length === 0 && <p className="px-4 py-6 text-center text-xs text-ink-400">No results for "{q}"</p>}
          {flat.map((item) => {
            const Icon = icons[item.type];
            return (
              <button key={`${item.type}-${item.id}`} onClick={() => go(item)} className="flex w-full items-center gap-3 border-b border-ink-50 px-4 py-2.5 text-left last:border-0 hover:bg-ink-50">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink-800">{item.title}</span>
                  {item.subtitle && <span className="block truncate text-xs text-ink-500">{item.subtitle}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
