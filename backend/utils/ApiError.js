export class ApiError extends Error {
  constructor(status, message, { code, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
  static badRequest(msg = 'Bad request', opts) { return new ApiError(400, msg, { code: 'BAD_REQUEST', ...opts }); }
  static unauthorized(msg = 'Authentication required', opts) { return new ApiError(401, msg, { code: 'UNAUTHORIZED', ...opts }); }
  static forbidden(msg = 'You do not have permission to perform this action', opts) { return new ApiError(403, msg, { code: 'FORBIDDEN', ...opts }); }
  static notFound(msg = 'Resource not found', opts) { return new ApiError(404, msg, { code: 'NOT_FOUND', ...opts }); }
  static conflict(msg = 'Conflict', opts) { return new ApiError(409, msg, { code: 'CONFLICT', ...opts }); }
  static unprocessable(msg = 'Request could not be processed', opts) { return new ApiError(422, msg, { code: 'UNPROCESSABLE', ...opts }); }
}
