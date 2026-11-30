/** Strip HTML and decode entities for list cards and previews. */
export function decodeBlogPlainText(value) {
  if (value == null || value === '') return '';

  let text = String(value).replace(/<[^>]*>/g, '');

  text = text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/gi, "'");

  text = text.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
  text = text.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

  return text.trim();
}

export function formatBlogDate(dateStr) {
  if (!dateStr) return '—';

  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function extractPaginatedData(response) {
  if (!response) return { items: [], meta: {} };

  if (Array.isArray(response)) {
    return { items: response, meta: {} };
  }

  if (Array.isArray(response.data)) {
    return {
      items: response.data,
      meta: {
        current_page: response.current_page,
        last_page: response.last_page,
        total: response.total,
        per_page: response.per_page,
      },
    };
  }

  return { items: [], meta: {} };
}

/** Locale-aware public blog URLs (`/[lang]/blog/...`). */
export function blogPath(lang: string, slug?: string) {
  const base = `/${lang}/blog`;
  return slug ? `${base}/${slug}` : base;
}
