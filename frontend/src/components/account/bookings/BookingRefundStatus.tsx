import { IconAlertTriangle } from "@tabler/icons-react";
import type { Dictionary } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import type { OrderCancellationPayload } from "./cancellation-types";
import { bookingDetailCard } from "./booking-detail-ui";

function activeStepFromPayload(cancellation: OrderCancellationPayload): number {
  const { step } = cancellation.refund;
  if (step === "none" && cancellation.request) {
    return cancellation.request.status === "pending" ? 1 : 0;
  }
  if (step === "under_review") return 1;
  if (step === "refund_sent") return 2;
  if (step === "refunded") return 3;
  if (step === "rejected") return 1;
  return 0;
}

function formatMoney(amount: number | null | undefined, currency: string | null | undefined) {
  if (amount == null) return "";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(amount);
}

export default function BookingRefundStatus({
  cancellation,
  dict,
}: {
  cancellation: OrderCancellationPayload;
  dict: Dictionary;
}) {
  const r = dict.account.bookings.detail.refundStatus;
  const step = cancellation.refund.step;
  const show =
    cancellation.request != null ||
    step === "under_review" ||
    step === "refund_sent" ||
    step === "refunded" ||
    step === "rejected";

  if (!show) {
    return null;
  }

  const active = activeStepFromPayload(cancellation);
  const labels = [r.stepCancelled, r.stepUnderReview, r.stepRefundSent, r.stepRefunded];
  const amountLabel = formatMoney(cancellation.refund.amount, cancellation.refund.currency);

  let message = r.underReviewBody;
  if (step === "refund_sent") {
    message = r.refundSentBody.replace("{amount}", amountLabel);
  } else if (step === "refunded") {
    message = r.refundedBody.replace("{amount}", amountLabel);
  } else if (step === "rejected") {
    message = r.rejectedBody;
  } else {
    message = r.underReviewBody.replace("{amount}", amountLabel || "your payment");
  }

  const pendingReview = cancellation.request?.status === "pending" || step === "under_review";

  return (
    <section
      className={cn(
        bookingDetailCard,
        "bg-gradient-to-br from-white via-white to-amber-50/30 p-5 sm:p-7",
      )}
    >
      <h2 className="text-lg font-bold tracking-tight text-zinc-900">{r.title}</h2>

      <div className="mt-8 hidden sm:block">
        <div className="flex items-start justify-between gap-1">
          {labels.map((label, i) => {
            const done = i <= active;
            const isLast = i === labels.length - 1;
            return (
              <div key={label} className={cn("flex min-w-0 flex-1 items-center", isLast && "flex-none")}>
                <div className="flex min-w-0 flex-col items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm ring-2",
                      done
                        ? "bg-amber-500 text-white ring-amber-200"
                        : "bg-zinc-100 text-zinc-400 ring-zinc-200/80",
                    )}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span
                    className={cn(
                      "max-w-[5.75rem] text-center text-[11px] font-semibold leading-tight",
                      done ? "text-amber-900" : "text-zinc-400",
                    )}
                  >
                    {label}
                  </span>
                </div>
                {!isLast && (
                  <div
                    className={cn(
                      "mx-1 mb-7 h-0.5 flex-1 rounded-full",
                      i < active ? "bg-gradient-to-r from-amber-400 to-amber-500" : "bg-zinc-200",
                    )}
                    aria-hidden
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <ul className="mt-5 space-y-2.5 sm:hidden">
        {labels.map((label, i) => (
          <li
            key={label}
            className={cn(
              "flex items-center gap-2 text-sm font-medium",
              i <= active ? "text-amber-900" : "text-zinc-400",
            )}
          >
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                i <= active ? "bg-amber-500 text-white" : "bg-zinc-100",
              )}
            >
              {i <= active ? "✓" : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm leading-relaxed text-zinc-600">{message}</p>

      {pendingReview && (
        <div
          className="mt-5 flex gap-3 rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 shadow-sm"
          role="status"
        >
          <IconAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden />
          <span className="font-medium">{r.pendingAlert}</span>
        </div>
      )}
    </section>
  );
}
