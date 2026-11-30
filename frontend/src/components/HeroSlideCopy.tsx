"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { type as ty } from "@/lib/typography";

type SlideCopy = {
  titleLine1: string;
  titleAccent: string;
  subtitle: string;
};

function TypeCursor({ accent }: { accent?: boolean }) {
  return (
    <span
      className={cn(
        "hero-typewriter-cursor ml-0.5 inline-block h-[0.85em] w-[2px] translate-y-[0.08em] align-baseline",
        accent ? "bg-(--accent)" : "bg-white/90",
      )}
      aria-hidden
    />
  );
}

export default function HeroSlideCopy({
  slide,
  slideKey,
  motionOk,
}: {
  slide: SlideCopy;
  slideKey: string;
  motionOk: boolean;
}) {
  const [titleLen, setTitleLen] = useState(0);
  const [accentLen, setAccentLen] = useState(0);
  const [phase, setPhase] = useState<"idle" | "title" | "accent" | "done">(
    "idle",
  );

  const line1 = slide.titleLine1;
  const accent = slide.titleAccent;
  const subtitle = slide.subtitle;

  useEffect(() => {
    if (!motionOk) {
      setTitleLen(line1.length);
      setAccentLen(accent.length);
      setPhase("done");
      return;
    }

    setTitleLen(0);
    setAccentLen(0);
    setPhase("title");

    let cancelled = false;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const schedule = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!cancelled) fn();
      }, ms);
      timers.add(id);
    };

    let t = 0;
    for (let i = 1; i <= line1.length; i++) {
      const n = i;
      schedule(() => setTitleLen(n), t);
      t += 18;
    }

    schedule(() => setPhase("accent"), t + 30);
    t += 30;

    for (let i = 1; i <= accent.length; i++) {
      const n = i;
      schedule(() => setAccentLen(n), t);
      t += 22;
    }

    schedule(() => setPhase("done"), t);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [slideKey, motionOk, line1, accent]);

  const titleDone = titleLen >= line1.length;
  const accentDone = accentLen >= accent.length;
  const showTitleCursor = motionOk && phase === "title" && !titleDone;
  const showAccentCursor =
    motionOk && phase === "accent" && titleDone && !accentDone;

  return (
    <div className="relative border-l-2 border-(--accent)/75 pl-5 sm:pl-6 lg:max-w-xl lg:pr-6">
      <h1
        aria-label={`${line1} ${accent}`}
        className={cn(ty.heroTitle, "text-shadow-hero")}
      >
        <span>{line1.slice(0, titleLen)}</span>
        {showTitleCursor ? <TypeCursor /> : null}
        {titleDone ? (
          <>
            {" "}
            <span className="inline italic text-(--accent)">
              {accent.slice(0, accentLen)}
            </span>
            {showAccentCursor ? <TypeCursor accent /> : null}
          </>
        ) : null}
      </h1>

      <p
        key={slideKey}
        className={cn(ty.body, "mt-6 max-w-xl text-white/88 sm:text-lg")}
      >
        {subtitle}
      </p>
    </div>
  );
}
