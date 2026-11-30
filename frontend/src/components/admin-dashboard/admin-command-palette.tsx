'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { IconSearch } from '@tabler/icons-react';
import { useAdminAccess } from '@/hooks/useAdminAccess';
import { ADMIN_NAV_SECTIONS } from './admin-sidebar';
import {
  canSeeNavItem,
  getSettingsNavHref,
  getVisibleAdminNavSections,
  shouldShowSettingsNav,
} from '@/utils/adminAccess';

type CommandItem = {
  id: string;
  label: string;
  href: string;
  sectionTitle: string;
};

type AdminCommandPaletteContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  openPalette: () => void;
};

const AdminCommandPaletteContext = createContext<AdminCommandPaletteContextValue | null>(
  null
);

function getNavItemHref(
  item: (typeof ADMIN_NAV_SECTIONS)[number]['items'][number],
  user: ReturnType<typeof useAdminAccess>['user']
) {
  if (item.resolveHref && user) {
    return item.resolveHref(user);
  }
  return item.href;
}

function useIsMac() {
  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    setIsMac(/Mac|iPhone|iPod|iPad/i.test(navigator.platform));
  }, []);
  return isMac;
}

function buildCommandItems(user: ReturnType<typeof useAdminAccess>['user']): CommandItem[] {
  if (!user) return [];

  const fromNav: CommandItem[] = [];
  const visibleSections = getVisibleAdminNavSections(user, ADMIN_NAV_SECTIONS);

  for (const section of visibleSections) {
    for (const item of section.items) {
      const href = getNavItemHref(item, user);
      fromNav.push({
        id: href,
        label: item.label,
        href,
        sectionTitle: section.title,
      });
    }
  }

  const extras: Array<{
    label: string;
    href: string | ((user: NonNullable<typeof user>) => string);
    sectionTitle: string;
    visible: (user: NonNullable<typeof user>) => boolean;
  }> = [
    {
      label: 'Profile',
      href: '/admin/profile',
      sectionTitle: 'Account',
      visible: () => true,
    },
    {
      label: 'Notifications',
      href: '/admin/notifications',
      sectionTitle: 'Overview',
      visible: (u) => canSeeNavItem(u, { permission: 'dashboard' }),
    },
    {
      label: 'Account settings',
      href: (u) => getSettingsNavHref(u),
      sectionTitle: 'Account',
      visible: (u) => shouldShowSettingsNav(u),
    },
  ];

  const extraItems: CommandItem[] = extras
    .filter((e) => e.visible(user))
    .map((e) => {
      const href = typeof e.href === 'function' ? e.href(user) : e.href;
      return {
        id: `extra:${href}`,
        label: e.label,
        href,
        sectionTitle: e.sectionTitle,
      };
    });

  const seen = new Set<string>();
  const merged: CommandItem[] = [];

  for (const item of [...fromNav, ...extraItems]) {
    const key = item.href.split('?')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }

  return merged;
}

function matchesQuery(item: CommandItem, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    item.label.toLowerCase().includes(q) ||
    item.href.toLowerCase().includes(q) ||
    item.sectionTitle.toLowerCase().includes(q)
  );
}

export function AdminCommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const openPalette = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isK = event.key === 'k' || event.key === 'K';
      if (!isK) return;
      if (!(event.metaKey || event.ctrlKey)) return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      event.preventDefault();
      setOpen((prev) => !prev);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = useMemo(
    () => ({ open, setOpen, openPalette }),
    [open, openPalette]
  );

  return (
    <AdminCommandPaletteContext.Provider value={value}>
      {children}
      <AdminCommandPalette open={open} onOpenChange={setOpen} />
    </AdminCommandPaletteContext.Provider>
  );
}

export function useAdminCommandPalette() {
  const ctx = useContext(AdminCommandPaletteContext);
  if (!ctx) {
    throw new Error('useAdminCommandPalette must be used within AdminCommandPaletteProvider');
  }
  return ctx;
}

