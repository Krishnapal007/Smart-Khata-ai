import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Modal } from '../shared/Modal.jsx';
import { Button, Input, Select, Textarea } from '../shared/ui.jsx';
import { CustomerPicker } from './CustomerPicker.jsx';
import { paymentFormSchema } from '../../utils/validators.js';
import { paymentsApi } from '../../services/endpoints.js';
import { PAYMENT_METHODS } from '../../constants/index.js';

export function RecordPaymentModal({ open, onClose, onCreated, lockedCustomer }) {
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: { customerId: lockedCustomer?._id || '', method: 'Cash' },
  });

  useEffect(() => {
    if (open) reset({ customerId: lockedCustomer?._id || '', amount: '', date: '', method: 'Cash', notes: '' });
  }, [open, lockedCustomer, reset]);

  const close = () => { reset({ customerId: '', amount: '', date: '', method: 'Cash', notes: '' }); onClose(); };

  const onSubmit = async (values) => {
    try {
      const res = await paymentsApi.create({ ...values, date: values.date || undefined });
      toast.success('Payment recorded successfully');
      onCreated?.(res.data);
      close();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <Modal
      open={open} onClose={close} title="Record payment" subtitle="Payment cannot exceed the customer's outstanding balance."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button variant="success" loading={isSubmitting} onClick={handleSubmit(onSubmit)}>Record payment</Button></>}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Controller
          name="customerId"
          control={control}
          render={({ field }) => (
            <CustomerPicker {...field} error={errors.customerId?.message} lockedCustomer={lockedCustomer} />
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input label="Amount" type="number" step="0.01" prefix="₹" placeholder="0.00" error={errors.amount?.message} {...register('amount')} />
          <Select label="Payment method" error={errors.method?.message} {...register('method')}>
            {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
          </Select>
        </div>
        <Input label="Date" type="date" {...register('date')} />
        <Textarea label="Notes (optional)" rows={2} {...register('notes')} />
      </form>
    </Modal>
  );
}
