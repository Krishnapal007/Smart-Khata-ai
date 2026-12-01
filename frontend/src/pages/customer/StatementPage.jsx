import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { statementsApi } from '../../services/endpoints.js';
import { Card, Button, Skeleton, ErrorState, Badge } from '../../components/shared/ui.jsx';
import { formatINR, formatDate, formatDateTime } from '../../utils/format.js';
import { downloadFile } from '../../utils/download.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function StatementPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    if (!user?.customerId) return;
    setError(null);
    statementsApi.get(user.customerId).then((res) => setData(res.data)).catch((err) => setError(err.message));
  };
  useEffect(load, [user?.customerId]);

  const download = async () => {
    try { await downloadFile(statementsApi.pdfUrl(user.customerId), `statement-${data.customer.code}.pdf`); toast.success('Statement downloaded'); }
    catch (err) { toast.error(err.message); }
  };

  if (error) return <ErrorState description={error} onRetry={load} />;
  if (!data) return <Skeleton className="h-96" />;

  const { shop, customer, summary, entries } = data;
  let running = summary.openingBalance;

  return (
    <div className="space-y-5 print:space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="font-display text-xl font-semibold text-ink-900">My Statement</h1>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />Print</Button>
          <Button size="sm" onClick={download}><Download className="mr-1.5 h-4 w-4" />Download PDF</Button>
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-dashed border-ink-200 pb-5">
          <div>
            <p className="font-display text-lg font-bold text-brand-700">Smart Khata AI</p>
            <p className="mt-1 text-sm font-semibold text-ink-800">{shop.name}</p>
            <p className="text-xs text-ink-500">{shop.address}</p>
          </div>
          <div className="text-right text-xs text-ink-500">
            <p className="font-semibold text-ink-800">{customer.name}</p>
            <p>{customer.phone}</p>
            <p>Generated {formatDate(new Date())}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-4">
          <Metric label="Total Udhaar" value={formatINR(summary.totalUdhaar)} />
          <Metric label="Total Paid" value={formatINR(summary.totalPaid)} tone="credit" />
          <Metric label="Current Balance" value={formatINR(summary.balance)} tone={summary.balance > 0 ? 'debit' : 'credit'} />
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-ink-200 text-ink-500">
                <th className="py-2">Date & Time</th><th className="py-2">Type</th><th className="py-2">Description</th><th className="py-2 text-right">Amount</th><th className="py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-ink-100"><td className="py-2 text-ink-400" colSpan={4}>Opening balance</td><td className="py-2 text-right num font-semibold">{formatINR(summary.openingBalance)}</td></tr>
              {entries.map((e) => {
                running = e.type === 'UDHAAR' ? running + e.amount : running - e.amount;
                return (
                  <tr key={e._id} className="border-b border-ink-50">
                    <td className="py-2">{formatDateTime(e.date || e.createdAt)}</td>
                    <td className="py-2"><Badge tone={e.type === 'UDHAAR' ? 'amber' : 'success'}>{e.type}</Badge></td>
                    <td className="py-2">{e.description || (e.type === 'PAYMENT' ? `Payment via ${e.paymentMethod}` : '—')}</td>
                    <td className="py-2 text-right num font-semibold">{e.type === 'UDHAAR' ? '+' : '-'}{formatINR(e.amount)}</td>
                    <td className="py-2 text-right num">{formatINR(running)}</td>
                  </tr>
                );
              })}
              {entries.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-ink-400">No transactions recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-6 text-center text-[10px] text-ink-400">This is a system-generated statement from Smart Khata AI.</p>
      </Card>
    </div>
  );
}

function Metric({ label, value, tone }) {
  const color = tone === 'credit' ? 'text-credit-700' : tone === 'debit' ? 'text-debit-600' : 'text-ink-900';
  return <div><p className="text-xs text-ink-500">{label}</p><p className={`num mt-1 text-lg font-semibold ${color}`}>{value}</p></div>;
}
