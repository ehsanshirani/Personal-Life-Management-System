import { z } from 'zod';

export const searchSchema = z.strictObject({
  q: z.string().trim().min(1).max(100),
  /** For each kind of result. */
  limit: z.coerce.number().int().min(1).max(20).default(5),
});
export type Search = z.infer<typeof searchSchema>;
