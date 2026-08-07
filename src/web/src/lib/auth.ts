import { createAuthClient } from 'better-auth/vue';

/**
 * Same-origin in dev thanks to the Vite proxy, so no baseURL is needed.
 * Set `VITE_API_URL` when the API is deployed on a different host.
 */
export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL || undefined,
  basePath: '/api/auth',
});

export const { signIn, signUp, signOut, useSession } = authClient;
