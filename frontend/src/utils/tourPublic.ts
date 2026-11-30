import { checkoutCurrencyCode } from '@/lib/currency';
import { resolveStorageUrl } from '@/utils/storageUrl';

function resolveTourImage(value) {
  if (!value) return '';

  const resolved = resolveStorageUrl(value);
  if (!resolved) return '';

  try {
    new URL(resolved);
    return resolved;
  } catch {
    return '';
  }
}

export function listingPrice(tour = {}) {
  const price = Number(tour.price ?? 0);
  if (price > 0) {
    return price;
  }

  const fromPrice = Number(tour.from_price ?? 0);
  if (fromPrice > 0) {
    return fromPrice;
  }

  const cents = Number(tour.base_price ?? 0);
  return cents > 0 ? cents / 100 : 0;
}

export function tourDiscountOf(tour = {}) {
  const discount = tour.discount;
  if (discount && typeof discount === 'object' && discount.type) {
    return discount;
  }
  return null;
}

export function productDiscountCentsForSubtotal(tour, subtotalCents) {
  const subtotal = Math.max(0, Math.round(Number(subtotalCents) || 0));
  const discount = tourDiscountOf(tour);
  if (subtotal < 1 || !discount) {
    return 0;
  }

  const type = String(discount.type || '');
  if (type === 'percentage') {
    const percent = Math.min(100, Math.max(0, Number(discount.value) || 0));
    if (percent < 1) return 0;
    return Math.min(subtotal, Math.round((subtotal * percent) / 100));
  }

  if (type === 'flat') {
    const cents = Math.round(Number(discount.value) * 100);
    if (cents < 1) return 0;
    return Math.min(subtotal, cents);
  }

  return 0;
}

export function listingDisplayPrices(tour = {}) {
  const discount = tourDiscountOf(tour);
  const sale = listingPrice(tour);
  const original = Number(tour.original_price ?? 0);

  if (original > sale && sale > 0) {
    return { price: sale, originalPrice: original, discount };
  }

  if (discount && sale > 0) {
    const off = productDiscountCentsForSubtotal(tour, Math.round(sale * 100));
    const next = (Math.round(sale * 100) - off) / 100;
    if (next < sale && next > 0) {
      return { price: next, originalPrice: sale, discount };
    }
  }

  return { price: sale, originalPrice: undefined, discount };
}

export function originalListingPrice(tour = {}) {
  const display = listingDisplayPrices(tour);
  return display.originalPrice ?? display.price;
}

export function formatMoney(amount, currency = 'USD') {
  const value = Number(amount ?? 0);
  currency = checkoutCurrencyCode(currency);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatStartingPrice(amount, currency = 'USD') {
  const formatted = formatMoney(amount, currency);
  return formatted ? `Start from ${formatted}` : 'See availability';
}

export function mapTourToCard(tour = {}) {
  const display = listingDisplayPrices(tour);

  return {
    id: tour.id,
    title: tour.title,
    slug: tour.slug,
    location: tour.location || '—',
    image: resolveTourImage(tour.image),
    rating: tour.rating ?? Math.round(tour.avg_rating ?? 0),
    reviews: tour.reviews ?? tour.reviews_count ?? 0,
    duration: tour.duration || '—',
    price: display.price,
    originalPrice: display.originalPrice,
    currency: tour.currency || 'USD',
    featured: Boolean(tour.featured ?? tour.is_featured),
    availableDate: tour.available_date,
  };
}

export function mapToursToCards(tours = []) {
  return tours.map(mapTourToCard);
}
