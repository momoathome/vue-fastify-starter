import { describe, expect, it } from 'vitest';

import { loadEnv } from '../src/config.js';

const validEnv = {
  AUTH_SECRET: 'a-secret-that-is-at-least-32-characters',
};

describe('loadEnv', () => {
  it('applies defaults', () => {
    const env = loadEnv(validEnv);

    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
  });

  it('coerces PORT to a number', () => {
    expect(loadEnv({ ...validEnv, PORT: '8080' }).PORT).toBe(8080);
  });

  it('fails fast when AUTH_SECRET is missing', () => {
    expect(() => loadEnv({})).toThrow(/AUTH_SECRET/);
  });

  it('rejects a too-short AUTH_SECRET', () => {
    expect(() => loadEnv({ AUTH_SECRET: 'short' })).toThrow(/AUTH_SECRET/);
  });
});
