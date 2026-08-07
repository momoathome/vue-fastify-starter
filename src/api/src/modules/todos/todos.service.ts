import type { CreateTodo, Todo, UpdateTodo } from '@vue-fastify-starter/shared';
import { and, desc, eq } from 'drizzle-orm';

import type { Database } from '../../db/index.js';
import { todos } from '../../db/schema.js';
import { NotFoundError } from '../../errors.js';

type TodoRow = typeof todos.$inferSelect;

/** Converts a database row into the wire format (timestamp -> ISO string). */
function toDto(row: TodoRow): Todo {
  return {
    id: row.id,
    title: row.title,
    completed: row.completed,
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * All queries are scoped by `userId` — ownership is enforced here rather than
 * in the route, so a new endpoint cannot forget it.
 */
export function createTodosService(db: Database) {
  return {
    async list(userId: string): Promise<Todo[]> {
      const rows = await db
        .select()
        .from(todos)
        .where(eq(todos.userId, userId))
        .orderBy(desc(todos.id));

      return rows.map(toDto);
    },

    async create(userId: string, input: CreateTodo): Promise<Todo> {
      const [created] = await db
        .insert(todos)
        .values({
          title: input.title,
          userId,
          createdAt: new Date(),
        })
        .returning();

      if (!created) {
        throw new Error('Insert returned no row');
      }

      return toDto(created);
    },

    async update(userId: string, id: number, input: UpdateTodo): Promise<Todo> {
      const [updated] = await db
        .update(todos)
        .set(input)
        .where(and(eq(todos.id, id), eq(todos.userId, userId)))
        .returning();

      if (!updated) {
        throw new NotFoundError(`Todo ${id} not found`);
      }

      return toDto(updated);
    },

    async remove(userId: string, id: number): Promise<void> {
      const [deleted] = await db
        .delete(todos)
        .where(and(eq(todos.id, id), eq(todos.userId, userId)))
        .returning({ id: todos.id });

      if (!deleted) {
        throw new NotFoundError(`Todo ${id} not found`);
      }
    },
  };
}

export type TodosService = ReturnType<typeof createTodosService>;
