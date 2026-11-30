'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { toast } from 'react-toastify';
import {
  IconCalendar,
  IconUser,
  IconClock,
  IconMessageCircle,
  IconChevronRight,
  IconBrandFacebookFilled,
  IconBrandTwitterFilled,
  IconBrandLinkedin,
  IconBrandWhatsapp,
  IconMail,
  IconLink,
  IconCheck,
  IconTag,
  IconSend,
  IconMessageReply,
  IconX,
} from '@tabler/icons-react';
import {
  useGetBlogPostQuery,
  useGetRelatedBlogPostsQuery,
  useGetBlogCommentsQuery,
  useCreateBlogCommentMutation,
} from '@/redux/fetures/blog/blogApi';
import { useAuthToken } from '@/hooks/useAuthToken';
import { blogPath, formatBlogDate } from '@/utils/blogPublic';
import { resolveStorageUrl } from '@/utils/storageUrl';
import { getApiErrorMessage } from '@/utils/apiError';
import { copyTextToClipboard } from '@/utils/copyToClipboard';
import { publicLoginPath } from '@/lib/auth/paths';
import { getStoredToken, getStoredUser } from '@/utils/auth';
import GlobalLoading from '@/components/common/global-loading';
import { fadeUp, fadeRight, fadeStagger } from '@/lib/aos';
import { useRefreshAos } from '@/lib/use-refresh-aos';

function countCommentsInTree(comments = []) {
  return comments.reduce(
    (total, comment) => total + 1 + (comment.replies?.length || 0),
    0,
  );
}

function displayCommentName(comment) {
  if (comment.is_admin_reply) return 'Team';
  return comment.name || 'Guest';
}

const PLACEHOLDER = '/images/placeholder-tour.jpg';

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

function Breadcrumb({ title, lang, onDark = false }) {
  const linkClass = onDark
    ? 'text-white/70 hover:text-white'
    : 'text-zinc-500 hover:text-[var(--gold-700)]';
  const currentClass = onDark ? 'line-clamp-1 text-white/90' : 'line-clamp-1 text-zinc-500';
  const chevronClass = onDark ? 'text-white/50' : 'text-zinc-400';

  return (
    <nav className="flex flex-wrap items-center gap-1.5 text-sm">
      <Link href="/" className={linkClass}>
        Home
      </Link>
      <IconChevronRight className={`h-3.5 w-3.5 shrink-0 ${chevronClass}`} />
      <Link href={blogPath(lang)} className={linkClass}>
        Blog
      </Link>
      <IconChevronRight className={`h-3.5 w-3.5 shrink-0 ${chevronClass}`} />
      <span className={currentClass}>{title}</span>
    </nav>
  );
}

