import { useEffect, useState } from 'react';
import { Download, FileBarChart } from 'lucide-react';
import { toast } from 'sonner';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from 'recharts';
import { reportsApi } from '../../services/endpoints.js';
import { Card, CardHeader, Select, Input, Button, Skeleton } from '../../components/shared/ui.jsx';
import { StatCard } from '../../components/shared/StatCard.jsx';
import { formatINR, formatNumber } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';

export default function ReportsPage() {
  const [period, setPeriod] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [summary, setSummary] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [exporting, setExporting] = useState(false);

  const load = () => {
    setSummary(null);
    reportsApi.summary({ period, from: period === 'custom' ? from : undefined, to: period === 'custom' ? to : undefined }).then((r) => setSummary(r.data));
  };
  useEffect(load, [period, from, to]);
  useEffect(() => { reportsApi.monthly().then((r) => setMonthly(r.data)); }, []);

  const doExport = async (format, kind = 'transactions') => {
    setExporting(true);
    try {
      const ext = format === 'pdf' ? 'pdf' : 'csv';
      await downloadFile(reportsApi.exportUrl({ period, from, to, format, kind }), `report-${kind}.${ext}`);
      toast.success('Report downloaded');
    } catch (err) { toast.error(err.message); } finally { setExporting(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-xl font-semibold text-ink-900"><FileBarChart className="h-5 w-5" />Reports</h1>
          <p className="text-sm text-ink-500">Business performance over any time period.</p>
        </div>
      </div>

      <Card className="flex flex-wrap items-end gap-3 p-4">
        <Select label="Period" className="w-44" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="today">Today</option>
          <option value="week">This week</option>
          <option value="month">This month</option>
          <option value="lastMonth">Last month</option>
          <option value="year">This year</option>
          <option value="custom">Custom range</option>
        </Select>
        {period === 'custom' && (
          <>
            <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </>
        )}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => doExport('csv')}><Download className="mr-1.5 h-4 w-4" />CSV</Button>
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => doExport('excel')}><Download className="mr-1.5 h-4 w-4" />Excel</Button>
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => doExport('pdf')}><Download className="mr-1.5 h-4 w-4" />PDF</Button>
        </div>
      </Card>

      {!summary ? (
        <div className="grid gap-4 sm:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Total Udhaar" value={formatINR(summary.totalUdhaar)} accent="ink" />
          <StatCard label="Total Payments" value={formatINR(summary.totalPayments)} accent="credit" />
          <StatCard label="Outstanding" value={formatINR(summary.outstanding)} accent="amber" />
          <StatCard label="Overdue" value={formatINR(summary.overdue)} accent="debit" />
          <StatCard label="Customers Active" value={formatNumber(summary.customerCount)} accent="brand" />
          <StatCard label="Transaction Count" value={formatNumber(summary.transactionCount)} accent="ink" />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Udhaar Trend" subtitle="Last 12 months" />
          <div className="h-64 p-4">
            {monthly ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6A6F93' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6A6F93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Line type="monotone" dataKey="udhaar" stroke="#F59E0B" strokeWidth={2} dot={false} name="Udhaar" />
                </LineChart>
              </ResponsiveContainer>
            ) : <Skeleton className="h-full" />}
          </div>
        </Card>
        <Card>
          <CardHeader title="Collection Trend" subtitle="Last 12 months" />
          <div className="h-64 p-4">
            {monthly ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECEDF3" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#6A6F93' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6A6F93' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                  <Tooltip formatter={(v) => formatINR(v)} />
                  <Bar dataKey="collected" fill="#059669" radius={[4, 4, 0, 0]} name="Collected" />
                </BarChart>
              </ResponsiveContainer>
            ) : <Skeleton className="h-full" />}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <p className="mb-3 text-sm font-semibold text-ink-800">Outstanding balances export</p>
        <p className="mb-3 text-xs text-ink-500">Download a list of every customer with a balance due, for follow-up or bookkeeping.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => doExport('csv', 'outstanding')}><Download className="mr-1.5 h-4 w-4" />CSV</Button>
          <Button size="sm" variant="secondary" loading={exporting} onClick={() => doExport('pdf', 'outstanding')}><Download className="mr-1.5 h-4 w-4" />PDF</Button>
        </div>
      </Card>
    </div>
  );
}