export function AdminCommandPaletteTrigger({ className = '' }: { className?: string }) {
  const { openPalette } = useAdminCommandPalette();
  const isMac = useIsMac();
  const shortcut = isMac ? '⌘K' : 'Ctrl+K';

  return (
    <button
      type="button"
      onClick={openPalette}
      className={`admin-interactive-hover cursor-pointer flex items-center gap-2 rounded-lg border border-[color:var(--admin-border)] bg-white px-2.5 py-1.5 text-sm text-[color:var(--admin-ink-muted)] shadow-sm transition-colors sm:min-w-[140px] sm:justify-between ${className}`}
      aria-label="Search admin pages"
    >
      <span className="flex items-center gap-2">
        <IconSearch size={18} stroke={1.75} className="shrink-0 opacity-70" />
        <span className="hidden sm:inline">Search...</span>
      </span>
      <kbd
        className="hidden rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[color:var(--admin-ink-muted)] sm:inline"
      >
        {shortcut}
      </kbd>
    </button>
  );
}

function AdminCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { user } = useAdminAccess();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const allItems = useMemo(() => buildCommandItems(user), [user]);
  const filteredItems = useMemo(
    () => allItems.filter((item) => matchesQuery(item, query)),
    [allItems, query]
  );

  const close = useCallback(() => {
    onOpenChange(false);
    setQuery('');
    setActiveIndex(0);
  }, [onOpenChange]);

  const goTo = useCallback(
    (href: string) => {
      close();
      if (href.startsWith('/admin')) {
        router.push(href);
      } else {
        window.location.href = href;
      }
    },
    [close, router]
  );

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((i) => (filteredItems.length ? (i + 1) % filteredItems.length : 0));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((i) =>
          filteredItems.length ? (i - 1 + filteredItems.length) % filteredItems.length : 0
        );
        return;
      }

      if (event.key === 'Enter' && filteredItems[activeIndex]) {
        event.preventDefault();
        goTo(filteredItems[activeIndex].href);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(id);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close, filteredItems, activeIndex, goTo]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh] transition-opacity duration-300 ease-out sm:pt-[14vh] ${
        open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!open}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-pointer bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 ease-out"
        aria-label="Close search"
        onClick={close}
        tabIndex={open ? 0 : -1}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search admin navigation"
        aria-hidden={!open}
        className={`relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[color:var(--admin-border)] bg-white shadow-2xl transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? 'translate-y-0 scale-100 opacity-100'
            : 'translate-y-3 scale-[0.97] opacity-0'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-[color:var(--admin-border)] px-4 py-3">
          <IconSearch size={22} stroke={1.75} className="shrink-0 text-[color:var(--admin-ink-muted)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search..."
            className="min-w-0 flex-1 bg-transparent text-base text-[color:var(--admin-ink)] outline-none placeholder:text-[color:var(--admin-ink-muted)]"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd
            className="shrink-0 rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] px-2 py-0.5 text-[11px] font-medium text-[color:var(--admin-ink-muted)]"
          >
            Esc
          </kbd>
        </div>

        <div ref={listRef} className="max-h-[min(52vh,420px)] overflow-y-auto py-1">
          {filteredItems.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[color:var(--admin-ink-muted)]">
              No pages match your search.
            </p>
          ) : (
            filteredItems.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => goTo(item.href)}
                  className={`admin-ripple-surface flex w-full cursor-pointer items-center justify-between gap-3 border-b border-dashed border-[color:var(--admin-border)] px-4 py-3.5 text-left transition-colors last:border-b-0 ${
                    isActive ? 'bg-[var(--admin-bg-hover)]' : 'hover:bg-[var(--admin-bg-hover)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold text-[color:var(--admin-ink)]">
                      {item.label}
                    </div>
                    <div className="truncate text-sm text-[color:var(--admin-ink-muted)]">
                      {item.href}
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-md border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] px-2 py-0.5 text-xs font-medium text-[color:var(--admin-ink-muted)]"
                  >
                    {item.sectionTitle}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
