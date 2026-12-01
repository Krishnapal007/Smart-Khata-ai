import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, ArrowDownToLine } from 'lucide-react';
import { toast } from 'sonner';
import { transactionsApi } from '../../services/endpoints.js';
import { Card, Select, Input, Badge, ErrorState, Button } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';
import { CATEGORIES } from '../../constants/index.js';

export default function TransactionsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [period, setPeriod] = useState('all');
  const [sort, setSort] = useState('-date');
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setError(null);
    transactionsApi.list({ page, limit: 12, type: type || undefined, category: category || undefined, period, sort })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };
  useEffect(load, [page, type, category, period, sort]);

  const exportCsv = async (format) => {
    setExporting(true);
    try {
      await downloadFile(transactionsApi.exportUrl({ type: type || undefined, category: category || undefined, period, format }), `transactions.csv`);
      toast.success('Export downloaded');
    } catch (err) { toast.error(err.message); } finally { setExporting(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Transactions</h1>
          <p className="text-sm text-ink-500">Complete ledger of udhaar and payments.</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => exportCsv('csv')}><Download className="mr-1.5 h-4 w-4" />Export CSV</Button>
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => exportCsv('excel')}><ArrowDownToLine className="mr-1.5 h-4 w-4" />Export Excel</Button>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
          <Select className="w-40" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">All types</option>
            <option value="UDHAAR">Udhaar</option>
            <option value="PAYMENT">Payment</option>
          </Select>
          <Select className="w-44" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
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
          <Select className="w-40" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="-date">Newest first</option>
            <option value="date">Oldest first</option>
            <option value="-amount">Highest amount</option>
            <option value="amount">Lowest amount</option>
          </Select>
        </div>

        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows}
              rows={rows}
              emptyTitle="No transactions found"
              emptyDescription="Try adjusting your filters."
              columns={[
                { key: 'date', header: 'Date & Time', render: (t) => formatDateTime(t.date) },
                { key: 'customer', header: 'Customer', render: (t) => <Link to={`/admin/customers/${t.customerId?._id}`} className="font-medium text-ink-800 hover:text-brand-600">{t.customerId?.name}</Link> },
                { key: 'type', header: 'Type', render: (t) => <Badge tone={t.type === 'UDHAAR' ? 'amber' : 'success'}>{t.type}</Badge> },
                { key: 'due', header: 'Due Date', render: (t) => t.type === 'UDHAAR' && t.dueDate ? formatDate(t.dueDate) : '—' },
                { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (t) => formatINR(t.amount) },
                { key: 'method', header: 'Method / Category', render: (t) => t.paymentMethod || t.category || '—' },
                { key: 'desc', header: 'Description', render: (t) => <span className="line-clamp-1 max-w-xs">{t.description || '—'}</span> },
                { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'ACTIVE' ? 'success' : 'danger'}>{t.status}</Badge> },
                { key: 'by', header: 'Created By', render: (t) => t.createdBy?.name || '—' },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
