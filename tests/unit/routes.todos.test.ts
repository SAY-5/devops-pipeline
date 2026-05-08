import request from 'supertest';
import { createApp } from '../../src/app';
import { MemoryTodoStore } from '../../src/store/memory';

function newApp() {
  const store = new MemoryTodoStore();
  return { app: createApp({ store }), store };
}

describe('todos routes', () => {
  it('GET /todos returns an empty list', async () => {
    const { app } = newApp();
    const res = await request(app).get('/todos');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ items: [] });
  });

  it('POST /todos creates a todo and returns 201', async () => {
    const { app } = newApp();
    const res = await request(app).post('/todos').send({ title: 'first' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('first');
    expect(res.body.done).toBe(false);
    expect(typeof res.body.id).toBe('string');
  });

  it('POST /todos with invalid body returns 422 with envelope', async () => {
    const { app } = newApp();
    const res = await request(app).post('/todos').send({ title: '' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('validation_error');
    expect(res.body.error.requestId).toBeDefined();
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('POST /todos missing body returns 422', async () => {
    const { app } = newApp();
    const res = await request(app).post('/todos').send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('validation_error');
  });

  it('GET /todos/:id returns 404 envelope when missing', async () => {
    const { app } = newApp();
    const res = await request(app).get('/todos/abc');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
    expect(res.body.error.message).toContain('todo abc');
  });

  it('GET /todos/:id returns the todo', async () => {
    const { app } = newApp();
    const created = await request(app).post('/todos').send({ title: 'hello' });
    const res = await request(app).get(`/todos/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  it('PUT /todos/:id updates done', async () => {
    const { app } = newApp();
    const created = await request(app).post('/todos').send({ title: 'a' });
    const res = await request(app).put(`/todos/${created.body.id}`).send({ done: true });
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(true);
    expect(res.body.title).toBe('a');
  });

  it('PUT /todos/:id with empty body returns 422', async () => {
    const { app } = newApp();
    const created = await request(app).post('/todos').send({ title: 'a' });
    const res = await request(app).put(`/todos/${created.body.id}`).send({});
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('validation_error');
  });

  it('PUT /todos/:id on missing id returns 404', async () => {
    const { app } = newApp();
    const res = await request(app).put('/todos/missing').send({ done: true });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('DELETE /todos/:id returns 204 on success', async () => {
    const { app } = newApp();
    const created = await request(app).post('/todos').send({ title: 'a' });
    const res = await request(app).delete(`/todos/${created.body.id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('DELETE /todos/:id returns 404 for missing', async () => {
    const { app } = newApp();
    const res = await request(app).delete('/todos/missing');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('not_found');
  });

  it('GET /healthz returns 200 ok', async () => {
    const { app } = newApp();
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('propagates incoming x-request-id header', async () => {
    const { app } = newApp();
    const res = await request(app).get('/todos').set('x-request-id', 'rid-xyz');
    expect(res.headers['x-request-id']).toBe('rid-xyz');
  });

  it('generates a request id when none is provided', async () => {
    const { app } = newApp();
    const res = await request(app).get('/todos');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('CRUD lifecycle leaves an empty list', async () => {
    const { app } = newApp();
    const created = await request(app).post('/todos').send({ title: 'temp' });
    await request(app).put(`/todos/${created.body.id}`).send({ done: true });
    await request(app).delete(`/todos/${created.body.id}`);
    const list = await request(app).get('/todos');
    expect(list.body.items).toEqual([]);
  });
});
