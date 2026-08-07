import { z } from 'zod';

/**
 * Wire format for a todo. `createdAt` is an ISO-8601 string because JSON has no
 * date type — parsing it into a `Date` is the client's decision, not the DTO's.
 */
export const todoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  completed: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const createTodoSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

export const updateTodoSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    completed: z.boolean(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided',
  });

export const todoIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const todoListSchema = z.array(todoSchema);

export type Todo = z.infer<typeof todoSchema>;
export type CreateTodo = z.infer<typeof createTodoSchema>;
export type UpdateTodo = z.infer<typeof updateTodoSchema>;
