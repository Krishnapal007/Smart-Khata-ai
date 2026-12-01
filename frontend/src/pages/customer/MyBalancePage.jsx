import { useEffect, useState } from 'react';
import { Wallet, AlertTriangle } from 'lucide-react';
import { dashboardApi, statementsApi } from '../../services/endpoints.js';
import { Card, Skeleton, ErrorState, Button } from '../../components/shared/ui.jsx';
import { formatINR, formatDate } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext.jsx';

export default function MyBalancePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  const load = () => { setError(null); dashboardApi.customer().then((r) => setData(r.data)).catch((e) => setError(e.message)); };
  useEffect(load, []);

  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!data) return <Skeleton className="h-72" />;

  const { cards, overdueAmount, daysOverdue } = data;
  const percentPaid = cards.totalUdhaar > 0 ? Math.min(100, Math.round((cards.totalPaid / cards.totalUdhaar) * 100)) : 100;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">My Balance</h1>

      <Card className="p-6">
        <div className="flex items-center gap-3">
          <span className={`flex h-12 w-12 items-center justify-center rounded-full ${cards.currentBalance > 0 ? 'bg-debit-50 text-debit-600' : 'bg-credit-50 text-credit-600'}`}>
            <Wallet className="h-6 w-6" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Current Balance</p>
            <p className="num font-display text-3xl font-bold text-ink-900">{formatINR(cards.currentBalance)}</p>
          </div>
        </div>

        <div className="mt-6">
          <div className="mb-1.5 flex justify-between text-xs text-ink-500"><span>Repaid</span><span>{percentPaid}%</span></div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-ink-100">
            <div className="h-full rounded-full bg-credit-500 transition-all" style={{ width: `${percentPaid}%` }} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3">
          <div><p className="text-xs text-ink-500">Total Udhaar</p><p className="num mt-1 text-lg font-semibold text-ink-900">{formatINR(cards.totalUdhaar)}</p></div>
          <div><p className="text-xs text-ink-500">Total Paid</p><p className="num mt-1 text-lg font-semibold text-credit-700">{formatINR(cards.totalPaid)}</p></div>
          <div><p className="text-xs text-ink-500">Next Due Date</p><p className="mt-1 text-lg font-semibold text-ink-900">{cards.nextDueDate ? formatDate(cards.nextDueDate) : '—'}</p></div>
        </div>

        {overdueAmount > 0 && (
          <div className="mt-6 flex items-center gap-2 rounded-lg border border-debit-200 bg-debit-50 p-3 text-sm text-debit-700">
            <AlertTriangle className="h-4 w-4 shrink-0" /> {formatINR(overdueAmount)} is overdue by {daysOverdue} day{daysOverdue === 1 ? '' : 's'}.
          </div>
        )}

        <Button
          className="mt-6" variant="secondary"
          onClick={async () => {
            try { await downloadFile(statementsApi.pdfUrl(user.customerId || ''), 'my-statement.pdf'); toast.success('Statement downloaded'); }
            catch (err) { toast.error(err.message); }
          }}
        >
          Download full statement
        </Button>
      </Card>
    </div>
  );
}
