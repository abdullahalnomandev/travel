import Link from "next/link";
import { Car, Clock, Globe, UserRound } from "lucide-react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { aos } from "@/lib/aos";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";

const iconMap = {
  globe: Globe,
  driver: UserRound,
  clock: Clock,
  car: Car,
} as const;

const CARD_STAGGER = 90;
const CARD_BASE_DELAY = 40;

export default function ServiceFeaturesSection({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const section = dict.serviceFeatures;

  return (
    <section
      className="relative z-0 overflow-visible bg-white py-12 md:py-16 lg:py-[4.5rem]"
      aria-label={section.title}
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {section.items.map((item, index) => {
            const Icon = iconMap[item.icon];
            return (
              <article
                key={item.title}
                className="service-feature-shell group"
                {...aos(true, "fade-up", CARD_BASE_DELAY + index * CARD_STAGGER, {
                  duration: 900,
                  easing: "ease-out-cubic",
                })}
              >
                <div
                  className={cn(
                    "service-feature-card flex min-h-[228px] flex-col rounded-2xl bg-[#f5f5f7] px-6 pb-6 pt-6",
                    "sm:min-h-[240px] sm:px-7 sm:pb-7 sm:pt-7",
                  )}
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className={cn(ty.cardTitle, "flex-1 pr-1 sm:text-xl")}>{item.title}</h3>
                    <span
                      className="service-feature-icon flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--gold-100)] shadow-[0_1px_3px_rgba(196,160,70,0.18)] ring-1 ring-[var(--gold-300)]/50"
                      aria-hidden
                    >
                      <Icon className="h-[21px] w-[21px]" strokeWidth={1.6} />
                    </span>
                  </div>

                  <p className={cn(ty.bodySm, "mt-4 flex-1 text-zinc-600")}>{item.description}</p>

                  <Link
                    href={localeHref(lang, item.href)}
                    className={cn(
                      "service-feature-cta mt-7 inline-flex w-fit rounded-full px-5 py-2.5",
                      "text-sm font-bold text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.05)]",
                    )}
                  >
                    {section.details}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
