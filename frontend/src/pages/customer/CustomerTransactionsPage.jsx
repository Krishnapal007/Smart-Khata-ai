import { useEffect, useState } from 'react';
import { transactionsApi } from '../../services/endpoints.js';
import { Card, Select, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';

export default function CustomerTransactionsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');

  const load = () => {
    setError(null);
    transactionsApi.list({ page, limit: 12, type: type || undefined })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };
  useEffect(load, [page, type]);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">Transactions</h1>
      <Card>
        <div className="flex items-center gap-3 border-b border-ink-100 p-4">
          <Select className="w-40" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">All types</option>
            <option value="UDHAAR">Udhaar</option>
            <option value="PAYMENT">Payment</option>
          </Select>
        </div>
        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows} rows={rows} emptyTitle="No transactions yet"
              columns={[
                { key: 'date', header: 'Date & Time', render: (t) => formatDateTime(t.date || t.createdAt) },
                { key: 'type', header: 'Type', render: (t) => <Badge tone={t.type === 'UDHAAR' ? 'amber' : 'success'}>{t.type}</Badge> },
                { key: 'desc', header: 'Description', render: (t) => t.description },
                { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (t) => formatINR(t.amount) },
                { key: 'status', header: 'Status', render: (t) => <Badge tone={t.status === 'ACTIVE' ? 'success' : 'danger'}>{t.status}</Badge> },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
