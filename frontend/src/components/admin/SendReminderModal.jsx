import { useState } from 'react';
import { toast } from 'sonner';
import { Modal } from '../shared/Modal.jsx';
import { Button, Select, Textarea } from '../shared/ui.jsx';
import { remindersApi } from '../../services/endpoints.js';
import { formatINR } from '../../utils/format.js';

export function SendReminderModal({ open, onClose, customer, onSent }) {
  const [template, setTemplate] = useState('FRIENDLY');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const close = () => { setTemplate('FRIENDLY'); setMessage(''); onClose(); };

  const send = async () => {
    setLoading(true);
    try {
      const res = await remindersApi.send({ customerId: customer.customerId || customer._id, template, message: template === 'CUSTOM' ? message : undefined });
      toast.success('Reminder sent');
      onSent?.(res.data);
      close();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open} onClose={close} title={`Send reminder to ${customer?.name || ''}`}
      subtitle={customer?.outstanding !== undefined ? `Outstanding balance: ${formatINR(customer.outstanding)}` : undefined}
      footer={<><Button variant="secondary" onClick={close}>Cancel</Button><Button loading={loading} onClick={send}>Send reminder</Button></>}
    >
      <div className="space-y-4">
        <Select label="Message tone" value={template} onChange={(e) => setTemplate(e.target.value)}>
          <option value="FRIENDLY">Friendly</option>
          <option value="FIRM">Firm</option>
          <option value="OVERDUE">Overdue</option>
          <option value="CUSTOM">Custom message</option>
        </Select>
        {template === 'CUSTOM' && (
          <Textarea label="Custom message" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your own reminder message…" />
        )}
      </div>
    </Modal>
  );
}
