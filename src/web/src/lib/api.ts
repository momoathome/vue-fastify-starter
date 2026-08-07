import type {
  CreateTodo,
  ErrorResponse,
  Todo,
  UpdateTodo,
} from '@vue-fastify-starter/shared';
import { todoListSchema, todoSchema } from '@vue-fastify-starter/shared';
import type { ZodType } from 'zod';

/** Mirrors the API's error envelope so callers can branch on `code`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly issues: NonNullable<ErrorResponse['error']['issues']>;

  constructor(
    status: number,
    code: string,
    message: string,
    issues: NonNullable<ErrorResponse['error']['issues']> = [],
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

async function request<T>(
  path: string,
  schema: ZodType<T>,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(path, {
    // Session lives in a cookie; it must travel with every call.
    credentials: 'include',
    headers:
      init.body === undefined
        ? init.headers
        : { 'Content-Type': 'application/json', ...init.headers },
    ...init,
  });

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (response.status === 204) {
    return schema.parse(null);
  }

  return schema.parse(await response.json());
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ErrorResponse;
    return new ApiError(
      response.status,
      body.error.code,
      body.error.message,
      body.error.issues,
    );
  } catch {
    return new ApiError(response.status, 'UNKNOWN', `HTTP ${response.status}`);
  }
}

export const api = {
  todos: {
    list: (): Promise<Todo[]> => request('/api/todos', todoListSchema),

    create: (input: CreateTodo): Promise<Todo> =>
      request('/api/todos', todoSchema, {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    update: (id: number, input: UpdateTodo): Promise<Todo> =>
      request(`/api/todos/${id}`, todoSchema, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    remove: (id: number): Promise<void> => {
      return fetch(`/api/todos/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      }).then(async (response) => {
        if (!response.ok) throw await toApiError(response);
      });
    },
  },
};
