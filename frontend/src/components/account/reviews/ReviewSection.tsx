import type { ReactNode } from "react";

export default function ReviewSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200/90 bg-white px-5 py-6 sm:px-8 sm:py-7">
      <h2 className="text-base font-semibold text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}
