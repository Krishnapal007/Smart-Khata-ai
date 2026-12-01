import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HandCoins } from 'lucide-react';
import { toast } from 'sonner';
import { transactionsApi } from '../../services/endpoints.js';
import { Card, Button, Select, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { AddUdhaarModal } from '../../components/admin/AddUdhaarModal.jsx';
import { ConfirmDialog } from '../../components/shared/Modal.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';
import { CATEGORIES, CATEGORY_COLORS } from '../../constants/index.js';

export default function UdhaarPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('');
  const [period, setPeriod] = useState('all');
  const [showAdd, setShowAdd] = useState(false);
  const [voidTarget, setVoidTarget] = useState(null);

  const load = () => {
    setError(null);
    transactionsApi.list({ type: 'UDHAAR', page, limit: 10, category: category || undefined, period })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };
  useEffect(load, [page, category, period]);

  const doVoid = async () => {
    try { await transactionsApi.void(voidTarget._id, 'Voided by admin'); toast.success('Udhaar entry voided'); setVoidTarget(null); load(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Udhaar</h1>
          <p className="text-sm text-ink-500">All credit given to customers.</p>
        </div>
        <Button onClick={() => setShowAdd(true)}><HandCoins className="mr-1.5 h-4 w-4" />Add Udhaar</Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
          <Select className="w-48" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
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
              emptyTitle="No udhaar entries yet"
              emptyDescription="Add your first udhaar entry to start tracking credit."
              columns={[
                { key: 'date', header: 'Date & Time', render: (t) => formatDateTime(t.date || t.createdAt) },
                { key: 'customer', header: 'Customer', render: (t) => <Link to={`/admin/customers/${t.customerId?._id}`} className="font-medium text-ink-800 hover:text-brand-600">{t.customerId?.name}</Link> },
                { key: 'desc', header: 'Description', render: (t) => t.description },
                { key: 'category', header: 'Category', render: (t) => <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${CATEGORY_COLORS[t.category] || ''}`}>{t.category}</span> },
                { key: 'due', header: 'Due date', render: (t) => formatDate(t.dueDate) },
                { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (t) => formatINR(t.amount) },
                { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'ACTIVE' ? 'success' : 'danger'}>{t.status}</Badge> },
                { key: 'actions', header: '', render: (t) => t.status === 'ACTIVE' && <button onClick={() => setVoidTarget(t)} className="text-xs font-semibold text-debit-600 hover:text-debit-700">Void</button> },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <AddUdhaarModal open={showAdd} onClose={() => setShowAdd(false)} onCreated={load} />
      <ConfirmDialog
        open={Boolean(voidTarget)} onClose={() => setVoidTarget(null)} onConfirm={doVoid}
        title="Void this udhaar entry?" confirmLabel="Void entry"
        description="This removes the entry from the customer's outstanding balance but keeps it visible in history for audit purposes."
      />
    </div>
  );
}
