import { z } from "zod";

// Password rules are relaxed only when NODE_ENV !== "production" (set automatically
// by `next dev`, never by `next build`/`next start`), so production always keeps the
// full complexity requirement regardless of any other environment configuration.
const isDevPasswordPolicy = process.env.NODE_ENV !== "production";

export const MIN_PASSWORD_LENGTH = isDevPasswordPolicy ? 6 : 8;

const password = isDevPasswordPolicy
  ? z
      .string()
      .min(6, "Password must be at least 6 characters.")
      .max(128, "Password must be 128 characters or fewer.")
  : z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must be 128 characters or fewer.")
      .regex(/[a-zA-Z]/, "Password must include a letter.")
      .regex(/[0-9]/, "Password must include a number.");

export const loginSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const registrationSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password,
  name: z.string().trim().min(1).max(80).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
});

export const resetPasswordSchema = z.object({ password });

export function firstValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Check the information and try again.";
}
