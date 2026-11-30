import { youtubeToEmbedUrl, youtubeVideoId } from '@/utils/youtubeEmbed';

export type TourMediaFormItem =
  | { id: number | null; type: 'image'; image: string; alt?: string }
  | { id: number | null; type: 'youtube'; youtubeUrl: string; alt?: string };

export type TourGallerySlide =
  | { type: 'image'; src: string }
  | { type: 'youtube'; embedUrl: string; thumbnailUrl: string; watchUrl: string };

export function youtubeThumbnailFromUrl(url: string): string | null {
  const id = youtubeVideoId(url);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}

export function isValidYoutubeUrl(url: string): boolean {
  return youtubeVideoId(url.trim()) !== null;
}

/** Admin API may return gallery as an array or a Laravel resource `{ data: [...] }`. */
export function tourGalleryRowsFromApi(tour: Record<string, unknown>): unknown[] {
  const raw = tour.gallery;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: unknown[] }).data;
  }
  return [];
}

function readYoutubeUrlFromRow(row: Record<string, unknown>): string {
  return String(row.youtubeUrl ?? row.youtube_url ?? '').trim();
}

function youtubeWatchUrlsFromTour(tour: Record<string, unknown>): string[] {
  const fromList = Array.isArray(tour.youtube_urls)
    ? tour.youtube_urls.filter((u): u is string => typeof u === 'string' && u.trim())
    : [];
  if (fromList.length) return fromList.map((u) => u.trim());
  if (typeof tour.video_url === 'string' && tour.video_url.trim()) {
    return [tour.video_url.trim()];
  }
  return [];
}

/** Gallery rows plus leftover youtube_urls (old tours) in one ordered list. */
export function mediaFromLegacyTour(tour: Record<string, unknown>): TourMediaFormItem[] {
  const gallery = tourGalleryRowsFromApi(tour);
  const items: TourMediaFormItem[] = [];
  const seenYoutube = new Set<string>();

  for (const raw of gallery) {
    const row = raw as Record<string, unknown>;
    const type = String(row.media_type ?? row.type ?? 'image');
    const id = row.id != null ? Number(row.id) : null;

    if (type === 'youtube') {
      const url = readYoutubeUrlFromRow(row);
      if (!url) continue;
      items.push({ id, type: 'youtube', youtubeUrl: url });
      seenYoutube.add(url);
      continue;
    }

    const image = String(row.image ?? '').trim();
    if (!image) continue;
    items.push({
      id,
      type: 'image',
      image,
      alt: String(row.alt ?? ''),
    });
  }

  for (const url of youtubeWatchUrlsFromTour(tour)) {
    if (seenYoutube.has(url)) continue;
    items.push({ id: null, type: 'youtube', youtubeUrl: url });
    seenYoutube.add(url);
  }

  return items;
}

export function youtubeUrlFromMediaItem(
  item: Pick<TourMediaFormItem, 'type'> & { youtubeUrl?: string; youtube_url?: string },
): string {
  if (item.type !== 'youtube') return '';
  return String(item.youtubeUrl ?? item.youtube_url ?? '').trim();
}

export function galleryPayloadFromMedia(media: TourMediaFormItem[]) {
  return media.map((item) => {
    if (item.type === 'youtube') {
      const youtube_url = youtubeUrlFromMediaItem(item);
      return {
        id: item.id,
        type: 'youtube',
        media_type: 'youtube',
        youtube_url,
      };
    }
    return {
      id: item.id,
      type: 'image',
      image: item.image,
      alt: item.alt ?? '',
    };
  });
}

export function tourYoutubeEmbedsFromApi(api: Record<string, unknown>): string[] {
  const fromSlides = slidesFromApiTour(api)
    .filter((s): s is Extract<TourGallerySlide, { type: "youtube" }> => s.type === "youtube")
    .map((s) => s.embedUrl);

  if (fromSlides.length > 0) {
    return fromSlides;
  }

  const embeds: string[] = [];
  for (const url of youtubeWatchUrlsFromTour(api)) {
    const embed = youtubeToEmbedUrl(url);
    if (embed && !embeds.includes(embed)) {
      embeds.push(embed);
    }
  }
  return embeds;
}

export function slidesFromApiTour(api: Record<string, unknown>): TourGallerySlide[] {
  const gallery = tourGalleryRowsFromApi(api);
  const slides: TourGallerySlide[] = [];
  const seenEmbeds = new Set<string>();

  for (const raw of gallery) {
    const row = raw as Record<string, unknown>;
    const type = String(row.media_type ?? row.type ?? 'image');

    if (type === 'youtube') {
      const watchUrl = String(row.youtube_url ?? '').trim();
      const embed = youtubeToEmbedUrl(watchUrl);
      const id = youtubeVideoId(watchUrl);
      const thumb =
        (typeof row.image === 'string' && row.image.trim()) ||
        youtubeThumbnailFromUrl(watchUrl) ||
        (id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '');
      if (embed) {
        slides.push({
          type: 'youtube',
          embedUrl: embed,
          thumbnailUrl: thumb,
          watchUrl,
        });
        seenEmbeds.add(embed);
      }
      continue;
    }

    const src = typeof row.image === 'string' ? row.image : '';
    if (src) {
      slides.push({ type: 'image', src });
    }
  }

  if (slides.length === 0) {
    const images = Array.isArray(api.images)
      ? api.images.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [];
    for (const src of images) {
      slides.push({ type: 'image', src });
    }
  }

  for (const url of youtubeWatchUrlsFromTour(api)) {
    const embed = youtubeToEmbedUrl(url);
    const thumb = youtubeThumbnailFromUrl(url);
    if (!embed || !thumb || seenEmbeds.has(embed)) continue;
    slides.push({ type: 'youtube', embedUrl: embed, thumbnailUrl: thumb, watchUrl: url });
    seenEmbeds.add(embed);
  }

  return slides;
}
