'use client';

import { useState, type FocusEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type AdminActionTooltipProps = {
  label: string;
  children: ReactNode;
  disabled?: boolean;
};

function showFromTarget(target: HTMLElement, setCoords: (c: { x: number; y: number }) => void) {
  const rect = target.getBoundingClientRect();
  setCoords({ x: rect.left + rect.width / 2, y: rect.top });
}

/** Hover/focus tooltip for icon actions in admin tables (portal avoids row overflow clipping). */
export function AdminActionTooltip({ label, children, disabled = false }: AdminActionTooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  const reveal = (event: MouseEvent<HTMLSpanElement> | FocusEvent<HTMLSpanElement>) => {
    if (disabled || !label.trim()) return;
    showFromTarget(event.currentTarget, setCoords);
    setVisible(true);
  };

  const hide = () => setVisible(false);

  return (
    <span
      className="inline-flex"
      onMouseEnter={reveal}
      onMouseLeave={hide}
      onFocus={reveal}
      onBlur={hide}
    >
      {children}
      {visible &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="tooltip"
            className="pointer-events-none fixed z-[300] -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg"
            style={{ left: coords.x, top: coords.y - 8 }}
          >
            {label}
          </div>,
          document.body,
        )}
    </span>
  );
}
