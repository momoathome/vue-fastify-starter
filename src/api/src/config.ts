import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().default('./data.db'),
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  /** Public URL of the API itself; used by better-auth for callbacks. */
  AUTH_URL: z.url().default('http://localhost:3000'),
  /** Signs session cookies. Must be set explicitly in production. */
  AUTH_SECRET: z.string().min(32),
  /**
   * Directory with the built frontend. When set, the API also serves the SPA,
   * so a single container needs no reverse proxy in front of it. Unset in dev,
   * where Vite serves the frontend and proxies `/api` here.
   */
  WEB_ROOT: z.string().optional(),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parses `process.env` and fails loudly at startup rather than at the first
 * request that happens to touch a missing value.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return parsed.data;
}
