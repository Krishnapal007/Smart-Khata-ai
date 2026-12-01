import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '../../components/shared/AuthShell.jsx';
import { Button, Input } from '../../components/shared/ui.jsx';
import { customerLoginSchema } from '../../utils/validators.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function CustomerLoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(customerLoginSchema), defaultValues: { remember: true },
  });

  const onSubmit = async (values) => {
    try {
      const loggedUser = await login(values);
      toast.success('Login successful!');
      if (loggedUser.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/customer/dashboard', { replace: true });
      }
    } catch (err) {
      toast.error(err.message || 'Invalid credentials');
    }
  };

  return (
    <AuthShell tone="credit">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-credit-50 text-credit-700 shadow-sm">
        <UserCheck className="h-5 w-5" />
      </span>
      <div className="mt-3">
        <span className="text-xs font-bold tracking-wider uppercase text-credit-700">SmartKhataAI</span>
        <h1 className="font-display text-2xl font-bold text-ink-900">Customer Login</h1>
        <p className="mt-1 text-sm text-ink-500">Log in to view your khata, udhaari, ledger & payments.</p>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Phone number or Email"
          placeholder="e.g. 9876543210 or rahul@gmail.com"
          autoComplete="username"
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600 transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-ink-600 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 rounded border-ink-300 text-credit-600 focus:ring-credit-400"
              {...register('remember')}
            />
            Remember me
          </label>
          <Link to="/forgot-password" className="font-semibold text-credit-700 hover:text-credit-800">
            Forgot Password?
          </Link>
        </div>

        <Button type="submit" variant="success" className="w-full font-semibold shadow-sm" loading={isSubmitting}>
          Login
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-ink-400">
        Are you the shop owner? <Link to="/login/admin" className="font-semibold text-ink-700 hover:text-ink-900 underline">Admin Login here</Link>
      </p>
    </AuthShell>
  );
}
