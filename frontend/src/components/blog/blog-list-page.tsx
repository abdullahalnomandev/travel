'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  IconCalendar,
  IconUser,
  IconSearch,
  IconTag,
  IconClock,
  IconChevronLeft,
  IconChevronRight,
  IconAdjustmentsHorizontal,
  IconX,
  IconPhoto,
} from '@tabler/icons-react';
import {
  useGetBlogPostsQuery,
  useGetBlogCategoriesQuery,
  useGetRecentBlogPostsQuery,
} from '@/redux/fetures/blog/blogApi';
import { blogPath, extractPaginatedData, formatBlogDate } from '@/utils/blogPublic';
import { resolveStorageUrl } from '@/utils/storageUrl';
import { asLocale, getDictionary, type Dictionary } from '@/lib/dictionaries';
import GlobalLoading from '../common/global-loading';
import NewsletterSubscribeForm from '../common/NewsletterSubscribeForm';
import { fadeUp, fadeRight, fadeStagger } from '@/lib/aos';
import { useRefreshAos } from '@/lib/use-refresh-aos';
import { siteContentClassName } from '@/lib/site-layout';
import { cn } from '@/lib/utils';

const PLACEHOLDER = '/images/placeholder-tour.jpg';

function normalizePost(post) {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    image: resolveStorageUrl(post.image || post.cover_image) || PLACEHOLDER,
    category: post.category,
    author: post.author || post.author_name,
    date: formatBlogDate(post.date),
    readTime: post.read_time || `${post.read_time_minutes || 5} min read`,
  };
}

function PostCover({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  const url = failed ? PLACEHOLDER : src || PLACEHOLDER;

  return (
    <img
      src={url}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

const BLOG_HERO_IMAGE =
  'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=2400&q=80';

const ALL_CATEGORIES_VALUE = 'All Categories';

function formatArticleCount(
  copy: Dictionary['blogListPage'],
  total: number | undefined,
): string {
  if (typeof total !== 'number') return copy.browseBlog;
  return total === 1 ? copy.oneArticle : copy.manyArticles.replace('{count}', String(total));
}

function BlogHero({ copy }: { copy: Dictionary['blogListPage'] }) {
  const { hero } = copy;
  return (
    <section className="relative isolate overflow-hidden bg-[var(--green-950)]">
      <div className="absolute inset-0">
        <Image
          src={BLOG_HERO_IMAGE}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(11,42,31,0.92)_0%,rgba(11,42,31,0.78)_42%,rgba(11,42,31,0.45)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--green-950)]/50 via-transparent to-black/20" />
      </div>

      <div className={cn(siteContentClassName, "relative py-16 md:py-20 lg:py-24")}>
        <header className="max-w-2xl">
          <p
            className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--gold-300)]"
            {...fadeUp(0, 500)}
          >
            {hero.eyebrow}
          </p>
          <h1
            className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.75rem]"
            {...fadeUp(80, 600)}
          >
            {hero.title}
          </h1>
          <p
            className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base"
            {...fadeUp(140, 550)}
          >
            {hero.description}
          </p>
        </header>
      </div>
    </section>
  );
}

function CategoryBadge({ category }) {
  if (!category) return null;
  return (
    <span className="inline-flex rounded-md bg-[var(--ink)]/75 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
      {category}
    </span>
  );
}

function PostCard({ post, lang, index = 0 }) {
  if (!post.slug) return null;

  return (
    <article
      className="group h-full"
      {...fadeStagger(index, 60, 55)}
    >
      <Link
        href={blogPath(lang, post.slug)}
        className="flex h-full flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-[var(--hairline)] transition hover:ring-[var(--gold-600)]/25"
      >
        <div className="relative overflow-hidden">
          <PostCover
            src={post.image}
            alt={post.title}
            className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute left-3 top-3">
            <CategoryBadge category={post.category} />
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <h2 className="line-clamp-2 text-base font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--gold-700)]">
            {post.title}
          </h2>
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-500">
            {post.excerpt}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <IconUser size={12} />
              {post.author}
            </span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <IconCalendar size={12} />
              {post.date}
            </span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <IconClock size={12} />
              {post.readTime}
            </span>
          </p>
        </div>
      </Link>
    </article>
  );
}

