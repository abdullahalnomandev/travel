import { z } from "zod";

/** Localized messages passed from `dict.auth.errors` */
export type AuthValidationMessages = {
  required: string;
  email: string;
  emailAlreadyRegistered: string;
  invalidCredentials: string;
  passwordMin: string;
  passwordMatch: string;
  terms: string;
};

const MIN_PASSWORD_LENGTH = 8;

export function createLoginPasswordSchema(messages: AuthValidationMessages) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, messages.required)
      .email({ message: messages.email }),
    password: z.string().min(1, messages.required),
  });
}

export type LoginPasswordFormValues = z.infer<
  ReturnType<typeof createLoginPasswordSchema>
>;

/** @deprecated use createLoginPasswordSchema */
export function createLoginSchema(messages: AuthValidationMessages) {
  return createLoginPasswordSchema(messages).extend({
    remember: z.boolean(),
  });
}

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;

export function createLoginEmailCodeSchema(messages: AuthValidationMessages) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, messages.required)
      .email({ message: messages.email }),
  });
}

export type LoginEmailCodeFormValues = z.infer<
  ReturnType<typeof createLoginEmailCodeSchema>
>;

export function createRegisterSchema(messages: AuthValidationMessages) {
  return z
    .object({
      name: z.string().trim().min(1, messages.required).max(120),
      email: z
        .string()
        .trim()
        .min(1, messages.required)
        .email({ message: messages.email }),
      password: z.string().min(MIN_PASSWORD_LENGTH, messages.passwordMin),
      confirmPassword: z.string().min(1, messages.required),
      terms: z.boolean(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: messages.passwordMatch,
      path: ["confirmPassword"],
    })
    .refine((data) => data.terms === true, {
      message: messages.terms,
      path: ["terms"],
    });
}

export type RegisterFormValues = z.infer<
  ReturnType<typeof createRegisterSchema>
>;

export function createForgotPasswordSchema(messages: AuthValidationMessages) {
  return z.object({
    email: z
      .string()
      .trim()
      .min(1, messages.required)
      .email({ message: messages.email }),
  });
}

export type ForgotPasswordFormValues = z.infer<
  ReturnType<typeof createForgotPasswordSchema>
>;

export function createResetPasswordSchema(messages: AuthValidationMessages) {
  return z
    .object({
      password: z.string().min(MIN_PASSWORD_LENGTH, messages.passwordMin),
      confirmPassword: z.string().min(1, messages.required),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: messages.passwordMatch,
      path: ["confirmPassword"],
    });
}

export type ResetPasswordFormValues = z.infer<
  ReturnType<typeof createResetPasswordSchema>
>;
