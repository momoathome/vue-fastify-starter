import { z } from 'zod';

export const signUpSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email(),
  password: z.string().min(8).max(128),
});

export const signInSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
});

export type SignUp = z.infer<typeof signUpSchema>;
export type SignIn = z.infer<typeof signInSchema>;
export type User = z.infer<typeof userSchema>;
