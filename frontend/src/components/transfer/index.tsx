"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { buildTransferTourDetailHref } from "./transfer-search";
import type { TransferBookingDetailsFormValues } from "@/lib/transfer/booking-details-schema";
import { siteContentClassName } from "@/lib/site-layout";
import { cn } from "@/lib/utils";
import TransferBookingDetails from "./TransferBookingDetails";
import TransferBookingSidebar from "./TransferBookingSidebar";
import TransferContinueBar from "./TransferContinueBar";
import TransferEditModal from "./TransferEditModal";
import TransferPaymentStep, { TransferBookingSuccess } from "./TransferPaymentStep";
import TransferRouteMapSection from "./TransferRouteMapSection";
import TransferVatNotice from "./TransferVatNotice";
import TransferTourList, { type TransferTourOption } from "./TransferTourList";
import {
  parseTransferSearchParams,
  transferEditFormFromParams,
} from "./transfer-search";
import {
  resolveTransferTrip,
  transferMapEmbedUrl,
} from "./transfer-trip";
import { useTransferQuote } from "@/lib/transfers/use-transfer-route-search";

export type { TransferSearchParams, TransferSearchRow } from "./transfer-search";
export {
  buildTransferSearchHref,
  buildTransferSearchRows,
  formatTransferSearchDate,
  parseTransferSearchParams,
  transferDurationLabel,
  transferEditFormFromParams,
} from "./transfer-search";

type TransferStep = "vehicles" | "details" | "payment" | "success";

export default function TransferSearchPageContent({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: Locale;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const tp = dict.transferPage;
  const router = useRouter();
  const params = parseTransferSearchParams(searchParams);
  const trip = useMemo(() => resolveTransferTrip(params, dict), [params, dict]);
  const tripType =
    params.return?.trim() && params.mode !== "hourly" ? "return" : "one_way";
  const departureDate = params.pickup ? new Date(params.pickup) : undefined;
  const returnDateParsed = params.return ? new Date(params.return) : undefined;
  const passengerCount = Math.max(
    1,
    Number.parseInt(params.passengers ?? "1", 10) || 1,
  );
  const { quote } = useTransferQuote({
    from: params.from ?? "",
    to: params.to ?? "",
    departureDate,
    returnDate: returnDateParsed,
    tripType,
    passengers: passengerCount,
    enabled: Boolean(params.from?.trim() && params.to?.trim() && departureDate),
  });
  const editInitial = useMemo(
    () => transferEditFormFromParams(params, dict),
    [params, dict],
  );

  const [selectedTour, setSelectedTour] = useState<TransferTourOption | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [step, setStep] = useState<TransferStep>("vehicles");
  const [passengerDetails, setPassengerDetails] =
    useState<TransferBookingDetailsFormValues | null>(null);
  const [bookingReference, setBookingReference] = useState<string | null>(null);

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goToDetail() {
    if (!selectedTour) return;
    router.push(buildTransferTourDetailHref(lang, selectedTour, params));
  }

  function backToVehicles() {
    setStep("vehicles");
    scrollTop();
  }

  function goToPayment(values: TransferBookingDetailsFormValues) {
    setPassengerDetails(values);
    setStep("payment");
    scrollTop();
  }

  function backToDetails() {
    setStep("details");
    scrollTop();
  }

  function completeBooking(reference: string) {
    setBookingReference(reference);
    setStep("success");
    scrollTop();
  }

  const quotedTotal = quote?.total ?? null;
  const selectedPrice = quotedTotal ?? selectedTour?.price ?? 0;
  const legPrice =
    trip.hasReturn && quotedTotal === null
      ? selectedPrice / 2
      : trip.hasReturn && quote?.outbound
        ? (quote.outbound as { price_cents?: number }).price_cents
          ? ((quote.outbound as { price_cents: number }).price_cents) / 100
          : selectedPrice / 2
        : selectedPrice;

  const mapSrc = useMemo(
    () => transferMapEmbedUrl(trip.mapFrom, trip.mapTo, trip.isHourly),
    [trip.mapFrom, trip.mapTo, trip.isHourly],
  );

  const passengerName = passengerDetails
    ? `${passengerDetails.firstName} ${passengerDetails.lastName}`.trim()
    : "";

  if (step === "success" && bookingReference && passengerDetails) {
    return (
      <TransferBookingSuccess
        dict={dict}
        lang={lang}
        reference={bookingReference}
        passengerName={passengerName}
        email={passengerDetails.email}
      />
    );
  }

  return (
    <div className="relative -mt-[4.25rem] min-h-[100dvh] bg-zinc-50 pt-[4.25rem] pb-8">
      <div className={cn(siteContentClassName, "py-8 lg:py-10")}>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_min(100%,380px)] xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-6">
            {step === "vehicles" ? (
              <>
                <TransferRouteMapSection
                  mapSrc={mapSrc}
                  pickupPrefix={tp.mapPickupPrefix}
                  pickupLabel={trip.fromLabel}
                />
                <TransferVatNotice message={tp.vatNotice} />
                <div className="relative pb-3">
                  <TransferTourList
                    dict={dict}
                    params={params}
                    selectedId={selectedTour?.id ?? ""}
                    onSelect={setSelectedTour}
                  />
                  <TransferContinueBar
                    yourChoiceLabel={tp.yourChoice}
                    selectedName={selectedTour?.title ?? tp.yourChoice}
                    continueLabel={tp.continue}
                    onContinue={goToDetail}
                    disabled={!selectedTour}
                  />
                </div>
              </>
            ) : null}

            {step === "details" ? (
              <TransferBookingDetails
                dict={dict}
                initialValues={passengerDetails}
                onBack={backToVehicles}
                onContinue={goToPayment}
              />
            ) : null}

            {step === "payment" ? (
              <TransferPaymentStep
                dict={dict}
                lang={lang}
                onBack={backToDetails}
                onComplete={completeBooking}
              />
            ) : null}
          </div>

          <TransferBookingSidebar
            dict={dict}
            trip={trip}
            totalPrice={selectedPrice}
            legPrice={legPrice}
            onEdit={() => setEditOpen(true)}
          />
        </div>
      </div>

      <TransferEditModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        dict={dict}
        lang={lang}
        initial={editInitial}
      />
    </div>
  );
}
