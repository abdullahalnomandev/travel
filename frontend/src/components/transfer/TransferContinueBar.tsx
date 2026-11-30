import { Car } from "lucide-react";
import { cn } from "@/lib/utils";

export default function TransferContinueBar({
  yourChoiceLabel,
  selectedName,
  continueLabel,
  onContinue,
  disabled = false,
  className,
}: {
  yourChoiceLabel: string;
  selectedName: string;
  continueLabel: string;
  onContinue: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-2 z-20 mt-4 flex min-h-[4rem] flex-col gap-3 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.12)] sm:bottom-3 sm:flex-row sm:items-stretch sm:justify-between sm:gap-0",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 px-4 py-3 text-sm sm:px-5 sm:text-base">
        <Car className="h-5 w-5 shrink-0 text-zinc-700" aria-hidden />
        <span className="truncate text-zinc-700">
          {yourChoiceLabel}{" "}
          <span className="font-bold text-zinc-900">{selectedName}</span>
        </span>
      </div>
      <button
        type="button"
        onClick={onContinue}
        disabled={disabled}
        className="btn-interactive h-12 w-full shrink-0 bg-zinc-900 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 sm:h-auto sm:min-h-[4rem] sm:w-auto sm:min-w-[9.5rem] sm:px-10 sm:text-base cursor-pointer"
      >
        {continueLabel}
      </button>
    </div>
  );
}
