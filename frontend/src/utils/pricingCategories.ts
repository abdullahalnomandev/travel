import { productDiscountCentsForSubtotal, tourDiscountOf } from "./tourPublic";

const LOCAL_CATEGORIES = [
  {
    id: "adult",
    title: "Adult",
    ticketCategory: "ADULT",
    minAge: 19,
    maxAge: 99,
    occupancy: 1,
    defaultCategory: true,
    ageQualified: true,
  },
  {
    id: "child",
    title: "Child",
    ticketCategory: "CHILD",
    minAge: 0,
    maxAge: 18,
    occupancy: 1,
    defaultCategory: false,
    ageQualified: true,
  },
];

const CHILD_TICKETS = new Set(["CHILD", "INFANT", "YOUTH", "TEEN", "JUNIOR"]);
const PERSON_TICKETS = new Set(["ADULT", "CHILD", "INFANT", "YOUTH", "TEEN", "JUNIOR", "SENIOR", "STUDENT", "PERSON"]);
const UNIT_TICKETS = new Set(["VEHICLE", "GROUP", "UNIT", "BOAT", "CAR"]);

export function getTourPricingCategories(tour) {
  const fromApi = Array.isArray(tour?.pricing_categories)
    ? tour.pricing_categories.filter((category) => category?.id != null)
    : [];

  const sorted = fromApi.length
    ? [...fromApi].sort((a, b) => {
        if (Boolean(b.defaultCategory) !== Boolean(a.defaultCategory)) {
          return Number(b.defaultCategory) - Number(a.defaultCategory);
        }
        return String(a.id).localeCompare(String(b.id));
      })
    : [];

  return sorted.length ? sorted : LOCAL_CATEGORIES;
}

export function isUnitPricedCategory(category) {
  const ticket = String(category?.ticketCategory || "").toUpperCase();
  if (UNIT_TICKETS.has(ticket)) return true;
  if (PERSON_TICKETS.has(ticket)) return false;
  if (category?.ageQualified) return false;

  const title = String(category?.title || "").toUpperCase();
  return ["VEHICLE", "CAR", "VAN", "BOAT", "GROUP"].includes(title) || title.includes("VEHICLE");
}

export function isUnitPricedTour(tourOrCategories) {
  const categories = Array.isArray(tourOrCategories) ? tourOrCategories : getTourPricingCategories(tourOrCategories);

  return categories.length > 0 && categories.every(isUnitPricedCategory);
}

export function appliedCouponTotals(coupon, liveSubtotalCents) {
  const subtotal = Math.max(0, Math.round(Number(liveSubtotalCents) || 0));
  if (!coupon) {
    return { discountCents: 0, totalCents: subtotal, showDiscount: false };
  }

  const type = String(coupon.type || "");
  const percent = Number(coupon.discount_percent ?? (type === "Percentage" ? coupon.value : 0));
  const fixedCents = Number(coupon.discount_fixed ?? (type === "Fixed Amount" ? coupon.value : 0));

  let discountCents = 0;
  if (type === "Percentage" && percent > 0) {
    discountCents = Math.round((subtotal * Math.min(100, Math.max(1, percent))) / 100);
  } else if (type === "Fixed Amount" && fixedCents > 0) {
    discountCents = Math.min(fixedCents, subtotal);
  } else {
    discountCents = Math.min(Number(coupon.discount_amount || 0), subtotal);
  }

  discountCents = Math.min(discountCents, subtotal);

  return {
    discountCents,
    totalCents: Math.max(0, subtotal - discountCents),
    showDiscount: discountCents > 0,
  };
}

export function appliedOrderTotals(tour, coupon, liveSubtotalCents) {
  const subtotal = Math.max(0, Math.round(Number(liveSubtotalCents) || 0));
  const productDiscountCents = productDiscountCentsForSubtotal(tour, subtotal);
  const afterProduct = Math.max(0, subtotal - productDiscountCents);
  const couponResult = appliedCouponTotals(coupon, afterProduct);
  const discountCents = productDiscountCents + couponResult.discountCents;

  return {
    productDiscountCents,
    couponDiscountCents: couponResult.discountCents,
    discountCents,
    totalCents: Math.max(0, subtotal - discountCents),
    showDiscount: discountCents > 0,
  };
}

export function categoryKey(category) {
  return String(category?.id ?? "");
}

