import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be at most 30 characters")
  .regex(
    /^[A-Za-z0-9._]+$/,
    "Use letters, numbers, dots, or underscores",
  );

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password must be at most 128 characters");

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "Enter your password").max(128),
});

export const registerOrgSchema = z
  .object({
    orgName: z.string().trim().min(2, "Enter the organization name").max(120),
    city: z.string().trim().min(2, "Enter the city").max(80),
    phone: z.string().trim().min(8, "Enter a phone number").max(20),
    preset: z.enum(["generic", "clinic", "salon"]),
    fullName: z.string().trim().min(2, "Enter your name").max(120),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(128),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: "Choose a different password",
    path: ["newPassword"],
  });

export const createMemberSchema = z.object({
  orgId: z.string().uuid(),
  fullName: z.string().trim().min(2, "Enter a name").max(120),
  username: usernameSchema,
});

export const orgAdminCreateSchema = createMemberSchema;

export const orgStatusSchema = z.object({
  orgId: z.string().uuid(),
  status: z.enum(["pending", "approved", "rejected", "suspended"]),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterOrgInput = z.infer<typeof registerOrgSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
