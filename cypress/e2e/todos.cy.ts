/// <reference types="cypress" />

interface TodoLike {
  id: unknown;
  title: unknown;
  done: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

function isTodoShape(x: unknown): x is TodoLike {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.title === 'string' &&
    typeof o.done === 'boolean' &&
    typeof o.createdAt === 'string' &&
    typeof o.updatedAt === 'string'
  );
}

interface ErrorEnvelopeLike {
  error: { code: unknown; message: unknown };
}

function isErrorEnvelope(x: unknown): x is ErrorEnvelopeLike {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  if (typeof o.error !== 'object' || o.error === null) return false;
  const e = o.error as Record<string, unknown>;
  return typeof e.code === 'string' && typeof e.message === 'string';
}

describe('todos CRUD lifecycle', () => {
  it('healthz responds with 200 and ok status', () => {
    cy.request('/healthz').then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.deep.eq({ status: 'ok' });
    });
  });

  it('lists todos', () => {
    cy.request('/todos').then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.property('items');
      expect(res.body.items).to.be.an('array');
    });
  });

  it('creates, reads, updates, and deletes a todo', () => {
    let id: string;

    cy.request({
      method: 'POST',
      url: '/todos',
      body: { title: 'cypress lifecycle' },
    }).then((res) => {
      expect(res.status).to.eq(201);
      expect(isTodoShape(res.body)).to.eq(true);
      expect(res.body.title).to.eq('cypress lifecycle');
      expect(res.body.done).to.eq(false);
      id = res.body.id;
    });

    cy.then(() => {
      cy.request(`/todos/${id}`).then((res) => {
        expect(res.status).to.eq(200);
        expect(isTodoShape(res.body)).to.eq(true);
      });
    });

    cy.then(() => {
      cy.request({
        method: 'PUT',
        url: `/todos/${id}`,
        body: { done: true },
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body.done).to.eq(true);
      });
    });

    cy.then(() => {
      cy.request({ method: 'DELETE', url: `/todos/${id}` }).then((res) => {
        expect(res.status).to.eq(204);
      });
    });

    cy.then(() => {
      cy.request({ url: `/todos/${id}`, failOnStatusCode: false }).then((res) => {
        expect(res.status).to.eq(404);
        expect(isErrorEnvelope(res.body)).to.eq(true);
      });
    });
  });

  it('rejects an empty title with 422 validation envelope', () => {
    cy.request({
      method: 'POST',
      url: '/todos',
      body: { title: '' },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(422);
      expect(isErrorEnvelope(res.body)).to.eq(true);
      expect(res.body.error.code).to.eq('validation_error');
    });
  });

  it('rejects PUT with empty body', () => {
    cy.apiCreateTodo('temp').then((todo) => {
      cy.request({
        method: 'PUT',
        url: `/todos/${todo.id}`,
        body: {},
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status).to.eq(422);
        expect(isErrorEnvelope(res.body)).to.eq(true);
      });
      cy.apiDeleteTodo(todo.id);
    });
  });

  it('echoes a caller-supplied x-request-id', () => {
    cy.request({
      method: 'GET',
      url: '/todos',
      headers: { 'x-request-id': 'cypress-rid-1' },
    }).then((res) => {
      expect(res.headers['x-request-id']).to.eq('cypress-rid-1');
    });
  });
});
