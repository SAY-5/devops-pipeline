import { randomUUID } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const HEADER = 'x-request-id';

export interface RequestWithId extends Request {
  requestId: string;
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(HEADER);
  const id = typeof incoming === 'string' && incoming.length > 0 ? incoming : randomUUID();
  (req as RequestWithId).requestId = id;
  res.setHeader(HEADER, id);
  next();
}
