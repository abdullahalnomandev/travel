import { z } from "zod";
import { validatePhoneE164 } from "@/utils/phoneValidation";

export type TransferBookingDetailsMessages = {
  required: string;
  email: string;
  phoneInvalid: string;
};

const e164Optional = (message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || validatePhoneE164(v), { message });

export function createTransferBookingDetailsSchema(
  messages: TransferBookingDetailsMessages,
  options?: { requireChildSeat?: boolean; requireDriverNotes?: boolean },
) {
  return z
    .object({
      flight: z.string().trim().max(32),
      firstName: z.string().trim().min(1, messages.required),
      lastName: z.string().trim().min(1, messages.required),
      email: z
        .string()
        .trim()
        .min(1, messages.required)
        .email({ message: messages.email }),
      mobile: e164Optional(messages.phoneInvalid),
      meetGreet: z.string().trim().max(120),
      childSeat: z.string().trim().max(120),
      driverNotes: z.string().trim().max(500),
      emailNotifications: z.boolean(),
      smsNotifications: z.boolean(),
    })
    .superRefine((data, ctx) => {
      if (options?.requireChildSeat && !data.childSeat.trim()) {
        ctx.addIssue({
          code: "custom",
          message: messages.required,
          path: ["childSeat"],
        });
      }
      if (options?.requireDriverNotes && !data.driverNotes.trim()) {
        ctx.addIssue({
          code: "custom",
          message: messages.required,
          path: ["driverNotes"],
        });
      }
    });
}

export type TransferBookingDetailsFormValues = z.infer<
  ReturnType<typeof createTransferBookingDetailsSchema>
>;
