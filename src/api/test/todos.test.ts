import { todoListSchema, todoSchema } from '@vue-fastify-starter/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { TestContext, TestUser } from './helpers.js';
import { createTestApp, signUpTestUser } from './helpers.js';

describe('todos', () => {
  let ctx: TestContext;
  let alice: TestUser;

  beforeAll(async () => {
    ctx = await createTestApp();
    alice = await signUpTestUser(ctx.app);
  });

  afterAll(async () => {
    await ctx.close();
  });

  async function createTodo(cookie: string, title: string) {
    return ctx.app.inject({
      method: 'POST',
      url: '/api/todos',
      headers: { cookie },
      payload: { title },
    });
  }

  it('rejects unauthenticated access', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/api/todos' });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHORIZED');
  });

  it('creates a todo and returns it in the wire format', async () => {
    const response = await createTodo(alice.cookie, 'Write tests');

    expect(response.statusCode).toBe(201);
    // The DTO must survive its own schema — this is what caught the
    // createdAt type mismatch that used to 500 on every read.
    const todo = todoSchema.parse(response.json());
    expect(todo.title).toBe('Write tests');
    expect(todo.completed).toBe(false);
  });

  it("lists only the requesting user's todos", async () => {
    const bob = await signUpTestUser(ctx.app);
    await createTodo(bob.cookie, 'Bob private todo');

    const response = await ctx.app.inject({
      method: 'GET',
      url: '/api/todos',
      headers: { cookie: alice.cookie },
    });

    expect(response.statusCode).toBe(200);
    const todos = todoListSchema.parse(response.json());
    expect(todos.every((todo) => todo.title !== 'Bob private todo')).toBe(true);
  });

  it('rejects an empty title with a structured validation error', async () => {
    const response = await createTodo(alice.cookie, '   ');

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.issues.length).toBeGreaterThan(0);
  });

  it('updates a todo', async () => {
    const created = await createTodo(alice.cookie, 'Toggle me');
    const { id } = todoSchema.parse(created.json());

    const response = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/todos/${id}`,
      headers: { cookie: alice.cookie },
      payload: { completed: true },
    });

    expect(response.statusCode).toBe(200);
    expect(todoSchema.parse(response.json()).completed).toBe(true);
  });

  it("cannot update another user's todo", async () => {
    const bob = await signUpTestUser(ctx.app);
    const created = await createTodo(bob.cookie, 'Bob todo');
    const { id } = todoSchema.parse(created.json());

    const response = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/todos/${id}`,
      headers: { cookie: alice.cookie },
      payload: { completed: true },
    });

    // Ownership is enforced in the query, so a foreign id is indistinguishable
    // from a missing one.
    expect(response.statusCode).toBe(404);
  });

  it('deletes a todo', async () => {
    const created = await createTodo(alice.cookie, 'Delete me');
    const { id } = todoSchema.parse(created.json());

    const deleted = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/todos/${id}`,
      headers: { cookie: alice.cookie },
    });
    expect(deleted.statusCode).toBe(204);

    const again = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/todos/${id}`,
      headers: { cookie: alice.cookie },
    });
    expect(again.statusCode).toBe(404);
  });
});
