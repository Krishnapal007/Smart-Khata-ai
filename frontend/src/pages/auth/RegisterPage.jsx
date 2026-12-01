import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Store, Eye, EyeOff } from 'lucide-react';
import { AuthShell } from '../../components/shared/AuthShell.jsx';
import { Button, Input } from '../../components/shared/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { register: doRegister } = useAuth();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (values) => {
    try {
      await doRegister(values);
      toast.success('Shop account created successfully. Please log in to continue.');
      navigate('/login/admin', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Could not create your account');
    }
  };

  return (
    <AuthShell tone="brand">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600"><Store className="h-5 w-5" /></span>
      <h1 className="mt-4 font-display text-2xl font-semibold text-ink-900">Create your shop account</h1>
      <p className="mt-1.5 text-sm text-ink-500">Set up Smart Khata AI for your business in under a minute.</p>

      <form className="mt-7 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input label="Shop name" placeholder="Sharma General Store" error={errors.shopName?.message} {...register('shopName', { required: 'Shop name is required' })} />
        <Input label="Your name" placeholder="Owner's full name" error={errors.ownerName?.message} {...register('ownerName', { required: 'Owner name is required' })} />
        <Input label="Email address" type="email" placeholder="you@yourshop.com" error={errors.email?.message} {...register('email', { required: 'Email is required' })} />
        <Input label="Mobile number (optional)" placeholder="98765 43210" error={errors.phone?.message} {...register('phone')} />
        <div className="relative">
          <Input
            label="Password" type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters"
            error={errors.password?.message} {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'At least 8 characters' } })}
          />
          <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-[34px] text-ink-400 hover:text-ink-600">
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <Button type="submit" className="w-full" loading={isSubmitting}>Create account</Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-500">
        Already have an account? <Link to="/login/admin" className="font-semibold text-brand-600 hover:text-brand-700">Log in</Link>
      </p>
    </AuthShell>
  );
}
