import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Store, Bell, KeyRound, ScrollText } from 'lucide-react';
import { shopApi, usersApi, auditApi } from '../../services/endpoints.js';
import { Card, CardHeader, Input, Textarea, Button, Skeleton } from '../../components/shared/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDateTime } from '../../utils/format.js';

export default function AdminSettingsPage() {
  const { user, setUser } = useAuth();
  const [shop, setShop] = useState(null);
  const [saving, setSaving] = useState(false);
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [pwdSaving, setPwdSaving] = useState(false);
  const [profile, setProfile] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [logs, setLogs] = useState(null);

  useEffect(() => { shopApi.get().then((r) => setShop(r.data)); }, []);
  useEffect(() => { auditApi.list({ limit: 8 }).then((r) => setLogs(r.data)); }, []);

  const saveShop = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await shopApi.update({
        name: shop.name, ownerName: shop.ownerName, email: shop.email, phone: shop.phone, address: shop.address,
        settings: shop.settings,
      });
      setShop(res.data);
      toast.success('Settings saved');
    } catch (err) { toast.error(err.message); } finally { setSaving(false); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await usersApi.updateProfile(profile);
      setUser(res.data);
      toast.success('Profile updated');
    } catch (err) { toast.error(err.message); } finally { setProfileSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwdSaving(true);
    try {
      await usersApi.changePassword(pwd);
      toast.success('Password changed successfully');
      setPwd({ currentPassword: '', newPassword: '' });
    } catch (err) { toast.error(err.message); } finally { setPwdSaving(false); }
  };

  if (!shop) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">Settings</h1>

      <Card>
        <CardHeader title="Shop details" subtitle="Shown on statements and reports" action={<Store className="h-4 w-4 text-ink-400" />} />
        <form onSubmit={saveShop} className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Shop name" value={shop.name || ''} onChange={(e) => setShop({ ...shop, name: e.target.value })} />
          <Input label="Owner name" value={shop.ownerName || ''} onChange={(e) => setShop({ ...shop, ownerName: e.target.value })} />
          <Input label="Email" value={shop.email || ''} onChange={(e) => setShop({ ...shop, email: e.target.value })} />
          <Input label="Phone" value={shop.phone || ''} onChange={(e) => setShop({ ...shop, phone: e.target.value })} />
          <Textarea className="sm:col-span-2" label="Address" value={shop.address || ''} onChange={(e) => setShop({ ...shop, address: e.target.value })} rows={2} />
          <div className="sm:col-span-2"><Button loading={saving} type="submit">Save shop details</Button></div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Reminder & balance preferences" action={<Bell className="h-4 w-4 text-ink-400" />} />
        <form onSubmit={saveShop} className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Reminder cooldown (hours)" type="number" value={shop.settings?.reminderCooldownHours ?? 24}
            onChange={(e) => setShop({ ...shop, settings: { ...shop.settings, reminderCooldownHours: Number(e.target.value) } })} />
          <Input label="Default credit days" type="number" value={shop.settings?.defaultCreditDays ?? 15}
            onChange={(e) => setShop({ ...shop, settings: { ...shop.settings, defaultCreditDays: Number(e.target.value) } })} />
          <Input label="High balance alert threshold (₹)" type="number" value={shop.settings?.highBalanceThreshold ?? 10000}
            onChange={(e) => setShop({ ...shop, settings: { ...shop.settings, highBalanceThreshold: Number(e.target.value) } })} />
          <label className="mt-6 flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={shop.settings?.allowOverpayment || false}
              onChange={(e) => setShop({ ...shop, settings: { ...shop.settings, allowOverpayment: e.target.checked } })}
              className="h-4 w-4 rounded border-ink-300 text-brand-600" />
            Allow payments above outstanding balance
          </label>
          <Textarea className="sm:col-span-2" label="Reminder message template" rows={2} value={shop.settings?.reminderTemplate || ''}
            onChange={(e) => setShop({ ...shop, settings: { ...shop.settings, reminderTemplate: e.target.value } })}
            hint="Use {name} and {amount} as placeholders." />
          <div className="sm:col-span-2"><Button loading={saving} type="submit">Save preferences</Button></div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Your profile" />
        <form onSubmit={saveProfile} className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Your name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          <Input label="Email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          <Input label="Phone" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          <div className="sm:col-span-2"><Button loading={profileSaving} type="submit">Save profile</Button></div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Change password" action={<KeyRound className="h-4 w-4 text-ink-400" />} />
        <form onSubmit={changePassword} className="grid gap-4 p-5 sm:grid-cols-2">
          <Input label="Current password" type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} required />
          <Input label="New password" type="password" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} required minLength={8} />
          <div className="sm:col-span-2"><Button loading={pwdSaving} type="submit">Update password</Button></div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Recent admin activity" subtitle="Audit log of key actions" action={<ScrollText className="h-4 w-4 text-ink-400" />} />
        <div className="divide-y divide-ink-50">
          {(logs || []).length === 0 && <p className="px-5 py-6 text-xs text-ink-400">No activity recorded yet.</p>}
          {(logs || []).map((l) => (
            <div key={l._id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="text-ink-700">{l.summary}</span>
              <span className="text-xs text-ink-400">{formatDateTime(l.createdAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
