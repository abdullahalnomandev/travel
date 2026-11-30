import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export default function TourListingStars({
  rating,
  count,
  hideCount,
  filterStyle,
}: {
  rating: number;
  count: number;
  hideCount?: boolean;
  /** Sidebar filter rows — orange stars, hollow for unused slots */
  filterStyle?: boolean;
}) {
  const filled = Math.round(rating);

  return (
    <div className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn(
            "size-3.5",
            i < filled
              ? "fill-[var(--gold-600)] text-[var(--gold-600)]"
              : filterStyle
                ? "fill-white text-[var(--gold-600)]"
                : "fill-zinc-200 text-zinc-200",
          )}
          aria-hidden
        />
      ))}
      <span className="ml-1 text-xs text-zinc-500">
        {hideCount ? null : `(${count})`}
      </span>
    </div>
  );
}
