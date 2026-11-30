"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { CheckCircle2, Download, Mail } from "lucide-react";
import OrderTicketQr from "@/components/tickets/OrderTicketQr";
import {
  BookingConfirmationPolicyReminder,
} from "@/components/checkout/BookingPolicyCheckoutBlock";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import {
  useConfirmCheckoutMutation,
  useGetOrderQuery,
} from "@/redux/fetures/orders/orderApi";
import { cn } from "@/lib/utils";

const GOLD_GRADIENT =
  "bg-gradient-to-r from-[color-mix(in_srgb,var(--accent),#000_30%)] to-[var(--accent)]";

function formatMoney(cents: number, currency = "USD") {
  const symbol = currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  return `${symbol}${(cents / 100).toFixed(2)}`;
}

export default function CheckoutSuccessContent({
  lang,
  dict,
}: {
  lang: Locale;
  dict: Dictionary;
}) {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("order") ?? "";
  const sessionId = searchParams.get("session_id") ?? "";
  const rapydCheckoutId =
    searchParams.get("rapyd_checkout_id") ??
    searchParams.get("checkout_id") ??
    searchParams.get("id") ??
    "";

  const [confirmCheckout] = useConfirmCheckoutMutation();

  const { data: order, isLoading, isError, refetch } = useGetOrderQuery(orderNumber, {
    skip: !orderNumber,
  });

  useEffect(() => {
    if (!orderNumber) return;

    if (sessionId) {
      void confirmCheckout({ session_id: sessionId, order_number: orderNumber })
        .unwrap()
        .then(() => refetch())
        .catch(() => {
          /* cron / webhook may still complete; keep polling getOrder */
        });
      return;
    }

    if (rapydCheckoutId) {
      void confirmCheckout({
        rapyd_checkout_id: rapydCheckoutId,
        order_number: orderNumber,
      })
        .unwrap()
        .then(() => refetch())
        .catch(() => {
          /* Rapyd webhook may complete first; keep polling getOrder */
        });
      return;
    }

    void confirmCheckout({ order_number: orderNumber })
      .unwrap()
      .then(() => refetch())
      .catch(() => {
        /* Rapyd local redirect may omit checkout id; backend resolves pending checkout */
      });
  }, [sessionId, rapydCheckoutId, orderNumber, confirmCheckout, refetch]);

  const orderReady =
    order &&
    (order.status === "active" ||
      order.status === "complete" ||
      order.status === "paid" ||
      order.status === "completed" ||
      order.has_ticket);

  useEffect(() => {
    if (!orderNumber || orderReady) return;
    const id = window.setInterval(() => refetch(), 2500);
    return () => window.clearInterval(id);
  }, [orderNumber, orderReady, refetch]);

  const policyCopy = dict.tourPage.checkout;
  const trackHref = localeHref(lang, `/order-track?order=${encodeURIComponent(orderNumber)}`);

  const dateLine = useMemo(() => {
    if (!order?.tour_date) return "";
    const time = order.tour_time ? ` at ${order.tour_time}` : "";
    return `${order.tour_date}${time}`;
  }, [order]);

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 text-center text-sm text-zinc-600">
        Missing order reference.
      </div>
    );
  }

  return (
    <div className="bg-white px-5 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-center text-2xl font-bold text-zinc-900 sm:text-3xl">
          Booking confirmed!
        </h1>
        <p className="mt-2 text-center text-sm text-zinc-600">
          Your ticket is ready below and has been emailed to you.
        </p>

        {isLoading && !order ? (
          <p className="mt-8 text-center text-sm text-zinc-500">Loading your booking…</p>
        ) : null}

        {isError ? (
          <p className="mt-8 text-center text-sm text-red-600">
            We could not load this order.{" "}
            <button type="button" className="underline" onClick={() => refetch()}>
              Try again
            </button>
          </p>
        ) : null}

        {order ? (
          <>
            <dl className="mt-8 space-y-3 text-sm">
              <div>
                <dt className="text-zinc-500">Order number</dt>
                <dd className="font-mono text-lg font-bold text-zinc-900">{order.order_number}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Tour</dt>
                <dd className="font-semibold text-zinc-900">{order.tour_title}</dd>
              </div>
              {order.tour_option_name ? (
                <div>
                  <dt className="text-zinc-500">Option</dt>
                  <dd className="text-zinc-900">{order.tour_option_name}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-zinc-500">Date</dt>
                <dd className="text-zinc-900">{dateLine}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Total</dt>
                <dd className="text-lg font-bold text-zinc-900">
                  {formatMoney(order.total_amount, order.currency)}
                </dd>
              </div>
            </dl>

            <div
              className="mt-6 flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              role="status"
            >
              <Mail className="size-5 shrink-0 text-emerald-600" aria-hidden />
              <p>
                Confirmation email sent to{" "}
                <span className="font-semibold">{order.customer_email}</span>
              </p>
            </div>

            <BookingConfirmationPolicyReminder lang={lang} c={policyCopy} />

            <div className="mt-8 flex justify-center">
              <OrderTicketQr orderNumber={order.order_number} size={160} />
            </div>

            {order.ticket_download_url ? (
              <a
                href={order.ticket_download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-[var(--accent)] underline underline-offset-2"
              >
                <Download className="size-4" aria-hidden />
                Download Ticket PDF
              </a>
            ) : (
              <p className="mt-6 text-center text-xs text-zinc-500">
                Your ticket PDF will be ready in a moment — this page updates automatically.
              </p>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
              <Link
                href={localeHref(lang, "/account/bookings")}
                className={cn(
                  "inline-flex flex-1 items-center justify-center rounded-lg px-5 py-3 text-sm font-bold text-white sm:flex-none sm:min-w-[200px]",
                  GOLD_GRADIENT,
                )}
              >
                View my bookings
              </Link>
              <Link
                href={trackHref}
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 sm:flex-none sm:min-w-[160px]"
              >
                Track this order
              </Link>
              <Link
                href={localeHref(lang, "/tour")}
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 sm:flex-none sm:min-w-[160px]"
              >
                Browse more tours
              </Link>
            </div>
          </>
        ) : null}

        {!order && !isLoading && !isError ? (
          <div className="mt-8 flex justify-center">
            <CheckCircle2 className="size-12 text-emerald-500" aria-hidden />
          </div>
        ) : null}
      </div>
    </div>
  );
}