function buildArticleShareLinks(url: string, title: string) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const emailBody = encodeURIComponent(`${title}\n\n${url}`);

  return [
    {
      key: 'facebook',
      label: 'Share on Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      Icon: IconBrandFacebookFilled,
    },
    {
      key: 'twitter',
      label: 'Share on X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      Icon: IconBrandTwitterFilled,
    },
    {
      key: 'linkedin',
      label: 'Share on LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      Icon: IconBrandLinkedin,
    },
    {
      key: 'whatsapp',
      label: 'Share on WhatsApp',
      href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`,
      Icon: IconBrandWhatsapp,
    },
    {
      key: 'email',
      label: 'Share by email',
      href: `mailto:?subject=${encodedTitle}&body=${emailBody}`,
      Icon: IconMail,
    },
  ];
}

function ShareBar({ title, url }) {
  const [linkCopied, setLinkCopied] = useState(false);

  const shareLinks = useMemo(() => {
    const href = url?.trim();
    if (!href || !title) return [];
    return buildArticleShareLinks(href, title);
  }, [title, url]);

  const resolveShareUrl = () => {
    if (url?.trim()) return url.trim();
    if (typeof window !== 'undefined') return window.location.href;
    return '';
  };

  const handleCopyLink = async () => {
    const href = resolveShareUrl();
    if (!href) {
      toast.error('Could not copy link.');
      return;
    }

    const ok = await copyTextToClipboard(href);
    if (ok) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    } else {
      toast.error('Could not copy link. Copy the address from your browser bar.');
    }
  };

  if (!title) return null;

  const iconButtonClass =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-[var(--ink)]';

  const copyButtonClass = linkCopied
    ? 'flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition'
    : iconButtonClass;

  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
        Share
      </span>
      {linkCopied ? (
        <span
          className="text-xs font-semibold text-emerald-600"
          role="status"
          aria-live="polite"
        >
          Copied!
        </span>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {shareLinks.map(({ key, label, href, Icon }) => (
          <a
            key={key}
            href={href}
            target={key === 'email' ? undefined : '_blank'}
            rel={key === 'email' ? undefined : 'noopener noreferrer'}
            aria-label={label}
            className={iconButtonClass}
          >
            <Icon size={17} stroke={key === 'email' ? 1.75 : undefined} />
          </a>
        ))}
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label={linkCopied ? 'Link copied' : 'Copy article link'}
          className={copyButtonClass}
        >
          {linkCopied ? (
            <>
              <IconCheck size={16} stroke={2.5} />
              <span className="hidden sm:inline">Copied</span>
            </>
          ) : (
            <IconLink size={17} />
          )}
        </button>
      </div>
    </div>
  );
}

function AuthorCard({ author }) {
  return (
    <div className="flex items-center gap-4 rounded-xl bg-[var(--parchment)]/60 p-5 ring-1 ring-[var(--hairline)]">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--green-950)] text-lg font-bold text-white">
        {author?.charAt(0) || 'A'}
      </div>
      <div className="flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">Written by</p>
        <p className="mt-0.5 text-base font-bold text-[var(--ink)]">{author}</p>
        <p className="text-sm text-zinc-500">Travel writer</p>
      </div>
    </div>
  );
}

function TagsList({ tags = [] }) {
  if (!tags.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">
        <IconTag size={14} />
        Tags
      </span>
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full bg-[var(--parchment)] px-3.5 py-1.5 text-xs font-medium text-zinc-600 ring-1 ring-[var(--hairline)]"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}

function RelatedPosts({ posts = [], lang }) {
  if (!posts.length) return null;

  return (
    <div>
      <h3 className="mb-5 text-xl font-bold text-[var(--ink)]">Related articles</h3>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        {posts.filter((post) => post.slug).map((post, index) => (
          <Link
            key={post.id}
            href={blogPath(lang, post.slug)}
            className="group overflow-hidden rounded-2xl bg-white ring-1 ring-[var(--hairline)] transition hover:ring-[var(--gold-600)]/25"
            {...fadeStagger(index, 50, 50)}
          >
            <div className="overflow-hidden">
              <PostCover
                src={resolveStorageUrl(post.image || post.cover_image)}
                alt={post.title}
                className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-4">
              <p className="text-[11px] text-zinc-400">{formatBlogDate(post.date)}</p>
              <h4 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-[var(--ink)] group-hover:text-[var(--gold-700)]">
                {post.title}
              </h4>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const commentFieldClass =
  'w-full resize-y rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm leading-relaxed text-[var(--ink)] shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-[var(--gold-600)] focus:ring-2 focus:ring-[var(--gold-300)]/40';

function CommentAvatar({ name, admin = false }) {
  const initial = name?.charAt(0)?.toUpperCase() || 'U';
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold sm:h-11 sm:w-11 ${
        admin
          ? 'bg-[var(--gold-600)]/15 text-[var(--gold-700)] ring-1 ring-[var(--gold-600)]/25'
          : 'bg-zinc-100 text-zinc-600'
      }`}
    >
      {initial}
    </div>
  );
}

