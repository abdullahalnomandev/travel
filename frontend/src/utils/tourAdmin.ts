import {
  galleryPayloadFromMedia,
  mediaFromLegacyTour,
  youtubeUrlFromMediaItem,
} from '@/lib/tours/tour-gallery-slides';
import { resolveStorageUrl } from './storageUrl';
import { splitHtmlListText } from './htmlContent';

export const EMPTY_TOUR_FORM = {
  id: null,
  title: '',
  destination: '',
  category: '',
  categoryId: null,
  image: '',
  gallery: [],
  media: [],
  youtubeUrls: [''],
  price: '',
  duration: '',
  maxGuests: '',
  cancellationTime: '24',
  status: 'Draft',
  description: '',
  locationDescription: '',
  tourPlanIntro: '',
  tourPlan: [{ title: '', details: '' }],
  mapPoints: [],
  highlights: [''],
  includedItems: [
    { text: 'Accommodation', included: true },
    { text: 'Expert guide', included: true },
    { text: 'Hotel pickup and drop-off', included: false },
  ],
  availableDates: [],
  newAvailableDate: '',
  fromBokun: false,
  promoRibbonText: '',
  promoRibbonColor: '#E11D48',
  discountType: '',
  discountValue: '',
};

const DEFAULT_INCLUDED = [
  { text: 'Accommodation', included: true },
  { text: 'Expert guide', included: true },
  { text: 'Hotel pickup and drop-off', included: false },
];

const DEFAULT_PLAN = [
  { title: '', details: '' },
];

export function tourToForm(tour = {}) {
  const media = mediaFromLegacyTour(tour as Record<string, unknown>).map((item) => {
    if (item.type === 'image') {
      return {
        ...item,
        image: item.image ? resolveStorageUrl(item.image) : '',
      };
    }
    return item;
  });

  const gallery = media
    .filter((m) => m.type === 'image')
    .map((item) => ({
      id: item.id ?? null,
      image: item.image ? resolveStorageUrl(item.image) : '',
      alt: item.alt || '',
    }));

  const includedItems = Array.isArray(tour.included_items) && tour.included_items.length
    ? tour.included_items.flatMap((item) => {
      const included = typeof item === 'object' ? item.included !== false : true;
      const text = typeof item === 'string' ? item : (item?.text || '');
      const parts = splitHtmlListText(text);

      if (parts.length) {
        return parts.map((part) => ({ text: part, included }));
      }

      return text.trim() ? [{ text: text.trim(), included }] : [];
    })
    : DEFAULT_INCLUDED.map((item) => ({ ...item }));

  const tourPlan = Array.isArray(tour.tour_plan) && tour.tour_plan.length
    ? tour.tour_plan.map((item) => ({
      title: item.title || '',
      details: item.details || '',
    }))
    : DEFAULT_PLAN.map((item) => ({ ...item }));

  return {
    id: tour.id ?? null,
    title: tour.title || '',
    destination: tour.destination || tour.location || '',
    category: tour.category || '',
    categoryId: tour.category_id ?? null,
    image: tour.image ? resolveStorageUrl(tour.image) : '',
    gallery,
    media,
    youtubeUrls: (() => {
      const fromMedia = media
        .filter((m) => m.type === 'youtube')
        .map((m) => m.youtubeUrl);
      if (fromMedia.length) {
        return fromMedia;
      }
      const fromList = Array.isArray(tour.youtube_urls)
        ? tour.youtube_urls.filter((url) => typeof url === 'string' && url.trim())
        : [];
      if (fromList.length) {
        return fromList;
      }
      if (tour.video_url?.trim()) {
        return [tour.video_url.trim()];
      }
      return [''];
    })(),
    price: tour.from_price != null ? String(tour.from_price) : (tour.price != null ? String(tour.price) : ''),
    duration: tour.duration || '',
    maxGuests: tour.max_guests != null ? String(tour.max_guests) : '',
    cancellationTime: tour.cancellation_time != null ? String(tour.cancellation_time) : '24',
    status: tour.status || 'Draft',
    description: tour.description || '',
    locationDescription: tour.location_description || '',
    tourPlanIntro: tour.tour_plan_intro || '',
    tourPlan,
    mapPoints: Array.isArray(tour.map_points)
      ? tour.map_points.map((point) => ({
        lat: Number(point.lat),
        lng: Number(point.lng),
        title: point.title || '',
        description: point.description || '',
        image: point.image || '',
      }))
      : [],
    highlights: (() => {
      const highlights = Array.isArray(tour.highlights)
        ? tour.highlights.flatMap((item) => splitHtmlListText(item)).filter(Boolean)
        : [];
      return highlights.length ? highlights : [''];
    })(),
    includedItems,
    availableDates: Array.isArray(tour.available_dates) ? tour.available_dates : [],
    newAvailableDate: '',
    fromBokun: Boolean(tour.from_bokun),
    promoRibbonText: (() => {
      const tag = tour.promotional_tag;
      if (tag && typeof tag === 'object' && tag.text) {
        return String(tag.text);
      }
      return tour.promo_ribbon_text ? String(tour.promo_ribbon_text) : '';
    })(),
    promoRibbonColor: (() => {
      const tag = tour.promotional_tag;
      if (tag && typeof tag === 'object' && tag.color) {
        return String(tag.color);
      }
      return tour.promo_ribbon_color ? String(tour.promo_ribbon_color) : '#E11D48';
    })(),
    discountType: tour.discount_type === 'percentage' || tour.discount_type === 'flat'
      ? tour.discount_type
      : '',
    discountValue: tour.discount_value != null && tour.discount_value !== ''
      ? String(tour.discount_value)
      : '',
  };
}

