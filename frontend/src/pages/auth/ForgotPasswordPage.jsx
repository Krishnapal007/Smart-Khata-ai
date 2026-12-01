import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { AuthShell } from '../../components/shared/AuthShell.jsx';
import { Button, Input } from '../../components/shared/ui.jsx';
import { authApi } from '../../services/endpoints.js';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ identifier });
      toast.success(res.message);
      setSent(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell tone="brand">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><KeyRound className="h-5 w-5" /></span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink-900">Reset your password</h1>
      <p className="mt-1.5 text-sm text-ink-500">Enter your email or mobile number and we'll help you get back in. For this demo, please ask your shop admin to reset your password from the Customers page.</p>

      {sent ? (
        <div className="mt-6 rounded-lg border border-credit-200 bg-credit-50 p-4 text-sm text-credit-700">
          If an account exists, reset instructions would be sent shortly.
        </div>
      ) : (
        <form className="mt-7 space-y-4" onSubmit={onSubmit}>
          <Input label="Email or mobile number" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          <Button type="submit" className="w-full" loading={loading}>Send reset instructions</Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-ink-500">
        <Link to="/" className="font-semibold text-brand-600 hover:text-brand-700">Back to login</Link>
      </p>
    </AuthShell>
  );
}
