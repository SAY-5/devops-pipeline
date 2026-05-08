import { randomUUID } from 'node:crypto';

export interface Todo {
  id: string;
  title: string;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TodoStore {
  list(): Todo[];
  get(id: string): Todo | undefined;
  create(input: { title: string; done: boolean }): Todo;
  update(id: string, patch: { title?: string; done?: boolean }): Todo | undefined;
  delete(id: string): boolean;
  clear(): void;
}

export class MemoryTodoStore implements TodoStore {
  private readonly items = new Map<string, Todo>();

  list(): Todo[] {
    return Array.from(this.items.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  get(id: string): Todo | undefined {
    return this.items.get(id);
  }

  create(input: { title: string; done: boolean }): Todo {
    const now = new Date().toISOString();
    const todo: Todo = {
      id: randomUUID(),
      title: input.title,
      done: input.done,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(todo.id, todo);
    return todo;
  }

  update(id: string, patch: { title?: string; done?: boolean }): Todo | undefined {
    const existing = this.items.get(id);
    if (!existing) {
      return undefined;
    }
    const updated: Todo = {
      ...existing,
      title: patch.title ?? existing.title,
      done: patch.done ?? existing.done,
      updatedAt: new Date().toISOString(),
    };
    this.items.set(id, updated);
    return updated;
  }

  delete(id: string): boolean {
    return this.items.delete(id);
  }

  clear(): void {
    this.items.clear();
  }
}
