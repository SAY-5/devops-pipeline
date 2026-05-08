/// <reference types="cypress" />

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      apiCreateTodo(title: string): Chainable<{ id: string; title: string; done: boolean }>;
      apiDeleteTodo(id: string): Chainable<void>;
    }
  }
}

Cypress.Commands.add('apiCreateTodo', (title: string) => {
  return cy
    .request({
      method: 'POST',
      url: '/todos',
      body: { title },
    })
    .then((res) => {
      expect(res.status).to.eq(201);
      return res.body;
    });
});

Cypress.Commands.add('apiDeleteTodo', (id: string) => {
  cy.request('DELETE', `/todos/${id}`).then((res) => {
    expect(res.status).to.eq(204);
  });
});

export {};
