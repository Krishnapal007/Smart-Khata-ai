import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

/** validate({ body, query, params }) – replaces each part with the parsed (coerced, stripped) value. */
export const validate = (schemas) => (req, _res, next) => {
  try {
    for (const key of ['params', 'query', 'body']) {
      if (schemas[key]) {
        const parsed = schemas[key].parse(req[key] ?? {});
        if (key === 'query') {
          // Express 5 makes req.query read-only; keep a validated copy that works in both.
          Object.defineProperty(req, 'validatedQuery', { value: parsed, configurable: true });
          req.query = parsed;
        } else {
          req[key] = parsed;
        }
      }
    }
    next();
  } catch (err) {
    if (err instanceof ZodError) return next(err);
    next(err);
  }
};

export const formatZodError = (err) =>
  err.issues.map((i) => ({ field: i.path.join('.') || 'body', message: i.message }));

export { ApiError };
