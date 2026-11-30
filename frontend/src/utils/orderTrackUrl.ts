export function getOrderTrackUrl(orderNumber) {
  if (!orderNumber) return '';

  const encoded = encodeURIComponent(orderNumber);
  const path = `/order-track?order=${encoded}`;

  if (typeof window !== 'undefined') {
    return `${window.location.origin}${path}`;
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_FRONTEND_URL || '';

  if (base) {
    return `${base.replace(/\/$/, '')}${path}`;
  }

  return path;
}
