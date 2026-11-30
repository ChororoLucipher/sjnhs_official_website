export class AppError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export const badRequest = (message, extra) => new AppError(400, 'BAD_REQUEST', message, extra)
export const unauthorized = (message = 'Please log in.') => new AppError(401, 'UNAUTHORIZED', message)
export const forbidden = (message = 'You do not have access to this.') => new AppError(403, 'FORBIDDEN', message)
export const notFound = (message = 'Not found.') => new AppError(404, 'NOT_FOUND', message)
export const conflict = (message, extra) => new AppError(409, 'CONFLICT', message, extra)
