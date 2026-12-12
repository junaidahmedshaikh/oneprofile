import { z } from "zod";

const password = z
  .string()
  .min(8, "Password must be at least 8 characters long");

export const registerSchema = z
  .object({
    name: z.string().min(2).max(80),
    firstName: z.string().max(60).optional().default(""),
    lastName: z.string().max(60).optional().default(""),
    email: z.string().email().optional().or(z.literal("")),
    phone: z.string().min(8).max(20).optional().or(z.literal("")),
    password,
    device: z
      .object({
        fingerprint: z.string().optional(),
        name: z.string().optional(),
        type: z.string().optional(),
        os: z.string().optional(),
        browser: z.string().optional(),
      })
      .optional(),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: "Email or phone is required",
    path: ["email"],
  });

export const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(1),
  device: z
    .object({
      fingerprint: z.string().optional(),
      name: z.string().optional(),
      type: z.string().optional(),
      os: z.string().optional(),
      browser: z.string().optional(),
    })
    .optional(),
});

export const otpRequestSchema = z.object({
  identifier: z.string().min(3),
});

export const otpVerifySchema = z.object({
  identifier: z.string().min(3),
  otp: z.string().min(4).max(10),
  device: z
    .object({
      fingerprint: z.string().optional(),
      name: z.string().optional(),
      type: z.string().optional(),
      os: z.string().optional(),
      browser: z.string().optional(),
    })
    .optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(8),
  password,
});

export const refreshSchema = z.object({
  refreshToken: z.string().optional(),
});

export const verifyRegistrationSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6, "OTP must be exactly 6 digits"),
});

export const resendRegistrationSchema = z.object({
  email: z.string().email(),
});

export const forgotPasswordRequestSchema = z.object({
  email: z.string().email(),
});

export const forgotPasswordVerifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6, "OTP must be exactly 6 digits"),
});

export const changeEmailRequestSchema = z.object({
  newEmail: z.string().email(),
});

export const changeEmailConfirmSchema = z.object({
  newEmail: z.string().email(),
  otp: z.string().length(6, "OTP must be exactly 6 digits"),
});


export const changePasswordSchema = z.object({
  currentPassword: z.string().max(200).optional().default(''),
  newPassword: password.max(200),
});

export const deleteAccountSchema = z.object({
  password: z.string().max(200).optional().default(''),
  confirmEmail: z.string().max(254).optional().default(''),
});