function CommentComposer({
  slug,
  lang,
  isLoggedIn,
  parentId = null,
  replyToName = null,
  onCancel,
  onPosted,
  compact = false,
}) {
  const [text, setText] = useState('');
  const [posted, setPosted] = useState(false);
  const [createComment, { isLoading }] = useCreateBlogCommentMutation();

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 px-5 py-6 text-center">
        <p className="text-sm text-zinc-600">Sign in to join the discussion.</p>
        <Link
          href={publicLoginPath(lang)}
          className="mt-4 inline-flex rounded-full bg-[var(--green-950)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--green-900)]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;

    try {
      await createComment({
        slug,
        body,
        parent_id: parentId ?? undefined,
      }).unwrap();
      setText('');
      setPosted(true);
      window.setTimeout(() => setPosted(false), 2500);
      onPosted?.();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to post comment.'));
    }
  };

  const title = parentId
    ? `Reply to ${replyToName || 'comment'}`
    : 'Leave a comment';

  return (
    <form onSubmit={handleSubmit} className={compact ? 'mt-4' : ''}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-bold text-[var(--ink)]">{title}</h4>
        {parentId && onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-[var(--ink)]"
          >
            <IconX size={14} />
            Cancel
          </button>
        ) : null}
      </div>
      <textarea
        rows={compact ? 3 : 4}
        placeholder={parentId ? 'Write your reply…' : 'Share your thoughts on this article…'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={commentFieldClass}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--green-950)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--green-900)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <IconSend size={16} />
          {isLoading ? 'Posting…' : parentId ? 'Post reply' : 'Post comment'}
        </button>
        {posted ? (
          <span className="text-xs font-semibold text-emerald-600" role="status">
            Posted — thank you!
          </span>
        ) : null}
      </div>
    </form>
  );
}

function ReplyRow({ reply }) {
  const admin = Boolean(reply.is_admin_reply);
  const name = displayCommentName(reply);

  return (
    <div
      className={`rounded-xl px-4 py-3.5 ${
        admin
          ? 'bg-[var(--gold-600)]/8 ring-1 ring-[var(--gold-600)]/20'
          : 'bg-zinc-50 ring-1 ring-zinc-100'
      }`}
    >
      <div className="flex gap-3">
        <CommentAvatar name={name} admin={admin} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[var(--ink)]">{name}</p>
              {admin ? (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--gold-700)] ring-1 ring-[var(--gold-600)]/20">
                  Official
                </span>
              ) : null}
            </div>
            <time className="text-xs text-zinc-400">{formatBlogDate(reply.date)}</time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">{reply.body}</p>
        </div>
      </div>
    </div>
  );
}

