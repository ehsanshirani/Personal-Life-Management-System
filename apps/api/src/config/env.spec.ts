import { envSchema } from './env.js';

const DATABASE_URL = 'postgresql://user:password@localhost:5432/db';

describe('envSchema', () => {
  it('applies defaults', () => {
    expect(envSchema.parse({ DATABASE_URL })).toEqual({
      HOST: '127.0.0.1',
      PORT: 4000,
      COOKIE_SECURE: true,
      TRUST_PROXY: false,
      CORS_ORIGINS: ['http://localhost:3100'],
      DATABASE_URL,
    });
  });

  it('splits CORS origins', () => {
    const env = envSchema.parse({
      DATABASE_URL,
      CORS_ORIGINS: 'http://a.test, http://b.test',
    });
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it.each([
    ['a missing database URL', {}],
    ['a non-PostgreSQL URL', { DATABASE_URL: 'mysql://localhost/db' }],
    ['an invalid port', { DATABASE_URL, PORT: 'abc' }],
  ])('rejects %s', (_name, input) => {
    expect(envSchema.safeParse(input).success).toBe(false);
  });
});