export const TOUR_DISCOUNT_MAX_PERCENT = 100;

function formatAdminDollars(value: number) {
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/** Admin list/detail: percentage or flat discount saved on the tour. */
export function adminTourDiscountSummary(tour: {
  price?: number | string | null;
  from_price?: number | string | null;
  sale_price?: number | string | null;
  discount_type?: string | null;
  discount_value?: number | string | null;
} | null | undefined) {
  const type = String(tour?.discount_type ?? '');
  const value = Number(tour?.discount_value);
  const listPrice = Number(tour?.price ?? tour?.from_price ?? 0);
  const rawSale = Number(tour?.sale_price);
  const hasDiscount =
    (type === 'percentage' || type === 'flat') &&
    Number.isFinite(value) &&
    value > 0;

  let computedSale = listPrice;
  if (hasDiscount && listPrice > 0) {
    computedSale =
      type === 'percentage'
        ? listPrice * (1 - Math.min(TOUR_DISCOUNT_MAX_PERCENT, value) / 100)
        : Math.max(0, listPrice - value);
  }

  const salePrice =
    Number.isFinite(rawSale) && rawSale > 0 && rawSale < listPrice
      ? rawSale
      : computedSale;
  const onSale = hasDiscount && salePrice > 0 && salePrice < listPrice;

  let label: string | null = null;
  if (hasDiscount) {
    label =
      type === 'percentage'
        ? `${Math.round(value)}%`
        : `Flat $${formatAdminDollars(value)}`;
  }

  return {
    type: hasDiscount ? type : null,
    value: hasDiscount ? value : null,
    listPrice,
    salePrice: onSale ? salePrice : listPrice,
    onSale,
    label,
  };
}

/** Client-side admin validation — mirrors TourProductDiscount on the API. */
export function tourDiscountFieldError(form: typeof EMPTY_TOUR_FORM): string | null {
  if (!form.discountType || form.discountValue === '' || form.discountValue == null) {
    return null;
  }

  const value = Number(form.discountValue);
  if (!Number.isFinite(value) || value <= 0) {
    return 'Enter a valid discount value.';
  }

  if (form.discountType === 'percentage') {
    if (value > TOUR_DISCOUNT_MAX_PERCENT) {
      return `Percentage discount cannot exceed ${TOUR_DISCOUNT_MAX_PERCENT}%.`;
    }
    if (value < 1) {
      return 'Percentage discount must be at least 1%.';
    }
    return null;
  }

  const listPrice = Number(form.price);
  if (Number.isFinite(listPrice) && listPrice > 0 && value >= listPrice) {
    return `Flat discount must be under $${listPrice.toFixed(2)}.`;
  }

  return null;
}

export function formToTourPayload(form) {
  const cleanedHighlights = (form.highlights || [])
    .map((item) => item.trim())
    .filter(Boolean);

  const cleanedPlan = (form.tourPlan || [])
    .filter((item) => item.title?.trim() || item.details?.trim())
    .map((item) => ({
      title: item.title?.trim() || '',
      details: item.details?.trim() || '',
    }));

  const cleanedIncluded = (form.includedItems || [])
    .filter((item) => item.text?.trim())
    .map((item) => ({
      text: item.text.trim(),
      included: Boolean(item.included),
    }));

  const mediaItems = Array.isArray(form.media)
    ? form.media
    : (form.gallery || []).map((item) => ({
      id: item.id ?? null,
      type: 'image' as const,
      image: item.image,
      alt: item.alt,
    }));

  const gallery = galleryPayloadFromMedia(mediaItems).filter((row) => {
    if (row.type === 'youtube') {
      return Boolean(String(row.youtube_url ?? '').trim());
    }
    return Boolean(String(row.image ?? '').trim());
  });

  return {
    title: form.title.trim(),
    destination: form.destination.trim(),
    category: form.category || null,
    category_id: form.categoryId || null,
    image: form.image || null,
    gallery,
    youtube_urls: mediaItems
      .map((m) => youtubeUrlFromMediaItem(m))
      .filter(Boolean),
    price: Number(form.price) || 0,
    duration: form.duration?.trim() || null,
    max_guests: Number(form.maxGuests) || null,
    cancellation_time: Number(form.cancellationTime) || 24,
    status: form.status || 'Draft',
    description: form.description?.trim() || null,
    location_description: form.locationDescription?.trim() || null,
    tour_plan_intro: form.tourPlanIntro?.trim() || null,
    tour_plan: cleanedPlan,
    map_points: (form.mapPoints || [])
      .filter((point) => Number.isFinite(Number(point.lat)) && Number.isFinite(Number(point.lng)))
      .map((point) => ({
        lat: Number(point.lat),
        lng: Number(point.lng),
        title: point.title?.trim() || '',
        description: point.description?.trim() || '',
        image: point.image || null,
      })),
    highlights: cleanedHighlights,
    included_items: cleanedIncluded,
    available_dates: form.availableDates || [],
    currency: 'USD',
    promo_ribbon_text: (form.promoRibbonText || '').trim(),
    promo_ribbon_color: (form.promoRibbonColor || '').trim() || '#E11D48',
    discount_type: form.discountType || null,
    discount_value: (() => {
      if (!form.discountType || form.discountValue === '' || form.discountValue == null) {
        return null;
      }
      const value = Number(form.discountValue);
      return Number.isFinite(value) ? value : null;
    })(),
  };
}
