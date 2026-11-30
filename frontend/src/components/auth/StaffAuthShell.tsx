"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative h-52 overflow-hidden sm:h-64 lg:h-auto lg:min-h-screen">
        <img
          src="https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1800&q=80"
          alt="Colosseum in Rome"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25" />
        <div className="relative flex h-full flex-col justify-between p-5 text-white sm:p-8 lg:p-10">
          <BrandLink />
          <div className="hidden lg:block">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Rome tours</p>
            <h2 className="mt-3 max-w-md text-4xl font-bold leading-tight">
              See the city with trusted local guides
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">
              Manage bookings, tours, and your platform from one place.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex flex-1 flex-col bg-[#faf8f2] px-5 py-8 sm:px-10 lg:min-h-screen">
        <div className="mx-auto my-auto w-full max-w-md pb-6 lg:pb-10">{children}</div>
      </main>
    </div>
  );
}

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div>
      <div className="rounded-3xl bg-white p-6 shadow-[0_16px_50px_rgba(0,0,0,0.08)] sm:p-8">
        {(title || subtitle) && (
          <div className="mb-6 text-center">
            {title && <h1 className="text-2xl font-bold text-gray-900">{title}</h1>}
            {subtitle && <p className="mt-2 text-sm leading-relaxed text-gray-500">{subtitle}</p>}
          </div>
        )}
        {children}
      </div>
      {footer ? <div className="mt-6 text-center text-sm text-gray-500">{footer}</div> : null}
    </div>
  );
}

export function AuthField({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div>
      {label ? (
        <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      ) : null}
      {children}
    </div>
  );
}

export const authInputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10";

export const authButtonClass =
  "flex w-full items-center justify-center rounded-xl button-gradient py-3 text-sm font-semibold active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70";

function BrandLink() {
  return (
    <Link href="/" className="inline-flex items-center gap-3">
      <img
        src="/logo.png"
        alt="Best In Rome Tour"
        className="h-11 w-11 object-contain sm:h-12 sm:w-12"
      />
      <div>
        <p className="text-sm font-bold uppercase tracking-wide text-primary">bestinrometour</p>
        <p className="text-xs text-white/70">Tours in Rome</p>
      </div>
    </Link>
  );
}
