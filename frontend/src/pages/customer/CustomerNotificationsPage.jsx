import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';
import { notificationsApi } from '../../services/endpoints.js';
import { Card, Button, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function CustomerNotificationsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const load = () => {
    setError(null);
    notificationsApi.list({ page, limit: 15 }).then((res) => { setRows(res.data); setMeta(res.meta); }).catch((err) => setError(err.message));
  };
  useEffect(load, [page]);

  const markAll = async () => { try { await notificationsApi.markAllRead(); toast.success('Marked all as read'); load(); } catch (err) { toast.error(err.message); } };
  const markOne = async (id) => { await notificationsApi.markRead(id); load(); };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-ink-900">Notifications</h1>
        <Button size="sm" variant="secondary" onClick={markAll}><Check className="mr-1.5 h-4 w-4" />Mark all read</Button>
      </div>
      <Card>
        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows} rows={rows} emptyTitle="You're all caught up"
              columns={[
                {
                  key: 'title', header: 'Notification', render: (n) => (
                    <button onClick={() => markOne(n._id)} className="text-left">
                      <span className={`block text-sm ${n.readAt ? 'text-ink-500' : 'font-semibold text-ink-800'}`}>{n.title}</span>
                      <span className="block text-xs text-ink-500">{n.message}</span>
                    </button>
                  ),
                },
                { key: 'date', header: 'When', render: (n) => <span className="whitespace-nowrap text-xs text-ink-400">{formatDateTime(n.createdAt)}</span> },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
