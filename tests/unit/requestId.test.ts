import express from 'express';
import request from 'supertest';
import { requestIdMiddleware, type RequestWithId } from '../../src/lib/requestId';

function probeApp() {
  const app = express();
  app.use(requestIdMiddleware);
  app.get('/probe', (req, res) => {
    res.status(200).json({ id: (req as RequestWithId).requestId });
  });
  return app;
}

describe('requestIdMiddleware', () => {
  it('generates a UUID-shaped id on requests with no header', async () => {
    const res = await request(probeApp()).get('/probe');
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.headers['x-request-id']).toBe(res.body.id);
  });

  it('preserves an incoming x-request-id', async () => {
    const res = await request(probeApp()).get('/probe').set('x-request-id', 'caller-123');
    expect(res.body.id).toBe('caller-123');
    expect(res.headers['x-request-id']).toBe('caller-123');
  });

  it('falls back to generated id when header is empty string', async () => {
    const res = await request(probeApp()).get('/probe').set('x-request-id', '');
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
