import { Check } from "lucide-react";

export default function TransferVatNotice({ message }: { message: string }) {
  return (
    <p className="flex items-center justify-center gap-2 text-center text-sm text-zinc-600">
      <Check
        className="h-4 w-4 shrink-0 text-emerald-600"
        strokeWidth={2.5}
        aria-hidden
      />
      {message}
    </p>
  );
}