export function initialGuestQuantities(categories, preferredDefaultId = null) {
  const defaultCat =
    (preferredDefaultId && categories.find((category) => categoryKey(category) === String(preferredDefaultId))) ||
    categories.find((category) => category.defaultCategory) ||
    categories.find((category) => String(category.ticketCategory || "").toUpperCase() === "ADULT") ||
    categories[0];

  const guests = {};
  categories.forEach((category) => {
    guests[categoryKey(category)] = defaultCat && categoryKey(category) === categoryKey(defaultCat) ? 1 : 0;
  });

  return guests;
}

export function categorySubtitle(category) {
  if (category?.ageQualified && (category.minAge != null || category.maxAge != null)) {
    const min = category.minAge ?? 0;
    const max = category.maxAge;
    if (max == null) return `(Age ${min}+)`;
    return `(Age ${min}-${max})`;
  }

  if (category?.groupSize > 1) {
    return `Up to ${category.groupSize} guests`;
  }

  return null;
}

function catalogUnitCents(category, tour) {
  const adultDollars = Number(
    tour?.original_adult_price ?? tour?.adult_price ?? tour?.original_price ?? tour?.price ?? 0
  );
  const childDollars = Number(tour?.original_child_price ?? tour?.child_price ?? adultDollars);
  const adultCents = Math.round(adultDollars * 100);
  const childCents = Math.round(childDollars * 100);
  const ticket = String(category?.ticketCategory || "").toUpperCase();
  const id = categoryKey(category);

  if (CHILD_TICKETS.has(ticket) || id === "child") {
    return childCents;
  }

  return adultCents;
}

function liveUnitCents(category, livePrices, tour) {
  const id = categoryKey(category);
  const fromById = livePrices?.by_id?.[id] ?? livePrices?.by_id?.[category?.id];
  if (fromById?.price_cents != null) {
    return Math.round(Number(fromById.price_cents));
  }
  if (fromById?.price != null) {
    return Math.round(Number(fromById.price) * 100);
  }

  const fromList = (livePrices?.categories || []).find((row) => String(row.id) === id);
  if (fromList?.price_cents != null) {
    return Math.round(Number(fromList.price_cents));
  }
  if (fromList?.price != null) {
    return Math.round(Number(fromList.price) * 100);
  }

  if (livePrices?.adult_cents != null || livePrices?.child_cents != null) {
    const ticket = String(category?.ticketCategory || "").toUpperCase();
    if (CHILD_TICKETS.has(ticket) || id === "child") {
      return Math.round(Number(livePrices.child_cents ?? livePrices.adult_cents ?? 0));
    }
    return Math.round(Number(livePrices.adult_cents ?? 0));
  }

  const adult = Number(livePrices?.adult ?? tour?.adult_price ?? tour?.price ?? 0);
  const child = Number(livePrices?.child ?? tour?.child_price ?? adult);
  const ticket = String(category?.ticketCategory || "").toUpperCase();

  if (CHILD_TICKETS.has(ticket) || id === "child") {
    return Math.round(child * 100);
  }

  return Math.round(adult * 100);
}

export function categoryUnitPrice(category, livePrices, tour) {
  const liveCents = liveUnitCents(category, livePrices, tour);
  const catalogCents = catalogUnitCents(category, tour);
  const useCatalogList = Boolean(tourDiscountOf(tour));

  let cents = liveCents;
  if (useCatalogList && catalogCents > 0) {
    cents = Math.max(liveCents, catalogCents);
  } else if (liveCents < 1 && catalogCents > 0) {
    cents = catalogCents;
  }

  return cents / 100;
}

export function guestsToPassengers(guests, categories) {
  return categories
    .map((category) => ({
      id: category.id,
      quantity: Number(guests?.[categoryKey(category)] || 0),
    }))
    .filter((row) => row.quantity > 0);
}

export function optionAllowedStartTimeIds(option) {
  const ids = option?.bokun_start_time_ids;
  return Array.isArray(ids) ? ids.map((id) => String(id)) : [];
}

export function optionAllowedPricingCategoryIds(option) {
  const ids = option?.bokun_pricing_category_ids;
  return Array.isArray(ids) ? ids : [];
}

/** Categories allowed for a rate/option (falls back to all tour categories). */
export function pricingCategoriesForOption(categories, option) {
  const allowed = optionAllowedPricingCategoryIds(option);
  if (!allowed.length) {
    return categories;
  }

  const allowedSet = new Set(allowed.map((id) => String(id)));
  const filtered = categories.filter((category) => allowedSet.has(categoryKey(category)));

  return filtered.length ? filtered : categories;
}

