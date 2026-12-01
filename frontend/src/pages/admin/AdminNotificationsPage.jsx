import { useEffect, useState } from 'react';
import { Check, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { notificationsApi } from '../../services/endpoints.js';
import { Card, Button, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { formatDateTime } from '../../utils/format.js';

const SEVERITY_DOT = { info: 'bg-brand-500', success: 'bg-credit-500', warning: 'bg-amber-500', danger: 'bg-debit-500' };

export default function AdminNotificationsPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  const load = () => {
    setError(null);
    notificationsApi.list({ page, limit: 15 }).then((res) => { setRows(res.data); setMeta(res.meta); }).catch((err) => setError(err.message));
  };
  useEffect(load, [page]);

  const markAll = async () => {
    try { await notificationsApi.markAllRead(); toast.success('All notifications marked as read'); load(); }
    catch (err) { toast.error(err.message); }
  };

  const markOne = async (id) => { await notificationsApi.markRead(id); load(); };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-xl font-semibold text-ink-900"><Bell className="h-5 w-5" />Notifications</h1>
          <p className="text-sm text-ink-500">System alerts about payments, overdue accounts, and balances.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={markAll}><Check className="mr-1.5 h-4 w-4" />Mark all read</Button>
      </div>

      <Card>
        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows}
              rows={rows}
              emptyTitle="No notifications yet"
              columns={[
                {
                  key: 'title', header: 'Notification', render: (n) => (
                    <button onClick={() => markOne(n._id)} className="flex items-start gap-2 text-left">
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? 'bg-ink-200' : SEVERITY_DOT[n.severity] || 'bg-brand-500'}`} />
                      <span>
                        <span className={`block text-sm ${n.readAt ? 'text-ink-500' : 'font-semibold text-ink-800'}`}>{n.title}</span>
                        <span className="block text-xs text-ink-500">{n.message}</span>
                      </span>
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
