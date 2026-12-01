import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, ShieldCheck, CreditCard, AlertTriangle, ArrowRight, Receipt, FileText, CheckCircle2 } from 'lucide-react';
import { dashboardApi, statementsApi } from '../../services/endpoints.js';
import { StatCard } from '../../components/shared/StatCard.jsx';
import { Card, CardHeader, Badge, Skeleton, ErrorState, Button } from '../../components/shared/ui.jsx';
import { DataTable } from '../../components/shared/DataTable.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext.jsx';

export default function CustomerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  const load = () => {
    setError(null);
    dashboardApi.customer()
      .then((r) => setData(r.data))
      .catch((e) => setError(e.message));
  };
  useEffect(load, []);

  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!data) return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>;

  const { customerName, cards, overdueAmount, daysOverdue, recentTransactions, recentPayments } = data;
  const creditLimit = cards.creditLimit ?? 10000;
  const outstanding = Math.max(0, cards.currentBalance ?? 0);
  const availableCredit = cards.availableCredit !== undefined ? cards.availableCredit : Math.max(0, creditLimit - outstanding);
  const creditUsedPct = creditLimit > 0 ? Math.min(100, Math.round((outstanding / creditLimit) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-2xl border border-[#E8E0D2] bg-gradient-to-r from-[#fffdf8] to-[#fbf8f0] p-6 shadow-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="section-kicker">Customer Account</span>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink-900">
            Welcome, {customerName || user?.name}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Track your udhaari, available credit limit, recent ledger entries, and payment receipts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/customer/ledger">
            <Button variant="secondary" size="sm" className="flex items-center gap-1.5">
              <Receipt className="h-4 w-4" /> My Ledger
            </Button>
          </Link>
          <Button
            size="sm"
            onClick={async () => {
              try {
                await downloadFile(statementsApi.pdfUrl(user?.customerId || user?.customerProfileId || ''), 'my-statement.pdf');
                toast.success('Statement downloaded successfully');
              } catch (err) {
                toast.error(err.message || 'Could not download statement');
              }
            }}
            className="flex items-center gap-1.5"
          >
            <FileText className="h-4 w-4" /> Download Statement
          </Button>
        </div>
      </div>

      {/* Overdue Warning */}
      {overdueAmount > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-debit-200 bg-debit-50 p-4 text-sm text-debit-800 shadow-sm">
          <AlertTriangle className="h-5 w-5 text-debit-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Overdue Payment Notice: </span>
            You have an overdue amount of <strong>{formatINR(overdueAmount)}</strong> ({daysOverdue} day{daysOverdue === 1 ? '' : 's'} overdue). Please clear it at your earliest convenience.
          </div>
        </div>
      )}

      {/* 4 Core Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Udhaari"
          value={formatINR(outstanding)}
          icon={Wallet}
          accent={outstanding > 0 ? 'debit' : 'credit'}
        />
        <StatCard
          label="Credit Limit"
          value={formatINR(creditLimit)}
          icon={ShieldCheck}
          accent="ink"
        />
        <StatCard
          label="Available Credit"
          value={formatINR(availableCredit)}
          icon={CreditCard}
          accent="credit"
        />
        <StatCard
          label="Overdue Amount"
          value={formatINR(overdueAmount || 0)}
          icon={AlertTriangle}
          accent={overdueAmount > 0 ? 'debit' : 'neutral'}
        />
      </div>

      {/* Credit Breakdown Bar */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-bold text-ink-800">Credit Limit & Availability</span>
          <span className="text-xs text-ink-500 font-medium">
            Credit Limit: <strong className="text-ink-900">{formatINR(creditLimit)}</strong> · Outstanding: <strong className="text-debit-700">{formatINR(outstanding)}</strong> · Available: <strong className="text-credit-700">{formatINR(availableCredit)}</strong>
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-ink-100">
          <div
            className={`h-full rounded-full transition-all ${creditUsedPct > 85 ? 'bg-debit-500' : creditUsedPct > 50 ? 'bg-amber-500' : 'bg-credit-500'}`}
            style={{ width: `${creditUsedPct}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-xs text-ink-400">
          <span>0% used</span>
          <span className="font-semibold text-ink-600">{creditUsedPct}% credit utilized</span>
          <span>100% limit</span>
        </div>
      </Card>

      {/* Recent Transactions & Payments */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Recent Udhaari Transactions"
            action={
              <Link to="/customer/ledger" className="flex items-center gap-1 text-xs font-semibold text-credit-700 hover:text-credit-800">
                View Ledger <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <DataTable
            rows={recentTransactions}
            emptyTitle="No transactions yet"
            columns={[
              { key: 'date', header: 'Date & Time', render: (t) => formatDateTime(t.date || t.createdAt) },
              { key: 'description', header: 'Description', render: (t) => (
                <div>
                  <span className="block text-ink-800 font-medium">{t.description || t.category || 'Udhaar purchase'}</span>
                  {t.dueDate && <span className="block text-[11px] text-ink-400">Due: {formatDate(t.dueDate)}</span>}
                </div>
              )},
              { key: 'type', header: 'Type', render: (t) => <Badge tone={t.type === 'UDHAAR' ? 'amber' : 'success'}>{t.type}</Badge> },
              { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (t) => formatINR(t.amount) },
            ]}
          />
        </Card>

        <Card>
          <CardHeader
            title="Recent Payments"
            action={
              <Link to="/customer/payments" className="flex items-center gap-1 text-xs font-semibold text-credit-700 hover:text-credit-800">
                View Payments <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <DataTable
            rows={recentPayments}
            emptyTitle="No payments yet"
            columns={[
              { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
              { key: 'receiptNo', header: 'Receipt', render: (p) => <span className="font-mono text-xs text-ink-600">{p.receiptNo}</span> },
              { key: 'method', header: 'Method', render: (p) => <Badge tone="neutral">{p.method}</Badge> },
              { key: 'amount', header: 'Amount', className: 'num font-semibold text-credit-700', render: (p) => formatINR(p.amount) },
            ]}
          />
        </Card>
      </div>
    </div>
  );
}
