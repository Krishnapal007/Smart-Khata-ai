import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, Bell, ArrowRight } from 'lucide-react';
import { usersApi } from '../../services/endpoints.js';
import { Card, CardHeader, Button } from '../../components/shared/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

const PREF_LABELS = { newUdhaar: 'New udhaar recorded', paymentRecorded: 'Payment recorded', reminders: 'Payment reminders', statements: 'Statement generated' };

export default function CustomerSettingsPage() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState(user?.notificationPrefs || { newUdhaar: true, paymentRecorded: true, reminders: true, statements: true });
  const [prefSaving, setPrefSaving] = useState(false);

  const savePrefs = async () => {
    setPrefSaving(true);
    try { await usersApi.updatePreferences(prefs); toast.success('Preferences saved'); }
    catch (err) { toast.error(err.message); } finally { setPrefSaving(false); }
  };

  return (
    <div className="space-y-5">
      <h1 className="font-display text-xl font-semibold text-ink-900">Settings</h1>

      <Card>
        <CardHeader title="Security & Password" action={<KeyRound className="h-4 w-4 text-ink-400" />} />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
          <div>
            <h4 className="font-semibold text-sm text-ink-900">Account Password</h4>
            <p className="text-xs text-ink-500 mt-0.5">
              Change your password anytime to keep your khata account safe and secure.
            </p>
          </div>
          <Link to="/customer/change-password">
            <Button variant="secondary" size="sm" className="flex items-center gap-1.5 shrink-0">
              <KeyRound className="h-4 w-4 text-brand-600" /> Change Password
            </Button>
          </Link>
        </div>
      </Card>

      <Card>
        <CardHeader title="Notification preferences" action={<Bell className="h-4 w-4 text-ink-400" />} />
        <div className="space-y-3 p-5">
          {Object.entries(PREF_LABELS).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between text-sm text-ink-700">
              {label}
              <input type="checkbox" checked={prefs[key]} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} className="h-4 w-4 rounded border-ink-300 text-credit-600" />
            </label>
          ))}
          <Button size="sm" loading={prefSaving} onClick={savePrefs}>Save preferences</Button>
        </div>
      </Card>
    </div>
  );
}
