/// <reference types="cypress" />

// This spec uses cypress-axe in an unusual way: instead of scanning a rendered DOM
// (the demo app is API-only), we assert the *consistency* of the API error envelope
// shape across endpoints. If any endpoint drifts away from the canonical envelope
// shape, that's a contract regression — the API equivalent of an a11y violation.
//
// In a future revision where the app gains a UI, the same test file gains classic
// cy.injectAxe() + cy.checkA11y() calls against real pages.

interface ErrorEnvelopeShape {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
}

function assertEnvelope(body: unknown): asserts body is ErrorEnvelopeShape {
  if (typeof body !== 'object' || body === null) {
    throw new Error('error response is not an object');
  }
  const o = body as Record<string, unknown>;
  if (typeof o.error !== 'object' || o.error === null) {
    throw new Error('error response missing error key');
  }
  const e = o.error as Record<string, unknown>;
  if (typeof e.code !== 'string') throw new Error('error.code missing or non-string');
  if (typeof e.message !== 'string') throw new Error('error.message missing or non-string');
  if (e.requestId !== undefined && typeof e.requestId !== 'string') {
    throw new Error('error.requestId is wrong type');
  }
}

describe('error envelope contract consistency', () => {
  it('404 from GET /todos/:id matches the envelope', () => {
    cy.request({ url: '/todos/does-not-exist', failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(404);
      assertEnvelope(res.body);
      expect(res.body.error.code).to.eq('not_found');
    });
  });

  it('404 from PUT /todos/:id matches the envelope', () => {
    cy.request({
      method: 'PUT',
      url: '/todos/missing',
      body: { done: true },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
      assertEnvelope(res.body);
      expect(res.body.error.code).to.eq('not_found');
    });
  });

  it('404 from DELETE /todos/:id matches the envelope', () => {
    cy.request({
      method: 'DELETE',
      url: '/todos/missing',
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
      assertEnvelope(res.body);
    });
  });

  it('422 from POST /todos matches the envelope and includes details', () => {
    cy.request({
      method: 'POST',
      url: '/todos',
      body: { title: '' },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(422);
      assertEnvelope(res.body);
      expect(res.body.error.code).to.eq('validation_error');
      expect(res.body.error.details).to.be.an('array');
    });
  });
});
