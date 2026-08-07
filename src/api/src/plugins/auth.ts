import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';

import type { Auth } from '../auth.js';
import { UnauthorizedError } from '../errors.js';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    /** Populated by `requireAuth`; undefined on public routes. */
    user?: AuthenticatedUser;
  }

  interface FastifyInstance {
    /** preHandler that rejects unauthenticated requests with a 401. */
    requireAuth: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
  }
}

/**
 * Mounts better-auth's handler at `/api/auth/*` and exposes a `requireAuth`
 * preHandler that resolves the session cookie into `request.user`.
 */
export function authPlugin(auth: Auth): FastifyPluginAsync {
  const plugin: FastifyPluginAsync = async (app) => {
    app.decorate(
      'requireAuth',
      async (request: FastifyRequest): Promise<void> => {
        const session = await auth.api.getSession({
          headers: fromNodeHeaders(request.headers),
        });

        if (!session) {
          throw new UnauthorizedError();
        }

        request.user = {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
        };
      },
    );

    // better-auth owns its own request/response format, so this route opts out
    // of the shared Zod validation and serialisation.
    app.route({
      method: ['GET', 'POST'],
      url: '/api/auth/*',
      schema: { hide: true },
      async handler(request, reply) {
        const url = new URL(
          request.url,
          `http://${request.headers.host ?? 'localhost'}`,
        );

        const response = await auth.handler(
          new Request(url, {
            method: request.method,
            headers: fromNodeHeaders(request.headers),
            body: request.body ? JSON.stringify(request.body) : undefined,
          }),
        );

        reply.status(response.status);
        for (const [key, value] of response.headers) {
          // `set-cookie` may legitimately appear more than once.
          if (key.toLowerCase() === 'set-cookie') {
            reply.header('set-cookie', response.headers.getSetCookie());
          } else {
            reply.header(key, value);
          }
        }

        return reply.send(response.body ? await response.text() : null);
      },
    });
  };

  return fp(plugin, { name: 'auth' });
}
