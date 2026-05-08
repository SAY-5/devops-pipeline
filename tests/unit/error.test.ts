import express from 'express';
import request from 'supertest';
import { errorHandler, HttpError, notFound } from '../../src/lib/error';
import { requestIdMiddleware } from '../../src/lib/requestId';

function appThatThrows(err: Error) {
  const app = express();
  app.use(requestIdMiddleware);
  app.get('/boom', (_req, _res, next) => next(err));
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  it('returns the configured status and code for HttpError', async () => {
    const app = appThatThrows(new HttpError(418, 'teapot', 'short and stout'));
    const res = await request(app).get('/boom');
    expect(res.status).toBe(418);
    expect(res.body.error.code).toBe('teapot');
    expect(res.body.error.message).toBe('short and stout');
    expect(res.body.error.requestId).toBeDefined();
  });

  it('includes details on HttpError when provided', async () => {
    const app = appThatThrows(new HttpError(409, 'conflict', 'taken', { field: 'email' }));
    const res = await request(app).get('/boom');
    expect(res.body.error.details).toEqual({ field: 'email' });
  });

  it('falls back to 500 internal_error for unknown errors', async () => {
    const app = appThatThrows(new Error('kaboom'));
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('internal_error');
  });

  it('notFound helper produces a 404 HttpError', () => {
    const err = notFound('widget', 'abc');
    expect(err.status).toBe(404);
    expect(err.code).toBe('not_found');
    expect(err.message).toContain('widget abc');
  });
});
