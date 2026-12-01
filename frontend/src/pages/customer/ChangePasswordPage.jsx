import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, ShieldAlert, Eye, EyeOff, CheckCircle2, Lock, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../../services/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { changePasswordSchema } from '../../utils/validators.js';
import { Button, Input, Card } from '../../components/shared/ui.jsx';

export default function ChangePasswordPage() {
  const { user, refreshMe } = useAuth();
  const navigate = useNavigate();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(changePasswordSchema),
  });

  const newPasswordValue = watch('newPassword', '');
  const hasMinLength = newPasswordValue.length >= 8;
  const hasLetter = /[A-Za-z]/.test(newPasswordValue);
  const hasNumber = /\d/.test(newPasswordValue);

  const onSubmit = async (values) => {
    try {
      await usersApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      await refreshMe();
      toast.success('Password changed successfully!');
      navigate('/customer/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5 py-4">
      <div className="flex items-center justify-between">
        <Link to="/customer/settings" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500 hover:text-ink-800">
          <ArrowLeft className="h-4 w-4" /> Back to Settings
        </Link>
        <Link to="/customer/dashboard" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
          Dashboard
        </Link>
      </div>

      {user?.mustChangePassword && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-amber-900 shadow-sm">
          <KeyRound className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-bold">Temporary Password in Use</p>
            <p className="mt-0.5 text-amber-800 text-xs">
              You are currently using an initial temporary password. You can set a permanent password of your choice anytime below.
            </p>
          </div>
        </div>
      )}

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-ink-100 pb-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <KeyRound className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold text-ink-900">Change Password</h1>
            <p className="text-xs text-ink-500">Create a secure password to protect your khata account.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <div className="relative">
            <Input
              label="Current Password"
              type={showCurrent ? 'text' : 'password'}
              placeholder="Enter your current or temporary password"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
            <button
              type="button"
              onClick={() => setShowCurrent((v) => !v)}
              className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600 transition-colors"
              aria-label={showCurrent ? 'Hide password' : 'Show password'}
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="relative">
            <Input
              label="New Password"
              type={showNew ? 'text' : 'password'}
              placeholder="Enter your new permanent password"
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600 transition-colors"
              aria-label={showNew ? 'Hide password' : 'Show password'}
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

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

          <div className="relative">
            <Input
              label="Confirm New Password"
              type={showConfirm ? 'text' : 'password'}
              placeholder="Re-enter your new password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600 transition-colors"
              aria-label={showConfirm ? 'Hide password' : 'Show password'}
            >
              {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              className="w-full flex items-center justify-center gap-2 py-3"
              loading={isSubmitting}
            >
              <Lock className="h-4 w-4" />
              Save New Password & Continue
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
