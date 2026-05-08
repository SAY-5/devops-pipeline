import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export interface ErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export class HttpError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const notFound = (resource: string, id: string): HttpError =>
  new HttpError(404, 'not_found', `${resource} ${id} not found`);

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  const requestId = (req as Request & { requestId?: string }).requestId;

  if (err instanceof ZodError) {
    const envelope: ErrorEnvelope = {
      error: {
        code: 'validation_error',
        message: 'Request body failed schema validation.',
        details: err.errors,
        requestId,
      },
    };
    res.status(422).json(envelope);
    return;
  }

  if (err instanceof HttpError) {
    const envelope: ErrorEnvelope = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        requestId,
      },
    };
    res.status(err.status).json(envelope);
    return;
  }

  const envelope: ErrorEnvelope = {
    error: {
      code: 'internal_error',
      message: 'An unexpected error occurred.',
      requestId,
    },
  };
  res.status(500).json(envelope);
}
