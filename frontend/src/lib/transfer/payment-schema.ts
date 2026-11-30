import { z } from "zod";

export type TransferPaymentMessages = {
  required: string;
};

export function createTransferPaymentSchema(messages: TransferPaymentMessages) {
  return z.object({
    cardName: z.string().trim().min(1, messages.required),
    cardNumber: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 15, messages.required),
    cardExpiry: z.string().trim().min(5, messages.required),
    cardCvc: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, "").length >= 3, messages.required),
  });
}

export type TransferPaymentFormValues = z.infer<
  ReturnType<typeof createTransferPaymentSchema>
>;
