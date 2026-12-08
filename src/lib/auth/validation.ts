import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address.").trim().toLowerCase(),
  password: z.string().min(1, "Enter your password.").max(128),
});

export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(128),
  dob: z.iso.date("Choose a valid date of birth.").refine((value) => value <= new Date().toISOString().slice(0, 10), "Date of birth cannot be in the future."),
});
