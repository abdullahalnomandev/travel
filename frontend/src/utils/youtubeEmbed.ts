/** Extract YouTube video id from common watch / embed / Shorts / youtu.be URLs. */
export function youtubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^m\./i, 'www.');

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      return id || null;
    }

    if (host.includes('youtube.com')) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
        return parts[1] || null;
      }
      const fromQuery = parsed.searchParams.get('v');
      if (fromQuery) return fromQuery;
    }
  } catch {
    return null;
  }

  return null;
}

export function youtubeToEmbedUrl(url: string): string | null {
  const id = youtubeVideoId(url);
  if (!id) return null;
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

export function youtubeEmbedWithAutoplay(embedUrl: string): string {
  const separator = embedUrl.includes('?') ? '&' : '?';
  return `${embedUrl}${separator}autoplay=1&rel=0&modestbranding=1&playsinline=1`;
}

/** Normalized embed URLs for a tour API payload. */
export function tourYoutubeEmbedUrls(tour: {
  youtube_urls?: string[] | null;
  video_url?: string | null;
} | null | undefined): string[] {
  const rawList = Array.isArray(tour?.youtube_urls)
    ? tour.youtube_urls.filter((u) => typeof u === 'string' && u.trim())
    : [];

  const candidates =
    rawList.length > 0
      ? rawList
      : tour?.video_url?.trim()
        ? [tour.video_url.trim()]
        : [];

  const embeds: string[] = [];
  for (const url of candidates) {
    const embed = youtubeToEmbedUrl(url);
    if (embed && !embeds.includes(embed)) {
      embeds.push(embed);
    }
  }
  return embeds;
}
