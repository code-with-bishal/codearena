import type { NextFunction, Request, Response } from 'express';
import type { ZodSchema } from 'zod';

export function validate<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): Response | void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        error: details[0]?.message || 'Validation failed',
        details,
      });
    }
    req.body = result.data;
    return next();
  };
}