function CommentItem({
  comment,
  slug,
  lang,
  canParticipate,
  replyingToId,
  onReply,
  onCancelReply,
}) {
  const isReplying = replyingToId === comment.id;

  return (
    <>
      <div className="flex gap-3 sm:gap-4">
        <CommentAvatar name={comment.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[var(--ink)]">{comment.name}</p>
            <time className="text-xs text-zinc-400">{formatBlogDate(comment.date)}</time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-600">{comment.body}</p>
          {canParticipate ? (
            <button
              type="button"
              onClick={() => (isReplying ? onCancelReply() : onReply(comment.id))}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 transition hover:text-[var(--gold-700)]"
            >
              <IconMessageReply size={15} />
              {isReplying ? 'Close reply' : 'Reply'}
            </button>
          ) : null}
        </div>
      </div>

      {isReplying ? (
        <div className="mt-4 sm:ml-14">
          <CommentComposer
            slug={slug}
            lang={lang}
            isLoggedIn={canParticipate}
            parentId={comment.id}
            replyToName={comment.name}
            onCancel={onCancelReply}
            onPosted={onCancelReply}
            compact
          />
        </div>
      ) : null}

      {comment.replies?.length > 0 ? (
        <div className="mt-4 space-y-3 sm:ml-14">
          {comment.replies.map((reply) => (
            <ReplyRow key={reply.id} reply={reply} />
          ))}
        </div>
      ) : null}
    </>
  );
}

function CommentList({ comments, slug, lang, canParticipate }) {
  const [replyingToId, setReplyingToId] = useState(null);

  return (
    <div>
      {comments.map((comment) => (
        <article key={comment.id} className="border-b border-zinc-100 py-6 last:border-0">
          <CommentItem
            comment={comment}
            slug={slug}
            lang={lang}
            canParticipate={canParticipate}
            replyingToId={replyingToId}
            onReply={setReplyingToId}
            onCancelReply={() => setReplyingToId(null)}
          />
        </article>
      ))}
    </div>
  );
}

function BlogSeoHead({ post }) {
  useEffect(() => {
    if (!post) return;

    const title = post.meta_title || post.title;
    const description = post.meta_description || post.excerpt || '';
    const image = resolveStorageUrl(post.og_image || post.image || post.cover_image);

    document.title = title ? `${title} | Blog` : 'Blog';

    const setMeta = (name, content, property = false) => {
      if (!content) return;
      const attr = property ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('description', description);
    setMeta('og:title', title, true);
    setMeta('og:description', description, true);
    setMeta('og:type', 'article', true);
    if (image) setMeta('og:image', image, true);
  }, [post]);

  return null;
}

function Sidebar({ post, related = [], lang }) {
  const author = post?.author || post?.author_name;

  return (
    <aside className="flex w-full flex-col gap-5 lg:sticky lg:top-[calc(var(--site-header-offset)+1.25rem)] lg:w-72 lg:shrink-0 lg:self-start">
      <div
        className="rounded-2xl bg-white p-5 ring-1 ring-[var(--hairline)]"
        {...fadeRight(0, 550)}
      >
        <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">
          About the author
        </h3>
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--green-950)] text-xl font-bold text-white">
            {author?.charAt(0) || 'A'}
          </div>
          <p className="mt-3 text-base font-bold text-[var(--ink)]">{author}</p>
          <p className="mt-2 text-sm leading-relaxed text-zinc-500">
            Travel insights and stories from destinations around the world.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <div
          className="rounded-2xl bg-white p-5 ring-1 ring-[var(--hairline)]"
          {...fadeRight(80, 550)}
        >
          <h3 className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em] text-zinc-500">
            More to read
          </h3>
          <div className="flex flex-col gap-3">
            {related.map((item) => (
              <Link
                key={item.id}
                href={blogPath(lang, item.slug)}
                className="flex gap-3 rounded-lg p-1 transition hover:bg-[var(--parchment)]/80"
              >
                <PostCover
                  src={resolveStorageUrl(item.image || item.cover_image)}
                  alt={item.title}
                  className="h-14 w-14 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex flex-col justify-center">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug text-[var(--ink)] hover:text-[var(--gold-700)]">
                    {item.title}
                  </p>
                  <span className="mt-1 text-[11px] text-zinc-400">{formatBlogDate(item.date)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}

export default function BlogDetailPage() {
  const params = useParams();
  const lang = typeof params?.lang === 'string' ? params.lang : 'en';
  const slug = typeof params?.slug === 'string' ? params.slug : undefined;
  const { token, isReady: authReady } = useAuthToken();
  const [shareUrl, setShareUrl] = useState('');
  const [canParticipate, setCanParticipate] = useState(false);

  const { data: post, isLoading, isError } = useGetBlogPostQuery(
    { slug, lang },
    { skip: !slug },
  );
  const { data: related = [] } = useGetRelatedBlogPostsQuery(
    { slug, lang },
    { skip: !slug },
  );
  const { data: comments = [], isLoading: commentsLoading } = useGetBlogCommentsQuery(slug, {
    skip: !slug,
  });
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, [slug]);

  useEffect(() => {
    if (!authReady) return;

    const syncParticipation = () => {
      setCanParticipate(Boolean(getStoredToken()) || Boolean(getStoredUser()));
    };

    syncParticipation();
    window.addEventListener('auth-changed', syncParticipation);
    return () => window.removeEventListener('auth-changed', syncParticipation);
  }, [authReady, token]);

  useRefreshAos([slug, isLoading, post?.id, related.length, comments.length]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-gray-500">
        <GlobalLoading />
      </div>
    );
  }

  if (isError || !post) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-red-500">
        Blog post not found.
      </div>
    );
  }

  const author = post.author || post.author_name;
  const readTime = post.read_time || `${post.read_time_minutes || 5} min read`;
  const image = resolveStorageUrl(post.image || post.cover_image);
  const commentCount = countCommentsInTree(comments);

  return (
    <div className="min-h-screen bg-white">
      <BlogSeoHead post={post} />

      <header className="relative isolate min-h-[min(68vh,560px)] w-full sm:min-h-[480px] lg:min-h-[520px]">
        <div className="absolute inset-0">
          {image ? (
            <PostCover
              src={image}
              alt=""
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-zinc-800 via-zinc-900 to-[var(--ink)]" />
          )}
          <div className="absolute inset-0 bg-black/45" aria-hidden />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15"
            aria-hidden
          />
        </div>

        <div className="relative flex min-h-[inherit] items-center">
          <div
            className="container mx-auto w-full max-w-[1320px] px-4 py-14 sm:px-6 sm:py-16 lg:py-20"
          >
            <div {...fadeUp(0, 500)}>
              <Breadcrumb title={post.title} lang={lang} onDark />
            </div>
            <div className="mt-6 max-w-4xl sm:mt-8">
              {post.category && (
                <span
                  className="inline-flex rounded-full bg-black/35 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm ring-1 ring-white/15"
                  {...fadeUp(60, 500)}
                >
                  {post.category}
                </span>
              )}
              <h1
                className="mt-4 text-3xl font-extrabold leading-[1.15] tracking-tight text-white sm:mt-5 sm:text-4xl lg:text-[2.75rem]"
                {...fadeUp(100, 550)}
              >
                {post.title}
              </h1>
              <ul
                className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/90 sm:mt-6"
                {...fadeUp(160, 500)}
              >
                <li className="flex items-center gap-1.5">
                  <IconUser size={16} className="text-white/75" />
                  {author}
                </li>
                <li className="flex items-center gap-1.5">
                  <IconCalendar size={16} className="text-white/75" />
                  {formatBlogDate(post.date)}
                </li>
                <li className="flex items-center gap-1.5">
                  <IconClock size={16} className="text-white/75" />
                  {readTime}
                </li>
                <li className="flex items-center gap-1.5">
                  <IconMessageCircle size={16} className="text-white/75" />
                  {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </header>

      <div
        className="border-b border-zinc-100 bg-white"
        {...fadeUp(0, 450)}
      >
        <div className="container mx-auto max-w-[1320px] px-4 py-4 sm:px-6">
          <ShareBar title={post.title} url={shareUrl} />
        </div>
      </div>

      <main className="container mx-auto max-w-[1320px] px-4 pb-20 pt-8 sm:px-6 lg:pt-10">

        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-10">
          <article className="min-w-0 flex-1">
            <div
              className="blog-article overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-100"
              {...fadeUp(80, 550)}
            >
              <div className="px-6 py-8 sm:px-10 sm:py-10">
                {post.excerpt && (
                  <p className="border-l-4 border-[var(--gold-600)] pl-5 text-lg font-medium leading-relaxed text-[var(--ink)]/90">
                    {post.excerpt}
                  </p>
                )}

                <div
                  className="html-content mt-8 text-[15px] leading-[1.75] text-zinc-700 sm:text-base"
                  dangerouslySetInnerHTML={{ __html: post.content || '' }}
                />

                {(post.tags?.length > 0) && (
                  <div className="mt-10 border-t border-[var(--hairline)] pt-8">
                    <TagsList tags={post.tags} />
                  </div>
                )}

                <div className="mt-8 border-t border-[var(--hairline)] pt-8">
                  <AuthorCard author={author} />
                </div>
              </div>
            </div>

            {related.length > 0 && (
              <div className="mt-12" {...fadeUp(120, 550)}>
                <RelatedPosts posts={related} lang={lang} />
              </div>
            )}

            <section
              id="comments"
              className="mt-12 overflow-hidden rounded-2xl bg-white ring-1 ring-[var(--hairline)]"
              {...fadeUp(160, 550)}
            >
              <div className="border-b border-[var(--hairline)] px-6 py-5 sm:px-8">
                <h2 className="text-lg font-bold text-[var(--ink)] sm:text-xl">
                  Discussion
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {commentCount === 0
                    ? 'No comments yet — start the conversation below.'
                    : `${commentCount} ${commentCount === 1 ? 'comment' : 'comments'}`}
                </p>
              </div>

              <div className="px-6 sm:px-8">
                {commentsLoading ? (
                  <p className="py-8 text-sm text-gray-500">Loading comments…</p>
                ) : comments.length === 0 ? (
                  <p className="py-8 text-sm text-gray-500">
                    Be the first to share your thoughts on this article.
                  </p>
                ) : (
                  <CommentList
                    comments={comments}
                    slug={slug}
                    lang={lang}
                    canParticipate={canParticipate}
                  />
                )}
              </div>

              <div className="border-t border-zinc-100 bg-zinc-50/60 px-6 py-7 sm:px-8">
                <CommentComposer
                  slug={slug}
                  lang={lang}
                  isLoggedIn={canParticipate}
                />
              </div>
            </section>
          </article>

          <Sidebar post={post} related={related} lang={lang} />
        </div>
      </main>
    </div>
  );
}
