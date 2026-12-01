import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '../../components/shared/AuthShell.jsx';
import { Button, Input } from '../../components/shared/ui.jsx';
import { adminLoginSchema } from '../../utils/validators.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { loginAsAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(adminLoginSchema), defaultValues: { remember: true },
  });

  const onSubmit = async (values) => {
    try {
      await loginAsAdmin(values);
      toast.success('Welcome back!');
      navigate(location.state?.from?.pathname || '/admin/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Invalid credentials');
    }
  };

  return (
    <AuthShell tone="brand">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><ShieldCheck className="h-5 w-5" /></span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink-900">Welcome back, Admin</h1>
      <p className="mt-1.5 text-sm text-ink-500">Log in to manage your shop's customers and udhaar.</p>

      <form className="mt-7 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input label="Email address" type="text" placeholder="you@yourshop.com or mobile number" autoComplete="username" error={errors.email?.message} {...register('email')} />
        <div className="relative">
          <Input
            label="Password" type={showPassword ? 'text' : 'password'} placeholder="••••••••"
            autoComplete="current-password" error={errors.password?.message} {...register('password')}
          />
          <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600" aria-label={showPassword ? 'Hide password' : 'Show password'}>
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-ink-600">
            <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-400" {...register('remember')} />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-semibold text-brand-600 hover:text-brand-700">Forgot password?</Link>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>Log in</Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        New to Smart Khata AI? <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">Create your shop account</Link>
      </p>
      <p className="mt-2 text-center text-xs text-ink-400">
        Are you a customer? <Link to="/login/customer" className="font-semibold text-ink-600 hover:text-ink-800">Log in here</Link>
      </p>
    </AuthShell>
  );
}
