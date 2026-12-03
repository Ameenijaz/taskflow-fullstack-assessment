import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72)
    .refine((value) => new TextEncoder().encode(value).length <= 72, {
      message: "Password must be at most 72 UTF-8 bytes.",
    }),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(72)
    .refine((value) => new TextEncoder().encode(value).length <= 72, {
      message: "Password must be at most 72 UTF-8 bytes.",
    }),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Add a task title.").max(140),
  description: z.string().trim().max(500).optional().default(""),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    description: z.string().trim().max(500).optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one task field to update.",
  });