function SidebarPanel({ title, children, aosDelay = 0 }) {
  return (
    <div
      className="rounded-2xl bg-white p-5 ring-1 ring-[var(--hairline)]"
      {...fadeRight(aosDelay, 550)}
    >
      <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">
        {title}
      </h3>
      {children}
    </div>
  );
}

function SidebarContent({
  copy,
  search,
  onSearchChange,
  categories,
  selectedCategory,
  onCategorySelect,
  recentPosts,
  lang,
}) {
  return (
    <div className="flex flex-col gap-5">
      <SidebarPanel title={copy.search} aosDelay={0}>
        <div className="relative">
          <IconSearch
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full rounded-lg border border-[var(--hairline)] bg-[var(--parchment)]/50 py-2.5 pl-10 pr-3 text-sm text-[var(--ink)] outline-none transition placeholder:text-zinc-400 focus:border-[var(--gold-600)] focus:bg-white focus:ring-2 focus:ring-[var(--gold-300)]/40"
          />
        </div>
      </SidebarPanel>

      <SidebarPanel title={copy.categories} aosDelay={80}>
        <nav className="flex flex-col gap-0.5">
          <CategoryRow
            label={copy.allCategories}
            count={null}
            active={selectedCategory === ALL_CATEGORIES_VALUE}
            onClick={() => onCategorySelect(ALL_CATEGORIES_VALUE)}
          />
          {categories.map((cat) => (
            <CategoryRow
              key={cat.name}
              label={cat.name}
              count={cat.count}
              active={selectedCategory === cat.name}
              onClick={() => onCategorySelect(cat.name)}
            />
          ))}
        </nav>
      </SidebarPanel>

      {recentPosts.length > 0 && (
        <SidebarPanel title={copy.recent} aosDelay={160}>
          <ul className="space-y-3">
            {recentPosts.map((post) => (
              <li key={post.id}>
                <Link
                  href={blogPath(lang, post.slug)}
                  className="flex gap-3 rounded-lg p-1 transition hover:bg-[var(--parchment)]/80"
                >
                  <PostCover
                    src={post.image}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-[var(--hairline)]"
                  />
                  <div className="min-w-0 py-0.5">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--ink)]">
                      {post.title}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">{post.date}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </SidebarPanel>
      )}

      <div
        className="overflow-hidden rounded-2xl border border-white/10 bg-[var(--green-950)] p-5 text-white shadow-[0_12px_32px_-16px_rgba(0,0,0,0.35)]"
        {...fadeRight(240, 600)}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--gold-300)]">
          {copy.newsletter}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-white/85">
          {copy.newsletterBody}
        </p>
        <div className="mt-5">
          <NewsletterSubscribeForm variant="stacked" source="blog" />
        </div>
      </div>
    </div>
  );
}

function CategoryRow({ label, count, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
        active
          ? 'bg-[var(--gold-100)] font-semibold text-[var(--gold-700)]'
          : 'text-zinc-600 hover:bg-[var(--parchment)]'
      }`}
    >
      <span className="flex items-center gap-2">
        <IconTag size={15} className={active ? 'text-[var(--gold-700)]' : 'text-zinc-400'} />
        {label}
      </span>
      {count != null && (
        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
          {count}
        </span>
      )}
    </button>
  );
}

function Sidebar(props) {
  return (
    <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 xl:w-[280px]">
      <div className="sticky top-[calc(var(--site-header-offset)+1.25rem)]">
        <SidebarContent {...props} />
      </div>
    </aside>
  );
}

function MobileFilterButton({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-6 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--hairline)] bg-white py-3 text-sm font-semibold text-[var(--ink)] shadow-sm transition hover:border-[var(--gold-600)]/30 lg:hidden"
    >
      <IconAdjustmentsHorizontal className="h-4 w-4" />
      {label}
    </button>
  );
}

function SidebarDrawer({ isOpen, onClose, sidebarProps, copy }) {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <div
      className={`fixed inset-0 z-[60] lg:hidden ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!isOpen}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-[var(--ink)]/40 backdrop-blur-[2px] transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0'}`}
      />
      <div
        className={`absolute right-0 top-0 h-full w-[min(100%,22rem)] overflow-y-auto bg-[var(--parchment)] shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--hairline)] bg-white px-5 py-4">
          <h2 className="text-sm font-bold text-[var(--ink)]">{copy.filters}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAria}
            className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">
          <SidebarContent {...sidebarProps} />
        </div>
      </div>
    </div>
  );
}

function Pagination({ currentPage, totalPages, onPageChange, ariaLabel }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1);

  return (
    <nav className="mt-12 flex items-center justify-center gap-2" aria-label={ariaLabel}>
      <button
        type="button"
        onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
        disabled={currentPage === 1}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hairline)] bg-white text-zinc-600 transition hover:border-[var(--gold-600)] disabled:opacity-40"
      >
        <IconChevronLeft size={18} />
      </button>
      {pages.map((page) => (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-3 text-sm font-semibold transition ${
            currentPage === page
              ? 'bg-[var(--accent)] text-white shadow-sm'
              : 'border border-[var(--hairline)] bg-white text-zinc-600 hover:border-[var(--gold-600)]'
          }`}
        >
          {page}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
        disabled={currentPage === totalPages}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--hairline)] bg-white text-zinc-600 transition hover:border-[var(--gold-600)] disabled:opacity-40"
      >
        <IconChevronRight size={18} />
      </button>
    </nav>
  );
}

