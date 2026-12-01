import { AuditLog } from '../models/index.js';

export const AUDIT = {
  CUSTOMER_CREATED: 'CUSTOMER_CREATED',
  CUSTOMER_UPDATED: 'CUSTOMER_UPDATED',
  CUSTOMER_DEACTIVATED: 'CUSTOMER_DEACTIVATED',
  CUSTOMER_ACTIVATED: 'CUSTOMER_ACTIVATED',
  CUSTOMER_ARCHIVED: 'CUSTOMER_ARCHIVED',
  CUSTOMER_PASSWORD_RESET: 'CUSTOMER_PASSWORD_RESET',
  UDHAAR_ADDED: 'UDHAAR_ADDED',
  UDHAAR_UPDATED: 'UDHAAR_UPDATED',
  TRANSACTION_VOIDED: 'TRANSACTION_VOIDED',
  PAYMENT_RECORDED: 'PAYMENT_RECORDED',
  REMINDER_SENT: 'REMINDER_SENT',
  SETTINGS_UPDATED: 'SETTINGS_UPDATED',
};

/** Records an audit entry. Never throws: a failed audit write must not fail a completed financial action. */
export async function audit(req, action, { entityType, entityId, summary, meta } = {}) {
  try {
    await AuditLog.create({
      shopId: req.user.shopId,
      userId: req.user._id,
      userName: req.user.name,
      action,
      entityType,
      entityId,
      summary,
      meta,
      ip: req.ip,
    });
  } catch (err) {
    console.error('[audit] failed to write audit log', err.message);
  }
}
