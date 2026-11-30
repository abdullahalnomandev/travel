'use client';

import { DEV_LOGIN_PRESETS, isDevAuthHelpersEnabled } from '@/constants/devAuth';

export default function DevLoginQuickFill({ onSelect, className = 'mb-4' }) {
  if (!isDevAuthHelpersEnabled()) {
    return null;
  }

  return (
    <div className={`rounded-xl border border-dashed border-amber-300/80 bg-amber-50/80 px-3.5 py-3 ${className}`}>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-amber-800/80">
        Development — quick fill
      </p>
      <div className="flex flex-wrap gap-2">
        {DEV_LOGIN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelect(preset)}
            className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:border-primary hover:text-primary"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
