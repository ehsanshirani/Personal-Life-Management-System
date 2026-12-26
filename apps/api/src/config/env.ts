import { z } from 'zod';

export const envSchema = z.object({
  /** Loopback by default, because the API has no authentication yet. */
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3100')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type Env = z.infer<typeof envSchema>;
