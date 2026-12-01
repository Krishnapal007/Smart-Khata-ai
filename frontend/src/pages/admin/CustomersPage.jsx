import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserPlus, Search, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { customersApi } from '../../services/endpoints.js';
import { Card, Button, Input, Select, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable, Pagination } from '../../components/shared/DataTable.jsx';
import { AddCustomerModal } from '../../components/admin/AddCustomerModal.jsx';
import { formatINR, initials } from '../../utils/format.js';

export default function CustomersPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);

  const load = () => {
    setError(null);
    customersApi.list({ page, limit: 10, search: search || undefined, balance: balanceFilter, status: statusFilter })
      .then((res) => { setRows(res.data); setMeta(res.meta); })
      .catch((err) => setError(err.message));
  };

  useEffect(load, [page, balanceFilter, statusFilter]);
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); load(); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleStatus = async (customer) => {
    const next = customer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await customersApi.setStatus(customer._id, next);
      toast.success(`Customer ${next === 'ACTIVE' ? 'activated' : 'deactivated'}`);
      load();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-semibold text-ink-900">Customers</h1>
          <p className="text-sm text-ink-500">Manage everyone who has an udhaar account with your shop.</p>
        </div>
        <Button onClick={() => setShowAdd(true)}><UserPlus className="mr-1.5 h-4 w-4" />Add Customer</Button>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-ink-100 p-4">
          <div className="min-w-[220px] flex-1">
            <Input icon={Search} placeholder="Search by name, phone, code…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select className="w-44" value={balanceFilter} onChange={(e) => { setBalanceFilter(e.target.value); setPage(1); }}>
            <option value="all">All balances</option>
            <option value="due">Has balance due</option>
            <option value="overdue">Overdue only</option>
            <option value="clear">Cleared</option>
          </Select>
          <Select className="w-40" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ALL">All statuses</option>
          </Select>
        </div>

        {error ? <ErrorState description={error} onRetry={load} /> : (
          <>
            <DataTable
              loading={!rows}
              rows={rows}
              emptyTitle="No customers found"
              emptyDescription="Try adjusting your filters, or add your first customer."
              columns={[
                {
                  key: 'name', header: 'Customer', render: (c) => (
                    <Link to={`/admin/customers/${c._id}`} className="flex items-center gap-3 hover:text-brand-600">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{initials(c.name)}</span>
                      <span>
                        <span className="block font-medium text-ink-800">{c.name}</span>
                        <span className="block text-xs text-ink-400">{c.code} · {c.phone}</span>
                      </span>
                    </Link>
                  ),
                },
                { key: 'balance', header: 'Balance', className: 'num font-semibold', render: (c) => c.balance ? formatINR(c.balance.balance) : '—' },
                { key: 'overdue', header: 'Overdue', className: 'num', render: (c) => c.balance?.overdueAmount > 0 ? <Badge tone="danger">{formatINR(c.balance.overdueAmount)}</Badge> : <span className="text-ink-300">—</span> },
                { key: 'status', header: 'Status', render: (c) => <Badge tone={c.status === 'ACTIVE' ? 'success' : 'neutral'}>{c.status}</Badge> },
                {
                  key: 'actions', header: '', render: (c) => (
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <Link to={`/admin/customers/${c._id}`} className="text-brand-600 hover:text-brand-700">View</Link>
                      <button onClick={() => toggleStatus(c)} className="text-ink-500 hover:text-ink-800">{c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button>
                    </div>
                  ),
                },
              ]}
            />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>

      <AddCustomerModal open={showAdd} onClose={() => setShowAdd(false)} onCreated={load} />
    </div>
  );
}
