import { buildApp } from '../src/app.js';
import { loadEnv } from '../src/config.js';
import { createDatabase, runMigrations } from '../src/db/index.js';
import type { FastifyZodInstance } from '../src/types.js';

export interface TestContext {
  app: FastifyZodInstance;
  close: () => Promise<void>;
}

export interface CreateTestAppOptions {
  /** Serve a built frontend from this directory, as production does. */
  webRoot?: string;
}

/**
 * Builds an app backed by a fresh in-memory database, so each test file is
 * fully isolated and nothing touches the developer's `data.db`.
 */
export async function createTestApp({
  webRoot,
}: CreateTestAppOptions = {}): Promise<TestContext> {
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: ':memory:',
    AUTH_SECRET: 'test-secret-that-is-at-least-32-chars-long',
    LOG_LEVEL: 'silent',
    // Same-origin, as when the API serves the frontend itself.
    ...(webRoot
      ? { WEB_ROOT: webRoot, WEB_ORIGIN: 'http://localhost:3000' }
      : {}),
  });

  const { db, close } = createDatabase(env.DATABASE_URL);
  runMigrations(db);

  const app = await buildApp({ env, db });
  await app.ready();

  return {
    app,
    close: async () => {
      await app.close();
      close();
    },
  };
}

export interface TestUser {
  cookie: string;
  email: string;
}

let userCounter = 0;

/**
 * Registers a user through the real auth endpoint and returns the session
 * cookie, so protected routes are exercised the same way a browser would.
 */
export async function signUpTestUser(
  app: FastifyZodInstance,
): Promise<TestUser> {
  userCounter += 1;
  const email = `user${userCounter}@example.com`;

  const response = await app.inject({
    method: 'POST',
    url: '/api/auth/sign-up/email',
    payload: {
      name: `Test User ${userCounter}`,
      email,
      password: 'sup3r-secret-password',
    },
  });

  if (response.statusCode !== 200) {
    throw new Error(
      `Sign-up failed (${response.statusCode}): ${response.body}`,
    );
  }

  const setCookie = response.headers['set-cookie'];
  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie];
  const cookie = cookies
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.split(';')[0])
    .join('; ');

  if (!cookie) {
    throw new Error('Sign-up returned no session cookie');
  }

  return { cookie, email };
}
