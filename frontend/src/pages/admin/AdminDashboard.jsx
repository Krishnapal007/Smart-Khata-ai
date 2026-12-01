import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, HandCoins, Wallet, AlertTriangle, TrendingUp, CalendarClock,
  UserPlus, ReceiptText, BellRing,
} from 'lucide-react';
import {
  ResponsiveContainer, ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell, Legend, AreaChart, Area, BarChart,
} from 'recharts';
import { dashboardApi } from '../../services/endpoints.js';
import { StatCard } from '../../components/shared/StatCard.jsx';
import { Card, CardHeader, Button, Skeleton, Badge, ErrorState } from '../../components/shared/ui.jsx';
import { DataTable } from '../../components/shared/DataTable.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';
import { AddCustomerModal } from '../../components/admin/AddCustomerModal.jsx';
import { AddUdhaarModal } from '../../components/admin/AddUdhaarModal.jsx';
import { RecordPaymentModal } from '../../components/admin/RecordPaymentModal.jsx';

const PIE_COLORS = ['#17324D', '#059669', '#F59E0B', '#EF4444'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);

  const load = () => {
    setError(null);
    dashboardApi.admin().then((res) => setData(res.data)).catch((err) => setError(err.message));
  };
  useEffect(load, []);

  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const { cards, charts, recentTransactions } = data;

  return (
    <div className="space-y-6 min-w-0">
      <div className="rounded-xl2 border border-[#E8E0D2] bg-[#fffdf8] p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-kicker">Today at a glance</p>
          <h1 className="mt-1 page-title">Your business, at a glance</h1>
          <p className="page-subtitle">Keep customer balances, payments and daily follow-ups in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setModal('customer')}><UserPlus className="mr-1.5 h-4 w-4" />Add Customer</Button>
          <Button size="sm" variant="secondary" onClick={() => setModal('udhaar')}><HandCoins className="mr-1.5 h-4 w-4" />Add Udhaar</Button>
          <Button size="sm" variant="success" onClick={() => setModal('payment')}><Wallet className="mr-1.5 h-4 w-4" />Record Payment</Button>
          <Link to="/admin/reminders"><Button size="sm" variant="secondary"><BellRing className="mr-1.5 h-4 w-4" />Send Reminder</Button></Link>
        </div>
      </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Total Customers" value={cards.totalCustomers} icon={Users} accent="brand" />
        <StatCard label="Total Udhaar" value={formatINR(cards.totalUdhaar)} icon={HandCoins} accent="ink" />
        <StatCard label="Total Collected" value={formatINR(cards.totalCollected)} icon={TrendingUp} accent="credit" />
        <StatCard label="Outstanding Balance" value={formatINR(cards.outstandingBalance)} icon={Wallet} accent="amber" />
        <StatCard label="Overdue Amount" value={formatINR(cards.overdueAmount)} icon={AlertTriangle} accent="debit" />
        <StatCard label="Today's Collection" value={formatINR(cards.todaysCollection)} icon={CalendarClock} accent="credit" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2 min-w-0">
          <CardHeader title="Monthly Udhaar vs Collection" subtitle="Last 6 months" />
          <div className="h-72 p-4 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={charts.monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF3" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6A6F93' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6A6F93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ borderRadius: 10, border: '1px solid #ECEDF3', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="udhaar" name="Udhaar Given" fill="#FFC09E" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="collected" name="Collected" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="min-w-0">
          <CardHeader title="Payment Methods" subtitle="All-time distribution" />
          <div className="h-72 p-4 min-w-0">
            {charts.paymentMethods.length === 0 ? (
              <p className="flex h-full items-center justify-center text-xs text-ink-400">No payments recorded yet</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.paymentMethods} dataKey="total" nameKey="method" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {charts.paymentMethods.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <CardHeader title="Outstanding Balance Trend" subtitle="Last 6 months" />
          <div className="h-64 p-4 min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.balanceTrend}>
                <defs>
                  <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#17324D" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#17324D" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6A6F93' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6A6F93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="balance" stroke="#17324D" fill="url(#balanceGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2 min-w-0">
          <CardHeader title="Customer Payment Activity" subtitle="Most active payers, last 6 months" />
          <div className="h-64 p-4 min-w-0">
            {charts.customerActivity.length === 0 ? (
              <p className="flex h-full items-center justify-center text-xs text-ink-400">No payment activity yet</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.customerActivity} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF3" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#6A6F93' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12, fill: '#40445E' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="payments" name="Payments made" fill="#17324D" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Recent Transactions" action={<Link to="/admin/transactions" className="text-xs font-semibold text-brand-600 hover:text-brand-700">View all</Link>} />
        <DataTable
          rows={recentTransactions}
          emptyTitle="No transactions yet"
          emptyDescription="Add your first udhaar or payment to see it here."
          columns={[
            { key: 'customer', header: 'Customer', render: (r) => <Link to={`/admin/customers/${r.customerId?._id}`} className="font-medium text-ink-800 hover:text-brand-600">{r.customerId?.name}</Link> },
            { key: 'type', header: 'Type', render: (r) => <Badge tone={r.type === 'UDHAAR' ? 'amber' : 'success'}>{r.type}</Badge> },
            { key: 'amount', header: 'Amount', className: 'num font-semibold', render: (r) => formatINR(r.amount) },
            { key: 'date', header: 'Date & Time', render: (r) => formatDateTime(r.date || r.createdAt) },
            { key: 'method', header: 'Method', render: (r) => r.paymentMethod || r.category || '—' },
            { key: 'status', header: 'Status', render: (r) => <Badge tone={r.status === 'ACTIVE' ? 'success' : 'danger'}>{r.status}</Badge> },
            { key: 'actions', header: '', render: (r) => <Link to={`/admin/customers/${r.customerId?._id}`} className="text-xs font-semibold text-brand-600 hover:text-brand-700">View</Link> },
          ]}
        />
      </Card>

      <AddCustomerModal open={modal === 'customer'} onClose={() => setModal(null)} onCreated={load} />
      <AddUdhaarModal open={modal === 'udhaar'} onClose={() => setModal(null)} onCreated={load} />
      <RecordPaymentModal open={modal === 'payment'} onClose={() => setModal(null)} onCreated={load} />
    </div>
  );
}