export default function BlogListPage() {
  const params = useParams();
  const lang = asLocale(typeof params?.lang === 'string' ? params.lang : 'en');
  const copy = useMemo(() => getDictionary(lang).blogListPage, [lang]);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(ALL_CATEGORIES_VALUE);

  const { data: categories = [] } = useGetBlogCategoriesQuery();
  const { data: recentRows = [] } = useGetRecentBlogPostsQuery(3);
  const { data: postsResponse, isLoading } = useGetBlogPostsQuery({
    lang,
    search: search.trim() || undefined,
    category: category !== ALL_CATEGORIES_VALUE ? category : undefined,
    page: currentPage,
    per_page: 9,
  });

  const { items: posts, meta } = extractPaginatedData(postsResponse);
  const normalizedPosts = posts.map(normalizePost).filter((post) => post.slug);
  const recentPosts = recentRows.map(normalizePost).filter((post) => post.slug);
  const totalPages = meta.last_page || 1;
  const total = meta.total;

  useRefreshAos([isLoading, currentPage, normalizedPosts.length, category, search]);

  const sidebarProps = {
    copy,
    search,
    onSearchChange: (value) => {
      setSearch(value);
      setCurrentPage(1);
    },
    categories,
    selectedCategory: category,
    onCategorySelect: (value) => {
      setCategory(value);
      setCurrentPage(1);
    },
    recentPosts,
    lang,
  };

  return (
    <div className="min-h-screen bg-[var(--parchment)]">
      <BlogHero copy={copy} />

      <main className="container mx-auto max-w-[1320px] px-4 pb-20 pt-8 sm:px-6 lg:pt-10">
        <div
          className="mb-8 text-center lg:mb-10"
          {...fadeUp(0, 550)}
        >
          <h2 className="text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            {copy.latestArticles}
          </h2>
          <p className="mt-2 text-sm text-zinc-500">
            {formatArticleCount(copy, total)}
            {category !== ALL_CATEGORIES_VALUE ? ` · ${category}` : ''}
          </p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          <div className="min-w-0 flex-1">
            <MobileFilterButton
              label={copy.mobileFilters}
              onClick={() => setFilterDrawerOpen(true)}
            />

            {isLoading ? (
              <div className="flex min-h-[280px] items-center justify-center">
                <GlobalLoading />
              </div>
            ) : (
              <>
                {normalizedPosts.length === 0 ? (
                  <div
                    className="rounded-2xl bg-white px-6 py-16 text-center ring-1 ring-[var(--hairline)]"
                    {...fadeUp(0, 500)}
                  >
                    <IconPhoto className="mx-auto h-10 w-10 text-zinc-300" stroke={1.25} />
                    <p className="mt-4 font-semibold text-[var(--ink)]">{copy.noArticles}</p>
                    <p className="mt-1 text-sm text-zinc-500">{copy.noArticlesHint}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                    {normalizedPosts.map((post, index) => (
                      <PostCard key={post.id} post={post} lang={lang} index={index} />
                    ))}
                  </div>
                )}

                <div {...fadeUp(120, 500)}>
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                    ariaLabel={copy.paginationAria}
                  />
                </div>
              </>
            )}
          </div>

          <Sidebar {...sidebarProps} />
        </div>
      </main>

      <SidebarDrawer
        isOpen={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        sidebarProps={sidebarProps}
        copy={copy}
      />
    </div>
  );
}
