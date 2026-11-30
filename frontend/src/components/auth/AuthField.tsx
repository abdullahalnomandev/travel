import { forwardRef, useState } from "react";
import type { InputHTMLAttributes } from "react";
import { IoEyeOffOutline, IoEyeOutline } from "react-icons/io5";
import { cn } from "@/lib/utils";

const inputClass =
  "mt-2 w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-3 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5";

export const AuthField = forwardRef<
  HTMLInputElement,
  {
    id: string;
    label: string;
    error?: string;
    hint?: string;
  } & InputHTMLAttributes<HTMLInputElement>
>(function AuthField(
  { id, label, error, hint, className, type = "text", ...props },
  ref,
) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-zinc-950">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        type={type}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error ? `${id}-error` : hint ? `${id}-hint` : undefined
        }
        className={cn(
          inputClass,
          error && "border-red-400 focus:border-red-400 focus:ring-red-100",
          className,
        )}
        {...props}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-zinc-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});

export const AuthPasswordField = forwardRef<
  HTMLInputElement,
  {
    id: string;
    label: string;
    error?: string;
    showLabel: string;
    hideLabel: string;
  } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">
>(function AuthPasswordField(
  { id, label, error, showLabel, hideLabel, className, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-zinc-950">
        {label}
      </label>
      <div className="relative mt-2">
        <input
          ref={ref}
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            inputClass,
            "mt-0 pr-11",
            error && "border-red-400 focus:border-red-400 focus:ring-red-100",
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-400 hover:text-zinc-700"
          aria-label={visible ? hideLabel : showLabel}
        >
          {visible ? (
            <IoEyeOffOutline className="size-[18px]" aria-hidden />
          ) : (
            <IoEyeOutline className="size-[18px]" aria-hidden />
          )}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
});

export function AuthCheckboxField({
  id,
  label,
  error,
  ...props
}: {
  id: string;
  label: string;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex cursor-pointer gap-3 text-sm leading-snug text-zinc-600"
      >
        <input
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          className="mt-0.5 size-4 shrink-0 rounded border-zinc-300"
          {...props}
        />
        {label}
      </label>
      {error ? (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p
      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
      role="alert"
    >
      {message}
    </p>
  );
}

export function AuthSubmitButton({
  loading,
  label,
  loadingLabel,
  className,
}: {
  loading: boolean;
  label: string;
  loadingLabel: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={cn(
        "w-full cursor-pointer rounded-lg bg-zinc-950 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      {loading ? loadingLabel : label}
    </button>
  );
}

export function AuthTextButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "w-full py-1 text-center text-sm font-semibold text-zinc-950 hover:underline cursor-pointer",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export { inputClass };
