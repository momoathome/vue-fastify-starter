import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { TestContext } from './helpers.js';
import { createTestApp } from './helpers.js';

describe('system routes', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  it('reports health', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json().status).toBe('ok');
  });

  it('returns the shared error envelope for unknown routes', async () => {
    const response = await ctx.app.inject({ method: 'GET', url: '/nope' });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });

  it('serves an OpenAPI document covering the todo routes', async () => {
    const document = ctx.app.swagger();

    expect(document.paths?.['/api/todos']).toBeDefined();
    expect(document.paths?.['/api/todos/{id}']).toBeDefined();
  });
});
