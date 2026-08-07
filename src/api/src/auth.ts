import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import type { Env } from './config.js';
import type { Database } from './db/index.js';
import * as schema from './db/schema.js';

export type Auth = ReturnType<typeof createAuth>;

export function createAuth(db: Database, env: Env) {
  return betterAuth({
    secret: env.AUTH_SECRET,
    baseURL: env.AUTH_URL,
    basePath: '/api/auth',
    database: drizzleAdapter(db, { provider: 'sqlite', schema }),
    emailAndPassword: {
      enabled: true,
      // A starter has no mail transport wired up; enable this once it does.
      requireEmailVerification: false,
    },
    trustedOrigins: [env.WEB_ORIGIN],
    advanced: {
      defaultCookieAttributes: {
        sameSite: 'lax',
        secure: env.NODE_ENV === 'production',
      },
    },
  });
}
