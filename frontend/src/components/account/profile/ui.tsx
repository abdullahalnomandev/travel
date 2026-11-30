import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function accountFieldClassName() {
  return "w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-zinc-400";
}

export function AccountToggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn(
        "relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors",
        on ? "bg-zinc-900" : "bg-zinc-200",
      )}
    >
      <span
        className={cn(
          "absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
          on && "translate-x-5",
        )}
      />
    </button>
  );
}

export function AccountSegmentGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "cursor-pointer rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm",
              active
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function AccountSaveButton({
  label,
  onClick,
  disabled = false,
  savingLabel,
}: {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  savingLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="cursor-pointer rounded-lg bg-zinc-900 px-8 py-2.5 text-xs font-bold tracking-widest text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {disabled && savingLabel ? savingLabel : label}
    </button>
  );
}

export function AccountCardSection({
  icon: Icon,
  title,
  hint,
  children,
  footer,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  hint: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-400" />
        <div>
          <h2 className="text-lg font-bold text-zinc-900">{title}</h2>
          <p className="mt-1 text-sm text-zinc-500">{hint}</p>
        </div>
      </div>
      {children}
      {footer}
    </section>
  );
}
