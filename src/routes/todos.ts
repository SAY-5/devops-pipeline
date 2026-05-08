import { Router } from 'express';
import type { TodoStore } from '../store/memory';
import { TodoCreateSchema, TodoUpdateSchema } from '../lib/validate';
import { notFound } from '../lib/error';

export function todosRouter(store: TodoStore): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.status(200).json({ items: store.list() });
  });

  router.get('/:id', (req, res, next) => {
    const todo = store.get(req.params.id);
    if (!todo) {
      next(notFound('todo', req.params.id));
      return;
    }
    res.status(200).json(todo);
  });

  router.post('/', (req, res, next) => {
    try {
      const input = TodoCreateSchema.parse(req.body);
      const created = store.create({ title: input.title, done: input.done });
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put('/:id', (req, res, next) => {
    try {
      const input = TodoUpdateSchema.parse(req.body);
      const updated = store.update(req.params.id, input);
      if (!updated) {
        next(notFound('todo', req.params.id));
        return;
      }
      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', (req, res, next) => {
    const ok = store.delete(req.params.id);
    if (!ok) {
      next(notFound('todo', req.params.id));
      return;
    }
    res.status(204).send();
  });

  return router;
}
