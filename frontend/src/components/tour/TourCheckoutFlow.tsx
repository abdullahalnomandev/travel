"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gift,
  Lock,
  ThumbsUp,
  Ticket,
  Users,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { buildCreateOrderPayload } from "@/lib/tour/build-create-order-payload";
import {
  computeTourBookingTotal,
  type TourGuestCounts,
} from "@/lib/tour/booking";
import type { TourCheckoutUrlContext } from "@/lib/tour/parse-tour-checkout-context";
import { getApiErrorMessage, getCouponApplyErrorMessage } from "@/utils/apiError";
import { useGetMeQuery } from "@/redux/fetures/auth/profile";
import { useAuthToken } from "@/hooks/useAuthToken";
import { getClientSessionEmail } from "@/lib/auth/client-session";
import { getStoredUser, personalDetailsFromUser } from "@/utils/auth";
import type { AppliedCoupon } from "./TourDetailBookingContext";
import { WORLD_COUNTRY_NAMES } from "@/lib/countries/world-countries";
import { cn } from "@/lib/utils";
import { formatCouponMoney } from "@/components/tour-details/tour-coupon-apply";
import { checkoutCurrencyCode } from "@/lib/currency";
import { appliedOrderTotals } from "@/utils/pricingCategories";
import {
  findAvailabilitySlot,
  getTourPricingCategories,
  livePricesFromSlot,
  optionAllowedStartTimeIds,
  subtotalCentsFromPassengers,
} from "@/utils/pricingCategories";
import { getTourDetailCopy } from "./tour-detail-copy";
import type { TourListing } from "./tour-listings";
import InternationalPhoneField from "@/components/ui/InternationalPhoneField";
import {
  phoneRule,
} from "@/utils/phoneValidation";
import { countryFromE164 } from "@/lib/phone/countries";
import { flattenBokunQuestions } from "@/utils/bokunQuestions";
import { email as emailRule } from "@/utils/validationRules";
import {
  useGetTourAvailabilityQuery,
  useGetTourCheckoutQuestionsQuery,
} from "@/redux/fetures/tours/publicToursApi";
import BokunCheckoutQuestionFields from "@/components/tour/BokunCheckoutQuestionFields";
import { localizeBokunQuestionGroups } from "@/lib/dictionaries/bokun-checkout-question-locale";
import { transferForRate } from "@/components/booking/PickupPlaceSelect";
import { tourDetailPath } from "@/lib/tours/tour-public-path";
import {
  useCreateOrderMutation,
  useGetTourQuery,
  useValidateCouponMutation,
} from "@/redux/fetures/orders/orderApi";
import { tourAvailabilityQueryRange } from "@/lib/tours/tour-availability-dates";
import {
  validateGuestTravelFields,
  type GuestTravelFields,
} from "@/lib/tour/guest-travel-validation";
import {
  BookingPolicyNotice,
  BookingTermsAcknowledgement,
} from "@/components/checkout/BookingPolicyCheckoutBlock";
import { siteHeaderOffset } from "@/lib/site-header-offset";
import {
  CheckoutDatePicker,
  CheckoutSelect,
} from "@/components/checkout/checkout-form-controls";

type Step = "details" | "payment";

type GuestInfo = GuestTravelFields;

const EMPTY_GUEST: GuestInfo = {
  nationality: "",
  dob: "",
  passportId: "",
  passportExpiry: "",
};

const PICKUP_SUGGESTIONS = [
  "Galaxy Apart Hotel — Sultan Ahmet mahellesi oyuncu sokak 33, 34110 Istanbul",
  "Sirkeci Station — Hoca Paşa, 34110 Istanbul",
  "Taksim Square — Gümüşsuyu, 34437 Istanbul",
];

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/* ------------------------------------------------------------------ */

const INK = "text-[#111a3a]";
const GOLD_TEXT = "text-[var(--accent)]";
const GOLD_GRADIENT =
  "bg-gradient-to-r from-[color-mix(in_srgb,var(--accent),#000_30%)] to-[var(--accent)]";

const inputBase =
  "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:ring-2";
const inputOk =
  "border-zinc-200 focus:border-[var(--accent)] focus:ring-[var(--accent)]/20";
const inputBad =
  "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-200";

/** Same as inputOk/inputBad but for composite fields (phone) using :focus-within */
const inputOkWithin =
  "border-zinc-200 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent)]/20";
const inputBadWithin =
  "border-red-400 bg-red-50/40 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-200";

function fmtMoney(currencyCode: string, n: number) {
  return formatCouponMoney(Math.round(n * 100), currencyCode);
}

