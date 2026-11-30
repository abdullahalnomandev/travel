import { cn } from "@/lib/utils";

const pulse = "animate-pulse bg-zinc-200/80";

export default function TourListingCardSkeleton({ className }: { className?: string }) {
  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl bg-white shadow-lg shadow-zinc-200",
        className,
      )}
      aria-hidden
    >
      <div className={cn("aspect-[4/3] w-full", pulse)} />
      <div className="flex flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className={cn("h-4 w-24 rounded", pulse)} />
          <div className={cn("h-4 w-16 rounded", pulse)} />
        </div>
        <div className={cn("mt-3 h-3.5 w-20 rounded", pulse)} />
        <div className={cn("mt-2 h-5 w-full max-w-[90%] rounded", pulse)} />
        <div className={cn("mt-1.5 h-5 w-3/4 rounded", pulse)} />
        <div className={cn("mt-4 h-4 w-28 rounded", pulse)} />
        <div className={cn("mt-3 h-11 w-full rounded-full", pulse)} />
      </div>
    </article>
  );
}
