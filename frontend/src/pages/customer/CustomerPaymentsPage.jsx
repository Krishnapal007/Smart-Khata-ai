import { useEffect, useState } from 'react';
import { paymentsApi } from '../../services/endpoints.js';
import { Card, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { formatINR, formatDate } from '../../utils/format.js';

export default function CustomerPaymentsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const load = () => {
    setError(null);
    paymentsApi.list({ page, limit: 12 }).then((res) => { setRows(res.data); setMeta(res.meta); }).catch((err) => setError(err.message));
  };
  useEffect(load, [page]);

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">Payments</h1>
      <Card>
        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows} rows={rows} emptyTitle="No payments yet"
              columns={[
                { key: 'date', header: 'Date', render: (p) => formatDate(p.date) },
                { key: 'receipt', header: 'Receipt', render: (p) => <span className="font-mono text-xs">{p.receiptNo}</span> },
                { key: 'method', header: 'Method' },
                { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (p) => formatINR(p.amount) },
                { key: 'status', header: 'Status', render: (p) => <Badge tone={p.status === 'COMPLETED' ? 'success' : 'danger'}>{p.status}</Badge> },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
