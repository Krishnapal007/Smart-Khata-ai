import { forwardRef } from 'react';
import clsx from 'clsx';
import { Loader2 } from 'lucide-react';

export function Card({ className, children, ...props }) {
  return (
    <div className={clsx('rounded-xl2 border border-[#E8E0D2] bg-white shadow-card app-card transition-shadow duration-200 hover:shadow-pop', className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className }) {
  return (
    <div className={clsx('flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4', className)}>
      <div>
        <h3 className="font-display text-[15px] font-semibold text-ink-900">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

const variants = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 disabled:bg-brand-300',
  secondary: 'bg-white text-ink-800 border border-ink-200 hover:bg-ink-50 active:bg-ink-100 disabled:text-ink-300',
  success: 'bg-credit-600 text-white hover:bg-credit-700 disabled:bg-credit-300',
  danger: 'bg-debit-600 text-white hover:bg-debit-700 disabled:bg-debit-300',
  ghost: 'text-ink-600 hover:bg-ink-100 disabled:text-ink-300',
};
const sizes = { sm: 'h-8 px-3 text-xs gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-11 px-5 text-sm gap-2' };

export const Button = forwardRef(function Button(
  { className, variant = 'primary', size = 'md', loading, disabled, children, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center rounded-lg font-semibold transition-all duration-150 disabled:cursor-not-allowed hover:-translate-y-px active:translate-y-0',
        variants[variant], sizes[size], className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

export const Input = forwardRef(function Input({ className, label, error, hint, prefix, icon: Icon, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-xs font-semibold text-ink-700">{label}</span>}
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />}
        {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-500">{prefix}</span>}
        <input
          ref={ref}
          className={clsx(
            'h-10 w-full rounded-lg border bg-white px-3 text-sm text-ink-900 placeholder:text-ink-400 transition-all',
            'focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-100',
            Icon && 'pl-9', prefix && 'pl-7',
            error ? 'border-debit-400' : 'border-ink-200',
            className
          )}
          {...props}
        />
      </div>
      {error && <span className="mt-1 block text-xs text-debit-600">{error}</span>}
      {!error && hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  );
});

export const Select = forwardRef(function Select({ className, label, error, hint, children, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-xs font-semibold text-ink-700">{label}</span>}
      <select
        ref={ref}
        className={clsx(
          'h-10 w-full rounded-lg border bg-white px-3 text-sm text-ink-900 transition-colors',
          'focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-100',
          error ? 'border-debit-400' : 'border-ink-200', className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-debit-600">{error}</span>}
      {!error && hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  );
});

export const Textarea = forwardRef(function Textarea({ className, label, error, ...props }, ref) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-xs font-semibold text-ink-700">{label}</span>}
      <textarea
        ref={ref}
        className={clsx(
          'w-full rounded-lg border bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 transition-colors',
          'focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-100',
          error ? 'border-debit-400' : 'border-ink-200', className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-debit-600">{error}</span>}
    </label>
  );
});

const badgeTones = {
  neutral: 'bg-ink-100 text-ink-700', success: 'bg-credit-50 text-credit-700', danger: 'bg-debit-50 text-debit-700',
  warning: 'bg-amber-50 text-amber-600', brand: 'bg-brand-50 text-brand-700',
};
export function Badge({ tone = 'neutral', className, children }) {
  return <span className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold', badgeTones[tone], className)}>{children}</span>;
}

export function Skeleton({ className }) {
  return <div className={clsx('animate-pulse rounded-md bg-ink-100', className)} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <div>
        <p className="font-display text-sm font-semibold text-ink-800">{title}</p>
        {description && <p className="mt-1 max-w-sm text-xs text-ink-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-debit-50 text-debit-600">!</div>
      <div>
        <p className="font-display text-sm font-semibold text-ink-800">{title}</p>
        {description && <p className="mt-1 max-w-sm text-xs text-ink-500">{description}</p>}
      </div>
      {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
