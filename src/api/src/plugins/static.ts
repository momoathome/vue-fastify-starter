import { existsSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import fastifyStatic from '@fastify/static';
import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';

const projectRoot = fileURLToPath(new URL('../../../..', import.meta.url));

/**
 * Serves the built frontend from `WEB_ROOT`, so a single container needs no
 * reverse proxy in front of it. The history-mode fallback to `index.html` lives
 * in the shared not-found handler, which only rewrites SPA GET/HEAD requests.
 */
export function staticPlugin(
  webRoot: string,
  { webOrigin, authUrl }: { webOrigin: string; authUrl: string },
): FastifyPluginAsync {
  const plugin: FastifyPluginAsync = async (app) => {
    const root = isAbsolute(webRoot) ? webRoot : resolve(projectRoot, webRoot);

    if (!existsSync(resolve(root, 'index.html'))) {
      throw new Error(
        `WEB_ROOT is set to "${webRoot}" but no index.html was found in ${root}. ` +
          'Run "npm run build" first, or leave WEB_ROOT unset to serve the API only.',
      );
    }

    // Serving the SPA here means it is same-origin with the API. A WEB_ORIGIN
    // left pointing at the Vite dev server would make better-auth reject every
    // login with INVALID_ORIGIN, which is otherwise only visible at runtime.
    if (new URL(webOrigin).origin !== new URL(authUrl).origin) {
      app.log.warn(
        { webOrigin, authUrl },
        'WEB_ROOT is set, so the frontend is served from AUTH_URL, but WEB_ORIGIN differs — logins will fail with INVALID_ORIGIN unless this is intended.',
      );
    }

    // `wildcard: false` leaves unmatched paths to the not-found handler.
    await app.register(fastifyStatic, { root, wildcard: false });
  };

  return fp(plugin, { name: 'static' });
}
