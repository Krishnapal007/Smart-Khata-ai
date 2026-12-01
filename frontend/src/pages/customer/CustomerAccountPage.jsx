import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { User, KeyRound, Bell, Eye, EyeOff, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { usersApi } from '../../services/endpoints.js';
import { Card, CardHeader, Input, Button } from '../../components/shared/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { changePasswordSchema } from '../../utils/validators.js';
import { initials } from '../../utils/format.js';

export default function CustomerAccountPage() {
  const { user, setUser, refreshMe } = useAuth();

  // ----------------------------------------------------
  // SECTION 1: PROFILE INFORMATION
  // ----------------------------------------------------
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: user?.customerProfile?.address || user?.address || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
        address: user.customerProfile?.address || user.address || '',
      });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await usersApi.updateProfile(profileForm);
      setUser({ ...user, ...res.data });
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setProfileSaving(false);
    }
  };

  // ----------------------------------------------------
  // SECTION 2: SECURITY & PASSWORD
  // ----------------------------------------------------
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    watch: watchPwd,
    reset: resetPwd,
    formState: { errors: pwdErrors, isSubmitting: pwdSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const newPasswordValue = watchPwd('newPassword', '');
  const hasMinLength = newPasswordValue.length >= 8;
  const hasLetter = /[A-Za-z]/.test(newPasswordValue);
  const hasNumber = /\d/.test(newPasswordValue);

  const onPasswordSubmit = async (values) => {
    try {
      await usersApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      await refreshMe();
      toast.success('Password changed successfully');
      resetPwd();
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    }
  };

  // ----------------------------------------------------
  // SECTION 3: NOTIFICATION PREFERENCES
  // ----------------------------------------------------
  const [prefs, setPrefs] = useState({
    newUdhaar: user?.notificationPrefs?.newUdhaar ?? true,
    paymentRecorded: user?.notificationPrefs?.paymentRecorded ?? true,
    reminders: user?.notificationPrefs?.reminders ?? true,
  });
  const [prefSaving, setPrefSaving] = useState(false);

  useEffect(() => {
    if (user?.notificationPrefs) {
      setPrefs({
        newUdhaar: user.notificationPrefs.newUdhaar ?? true,
        paymentRecorded: user.notificationPrefs.paymentRecorded ?? true,
        reminders: user.notificationPrefs.reminders ?? true,
      });
    }
  }, [user]);

  const handlePrefsSubmit = async (e) => {
    e.preventDefault();
    setPrefSaving(true);
    try {
      await usersApi.updatePreferences(prefs);
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save preferences');
    } finally {
      setPrefSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="section-kicker">Account & Settings</span>
        <h1 className="font-display text-2xl font-bold text-ink-900">My Account</h1>
        <p className="mt-1 text-sm text-ink-500">
          Manage your personal profile, account security, and notification preferences.
        </p>
      </div>

      {/* SECTION 1: PROFILE INFORMATION */}
      <Card>
        <CardHeader
          title="Profile Information"
          subtitle="Update your contact information and billing address."
          action={<User className="h-5 w-5 text-ink-400" />}
        />
        <div className="flex items-center gap-4 border-b border-ink-100 p-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-credit-100 text-xl font-bold text-credit-700 shadow-sm">
            {initials(user?.name)}
          </span>
          <div>
            <p className="font-display text-base font-semibold text-ink-900">{user?.name}</p>
            <p className="text-xs text-ink-500">
              Customer ID: <span className="font-mono font-medium text-ink-700">{user?.customerProfile?.code || 'Customer'}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              required
            />
            <Input
              label="Mobile Number"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              required
            />
            <Input
              label="Email"
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
            />
            <Input
              label="Address"
              value={profileForm.address}
              placeholder="House/Street, Area, City"
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
            />
          </div>
          <div className="pt-2">
            <Button type="submit" loading={profileSaving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* SECTION 2: SECURITY & PASSWORD */}
      <Card>
        <CardHeader
          title="Security & Password"
          subtitle="Change your password to keep your khata account safe and secure."
          action={<KeyRound className="h-5 w-5 text-ink-400" />}
        />

        {user?.mustChangePassword && (
          <div className="m-5 mb-0 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900">
            <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-bold">Temporary Password in Use</p>
              <p className="mt-0.5 text-xs text-amber-800">
                You are currently using an initial temporary password. Please set a permanent password below.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handlePwdSubmit(onPasswordSubmit)} className="space-y-4 p-5" noValidate>
          <div className="relative">
            <Input
              label="Current Password"
              type={showCurrent ? 'text' : 'password'}
              placeholder="Enter current password"
              error={pwdErrors.currentPassword?.message}
              {...registerPwd('currentPassword')}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600"
              aria-label={showCurrent ? 'Hide password' : 'Show password'}
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="relative">
              <Input
                label="New Password"
                type={showNew ? 'text' : 'password'}
                placeholder="At least 8 characters"
                error={pwdErrors.newPassword?.message}
                {...registerPwd('newPassword')}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600"
                aria-label={showNew ? 'Hide password' : 'Show password'}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="relative">
              <Input
                label="Confirm New Password"
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter new password"
                error={pwdErrors.confirmPassword?.message}
                {...registerPwd('confirmPassword')}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600"
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Password Requirements Area */}
          <div className="rounded-xl border border-ink-100 bg-ink-50/60 p-3.5 text-xs text-ink-600 space-y-1.5">
            <p className="font-semibold text-ink-700">Password Requirements:</p>
            <div className="flex items-center gap-2">
              <CheckCircle2 className={`h-3.5 w-3.5 ${hasMinLength ? 'text-emerald-600' : 'text-ink-300'}`} />
              <span className={hasMinLength ? 'text-emerald-700 font-medium' : ''}>At least 8 characters</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className={`h-3.5 w-3.5 ${hasLetter ? 'text-emerald-600' : 'text-ink-300'}`} />
              <span className={hasLetter ? 'text-emerald-700 font-medium' : ''}>At least one letter (a-z, A-Z)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className={`h-3.5 w-3.5 ${hasNumber ? 'text-emerald-600' : 'text-ink-300'}`} />
              <span className={hasNumber ? 'text-emerald-700 font-medium' : ''}>At least one number (0-9)</span>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" loading={pwdSubmitting} className="flex items-center gap-2">
              <Lock className="h-4 w-4" /> Change Password
            </Button>
          </div>
        </form>
      </Card>

      {/* SECTION 3: NOTIFICATION PREFERENCES */}
      <Card>
        <CardHeader
          title="Notification Preferences"
          subtitle="Choose what SMS and WhatsApp updates you receive."
          action={<Bell className="h-5 w-5 text-ink-400" />}
        />
        <form onSubmit={handlePrefsSubmit} className="space-y-4 p-5">
          <div className="space-y-3">
            <label className="flex items-center justify-between rounded-lg border border-ink-100 bg-white p-3 text-sm text-ink-800 hover:bg-ink-50/50 cursor-pointer">
              <div>
                <span className="font-medium text-ink-900 block">New Udhaar Recorded</span>
                <span className="text-xs text-ink-500">Get notified whenever the shop records a new credit entry for you.</span>
              </div>
              <input
                type="checkbox"
                checked={prefs.newUdhaar}
                onChange={(e) => setPrefs({ ...prefs, newUdhaar: e.target.checked })}
                className="h-4 w-4 rounded border-ink-300 text-credit-600 focus:ring-credit-400"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-ink-100 bg-white p-3 text-sm text-ink-800 hover:bg-ink-50/50 cursor-pointer">
              <div>
                <span className="font-medium text-ink-900 block">Payment Recorded</span>
                <span className="text-xs text-ink-500">Get an instant confirmation receipt when your payment is recorded.</span>
              </div>
              <input
                type="checkbox"
                checked={prefs.paymentRecorded}
                onChange={(e) => setPrefs({ ...prefs, paymentRecorded: e.target.checked })}
                className="h-4 w-4 rounded border-ink-300 text-credit-600 focus:ring-credit-400"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-ink-100 bg-white p-3 text-sm text-ink-800 hover:bg-ink-50/50 cursor-pointer">
              <div>
                <span className="font-medium text-ink-900 block">Payment Reminders</span>
                <span className="text-xs text-ink-500">Receive gentle reminders when your khata balance is due or overdue.</span>
              </div>
              <input
                type="checkbox"
                checked={prefs.reminders}
                onChange={(e) => setPrefs({ ...prefs, reminders: e.target.checked })}
                className="h-4 w-4 rounded border-ink-300 text-credit-600 focus:ring-credit-400"
              />
            </label>
          </div>

          <div className="pt-2">
            <Button type="submit" loading={prefSaving}>
              Save Preferences
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
