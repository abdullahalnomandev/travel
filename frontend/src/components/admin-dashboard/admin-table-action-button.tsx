'use client';

import type { MouseEvent, ReactNode } from 'react';
import { AdminActionTooltip } from '@/components/admin-dashboard/admin-action-tooltip';

const VARIANT_CLASSES = {
  default: 'text-gray-400 hover:bg-gray-100 hover:text-gray-700',
  primary: 'text-gray-400 hover:bg-primary/10 hover:text-primary',
  danger: 'text-gray-400 hover:bg-red-50 hover:text-red-500',
  success: 'text-gray-400 hover:bg-emerald-50 hover:text-emerald-600',
};

type AdminTableActionButtonProps = {
  tooltip: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  disabled?: boolean;
  variant?: keyof typeof VARIANT_CLASSES;
  className?: string;
  rounded?: 'full' | 'lg';
};

/** Icon-only row action for admin data tables with hover tooltip. */
export function AdminTableActionButton({
  tooltip,
  onClick,
  children,
  disabled = false,
  variant = 'default',
  className = '',
  rounded = 'full',
}: AdminTableActionButtonProps) {
  const radius = rounded === 'lg' ? 'rounded-lg' : 'rounded-full';

  return (
    <AdminActionTooltip label={tooltip} disabled={disabled}>
      <button
        type="button"
        aria-label={tooltip}
        title={tooltip}
        onClick={onClick}
        disabled={disabled}
        className={`inline-flex h-8 w-8 items-center justify-center transition disabled:cursor-not-allowed disabled:opacity-50 ${radius} ${VARIANT_CLASSES[variant]} ${className}`}
      >
        {children}
      </button>
    </AdminActionTooltip>
  );
}