const PLACEHOLDER_START_TIMES = new Set(["00:00", "00:00:00", "0:00", "0:00:00", "12:00 AM", "12:00AM"]);
const CLOCK_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isPlaceholderStartTime(label) {
  return PLACEHOLDER_START_TIMES.has(
    String(label || "")
      .trim()
      .toUpperCase()
  );
}

export function isClockTime(value) {
  return CLOCK_TIME_RE.test(String(value || "").trim());
}

/** Local HH:mm from a search `pickup` / `date` ISO string. */
export function clockTimeFromIso(iso) {
  if (!iso || typeof iso !== "string") return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  return snapClockTime(`${hours}:${minutes}`);
}

export function snapClockTime(value, stepMinutes = 15) {
  if (!isClockTime(value)) return null;
  const [hours, minutes] = String(value).split(":").map(Number);
  const step = Math.max(1, Number(stepMinutes) || 15);
  const snapped = Math.round((hours * 60 + minutes) / step) * step;
  const wrapped = ((snapped % (24 * 60)) + 24 * 60) % (24 * 60);
  const nextHours = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const nextMinutes = String(wrapped % 60).padStart(2, "0");
  return `${nextHours}:${nextMinutes}`;
}

/**
 * Date-only Bókun products (typical private transfers) expose a dummy 00:00
 * slot. Shoppers still need to pick a real pickup / start time.
 */
export function needsFlexiblePickupTimes(choices, bookingType) {
  if (Array.isArray(choices) && choices.length > 1) return false;
  const type = String(bookingType || "").toUpperCase();
  if (type === "DATE") return true;
  if (!choices?.length) return false;
  return isPlaceholderStartTime(choices[0]?.label);
}

/** 15-minute pickup times for date-only / placeholder-midnight products. */
export function flexiblePickupTimeChoices(startTimeId) {
  const choices = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += 15) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
    const mins = String(minutes % 60).padStart(2, "0");
    const label = `${hours}:${mins}`;
    choices.push({
      value: label,
      label,
      startTimeId: startTimeId ?? null,
    });
  }
  return choices;
}

/** Departure times valid for a Bókun rate (each rate has its own startTimeId per clock time). */
export function startTimeChoicesForOption(dateSlots, option) {
  const rateId = option?.bokun_rate_id;
  const allowed = new Set(optionAllowedStartTimeIds(option));
  const restrict = allowed.size > 0;
  const seenLabels = new Set();
  const choices = [];

  for (const slot of dateSlots || []) {
    if (!slot?.start_time) continue;

    const hasRatePrice = !rateId || slot.prices?.[rateId] || slot.prices?.[String(rateId)];
    if (!hasRatePrice) continue;

    const timeId = String(slot.start_time_id ?? "");
    if (restrict && timeId && !allowed.has(timeId)) continue;

    const label = String(slot.start_time);
    if (seenLabels.has(label)) continue;
    seenLabels.add(label);

    choices.push({
      value: timeId || label,
      label,
      startTimeId: slot.start_time_id,
    });
  }

  return choices;
}

export function passengersForRate(guests, categories, option) {
  const allowed = optionAllowedPricingCategoryIds(option);
  const scoped = pricingCategoriesForOption(categories, option);
  const passengers = guestsToPassengers(guests, scoped);
  if (!allowed.length) return passengers;

  const allowedSet = new Set(allowed.map((id) => String(id)));
  const total = totalGuestQuantity(guests);
  if (total < 1) return passengers;

  const activeCategory = scoped.find(
    (category) => allowedSet.has(String(category.id)) && Number(guests?.[categoryKey(category)] || 0) > 0
  );
  const defaultCategory = scoped.find((category) => allowedSet.has(String(category.id)) && category.defaultCategory);
  const fallbackCategory = scoped.find((category) => allowedSet.has(String(category.id)));
  const pick = activeCategory || defaultCategory || fallbackCategory;

  if (!pick) return passengers;

  return [{ id: pick.id, quantity: total }];
}

export function totalGuestQuantity(guests: Record<string, number> | null | undefined): number {
  return Object.values(guests ?? {}).reduce<number>((sum, value) => sum + Number(value || 0), 0);
}

