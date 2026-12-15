import type { NextFunction, Request, Response } from 'express';

export class AppError extends Error {
  statusCode: number;
  details: unknown;
  isOperational: boolean;

  constructor(message: string, statusCode = 500, details: unknown = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  const anyErr = err as {
    code?: string | number;
    detail?: string;
    constraint?: string;
    name?: string;
    statusCode?: number;
    message?: string;
  };

  // PostgreSQL unique violation (23505)
  if (anyErr?.code === '23505') {
    return res.status(409).json({
      error: anyErr.detail || 'Duplicate value violates unique constraint',
    });
  }

  // PostgreSQL invalid UUID or input syntax (22P02)
  if (anyErr?.code === '22P02') {
    return res.status(400).json({
      error: 'Invalid identifier format',
    });
  }

  if (anyErr?.name === 'JsonWebTokenError' || anyErr?.name === 'TokenExpiredError') {
    return res.status(401).json({
      error: 'Invalid or expired authentication token',
    });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(anyErr?.statusCode || 500).json({
    error: anyErr?.message || 'Internal server error',
  });
}
