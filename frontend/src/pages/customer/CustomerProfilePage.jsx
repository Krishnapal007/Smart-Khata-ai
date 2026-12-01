import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { User, KeyRound } from 'lucide-react';
import { usersApi } from '../../services/endpoints.js';
import { Card, CardHeader, Input, Button } from '../../components/shared/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { initials } from '../../utils/format.js';

export default function CustomerProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', address: '' });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await usersApi.updateProfile(form);
      setUser({ ...user, ...res.data });
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">My Profile</h1>
      <Card>
        <div className="flex items-center gap-4 border-b border-ink-100 p-5">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-credit-100 text-xl font-bold text-credit-700">{initials(user?.name)}</span>
          <div>
            <p className="font-display text-base font-semibold text-ink-900">{user?.name}</p>
            <p className="text-xs text-ink-500">Customer since your first udhaar entry</p>
          </div>
        </div>
        <form onSubmit={save} className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Mobile number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button loading={saving} type="submit"><User className="mr-1.5 h-4 w-4" />Save changes</Button>
            <Link to="/customer/change-password">
              <Button variant="secondary" type="button" className="flex items-center gap-1.5">
                <KeyRound className="h-4 w-4 text-brand-600" /> Change Password
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}
