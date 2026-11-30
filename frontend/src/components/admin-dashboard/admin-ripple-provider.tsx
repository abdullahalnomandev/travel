'use client';

import { useEffect } from 'react';

const RIPPLE_SELECTOR =
  '.admin-nav-link, .admin-interactive-hover, .admin-ripple-surface';

/** MUI-style diameter: reach past the farthest corner from the click point. */
function getRippleDiameter(rect: DOMRect, x: number, y: number) {
  const dx = Math.max(x, rect.width - x);
  const dy = Math.max(y, rect.height - y);
  return Math.hypot(dx, dy) * 2;
}

function ensureRippleHost(surface: Element) {
  let host = surface.querySelector(':scope > .admin-ripple-host');
  if (!host) {
    host = document.createElement('span');
    host.className = 'admin-ripple-host';
    host.setAttribute('aria-hidden', 'true');
    surface.appendChild(host);
  }
  return host;
}

export default function AdminRippleProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const root = document.querySelector('.admin-dashboard');
    if (!root) return undefined;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;

      const target = event.target;
      if (!(target instanceof Element)) return;

      const surface = target.closest(RIPPLE_SELECTOR);
      if (!surface || !root.contains(surface)) return;

      if (surface instanceof HTMLButtonElement && surface.disabled) return;
      if (surface.getAttribute('aria-disabled') === 'true') return;

      const rect = surface.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const size = getRippleDiameter(rect, x, y);

      const ripple = document.createElement('span');
      ripple.className = 'admin-ripple';
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.marginLeft = `${-size / 2}px`;
      ripple.style.marginTop = `${-size / 2}px`;

      const host = ensureRippleHost(surface);
      host.appendChild(ripple);

      const remove = () => ripple.remove();
      ripple.addEventListener('animationend', remove, { once: true });
      window.setTimeout(remove, 650);
    };

    root.addEventListener('pointerdown', onPointerDown);
    return () => root.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return children;
}
