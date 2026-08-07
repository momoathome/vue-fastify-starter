import { z } from 'zod';

/**
 * Every non-2xx response from the API has this shape. Having one envelope means
 * the frontend has exactly one error path to handle.
 */
export const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    issues: z
      .array(
        z.object({
          path: z.string(),
          message: z.string(),
        }),
      )
      .optional(),
  }),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
