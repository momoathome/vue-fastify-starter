import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import Fastify from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { buildApp } from '../src/app.js';
import { loadEnv } from '../src/config.js';
import { createDatabase, runMigrations } from '../src/db/index.js';
import { staticPlugin } from '../src/plugins/static.js';
import type { TestContext } from './helpers.js';
import { createTestApp } from './helpers.js';

const INDEX_HTML = '<!doctype html><title>shell</title><div id="app"></div>';
const PROJECT_ROOT = fileURLToPath(new URL('../../..', import.meta.url));

describe('frontend serving with WEB_ROOT', () => {
  let ctx: TestContext;
  let webRoot: string;

  beforeAll(async () => {
    webRoot = mkdtempSync(join(tmpdir(), 'web-root-'));
    writeFileSync(join(webRoot, 'index.html'), INDEX_HTML);
    ctx = await createTestApp({
      webRoot: relative(PROJECT_ROOT, webRoot),
    });
  });

  afterAll(async () => {
    await ctx.close();
    rmSync(webRoot, { recursive: true, force: true });
  });

  it('resolves WEB_ROOT from the repository root and rewrites deep links', async () => {
    const response = await ctx.app.inject({
      method: 'GET',
      url: '/login',
      headers: { accept: 'text/html' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain('id="app"');
    expect(response.headers['cache-control']).toBe('no-cache');
  });

  it('serves the SPA shell for HEAD requests', async () => {
    const response = await ctx.app.inject({
      method: 'HEAD',
      url: '/login',
      headers: { accept: 'text/html' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('');
  });

  it.each(['/api/nope', '/assets/missing.js', '/robots.txt'])(
    'keeps %s as a JSON 404',
    async (url) => {
      const response = await ctx.app.inject({ method: 'GET', url });

      expect(response.statusCode).toBe(404);
      expect(response.json().error.code).toBe('NOT_FOUND');
    },
  );

  it('does not rewrite non-GET requests', async () => {
    const response = await ctx.app.inject({ method: 'POST', url: '/login' });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe('NOT_FOUND');
  });
});

describe('WEB_ROOT validation', () => {
  it('fails fast when the directory has no index.html', async () => {
    const emptyRoot = mkdtempSync(join(tmpdir(), 'web-root-empty-'));
    const env = loadEnv({
      NODE_ENV: 'test',
      DATABASE_URL: ':memory:',
      AUTH_SECRET: 'test-secret-that-is-at-least-32-chars-long',
      LOG_LEVEL: 'silent',
      WEB_ROOT: emptyRoot,
    });
    const { db, close } = createDatabase(env.DATABASE_URL);
    runMigrations(db);

    try {
      await expect(buildApp({ env, db })).rejects.toThrow(/no index\.html/);
    } finally {
      close();
      rmSync(emptyRoot, { recursive: true, force: true });
    }
  });

  it.each([
    ['different origins', 'http://localhost:5173', true],
    [
      'the same origin with different paths',
      'http://localhost:3000/app',
      false,
    ],
  ])('handles %s', async (_case, webOrigin, shouldWarn) => {
    const root = mkdtempSync(join(tmpdir(), 'web-root-origin-'));
    writeFileSync(join(root, 'index.html'), INDEX_HTML);
    const app = Fastify({ logger: false }).withTypeProvider<ZodTypeProvider>();
    const warn = vi.fn();
    app.log.warn = warn as typeof app.log.warn;

    try {
      await app.register(
        staticPlugin(root, {
          webOrigin,
          authUrl: 'http://localhost:3000/api',
        }),
      );
      await app.ready();

      if (shouldWarn) {
        expect(warn).toHaveBeenCalledWith(
          expect.objectContaining({ webOrigin }),
          expect.any(String),
        );
      } else {
        expect(warn).not.toHaveBeenCalled();
      }
    } finally {
      await app.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
