import type { Dictionary } from "@/lib/dictionaries";

export default function BookingsEmptyState({ dict }: { dict: Dictionary }) {
  const t = dict.account.bookings;

  return (
    <section className="rounded-xl border border-zinc-100 bg-zinc-50/40 px-6 py-16 text-center sm:py-20">
      <p className="text-3xl font-semibold tracking-tight text-zinc-300 sm:text-4xl md:text-5xl">
        {t.emptyTitle}
      </p>
      <p className="mt-4 text-sm text-zinc-400 sm:text-base">{t.emptyHint}</p>
      <p className="mt-10 text-xs text-zinc-400 sm:text-sm">
        {t.emptyHelp}{" "}
        <button type="button" className="font-medium text-zinc-500 underline-offset-2 hover:underline">
          {t.reportBug}
        </button>
      </p>
    </section>
  );
}
