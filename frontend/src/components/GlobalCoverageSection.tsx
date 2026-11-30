import Image from "next/image";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { aos } from "@/lib/aos";
import { type as ty } from "@/lib/typography";
import { cn } from "@/lib/utils";

/** Fallback if the dictionary URL fails to load */
const FALLBACK_CAR_IMAGE =
  "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=1600&q=80";

function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      width="48"
      height="40"
      viewBox="0 0 48 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M8 32L22 8L36 32H28L22 20L16 32H8Z"
        fill="var(--gold-700)"
        opacity="0.95"
      />
      <path
        d="M20 32L28 16L36 32H30L28 28H22L20 32Z"
        fill="var(--gold-300)"
        opacity="0.95"
      />
    </svg>
  );
}

export default function GlobalCoverageSection({
  dict,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const g = dict.globalCoverage;

  return (
    <section className="relative z-0 bg-[#ececec] py-14 md:py-20 lg:py-24">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
        <div className="relative min-h-[280px] overflow-hidden rounded-2xl shadow-[0_24px_60px_-20px_rgba(0,0,0,0.2)] sm:min-h-[340px] lg:min-h-[420px]">
          <Image
            src={g.image || FALLBACK_CAR_IMAGE}
            alt={g.imageAlt}
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 660px"
          />
        </div>

        <div className="lg:py-4">
          <p
            className={ty.eyebrow}
            {...aos(true, "fade-up", 80, { duration: 650 })}
          >
            {g.eyebrow}
          </p>
          <h2
            className={cn(ty.sectionTitle, "mt-3")}
            {...aos(true, "fade-up", 140, { duration: 700 })}
          >
            {g.title}
          </h2>
          <p
            className={cn(ty.body, "mt-6")}
            {...aos(true, "fade-up", 200, { duration: 650 })}
          >
            {g.paragraph1}
          </p>
          <p
            className={cn(ty.body, "mt-4")}
            {...aos(true, "fade-up", 260, { duration: 650 })}
          >
            {g.paragraph2}
          </p>

          <div
            className="mt-10 flex justify-center"
            {...aos(true, "zoom-in", 320, { duration: 550 })}
          >
            <BrandMark />
          </div>

          <hr
            className="mt-8 border-0 border-t border-zinc-300/80"
            {...aos(true, "fade-up", 360, { duration: 500 })}
          />

          <dl
            className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4"
            {...aos(true, "fade-up", 400, { duration: 700 })}
          >
            {g.stats.map((stat, index) => (
              <div
                key={stat.label}
                className="text-center sm:text-left"
                {...aos(true, "fade-up", 440 + index * 70, { duration: 600 })}
              >
                <dt className={ty.caption}>{stat.label}</dt>
                <dd className={cn(ty.stat, "mt-1")}>
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
