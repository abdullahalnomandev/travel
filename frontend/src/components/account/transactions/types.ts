export type TransactionDisplayStatus =
  | "paid"
  | "refunded"
  | "refund_pending"
  | "refund_rejected"
  | "failed";

export type TransactionTab = "all" | TransactionDisplayStatus;

export const TRANSACTION_TABS: TransactionTab[] = [
  "all",
  "paid",
  "refunded",
  "refund_pending",
  "refund_rejected",
  "failed",
];

export type UserTransactionRow = {
  id: string;
  type: "payment" | "refund";
  display_status: TransactionDisplayStatus;
  status: string;
  order_number?: string;
  tour_title?: string;
  currency?: string;
  amount: number;
  method_label?: string;
  payment_method?: string;
  card_brand?: string;
  card_last4?: string;
  transaction_number?: string;
  receipt_url?: string | null;
  date?: string;
};
