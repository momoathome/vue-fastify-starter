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

/**
 * Single exit point for every error leaving the API, so the frontend only ever
 * has to understand one response shape.
 */
export function registerErrorHandler(app: FastifyInstance): void {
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

  app.setNotFoundHandler((request, reply) =>
    reply
      .code(404)
      .send(
        errorBody(
          'NOT_FOUND',
          `Route ${request.method} ${request.url} not found`,
        ),
      ),
  );
}
