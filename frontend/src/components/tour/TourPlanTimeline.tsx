"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import HtmlContent from "@/components/common/html-content";
import { cn } from "@/lib/utils";
import type { TourDetailPlanStep } from "./tour-detail-static-data";

const PANEL_EASE = "duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]";

export default function TourPlanTimeline({
  steps,
}: {
  steps: TourDetailPlanStep[];
}) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="relative">
      <div
        className="absolute bottom-4 left-[17px] top-4 w-px bg-zinc-200 transition-opacity duration-300"
        aria-hidden
      />
      <ul className="divide-y divide-zinc-100">
        {steps.map((step, index) => {
          const open = openIndex === index;
          const hasBody = Boolean(
            step.html || step.description || (step.bullets && step.bullets.length > 0),
          );

          return (
            <li key={index}>
              <div className="relative py-4 pl-12 sm:py-5">
                <span
                  className={cn(
                    "absolute left-[15px] top-8 size-1.5 rounded-full bg-[var(--accent)] ring-2 ring-stone-50 transition-transform motion-safe:duration-300 motion-safe:ease-out",
                    open && "motion-safe:scale-110",
                  )}
                  aria-hidden
                />

                <button
                  type="button"
                  onClick={() =>
                    setOpenIndex((current) =>
                      current === index ? -1 : index,
                    )
                  }
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-3 rounded-xl py-1 text-left transition-colors motion-safe:duration-200",
                    "hover:bg-zinc-50/90",
                    open && "bg-zinc-50/60",
                  )}
                  aria-expanded={open}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full border bg-white text-sm font-semibold text-[var(--accent)] shadow-sm motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-out",
                      open
                        ? "border-[var(--accent)]/40 shadow-md"
                        : "border-zinc-200",
                    )}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 pt-2 text-sm font-semibold leading-snug text-zinc-900">
                    {step.title}
                  </span>
                  {hasBody ? (
                    <ChevronDown
                      className={cn(
                        "mt-2 size-5 shrink-0 text-zinc-400 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out",
                        open && "rotate-180",
                      )}
                      aria-hidden
                    />
                  ) : (
                    <span className="mt-2 size-5 shrink-0" aria-hidden />
                  )}
                </button>

                {hasBody ? (
                  <div
                    className={cn(
                      "grid motion-safe:transition-[grid-template-rows] motion-reduce:transition-none",
                      PANEL_EASE,
                      open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={cn(
                          "ml-12 max-w-2xl pr-2 pt-3 motion-safe:transition-[opacity,transform] motion-safe:duration-300 motion-safe:ease-out motion-reduce:transition-none motion-reduce:transform-none",
                          open
                            ? "translate-y-0 opacity-100"
                            : "-translate-y-1 opacity-0",
                        )}
                      >
                        {step.html ? (
                          <HtmlContent
                            html={step.html}
                            className="text-sm leading-relaxed text-zinc-600"
                          />
                        ) : step.description ? (
                          <p className="text-sm leading-relaxed text-zinc-600">
                            {step.description}
                          </p>
                        ) : null}
                        {step.bullets && step.bullets.length > 0 ? (
                          <ul
                            className={cn(
                              "list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-600",
                              step.description ? "mt-3" : "",
                            )}
                          >
                            {step.bullets.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
