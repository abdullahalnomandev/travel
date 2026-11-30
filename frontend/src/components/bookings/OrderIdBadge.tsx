'use client';

import { useState } from 'react';
import { IconCopy, IconCheck } from '@tabler/icons-react';

export function OrderIdBadge({ orderNumber, className = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={`group inline-flex items-center gap-1 ${className}`}>
      <span className="rounded-md bg-primary/10 px-2.5 py-1 font-mono text-xs font-semibold tracking-wide text-primary">
        {orderNumber}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Copied' : 'Copy order ID'}
        title={copied ? 'Copied' : 'Copy order ID'}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition ${
          copied
            ? 'bg-emerald-50 text-emerald-600 opacity-100'
            : 'text-primary/70 opacity-0 hover:bg-primary/10 group-hover:opacity-100'
        }`}
      >
        {copied ? <IconCheck size={14} stroke={2} /> : <IconCopy size={14} stroke={2} />}
      </button>
    </div>
  );
}
