import { useEffect, useState } from 'react';
import { customersApi } from '../../services/endpoints.js';
import { Select } from '../shared/ui.jsx';
import { formatINR } from '../../utils/format.js';

/**
 * Customer selector used by transaction forms.
 * It intentionally forwards React Hook Form's register props (name, onBlur, ref)
 * so the selected customer is actually stored in the form state.
 */
export function CustomerPicker({
  value,
  onChange,
  onBlur,
  name,
  error,
  disabled,
  lockedCustomer,
  onCustomerSelect,
  ref: inputRef,
}) {
  const [customers, setCustomers] = useState(lockedCustomer ? [lockedCustomer] : []);
  const [loading, setLoading] = useState(!lockedCustomer);

  useEffect(() => {
    let cancelled = false;

    if (lockedCustomer) {
      setCustomers([lockedCustomer]);
      setLoading(false);
      onCustomerSelect?.(lockedCustomer);
      return () => { cancelled = true; };
    }

    setLoading(true);
    customersApi
      .list({ limit: 100, status: 'ACTIVE', sort: 'name' })
      .then((res) => {
        if (!cancelled) {
          const list = Array.isArray(res.data) ? res.data : [];
          setCustomers(list);
          if (value) {
            const found = list.find((c) => String(c._id) === String(value));
            if (found) onCustomerSelect?.(found);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setCustomers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [lockedCustomer]);

  const handleChange = (e) => {
    onChange?.(e);
    const selectedId = e.target.value;
    const selectedCust = customers.find((c) => String(c._id) === String(selectedId)) || null;
    onCustomerSelect?.(selectedCust);
  };

  return (
    <Select
      label="Customer"
      name={name}
      value={value ?? ''}
      onChange={handleChange}
      onBlur={onBlur}
      ref={inputRef}
      error={error}
      disabled={disabled || Boolean(lockedCustomer) || loading}
      aria-label="Select customer"
    >
      <option value="">
        {loading ? 'Loading customers…' : customers.length ? 'Select a customer' : 'No active customers found'}
      </option>
      {customers.map((c) => (
        <option key={c._id} value={c._id}>
          {c.name}
          {c.phone ? ` · ${c.phone}` : ''}
          {c.balance ? ` · Balance ${formatINR(c.balance.balance)}` : ' · Balance ₹0.00'}
        </option>
      ))}
    </Select>
  );
}
