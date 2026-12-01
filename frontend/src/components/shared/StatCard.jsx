import clsx from 'clsx';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

const accents = {
  brand: 'border-l-brand-500', credit: 'border-l-credit-500', debit: 'border-l-debit-500',
  amber: 'border-l-amber-500', ink: 'border-l-ink-400',
};

export function StatCard({ label, value, icon: Icon, accent = 'brand', trend, hint }) {
  return (
    <div className={clsx('group rounded-xl2 border border-[#E8E0D2] border-l-[3px] bg-white p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-pop min-w-0', accents[accent])}>
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-500 truncate">{label}</span>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-400" />}
      </div>
      <div className="num mt-2 font-display text-xl sm:text-[1.35rem] 2xl:text-2xl font-semibold tracking-tight text-brand-500 leading-tight break-normal select-text">{value}</div>
      {(trend !== undefined || hint) && (
        <div className="mt-1.5 flex items-center gap-1 text-xs">
          {trend !== undefined && trend !== null && (
            <span className={clsx('inline-flex items-center gap-0.5 font-semibold', trend >= 0 ? 'text-credit-600' : 'text-debit-600')}>
              {trend >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {Math.abs(trend)}%
            </span>
          )}
          {hint && <span className="text-ink-400">{hint}</span>}
        </div>
      )}
    </div>
  );
}
