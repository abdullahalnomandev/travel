'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'react-toastify';
import {
  IconArrowLeft,
  IconMapPin,
  IconCalendarEvent,
  IconUsers,
  IconClock,
  IconUser,
  IconPhone,
  IconMail,
  IconTicket,
  IconCreditCard,
  IconCircleCheck,
  IconCircleDashed,
  IconLoader2,
  IconPrinter,
  IconDownload,
  IconTag,
  IconReceipt2,
  IconBan,
} from '@tabler/icons-react';
import {
  useGetAdminOrderQuery,
  useCancelAdminOrderMutation,
} from '@/redux/fetures/admin/ordersApi';
import {
  useApproveAdminRefundRequestMutation,
  useRejectAdminRefundRequestMutation,
} from '@/redux/fetures/admin/refundRequestsApi';
import { resolveStorageUrl } from '@/utils/storageUrl';
import { getApiErrorMessage } from '@/utils/apiError';
import {
  canAdminCancelOrder,
  getBookingStatusStyle,
  getCancelledByLabel,
  getPaymentStatusStyle,
} from '@/utils/bookingStatus';
import HtmlContent from '@/components/common/html-content';
import { useAdminHeaderTitle } from '@/components/admin-dashboard/admin-header-title';
import {
  printAdminOrderInvoice,
  downloadAdminOrderInvoice,
  downloadAdminOrderTicket,
} from '@/utils/adminOrderDocument';
import OrderTicketQr from '@/components/tickets/OrderTicketQr';
import BookingQuestionsCard from '@/components/bookings/BookingQuestionsCard';

function formatCurrency(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(Number(value || 0));
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatTimelineDate(value) {
  if (!value) return 'Pending';
  return formatDateTime(value);
}

function customerInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || '?';
}

