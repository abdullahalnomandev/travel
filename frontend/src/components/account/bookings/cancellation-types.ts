export type RefundStep =
  | "none"
  | "under_review"
  | "refund_sent"
  | "refunded"
  | "rejected";

export type OrderCancellationPayload = {
  can_cancel: boolean;
  tour_starts_at?: string | null;
  cancellation_deadline_at?: string | null;
  cancellation_deadline_label?: string | null;
  request?: {
    status: "pending" | "approved" | "rejected";
    reason?: string | null;
    admin_note?: string | null;
    submitted_at?: string | null;
    reviewed_at?: string | null;
  } | null;
  refund: {
    step: RefundStep;
    amount?: number | null;
    currency?: string | null;
  };
};
