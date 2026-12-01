import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowLeft, HandCoins, Wallet, BellRing, Download, Phone, Mail, MapPin,
  KeyRound, Trash2, Sparkles,
} from 'lucide-react';
import { customersApi, transactionsApi, paymentsApi, remindersApi, aiApi } from '../../services/endpoints.js';
import { Card, CardHeader, Button, Badge, Skeleton, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable } from '../../components/shared/DataTable.jsx';
import { ConfirmDialog } from '../../components/shared/Modal.jsx';
import { AddUdhaarModal } from '../../components/admin/AddUdhaarModal.jsx';
import { RecordPaymentModal } from '../../components/admin/RecordPaymentModal.jsx';
import { SendReminderModal } from '../../components/admin/SendReminderModal.jsx';
import { formatINR, formatDate, formatDateTime, initials } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';
import { statementsApi } from '../../services/endpoints.js';

const TABS = ['Overview', 'Transactions', 'Payments', 'Reminders', 'Statement'];

export default function CustomerDetailPage() {
  const { id } = useParams();
  const [customer, setCustomer] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('Overview');
  const [modal, setModal] = useState(null);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [txns, setTxns] = useState(null);
  const [payments, setPayments] = useState(null);
  const [reminders, setReminders] = useState(null);
  const [insight, setInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);

  const load = () => {
    setError(null);
    customersApi.get(id).then((res) => setCustomer(res.data)).catch((err) => setError(err.message));
  };
  useEffect(load, [id]);

  useEffect(() => {
    if (tab === 'Transactions' && !txns) transactionsApi.list({ customerId: id, limit: 50 }).then((r) => setTxns(r.data));
    if (tab === 'Payments' && !payments) paymentsApi.list({ customerId: id, limit: 50 }).then((r) => setPayments(r.data));
    if (tab === 'Reminders' && !reminders) remindersApi.list({ customerId: id, limit: 50 }).then((r) => setReminders(r.data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const loadInsight = () => {
    setInsightLoading(true);
    aiApi.insights({ scope: 'CUSTOMER', customerId: id }).then((res) => setInsight(res.data)).catch(() => setInsight(null)).finally(() => setInsightLoading(false));
  };

  const doArchive = async () => {
    try { await customersApi.archive(id); toast.success('Customer removed'); setConfirmArchive(false); load(); }
    catch (err) { toast.error(err.message); }
  };

  const resetPassword = async () => {
    try {
      const res = await customersApi.resetPassword(id);
      toast.success(`Temporary password: ${res.data.tempPassword}`, { duration: 8000 });
    } catch (err) { toast.error(err.message); }
  };

  const downloadStatement = async () => {
    try { await downloadFile(statementsApi.pdfUrl(id), `statement-${customer.code}.pdf`); toast.success('Statement downloaded'); }
    catch (err) { toast.error(err.message); }
  };

  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!customer) return <Skeleton className="h-96" />;

  const bal = customer.balance || {};

  return (
    <div className="space-y-5">
      <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-800"><ArrowLeft className="h-4 w-4" />Back to customers</Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{initials(customer.name)}</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-semibold text-ink-900">{customer.name}</h1>
                <Badge tone={customer.status === 'ACTIVE' ? 'success' : 'neutral'}>{customer.status}</Badge>
              </div>
              <p className="text-xs text-ink-400">{customer.code}</p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
                {customer.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{customer.phone}</span>}
                {customer.email && <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{customer.email}</span>}
                {customer.address && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{customer.address}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setModal('udhaar')}><HandCoins className="mr-1.5 h-4 w-4" />Add Udhaar</Button>
            <Button size="sm" variant="success" onClick={() => setModal('payment')}><Wallet className="mr-1.5 h-4 w-4" />Record Payment</Button>
            <Button size="sm" variant="secondary" onClick={() => setModal('reminder')}><BellRing className="mr-1.5 h-4 w-4" />Send Reminder</Button>
            <Button size="sm" variant="secondary" onClick={downloadStatement}><Download className="mr-1.5 h-4 w-4" />Statement</Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-ink-100 p-5 sm:grid-cols-4">
          <Metric label="Total Udhaar" value={formatINR(bal.totalUdhaar)} />
          <Metric label="Total Paid" value={formatINR(bal.totalPaid)} tone="credit" />
          <Metric label="Current Balance" value={formatINR(bal.balance)} tone={bal.balance > 0 ? 'debit' : 'credit'} />
          <Metric label="Overdue Amount" value={formatINR(bal.overdueAmount)} tone={bal.overdueAmount > 0 ? 'debit' : undefined} />
        </div>
      </Card>

      <div className="flex gap-1 overflow-x-auto border-b border-ink-100">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-800'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="lg:col-span-2 p-5 text-sm text-ink-600">
            <h3 className="mb-3 font-display text-sm font-semibold text-ink-900">Notes</h3>
            <p>{customer.notes || 'No notes added for this customer yet.'}</p>
            <h3 className="mb-2 mt-6 font-display text-sm font-semibold text-ink-900">Account</h3>
            <p>Customer since {formatDate(customer.createdAt)}</p>
            <p>Opening balance: {formatINR(customer.openingBalance)}</p>
            <p>Credit Limit: {formatINR(customer.creditLimit)}</p>
            <p>Default Payment Term: {customer.paymentTermsType === 'CUSTOM_DATE' ? `Custom Date (${customer.paymentDueDate ? formatDate(customer.paymentDueDate) : 'Not specified'})` : `Within ${customer.paymentTermsDays || 15} Days`}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="secondary" size="sm" onClick={resetPassword}><KeyRound className="mr-1.5 h-4 w-4" />Reset login password</Button>
              <Button variant="danger" size="sm" onClick={() => setConfirmArchive(true)}><Trash2 className="mr-1.5 h-4 w-4" />Remove customer</Button>
            </div>
          </Card>
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold text-ink-900"><Sparkles className="h-4 w-4 text-brand-500" />AI Insight</h3>
              {!insight && <Button size="sm" variant="secondary" onClick={loadInsight} loading={insightLoading}>Generate</Button>}
            </div>
            {insight ? (
              <div className="space-y-3 text-xs text-ink-600">
                {insight.narrative && <p className="rounded-lg bg-brand-50 p-3 text-ink-700">{insight.narrative}</p>}
                {Object.entries(insight.sections || {}).map(([k, v]) => (
                  <p key={k}><span className="font-semibold capitalize text-ink-800">{k.replace(/([A-Z])/g, ' $1')}:</span> {v}</p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-400">Generate an AI-backed summary of this customer's payment pattern and overdue risk.</p>
            )}
          </Card>
        </div>
      )}

      {tab === 'Transactions' && (
        <Card>
          <DataTable
            loading={!txns}
            rows={txns}
            emptyTitle="No transactions yet"
            columns={[
              { key: 'date', header: 'Date & Time', render: (t) => formatDateTime(t.date) },
              { key: 'type', header: 'Type', render: (t) => <Badge tone={t.type === 'UDHAAR' ? 'amber' : 'success'}>{t.type}</Badge> },
              { key: 'desc', header: 'Description', render: (t) => t.description || '—' },
              { key: 'due', header: 'Due Date', render: (t) => t.type === 'UDHAAR' && t.dueDate ? formatDate(t.dueDate) : '—' },
              { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (t) => formatINR(t.amount) },
              { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'ACTIVE' ? 'success' : 'danger'}>{t.status}</Badge> },
            ]}
          />
        </Card>
      )}

      {tab === 'Payments' && (
        <Card>
          <DataTable
            loading={!payments}
            rows={payments}
            emptyTitle="No payments yet"
            columns={[
              { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
              { key: 'receipt', header: 'Receipt', render: (p) => p.receiptNo },
              { key: 'method', header: 'Method', render: (p) => p.method },
              { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (p) => formatINR(p.amount) },
              { key: 'status', header: 'Status', render: (p) => <Badge tone={p.status === 'COMPLETED' ? 'success' : 'danger'}>{p.status}</Badge> },
            ]}
          />
        </Card>
      )}

      {tab === 'Reminders' && (
        <Card>
          <DataTable
            loading={!reminders}
            rows={reminders}
            emptyTitle="No reminders sent yet"
            columns={[
              { key: 'date', header: 'Sent', render: (r) => formatDate(r.sentAt) },
              { key: 'template', header: 'Tone', render: (r) => r.template },
              { key: 'amount', header: 'Amount due', className: 'num', render: (r) => formatINR(r.amountDue) },
              { key: 'message', header: 'Message', render: (r) => <span className="line-clamp-2 max-w-md">{r.message}</span> },
            ]}
          />
        </Card>
      )}

      {tab === 'Statement' && (
        <Card className="p-6 text-center">
          <p className="text-sm text-ink-600">Download a full statement of account for {customer.name}.</p>
          <Button className="mt-4" onClick={downloadStatement}><Download className="mr-1.5 h-4 w-4" />Download PDF Statement</Button>
        </Card>
      )}

      <AddUdhaarModal open={modal === 'udhaar'} onClose={() => setModal(null)} lockedCustomer={customer} onCreated={() => { load(); setTxns(null); }} />
      <RecordPaymentModal open={modal === 'payment'} onClose={() => setModal(null)} lockedCustomer={customer} onCreated={() => { load(); setPayments(null); }} />
      <SendReminderModal open={modal === 'reminder'} onClose={() => setModal(null)} customer={{ ...customer, outstanding: bal.balance }} onSent={() => setReminders(null)} />
      <ConfirmDialog
        open={confirmArchive} onClose={() => setConfirmArchive(false)} onConfirm={doArchive}
        title="Remove this customer?" confirmLabel="Remove customer"
        description="This deactivates their account and hides them from your customer list. Ledger history is kept for your records. Customers with an outstanding balance cannot be removed."
      />
    </div>
  );
}

function Metric({ label, value, tone }) {
  const color = tone === 'credit' ? 'text-credit-700' : tone === 'debit' ? 'text-debit-600' : 'text-ink-900';
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p>
      <p className={`num mt-1 font-display text-lg font-semibold ${color}`}>{value}</p>
    </div>
  );
}
