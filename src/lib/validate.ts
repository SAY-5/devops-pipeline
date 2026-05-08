import { z } from 'zod';

export const TodoCreateSchema = z.object({
  title: z.string().trim().min(1, 'title must not be empty').max(200, 'title too long'),
  done: z.boolean().optional().default(false),
});

export const TodoUpdateSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    done: z.boolean().optional(),
  })
  .refine((v) => v.title !== undefined || v.done !== undefined, {
    message: 'at least one of title or done must be provided',
  });

export type TodoCreateInput = z.infer<typeof TodoCreateSchema>;
export type TodoUpdateInput = z.infer<typeof TodoUpdateSchema>;
