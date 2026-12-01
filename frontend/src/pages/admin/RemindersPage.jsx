import { useEffect, useState } from 'react';
import { BellRing, Clock } from 'lucide-react';
import { remindersApi } from '../../services/endpoints.js';
import { Card, Select, Badge, ErrorState, Button } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { SendReminderModal } from '../../components/admin/SendReminderModal.jsx';
import { formatINR, formatDate, formatRelative } from '../../utils/format.js';

export default function RemindersPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');
  const [target, setTarget] = useState(null);

  const load = () => {
    setError(null);
    remindersApi.overview({ page, limit: 10, filter })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };
  useEffect(load, [page, filter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-xl font-semibold text-ink-900">Reminders</h1>
        <p className="text-sm text-ink-500">Customers with outstanding balances, ready for a nudge.</p>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
          <Select className="w-52" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
            <option value="all">All with balance due</option>
            <option value="overdue">Overdue only</option>
            <option value="never">Never reminded</option>
            <option value="cooldown">On cooldown</option>
          </Select>
        </div>

        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows}
              rows={rows}
              keyField="customerId"
              emptyTitle="No customers to remind"
              emptyDescription="Everyone with a balance is already up to date or reminded recently."
              columns={[
                { key: 'name', header: 'Customer', render: (r) => <span className="font-medium text-ink-800">{r.name}</span> },
                { key: 'outstanding', header: 'Outstanding', className: 'num font-semibold', render: (r) => formatINR(r.outstanding) },
                { key: 'due', header: 'Due date', render: (r) => formatDate(r.dueDate) },
                { key: 'overdue', header: 'Days overdue', render: (r) => r.daysOverdue > 0 ? <Badge tone="danger">{r.daysOverdue}d</Badge> : <span className="text-ink-300">—</span> },
                { key: 'last', header: 'Last reminder', render: (r) => r.lastReminderAt ? formatRelative(r.lastReminderAt) : <span className="text-ink-400">Never</span> },
                {
                  key: 'actions', header: '', render: (r) => (
                    <Button size="sm" variant="secondary" disabled={r.onCooldown} onClick={() => setTarget(r)} title={r.onCooldown ? `Wait ${r.cooldownHours}h between reminders` : ''}>
                      {r.onCooldown ? <span className="flex items-center gap-1 text-ink-400"><Clock className="h-3.5 w-3.5" />Cooldown</span> : <span className="flex items-center gap-1"><BellRing className="h-3.5 w-3.5" />Send</span>}
                    </Button>
                  ),
                },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <SendReminderModal open={Boolean(target)} onClose={() => setTarget(null)} customer={target} onSent={load} />
    </div>
  );
}
