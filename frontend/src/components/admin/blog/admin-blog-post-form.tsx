'use client';

import { useEffect, useRef, useState } from 'react';
import {
  IconChevronDown,
  IconPlus,
  IconX,
  IconPhoto,
  IconUser,
  IconTag,
  IconCalendar,
  IconSparkles,
  IconInfoCircle,
} from '@tabler/icons-react';
import { toast } from 'react-toastify';
import RichTextEditor from '@/components/common/rich-text-editor';
import { useTranslateBlogPostContentMutation } from '@/redux/fetures/admin/blogApi';
import { getBlogTranslationErrorDisplay } from '@/utils/blogTranslationError';
import { BLOG_POST_CATEGORIES } from '@/lib/admin/blog-post-schema';
import {
  BLOG_CONTENT_LOCALES,
  BLOG_PRIMARY_LOCALE,
  blogLocaleLabel,
  emptyBlogLocaleFields,
  emptyBlogTranslations,
  isBlogLocaleFieldsEmpty,
  isBlogPrimaryLocale,
  mergeBlogTranslationsFromApi,
  serializeBlogTranslationsForApi,
} from '@/utils/blogLocales';
import { normalizeStorageValueForApi, resolveStorageUrl } from '@/utils/storageUrl';

export const CATEGORIES = [...BLOG_POST_CATEGORIES];

export const EMPTY_FORM = {
  id: null,
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  image: '',
  category: CATEGORIES[0],
  author: '',
  date: '',
  status: 'Draft',
  tags: [''],
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  og_image: '',
  is_featured: false,
  translations: emptyBlogTranslations(),
};

export function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

export function postToForm(post) {
  const keywords = post.meta_keywords;
  return {
    ...post,
    image: normalizeStorageValueForApi(post.image || post.cover_image || ''),
    tags: post.tags?.length ? post.tags : [''],
    meta_title: post.meta_title || '',
    meta_description: post.meta_description || '',
    meta_keywords: Array.isArray(keywords) ? keywords.join(', ') : keywords || '',
    og_image: normalizeStorageValueForApi(post.og_image || ''),
    is_featured: Boolean(post.is_featured),
    translations: mergeBlogTranslationsFromApi(post.translations),
  };
}

