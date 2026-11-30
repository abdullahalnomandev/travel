import { TOUR_BG_DETAIL, tourPageShell } from "./tour-layout";

const pulse = "animate-pulse bg-zinc-200/80 rounded";

export default function TourDetailPageSkeleton() {
  return (
    <div className={tourPageShell(TOUR_BG_DETAIL)} aria-busy="true" aria-label="Loading tour">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-5 pb-20 pt-6 sm:px-8 sm:pt-8 lg:px-12">
        <div className={`h-4 w-28 ${pulse}`} />

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <div className={`h-4 w-40 ${pulse}`} />
            <div className={`h-10 w-full max-w-2xl ${pulse}`} />
          </div>
          <div className="flex gap-2">
            <div className={`h-10 w-24 rounded-full ${pulse}`} />
            <div className={`h-10 w-24 rounded-full ${pulse}`} />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-6 border-b border-zinc-200 pb-6">
          <div className={`h-12 w-28 ${pulse}`} />
          <div className={`h-12 w-24 ${pulse}`} />
          <div className={`h-12 w-32 ${pulse}`} />
        </div>

        <div className={`mt-6 aspect-[16/9] w-full ${pulse}`} />

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-6">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`h-9 w-24 rounded-full ${pulse}`} />
              ))}
            </div>
            <div className={`h-6 w-40 ${pulse}`} />
            <div className="space-y-2">
              <div className={`h-4 w-full ${pulse}`} />
              <div className={`h-4 w-full ${pulse}`} />
              <div className={`h-4 w-5/6 ${pulse}`} />
            </div>
            <div className={`h-6 w-36 mt-8 ${pulse}`} />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`h-4 w-full ${pulse}`} />
              ))}
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
            <div className={`h-4 w-20 ${pulse}`} />
            <div className={`mt-3 h-10 w-32 ${pulse}`} />
            <div className={`mt-5 h-12 w-full rounded-xl ${pulse}`} />
            <div className={`mt-4 h-12 w-full rounded-xl ${pulse}`} />
            <div className={`mt-4 h-11 w-full rounded-full ${pulse}`} />
          </aside>
        </div>
      </div>
    </div>
  );
}
