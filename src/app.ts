import express, { type Express } from 'express';
import { requestIdMiddleware } from './lib/requestId';
import { errorHandler } from './lib/error';
import { todosRouter } from './routes/todos';
import { MemoryTodoStore, type TodoStore } from './store/memory';

export interface AppOptions {
  store?: TodoStore;
}

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const store = options.store ?? new MemoryTodoStore();

  app.use(express.json({ limit: '64kb' }));
  app.use(requestIdMiddleware);

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/todos', todosRouter(store));

  app.use(errorHandler);

  return app;
}