export function buildBlogPayload(form) {
  const cleanedTags = form.tags.map((t) => t.trim()).filter(Boolean);
  const metaKeywords = String(form.meta_keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

  const translations = serializeBlogTranslationsForApi(form.translations ?? emptyBlogTranslations());

  return {
    title: form.title,
    slug: form.slug,
    excerpt: form.excerpt,
    content: form.content,
    image: normalizeStorageValueForApi(form.image ?? ''),
    og_image: normalizeStorageValueForApi(form.og_image ?? ''),
    category: form.category,
    author: form.author,
    date: form.date,
    status: form.status,
    is_featured: Boolean(form.is_featured),
    tags: cleanedTags,
    meta_title: form.meta_title ?? '',
    meta_description: form.meta_description ?? '',
    meta_keywords: metaKeywords,
    translations,
  };
}

function FieldLabel({ children, optional = false }) {
  return (
    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
      {children}
      {optional ? <span className="ml-1 font-normal text-gray-400">(optional)</span> : null}
    </label>
  );
}

const inputClass =
  'w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

function BlogLanguageContentPanel({
  locale,
  fields,
  onChange,
  onEnglishTitleChange,
}) {
  const isPrimary = isBlogPrimaryLocale(locale);
  const update = (key, value) => onChange({ ...fields, [key]: value });

  return (
    <div className="space-y-4">
      <div>
        <FieldLabel optional={!isPrimary}>Title</FieldLabel>
        <input
          type="text"
          value={fields.title}
          onChange={(e) => {
            const value = e.target.value;
            if (isPrimary && onEnglishTitleChange) {
              onEnglishTitleChange(value);
            } else {
              update('title', value);
            }
          }}
          placeholder={isPrimary ? 'e.g. 10 Hidden Gems in Southeast Asia' : 'Translated title'}
          className={inputClass}
        />
      </div>

      <div>
        <FieldLabel optional={!isPrimary}>Excerpt</FieldLabel>
        <textarea
          rows={2}
          value={fields.excerpt}
          onChange={(e) => update('excerpt', e.target.value)}
          placeholder="Short summary for listings and previews"
          className={`${inputClass} resize-none`}
        />
      </div>

      <div>
        <FieldLabel optional={!isPrimary}>Full article</FieldLabel>
        <RichTextEditor
          variant="extended"
          value={fields.content}
          onChange={(content) => update('content', content)}
          placeholder="Write the article in this language..."
          minHeight={isPrimary ? 320 : 260}
        />
      </div>

      <div className="rounded-xl bg-gray-50/60 p-3 sm:p-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-gray-500">SEO</p>
        <div className="space-y-3">
          <div>
            <FieldLabel optional>Meta title</FieldLabel>
            <input
              type="text"
              value={fields.meta_title}
              onChange={(e) => update('meta_title', e.target.value)}
              placeholder={isPrimary ? 'Defaults to post title when empty' : ''}
              className={`${inputClass} bg-white`}
            />
          </div>
          <div>
            <FieldLabel optional>Meta description</FieldLabel>
            <textarea
              rows={2}
              value={fields.meta_description}
              onChange={(e) => update('meta_description', e.target.value)}
              className={`${inputClass} resize-none bg-white`}
            />
          </div>
          <div>
            <FieldLabel optional>Meta keywords</FieldLabel>
            <input
              type="text"
              value={fields.meta_keywords}
              onChange={(e) => update('meta_keywords', e.target.value)}
              placeholder="Comma-separated"
              className={`${inputClass} bg-white`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BlogAllLanguagesSection({ form, onChange, emphasizeTabs = false }) {
  const [activeLocale, setActiveLocale] = useState(BLOG_PRIMARY_LOCALE);
  const [translateError, setTranslateError] = useState(null);
  const [translateContent, { isLoading: isTranslating }] = useTranslateBlogPostContentMutation();
  const translations = form.translations ?? emptyBlogTranslations();

  const englishFields = {
    title: form.title,
    excerpt: form.excerpt,
    content: form.content,
    meta_title: form.meta_title,
    meta_description: form.meta_description,
    meta_keywords: form.meta_keywords,
  };

  const handleEnglishFields = (next) => {
    onChange({
      ...form,
      title: next.title,
      excerpt: next.excerpt,
      content: next.content,
      meta_title: next.meta_title,
      meta_description: next.meta_description,
      meta_keywords: next.meta_keywords,
    });
  };

  const handleEnglishTitleChange = (value) => {
    const shouldAutoSlug = !form.slug || form.slug === slugify(form.title);
    onChange({
      ...form,
      title: value,
      slug: shouldAutoSlug ? slugify(value) : form.slug,
    });
  };

  const updateTranslation = (locale, nextFields) => {
    onChange({
      ...form,
      translations: {
        ...translations,
        [locale]: nextFields,
      },
    });
  };

  const canGenerateFromEnglish = Boolean(
    form.title?.trim() || form.excerpt?.trim() || form.content?.trim()
  );

  useEffect(() => {
    setTranslateError(null);
  }, [activeLocale]);

  const handleGenerateTranslation = async () => {
    if (activeLocale === BLOG_PRIMARY_LOCALE) return;

    setTranslateError(null);

    const existing = translations[activeLocale] ?? emptyBlogLocaleFields();
    if (!isBlogLocaleFieldsEmpty(existing)) {
      const label = blogLocaleLabel(activeLocale);
      const ok = window.confirm(
        `Replace existing ${label} content with a new translation from English?`
      );
      if (!ok) return;
    }

    try {
      const translation = await translateContent({
        target_locale: activeLocale,
        source: {
          title: form.title,
          excerpt: form.excerpt,
          content: form.content,
          meta_title: form.meta_title,
          meta_description: form.meta_description,
          meta_keywords: form.meta_keywords,
        },
      }).unwrap();

      updateTranslation(activeLocale, {
        title: translation.title ?? '',
        excerpt: translation.excerpt ?? '',
        content: translation.content ?? '',
        meta_title: translation.meta_title ?? '',
        meta_description: translation.meta_description ?? '',
        meta_keywords: translation.meta_keywords ?? '',
      });
      toast.success(`${blogLocaleLabel(activeLocale)} filled from English. Review and save when ready.`);
    } catch (err) {
      const display = getBlogTranslationErrorDisplay(err);
      setTranslateError(display);
      toast.error(display.message);
    }
  };

  const isPrimaryActive = activeLocale === BLOG_PRIMARY_LOCALE;
  const activeFields = isPrimaryActive
    ? englishFields
    : (translations[activeLocale] ?? emptyBlogLocaleFields());
  const activeOnChange = isPrimaryActive
    ? handleEnglishFields
    : (next) => updateTranslation(activeLocale, next);

  return (
    <div
      className={
        emphasizeTabs
          ? 'overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm'
          : 'overflow-hidden rounded-2xl border border-gray-100 bg-white'
      }
    >
      <div className="border-b border-gray-100 bg-gray-50/90 px-2 pt-2 sm:px-3">
        {!emphasizeTabs && (
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
            Content by language
          </p>
        )}
        <div
          className="flex gap-1 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Post language"
        >
          {BLOG_CONTENT_LOCALES.map((locale) => {
            const isPrimary = locale === BLOG_PRIMARY_LOCALE;
            const hasContent = isPrimary
              ? Boolean(form.title?.trim())
              : !isBlogLocaleFieldsEmpty(translations[locale]);
            const isActive = activeLocale === locale;

            return (
              <button
                key={locale}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveLocale(locale)}
                className={`relative cursor-pointer shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold transition sm:px-4 ${isActive
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-gray-600 hover:bg-white/70 hover:text-gray-900'
                  }`}
              >
                <span className="flex items-center gap-2">
                  {blogLocaleLabel(locale)}
                  {!isPrimary && hasContent ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="Has content" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 sm:p-6" role="tabpanel">
        {!isPrimaryActive ? (
          <div className="mb-4 space-y-3">
            <div className="flex flex-col gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-600">
                Translate title, excerpt, article, and SEO from your English content.
              </p>
              <button
                type="button"
                onClick={handleGenerateTranslation}
                disabled={!canGenerateFromEnglish || isTranslating}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IconSparkles className="h-4 w-4" strokeWidth={1.75} />
                {isTranslating ? 'Generating…' : 'Generate from English'}
              </button>
            </div>
            {translateError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <p className="min-w-0 flex-1 leading-relaxed">{translateError.message}</p>
                {translateError.tooltip ? (
                  <span
                    title={translateError.tooltip}
                    className="inline-flex shrink-0 rounded-md p-0.5 text-red-600/90 hover:bg-red-100/80 hover:text-red-900"
                    tabIndex={0}
                    aria-label="More about this error"
                  >
                    <IconInfoCircle className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
        <BlogLanguageContentPanel
          key={activeLocale}
          locale={activeLocale}
          fields={activeFields}
          onChange={activeOnChange}
          onEnglishTitleChange={isPrimaryActive ? handleEnglishTitleChange : undefined}
        />
      </div>
    </div>
  );
}

function CoverImageUpload({ value, onChange, label = 'Cover image' }) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB.');
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    onChange('');
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div>
      <FieldLabel>{label}</FieldLabel>

      <div
        onClick={() => !value && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-6 py-7 text-center transition ${dragActive
          ? 'border-primary bg-primary/5'
          : 'border-gray-200 bg-gray-50/50 hover:border-primary/40'
          } ${!value ? 'cursor-pointer' : ''}`}
      >
        {value ? (
          <>
            <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
              <img
                src={resolveStorageUrl(value)}
                alt="Cover preview"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Replace image
              </button>
              <span className="text-gray-300">|</span>
              <button
                type="button"
                onClick={handleRemove}
                className="text-sm font-semibold text-red-500 hover:underline"
              >
                Remove
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-primary/20">
              <IconPhoto className="h-5 w-5 text-primary" strokeWidth={1.75} />
            </div>

            <p className="text-sm font-semibold text-gray-700">
              Drop your image here, or{' '}
              <span className="text-primary underline underline-offset-2">browse</span>
            </p>

            <p className="text-xs text-gray-400">Supports: JPG, JPEG, PNG</p>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="hidden"
        />
      </div>

      {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
}

function BlogPostMetaFields({ form, onChange, compact = false, section = 'all' }) {
  const updateField = (key, value) => onChange({ ...form, [key]: value });

  const updateTag = (index, value) => {
    const next = [...form.tags];
    next[index] = value;
    updateField('tags', next);
  };

  const addTag = () => updateField('tags', [...form.tags, '']);

  const removeTag = (index) => {
    const next = form.tags.filter((_, i) => i !== index);
    updateField('tags', next.length ? next : ['']);
  };

  const showBasics = section === 'all' || section === 'basics' || section === 'sidebar';
  const showPublishing = section === 'all' || section === 'publishing' || section === 'sidebar';

  const sectionClass = compact
    ? 'space-y-4 rounded-2xl border border-gray-100 bg-gray-50/40 p-4 sm:p-5'
    : 'space-y-5';

  return (
    <div className={sectionClass}>
      {showBasics && (
        <>
          <CoverImageUpload value={form.image} onChange={(image) => updateField('image', image)} />

          <div>
            <FieldLabel>URL slug</FieldLabel>
            <div className="flex items-center rounded-xl border border-gray-200 bg-white focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10">
              <span className="pl-3.5 text-sm text-gray-400">/blog/</span>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => updateField('slug', slugify(e.target.value))}
                placeholder="post-slug"
                className="w-full rounded-xl bg-transparent py-2.5 pl-1 pr-3.5 text-sm text-gray-900 outline-none"
              />
            </div>
          </div>

          <div className={compact ? 'space-y-4' : 'grid grid-cols-1 gap-4 sm:grid-cols-2'}>
            <div>
              <FieldLabel>Category</FieldLabel>
              <div className="relative">
                <IconTag className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <select
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-8 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <IconChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
            </div>
            <div>
              <FieldLabel>Author</FieldLabel>
              <div className="relative">
                <IconUser className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => updateField('author', e.target.value)}
                  placeholder="Author name"
                  className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                />
              </div>
            </div>
          </div>

          <div>
            <FieldLabel>Publish date</FieldLabel>
            <div className="relative">
              <IconCalendar className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="date"
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
            </div>
          </div>
        </>
      )}

      {showPublishing && (
        <>
          <div className="rounded-xl border border-gray-100 bg-white p-3 sm:p-4">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-gray-500">Sharing</p>
            <CoverImageUpload
              label="Social share image (OG)"
              value={form.og_image}
              onChange={(og_image) => updateField('og_image', og_image)}
            />
            <p className="mt-2 text-xs text-gray-400">Optional. Falls back to cover image when empty.</p>
          </div>

          <div>
            <FieldLabel>Tags</FieldLabel>
            <div className="space-y-2">
              {form.tags.map((tag, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={tag}
                    onChange={(e) => updateTag(i, e.target.value)}
                    placeholder="e.g. budget"
                    className="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                  <button
                    type="button"
                    onClick={() => removeTag(i)}
                    aria-label="Remove tag"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-500"
                  >
                    <IconX className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addTag}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
              >
                <IconPlus className="h-3.5 w-3.5" />
                Add tag
              </button>
            </div>
          </div>

          <div>
            <FieldLabel>Featured on homepage</FieldLabel>
            <button
              type="button"
              onClick={() => updateField('is_featured', !form.is_featured)}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold transition ${form.is_featured
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}
            >
              {form.is_featured ? 'Featured' : 'Not featured'}
            </button>
          </div>

          <div>
            <FieldLabel>Status</FieldLabel>
            <div className="flex gap-2">
              {['Draft', 'Published'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateField('status', s)}
                  className={`flex-1 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold transition ${form.status === s
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function AdminBlogPostFields({ form, onChange, layout = 'stacked', actions }) {
  if (layout === 'editor') {
    return (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <BlogAllLanguagesSection form={form} onChange={onChange} emphasizeTabs />
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>
        <aside className="lg:sticky lg:top-24">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">Post settings</p>
          <BlogPostMetaFields form={form} onChange={onChange} compact section="sidebar" />
        </aside>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <BlogPostMetaFields form={form} onChange={onChange} section="basics" />
      <BlogAllLanguagesSection form={form} onChange={onChange} />
      <BlogPostMetaFields form={form} onChange={onChange} section="publishing" />
    </div>
  );
}

export function PostFormDrawer({ isOpen, mode, form, onChange, onClose, onSubmit, isSaving }) {
  return (
    <div
      className={`fixed inset-0 z-[70] ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'
          }`}
      />

      <div
        className={`absolute right-0 top-0 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <h2 className="text-base font-bold text-gray-900">
            {mode === 'edit' ? 'Edit Post' : 'New Post'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-y-auto px-6 py-5">
          <AdminBlogPostFields form={form} onChange={onChange} />

          <div className="sticky bottom-0 mt-6 flex items-center gap-3 border-t border-gray-100 bg-white pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-full border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {isSaving ? 'Saving…' : mode === 'edit' ? 'Save Changes' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
