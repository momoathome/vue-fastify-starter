import type { ErrorResponse } from '@vue-fastify-starter/shared';
import type { FastifyError, FastifyInstance } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from 'fastify-type-provider-zod';

import { AppError } from '../errors.js';

function errorBody(
  code: string,
  message: string,
  issues?: ErrorResponse['error']['issues'],
): ErrorResponse {
  return { error: { code, message, ...(issues ? { issues } : {}) } };
}

/** Add new top-level API or static groups here so their 404s stay JSON 404s. */
const NON_SPA_PREFIXES = ['/api', '/assets', '/docs', '/health'];

function isNonSpaPath(url: string): boolean {
  const path = url.split('?')[0] ?? url;
  return NON_SPA_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );
}

export interface ErrorHandlerOptions {
  /**
   * Set when the API also serves the frontend: unmatched SPA GET and HEAD
   * requests then render the shell so history-mode deep links work.
   */
  spaFallback?: boolean;
}

/**
 * Single exit point for every error leaving the API, so the frontend only ever
 * has to understand one response shape.
 */
export function registerErrorHandler(
  app: FastifyInstance,
  { spaFallback = false }: ErrorHandlerOptions = {},
): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const issues = error.validation.map((entry) => {
        const zodIssue = entry.params.issue as
          { path?: PropertyKey[]; message?: string } | undefined;

        return {
          path:
            zodIssue?.path?.join('.') ?? entry.instancePath.replace(/^\//, ''),
          message: zodIssue?.message ?? entry.message ?? 'Invalid value',
        };
      });

      return reply
        .code(400)
        .send(
          errorBody('VALIDATION_ERROR', 'Request validation failed', issues),
        );
    }

    // A response failing its own schema is a server bug, never the client's fault.
    if (isResponseSerializationError(error)) {
      request.log.error(
        { err: error, url: request.url },
        'Response serialization failed',
      );
      return reply
        .code(500)
        .send(errorBody('INTERNAL_SERVER_ERROR', 'Internal server error'));
    }

    if (error instanceof AppError) {
      return reply
        .code(error.statusCode)
        .send(errorBody(error.code, error.message));
    }

    const statusCode = error.statusCode ?? 500;

    if (statusCode < 500) {
      return reply
        .code(statusCode)
        .send(errorBody(error.code ?? 'BAD_REQUEST', error.message));
    }

    request.log.error({ err: error, url: request.url }, 'Unhandled error');

    return reply
      .code(500)
      .send(errorBody('INTERNAL_SERVER_ERROR', 'Internal server error'));
  });

  app.setNotFoundHandler((request, reply) => {
    if (
      spaFallback &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      request.headers.accept?.includes('text/html') &&
      !isNonSpaPath(request.url)
    ) {
      // Assets are hashed and cacheable, but the shell must be revalidated so a
      // deploy does not leave clients on a stale bundle reference.
      return reply
        .sendFile('index.html', { cacheControl: false })
        .header('cache-control', 'no-cache');
    }

    return reply
      .code(404)
      .send(
        errorBody(
          'NOT_FOUND',
          `Route ${request.method} ${request.url} not found`,
        ),
      );
  });
}
