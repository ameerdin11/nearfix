import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.")
  .refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password must be 72 UTF-8 bytes or fewer.",
  );

const loginPasswordSchema = z
  .string()
  .min(1, "Enter your password.")
  .max(72, "Password must be 72 characters or fewer.")
  .refine(
    (password) => new TextEncoder().encode(password).length <= 72,
    "Password must be 72 UTF-8 bytes or fewer.",
  );

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email address is too long.");

const phoneSchema = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number.")
  .max(20, "Phone number is too long.")
  .regex(/^[+]?[\d\s().-]+$/, "Enter a valid phone number.");

const citySchema = z
  .string()
  .trim()
  .min(2, "Enter your city.")
  .max(100, "City name is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const roleLoginSchema = loginSchema.extend({
  role: z.enum(["customer", "provider"]),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
    email: emailSchema,
    phone: phoneSchema,
    city: citySchema,
    password: passwordSchema,
    confirmPassword: z.string().max(72, "Password must be 72 characters or fewer."),
    role: z.enum(["customer", "provider"]),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RoleLoginInput = z.infer<typeof roleLoginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
