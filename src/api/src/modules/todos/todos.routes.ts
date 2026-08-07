import {
  createTodoSchema,
  errorResponseSchema,
  todoIdParamsSchema,
  todoListSchema,
  todoSchema,
  updateTodoSchema,
} from '@vue-fastify-starter/shared';
import { z } from 'zod';

import { UnauthorizedError } from '../../errors.js';
import type { FastifyZodInstance } from '../../types.js';
import { createTodosService } from './todos.service.js';

/**
 * `request.user` is guaranteed by the `requireAuth` preHandler, but TypeScript
 * cannot know that — this narrows it in one place instead of at every handler.
 */
function requireUser(user: { id: string } | undefined): string {
  if (!user) {
    throw new UnauthorizedError();
  }
  return user.id;
}

export async function todosRoutes(app: FastifyZodInstance): Promise<void> {
  const service = createTodosService(app.db);

  // Applies to every route in this plugin scope.
  app.addHook('preHandler', app.requireAuth);

  app.get(
    '/api/todos',
    {
      schema: {
        summary: "List the current user's todos",
        tags: ['todos'],
        response: {
          200: todoListSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request) => service.list(requireUser(request.user)),
  );

  app.post(
    '/api/todos',
    {
      schema: {
        summary: 'Create a todo',
        tags: ['todos'],
        body: createTodoSchema,
        response: {
          201: todoSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const todo = await service.create(
        requireUser(request.user),
        request.body,
      );
      return reply.code(201).send(todo);
    },
  );

  app.patch(
    '/api/todos/:id',
    {
      schema: {
        summary: 'Update a todo',
        tags: ['todos'],
        params: todoIdParamsSchema,
        body: updateTodoSchema,
        response: {
          200: todoSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request) =>
      service.update(
        requireUser(request.user),
        request.params.id,
        request.body,
      ),
  );

  app.delete(
    '/api/todos/:id',
    {
      schema: {
        summary: 'Delete a todo',
        tags: ['todos'],
        params: todoIdParamsSchema,
        response: {
          204: z.null(),
          401: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await service.remove(requireUser(request.user), request.params.id);
      return reply.code(204).send(null);
    },
  );
}
