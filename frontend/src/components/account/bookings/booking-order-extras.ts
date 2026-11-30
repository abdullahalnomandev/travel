export type BookingOrderPayment = {
  status?: string;
  method?: string;
  transaction_number?: string;
};

export type BookingOrderExtras = {
  tourId?: string;
  payment?: BookingOrderPayment | null;
  hasTicket?: boolean;
  ticketDownloadUrl?: string | null;
  ticketUrl?: string | null;
};

export function parseBookingOrderExtras(data: Record<string, unknown>): BookingOrderExtras {
  const paymentRaw = data.payment;
  let payment: BookingOrderPayment | null = null;

  if (paymentRaw && typeof paymentRaw === "object") {
    const p = paymentRaw as Record<string, unknown>;
    payment = {
      status: p.status != null ? String(p.status) : undefined,
      method: p.method != null ? String(p.method) : undefined,
      transaction_number:
        p.transaction_number != null ? String(p.transaction_number) : undefined,
    };
  }

  const tourId = data.tour_id != null ? String(data.tour_id) : undefined;

  return {
    tourId,
    payment,
    hasTicket: Boolean(data.has_ticket),
    ticketDownloadUrl:
      data.ticket_download_url != null ? String(data.ticket_download_url) : null,
    ticketUrl: data.ticket_url != null ? String(data.ticket_url) : null,
  };
}

/** Display order ref like mock: ORD - XXXXXXXX */
export function formatOrderReferenceDisplay(reference: string): string {
  return reference.replace(/^ORD-/i, "ORD - ");
}
