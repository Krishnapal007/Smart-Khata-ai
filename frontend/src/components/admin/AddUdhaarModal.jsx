import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Modal } from '../shared/Modal.jsx';
import { Button, Input, Select, Textarea } from '../shared/ui.jsx';
import { CustomerPicker } from './CustomerPicker.jsx';
import { udhaarFormSchema } from '../../utils/validators.js';
import { transactionsApi } from '../../services/endpoints.js';
import { formatINR, formatDate } from '../../utils/format.js';
import { CATEGORIES } from '../../constants/index.js';

// Format a Date object as YYYY-MM-DD for native date inputs in shop timezone (Asia/Kolkata).
const toDateInputValue = (date) => {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
};

// Calculate due date by adding days.
const calculateDueDate = (baseDateStr, days) => {
  if (!baseDateStr) return '';
  const [year, month, day] = baseDateStr.split('-').map(Number);
  const target = new Date(year, month - 1, day);
  target.setDate(target.getDate() + Number(days));
  return toDateInputValue(target);
};

const computeCustomerDueDate = (customer, baseDateStr) => {
  if (!baseDateStr) return '';
  const type = customer?.paymentTermsType || 'DAYS';
  if (type === 'DAYS') {
    const days = [7, 15, 30].includes(Number(customer?.paymentTermsDays)) ? Number(customer.paymentTermsDays) : 15;
    return calculateDueDate(baseDateStr, days);
  }
  if (type === 'CUSTOM_DATE' && customer?.paymentDueDate) {
    const customStr = toDateInputValue(customer.paymentDueDate);
    if (customStr >= baseDateStr) return customStr;
  }
  return calculateDueDate(baseDateStr, 15);
};

const getDefaultDates = (customer) => {
  const today = toDateInputValue(new Date());
  return { date: today, dueDate: computeCustomerDueDate(customer, today) };
};

export function AddUdhaarModal({ open, onClose, onCreated, lockedCustomer }) {
  const [selectedCustomer, setSelectedCustomer] = useState(lockedCustomer || null);
  const [isManualOverride, setIsManualOverride] = useState(false);

  const initialDates = getDefaultDates(lockedCustomer);
  const { register, control, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(udhaarFormSchema),
    defaultValues: {
      customerId: lockedCustomer?._id || '',
      amount: '',
      category: 'Grocery',
      ...initialDates,
      description: '',
      notes: '',
    },
  });

  const selectedDate = watch('date');
  const watchedAmount = watch('amount');
  const watchedDueDate = watch('dueDate');

  useEffect(() => {
    if (open) {
      setSelectedCustomer(lockedCustomer || null);
      setIsManualOverride(false);
      const dates = getDefaultDates(lockedCustomer);
      reset({
        customerId: lockedCustomer?._id || '',
        amount: '',
        category: 'Grocery',
        ...dates,
        description: '',
        notes: '',
      });
    }
  }, [open, lockedCustomer, reset]);

  // When entry date changes, recalculate due date unless admin manually overridden it
  useEffect(() => {
    if (open && selectedDate && !isManualOverride) {
      setValue('dueDate', computeCustomerDueDate(selectedCustomer, selectedDate));
    }
  }, [selectedDate, selectedCustomer, isManualOverride, open, setValue]);

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    setIsManualOverride(false);
    const currentDate = selectedDate || toDateInputValue(new Date());
    setValue('dueDate', computeCustomerDueDate(customer, currentDate));
  };

  const close = () => {
    setSelectedCustomer(null);
    setIsManualOverride(false);
    const dates = getDefaultDates(null);
    reset({
      customerId: '',
      amount: '',
      category: 'Grocery',
      ...dates,
      description: '',
      notes: '',
    });
    onClose();
  };

  const onSubmit = async (values) => {
    try {
      const res = await transactionsApi.createUdhaar({
        ...values,
        category: values.category || 'Grocery',
        date: values.date || undefined,
        dueDate: values.dueDate || undefined,
      });
      toast.success('Udhaar added successfully');
      onCreated?.(res.data);
      close();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const paymentTermHint = selectedCustomer
    ? selectedCustomer.paymentTermsType === 'CUSTOM_DATE'
      ? 'Customer preference: Custom Date (Can be manually overridden)'
      : `Customer default: Within ${selectedCustomer.paymentTermsDays || 15} Days (Can be manually overridden)`
    : 'Calculated from customer default (Within 15 Days)';

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add udhaar"
      subtitle="Records a new credit entry for a customer."
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={isSubmitting} onClick={handleSubmit(onSubmit)}>Add udhaar</Button></>}
    >
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        <Controller
          name="customerId"
          control={control}
          render={({ field }) => (
            <CustomerPicker
              {...field}
              error={errors.customerId?.message}
              lockedCustomer={lockedCustomer}
              onCustomerSelect={handleCustomerSelect}
            />
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Amount" type="number" step="0.01" prefix="₹" placeholder="0.00" error={errors.amount?.message} {...register('amount')} />
          <Select label="Category" error={errors.category?.message} {...register('category')}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Date" type="date" error={errors.date?.message} {...register('date')} />
          <Input
            label="Payment Due (Due Date)"
            type="date"
            hint={paymentTermHint}
            error={errors.dueDate?.message}
            {...register('dueDate', {
              onChange: () => setIsManualOverride(true),
            })}
          />
        </div>

        <Input label="Description" placeholder="e.g. Rice, dal, and oil" error={errors.description?.message} {...register('description')} />
        <Textarea label="Notes (optional)" rows={2} placeholder="Any internal notes for this entry" {...register('notes')} />

        {Boolean(watchedAmount && Number(watchedAmount) > 0) && (
          <div className="rounded-xl border border-brand-100 bg-[#FAF7F0] p-3 text-xs text-ink-700 flex items-center justify-between">
            <div>
              <span className="text-ink-400 block text-[10px] uppercase font-semibold">Udhaari Amount</span>
              <span className="font-semibold text-sm text-ink-900">{formatINR(watchedAmount)}</span>
            </div>
            <div className="text-right">
              <span className="text-ink-400 block text-[10px] uppercase font-semibold">Payment Due</span>
              <span className="font-semibold text-sm text-brand-700">
                {watchedDueDate ? formatDate(watchedDueDate) : '—'}
              </span>
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
