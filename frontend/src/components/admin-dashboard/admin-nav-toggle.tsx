'use client';

import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';

type AdminNavToggleProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export default function AdminNavToggle({ collapsed, onToggle }: AdminNavToggleProps) {
  const handleClick = () => {
    onToggle();
  };

  return (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={handleClick}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      className="admin-nav-toggle admin-interactive-hover admin-text-muted hidden h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-solid border-[color:var(--admin-border)] bg-white shadow-sm backdrop-blur-md transition-[left,transform,background-color,color] duration-300 hover:bg-[var(--admin-bg-hover)] hover:text-[color:var(--admin-ink)] lg:inline-flex"
    >
      {collapsed ? (
        <IconChevronRight size={16} stroke={2.5} />
      ) : (
        <IconChevronLeft size={16} stroke={2.5} />
      )}
    </button>
  );
}
