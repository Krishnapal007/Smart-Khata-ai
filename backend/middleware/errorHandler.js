import { ZodError } from 'zod';
import mongoose from 'mongoose';
import multer from 'multer';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { formatZodError } from './validate.js';

export const notFound = (req, _res, next) => next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let status = 500;
  let message = 'Something went wrong on our side. Please try again.';
  let code = 'SERVER_ERROR';
  let errors;

  if (err instanceof ApiError) {
    ({ status, message, code } = err);
    code = err.code || code;
    errors = err.details;
  } else if (err instanceof ZodError) {
    status = 400; code = 'VALIDATION_ERROR';
    errors = formatZodError(err);
    message = errors[0]?.message ? `Validation failed: ${errors[0].message}` : 'Validation failed';
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400; code = 'VALIDATION_ERROR';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = `Validation failed: ${errors[0]?.message}`;
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400; code = 'INVALID_ID'; message = 'Invalid identifier supplied';
  } else if (err?.code === 11000) {
    status = 409; code = 'DUPLICATE';
    const field = Object.keys(err.keyPattern || err.keyValue || {}).find((k) => k !== 'shopId') || 'value';
    message = `A record with this ${field} already exists`;
  } else if (err instanceof multer.MulterError) {
    status = 400; code = 'UPLOAD_ERROR';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 2 MB)' : 'File upload failed';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400; code = 'INVALID_JSON'; message = 'Request body contains invalid JSON';
  } else if (err?.type === 'entity.too.large') {
    status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'Request body is too large';
  }

  if (status >= 500 && !config.isTest) {
    // Log the full error server-side only; never leak stack traces to clients.
    console.error(`[error] ${req.method} ${req.originalUrl}`, err);
  }

  res.status(status).json({ success: false, message, code, ...(errors ? { errors } : {}) });
};
