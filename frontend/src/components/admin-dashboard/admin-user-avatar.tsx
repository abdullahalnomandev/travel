'use client';

import { useMemo, useState } from 'react';
import { IconUserCircle } from '@tabler/icons-react';
import type { AuthUser } from '@/types/auth';

type AdminUserAvatarSize = 'sm' | 'md' | 'lg';

const SIZE_CLASS: Record<AdminUserAvatarSize, string> = {
  sm: 'h-9 w-9',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
};

const ICON_SIZE: Record<AdminUserAvatarSize, number> = {
  sm: 26,
  md: 36,
  lg: 48,
};

function buildAvatarSrc(user?: AuthUser | null) {
  if (!user) return null;
  const seed = encodeURIComponent(user.email || String(user.id));
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${seed}&backgroundColor=e5e5e5`;
}

type AdminUserAvatarProps = {
  user?: AuthUser | null;
  size?: AdminUserAvatarSize;
  className?: string;
};

export default function AdminUserAvatar({
  user,
  size = 'sm',
  className = '',
}: AdminUserAvatarProps) {
  const [imageError, setImageError] = useState(false);
  const src = useMemo(() => buildAvatarSrc(user), [user]);
  const box = SIZE_CLASS[size];

  const shellClass = `flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[color:var(--admin-border)] bg-[var(--admin-bg-hover)] ${box} ${className}`;

  if (!src || imageError) {
    return (
      <span className={`${shellClass} text-[color:var(--admin-ink-muted)]`}>
        <IconUserCircle size={ICON_SIZE[size]} stroke={1.5} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size === 'lg' ? 96 : size === 'md' ? 64 : 36}
      height={size === 'lg' ? 96 : size === 'md' ? 64 : 36}
      className={`${shellClass} object-cover`}
      onError={() => setImageError(true)}
    />
  );
}
