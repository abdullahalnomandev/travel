export function sanitizeTourHtml(value) {
  const html = String(value || '');
  if (!html.trim()) return '';

  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

function decodeEscapedHtmlMarkup(value: string) {
  const text = String(value || '');
  if (/<[a-z][\s\S]*>/i.test(text)) {
    return text;
  }

  if (!/&lt;|&#60;|&amp;lt;/i.test(text)) {
    return text;
  }

  return text
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&');
}

export function toRenderableHtml(value) {
  const decoded = decodeEscapedHtmlMarkup(String(value || ''));
  const html = sanitizeTourHtml(decoded);
  if (!html.trim()) return '';

  if (/<[a-z][\s\S]*>/i.test(html)) {
    return html;
  }

  return html.replace(/\n/g, '<br />');
}

export function splitHtmlListText(value) {
  const text = String(value || '').trim();
  if (!text) return [];

  const listItems = [...text.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((match) => match[1].trim());
  if (listItems.length) {
    return listItems.filter((part) => part.replace(/<[^>]+>/g, '').trim());
  }

  const paragraphs = [...text.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map((match) => match[1].trim());
  if (paragraphs.length > 1) {
    return paragraphs.filter((part) => part.replace(/<[^>]+>/g, '').trim());
  }

  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .split(/\n+|•|●/)
    .map((part) => part.replace(/^[\s\-–*]+/, '').trim())
    .filter((part) => part.replace(/<[^>]+>/g, '').trim());
}
