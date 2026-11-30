'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronDown, IconFilter } from '@tabler/icons-react';

const DEFAULT_MENU_WIDTH = 224;
const MAX_MENU_HEIGHT = 288;
const GAP = 8;

/**
 * Filter select whose menu is rendered in a portal.
 *
 * The dashboard cards these filters sit in use `overflow-hidden` for their rounded
 * corners, which clips an absolutely positioned menu. Portalling to the body and
 * positioning against the trigger's rect keeps the full list visible, and the menu
 * flips above the trigger when there is not enough room below it.
 */
export default function FilterDropdown({
  value,
  options,
  onChange,
  icon: Icon = IconFilter,
  menuWidth = DEFAULT_MENU_WIDTH,
  align = 'left',
  triggerClassName = 'flex max-w-[220px] cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 transition hover:border-primary/40',
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const buttonRef = useRef(null);

  const normalized = options.map((option) => (
    typeof option === 'object' && option !== null ? option : { value: option, label: option }
  ));
  const currentLabel = normalized.find((option) => String(option.value) === String(value))?.label ?? value;

  useEffect(() => {
    if (!open || !buttonRef.current) return undefined;

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;

      const spaceBelow = window.innerHeight - rect.bottom - GAP * 2;
      const spaceAbove = rect.top - GAP * 2;
      const dropUp = spaceBelow < Math.min(MAX_MENU_HEIGHT, 160) && spaceAbove > spaceBelow;
      const maxHeight = Math.max(120, Math.min(MAX_MENU_HEIGHT, dropUp ? spaceAbove : spaceBelow));

      let left = align === 'right' ? rect.right - menuWidth : rect.left;
      if (left + menuWidth > window.innerWidth - GAP) {
        left = window.innerWidth - menuWidth - GAP;
      }
      left = Math.max(GAP, left);

      setPosition({
        left,
        top: dropUp ? undefined : rect.bottom + GAP,
        bottom: dropUp ? window.innerHeight - rect.top + GAP : undefined,
        maxHeight,
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, align, menuWidth]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={triggerClassName}
      >
        {Icon ? <Icon className="h-4 w-4 shrink-0 text-gray-400" /> : null}
        <span className="truncate">{currentLabel}</span>
        <IconChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && position && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            className="fixed z-[70] overflow-y-auto rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl"
            style={{
              left: position.left,
              top: position.top,
              bottom: position.bottom,
              width: menuWidth,
              maxHeight: position.maxHeight,
            }}
          >
            {normalized.map((option) => (
              <button
                key={String(option.value)}
                type="button"
                role="option"
                aria-selected={String(value) === String(option.value)}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm transition ${
                  String(value) === String(option.value)
                    ? 'bg-primary/5 font-semibold text-primary'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  );
}
