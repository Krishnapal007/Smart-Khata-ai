import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useState } from 'react';
import { Copy, Check, CheckCircle2, ShieldAlert, KeyRound } from 'lucide-react';
import { Modal } from '../shared/Modal.jsx';
import { Button, Input, Select, Textarea, Badge } from '../shared/ui.jsx';
import { customerFormSchema } from '../../utils/validators.js';
import { customersApi } from '../../services/endpoints.js';

export function AddCustomerModal({ open, onClose, onCreated }) {
  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(customerFormSchema),
    defaultValues: { creditLimit: 10000, paymentDueOption: '15', customDueDate: '', openingBalance: 0 },
  });
  const [credentials, setCredentials] = useState(null);
  const [copied, setCopied] = useState(false);

  const paymentDueOption = watch('paymentDueOption');

  const todayStr = (() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  })();

  const close = () => { setCredentials(null); reset(); onClose(); };

  const onSubmit = async (values) => {
    try {
      const isCustom = values.paymentDueOption === 'custom';
      const payload = {
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        creditLimit: values.creditLimit !== undefined ? Number(values.creditLimit) : 10000,
        paymentTermsType: isCustom ? 'CUSTOM_DATE' : 'DAYS',
        paymentTermsDays: isCustom ? undefined : Number(values.paymentDueOption),
        paymentDueDate: isCustom && values.customDueDate ? values.customDueDate : undefined,
        aadhaar: values.aadhaar || undefined,
        address: values.address || undefined,
        openingBalance: values.openingBalance ? Number(values.openingBalance) : 0,
        notes: values.notes || undefined,
      };
      const res = await customersApi.create(payload);
      toast.success('Customer added successfully');
      setCredentials(res.data.credentials);
      onCreated?.(res.data.customer);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const copyCreds = () => {
    if (!credentials) return;
    const text = [
      `Customer Created Successfully`,
      `Name: ${credentials.name || 'Customer'}`,
      `Login: ${credentials.phone || credentials.loginId}${credentials.email ? `\nEmail: ${credentials.email}` : ''}`,
      `Initial Password: ${credentials.tempPassword}`,
      `Status: Temporary Password`,
      `Note: The customer must change this password on first login.`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Credentials copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  if (credentials) {
    return (
      <Modal open={open} onClose={close} title="Customer Created Successfully" footer={<Button onClick={close}>Done</Button>}>
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-medium">Customer account and login credentials generated.</p>
          </div>

          <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm space-y-3 text-sm">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-ink-400">Name</span>
              <span className="font-display text-base font-semibold text-ink-900">{credentials.name}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-ink-100">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-ink-400">Login (Phone)</span>
                <span className="font-mono font-medium text-ink-800">{credentials.phone || credentials.loginId}</span>
              </div>
              {credentials.email && (
                <div>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-ink-400">Login (Email)</span>
                  <span className="font-mono text-ink-800">{credentials.email}</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-ink-100 flex items-center justify-between">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-ink-400">Initial Password</span>
                <span className="font-mono text-base font-bold text-brand-700">{credentials.tempPassword}</span>
              </div>
              <Badge tone="amber" className="flex items-center gap-1">
                <KeyRound className="h-3 w-3" /> Temporary Password
              </Badge>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Please share these login credentials securely with the customer.
              The customer will be required to change the password during first login.
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Button type="button" variant="secondary" onClick={copyCreds} className="flex items-center gap-2">
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied to Clipboard' : 'Copy Credentials'}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open} onClose={close} title="Add customer" subtitle="Creates a customer profile with a linked login account."
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button loading={isSubmitting} onClick={handleSubmit(onSubmit)}>Add customer</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Input label="Full name *" placeholder="e.g. Rahul Sharma" error={errors.name?.message} {...register('name')} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Mobile number *" placeholder="98765 43210" error={errors.phone?.message} {...register('phone')} />
          <Input label="Email (optional)" type="email" placeholder="rahul@example.com" error={errors.email?.message} {...register('email')} />
        </div>
        <Input label="Credit Limit (₹)" type="number" step="100" placeholder="10000" error={errors.creditLimit?.message} {...register('creditLimit')} />
        <Select
          label="Payment Due"
          hint="When should this customer normally pay their Udhaari?"
          error={errors.paymentDueOption?.message}
          {...register('paymentDueOption')}
        >
          <option value="7">Within 7 Days</option>
          <option value="15">Within 15 Days</option>
          <option value="30">Within 30 Days</option>
          <option value="custom">Custom Date</option>
        </Select>
        {paymentDueOption === 'custom' && (
          <Input
            label="Due Date *"
            type="date"
            min={todayStr}
            error={errors.customDueDate?.message}
            {...register('customDueDate')}
          />
        )}
        <Input label="Aadhaar number (optional)" placeholder="12-digit Aadhaar" error={errors.aadhaar?.message} {...register('aadhaar')} />
        <Input label="Address (optional)" placeholder="Shop address or locality" {...register('address')} />
        <Input label="Opening balance (optional)" type="number" step="0.01" prefix="₹" placeholder="0" error={errors.openingBalance?.message} {...register('openingBalance')} />
        <Textarea label="Notes (optional)" rows={2} placeholder="Any internal notes about this customer" {...register('notes')} />
      </form>
    </Modal>
  );
}
