import { MemoryTodoStore } from '../../src/store/memory';

describe('MemoryTodoStore', () => {
  let store: MemoryTodoStore;

  beforeEach(() => {
    store = new MemoryTodoStore();
  });

  it('starts empty', () => {
    expect(store.list()).toEqual([]);
  });

  it('creates a todo with generated id and timestamps', () => {
    const todo = store.create({ title: 'write tests', done: false });
    expect(todo.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(todo.title).toBe('write tests');
    expect(todo.done).toBe(false);
    expect(todo.createdAt).toEqual(todo.updatedAt);
  });

  it('lists todos sorted by createdAt', async () => {
    const a = store.create({ title: 'first', done: false });
    await new Promise((r) => setTimeout(r, 5));
    const b = store.create({ title: 'second', done: false });
    const ids = store.list().map((t) => t.id);
    expect(ids).toEqual([a.id, b.id]);
  });

  it('returns undefined for missing get', () => {
    expect(store.get('does-not-exist')).toBeUndefined();
  });

  it('returns the todo for an existing get', () => {
    const created = store.create({ title: 'fetch me', done: false });
    expect(store.get(created.id)).toEqual(created);
  });

  it('updates only the provided fields', async () => {
    const created = store.create({ title: 'old title', done: false });
    await new Promise((r) => setTimeout(r, 5));
    const updated = store.update(created.id, { done: true });
    expect(updated).toBeDefined();
    expect(updated?.title).toBe('old title');
    expect(updated?.done).toBe(true);
    expect(updated?.updatedAt).not.toBe(created.updatedAt);
  });

  it('updates the title independently', () => {
    const created = store.create({ title: 'old title', done: false });
    const updated = store.update(created.id, { title: 'new title' });
    expect(updated?.title).toBe('new title');
    expect(updated?.done).toBe(false);
  });

  it('returns undefined when updating a missing id', () => {
    expect(store.update('missing', { title: 'x' })).toBeUndefined();
  });

  it('deletes a todo and reports success', () => {
    const created = store.create({ title: 'delete me', done: false });
    expect(store.delete(created.id)).toBe(true);
    expect(store.get(created.id)).toBeUndefined();
  });

  it('reports false when deleting a missing id', () => {
    expect(store.delete('missing')).toBe(false);
  });

  it('clears all todos', () => {
    store.create({ title: 'a', done: false });
    store.create({ title: 'b', done: true });
    store.clear();
    expect(store.list()).toEqual([]);
  });
});
