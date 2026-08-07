import { z } from 'zod';

import type { FastifyZodInstance } from '../../types.js';

const healthResponseSchema = z.object({
  status: z.literal('ok'),
  uptime: z.number(),
});

export async function healthRoutes(app: FastifyZodInstance): Promise<void> {
  app.get(
    '/health',
    {
      schema: {
        summary: 'Liveness probe',
        tags: ['system'],
        response: { 200: healthResponseSchema },
      },
    },
    async () => ({ status: 'ok' as const, uptime: process.uptime() }),
  );
}
