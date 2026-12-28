import { z } from 'zod';

export const signInSchema = z.strictObject({
  email: z.string().trim().toLowerCase().min(1).max(254),
  password: z.string().min(1).max(200),
});
export type SignIn = z.infer<typeof signInSchema>;

/** Stricter than signing in, where a wrong value is simply not found. */
const newPassword = z.string().min(10).max(200);

export const newCredentialsSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: newPassword,
});

export const changePasswordSchema = z.strictObject({
  currentPassword: signInSchema.shape.password,
  newPassword,
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;
