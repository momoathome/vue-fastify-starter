import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import { createAuth } from './auth.js';
import type { Env } from './config.js';
import type { Database } from './db/index.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { todosRoutes } from './modules/todos/todos.routes.js';
import { authPlugin } from './plugins/auth.js';
import { registerErrorHandler } from './plugins/error-handler.js';
import { staticPlugin } from './plugins/static.js';
import type { FastifyZodInstance } from './types.js';

export interface BuildAppOptions {
  env: Env;
  db: Database;
}

/**
 * Composes the application without listening on a port, so tests can drive it
 * through `app.inject()`.
 */
export async function buildApp({
  env,
  db,
}: BuildAppOptions): Promise<FastifyZodInstance> {
  const app = Fastify({
    logger: { level: env.LOG_LEVEL },
  }).withTypeProvider<ZodTypeProvider>();

  // Route schemas are Zod, both for validation and for serialisation.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerErrorHandler(app, { spaFallback: Boolean(env.WEB_ROOT) });

  app.decorate('db', db);

  await app.register(cors, {
    origin: env.WEB_ORIGIN,
    credentials: true,
  });
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Vue Fastify Starter API',
        version: '1.0.0',
      },
    },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: '/docs' });

  await app.register(authPlugin(createAuth(db, env)));

  await app.register(healthRoutes);
  await app.register(todosRoutes);

  // Last, so the API routes above always win over a file of the same name.
  if (env.WEB_ROOT) {
    await app.register(
      staticPlugin(env.WEB_ROOT, {
        webOrigin: env.WEB_ORIGIN,
        authUrl: env.AUTH_URL,
      }),
    );
  }

  return app;
}
