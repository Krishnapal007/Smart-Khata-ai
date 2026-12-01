import crypto from 'node:crypto';

/** Cryptographically secure 6-digit temporary password/PIN for customer login. */
export function generateTempPassword() {
  return String(crypto.randomInt(100000, 1000000));
}

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');
export const randomId = () => crypto.randomUUID();

/** Recursively drops keys that start with "$" or contain "." (NoSQL operator injection). */
export function sanitizeObject(obj) {
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  if (obj && typeof obj === 'object' && !(obj instanceof Date)) {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('$') || k.includes('.')) continue;
      out[k] = sanitizeObject(v);
    }
    return out;
  }
  return obj;
}

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
