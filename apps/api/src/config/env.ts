import { z } from 'zod';

export const envSchema = z.object({
  /** Loopback by default. The API itself speaks plain HTTP. */
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3100')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  /** Browsers accept secure cookies over HTTPS and on localhost only. */
  COOKIE_SECURE: z.stringbool().default(true),
  /**
   * Set when every request passes through one reverse proxy. The address of
   * the client is then the last one in X-Forwarded-For. Without a proxy,
   * anyone could write another address there.
   */
  TRUST_PROXY: z.stringbool().default(false),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type Env = z.infer<typeof envSchema>;