export function encodePassengersParam(passengers) {
  return passengers.map((row) => `${row.id}:${row.quantity}`).join(",");
}

export function parsePassengersParam(value) {
  if (!value) return [];

  return String(value)
    .split(",")
    .map((part) => {
      const [id, qty] = part.split(":");
      if (!id) return null;
      return {
        id: /^\d+$/.test(id) ? Number(id) : id,
        quantity: Number(qty || 0),
      };
    })
    .filter((row) => row && row.quantity > 0);
}

export function passengersFromSearchParams(searchParams, categories) {
  const parsed = parsePassengersParam(searchParams.get("passengers"));
  if (parsed.length) return parsed;

  const adults = Number(searchParams.get("adults") || 1);
  const children = Number(searchParams.get("children") || 0);
  const guests = initialGuestQuantities(categories);
  Object.keys(guests).forEach((key) => {
    guests[key] = 0;
  });

  let adultAssigned = false;
  categories.forEach((category) => {
    const ticket = String(category.ticketCategory || "").toUpperCase();
    const id = categoryKey(category);

    if (CHILD_TICKETS.has(ticket) || id === "child") {
      guests[id] = children;
    } else if (!adultAssigned && (ticket === "ADULT" || category.defaultCategory || id === "adult")) {
      guests[id] = adults;
      adultAssigned = true;
    }
  });

  if (!adultAssigned && categories[0]) {
    guests[categoryKey(categories[0])] = adults;
  }

  return guestsToPassengers(guests, categories);
}

export function deriveAdultChild(passengers, categories) {
  const byId = Object.fromEntries((categories || []).map((category) => [String(category.id), category]));
  let adults = 0;
  let children = 0;

  passengers.forEach((row) => {
    const category = byId[String(row.id)];
    const ticket = String(category?.ticketCategory || (String(row.id) === "child" ? "CHILD" : "ADULT")).toUpperCase();

    if (CHILD_TICKETS.has(ticket)) children += Number(row.quantity || 0);
    else adults += Number(row.quantity || 0);
  });

  if (adults + children < 1) adults = 1;

  return { adults, children };
}

export function guestsSummary(guests, categories) {
  const parts = categories
    .filter((category) => Number(guests?.[categoryKey(category)] || 0) > 0)
    .map((category) => `${category.title} x ${guests[categoryKey(category)]}`);

  return parts.join(", ") || "Select guests";
}

export function passengerSummary(passengers, categories) {
  const byId = Object.fromEntries((categories || []).map((category) => [String(category.id), category]));

  return passengers
    .filter((row) => Number(row.quantity || 0) > 0)
    .map((row) => {
      const title = byId[String(row.id)]?.title || row.title || "Guest";
      const qty = Number(row.quantity);
      return `${qty} ${title}`;
    })
    .join(", ");
}

export function bumpGuestsToMin(guests, categories, min) {
  const needed = Math.max(1, Number(min || 1));
  const total = totalGuestQuantity(guests);
  if (total >= needed) return guests;

  const defaultCat =
    categories.find((category) => category.defaultCategory) ||
    categories.find((category) => String(category.ticketCategory || "").toUpperCase() === "ADULT") ||
    categories[0];

  if (!defaultCat) return guests;

  const key = categoryKey(defaultCat);
  return {
    ...guests,
    [key]: Number(guests[key] || 0) + (needed - total),
  };
}

export function clampGuestsToLimits(guests, categories, { min, max } = {}) {
  let next = bumpGuestsToMin(guests, categories, min);
  let total = totalGuestQuantity(next);
  const cap = Number(max || 0);

  if (!cap || total <= cap) return next;

  const keys = [...categories].reverse().map(categoryKey);
  keys.forEach((key) => {
    if (total <= cap) return;
    const current = Number(next[key] || 0);
    const reduce = Math.min(current, total - cap);
    if (reduce > 0) {
      next = { ...next, [key]: current - reduce };
      total -= reduce;
    }
  });

  return bumpGuestsToMin(next, categories, min);
}

