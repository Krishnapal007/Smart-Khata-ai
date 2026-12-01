import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { paymentsApi } from '../../services/endpoints.js';
import { Card, Button, Select, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { RecordPaymentModal } from '../../components/admin/RecordPaymentModal.jsx';
import { ConfirmDialog } from '../../components/shared/Modal.jsx';
import { formatINR, formatDate } from '../../utils/format.js';
import { PAYMENT_METHODS } from '../../constants/index.js';

export default function PaymentsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [method, setMethod] = useState('');
  const [period, setPeriod] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [voidTarget, setVoidTarget] = useState(null);

  const load = () => {
    setError(null);
    paymentsApi.list({ page, limit: 10, method: method || undefined, period })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };
  useEffect(load, [page, method, period]);

  const doVoid = async () => {
    try { await paymentsApi.void(voidTarget._id); toast.success('Payment voided'); setVoidTarget(null); load(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Payments</h1>
          <p className="text-sm text-ink-500">All payments collected from customers.</p>
        </div>
        <Button variant="success" onClick={() => setShowAdd(true)}><Wallet className="mr-1.5 h-4 w-4" />Record Payment</Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
          <Select className="w-48" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}>
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
          <Select className="w-40" value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }}>
            <option value="all">All time</option>
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="lastMonth">Last month</option>
          </Select>
        </div>

        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows}
              rows={rows}
              emptyTitle="No payments recorded yet"
              emptyDescription="Record your first payment to see it here."
              columns={[
                { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
                { key: 'receipt', header: 'Receipt', render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
                { key: 'customer', header: 'Customer', render: (p) => <Link to={`/admin/customers/${p.customerId?._id}`} className="font-medium text-ink-800 hover:text-brand-600">{p.customerId?.name}</Link> },
                { key: 'method', header: 'Method', render: (p) => <Badge tone="brand">{p.method}</Badge> },
                { key: 'reference', header: 'Reference', render: (p) => p.reference || '—' },
                { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (p) => formatINR(p.amount) },
                { key: 'status', header: 'Status', render: (p) => <Badge tone={p.status === 'COMPLETED' ? 'success' : 'danger'}>{p.status}</Badge> },
                { key: 'actions', header: '', render: (p) => p.status === 'COMPLETED' && <button onClick={() => setVoidTarget(p)} className="text-xs font-semibold text-debit-600 hover:text-debit-700">Void</button> },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <RecordPaymentModal open={showAdd} onClose={() => setShowAdd(false)} onCreated={load} />
      <ConfirmDialog
        open={Boolean(voidTarget)} onClose={() => setVoidTarget(null)} onConfirm={doVoid}
        title="Void this payment?" confirmLabel="Void payment"
        description="This restores the amount to the customer's outstanding balance. The payment record is kept for audit purposes."
      />
    </div>
  );
}