function fmtGuests(
  guests: TourGuestCounts,
  labels: Record<keyof TourGuestCounts, string>,
) {
  return (Object.keys(guests) as (keyof TourGuestCounts)[])
    .filter((k) => guests[k] > 0)
    .map((k) => `${guests[k]} ${labels[k]}`)
    .join(", ");
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function TourCheckoutFlow({
  dict,
  lang,
  tour,
  tourId,
  tourDate,
  tourDateStr,
  guests,
  checkoutContext,
  paymentCancelled = false,
  accountEmail,
  requireTravelDocs = true,
  pickupOptions = PICKUP_SUGGESTIONS,
}: {
  dict: Dictionary;
  lang: Locale;
  tour: TourListing;
  tourId: string;
  tourDate: Date;
  tourDateStr: string;
  guests: TourGuestCounts;
  checkoutContext: TourCheckoutUrlContext;
  paymentCancelled?: boolean;
  /** Shown as "Booking with your account: …" when the user is signed in. */
  accountEmail?: string;
  /** Show nationality / DOB / passport fields per guest. */
  requireTravelDocs?: boolean;
  pickupOptions?: string[];
}) {
  const c = dict.tourPage.checkout;
  const d = getTourDetailCopy(dict);
  const currencyCode = checkoutCurrencyCode(tour.currencyCode);
  const phoneInvalidMsg = c.phoneInvalid;
  const validatePhone = useMemo(
    () => phoneRule({ ukOnly: false, invalidMessage: phoneInvalidMsg }),
    [phoneInvalidMsg],
  );

  const [step, setStep] = useState<Step>("details");
  const [submitted, setSubmitted] = useState(false);
  const [policiesAccepted, setPoliciesAccepted] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState(accountEmail ?? "");
  const [phone, setPhone] = useState("");
  const [phoneBlurred, setPhoneBlurred] = useState(false);

  const [pickup] = useState(pickupOptions[0] ?? "");
  const [pickupNotes, setPickupNotes] = useState("");
  const [pickupPlaceId, setPickupPlaceId] = useState<number | null>(() => {
    const raw = checkoutContext.pickupPlaceId;
    if (raw == null || raw === "") return null;
    const n = Number.parseInt(String(raw), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  });
  const [dropoffPlaceId, setDropoffPlaceId] = useState<number | null>(() => {
    const raw = checkoutContext.dropoffPlaceId;
    if (raw == null || raw === "") return null;
    const n = Number.parseInt(String(raw), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  });
  const [requests, setRequests] = useState("");

  const { data: apiTour } = useGetTourQuery(tourId);
  /** Orders/coupons need DB id; `tourId` prop may be a slug from the URL. */
  const numericTourId = String(
    (apiTour as { id?: string | number } | undefined)?.id ?? tour.id,
  );
  const fromBokun = Boolean(apiTour?.from_bokun);
  const availabilityRange = useMemo(() => tourAvailabilityQueryRange(90), []);
  const { data: availability } = useGetTourAvailabilityQuery(
    { tourId, ...availabilityRange },
    { skip: !fromBokun },
  );
  const selectedBokunOption = useMemo(() => {
    const options =
      (apiTour?.options as Array<{ id?: string | number; bokun_rate_id?: string | number }>) ??
      [];
    const optionId = checkoutContext.optionId;
    if (optionId == null) return null;
    return options.find((row) => String(row.id) === String(optionId)) ?? null;
  }, [apiTour?.options, checkoutContext.optionId]);
  const transfer = useMemo(
    () => transferForRate(availability, selectedBokunOption?.bokun_rate_id),
    [availability, selectedBokunOption?.bokun_rate_id],
  );
  const tourTimeForApi =
    checkoutContext.time ||
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(
      tourDate,
    );
  const dateSlots = useMemo(() => {
    const slots = (availability as { slots?: Array<{ date?: string }> } | undefined)?.slots;
    if (!Array.isArray(slots)) return [];
    return slots.filter((slot) => String(slot.date ?? "") === tourDateStr);
  }, [availability, tourDateStr]);
  const resolvedStartTimeId = useMemo(() => {
    if (checkoutContext.startTimeId) return checkoutContext.startTimeId;
    if (!dateSlots.length || !selectedBokunOption) return null;
    const slot = findAvailabilitySlot(
      dateSlots,
      tourTimeForApi,
      selectedBokunOption.bokun_rate_id,
      optionAllowedStartTimeIds(selectedBokunOption),
    );
    const id = slot?.start_time_id;
    return id != null && id !== "" ? String(id) : null;
  }, [
    checkoutContext.startTimeId,
    dateSlots,
    selectedBokunOption,
    tourTimeForApi,
  ]);
  const bokunPickupRequired =
    fromBokun && transfer.pickupRequired && transfer.pickupPlaces.length > 0;
  const bokunDropoffRequired =
    fromBokun && transfer.dropoffRequired && transfer.dropoffPlaces.length > 0;
  const tourDetailHref = localeHref(lang, tourDetailPath(tour));
  const resolvedPickupPlaceId = pickupPlaceId;
  const resolvedDropoffPlaceId =
    dropoffPlaceId ?? (bokunDropoffRequired ? null : resolvedPickupPlaceId);

  const totalGuests = Math.max(
    1,
    Object.values(guests).reduce((a, b) => a + b, 0),
  );
  const [guestInfo, setGuestInfo] = useState<GuestInfo[]>(() =>
    Array.from({ length: totalGuests }, () => ({ ...EMPTY_GUEST })),
  );

  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const [bokunAnswers, setBokunAnswers] = useState<Record<string, string>>({});
  const [phoneServerError, setPhoneServerError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "rapyd">("stripe");
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [createOrder] = useCreateOrderMutation();
  const [validateCoupon] = useValidateCouponMutation();
  const { token } = useAuthToken();
  const { data: meData } = useGetMeQuery(undefined, { skip: !token });

  // 15-minute hold timer
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  useEffect(() => {
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const timer = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const signedInEmail = useMemo(() => {
    if (accountEmail?.trim()) return accountEmail.trim();
    if (meData?.user?.email) return String(meData.user.email);
    const stored = getStoredUser();
    if (stored?.email) return String(stored.email);
    return getClientSessionEmail();
  }, [accountEmail, meData]);

  useEffect(() => {
    setPhoneServerError(null);
  }, [phone]);

  useEffect(() => {
    const stored = getStoredUser();
    const sessionEmail = getClientSessionEmail();
    const defaults = personalDetailsFromUser(
      stored,
      accountEmail ?? sessionEmail,
    );
    if (defaults.firstName) setFirstName(defaults.firstName);
    if (defaults.lastName) setLastName(defaults.lastName);
    if (defaults.email) setEmail(defaults.email);
    if (defaults.phone) setPhone(defaults.phone);
  }, [accountEmail]);

  useEffect(() => {
    const user = meData?.user;
    if (!user) return;
    const defaults = personalDetailsFromUser(user, accountEmail ?? getClientSessionEmail());
    setFirstName((prev) => prev || defaults.firstName);
    setLastName((prev) => prev || defaults.lastName);
    setEmail((prev) => prev || defaults.email);
    setPhone((prev) => prev || defaults.phone);
  }, [meData, accountEmail]);

  const fallbackSubtotalCents = useMemo(
    () => Math.round(computeTourBookingTotal(tour.originalPrice ?? tour.price, guests) * 100),
    [tour.originalPrice, tour.price, guests],
  );

  const pricingCents = useMemo(() => {
    let subtotalCents =
      checkoutContext.subtotalCents
      ?? appliedCoupon?.subtotal_amount
      ?? fallbackSubtotalCents;

    if (
      apiTour &&
      checkoutContext.passengers.length > 0 &&
      dateSlots.length > 0 &&
      selectedBokunOption
    ) {
      const slot = findAvailabilitySlot(
        dateSlots,
        tourTimeForApi,
        selectedBokunOption.bokun_rate_id,
        optionAllowedStartTimeIds(selectedBokunOption),
      );
      const live = livePricesFromSlot(slot, selectedBokunOption.bokun_rate_id);
      const categories = getTourPricingCategories(apiTour);
      subtotalCents = subtotalCentsFromPassengers(
        checkoutContext.passengers,
        categories,
        live,
        apiTour,
      );
    }

    const totals = appliedOrderTotals(apiTour ?? tour, appliedCoupon, subtotalCents);
    return {
      subtotalCents,
      discountCents: totals.discountCents,
      totalCents: totals.totalCents,
    };
  }, [
    apiTour,
    appliedCoupon,
    checkoutContext.passengers,
    checkoutContext.subtotalCents,
    dateSlots,
    fallbackSubtotalCents,
    selectedBokunOption,
    tour,
    tourTimeForApi,
  ]);

  const subtotal = pricingCents.subtotalCents / 100;
  const discount = pricingCents.discountCents / 100;
  const total = pricingCents.totalCents / 100;
  const guestLine = fmtGuests(guests, d.guestLabels);

  const tourTimeDisplay = checkoutContext.time || tourTimeForApi;

  const checkoutQuestionsBody = useMemo(() => {
    if (!checkoutContext.optionId) return null;
    return {
      tourId,
      tour_option_id: Number(checkoutContext.optionId),
      tour_date: tourDateStr,
      tour_time: tourTimeForApi,
      ...(resolvedStartTimeId
        ? { bokun_start_time_id: Number(resolvedStartTimeId) }
        : {}),
      ...(resolvedPickupPlaceId
        ? { bokun_pickup_place_id: resolvedPickupPlaceId }
        : {}),
      ...(resolvedDropoffPlaceId
        ? { bokun_dropoff_place_id: resolvedDropoffPlaceId }
        : {}),
      ...(checkoutContext.passengers.length
        ? { passengers: checkoutContext.passengers }
        : { adults: guests.adult, children: guests.child }),
    };
  }, [
    tourId,
    tourDateStr,
    tourTimeForApi,
    checkoutContext.optionId,
    resolvedStartTimeId,
    checkoutContext.passengers,
    resolvedPickupPlaceId,
    resolvedDropoffPlaceId,
    guests.adult,
    guests.child,
  ]);

  const { data: bokunQuestionGroups, isFetching: bokunQuestionsLoading } =
    useGetTourCheckoutQuestionsQuery(checkoutQuestionsBody!, {
      skip: !checkoutQuestionsBody,
    });

  const localizedBokunQuestionGroups = useMemo(
    () => localizeBokunQuestionGroups(lang, bokunQuestionGroups ?? null),
    [lang, bokunQuestionGroups],
  );

  function couponValidateBody(code: string) {
    return {
      code: code.trim(),
      tour_id: numericTourId,
      tour_option_id: checkoutContext.optionId!,
      tour_date: tourDateStr,
      ...(resolvedStartTimeId
        ? { bokun_start_time_id: Number(resolvedStartTimeId) }
        : {}),
      ...(checkoutContext.passengers.length
        ? { passengers: checkoutContext.passengers }
        : { adults: guests.adult, children: guests.child }),
    };
  }

  useEffect(() => {
    const code = checkoutContext.couponCode?.trim();
    if (!code || !checkoutContext.optionId) return;

    let cancelled = false;
    validateCoupon(couponValidateBody(code))
      .unwrap()
      .then((result) => {
        if (!cancelled) {
          setAppliedCoupon(result as AppliedCoupon);
          setPromoInput(code);
        }
      })
      .catch(() => {
        /* URL coupon may have expired; user can re-apply manually */
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once from URL
  }, []);

  function updateGuest(i: number, patch: Partial<GuestInfo>) {
    setGuestInfo((prev) => prev.map((g, idx) => (idx === i ? { ...g, ...patch } : g)));
  }

  async function applyPromo() {
    const code = promoInput.trim();
    if (!code) {
      setPromoError(c.promoInvalid);
      return;
    }
    if (!checkoutContext.optionId) {
      setPromoError(c.optionRequired);
      return;
    }
    setPromoError(null);
    try {
      const result = await validateCoupon(couponValidateBody(code)).unwrap();
      setAppliedCoupon(result as AppliedCoupon);
    } catch (err) {
      setAppliedCoupon(null);
      setPromoError(getCouponApplyErrorMessage(err, c.promoInvalid));
    }
  }

  function removePromo() {
    setAppliedCoupon(null);
    setPromoInput("");
    setPromoError(null);
  }

  const required = c.required;
  const phoneFieldError = (() => {
    const raw = phone.trim();
    if (!raw) return `${c.phoneLabel} ${required}`;
    return validatePhone(raw) || "";
  })();
  const emailFieldError = (() => {
    const raw = email.trim();
    if (!raw) return `${c.emailLabel} ${required}`;
    const msg = emailRule()(raw);
    return msg || "";
  })();

  const errors = {
    firstName: !firstName.trim() ? `${c.firstName} ${required}` : "",
    lastName: !lastName.trim() ? `${c.lastName} ${required}` : "",
    email: emailFieldError,
    phone: phoneFieldError,
    pickup: "",
    pickupPlaceId:
      bokunPickupRequired && !resolvedPickupPlaceId ? d.pickupLocationRequired : "",
    dropoffPlaceId:
      bokunDropoffRequired && !dropoffPlaceId ? c.dropoffRequired : "",
  };

  const bokunFieldErrors = useMemo(() => {
    const out: Record<string, string> = {};
    if (!localizedBokunQuestionGroups) return out;
    flattenBokunQuestions(localizedBokunQuestionGroups).forEach((question) => {
      const value = bokunAnswers[question.key];
      const raw = value === undefined || value === null ? "" : String(value).trim();
      const format = String(question.data_format || "").toUpperCase();

      if (question.required && raw === "") {
        out[question.key] = `${question.label} ${required}`;
        return;
      }

      if (raw && format === "PHONE_NUMBER") {
        const msg = validatePhone(raw);
        if (msg) out[question.key] = msg;
      }
    });
    return out;
  }, [localizedBokunQuestionGroups, bokunAnswers, required, validatePhone]);

  const guestTravelMessages = useMemo(
    () => ({
      nationalityRequired: `${c.nationality} ${required}`,
      dobRequired: `${c.dob} ${required}`,
      dobInvalid: c.dobInvalid,
      dobFuture: c.dobFuture,
      passportIdRequired: `${c.passportId} ${required}`,
      passportIdInvalid: c.passportIdInvalid,
      passportExpiryRequired: `${c.passportExpiry} ${required}`,
      passportExpiryInvalid: c.passportExpiryInvalid,
      passportExpired: c.passportExpired,
    }),
    [c, required],
  );

  const guestFieldErrors = useMemo(() => {
    if (!requireTravelDocs) return [];
    return guestInfo.map((guest) =>
      validateGuestTravelFields(guest, guestTravelMessages, { activityDate: tourDate }),
    );
  }, [requireTravelDocs, guestInfo, guestTravelMessages, tourDate]);

  const requestedInfoError =
    submitted && requests.trim().length > 2000 ? c.requestedInfoTooLong : "";

  const guestsValid =
    !requireTravelDocs
    || guestFieldErrors.every((errors) => Object.keys(errors).length === 0);

  const detailsValid =
    !Object.values(errors).some(Boolean) &&
    guestsValid &&
    !requestedInfoError &&
    Object.keys(bokunFieldErrors).length === 0 &&
    !bokunQuestionsLoading;

  function scrollToFirstInvalid() {
    document
      .querySelector("[data-invalid='true']")
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function continueToPayment(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (bokunQuestionsLoading) return;
    if (!detailsValid) {
      scrollToFirstInvalid();
      return;
    }
    setStep("payment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitPayment(e: React.FormEvent) {
    e.preventDefault();
    if (paymentMethod !== "stripe" && paymentMethod !== "rapyd") return;

    setSubmitted(true);
    if (!detailsValid) {
      setPayError(null);
      setStep("details");
      window.scrollTo({ top: 0, behavior: "smooth" });
      requestAnimationFrame(() => scrollToFirstInvalid());
      return;
    }

    const optionId = checkoutContext.optionId;
    if (!optionId) {
      setPayError(c.optionRequired);
      return;
    }

    if (bokunPickupRequired && !resolvedPickupPlaceId) {
      setPayError(`${d.pickupLocationRequired} ${c.backToTour}`);
      setStep("details");
      setSubmitted(true);
      return;
    }
    if (bokunDropoffRequired && !dropoffPlaceId) {
      setPayError(`${c.dropoffRequired} ${c.backToTour}`);
      setStep("details");
      setSubmitted(true);
      return;
    }

    if (!policiesAccepted) {
      setPayError(c.termsAckRequired);
      requestAnimationFrame(() => scrollToFirstInvalid());
      return;
    }

    const tourTime = tourTimeForApi;

    const notesParts = [
      pickup ? `Pickup: ${pickup}` : "",
      pickupNotes.trim(),
      requests.trim(),
    ].filter(Boolean);

    setSubmitting(true);
    setPayError(null);

    const paymentCountry =
      countryFromE164(phone.trim())?.iso2?.toUpperCase() ?? "IS";

    try {
      const result = await createOrder(
        buildCreateOrderPayload({
          tourId: numericTourId,
          tourOptionId: optionId,
          tourDate: tourDateStr,
          tourTime,
          guests,
          passengers: checkoutContext.passengers,
          firstName,
          lastName,
          email,
          phone: phone.trim(),
          notes: notesParts.join("\n") || undefined,
          couponCode: appliedCoupon?.code ?? checkoutContext.couponCode,
          startTimeId: resolvedStartTimeId,
          pickupPlaceId: resolvedPickupPlaceId
            ? String(resolvedPickupPlaceId)
            : null,
          dropoffPlaceId: resolvedDropoffPlaceId
            ? String(resolvedDropoffPlaceId)
            : null,
          paymentMethod,
          paymentCountry,
          frontendLocale: lang,
          checkoutReturnQuery:
            typeof window !== "undefined" ? window.location.search.replace(/^\?/, "") : undefined,
          bokunAnswers:
            Object.keys(bokunAnswers).length > 0 ? bokunAnswers : undefined,
        }),
      ).unwrap();

      const redirectUrl =
        (result as { checkout_url?: string }).checkout_url ??
        (result as { success_url?: string }).success_url;

      if (redirectUrl) {
        window.location.href = redirectUrl;
        return;
      }

      setPayError(c.paymentStartFailed);
    } catch (err) {
      const msg = getApiErrorMessage(err, c.paymentStartFailed);
      if (/phone number/i.test(msg)) {
        setPayError(null);
        setPhoneServerError(phoneInvalidMsg);
        setStep("details");
        setSubmitted(true);
        requestAnimationFrame(() => scrollToFirstInvalid());
        return;
      }
      setPayError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const money = (amount: number) =>
    formatCouponMoney(Math.round(amount * 100), currencyCode);

  /* ------------------------------ layout ------------------------------ */
  return (
    <div className="bg-white pb-24 pt-8">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Stepper
          current={step === "payment" ? 2 : 1}
          labels={[c.stepContact, c.stepPayment]}
        />

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* ------------------------- left column ------------------------- */}
          <div className="min-w-0">
            {/* <div className="mb-6 inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-500">
              <Clock className="size-4" aria-hidden />
              {secondsLeft > 0
                ? c.holdSpot.replace("{time}", timer)
                : c.holdExpired}
            </div> */}

            {paymentCancelled ? (
              <div
                className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
                role="alert"
              >
                {c.paymentCancelled}
              </div>
            ) : null}

            {step === "details" ? (
              <form onSubmit={continueToPayment} noValidate>
                <h1 className={cn("text-2xl font-bold", INK)}>
                  {c.checkDetails}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                  <Lock className="size-3.5" aria-hidden />
                  {c.fastSecure}
                </p>
                {token && signedInEmail ? (
                  <p className="mt-3 text-sm text-zinc-600">
                    {c.bookingWithAccount}{" "}
                    <span className={cn("font-semibold", INK)}>{signedInEmail}</span>
                  </p>
                ) : null}

                {submitted && (errors.pickupPlaceId || errors.dropoffPlaceId) ? (
                  <p
                    className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                    role="alert"
                  >
                    {errors.pickupPlaceId || errors.dropoffPlaceId}{" "}
                    <Link href={tourDetailHref} className="font-semibold underline">
                      {c.backToTour}
                    </Link>
                  </p>
                ) : null}

                <SectionTitle className="mt-6">
                  {c.personalDetails}
                </SectionTitle>
                <div className="mt-3 rounded-xl border border-zinc-200 p-5">
                  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <TextField
                      id="first-name"
                      label={c.firstName}
                      placeholder={c.firstNamePlaceholder}
                      value={firstName}
                      onChange={setFirstName}
                      error={submitted ? errors.firstName : ""}
                      autoComplete="given-name"
                    />
                    <TextField
                      id="last-name"
                      label={c.lastName}
                      placeholder={c.lastNamePlaceholder}
                      value={lastName}
                      onChange={setLastName}
                      error={submitted ? errors.lastName : ""}
                      autoComplete="family-name"
                    />
                    <TextField
                      id="email"
                      type="email"
                      label={c.emailLabel}
                      placeholder={c.emailPlaceholder}
                      value={email}
                      onChange={setEmail}
                      error={submitted ? errors.email : ""}
                      autoComplete="email"
                    />
                    <div
                      data-invalid={
                        (submitted || phoneBlurred) && !!(errors.phone || phoneServerError)
                      }
                    >
                      <Label htmlFor="phone">
                        {c.phoneLabel}
                        <Req />
                      </Label>
                      <InternationalPhoneField
                        inputId="phone"
                        variant="outlined"
                        value={phone}
                        onChange={setPhone}
                        onBlur={() => setPhoneBlurred(true)}
                        defaultCountry="GB"
                        placeholder={c.phonePlaceholderUk}
                        invalid={
                          (submitted || phoneBlurred) && !!(errors.phone || phoneServerError)
                        }
                        className={cn(
                          "mt-1.5",
                          (submitted || phoneBlurred) && (errors.phone || phoneServerError)
                            ? inputBadWithin
                            : inputOkWithin,
                        )}
                      />
                      {(submitted || phoneBlurred) && (errors.phone || phoneServerError) ? (
                        <ErrorText>{errors.phone || phoneServerError}</ErrorText>
                      ) : null}
                    </div>
                  </div>
                </div>

                <h2 className={cn("mt-10 text-lg font-bold", INK)}>
                  {c.provider}
                </h2>

                <div className="mt-4 flex items-center gap-3 rounded-xl border border-zinc-200 p-3">
                  <TourThumb tour={tour} className="size-12" />
                  <div className="min-w-0">
                    <p className={cn("truncate text-sm font-semibold", INK)}>{tour.title}</p>
                    <p className="text-xs text-zinc-500">
                      {fmtDateTime(tourDate, lang, c.dateTimeAt, tourTimeDisplay)}
                    </p>
                  </div>
                </div>

                {bokunQuestionsLoading ? (
                  <p className="mt-6 text-sm text-zinc-500">
                    {c.loadingProviderFields}
                  </p>
                ) : null}

                <BokunCheckoutQuestionFields
                  groups={localizedBokunQuestionGroups}
                  answers={bokunAnswers}
                  fieldErrors={bokunFieldErrors}
                  showErrors={submitted}
                  onAnswer={(key, value) =>
                    setBokunAnswers((prev) => ({ ...prev, [key]: value }))
                  }
                  sectionTitleClassName={cn("text-base font-bold", INK)}
                  lang={lang}
                  selectPlaceholder={c.select}
                />

                {/* Guests */}
                {requireTravelDocs
                  ? guestInfo.map((g, i) => {
                    const guestErrors = submitted ? guestFieldErrors[i] ?? {} : {};
                    return (
                      <div key={i} className="mt-8">
                        <SectionTitle>
                          {c.guest} {i + 1}
                        </SectionTitle>
                        <div className="mt-3 rounded-xl border border-zinc-200 p-5">
                          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                            <div
                              className="sm:col-span-2"
                              data-invalid={Boolean(guestErrors.nationality)}
                            >
                              <Label htmlFor={`nat-${i}`}>
                                {c.nationality}
                                <Req />
                              </Label>
                              <CheckoutSelect
                                id={`nat-${i}`}
                                value={g.nationality}
                                onChange={(v) => updateGuest(i, { nationality: v })}
                                placeholder={c.select}
                                invalid={Boolean(guestErrors.nationality)}
                                className="mt-1.5"
                                options={WORLD_COUNTRY_NAMES.map((n) => ({
                                  label: n,
                                  value: n,
                                }))}
                              />
                              {guestErrors.nationality ? (
                                <ErrorText>{guestErrors.nationality}</ErrorText>
                              ) : null}
                            </div>
                            <DateField
                              id={`dob-${i}`}
                              label={c.dob}
                              value={g.dob}
                              onChange={(v) => updateGuest(i, { dob: v })}
                              error={guestErrors.dob ?? ""}
                              disabled={(date) => {
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                return date > today;
                              }}
                            />
                            <TextField
                              id={`passport-${i}`}
                              label={c.passportId}
                              value={g.passportId}
                              onChange={(v) => updateGuest(i, { passportId: v })}
                              error={guestErrors.passportId ?? ""}
                            />
                            <DateField
                              id={`expiry-${i}`}
                              label={c.passportExpiry}
                              value={g.passportExpiry}
                              onChange={(v) => updateGuest(i, { passportExpiry: v })}
                              error={guestErrors.passportExpiry ?? ""}
                              className="sm:col-span-2"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                  : null}

                <div className="mt-8" data-invalid={Boolean(requestedInfoError)}>
                  <SectionTitle>{c.requestedInfo}</SectionTitle>
                  <p className="mt-1 text-sm text-zinc-600">
                    {c.requestedInfoHint}
                  </p>
                  <textarea
                    rows={4}
                    maxLength={2000}
                    value={requests}
                    onChange={(e) => setRequests(e.target.value)}
                    placeholder={c.typeHere}
                    aria-invalid={Boolean(requestedInfoError)}
                    className={cn(
                      inputBase,
                      requestedInfoError ? inputBad : inputOk,
                      "mt-2 resize-none",
                    )}
                  />
                  {requestedInfoError ? <ErrorText>{requestedInfoError}</ErrorText> : null}
                </div>

                <p className="mt-6 text-xs leading-relaxed text-zinc-500">{c.shareNotice}</p>

                <button
                  type="submit"
                  className={cn(
                    "mt-5 cursor-pointer w-full rounded-full py-3.5 text-sm font-bold text-white transition hover:brightness-105",
                    GOLD_GRADIENT,
                  )}
                >
                  {c.goToPayment}
                </button>

                <ul className="mt-5 space-y-3">
                  <TrustRow title={c.securePayment} sub={c.payNextStep} />
                  <TrustRow title={d.freeCancellation} sub={c.untilBefore} />
                </ul>
              </form>
            ) : (
              <form onSubmit={submitPayment} noValidate>
                <div className="mb-6 space-y-4">
                  <BookingPolicyNotice lang={lang} c={c} />
                  <BookingTermsAcknowledgement
                    lang={lang}
                    c={c}
                    checked={policiesAccepted}
                    onChange={(value) => {
                      setPoliciesAccepted(value);
                      if (value) setPayError(null);
                    }}
                    showError={submitted}
                  />
                </div>
                <PaymentMethodPanel
                  title={c.paymentMethod}
                  subtitle={c.paymentMethodSubtitle}
                  totalLabel={c.totalToPay}
                  taxesNote={c.taxesIncluded}
                  totalFormatted={money(total)}
                  payLabel={paymentMethod === "rapyd" ? c.payWithRapyd : c.payWithStripe}
                  redirectNote={
                    paymentMethod === "rapyd" ? c.rapydRedirect : c.stripeRedirect
                  }
                  stripeSubtitle={c.stripePaySubtitle}
                  rapydName={c.rapydName}
                  rapydSubtitle={c.rapydPaySubtitle}
                  paypalName={c.paypalName}
                  paypalDescription={c.paypalDescription}
                  revolutName={c.revolutName}
                  revolutDescription={c.revolutDescription}
                  processingLabel={c.processingPayment}
                  submitting={submitting}
                  paymentMethod={paymentMethod}
                  onSelectStripe={() => setPaymentMethod("stripe")}
                  onSelectRapyd={() => setPaymentMethod("rapyd")}
                  comingSoonLabel={c.comingSoon}
                  trustItems={[c.trustPci, c.trustEncryption, c.trustCardDetails]}
                  payError={payError}
                />
              </form>
            )}
          </div>

          {/* ------------------------- right column ------------------------ */}
          <aside
            className={cn(
              "min-w-0",
              "lg:sticky lg:flex lg:h-[calc(100dvh-var(--site-header-offset))] lg:items-center",
              siteHeaderOffset.stickyTop,
            )}
          >
            <div className="w-full">
              <OrderSummary
                tour={tour}
                tourDate={tourDate}
                lang={lang}
                guestLine={guestLine}
                currencyCode={currencyCode}
                subtotal={subtotal}
                discount={discount}
                total={total}
                title={c.summaryTitle}
                topRated={c.topRated}
                packageName={tour.title}
                freeCancel={d.freeCancellation}
                untilBefore={c.untilBefore}
                greatValue={c.greatValue}
                greatValueSub={c.greatValueSub}
                promoLabel={c.promoOrGift}
                dateTimeSep={c.summaryStartsAt}
                tourTimeDisplay={tourTimeDisplay}
                totalLabel={c.total}
                subtotalLabel={c.subtotal}
                taxesNote={c.taxesIncluded}
                discountLabel={c.discount}
                promoOpen={promoOpen}
                onTogglePromo={() => setPromoOpen((o) => !o)}
                promoInput={promoInput}
                onPromoInput={(v) => {
                  setPromoInput(v.toUpperCase());
                  setPromoError(null);
                }}
                onApplyPromo={applyPromo}
                onRemovePromo={removePromo}
                applyLabel={c.promoApply}
                promoPlaceholder={c.promoPlaceholder}
                promoError={promoError}
                appliedCoupon={appliedCoupon}
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

const CHECKOUT_DATE_LOCALE: Record<string, string> = {
  en: "en-US",
  zh: "zh-CN",
  ar: "ar",
  es: "es",
  fr: "fr",
  de: "de",
  it: "it",
};

function fmtDateTime(
  date: Date,
  lang: string,
  timeSep: string,
  timeOverride?: string,
) {
  const locale = CHECKOUT_DATE_LOCALE[lang] ?? lang;
  const day = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const time =
    timeOverride?.trim() ||
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  return `${day}${timeSep}${time}`;
}

const PAYMENT_GOLD = "#c5a028";

const PAYMENT_LOGOS = {
  stripe: "https://bestinrometour.com/images/payment/stripe.png",
  paypal: "https://bestinrometour.com/images/payment/paypal.png",
  revolut: "https://bestinrometour.com/images/payment/revolut.png",
} as const;

const CARD_BRAND_LOGOS = [
  {
    src: "https://bestinrometour.com/images/payment/visa.png",
    alt: "Visa",
    width: 36,
    height: 24,
  },
  {
    src: "https://bestinrometour.com/images/payment/mastercard.png",
    alt: "Mastercard",
    width: 36,
    height: 24,
  },
  {
    src: "https://bestinrometour.com/images/payment/amex.png",
    alt: "American Express",
    width: 36,
    height: 24,
  },
] as const;

function PaymentMethodPanel({
  title,
  subtitle,
  totalLabel,
  taxesNote,
  totalFormatted,
  payLabel,
  redirectNote,
  stripeSubtitle,
  rapydName,
  rapydSubtitle,
  paypalName,
  paypalDescription,
  revolutName,
  revolutDescription,
  processingLabel,
  submitting,
  paymentMethod,
  onSelectStripe,
  onSelectRapyd,
  comingSoonLabel,
  trustItems,
  payError,
}: {
  title: string;
  subtitle: string;
  totalLabel: string;
  taxesNote: string;
  totalFormatted: string;
  payLabel: string;
  redirectNote: string;
  stripeSubtitle: string;
  rapydName: string;
  rapydSubtitle: string;
  paypalName: string;
  paypalDescription: string;
  revolutName: string;
  revolutDescription: string;
  processingLabel: string;
  submitting: boolean;
  paymentMethod: "stripe" | "rapyd";
  onSelectStripe: () => void;
  onSelectRapyd: () => void;
  comingSoonLabel: string;
  trustItems: string[];
  payError: string | null;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <h1 className={cn("text-2xl font-bold", INK)}>{title}</h1>
      <p className="mt-2 text-sm text-zinc-600">{subtitle}</p>

      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={onSelectStripe}
          className={cn(
            "flex w-full items-start gap-4 rounded-lg border-2 p-4 text-left transition",
            paymentMethod === "stripe"
              ? "border-[#c5a028] bg-[#c5a028]/[0.04]"
              : "border-zinc-200 hover:border-zinc-300",
          )}
        >
          <PaymentMethodLogo src={PAYMENT_LOGOS.stripe} alt="Stripe" active />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-zinc-900">Stripe</span>
            <span className="mt-0.5 block text-sm text-zinc-600">{stripeSubtitle}</span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <CardBrandBadges />
            {paymentMethod === "stripe" ? (
              <span
                className="flex size-6 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: PAYMENT_GOLD }}
                aria-hidden
              >
                <CheckCircle2 className="size-4" strokeWidth={2.5} />
              </span>
            ) : null}
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectRapyd}
          className={cn(
            "flex w-full items-start gap-4 rounded-lg border-2 p-4 text-left transition",
            paymentMethod === "rapyd"
              ? "border-[#c5a028] bg-[#c5a028]/[0.04]"
              : "border-zinc-200 hover:border-zinc-300",
          )}
        >
          <span
            className="flex h-10 w-[4.5rem] shrink-0 items-center justify-center rounded-md bg-[#1a1f36] text-sm font-bold tracking-tight text-white"
            aria-hidden
          >
            rapyd
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-zinc-900">{rapydName}</span>
            <span className="mt-0.5 block text-sm text-zinc-600">{rapydSubtitle}</span>
          </span>
          {paymentMethod === "rapyd" ? (
            <span
              className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: PAYMENT_GOLD }}
              aria-hidden
            >
              <CheckCircle2 className="size-4" strokeWidth={2.5} />
            </span>
          ) : null}
        </button>

        <PaymentMethodDisabled
          name={paypalName}
          description={paypalDescription}
          badge={comingSoonLabel}
          logoSrc={PAYMENT_LOGOS.paypal}
          logoAlt={paypalName}
        />
        <PaymentMethodDisabled
          name={revolutName}
          description={revolutDescription}
          badge={comingSoonLabel}
          logoSrc={PAYMENT_LOGOS.revolut}
          logoAlt={revolutName}
        />
      </div>

      <div className="mt-6 flex items-end justify-between gap-4 border-t border-zinc-100 pt-5">
        <div>
          <p className="text-base font-bold text-zinc-900">{totalLabel}</p>
          <p className="text-xs text-zinc-500">{taxesNote}</p>
        </div>
        <p className="text-2xl font-bold tabular-nums text-zinc-900">{totalFormatted}</p>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className={cn(
          "mt-5 flex cursor-pointer w-full items-center justify-center gap-2 rounded-lg py-3.5 text-base font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 ",
          GOLD_GRADIENT,
        )}
      >
        <Lock className="size-4" aria-hidden />
        {submitting ? processingLabel : payLabel}
      </button>

      <p className="mt-3 text-center text-xs text-zinc-500">{redirectNote}</p>

      {payError ? (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
          {payError}
        </p>
      ) : null}

      <ul className="mt-6 flex flex-col gap-2 border-t border-zinc-100 pt-5 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6 sm:gap-y-2">
        {trustItems.map((item) => (
          <li key={item} className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PaymentMethodLogo({
  src,
  alt,
  active = false,
}: {
  src: string;
  alt: string;
  active?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative mt-0.5 flex h-10 w-[88px] shrink-0 items-center justify-center",
        !active && "opacity-60 grayscale",
      )}
    >
      <Image
        src={src}
        alt={alt}
        width={88}
        height={40}
        className="h-8 w-auto max-w-[88px] object-contain object-left"
        unoptimized
      />
    </span>
  );
}

function CardBrandBadges() {
  return (
    <span className="hidden items-center gap-1.5 sm:flex" aria-hidden>
      {CARD_BRAND_LOGOS.map((brand) => (
        <span
          key={brand.alt}
          className="flex h-6 items-center justify-center rounded border border-zinc-200/80 bg-white px-1"
        >
          <Image
            src={brand.src}
            alt={brand.alt}
            width={brand.width}
            height={brand.height}
            className="h-4 w-auto max-w-[36px] object-contain"
            unoptimized
          />
        </span>
      ))}
    </span>
  );
}

function PaymentMethodDisabled({
  name,
  description,
  badge,
  logoSrc,
  logoAlt,
}: {
  name: string;
  description: string;
  badge: string;
  logoSrc: string;
  logoAlt: string;
}) {
  return (
    <div
      className="flex cursor-not-allowed items-start gap-4 rounded-lg border border-zinc-100 bg-zinc-50/80 p-4 opacity-70"
      aria-disabled
    >
      <PaymentMethodLogo src={logoSrc} alt={logoAlt} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-base font-bold text-zinc-700">{name}</span>
          <span className="rounded bg-zinc-200 px-2 py-0.5 text-[10px] font-bold tracking-wide text-zinc-600">
            {badge}
          </span>
        </span>
        <span className="mt-0.5 block text-sm text-zinc-500">{description}</span>
      </span>
    </div>
  );
}

function Stepper({ current, labels }: { current: 1 | 2; labels: [string, string] }) {
  return (
    <ol className="mx-auto flex max-w-md items-start" aria-label="Checkout progress">
      {labels.map((label, i) => {
        const n = i + 1;
        const active = n === current;
        const done = n < current;
        return (
          <li key={label} className={cn("flex items-start", i === 0 ? "flex-1" : "")}>
            <div className="flex w-16 flex-col items-center gap-1.5">
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  active || done ? "bg-[#111a3a] text-white" : "bg-zinc-100 text-zinc-400",
                )}
              >
                {done ? "✓" : n}
              </span>
              <span
                className={cn(
                  "text-xs font-semibold",
                  active || done ? INK : "text-zinc-400",
                )}
              >
                {label}
              </span>
            </div>
            {i === 0 ? (
              <span
                className={cn(
                  "mt-3.5 h-px flex-1",
                  current === 2 ? "bg-[#111a3a]" : "bg-zinc-200",
                )}
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function SectionTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <h2 className={cn("text-sm font-bold", INK, className)}>{children}</h2>;
}

function Req() {
  return <span className="ml-0.5 text-red-500">*</span>;
}

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold text-zinc-700">
      {children}
    </label>
  );
}

function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 text-xs text-red-600" role="alert">
      {children}
    </p>
  );
}

function TextField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  error,
  inputMode,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  error?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
}) {
  const bad = !!error;
  return (
    <div data-invalid={bad}>
      <Label htmlFor={id}>
        {label}
        <Req />
      </Label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={bad}
        className={cn(inputBase, bad ? inputBad : inputOk, "mt-1.5")}
      />
      {bad && error.trim() ? <ErrorText>{error}</ErrorText> : null}
    </div>
  );
}

function DateField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  className,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  disabled?: (date: Date) => boolean;
  className?: string;
}) {
  const bad = !!error;
  return (
    <div data-invalid={bad} className={className}>
      <Label htmlFor={id}>
        {label}
        <Req />
      </Label>
      <CheckoutDatePicker
        id={id}
        value={value}
        onChange={onChange}
        invalid={bad}
        disabled={disabled}
        className="mt-1.5"
      />
      {bad && error.trim() ? <ErrorText>{error}</ErrorText> : null}
    </div>
  );
}

function TrustRow({ title, sub }: { title: string; sub?: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" aria-hidden />
      <div>
        <p className={cn("text-sm font-semibold", INK)}>{title}</p>
        {sub ? <p className="text-xs text-zinc-500">{sub}</p> : null}
      </div>
    </li>
  );
}

function TourThumb({ tour, className }: { tour: TourListing; className?: string }) {
  const src = (tour as unknown as { image?: string; imageUrl?: string; thumbnail?: string });
  const url = src.image ?? src.imageUrl ?? src.thumbnail;
  return (
    <div className={cn("shrink-0 overflow-hidden rounded-lg bg-zinc-200", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : null}
    </div>
  );
}

function SummaryRow({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2.5 border-t border-zinc-100 px-5 py-3 text-sm text-zinc-700">
      <span className="mt-0.5 shrink-0 text-zinc-400">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function OrderSummary(p: {
  tour: TourListing;
  tourDate: Date;
  lang: string;
  guestLine: string;
  currencyCode: string;
  subtotal: number;
  discount: number;
  total: number;
  title: string;
  topRated: string;
  packageName: string;
  freeCancel: string;
  untilBefore: string;
  greatValue: string;
  greatValueSub: string;
  promoLabel: string;
  dateTimeSep: string;
  tourTimeDisplay: string;
  totalLabel: string;
  subtotalLabel: string;
  taxesNote: string;
  discountLabel: string;
  promoOpen: boolean;
  onTogglePromo: () => void;
  promoInput: string;
  onPromoInput: (v: string) => void;
  onApplyPromo: () => void;
  onRemovePromo: () => void;
  applyLabel: string;
  promoPlaceholder: string;
  promoError: string | null;
  appliedCoupon: AppliedCoupon | null;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--accent)]/60 bg-white shadow-sm">
      <div className="px-5 pb-4 pt-5">
        <h2 className={cn("text-base font-bold", INK)}>{p.title}</h2>
        <div className="mt-4 flex gap-3">
          <TourThumb tour={p.tour} className="size-14" />
          <div className="min-w-0">
            <p className={cn("text-sm font-bold leading-snug", INK)}>{p.tour.title}</p>
            <span className="mt-1.5 inline-block rounded bg-[#111a3a] px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {p.topRated}
            </span>
          </div>
        </div>
      </div>

      <SummaryRow icon={<Ticket className="size-4" aria-hidden />}>{p.packageName}</SummaryRow>
      <SummaryRow icon={<CalendarDays className="size-4" aria-hidden />}>
        {fmtDateTime(p.tourDate, p.lang, p.dateTimeSep, p.tourTimeDisplay)}
      </SummaryRow>
      <SummaryRow icon={<Users className="size-4" aria-hidden />}>{p.guestLine}</SummaryRow>
      <SummaryRow icon={<CheckCircle2 className="size-4 text-emerald-500" aria-hidden />}>
        <p className={cn("font-semibold", INK)}>{p.freeCancel}</p>
        <p className="text-xs text-zinc-500">{p.untilBefore}</p>
      </SummaryRow>
      <SummaryRow icon={<ThumbsUp className={cn("size-4", GOLD_TEXT)} aria-hidden />}>
        <p className={cn("font-semibold", INK)}>{p.greatValue}</p>
        <p className="text-xs text-zinc-500">{p.greatValueSub}</p>
      </SummaryRow>

      {/* <div className="border-t border-zinc-100 px-5 py-3">
        <button
          type="button"
          onClick={p.onTogglePromo}
          aria-expanded={p.promoOpen}
          className={cn(
            "flex w-full items-center gap-2.5 text-sm font-semibold",
            GOLD_TEXT,
          )}
        >
          <Gift className="size-4" aria-hidden />
          <span>{p.promoLabel}</span>
          <ChevronRight
            className={cn("size-4 transition-transform", p.promoOpen && "rotate-90")}
            aria-hidden
          />
        </button>
        {p.promoOpen ? (
          <div className="mt-3">
            <div className="flex gap-2">
              <input
                value={p.promoInput}
                onChange={(e) => p.onPromoInput(e.target.value)}
                placeholder={p.promoPlaceholder}
                className={cn(inputBase, inputOk, "font-semibold uppercase tracking-wide")}
              />
              <button
                type="button"
                onClick={p.onApplyPromo}
                className={cn("shrink-0 rounded-lg px-4 text-sm font-semibold text-white", GOLD_GRADIENT)}
              >
                {p.applyLabel}
              </button>
            </div>
            {p.promoError ? <ErrorText>{p.promoError}</ErrorText> : null}
          </div>
        ) : null}
        {p.appliedCoupon ? (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
            <p className="text-xs font-semibold text-emerald-800">
              {p.appliedCoupon.code}
            </p>
            <button
              type="button"
              onClick={p.onRemovePromo}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Remove
            </button>
          </div>
        ) : null}
      </div> */}

      <div className="border-t border-zinc-100 px-5 py-3">
        <div className="flex items-center justify-between text-sm text-zinc-700">
          <span>{p.subtotalLabel}</span>
          <span className="tabular-nums">{fmtMoney(p.currencyCode, p.subtotal)}</span>
        </div>
        {p.discount > 0 ? (
          <div className="mt-2 flex items-center justify-between text-sm font-medium text-emerald-600">
            <span>{p.discountLabel}</span>
            <span className="tabular-nums">-{fmtMoney(p.currencyCode, p.discount)}</span>
          </div>
        ) : null}
      </div>

      <div className="bg-zinc-200/70 px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className={cn("text-sm font-bold", INK)}>{p.totalLabel}</p>
            <p className="text-xs text-zinc-500">{p.taxesNote}</p>
          </div>
          <p className={cn("text-lg font-bold", INK)}>{fmtMoney(p.currencyCode, p.total)}</p>
        </div>
      </div>
    </div>
  );
}