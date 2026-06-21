import cors from '@fastify/cors';
import {
  createTodoSchema,
  todoListSchema,
  todoSchema,
} from '@vue-fastify-starter/shared';
import { desc } from 'drizzle-orm';
import Fastify from 'fastify';

import { db } from './db/index.js';
import { todos } from './db/schema.js';

export function buildApp() {
  const app = Fastify({ logger: true });

  void app.register(cors, {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  });

  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/api/todos', async () => {
    const rows = await db.select().from(todos).orderBy(desc(todos.id));
    return todoListSchema.parse(rows);
  });

  app.post('/api/todos', async (request, reply) => {
    const parsed = createTodoSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        message: 'Invalid request body',
        issues: parsed.error.issues,
      });
    }

    const [created] = await db
      .insert(todos)
      .values({ title: parsed.data.title, createdAt: new Date().toISOString() })
      .returning();

    return reply.code(201).send(todoSchema.parse(created));
  });

  return app;
}
