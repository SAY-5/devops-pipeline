import { TodoCreateSchema, TodoUpdateSchema } from '../../src/lib/validate';

describe('TodoCreateSchema', () => {
  it('accepts a minimal payload and defaults done=false', () => {
    const parsed = TodoCreateSchema.parse({ title: 'hello' });
    expect(parsed).toEqual({ title: 'hello', done: false });
  });

  it('accepts a full payload', () => {
    const parsed = TodoCreateSchema.parse({ title: 'finish', done: true });
    expect(parsed).toEqual({ title: 'finish', done: true });
  });

  it('trims surrounding whitespace on title', () => {
    const parsed = TodoCreateSchema.parse({ title: '   hi   ' });
    expect(parsed.title).toBe('hi');
  });

  it('rejects an empty title', () => {
    expect(() => TodoCreateSchema.parse({ title: '' })).toThrow();
  });

  it('rejects a whitespace-only title', () => {
    expect(() => TodoCreateSchema.parse({ title: '   ' })).toThrow();
  });

  it('rejects a title longer than 200 chars', () => {
    expect(() => TodoCreateSchema.parse({ title: 'x'.repeat(201) })).toThrow();
  });

  it('rejects non-boolean done', () => {
    expect(() => TodoCreateSchema.parse({ title: 'x', done: 'yes' })).toThrow();
  });

  it('rejects missing title', () => {
    expect(() => TodoCreateSchema.parse({ done: true })).toThrow();
  });
});

describe('TodoUpdateSchema', () => {
  it('accepts a partial update with title only', () => {
    expect(TodoUpdateSchema.parse({ title: 'new' })).toEqual({ title: 'new' });
  });

  it('accepts a partial update with done only', () => {
    expect(TodoUpdateSchema.parse({ done: true })).toEqual({ done: true });
  });

  it('accepts a full update', () => {
    expect(TodoUpdateSchema.parse({ title: 'a', done: false })).toEqual({
      title: 'a',
      done: false,
    });
  });

  it('rejects an empty body', () => {
    expect(() => TodoUpdateSchema.parse({})).toThrow();
  });

  it('rejects an empty title', () => {
    expect(() => TodoUpdateSchema.parse({ title: '' })).toThrow();
  });

  it('rejects an oversized title', () => {
    expect(() => TodoUpdateSchema.parse({ title: 'x'.repeat(201) })).toThrow();
  });
});