function CancelOrderModal({ orderNumber, issueRefund, refundAmountLabel, onClose, onConfirm, isSaving }) {
  const paid = Boolean(issueRefund);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center px-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <IconBan size={20} stroke={2} />
        </div>
        <h4 className="mt-4 text-base font-semibold text-gray-900">
          {paid ? `Cancel and refund order ${orderNumber}?` : `Cancel order ${orderNumber}?`}
        </h4>
        <p className="mt-2 text-sm text-gray-500">
          {paid ? (
            <>
              This will cancel the booking and issue a full refund
              {refundAmountLabel ? ` (${refundAmountLabel})` : ''} to the customer through Stripe. The platform wallet
              will be debited for the refund amount. This does not create a separate refund request for review.
            </>
          ) : (
            'This marks the order as canceled. There is no paid charge to refund.'
          )}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Keep order
          </button>
          {paid ? (
            <button
              type="button"
              onClick={() => onConfirm({ issue_refund: true })}
              disabled={isSaving}
              className="cursor-pointer rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Processing…' : 'Yes, cancel and refund'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onConfirm({ issue_refund: false })}
              disabled={isSaving}
              className="cursor-pointer rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? 'Cancelling…' : 'Cancel order'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailCard({ title, icon: Icon, children, action = null, className = '' }) {
  return (
    <section className={`overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
          {Icon ? <Icon className="h-5 w-5 text-primary" /> : null}
          {title}
        </h2>
        {action}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function MetaItem({ icon: Icon, label, value }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-xs text-gray-400">
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold text-gray-900" title={typeof value === 'string' ? value : undefined}>
        {value || '—'}
      </p>
    </div>
  );
}

export default function AdminOrderDetailPage() {
  const params = useParams();
  const orderNumber = params?.id;

  const { data: order, isLoading, isError } = useGetAdminOrderQuery(orderNumber, {
    skip: !orderNumber,
  });
  useAdminHeaderTitle(order?.id ? `Order ${order.id}` : null);

  const [cancelOrder, { isLoading: isCancelling }] = useCancelAdminOrderMutation();
  const [approveRefund, { isLoading: isApprovingRefund }] = useApproveAdminRefundRequestMutation();
  const [rejectRefund, { isLoading: isRejectingRefund }] = useRejectAdminRefundRequestMutation();
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showRejectRefundModal, setShowRejectRefundModal] = useState(false);
  const [rejectRefundNote, setRejectRefundNote] = useState('');

  const handlePrint = async () => {
    try {
      await printAdminOrderInvoice(orderNumber);
    } catch (error) {
      toast.error(error.message || 'Failed to print invoice.');
    }
  };

  const handleDownloadInvoice = async () => {
    try {
      await downloadAdminOrderInvoice(orderNumber);
    } catch (error) {
      toast.error(error.message || 'Failed to download invoice.');
    }
  };

  const handleDownloadTicket = () => {
    if (order?.ticket_download_url) {
      downloadAdminOrderTicket(order.ticket_download_url);
    }
  };

  const handleCancelOrder = async ({ issue_refund }) => {
    try {
      const result = await cancelOrder({ orderNumber, issue_refund }).unwrap();
      toast.success(result?.message || (issue_refund ? 'Order canceled and refund processed.' : 'Order canceled.'));
      setShowCancelModal(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Failed to cancel this order.'));
    }
  };

  const handleApproveRefund = async () => {
    try {
      await approveRefund(String(orderNumber)).unwrap();
      toast.success('Refund approved and sent to the customer.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not approve this refund.'));
    }
  };

  const handleRejectRefund = async () => {
    try {
      await rejectRefund({
        orderNumber: String(orderNumber),
        admin_note: rejectRefundNote.trim() || undefined,
      }).unwrap();
      toast.success('Refund request rejected.');
      setShowRejectRefundModal(false);
      setRejectRefundNote('');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Could not reject this refund.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-gray-500">
        <IconLoader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <p className="text-gray-600">Order not found.</p>
        <Link href="/admin/orders" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  const tour = order.tour ?? {};
  const traveler = order.traveler ?? {};
  const pricing = order.pricing ?? {};
  const payment = order.payment ?? null;
  const timeline = order.timeline ?? [];
  const tourImage = tour.image ? resolveStorageUrl(tour.image) : null;
  const guestCount = traveler.guest_label
    || pricing.guest_count
    || ((traveler.adults || 0) + (traveler.children || 0));
  const paymentStatus = payment?.status || order.payment_status;
  const refundPending =
    order.status === 'Canceled' &&
    order.cancellation?.initiated_by === 'customer' &&
    paymentStatus === 'Paid';

  const canIssueRefundOnCancel = paymentStatus === 'Paid';
  const refundAmountLabel =
    pricing.total != null
      ? `${pricing.currency || 'USD'} ${Number(pricing.total).toFixed(2)}`
      : null;

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 sm:mb-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/admin/orders"
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-primary"
          >
            <IconArrowLeft className="h-4 w-4" />
            Back to Orders
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${getBookingStatusStyle(null, order.status)}`}>
              {order.status}
            </span>
            {order.status === 'Canceled' && getCancelledByLabel(order.cancellation?.initiated_by) && (
              <span className="text-xs text-gray-400">
                Canceled by {getCancelledByLabel(order.cancellation?.initiated_by)}
              </span>
            )}
            {paymentStatus ? (
              <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${getPaymentStatusStyle(paymentStatus)}`}>
                {paymentStatus}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-primary/40 hover:text-primary"
            >
              <IconPrinter className="h-4 w-4" />
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadInvoice}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-primary/40 hover:text-primary"
            >
              <IconDownload className="h-4 w-4" />
              Invoice
            </button>
            {order.has_ticket && order.ticket_download_url && (
              <button
                type="button"
                onClick={handleDownloadTicket}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                <IconDownload className="h-4 w-4" />
                Ticket
              </button>
            )}
            {canAdminCancelOrder(order.status) && (
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-red-500 transition hover:bg-red-50"
              >
                <IconBan className="h-4 w-4" />
                Cancel order
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:gap-6 xl:grid-cols-3">
        {/* Main column */}
        <div className="flex flex-col gap-5 xl:col-span-2 lg:gap-6">
          <DetailCard title="Order details">
            {/* Product-style tour row */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {tourImage ? (
                <img
                  src={tourImage}
                  alt={tour.title}
                  className="h-48 w-full shrink-0 rounded-xl object-cover sm:h-36 sm:w-44 lg:h-40 lg:w-52"
                />
              ) : (
                <div className="flex h-48 w-full shrink-0 items-center justify-center rounded-xl bg-primary/5 sm:h-36 sm:w-44 lg:h-40 lg:w-52">
                  <IconTicket className="h-10 w-10 text-primary/50" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold text-gray-900 sm:text-lg">{tour.title}</p>
                {tour.location ? (
                  <p className="mt-1.5 flex items-center gap-1 text-sm text-gray-500">
                    <IconMapPin className="h-3.5 w-3.5" />
                    {tour.location}
                  </p>
                ) : null}
                {tour.description ? (
                  <HtmlContent
                    html={tour.description}
                    className="mt-3 line-clamp-3 text-sm leading-relaxed text-gray-600"
                  />
                ) : null}
              </div>

              <div className="shrink-0 text-left sm:text-right">
                <p className="text-xs uppercase tracking-wide text-gray-400">Amount</p>
                <p className="mt-1 text-lg font-bold text-gray-900">
                  {formatCurrency(pricing.total, pricing.currency)}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">{guestCount} guests</p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-4">
              <MetaItem
                icon={IconCalendarEvent}
                label="Tour date"
                value={`${tour.date || '—'}${tour.time ? ` · ${tour.time}` : ''}`}
              />
              <MetaItem icon={IconClock} label="Duration" value={tour.duration} />
              <MetaItem icon={IconUsers} label="Guests" value={guestCount} />
              <MetaItem icon={IconTicket} label="Option" value={tour.option_name} />
            </div>

            <div className="mt-5 border-t border-gray-100 pt-5">
              <div className="sm:max-w-sm sm:ml-auto">
                <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-4">
                  <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                    <IconReceipt2 className="h-3.5 w-3.5" />
                    Order total
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between text-gray-600">
                      <span>List price</span>
                      <span className="font-medium text-gray-900">
                        {formatCurrency(pricing.subtotal, pricing.currency)}
                      </span>
                    </div>
                    {pricing.product_discount != null && (
                      <div className="flex items-center justify-between text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <IconTag className="h-3.5 w-3.5 text-emerald-500" />
                          Product discount
                        </span>
                        <span className="font-medium text-emerald-600">
                          -{formatCurrency(pricing.product_discount, pricing.currency)}
                        </span>
                      </div>
                    )}
                    {pricing.coupon_discount != null && (
                      <div className="text-gray-600">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5">
                            <IconTag className="h-3.5 w-3.5 text-emerald-500" />
                            Coupon
                          </span>
                          <span className="font-medium text-emerald-600">
                            -{formatCurrency(pricing.coupon_discount, pricing.currency)}
                          </span>
                        </div>
                        {pricing.coupon && (
                          <div className="mt-1 flex items-center gap-1.5 pl-5 text-xs text-gray-400">
                            {pricing.coupon.code}
                            {pricing.coupon.type === 'percentage' && pricing.coupon.value != null && (
                              <span className="text-gray-400">({pricing.coupon.value}%)</span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-dashed border-gray-200 pt-3">
                    <span className="text-sm font-bold text-gray-900">Total</span>
                    <span className="text-lg font-extrabold text-primary">
                      {formatCurrency(pricing.total, pricing.currency)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </DetailCard>

          <DetailCard title="Order timeline">
            {timeline.length === 0 ? (
              <p className="text-sm text-gray-400">No timeline events yet.</p>
            ) : (
              <div className="flex flex-col">
                {timeline.map((step, i) => (
                  <div key={`${step.label}-${i}`} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      {step.done ? (
                        <IconCircleCheck className="h-5 w-5 shrink-0 text-primary" />
                      ) : (
                        <IconCircleDashed className="h-5 w-5 shrink-0 text-gray-300" />
                      )}
                      {i !== timeline.length - 1 && (
                        <span className={`mt-1 w-px flex-1 min-h-[28px] ${step.done ? 'bg-primary/30' : 'bg-gray-200'}`} />
                      )}
                    </div>
                    <div className={`min-w-0 flex-1 ${i === timeline.length - 1 ? 'pb-0' : 'pb-5'}`}>
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <p className={`text-sm font-semibold ${step.done ? 'text-gray-900' : 'text-gray-400'}`}>
                          {step.label}
                        </p>
                        <p className="shrink-0 text-xs text-gray-400">{formatTimelineDate(step.at)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DetailCard>

          <BookingQuestionsCard
            groups={order.booking_questions}
            transferReference={order.transfer_reference}
          />
        </div>

        {/* Side column */}
        <div className="flex flex-col gap-5 lg:gap-6">
          {refundPending && (
            <DetailCard title="Refund review" icon={IconBan}>
              <p className="text-sm text-gray-600">
                The customer canceled this paid booking. Approve to issue the refund through Stripe, or reject if it is
                not eligible.
              </p>
              {order.cancellation?.reason ? (
                <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                  <span className="font-semibold text-gray-900">Reason: </span>
                  {order.cancellation.reason}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isApprovingRefund || isRejectingRefund}
                  onClick={handleApproveRefund}
                  className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                >
                  {isApprovingRefund ? 'Processing…' : 'Approve refund'}
                </button>
                <button
                  type="button"
                  disabled={isApprovingRefund || isRejectingRefund}
                  onClick={() => setShowRejectRefundModal(true)}
                  className="inline-flex rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </DetailCard>
          )}

          <DetailCard title="Customer details" icon={IconUser}>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {customerInitials(traveler.full_name)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-gray-900">{traveler.full_name || '—'}</p>
                <p className="text-xs text-gray-500">Lead traveler</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-gray-100 pt-4 text-sm text-gray-600">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Contact info</p>
              <p className="flex items-start gap-2 break-all">
                <IconMail className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                {traveler.email || '—'}
              </p>
              {traveler.phone ? (
                <p className="flex items-center gap-2">
                  <IconPhone className="h-4 w-4 shrink-0 text-gray-400" />
                  {traveler.phone}
                </p>
              ) : null}
            </div>
          </DetailCard>

          <DetailCard title="Payment" icon={IconCreditCard}>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">Method</span>
                <span className="font-medium text-gray-900">{payment?.method || 'Stripe'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-gray-500">Status</span>
                <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${getPaymentStatusStyle(paymentStatus)}`}>
                  {paymentStatus || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                <span className="font-semibold text-gray-900">Paid amount</span>
                <span className="text-base font-bold text-primary">
                  {formatCurrency(pricing.total, pricing.currency)}
                </span>
              </div>
            </div>

            {payment?.transaction_number ? (
              <div className="mt-4 rounded-lg bg-gray-50 px-3.5 py-3">
                <p className="text-xs text-gray-400">Transaction</p>
                <Link
                  href="/admin/payments"
                  className="mt-1 inline-block break-all text-sm font-semibold text-primary hover:underline"
                >
                  {payment.transaction_number}
                </Link>
              </div>
            ) : null}
          </DetailCard>

          {order.status === 'Active' && order.has_ticket ? (
            <OrderTicketQr orderNumber={order.id || orderNumber} className="!rounded-xl" />
          ) : null}

          {order.notes ? (
            <DetailCard title="Special requests">
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{order.notes}</p>
            </DetailCard>
          ) : null}
        </div>
      </div>

      {showCancelModal && (
        <CancelOrderModal
          orderNumber={order.id}
          issueRefund={canIssueRefundOnCancel}
          refundAmountLabel={refundAmountLabel}
          onClose={() => setShowCancelModal(false)}
          onConfirm={handleCancelOrder}
          isSaving={isCancelling}
        />
      )}

      {showRejectRefundModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center px-4">
          <div
            onClick={() => !isRejectingRefund && setShowRejectRefundModal(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h4 className="text-base font-semibold text-gray-900">Reject refund request?</h4>
            <p className="mt-2 text-sm text-gray-500">The customer will see that the refund was not approved.</p>
            <textarea
              value={rejectRefundNote}
              onChange={(e) => setRejectRefundNote(e.target.value)}
              rows={3}
              placeholder="Optional note…"
              className="mt-4 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary/40"
            />
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isRejectingRefund}
                onClick={() => setShowRejectRefundModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRejectingRefund}
                onClick={handleRejectRefund}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
              >
                {isRejectingRefund ? 'Rejecting…' : 'Reject refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