export function findAvailabilitySlot(slots, selectedTime, rateId, allowedStartTimeIds = null) {
  const list = Array.isArray(slots) ? slots : [];
  const selected = String(selectedTime || "");
  const allowed =
    Array.isArray(allowedStartTimeIds) && allowedStartTimeIds.length
      ? new Set(allowedStartTimeIds.map((id) => String(id)))
      : null;

  const matchesRate = (slot) => !rateId || slot.prices?.[rateId] || slot.prices?.[String(rateId)];

  const matchesAllowed = (slot) => !allowed || allowed.has(String(slot.start_time_id ?? ""));

  const byIdOrLabel = (slot) =>
    String(slot.start_time_id || "") === selected || String(slot.start_time || "") === selected;

  return (
    list.find((slot) => matchesRate(slot) && matchesAllowed(slot) && byIdOrLabel(slot)) ||
    list.find((slot) => matchesRate(slot) && matchesAllowed(slot) && String(slot.start_time || "") === selected) ||
    list.find((slot) => matchesRate(slot) && matchesAllowed(slot)) ||
    list.find((slot) => matchesRate(slot)) ||
    list[0] ||
    null
  );
}

export function livePricesFromSlot(slot, rateId) {
  if (!slot?.prices) return null;

  return slot.prices[rateId] || slot.prices[String(rateId)] || Object.values(slot.prices)[0] || null;
}

export function passengersToGuests(passengers) {
  const guests = {};
  (passengers || []).forEach((row) => {
    guests[String(row.id)] = Number(row.quantity || 0);
  });
  return guests;
}

export function lineItemsFromPassengers(passengers, categories, livePrices, tour) {
  return lineItemsFromGuests(passengersToGuests(passengers), categories, livePrices, tour);
}

export function subtotalCentsFromPassengers(passengers, categories, livePrices, tour) {
  return Math.round(
    lineItemsFromPassengers(passengers, categories, livePrices, tour).reduce((sum, row) => sum + row.total, 0) * 100
  );
}

export type GuestLimits = { min: number; max: number };

export function guestLimits({
  option,
  slot,
  tour,
  dateSlots,
}: {
  option?: { min_per_booking?: number; max_per_booking?: number } | null;
  slot?: Record<string, unknown> | null;
  tour?: Record<string, unknown> | null;
  dateSlots?: Array<Record<string, unknown>>;
} = {}): GuestLimits {
  const unitPriced = isUnitPricedTour(tour);
  let min = Math.max(1, Number(option?.min_per_booking || 1));
  let max = Number(option?.max_per_booking || 0) || null;

  if (!unitPriced && tour?.max_guests) {
    max = max == null ? Number(tour.max_guests) : Math.min(max, Number(tour.max_guests));
  }

  if (max == null || max < 1) {
    max = unitPriced ? 1 : 50;
  } else if (!unitPriced) {
    max = Math.min(50, max);
  }

  const applySlot = (item) => {
    if (!item) return;
    min = Math.max(min, Number(item.min_participants_to_book_now || item.min_participants || 1));
    if (!item.unlimited && item.availability_count != null) {
      max = Math.min(max, Number(item.availability_count));
    }
  };

  if (slot) {
    applySlot(slot);
  } else if (Array.isArray(dateSlots) && dateSlots.length) {
    min = Math.max(
      min,
      Math.min(...dateSlots.map((item) => Number(item.min_participants_to_book_now || item.min_participants || 1)))
    );
    const finite = dateSlots
      .filter((item) => !item.unlimited && item.availability_count != null)
      .map((item) => Number(item.availability_count));
    if (finite.length === dateSlots.length && finite.length) {
      max = Math.min(max, Math.max(...finite));
    }
  }

  min = Math.max(1, min);
  if (max < min) max = min;

  return { min, max };
}

export function guestLimitMessage({ min, max, total }) {
  if (total < min) {
    return min === 1 ? "At least one guest is required." : `This departure requires at least ${min} guests.`;
  }

  if (max && total > max) {
    return `This departure allows a maximum of ${max} per booking.`;
  }

  return null;
}

export function billingQuantityForCategory(category, guestQuantity) {
  const qty = Number(guestQuantity || 0);
  if (qty < 1) return 0;
  if (isUnitPricedCategory(category)) return 1;
  return qty;
}

export function lineItemsFromGuests(guests, categories, livePrices, tour) {
  return categories
    .map((category) => {
      const quantity = Number(guests?.[categoryKey(category)] || 0);
      const price = categoryUnitPrice(category, livePrices, tour);
      const billQty = billingQuantityForCategory(category, quantity);
      return {
        ...category,
        quantity,
        price,
        total: billQty * price,
      };
    })
    .filter((row) => row.quantity > 0);
}
