import { sanitizeObject } from '../utils/security.js';

/** Strips MongoDB operator keys ($where, $ne, ...) and dotted keys from body, query and params. */
export const sanitizeInput = (req, _res, next) => {
  if (req.body) req.body = sanitizeObject(req.body);
  if (req.params) req.params = sanitizeObject(req.params);
  if (req.query) {
    const clean = sanitizeObject({ ...req.query });
    // req.query may be a getter (Express 5); redefine it safely.
    Object.defineProperty(req, 'query', { value: clean, writable: true, configurable: true, enumerable: true });
  }
  next();
};
