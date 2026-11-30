import { toRenderableHtml } from '@/utils/htmlContent';

export default function HtmlContent({ html, className = '', as: Tag = 'div' }) {
  const content = toRenderableHtml(html);
  if (!content) return null;

  return (
    <Tag
      className={['html-content', className].filter(Boolean).join(' ')}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}
