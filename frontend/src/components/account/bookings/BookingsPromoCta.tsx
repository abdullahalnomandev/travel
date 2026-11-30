import Link from "next/link";
import { ArrowRight, MapPinned, Sparkles } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";

export default function BookingsPromoCta({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const travel = dict.account.bookings.ctaTravel;
  const tour = dict.account.bookings.ctaTour;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-br from-sky-50/80 to-white p-6 shadow-sm sm:p-8">
        <div className="flex h-full flex-col gap-5">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-sky-200/80 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-sky-900">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            {travel.eyebrow}
          </span>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">{travel.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-600">{travel.body}</p>
          </div>
          <Link
            href={localeHref(lang, "/transport")}
            className="mt-auto inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-zinc-900/15 transition hover:bg-zinc-800 transform transition-all duration-200 hover:scale-105 group"
          >
            {travel.button}
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-br from-violet-50/60 to-white p-6 shadow-sm sm:p-8">
        <div className="flex h-full flex-col gap-5">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-violet-200/80 bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-violet-900">
            <MapPinned className="h-3.5 w-3.5 text-violet-600" />
            {tour.eyebrow}
          </span>
          <div className="space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">{tour.title}</h2>
            <p className="text-sm leading-relaxed text-zinc-600">{tour.body}</p>
          </div>
          <Link
            href={localeHref(lang, "/tour")}
            className="mt-auto inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-zinc-900/15 transition hover:bg-zinc-800 transform transition-all duration-200 hover:scale-105 group"
          >
            {tour.button}
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

      </div>
    </div>
  );
}
